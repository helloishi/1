// Owner's decision 76 (11 Nov 2026, contract 1.5.0, package P4): a question that reads "own": false (c:697; what it
// means is backend question 90) is read-only in the questions editor: no Edit, no Delete, a quiet "Can't be changed
// here" under its text; Tab passes the row by; no PATCH or DELETE is ever sent for it, also from a form, a confirmation
// or a Try again built before the list said so (a refused write could be a 403, which signs the user out). Only the
// JSON value false does it (missing, null, true, "false": editable as before). After a Delete (or a Save that came
// back own: false) the focus goes to the nearest row after it that has Edit, else the nearest before it, else the Add
// field. Step 2, the chart and the request bodies are unchanged; the duplicate check still covers every question of
// the offer. Seed: company 2 → "The Ned" (12): offering 1 "Dog-friendly" (questions 1, 2 active; 3 paused), 2 "Rooftop
// bar" (4, 5 active; 6 paused; 7 active, added today: "Asked tonight"). NOT_OWN=auto (mock) makes 1-6 own: false, 7
// stays own: true; elsewhere GET /questions is routed with "own": false on chosen ids. The pure rule:
// unit/questions-own.test.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, TEST_TIMEOUT } from './fixture.js';
import { waitChart, signIn, chooseLanguage } from './ui.js';
import { contract } from '../contract/check.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const NOTE = "Can't be changed here";
const QUESTIONS = /\/api\/v2\/questions$/;

// GET /questions as the mock answers it, with "own": false on the ids in `flip` (a Set the test may change later).
const ownRoute = (page, mock, token, flip) => page.route(QUESTIONS, async (req) => {
  if (req.method !== 'GET') return null;
  const r = await mock.api('GET', '/questions', { token });
  return { status: r.status, body: r.data.map((q) => (flip.has(q.id) ? { ...q, own: false } : q)) };
});

// Signed in as company 2 on the analytics page; `route(page, mock, token)` is set before the page loads.
async function ned(fresh, t, { env = {}, query = '?place=12&offering=1&question=1&llm=1', viewport, route = null } = {}) {
  const ctx = await fresh(t, { env, viewport });
  const token = await signIn(ctx, 2);
  if (route) await route(ctx.page, ctx.mock, token);
  await ctx.page.goto(`${ctx.mock.base}/admin/analytics${query}`);
  await waitChart(ctx.page);
  ctx.page.requests.length = 0;
  return { ...ctx, token };
}

// The questions requests the page sent: [method, path, body]; the writes among them as "PATCH /questions/2".
const qCalls = (page) => page.requests.filter((r) => /\/api\/v2\/questions/.test(r.url))
  .map((r) => [r.method, new URL(r.url).pathname.replace('/api/v2', ''), r.postData ? JSON.parse(r.postData) : null]);
const writesTo = (page, ids) => qCalls(page).filter(([m, p]) => m !== 'GET' && m !== 'POST' && ids.some((id) => p === `/questions/${id}`));
const apiCount = (page) => page.requests.filter((r) => r.url.includes('/api/')).length;
// Every API request the page sent, as "GET /languages", sorted (requests sent together may go in either order).
const apiList = (page) => page.requests.filter((r) => r.url.includes('/api/'))
  .map((r) => `${r.method} ${new URL(r.url).pathname.replace('/api/v2', '')}`).sort();
// Build 55-52 (1.8.1, kept by 2.0.0): the first opening of the editor on a page reads the Add form's two lists,
// GET /api/v2/languages (c:244) and GET /api/v2/dayphases (c:226), and nothing else.
const LOOKUPS = ['GET /dayphases', 'GET /languages'];

const openEditor = async (page) => {
  await page.click('.edit-questions');
  await page.waitFor(() => document.querySelector('dialog.questions-dialog')?.open, { message: 'editor open' });
};
const closeEditor = async (page) => {
  await page.press('Escape');
  await page.waitFor(() => !document.querySelector('dialog.questions-dialog'), { message: 'editor closed' });
};
// Every row of the editor: its id, read-only or not, its status lines, the quiet line, and every control in it.
const rows = (page) => page.evaluate(() => [...document.querySelectorAll('dialog.questions-dialog li.qe-row')].map((li) => ({
  id: Number(li.dataset.q),
  ro: li.classList.contains('is-readonly'),
  text: li.querySelector('.qe-text')?.textContent ?? null,
  // 1.8.1: the badges line (.qe-badges, "Language: English") is the question's data, not a status mark (as .qe-geo).
  marks: [...li.querySelectorAll('.qe-status-mark:not(.qe-geo):not(.qe-badges)')].map((s) => s.textContent),
  note: li.querySelector('.qe-readonly-note')?.textContent ?? null,
  controls: [...li.querySelectorAll('button, input, a, select, textarea, [tabindex]')].map((b) => [...b.classList].find((c) => c.startsWith('qe-')) || b.tagName),
})));
// Where the focus is: "qe-edit@3" for a row's control, "add-input", "dialog", or the element's qe-/dialog- class.
const focusOf = (page) => page.evaluate(() => {
  const ae = document.activeElement;
  const d = document.querySelector('dialog.questions-dialog');
  if (!ae || ae === document.body) return 'body';
  if (ae === d) return 'dialog';
  if (ae.id === 'qe-add-input') return 'add-input';
  const li = ae.closest('li.qe-row');
  const cls = [...ae.classList].find((c) => c.startsWith('qe-') || c.startsWith('dialog-')) || ae.tagName;
  return li ? `${ae.matches('.qe-edit input') ? 'edit-input' : cls}@${li.dataset.q}` : cls;
});
const status = (page, text) => page.waitFor((t) => document.querySelector('dialog.questions-dialog .qe-status')?.textContent === t,
  { message: `status "${text}"` }, text);
// Types into a field from empty (the edit field starts with the question's text, selected).
const fill = async (page, sel, value) => {
  await page.evaluate((s) => { const el = document.querySelector(s); el.value = ''; el.dispatchEvent(new Event('input', { bubbles: true })); }, sel);
  await page.type(sel, value);
};
// Contract 2.0.0 c:355 (":language_id, *обязательно"): two languages served (GET /api/v2/languages, c:590-598), none
// chosen in advance, so English is chosen first, as a user would (it stays chosen while the editor is open).
const addQuestion = async (page, text, words = 'Question added. AI assistants will be asked it tonight.') => {
  await chooseLanguage(page, 'English');
  await fill(page, '#qe-add-input', text);
  await page.press('Enter');
  await status(page, words);
};
const deleteRow = async (page, id) => {
  await page.click(`li.qe-row[data-q="${id}"] .qe-delete`);
  await page.click('.qe-confirm-delete');
  await status(page, 'Question deleted.');
};
// Step 2's questions, each with its status words and pressed mark, as questions-editor.test.js reads them.
// 1.8.1 (kept by 2.0.0): the badges line (.q-badges / .qe-badges: "Language: English", a time of day, days) is
// the question's data, not a status mark: left out like the geo line.
const step2 = (page) => page.evaluate(() => [...document.querySelector('#questions-title').closest('section').querySelectorAll('button.switch')]
  .map((b) => `${(b.querySelector('.q-text') || b).textContent}${b.querySelector('.q-status:not(.q-geo):not(.q-badges)') ? ` [${b.querySelector('.q-status:not(.q-geo):not(.q-badges)').textContent}]` : ''}`));

// Build 55-41, step 3: a geo question's "Asked from …" line (.q-geo / .qe-geo, the mock's question 2) is not a status
// mark: the helpers below leave it out; it is pinned in geo-55-41.test.js.
e2eSuite('e2e: questions with own: false are read-only in the editor (owner\'s decision 76, 11 Nov 2026)', (fresh) => {
  test('NOT_OWN=auto: own:false rows have no Edit or Delete, a quiet "Can\'t be changed here" (under "Paused" too); Tab passes them by; the intro, step 2 and the duplicate check unchanged; Add sends the same body; Delete moves the focus past them to the Add field; no PATCH or DELETE for them', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, token } = await ned(fresh, t, { env: { NOT_OWN: 'auto' }, query: '?place=12&offering=2&question=4&llm=1' });
    const all = await mock.questionsFor(token, 2);
    assert.deepEqual(all.map((q) => [q.id, q.own]), [[4, false], [5, false], [6, false], [7, true]], 'the mock under NOT_OWN=auto');
    const text = Object.fromEntries(all.map((q) => [q.id, q.text]));
    // Step 2 lists every question as before (decision 76: step 2 unchanged), and nothing outside the editor says it.
    const before = await step2(page);
    assert.deepEqual(before, [`${text[4]}`, `${text[5]}`, `${text[7]} [Asked tonight]`, `${text[6]} [Paused]`]);
    assert.equal(await page.evaluate((n) => document.body.textContent.includes(n) || !!document.querySelector('.qe-readonly-note'), NOTE), false);
    await openEditor(page);
    await sleep(150);
    assert.deepEqual(apiList(page), LOOKUPS, 'opening reads only the Add form\'s two lists');
    assert.deepEqual(await rows(page), [
      { id: 4, ro: true, text: text[4], marks: [], note: NOTE, controls: [] },
      { id: 5, ro: true, text: text[5], marks: [], note: NOTE, controls: [] },
      { id: 7, ro: false, text: text[7], marks: ['Asked tonight'], note: null, controls: ['qe-edit', 'qe-delete'] },
      { id: 6, ro: true, text: text[6], marks: ['Paused'], note: NOTE, controls: [] },
    ]);
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('.qe-actions button')].map((b) => b.getAttribute('aria-label'))),
      [`Edit “${text[7]}”`, `Delete “${text[7]}”`], 'Edit and Delete for the own question only');
    // The intro is the same sentence. Build 55-39 P4 (the design spec accepted on 13 Nov 2026, function "own"; it replaces
    // "no line about read-only questions"): with read-only rows listed, one more sentence right after it.
    // Build 55-52 (1.8.1, texts.js qeIntro): the intro names the time of day a question may be asked in.
    assert.equal(await page.evaluate(() => document.querySelector('.qe-intro').textContent),
      'The questions AI check asks AI assistants about “Rooftop bar”. A new question is asked from tonight, or in the time of day you choose; answers appear on the chart after it is asked.');
    assert.deepEqual(await page.evaluate(() => { const o = document.querySelector('.qe-intro').nextElementSibling; return [o.className, o.hidden, o.textContent]; }),
      ['sheet-note qe-others', false, 'Questions marked “Can\'t be changed here” were added by someone else. Their answers still show on the chart.']);
    // The quiet line: the look of "Paused", under the text (and under "Paused"), as wide as the text column.
    const look = await page.evaluate(() => {
      const d = document.querySelector('dialog.questions-dialog');
      const box = (sel) => d.querySelector(sel).getBoundingClientRect();
      const note = getComputedStyle(d.querySelector('li.qe-row[data-q="6"] .qe-readonly-note'));
      // "Paused" itself (1.8.1: the row also has a .qe-status-mark line of badges, "Language: English", before it).
      const mark = getComputedStyle(d.querySelector('li.qe-row[data-q="6"] .qe-status-paused'));
      return {
        note: [note.color, note.fontSize, note.lineHeight, note.display], mark: [mark.color, mark.fontSize, mark.lineHeight, mark.display],
        under4: box('li.qe-row[data-q="4"] .qe-readonly-note').top >= box('li.qe-row[data-q="4"] .qe-text').bottom - 1,
        under6: box('li.qe-row[data-q="6"] .qe-readonly-note').top >= box('li.qe-row[data-q="6"] .qe-status-paused').bottom - 1,
        doc: document.documentElement.scrollWidth, vw: innerWidth,
      };
    });
    // Build 55-39 P4 (the design spec accepted on 13 Nov 2026, function "own", board OwnQuestions): the note in 12/16 ink-3,
    // quieter than "Paused" (13/18 ink-2), each on its own line.
    assert.deepEqual(look.note, ['rgb(114, 112, 107)', '12px', '16px', 'block']);
    assert.deepEqual(look.mark, ['rgb(77, 75, 70)', '13px', '18px', 'block']);
    assert.deepEqual([look.under4, look.under6], [true, true]);
    assert.ok(look.doc <= look.vw, `no sideways scroll (${look.doc}/${look.vw})`);
    // Tab from the dialog: the own row's Edit and Delete, the Add field; never a read-only row.
    const seen = [];
    for (let i = 0; i < 8; i++) {
      await page.press('Tab');
      seen.push(await focusOf(page));
    }
    assert.ok(seen.includes('qe-edit@7') && seen.includes('qe-delete@7') && seen.includes('add-input'), JSON.stringify(seen));
    assert.deepEqual(seen.filter((s) => /@(4|5|6)$/.test(s)), [], `Tab passes the read-only rows by: ${JSON.stringify(seen)}`);
    // The duplicate check covers every question of the offer, own or not: refused at the field, nothing sent.
    await fill(page, '#qe-add-input', `  ${text[4].toUpperCase()}  `);
    await page.press('Enter');
    await page.waitFor(() => document.querySelector('#qe-add-error')?.textContent, { message: 'duplicate refused' });
    assert.equal(await page.evaluate(() => document.querySelector('#qe-add-error').textContent), `“${text[4].toUpperCase()}” is already in the list`);
    assert.deepEqual(apiList(page), LOOKUPS, 'nothing sent for the duplicate');
    // Add: the same body as before 1.5.0, + language_id (1.8.1, kept by 2.0.0 c:355; English = 1, c:590-598); the new
    // question (own: true from the mock) can be changed.
    await addQuestion(page, 'Is there a heater on the terrace?');
    assert.deepEqual(qCalls(page), [
      ['POST', '/questions', { question: { text: 'Is there a heater on the terrace?', offering_id: 2, active: true, language_id: 1 } }],
      ['GET', '/questions', null],
    ]);
    const added = (await mock.questionsFor(token, 2)).find((q) => q.text === 'Is there a heater on the terrace?');
    assert.equal(added.own, true);
    assert.deepEqual((await rows(page)).map((r) => [r.id, r.ro]), [[4, true], [5, true], [7, false], [added.id, false], [6, true]]);
    assert.equal(await focusOf(page), 'add-input');
    // Delete 7: the next row with Edit (the new one).
    await deleteRow(page, 7);
    assert.equal(await focusOf(page), `qe-edit@${added.id}`);
    // Delete the new one: after it only a read-only row, before it only read-only rows: the Add field.
    await deleteRow(page, added.id);
    assert.equal(await focusOf(page), 'add-input', 'no row with Edit left: the Add field');
    assert.deepEqual((await rows(page)).map((r) => [r.id, r.ro, r.controls.length]), [[4, true, 0], [5, true, 0], [6, true, 0]]);
    assert.deepEqual(writesTo(page, [4, 5, 6]), [], 'no PATCH or DELETE for a read-only question');
    assert.deepEqual(qCalls(page).map(([m, p]) => `${m} ${p}`).slice(2),
      [`DELETE /questions/7`, 'GET /questions', `DELETE /questions/${added.id}`, 'GET /questions']);
    await closeEditor(page);
    assert.deepEqual(await step2(page), [`${text[4]}`, `${text[5]}`, `${text[6]} [Paused]`], 'step 2 still lists the read-only questions');
    assertNoJsErrors(page);
  });

  test('the focus after a Delete passes rows with no Edit: the nearest row before it, then after it, then the Add field; a Save that comes back own: false closes the form and sends the focus the same way (routed own: false on question 2)', { timeout: TEST_TIMEOUT }, async (t) => {
    const flip = new Set([2]);
    const { mock, page, token } = await ned(fresh, t, { route: (p, m, tk) => ownRoute(p, m, tk, flip) });
    await openEditor(page);
    assert.deepEqual((await rows(page)).map((r) => [r.id, r.ro, r.controls]), [[1, false, ['qe-edit', 'qe-delete']], [2, true, []], [3, false, ['qe-edit', 'qe-delete']]]);
    // Delete 3 (the last row): the row before it (2) has no Edit, so the one before that.
    await deleteRow(page, 3);
    assert.equal(await focusOf(page), 'qe-edit@1');
    await addQuestion(page, 'Do you have dog beds?');
    const n = (await mock.questionsFor(token, 1)).find((q) => q.text === 'Do you have dog beds?').id;
    assert.deepEqual((await rows(page)).map((r) => [r.id, r.ro]), [[1, false], [2, true], [n, false]]);
    // Delete 1, followed by the read-only 2: the focus goes past it to the new one's Edit.
    await deleteRow(page, 1);
    assert.equal(await focusOf(page), `qe-edit@${n}`);
    // A Save that comes back own: false: the PATCH was right (the page did not know), the form closes with the new
    // words, the row turns read-only, and with no row with Edit left the focus goes to the Add field.
    flip.add(n);
    await page.click(`li.qe-row[data-q="${n}"] .qe-edit`);
    await fill(page, '.qe-edit input', 'Do you have dog beds in the rooms?');
    await page.press('Enter');
    await status(page, 'Question saved.');
    assert.deepEqual(await rows(page), [
      { id: 2, ro: true, text: (await mock.questionsFor(token, 1)).find((q) => q.id === 2).text, marks: [], note: NOTE, controls: [] },
      { id: n, ro: true, text: 'Do you have dog beds in the rooms?', marks: ['Asked tonight'], note: NOTE, controls: [] },
    ]);
    assert.equal(await focusOf(page), 'add-input');
    assert.equal(await page.evaluate(() => document.querySelectorAll('dialog.questions-dialog .qe-edit, dialog.questions-dialog .qe-delete, dialog.questions-dialog .qe-confirm').length), 0);
    assert.deepEqual(qCalls(page).map(([m, p, b]) => `${m} ${p}${b ? ` ${JSON.stringify(b)}` : ''}`), [
      'DELETE /questions/3', 'GET /questions',
      'POST /questions {"question":{"text":"Do you have dog beds?","offering_id":1,"active":true,"language_id":1}}', 'GET /questions',
      'DELETE /questions/1', 'GET /questions',
      `PATCH /questions/${n} {"question":{"text":"Do you have dog beds in the rooms?","offering_id":1}}`, 'GET /questions',
    ], 'the bodies as before 1.5.0 (+ language_id on the create, 2.0.0 c:355); nothing for question 2');
    assertNoJsErrors(page);
  });

  test('stale UI: an open Edit or Delete confirmation on a question that comes back own: false from GET /questions closes with nothing sent, and a press on the stale confirmation\'s Delete sends nothing', { timeout: TEST_TIMEOUT }, async (t) => {
    const flip = new Set();
    const { page } = await ned(fresh, t, { route: (p, m, tk) => ownRoute(p, m, tk, flip) });
    await openEditor(page);
    // An open Edit on 2 with new words typed; another write (Add) reads the list again, now with 2 own: false.
    await page.click('li.qe-row[data-q="2"] .qe-edit');
    await fill(page, '.qe-edit input', 'Is there a dog menu?');
    flip.add(2);
    await addQuestion(page, 'Do you sell dog treats?');
    let r = await rows(page);
    assert.deepEqual(r.find((x) => x.id === 2), { ...r.find((x) => x.id === 2), ro: true, note: NOTE, controls: [] });
    assert.notEqual(r.find((x) => x.id === 2).text, 'Is there a dog menu?', 'the typed words were never sent');
    assert.equal(await page.evaluate(() => document.querySelector('dialog.questions-dialog form.qe-edit')), null, 'the form is gone');
    assert.equal(await focusOf(page), 'add-input', 'Add keeps the focus in its field');
    assert.deepEqual(qCalls(page).map(([m, p]) => `${m} ${p}`), ['POST /questions', 'GET /questions']);
    // An open confirmation on 1; its Delete button kept by the test; then 1 comes back own: false.
    page.requests.length = 0;
    await page.click('li.qe-row[data-q="1"] .qe-delete');
    await page.evaluate(() => { window.staleDelete = document.querySelector('.qe-confirm-delete'); });
    flip.add(1);
    await addQuestion(page, 'Do you sell dog coats?');
    r = await rows(page);
    assert.deepEqual([r.find((x) => x.id === 1).ro, r.find((x) => x.id === 1).controls], [true, []]);
    assert.equal(await page.evaluate(() => document.querySelector('dialog.questions-dialog .qe-confirm')), null, 'the confirmation is gone');
    // The stale button still has its handler: a press reaches send(), which refuses a write for an own: false question.
    assert.equal(await page.evaluate(() => { const b = window.staleDelete; b.click(); return b.isConnected; }), false);
    await sleep(300);
    assert.deepEqual(qCalls(page).map(([m, p]) => `${m} ${p}`), ['POST /questions', 'GET /questions'], 'no DELETE');
    assert.deepEqual((await rows(page)).filter((x) => x.id === 1 || x.id === 2).map((x) => [x.id, x.ro]), [[1, true], [2, true]], 'both still listed');
    // Nothing hidden is left open: one Esc closes the dialog (§B.6 would close an open form or confirmation first).
    await closeEditor(page);
    assert.equal(await page.evaluate(() => document.activeElement?.classList.contains('edit-questions')), true, 'the focus back on the link');
    assertNoJsErrors(page);
  });

  test('stale UI: a Save that failed while the editor was closed is not given back as a form (nor its Try again) once the question reads own: false; no error, no request', { timeout: TEST_TIMEOUT }, async (t) => {
    const flip = new Set();
    const { page } = await ned(fresh, t, { route: (p, m, tk) => ownRoute(p, m, tk, flip) });
    let release;
    const gate = new Promise((r) => { release = r; });
    let held = 1;
    await page.route(/\/api\/v2\/questions\/2$/, async (req) => {
      if (req.method !== 'PATCH' || !held) return null;
      held -= 1;
      await gate;
      return { status: 500, body: { error: 'boom' } };
    });
    await openEditor(page);
    await page.click('li.qe-row[data-q="2"] .qe-edit');
    await fill(page, '.qe-edit input', 'Is there a dog menu?');
    await page.press('Enter');
    await page.waitFor(() => document.querySelector('.qe-save')?.textContent === 'Saving…', { message: 'saving' });
    await page.click('.dialog-close');
    await page.waitFor(() => !document.querySelector('dialog.questions-dialog'), { message: 'closed' });
    flip.add(2);
    // Offer B ("Rooftop bar") while A's PATCH is on its way; then A's PATCH fails (kept for A's editor), and an Add in
    // B reads the list again, where question 2 now reads own: false.
    await page.click('[data-focus="offering-2"]');
    await waitChart(page);
    await openEditor(page);
    release();
    await page.waitFor(() => document.querySelector('.qe-wait')?.hidden === true, { message: 'B no longer waits' });
    await addQuestion(page, 'Is the bar heated?');
    await closeEditor(page);
    // Back to A: no form, no message, no Try again; nothing sent.
    await page.click('[data-focus="offering-1"]');
    await waitChart(page);
    page.requests.length = 0;
    await openEditor(page);
    await sleep(200);
    const r = await rows(page);
    assert.deepEqual(r.find((x) => x.id === 2), { ...r.find((x) => x.id === 2), ro: true, note: NOTE, controls: [] });
    assert.equal(await page.evaluate(() => document.querySelector('dialog.questions-dialog form.qe-edit')), null);
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('dialog.questions-dialog .qe-error')].map((p) => p.textContent).filter(Boolean)), []);
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('dialog.questions-dialog .qe-retry')].filter((b) => !b.hidden).length), 0);
    assert.equal(await focusOf(page), 'dialog');
    assert.equal(apiCount(page), 0);
    assertNoJsErrors(page);
  });

  // Review of P4 (11 Nov 2026): a PATCH or DELETE answering 404 reads GET /questions (review C-1); when that list still
  // has the question but now with own: false, the old code dropped the list and kept the form with its Try again, so a
  // second write went out. Fails on the P4 build before the fix (FRONT_DIR).
  test('a PATCH or DELETE that answers 404 while GET /questions still lists the question, now own: false: that list is taken (the row read-only, the form or confirmation closed, no Try again), the status line says the write failed, focus to the next row with Edit; one write each, nothing more', { timeout: TEST_TIMEOUT }, async (t) => {
    const flip = new Set();
    const { mock, page, token } = await ned(fresh, t, { route: (p, m, tk) => ownRoute(p, m, tk, flip) });
    const before = await mock.questionsFor(token, 1);
    // The backend refuses the write with 404 and lists the question as own: false from then on.
    await page.route(/\/api\/v2\/questions\/(1|2)$/, async (req) => {
      if (req.method !== 'PATCH' && req.method !== 'DELETE') return null;
      flip.add(Number(new URL(req.url).pathname.split('/').pop()));
      return { status: 404, body: { error: 'Not Found' } };
    });
    const leftovers = () => page.evaluate(() => {
      const d = document.querySelector('dialog.questions-dialog');
      return {
        forms: d.querySelectorAll('form.qe-edit, .qe-confirm').length,
        errors: [...d.querySelectorAll('.qe-error')].map((p) => p.textContent).filter(Boolean),
        retries: [...d.querySelectorAll('.qe-retry')].filter((b) => !b.hidden).length,
      };
    });
    await openEditor(page);
    assert.deepEqual((await rows(page)).map((r) => [r.id, r.ro]), [[1, false], [2, false], [3, false]]);
    // Save on 2 → 404, the list now reads 2 own: false.
    await page.click('li.qe-row[data-q="2"] .qe-edit');
    await fill(page, '.qe-edit input', 'Is there a dog menu?');
    await page.press('Enter');
    await status(page, "Couldn't save the question.");
    let r = await rows(page);
    assert.deepEqual(r.find((x) => x.id === 2), { id: 2, ro: true, text: before.find((q) => q.id === 2).text, marks: [], note: NOTE, controls: [] });
    assert.deepEqual(await leftovers(page), { forms: 0, errors: [], retries: 0 }, 'no form, no error line, no Try again');
    assert.equal(await focusOf(page), 'qe-edit@3', 'the next row that has Edit');
    // Delete on 1 → 404, the list now reads 1 own: false; the focus passes the read-only 2.
    await page.click('li.qe-row[data-q="1"] .qe-delete');
    await page.click('.qe-confirm-delete');
    await status(page, "Couldn't delete the question.");
    r = await rows(page);
    assert.deepEqual(r.map((x) => [x.id, x.ro, x.controls.length]), [[1, true, 0], [2, true, 0], [3, false, 2]], 'both still listed, read-only');
    assert.deepEqual(await leftovers(page), { forms: 0, errors: [], retries: 0 });
    assert.equal(await focusOf(page), 'qe-edit@3');
    await sleep(300);
    assert.deepEqual(qCalls(page).map(([m, p]) => `${m} ${p}`), ['PATCH /questions/2', 'GET /questions', 'DELETE /questions/1', 'GET /questions'],
      'one write each, nothing after GET /questions said own: false');
    assert.deepEqual((await mock.questionsFor(token, 1)).map((q) => [q.id, q.text]), before.map((q) => [q.id, q.text]), 'the server unchanged');
    // Nothing hidden is left open: one Esc closes the dialog; step 2 still lists all three.
    await closeEditor(page);
    assert.equal((await step2(page)).length, 3);
    assertNoJsErrors(page);
  });

  test('the golden sample of GET /questions (c:674-736) fed verbatim: question 1 (own true) can be changed, question 2 (own false) cannot; own missing, null or the string "false" keep a row editable', { timeout: TEST_TIMEOUT }, async (t) => {
    const sample = contract.samples['questions#index'].body;
    // 1.6.0: the sample's third question (7, a geo question, own false) is offering 4's, which The Ned does not have.
    assert.deepEqual(sample.map((q) => [q.id, q.offering_id, q.own]), [[1, 1, true], [2, 1, false], [7, 4, false]]);
    let body = sample;
    const { page } = await ned(fresh, t, { route: (p) => p.route(QUESTIONS, (req) => (req.method === 'GET' ? { status: 200, body } : null)) });
    assert.deepEqual(await step2(page), [sample[0].text, sample[1].text], 'step 2 lists both, as before');
    await openEditor(page);
    assert.deepEqual(await rows(page), [
      { id: 1, ro: false, text: sample[0].text, marks: [], note: null, controls: ['qe-edit', 'qe-delete'] },
      { id: 2, ro: true, text: sample[1].text, marks: [], note: NOTE, controls: [] },
    ]);
    // Only a JSON false: the same rows with own left out, null, and the string "false".
    const { own: _, ...noOwn } = sample[0];
    body = [noOwn, { ...sample[1], own: null }, { ...sample[1], id: 3, text: 'What is hotels with a pool in Sochi?', own: 'false' }];
    await page.goto(await page.evaluate(() => location.href));
    await waitChart(page);
    await openEditor(page);
    assert.deepEqual((await rows(page)).map((r) => [r.id, r.ro, r.note, r.controls]), [
      [1, false, null, ['qe-edit', 'qe-delete']], [2, false, null, ['qe-edit', 'qe-delete']], [3, false, null, ['qe-edit', 'qe-delete']],
    ]);
    assertNoJsErrors(page);
  });

  test('375px: read-only rows have no buttons and as much air under the quiet line as over the text; the own row\'s Edit and Delete and Add stay ≥ 44px; no sideways scroll', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(fresh, t, { env: { NOT_OWN: 'auto' }, query: '?place=12&offering=2&question=4&llm=1', viewport: { width: 375, height: 812, mobile: true } });
    await openEditor(page);
    const r = await page.evaluate(() => {
      const d = document.querySelector('dialog.questions-dialog');
      const box = d.getBoundingClientRect();
      const hs = [...d.querySelectorAll('.qe-actions button, .qe-add-button, .dialog-close')].map((b) => [b.textContent, Math.round(b.getBoundingClientRect().height)]);
      const air = [...d.querySelectorAll('li.qe-row.is-readonly')].map((li) => {
        const l = li.getBoundingClientRect(), t = li.querySelector('.qe-text').getBoundingClientRect(), n = li.querySelector('.qe-readonly-note').getBoundingClientRect();
        return [Math.round(t.top - l.top), Math.round(l.bottom - n.bottom), n.height > 0, n.top >= t.bottom - 1];
      });
      return { w: Math.round(box.width), sw: d.scrollWidth, cw: d.clientWidth, doc: document.documentElement.scrollWidth, hs, air,
        buttons: d.querySelectorAll('li.qe-row.is-readonly button').length };
    });
    assert.equal(r.w, 375);
    assert.ok(r.sw <= r.cw && r.doc <= 375, `no sideways scroll (${r.sw}/${r.cw}, ${r.doc})`);
    assert.ok(r.hs.length >= 4 && r.hs.every(([, hh]) => hh >= 44), JSON.stringify(r.hs));
    assert.equal(r.buttons, 0);
    assert.equal(r.air.length, 3);
    for (const [top, bottom, shown, under] of r.air) {
      assert.ok(shown && under, JSON.stringify(r.air));
      assert.ok(Math.abs(top - bottom) <= 1.5, `air over the text ${top}, under the line ${bottom}`);
    }
    assertNoJsErrors(page);
  });
});
