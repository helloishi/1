// Cross-cutting checks: mobile layout, allowed request targets, storage, console cleanliness.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, uniq, makeJwt, TEST_TIMEOUT } from './fixture.js';
import { offersDriver, waitChart, clickPoint, readDialog, dialogGone, failOnce, pickCategory } from './ui.js';

const MOBILE = { width: 375, height: 812, mobile: true };

// Returns problems for the current screen: horizontal scroll and primary buttons under 48px.
// With mobile emulation a too-wide page widens the layout viewport (innerWidth grows past 375),
// so the device width is the reference, not innerWidth.
function layoutProblems() {
  const problems = [];
  const vw = Math.min(window.innerWidth, screen.width, window.visualViewport?.width || Infinity);
  if (window.innerWidth > vw) problems.push(`layout viewport widened to ${window.innerWidth}px (content wider than ${vw}px)`);
  const sw = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth);
  if (sw > vw) problems.push(`horizontal scroll: scrollWidth ${sw} > viewport ${vw}`);
  for (const el of document.querySelectorAll('*')) {
    if (el.closest('svg') && el.tagName.toLowerCase() !== 'svg') continue; // chart internals scale with the svg
    const r = el.getBoundingClientRect();
    if (r.width && r.right > vw + 0.5 && getComputedStyle(el).overflowX === 'visible') {
      problems.push(`element overflows viewport: <${el.tagName.toLowerCase()} class="${el.className?.baseVal ?? el.className}"> right=${Math.round(r.right)}`);
      break;
    }
  }
  for (const b of document.querySelectorAll('.button')) {
    const r = b.getBoundingClientRect();
    if (r.width && r.height < 48) problems.push(`.button "${b.textContent.trim()}" height ${r.height} < 48`);
  }
  for (const row of document.querySelectorAll('#category-group .check-row')) {
    const r = row.getBoundingClientRect();
    if (r.width && r.height < 48) problems.push(`category row "${row.textContent.trim()}" height ${r.height} < 48`);
  }
  const dialog = document.querySelector('dialog[open]');
  if (dialog) {
    const r = dialog.getBoundingClientRect();
    if (r.left < 0 || r.right > vw + 0.5) problems.push(`dialog outside the viewport: ${Math.round(r.left)}..${Math.round(r.right)}`);
    if (dialog.scrollWidth > dialog.clientWidth + 1) problems.push(`dialog scrolls sideways: ${dialog.scrollWidth} > ${dialog.clientWidth}`);
  }
  return problems;
}

const LONG_WORD = 'Supercalifragilisticexpialidocious-Grand-Hotel-and-Residences';

e2eSuite('e2e: quality', (fresh) => {
  test('375px: no horizontal scroll and .button height ≥ 48 on every screen (incl. the answer popup)', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, login } = await fresh(t, { viewport: MOBILE });
    const report = {};
    const check = async (name) => {
      const p = await page.evaluate(layoutProblems);
      if (p.length) report[name] = p;
    };

    await page.goto(`${mock.base}/admin/`);
    await page.waitForText('You are not signed in');
    await check('sign-in');

    const token = await login(1);
    await page.waitForText('What are we checking?');
    await page.waitFor(() => document.querySelectorAll('#category-group .check-row').length === 4);
    await check('new hotel');
    await pickCategory(page, 'Restaurant');
    await page.type('#hotel-title', 'A very long hotel name that keeps going and going to stress the layout Shoreditch');
    await check('new hotel (long name)');

    const long = uniq(LONG_WORD);
    const place = await mock.seedPlace(token, long, ['Gym', `Pet-${LONG_WORD}`, 'A very long option title with many ordinary words in it to wrap']);
    await page.goto(`${mock.base}/admin/hotels/${place.id}/offers`);
    await page.waitForText('3 selected');
    await check('offers');
    const s = offersDriver(page, mock, token, place);
    await s.typeAdd(`Another-${LONG_WORD}`);
    await check('offers (long text in Add)');
    await s.openRename('Gym');
    await s.submitRename(`Pet-${LONG_WORD}`); // taken: field stays open + "“…” is already in the list" under it
    await page.waitForText('is already in the list');
    await check('offers (rename open, error)');

    await page.goto(`${mock.base}/admin/`);
    await page.waitForText('Your businesses');
    await check('start list');

    await page.goto(`${mock.base}/admin/analytics?place=${place.id}`);
    await waitChart(page, { place: place.id });
    await check('analytics (long titles)');
    await page.clickText('A very long option title with many ordinary words in it to wrap', { within: 'button.switch' });
    await waitChart(page);
    await check('analytics (long question)');
    await clickPoint(page, 0);
    await readDialog(page);
    await check('analytics + dialog (the full answer is shown at once)');
    await page.press('Escape');
    await dialogGone(page);

    await failOnce(page, /\/api\/v2\/analytics_data\.json\?/, 'GET');
    await page.goto(`${mock.base}/admin/analytics?place=${place.id}`);
    await page.waitForText("Couldn't load the answers");
    await check('analytics (chart error)');

    // Two hotels with short names: the hotel select (long names: see the next test).
    const t2 = await login(2);
    const ace = await mock.seedPlace(t2, 'Ace Hotel', []);
    await page.goto(`${mock.base}/admin/analytics?place=${ace.id}`);
    await page.waitForText('Nothing to show yet. Start by adding what your business offers.');
    await check('analytics (select, no options)');
    await page.goto(`${mock.base}/admin/analytics?place=12`);
    await waitChart(page, { place: 12 });
    await check('analytics (The Ned, select)');
    await clickPoint(page, 2);
    await readDialog(page);
    await check('analytics (The Ned) + dialog');

    assert.deepEqual(report, {}, `layout problems at 375px:\n${JSON.stringify(report, null, 2)}`);
    assertNoJsErrors(page);
  });

  // Frontend bug: the hotel <select> is as wide as its longest option and its label (.hotel-switch, a flex
  // item with min-width: auto) does not shrink, so `.select { max-width: 100% }` never applies
  // (ai-connect/styles.css:211-221). Realistic names widen the page to ~400px at 375px.
  test('375px: two hotels with realistic long names keep the hotel select inside the screen', {
    timeout: TEST_TIMEOUT,
  }, async (t) => {
    const { mock, page, login } = await fresh(t, { viewport: MOBILE });
    const token = makeJwt(1);
    const place = await mock.seedPlace(token, 'Hyatt Regency London The Churchill', ['Gym']);
    await mock.seedPlace(token, 'Mandarin Oriental Hyde Park London', []);
    await login(token);
    await page.waitForText('Your businesses');
    await page.goto(`${mock.base}/admin/analytics?place=${place.id}`);
    await waitChart(page, { place: place.id });
    assert.deepEqual(await page.evaluate(layoutProblems), []);
  });

  test('only /admin/ and /api/v2/ requests, Bearer on every API call, empty storage, clean console', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, login } = await fresh(t);
    const token = await login(2);
    await page.waitForPath('/admin/analytics'); // one business: the sign-in link opens its answers (Р3)
    await waitChart(page, { place: 12 });
    await page.clickText('Rooftop bar', { within: 'button.switch' });
    await waitChart(page, { offering: 2 });
    await page.clickText('Claude · claude-opus-5-5', { within: 'button.switch' }); // ТЗ v5 A.1: added to ChatGPT
    await waitChart(page, { llm: '1,2' });
    await page.clickText('7 days', { within: '.period button' }); // ТЗ v5 B: the period lives in the address only
    await waitChart(page, { llm: '1,2', period: 7 });
    await clickPoint(page, 0);
    await readDialog(page);
    await page.clickText('Close', { within: 'dialog button' });
    await dialogGone(page);
    await page.clickText('Edit what you offer');
    await page.waitForText('2 selected');
    const s = offersDriver(page, mock, token, { id: 12 });
    await s.add('Late checkout');
    await s.save();
    await page.waitForPath('/admin/analytics');
    await waitChart(page, { place: 12 });
    await page.reload();
    await waitChart(page, { place: 12 });
    await page.clickText('Back to start');
    await page.waitForText('Add another business');
    await page.clickText('Add another business');
    await page.waitForText('What are we checking?');
    await page.reload();
    await page.waitForText('What are we checking?');

    const storage = await page.evaluate(async () => ({
      local: localStorage.length,
      session: sessionStorage.length,
      idb: indexedDB.databases ? (await indexedDB.databases()).length : 0,
      caches: typeof caches !== 'undefined' ? (await caches.keys()).length : 0,
      cookie: document.cookie.split(';').map((c) => c.trim().split('=')[0]).filter(Boolean),
    }));
    assert.deepEqual(storage, { local: 0, session: 0, idb: 0, caches: 0, cookie: ['air_jwt'] });
    assert.deepEqual((await page.getCookies()).map((c) => c.name), ['air_jwt']);

    // Sign out last, so the form POST is part of the traffic.
    await page.clickText('Sign out');
    await page.waitForText('You are not signed in');

    const outside = page.requests.filter((r) => {
      if (r.url.startsWith('data:')) return false;
      const u = new URL(r.url);
      if (u.origin !== mock.base) return true;
      if (u.pathname.startsWith('/admin/') || u.pathname.startsWith('/api/v2/')) return false;
      if (u.pathname === '/users/sign_out' && r.method === 'POST') return false;
      return true;
    });
    assert.deepEqual(outside.map((r) => `${r.method} ${r.url}`), [], 'no requests outside the allowed prefixes');

    const api = page.requests.filter((r) => r.url.includes('/api/v2/'));
    const kinds = new Set(api.map((r) => `${r.method} ${new URL(r.url).pathname.replace(/\/\d+(?=\.json$|\/|$)/g, '/:id')}`));
    for (const k of ['GET /api/v2/places', 'GET /api/v2/offerings', 'GET /api/v2/questions', 'GET /api/v2/llms',
      'GET /api/v2/analytics_data.json', 'GET /api/v2/analytics_data/:id.json', 'GET /api/v2/places/:id', 'POST /api/v2/offerings',
      'GET /api/v2/categories.json']) {
      assert.ok(kinds.has(k), `traffic covers ${k}: ${[...kinds].join(', ')}`);
    }
    for (const r of api) assert.equal(r.headers.Authorization, `Bearer ${token}`, `${r.method} ${r.url}`);

    assertNoJsErrors(page);
    assert.deepEqual(page.logErrors, [], 'no browser log errors (failed loads, CSP violations)');
  });

  test('company 1 journey at 375px is clean too: no console errors, no failed loads', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page, login } = await fresh(t, { viewport: MOBILE });
    await login(makeJwt(1));
    await page.waitForText('What are we checking?');
    await pickCategory(page, 'Cafe');
    await page.type('#hotel-title', uniq('Mobile Cafe'));
    await page.clickText('Continue');
    await page.waitForPath(/\/offers$/);
    await page.waitForText('Add at least one'); // an empty list shows no counter
    await page.type('.own-form input', 'Dog-friendly');
    await page.clickText('Add');
    await page.waitForText('1 selected');
    await page.clickText('Save and continue');
    await page.waitForPath('/admin/analytics');
    const a = await waitChart(page);
    assert.ok(a.hasChart);
    assert.deepEqual(await page.evaluate(layoutProblems), []);
    await clickPoint(page, 0);
    await readDialog(page);
    await page.clickText('Close', { within: 'dialog button' });
    await dialogGone(page);
    assertNoJsErrors(page);
    assert.deepEqual(page.logErrors, []);
  });
});
