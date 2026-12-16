// tz-1.3.0 §B and §C (owner's decisions B and C, 28 Oct 2026; contract 1.3.1 c:172-179, params c:206-209):
// "Edit questions" under step 2 opens an editor of the chosen offer's questions — Add (POST /questions), Edit (PATCH
// /questions/:id), Delete (DELETE /questions/:id after a plain confirmation), each followed by one GET /questions and
// step 2 redrawn without a reload. Owner's decisions of 29 Oct 2026: a new question is created active (POST sends
// active: true; PATCH never sends it) and reads "Asked tonight" while it has no answers; an inactive question reads
// "Paused" (owner's decision (1) of 5 Nov 2026: seeded 3 and 6, or one created without the param) and is loaded and
// charted like the others. More: asked-tonight.test.js, paused.test.js.
// Seed: company 2 → "The Ned" (12): offering 1 "Dog-friendly" (questions 1, 2 active; 3 inactive), 2 "Rooftop bar"
// (4, 5 active; 6 inactive; 7 active, added today, no answers); llms 1 gpt-4o and 2 claude-opus-5-5 active.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, uniq, makeJwt, TEST_TIMEOUT } from './fixture.js';
import { readAnalytics, waitChart, chartQueries, signIn, failOnce, delay, BOOM, chooseLanguage } from './ui.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const q = (place, question, llm) => ({ place_id: String(place), question_id: String(question), llm_id: String(llm) });

async function ned(fresh, t, query = '?place=12&offering=1&question=1&llm=1', opts = {}) {
  const ctx = await fresh(t, opts);
  const token = await signIn(ctx, 2);
  await ctx.page.goto(`${ctx.mock.base}/admin/analytics${query}`);
  await waitChart(ctx.page);
  ctx.page.requests.length = 0;
  return { ...ctx, token };
}

// The questions requests the page sent: [method, path, body].
const qWrites = (page) => page.requests.filter((r) => /\/api\/v2\/questions/.test(r.url))
  .map((r) => [r.method, new URL(r.url).pathname.replace('/api/v2', ''), r.postData ? JSON.parse(r.postData) : null]);
// Every API request the page sent, as "GET /languages", sorted (requests sent together may go in either order).
const apiList = (page) => page.requests.filter((r) => r.url.includes('/api/'))
  .map((r) => `${r.method} ${new URL(r.url).pathname.replace('/api/v2', '')}`).sort();
// Build 55-52 (1.8.1, kept by 2.0.0): the first opening of the editor on a page reads the Add form's two lists,
// GET /api/v2/languages (c:244) and GET /api/v2/dayphases (c:226), and nothing else; later openings read nothing.
const LOOKUPS = ['GET /dayphases', 'GET /languages'];

// Contract 2.0.0 c:351-356 (question: ":language_id, *обязательно"): the mock serves the sample's two languages
// (c:590-598), so the Add form chooses none in advance; every opening chooses English, as a user would, so that an
// Add sends language_id 1 (the choice does not move the focus).
const openEditor = async (page) => {
  await page.click('.edit-questions');
  await page.waitFor(() => document.querySelector('dialog.questions-dialog')?.open, { message: 'editor open' });
  await chooseLanguage(page, 'English');
};
const readEditor = (page) => page.evaluate(() => {
  const d = document.querySelector('dialog.questions-dialog');
  if (!d) return null;
  const ae = document.activeElement;
  const li = ae?.closest?.('li.qe-row');
  return {
    modal: d.matches(':modal'),
    labelledBy: d.getAttribute('aria-labelledby'),
    title: d.querySelector('#questions-dialog-title')?.textContent,
    context: d.querySelector('.sheet-context')?.textContent,
    intro: d.querySelector('.qe-intro')?.textContent,
    listLabel: d.querySelector('ul.qe-list')?.getAttribute('aria-labelledby') ?? null,
    rows: [...d.querySelectorAll('li.qe-row')].map((r) => ({
      id: Number(r.dataset.q),
      text: r.querySelector('.qe-text')?.textContent ?? r.querySelector('input')?.value,
      // 1.8.1 badges (.qe-badges: "Language: English", a time of day, days) are the question's data, not a status mark.
      mark: r.querySelector('.qe-status-mark:not(.qe-geo):not(.qe-badges)')?.textContent ?? null,
    })),
    labels: [...d.querySelectorAll('.qe-actions button')].map((b) => b.getAttribute('aria-label')),
    none: d.querySelector('.qe-none')?.textContent ?? null,
    addLabel: d.querySelector('label[for="qe-add-input"]')?.textContent,
    addHint: d.querySelector('#qe-add-hint')?.textContent,
    addDescribed: d.querySelector('#qe-add-input')?.getAttribute('aria-describedby'),
    addValue: d.querySelector('#qe-add-input')?.value,
    addError: d.querySelector('#qe-add-error')?.textContent ?? null,
    addButton: d.querySelector('.qe-add-button')?.textContent,
    editError: d.querySelector('#qe-edit-error')?.textContent ?? null,
    editHint: d.querySelector('#qe-edit-hint')?.textContent ?? null,
    editDescribed: d.querySelector('.qe-edit input')?.getAttribute('aria-describedby') ?? null,
    confirm: d.querySelector('.qe-confirm') ? [...d.querySelectorAll('.qe-confirm p')].map((p) => p.textContent).filter(Boolean) : null,
    retry: [...d.querySelectorAll('.qe-retry')].filter((b) => !b.hidden).map((b) => b.textContent),
    disabled: [...d.querySelectorAll('[aria-disabled="true"]')].map((b) => b.textContent),
    status: d.querySelector('.qe-status')?.textContent,
    focus: ae === d ? 'dialog' : ae?.id === 'qe-add-input' ? 'add-input' : ae?.matches?.('.qe-edit input') ? 'edit-input'
      : ae ? `${[...ae.classList].find((c) => c.startsWith('qe-')) || ae.tagName}${li ? `@${li.dataset.q}` : ''}` : null,
  };
});
const status = (page, text) => page.waitFor((t) => document.querySelector('dialog.questions-dialog .qe-status')?.textContent === t,
  { message: `status "${text}"` }, text);
// Types into a field from empty (the edit field starts with the question's text, selected).
const fill = async (page, sel, value) => {
  await page.evaluate((s) => { const el = document.querySelector(s); el.value = ''; el.dispatchEvent(new Event('input', { bubbles: true })); }, sel);
  await page.type(sel, value);
};
const step2 = (page) => page.evaluate(() => {
  const col = document.querySelector('#questions-title').closest('section');
  return {
    // 1.8.1 badges (.q-badges, "Language: English") are left out of the mark like the geo line (pinned in the Add test).
    questions: [...col.querySelectorAll('button.switch')].map((b) => `${(b.querySelector('.q-text') || b).textContent}${b.querySelector('.q-status:not(.q-geo):not(.q-badges)') ? ` [${b.querySelector('.q-status:not(.q-geo):not(.q-badges)').textContent}]` : ''}${b.getAttribute('aria-pressed') === 'true' ? ' *' : ''}`),
    links: [...col.querySelectorAll('.col-link')].map((b) => [b.tagName, b.className, b.textContent]),
  };
});

// Build 55-41, step 3: a geo question's "Asked from …" line (.q-geo / .qe-geo, the mock's question 2) is not a status
// mark: the helpers below leave it out; it is pinned in geo-55-41.test.js.
e2eSuite('e2e: questions editor and "Paused" (tz-1.3.0 §B, §C; owner\'s decisions of 29 Oct 2026)', (fresh) => {
  test('§B.1/§B.2 → 5 Nov 2026 (55-30): "Create a question" above "Compare all questions"; hover and focus send nothing, opening sends nothing; the dialog lists active then paused; Esc closes onto the link', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, token } = await ned(fresh, t);
    const s = await step2(page);
    // Owner's decision of 5 Nov 2026 (55-30): the link reads "Create a question" and stands above "Compare all
    // questions"; it opens the same editor (its title stays "Edit questions").
    assert.deepEqual(s.links, [['BUTTON', 'link col-link edit-questions', 'Create a question'], ['BUTTON', 'link col-link compare-all', 'Compare all questions']]);
    const box = await page.evaluate(() => {
      const r = document.querySelector('.edit-questions').getBoundingClientRect();
      const c = document.querySelector('.compare-all').getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, h: r.height, gap: c.top - r.bottom };
    });
    assert.ok(box.h >= 44, `a full tap target (${box.h})`);
    assert.ok(box.gap >= -0.5 && box.gap <= 0.5, `right above "Compare all questions" (${box.gap})`);
    await page.hoverAt(box.x, box.y);
    await page.evaluate(() => document.querySelector('.edit-questions').focus());
    await sleep(200);
    await openEditor(page);
    await sleep(200);
    assert.deepEqual(apiList(page), LOOKUPS, 'hover and focus send nothing; opening reads only the Add form\'s two lists');
    const all = await mock.questionsFor(token, 1);
    const e = await readEditor(page);
    assert.equal(e.modal, true);
    assert.equal(e.labelledBy, 'questions-dialog-title');
    assert.equal(e.title, 'Edit questions');
    assert.equal(e.context, 'The Ned · Dog-friendly');
    // Build 55-52 (1.8.1, texts.js qeIntro): a question may be asked in a time of day, or on some days only.
    assert.equal(e.intro, 'The questions AI check asks AI assistants about “Dog-friendly”. A new question is asked from tonight, or in the time of day you choose; answers appear on the chart after it is asked.');
    assert.equal(e.listLabel, 'questions-dialog-title');
    assert.deepEqual(e.rows, [...all.filter((x) => x.active), ...all.filter((x) => !x.active)]
      .map((x) => ({ id: x.id, text: x.text, mark: x.active ? null : 'Paused' })));
    assert.equal(e.rows.at(-1).id, 3);
    assert.deepEqual(e.labels.slice(0, 2), [`Edit “${all[0].text}”`, `Delete “${all[0].text}”`]);
    assert.deepEqual([e.addLabel, e.addHint, e.addDescribed, e.addButton], ['Add a question', 'As a customer would ask it.', 'qe-add-hint', 'Add']);
    assert.equal(e.focus, 'dialog', 'a list to read: the focus on the dialog');
    await page.press('Escape');
    await page.waitFor(() => !document.querySelector('dialog.questions-dialog'), { message: 'closed' });
    assert.equal(await page.evaluate(() => document.activeElement?.classList.contains('edit-questions')), true, 'the focus back on "Edit questions"');
    assert.deepEqual(apiList(page), LOOKUPS, 'closing sends nothing');
    assertNoJsErrors(page);
  });

  test('§B.4 Add (29 Oct 2026): exactly POST {"question":{text, offering_id, active: true}} and one GET /questions; the new one is "Asked tonight" with the active ones in the dialog and step 2, not chosen; field cleared, focus kept; no chart request', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, token } = await ned(fresh, t);
    await openEditor(page);
    await page.type('#qe-add-input', '  Can I bring a big dog to the bar?  ');
    await page.press('Enter');
    await status(page, 'Question added. AI assistants will be asked it tonight.');
    // 1.8.1 (kept by 2.0.0 c:355): + language_id, the language chosen (English = 1, c:590-598); "Any time" kept, so no
    // dayphase_id.
    assert.deepEqual(qWrites(page), [
      ['POST', '/questions', { question: { text: 'Can I bring a big dog to the bar?', offering_id: 1, active: true, language_id: 1 } }],
      ['GET', '/questions', null],
    ], 'trimmed text as typed, active: true, language_id; then one GET');
    assert.deepEqual(apiList(page), [...LOOKUPS, 'GET /questions', 'POST /questions'].sort(), 'nothing else');
    const created = (await mock.questionsFor(token, 1)).find((x) => x.text === 'Can I bring a big dog to the bar?');
    assert.equal(created.active, true, 'the mock honours active');
    const e = await readEditor(page);
    assert.deepEqual(e.rows.map((r) => [r.id, r.mark]), [[1, null], [2, null], [created.id, 'Asked tonight'], [3, 'Paused']]);
    assert.deepEqual([e.addValue, e.focus], ['', 'add-input']);
    // The language it was created with comes back as its badge (c:806-812 "language"), in the dialog and in step 2.
    assert.deepEqual(await page.evaluate((id) => [
      document.querySelector(`dialog.questions-dialog li.qe-row[data-q="${id}"] .qe-badges`)?.textContent ?? null,
      document.querySelector(`#questions-title`).closest('section').querySelector(`button.switch[data-focus="question-${id}"] .q-badges`)?.textContent ?? null,
    ], created.id), ['Language: English', 'Language: English']);
    const s = await step2(page);
    assert.deepEqual(s.questions.slice(2), ['Can I bring a big dog to the bar? [Asked tonight]', 'Old question about Dog-friendly [Paused]'],
      'step 2 redrawn without a reload');
    assert.ok(s.questions[0].endsWith(' *'), 'the choice stays on question 1');
    assert.equal((await readAnalytics(page)).sel.question, '1');
    assert.deepEqual(chartQueries(page), []);
    assertNoJsErrors(page);
  });

  test('§B.3: a blank text or a duplicate within the offer (any case, spaces, trailing ?.!) is refused at the field with no request; the message goes with the next keystroke', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, token } = await ned(fresh, t);
    const [first] = await mock.questionsFor(token, 1);
    await openEditor(page);
    await page.type('#qe-add-input', '   ');
    await page.click('.qe-add-button');
    let e = await readEditor(page);
    assert.deepEqual([e.addError, e.addDescribed, e.focus], ['Type a question.', 'qe-add-error qe-add-hint', 'add-input']);
    await page.type('#qe-add-input', 'x');
    e = await readEditor(page);
    assert.deepEqual([e.addError, e.addDescribed], ['', 'qe-add-hint'], 'gone with the next keystroke');
    const dup = `  ${first.text.toUpperCase().replace(/\?$/, '').replace(/ /g, '  ')} !`;
    await fill(page, '#qe-add-input', dup);
    await page.press('Enter');
    e = await readEditor(page);
    assert.equal(e.addError, `“${dup.trim()}” is already in the list`);
    // The paused one counts too; a question of the other offer does not.
    await fill(page, '#qe-add-input', 'old question about dog-friendly.');
    await page.press('Enter');
    assert.match((await readEditor(page)).addError, /is already in the list$/);
    // Edit: a duplicate of another question of the offer is refused too; its own text in another case is not one.
    await page.click(`li.qe-row[data-q="${first.id}"] .qe-edit`);
    assert.equal((await readEditor(page)).focus, 'edit-input');
    await fill(page, '.qe-edit input', 'Old question about Dog-friendly');
    await page.click('.qe-save');
    e = await readEditor(page);
    assert.deepEqual([e.editError, e.editDescribed], ['“Old question about Dog-friendly” is already in the list', 'qe-edit-error qe-edit-hint']);
    await fill(page, '.qe-edit input', '');
    await page.press('Enter');
    assert.equal((await readEditor(page)).editError, 'Type a question.');
    assert.deepEqual(qWrites(page), [], 'no request for any of them');
    assert.deepEqual(apiList(page), LOOKUPS, 'only the opening\'s two lists');
    assertNoJsErrors(page);
  });

  test('§B.4 Edit: unchanged text closes with no request; a new text is PATCH {"question":{text, offering_id}} + GET; the chosen question keeps its place and the chart its answers (no chart request), with the new words', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(fresh, t, '?place=12&offering=1&question=1&llm=1', { viewport: { width: 800, height: 900 } });
    await openEditor(page);
    await page.click('li.qe-row[data-q="1"] .qe-edit');
    let e = await readEditor(page);
    assert.equal(e.editHint, 'Answers already collected may stay with this question, though they were given to the earlier wording.', 'the hint');
    assert.equal(await page.evaluate(() => { const i = document.querySelector('.qe-edit input'); return [i.selectionStart, i.selectionEnd, i.value.length, i.getAttribute('aria-label')].join(); }),
      `0,${e.rows[0].text.length},${e.rows[0].text.length},Question`, 'the whole text selected; the field named "Question"');
    await page.click('.qe-save');
    e = await readEditor(page);
    assert.equal(e.focus, 'qe-edit@1', 'unchanged: closed, the focus on its Edit');
    assert.deepEqual(qWrites(page), []);
    await page.click('li.qe-row[data-q="1"] .qe-edit');
    await fill(page, '.qe-edit input', 'Which London hotels welcome a big dog?');
    await page.press('Enter');
    await status(page, 'Question saved.');
    assert.deepEqual(qWrites(page), [
      ['PATCH', '/questions/1', { question: { text: 'Which London hotels welcome a big dog?', offering_id: 1 } }],
      ['GET', '/questions', null],
    ]);
    e = await readEditor(page);
    assert.deepEqual([e.rows[0], e.focus], [{ id: 1, text: 'Which London hotels welcome a big dog?', mark: null }, 'qe-edit@1']);
    const a = await readAnalytics(page);
    assert.equal(a.sel.question, '1');
    assert.equal(a.questions[0].text, 'Which London hotels welcome a big dog?');
    assert.equal(a.questions[0].pressed, 'true');
    assert.equal(a.chartQuestion, 'Which London hotels welcome a big dog?', 'the question line over the chart has the new words');
    assert.equal(a.hasChart, true);
    assert.deepEqual(chartQueries(page), [], 'drawn again from memory');
    // Review J1 (29 Oct 2026): a paused question gets the same hint (it may have been asked before it was paused).
    await page.click('li.qe-row[data-q="3"] .qe-edit');
    assert.equal((await readEditor(page)).editHint, 'Answers already collected may stay with this question, though they were given to the earlier wording.');
    assertNoJsErrors(page);
  });

  test('§B.2/§B.6 Delete: a plain confirmation (focus on "Keep it"); Esc order: edit form, then confirmation, then the dialog; Delete of the chosen question = DELETE + GET, the next active one chosen and loaded (1 request per assistant not in memory)', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, token } = await ned(fresh, t, '?place=12&offering=1&question=1&llm=1,2');
    await openEditor(page);
    // Esc closes an open edit first.
    await page.click('li.qe-row[data-q="2"] .qe-edit');
    await page.press('Escape');
    let e = await readEditor(page);
    assert.ok(e, 'the dialog stays');
    assert.equal(e.focus, 'qe-edit@2');
    // Then an open confirmation.
    await page.click('li.qe-row[data-q="1"] .qe-delete');
    e = await readEditor(page);
    assert.deepEqual(e.confirm, ['Delete this question?', 'Answers already collected for it may no longer be shown.']);
    assert.equal(e.focus, 'qe-keep@1');
    await page.press('Escape');
    e = await readEditor(page);
    assert.deepEqual([e.confirm, e.focus], [null, 'qe-delete@1']);
    await page.click('li.qe-row[data-q="1"] .qe-delete');
    await page.click('.qe-keep');
    e = await readEditor(page);
    assert.deepEqual([e.confirm, e.focus], [null, 'qe-delete@1'], '"Keep it": back, the focus on Delete');
    assert.deepEqual(qWrites(page), [], 'nothing sent so far');
    // Delete the chosen question.
    await page.click('li.qe-row[data-q="1"] .qe-delete');
    await page.click('.qe-confirm-delete');
    await status(page, 'Question deleted.');
    assert.deepEqual(qWrites(page), [['DELETE', '/questions/1', null], ['GET', '/questions', null]]);
    e = await readEditor(page);
    assert.deepEqual(e.rows.map((r) => r.id), [2, 3]);
    assert.equal(e.focus, 'qe-edit@2', 'the next row\'s Edit');
    const a = await waitChart(page, { question: '2' });
    assert.equal(a.questions[0].pressed, 'true');
    assert.deepEqual(chartQueries(page).map((x) => x.question_id + ':' + x.llm_id).sort(), ['2:1', '2:2'], 'one per assistant, question 2 was not in memory');
    assert.equal((await mock.questionsFor(token, 1)).some((x) => x.id === 1), false);
    // Esc with nothing open closes the dialog onto "Edit questions".
    await page.press('Escape');
    await page.waitFor(() => !document.querySelector('dialog.questions-dialog'), { message: 'closed' });
    assert.equal(await page.evaluate(() => document.activeElement?.classList.contains('edit-questions')), true);
    assertNoJsErrors(page);
  });

  test('§B.4 Delete of the last row: focus on the row before; already gone (404) counts as deleted; the chosen question kept when another is deleted (no chart request)', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, token } = await ned(fresh, t);
    await openEditor(page);
    // Removed elsewhere meanwhile: the DELETE answers 404, which is done.
    assert.equal((await mock.api('DELETE', '/questions/3', { token })).status, 204);
    await page.click('li.qe-row[data-q="3"] .qe-delete');
    await page.click('.qe-confirm-delete');
    await status(page, 'Question deleted.');
    assert.deepEqual(qWrites(page), [['DELETE', '/questions/3', null], ['GET', '/questions', null]]);
    const e = await readEditor(page);
    assert.deepEqual([e.rows.map((r) => r.id), e.focus], [[1, 2], 'qe-edit@2'], 'the last row gone: the focus on the one before');
    assert.equal((await readAnalytics(page)).sel.question, '1');
    assert.deepEqual(chartQueries(page), []);
    assertNoJsErrors(page);
  });

  test('§B.4 server answers: 422 at the field (Rails hash, list, the offer gone), 500 and no connection with a Try again that sends the same request; 404 on PATCH of a question no longer listed says so and reads the list once (review C-1: a listed one is a failure, review-55-26.test.js)', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, token } = await ned(fresh, t);
    await openEditor(page);
    // 422, Rails hash (the mock refuses a text with the word "taken").
    await page.type('#qe-add-input', 'Is the name taken?');
    await page.press('Enter');
    await page.waitFor(() => document.querySelector('#qe-add-error')?.textContent, { message: '422 shown' });
    let e = await readEditor(page);
    assert.deepEqual([e.addError, e.retry, e.focus, e.addDescribed], ['This question is already in the list', [], 'add-input', 'qe-add-error qe-add-hint']);
    assert.deepEqual(qWrites(page).map(([m, p]) => `${m} ${p}`), ['POST /questions'], 'no GET after a refusal');
    // 422, a list of full messages; the offer gone.
    page.requests.length = 0;
    await failOnce(page, /\/api\/v2\/questions$/, 'POST', { status: 422, body: { errors: ["Text can't be that long"] } });
    await fill(page, '#qe-add-input', 'Do you take dogs?');
    await page.press('Enter');
    await page.waitFor(() => document.querySelector('#qe-add-error')?.textContent === "Text can't be that long", { message: 'list 422' });
    await failOnce(page, /\/api\/v2\/questions$/, 'POST', { status: 422, body: { errors: { offering: ['must exist'] } } });
    await page.press('Enter');
    await page.waitFor(() => document.querySelector('#qe-add-error')?.textContent === 'This offer is no longer there. Close this and reload the page.', { message: 'offer 422' });
    await failOnce(page, /\/api\/v2\/questions$/, 'POST', { status: 422, body: {} });
    await page.press('Enter');
    await page.waitFor(() => document.querySelector('#qe-add-error')?.textContent === 'Please check the question.', { message: 'bare 422' });
    // 500: the message and a Try again, which sends the same POST once more.
    page.requests.length = 0;
    await failOnce(page, /\/api\/v2\/questions$/, 'POST', BOOM);
    await page.press('Enter');
    await page.waitFor(() => document.querySelector('#qe-add-error')?.textContent === "Couldn't add the question.", { message: '500' });
    e = await readEditor(page);
    assert.deepEqual([e.retry, e.focus], [['Try again'], 'qe-retry']);
    await page.click('.qe-add #qe-add-error + .qe-retry'); // the Add's own (1.8.1: the hidden lists' Try again, .qe-lookup's, comes first)
    await status(page, 'Question added. AI assistants will be asked it tonight.');
    assert.deepEqual(qWrites(page), [
      ['POST', '/questions', { question: { text: 'Do you take dogs?', offering_id: 1, active: true, language_id: 1 } }],
      ['POST', '/questions', { question: { text: 'Do you take dogs?', offering_id: 1, active: true, language_id: 1 } }],
      ['GET', '/questions', null],
    ]);
    // No connection on Save.
    page.requests.length = 0;
    await failOnce(page, /\/api\/v2\/questions\/2$/, 'PATCH', { fail: true });
    await page.click('li.qe-row[data-q="2"] .qe-edit');
    await fill(page, '.qe-edit input', 'Is there a dog bowl in the room?');
    await page.press('Enter');
    await page.waitFor(() => document.querySelector('#qe-edit-error')?.textContent, { message: 'offline' });
    e = await readEditor(page);
    assert.deepEqual([e.editError, e.retry], ["Couldn't save the question. Check your internet connection.", ['Try again']]);
    // 404 on PATCH of a question removed elsewhere meanwhile (gone from GET /questions too): says so; the list read once.
    await failOnce(page, /\/api\/v2\/questions\/2$/, 'PATCH', async () => {
      assert.equal((await mock.api('DELETE', '/questions/2', { token })).status, 204);
      return { status: 404, body: { error: 'Not Found' } };
    });
    await page.click('.qe-edit .qe-retry');
    await status(page, 'This question was removed elsewhere.');
    assert.deepEqual(qWrites(page).map(([m, p]) => `${m} ${p}`), ['PATCH /questions/2', 'PATCH /questions/2', 'GET /questions']);
    e = await readEditor(page);
    assert.equal(e.editError, null, 'the form closed');
    // 500 on Delete: in the confirmation, with Try again.
    page.requests.length = 0;
    await failOnce(page, /\/api\/v2\/questions\/1$/, 'DELETE', BOOM);
    await page.click('li.qe-row[data-q="1"] .qe-delete');
    await page.click('.qe-confirm-delete');
    await page.waitFor(() => document.querySelector('#qe-delete-error')?.textContent === "Couldn't delete the question.", { message: 'delete 500' });
    assert.deepEqual((await readEditor(page)).retry, ['Try again']);
    await page.click('.qe-confirm .qe-retry');
    await status(page, 'Question deleted.');
    assert.deepEqual(qWrites(page).map(([m, p]) => `${m} ${p}`), ['DELETE /questions/1', 'DELETE /questions/1', 'GET /questions']);
    assertNoJsErrors(page);
  });

  test('§B.4: one write at a time (the others aria-disabled, a press sends nothing); closed during the POST: the write ends and step 2 is redrawn; GET /questions failing keeps the created record', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(fresh, t);
    await openEditor(page);
    await delay(page, /\/api\/v2\/questions$/, 800);
    await page.type('#qe-add-input', 'Is there a dog menu?');
    await page.press('Enter');
    await page.waitFor(() => document.querySelector('.qe-add-button')?.textContent === 'Adding…', { message: 'adding' });
    const e = await readEditor(page);
    assert.ok(e.disabled.includes('Edit') && e.disabled.includes('Delete') && e.disabled.includes('Adding…'), JSON.stringify(e.disabled));
    await page.click('li.qe-row[data-q="1"] .qe-delete');
    assert.equal((await readEditor(page)).confirm, null, 'a disabled Delete does nothing');
    await page.click('.questions-dialog .dialog-close');
    await page.waitFor(() => !document.querySelector('dialog.questions-dialog'), { message: 'closed' });
    await page.waitFor(() => document.querySelector('#questions-title').closest('section').textContent.includes('Is there a dog menu?'), { message: 'step 2 redrawn', timeout: 5000 });
    assert.deepEqual(qWrites(page).map(([m, p]) => `${m} ${p}`), ['POST /questions', 'GET /questions']);
    // The GET after the write fails: the created record (integer id, this offer) is added from the POST's answer.
    page.requests.length = 0;
    await openEditor(page);
    await failOnce(page, /\/api\/v2\/questions$/, 'GET', BOOM);
    await page.type('#qe-add-input', 'Can my dog sleep on the bed?');
    await page.press('Enter');
    await status(page, 'Question added. AI assistants will be asked it tonight.');
    assert.ok((await step2(page)).questions.includes('Can my dog sleep on the bed? [Asked tonight]'), 'from the POST\'s record: active');
    // Without a usable record: "It will show when you reload the page." (one route: the newest matching route answers)
    const left = { POST: 1, GET: 1 };
    await page.route(/\/api\/v2\/questions$/, (req) => {
      if (!left[req.method]) return null;
      left[req.method] -= 1;
      return req.method === 'POST' ? { status: 201, body: {} } : BOOM;
    });
    await page.type('#qe-add-input', 'Do you sell dog treats?');
    await page.press('Enter');
    await status(page, 'Question added. It will show when you reload the page.');
    assertNoJsErrors(page);
  });

  test('5 Nov 2026 (replaces §C.1/§C.2 "Not asked yet"): a paused question chosen from the address or a press is loaded like an active one — one request per chosen assistant, none on hover or focus — and charted with its "Paused" line', { timeout: TEST_TIMEOUT }, async (t) => {
    const ctx = await fresh(t);
    await signIn(ctx, 2);
    const { page } = ctx;
    page.requests.length = 0;
    await page.goto(`${ctx.mock.base}/admin/analytics?place=12&offering=1&question=3&llm=1`);
    await waitChart(page);
    const a = await readAnalytics(page);
    assert.equal(a.sel.question, '3');
    assert.deepEqual(a.questions.at(-1), { text: 'Old question about Dog-friendly', pressed: 'true', paused: true });
    assert.equal(a.hasChart, true, 'its answers from before it was paused');
    assert.deepEqual(chartQueries(page), [q(12, 3, 1)], 'from the address: exactly one request, as for an active question');
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.switch .q-status-paused')).color), 'rgb(77, 75, 70)', '--ink-2');
    page.requests.length = 0;
    await page.evaluate(() => document.querySelector('[data-focus="question-1"]').focus());
    await page.evaluate(() => document.querySelector('[data-focus="question-1"]').dispatchEvent(new MouseEvent('mouseover', { bubbles: true })));
    await sleep(300);
    assert.deepEqual(chartQueries(page), [], 'no request on hover or focus');
    await page.click('[data-focus="llm-2"]');
    await page.waitFor(() => document.querySelector('#chart-compare tr[data-llm="2"].is-ok'), { message: 'Claude added' });
    assert.deepEqual(chartQueries(page), [q(12, 3, 2)], 'an assistant switched on: one request for it alone');
    await page.click('[data-focus="question-1"]');
    await waitChart(page, { question: '1' });
    await page.click('[data-focus="question-3"]');
    await waitChart(page, { question: '3' });
    const pairs = chartQueries(page).map((x) => `${x.question_id}:${x.llm_id}`);
    assert.deepEqual(pairs.slice(0, 1), ['3:2']);
    assert.deepEqual(pairs.slice(1, 3).sort(), ['1:1', '1:2'], 'question 1: one per chosen assistant');
    assert.deepEqual(pairs.slice(3).sort(), ['3:1', '3:2'], 'back to the paused question: fresh answers per chosen assistant, as for an active one (ТЗ v5 A.5)');
    assert.ok(await page.evaluate(() => document.querySelector('.chart-paused')?.textContent.startsWith('Paused: ')));
    assertNoJsErrors(page);
  });

  test('5 Nov 2026 (replaces §C.4): the matrix loads a paused question like the others (real cells, a "Paused" tag, shaded when it is the page\'s); an offer whose only question is paused with no answers: "Paused" notice, its one request, "Compare all questions" counted on it', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, token } = await ned(fresh, t, '?place=12&offering=1&question=3&llm=1');
    await page.click('.compare-all');
    await page.waitFor(() => { const d = document.querySelector('dialog.matrix-dialog'); return d && !d.querySelector('.is-loading') && !d.querySelector('.sheet-cancel'); }, { message: 'matrix loaded' });
    const m = await page.evaluate(() => {
      // 55-33: the totals row "All questions" closes the table; the last question's row is the one before it.
      const rows = [...document.querySelectorAll('.matrix tbody tr:not(.matrix-row-total)')];
      const last = rows.at(-1);
      const tag = last.querySelector('th .matrix-tag');
      const cs = getComputedStyle(tag);
      return { n: rows.length, cls: last.className, th: last.querySelector('th').textContent, tag: [tag.textContent, cs.color, cs.fontSize, cs.display],
        cells: [...last.querySelectorAll('td:not(.matrix-total)')].map((td) => [td.className, !!td.querySelector('button'), td.getAttribute('aria-current') ?? td.querySelector('button')?.getAttribute('aria-current') ?? null]),
        shaded: !document.querySelector('.matrix-current').hidden, bar: document.querySelector('.sheet-progress-text').textContent };
    });
    assert.equal(m.n, 3);
    assert.equal(m.cls, 'matrix-row-paused');
    assert.equal(m.th, 'Old question about Dog-friendly, Paused', 'the tag under the text, ", " for screen readers');
    assert.deepEqual(m.tag, [', Paused', 'rgb(77, 75, 70)', '13px', 'block']);
    assert.deepEqual(m.cells, [['matrix-cell', true, 'true'], ['matrix-cell', true, null]], 'real cells; the page\'s pair is current');
    assert.equal(m.shaded, true, '"Shaded: shown on the page now."');
    assert.deepEqual(chartQueries(page).map((x) => `${x.question_id}:${x.llm_id}`).sort(), ['1:1', '1:2', '2:1', '2:2', '3:2'], 'every pair not in memory, the paused question\'s too (3:1 was loaded by the page)');
    await page.press('Escape');
    await page.waitFor(() => !document.querySelector('dialog.matrix-dialog'), { message: 'closed' });

    // An offer whose only question is paused and has no answers (created without the param: inactive, never asked).
    const noq = await mock.seedOffering(token, 12, uniq('noq quiet rooms'));
    const created = (await mock.api('POST', '/questions', { token, body: { question: { text: 'Is it quiet at night?', offering_id: noq.id, language_id: 1 } } })).data;
    assert.equal(created.active, false);
    page.requests.length = 0;
    await page.goto(`${mock.base}/admin/analytics?place=12&offering=${noq.id}`);
    const a = await waitChart(page);
    assert.equal(a.sel.question, String(created.id), 'the first one is chosen when none is active');
    const s = await step2(page);
    assert.deepEqual(s.questions, ['Is it quiet at night? [Paused] *']);
    assert.deepEqual(s.links, [['BUTTON', 'link col-link edit-questions', 'Create a question'], ['BUTTON', 'link col-link compare-all', 'Compare all questions']],
      'one paused question, two assistants: something to compare');
    const n = await page.evaluate(() => ({ cls: document.querySelector('.chart-area .notice-first').className,
      parts: [...document.querySelectorAll('.chart-area .notice-first > p')].map((p) => p.textContent),
      key: !!document.querySelector('.chart-area .chart-key'), svg: !!document.querySelector('.chart-area svg.chart'),
      summary: document.querySelector('#chart-summary').textContent }));
    assert.deepEqual(n, { cls: 'notice notice-first notice-paused', parts: ['Paused', "AI check isn't asking this question now. No answers yet."], key: false, svg: false,
      summary: "Paused. AI check isn't asking this question now. No answers yet." });
    assert.deepEqual(chartQueries(page), [q(12, created.id, 1)], 'loaded like an active one: one request for the chosen assistant');
    assertNoJsErrors(page);
  });

  test('§B.1/§B.5: an offer with no question: "Add a question" opens the editor with the focus in the field; the first question appears in step 2, chosen, "Asked tonight": its answers are asked for (none yet) and step 4 says when they come', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, login } = await fresh(t);
    const token = makeJwt(1);
    const place = await mock.seedPlace(token, uniq('Quiet Hotel'), ['noq garden']);
    await signIn({ page, login }, token);
    await page.goto(`${mock.base}/admin/analytics?place=${place.id}`);
    await waitChart(page);
    page.requests.length = 0;
    assert.deepEqual((await step2(page)).links, [['BUTTON', 'button button-secondary col-link edit-questions', 'Add a question']]);
    await page.click('.edit-questions');
    await page.waitFor(() => document.querySelector('dialog.questions-dialog')?.open, { message: 'open' });
    let e = await readEditor(page);
    assert.deepEqual([e.none, e.rows, e.focus], ['No questions yet.', [], 'add-input']);
    await chooseLanguage(page, 'English'); // 2.0.0 c:355: two languages, none chosen in advance
    assert.equal((await readEditor(page)).focus, 'add-input', 'choosing the language leaves the focus in the field');
    await page.type('#qe-add-input', 'Is the garden open in winter?');
    await page.press('Enter');
    await status(page, 'Question added. AI assistants will be asked it tonight.');
    await page.waitFor(() => document.querySelector('.chart-area .notice-tonight'), { message: 'step 4: asked tonight' });
    e = await readEditor(page);
    assert.deepEqual(e.rows.map((r) => [r.text, r.mark]), [['Is the garden open in winter?', 'Asked tonight']]);
    const s = await step2(page);
    assert.deepEqual(s.questions, ['Is the garden open in winter? [Asked tonight] *']);
    assert.deepEqual(s.links, [['BUTTON', 'link col-link edit-questions', 'Create a question'], ['BUTTON', 'link col-link compare-all', 'Compare all questions']],
      'active: two assistants to compare');
    await page.press('Escape');
    await page.waitFor(() => !document.querySelector('dialog.questions-dialog'), { message: 'closed' });
    assert.equal(await page.evaluate(() => document.activeElement?.textContent), 'Create a question', 'the focus on the new link');
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('.chart-area .notice-first > p')].map((p) => p.textContent)),
      ['Asked tonight', 'AI assistants will be asked this question tonight. Answers will appear on the chart tomorrow.']);
    const id = (await readAnalytics(page)).sel.question;
    assert.deepEqual(chartQueries(page), [q(place.id, id, 1)], 'active: one request for the chosen assistant (none in memory)');
    assert.deepEqual(qWrites(page).map(([m, p]) => `${m} ${p}`), ['POST /questions', 'GET /questions']);
    assertNoJsErrors(page);
  });

  // ---- review C3 (29 Oct 2026): each test below fails on the build before the fixes (baseline-55-25, FRONT_DIR).

  test('review C3 F1 → 5 Nov 2026: the chosen paused question comes back active from GET /questions after a write: drawn again from memory (it was loaded), no request; "Paused" goes', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, token } = await ned(fresh, t, '?place=12&offering=1&question=3&llm=1');
    assert.equal(await page.evaluate(() => !!document.querySelector('.chart-area .chart-paused')), true);
    // The backend switched question 3 on meanwhile: GET /questions now says active.
    await page.route(/\/api\/v2\/questions(\.json)?$/, async (req) => {
      if (req.method !== 'GET') return null;
      const r = await mock.api('GET', '/questions', { token });
      return { status: 200, body: r.data.map((x) => (x.id === 3 ? { ...x, active: true } : x)) };
    });
    await openEditor(page);
    await page.type('#qe-add-input', 'Is there a dog park nearby?');
    await page.press('Enter');
    await status(page, 'Question added. AI assistants will be asked it tonight.');
    await page.press('Escape');
    await page.waitFor(() => !document.querySelector('.chart-area .chart-paused'), { message: 'the paused line gone', timeout: 5000 });
    assert.deepEqual(chartQueries(page), [], 'from memory');
    const s = await step2(page);
    assert.ok(s.questions.includes('Old question about Dog-friendly *'), JSON.stringify(s.questions));
    assert.equal(await page.evaluate(() => !!document.querySelector('.chart-area svg.chart')), true);
    assertNoJsErrors(page);
  });

  test('review C3 F4: a write that fails after the editor was closed is shown when the editor of that offer opens again (message, Try again, the typed text back); another offer\'s editor meanwhile says it waits and does not read "Adding…"', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(fresh, t);
    let release;
    const gate = new Promise((r) => { release = r; });
    let held = 1;
    await page.route(/\/api\/v2\/questions$/, async (req) => {
      if (req.method !== 'POST' || !held) return null;
      held -= 1;
      await gate;
      return { status: 500, body: { error: 'boom' } };
    });
    await openEditor(page);
    await page.type('#qe-add-input', 'Will this fail quietly?');
    await page.press('Enter');
    await page.waitFor(() => document.querySelector('.qe-add-button')?.textContent === 'Adding…', { message: 'adding' });
    await page.press('Escape');
    await page.waitFor(() => !document.querySelector('dialog.questions-dialog'), { message: 'closed' });
    // Offer B ("Rooftop bar") while A's POST is on its way.
    await page.click('[data-focus="offering-2"]');
    await waitChart(page);
    await openEditor(page);
    let e = await readEditor(page);
    assert.equal(e.context, 'The Ned · Rooftop bar');
    assert.equal(e.addButton, 'Add', 'not "Adding…": the write is not this offer\'s');
    assert.ok(e.disabled.includes('Add') && e.disabled.includes('Edit'), JSON.stringify(e.disabled));
    assert.equal(await page.evaluate(() => { const w = document.querySelector('.qe-wait'); return w && !w.hidden ? w.textContent : null; }), "Saving a change to another offer's questions…");
    release();
    await page.waitFor(() => document.querySelector('.qe-wait')?.hidden === true, { message: 'B no longer waits' });
    e = await readEditor(page);
    assert.deepEqual([e.addError, e.addValue, e.status, e.disabled], ['', '', '', []], 'B shows nothing of A\'s failure');
    await page.press('Escape');
    await page.waitFor(() => !document.querySelector('dialog.questions-dialog'), { message: 'B closed' });
    // Back to A: the failure, with its Try again and the typed text.
    await page.click('[data-focus="offering-1"]');
    await waitChart(page);
    await openEditor(page);
    e = await readEditor(page);
    assert.deepEqual([e.addError, e.retry, e.addValue, e.addDescribed, e.focus], ["Couldn't add the question.", ['Try again'], 'Will this fail quietly?', 'qe-add-error qe-add-hint', 'add-input']);
    page.requests.length = 0;
    await page.click('.qe-add #qe-add-error + .qe-retry'); // the Add's own (1.8.1: the hidden lists' Try again, .qe-lookup's, comes first)
    await status(page, 'Question added. AI assistants will be asked it tonight.');
    assert.deepEqual(qWrites(page), [['POST', '/questions', { question: { text: 'Will this fail quietly?', offering_id: 1, active: true, language_id: 1 } }], ['GET', '/questions', null]]);
    // Shown once: closed and opened again, nothing.
    await page.press('Escape');
    await page.waitFor(() => !document.querySelector('dialog.questions-dialog'), { message: 'A closed' });
    await openEditor(page);
    e = await readEditor(page);
    assert.deepEqual([e.addError, e.retry, e.addValue], ['', [], '']);
    assertNoJsErrors(page);
  });

  test('review C3 F5: while a write is on its way, Enter, Enter and a click send one POST (one new row); a second Save or Delete press sends nothing more', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, token } = await ned(fresh, t);
    const hold = async (re, method) => {
      let release;
      const gate = new Promise((r) => { release = r; });
      let left = 1;
      await page.route(re, async (req) => { if (req.method !== method || !left) return null; left -= 1; await gate; return null; });
      return release;
    };
    await openEditor(page);
    let release = await hold(/\/api\/v2\/questions$/, 'POST');
    await page.type('#qe-add-input', 'Do you have dog beds?');
    await page.press('Enter');
    await page.press('Enter');
    await page.evaluate(() => document.querySelector('.qe-add-button').click());
    await sleep(150);
    release();
    await status(page, 'Question added. AI assistants will be asked it tonight.');
    assert.deepEqual(qWrites(page).map(([m, p]) => `${m} ${p}`), ['POST /questions', 'GET /questions'], 'exactly one POST');
    assert.equal((await mock.questionsFor(token, 1)).filter((x) => x.text === 'Do you have dog beds?').length, 1);
    assert.equal((await readEditor(page)).rows.filter((r) => r.text === 'Do you have dog beds?').length, 1);
    // Save twice.
    page.requests.length = 0;
    release = await hold(/\/api\/v2\/questions\/2$/, 'PATCH');
    await page.click('li.qe-row[data-q="2"] .qe-edit');
    await fill(page, '.qe-edit input', 'Is there a dog bowl at the bar?');
    await page.press('Enter');
    await page.press('Enter');
    await page.evaluate(() => document.querySelector('.qe-save')?.click());
    await sleep(150);
    release();
    await status(page, 'Question saved.');
    assert.deepEqual(qWrites(page).map(([m, p]) => `${m} ${p}`), ['PATCH /questions/2', 'GET /questions']);
    // Delete twice.
    page.requests.length = 0;
    release = await hold(/\/api\/v2\/questions\/2$/, 'DELETE');
    await page.click('li.qe-row[data-q="2"] .qe-delete');
    await page.evaluate(() => { const b = document.querySelector('.qe-confirm-delete'); b.click(); b.click(); });
    await sleep(150);
    release();
    await status(page, 'Question deleted.');
    assert.deepEqual(qWrites(page).map(([m, p]) => `${m} ${p}`), ['DELETE /questions/2', 'GET /questions']);
    assertNoJsErrors(page);
  });

  test('review C3 F6: text typed into Add while the POST is on its way is kept after the add (only the sent text is cleared)', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(fresh, t);
    await openEditor(page);
    let release;
    const gate = new Promise((r) => { release = r; });
    await page.route(/\/api\/v2\/questions$/, async (req) => { if (req.method === 'POST') await gate; return null; });
    await page.type('#qe-add-input', 'Do you have dog walkers?');
    await page.press('Enter');
    await page.waitFor(() => document.querySelector('.qe-add-button')?.textContent === 'Adding…', { message: 'adding' });
    await fill(page, '#qe-add-input', 'Is parking free?');
    release();
    await status(page, 'Question added. AI assistants will be asked it tonight.');
    const e = await readEditor(page);
    assert.equal(e.addValue, 'Is parking free?');
    assert.ok(e.rows.some((r) => r.text === 'Do you have dog walkers?'));
    assertNoJsErrors(page);
  });

  test('29 Oct 2026 (replaces review C3 UX-F1): Delete says the line about collected answers for every question, a paused one too; UX-F8: Rails\' "has already been taken" in either shape reads "This question is already in the list"; UX-F9: the intro is 14px --ink-2', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(fresh, t);
    await openEditor(page);
    const intro = await page.evaluate(() => { const cs = getComputedStyle(document.querySelector('.qe-intro')); return [cs.fontSize, cs.lineHeight, cs.color]; });
    assert.deepEqual(intro, ['14px', '20px', 'rgb(77, 75, 70)']);
    await page.click('li.qe-row[data-q="3"] .qe-delete');
    assert.deepEqual((await readEditor(page)).confirm, ['Delete this question?', 'Answers already collected for it may no longer be shown.'],
      'a paused question may have been asked before it was paused');
    await page.click('.qe-keep');
    await page.click('li.qe-row[data-q="1"] .qe-delete');
    assert.deepEqual((await readEditor(page)).confirm, ['Delete this question?', 'Answers already collected for it may no longer be shown.']);
    await page.click('.qe-keep');
    await failOnce(page, /\/api\/v2\/questions$/, 'POST', { status: 422, body: { errors: ['Text has already been taken'] } });
    await page.type('#qe-add-input', 'Do you sell dog coats?');
    await page.press('Enter');
    await page.waitFor(() => document.querySelector('#qe-add-error')?.textContent, { message: 'list 422' });
    assert.equal((await readEditor(page)).addError, 'This question is already in the list');
    await failOnce(page, /\/api\/v2\/questions\/1$/, 'PATCH', { status: 422, body: { errors: { text: ['has already been taken'] } } });
    await page.click('li.qe-row[data-q="1"] .qe-edit');
    await fill(page, '.qe-edit input', 'Do you sell dog coats?');
    await page.press('Enter');
    await page.waitFor(() => document.querySelector('#qe-edit-error')?.textContent, { message: 'hash 422' });
    assert.equal((await readEditor(page)).editError, 'This question is already in the list');
    assertNoJsErrors(page);
  });

  test('375px: the editor is full screen with no sideways scroll; Edit, Delete, Add, Save, Cancel and the confirmation are ≥ 44px', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(fresh, t, '?place=12&offering=1&question=1&llm=1', { viewport: { width: 375, height: 812, mobile: true } });
    await openEditor(page);
    await page.click('li.qe-row[data-q="1"] .qe-edit');
    await page.click('li.qe-row[data-q="2"] .qe-delete');
    await page.click('li.qe-row[data-q="1"] .qe-edit');
    const r = await page.evaluate(() => {
      const d = document.querySelector('dialog.questions-dialog');
      const box = d.getBoundingClientRect();
      const hs = [...d.querySelectorAll('.qe-actions button, .qe-add-button, .qe-save, .qe-cancel, .dialog-close')].map((b) => [b.textContent, Math.round(b.getBoundingClientRect().height)]);
      const row = d.querySelector('li.qe-row[data-q="2"]');
      const t = row.querySelector('.qe-text').getBoundingClientRect(), a = row.querySelector('.qe-actions').getBoundingClientRect();
      return { w: Math.round(box.width), sw: d.scrollWidth, cw: d.clientWidth, doc: document.documentElement.scrollWidth, hs, under: a.top >= t.bottom - 1 };
    });
    assert.equal(r.w, 375);
    assert.ok(r.sw <= r.cw && r.doc <= 375, `no sideways scroll (${r.sw}/${r.cw}, ${r.doc})`);
    assert.ok(r.hs.every(([, hh]) => hh >= 44), JSON.stringify(r.hs));
    assert.equal(r.under, true, 'Edit and Delete under the text on a phone');
    assertNoJsErrors(page);
  });
});
