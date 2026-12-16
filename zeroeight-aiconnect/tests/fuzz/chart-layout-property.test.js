// Property test of the chart layout (build "harmony": every label and every dot in its own space).
//
// app.js exports chartLayout(points, { width, narrow }), a pure function of the points, the box width and the phone
// flag, and positionChart(), which draws it. The test loads the real app in headless Chrome, imports the same module
// instance (no second render), and for seeded random series checks:
//   - chartLayout is deterministic and keeps the input order;
//   - the drawn svg, measured with real getBBox() boxes, holds the invariants I1–I8 and, for the note on the chart
//     (ТЗ v4 2.7), G1–G7 (tests/e2e/chart-geometry.js; G7, review V3: on the usual scale never on a grid line); the note goes under the chart (the fallback line) in at most
//     5% of the series with n ≤ 30, and the test prints the share;
//     no text, dot (at hover size) or latest ring overlaps another, all inside the viewBox, x strictly increasing in
//     time order with the minimum distance, lines clear of texts and other dots, the scale and "Not ranked" in the
//     gutter, the latest label in its own row with its leader, axis labels 12px apart; the note in the plot, 4px
//     clear of everything, its leader to one of the last four dots crossing nothing.
// ТЗ v5 G 7: the note no longer names the business, so the names (none, short, usual, too long, CJK and Cyrillic
// capitals, review F1) no longer cycle here; the note's words depend on k, n and the pointer only.
// Series: n from 1 to 60; clusters of near-simultaneous answers (the same instant, the same minute, seconds or
// minutes apart) at the left edge, the right edge or both; ranked 1–20 (sometimes up to 150), named but not
// ranked, not named. Widths: the 1280 desktop column (W 556), the widest box (W 760) and a 375 phone (W 343).
//
// Plus fixed cases: the spec's §3 series (the owner's 17.jpg and 18.jpg among them) and a sweep of the middle axis
// label across the plot.
//
// Reproduce: FUZZ_SEED=<n> node --test tests/fuzz/chart-layout-property.test.js (CHART_CASES per width, default 90).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors } from '../e2e/fixture.js';
import crypto from 'node:crypto';
import { measureChart, chartViolations, stripViolations, SPEC_SERIES, SPEC_SERIES_MULTI, OWNER_A, ROW_A, BURST, pt, seriesOf, mergedRow, shapesOf } from '../e2e/chart-geometry.js';
import { rng, baseSeed, hashSeed } from './lib.js';

const SEED = baseSeed(0x0c4a27);
// chartLayout of build 55-21-5 (Europe/Moscow), before ТЗ v4: the dots' x, the axis labels' x, the mode, the dot sizes.
const BASE_55_21_5 = {
  'OWNER_A@556': {"cx":[16,194.16009019165725,405.2085682074408,458,484],"lx":[4,405.2085682074408,496],"mode":"fit","dot":{"r":7,"rHover":9,"rNot":7,"rHoverNot":9,"sw":2,"ringR":12,"latestRingR":12,"gap":26}},
  'OWNER_A@760': {"cx":[16,271.8196166854566,574.8635851183766,662,688],"lx":[4,574.8635851183766,700],"mode":"fit","dot":{"r":7,"rHover":9,"rNot":7,"rHoverNot":9,"sw":2,"ringR":12,"latestRingR":12,"gap":26}},
  'OWNER_A@343': {"cx":[16,113.07440811724915,219,245,271],"lx":[4,283],"mode":"fit","dot":{"r":7,"rHover":9,"rNot":7,"rHoverNot":9,"sw":2,"ringR":12,"latestRingR":12,"gap":26}},
  'ROW_A@556': {"cx":[16,251.06663605955268,447.74204761592443,484],"lx":[4,251.06663605955268,496],"mode":"fit","dot":{"r":7,"rHover":9,"rNot":7,"rHoverNot":9,"sw":2,"ringR":12,"latestRingR":12,"gap":26}},
  'ROW_A@760': {"cx":[16,353.53157998294745,635.9372991408146,688],"lx":[4,353.53157998294745,700],"mode":"fit","dot":{"r":7,"rHover":9,"rNot":7,"rHoverNot":9,"sw":2,"ringR":12,"latestRingR":12,"gap":26}},
  'ROW_A@343': {"cx":[16,144.08117990424344,245,271],"lx":[4,144.08117990424344,283],"mode":"fit","dot":{"r":7,"rHover":9,"rNot":7,"rHoverNot":9,"sw":2,"ringR":12,"latestRingR":12,"gap":26}},
  // Review H1/F1 (22 Oct 2026): the markers' floor changes the two compressed BURST rows on purpose: the 20 answers of
  // one morning keep 12px (W 556) / 13px (W 343, which now draws the latest 19 of 30) between centres instead of 11.05
  // / 5.7, and the dots r 5 / 5.5 instead of 4.525 / 2.36. Their 55-21-5 literals are replaced by these; the others hold.
  'BURST@556': {"cx":[16,28,40,52,64,76,88,100,112,124,136,148,160,172,184,196,208,220,232,244,256,268,280,292,304,316,337.8904899135447,386.5936599423631,435.2968299711815,484],"lx":[4,184,496],"mode":"compressed","dot":{"r":5,"rHover":5.5,"rNot":4.5,"rHoverNot":4.5,"sw":2,"ringR":7,"latestRingR":12,"gap":12}},
  'BURST@760': {"cx":[16,32.15,48.3,64.44999999999999,80.6,96.75,112.89999999999999,129.04999999999998,145.2,161.35,177.5,193.64999999999998,209.79999999999998,225.95,242.09999999999997,258.25,274.4,290.54999999999995,306.7,322.84999999999997,339,355.15,371.29999999999995,387.45,403.59999999999997,419.74999999999994,478.20172910662825,548.1344860710855,618.0672430355428,688],"lx":[4,242.09999999999997,700],"mode":"compressed","dot":{"r":7,"rHover":7.574999999999999,"rNot":6.574999999999999,"rHoverNot":6.574999999999999,"sw":2,"ringR":9.075,"latestRingR":12,"gap":16.15}},
  'BURST@343': {"cx":[16,29,42,55,68,81,94,107,120,133,146,159,172,185,198,211,224,244.25102880658437,271],"lx":[4,133,283],"mode":"compressed","dot":{"r":5.5,"rHover":6,"rNot":5,"rHoverNot":5,"sw":2,"ringR":7.5,"latestRingR":12,"gap":13}}
};
// sha256 (first 16 hex) of JSON.stringify(chartLayout(...)) in build 55-22 (Europe/Moscow), after the review fixes of
// 22 Oct 2026 (the note between grid lines, four lines, the width by script), re-pinned for ТЗ v5 G 7/8: the label
// at the latest dot is "Latest" and the note has no name, so `callout` and `guide` change; x, y and the dots do not
// (BASE_55_21_5 still holds).
const HASH_V5_G = {
  // Re-pinned for the review fixes of ТЗ v5 (review H1/F1): the layout also says `skipped` and `total` (the answers left
  // out of a chart too long to draw at the markers' floor), and BURST moves as said above.
  'OWNER_A@556': '88f853488838fd94', 'OWNER_A@760': '489411a123b1455a', 'OWNER_A@343': '80ff0393fc9deb25',
  'ROW_A@556': '665a8df1ffb5113b', 'ROW_A@760': '8d8c5a3745f6edda', 'ROW_A@343': '324dc6fd67eb35a8',
  'BURST@556': '98fbec5d2f81cba9', 'BURST@760': '8dd618f162bee28b', 'BURST@343': '1e9a2e7eba4ce4e2',
};
const CASES = Number(process.env.CHART_CASES) || 90;
const MULTI_CASES = Number(process.env.CHART_MULTI_CASES) || 160; // per width (ТЗ v5 A.7)
const DAY = 864e5;

function series(r, n, k) {
  const leftCluster = r.chance(0.45) ? r.range(1, Math.min(5, n)) : 0;
  const rightCluster = r.chance(0.55) ? r.range(1, Math.min(5, n)) : 0;
  const mix = r.pick(['mixed', 'mixed', 'ranked', 'not named', 'lane']);
  let t = Date.UTC(2026, 8, 1, 6) + r.int(30) * DAY + r.int(86400) * 1000;
  const close = () => r.weighted([[0, 2], [r.int(50) * 1000, 2], [60e3 * r.range(1, 9), 2]]); // same instant, same minute, minutes
  const far = () => r.weighted([[60e3 * r.range(1, 59), 1], [3.6e6 * r.range(1, 23), 3], [DAY * r.range(1, 9), 3], [close(), 1]]);
  return Array.from({ length: n }, (_, i) => {
    if (i > 0) t += i < leftCluster || i >= n - rightCluster ? close() : far();
    const kind = mix === 'ranked' ? 'ranked' : mix === 'not named' ? 'not' : mix === 'lane'
      ? r.pick(['not', 'lane']) : r.weighted([['ranked', 5], ['lane', 1], ['not', 2]]);
    const pos = r.chance(0.08) ? r.range(21, 150) : r.range(1, 20);
    return pt(100000 + k * 100 + i, new Date(t).toISOString(),
      kind === 'ranked' ? pos : null, kind === 'not' ? 0 : r.range(1, 3));
  });
}

// ТЗ v5 A.7: 2–5 assistants (shapes from the table, in its order), each with 0–30 answers (at least one in all). In
// 30% of the sets, other assistants answer within a minute of another's answer, often with the same place
// (clusters of near-simultaneous answers of different series).
// Every other set keeps the total at 30 or less (each series 0…30 / count), so the share of notes under the chart for
// n ≤ 30, which the spec bounds, is measured on enough sets.
function multiSet(r, k) {
  const count = r.range(2, 5);
  const idx = [0, 1, 2, 3, 4];
  while (idx.length > count) idx.splice(r.int(idx.length), 1);
  const clumps = r.chance(0.3);
  const most = k % 2 ? Math.floor(30 / count) : 30;
  const lists = idx.map((s, j) => series(r, r.range(0, most), k * 10 + j).map((p, i) => ({ ...p, id: 300000 + k * 1000 + j * 100 + i })));
  if (clumps) {
    const src = lists.find((l) => l.length) || [];
    lists.forEach((l, j) => {
      if (l === src) return;
      for (let i = 0; i < l.length && i < src.length; i++) {
        if (!r.chance(0.6)) continue;
        const from = src[r.int(src.length)];
        l[i] = { ...l[i], created_at: new Date(Date.parse(from.created_at) + r.int(61) * 1000 * (r.chance(0.5) ? 1 : -1)).toISOString(),
          min_position: r.chance(0.7) ? from.min_position : l[i].min_position, mentions_count: from.mentions_count };
      }
      l.sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at) || a.id - b.id);
    });
  }
  if (!lists.some((l) => l.length)) lists[0].push(pt(300000 + k * 1000 + 99, '2026-10-20T09:00:00Z', 2, 1));
  return idx.map((s, j) => [s, lists[j]]);
}

const VIEWS = [
  ['1280', { width: 1280, height: 900 }, [556, 760]],
  ['375', { width: 375, height: 812, mobile: true }, [343]],
];

e2eSuite('fuzz: chart layout property (harmony invariants I1–I8, the note G1–G7)', (fresh) => {
  for (const [name, viewport, widths] of VIEWS) {
    test(`at ${name}px: seeded series n = 1…60 at W ${widths.join(', ')} hold I1–I8 and G1–G7 (seed ${SEED})`, { timeout: 240000 }, async (t) => {
      const { page, mock } = await fresh(t, { viewport });
      await page.setTimezone('Europe/Moscow');
      await page.goto(`${mock.base}/admin/`);
      await page.waitFor(() => document.querySelector('#app')?.children.length, { message: 'app rendered' });

      const cases = [];
      for (const W of widths) {
        for (const [label, points] of Object.entries(SPEC_SERIES)) cases.push({ label: `${label} @W${W}`, W, points });
        // A sweep for the axis labels: the middle answer walks from the first to the latest one (1% steps), with
        // and without a year on the dates, so every distance at which the middle label is kept or left out occurs.
        for (const year of [2026, 2025]) {
          for (let k = 1; k < 100; k++) {
            const t0 = Date.UTC(year, 9, 1, 6), t1 = Date.UTC(2026, 9, 21, 18);
            cases.push({ label: `middle at ${k}% from ${year} @W${W}`, W,
              points: [pt(1, new Date(t0).toISOString(), 3, 1), pt(2, new Date(t0 + ((t1 - t0) * k) / 100).toISOString(), k % 3 ? 5 : null, k % 2), pt(3, new Date(t1).toISOString(), 2, 1)] });
          }
        }
        for (let k = 0; k < CASES; k++) {
          const seed = hashSeed(SEED, name, W, k);
          const r = rng(seed);
          const n = k < 60 ? k + 1 : r.range(1, 60);
          cases.push({ label: `seed ${seed} n ${n} @W${W}`, W, points: series(r, n, k) });
        }
      }

      // One evaluate per batch: draw each case with the app's own positionChart, measure it, take it away again.
      const results = [];
      for (let i = 0; i < cases.length; i += 40) {
        const batch = cases.slice(i, i + 40);
        results.push(...await page.evaluate(`(async () => {
          const measure = ${measureChart};
          const { chartLayout, positionChart } = await import('/admin/app.js');
          const narrow = matchMedia('(max-width: 479px)').matches;
          const strip = (L) => JSON.stringify({ ...L, coords: L.coords.map(({ p, ...c }) => ({ ...c, id: p.id })), runs: L.runs.map((r) => r.map((c) => c.i)) });
          const touch = !matchMedia('(hover: hover) and (pointer: fine)').matches;
          return ${JSON.stringify(batch)}.map(({ W, points }) => {
            const a = chartLayout(points, { width: W, narrow, touch }), b = chartLayout(points, { width: W, narrow, touch });
            const box = document.createElement('div');
            box.className = 'chart-area';
            box.style.cssText = 'position:absolute;left:0;top:0;width:' + W + 'px';
            const svg = positionChart(points, () => {}, W);
            box.append(svg);
            document.body.append(box);
            svg.id = 'fuzz-chart';
            const m = measure('#fuzz-chart', points);
            box.remove();
            // Review H1/F1: a series longer than fits at the markers' floor draws its latest answers, in order.
            return { m, pure: strip(a) === strip(b), order: a.coords.map((c) => c.p.id).join() === points.slice(a.skipped).map((p) => p.id).join()
                && a.total === points.length && (a.skipped > 0) === !!svg.capped,
              mode: a.mode, W: a.W, same: JSON.stringify(a.guide) === JSON.stringify(b.guide) && (a.guide === null) === m.fallback,
              lines: a.guide ? a.guide.lines.length : 0 };
          });
        })()`));
      }

      const failures = [];
      results.forEach((res, i) => {
        const c = cases[i];
        const bad = chartViolations(res.m);
        if (!res.pure) bad.push('chartLayout is not deterministic');
        if (!res.order) bad.push('chartLayout changed the order (or drew other than the latest answers)');
        if (res.W !== c.W || res.m.W !== c.W) bad.push(`W ${res.W}/${res.m.W}, expected ${c.W}`);
        if (!res.same) bad.push('the drawn note is not the layout\'s');
        // ТЗ v4 2.8: the spec's series up to 30 answers always carry the note on the chart.
        if (SPEC_SERIES[c.label.replace(/ @W\d+$/, '')] && c.points.length <= 30 && res.m.fallback) bad.push('G1 a spec series with the note under the chart');
        if (bad.length) failures.push(`${c.label} (${res.mode}): ${bad.slice(0, 4).join(' | ')}`);
      });
      const upTo30 = results.filter((_, i) => cases[i].points.length <= 30);
      const under = upTo30.filter((r) => r.m.fallback).length;
      t.diagnostic(`${cases.length} series, ${results.filter((r) => r.mode === 'compressed').length} compressed; the note on three lines in ${results.filter((r) => r.lines === 3).length}, on four in ${results.filter((r) => r.lines === 4).length}, under the chart in ${results.filter((r) => r.m.fallback).length} (n ≤ 30: ${under} of ${upTo30.length}, ${((100 * under) / upTo30.length).toFixed(1)}%)`);
      assert.ok(under <= 0.05 * upTo30.length, `the note goes under the chart in ${under} of ${upTo30.length} series with n ≤ 30 (> 5%)`);
      assert.deepEqual(failures, [], `${failures.length} of ${cases.length} series break the invariants`);
      assertNoJsErrors(page);
    });
  }
  // ТЗ v5 A.7: several assistants on one chart, at the same widths: every I/M/G invariant, the layout deterministic,
  // and the note under the chart in at most 6% (343) / 1% (556, 760) of the sets with n ≤ 30 in all.
  for (const [name, viewport, widths] of VIEWS) {
    test(`at ${name}px: 2–5 series (n 0–30 each, near-simultaneous clusters) at W ${widths.join(', ')} hold I1–I8, M1–M5 and G1–G7 (seed ${SEED})`, { timeout: 240000 }, async (t) => {
      const { page, mock } = await fresh(t, { viewport });
      await page.setTimezone('Europe/Moscow');
      await page.goto(`${mock.base}/admin/`);
      await page.waitFor(() => document.querySelector('#app')?.children.length, { message: 'app rendered' });
      const cases = [];
      for (const W of widths) {
        for (const [label, list] of Object.entries(SPEC_SERIES_MULTI)) cases.push({ label: `${label} @W${W}`, W, series: seriesOf(list), spec: true });
        for (let k = 0; k < MULTI_CASES; k++) {
          const seed = hashSeed(SEED, 'multi', name, W, k);
          cases.push({ label: `seed ${seed} @W${W}`, W, series: seriesOf(multiSet(rng(seed), k)) });
        }
        // Review H1/F1: many answers — 4 series × 40, and 150–300 in all over 3–5 series: the markers keep their floor
        // (D1) and the chart draws the latest that fit; before the review the radii went to 0.03px and then negative.
        cases.push({ label: `4 series × 40 @W${W}`, W, series: seriesOf([0, 1, 2, 3].map((s) => [s, series(rng(hashSeed(SEED, 'x40', s)), 40, 900 + s).map((p, i) => ({ ...p, id: 400000 + s * 100 + i }))])) });
        for (const [total, count] of [[150, 5], [180, 4], [240, 3], [300, 5]]) {
          const r = rng(hashSeed(SEED, 'many', name, W, total));
          cases.push({ label: `${count} series, ${total} answers @W${W}`, W, series: seriesOf(Array.from({ length: count }, (_, s) => [s,
            series(r, total / count, 950 + s).map((p, i) => ({ ...p, id: 500000 + total * 1000 + s * 100 + i }))])) });
        }
      }
      const results = [];
      for (let i = 0; i < cases.length; i += 30) {
        const batch = cases.slice(i, i + 30).map((c) => ({ ...c, row: mergedRow(c.series) }));
        results.push(...await page.evaluate(`(async () => {
          const measure = ${measureChart};
          const { chartLayout, positionChart } = await import('/admin/app.js');
          const narrow = matchMedia('(max-width: 479px)').matches;
          const touch = !matchMedia('(hover: hover) and (pointer: fine)').matches;
          const strip = (L) => JSON.stringify({ ...L, coords: L.coords.map(({ p, ...c }) => ({ ...c, id: p.id })), runs: L.runs.map((r) => r.map((c) => c.i)) });
          return ${JSON.stringify(batch)}.map(({ W, series, row }) => {
            const a = chartLayout(null, { width: W, narrow, touch, series }), b = chartLayout(null, { width: W, narrow, touch, series });
            const box = document.createElement('div');
            box.className = 'chart-area';
            box.style.cssText = 'position:absolute;left:0;top:0;width:' + W + 'px';
            const svg = positionChart(null, () => {}, W, { series });
            box.append(svg);
            document.body.append(box);
            svg.id = 'fuzz-chart';
            const m = measure('#fuzz-chart', row);
            box.remove();
            return { m, pure: strip(a) === strip(b), multi: a.multi === true, mode: a.mode, W: a.W, n: row.length, skipped: a.skipped,
              ids: a.coords.map((c) => c.p.id).join() === row.slice(a.skipped).map((p) => p.id).join(),
              same: JSON.stringify(a.guide) === JSON.stringify(b.guide) && (a.guide === null) === m.fallback };
          });
        })()`));
      }
      const failures = [];
      results.forEach((res, i) => {
        const c = cases[i];
        const bad = chartViolations(res.m, { shapes: shapesOf(c.series) });
        if (!res.pure) bad.push('chartLayout is not deterministic');
        if (!res.multi || !res.m.multi) bad.push('not drawn as several series');
        if (!res.ids) bad.push('the drawn answers are not the latest of the one row');
        if (res.W !== c.W) bad.push(`W ${res.W}, expected ${c.W}`);
        if (!res.same) bad.push('the drawn note is not the layout\'s');
        if (bad.length) failures.push(`${c.label} (${res.mode}, n ${res.n}): ${bad.slice(0, 4).join(' | ')}`);
      });
      assert.deepEqual(failures, [], `${failures.length} of ${cases.length} sets break the invariants`);
      for (const W of widths) {
        const upTo30 = results.filter((r, i) => cases[i].W === W && r.n <= 30);
        const under = upTo30.filter((r) => r.m.fallback).length;
        const cap = W === 343 ? 0.06 : 0.01;
        t.diagnostic(`W ${W}: ${upTo30.length} sets with n ≤ 30, the note under the chart in ${under} (${((100 * under) / Math.max(1, upTo30.length)).toFixed(1)}%), ${results.filter((r, i) => cases[i].W === W && r.mode === 'compressed').length} compressed`);
        const unders = results.map((r, i) => [r, cases[i]]).filter(([r, c]) => c.W === W && r.n <= 30 && r.m.fallback).map(([r, c]) => `${c.label} (n ${r.n}, ${c.series.length} series)`);
        if (unders.length) t.diagnostic(`under the chart: ${unders.join('; ')}`);
        assert.ok(under <= cap * upTo30.length, `W ${W}: the note under the chart in ${under} of ${upTo30.length} (> ${cap * 100}%)`);
      }
      assertNoJsErrors(page);
    });
  }

  // ТЗ v3 Г.1 / acceptance 15, rewritten for ТЗ v4: build 55-22 changes chartLayout on purpose (H 330 → 304 on a
  // desktop, so every y moves; the note adds `guide`). What must not move is X and the dots: the centres' x, the
  // axis labels' x, the mode and the dot sizes are compared with build 55-21-5 (Europe/Moscow), taken once from the
  // rollback copy before the change (BASE_55_21_5). The whole layout is then pinned by hashes of build 55-22.
  test('acceptance 15: chartLayout keeps the x, labels, mode and dots of build 55-21-5, and is byte for byte build 55-22 with ТЗ v5 G 7/8 (3 series × 3 widths)', { timeout: 60000 }, async (t) => {
    const { page, mock } = await fresh(t, { viewport: { width: 1280, height: 900 } });
    await page.setTimezone('Europe/Moscow');
    await page.goto(`${mock.base}/admin/`);
    await page.waitFor(() => document.querySelector('#app')?.children.length, { message: 'app rendered' });
    const out = await page.evaluate(`(async () => {
      const { chartLayout } = await import('/admin/app.js');
      const fx = ${JSON.stringify({ OWNER_A, ROW_A, BURST })};
      const res = {};
      for (const [k, pts] of Object.entries(fx)) for (const [w, narrow] of [[556, false], [760, false], [343, true]]) {
        const L = chartLayout(pts, { width: w, narrow });
        res[k + '@' + w] = { json: JSON.stringify(L), keep: { cx: L.coords.map((c) => c.cx), lx: L.labels.map((l) => l.x), mode: L.mode, dot: L.dot } };
      }
      return res;
    })()`);
    for (const [k, v] of Object.entries(out)) assert.deepEqual(v.keep, BASE_55_21_5[k], `${k}: x, labels, mode and dots as in 55-21-5`);
    const hash = Object.fromEntries(Object.entries(out).map(([k, v]) => [k, crypto.createHash('sha256').update(v.json).digest('hex').slice(0, 16)]));
    t.diagnostic(JSON.stringify(hash));
    assert.deepEqual(hash, HASH_V5_G);
    assertNoJsErrors(page);
  });

  // ТЗ v3 Г.1: the popup's strip for the same kind of series (n 1…60, clusters, every kind of result) at the widths a
  // strip gets (a phone's 200–260, the 720 popup's ~480, the 1100 popup's ~700, the cap 900): S1–S5 hold
  // (tests/e2e/chart-geometry.js stripViolations), the layout is deterministic and keeps the order.
  test(`stripLayout (Г.1): seeded series n = 1…60 at W 200…900 hold S1–S5 (seed ${SEED})`, { timeout: 120000 }, async (t) => {
    const { page, mock } = await fresh(t, { viewport: { width: 1280, height: 900 } });
    await page.setTimezone('Europe/Moscow');
    await page.goto(`${mock.base}/admin/`);
    await page.waitFor(() => document.querySelector('#app')?.children.length, { message: 'app rendered' });
    const cases = [];
    for (const [width, narrow] of [[150, true], [231, true], [260, true], [480, false], [700, false], [900, false], [1200, false]]) {
      for (const [label, points] of Object.entries(SPEC_SERIES)) cases.push({ label: `${label} @${width}`, width, narrow, points });
      for (let k = 0; k < 60; k++) {
        const seed = hashSeed(SEED, 'strip', width, k);
        const r = rng(seed);
        cases.push({ label: `seed ${seed} n ${k + 1} @${width}`, width, narrow, points: series(r, k + 1, k) });
      }
    }
    const results = await page.evaluate(`(async () => {
      const { stripLayout } = await import('/admin/app.js');
      const flat = (L) => ({ ...L, coords: L.coords.map(({ p, ...c }) => ({ ...c, id: String(p.id) })), runs: L.runs.map((r) => r.map((c) => c.i)) });
      return ${JSON.stringify(cases)}.map(({ width, narrow, points }) => {
        const a = flat(stripLayout(points, { width, narrow })), b = flat(stripLayout(points, { width, narrow }));
        return { L: a, pure: JSON.stringify(a) === JSON.stringify(b) };
      });
    })()`);
    const failures = [];
    let dense = 0;
    results.forEach(({ L, pure }, i) => {
      const c = cases[i];
      const bad = stripViolations(L, c.points.map((p) => String(p.id)), c.width, c.narrow);
      if (!pure) bad.push('stripLayout is not deterministic');
      if ((L.gap - 1) / 2 < 2.5) dense += 1;
      if (bad.length) failures.push(`${c.label} (${L.mode}): ${bad.slice(0, 4).join(' | ')}`);
    });
    t.diagnostic(`${cases.length} strips, ${results.filter((r) => r.L.mode === 'compressed').length} compressed, ${dense} at the r 2.5 floor`);
    assert.deepEqual(failures, [], `${failures.length} of ${cases.length} strips break S1–S5`);
    assertNoJsErrors(page);
  });
});
