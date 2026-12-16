// Review fixes of ТЗ v5 (22 Oct 2026, findings R1–R5, H1, M1–M5, L1–L7, F1–F16, UX1–UX16): one test per real bug the
// review found, each failing on the build before the fixes (session scratchpad pre-V5fix/, run with FRONT_DIR), and the
// new behaviour the review asked for. Data: the owner's WOLK (tests/e2e/wolk.js), Europe/London.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, TEST_TIMEOUT } from './fixture.js';
import { apiCalls, chartQueries, readDialog, dialogGone, until } from './ui.js';
import { pt, WOLK_CHATGPT, WOLK_CLAUDE, measureChart, chartViolations } from './chart-geometry.js';
import { wolkPage, settled, LLMS, LLMS3, PHONE, SERIES, QUESTIONS } from './wolk.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DAY = 864e5;
const ago = (ms) => new Date(Date.now() - ms).toISOString();
const pairs = (page) => chartQueries(page).map((q) => `${q.question_id}:${q.llm_id}`);
const details = (page) => apiCalls(page, 'GET', /^\/analytics_data\/\d+\.json$/).map((c) => Number(c.path.match(/(\d+)\.json$/)[1]));
// A response held until released from the test.
const gate = () => { let open; const p = new Promise((r) => { open = r; }); return { p, open }; };
const series = (map) => (q) => map[`${q.question_id}:${q.llm_id}`] ?? [];

e2eSuite('e2e: review fixes of ТЗ v5', (fresh) => {
  // ---- requests (R1/F8, R3/F7, F15 a)
  test('R1/F8: the popup\'s Claude tab while the page\'s request for Claude is on its way waits for it — one request, not two', { timeout: TEST_TIMEOUT }, async (t) => {
    const g = gate();
    const { page } = await wolkPage(fresh, t, { series: async (q) => { if (q.llm_id === '2') await g.p; return SERIES[`${q.question_id}:${q.llm_id}`] ?? []; } });
    await page.click('[data-focus="llm-2"]');
    await page.waitFor(() => document.querySelector('.compare-loading'), { message: 'Claude loading' });
    await page.click('.compare-read');
    await readDialog(page);
    await page.click('dialog .popup-tabs .switch-tab[data-llm="2"]');
    await sleep(300);
    g.open();
    await page.waitFor(() => document.querySelector('dialog .popup-tabs .switch-tab[data-llm="2"]')?.getAttribute('aria-pressed') === 'true'
      && document.querySelector('#answer-pos .pos-text')?.textContent.startsWith('Answer 5 of 5'), { message: 'Claude in the popup' });
    assert.deepEqual(pairs(page), ['31:2'], 'one request for Claude, shared by the page and the popup');
    assertNoJsErrors(page);
  });

  test('R3/F7: never more than two GET /analytics_data.json at once on the page — an assistant switched on then a question change; the matrix during the page\'s load', { timeout: TEST_TIMEOUT }, async (t) => {
    const track = { now: 0, max: 0, hold: 900 };
    let { page } = await wolkPage(fresh, t, { query: '?place=12&question=33&llm=1', track });
    track.max = 0;
    await page.click('[data-focus="llm-2"]');
    await sleep(100);
    await page.click('[data-focus="question-32"]');
    await until(() => page.evaluate(() => !document.querySelector('.skeleton, .compare-loading') && /question=32/.test(location.search)), 'question 32 drawn', 15000);
    assert.ok(track.max <= 2, `${track.max} at once`);
    assert.deepEqual(pairs(page).sort(), ['32:1', '32:2', '33:2']);
    await page.close();
    const track2 = { now: 0, max: 0, hold: 600 };
    ({ page } = await wolkPage(fresh, t, { llms: LLMS3, query: '?place=12&llm=1,3', track: track2, wait: false }));
    await page.waitFor(() => document.querySelector('.compare-all'), { message: 'the link' });
    await page.click('.compare-all');
    await page.waitFor(() => { const d = document.querySelector('dialog.matrix-dialog'); return d && !d.querySelector('.sheet-cancel'); }, { message: 'matrix done', timeout: 20000 });
    assert.ok(track2.max <= 2, `${track2.max} at once with the matrix over the page's load`);
    assert.equal(new Set(pairs(page)).size, pairs(page).length, 'each pair once');
    assertNoJsErrors(page);
  });

  test('F15 (a): three chosen, the question changes while the first two load: the old question\'s third is never asked', { timeout: TEST_TIMEOUT }, async (t) => {
    const track = { now: 0, max: 0, hold: 700 };
    const { page } = await wolkPage(fresh, t, { llms: LLMS3, query: '?place=12&question=33&llm=1,2,3', track, wait: false });
    await page.waitFor(() => document.querySelector('[data-focus="question-32"]'), { message: 'switches' });
    await sleep(150);
    await page.click('[data-focus="question-32"]');
    await until(() => page.evaluate(() => !document.querySelector('.skeleton, .compare-loading') && /question=32/.test(location.search)), 'question 32 drawn', 15000);
    await sleep(300);
    assert.equal(pairs(page).includes('33:3'), false, `33:3 never sent: ${pairs(page)}`);
    assert.ok(track.max <= 2);
    assertNoJsErrors(page);
  });

  // ---- the chart (H1/F1, M2, F3, F11, F12)
  test('H1/F1: four assistants, 95 answers: markers never under 9px (10 on a phone), only the latest that fit are drawn and the page says so; the invariants hold', { timeout: TEST_TIMEOUT }, async (t) => {
    const NOW = Date.now();
    const gen = (id0, n, days, fn) => Array.from({ length: n }, (_, i) => pt(id0 + i, new Date(NOW - 36e5 - (n - 1 - i) * (days * DAY / (n - 1))).toISOString(), ...fn(i)));
    const S = { '31:1': gen(30000, 40, 45, (i) => (i % 7 === 3 ? [null, 0] : [1 + ((i * 5) % 4), 1])), '31:2': gen(31000, 18, 40, (i) => (i % 3 ? [null, 0] : [4, 1])),
      '31:3': gen(32000, 25, 35, (i) => [2 + (i % 4), 1]), '31:4': gen(33000, 12, 20, (i) => [1 + (i % 3), 1]) };
    const LLMS4 = [...LLMS3, { id: 4, active: true, model: 'sonar-pro', provider: 'perplexity' }];
    for (const viewport of [{ width: 1280, height: 900 }, PHONE]) {
      const { page } = await wolkPage(fresh, t, { llms: LLMS4, series: series(S), query: '?place=12&llm=1,2,3,4', viewport });
      const m = await page.evaluate(() => ({
        rs: [...document.querySelectorAll('svg.chart-multi g.pt')].map((g) => ({ r: Number(g.querySelector('.dot').dataset.r), not: g.classList.contains('pt-not') })),
        sw: parseFloat(getComputedStyle(document.querySelector('svg.chart-multi')).getPropertyValue('--dot-sw')) || 2,
        cap: document.querySelector('.chart-cap')?.textContent ?? null,
        summary: document.querySelector('#chart-summary').textContent,
        ids: [...document.querySelectorAll('svg.chart-multi g.pt')].map((g) => g.dataset.id),
      }));
      const floor = viewport.mobile ? 5 : 4.5;
      for (const d of m.rs) assert.ok(d.r + (d.not ? m.sw / 2 : 0) >= floor - 0.01, `a marker of radius ${d.r} (${viewport.width})`);
      assert.match(m.cap, new RegExp(`^The chart shows the latest ${m.ids.length} of 95 answers\\.$`));
      assert.ok(m.summary.endsWith(m.cap), '#chart-summary says it too');
      const all = Object.entries(S).flatMap(([k, ps]) => ps.map((p) => ({ ...p, s: Number(k.split(':')[1]) })))
        .sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at) || a.s - b.s || a.id - b.id);
      assert.deepEqual(m.ids, all.slice(-m.ids.length).map((p) => String(p.id)), 'the latest ones, in the one row');
      const g = await page.evaluate(measureChart, 'svg.chart-multi', all);
      assert.deepEqual(chartViolations(g), [], `invariants at ${viewport.width}`);
      await page.close();
    }
  });

  test('F3: a tap between two assistants\' answers opens the nearer one (not the one drawn last); Enter on a Claude point opens Claude\'s answer', { timeout: TEST_TIMEOUT }, async (t) => {
    const T0 = Date.parse('2026-10-21T12:00:00Z');
    // ChatGPT at 12:00 and 14:00, Claude 30 s after ChatGPT's first: the two close ones sit 26px apart.
    const S = { '31:1': [pt(9701, new Date(T0).toISOString(), 1, 1), pt(9703, new Date(T0 + 72e5).toISOString(), 1, 1)], '31:2': [pt(9702, new Date(T0 + 30e3).toISOString(), 1, 1)] };
    const { page } = await wolkPage(fresh, t, { series: series(S), query: '?place=12&llm=1,2' });
    const at = await page.evaluate(() => {
      const c = (id) => { const d = document.querySelector(`g.pt[data-id="${id}"] .dot`); const b = d.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };
      return { gpt: c(9701), claude: c(9702) };
    });
    assert.ok(at.claude[0] - at.gpt[0] >= 20 && at.claude[0] - at.gpt[0] < 40, `${at.gpt} / ${at.claude}`);
    // 10px right of ChatGPT's centre: off its dot, inside both tap areas; ChatGPT is nearer.
    await page.clickAt(at.gpt[0] + 10, at.gpt[1]);
    let d = await readDialog(page);
    assert.equal(d.assistant, 'ChatGPT (gpt-4o)');
    await page.press('Escape');
    await dialogGone(page);
    await page.clickAt(at.claude[0] - 10, at.claude[1]);
    d = await readDialog(page);
    assert.equal(d.assistant, 'Claude (claude-opus-5-5)');
    await page.press('Escape');
    await dialogGone(page);
    await page.evaluate(() => document.querySelector('g.pt[data-id="9702"]').focus());
    await page.press('Enter');
    d = await readDialog(page);
    assert.equal(d.assistant, 'Claude (claude-opus-5-5)', 'the keyboard opens that assistant too');
    assertNoJsErrors(page);
  });

  test('F12/M2/F11: an assistant keeps its shape whatever else is chosen; lines on a paper casing; rings clear their own shapes', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { llms: LLMS3, query: '?place=12&llm=2,3', series: series({ '31:2': WOLK_CLAUDE, '31:3': [pt(9981, '2026-10-21T08:00:00Z', 4, 1), pt(9982, '2026-10-21T14:29:30Z', null, 0)] }) });
    const s = await page.evaluate(() => ({
      shapes: Object.fromEntries([...document.querySelectorAll('svg.chart-multi g.pt')].map((g) => [g.dataset.series, g.dataset.shape])),
      casings: document.querySelectorAll('svg.chart-multi .lines .line-casing').length,
      lines: document.querySelectorAll('svg.chart-multi .lines .line').length,
    }));
    assert.deepEqual(s.shapes, { 2: 'square', 3: 'diamond' }, 'Gemini is the diamond with ChatGPT off');
    assert.equal(s.casings, s.lines);
    const g = await page.evaluate(measureChart, 'svg.chart-multi', [...WOLK_CLAUDE.map((p) => ({ ...p, s: 2 })), { ...pt(9981, '2026-10-21T08:00:00Z', 4, 1), s: 3 }, { ...pt(9982, '2026-10-21T14:29:30Z', null, 0), s: 3 }]
      .sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at) || a.s - b.s));
    assert.deepEqual(chartViolations(g, { shapes: s.shapes }), []);
    assertNoJsErrors(page);
  });

  // ---- step 3 (M1/UX1, UX8)
  test('M1/UX1: step 3\'s toggles are check boxes (not the period\'s underline); on a phone the product only, never cut; the accessible name keeps the model', { timeout: TEST_TIMEOUT }, async (t) => {
    const LLMS4 = [...LLMS3, { id: 4, active: true, model: 'sonar-pro', provider: 'perplexity' }];
    for (const viewport of [{ width: 1280, height: 900 }, PHONE]) {
      const { page } = await wolkPage(fresh, t, { llms: LLMS4, query: '?place=12&llm=1,2', viewport });
      const r = await page.evaluate(() => [...document.querySelectorAll('.llm-bar .switch-tab:not(.switch-all)')].map((b) => {
        const before = getComputedStyle(b, '::before');
        const w = (sel) => b.querySelector(sel).getBoundingClientRect().width;
        const shown = w('.tab-model') > 2 && w('.tab-dot') > 2 ? b.textContent : b.querySelector('.tab-part').firstChild.textContent;
        return { text: b.textContent, shown, cut: b.scrollWidth > b.clientWidth + 1, box: [before.width, before.height, before.borderTopStyle],
          fill: before.backgroundColor, underline: getComputedStyle(b).borderBottomStyle };
      }));
      assert.deepEqual(r.map((x) => x.text), ['ChatGPT · gpt-4o', 'Claude · claude-opus-5-5', 'Gemini · gemini-2.5-pro', 'Perplexity · sonar-pro']);
      for (const x of r) {
        assert.deepEqual(x.box, ['12px', '12px', 'solid'], 'a 12px box');
        assert.equal(x.cut, false, `${x.text} is not cut`);
        assert.equal(x.underline, 'none');
      }
      assert.notEqual(r[0].fill, r[2].fill, 'on and off look different');
      assert.deepEqual(r.map((x) => x.shown), viewport.mobile ? ['ChatGPT', 'Claude', 'Gemini', 'Perplexity'] : r.map((x) => x.text), 'the product only on a phone');
      await page.close();
    }
  });

  test('UX8: with three or more assistants "All" switches them all on in one press (missing ones load, two at a time), and back to the choice before', { timeout: TEST_TIMEOUT }, async (t) => {
    const track = { now: 0, max: 0, hold: 300 };
    const { page } = await wolkPage(fresh, t, { llms: LLMS3, query: '?place=12&llm=2', track });
    const all = () => page.evaluate(() => { const b = document.querySelector('[data-focus="llm-all"]'); return [b.textContent, b.getAttribute('aria-label'), b.getAttribute('aria-pressed')]; });
    assert.deepEqual(await all(), ['All', 'All AI assistants', 'false']);
    track.max = 0;
    page.requests.length = 0;
    await page.click('[data-focus="llm-all"]');
    await page.waitFor(() => /llm=1,2,3$/.test(location.search) && document.querySelector('svg.chart-multi') && !document.querySelector('.compare-loading'), { message: 'all three' });
    assert.deepEqual(pairs(page).sort(), ['31:1', '31:3']);
    assert.ok(track.max <= 2);
    assert.deepEqual(await all(), ['All', 'All AI assistants', 'true']);
    assert.equal(await page.evaluate(() => document.activeElement?.dataset.focus), 'llm-all', 'the focus stays');
    await page.press('Enter');
    await page.waitFor(() => /llm=2$/.test(location.search) && document.querySelector('#chart-standfirst'), { message: 'back to Claude alone' });
    assert.deepEqual(await all(), ['All', 'All AI assistants', 'false']);
    assert.equal(pairs(page).length, 2, 'back from memory');
    assertNoJsErrors(page);
  });

  // ---- the table over the chart, the period (F2, F4/UX4, F5, L7, F16)
  test('F2/F4/UX4: the statistics, the table\'s place and the competitors follow the period; one ranked answer reads "Best 4th", never "—"', { timeout: TEST_TIMEOUT }, async (t) => {
    // ChatGPT: older answers 5th, the last three days 1st; Gemini: one answer, 4th, yesterday.
    const gpt = [pt(9401, ago(20 * DAY), 5, 1), pt(9402, ago(15 * DAY), 5, 1), pt(9403, ago(12 * DAY), 5, 1), pt(9404, ago(10 * DAY), 5, 1),
      pt(9405, ago(3 * DAY), 1, 1), pt(9406, ago(2 * DAY), 1, 1), pt(9407, ago(1 * DAY), 1, 1)];
    const gem = [pt(9501, ago(DAY), 4, 1)];
    let { page } = await wolkPage(fresh, t, { series: series({ '31:1': gpt }), query: '?place=12&llm=1&period=7' });
    const stats = () => page.evaluate(() => document.querySelector('#chart-stats .stats-text')?.textContent ?? null);
    assert.equal(await stats(), 'Always 1st · Answered on 3 different days');
    await page.click('.period-btn[data-period="all"]');
    await page.waitFor(() => !/period/.test(location.search), { message: 'All' });
    assert.equal(await stats(), 'Usually 5th · Best 1st · Answered on 7 different days');
    // The competitors over the period's answers only.
    await page.click('.period-btn[data-period="7"]');
    await page.click('.who-else');
    await page.waitFor(() => { const d = document.querySelector('dialog.rivals-dialog'); return d && !d.querySelector('.sheet-cancel') && d.querySelector('table.rivals'); }, { message: 'rivals' });
    assert.equal(await page.evaluate(() => document.querySelector('.rivals-scope').textContent), 'From all 3 ChatGPT answers in the last 7 days');
    assert.deepEqual(details(page).sort(), [9405, 9406, 9407]);
    await page.close();
    ({ page } = await wolkPage(fresh, t, { llms: LLMS3, series: series({ '31:1': gpt, '31:3': gem }), query: '?place=12&llm=1,3&period=7' }));
    const place = () => page.evaluate(() => [...document.querySelectorAll('#chart-compare tbody tr')].map((tr) => tr.querySelector('.compare-place').textContent));
    assert.deepEqual(await place(), ['Always 1st', 'Best 4th']);
    await page.click('.period-btn[data-period="all"]');
    await page.waitFor(() => !/period/.test(location.search), { message: 'All' });
    assert.deepEqual(await place(), ['Usually 5th · Best 1st', 'Best 4th']);
    assertNoJsErrors(page);
  });

  test('L7: an empty period with two assistants says whose the latest answer is', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { series: series({ '31:1': [pt(9601, ago(20 * DAY), 1, 1)], '31:2': [pt(9602, ago(12 * DAY), null, 0)] }), query: '?place=12&llm=1,2&period=7' });
    const lines = await page.evaluate(() => [...document.querySelectorAll('.notice-period p')].map((p) => p.textContent));
    assert.equal(lines[0], 'No answers in the last 7 days.');
    assert.match(lines[1], /^The latest answer \(Claude\) is from \d+ \w+\.$/);
    assertNoJsErrors(page);
  });

  test('F16: the matrix counts the period to the chart\'s moment, so on a page left open the two never disagree', { timeout: TEST_TIMEOUT }, async (t) => {
    const gpt = [pt(9801, ago(6 * DAY), 1, 1), pt(9802, ago(DAY), null, 0)];
    const { page } = await wolkPage(fresh, t, { series: series({ '31:1': gpt }), query: '?place=12&llm=1&period=7' });
    assert.match(await page.evaluate(() => document.querySelector('#chart-standfirst').textContent), /in 1 of its 2 answers/);
    // Two days later, with the page still open: the chart is as drawn; the matrix says the same.
    await page.evaluate(() => { const real = Date.now; Date.now = () => real() + 2 * 864e5; });
    await page.click('.compare-all');
    await page.waitFor(() => { const d = document.querySelector('dialog.matrix-dialog'); return d && !d.querySelector('.sheet-cancel'); }, { message: 'matrix' });
    const cell = await page.evaluate(() => document.querySelector('.matrix-cell[aria-current], .matrix .cell[aria-current]')?.textContent);
    assert.match(cell, /Named in 1 of 2/);
    assertNoJsErrors(page);
  });

  // ---- the matrix (UX5, UX9, UX11/L4 d)
  test('UX5/UX9: every pair on the page is shaded (not a focus-like box); "Named least" names the weakest pair once all is loaded', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { query: '?place=12&llm=1,2' });
    await page.click('.compare-all');
    await page.waitFor(() => { const d = document.querySelector('dialog.matrix-dialog'); return d && !d.querySelector('.sheet-cancel') && !d.querySelector('.cell-loading'); }, { message: 'matrix' });
    const r = await page.evaluate(() => {
      const cur = [...document.querySelectorAll('.matrix [aria-current="true"]')];
      const cs = getComputedStyle(cur[0]);
      return { n: cur.length, labels: cur.map((c) => c.getAttribute('aria-label') ?? c.textContent), bg: cs.backgroundColor, shadow: cs.boxShadow,
        least: document.querySelector('.matrix-least')?.textContent, note: document.querySelector('.matrix-current')?.textContent };
    });
    assert.equal(r.n, 2, 'question 31 × ChatGPT and × Claude');
    assert.match(r.shadow, /3px 0px 0px 0px inset/, 'a 3px rule on the left, not a ring');
    assert.notEqual(r.bg, 'rgba(0, 0, 0, 0)');
    assert.equal(r.note, 'Shaded: shown on the page now.');
    // ChatGPT 9 of 10 (q31), 3 of 5 (q32); Claude 0 of 5 (q31), 1 of 2 (q33): the least is Claude on q31.
    assert.equal(r.least, 'Named least: “Where can I get the best cheesecake in London?” with Claude, 0 of 5.');
    assertNoJsErrors(page);
  });

  test('UX11/L4 (d) → review F2/M1 (30 Oct 2026): nothing has answers: no period in the context; the grid stays, every active row "Asked tonight", the paused one "Paused" (5 Nov 2026: loaded too)', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { series: () => [], query: '?place=12&llm=1&period=7' });
    await page.click('.notice-action');
    await page.waitFor(() => { const d = document.querySelector('dialog.matrix-dialog'); return d && !d.querySelector('.sheet-cancel') && !d.querySelector('.cell-loading'); }, { message: 'matrix' });
    const r = await page.evaluate(() => ({
      empty: !!document.querySelector('dialog .matrix-empty'),
      rows: [...document.querySelectorAll('dialog table.matrix tbody tr')].map((tr) => [tr.className, tr.querySelector('th').textContent,
        [...tr.querySelectorAll('td')].map((td) => td.textContent).join('|')]),
      note: !document.querySelector('.matrix-note').hidden,
      context: document.querySelector('dialog.matrix-dialog .sheet-context').textContent,
    }));
    assert.deepEqual(r, {
      empty: false,
      rows: [
        ['matrix-row-idle matrix-row-tonight', 'Where can I get the best cheesecake in London?', 'Asked tonight'],
        ['matrix-row-idle matrix-row-tonight', 'Which bakery in Soho has a good Basque cheesecake?', 'Asked tonight'],
        ['matrix-row-idle matrix-row-tonight', 'Where to buy a whole cheesecake for a birthday?', 'Asked tonight'],
        ['matrix-row-paused matrix-row-idle', 'An old question', 'Paused'],
        // 55-33: the totals row; nothing answered, so nothing to count (each cell's assistant named for the phone).
        ['matrix-row-total', 'All questions', 'ChatGPT—|Claude—|All assistants—'],
      ],
      note: false,
      context: 'WOLK · cheesecake',
    });
    assertNoJsErrors(page);
  });

  // ---- first entry and the columns (UX6, UX10, L4 b/c)
  test('UX6/UX10/L4: the first entry names another assistant only when the page holds its answers; the way on is the matrix; the step 2 column has a dash, not a second "No questions"', { timeout: TEST_TIMEOUT }, async (t) => {
    let { page } = await wolkPage(fresh, t, { query: '?place=12&question=32&llm=2' });
    const notice = () => page.evaluate(() => [...document.querySelector('.notice-first').children].map((n) => n.textContent));
    // Owner's decisions of 29 Oct 2026: an active question with no answer from the chosen assistant: "Asked tonight".
    assert.deepEqual(await notice(), ['Asked tonight', 'AI assistants will be asked this question tonight. Answers will appear on the chart tomorrow.', 'See which questions have answers'],
      'ChatGPT\'s answers to this question are not loaded: no "Try ChatGPT"');
    page.requests.length = 0;
    await page.click('.notice-action');
    await page.waitFor(() => { const d = document.querySelector('dialog.matrix-dialog'); return d && !d.querySelector('.sheet-cancel') && !d.querySelector('.cell-loading'); }, { message: 'the matrix loaded' });
    await page.press('Escape');
    await page.waitFor(() => !document.querySelector('dialog.matrix-dialog'), { message: 'closed' });
    // ChatGPT's answers to question 32 are in memory now: it is named.
    await page.click('[data-focus="question-33"]');
    await page.waitFor(() => /question=33/.test(location.search) && !document.querySelector('.skeleton'), { message: 'q33' });
    await page.click('[data-focus="question-32"]');
    await page.waitFor(() => /question=32/.test(location.search) && document.querySelector('.notice-first'), { message: 'q32' });
    // Review F1 (30 Oct 2026): the question has been asked (ChatGPT's answers are in memory): no "Asked tonight", ТЗ v5 F's words.
    assert.deepEqual(await notice(), ['No answers from Claude yet', 'AI check asks Claude this question. Answers appear here as they come in.',
      'ChatGPT has answers to this question.', 'See which questions have answers']);
    await page.close();
    ({ page } = await wolkPage(fresh, t, { questions: [] }));
    // tz-1.3.0 §B.1: the dash of review L4 (c) gives way to "Add a question" (as "Add what you offer" in step 1).
    const col = await page.evaluate(() => ({ step2: document.querySelector('#questions-title').parentElement.textContent, sr: document.querySelector('.col-empty .sr-only')?.textContent ?? null }));
    assert.equal(col.step2, 'QuestionsAdd a question', 'no dash, no "No questions yet": the way to add one');
    assert.equal(col.sr, null);
    assertNoJsErrors(page);
  });

  // ---- who else gets named (M4, L5, UX7, F9, F10, F14)
  test('M4: with failures the context says what the table is built from ("From 8 of 10 ChatGPT answers"), and nothing else repeats it', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { detail: (id) => (id === 9977 || id === 9973 ? { status: 500, body: {} } : null) });
    await page.click('.who-else');
    await page.waitFor(() => { const d = document.querySelector('dialog.rivals-dialog'); return d && !d.querySelector('.sheet-cancel') && d.querySelector('table.rivals'); }, { message: 'rivals' });
    const r = await page.evaluate(() => ({ context: document.querySelector('.rivals-dialog .sheet-context').textContent, based: document.querySelectorAll('.rivals-based').length }));
    assert.equal(r.context, 'Where can I get the best cheesecake in London? · From 8 of 10 ChatGPT answers');
    assert.equal(r.based, 0);
    assertNoJsErrors(page);
  });

  test('F10/L5: two assistants — a business\'s answers are grouped by assistant (date and place only); a Claude date opens Claude\'s answer', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { query: '?place=12&llm=1,2' });
    await page.click('.who-else');
    await page.waitFor(() => { const d = document.querySelector('dialog.rivals-dialog'); return d && !d.querySelector('.sheet-cancel') && d.querySelector('table.rivals'); }, { message: 'rivals', timeout: 20000 });
    await page.click('tr.rival-row[data-key="id:501"] .rival-name');
    const g = await page.evaluate(() => [...document.querySelectorAll('tr.rival-answers:not([hidden]) .rival-answer-group')].map((x) => [x.querySelector('.rival-group-title').textContent, x.querySelectorAll('.rival-answer').length, x.querySelector('.rival-answer').textContent]));
    assert.deepEqual(g, [['ChatGPT · 10', 10, '22 Oct, 01:01 · 2nd'], ['Claude · 5', 5, '22 Oct, 01:02 · 1st']]);
    page.requests.length = 0;
    await page.evaluate(() => document.querySelectorAll('tr.rival-answers:not([hidden]) .rival-answer-group')[1].querySelectorAll('.rival-answer')[1].click());
    const d = await readDialog(page);
    assert.equal(d.assistant, 'Claude (claude-opus-5-5)');
    assert.match(d.when, /^Answer 4 of 5 · 21 Oct, 20:37/);
    // From memory. The one request is the follow-up list, read once per question on the popup's first opening
    // (build 55-39: owner's decision 1 of 13 Nov 2026, "Earlier follow-ups load as soon as the popup opens").
    await until(() => apiCalls(page).length >= 1, 'the follow-up list read');
    assert.deepEqual(apiCalls(page).map((c) => `${c.method} ${c.path}?${new URLSearchParams(c.query)}`), ['GET /responses?question_id=31'],
      'from memory; only the follow-up list is read');
    assertNoJsErrors(page);
  });

  test('UX7: when no business was ranked in more than half of the answers, the "Usually" column goes and a line says why', { timeout: TEST_TIMEOUT }, async (t) => {
    // Two Claude answers: every business is ranked in at most 2 (fewer than three): nobody is "usually" anything.
    const { page } = await wolkPage(fresh, t, { query: '?place=12&llm=2', series: series({ '31:2': WOLK_CLAUDE.slice(-2) }) });
    await page.click('.who-else');
    await page.waitFor(() => { const d = document.querySelector('dialog.rivals-dialog'); return d && !d.querySelector('.sheet-cancel') && d.querySelector('table.rivals'); }, { message: 'rivals' });
    const r = await page.evaluate(() => ({ head: [...document.querySelectorAll('table.rivals thead th')].map((th) => th.textContent), usual: document.querySelectorAll('table.rivals .rival-usual').length,
      note: document.querySelector('.rivals-dialog .sheet-note').textContent, cells: [...document.querySelector('tr.rival-row').children].length }));
    assert.deepEqual(r, { head: ['Business', 'Named in', 'Best'], usual: 0, note: 'No business was ranked in more than half of these answers.', cells: 3 });
    assertNoJsErrors(page);
  });

  test('F9: Close (and the backdrop) stop the competitors\' queue: no detail is asked after', { timeout: TEST_TIMEOUT }, async (t) => {
    for (const how of ['close', 'backdrop']) {
      const { page } = await wolkPage(fresh, t, { track: { now: 0, max: 0, hold: 400 } });
      await page.click('.who-else');
      await page.waitFor(() => /^Loading 2 of/.test(document.querySelector('.sheet-progress-text')?.textContent), { message: 'second answer on its way' });
      if (how === 'close') await page.click('.rivals-dialog .dialog-close'); else await page.clickAt(5, 5);
      await page.waitFor(() => !document.querySelector('dialog.rivals-dialog'), { message: `closed by ${how}` });
      const n = details(page).length;
      await sleep(1300);
      assert.equal(details(page).length, n, `nothing after ${how} (${n})`);
      assert.ok(n <= 2);
      await page.close();
    }
  });

  test('F14: the opener redrawn while the sheet is open (a late assistant) — Esc gives the focus to the new "Who else gets named"', { timeout: TEST_TIMEOUT }, async (t) => {
    const g = gate();
    const { page } = await wolkPage(fresh, t, { series: async (q) => { if (q.llm_id === '2') await g.p; return SERIES[`${q.question_id}:${q.llm_id}`] ?? []; } });
    await page.click('[data-focus="llm-2"]');
    await page.waitFor(() => document.querySelector('.compare-loading') && document.querySelector('.who-else'), { message: 'Claude loading' });
    await page.click('.who-else');
    await page.waitFor(() => { const d = document.querySelector('dialog.rivals-dialog'); return d && !d.querySelector('.sheet-cancel'); }, { message: 'rivals done' });
    await page.evaluate(() => { document.querySelector('.who-else').dataset.old = '1'; });
    g.open();
    await page.waitFor(() => !document.querySelector('.compare-loading') && document.querySelector('.who-else') && !document.querySelector('.who-else').dataset.old, { message: 'redrawn' });
    await page.press('Escape');
    await page.waitFor(() => !document.querySelector('dialog.rivals-dialog'), { message: 'closed' });
    assert.equal(await page.evaluate(() => document.activeElement?.classList.contains('who-else') && !document.activeElement.dataset.old), true);
    assertNoJsErrors(page);
  });

  // ---- the popup's search (M3/F6, L1, UX13, UX14)
  test('M3/F6/L1/UX13: Esc clears an active search first wherever the focus is; the count says "n matches" until Enter shows the first; one letter asks for two; ↑ ↓', { timeout: TEST_TIMEOUT }, async (t) => {
    for (const viewport of [{ width: 1280, height: 900 }, PHONE]) {
      const { page } = await wolkPage(fresh, t, { viewport });
      await page.click('#latest-action');
      await readDialog(page);
      const f = () => page.evaluate(() => ({ value: document.querySelector('.find-input').value, count: document.querySelector('#find-count').textContent,
        cur: document.querySelectorAll('mark.find-hit.is-current').length, open: !!document.querySelector('dialog.answer-dialog')?.open,
        focus: document.activeElement?.className ?? null, glyphs: [...document.querySelectorAll('.find-step')].map((b) => b.textContent),
        placeholder: document.querySelector('.find-input').placeholder }));
      await page.type('.find-input', 'a');
      let s = await f();
      const word = 'n'; // "an": "and", "Handy" in every answer
      assert.deepEqual([s.count, s.glyphs, s.placeholder], ['Type 2 or more letters', ['↑', '↓'], 'Search']);
      await page.type('.find-input', word);
      s = await f();
      if (viewport.mobile) {
        assert.match(s.count, /^\d+ match(es)?$/, 'one column: counted, none shown yet');
        assert.equal(s.cur, 0);
        await page.press('Enter');
        s = await f();
        assert.match(s.count, /^1 of \d+$/, 'the first Enter shows the first match');
      } else assert.match(s.count, /^1 of \d+$/);
      await page.press('Enter');
      assert.match((await f()).count, /^2 of \d+$/, 'every Enter moves on');
      // Focus away from the field (on ↓), then Esc: the search clears, the popup stays, the focus goes to the field.
      await page.click('.find-next');
      await page.press('Escape');
      s = await f();
      assert.deepEqual([s.value, s.open, s.focus.includes('find-input')], ['', true, true], `${viewport.width}: Esc cleared the search`);
      await page.press('Escape');
      await dialogGone(page);
      // The same after Copy summary.
      await page.click('#latest-action');
      await readDialog(page);
      await page.type('.find-input', 'an');
      await page.click('.copy-summary');
      await page.press('Escape');
      s = await f();
      assert.deepEqual([s.value, s.open], ['', true]);
      await page.close();
    }
  });
});
