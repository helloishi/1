// ТЗ v5 F and G: the first entry, and one screen says one thing once. One test per row of table G whose decision is
// "remove" or "change" (6, 7, 8, 9, 12, 14, 15, 17): the removed copy is gone, the one kept is there exactly once. The
// visible text of a block is read as shown (text nodes outside [hidden], .sr-only, <title> and display: none; the
// note on the chart is aria-hidden but drawn, so it counts). Plus F on the owner's data: the first entry explains what
// happens and what a dot will mean, promises no time, and keeps the block no taller than the chart that replaces it.
// Data: the owner's WOLK (tests/e2e/wolk.js): question 31 — ChatGPT 10 answers named 1st–3rd (23.jpg), Claude 5
// answers never named (22.jpg); question 32 — Claude none. Dates in Europe/London (BST).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, TEST_TIMEOUT } from './fixture.js';
import { apiCalls, chartQueries, readDialog } from './ui.js';
import { wolkPage, settled, LLMS } from './wolk.js';

const DESK = { width: 1280, height: 900 };
// What a block shows, as one string (pieces joined by " ¦ ").
const shown = (page, sel) => page.evaluate((s) => {
  const out = [];
  const walk = (n) => {
    if (n.nodeType === 3) { if (n.textContent.trim()) out.push(n.textContent.trim()); return; }
    if (n.nodeType !== 1) return;
    if (n.hidden || n.classList.contains('sr-only') || n.tagName.toLowerCase() === 'title' || getComputedStyle(n).display === 'none') return;
    for (const c of n.childNodes) walk(c);
  };
  for (const root of document.querySelectorAll(s)) walk(root);
  return out.join(' ¦ ');
}, sel);
const count = (hay, re) => (hay.match(re) || []).length;
const answerCalls = (page) => apiCalls(page, 'GET', /^\/analytics_data\/\d+\.json$/).map((c) => c.path);
const openLatest = async (page) => {
  await page.click('#latest-action');
  return readDialog(page);
};

e2eSuite('e2e: the first entry and no repeats (ТЗ v5 F, G)', (fresh) => {
  test('G 6: the intro says how to read the chart only — the numbered steps say what to choose', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { viewport: DESK });
    const intro = await shown(page, 'p.analytics-intro');
    assert.equal(intro, 'Each dot on the chart is one answer: the higher the dot, the higher the AI assistant ranked your business.');
    const main = await shown(page, 'main');
    assert.equal(count(main, /Choose something you offer, a question and an AI assistant/g), 0, 'the old first sentence is gone');
    assert.equal(count(main, /Each dot on the chart is one answer/g), 1);
    assertNoJsErrors(page);
  });

  test('G 7 (22.jpg): "WOLK was not named" is said once, by the finding; the note on the chart has no name and nothing bold', { timeout: TEST_TIMEOUT }, async (t) => {
    for (const viewport of [DESK, { width: 375, height: 812, mobile: true }]) {
      const { page } = await wolkPage(fresh, t, { viewport, query: '?place=12&question=31&llm=2' });
      const area = await shown(page, '.chart-area');
      const finding = await shown(page, '#chart-standfirst');
      assert.equal(finding, 'Claude did not name WOLK in ¦ any of its 5 ¦ answers to this question.');
      assert.equal(count(area, /WOLK/g), 1, `${viewport.width}: the business named once in step 4: ${area}`);
      assert.equal(count(area, /wasn't named|Your business/g), 0, `${viewport.width}: no second "not named" in the note`);
      const note = await page.evaluate(() => ({
        lines: [...document.querySelectorAll('svg.chart g.guide tspan')].map((s) => s.textContent),
        bold: document.querySelectorAll('svg.chart .guide-lead').length,
        sr: document.querySelector('#chart-guide-sr')?.textContent ?? null,
      }));
      const verb = viewport.mobile ? 'Tap' : 'Click';
      assert.deepEqual(note.lines.join(' '), `${verb} a dot to see which businesses were named.`);
      assert.equal(note.bold, 0);
      assert.equal(note.sr, 'Open an answer to see which businesses were named.');
      await page.close();
    }
  });

  test('G 8: the label at the latest dot is "Latest"; the latest result is said once, in the preview (22.jpg and 23.jpg)', { timeout: TEST_TIMEOUT }, async (t) => {
    for (const [llm, result] of [[2, 'not named'], [1, 'named 1st']]) {
      const { page } = await wolkPage(fresh, t, { viewport: DESK, query: `?place=12&question=31&llm=${llm}` });
      const callout = await page.evaluate(() => [...document.querySelectorAll('svg.chart g.callout text')].map((e) => e.textContent));
      assert.deepEqual(callout, ['Latest']);
      const area = await shown(page, '.chart-area');
      assert.equal(count(area, new RegExp(`(^|[^\\w])${result}`, 'g')), 1, `"${result}" once in step 4: ${area}`);
      assert.match(await page.evaluate(() => document.querySelector('#latest-meta').textContent), new RegExp(`· ${result}$`));
      await page.close();
    }
  });

  test('G 9: the preview is one line and the action (no "The businesses it named…"), 44px high at 1280', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { viewport: DESK, query: '?place=12&question=31&llm=1' });
    const r = await page.evaluate(() => {
      const pv = document.querySelector('#latest-preview');
      return { inside: !!pv.querySelector('.latest-inside'), h: pv.clientHeight, ps: pv.querySelectorAll('p').length };
    });
    assert.deepEqual([r.inside, r.ps], [false, 1]);
    assert.ok(r.h <= 44, `preview ${r.h}px`);
    const area = await shown(page, '.chart-area');
    assert.equal(count(area, /The businesses it named/g), 0);
    assert.equal(count(area, /see the full answer/g), 1, 'what an answer holds is said once, by the note on the chart');
    assertNoJsErrors(page);
  });

  test('G 12: with two assistants the shapes are keyed once, in the table over the chart; the key says Named / Not named only; the tabs have no shapes', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { viewport: DESK, query: '?place=12&question=31&llm=1,2' });
    const r = await page.evaluate(() => ({
      table: document.querySelectorAll('table#chart-compare tbody .series-icon').length,
      icons: document.querySelectorAll('.series-icon').length,
      tabs: document.querySelectorAll('.llm-bar svg').length,
      key: document.querySelector('.chart-area .chart-key').textContent,
      keySvg: document.querySelectorAll('.chart-area .chart-key svg').length,
      finding: !!document.querySelector('#chart-standfirst'),
      stats: !!document.querySelector('#chart-stats'),
      preview: !!document.querySelector('#latest-preview'),
    }));
    assert.deepEqual(r, { table: 2, icons: 2, tabs: 0, key: 'NamedNot named', keySvg: 0, finding: false, stats: false, preview: false });
    const area = await shown(page, '.chart-area');
    assert.equal(count(area, /WOLK/g), 1, `the business once, in the table's caption: ${area}`);
    assert.equal(count(area, /Claude/g), 1, 'each assistant once');
    assertNoJsErrors(page);
  });

  test('G 14/15: with tabs the popup says the assistant once (the tab) and the time once (the position); title "Answer", its accessible name "Answer from Claude"; the zone read after the position', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { viewport: DESK, query: '?place=12&question=31&llm=2' });
    const d = await openLatest(page);
    assert.equal(d.head, 'Answer from Claude', 'textContent with the sr-only part');
    const r = await page.evaluate(() => {
      const dlg = document.querySelector('dialog.answer-dialog');
      return {
        who: !!dlg.querySelector('.headline-who'),
        sr: dlg.querySelector('#answer-title .sr-only')?.textContent ?? null,
        zone: dlg.querySelector('#answer-pos .pos-zone')?.textContent ?? null,
        zoneSr: dlg.querySelector('#answer-pos .pos-zone')?.classList.contains('sr-only') ?? null,
      };
    });
    assert.deepEqual(r, { who: false, sr: ' from Claude', zone: ' BST, choose a day', zoneSr: true });
    const top = await shown(page, 'dialog.answer-dialog .dialog-top, dialog.answer-dialog .answer-headline');
    assert.match(top, /^Answer ¦ /, 'the visible title is "Answer"');
    assert.equal(count(top, /Claude/g), 1, `the assistant once on screen: ${top}`);
    const all = await shown(page, 'dialog.answer-dialog');
    assert.equal(count(all, /01:02/g), 1, `the time once on screen: ${all}`);
    assert.equal(count(all, /BST|GMT/g), 0, 'the zone is read, not shown (the line under the chart shows it)');
    await page.send('Accessibility.enable');
    const { nodes } = await page.send('Accessibility.getFullAXTree');
    const names = nodes.filter((n) => !n.ignored).map((n) => [n.role?.value, n.name?.value]);
    assert.ok(names.some(([role, name]) => role === 'heading' && name === 'Answer from Claude'), 'the heading\'s accessible name keeps the assistant');
    assert.ok(names.some(([role, name]) => role === 'dialog' && name === 'Answer from Claude'), 'and so does the dialog\'s');
    const pos = names.filter(([role, name]) => role === 'button' && /^Answer 5 of 5 \(latest\) · /.test(name ?? '')).map(([, name]) => name);
    assert.deepEqual(pos, ['Answer 5 of 5 (latest) · 22 Oct, 01:02 BST, choose a day'], 'the position with its zone');
    assertNoJsErrors(page);
  });

  test('G 14: without tabs (one active assistant) the title names it in full, once', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { viewport: DESK, llms: [LLMS[0]], query: '?place=12&question=31&llm=1' });
    const d = await openLatest(page);
    assert.equal(d.head, 'Answer from ChatGPT (gpt-4o)');
    assert.equal(d.assistant, 'ChatGPT (gpt-4o)');
    assert.equal(await page.evaluate(() => !!document.querySelector('dialog .popup-tabs') || !!document.querySelector('dialog #answer-title .sr-only')), false);
    const top = await shown(page, 'dialog.answer-dialog .dialog-top, dialog.answer-dialog .answer-headline');
    assert.equal(count(top, /ChatGPT/g), 1, top);
    assert.equal(count(top, /01:01/g), 1, top);
    assertNoJsErrors(page);
  });

  test('G 17: the PDF cover names the business once, in its h1 (no "Business" fact)', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { viewport: DESK, query: '?place=12&question=31&llm=2' });
    await openLatest(page);
    await page.evaluate(() => {
      window.prints = [];
      window.print = () => {
        const r = document.getElementById('print-report');
        window.prints.push({ h1: r.querySelector('.pr-cover h1').textContent,
          facts: [...r.querySelectorAll('.pr-facts dt')].map((dt) => dt.textContent), cover: r.querySelector('.pr-cover').textContent });
      };
    });
    await page.click('dialog .pdf-button');
    await page.clickText('All 5 answers', { within: '#pdf-menu button' });
    await page.waitFor(() => window.prints?.length === 1, { message: 'printed' });
    const [p] = await page.evaluate(() => window.prints);
    assert.equal(p.h1, 'How AI names WOLK');
    assert.deepEqual(p.facts, ['You offer', 'Question', 'AI assistant', 'Period', 'Answers', 'Summary', 'Generated']);
    assert.equal(count(p.cover, /WOLK/g), 1, 'the business once on the cover');
    assertNoJsErrors(page);
  });

  // ---------------------------------------------------------------- F

  test('F (29 Oct 2026: "Asked tonight"): no answers yet from Claude — what happens and when, the way on (the matrix); the key; the block no taller than the chart', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { viewport: DESK, query: '?place=12&question=31&llm=2' });
    const chartH = await page.evaluate(() => document.querySelector('.chart-area').getBoundingClientRect().height);
    page.requests.length = 0;
    await page.click('[data-focus="question-32"]');
    await page.waitFor(() => /question=32/.test(location.search) && document.querySelector('.chart-area .notice-first'), { message: 'first entry' });
    await settled(page);
    const r = await page.evaluate(() => {
      const n = document.querySelector('.chart-area .notice-first');
      return {
        parts: [...n.children].map((e) => [e.tagName, e.textContent]),
        summary: document.querySelector('#chart-summary').textContent,
        key: document.querySelector('.chart-area .chart-key')?.textContent ?? null,
        svg: !!document.querySelector('.chart-area svg'),
        period: document.querySelector('.period').hidden,
        h: document.querySelector('.chart-area').getBoundingClientRect().height,
        weight: getComputedStyle(n.querySelector('.notice-title')).fontWeight,
      };
    });
    // Review UX10: what a dot will mean is said once on this screen (the intro and the key under the notice); review
    // UX6: ChatGPT's answers to question 32 are not in memory, so no blind "Try ChatGPT": the way on is the matrix.
    // Owner's decisions of 29 Oct 2026: the nightly automation asks an active question: the notice says when.
    const body = 'AI assistants will be asked this question tonight. Answers will appear on the chart tomorrow.';
    assert.deepEqual(r.parts, [['P', 'Asked tonight'], ['P', body], ['BUTTON', 'See which questions have answers']]);
    assert.equal(r.weight, '600');
    assert.equal(r.summary, `Asked tonight. ${body}`);
    assert.deepEqual([r.key, r.svg, r.period], ['NamedNot named', false, true]);
    assert.ok(r.h <= chartH, `the block (${r.h}px) is no taller than the chart (${chartH}px)`);
    assert.deepEqual(chartQueries(page).map((q) => q.llm_id), ['2'], 'one request: the question\'s answers');
    assert.deepEqual(answerCalls(page), []);
    assertNoJsErrors(page);
  });
});
