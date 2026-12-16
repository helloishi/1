// Main journeys (contract 1.2.0): start → new place (category + name) → offers → Save → analytics; start list, new hotel errors,
// navigation between the screens, unknown/old routes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, uniq, makeJwt, TEST_TIMEOUT } from './fixture.js';
import {
  apiCalls, offeringWrites, chartQueries, offersDriver, waitChart, pressedText, expectedPoints, until,
  pickCategory, OFFERS_PATH, ANALYTICS_PATH, signIn,
} from './ui.js';

const placeIdFromPath = (p) => Number(p.match(/\/hotels\/(\d+)\//)[1]);

e2eSuite('e2e: flows', (fresh) => {
  test('company 1 happy path: new place (Cafe) → add "Dog-friendly" + "No smoking" → Saving i of n → analytics', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, login } = await fresh(t, { env: { LATENCY: '120' } });
    const token = await login(1);
    await page.waitForPath('/admin/hotels/new');
    await page.waitForText('What are we checking?');
    const form = () => page.evaluate(() => ({
      h1: document.querySelector('main h1').textContent,
      legend: document.querySelector('#category-group legend').textContent,
      radios: [...document.querySelectorAll('#category-group label.check-row')].map((l) => ({
        label: l.innerText.trim(), value: l.querySelector('input').value, checked: l.querySelector('input').checked,
        name: l.querySelector('input').name, type: l.querySelector('input').type,
      })),
      nameLabel: document.querySelector('label.field-label[for=hotel-title]')?.textContent ?? null,
      placeholder: document.querySelector('#hotel-title').placeholder,
      hint: document.querySelector('#hotel-hint').textContent,
      disabled: document.querySelector('form.form button[type=submit]').disabled,
      buttons: document.querySelectorAll('form.form .footer .button').length,
      path: [...document.querySelectorAll('ol.path > li')].map((li) => [li.textContent, li.getAttribute('aria-current')]),
      pathNext: document.querySelector('ol.path')?.nextElementSibling?.tagName ?? null,
      title: document.title,
      focused: document.activeElement === document.querySelector('main h1'),
    }));
    const f0 = await form();
    assert.equal(f0.h1, 'What are we checking?');
    assert.deepEqual(f0.path, [['Business', 'step'], ['What you offer', null], ['Answers', null]], 'Р7: Business is the current step');
    assert.equal(f0.pathNext, 'H1', 'the path line sits right above the h1');
    assert.equal(f0.title, 'New business · AI check');
    assert.equal(f0.focused, true, 'several categories: after the redirect the h1 has the focus, not the name field');
    assert.equal(f0.legend, 'Category');
    assert.deepEqual(f0.radios.map((r) => [r.label, r.value, r.checked]),
      [['Hotel', '1', false], ['Cafe', '2', false], ['Restaurant', '3', false], ['Company', '4', false]], 'API order, none chosen');
    assert.ok(f0.radios.every((r) => r.type === 'radio' && r.name === 'category_id'));
    assert.equal(f0.nameLabel, 'Name');
    assert.equal(f0.placeholder, '', 'no placeholder before a category is chosen');
    assert.equal(f0.hint, "We'll check what AI assistants say about it");
    assert.equal(f0.disabled, true, 'Continue disabled with nothing chosen');
    assert.equal(f0.buttons, 1, 'one footer button');
    assert.deepEqual(apiCalls(page, 'GET', /^\/categories/).map((r) => r.path), ['/categories.json']);

    const title = uniq('Monmouth');
    await page.type('#hotel-title', title);
    assert.equal((await form()).disabled, true, 'a name alone is not enough');
    await page.evaluate(() => { document.querySelector('#hotel-title').value = ''; document.querySelector('#hotel-title').dispatchEvent(new Event('input')); });
    await pickCategory(page, 'Cafe');
    const f1 = await form();
    assert.equal(f1.disabled, true, 'a category alone is not enough');
    assert.equal(f1.placeholder, 'Cafe name');
    await page.type('#hotel-title', title);
    assert.equal((await form()).disabled, false);
    await page.clickText('Continue');
    await page.waitForPath(OFFERS_PATH);
    const placeId = placeIdFromPath(await page.evaluate(() => location.pathname));
    const EMPTY_HINT = "Add 5–8 things people choose you for, one at a time, in the words they'd use: a product, a service, a dish, an occasion.";
    await page.waitForText(EMPTY_HINT);
    assert.equal(await page.evaluate(() => document.querySelector('main h1').textContent), title);
    assert.equal(await page.evaluate(() => document.querySelector('main h1 ~ p.muted').textContent), EMPTY_HINT, 'exact hint');
    assert.equal(await page.evaluate(() => document.activeElement?.id), 'add-own', 'a new business: the focus is in "Add your own"');
    assert.equal(await page.evaluate(() => document.title), `${title} — what you offer · AI check`);
    const posts = page.requests.filter((r) => r.method === 'POST' && /\/api\/v2\/places$/.test(new URL(r.url).pathname));
    assert.equal(posts.length, 1, 'one POST /places');
    assert.equal(posts[0].postData, JSON.stringify({ place: { title, category_id: 2, notes: '' } }), 'exactly title, integer id, notes');
    assert.equal((await mock.api('GET', `/places/${placeId}`, { token })).data.category_id, 2);

    const s = offersDriver(page, mock, token, { id: placeId });
    assert.deepEqual(await s.rows(), [], 'a new business has no options yet');
    assert.equal(await s.counter(), '', 'nothing to tick: no "0 selected"');
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.actions .counter')).display), 'none');
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('fieldset.group-plain')).borderTopStyle), 'none', 'no rule over the empty list');
    assert.equal(await s.hint(), 'Add at least one');
    assert.deepEqual(await s.saveButton(), { text: 'Save and continue', disabled: true });
    assert.equal(await page.evaluate(() => document.querySelector('.own-form input').placeholder), 'e.g. Free parking');
    assert.equal(await page.evaluate(() => document.querySelector('.own-form input').getAttribute('aria-label')), null, 'named by its visible label');
    assert.equal(await page.evaluate(() => document.querySelector('label[for="add-own"]')?.textContent), 'Add your own');
    assert.equal(await page.evaluate(() => !!document.querySelector('.actions a')), false, 'no "Back to answers" for a new business');
    assert.equal(await page.evaluate(() => document.querySelector('.own-form button[type=submit]').disabled), true, 'Add disabled while empty');

    await s.add('Dog-friendly');
    await s.add('No smoking');
    assert.deepEqual(await s.rows(), [{ title: 'Dog-friendly', ticked: true }, { title: 'No smoking', ticked: true }]);
    assert.equal(await s.counter(), '2 selected');
    assert.equal(await s.hint(), '');
    assert.deepEqual(await s.saveButton(), { text: 'Save and continue', disabled: false });
    assert.deepEqual(offeringWrites(page), [], 'nothing is written before Save');

    // Record every label the Save button shows (the SPA keeps window across screens).
    await page.evaluate(() => {
      const b = document.querySelector('.actions button.button');
      window.__saveLabels = [];
      new MutationObserver(() => window.__saveLabels.push(b.textContent)).observe(b, { childList: true, characterData: true, subtree: true });
    });
    await s.save();
    await page.waitForPath(ANALYTICS_PATH);
    const labels = await page.evaluate(() => window.__saveLabels);
    assert.ok(labels.includes('Saving 1 of 2') && labels.includes('Saving 2 of 2'), `progress labels: ${labels}`);
    assert.ok(labels.indexOf('Saving 1 of 2') < labels.indexOf('Saving 2 of 2'));
    assert.deepEqual(offeringWrites(page), ['POST /offerings', 'POST /offerings'], 'one request per option, one at a time');

    const offerings = await mock.offeringsOf(token, placeId);
    assert.deepEqual(offerings.map((o) => o.title), ['Dog-friendly', 'No smoking']);
    const questions = (await mock.questionsFor(token, offerings[0].id)).filter((q) => q.active);
    assert.equal(questions.length, 2);

    const want = { place: String(placeId), offering: String(offerings[0].id), question: String(questions[0].id), llm: '1' };
    const a = await waitChart(page, want);
    assert.deepEqual(a.sel, want, 'URL carries place/offering/question/llm');
    assert.equal(a.h1, 'How AI names your business');
    assert.equal(await page.evaluate(() => document.title), `How AI names ${title} · AI check`);
    assert.equal(await page.evaluate(() => document.activeElement === document.querySelector('main h1')), true, 'after Save the h1 has the focus');
    assert.equal(await page.evaluate(() => !!document.querySelector('ol.path')), false, 'Р7: no path line on analytics');
    assert.equal(a.hotelName, title, 'one hotel: its name, no select');
    assert.equal(a.select, null);
    assert.deepEqual(a.offerings, [{ text: 'Dog-friendly', pressed: 'true' }, { text: 'No smoking', pressed: 'false' }]);
    // tz-1.3.0 §C.1: the active questions, then the auto-created inactive one marked "Paused" (5 Nov 2026).
    const idle = (await mock.questionsFor(token, offerings[0].id)).filter((q) => !q.active);
    assert.deepEqual(a.questions, [...questions.map((q, i) => ({ text: q.text, pressed: String(i === 0) })),
      ...idle.map((q) => ({ text: q.text, pressed: 'false', paused: true }))]);
    assert.deepEqual(pressedText(a.llms), ['ChatGPT · gpt-4o']);
    assert.equal(a.chartQuestion, questions[0].text);
    assert.ok(a.hasChart, 'chart rendered');
    const { data: points } = await mock.analytics(token, placeId, questions[0].id, 1);
    assert.equal(a.points.length, points.length, 'one point per answer');
    assert.deepEqual(a.points.map((p) => p.cls), expectedPoints(points).map((p) => p.cls));
    assert.deepEqual(chartQueries(page), [{ place_id: want.place, question_id: want.question, llm_id: '1' }]);
    assert.ok(a.chartText.includes('Named') && a.chartText.includes('Not named'), 'legend');
    assert.ok(!a.chartText.includes('Click any dot'), 'ТЗ v4 2.1: no hint line');
    assert.match(await page.evaluate(() => document.querySelector('svg.chart g.guide text')?.textContent ?? ''), /^Click a dot/, 'desktop (a mouse): the note on the chart says Click');
    assertNoJsErrors(page);
    assert.deepEqual(page.logErrors, [], 'no failed resource loads on the happy path');
  });

  test('start: company with hotels lists them, a row opens its analytics, "Add another business" opens the form', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, login } = await fresh(t);
    const token = makeJwt(2);
    const second = await mock.seedPlace(token, uniq('Second Hotel'), []);
    await login(token);
    await page.waitForText(second.title);
    const start = await page.evaluate(() => ({
      path: [...document.querySelectorAll('main > ol.path > li')].map((li) => [li.textContent, li.getAttribute('aria-current')]),
      first: document.querySelector('main').firstElementChild.tagName,
      h1: document.querySelector('main h1').textContent,
      hint: document.querySelector('main h1 + p.muted')?.textContent ?? null,
      footer: document.querySelector('main .footer a')?.textContent,
      statuses: document.querySelectorAll('.row-status').length,
      title: document.title,
    }));
    assert.deepEqual(start, {
      path: [['Business', 'step'], ['What you offer', null], ['Answers', null]],
      first: 'OL',
      h1: 'Your businesses',
      hint: 'Choose a business to see how AI assistants name it',
      footer: 'Add another business',
      statuses: 0,
      title: 'Your businesses · AI check',
    }, 'exact start copy (two businesses: the list, not a redirect)');
    const rows = await page.evaluate(() => [...document.querySelectorAll('ul.list a.row')].map((a) => ({
      title: a.querySelector('.row-title').textContent, href: a.getAttribute('href'),
      arrow: [...a.children].map((c) => `${c.className}|${c.getAttribute('aria-hidden')}|${c.textContent}`).slice(1),
    })));
    assert.deepEqual(rows, [
      { title: 'The Ned', href: '/admin/analytics?place=12', arrow: ['row-arrow|true|→'] },
      { title: second.title, href: `/admin/analytics?place=${second.id}`, arrow: ['row-arrow|true|→'] },
    ], 'the arrow is hidden from screen readers, so the link is named by the title only');
    const text = await page.text();
    assert.ok(!/Checking|Done|Failed|Not checked|See answers/.test(text), 'no run statuses on the start list');

    await page.clickText('The Ned', { within: 'a.row .row-title' });
    await page.waitForPath(ANALYTICS_PATH);
    await waitChart(page, { place: 12 });
    await page.clickText('Back to start');
    await page.waitForPath('/admin/');
    await page.waitForText('Your businesses');
    assert.equal(await page.evaluate(() => document.activeElement === document.querySelector('main h1')), true,
      '§9: "Back to start" from analytics puts the focus on the h1');
    await page.clickText('Add another business');
    await page.waitForPath('/admin/hotels/new');
    await page.waitForText('What are we checking?');
    await page.evaluate(() => history.back());
    await page.waitForText('Your businesses');
    assertNoJsErrors(page);
  });

  test('start: company without hotels goes straight to the new hotel form (replace, no extra history entry)', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, login } = await fresh(t);
    await login(1);
    await page.waitForPath('/admin/hotels/new');
    const len = await page.evaluate(() => history.length);
    await page.goto(`${mock.base}/admin/`);
    await page.waitForPath('/admin/hotels/new');
    assert.equal(await page.evaluate(() => history.length), len + 1, 'the redirect replaced /admin/');
    assert.ok(!(await page.text()).includes('Your businesses'));
    assertNoJsErrors(page);
  });

  test('new business: POST /places 500 ("error500") → "Couldn\'t create the business", one "Try again" re-sends the same body, editing clears it', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page, login } = await fresh(t);
    await login(1);
    await page.waitForText('What are we checking?');
    await pickCategory(page, 'Hotel');
    await page.type('#hotel-title', 'error500 Hotel');
    await page.clickText('Continue');
    await page.waitForText("Couldn't create the business");
    assert.equal(apiCalls(page, 'POST', /^\/places$/).length, 1);
    assert.deepEqual(await page.evaluate(() => ({
      buttons: [...document.querySelectorAll('#hotel-error button')].map((b) => b.textContent),
      detail: document.querySelector('#hotel-error .error-detail'),
    })), { buttons: ['Try again'], detail: null }, 'one retry; a 500 has no connection line');
    assert.equal(await page.evaluate(() => document.querySelector('#hotel-title').disabled), false, 'field is editable again');
    await page.clickText('Try again', { within: 'button' });
    await until(() => apiCalls(page, 'POST', /^\/places$/).length === 2, '"Try again" re-sends the request');
    const bodies = page.requests.filter((r) => r.method === 'POST' && /\/places$/.test(r.url)).map((r) => r.postData);
    assert.equal(bodies[1], bodies[0], 'the same body');
    await page.waitFor(() => document.querySelector('form.form button[type=submit]').textContent === 'Continue'
      && !document.querySelector('#hotel-title').disabled && !document.querySelector('#category-group').disabled, { message: 'retry settled' });
    assert.equal(await page.evaluate(() => document.querySelector('#category-1').checked), true, 'the choice survives the failure');
    await page.waitForText("Couldn't create the business");
    // From the keyboard: the retry removes its own button; a new failure gives the focus to the new Try again.
    await page.evaluate(() => document.querySelector('#hotel-error button').focus());
    await page.press('Enter');
    await until(() => apiCalls(page, 'POST', /^\/places$/).length === 3, 'keyboard retry');
    await page.waitFor(() => document.activeElement?.matches('#hotel-error .error-block button'), { message: 'focus on the new Try again' });

    await page.evaluate(() => { const i = document.querySelector('#hotel-title'); i.select(); });
    await page.type('#hotel-title', uniq('Fine Hotel'));
    assert.equal(await page.evaluate(() => document.querySelector('#hotel-error').textContent), '', 'typing clears the error');
    await page.clickText('Continue');
    await page.waitForPath(OFFERS_PATH);
    assertNoJsErrors(page);
  });

  test('new hotel: 422 shows the server message, prefixed with the field, under the field; an existing name opens that hotel (200)', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, login } = await fresh(t);
    await login(2);
    await page.waitForPath(ANALYTICS_PATH); // one business: the sign-in link opens its answers (Р3)
    await page.goto(`${mock.base}/admin/`);
    await page.waitForText('Your businesses');
    await page.clickText('Add another business');
    await page.waitForText('What are we checking?');
    await pickCategory(page, 'Hotel');
    let stub = true;
    await page.route(/\/api\/v2\/places$/, (req) => (req.method === 'POST' && stub
      ? { status: 422, body: { errors: { title: ['is too long (maximum is 255 characters)'] } } } : null));
    await page.type('#hotel-title', 'The Ned');
    await page.clickText('Continue');
    await page.waitFor(() => document.querySelector('#hotel-error').textContent === 'Name is too long (maximum is 255 characters)',
      { message: '422 message not shown' });
    assert.equal(await page.evaluate(() => document.activeElement?.id), 'hotel-title', 'focus back on the field');
    stub = false;
    await page.clickText('Continue');
    await page.waitForPath('/admin/hotels/12/offers');
    await page.waitForText('Dog-friendly');
    assertNoJsErrors(page);
  });

  test('offers: Save without changes sends nothing and opens analytics; "Edit what you offer" comes back', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, login } = await fresh(t);
    const token = await signIn({ page, login }, 2);
    await page.goto(`${mock.base}/admin/hotels/12/offers`);
    const s = offersDriver(page, mock, token, { id: 12 });
    await page.waitForText('2 selected');
    assert.deepEqual(await s.rows(), [{ title: 'Dog-friendly', ticked: true }, { title: 'Rooftop bar', ticked: true }]);
    assert.equal(await page.evaluate(() => document.querySelector('main h1').textContent), 'The Ned');
    assert.equal(await page.evaluate(() => document.querySelector('fieldset.group')?.getAttribute('aria-label')), 'What do you offer?');
    await s.save();
    await page.waitForPath(ANALYTICS_PATH);
    assert.equal(await page.evaluate(() => location.search.startsWith('?place=12')), true);
    assert.deepEqual(offeringWrites(page), []);
    const a = await waitChart(page, { place: 12, offering: 1 });
    assert.deepEqual(a.offersLink, { text: 'Edit what you offer', href: '/admin/hotels/12/offers', cls: 'link col-link' });
    await page.clickText('Edit what you offer');
    await page.waitForPath('/admin/hotels/12/offers');
    await page.waitForText('2 selected');
    assertNoJsErrors(page);
  });

  test('offers of an unknown or foreign hotel → "Business not found" + "Back to start"', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, login } = await fresh(t);
    await login(1);
    await page.waitForPath('/admin/hotels/new');
    for (const id of [12, 999999]) {
      await page.goto(`${mock.base}/admin/hotels/${id}/offers`);
      await page.waitForText('Business not found');
      assert.equal(await page.evaluate(() => document.querySelector('main h1').textContent), 'Business not found');
      assert.ok((await page.text()).includes('Back to start'));
      assert.deepEqual(offeringWrites(page), []);
    }
    assertNoJsErrors(page);
  });

  test('old run/results routes and unknown paths fall back to the start screen', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, login } = await fresh(t);
    await signIn({ page, login }, 2);
    for (const p of ['/admin/hotels/12/run', '/admin/hotels/12/results', '/admin/nope']) {
      await page.goto(`${mock.base}${p}`);
      await page.waitForPath('/admin/');
      await page.waitForText('Your businesses');
    }
    assert.ok(!apiCalls(page, null, /runs|results|features/).length, 'no v1.0 endpoints are called');
    assertNoJsErrors(page);
  });

  test('analytics and new-hotel paths with a trailing slash; history back re-renders analytics', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, login } = await fresh(t);
    await signIn({ page, login }, 2);
    await page.goto(`${mock.base}/admin/analytics/?place=12&offering=2`);
    const a = await waitChart(page, { place: 12, offering: 2 });
    assert.deepEqual(pressedText(a.offerings), ['Rooftop bar']);
    await page.goto(`${mock.base}/admin/hotels/new/`);
    await page.waitForText('What are we checking?');
    await page.evaluate(() => history.back());
    await page.waitForPath(/^\/admin\/analytics/);
    await waitChart(page, { offering: 2 });
    assertNoJsErrors(page);
  });

  test('offers: a network error on Save names the option, adds the connection line and keeps the ticks (Р6)', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, login } = await fresh(t);
    const token = await signIn({ page, login }, 2);
    await page.goto(`${mock.base}/admin/hotels/12/offers`);
    const s = offersDriver(page, mock, token, { id: 12 });
    await page.waitForText('2 selected');
    await page.route(/\/api\/v2\/offerings$/, (req) => (req.method === 'POST' ? { fail: true } : null));
    await s.add('Late checkout');
    await s.save();
    await s.waitSaveError("Couldn't save \u201cLate checkout\u201d. Your ticks are kept; press Save and continue to try again.\nCheck your internet connection.");
    assert.deepEqual(await s.titles(), ['Dog-friendly', 'Rooftop bar']);
    assert.deepEqual(await s.rows(), [
      { title: 'Dog-friendly', ticked: true }, { title: 'Rooftop bar', ticked: true }, { title: 'Late checkout', ticked: true },
    ], 'the ticks stay as the owner left them');
    assert.equal(await s.counter(), '3 selected · 1 not saved');
    assert.equal((await s.saveButton()).disabled, false, 'retry is possible');
    assertNoJsErrors(page);
  });
});
