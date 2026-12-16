// Sign-in, token handling, session loss and sign out.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, airCookie, makeJwt, TEST_TIMEOUT } from './fixture.js';
import { expiredJwt } from '../helpers/mock.js';
import { T } from '../../ai-connect/texts.js';
import { waitChart, apiCalls, ANALYTICS_PATH, signIn } from './ui.js';

// The sign-in screen as the owner sees it: brand only, heading, one line, the button right under it (static footer).
const signInView = (page) => page.evaluate(() => {
  const p = document.querySelector('main p.muted');
  const b = document.querySelector('main a.button');
  return {
    header: [...document.querySelectorAll('header.header > *')].map((e) => `${e.tagName}.${e.className}:${e.textContent}`),
    h1: document.querySelector('main.main-center h1')?.textContent ?? null,
    text: p?.textContent ?? null,
    gap: b && p ? Math.round(b.getBoundingClientRect().top - p.getBoundingClientRect().bottom) : null,
    footer: getComputedStyle(b.closest('.footer')).position,
    title: document.title,
  };
});

e2eSuite('e2e: auth', (fresh) => {
  test('authorized?token= stores air_jwt cookie and cleans the URL', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page } = await fresh(t);
    const exp = Math.floor(Date.now() / 1000) + 3600;
    const token = makeJwt(2, { exp });
    await page.goto(`${mock.base}/admin/authorized?token=${token}`);
    // One business (The Ned): the link opens its answers (Р3), the address completed in place.
    await page.waitForPath(ANALYTICS_PATH);
    await waitChart(page);
    assert.match(await page.url(), new RegExp(`^${mock.base}/admin/analytics\\?place=12(&|$)`));
    assert.equal(await page.evaluate(() => [localStorage.length, sessionStorage.length].join()), '0,0', 'no storage');
    const history = await page.navigationHistory();
    assert.ok(history.every((u) => !u.includes('token=')), `token left in history: ${history.join(', ')}`);

    const cookies = await page.getCookies();
    assert.equal(cookies.length, 1, `only the JWT cookie is stored: ${cookies.map((c) => c.name)}`);
    const c = cookies[0];
    assert.equal(c.name, 'air_jwt');
    assert.equal(c.value, token);
    assert.equal(c.path, '/admin');
    assert.equal(c.sameSite, 'Lax');
    assert.equal(c.secure, true, 'Secure flag is always set');
    assert.equal(c.session, false);
    assert.ok(Math.abs(c.expires - exp) <= 5, `cookie expires ${c.expires} ≈ exp ${exp}`);

    const api = page.requests.filter((r) => r.url.includes('/api/v2/'));
    assert.ok(api.length > 0);
    for (const r of api) assert.equal(r.headers.Authorization, `Bearer ${token}`, r.url);
    assertNoJsErrors(page);
  });

  const BAD = {
    'no token': '',
    'empty token': '?token=',
    'malformed token': '?token=not-a-jwt',
    'expired token': `?token=${expiredJwt(1)}`,
  };
  for (const [name, query] of Object.entries(BAD)) {
    test(`${name} → "You are not signed in", no cookie, no API call`, { timeout: TEST_TIMEOUT }, async (t) => {
      const { mock, page } = await fresh(t);
      await page.goto(`${mock.base}/admin/authorized${query}`);
      await page.waitForText('You are not signed in');
      assert.equal(await page.url(), `${mock.base}/admin/`, 'token removed from the address bar');
      assert.equal(await airCookie(page), null);
      assert.ok(!page.requests.some((r) => r.url.includes('/api/v2/')), 'no API request without a valid token');
      const href = await page.evaluate(() => document.querySelector('a.button')?.getAttribute('href'));
      assert.equal(href, '/users/sign_in');
      const text = await page.text();
      assert.ok(!text.includes('Sign out'), 'no header with Sign out on "Sign in required"');
      const v = await signInView(page);
      assert.deepEqual({ ...v, gap: v.gap <= 48 }, {
        header: [`SPAN.brand:${T.brandHead}`],
        h1: 'You are not signed in',
        text: 'Your access link is missing or has expired. Please sign in to get a new one.',
        gap: true,
        footer: 'static',
        title: 'Sign in · AI check',
      }, `sign-in screen (text to button ${v.gap}px at 1280×900)`);
      assertNoJsErrors(page);
    });
  }

  test('check request GET /places answers 500 → "Couldn\'t load this page" + one "Try again", cookie kept; the retry still opens the one business', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page } = await fresh(t);
    const re = /\/api\/v2\/places$/;
    await page.route(re, () => ({ status: 500, body: { error: 'Something went wrong' } }));
    const token = makeJwt(2);
    await page.goto(`${mock.base}/admin/authorized?token=${token}`);
    await page.waitForText("Couldn't load this page");
    assert.deepEqual(await page.evaluate(() => ({
      buttons: [...document.querySelectorAll('main button')].map((b) => b.textContent),
      detail: !!document.querySelector('.error-detail'),
      title: document.title,
    })), { buttons: ['Try again'], detail: false, title: 'AI check' }, 'a 500: no connection line');
    assert.equal((await airCookie(page))?.value, token, 'cookie is not touched on 5xx');
    page.unroute(re);
    await page.clickText('Try again');
    await page.waitForPath(ANALYTICS_PATH);
    await page.waitForText('The Ned');
    assertNoJsErrors(page);
  });

  test('check request GET /places fails on the network → "Couldn\'t load this page" and "Check your internet connection."', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page } = await fresh(t);
    const re = /\/api\/v2\/places$/;
    await page.route(re, () => ({ fail: true }));
    await page.goto(`${mock.base}/admin/authorized?token=${makeJwt(2)}`);
    await page.waitForText("Couldn't load this page");
    assert.equal(await page.evaluate(() => document.querySelector('.error-block .error-detail')?.textContent), 'Check your internet connection.');
    assert.equal(await page.evaluate(() => document.querySelectorAll('.error-block button').length), 1);
    assertNoJsErrors(page);
  });

  // Р3: the sign-in link opens the analytics only for exactly one business, and only right after /authorized.
  test('Р3: one business → its analytics (replace, no token in history); Back to start shows the list, no loop', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page } = await fresh(t);
    await page.goto(`${mock.base}/admin/authorized?token=${makeJwt(2)}`);
    await page.waitForPath(ANALYTICS_PATH);
    await waitChart(page, { place: 12 });
    const entries = await page.navigationHistory();
    assert.ok(entries.every((u) => !u.includes('token=')), 'no token in history');
    // replace, not push: no transient start entry for Back to land on (mutant M18)
    assert.deepEqual(entries.filter((u) => u.startsWith(mock.base)).map((u) => new URL(u).pathname), ['/admin/analytics'],
      `one app entry in history: ${entries.join(', ')}`);
    assert.equal(apiCalls(page, 'GET', /^\/places$/).length, 1, 'the token check only: the analytics screen takes its list (review C-6)');
    assert.equal(await page.evaluate(() => document.title), 'How AI names The Ned · AI check');
    await page.clickText('Back to start');
    await page.waitForPath('/admin/');
    await page.waitForText('Your businesses');
    await page.waitFor(() => document.querySelector('ul.list a.row'), { message: 'the list' });
    assert.equal(await page.evaluate(() => location.pathname), '/admin/', 'no redirect back to analytics');
    await page.goto(`${mock.base}/admin/`);
    await page.waitForText('Your businesses');
    await page.waitFor(() => document.querySelector('ul.list a.row'), { message: 'the list on a later visit' });
    assert.equal(await page.evaluate(() => location.pathname), '/admin/', 'a later visit shows the list too');
    assertNoJsErrors(page);
  });

  // Р7: the path line belongs to start, the new business form and offers only (mutant M56).
  test('Р7: no path line on the sign-in screen or on "Business not found"', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page } = await fresh(t);
    await page.goto(`${mock.base}/admin/`);
    await page.waitForText('You are not signed in');
    assert.equal(await page.evaluate(() => document.querySelectorAll('ol.path').length), 0, 'sign-in');
    await page.goto(`${mock.base}/admin/authorized?token=${makeJwt(2)}`);
    await page.waitForPath(ANALYTICS_PATH);
    await page.goto(`${mock.base}/admin/hotels/999999/offers`);
    await page.waitForText('Business not found');
    assert.equal(await page.evaluate(() => document.querySelectorAll('ol.path').length), 0, 'not found');
    await page.goto(`${mock.base}/admin/analytics?place=999999`);
    await page.waitForText('Business not found');
    assert.equal(await page.evaluate(() => document.querySelectorAll('ol.path').length), 0, 'not found (analytics)');
    assertNoJsErrors(page);
  });

  test('Р3: two businesses → the list; none → the new business form', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page } = await fresh(t);
    await mock.seedPlace(makeJwt(2), 'Second Place', []);
    await page.goto(`${mock.base}/admin/authorized?token=${makeJwt(2)}`);
    await page.waitForText('Second Place');
    assert.equal(await page.evaluate(() => location.pathname), '/admin/');
    assert.equal(await page.evaluate(() => document.querySelectorAll('ul.list a.row').length), 2);
    await page.goto(`${mock.base}/admin/authorized?token=${makeJwt(1)}`);
    await page.waitForPath('/admin/hotels/new');
    await page.waitForText('What are we checking?');
    assertNoJsErrors(page);
  });

  for (const deep of ['/admin/analytics?place=12&offering=1&question=1&llm=1', '/admin/hotels/12/offers', '/admin/hotels/new']) {
    test(`deep link without cookie (${deep}) → "You are not signed in", no API call`, { timeout: TEST_TIMEOUT }, async (t) => {
      const { mock, page } = await fresh(t);
      await page.goto(`${mock.base}${deep}`);
      await page.waitForText('You are not signed in');
      assert.ok(!page.requests.some((r) => r.url.includes('/api/v2/')));
      assert.equal(await airCookie(page), null);
      assertNoJsErrors(page);
    });
  }

  // Spec step 4/6: 3-part tokens are stored (unreadable exp → 24h), then the check GET /places answers 401
  // → cookie erased, "Sign in required" (heading "You are not signed in").
  for (const [name, token] of [['bad signature', makeJwt(2, { secret: 'wrong-secret' })], ['3-part token with unreadable payload', 'a.b.c']]) {
    test(`${name}: check GET /places → 401 → "You are not signed in" and cookie cleared`, { timeout: TEST_TIMEOUT }, async (t) => {
      const { mock, page } = await fresh(t);
      await page.goto(`${mock.base}/admin/authorized?token=${token}`);
      await page.waitForText('You are not signed in');
      assert.equal(await page.url(), `${mock.base}/admin/`);
      const api = page.requests.filter((r) => r.url.includes('/api/v2/'));
      assert.ok(api.length >= 1, 'token was sent to the API');
      assert.equal(api[0].headers.Authorization, `Bearer ${token}`);
      assert.equal(await airCookie(page), null);
      assertNoJsErrors(page);
    });
  }

  test('401 mid-session → "Your session has expired" + "Please sign in again to continue." and cookie removed', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page, login } = await fresh(t);
    await login(2);
    await page.waitForPath(ANALYTICS_PATH);
    await waitChart(page);
    // The server stops accepting the token (simulated by swapping in a token it cannot verify).
    const bad = makeJwt(2, { secret: 'rotated' });
    await page.evaluate((v) => { document.cookie = `air_jwt=${v}; Path=/admin; Max-Age=3600; SameSite=Lax`; }, bad);
    await page.clickText('Back to start');
    await page.waitForText('Your session has expired');
    assert.equal(await airCookie(page), null, 'cookie cleared after 401');
    assert.ok(!(await page.text()).includes('The Ned'), 'protected content is gone');
    const v = await signInView(page);
    assert.deepEqual([v.header, v.h1, v.text, v.title], [[`SPAN.brand:${T.brandHead}`], 'Your session has expired', 'Please sign in again to continue.', 'Sign in · AI check']);
    assert.ok(v.gap <= 48, `text to button ${v.gap}px`);
    assertNoJsErrors(page);
  });

  test('401 on a chart request after switching → "Your session has expired", no chart left', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, login } = await fresh(t);
    await signIn({ page, login }, 2);
    await page.goto(`${mock.base}/admin/analytics?place=12`);
    await page.waitFor(() => document.querySelector('svg.chart g.pt'), { message: 'chart' });
    await page.route(/\/api\/v2\/analytics_data\.json\?/, () => ({ status: 401, body: { error: 'Please sign in again' } }));
    await page.clickText('Rooftop bar', { within: 'button.switch' });
    await page.waitForText('Your session has expired');
    assert.equal(await airCookie(page), null, 'cookie cleared after 401');
    assert.equal(await page.evaluate(() => !!document.querySelector('svg.chart, .analytics')), false, 'analytics are gone');
    const href = await page.evaluate(() => document.querySelector('a.button')?.getAttribute('href'));
    assert.equal(href, '/users/sign_in');
    assertNoJsErrors(page);
  });

  test('a valid cookie opens deep links directly (analytics with full query, offers)', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, login } = await fresh(t);
    await signIn({ page, login }, 2);
    await page.goto(`${mock.base}/admin/analytics?place=12&offering=2&question=5&llm=2`);
    await page.waitFor(() => document.querySelector('svg.chart g.pt'), { message: 'chart' });
    assert.equal(await page.evaluate(() => location.search), '?place=12&offering=2&question=5&llm=2');
    await page.goto(`${mock.base}/admin/hotels/12/offers`);
    await page.waitForText('2 selected');
    assertNoJsErrors(page);
  });

  test('sign out clears the cookie, posts the sign_out form and shows "not signed in"', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, login } = await fresh(t);
    await signIn({ page, login }, 2);
    assert.ok(await airCookie(page));
    // Spec: native form POST /users/sign_out with hidden _method=delete and authenticity_token from <meta name="csrf-token">.
    const form = await page.evaluate(() => {
      const f = document.querySelector('form[action="/users/sign_out"]');
      return f && {
        method: f.getAttribute('method'),
        action: f.getAttribute('action'),
        csrf: document.querySelector('meta[name="csrf-token"]')?.content,
        inputs: [...f.querySelectorAll('input')].map((i) => ({ type: i.type, name: i.name, value: i.value })),
        buttons: [...f.querySelectorAll('button')].map((b) => ({ type: b.getAttribute('type'), text: b.textContent.trim() })),
      };
    });
    assert.ok(form.csrf && !form.csrf.startsWith('__'), 'layout provides a csrf-token meta');
    assert.deepEqual(form, {
      method: 'post',
      action: '/users/sign_out',
      csrf: form.csrf,
      inputs: [
        { type: 'hidden', name: '_method', value: 'delete' },
        { type: 'hidden', name: 'authenticity_token', value: form.csrf },
      ],
      buttons: [{ type: 'submit', text: 'Sign out' }],
    });

    await page.clickText('Sign out');
    await page.waitForText('You are not signed in');
    assert.equal(await airCookie(page), null);
    assert.ok(page.requests.some((r) => r.method === 'POST' && r.url === `${mock.base}/users/sign_out`), 'sign_out form was posted');
    assertNoJsErrors(page);
  });
});
