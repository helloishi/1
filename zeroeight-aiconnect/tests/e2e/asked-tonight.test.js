// Owner's decisions of 29 Oct 2026 (contract 1.3.1: ":active," in the question params, c:209): "active" means the
// nightly automation asks AI assistants the question, once a night; a new question is created active. "Asked tonight"
// marks an active question known to have no answers — created less than 24 h ago with none in memory, or loaded with
// zero answers for every chosen assistant — in step 2, the questions editor and the matrix; step 4 then says
// "Asked tonight" / "AI assistants will be asked this question tonight. Answers will appear on the chart tomorrow."
// The label goes once answers arrive. Inactive questions are "Paused" (owner's decision (1) of 5 Nov 2026: loaded and
// charted like the others, never "Asked tonight"; see e2e/paused.test.js).
// Seed: company 2 → "The Ned" (12): offering 1 "Dog-friendly" (questions 1, 2 active; 3 inactive), 2 "Rooftop bar"
// (4, 5 active; 6 inactive; 7 "Is the rooftop bar open in winter?", active, added 2 hours before the mock started, no
// answers); llms 1 gpt-4o and 2 claude-opus-5-5 active. Questions 1-6 are dated before their answers (50 days ago).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, TEST_TIMEOUT } from './fixture.js';
import { readAnalytics, waitChart, chartQueries, signIn, chooseLanguage } from './ui.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const q = (place, question, llm) => ({ place_id: String(place), question_id: String(question), llm_id: String(llm) });
const TONIGHT = 'Is the rooftop bar open in winter?';
const TITLE = 'Asked tonight';
const BODY = 'AI assistants will be asked this question tonight. Answers will appear on the chart tomorrow.';

async function ned(fresh, t, query) {
  const ctx = await fresh(t);
  const token = await signIn(ctx, 2);
  await ctx.page.goto(`${ctx.mock.base}/admin/analytics${query}`);
  await waitChart(ctx.page);
  return { ...ctx, token };
}

// Step 2 as words: "<text> [<mark>] *" (the mark of .q-status, * = pressed). Build 55-41, step 3: a geo question's
// "Asked from …" line (.q-geo, the mock's question 2) is not a status mark: left out here, pinned in geo-55-41.test.js.
// 1.8.1 (kept by 2.0.0): the badges line (.q-badges / .qe-badges: "Language: English", a time of day, days) is
// the question's data, not a status mark: left out like the geo line.
const step2 = (page) => page.evaluate(() => [...document.querySelector('#questions-title').closest('section').querySelectorAll('button.switch')]
  .map((b) => `${(b.querySelector('.q-text') || b).textContent}${b.querySelector('.q-status:not(.q-geo):not(.q-badges)') ? ` [${b.querySelector('.q-status:not(.q-geo):not(.q-badges)').textContent}]` : ''}${b.getAttribute('aria-pressed') === 'true' ? ' *' : ''}`));
const notice = (page) => page.evaluate(() => {
  const n = document.querySelector('.chart-area .notice-first');
  return n ? { cls: n.className, parts: [...n.children].map((c) => c.textContent), summary: document.querySelector('#chart-summary').textContent,
    svg: !!document.querySelector('.chart-area svg.chart'), period: document.querySelector('.period').hidden } : null;
});
// 1.8.1 (kept by 2.0.0): the badges line (.q-badges / .qe-badges: "Language: English", a time of day, days) is
// the question's data, not a status mark: left out like the geo line.
const editorRows = (page) => page.evaluate(() => [...document.querySelectorAll('dialog.questions-dialog li.qe-row')]
  .map((r) => [r.querySelector('.qe-text').textContent, r.querySelector('.qe-status-mark:not(.qe-geo):not(.qe-badges)')?.textContent ?? null]));

e2eSuite('e2e: "Asked tonight" (owner\'s decisions of 29 Oct 2026, contract 1.3.1)', (fresh) => {
  test('step 2: the active question added today reads "Asked tonight" before anything is loaded (none in memory); old active ones do not; the inactive one reads "Paused"; hover and focus send nothing', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(fresh, t, '?place=12&offering=2&question=4&llm=1');
    assert.deepEqual(await step2(page), [
      'Which hotels in London are best for rooftop bar? *',
      "I'm visiting London for a weekend. Can you recommend a hotel with rooftop bar?",
      `${TONIGHT} [Asked tonight]`,
      'Old question about Rooftop bar [Paused]',
    ], 'active ones first (in GET order), then the paused one');
    const a = await readAnalytics(page);
    assert.deepEqual(a.questions[2], { text: TONIGHT, pressed: 'false', tonight: true });
    assert.ok(a.questionsText.includes(TONIGHT) && a.questionsText.includes('Asked tonight'), JSON.stringify(a.questionsText));
    // The same look as "Paused": 13/18 --ink-2 on its own line; ", " between for screen readers only.
    const look = await page.evaluate(() => {
      const b = document.querySelector('[data-focus="question-7"]');
      const cs = getComputedStyle(b.querySelector('.q-status-tonight'));
      // "Paused" itself (1.8.1: question 6 also has a .q-status line of badges, "Language: English", before it).
      const idle = getComputedStyle(document.querySelector('[data-focus="question-6"] .q-status-paused'));
      return { mark: [cs.color, cs.fontSize, cs.lineHeight, cs.display], idle: [idle.color, idle.fontSize, idle.lineHeight, idle.display], sr: b.querySelector('.sr-only')?.textContent };
    });
    assert.deepEqual(look.mark, look.idle);
    assert.equal(look.sr, ', ');
    page.requests.length = 0;
    await page.evaluate(() => document.querySelector('[data-focus="question-7"]').focus());
    await page.evaluate(() => document.querySelector('[data-focus="question-7"]').dispatchEvent(new MouseEvent('mouseover', { bubbles: true })));
    await sleep(300);
    assert.deepEqual(chartQueries(page), [], 'no request on hover or focus');
    assertNoJsErrors(page);
  });

  test('step 4: chosen, it is loaded (active: one request per chosen assistant) and with zero answers says "Asked tonight" exactly; the label stays in step 2', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(fresh, t, '?place=12&offering=2&question=4&llm=1');
    page.requests.length = 0;
    await page.click('[data-focus="question-7"]');
    await waitChart(page, { question: '7' });
    assert.deepEqual(chartQueries(page), [q(12, 7, 1)]);
    let n = await notice(page);
    assert.ok(n.cls.includes('notice-tonight'), n.cls);
    assert.deepEqual(n.parts, [TITLE, BODY, 'See which questions have answers']);
    assert.equal(n.summary, `${TITLE}. ${BODY}`);
    assert.deepEqual([n.svg, n.period], [false, true], 'no chart, no period');
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.notice-tonight .notice-title')).fontWeight), '600', 'the title in bold');
    assert.ok((await step2(page)).includes(`${TONIGHT} [Asked tonight] *`));
    // Two assistants chosen: the second loads, also nothing: the same notice.
    page.requests.length = 0;
    await page.click('[data-focus="llm-2"]');
    await waitChart(page, { llm: '1,2' });
    await page.waitFor(() => !document.querySelector('.chart-area .skeleton'), { message: 'loaded' });
    assert.deepEqual(chartQueries(page), [q(12, 7, 2)]);
    n = await notice(page);
    assert.deepEqual(n.parts.slice(0, 2), [TITLE, BODY]);
    assert.equal(n.summary, `${TITLE}. ${BODY}`);
    assertNoJsErrors(page);
  });

  test('the label goes once answers arrive: an answer for one assistant draws the chart and takes "Asked tonight" off step 2 and the editor', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, token } = await ned(fresh, t, '?place=12&offering=2&question=4&llm=1');
    // The night has passed for Claude: question 7 now has the answers question 4 has.
    const answers = (await mock.analytics(token, 12, 4, 2)).data;
    assert.ok(answers.length >= 6);
    await page.route(/\/api\/v2\/analytics_data\.json\?/, (req) => {
      const u = new URL(req.url);
      return u.searchParams.get('question_id') === '7' && u.searchParams.get('llm_id') === '2' ? { status: 200, body: answers } : null;
    });
    await page.click('[data-focus="question-7"]');
    await waitChart(page, { question: '7' });
    assert.ok((await step2(page)).includes(`${TONIGHT} [Asked tonight] *`), 'ChatGPT: none yet');
    await page.click('.edit-questions');
    await page.waitFor(() => document.querySelector('dialog.questions-dialog')?.open, { message: 'editor open' });
    assert.deepEqual((await editorRows(page))[2], [TONIGHT, TITLE]);
    await page.press('Escape');
    await page.waitFor(() => !document.querySelector('dialog.questions-dialog'), { message: 'closed' });
    await page.click('[data-focus="llm-2"]');
    await page.waitFor(() => document.querySelector('.chart-area svg.chart'), { message: 'chart drawn with Claude\'s answers' });
    assert.ok((await step2(page)).includes(`${TONIGHT} *`), JSON.stringify(await step2(page)));
    assert.equal(await page.evaluate(() => !!document.querySelector('.chart-area .notice-tonight')), false);
    await page.click('.edit-questions');
    await page.waitFor(() => document.querySelector('dialog.questions-dialog')?.open, { message: 'editor open' });
    assert.deepEqual((await editorRows(page))[2], [TONIGHT, null]);
    // Only ChatGPT again: answers are in memory (Claude's), so still no label: an active question with answers never shows it.
    await page.press('Escape');
    await page.waitFor(() => !document.querySelector('dialog.questions-dialog'), { message: 'closed' });
    await page.click('[data-focus="llm-2"]');
    await waitChart(page, { llm: '1' });
    assert.ok((await step2(page)).includes(`${TONIGHT} *`));
    assertNoJsErrors(page);
  });

  test('an old active question loaded with zero answers for every chosen assistant reads "Asked tonight" too (step 2 updated in place, the focus kept); it goes when an assistant with answers is chosen', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(fresh, t, '?place=12&offering=1&question=1&llm=1');
    assert.deepEqual(await step2(page), [
      'Which hotels in London are best for dog-friendly? *',
      "I'm visiting London for a weekend. Can you recommend a hotel with dog-friendly?",
      'Old question about Dog-friendly [Paused]',
    ], 'dated 50 days ago, nothing loaded: no label');
    await page.route(/\/api\/v2\/analytics_data\.json\?/, (req) => {
      const u = new URL(req.url);
      return u.searchParams.get('question_id') === '2' && u.searchParams.get('llm_id') === '1' ? { status: 200, body: [] } : null;
    });
    await page.evaluate(() => document.querySelector('[data-focus="question-2"]').focus());
    await page.press('Enter');
    await waitChart(page, { question: '2' });
    await page.waitFor(() => document.querySelector('.chart-area .notice-tonight'), { message: 'notice' });
    assert.deepEqual((await notice(page)).parts.slice(0, 2), [TITLE, BODY]);
    assert.deepEqual((await step2(page))[1], "I'm visiting London for a weekend. Can you recommend a hotel with dog-friendly? [Asked tonight] *");
    assert.equal(await page.evaluate(() => document.activeElement?.dataset.focus), 'question-2', 'the label is added in place: the focus stays');
    await page.click('[data-focus="llm-2"]');
    await page.waitFor(() => document.querySelector('.chart-area svg.chart'), { message: 'Claude has answers' });
    assert.deepEqual((await step2(page))[1], "I'm visiting London for a weekend. Can you recommend a hotel with dog-friendly? *");
    assertNoJsErrors(page);
  });

  test('matrix: the row of the question added today comes back empty and reads "Asked tonight" across the assistants; its pairs are loaded (it is active), and the paused one\'s too (5 Nov 2026: real cells and a "Paused" tag)', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(fresh, t, '?place=12&offering=2&question=4&llm=1');
    page.requests.length = 0;
    await page.click('.compare-all');
    await page.waitFor(() => { const d = document.querySelector('dialog.matrix-dialog'); return d && !d.querySelector('.is-loading') && !d.querySelector('.sheet-cancel'); },
      { message: 'matrix loaded' });
    const m = await page.evaluate(() => ({
      // 55-33: the totals (their column and the "All questions" row) are checked in matrix.test.js.
      rows: [...document.querySelectorAll('.matrix tbody tr:not(.matrix-row-total)')].map((tr) => ({
        cls: tr.className, q: tr.querySelector('th').textContent,
        cells: [...tr.querySelectorAll('td:not(.matrix-total)')].map((td) => [td.className, td.getAttribute('colspan'), td.textContent, !!td.querySelector('button')]),
      })),
      note: !document.querySelector('.matrix-note').hidden,
      look: (() => {
        const a = getComputedStyle(document.querySelector('.matrix-row-tonight .cell-state'));
        const qa = getComputedStyle(document.querySelector('.matrix-row-tonight th .q'));
        return { state: [a.textAlign], q: qa.color === getComputedStyle(document.querySelector('.matrix tbody tr:not(.matrix-row-idle) .matrix-q .q')).color };
      })(),
    }));
    assert.equal(m.rows.length, 4);
    assert.ok(m.rows[0].cells.every(([, , , button]) => button), 'question 4: answers in both cells');
    assert.deepEqual(m.rows[2], { cls: 'matrix-row-idle matrix-row-tonight', q: TONIGHT, cells: [['matrix-cell is-inactive', '3', TITLE, false]] }, 'across the two assistants and their total (55-33)');
    assert.equal(m.rows[3].cls, 'matrix-row-paused');
    assert.equal(m.rows[3].q, 'Old question about Rooftop bar, Paused');
    assert.ok(m.rows[3].cells.length === 2 && m.rows[3].cells.every(([, , , button]) => button), 'the paused question: real cells (answers from before)');
    assert.equal(m.note, false, 'no "No answers yet" footnote: the empty cells are the "Asked tonight" row');
    assert.deepEqual(m.look.state, ['center'], 'the words centred across the assistants');
    assert.equal(m.look.q, false, 'its question muted');
    const pairs = chartQueries(page).map((x) => `${x.question_id}:${x.llm_id}`).sort();
    assert.deepEqual(pairs, ['4:2', '5:1', '5:2', '6:1', '6:2', '7:1', '7:2'], 'question 7 loaded (active), 6 too (paused); 4:1 from memory');
    await page.press('Escape');
    await page.waitFor(() => !document.querySelector('dialog.matrix-dialog'), { message: 'closed' });
    assert.ok((await step2(page)).includes(`${TONIGHT} [Asked tonight]`));
    assertNoJsErrors(page);
  });

  test('a paused question (5 Nov 2026) is never "Asked tonight": "Paused" in step 2 and the editor; step 4 loads it (one request per chosen assistant) and draws its answers', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(fresh, t, '?place=12&offering=2&question=6&llm=1,2');
    assert.equal(await notice(page), null, 'no notice: it has answers');
    assert.ok(await page.evaluate(() => !!document.querySelector('.chart-area svg.chart')), 'the chart');
    assert.match(await page.evaluate(() => document.querySelector('.chart-paused').textContent), /^Paused: AI check isn't asking this question now\. Answers up to \d{1,2} [A-Z][a-z]{2}( \d{4})?\.$/);
    assert.ok((await step2(page)).includes('Old question about Rooftop bar [Paused] *'));
    assert.deepEqual(chartQueries(page).map((x) => `${x.question_id}:${x.llm_id}`).sort(), ['6:1', '6:2']);
    page.requests.length = 0;
    await page.click('.edit-questions');
    await page.waitFor(() => document.querySelector('dialog.questions-dialog')?.open, { message: 'editor open' });
    assert.deepEqual(await editorRows(page), [
      ['Which hotels in London are best for rooftop bar?', null],
      ["I'm visiting London for a weekend. Can you recommend a hotel with rooftop bar?", null],
      [TONIGHT, TITLE],
      ['Old question about Rooftop bar', 'Paused'],
    ]);
    assert.deepEqual(chartQueries(page), [], 'opening the editor sends nothing');
    assertNoJsErrors(page);
  });

  test('a backend that drops "active" (Rails without permit(:active)): the created question comes back inactive, so the status and the row say "Paused"; the POST still sent active: true', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, token } = await ned(fresh, t, '?place=12&offering=1&question=1&llm=1');
    await page.route(/\/api\/v2\/questions$/, async (req) => {
      if (req.method !== 'POST') return null;
      const sent = JSON.parse(req.postData);
      const { active, ...rest } = sent.question;
      const r = await mock.api('POST', '/questions', { token, body: { question: rest } });
      return { status: r.status, body: r.data };
    });
    page.requests.length = 0;
    await page.click('.edit-questions');
    await page.waitFor(() => document.querySelector('dialog.questions-dialog')?.open, { message: 'editor open' });
    // Contract 2.0.0 c:355 (":language_id, *обязательно"): two languages served, none chosen in advance: English.
    await chooseLanguage(page, 'English');
    await page.type('#qe-add-input', 'Is there a dog groomer nearby?');
    await page.press('Enter');
    await page.waitFor(() => document.querySelector('.qe-status')?.textContent, { message: 'status' });
    assert.equal(await page.evaluate(() => document.querySelector('.qe-status').textContent), 'Question added. It is marked “Paused” for now.');
    const posts = page.requests.filter((r) => r.method === 'POST' && /\/questions$/.test(r.url)).map((r) => JSON.parse(r.postData));
    assert.deepEqual(posts, [{ question: { text: 'Is there a dog groomer nearby?', offering_id: 1, active: true, language_id: 1 } }],
      'language_id 1: English, the first row of GET /api/v2/languages (the sample\'s, c:590-598)');
    assert.deepEqual((await editorRows(page)).at(-1), ['Is there a dog groomer nearby?', 'Paused']);
    assertNoJsErrors(page);
  });
});
