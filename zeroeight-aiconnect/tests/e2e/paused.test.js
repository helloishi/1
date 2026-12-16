// Owner's decision (1) of 5 Nov 2026, "Paused": `active: false` only means "out of the nightly automatic updates", not
// "never asked". A paused question is loaded and charted exactly like an active one (per selection, per assistant, on
// an explicit choice; the matrix loads it too) and reads "Paused" in step 2, the editor and the matrix. Step 4 with
// answers: the chart plus one quiet line near the statistics, "Paused: AI check isn't asking this question now.
// Answers up to <the latest answer's day>."; with no answer from the chosen assistants: "Paused" / "AI check isn't
// asking this question now. No answers yet." "Compare all questions" counts paused questions too.
// Data: the owner's WOLK (tests/e2e/wolk.js): questions 31–33 active, 34 "An old question" paused; ChatGPT and Claude.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, TEST_TIMEOUT } from './fixture.js';
import { chartQueries, readAnalytics } from './ui.js';
import { pt } from './chart-geometry.js';
import { wolkPage, settled, SERIES, QUESTIONS, LLMS } from './wolk.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pairs = (page) => chartQueries(page).map((q) => `${q.question_id}:${q.llm_id}`);
// The day as the page writes it (en-GB, "12 Oct"; the year only when it is not this one).
const day = (iso) => { const d = new Date(iso); return d.toLocaleString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Europe/London', ...(d.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) }); };
const LINE = (iso) => `Paused: AI check isn't asking this question now. Answers up to ${day(iso)}.`;
// Question 34 (paused): ChatGPT 3 answers, the latest on 12 Oct (sent out of order: the page sorts); Claude 1, 14 Oct.
const Q34_CHATGPT = [pt(9701, '2026-10-02T09:00:00Z', 2, 1), pt(9703, '2026-10-12T10:00:00Z', null, 0), pt(9702, '2026-10-07T09:00:00Z', 1, 1)];
const Q34_CLAUDE = [pt(9711, '2026-10-14T09:00:00Z', 3, 1)];
const withQ34 = (extra) => (q) => ({ ...SERIES, ...extra })[`${q.question_id}:${q.llm_id}`] ?? [];
const choose = async (page, id) => {
  // Build 55-68: a paused question sits under the closed "Paused questions (n)" fold while others are asked; open it.
  if (await page.evaluate((k) => !!document.querySelector(`[data-focus="question-${k}"]`)?.closest('ul[hidden]'), id)) await page.click('.q-paused-fold');
  await page.click(`[data-focus="question-${id}"]`);
  await page.waitFor((want) => new URLSearchParams(location.search).get('question') === want && !document.querySelector('.chart-area .skeleton'),
    { message: `question ${id}` }, String(id));
};
const step4 = (page) => page.evaluate(() => {
  const line = document.querySelector('.chart-area .chart-paused');
  const cs = line ? getComputedStyle(line) : null;
  const n = document.querySelector('.chart-area .notice-first, .chart-area .notice-period');
  return {
    line: line?.textContent ?? null,
    after: line?.previousElementSibling ? `${line.previousElementSibling.tagName}#${line.previousElementSibling.id}` : null,
    look: cs ? [cs.color, cs.fontSize, cs.lineHeight] : null,
    svg: !!document.querySelector('.chart-area svg.chart'),
    key: !!document.querySelector('.chart-area .chart-key'),
    notice: n ? { cls: n.className, parts: [...n.children].map((c) => c.textContent) } : null,
    summary: document.querySelector('#chart-summary').textContent,
  };
});

e2eSuite('e2e: "Paused" questions (owner\'s decision (1) of 5 Nov 2026)', (fresh) => {
  test('step 4, a paused question with answers: chosen, exactly one GET per chosen assistant (none on hover or focus), the chart, and one quiet line under the statistics with the latest answer\'s day; with two assistants under the table; a period with none of them says it is paused', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { series: withQ34({ '34:1': Q34_CHATGPT, '34:2': Q34_CLAUDE }) });
    let a = await readAnalytics(page);
    assert.deepEqual(a.questions.at(-1), { text: 'An old question', pressed: 'false', paused: true }, 'step 2: "Paused" under its text');
    await page.evaluate(() => document.querySelector('[data-focus="question-34"]').focus());
    await page.evaluate(() => document.querySelector('[data-focus="question-34"]').dispatchEvent(new MouseEvent('mouseover', { bubbles: true })));
    await sleep(300);
    assert.deepEqual(pairs(page), [], 'no request on hover or focus');
    await choose(page, 34);
    assert.deepEqual(pairs(page), ['34:1'], 'one request: the chosen assistant');
    let s = await step4(page);
    assert.equal(s.svg, true, 'its answers from before it was paused, charted');
    assert.equal(s.notice, null);
    assert.equal(s.line, LINE('2026-10-12T10:00:00Z'));
    assert.equal(s.after, 'P#chart-stats', 'right under the statistics');
    assert.deepEqual(s.look, ['rgb(77, 75, 70)', '13px', '18px'], 'quiet: --ink-2, 13/18, no box');
    assert.ok(s.summary.includes(LINE('2026-10-12T10:00:00Z')), s.summary);
    a = await readAnalytics(page);
    assert.equal(a.points.length, 3);
    assert.deepEqual(a.questions.at(-1), { text: 'An old question', pressed: 'true', paused: true });

    // Claude on: one request for it alone; the line now under the table, with the latest of both (14 Oct).
    await page.click('[data-focus="llm-2"]');
    await page.waitFor(() => document.querySelector('#chart-compare tr[data-llm="2"].is-ok'), { message: 'Claude loaded' });
    assert.deepEqual(pairs(page), ['34:1', '34:2']);
    s = await step4(page);
    assert.equal(s.line, LINE('2026-10-14T09:00:00Z'));
    assert.equal(s.after, 'TABLE#chart-compare');
    assert.ok(s.summary.includes(LINE('2026-10-14T09:00:00Z')), s.summary);

    // 7 days: none of its answers (all in October): the period notice says it is paused too; no request.
    await page.click('[data-period="7"]');
    s = await step4(page);
    assert.equal(s.notice.cls, 'notice notice-period');
    assert.deepEqual(s.notice.parts.slice(0, 3), ['No answers in the last 7 days.', `The latest answer (Claude) is from ${day('2026-10-14T09:00:00Z')}.`,
      "Paused: AI check isn't asking this question now."]);
    assert.equal(s.line, null);
    assert.deepEqual(pairs(page), ['34:1', '34:2']);
    assertNoJsErrors(page);
  });

  test('step 4, a paused question with no answers from the chosen assistants: still one request, then "Paused" / "AI check isn\'t asking this question now. No answers yet." (no key); another assistant\'s answers in memory are named', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { series: withQ34({ '34:1': [], '34:2': Q34_CLAUDE }) });
    await choose(page, 34);
    assert.deepEqual(pairs(page), ['34:1']);
    let s = await step4(page);
    assert.deepEqual(s.notice, { cls: 'notice notice-first notice-paused',
      parts: ['Paused', "AI check isn't asking this question now. No answers yet.", 'See which questions have answers'] });
    assert.deepEqual([s.svg, s.key, s.line], [false, false, null]);
    assert.equal(s.summary, "Paused. AI check isn't asking this question now. No answers yet.");
    assert.doesNotMatch(await page.evaluate(() => document.querySelector('.chart-area').textContent), /Asked tonight|Not asked yet/);
    // Claude alone: its answer (one request); ChatGPT alone again: from memory, and Claude is named.
    await page.click('[data-focus="llm-2"]');
    await page.waitFor(() => document.querySelector('#chart-compare tr[data-llm="2"].is-ok'), { message: 'Claude loaded' });
    await page.click('[data-focus="llm-1"]');
    await page.waitFor(() => document.querySelector('.chart-area .chart-paused') && !document.querySelector('#chart-compare'), { message: 'Claude alone' });
    assert.equal((await step4(page)).line, LINE('2026-10-14T09:00:00Z'));
    await page.click('[data-focus="llm-1"]');
    await page.waitFor(() => document.querySelector('#chart-compare'), { message: 'both' });
    await page.click('[data-focus="llm-2"]');
    await page.waitFor(() => document.querySelector('.chart-area .notice-paused'), { message: 'ChatGPT alone' });
    s = await step4(page);
    assert.deepEqual(s.notice.parts, ['Paused', "AI check isn't asking this question now. No answers yet.", 'Claude has answers to this question.', 'See which questions have answers']);
    assert.deepEqual(pairs(page), ['34:1', '34:2'], 'each pair once');
    assertNoJsErrors(page);
  });

  test('matrix: paused rows are loaded like the others (exact pairs, "Loading k of n" counts them), with real cells and a "Paused" tag; a paused row with no answers anywhere reads "Paused" across; its cell puts it on the page from memory', { timeout: TEST_TIMEOUT }, async (t) => {
    const questions = [...QUESTIONS, { id: 35, active: false, offering_id: 5, text: 'Another paused one' }];
    const track = { now: 0, max: 0, hold: 120 };
    const { page } = await wolkPage(fresh, t, { questions, track, series: withQ34({ '34:1': Q34_CHATGPT, '34:2': [], '35:1': [], '35:2': [] }) });
    await page.click('.compare-all');
    await page.waitFor(() => document.querySelector('dialog.matrix-dialog')?.open, { message: 'open' });
    assert.match(await page.evaluate(() => document.querySelector('.sheet-progress-text').textContent), /^Loading \d+ of 10…$/, '5 questions × 2 assistants');
    await page.waitFor(() => { const d = document.querySelector('dialog.matrix-dialog'); return d && !d.querySelector('.is-loading') && !d.querySelector('.sheet-cancel'); }, { message: 'loaded' });
    assert.deepEqual(pairs(page).sort(), ['31:2', '32:1', '32:2', '33:1', '33:2', '34:1', '34:2', '35:1', '35:2'], 'every pair not in memory, each once');
    assert.ok(track.max <= 2);
    // 55-33: the totals (their column and the "All questions" row) are checked in matrix.test.js.
    const rows = await page.evaluate(() => [...document.querySelectorAll('.matrix tbody tr:not(.matrix-row-total)')].slice(3).map((tr) => [tr.className, tr.querySelector('th').textContent,
      [...tr.querySelectorAll('td:not(.matrix-total)')].map((td) => (td.querySelector('button.cell') ? td.querySelector('.cell-named').textContent : td.textContent))]));
    assert.deepEqual(rows, [
      ['matrix-row-paused', 'An old question, Paused', ['Named in 2 of 3', 'ClaudeNo answers yet']],
      ['matrix-row-paused matrix-row-idle', 'Another paused one', ['Paused']],
    ]);
    // ChatGPT × question 34: on the page from memory (no request), with its paused line.
    await page.click('.matrix tbody tr:nth-child(4) button.cell');
    await page.waitFor(() => !document.querySelector('dialog.matrix-dialog') && /question=34/.test(location.search), { message: 'on the page' });
    await settled(page);
    assert.equal((await step4(page)).line, LINE('2026-10-12T10:00:00Z'));
    assert.equal(pairs(page).length, 9, 'no request for it');
    assertNoJsErrors(page);
  });

  test('"Compare all questions" counts paused questions: one active + one paused with one assistant shows it; one question alone does not', { timeout: TEST_TIMEOUT * 2 }, async (t) => {
    const one = [LLMS[0]];
    const link = (page) => page.evaluate(() => !!document.querySelector('.compare-all'));
    let { page } = await wolkPage(fresh, t, { llms: one, questions: [QUESTIONS[0], QUESTIONS[3]] });
    assert.equal(await link(page), true, 'two questions (one paused), one assistant');
    ({ page } = await wolkPage(fresh, t, { llms: one, questions: [QUESTIONS[0]] }));
    assert.equal(await link(page), false, 'one question, one assistant: nothing to compare');
    ({ page } = await wolkPage(fresh, t, { llms: one, questions: [QUESTIONS[3]], query: '?place=12&question=34&llm=1' }));
    assert.equal(await link(page), false, 'one paused question, one assistant');
    ({ page } = await wolkPage(fresh, t, { questions: [QUESTIONS[3]], query: '?place=12&question=34&llm=1' }));
    assert.equal(await link(page), true, 'one paused question, two assistants');
    assertNoJsErrors(page);
  });
  test('review b28 F4: "Answers up to" is the newest answer of all the chosen assistants, here the FIRST one\'s (ChatGPT 14 Oct, Claude 12 Oct), not the last assistant\'s', { timeout: TEST_TIMEOUT }, async (t) => {
    const first = [pt(9701, '2026-10-02T09:00:00Z', 2, 1), pt(9702, '2026-10-14T10:00:00Z', 1, 1)];
    const last = [pt(9711, '2026-10-12T10:00:00Z', 1, 1)];
    const { page } = await wolkPage(fresh, t, { query: '?place=12&llm=1,2', series: withQ34({ '34:1': first, '34:2': last }) });
    await choose(page, 34);
    await page.waitFor(() => document.querySelector('#chart-compare tr[data-llm="1"].is-ok') && document.querySelector('#chart-compare tr[data-llm="2"].is-ok'), { message: 'both loaded' });
    const s = await step4(page);
    assert.equal(s.line, LINE('2026-10-14T10:00:00Z'));
    assert.equal(s.after, 'TABLE#chart-compare');
    assertNoJsErrors(page);
  });
});
