// New place form, contract 1.2.0: GET /categories.json → radios in API order → POST /places {title, category_id, notes}.
// Load errors, empty and broken lists, one category, 422 shapes, busy state and keyboard use.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, uniq, makeJwt, TEST_TIMEOUT } from './fixture.js';
import { apiCalls, until, pickCategory, OFFERS_PATH } from './ui.js';

const CATEGORIES = /\/api\/v2\/categories(\.json)?$/;
const PLACES = /\/api\/v2\/places$/;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const row = (id, title, code = title.toLowerCase()) => ({
  id, code, created_at: '2026-10-20T15:37:36.585Z', title, updated_at: '2026-10-20T15:37:36.585Z',
});

// What the form shows right now.
const readForm = (page) => page.evaluate(() => {
  const radios = [...document.querySelectorAll('#category-group input[type=radio]')];
  return {
    hasForm: !!document.querySelector('#hotel-title'),
    labels: [...document.querySelectorAll('#category-group label.check-row')].map((l) => l.innerText.trim()),
    values: radios.map((r) => r.value),
    checked: radios.filter((r) => r.checked).map((r) => r.value),
    categoryError: document.querySelector('#category-error')?.textContent ?? null,
    nameError: document.querySelector('#hotel-error')?.textContent ?? null,
    active: document.activeElement?.id || document.activeElement?.tagName,
    placeholder: document.querySelector('#hotel-title')?.placeholder ?? null,
    continueDisabled: document.querySelector('form.form button[type=submit]')?.disabled ?? null,
    text: document.querySelector('main').innerText,
  };
});
const placePosts = (page) => page.requests.filter((r) => r.method === 'POST' && PLACES.test(new URL(r.url).pathname));

e2eSuite('e2e: new place categories', (fresh) => {
  test('GET /categories.json 500, then a network error: "Couldn\'t load this page", no form; Try again loads it', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page, login } = await fresh(t);
    let mode = '500';
    await page.route(CATEGORIES, () => (mode === '500' ? { status: 500, body: { error: 'boom' } } : mode === 'fail' ? { fail: true } : null));
    await login(1);
    await page.waitForPath('/admin/hotels/new');
    await page.waitForText("Couldn't load this page");
    assert.equal((await readForm(page)).hasForm, false, 'no form without categories');
    mode = 'fail';
    await page.clickText('Try again', { within: 'button' });
    await until(() => apiCalls(page, 'GET', /^\/categories/).length === 2, 'Try again re-requests the list');
    await page.waitForText("Couldn't load this page");
    assert.equal((await readForm(page)).hasForm, false);
    mode = null;
    await page.clickText('Try again', { within: 'button' });
    await page.waitForText('What are we checking?');
    assert.deepEqual((await readForm(page)).labels, ['Hotel', 'Cafe', 'Restaurant', 'Company']);
    assert.equal(placePosts(page).length, 0);
    assertNoJsErrors(page);
  });

  test('empty list (CATEGORIES=empty): "No categories available yet" + Try again, nothing to submit', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page, login } = await fresh(t, { env: { CATEGORIES: 'empty' } });
    await login(1);
    await page.waitForText('No categories available yet');
    const f = await readForm(page);
    assert.equal(f.hasForm, false);
    assert.equal(await page.evaluate(() => document.querySelector('form.form')), null, 'no place form');
    await page.clickText('Try again', { within: 'button' });
    await until(() => apiCalls(page, 'GET', /^\/categories/).length === 2, 'Try again re-requests the list');
    await page.waitForText('No categories available yet');
    assert.equal(placePosts(page).length, 0);
    assertNoJsErrors(page);
  });

  test('broken records are dropped (non-integer, unsafe, duplicate id); a blank title falls back to code, then "Category <id>"; text only', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page, login } = await fresh(t);
    const body = JSON.stringify([
      { id: '1', title: 'String id' }, null, 'x', { id: 1.5, title: 'Float' }, { title: 'No id' },
      { id: Number.MAX_SAFE_INTEGER + 1, title: 'Unsafe' },
      row(5, '  ', 'bar'), { id: 6, code: null, title: null }, row(5, 'Duplicate'), row(7, '<b>Bold</b>', 'x'),
    ]);
    await page.route(CATEGORIES, () => ({ status: 200, body }));
    await login(1);
    await page.waitForText('What are we checking?');
    const f = await readForm(page);
    assert.deepEqual(f.labels, ['bar', 'Category 6', '<b>Bold</b>']);
    assert.deepEqual(f.values, ['5', '6', '7']);
    assert.equal(await page.evaluate(() => document.querySelector('#category-group b')), null, 'titles are text, not HTML');
    await pickCategory(page, 'Category 6');
    assert.equal((await readForm(page)).placeholder, 'Category 6 name');
    assertNoJsErrors(page);
  });

  test('a list that is not an array, or has no usable record, counts as empty', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page, login } = await fresh(t);
    let body = { categories: [row(1, 'Hotel')] };
    await page.route(CATEGORIES, () => ({ status: 200, body }));
    await login(1);
    await page.waitForText('No categories available yet');
    body = [{ id: '1', title: 'Hotel' }, null];
    await page.clickText('Try again', { within: 'button' });
    await until(() => apiCalls(page, 'GET', /^\/categories/).length === 2, 'reloaded');
    await page.waitForText('No categories available yet');
    assert.equal((await readForm(page)).hasForm, false);
    assertNoJsErrors(page);
  });

  test('one category (CATEGORIES=single): shown and chosen, the name field has focus, typing enables Continue', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, login } = await fresh(t, { env: { CATEGORIES: 'single' } });
    const token = await login(1);
    await page.waitForText('What are we checking?');
    await page.waitFor(() => document.activeElement?.id === 'hotel-title', { message: 'name field not focused' });
    const f = await readForm(page);
    assert.deepEqual([f.labels, f.checked], [['Hotel'], ['1']]);
    assert.ok(await page.evaluate(() => document.querySelector('#category-1').getBoundingClientRect().height > 0), 'the radio is visible');
    assert.equal(f.placeholder, 'Hotel name');
    assert.equal(f.continueDisabled, true);
    const title = uniq('Single');
    await page.type('#hotel-title', title);
    assert.equal((await readForm(page)).continueDisabled, false);
    await page.press('Enter');
    await page.waitForPath(OFFERS_PATH);
    assert.equal(placePosts(page)[0].postData, JSON.stringify({ place: { title, category_id: 1, notes: '' } }));
    assert.equal((await mock.api('GET', '/places', { token })).data[0].category_id, 1);
    assertNoJsErrors(page);
  });

  test('several categories: no autofocus, Enter with a name but no category sends nothing', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page, login } = await fresh(t);
    await login(1);
    await page.waitForText('What are we checking?');
    await page.waitFor(() => document.querySelectorAll('#category-group input').length === 4);
    await sleep(200);
    const f = await readForm(page);
    assert.notEqual(f.active, 'hotel-title', 'the keyboard does not cover the choices');
    assert.equal(await page.evaluate(() => document.querySelector('#hotel-title').hasAttribute('autofocus')), false);
    await page.type('#hotel-title', 'Monmouth');
    await page.press('Enter');
    await page.evaluate(() => document.querySelector('form.form').requestSubmit()); // a script submit skips the disabled button
    await sleep(300);
    assert.equal(placePosts(page).length, 0, 'no POST without a category');
    assert.equal((await readForm(page)).continueDisabled, true);
    assertNoJsErrors(page);
  });

  test('422 {errors:{category_id}} from the mock: "Category must exist" under the categories, focus on the radio; another choice clears it', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, login } = await fresh(t);
    const real = await mock.api('GET', '/categories.json', { token: makeJwt(1) });
    await page.route(CATEGORIES, () => ({ status: 200, body: [row(99, 'Ghost'), ...real.data] }));
    await login(1);
    await page.waitForText('What are we checking?');
    await pickCategory(page, 'Ghost');
    await page.type('#hotel-title', uniq('Ghost place'));
    await page.clickText('Continue');
    await page.waitFor(() => document.querySelector('#category-error').textContent === 'Category must exist', { message: '422 not shown' });
    let f = await readForm(page);
    assert.equal(f.nameError, '');
    assert.equal(f.active, 'category-99', 'focus on the chosen radio');
    assert.equal(await page.evaluate(() => document.querySelector('#category-group').getAttribute('aria-describedby')), 'category-error');
    await pickCategory(page, 'Cafe');
    f = await readForm(page);
    assert.equal(f.categoryError, '', 'a new choice clears the error');
    assert.equal(apiCalls(page, 'GET', /^\/categories/).length, 1, 'the list is not reloaded after a 422');
    await page.clickText('Continue');
    await page.waitForPath(OFFERS_PATH);
    assert.equal(JSON.parse(placePosts(page)[1].postData).place.category_id, 2);
    assertNoJsErrors(page);
  });

  test('422 shapes: both fields in a hash, the staging list shape, "base" and a bare "error" as sent (review C-2), a body without errors', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page, login } = await fresh(t);
    let reply = null;
    await page.route(PLACES, (req) => (req.method === 'POST' ? reply : null));
    await login(1);
    await page.waitForText('What are we checking?');
    await pickCategory(page, 'Restaurant');
    await page.type('#hotel-title', 'Dishoom');
    const submit = async (body) => {
      reply = { status: 422, body };
      const n = placePosts(page).length;
      await page.clickText('Continue');
      await until(() => placePosts(page).length === n + 1, 'POST sent');
      await page.waitFor(() => !document.querySelector('#hotel-title').disabled, { message: 'form not released' });
      return readForm(page);
    };

    let f = await submit({ errors: { title: ['is too long (maximum is 255 characters)'], category_id: ['must exist'] } });
    assert.deepEqual([f.categoryError, f.nameError, f.active], ['Category must exist', 'Name is too long (maximum is 255 characters)', 'category-3']);

    f = await submit({ errors: { category: ['must exist'] } });
    assert.deepEqual([f.categoryError, f.nameError], ['Category must exist', ''], 'the old name message is cleared on resubmit');

    f = await submit({ errors: ['Air category must exist'] });
    assert.deepEqual([f.categoryError, f.nameError, f.active], ['Air category must exist', '', 'category-3']);
    assert.equal((f.text.match(/Air category must exist/g) || []).length, 1, 'shown once');

    f = await submit({ errors: ["Title can't be blank"] });
    assert.deepEqual([f.categoryError, f.nameError, f.active], ['', "Title can't be blank", 'hotel-title']);

    // The list shape with both subjects: every message is shown at once, each under its own field.
    f = await submit({ errors: ['Title is too long (maximum is 255 characters)', 'Air category must exist', 'Title has already been taken.'] });
    assert.deepEqual([f.categoryError, f.nameError, f.active],
      ['Air category must exist', 'Title is too long (maximum is 255 characters). Title has already been taken', 'category-3']);

    // Review C-2: a message on another key ("base" as it is) or a bare {"error": "…"} as the server put it; the general
    // words only for a body with nothing readable.
    f = await submit({ errors: { base: ['Businesses are limited to 5 per company'] } });
    assert.deepEqual([f.categoryError, f.nameError, f.active], ['', 'Businesses are limited to 5 per company', 'hotel-title']);
    f = await submit({ error: 'Unprocessable' });
    assert.deepEqual([f.categoryError, f.nameError, f.active], ['', 'Unprocessable', 'hotel-title']);
    f = await submit({});
    assert.deepEqual([f.categoryError, f.nameError, f.active], ['', 'Please check the field', 'hotel-title']);

    // The name error sits right under the input, before the hint.
    assert.equal(await page.evaluate(() => document.querySelector('#hotel-title').nextElementSibling?.id), 'hotel-error');

    await page.type('#hotel-title', 'x');
    assert.equal((await readForm(page)).nameError, '', 'typing clears the name error');
    assertNoJsErrors(page);
  });

  test('422 on the category, then a 500 and a network error: the stale category message goes away', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page, login } = await fresh(t);
    let reply = { status: 422, body: { errors: { category_id: ['must exist'] } } };
    await page.route(PLACES, (req) => (req.method === 'POST' ? reply : null));
    await login(1);
    await page.waitForText('What are we checking?');
    await pickCategory(page, 'Cafe');
    await page.type('#hotel-title', 'Monmouth Coffee');
    await page.clickText('Continue');
    await page.waitFor(() => document.querySelector('#category-error').textContent === 'Category must exist', { message: '422 not shown' });
    for (const next of [{ status: 500, body: { error: 'boom' } }, { fail: true }]) {
      reply = next;
      const n = placePosts(page).length;
      await page.clickText('Continue');
      await until(() => placePosts(page).length === n + 1, 'POST sent');
      await page.waitForText("Couldn't create the business");
      const f = await readForm(page);
      assert.equal(f.categoryError, '', 'no old category message next to the create error');
      assert.match(f.nameError, /Couldn't create the business/);
      assert.equal(/Check your internet connection\./.test(f.nameError), !!next.fail, 'the connection line on a network error only');
    }
    assertNoJsErrors(page);
  });

  test('one category that is not Hotel (routed [Cafe id 2]): chosen, labelled and sent as 2', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, login } = await fresh(t);
    await page.route(CATEGORIES, () => ({ status: 200, body: [row(2, 'Cafe')] }));
    const token = await login(1);
    await page.waitForText('What are we checking?');
    await page.waitFor(() => document.activeElement?.id === 'hotel-title', { message: 'name field not focused' });
    const f = await readForm(page);
    assert.deepEqual([f.labels, f.values, f.checked, f.placeholder], [['Cafe'], ['2'], ['2'], 'Cafe name']);
    const title = uniq('Monmouth');
    await page.type('#hotel-title', title);
    await page.press('Enter');
    await page.waitForPath(OFFERS_PATH);
    assert.equal(placePosts(page)[0].postData, JSON.stringify({ place: { title, category_id: 2, notes: '' } }));
    assert.equal((await mock.api('GET', '/places', { token })).data.find((p) => p.title === title).category_id, 2);
    assertNoJsErrors(page);
  });

  test('non-sequential ids (routed [10 Hotel, 3 Cafe, 42 Company]): the chosen record\'s id is sent, not its position', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, login } = await fresh(t);
    await page.route(CATEGORIES, () => ({ status: 200, body: [row(10, 'Hotel'), row(3, 'Cafe'), row(42, 'Company')] }));
    const token = await login(1);
    await page.waitForText('What are we checking?');
    assert.deepEqual((await readForm(page)).values, ['10', '3', '42']);
    await pickCategory(page, 'Cafe');
    assert.deepEqual((await readForm(page)).checked, ['3']);
    const title = uniq('Second Cafe');
    await page.type('#hotel-title', title);
    await page.clickText('Continue');
    await page.waitForPath(OFFERS_PATH);
    assert.equal(JSON.parse(placePosts(page)[0].postData).place.category_id, 3);
    const stored = (await mock.api('GET', '/places', { token })).data.find((p) => p.title === title);
    assert.equal(stored.category_id, 3, 'the mock stores the id that was sent');
    assertNoJsErrors(page);
  });

  test('CATEGORIES=error500 through the UI: load error, no form; Try again asks again and shows the form once the list loads', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page, login } = await fresh(t, { env: { CATEGORIES: 'error500' } });
    let pass = true;
    await page.route(CATEGORIES, () => (pass ? null : { status: 200, body: [row(1, 'Hotel'), row(2, 'Cafe')] }));
    await login(1);
    await page.waitForText("Couldn't load this page");
    assert.equal((await readForm(page)).hasForm, false, 'no form without categories');
    await page.clickText('Try again', { within: 'button' });
    await until(() => apiCalls(page, 'GET', /^\/categories/).length === 2, 'Try again re-requests the list');
    await page.waitForText("Couldn't load this page");
    assert.equal((await readForm(page)).hasForm, false);
    pass = false;
    await page.clickText('Try again', { within: 'button' });
    await page.waitForText('What are we checking?');
    assert.deepEqual((await readForm(page)).labels, ['Hotel', 'Cafe']);
    assert.equal(placePosts(page).length, 0);
    assertNoJsErrors(page);
  });

  test('busy: radios and name disabled, "Creating…", a second submit sends nothing', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page, login } = await fresh(t);
    await page.route(PLACES, async (req) => {
      if (req.method === 'POST') await sleep(1200);
      return null;
    });
    await login(1);
    await page.waitForText('What are we checking?');
    await pickCategory(page, 'Company');
    await page.type('#hotel-title', uniq('Busy Ltd'));
    await page.clickText('Continue');
    await page.waitFor(() => document.querySelector('form.form button[type=submit]').textContent === 'Creating\u2026', { message: 'not busy' });
    const busy = await page.evaluate(() => ({
      group: document.querySelector('#category-group').disabled,
      radios: [...document.querySelectorAll('#category-group input')].every((r) => r.matches(':disabled')),
      name: document.querySelector('#hotel-title').disabled,
      button: document.querySelector('form.form button[type=submit]').disabled,
    }));
    assert.deepEqual(busy, { group: true, radios: true, name: true, button: true });
    await page.evaluate(() => { const f = document.querySelector('form.form'); f.requestSubmit(); f.requestSubmit(); });
    await page.waitForPath(OFFERS_PATH, { timeout: 15000 });
    assert.equal(placePosts(page).length, 1, 'one POST /places');
    assert.equal(JSON.parse(placePosts(page)[0].postData).place.category_id, 4);
    assertNoJsErrors(page);
  });

  test('keyboard: Tab into the group, arrows change the choice, Tab goes on to the name', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page, login } = await fresh(t);
    await login(1);
    await page.waitForText('What are we checking?');
    await page.waitFor(() => document.querySelectorAll('#category-group input').length === 4);
    await page.evaluate(() => document.querySelector('.signout button').focus());
    await page.press('Tab');
    assert.equal((await readForm(page)).active, 'category-1', 'Tab lands on the first radio');
    await page.press('ArrowDown');
    let f = await readForm(page);
    assert.deepEqual([f.active, f.checked, f.placeholder], ['category-2', ['2'], 'Cafe name']);
    await page.press('ArrowDown');
    await page.press('ArrowUp');
    f = await readForm(page);
    assert.deepEqual([f.active, f.checked], ['category-2', ['2']]);
    await page.press('Tab');
    assert.equal((await readForm(page)).active, 'hotel-title', 'one Tab stop for the whole group');
    await page.type('#hotel-title', uniq('Keyboard Cafe'));
    await page.press('Enter');
    await page.waitForPath(OFFERS_PATH);
    assert.equal(JSON.parse(placePosts(page)[0].postData).place.category_id, 2);
    assertNoJsErrors(page);
  });

  test('401 on GET /categories.json → the sign-in screen', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page, login } = await fresh(t);
    await page.route(CATEGORIES, () => ({ status: 401, body: { error: 'Please sign in again' } }));
    await login(1);
    await page.waitForText('Your session has expired');
    assert.equal((await readForm(page).catch(() => ({ hasForm: false }))).hasForm, false);
    assert.equal(await page.evaluate(() => document.querySelector('a.button')?.getAttribute('href')), '/users/sign_in');
    assert.deepEqual((await page.getCookies()).map((c) => c.name), [], 'the JWT cookie is gone');
    assertNoJsErrors(page);
  });
});
