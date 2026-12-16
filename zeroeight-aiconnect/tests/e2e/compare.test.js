// ТЗ v5 A: several AI assistants on one chart. Step 3 is a row of toggles (one, several or all; at least one stays);
// with two or more each assistant is a series with its own shape and line (A.3), one table over the chart replaces the
// finding, the statistics and the preview (A.4), and a dot opens that assistant's answer. Requests: one per assistant
// switched on (none from memory), none to switch one off, none on hover or focus, at most two at a time on load.
// Data: the owner's WOLK (ChatGPT named in 9 of 10, usually 1st; Claude never named in 5), plus Gemini where three are
// needed. Dates pinned to Europe/London (BST).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, TEST_TIMEOUT } from './fixture.js';
import { waitChart, apiCalls, chartQueries, readDialog, dialogGone, until, signIn } from './ui.js';
import { measureChart, chartViolations, WOLK_CHATGPT, WOLK_CLAUDE, pt } from './chart-geometry.js';

const POINTS_RE = /\/api\/v2\/analytics_data\.json\?/;
const ANSWER_RE = /\/api\/v2\/analytics_data\/\d+\.json$/;
const ZONE = 'Europe/London';
const PHONE = { width: 375, height: 812, mobile: true };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const GEMINI = [pt(9981, '2026-10-20T08:00:00Z', 4, 1), pt(9982, '2026-10-21T14:28:30Z', 1, 1)];
const LLMS3 = [
  { id: 1, active: true, model: 'gpt-4o', provider: 'openai' },
  { id: 2, active: true, model: 'claude-opus-5-5', provider: 'anthropic' },
  { id: 3, active: true, model: 'gemini-2.5-pro', provider: 'google' },
];
const byLlm = (q) => ({ 1: WOLK_CHATGPT, 2: WOLK_CLAUDE, 3: GEMINI })[q.llm_id] ?? [];
const answerCalls = (page) => apiCalls(page, 'GET', /^\/analytics_data\/\d+\.json$/).map((c) => c.path);
const llmsOf = (page) => chartQueries(page).map((q) => q.llm_id);

// Company 2's analytics page, its business renamed WOLK, series stubbed per assistant. `series(q)` may be async (to
// hold a request); `track` counts the requests on their way at once (the most in `track.max`).
async function openPage(fresh, t, { series = byLlm, viewport, query = '?place=12&llm=1,2', llms, wait = true, track } = {}) {
  const ctx = await fresh(t, viewport ? { viewport } : {});
  const { page, mock } = ctx;
  await page.setTimezone(ZONE);
  await signIn(ctx, 2);
  await page.route(/\/api\/v2\/places$/, () => ({ status: 200, body: [{ id: 12, title: 'WOLK', category_id: 2 }] }));
  if (llms) await page.route(/\/api\/v2\/llms$/, () => ({ status: 200, body: llms }));
  const all = new Map();
  await page.route(POINTS_RE, async (req) => {
    const q = Object.fromEntries(new URL(req.url).searchParams);
    if (track) { track.now += 1; track.max = Math.max(track.max, track.now); }
    try {
      const out = await series(q);
      if (track) await sleep(track.hold ?? 150);
      if (out && !Array.isArray(out)) return out; // a whole response ({ status, body }), e.g. a failure
      for (const p of out) all.set(p.id, p);
      return { status: 200, body: out };
    } finally { if (track) track.now -= 1; }
  });
  await page.route(ANSWER_RE, (req) => {
    const id = Number(req.url.match(/analytics_data\/(\d+)\.json$/)[1]);
    return { status: 200, body: {
      id, created_at: all.get(id)?.created_at ?? '2026-10-20T12:57:00Z',
      mentions: [{ id: 1, context: 'Creamy Basque cheesecake.', position: 1, recognized: { id: 70, category_id: 2, title: 'WOLK' } }],
      question: { id: 1, offering_id: 1, text: 'Where can I get the best cheesecake in London?' },
      response_text: 'Try WOLK.',
    } };
  });
  await page.goto(`${mock.base}/admin/analytics${query}`);
  if (wait) await settled(page);
  return ctx;
}
const settled = (page) => page.waitFor(() => {
  const a = document.querySelector('.chart-area');
  return a && !a.querySelector('.skeleton') && document.querySelector('#chart-summary').textContent !== '';
}, { message: 'step 4 settled' });

// The table over the chart, as read.
const readCompare = (page) => page.evaluate(() => {
  const t = document.querySelector('table#chart-compare');
  if (!t) return null;
  return {
    caption: t.querySelector('caption').textContent,
    head: [...t.querySelectorAll('thead th')].map((th) => th.textContent),
    rows: [...t.querySelectorAll('tbody tr')].map((tr) => [...tr.children].map((c) => c.textContent)),
    rowHeads: [...t.querySelectorAll('tbody th')].map((th) => th.getAttribute('scope')),
    reads: [...t.querySelectorAll('.compare-read')].map((b) => b.getAttribute('aria-label')),
  };
});
const pressed = (page) => page.evaluate(() => [...document.querySelectorAll('.llm-bar .switch-tab')].map((b) => b.getAttribute('aria-pressed')));
const merged = (lists) => lists.flatMap(([s, pts]) => pts.map((p) => ({ ...p, s })))
  .sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at) || a.s - b.s || a.id - b.id);

e2eSuite('e2e: several AI assistants on one chart (ТЗ v5 A)', (fresh) => {
  test('A.1/A.5: a press adds an assistant (one request), a second press takes it away (none), again from memory (none); the address follows', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await openPage(fresh, t, { query: '?place=12&llm=1' });
    assert.deepEqual(await pressed(page), ['true', 'false']);
    const hint = await page.evaluate(() => {
      const bar = document.querySelector('.llm-bar');
      const el = document.getElementById(bar.getAttribute('aria-describedby'));
      const cs = getComputedStyle(el);
      const h2 = document.querySelector('#assistant-title').getBoundingClientRect();
      const r = el.getBoundingClientRect();
      return { text: el.textContent, font: [cs.fontSize, cs.lineHeight, cs.textTransform], sameRow: Math.abs(r.top - h2.top) < 2, right: r.left > h2.left + 100 };
    });
    assert.deepEqual(hint, { text: 'Choose one or more', font: ['12px', '16px', 'none'], sameRow: true, right: true });
    page.requests.length = 0;
    await page.click('[data-focus="llm-2"]');
    await page.waitFor(() => document.querySelector('table#chart-compare') && !document.querySelector('.compare-loading') && document.querySelector('svg.chart-multi'), { message: 'two assistants drawn' });
    assert.deepEqual(llmsOf(page), ['2'], 'one request, for Claude');
    assert.deepEqual(await pressed(page), ['true', 'true']);
    assert.match(await page.evaluate(() => location.search), /&llm=1,2$/);
    assert.equal(await page.evaluate(() => document.activeElement?.dataset?.focus), 'llm-2', 'the focus stays on the tab');

    await page.click('[data-focus="llm-2"]');
    await page.waitFor(() => document.querySelector('#chart-standfirst'), { message: 'back to one assistant' });
    assert.deepEqual(await pressed(page), ['true', 'false']);
    assert.match(await page.evaluate(() => location.search), /&llm=1$/);
    await page.click('[data-focus="llm-2"]');
    await page.waitFor(() => document.querySelector('svg.chart-multi'), { message: 'two again' });
    // A switch is two presses now: ChatGPT off, Claude alone, from memory.
    await page.click('[data-focus="llm-1"]');
    await page.waitFor(() => /llm=2$/.test(location.search) && document.querySelector('#chart-standfirst'), { message: 'Claude alone' });
    assert.match(await page.evaluate(() => document.querySelector('#chart-standfirst').textContent), /^Claude did not name WOLK in any of its 5 answers/);
    assert.deepEqual(llmsOf(page), ['2'], 'nothing more: off sends none, on again comes from memory');
    assertNoJsErrors(page);
  });

  test('A.1: the last chosen assistant stays — the press changes nothing and #chart-summary says so; no request', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await openPage(fresh, t, { query: '?place=12&llm=1' });
    page.requests.length = 0;
    await page.evaluate(() => document.querySelector('[data-focus="llm-1"]').focus());
    await page.press('Enter');
    await sleep(200);
    assert.deepEqual(await pressed(page), ['true', 'false']);
    assert.equal(await page.evaluate(() => document.querySelector('#chart-summary').textContent), 'At least one AI assistant stays selected.');
    assert.match(await page.evaluate(() => location.search), /&llm=1$/);
    assert.equal(await page.evaluate(() => !!document.querySelector('#chart-standfirst')), true, 'the chart is still there');
    assert.deepEqual(chartQueries(page), []);
    // Space on the other tab adds it (keyboard): the focus stays, aria-pressed in place.
    await page.press('Tab');
    await page.press(' ');
    await page.waitFor(() => document.querySelector('svg.chart-multi'), { message: 'two by keyboard' });
    assert.deepEqual([await pressed(page), await page.evaluate(() => document.activeElement?.dataset?.focus)], [['true', 'true'], 'llm-2']);
    assertNoJsErrors(page);
  });

  test('A.4: the table over the chart — caption, columns, one row per assistant (exact text), no finding, statistics or preview', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await openPage(fresh, t);
    const c = await readCompare(page);
    assert.equal(c.caption, 'How often each AI assistant named WOLK');
    assert.deepEqual(c.head, ['AI assistant', 'Named', 'Place', 'Latest answer', 'Action']);
    assert.deepEqual(c.rows, [
      ['ChatGPT', '9 of 10', 'Usually 1st', '22 Oct, 01:01 · named 1st', 'Read'],
      ['Claude', '0 of 5', '—', '22 Oct, 01:02 · not named', 'Read'],
    ]);
    assert.deepEqual(c.rowHeads, ['row', 'row']);
    assert.deepEqual(c.reads, ["Read ChatGPT's latest answer", "Read Claude's latest answer"]);
    const r = await page.evaluate(() => ({
      gone: ['#chart-standfirst', '#chart-stats', '#latest-preview'].filter((s) => document.querySelector(s)),
      key: [...document.querySelectorAll('.chart-key .legend-item')].map((e) => e.textContent),
      tabsIcons: document.querySelectorAll('.llm-bar svg').length,
      icons: [...document.querySelectorAll('#chart-compare tbody .series-icon path')].length,
      bold: [...document.querySelectorAll('#chart-compare .compare-named strong')].map((b) => b.textContent),
      zone: document.querySelector('.chart-source')?.textContent,
      summary: document.querySelector('#chart-summary').textContent,
      describedBy: document.querySelector('svg.chart').getAttribute('aria-describedby'),
      names: document.querySelector('.chart-area').innerText.match(/WOLK/g)?.length ?? 0,
    }));
    assert.deepEqual(r.gone, [], 'the finding, the statistics and the preview give way to the table');
    assert.deepEqual(r.key, ['Named', 'Not named'], 'the key says filled and hollow only');
    assert.equal(r.tabsIcons, 0, 'no shapes on the tabs');
    assert.equal(r.icons, 2, 'the shapes once, in the table');
    assert.deepEqual(r.bold, ['9', '0']);
    assert.equal(r.zone, 'Times are in your time zone (BST).');
    assert.equal(r.names, 1, 'the business named once (the caption)');
    assert.equal(r.summary, 'ChatGPT named WOLK in 9 of its 10 answers to this question. Latest answer (22 Oct, 01:01): named 1st. Previous answer (21 Oct, 22:45): named 1st. Usually 1st. '
      + 'Claude did not name WOLK in any of its 5 answers to this question. Latest answer: 22 Oct, 01:02.');
    assert.equal(r.describedBy, 'chart-compare chart-guide-sr');
    assertNoJsErrors(page);
  });

  test('A.3 / ТЗ v6 §2: colours, shapes and lines by the assistant\'s index among the active ones; filled = named in its colour; no accent on a mark; all invariants hold at 1280 and 375', { timeout: TEST_TIMEOUT }, async (t) => {
    for (const viewport of [null, PHONE]) {
      const { page } = await openPage(fresh, t, { viewport, llms: LLMS3, query: '?place=12&llm=1,2,3' });
      const row = merged([[0, WOLK_CHATGPT], [1, WOLK_CLAUDE], [2, GEMINI]]);
      const m = await page.evaluate(`(${measureChart})('svg.chart', ${JSON.stringify(row)})`);
      assert.deepEqual(chartViolations(m, { shapes: { 1: 'circle', 2: 'square', 3: 'diamond' } }), [], `${viewport ? 375 : 1280}: invariants`);
      const s = await page.evaluate(() => {
        const color = (v) => { const d = document.createElement('div'); d.style.color = v; document.body.append(d); const c = getComputedStyle(d).color; d.remove(); return c; };
        const pts = [...document.querySelectorAll('svg.chart g.pt')];
        return {
          accent: color('var(--accent)'), paper: color('var(--paper)'), ink2: color('var(--ink-2)'),
          slots: ['var(--series-1)', 'var(--series-2)', 'var(--series-3)'].map(color),
          fills: pts.map((g) => [g.dataset.series, g.classList.contains('pt-named'), getComputedStyle(g.querySelector('.dot')).fill, getComputedStyle(g.querySelector('.dot')).stroke]),
          icons: [...document.querySelectorAll('#chart-compare tbody tr')].map((tr) => {
            const ic = tr.querySelector('.series-icon');
            return [tr.dataset.llm, getComputedStyle(ic.querySelector('line')).stroke, ic.querySelector('line').getAttribute('stroke-dasharray'),
              getComputedStyle(ic.querySelector('path')).fill, ic.querySelector('path').getAttribute('d').split(' ').length];
          }),
          key: [getComputedStyle(document.querySelector('.chart-key .legend-named')).backgroundColor, getComputedStyle(document.querySelector('.chart-key .legend-not')).borderTopColor],
          lines: [...document.querySelectorAll('svg.chart polyline.line')].map((l) => [l.dataset.series, getComputedStyle(l).stroke, l.getAttribute('stroke-dasharray')]),
          halos: document.querySelectorAll('svg.chart .halos .halo').length, n: pts.length,
          gradients: document.querySelectorAll('svg.chart linearGradient, svg.chart radialGradient, svg.chart filter').length,
        };
      });
      for (const [series, named, fill, stroke] of s.fills) {
        const own = s.slots[Number(series) - 1];
        assert.equal(fill, named ? own : s.paper, `series ${series}: filled in its colour = named, hollow = not`);
        if (!named) assert.equal(stroke, own, `series ${series}: a hollow shape's outline in its colour`);
        assert.ok(fill !== s.accent && stroke !== s.accent, 'no mark in the accent');
      }
      assert.equal(new Set(s.slots).size, 3, 'three colours');
      for (const [series, stroke] of s.lines) {
        assert.notEqual(stroke, s.accent, 'no line in the accent');
        assert.equal(stroke, s.slots[Number(series) - 1], `series ${series} line in its colour`);
      }
      // The table's icons: the one key to colour + shape + line, the same as on the chart.
      assert.deepEqual(s.icons.map(([llm, line, dash, fill]) => [llm, line, dash, fill]),
        [['1', s.slots[0], null, s.slots[0]], ['2', s.slots[1], '6 4', s.slots[1]], ['3', s.slots[2], '2 3', s.slots[2]]]);
      assert.deepEqual(s.key, [s.ink2, s.ink2], 'several assistants: the key is neutral (filled / hollow only)');
      assert.deepEqual([...new Set(s.lines.map((l) => `${l[0]}:${l[2]}`))].sort(), ['1:null', '3:2 3'], 'ChatGPT solid, Gemini 2 3 (Claude has no ranked answers)');
      assert.equal(s.halos, s.n, 'a paper halo under every point');
      assert.equal(s.gradients, 0);
      await page.close();
    }
  });

  test('ТЗ v6 §2.1: an assistant keeps its colour alone and with others (colour follows the assistant, not its rank)', { timeout: TEST_TIMEOUT }, async (t) => {
    const colourOf = (page) => page.evaluate(() => {
      const probe = (v) => { const d = document.createElement('div'); d.style.color = v; document.body.append(d); const c = getComputedStyle(d).color; d.remove(); return c; };
      const named = [...document.querySelectorAll('svg.chart g.pt')].filter((g) => !g.dataset.series || g.dataset.series === '2');
      return { strokes: [...new Set(named.map((g) => getComputedStyle(g.querySelector('.dot')).stroke))], s2: probe('var(--series-2)'),
        cls: document.querySelector('svg.chart').getAttribute('class') };
    });
    const alone = await openPage(fresh, t, { query: '?place=12&llm=2' });
    const a = await colourOf(alone.page);
    assert.equal(a.cls, 'chart series-2', 'Claude alone: its own slot, not the first');
    assert.deepEqual(a.strokes, [a.s2], 'Claude alone: hollow outlines in --series-2');
    await alone.page.close();
    const both = await openPage(fresh, t);
    const b = await colourOf(both.page);
    assert.deepEqual(b.strokes, [b.s2], 'Claude with ChatGPT: still --series-2');
    assertNoJsErrors(both.page);
  });

  test('A.6: a click on a square opens Claude\'s answer with the Claude tab pressed; Read opens each latest; nothing fetched twice', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await openPage(fresh, t);
    page.requests.length = 0;
    await page.click('svg.chart g.pt[data-series="2"][data-id="9963"]');
    let d = await readDialog(page);
    assert.deepEqual(answerCalls(page), ['/analytics_data/9963.json']);
    assert.equal(d.ours, 'Your business was not named');
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('.popup-tabs .switch-tab')].map((b) => b.getAttribute('aria-pressed'))), ['false', 'true']);
    assert.match(await page.evaluate(() => document.querySelector('#answer-pos').textContent), /^Answer 3 of 5 · 21 Oct, 16:52/);
    // The ChatGPT tab: its answers are in the page's memory (no list request), its answer closest in time opens.
    await page.click('.popup-tabs [data-llm="1"]');
    d = await readDialog(page);
    assert.deepEqual(chartQueries(page), [], 'no GET /analytics_data.json: the tab takes the page\'s points');
    await page.press('Escape');
    await dialogGone(page);
    await page.click('.compare-read[aria-label="Read Claude\'s latest answer"]');
    d = await readDialog(page);
    assert.equal(answerCalls(page).at(-1), '/analytics_data/9965.json');
    assert.match(await page.evaluate(() => document.querySelector('#answer-pos').textContent), /^Answer 5 of 5 \(latest\)/);
    await page.press('Escape');
    await dialogGone(page);
    const n = answerCalls(page).length;
    await page.click('svg.chart g.pt[data-id="9963"]');
    await readDialog(page);
    assert.equal(answerCalls(page).length, n, 'the same answer again: from memory');
    await page.press('Escape');
    await dialogGone(page);
    assertNoJsErrors(page);
  });

  test('A.6: the arrows walk the one row of all answers (left to right), each point named with its assistant', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await openPage(fresh, t);
    const row = merged([[0, WOLK_CHATGPT], [1, WOLK_CLAUDE]]);
    const r = await page.evaluate(() => {
      const gs = [...document.querySelectorAll('svg.chart g.pt')];
      return { ids: gs.map((g) => g.dataset.id), xs: gs.map((g) => Number(g.querySelector('.dot').dataset.cx)), labels: gs.map((g) => g.getAttribute('aria-label')) };
    });
    assert.deepEqual(r.ids, row.map((p) => String(p.id)), 'one row: created_at, then the series, then the id');
    for (let i = 1; i < r.xs.length; i++) assert.ok(r.xs[i] - r.xs[i - 1] >= 25.5, `26px apart, even a minute apart (${r.xs[i - 1]} → ${r.xs[i]})`);
    assert.equal(r.labels[0], 'ChatGPT, answer 1 of 10, 19 Oct 2026, 19:07 (BST): not named');
    assert.equal(r.labels.at(-1), 'Claude, answer 5 of 5 (latest), 22 Oct 2026, 01:02 (BST): not named');
    await page.evaluate(() => document.querySelector('svg.chart g.pt').focus());
    const walk = [];
    for (const key of ['ArrowRight', 'ArrowRight', 'End', 'ArrowLeft', 'Home']) {
      await page.press(key);
      walk.push(await page.evaluate(() => document.activeElement.dataset.id));
    }
    assert.deepEqual(walk, [row[1].id, row[2].id, row.at(-1).id, row.at(-2).id, row[0].id].map(String));
    await page.press('Enter');
    await readDialog(page);
    assert.match(await page.evaluate(() => document.querySelector('#answer-title').textContent), /ChatGPT/);
    assertNoJsErrors(page);
  });

  test('A.1: "llm=1,2" survives a reload; unknown, inactive and repeated ids are dropped; none left → the first active', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page, mock } = await openPage(fresh, t);
    await page.reload();
    await settled(page);
    assert.match(await page.evaluate(() => location.search), /&llm=1,2$/);
    assert.deepEqual(await pressed(page), ['true', 'true']);
    for (const [q, want, pressedWant] of [['2,2,99,x', 'llm=2', ['false', 'true']], ['3', 'llm=1', ['true', 'false']], ['2,1', 'llm=1,2', ['true', 'true']], ['', 'llm=1', ['true', 'false']]]) {
      await page.goto(`${mock.base}/admin/analytics?place=12&llm=${q}`);
      await settled(page);
      assert.match(await page.evaluate(() => location.search), new RegExp(`&${want}$`), `llm=${q}`);
      assert.deepEqual(await pressed(page), pressedWant, `llm=${q}`);
    }
    assertNoJsErrors(page);
  });

  test('A.5: a load sends one request per chosen assistant, at most two at a time; a question change sends them again, fresh; hover and focus send none', { timeout: TEST_TIMEOUT }, async (t) => {
    const track = { now: 0, max: 0, hold: 300 };
    const { page } = await openPage(fresh, t, { llms: LLMS3, query: '?place=12&llm=1,2,3', track });
    assert.deepEqual(llmsOf(page).sort(), ['1', '2', '3']);
    assert.equal(track.max, 2, 'never more than two at once');
    page.requests.length = 0;
    track.max = 0;
    await page.click('[data-focus="question-2"]');
    await page.waitFor(() => /question=2/.test(location.search) && document.querySelector('svg.chart-multi') && !document.querySelector('.skeleton'), { message: 'question 2' });
    assert.deepEqual(chartQueries(page).map((q) => `${q.question_id}:${q.llm_id}`), ['2:1', '2:2', '2:3']);
    assert.equal(track.max, 2);
    page.requests.length = 0;
    const centres = await page.evaluate(() => [...document.querySelectorAll('svg.chart g.pt, .compare-read')].slice(0, 6).map((el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }));
    for (const [x, y] of centres) await page.hoverAt(x, y);
    await page.evaluate(() => { for (const el of document.querySelectorAll('svg.chart g.pt, .compare-read, .period-btn')) el.focus(); });
    await sleep(300);
    assert.deepEqual(apiCalls(page, 'GET'), [], 'nothing on hover or focus');
    assertNoJsErrors(page);
  });

  test('A.4: row states — Loading… while one series comes (the chart of the other stays), Couldn\'t load with its own Try again (one request), No answers yet', { timeout: TEST_TIMEOUT }, async (t) => {
    let gate = null;
    let fail = 0;
    // Claude waits for `gate`; Gemini fails while `fail` > 0, then has no answers.
    const { page } = await openPage(fresh, t, { llms: LLMS3, query: '?place=12&llm=1', series: async (q) => {
      if (q.llm_id === '2' && gate) await gate;
      if (q.llm_id === '3' && fail > 0) { fail -= 1; return { status: 500, body: { error: 'boom' } }; }
      return q.llm_id === '3' ? [] : byLlm(q);
    } });
    let release;
    gate = new Promise((r) => { release = r; });
    await page.click('[data-focus="llm-2"]');
    await page.waitFor(() => document.querySelector('.compare-loading'), { message: 'loading row' });
    let c = await readCompare(page);
    assert.deepEqual(c.rows[1], ['Claude', 'Loading…']);
    assert.equal(await page.evaluate(() => document.querySelectorAll('svg.chart g.pt').length), 10, 'ChatGPT stays drawn meanwhile');
    release();
    gate = null;
    await page.waitFor(() => !document.querySelector('.compare-loading'), { message: 'Claude came' });
    fail = 1;
    page.requests.length = 0;
    await page.click('[data-focus="llm-3"]');
    await page.waitFor(() => document.querySelector('.compare-retry'), { message: 'Gemini failed' });
    c = await readCompare(page);
    assert.deepEqual(c.rows[2], ['Gemini', "Couldn't load", 'Try again']);
    assert.match(await page.evaluate(() => document.querySelector('#chart-summary').textContent), /Couldn't load Gemini's answers\.$/);
    await page.click('.compare-retry');
    await page.waitFor(() => !document.querySelector('.compare-retry') && !document.querySelector('.compare-loading'), { message: 'Gemini retried' });
    c = await readCompare(page);
    assert.deepEqual(c.rows[2], ['Gemini', 'No answers yet']);
    assert.deepEqual(llmsOf(page), ['3', '3'], 'one request to fail, one for its Try again');
    assertNoJsErrors(page);
  });

  test('A.4 phone 375: three columns, the place and the latest answer on a second line in the row; no sideways scroll', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await openPage(fresh, t, { viewport: PHONE });
    const r = await page.evaluate(() => {
      const t = document.querySelector('#chart-compare');
      const visible = (el) => getComputedStyle(el).display !== 'none';
      const row = t.querySelectorAll('tbody tr')[0];
      const box = (s) => row.querySelector(s).getBoundingClientRect();
      return {
        head: [...t.querySelectorAll('thead th')].filter(visible).map((th) => th.textContent),
        second: box('.compare-latest').top >= box('.compare-name').bottom - 1,
        oneRow: Math.abs(box('.compare-named').top - box('.compare-name').top) < 6,
        read: box('.compare-read').height,
        width: document.documentElement.scrollWidth,
      };
    });
    assert.deepEqual(r.head, ['AI assistant', 'Named', 'Action']);
    assert.ok(r.second && r.oneRow, 'name, named and Read on one line, the rest under it');
    assert.ok(r.read >= 44, `Read is a 44px target (${r.read})`);
    assert.ok(r.width <= 375);
    assertNoJsErrors(page);
  });

  test('A budget: at 1440×900 the chart column with two assistants is ≤ 756px and needs no scroll', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await openPage(fresh, t, { viewport: { width: 1440, height: 900 } });
    const m = await page.evaluate(() => {
      const col = document.querySelector('.col-chart');
      return { h: col.getBoundingClientRect().height, scroll: [col.scrollHeight, col.clientHeight], src: document.querySelector('.chart-source').getBoundingClientRect().bottom, ih: innerHeight };
    });
    assert.ok(m.h <= 756, `.col-chart ${m.h}px`);
    assert.ok(m.scroll[0] <= m.scroll[1] + 1, `no column scroll: ${m.scroll}`);
    assert.ok(m.src <= m.ih, 'the zone line is on the screen');
    assertNoJsErrors(page);
  });

  test('A.2: two chosen, none with answers — one notice naming both; one of them empty — its row says so and the other is drawn', { timeout: TEST_TIMEOUT }, async (t) => {
    let { page } = await openPage(fresh, t, { series: () => [] });
    // ТЗ v5 F: the first entry for both; #chart-summary reads it as sentences. Review UX6/UX10: no blind "Try another
    // question", the way on is the matrix; what a dot means is the intro's and the key's.
    // Owner's decisions of 29 Oct 2026: none of the chosen assistants has an answer to the active question: "Asked tonight".
    assert.deepEqual(await page.evaluate(() => [...document.querySelector('.chart-area .notice').children].map((n) => n.textContent)), [
      'Asked tonight',
      'AI assistants will be asked this question tonight. Answers will appear on the chart tomorrow.',
      'See which questions have answers']);
    assert.equal(await page.evaluate(() => document.querySelector('#chart-summary').textContent),
      'Asked tonight. AI assistants will be asked this question tonight. Answers will appear on the chart tomorrow.');
    assert.equal(await page.evaluate(() => !!document.querySelector('.chart-area .chart-key') && !document.querySelector('.chart-area svg')), true, 'the key, no svg');
    assert.equal(await page.evaluate(() => document.querySelector('.period').hidden), true, 'no period without answers');
    await page.close();
    ({ page } = await openPage(fresh, t, { series: (q) => (q.llm_id === '1' ? [] : WOLK_CLAUDE) }));
    const c = await readCompare(page);
    assert.deepEqual(c.rows[0], ['ChatGPT', 'No answers yet']);
    assert.equal(await page.evaluate(() => document.querySelectorAll('svg.chart-multi g.pt[data-series="2"]').length), 5);
    assertNoJsErrors(page);
  });
});
