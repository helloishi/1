// The chart (ТЗ v2: Г1 points and the callout, Г2 time on the axis, Г3 lane and line, Г5 accessibility, П4 key;
// ТЗ v4: the statistics beside the key, step 4's own rule; the note on the chart is in chart-guide.test.js). Series are served by a stub on GET /analytics_data.json; dates are pinned to Europe/Moscow and the
// expected axis text is computed in the page by the same Intl calls, never as a literal ("Sept" comes from ICU).
// Seed: company 2 → "The Ned" (12), "Dog-friendly" (1), question 1, llm 1.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, TEST_TIMEOUT } from './fixture.js';
import { waitChart, apiCalls, readDialog, dialogGone, signIn, failTimes } from './ui.js';
import { measureChart, chartViolations, OWNER_A, OWNER_B, SPEC_SERIES, BURST } from './chart-geometry.js';

const POINTS_RE = /\/api\/v2\/analytics_data\.json\?/;
const ANSWER_RE = /\/api\/v2\/analytics_data\/\d+\.json$/;
const ZONE = 'Europe/Moscow';
const PHONE = { width: 375, height: 812, mobile: true };

const pt = (id, created_at, min_position, mentions_count) => ({ id, created_at, min_position, mentions_count });
// Row A of the ТЗ (§14): 4/1, null/0, 1/1, 3/1.
const ROW_A = [
  pt(9801, '2026-09-08T04:29:00Z', 4, 1),
  pt(9802, '2026-09-29T11:02:00Z', null, 0),
  pt(9803, '2026-10-17T06:12:00Z', 1, 1),
  pt(9804, '2026-10-20T12:57:00Z', 3, 1),
];
// Two answers on one day, 13 hours apart, at the end of a six-week series: close enough to be spread apart.
const NEIGHBOURS = [
  pt(9811, '2026-09-08T04:29:00Z', 4, 1),
  pt(9812, '2026-10-20T04:00:00Z', 3, 1),
  pt(9813, '2026-10-20T17:00:00Z', 3, 1),
];

// The analytics page of company 2 with `points` served for the chart, dates in Moscow time.
async function chartPage(fresh, t, points, { viewport, llm = 1 } = {}) {
  const ctx = await fresh(t, viewport ? { viewport } : {});
  await ctx.page.setTimezone(ZONE);
  await signIn(ctx, 2);
  await ctx.page.route(POINTS_RE, () => ({ status: 200, body: points }));
  await ctx.page.route(ANSWER_RE, (req) => {
    const id = Number(req.url.match(/analytics_data\/(\d+)\.json$/)[1]);
    return { status: 200, body: { id, created_at: '2026-10-20T12:57:00Z', mentions: [], question: { id: 1, offering_id: 1, text: 'Q' }, response_text: 'A' } };
  });
  await ctx.page.goto(`${ctx.mock.base}/admin/analytics?place=12${llm === 1 ? '' : `&llm=${llm}`}`);
  await waitChart(ctx.page, { place: 12, offering: 1, question: 1, llm });
  await ctx.page.waitFor(() => document.querySelector('svg.chart g.pt'), { message: 'chart drawn' });
  return ctx;
}

// Everything the chart shows, in one read.
const readChart = (page) => page.evaluate(() => {
  const svg = document.querySelector('svg.chart');
  const W = Number(svg.getAttribute('viewBox').split(' ')[2]);
  const lane = svg.querySelector('rect.lane');
  const xLabels = [...svg.querySelectorAll('text.axis')].filter((el) => el.querySelector('.axis-time')).map((el) => {
    const b = el.getBBox();
    return { date: el.querySelector('.axis-date')?.textContent ?? null, time: el.querySelector('.axis-time').textContent, x1: b.x, x2: b.x + b.width };
  }).sort((a, b) => a.x1 - b.x1);
  const callouts = [...svg.querySelectorAll('g.callout')];
  const cb = callouts[0]?.getBBox();
  return {
    W,
    role: svg.getAttribute('role'),
    labelledBy: svg.getAttribute('aria-labelledby'),
    describedBy: svg.getAttribute('aria-describedby'),
    yLabels: [...svg.querySelectorAll('line.grid')].map((l) => l.nextElementSibling?.textContent),
    laneTop: Number(lane.getAttribute('y')),
    laneHeight: Number(lane.getAttribute('height')),
    laneText: svg.querySelector('.lane-label')?.textContent ?? null,
    laneX: svg.querySelector('.lane-label')?.getBBox().x ?? null,
    hidden: ['.grid-layer', '.lane-layer', '.leader-layer', '.x-labels', '.lines', '.hits', 'g.callout']
      .map((sel) => [sel, svg.querySelector(sel)?.getAttribute('aria-hidden') ?? null]),
    xLabels,
    lines: [...svg.querySelectorAll('polyline.line')].map((l) => l.getAttribute('points').split(' ').map((p) => p.split(',').map(Number))),
    callouts: callouts.length,
    callout: callouts[0] ? { text: callouts[0].textContent, x1: cb.x, x2: cb.x + cb.width, pe: getComputedStyle(callouts[0]).pointerEvents } : null,
    points: [...svg.querySelectorAll('g.pt')].map((g) => ({
      id: g.dataset.id,
      cls: g.getAttribute('class'),
      label: g.getAttribute('aria-label'),
      title: g.querySelector('title')?.textContent ?? null,
      describedBy: g.getAttribute('aria-describedby'),
      cx: Number(g.querySelector('.dot').getAttribute('cx')),
      cy: Number(g.querySelector('.dot').getAttribute('cy')),
    })),
  };
});

// "8 Sept" / "07:29" in the page's time zone, by the page's own Intl calls.
const axisText = (page, isos) => page.evaluate((list) => list.map((s) => {
  const d = new Date(s);
  return { date: d.toLocaleString('en-GB', { day: 'numeric', month: 'short' }), time: d.toLocaleString('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }) };
}), isos);

// A colour token as computed rgb(), e.g. var(--accent) → "rgb(14, 107, 102)".
const tokenRgb = (page, name) => page.evaluate((n) => {
  const probe = document.createElement('i');
  probe.style.color = `var(${n})`;
  document.body.append(probe);
  const c = getComputedStyle(probe).color;
  probe.remove();
  return c;
}, name);

// The viewport centre of the i-th point's dot, scrolled into view.
const dotCentre = (page, i) => page.evaluate((n) => {
  const dot = document.querySelectorAll('svg.chart g.pt .dot')[n];
  dot.scrollIntoView({ block: 'center' });
  const r = dot.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}, i);

const answerCalls = (page) => apiCalls(page, 'GET', /^\/analytics_data\/\d+\.json$/);

e2eSuite('e2e: the chart (Г1–Г3, Г5, П4)', (fresh) => {
  test('Г2/Г4: row A — axis labels date over time, no overlap; point labels and <title> name i of n, time and zone', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await chartPage(fresh, t, ROW_A);
    const c = await readChart(page);
    const want = await axisText(page, [ROW_A[0], ROW_A[1], ROW_A[3]].map((p) => p.created_at));
    // 8 Sept/07:29, 29 Sept/14:02, 20 Oct/15:57 with this ICU; the month spelling is the platform's.
    assert.deepEqual(want.map((w) => w.time), ['07:29', '14:02', '15:57'], 'Moscow time: 04:29Z is 07:29');
    assert.deepEqual(want.map((w) => w.date.split(' ')[0]), ['8', '29', '20']);
    assert.deepEqual(c.xLabels.map((l) => ({ date: l.date, time: l.time })), want, 'first, middle and last answer');
    for (let i = 1; i < c.xLabels.length; i++) assert.ok(c.xLabels[i].x1 >= c.xLabels[i - 1].x2, `labels overlap ${JSON.stringify(c.xLabels)}`);
    assert.equal(c.points[2].label, 'Answer 3 of 4, 17 Oct 2026, 09:12 (GMT+3): named 1st');
    assert.equal(c.points[3].label, 'Answer 4 of 4 (latest), 20 Oct 2026, 15:57 (GMT+3): named 3rd');
    assert.ok(c.points.every((p) => p.title === p.label), '<title> equals aria-label');
    assertNoJsErrors(page);
  });

  test('Г2: two answers on one day show only their times, 07:00 and 20:00', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await chartPage(fresh, t, [pt(9821, '2026-10-20T04:00:00Z', 2, 1), pt(9822, '2026-10-20T17:00:00Z', 3, 1)]);
    const c = await readChart(page);
    assert.deepEqual(c.xLabels.map((l) => [l.date, l.time]), [[null, '07:00'], [null, '20:00']]);
  });

  test('Г1: answers with the same created_at are ordered by id — the larger id is the latest, with the ring and the callout', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await chartPage(fresh, t, [
      pt(9835, '2026-10-20T12:57:00Z', 2, 1), // same time, larger id, listed first by the API
      pt(9834, '2026-10-20T12:57:00Z', null, 0),
      pt(9833, '2026-10-17T06:12:00Z', 1, 1),
    ]);
    const c = await readChart(page);
    assert.deepEqual(c.points.map((p) => p.id), ['9833', '9834', '9835'], 'time order, then id');
    assert.deepEqual(c.points.filter((p) => p.cls.split(' ').includes('pt-latest')).map((p) => p.id), ['9835']);
    assert.match(c.points[2].label, /^Answer 3 of 3 \(latest\), .*: named 2nd$/);
    assert.equal(c.callouts, 1);
    assert.equal(c.callout.text, 'Latest', 'ТЗ v5 G 8: no result in the label (the preview says it)');
  });

  for (const [name, viewport] of [['1280', null], ['375', PHONE]]) {
    test(`Г1 at ${name}px: two answers 13 hours apart are spread ≥26px, and each dot is its own target`, { timeout: TEST_TIMEOUT }, async (t) => {
      const { page } = await chartPage(fresh, t, NEIGHBOURS, { viewport });
      const centres = [await dotCentre(page, 1), await dotCentre(page, 2)];
      // Both centres in one read, after the scroll that brought them into view.
      const both = await page.evaluate(() => [...document.querySelectorAll('svg.chart g.pt .dot')].slice(1).map((d) => {
        const r = d.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      }));
      assert.ok(Math.hypot(both[0].x - both[1].x, both[0].y - both[1].y) >= 26 - 0.5, `centres ${JSON.stringify(both)}`);
      const hits = await page.evaluate((list) => list.map(({ x, y }) => document.elementFromPoint(x, y)?.closest('g.pt')?.dataset.id ?? null), both);
      assert.deepEqual(hits, ['9812', '9813'], 'elementFromPoint at each centre finds its own point');
      assert.ok(centres.length === 2);
      const c = await readChart(page);
      assert.ok(c.points.every((p) => p.cx - 12 >= 4 && p.cx + 12 <= c.W - 56 - 4), 'rings inside the plot, left of the gutter');
      assertNoJsErrors(page);
    });
  }

  for (const [name, viewport] of [['1280', null], ['375', PHONE]]) {
    test(`Г1 at ${name}px: one callout, inside the chart, for the latest at the right edge, for n=1 and for "named, not ranked"`, { timeout: TEST_TIMEOUT }, async (t) => {
      const cases = [
        // ТЗ v5 G 8: "Latest" only, one answer too: the result is said once, in the preview over the chart.
        ['latest at the right edge', ROW_A, 'Latest'],
        ['one answer', [pt(9841, '2026-10-20T12:57:00Z', 3, 1)], 'Latest'],
        ['named, not ranked', [pt(9842, '2026-10-17T06:12:00Z', 1, 1), pt(9843, '2026-10-20T12:57:00Z', null, 1)], 'Latest'],
      ];
      for (const [label, points, text] of cases) {
        const { page } = await chartPage(fresh, t, points, { viewport });
        const c = await readChart(page);
        assert.equal(c.callouts, 1, `${label}: exactly one callout`);
        assert.equal(c.callout.text, text, label);
        assert.equal(c.callout.pe, 'none', `${label}: the callout never catches the pointer`);
        assert.ok(c.callout.x1 >= 0 && c.callout.x2 <= c.W, `${label}: inside 0…${c.W}: ${c.callout.x1}…${c.callout.x2}`);
        if (points.length === 1) assert.equal(c.lines.length, 0, 'one answer: no line');
        await page.close();
      }
    });
  }

  test('Г3: the lane says "Not ranked", ticks are 1st/5th/10th, and no line reaches the lane', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await chartPage(fresh, t, [...ROW_A, pt(9805, '2026-10-21T08:00:00Z', 2, 1)]);
    const c = await readChart(page);
    assert.deepEqual(c.yLabels, ['1st', '5th', '10th']);
    assert.equal(c.laneText, 'Not ranked');
    assert.ok(c.laneX >= c.W - 48, `the lane label is in the gutter on the right (x ${c.laneX}, W ${c.W})`);
    assert.equal(c.laneHeight, 32, "32px (build harmony, H7): the two-line label in the gutter has air");
    // Ranked runs: [4th] alone (no line), then 1st, 3rd, 2nd: one polyline of three.
    assert.deepEqual(c.lines.map((l) => l.length), [3], 'one line per run of answers with a place; a single one draws none');
    for (const line of c.lines) for (const [, py] of line) assert.ok(py < c.laneTop, `a line vertex at y ${py} reaches the lane (top ${c.laneTop})`);
    const ranked = c.points.filter((p) => p.cy < c.laneTop);
    assert.equal(ranked.length, 4);
    assert.ok(Math.max(...ranked.map((p) => p.cy)) + 9 + 14 <= c.laneTop + 0.5, 'a gap of 14px between an active dot and the lane');
    assert.ok(Math.abs(c.points[1].cy - (c.laneTop + c.laneHeight / 2)) < 0.5, 'the not-named answer sits in the middle of the lane');
  });

  // ТЗ v6 §2: one assistant in its own colour (its index among the active ones): ChatGPT --series-1, Claude --series-2.
  for (const [llm, token] of [[1, '--series-1'], [2, '--series-2']]) {
    test(`Г1 / ТЗ v6 §2: fills and strokes — llm ${llm}: named filled in ${token}, not named paper with a ${token} ring, the latest ringed in ink, the line and the key in ${token}, no accent`, { timeout: TEST_TIMEOUT }, async (t) => {
      const { page } = await chartPage(fresh, t, ROW_A, { llm });
      const [colour, accent, paper, ink] = [await tokenRgb(page, token), await tokenRgb(page, '--accent'), await tokenRgb(page, '--paper'), await tokenRgb(page, '--ink')];
      const s = await page.evaluate(() => {
        const cs = (el) => getComputedStyle(el);
        const dots = [...document.querySelectorAll('svg.chart g.pt .dot')].map((d) => ({ fill: cs(d).fill, stroke: cs(d).stroke, sw: cs(d).strokeWidth, r: cs(d).r }));
        const latestRing = cs(document.querySelector('svg.chart g.pt-latest .ring'));
        const otherRing = cs(document.querySelector('svg.chart g.pt:not(.pt-latest) .ring'));
        const line = cs(document.querySelector('svg.chart polyline.line'));
        const marks = [...document.querySelectorAll('svg.chart *')].flatMap((el) => [cs(el).fill, cs(el).stroke]);
        return { dots, latestRing: [latestRing.stroke, latestRing.strokeWidth], otherRing: otherRing.stroke, line: [line.stroke, line.strokeWidth, line.strokeLinejoin, line.fill],
          key: [cs(document.querySelector('.chart-key .legend-named')).backgroundColor, cs(document.querySelector('.chart-key .legend-not')).borderTopColor], marks };
      });
      assert.deepEqual(s.dots.map((d) => d.fill), [colour, paper, colour, colour]);
      assert.deepEqual([s.dots[1].stroke, s.dots[1].sw], [colour, '2px'], `not named: a 2px ${token} ring`);
      assert.ok(s.dots.every((d) => d.r === '7px'), 'r 7 at rest');
      assert.deepEqual(s.latestRing, [ink, '1px']);
      assert.equal(s.otherRing, 'none', 'only the latest has a ring at rest');
      assert.deepEqual(s.line, [colour, '1.5px', 'round', 'none']);
      assert.deepEqual(s.key, [colour, colour], 'the key in the assistant\'s colour');
      assert.ok(!s.marks.includes(accent), 'no fill or stroke in the chart is the accent');
    });
  }

  test('Г1: hover and focus make no request and leave the callout alone; a click sends exactly one', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await chartPage(fresh, t, ROW_A);
    const before = await readChart(page);
    const at = await dotCentre(page, 1);
    await page.hoverAt(at.x, at.y);
    await page.waitFor(() => getComputedStyle(document.querySelectorAll('svg.chart g.pt .dot')[1]).r === '9px', { message: 'hover grows the dot to r 9' });
    const ring = await page.evaluate(() => { const s = getComputedStyle(document.querySelectorAll('svg.chart g.pt .ring')[1]); return [s.strokeWidth, s.stroke]; });
    assert.deepEqual(ring, ['2px', await tokenRgb(page, '--ink')], 'hover: a solid 2px ink ring');
    // Inside each 44px hit circle but off the dot and its ring (the hit layer itself gets the pointer: mutant M55),
    // and over empty plot space.
    for (let i = 0; i < 4; i++) {
      const c = await dotCentre(page, i);
      await page.hoverAt(c.x + 16, c.y);
      await page.hoverAt(c.x, c.y - 17);
    }
    const empty = await page.evaluate(() => { const r = document.querySelector('svg.chart rect.lane').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top - 40 }; });
    await page.hoverAt(empty.x, empty.y);
    for (let i = 0; i < 4; i++) await page.evaluate((n) => document.querySelectorAll('svg.chart g.pt')[n].focus(), i);
    await page.hoverAt(5, 5);
    await new Promise((r) => setTimeout(r, 300));
    assert.equal(answerCalls(page).length, 0, 'no /analytics_data/<id> on hover or focus');
    const after = await readChart(page);
    assert.deepEqual(after.callout, before.callout, 'the callout does not move or change');
    await page.evaluate(() => document.querySelector('svg.chart g.pt[data-id="9803"]').setAttribute('data-e2e-click', '1'));
    await page.click('[data-e2e-click]');
    await readDialog(page);
    assert.deepEqual(answerCalls(page).map((c) => c.path), ['/analytics_data/9803.json'], 'one request, on the click');
    await page.press('Escape');
    await dialogGone(page);
    assertNoJsErrors(page);
  });

  test('Г5: ArrowRight/Down, ArrowLeft/Up, Home and End move focus in time order without a request', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await chartPage(fresh, t, ROW_A);
    const focused = () => page.evaluate(() => document.activeElement?.closest?.('g.pt')?.dataset.id ?? null);
    await page.evaluate(() => document.querySelector('svg.chart g.pt').focus());
    const seen = [await focused()];
    for (const key of ['ArrowRight', 'ArrowDown', 'ArrowRight', 'ArrowRight', 'ArrowLeft', 'ArrowUp', 'Home', 'End']) {
      await page.press(key);
      seen.push(await focused());
    }
    assert.deepEqual(seen, ['9801', '9802', '9803', '9804', '9804', '9803', '9802', '9801', '9804']);
    assert.equal(answerCalls(page).length, 0);
    await page.press('Enter');
    await readDialog(page);
    assert.deepEqual(answerCalls(page).map((c) => c.path), ['/analytics_data/9804.json'], 'Enter opens the focused answer');
  });

  test('Г5/П4 desktop (ТЗ v4 2.5, 4.3, review V6): svg role=group named by the chart title; the key before it is the legend only; the statistics a quiet line under the finding; no hint line; the note on the chart says Click', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await chartPage(fresh, t, ROW_A);
    const c = await readChart(page);
    assert.equal(c.role, 'group');
    assert.equal(c.labelledBy, 'chart-title');
    assert.equal(c.describedBy, 'chart-standfirst chart-guide-sr', 'the finding, then the note once (ТЗ v4 2.6)');
    assert.ok(c.hidden.every(([, v]) => v === 'true'), `grid, labels, lane, lines, hits and callout are hidden: ${JSON.stringify(c.hidden)}`);
    assert.ok(c.points.every((p) => p.describedBy === null), 'no aria-describedby on the points');
    const k = await page.evaluate(() => {
      const key = document.querySelector('.chart-area .chart-key');
      const svg = document.querySelector('.chart-area svg.chart');
      const stats = document.querySelector('#chart-stats');
      const finding = document.querySelector('#chart-standfirst');
      const legend = key.querySelector('p.legend');
      const ss = getComputedStyle(stats);
      return {
        before: !!(key && svg && (key.compareDocumentPosition(svg) & Node.DOCUMENT_POSITION_FOLLOWING)),
        items: legend.querySelectorAll('.legend-item').length,
        legend: legend.textContent,
        keyText: key.textContent,
        // ТЗ v5 D.1: the statistics' words, then "Who else gets named" on the right of the same line.
        stats: stats.querySelector('.stats-text').textContent,
        whoElse: (() => { const b = stats.querySelector('.who-else'); const r = b.getBoundingClientRect(), t = stats.querySelector('.stats-text').getBoundingClientRect(); return [b.textContent, Math.round(r.top - t.top), Math.round(stats.getBoundingClientRect().right - r.right), Math.round(stats.getBoundingClientRect().height)]; })(),
        inKey: key.contains(stats),
        afterFinding: finding.nextElementSibling === stats,
        gap: stats.getBoundingClientRect().top - finding.getBoundingClientRect().bottom,
        pieces: [...stats.querySelectorAll('.stat')].map((s) => [s.textContent, getComputedStyle(s).whiteSpace]),
        size: ss.fontSize, color: ss.color, weight: ss.fontWeight, nums: ss.fontVariantNumeric,
        hint: !!document.querySelector('#chart-hint, .chart-hint'),
        any: document.body.textContent.includes('Click any dot') || document.body.textContent.includes('Tap any dot'),
        guide: [...document.querySelectorAll('svg.chart g.guide tspan')].map((s) => s.textContent),
        caption: !!document.querySelector('.chart-caption'),
      };
    });
    assert.ok(k.before, '.chart-key comes before the svg');
    assert.equal(k.items, 2);
    assert.equal(k.legend, 'NamedNot named');
    assert.equal(k.keyText, 'NamedNot named', 'the key row holds the key only');
    assert.equal(k.inKey, false);
    assert.ok(k.afterFinding, 'the statistics follow the finding they extend');
    assert.ok(Math.abs(k.gap - 4) <= 1, `4px under the finding (${k.gap})`);
    assert.equal(k.stats, 'Usually 3rd · Best 1st · Answered on 4 different days', 'no "Not named in 1 answer": the finding says 3 of 4');
    assert.deepEqual(k.whoElse, ['Who else gets named', 0, 0, 18], 'ТЗ v5 D.1: the link on the same line, at its right end, no extra height');
    assert.deepEqual(k.pieces.map(([, ws]) => ws), ['nowrap', 'nowrap', 'nowrap'], 'a piece never breaks inside');
    assert.deepEqual([k.size, k.color, k.weight], ['13px', await tokenRgb(page, '--ink-2'), '400']);
    assert.match(k.nums, /tabular-nums/);
    assert.equal(k.hint, false, 'ТЗ v4 2.1: no hint line over the chart');
    assert.equal(k.any, false, '"Click any dot to read the answer" is gone');
    assert.deepEqual(k.guide, ['Click a dot to see the full answer', 'and who else was named.'], 'a mouse: Click, on the chart');
    assert.equal(k.caption, false, 'no axis caption');
  });

  test('П4 phone (touch): the note says Tap; the statistics under the finding, the key alone on its row', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await chartPage(fresh, t, ROW_A, { viewport: PHONE });
    const k = await page.evaluate(() => {
      const stats = document.querySelector('#chart-stats');
      const finding = document.querySelector('#chart-standfirst');
      return {
        coarse: matchMedia('(pointer: coarse)').matches,
        guide: [...document.querySelectorAll('svg.chart g.guide tspan')].map((s) => s.textContent),
        afterFinding: finding.nextElementSibling === stats,
        key: document.querySelector('.chart-key').textContent,
        hint: !!document.querySelector('#chart-hint, .chart-hint'),
        width: document.documentElement.scrollWidth,
      };
    });
    assert.equal(k.coarse, true, 'touch emulation makes the pointer coarse');
    assert.deepEqual(k.guide, ['Tap a dot to see the full answer', 'and who else was named.']);
    assert.ok(k.afterFinding, 'the statistics right under the finding');
    assert.equal(k.key, 'NamedNot named');
    assert.equal(k.hint, false);
    assert.ok(k.width <= 375, `no sideways scroll (${k.width})`);
    assertNoJsErrors(page);
  });

  // ---------------------------------------------------------------- review fixes (21 Oct 2026)

  test('Г2 one answer: its full date with the year over the time ("20 Oct 2026" / "15:57"), as the ТЗ draws it', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await chartPage(fresh, t, [pt(9861, '2026-10-20T12:57:00Z', 3, 1)]);
    const c = await readChart(page);
    const want = await page.evaluate(() => new Date('2026-10-20T12:57:00Z').toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }));
    assert.match(want, /2026/);
    assert.deepEqual(c.xLabels.map((l) => [l.date, l.time]), [[want, '15:57']]);
  });

  test('Г2: the same calendar day in two years is two days — dates with their years, never one bare time', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await chartPage(fresh, t, [pt(9871, '2025-10-20T12:00:00Z', 2, 1), pt(9872, '2026-10-20T12:00:00Z', 3, 1)]);
    const c = await readChart(page);
    const want = await page.evaluate(() => ['2025-10-20T12:00:00Z', '2026-10-20T12:00:00Z']
      .map((s) => new Date(s).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })));
    assert.deepEqual(c.xLabels.map((l) => [l.date, l.time]), [[want[0], '15:00'], [want[1], '15:00']]);
    assert.ok(c.xLabels[1].x1 >= c.xLabels[0].x2, 'no overlap');
  });

  // The callout stays out of the 1st/5th/10th column (it used to run into it near a gridline) for every place of
  // the latest answer, on a desktop and on a phone. One page per width; the series changes with the assistant tab.
  for (const [name, viewport] of [['1280', null], ['375', PHONE]]) {
    test(`Г1 at ${name}px: the callout never covers a tick label, latest at 1st … 10th`, { timeout: 90000 }, async (t) => {
      const ctx = await fresh(t, viewport ? { viewport } : {});
      const { page } = ctx;
      await page.setTimezone(ZONE);
      await signIn(ctx, 2);
      let pos = 1;
      await page.route(POINTS_RE, () => ({ status: 200, body: [pt(9881, '2026-10-01T09:00:00Z', 5, 1), pt(9882, '2026-10-20T12:57:00Z', pos, 1)] }));
      await page.goto(`${ctx.mock.base}/admin/analytics?place=12`);
      for (pos = 1; pos <= 10; pos++) {
        // ТЗ v5 A.1: the assistant tabs are toggles now; a question switch reloads the one series instead.
        // A scripted press (detail 0): since tz-1.3.0 §C.1 step 2 also lists the inactive question, so at 375 a tap
        // now brings step 3 to the top (smooth scroll, ТЗ С2) and the next tap could land while the page still moves.
        // The callout's geometry is what is tested here, not the tap.
        if (pos > 1) await page.evaluate((f) => document.querySelector(`[data-focus="${f}"]`).click(), `question-${pos % 2 ? 1 : 2}`);
        // ТЗ v5 G 8: the callout says "Latest" only; the latest point's label says its place.
        await page.waitFor((p) => document.querySelector('svg.chart g.pt-latest')?.getAttribute('aria-label').endsWith(`: named ${p}`)
          && document.querySelector('svg.chart g.callout')?.textContent === 'Latest', { message: `callout for ${pos}` },
          `${pos}${pos === 1 ? 'st' : pos === 2 ? 'nd' : pos === 3 ? 'rd' : 'th'}`);
        const r = await page.evaluate(() => {
          const c = document.querySelector('svg.chart g.callout text').getBBox();
          const ticks = [...document.querySelectorAll('svg.chart .grid-layer text')].map((e) => e.getBBox());
          return { c: [c.x, c.y, c.x + c.width, c.y + c.height], hits: ticks.filter((b) => b.x < c.x + c.width && b.x + b.width > c.x && b.y < c.y + c.height && b.y + b.height > c.y).length };
        });
        assert.equal(r.hits, 0, `latest at ${pos}: the callout ${r.c} covers a tick label`);
      }
      assertNoJsErrors(page);
    });
  }

  // 17 Oct 1st, then 20 Oct 07:00 and 20:00 both 3rd: the line from the 1st-place dot down to 07:00 used to run
  // through "Latest · named 3rd" centred over the pair. Now the label sits in its own row above the plot and ends
  // at the ringed dot's right edge.
  for (const [name, viewport] of [['1280', null], ['375', PHONE]]) {
    test(`Г1 at ${name}px: no line runs through the callout, and it sits at the ringed latest dot`, { timeout: TEST_TIMEOUT }, async (t) => {
      const { page } = await chartPage(fresh, t, [pt(9891, '2026-09-08T04:29:00Z', 4, 1), pt(9892, '2026-10-17T06:12:00Z', 1, 1),
        pt(9893, '2026-10-20T04:00:00Z', 3, 1), pt(9894, '2026-10-20T17:00:00Z', 3, 1)], { viewport });
      const r = await page.evaluate(() => {
        const svg = document.querySelector('svg.chart');
        const b = svg.querySelector('g.callout text').getBBox();
        const box = { x0: b.x, x1: b.x + b.width, y0: b.y, y1: b.y + b.height };
        const cross = ([ax, ay], [bx, by]) => {
          // sample the segment: enough for a 1.5px line against a 12px box
          for (let k = 0; k <= 200; k++) {
            const x = ax + ((bx - ax) * k) / 200, y = ay + ((by - ay) * k) / 200;
            if (x > box.x0 && x < box.x1 && y > box.y0 && y < box.y1) return true;
          }
          return false;
        };
        const segs = [...svg.querySelectorAll('polyline.line')].flatMap((l) => {
          const p = l.getAttribute('points').split(' ').map((q) => q.split(',').map(Number));
          return p.slice(1).map((q, k) => [p[k], q]);
        });
        const latest = svg.querySelector('g.pt-latest .dot');
        return { crossed: segs.filter(([a, c]) => cross(a, c)).length, box, cx: Number(latest.getAttribute('cx')) };
      });
      assert.equal(r.crossed, 0, `a line crosses the callout ${JSON.stringify(r.box)}`);
      assert.ok(Math.abs(r.box.x1 - (r.cx + 12)) < 1.5, `the callout ends at the latest ring (${r.box.x1} vs ${r.cx + 12})`);
    });
  }

  // ---------------------------------------------------------------- harmony (owner's screenshots, 21 Oct 2026)
  // Every label and every dot in its own space: real getBBox() boxes of the drawn chart are checked against the
  // invariants I1–I8 (tests/e2e/chart-geometry.js), and the owner's three cases are reproduced.
  const DESK = { width: 1280, height: 900 };
  const measure = (page, points) => page.evaluate(measureChart, 'svg.chart', points);
  // The viewport centre of a point's dot and what the pointer finds there (nothing may cover a dot).
  const whatIsAt = (page, id) => page.evaluate((pid) => {
    const dot = document.querySelector(`svg.chart g.pt[data-id="${pid}"] .dot`);
    dot.scrollIntoView({ block: 'center' });
    const r = dot.getBoundingClientRect();
    return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest('g.pt')?.dataset.id ?? null;
  }, id);

  for (const [name, viewport] of [['1280×900', DESK], ['375×812', PHONE]]) {
    test(`harmony at ${name}: case A (17.jpg) — the 2nd place four minutes before the latest is uncovered, the label sits above the plot`, { timeout: TEST_TIMEOUT }, async (t) => {
      const { page } = await chartPage(fresh, t, OWNER_A, { viewport });
      const g = await measure(page, OWNER_A);
      assert.deepEqual(chartViolations(g), [], 'I1–I8');
      const [second, latest] = g.dots.slice(-2);
      assert.ok(latest.cx - second.cx >= 26 - 0.5, `the 2nd place is spread across from the latest (${second.cx} → ${latest.cx})`);
      assert.ok(second.cy > latest.cy && second.cy < latest.cy + 30, 'dots move across only: the 2nd place stays one step under the 1st');
      const callout = g.texts.find((x) => x.kind === 'callout');
      assert.equal(callout.label, 'Latest');
      assert.ok(callout.y1 <= 20 && callout.y1 < second.cy - 9, 'the label is in the top row, above every dot');
      assert.ok(Math.abs(callout.x1 - (latest.cx + 12)) < 1.5, 'and ends at the latest ring');
      for (const p of OWNER_A) assert.equal(await whatIsAt(page, p.id), String(p.id), `dot ${p.id} is the topmost thing at its centre`);
      const ringFill = await page.evaluate(() => getComputedStyle(document.querySelector('svg.chart g.pt-latest .ring')).fill);
      assert.equal(ringFill, await tokenRgb(page, '--paper'), 'the latest ring is filled with paper: the line stops at it');
      assertNoJsErrors(page);
    });

    test(`harmony at ${name}: case B (18.jpg) — "Not ranked" sits in the gutter, clear of the lane dots; the latest label above the plot`, { timeout: TEST_TIMEOUT }, async (t) => {
      const { page } = await chartPage(fresh, t, OWNER_B, { viewport });
      const g = await measure(page, OWNER_B);
      assert.deepEqual(chartViolations(g), [], 'I1–I8');
      const lane = g.texts.find((x) => x.kind === 'lane');
      assert.equal(lane.label, 'Not ranked');
      assert.ok(lane.x0 >= g.gridR + 8 - 0.5, `the lane label starts in the gutter (${lane.x0} ≥ ${g.gridR + 8})`);
      assert.ok(g.dots.every((d) => d.cx + 12 < lane.x0), 'every lane dot (with its ring) is left of the label');
      assert.deepEqual(g.dots.map((d) => d.cy), [g.laneTop + g.laneH / 2, g.laneTop + g.laneH / 2], 'both answers in the middle of the lane');
      const callout = g.texts.find((x) => x.kind === 'callout');
      assert.equal(callout.label, 'Latest');
      assert.ok(callout.y1 <= 20, 'the label is in the top row, not over the lane');
      assert.ok(g.leader.y2 === g.dots[1].cy - 15, 'a hairline leader runs down to the ring of the latest lane dot');
      // H3: a long leader must read as an annotation, not as a line of the chart: dotted, and drawn under the data.
      const ld = await page.evaluate(() => {
        const line = document.querySelector('svg.chart line.leader');
        const layers = [...document.querySelector('svg.chart').children].map((el) => el.getAttribute('class'));
        return { dash: getComputedStyle(line).strokeDasharray, layer: line.parentNode.getAttribute('class'), layers };
      });
      assert.notEqual(ld.dash, 'none', 'the leader is dotted');
      assert.equal(ld.layer, 'leader-layer');
      assert.ok(ld.layers.indexOf('leader-layer') < ld.layers.indexOf('lines') && ld.layers.indexOf('lines') < ld.layers.indexOf('callout'),
        `the leader under the lines and the dots, the label on top: ${ld.layers}`);
      for (const p of OWNER_B) assert.equal(await whatIsAt(page, p.id), String(p.id), `dot ${p.id} is the topmost thing at its centre`);
      assertNoJsErrors(page);
    });

    test(`harmony at ${name}: case C (19.jpg) — one reading order, no block over another, the latest answer said once`, { timeout: TEST_TIMEOUT }, async (t) => {
      const { page } = await chartPage(fresh, t, OWNER_B, { viewport });
      const s = await page.evaluate(() => {
        // Build 55-68 (owner, 12 Dec 2026): the chart first, under step 4's label; the finding, statistics and preview under it.
        const sel = ['.chart-question', '.chart-key', 'svg.chart', '#chart-standfirst', '#chart-stats', '#latest-preview', '.chart-source'];
        const els = sel.map((q) => document.querySelector(`.chart-area ${q}`));
        const cs = (el) => getComputedStyle(el);
        return {
          missing: sel.filter((_, i) => !els[i]),
          order: els.every((el, i) => i === 0 || (els[i - 1].compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)),
          // Hidden blocks (the question from 960px, ТЗ v3 A) take no place in the reading order.
          rects: els.filter((el) => el.getClientRects().length).map((el) => { const r = el.getBoundingClientRect(); return [r.top, r.bottom]; }),
          shown: els.map((el) => el.getClientRects().length > 0),
          margins: els.map((el) => cs(el).marginTop),
          standfirst: document.querySelector('#chart-standfirst').textContent,
          bold: [...document.querySelectorAll('#chart-standfirst strong')].map((b) => b.textContent),
          meta: document.querySelector('#latest-meta').textContent,
          summary: document.querySelector('#chart-summary').textContent,
          sf: [cs(els[3]).fontSize, cs(els[3]).lineHeight],
          sourceBorder: cs(els[6]).borderTopWidth,
          // Review V6: the statistics, a quiet line under the finding (not in the key row).
          stats: [els[4].querySelector('.stats-text').textContent, cs(els[4]).fontSize, cs(els[4]).lineHeight, cs(els[4]).color, els[4].closest('.chart-key') === null],
          ink2: (() => { const d = document.createElement('div'); d.style.color = 'var(--ink-2)'; document.body.append(d); const c = getComputedStyle(d).color; d.remove(); return c; })(),
          // ТЗ v5 B.1: step 4's label shares its row with the period; the rule runs under the whole row (.chart-head).
          firstGap: els[1].getBoundingClientRect().top - document.querySelector('.chart-head').getBoundingClientRect().bottom,
          chartToFinding: els[3].getBoundingClientRect().top - els[2].getBoundingClientRect().bottom,
          // H1/H4/H5: the space over step 4, the visible gap from the preview's hairline to the key, the preview's
          // own padding (the text never sits on its hairlines) and the weight of its action.
          titleGap: document.querySelector('.chart-head').getBoundingClientRect().top - document.querySelector('.llm-bar').getBoundingClientRect().bottom,
          // ТЗ v4 1: step 4's label carries the same full-width rule as steps 1–3.
          titleRule: [cs(document.querySelector('.chart-head')).borderBottomWidth, cs(document.querySelector('.chart-head')).borderBottomColor, cs(document.querySelector('.chart-head')).paddingBottom],
          stepRule: [cs(document.querySelector('#assistant-title')).borderBottomWidth, cs(document.querySelector('#assistant-title')).borderBottomColor, cs(document.querySelector('#assistant-title')).paddingBottom],
          titleWidth: [document.querySelector('.chart-head').getBoundingClientRect().width, document.querySelector('#assistant-title').getBoundingClientRect().width],
          
          pvPad: [cs(els[5]).paddingTop, cs(els[5]).paddingBottom, cs(els[5]).borderTopWidth, cs(els[5]).borderBottomWidth],
          metaInset: document.querySelector('#latest-meta').getBoundingClientRect().top - els[5].getBoundingClientRect().top,
          action: [cs(document.querySelector('#latest-action')).fontSize, cs(document.querySelector('#latest-action')).fontWeight],
          width: document.documentElement.scrollWidth,
          // Inside the preview: the text and the action never overlap.
          preview: (() => {
            const a = document.querySelector('#latest-action').getBoundingClientRect();
            const b = document.querySelector('#latest-preview .latest-text').getBoundingClientRect();
            return !(a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom);
          })(),
        };
      });
      assert.deepEqual(s.missing, []);
      assert.ok(s.order, 'question, key, chart, finding, statistics, preview, source');
      assert.deepEqual(s.shown, [viewport === PHONE, true, true, true, true, true, true], 'the question only where the columns are stacked');
      assert.equal(await page.evaluate(() => !!document.querySelector('.chart-context')), false, 'no passport line');
      for (let i = 1; i < s.rects.length; i++) assert.ok(s.rects[i][0] >= s.rects[i - 1][1] - 0.5, `block ${i} starts over block ${i - 1}: ${JSON.stringify(s.rects)}`);
      assert.deepEqual(s.margins, ['8px', '24px', '8px', '16px', '4px', '16px', '8px'], '55-68 rhythm: 24 before the chart group, 8 inside it, 16 to the finding, 4 to its statistics, 16 to the preview');
      if (viewport !== PHONE) assert.ok(Math.abs(s.firstGap - 24) <= 1, `24px from step 4's label to the chart's key (${s.firstGap})`);
      assert.ok(Math.abs(s.chartToFinding - 16) <= 1, `16px from the chart to the finding (${s.chartToFinding})`);
      assert.deepEqual(s.stats, ['All on 21 Oct', '13px', '18px', s.ink2, true], 'review V6: the statistics under the finding, 13/18 ink-2, out of the key row');
      // From the step 4 title: 8 + the question + 16 on a phone; 16 to the finding where the question is hidden.

      assert.equal(s.standfirst, 'ChatGPT did not name The Ned in any of its 2 answers to this question.');
      assert.deepEqual(s.bold, ['any of its 2']);
      assert.doesNotMatch(s.standfirst, /Latest/, 'the finding does not repeat the latest answer');
      assert.match(s.meta, /^Latest answer · .* · not named$/, 'the preview says it, once');
      assert.doesNotMatch(s.meta, /ChatGPT/, 'no assistant name in the preview (ТЗ v3 A)');
      assert.match(s.summary, /^ChatGPT did not name The Ned in any of its 2 answers to this question\. Latest answer: /, 'screen readers still hear it');
      assert.deepEqual(s.sf, ['16px', '24px']);
      assert.equal(s.sourceBorder, '0px');
      assert.ok(Math.abs(s.titleGap - 40) <= 1, `ТЗ v4 1: 40px between the assistant tabs and step 4 (${s.titleGap})`);
      assert.equal(s.titleRule[0], '1px', 'a rule under the step 4 label');
      assert.deepEqual(s.titleRule, s.stepRule, 'the same rule, colour and padding as step 3');
      assert.ok(Math.abs(s.titleWidth[0] - s.titleWidth[1]) < 1, `the rule is as wide as step 3's (${s.titleWidth})`);

      // ТЗ v5 G 9: one meta line beside the 44px action, so on a desktop the row is the action's height (no padding):
      // the meta, centred in it, still sits 13px under the hairline.
      assert.deepEqual(s.pvPad, viewport === PHONE ? ['12px', '4px', '1px', '1px'] : ['0px', '0px', '1px', '1px'], 'the preview\'s inner padding');
      assert.ok(s.metaInset >= 8, `the meta sits at least 8px under the preview's top hairline (${s.metaInset})`);
      assert.deepEqual(s.action, ['14px', '600'], 'the action is the one bold call, a step under the finding');
      assert.ok(s.preview, 'the preview text and its action do not overlap');
      assert.ok(s.width <= viewport.width, `no sideways scroll (${s.width})`);
      assertNoJsErrors(page);
    });

    test(`harmony at ${name}: the spec's series (§3) in the real column hold I1–I8`, { timeout: 120000 }, async (t) => {
      for (const [label, points] of Object.entries(SPEC_SERIES)) {
        const { page } = await chartPage(fresh, t, points, { viewport });
        const g = await measure(page, points);
        assert.deepEqual(chartViolations(g), [], label);
        assert.equal(g.W, viewport === PHONE ? 343 : g.W, `${label}: the phone box is 343 wide`);
        await page.close();
      }
    });
  }

  // H2: more answers than fit 26px apart must still sit at their time where there is room (not evenly spaced), so
  // the date labels under them stay true: a burst of 20 in one morning stays narrower than a month of 10 after it.
  for (const [name, viewport] of [['1280×900', DESK], ['375×812', PHONE]]) {
    test(`harmony at ${name}: many answers keep time on X — a burst stays narrow, the dots still never touch`, { timeout: TEST_TIMEOUT }, async (t) => {
      const { page } = await chartPage(fresh, t, BURST, { viewport });
      const g = await measure(page, BURST);
      assert.deepEqual(chartViolations(g), [], 'I1–I8');
      assert.equal(g.compressed, true, 'more answers than fit 26px apart');
      const x = g.dots.map((d) => d.cx);
      // Review H1/F1: a phone holds 19 answers at a readable size (10px across), so it draws the latest 19 and says so.
      if (viewport === PHONE) {
        assert.deepEqual([g.capped?.shown, g.capped?.total, x.length], [19, 30, 19]);
        assert.equal(await page.evaluate(() => document.querySelector('.chart-cap').textContent), 'The chart shows the latest 19 of 30 answers.');
        assertNoJsErrors(page);
        return;
      }
      assert.equal(g.capped, null, 'a desktop holds all 30');
      const share = (x[19] - x[0]) / (x[28] - x[0]);
      // Evenly spaced the first 20 would take 19/28 = 68% of the width of the first 29; the markers' floor (12px between
      // centres, review H1/F1) costs the burst some of the room it had (it took under 55% with 11px). 55-32: beside the
      // left menu the chart at 1280 is 484 wide (it was 524), so the floor costs a little more (64%; it was under 62%).
      assert.ok(share < 0.66, `the morning burst takes ${(share * 100).toFixed(0)}% of the width, not its share by count`);
      const gaps = x.slice(1, 29).map((v, i) => v - x[i]);
      assert.ok(Math.max(...gaps.slice(20)) > 1.5 * Math.min(...gaps.slice(0, 19)), `days apart are wider than half an hour apart: ${gaps.map(Math.round)}`);
      assertNoJsErrors(page);
    });
  }

  test('harmony I9: at 1440×900 the column fits (≤ 756) and the chart with its zone line is on the first screen', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await chartPage(fresh, t, ROW_A, { viewport: { width: 1440, height: 900 } });
    const m = await page.evaluate(() => {
      window.scrollTo(0, 0);
      const r = (q) => document.querySelector(q).getBoundingClientRect();
      return { col: r('.col-chart').height, svg: r('svg.chart').bottom, src: r('.chart-source').bottom };
    });
    assert.ok(m.col <= 756, `.col-chart ${m.col}`);
    assert.ok(m.svg <= 900 && m.src <= 900, `svg ends at ${m.svg}, zone line at ${m.src}`);
  });

  // A retry removes its own Try again button: the focus must not fall to <body>.
  test('a chart Try again keeps the focus: on the new Try again after another failure, on the step 4 title after success', { timeout: TEST_TIMEOUT }, async (t) => {
    const ctx = await fresh(t);
    const { page } = ctx;
    await signIn(ctx, 2);
    await failTimes(page, POINTS_RE, 'GET', 2);
    await page.goto(`${ctx.mock.base}/admin/analytics?place=12`);
    await page.waitFor(() => document.querySelector('.chart-area .error-block button'), { message: 'error' });
    await page.evaluate(() => document.querySelector('.chart-area .error-block button').focus());
    await page.press('Enter');
    await page.waitFor(() => document.activeElement?.matches('.chart-area .error-block button'), { message: 'focus on the new Try again' });
    await page.press('Enter');
    await page.waitFor(() => document.querySelector('#latest-meta'), { message: 'the chart' });
    assert.equal(await page.evaluate(() => document.activeElement?.id), 'chart-title');
    assert.equal(await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle), 'none', 'no ring on a heading');
    assertNoJsErrors(page);
  });

  test('a popup Try again keeps the focus inside the popup: the new Try again, then the dialog', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await chartPage(fresh, t, ROW_A);
    let fails = 2;
    await page.route(ANSWER_RE, (req) => {
      const id = Number(req.url.match(/analytics_data\/(\d+)\.json$/)[1]);
      if (fails-- > 0) return { status: 500, body: { error: 'boom' } };
      return { status: 200, body: { id, created_at: '2026-10-20T12:57:00Z', mentions: [], question: { id: 1, offering_id: 1, text: 'Q' }, response_text: 'A' } };
    });
    await page.click('#latest-action');
    await page.waitFor(() => document.querySelector('dialog .error-block button'), { message: 'popup error' });
    await page.evaluate(() => document.querySelector('dialog .error-block button').focus());
    await page.press('Enter');
    await page.waitFor(() => document.activeElement?.matches('dialog .error-block button'), { message: 'focus on the new Try again' });
    await page.press('Enter');
    await page.waitFor(() => document.querySelector('dialog .answer-col-text .answer-text'), { message: 'the answer' });
    assert.equal(await page.evaluate(() => document.activeElement?.matches('dialog.answer-dialog')), true, 'the dialog holds the focus');
  });
});
