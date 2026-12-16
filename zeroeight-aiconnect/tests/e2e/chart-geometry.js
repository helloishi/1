// Shared by tests/e2e/chart.test.js ("harmony"), tests/e2e/chart-guide.test.js and tests/fuzz/chart-layout-property.test.js
// (not a test file). measureChart runs in the page and reads a drawn svg.chart with real getBBox() boxes;
// chartViolations checks those boxes in Node against the invariants of the "harmony" spec (I1–I8) and of the note on
// the chart (ТЗ v4 2.7, G1–G7) and returns every broken one as a string.

export const pt = (id, created_at, min_position, mentions_count) => ({ id, created_at, min_position, mentions_count });

// The owner's cases from staging (21 Oct 2026, BST) and the spec's §3 series.
export const OWNER_A = [ // 17.jpg: four times 1st, the 2nd place four minutes before the latest
  pt(9901, '2026-10-19T18:07:00Z', 1, 1), pt(9902, '2026-10-20T11:00:00Z', 1, 1), pt(9903, '2026-10-21T07:00:00Z', 1, 1),
  pt(9904, '2026-10-21T14:24:00Z', 2, 1), pt(9905, '2026-10-21T14:28:00Z', 1, 1),
];
export const OWNER_B = [pt(9911, '2026-10-21T14:21:00Z', null, 0), pt(9912, '2026-10-21T14:29:00Z', null, 0)]; // 18.jpg / 19.jpg
export const ROW_A = [
  pt(9801, '2026-09-08T04:29:00Z', 4, 1), pt(9802, '2026-09-29T11:02:00Z', null, 0),
  pt(9803, '2026-10-17T06:12:00Z', 1, 1), pt(9804, '2026-10-20T12:57:00Z', 3, 1),
];
// n answers in time order, 2.6 to 10.6 hours apart, mostly ranked 1–12, every sixth one in the lane.
const evenly = (n, id0) => {
  let t = Date.UTC(2026, 8, 1, 9);
  return Array.from({ length: n }, (_, i) => {
    t += 9.5e6 * (1 + (i % 4));
    return pt(id0 + i, new Date(t).toISOString(), i % 6 === 2 ? null : 1 + ((i * 7) % 12), i % 6 === 2 ? i % 2 : 1);
  });
};
// More answers than fit 26px apart: 20 half an hour apart in one morning, then 10 three days apart.
export const BURST = [
  ...Array.from({ length: 20 }, (_, i) => pt(9601 + i, new Date(Date.UTC(2026, 9, 1, 4) + i * 1.8e6).toISOString(), 1 + (i % 4), 1)),
  ...Array.from({ length: 10 }, (_, i) => pt(9621 + i, new Date(Date.UTC(2026, 9, 3) + i * 2.6e8).toISOString(), 2 + (i % 3), 1)),
];
export const SPEC_SERIES = {
  '17.jpg': OWNER_A,
  '18.jpg': OWNER_B,
  'row A': ROW_A,
  'one answer': [pt(9921, '2026-10-20T12:57:00Z', 3, 1)],
  'latest 10th, 9th a minute earlier': [pt(9931, '2026-10-01T09:00:00Z', 1, 1), pt(9932, '2026-10-20T12:56:00Z', 9, 1), pt(9933, '2026-10-20T12:57:00Z', 10, 1)],
  'not ranked first, "named, not ranked" latest': [pt(9941, '2026-10-17T06:12:00Z', null, 0), pt(9942, '2026-10-19T06:12:00Z', 2, 1), pt(9943, '2026-10-20T12:57:00Z', null, 2)],
  '12 answers': evenly(12, 9950),
  'a burst of 20 in one morning, then 10 over a month': BURST,
  // ТЗ v4: the owner's screenshots of 22 Oct 2026. 22.jpg: Claude, WOLK not named in 5 answers (all in the lane);
  // 23.jpg: ChatGPT, named 1st–3rd in 9 answers.
  '22.jpg': [pt(9961, '2026-10-21T14:29:00Z', null, 0), pt(9962, '2026-10-21T15:21:00Z', null, 0), pt(9963, '2026-10-21T15:52:00Z', null, 0),
    pt(9964, '2026-10-21T19:37:00Z', null, 0), pt(9965, '2026-10-22T00:02:00Z', null, 0)],
  '23.jpg': [pt(9971, '2026-10-19T18:07:00Z', 1, 1), pt(9972, '2026-10-20T10:00:00Z', 1, 1), pt(9973, '2026-10-21T06:00:00Z', 3, 1),
    pt(9974, '2026-10-21T09:30:00Z', 2, 1), pt(9975, '2026-10-21T14:28:00Z', 1, 1), pt(9976, '2026-10-21T17:00:00Z', 1, 1),
    pt(9977, '2026-10-21T19:30:00Z', 2, 1), pt(9978, '2026-10-21T21:45:00Z', 2, 1), pt(9979, '2026-10-22T00:01:00Z', 1, 1)],
  // Review F2/V4: one answer that didn't name the business (the owner's main case on a phone: its dotted leader halves
  // the empty plot), and one that named it without a place.
  'one answer, not named': [pt(9981, '2026-10-21T14:29:00Z', null, 0)],
  'one answer, named not ranked': [pt(9982, '2026-10-21T14:29:00Z', null, 2)],
  '30 answers': evenly(30, 9970),
  '60 answers': evenly(60, 10000),
};

// ТЗ v5 A.3/A.7, ТЗ v6 §2.3: the style table (by the assistant's index among the active ones: colour slot, shape,
// dash) and each shape's half box in radii.
export const STYLES = [
  { slot: 1, shape: 'circle', dash: null },
  { slot: 2, shape: 'square', dash: '6 4' },
  { slot: 3, shape: 'diamond', dash: '2 3' },
  { slot: 4, shape: 'triangle', dash: '10 3 2 3' },
  { slot: 5, shape: 'triangle-down', dash: '14 4' },
  { slot: 6, shape: 'plus', dash: '1 3' },
];
export const K = { circle: 1, square: 0.9, diamond: 1.25, triangle: 1.25, 'triangle-down': 1.25, plus: 1.15 };
// Several series as positionChart takes them: `list` [[styleIndex, points], …] → [{ key, slot, shape, dash, label, points }].
export const seriesOf = (list) => list.map(([idx, points]) => ({ key: 100 + idx, ...STYLES[idx % 6], label: ['ChatGPT', 'Claude', 'Gemini', 'Mistral', 'Llama', 'Grok'][idx % 6], points }));
// The one row of several series, as the spec orders it (created_at, then the series, then the id): what I3 compares.
export const mergedRow = (series) => series.flatMap((s, si) => s.points.map((p) => ({ ...p, s: si, key: s.key })))
  .sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at) || a.s - b.s || a.id - b.id);
// The expected shape of each series key.
export const shapesOf = (series) => Object.fromEntries(series.map((s) => [String(s.key), s.shape]));

// ТЗ v5 A.7 SPEC_SERIES_MULTI. WOLK: the owner's 23.jpg (ChatGPT, 10 answers) and 22.jpg (Claude, 5, never named).
const at = (iso, min) => new Date(Date.parse(iso) + min * 60e3).toISOString();
// ChatGPT: named in 9 of 10, usually 1st (one answer not named, the first).
export const WOLK_CHATGPT = [pt(9970, '2026-10-19T18:07:00Z', null, 0), pt(9971, '2026-10-19T18:30:00Z', 1, 1), pt(9972, '2026-10-20T10:00:00Z', 1, 1),
  pt(9973, '2026-10-21T06:00:00Z', 3, 1), pt(9974, '2026-10-21T09:30:00Z', 2, 1), pt(9975, '2026-10-21T14:28:00Z', 1, 1),
  pt(9976, '2026-10-21T17:00:00Z', 1, 1), pt(9977, '2026-10-21T19:30:00Z', 2, 1), pt(9978, '2026-10-21T21:45:00Z', 1, 1), pt(9979, '2026-10-22T00:01:00Z', 1, 1)];
export const WOLK_CLAUDE = [pt(9961, '2026-10-21T14:29:00Z', null, 0), pt(9962, '2026-10-21T15:21:00Z', null, 0), pt(9963, '2026-10-21T15:52:00Z', null, 0),
  pt(9964, '2026-10-21T19:37:00Z', null, 0), pt(9965, '2026-10-22T00:02:00Z', null, 0)];
const many = (k, n, id0, t0 = Date.UTC(2026, 8, 1, 9)) => Array.from({ length: n }, (_, i) => {
  const t = t0 + i * 9.5e6 * (1 + ((i + k) % 3)) + k * 7.3e5;
  return pt(id0 + i, new Date(t).toISOString(), (i + k) % 5 === 2 ? null : 1 + ((i * 3 + k * 5) % 12), (i + k) % 5 === 2 ? (i % 2) : 1);
});
export const SPEC_SERIES_MULTI = {
  WOLK: [[0, WOLK_CHATGPT], [1, WOLK_CLAUDE]],
  // Three assistants answering in the same minute, every one of them 1st.
  simultaneous: [0, 1, 2].map((s) => [s, [0, 1, 2].map((k) => pt(20000 + s * 10 + k, at('2026-10-20T09:00:00Z', k * 120), 1, 1))]),
  'all in the lane': [[0, [pt(20101, '2026-10-20T09:00:00Z', null, 0), pt(20102, '2026-10-21T09:00:00Z', null, 2)]],
    [1, [pt(20111, '2026-10-20T09:00:30Z', null, 0), pt(20112, '2026-10-21T09:01:00Z', null, 0)]]],
  crossing: [[0, [1, 2, 3, 4, 5].map((v, i) => pt(20201 + i, at('2026-10-15T09:00:00Z', i * 1440), v, 1))],
    [1, [5, 4, 3, 2, 1].map((v, i) => pt(20211 + i, at('2026-10-15T09:00:00Z', i * 1440 + 1), v, 1))]],
  '5 series × 12': [0, 1, 2, 3, 4].map((s) => [s, many(s, 12, 21000 + s * 100)]),
  '5 series × 30': [0, 1, 2, 3, 4].map((s) => [s, many(s, 30, 22000 + s * 100)]),
  '6 series × 8': [0, 1, 2, 3, 4, 5].map((s) => [s, many(s, 8, 23000 + s * 100)]),
};

// In the page: everything the invariants need from one drawn svg.chart. `points` (time order) gives the ids and
// whether the first and the latest answer show different moments on the axis.
export function measureChart(sel, points) {
  const svg = document.querySelector(sel);
  // Review H1/F1: a chart of more answers than fit at a readable size draws the latest ones (svg.capped: shown, total);
  // the invariants are about those.
  const all = points;
  if (svg.capped) points = points.slice(points.length - svg.capped.shown);
  const [, , W, H] = svg.getAttribute('viewBox').split(' ').map(Number);
  const box = (el) => { const b = el.getBBox(); return { x0: b.x, y0: b.y, x1: b.x + b.width, y1: b.y + b.height }; };
  const num = (el, a) => Number(el.getAttribute(a));
  const css = getComputedStyle(svg);
  const v = (name, fallback) => (css.getPropertyValue(name).trim() ? parseFloat(css.getPropertyValue(name)) : fallback);
  const lane = svg.querySelector('rect.lane');
  const texts = [
    ...[...svg.querySelectorAll('.grid-layer text')].map((el) => ({ kind: 'tick', label: el.textContent, x: num(el, 'x'), ...box(el) })),
    ...[...svg.querySelectorAll('.lane-label')].map((el) => ({ kind: 'lane', label: el.textContent, x: num(el, 'x'), ...box(el) })),
    ...[...svg.querySelectorAll('.x-labels text')].map((el) => ({ kind: 'x', label: el.textContent, anchor: el.getAttribute('text-anchor'), x: num(el, 'x'), ...box(el) })),
    ...[...svg.querySelectorAll('g.callout text')].map((el) => ({ kind: 'callout', label: el.textContent, anchor: el.getAttribute('text-anchor'), x: num(el, 'x'), ...box(el) })),
    // ТЗ v4 2.7: the note, one box for its whole text, so I1, I2, I4 and I6 cover it too.
    ...[...svg.querySelectorAll('g.guide text')].map((el) => ({ kind: 'guide', label: [...el.children].map((s) => s.textContent).join(' / '), anchor: el.getAttribute('text-anchor'), x: num(el, 'x'), ...box(el) })),
  ];
  const leader = svg.querySelector('line.leader');
  const gl = svg.querySelector('line.guide-leader');
  const moment = (iso) => { const d = new Date(iso); return `${d.toLocaleDateString('en-CA')} ${d.toLocaleString('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })}`; };
  const SK = { circle: 1, square: 0.9, diamond: 1.25, triangle: 1.25, 'triangle-down': 1.25, plus: 1.15 };
  const multi = svg.classList.contains('chart-multi');
  const accent = (() => { const d = document.createElement('div'); d.style.color = 'var(--accent)'; document.body.append(d); const c = getComputedStyle(d).color; d.remove(); return c; })();
  const lineEls = [...svg.querySelectorAll('polyline.line')];
  const firstPt = svg.querySelector('g.pt');
  return {
    W, H, multi, accent,
    gridR: Math.max(...[...svg.querySelectorAll('line.grid')].map((l) => num(l, 'x2'))),
    laneTop: num(lane, 'y'), laneH: num(lane, 'height'),
    compressed: css.getPropertyValue('--r-hover').trim() !== '',
    rHover: v('--r-hover', 9), rHoverNot: v('--r-hover-not', 9), sw: v('--dot-sw', 2),
    texts,
    // Each dot's own hover size (the latest keeps the full size when the others are compressed: review V9).
    dots: [...svg.querySelectorAll('g.pt')].map((g) => {
      const d = g.querySelector('.dot');
      const gs = getComputedStyle(g);
      const own = (name, fallback) => (gs.getPropertyValue(name).trim() ? parseFloat(gs.getPropertyValue(name)) : fallback);
      // ТЗ v5 A: a shape is a path; its centre and radius are on it, its real box (getBBox) is checked against them.
      const path = d.tagName.toLowerCase() === 'path';
      const hv = g.querySelector('.dot-hover');
      return { id: g.dataset.id, cx: path ? num(d, 'data-cx') : num(d, 'cx'), cy: path ? num(d, 'data-cy') : num(d, 'cy'),
        r: path ? num(d, 'data-r') : num(d, 'r'), not: g.classList.contains('pt-not'),
        latest: g.classList.contains('pt-latest'), ringR: num(g.querySelector('.ring'), 'r'),
        rHover: own('--r-hover', 9), rHoverNot: own('--r-hover-not', 9), sw: own('--dot-sw', 2),
        series: g.dataset.series ?? null, shape: g.dataset.shape ?? null, K: path ? SK[g.dataset.shape] ?? NaN : 1,
        box: path ? box(d) : null, hoverBox: hv ? box(hv) : null, hoverR: hv ? num(hv, 'data-r') : null,
        fill: getComputedStyle(d).fill, stroke: getComputedStyle(d).stroke };
    }),
    grids: [...svg.querySelectorAll('line.grid')].map((l) => num(l, 'y1')),
    lines: lineEls.map((l) => l.getAttribute('points').split(' ').map((p) => p.split(',').map(Number))),
    lineInfo: lineEls.map((l) => ({ series: l.dataset.series ?? null, dash: l.getAttribute('stroke-dasharray'), stroke: getComputedStyle(l).stroke })),
    // ТЗ v5 A.7 I4: every line under every point (a line passes another series' point only under it).
    linesFirst: !firstPt || lineEls.every((l) => (l.compareDocumentPosition(firstPt) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0),
    latestPts: svg.querySelectorAll('g.pt-latest').length,
    leader: leader ? { x: num(leader, 'x1'), x2: num(leader, 'x2'), y1: num(leader, 'y1'), y2: num(leader, 'y2') } : null,
    ids: points.map((p) => String(p.id)),
    guideLeader: gl ? { x1: num(gl, 'x1'), y1: num(gl, 'y1'), x2: num(gl, 'x2'), y2: num(gl, 'y2') } : null,
    guideLayers: svg.querySelectorAll('g.guide').length,
    guideTarget: svg.querySelector('g.guide')?.dataset.target ?? null,
    // The note went under the chart: positionChart says so on the svg (the page then shows p.chart-guide-fallback).
    fallback: svg.guideFallback != null,
    distinctEnds: points.length > 1 && moment(points[0].created_at) !== moment(points.at(-1).created_at),
    capped: svg.capped ? { ...svg.capped, given: all.length } : null,
  };
}

const E = 0.01; // float slack
const overlap = (a, b) => a.x0 < b.x1 - E && b.x0 < a.x1 - E && a.y0 < b.y1 - E && b.y0 < a.y1 - E;
const fmt = (b) => `[${[b.x0, b.y0, b.x1, b.y1].map((n) => Math.round(n * 10) / 10).join(',')}]`;
// Does the segment a→b cross the box? (Liang–Barsky)
function crosses([ax, ay], [bx, by], b) {
  let t0 = 0, t1 = 1;
  const dx = bx - ax, dy = by - ay;
  for (const [p, q] of [[-dx, ax - b.x0], [dx, b.x1 - ax], [-dy, ay - b.y0], [dy, b.y1 - ay]]) {
    if (p === 0) { if (q < 0) return false; } else {
      const t = q / p;
      if (p < 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t);
      if (t0 > t1) return false;
    }
  }
  return t1 - t0 > 1e-6;
}
const segDist = ([ax, ay], [bx, by], [px, py]) => {
  const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
  const t = L ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L)) : 0;
  return Math.hypot(ax + t * dx - px, ay + t * dy - py);
};

// Node: the broken invariants of one measured chart (empty when it is in harmony).
// `opts.shapes` (several series): the expected shape of each series key (ТЗ v5 A.3, M2).
export function chartViolations(g, opts = {}) {
  const bad = [];
  const { W, H, gridR, laneTop } = g;
  const n = g.dots.length;
  // Each dot at its largest (hover; a hollow dot's stroke counts), and the latest ring (12). A shape's box is ±K·r.
  const outer = (d) => (d.not ? (d.K ?? 1) * (d.rHoverNot ?? g.rHoverNot) + (d.sw ?? g.sw) / 2 : (d.K ?? 1) * (d.rHover ?? g.rHover));
  const dotBoxes = g.dots.map((d, i) => ({ kind: `dot ${i}`, i, x0: d.cx - outer(d), x1: d.cx + outer(d), y0: d.cy - outer(d), y1: d.cy + outer(d) }));
  const latest = g.dots.at(-1);
  // Several series have no latest ring (M1).
  const ring = g.multi ? null : { kind: 'latest ring', i: n - 1, x0: latest.cx - 12, x1: latest.cx + 12, y0: latest.cy - 12, y1: latest.cy + 12 };
  const textBoxes = g.texts.map((t) => ({ ...t, kind: `${t.kind} "${t.label}"` }));
  const all = [...textBoxes, ...dotBoxes, ...(ring ? [ring] : [])];

  // I1: no two boxes overlap (a dot and its own latest ring excepted).
  for (let a = 0; a < all.length; a++) {
    for (let b = a + 1; b < all.length; b++) {
      if (all[a].i !== undefined && all[a].i === all[b].i) continue;
      if (overlap(all[a], all[b])) bad.push(`I1 ${all[a].kind} ${fmt(all[a])} overlaps ${all[b].kind} ${fmt(all[b])}`);
    }
  }
  // I2: inside the viewBox.
  for (const b of all) if (b.x0 < -0.5 || b.y0 < -0.5 || b.x1 > W + 0.5 || b.y1 > H + 0.5) bad.push(`I2 ${b.kind} ${fmt(b)} leaves 0…${W} × 0…${H}`);
  // I3: time order, strictly increasing x, the gaps.
  if (g.dots.map((d) => d.id).join() !== g.ids.join()) bad.push(`I3 dots out of time order: ${g.dots.map((d) => d.id)}`);
  for (let i = 1; i < n; i++) {
    const gap = g.dots[i].cx - g.dots[i - 1].cx;
    const kr = (d) => (d.K ?? 1) * d.r;
    const need = !g.compressed || i === n - 1 ? 26 - 0.5 : 2 * Math.max(kr(g.dots[i]), kr(g.dots[i - 1])) + 1 - E;
    if (!(gap >= need)) bad.push(`I3 gap ${gap.toFixed(2)} < ${need.toFixed(2)} between dots ${i - 1} and ${i} (${g.compressed ? 'compressed' : 'fit'})`);
  }
  // I4: lines cross no text and pass no dot other than their own two ends.
  // ТЗ v5 A.7: with several series a line keeps clear of its own series' dots; another series' dot it may pass only
  // under it (every line drawn before every point).
  if (g.multi && !g.linesFirst) bad.push('I4 a line is drawn over a point');
  g.lines.forEach((line, li) => {
    const own = g.multi ? g.dots.filter((d) => d.series === g.lineInfo?.[li]?.series) : g.dots;
    for (let k = 1; k < line.length; k++) {
      const [a, b] = [line[k - 1], line[k]];
      for (const t of textBoxes) if (crosses(a, b, t)) bad.push(`I4 segment ${a}→${b} crosses ${t.kind}`);
      for (const d of own) {
        if ((d.cx === a[0] && d.cy === a[1]) || (d.cx === b[0] && d.cy === b[1])) continue;
        const dist = segDist(a, b, [d.cx, d.cy]);
        if (dist < (d.K ?? 1) * d.r + 1 - E) bad.push(`I4 segment ${a}→${b} passes ${dist.toFixed(2)} from dot ${d.id} (r ${d.r})`);
      }
    }
  });
  // I5: rings inside the plot; the scale and the lane label in the gutter.
  for (const d of g.dots) if (d.cx - 12 < 4 - E || d.cx + 12 > gridR - 4 + E) bad.push(`I5 dot ${d.id} ring ${d.cx - 12}…${d.cx + 12} leaves 4…${gridR - 4}`);
  if (Math.abs(gridR - (W - 56)) > E) bad.push(`I5 grid ends at ${gridR}, not W − 56`);
  for (const t of g.texts.filter((x) => x.kind === 'tick' || x.kind === 'lane')) {
    if (t.x0 < gridR + 8 - 0.5 || t.x1 > W + 0.5) bad.push(`I5 ${t.kind} "${t.label}" ${fmt(t)} is not inside the gutter ${gridR + 8}…${W}`);
  }
  // I6: the callout ("Latest") in the top row, ending at the latest ring; the leader from y 20 to above the ring.
  const callouts = g.texts.filter((t) => t.kind === 'callout');
  if (g.multi) bad.push(...multiViolations(g, opts, callouts));
  else if (callouts.length !== 1) bad.push(`I6 ${callouts.length} callouts`);
  else {
    const c = callouts[0];
    // ТЗ v5 G 8: the label says "Latest" only (the result is said once, in the preview over the chart).
    if (c.label !== 'Latest') bad.push(`I6 the callout says "${c.label}", not "Latest"`);
    if (c.y1 > 20 + E) bad.push(`I6 callout bottom ${c.y1} > 20`);
    // Right-aligned to the latest ring's right edge, unless that would push its start (7px a character) past 0.
    const end = Math.max(latest.cx + 12, 7 * c.label.length);
    if (Math.abs(c.x1 - end) > 1.5) bad.push(`I6 callout ends at ${c.x1}, not at ${end}`);
    if (c.x1 > gridR - 4 + E) bad.push(`I6 callout ends at ${c.x1}, in the gutter (${gridR})`);
  }
  if (g.multi) { /* M1 */ } else if (!g.leader) bad.push('I6 no leader');
  else {
    const L = g.leader;
    if (Math.abs(L.x - latest.cx) > 1 || L.x2 !== L.x) bad.push(`I6 leader x ${L.x} vs latest cx ${latest.cx}`);
    if (L.y1 !== 20 || L.y2 > latest.cy - 15 + E || L.y2 - L.y1 < 5 - E) bad.push(`I6 leader y ${L.y1}…${L.y2}, latest cy ${latest.cy}`);
    const seg = { x0: L.x, x1: L.x, y0: L.y1, y1: L.y2 };
    for (const b of [...dotBoxes.slice(0, -1), ...textBoxes]) {
      if (seg.x0 >= b.x0 && seg.x0 <= b.x1 && seg.y0 < b.y1 && b.y0 < seg.y1) bad.push(`I6 leader crosses ${b.kind} ${fmt(b)}`);
    }
    for (const line of g.lines) for (let k = 1; k < line.length; k++) if (crosses(line[k - 1], line[k], { x0: L.x - 0.5, x1: L.x + 0.5, y0: L.y1, y1: L.y2 })) bad.push('I6 a line crosses the leader');
  }
  // I7: the axis labels 12px apart; the first and the latest both labelled when they show different moments.
  const xs = g.texts.filter((t) => t.kind === 'x').sort((a, b) => a.x0 - b.x0);
  for (let k = 1; k < xs.length; k++) if (xs[k].x0 - xs[k - 1].x1 < 12 - 0.5) bad.push(`I7 axis labels ${xs[k - 1].label} and ${xs[k].label} are ${(xs[k].x0 - xs[k - 1].x1).toFixed(1)} apart`);
  if (g.distinctEnds && !(xs.some((t) => t.anchor === 'start') && xs.some((t) => t.anchor === 'end'))) bad.push(`I7 first or last axis label missing: ${xs.map((t) => t.label)}`);
  // I8: lines stay above the lane; lane dots in its middle; 14px between an active ranked dot and the lane; the
  // two-line lane label inside the band, with air above and below (build "harmony", H7).
  for (const line of g.lines) for (const [, y] of line) if (y >= laneTop) bad.push(`I8 a line vertex at y ${y} reaches the lane (${laneTop})`);
  for (const d of g.dots) {
    if (d.cy >= laneTop) { if (Math.abs(d.cy - (laneTop + g.laneH / 2)) > 0.5) bad.push(`I8 lane dot ${d.id} at y ${d.cy}`); } else if (d.cy + 9 + 14 > laneTop + 0.5) bad.push(`I8 dot ${d.id} at y ${d.cy} is within 14px of the lane`);
  }
  for (const t of g.texts.filter((x) => x.kind === 'lane')) {
    // getBBox() holds the font's whole ascent and descent: the glyphs ("Not", "ranked") keep 4–5px of air.
    if (t.y0 < laneTop + 0.5 - E || t.y1 > laneTop + g.laneH - 1 + E) bad.push(`I8 lane label ${fmt(t)} is not inside the lane ${laneTop}…${laneTop + g.laneH}`);
  }
  // Review H1/F1 (D1): no marker under 9px across at rest (a hollow one with its stroke), none negative or not finite;
  // a chart that draws only the latest answers says how many of how many, and they are the latest of those given.
  for (const d of g.dots) {
    const across = 2 * (d.r + (d.not ? (d.sw ?? g.sw) / 2 : 0));
    if (!(Number.isFinite(d.r) && d.r > 0 && across >= 9 - E)) bad.push(`D1 marker ${d.id} is ${Number.isFinite(across) ? across.toFixed(2) : across}px across (r ${d.r})`);
  }
  if (g.capped && (g.capped.total !== g.capped.given || g.capped.shown !== n || n >= g.capped.total)) bad.push(`D1 capped ${JSON.stringify(g.capped)} with ${n} dots`);
  bad.push(...guideViolations(g, { dotBoxes, ring, textBoxes }));
  return bad;
}

// ТЗ v5 A.7, several series:
//   M1 no "Latest" label, no dotted leader, no latest ring;
//   M2 each series one shape, the one of the table (opts.shapes); shapes (up to five series) and dashes of the series
//      pairwise different; ТЗ v6 §2: each series one colour (a named shape's fill, a hollow one's stroke), pairwise
//      different, never the accent; its line in that same colour; no line in the accent;
//   M3 each series' lines join exactly its runs of answers with a place (split at its answers in the lane);
//   M5 each shape's real box (getBBox) inside ±K·r of its centre, at rest and at its hover size (the hover size is the
//      one the boxes above count);
//   M6 (review M2) two assistants' markers 2px apart at rest; M7 (review F11) each focus ring 1px clear of its shape.
// And for every chart, D1 (review H1/F1): no marker under 9px across; a capped chart draws the latest answers it says.
function multiViolations(g, opts, callouts) {
  const bad = [];
  if (callouts.length || g.leader || g.latestPts) bad.push(`M1 ${callouts.length} callouts, ${g.leader ? 1 : 0} leaders, ${g.latestPts} latest rings`);
  const keys = [...new Set(g.dots.map((d) => d.series))];
  const shapeOf = {};
  for (const d of g.dots) {
    if (shapeOf[d.series] && shapeOf[d.series] !== d.shape) bad.push(`M2 series ${d.series} has shapes ${shapeOf[d.series]} and ${d.shape}`);
    shapeOf[d.series] = d.shape;
    if (opts.shapes && opts.shapes[d.series] !== d.shape) bad.push(`M2 series ${d.series} is ${d.shape}, not ${opts.shapes[d.series]}`);
  }
  const shapes = keys.map((k) => shapeOf[k]);
  // Review v6 F2/F6: six shapes, no two alike (the sixth is a plus), so up to six series never share one.
  if (keys.length <= 6 && new Set(shapes).size !== shapes.length) bad.push(`M2 two series share a shape: ${shapes}`);
  const colourOf = {};
  for (const d of g.dots) {
    const c = d.not ? d.stroke : d.fill;
    if (c === g.accent) bad.push(`M2 a mark of series ${d.series} in the accent`);
    if (colourOf[d.series] && colourOf[d.series] !== c) bad.push(`M2 series ${d.series} has colours ${colourOf[d.series]} and ${c}`);
    colourOf[d.series] = c;
  }
  const colours = Object.values(colourOf);
  if (new Set(colours).size !== colours.length) bad.push(`M2 two series share a colour: ${colours}`);
  const dashOf = {};
  for (const l of g.lineInfo) {
    if (dashOf[l.series] !== undefined && dashOf[l.series] !== l.dash) bad.push(`M2 series ${l.series} has two dashes`);
    dashOf[l.series] = l.dash;
    if (l.stroke === g.accent) bad.push(`M2 a line of series ${l.series} in the accent`);
    if (colourOf[l.series] && l.stroke !== colourOf[l.series]) bad.push(`M2 the line of series ${l.series} is ${l.stroke}, its marks ${colourOf[l.series]}`);
  }
  const dashes = Object.values(dashOf);
  if (new Set(dashes).size !== dashes.length) bad.push(`M2 two series share a dash: ${dashes}`);
  for (const k of keys) {
    const want = [];
    let run = [];
    for (const d of g.dots.filter((x) => x.series === k)) {
      if (d.cy < g.laneTop) run.push(`${d.cx},${d.cy}`);
      else { if (run.length > 1) want.push(run.join(' ')); run = []; }
    }
    if (run.length > 1) want.push(run.join(' '));
    const have = g.lines.filter((_, li) => g.lineInfo[li].series === k).map((line) => line.map((p) => p.join(',')).join(' '));
    if (have.join('|') !== want.join('|')) bad.push(`M3 series ${k}: lines ${have.length} ≠ runs ${want.length}`);
  }
  // M6 (review M2): markers of two assistants keep 2px of paper between them at rest, even for answers in the same
  // minute at the same place.
  const rest = (d) => d.K * d.r + (d.not ? d.sw / 2 : 0);
  for (let a = 0; a < g.dots.length; a++) {
    for (let b = a + 1; b < g.dots.length; b++) {
      const p = g.dots[a], q = g.dots[b];
      if (p.series === q.series) continue;
      const sep = Math.max(Math.abs(p.cx - q.cx), Math.abs(p.cy - q.cy)) - rest(p) - rest(q);
      if (sep < 2 - E) bad.push(`M6 ${p.shape} ${p.id} and ${q.shape} ${q.id} (two assistants) ${sep.toFixed(2)}px apart`);
    }
  }
  for (const d of g.dots) {
    // M7 (review F11): the focus ring (2px stroke) clears its own shape at its hover size by 1px.
    const own = d.K * (d.not ? d.rHoverNot : d.rHover) + (d.not ? d.sw / 2 : 0);
    if (d.ringR - 1 < own + 1 - E) bad.push(`M7 ${d.shape} ${d.id}: ring ${d.ringR} cuts its shape (${own.toFixed(2)})`);
    const fits = (b, r) => b && b.x0 >= d.cx - d.K * r - E && b.x1 <= d.cx + d.K * r + E && b.y0 >= d.cy - d.K * r - E && b.y1 <= d.cy + d.K * r + E;
    if (!fits(d.box, d.r)) bad.push(`M5 ${d.shape} ${d.id} ${fmt(d.box)} leaves ±${(d.K * d.r).toFixed(2)} of ${d.cx},${d.cy}`);
    const hover = d.not ? d.rHoverNot : d.rHover;
    if (Math.abs(d.hoverR - hover) > E) bad.push(`M5 ${d.shape} ${d.id} hover r ${d.hoverR}, the checks count ${hover}`);
    if (!fits(d.hoverBox, d.hoverR)) bad.push(`M5 ${d.shape} ${d.id} hover box ${fmt(d.hoverBox)} too large`);
  }
  return bad;
}

// ТЗ v4 2.7: the note on the chart.
//   G1 exactly one of: the note on the chart (1 text, 1 leader, its target an existing dot) or the line under it;
//   G2 its text box inside the plot: x 4…gridR − 4, y 22…laneTop − 4;
//   G3 4px of air from the text to every dot (at hover size), the latest ring, the "Latest" label, the axis and
//      scale labels and the lane label (stronger than I1);
//   G4 no segment of the line crosses the text box grown by 2;
//   G5 the leader is 12…120 long, ends R + 3 (±1) from its dot's centre (R 12 for the latest, else the dot's ring),
//      starts outside the real text box and at most 24px from it;
//   G6 the leader crosses no other dot, no text, no segment of the line and not the dotted "Latest" leader, and goes
//      into the "Not ranked" lane only to a dot in it;
//   G7 (review V3) on the usual scale (three grid lines: 1st, 5th, 10th) the text keeps 4px clear of every grid line
//      whenever a band between two of them could hold it so (text height + 12): it never sits on a line and reads as
//      that place's label. (A longer scale only prefers it: chartLayout.)
//   G8 the note points at the latest answer or one of the three before it (several series: the twelve latest).
function guideViolations(g, { dotBoxes, ring, textBoxes }) {
  const bad = [];
  const guides = textBoxes.filter((t) => t.kind.startsWith('guide'));
  if (g.fallback) {
    if (guides.length || g.guideLeader || g.guideLayers) bad.push('G1 the note is both on the chart and under it');
    return bad;
  }
  if (guides.length !== 1 || !g.guideLeader || g.guideLayers !== 1) {
    bad.push(`G1 ${guides.length} note texts, ${g.guideLeader ? 1 : 0} leaders, ${g.guideLayers} layers, no line under the chart`);
    return bad;
  }
  const t = guides[0];
  const ti = g.dots.findIndex((d) => d.id === g.guideTarget);
  if (ti < 0) { bad.push(`G1 the note points at ${g.guideTarget}, not a dot`); return bad; }
  const target = g.dots[ti];
  // G8: the target is the latest or one of the three before it; with several series one of the twelve latest (ТЗ v5).
  if (ti < g.dots.length - (g.multi ? 12 : 4)) bad.push(`G8 the note points at answer ${ti + 1} of ${g.dots.length}, too far back`);
  if (t.x0 < 4 - E || t.x1 > g.gridR - 4 + E || t.y0 < 22 - E || t.y1 > g.laneTop - 4 + E) bad.push(`G2 note ${fmt(t)} leaves the plot 4…${g.gridR - 4} × 22…${g.laneTop - 4}`);
  const air = { x0: t.x0 - 4, x1: t.x1 + 4, y0: t.y0 - 4, y1: t.y1 + 4 };
  for (const b of [...dotBoxes, ...(ring ? [ring] : []), ...textBoxes.filter((x) => x !== t)]) if (overlap(air, b)) bad.push(`G3 note ${fmt(t)} within 4px of ${b.kind} ${fmt(b)}`);
  const grown = { x0: t.x0 - 2, x1: t.x1 + 2, y0: t.y0 - 2, y1: t.y1 + 2 };
  const segs = g.lines.flatMap((line) => line.slice(1).map((b, k) => [line[k], b]));
  for (const [a, b] of segs) if (crosses(a, b, grown)) bad.push(`G4 segment ${a}→${b} crosses the note ${fmt(t)}`);
  const L = g.guideLeader;
  const A = [L.x1, L.y1], B = [L.x2, L.y2];
  const len = Math.hypot(L.x2 - L.x1, L.y2 - L.y1);
  if (!(len >= 12 - E && len <= 120 + E)) bad.push(`G5 leader ${len.toFixed(1)} long`);
  const R = ti === g.dots.length - 1 && !g.multi ? 12 : target.ringR;
  const end = Math.hypot(L.x2 - target.cx, L.y2 - target.cy);
  if (Math.abs(end - (R + 3)) > 1) bad.push(`G5 leader ends ${end.toFixed(1)} from dot ${target.id} (want ${R + 3} ± 1)`);
  const inside = L.x1 > t.x0 + E && L.x1 < t.x1 - E && L.y1 > t.y0 + E && L.y1 < t.y1 - E;
  const away = Math.hypot(Math.max(t.x0 - L.x1, 0, L.x1 - t.x1), Math.max(t.y0 - L.y1, 0, L.y1 - t.y1));
  if (inside) bad.push(`G5 leader starts inside the note ${fmt(t)}`);
  if (away > 24 + E) bad.push(`G5 leader starts ${away.toFixed(1)} from the note`);
  for (const b of [...dotBoxes.filter((d) => d.i !== ti), ...(ti === g.dots.length - 1 || !ring ? [] : [ring]), ...textBoxes.filter((x) => x !== t)]) {
    if (crosses(A, B, b)) bad.push(`G6 the note's leader crosses ${b.kind} ${fmt(b)}`);
  }
  for (const [a, b] of segs) if (segsMeet(A, B, a, b)) bad.push(`G6 the note's leader crosses segment ${a}→${b}`);
  if (g.leader && segsMeet(A, B, [g.leader.x, g.leader.y1], [g.leader.x2, g.leader.y2])) bad.push('G6 the note\'s leader crosses the dotted "Latest" leader');
  if (target.cy < g.laneTop && Math.max(L.y1, L.y2) > g.laneTop + E) bad.push(`G6 the leader enters the lane for a dot above it`);
  const ys = [...(g.grids || [])].sort((a, b) => a - b);
  if (ys.length <= 3 && ys.slice(1).some((y, k) => y - ys[k] >= t.y1 - t.y0 + 12)) {
    for (const y of ys) if (y > t.y0 - 4 + E && y < t.y1 + 4 - E) bad.push(`G7 note ${fmt(t)} within 4px of the grid line at y ${y}`);
  }
  return bad;
}
// Do two segments cross or touch?
function segsMeet(a, b, c, d) {
  const cross = (o, p, q) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]);
  const d1 = cross(c, d, a), d2 = cross(c, d, b), d3 = cross(a, b, c), d4 = cross(a, b, d);
  if (((d1 > E && d2 < -E) || (d1 < -E && d2 > E)) && ((d3 > E && d4 < -E) || (d3 < -E && d4 > E))) return true;
  return segDist(c, d, a) < 0.5 || segDist(c, d, b) < 0.5 || segDist(a, b, c) < 0.5 || segDist(a, b, d) < 0.5;
}

// ТЗ v3 Г.1: the popup's strip. `L` is stripLayout(points, { width, narrow }) with each coord's point reduced to its
// id; `ids` the points' ids in time order; `width` the box width asked for. Returns every broken rule as a string:
//   S1 W = clamp(width, 200, 900), H 56 (48 narrow); S2 time order, x strictly increasing, at least the layout's gap
//   apart (14 when everything fits), the latest the rightmost (at W − 10 when the answers span time); S3 every dot
//   and the open answer's ring (r 8 and its 1.5 stroke) inside 0…W, whichever answer is open; S4 dots never
//   overlap, the open one included (while the gap allows r ≥ 2.5; below that r is 2.5); S5 places top to bottom,
//   1st at y 8, answers without a place on the lane at H − 8, lines only between answers with a place.
export function stripViolations(L, ids, width, narrow) {
  const bad = [];
  const E = 0.01;
  const W = Math.round(Math.min(Math.max(width, 200), 900));
  if (L.W !== W) bad.push(`S1 W ${L.W}, expected ${W}`);
  if (L.H !== (narrow ? 48 : 56)) bad.push(`S1 H ${L.H}`);
  const c = L.coords;
  if (c.map((d) => d.id).join() !== ids.join()) bad.push('S2 out of time order');
  for (let i = 1; i < c.length; i++) {
    const gap = c[i].cx - c[i - 1].cx;
    if (!(gap >= Math.min(L.gap, 14) - E)) bad.push(`S2 gap ${gap.toFixed(2)} < ${L.gap.toFixed(2)} between ${i - 1} and ${i}`);
  }
  if (c.length && Math.max(...c.map((d) => d.cx)) !== c.at(-1).cx) bad.push('S2 the latest is not the rightmost');
  if (L.mode === 'fit' && L.gap !== 14) bad.push(`S2 fit gap ${L.gap}`);
  const outer = Math.max(L.current.ringR, L.current.r) + 0.75;
  for (const d of c) {
    if (d.cx - outer < -E || d.cx + outer > L.W + E) bad.push(`S3 dot ${d.id} at ${d.cx} (ring ${outer}) leaves 0…${L.W}`);
    if (!Number.isFinite(d.cx) || !Number.isFinite(d.cy)) bad.push(`S3 dot ${d.id} not finite`);
  }
  if (L.r < 2.5) bad.push(`S4 r ${L.r} < 2.5`);
  if ((L.gap - 1) / 2 >= 2.5) {
    for (let i = 1; i < c.length; i++) {
      const gap = c[i].cx - c[i - 1].cx;
      // the worst case: one of the two is the open answer (larger dot); hollow dots carry a 1.5 stroke
      const need = L.current.r + L.r + (L.mode === 'fit' ? 1.5 : 0);
      if (gap < need - E) bad.push(`S4 dots ${i - 1} and ${i} overlap: ${gap.toFixed(2)} < ${need}`);
    }
  } else if (L.r !== 2.5) bad.push(`S4 dense strip with r ${L.r}`);
  for (const d of c) {
    if (d.ranked && !(d.cy >= 8 - E && d.cy <= L.H - 22 + E)) bad.push(`S5 ranked dot ${d.id} at y ${d.cy}`);
    if (!d.ranked && d.cy !== L.H - 8) bad.push(`S5 lane dot ${d.id} at y ${d.cy}`);
  }
  for (const run of L.runs) {
    if (run.length < 2) bad.push('S5 a run of one');
    for (const k of run) if (!c[k].ranked) bad.push(`S5 a line through an answer without a place (${c[k].id})`);
    for (let j = 1; j < run.length; j++) if (run[j] !== run[j - 1] + 1) bad.push('S5 a line skips an answer');
  }
  return bad;
}
