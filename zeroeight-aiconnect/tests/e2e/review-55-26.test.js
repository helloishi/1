// Review of build 55-26 (29 Oct 2026), package B2: one test per confirmed bug, each failing on build 55-26
// (FRONT_DIR=<copy of 55-26>), plus J4 (a mock hook: since 5 Nov 2026 INACTIVE_UNANSWERED=1, an inactive question with no answers).
// Seed: company 2 → "The Ned" (12, its only business): offering 1 "Dog-friendly" (questions 1, 2 active; 3 inactive),
// 2 "Rooftop bar" (4, 5 active; 6 inactive; 7 active, added today); nine suggestions, five shown ("Rooftop pool",
// "Vaulted bar in the old bank hall", "Spa and gym", "Late-night dining", "Members' club").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, TEST_TIMEOUT } from './fixture.js';
import { apiCalls, signIn, offersDriver, offeringWrites, failOnce, waitChart, chartQueries, readAnalytics, ANALYTICS_PATH, chooseLanguage } from './ui.js';
import { readSuggest, addBtn } from './suggest.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SEC = 'section.suggest';
const OFFERINGS = /\/api\/v2\/offerings$/;

// A route that holds the first `method` request until release() (then lets it through, or answers `answer(req)`).
async function hold(page, re, method, answer = null) {
  let release;
  const gate = new Promise((r) => { release = r; });
  let left = 1;
  await page.route(re, async (req) => {
    if (req.method !== method || !left) return null;
    left -= 1;
    await gate;
    return answer ? answer(req) : null;
  });
  return () => release();
}

async function nedOffers(fresh, t, { before = null } = {}) {
  const ctx = await fresh(t);
  const { page, mock } = ctx;
  const token = await signIn(ctx, 2);
  if (before) await before(page, mock, token);
  page.requests.length = 0;
  await page.goto(`${mock.base}/admin/hotels/12/offers`);
  await page.waitFor(() => document.querySelector('.own-form:not(.own-rename) input') && !document.querySelector('main > .skeleton'), { message: 'offers screen' });
  await page.waitFor(() => document.querySelector('section.suggest li.suggest-item'), { message: 'suggestions drawn' });
  return { ...ctx, token, ...offersDriver(page, mock, token, { id: 12 }) };
}
const addOf = (page, title) => addBtn(page, title, SEC);
const suggestState = (page, title) => page.evaluate((w) => {
  const li = [...document.querySelectorAll('section.suggest li.suggest-item')].find((x) => x.querySelector('.suggest-title').textContent === w);
  return li ? (li.querySelector('button.suggest-add')?.textContent ?? li.querySelector('.suggest-error')?.textContent) : null;
}, title);
const waitSuggest = (page, title, state) => page.waitFor((w, s) => {
  const li = [...document.querySelectorAll('section.suggest li.suggest-item')].find((x) => x.querySelector('.suggest-title').textContent === w);
  const b = li?.querySelector('button.suggest-add');
  return (b ? b.textContent : li?.querySelector('.suggest-error')?.textContent) === s;
}, { message: `${title}: ${state}`, timeout: 5000 }, title, state);

// The analytics page of The Ned and its questions editor.
async function ned(fresh, t, query = '?place=12&offering=1&question=1&llm=1', opts = {}) {
  const ctx = await fresh(t, opts);
  const token = await signIn(ctx, 2);
  await ctx.page.goto(`${ctx.mock.base}/admin/analytics${query}`);
  await waitChart(ctx.page);
  ctx.page.requests.length = 0;
  return { ...ctx, token };
}
const qCalls = (page) => page.requests.filter((r) => /\/api\/v2\/questions/.test(r.url)).map((r) => `${r.method} ${new URL(r.url).pathname.replace('/api/v2', '')}`);
// Contract 2.0.0 c:351-356 (question: ":language_id, *обязательно"): the mock serves the sample's two languages
// (c:590-598), so the Add form chooses none in advance; every opening chooses English, as a user would.
const openEditor = async (page) => {
  await page.click('.edit-questions');
  await page.waitFor(() => document.querySelector('dialog.questions-dialog')?.open, { message: 'editor open' });
  await chooseLanguage(page, 'English');
};
const closeEditor = async (page) => {
  await page.click('.questions-dialog .dialog-close');
  await page.waitFor(() => !document.querySelector('dialog.questions-dialog'), { message: 'editor closed' });
};
const editor = (page) => page.evaluate(() => {
  const d = document.querySelector('dialog.questions-dialog');
  if (!d) return null;
  return {
    rows: [...d.querySelectorAll('li.qe-row')].map((r) => [Number(r.dataset.q), r.querySelector('.qe-text')?.textContent ?? null, r.querySelector('.qe-status-mark:not(.qe-badges)')?.textContent ?? null]), // 1.8.1 badges: data, not a mark
    status: d.querySelector('.qe-status')?.textContent ?? null,
    addError: d.querySelector('#qe-add-error')?.textContent ?? null,
    editError: d.querySelector('#qe-edit-error')?.textContent ?? null,
    editValue: d.querySelector('.qe-edit input')?.value ?? null,
    editHint: d.querySelector('#qe-edit-hint')?.textContent ?? null,
    deleteError: d.querySelector('#qe-delete-error')?.textContent ?? null,
    confirm: d.querySelector('.qe-confirm') ? [...d.querySelectorAll('.qe-confirm p')].map((p) => p.textContent).filter(Boolean) : null,
    retry: [...d.querySelectorAll('.qe-retry')].filter((b) => !b.hidden).map((b) => b.textContent),
  };
});
const status = (page, text) => page.waitFor((w) => document.querySelector('dialog.questions-dialog .qe-status')?.textContent === w,
  { message: `status "${text}"`, timeout: 5000 }, text);
// After Add (the words after "Question added." are B1's; the test is about the line going away).
const addedStatus = (page) => page.waitFor(() => /^Question added\./.test(document.querySelector('dialog.questions-dialog .qe-status')?.textContent || ''),
  { message: 'status "Question added…"', timeout: 5000 });
const fill = async (page, sel, value) => {
  await page.evaluate((s) => { const el = document.querySelector(s); el.value = ''; el.dispatchEvent(new Event('input', { bubbles: true })); }, sel);
  await page.type(sel, value);
};

e2eSuite('e2e: review of build 55-26 (package B2)', (fresh) => {
  test('F-D1: while a suggestion\'s POST is on its way its title is taken: "Add your own" and Rename refuse it (any case); the reply makes one row; Save sends nothing more; the server has one', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page, rows, typeAdd, openRename, setRename, titles, save, waitAnalytics } = await nedOffers(fresh, t);
    const release = await hold(page, OFFERINGS, 'POST');
    await page.click(await addOf(page, 'Spa and gym'));
    await waitSuggest(page, 'Spa and gym', 'Adding…');
    await typeAdd('spa and  GYM');
    await page.click('.own-form:not(.own-rename) button[type=submit]');
    assert.equal(await page.evaluate(() => document.querySelector('#add-error').textContent), '“spa and  GYM” is already in the list');
    assert.deepEqual((await rows()).map((r) => r.title), ['Dog-friendly', 'Rooftop bar'], 'no row from "Add your own"');
    await openRename('Rooftop bar');
    await setRename('Spa and gym');
    await page.click('.own-rename button[type=submit]');
    assert.equal(await page.evaluate(() => document.querySelector('#rename-error')?.textContent), '“Spa and gym” is already in the list');
    await page.press('Escape');
    await page.waitFor(() => !document.querySelector('.own-rename'), { message: 'rename closed' });
    release();
    await waitSuggest(page, 'Spa and gym', 'Added');
    assert.deepEqual((await rows()).map((r) => r.title), ['Dog-friendly', 'Rooftop bar', 'Spa and gym'], 'one row');
    page.requests.length = 0;
    await save();
    await waitAnalytics();
    assert.deepEqual(offeringWrites(page), [], 'Save has nothing to send');
    assert.deepEqual((await titles()).filter((x) => /spa and gym/i.test(x)), ['Spa and gym'], 'one offering on the server');
    assertNoJsErrors(page);
  });

  test('F-F2: the focus on a row\'s tick or Rename when the suggestion\'s reply redraws the list: the same control of the same row, not the body', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await nedOffers(fresh, t);
    const focusOf = () => page.evaluate(() => {
      const ae = document.activeElement;
      const row = ae?.closest?.('label.check-row');
      return row ? [row.querySelector('.check-title').textContent, ae.matches('input.check') ? 'tick' : ae.matches('.row-action') ? 'rename' : ae.tagName] : ae?.tagName;
    });
    let release = await hold(page, OFFERINGS, 'POST');
    await page.click(await addOf(page, 'Spa and gym'));
    await waitSuggest(page, 'Spa and gym', 'Adding…');
    await page.evaluate(() => [...document.querySelectorAll('label.check-row')].find((l) => l.querySelector('.check-title').textContent === 'Rooftop bar').querySelector('input.check').focus());
    release();
    await waitSuggest(page, 'Spa and gym', 'Added');
    assert.deepEqual(await focusOf(), ['Rooftop bar', 'tick']);
    release = await hold(page, OFFERINGS, 'POST');
    await page.click(await addOf(page, 'Rooftop pool'));
    await waitSuggest(page, 'Rooftop pool', 'Adding…');
    await page.evaluate(() => [...document.querySelectorAll('label.check-row')].find((l) => l.querySelector('.check-title').textContent === 'Dog-friendly').querySelector('.row-action').focus());
    release();
    await waitSuggest(page, 'Rooftop pool', 'Added');
    assert.deepEqual(await focusOf(), ['Dog-friendly', 'rename']);
    assertNoJsErrors(page);
  });

  test('F-S3b: the row takes the title the server saved (it tidied it), so screen and server agree; Save sends nothing', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page, rows } = await nedOffers(fresh, t);
    await page.route(OFFERINGS, (req) => (req.method === 'POST' ? { status: 201, body: {
      id: 901, title: 'Spa & Gym', place_id: 12, created_at: '2026-10-29T10:00:00Z', updated_at: '2026-10-29T10:00:00Z',
    } } : null));
    await page.click(await addOf(page, 'Spa and gym'));
    await waitSuggest(page, 'Spa and gym', 'Added');
    assert.deepEqual((await rows()).map((r) => [r.title, r.ticked]), [['Dog-friendly', true], ['Rooftop bar', true], ['Spa & Gym', true]]);
    assert.equal(await page.evaluate(() => document.querySelector('section.suggest .suggest-status').textContent.includes('Spa & Gym')), true);
    assertNoJsErrors(page);
  });

  test('C-2 / F-422: a suggestion\'s 422 shows the server\'s words from any key or a bare "error"; "It may already be in What you offer" only for a 422 with nothing readable; Save\'s 422 likewise', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page, typeAdd, save, waitSaveError } = await nedOffers(fresh, t);
    const replies = [
      { status: 422, body: { errors: { base: ['Offerings are limited to 20 per business'] } } },
      { status: 422, body: { error: 'Offer limit reached' } },
      { status: 422, body: {} },
    ];
    await page.route(OFFERINGS, (req) => (req.method === 'POST' ? replies.shift() || null : null));
    await page.click(await addOf(page, 'Rooftop pool'));
    await waitSuggest(page, 'Rooftop pool', 'Offerings are limited to 20 per business');
    await page.click(await addOf(page, 'Spa and gym'));
    await waitSuggest(page, 'Spa and gym', 'Offer limit reached');
    await page.click(await addOf(page, 'Late-night dining'));
    await waitSuggest(page, 'Late-night dining', 'Couldn\'t add “Late-night dining”. It may already be in What you offer.');
    // Save: a "base" message as it is.
    await failOnce(page, OFFERINGS, 'POST', { status: 422, body: { errors: { base: ['This business is archived'] } } });
    await typeAdd('Valet parking');
    await page.click('.own-form:not(.own-rename) button[type=submit]');
    await save();
    await waitSaveError('This business is archived');
    assertNoJsErrors(page);
  });

  test('C-2: the questions editor shows a 422\'s "base" message and a bare "error" as the server put them; "Please check the question." only for nothing readable', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(fresh, t);
    await openEditor(page);
    await failOnce(page, /\/api\/v2\/questions$/, 'POST', { status: 422, body: { errors: { base: ['Questions are limited to 10 per offer'] } } });
    await page.type('#qe-add-input', 'Do you take two dogs?');
    await page.press('Enter');
    await page.waitFor(() => document.querySelector('#qe-add-error')?.textContent === 'Questions are limited to 10 per offer', { message: 'base 422', timeout: 5000 });
    await failOnce(page, /\/api\/v2\/questions\/2$/, 'PATCH', { status: 422, body: { error: 'Question is locked' } });
    await page.click('li.qe-row[data-q="2"] .qe-edit');
    await fill(page, '.qe-edit input', 'Is there a dog bowl in the bar?');
    await page.press('Enter');
    await page.waitFor(() => document.querySelector('#qe-edit-error')?.textContent === 'Question is locked', { message: 'bare error 422', timeout: 5000 });
    assertNoJsErrors(page);
  });

  test('C-1: a 404 on PATCH / DELETE of a question GET /questions still lists is a failure ("Couldn\'t save / delete the question.", Try again, the typed text kept); only one no longer listed is "removed elsewhere" / deleted', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, token } = await ned(fresh, t);
    await openEditor(page);
    const NOT_FOUND = { status: 404, body: { error: 'Not Found' } };
    // PATCH 404, the question still there (a backend that won't let this user change it).
    await failOnce(page, /\/api\/v2\/questions\/2$/, 'PATCH', NOT_FOUND);
    await page.click('li.qe-row[data-q="2"] .qe-edit');
    await fill(page, '.qe-edit input', 'Is there a dog bowl in the room?');
    await page.press('Enter');
    await page.waitFor(() => document.querySelector('#qe-edit-error')?.textContent, { message: 'PATCH 404 shown', timeout: 5000 });
    let e = await editor(page);
    assert.deepEqual([e.editError, e.retry, e.editValue, e.status], ["Couldn't save the question.", ['Try again'], 'Is there a dog bowl in the room?', '']);
    assert.ok(e.rows.some(([id]) => id === 2), 'still listed');
    assert.deepEqual(qCalls(page), ['PATCH /questions/2', 'GET /questions'], 'the list read once to decide');
    page.requests.length = 0;
    await page.click('.qe-edit .qe-retry');
    await status(page, 'Question saved.');
    assert.deepEqual(qCalls(page), ['PATCH /questions/2', 'GET /questions']);
    // DELETE 404, still there.
    page.requests.length = 0;
    await failOnce(page, /\/api\/v2\/questions\/1$/, 'DELETE', NOT_FOUND);
    await page.click('li.qe-row[data-q="1"] .qe-delete');
    await page.click('.qe-confirm-delete');
    await page.waitFor(() => document.querySelector('#qe-delete-error')?.textContent, { message: 'DELETE 404 shown', timeout: 5000 });
    e = await editor(page);
    assert.deepEqual([e.deleteError, e.retry, e.status], ["Couldn't delete the question.", ['Try again'], '']);
    assert.ok(e.rows.some(([id]) => id === 1), 'still listed');
    assert.equal((await mock.questionsFor(token, 1)).some((x) => x.id === 1), true);
    await page.click('.qe-confirm .qe-retry');
    await status(page, 'Question deleted.');
    // PATCH 404, really gone: "removed elsewhere", the form closed, one GET.
    page.requests.length = 0;
    await page.click('li.qe-row[data-q="2"] .qe-edit');
    await fill(page, '.qe-edit input', 'Is there a dog bowl at the door?');
    assert.equal((await mock.api('DELETE', '/questions/2', { token })).status, 204);
    await page.press('Enter');
    await status(page, 'This question was removed elsewhere.');
    e = await editor(page);
    assert.deepEqual([e.editError, e.rows.some(([id]) => id === 2)], [null, false]);
    assert.deepEqual(qCalls(page), ['PATCH /questions/2', 'GET /questions']);
    assertNoJsErrors(page);
  });

  test('UX-2: the status line of an earlier write goes when a field error, an Edit or a Delete confirmation appears', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(fresh, t);
    await openEditor(page);
    await page.type('#qe-add-input', 'Do you have a dog sitter?');
    await page.press('Enter');
    await addedStatus(page);
    await page.type('#qe-add-input', 'do you have a dog sitter');
    await page.press('Enter');
    let e = await editor(page);
    assert.deepEqual([e.addError, e.status], ['“do you have a dog sitter” is already in the list', '']);
    await fill(page, '#qe-add-input', 'Is there a dog park nearby?');
    await page.press('Enter');
    await addedStatus(page);
    await page.click('li.qe-row[data-q="1"] .qe-edit');
    assert.equal((await editor(page)).status, '', 'Edit');
    await page.click('.qe-cancel');
    await fill(page, '#qe-add-input', 'Can dogs come to breakfast?');
    await page.press('Enter');
    await addedStatus(page);
    await page.click('li.qe-row[data-q="1"] .qe-delete');
    e = await editor(page);
    assert.deepEqual([e.confirm?.[0], e.status], ['Delete this question?', ''], 'Delete');
    assertNoJsErrors(page);
  });

  test('F-S7: a write that ends well after its editor was closed tells the editor of that offer opened again', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(fresh, t);
    await openEditor(page);
    const release = await hold(page, /\/api\/v2\/questions\/3$/, 'DELETE');
    await page.click('li.qe-row[data-q="3"] .qe-delete');
    await page.click('.qe-confirm-delete');
    await sleep(100);
    await closeEditor(page);
    await openEditor(page);
    release();
    await status(page, 'Question deleted.');
    assert.equal((await editor(page)).rows.some(([id]) => id === 3), false);
    assertNoJsErrors(page);
  });

  test('C-6: right after sign-in with one business, GET /places is asked once (the start screen\'s list goes to the analytics screen); a reload asks it again', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page, login } = await fresh(t);
    await login(2);
    await page.waitForPath(ANALYTICS_PATH);
    await waitChart(page);
    assert.equal(apiCalls(page, 'GET', /^\/places$/).length, 1);
    assert.equal((await readAnalytics(page)).sel.place, '12');
    page.requests.length = 0;
    await page.goto(await page.evaluate(() => location.href));
    await waitChart(page);
    assert.equal(apiCalls(page, 'GET', /^\/places$/).length, 1, 'a later visit reads the list itself');
    assertNoJsErrors(page);
  });

  test('J4 → 5 Nov 2026 (INACTIVE_UNANSWERED=1): a paused question with no answers anywhere: "Paused" in step 2, step 4 loads it (one request) and says "Paused" / "No answers yet.", the edit hint and the delete line about collected answers, the matrix loads its pairs and reads "Paused" across the assistants', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, token } = await ned(fresh, t, '?place=12&offering=1&question=3&llm=1', { env: { INACTIVE_UNANSWERED: '1' } });
    const answers = await mock.api('GET', '/analytics_data.json?place_id=12&question_id=3&llm_id=1', { token });
    assert.deepEqual(answers.data, [], 'the hook: question 3 has no answers');
    page.requests.length = 0;
    await page.goto(await page.evaluate(() => location.href));
    const a = await waitChart(page);
    assert.deepEqual(a.questions.map((x) => [x.text, x.paused ?? false, x.tonight ?? false, x.pressed]).at(-1), ['Old question about Dog-friendly', true, false, 'true']);
    assert.match(a.chartText, /Paused\n+AI check isn't asking this question now\. No answers yet\./);
    assert.doesNotMatch(a.chartText, /Asked tonight/);
    assert.equal(a.hasChart, false);
    assert.deepEqual(chartQueries(page).map((x) => `${x.question_id}:${x.llm_id}`), ['3:1'], 'loaded like an active question');
    await openEditor(page);
    assert.deepEqual((await editor(page)).rows.find(([id]) => id === 3), [3, 'Old question about Dog-friendly', 'Paused']);
    await page.click('li.qe-row[data-q="3"] .qe-edit');
    assert.equal((await editor(page)).editHint, 'Answers already collected may stay with this question, though they were given to the earlier wording.');
    await page.click('.qe-cancel');
    await page.click('li.qe-row[data-q="3"] .qe-delete');
    assert.deepEqual((await editor(page)).confirm, ['Delete this question?', 'Answers already collected for it may no longer be shown.']);
    await page.click('.qe-keep');
    await closeEditor(page);
    page.requests.length = 0;
    await page.click('.compare-all');
    await page.waitFor(() => { const d = document.querySelector('dialog.matrix-dialog'); return d && !d.querySelector('.is-loading') && !d.querySelector('.sheet-cancel'); }, { message: 'matrix loaded' });
    const idle = await page.evaluate(() => [...document.querySelectorAll('dialog tr.matrix-row-idle')].map((tr) => [tr.className, tr.querySelector('th').textContent,
      [...tr.querySelectorAll('td')].map((td) => [td.className, td.getAttribute('colspan'), td.textContent])]));
    assert.deepEqual(idle, [['matrix-row-paused matrix-row-idle', 'Old question about Dog-friendly', [['matrix-cell is-inactive', '3', 'Paused']]]],
      'one "Paused" across the assistants (and their total, 55-33); the tag under the text goes (said once)');
    assert.equal(await page.evaluate(() => document.querySelector('.matrix-note').hidden), true, 'no "No answers yet" footnote for it');
    assert.deepEqual(chartQueries(page).map((x) => `${x.question_id}:${x.llm_id}`).sort(), ['1:1', '1:2', '2:1', '2:2', '3:2'], 'its pairs are loaded too (3:1 from memory)');
    assertNoJsErrors(page);
  });
});
