// ТЗ v4 2: the note on the chart ("Click a dot to see which / businesses were named." since ТЗ v5 G 7: no name and no
// bold line, the finding says the business wasn't named; or "Click a dot to see the full answer / and who else was
// named."), in the plot where nothing else is, with a thin solid leader to a dot. It
// replaces the "Click any dot to read the answer" line over the chart. Checked here in the real page: the spec's
// series (n ≤ 30) carry it on the chart at every width (W 343, 556, 760) and hold I1–I8 and G1–G7; a press on its text
// does nothing, a press on the dot under its leader opens that answer; a screen reader hears it once, when it enters
// the chart; a resize lays it out again; where there is no room it is a line under the chart instead.
// Seed: company 2 → "The Ned" (12), "Dog-friendly" (1), question 1, llm 1. Dates in Europe/Moscow.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, TEST_TIMEOUT } from './fixture.js';
import { apiCalls, readDialog, signIn } from './ui.js';
import { measureChart, chartViolations, SPEC_SERIES, pt } from './chart-geometry.js';

const POINTS_RE = /\/api\/v2\/analytics_data\.json\?/;
const ANSWER_RE = /\/api\/v2\/analytics_data\/\d+\.json$/;
const ZONE = 'Europe/Moscow';
const DESK = { width: 1280, height: 900 };
const WIDE = { width: 800, height: 900 }; // the columns stacked: the chart box is the widest (W 760)
const PHONE = { width: 375, height: 812, mobile: true };
const S22 = SPEC_SERIES['22.jpg'], S23 = SPEC_SERIES['23.jpg'];
// Places 1 and 10 by turns: lines across the whole plot, no room for the note.
const ZIGZAG = Array.from({ length: 6 }, (_, i) => pt(9701 + i, new Date(Date.UTC(2026, 9, 1 + i, 9)).toISOString(), i % 2 ? 1 : 10, 1));

async function chartPage(fresh, t, points, viewport = DESK) {
  const ctx = await fresh(t, { viewport });
  await ctx.page.setTimezone(ZONE);
  await signIn(ctx, 2);
  await ctx.page.route(POINTS_RE, () => ({ status: 200, body: points }));
  await ctx.page.route(ANSWER_RE, (req) => {
    const id = Number(req.url.match(/analytics_data\/(\d+)\.json$/)[1]);
    return { status: 200, body: { id, created_at: '2026-10-20T12:57:00Z', mentions: [], question: { id: 1, offering_id: 1, text: 'Q' }, response_text: 'A' } };
  });
  await ctx.page.goto(`${ctx.mock.base}/admin/analytics?place=12`);
  await ctx.page.waitFor(() => document.querySelector('svg.chart g.pt'), { message: 'chart drawn' });
  ctx.page.requests.length = 0;
  return ctx;
}
const measure = (page, points) => page.evaluate(measureChart, 'svg.chart', points);
const readGuide = (page) => page.evaluate(() => {
  const svg = document.querySelector('svg.chart');
  const g = svg.querySelector('g.guide');
  const sr = document.querySelector('#chart-guide-sr');
  const fb = document.querySelector('.chart-guide-fallback');
  return {
    lines: g ? [...g.querySelectorAll('tspan')].map((s) => s.textContent) : null,
    bold: g ? [...g.querySelectorAll('tspan')].map((s) => getComputedStyle(s).fontWeight) : null,
    anchor: g?.querySelector('text').getAttribute('text-anchor') ?? null,
    target: g?.dataset.target ?? null,
    hidden: g?.getAttribute('aria-hidden') ?? null,
    pe: g ? getComputedStyle(g).pointerEvents : null,
    leader: g ? (() => { const l = g.querySelector('line.guide-leader'); const cs = getComputedStyle(l); return { dash: cs.strokeDasharray, width: cs.strokeWidth }; })() : null,
    layers: [...svg.children].map((el) => el.getAttribute('class')),
    describedBy: svg.getAttribute('aria-describedby'),
    sr: sr ? { text: sr.textContent, hidden: sr.hidden } : null,
    fallback: fb?.textContent ?? null,
    W: Number(svg.getAttribute('viewBox').split(' ')[2]),
  };
});
const answerCalls = (page) => apiCalls(page, 'GET', /^\/analytics_data\/\d+\.json$/).map((c) => c.path);

e2eSuite('e2e: the note on the chart (ТЗ v4 2)', (fresh) => {
  // 2.8: every spec series with n ≤ 30, at the three widths a chart gets, has the note on the chart, in harmony.
  // The fuzz test draws the same series in boxes of exactly W 556, 760 and 343; here they are the real columns.
  // 55-32: at 1280 the left menu "Insights" stands beside the page (The Ned has suggestions), so the chart is 484 wide.
  for (const [name, viewport, W] of [['1280', DESK, 484], ['800', WIDE, 760], ['375', PHONE, 343]]) {
    test(`2.8 at ${name}px (W ${W}): the spec's series up to 30 answers carry the note on the chart; I1–I8 and G1–G7 hold`, { timeout: 120000 }, async (t) => {
      for (const [label, points] of Object.entries(SPEC_SERIES)) {
        if (points.length > 30) continue;
        const { page } = await chartPage(fresh, t, points, viewport);
        const g = await measure(page, points);
        assert.equal(g.W, W, `${label}: W`);
        assert.deepEqual(chartViolations(g), [], label);
        const r = await readGuide(page);
        assert.equal(r.fallback, null, `${label}: no line under the chart`);
        assert.ok(r.lines?.length >= 2, `${label}: the note is on the chart`);
        await page.close();
      }
    });
  }

  test('acceptance 3 / ТЗ v5 G 7: 22.jpg (not named in any answer) — "Click a dot to see which / businesses were named.", no name, nothing bold, right-aligned, a solid leader to the latest ring', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await chartPage(fresh, t, S22);
    const r = await readGuide(page);
    assert.deepEqual(r.lines, ['Click a dot to see which', 'businesses were named.']);
    assert.deepEqual(r.bold, ['400', '400']);
    assert.equal(await page.evaluate(() => document.querySelectorAll('svg.chart .guide-lead').length), 0);
    assert.equal(r.anchor, 'end', 'leaning towards its dot');
    assert.equal(r.target, '9965', 'the latest answer');
    assert.equal(r.leader.dash, 'none', 'solid: only the "Latest" leader is dotted');
    assert.equal(r.leader.width, '1px');
    assert.deepEqual([r.hidden, r.pe], ['true', 'none']);
    const L = r.layers;
    assert.ok(L.indexOf('lines') < L.indexOf('guide') && L.indexOf('guide') < L.indexOf('hits'), `over the lines, under the tap targets: ${L}`);
    const g = await measure(page, S22);
    const box = g.texts.find((x) => x.kind === 'guide');
    assert.ok(box.y1 <= g.laneTop - 4, 'over the lane, in the empty plot');
    assert.deepEqual(chartViolations(g), []);
    assertNoJsErrors(page);
  });

  test('acceptance 3: 23.jpg (named 1st–3rd) — "Click a dot to see the full answer / and who else was named."; on a phone "Tap"', { timeout: TEST_TIMEOUT }, async (t) => {
    let { page } = await chartPage(fresh, t, S23);
    let r = await readGuide(page);
    assert.deepEqual(r.lines, ['Click a dot to see the full answer', 'and who else was named.']);
    assert.ok(S23.slice(-4).some((p) => String(p.id) === r.target), 'one of the last four answers');
    assert.deepEqual(chartViolations(await measure(page, S23)), []);
    await page.close();
    ({ page } = await chartPage(fresh, t, S23, PHONE));
    r = await readGuide(page);
    assert.deepEqual(r.lines, ['Tap a dot to see the full answer', 'and who else was named.']);
    assert.deepEqual(chartViolations(await measure(page, S23)), []);
    assertNoJsErrors(page);
  });

  test('a press on the note does nothing and sends nothing; a press on the dot under its leader opens that answer', { timeout: TEST_TIMEOUT }, async (t) => {
    for (const points of [S22, S23]) {
      const { page } = await chartPage(fresh, t, points);
      const at = await page.evaluate(() => {
        const text = document.querySelector('svg.chart g.guide text');
        text.scrollIntoView({ block: 'center' });
        const r = text.getBoundingClientRect();
        const x = r.left + r.width / 2, y = r.top + r.height / 2;
        const under = document.elementFromPoint(x, y);
        return { x, y, under: under?.getAttribute('class') ?? under?.tagName };
      });
      assert.equal(at.under, 'chart series-1', `nothing but the svg under the note's middle (${at.under})`);
      await page.clickAt(at.x, at.y);
      await new Promise((res) => setTimeout(res, 300));
      assert.equal(await page.evaluate(() => !!document.querySelector('dialog.answer-dialog')), false, 'no popup');
      assert.deepEqual(page.requests.filter((q) => /\/api\//.test(q.url)).map((q) => q.url), [], 'no request');
      const target = (await readGuide(page)).target;
      const dot = await page.evaluate((id) => {
        const d = document.querySelector(`svg.chart g.pt[data-id="${id}"] .dot`).getBoundingClientRect();
        return { x: d.left + d.width / 2, y: d.top + d.height / 2 };
      }, target);
      await page.clickAt(dot.x, dot.y);
      await readDialog(page);
      assert.deepEqual(answerCalls(page), [`/analytics_data/${target}.json`], 'exactly the answer the leader points at');
      assertNoJsErrors(page);
      await page.close();
    }
  });

  test('2.6: the note is aria-hidden; screen readers get it once, as the chart\'s description from the hidden #chart-guide-sr', { timeout: TEST_TIMEOUT }, async (t) => {
    for (const [points, words] of [[S22, 'Open an answer to see which businesses were named.'], [S23, 'Open an answer to read it in full and see who else was named.']]) {
      const { page } = await chartPage(fresh, t, points);
      const r = await readGuide(page);
      assert.equal(r.describedBy, 'chart-standfirst chart-guide-sr');
      assert.deepEqual(r.sr, { text: words, hidden: true });
      const { nodes } = await page.send('Accessibility.getFullAXTree');
      const said = (node) => [node.name?.value, node.description?.value].filter(Boolean).join(' | ');
      const live = nodes.filter((node) => !node.ignored);
      const withWords = live.filter((node) => said(node).includes(words));
      assert.equal(withWords.length, 1, `the words once in the accessibility tree: ${withWords.map(said)}`);
      assert.equal(withWords[0].role?.value, 'group', 'as the chart\'s description');
      assert.equal(withWords[0].description?.value.split(words).length, 2, 'once in it');
      assert.deepEqual(live.filter((node) => /a dot to see|Click a dot|Tap a dot/.test(said(node))).map(said), [], 'the drawn note is not read');
      assert.ok(r.lines.length && !r.lines.join(' ').includes('Open an answer'));
      await page.close();
    }
  });

  test('a resize lays the note out again: 1280 → 375 → 1280 keeps it on the chart, I1–I8 and G1–G7', { timeout: 90000 }, async (t) => {
    const { page } = await chartPage(fresh, t, S23);
    const W0 = (await readGuide(page)).W;
    const step = async (vp, W) => {
      await page.setViewport(vp.width, vp.height, !!vp.mobile);
      await page.waitFor((w) => Number(document.querySelector('svg.chart')?.getAttribute('viewBox').split(' ')[2]) === w, { message: `W ${W}` }, W);
      // The verb follows the pointer, read when the chart is drawn (the emulated touch screen switches after the
      // resize has redrawn it, so either verb may show here; Click/Tap themselves are checked above).
      await page.waitFor(() => /^(Click|Tap) a dot/.test(document.querySelector('svg.chart g.guide tspan')?.textContent ?? ''), { message: `note at W ${W}` });
      const g = await measure(page, S23);
      assert.deepEqual(chartViolations(g), [], `W ${W}`);
      const r = await readGuide(page);
      assert.equal(r.describedBy, 'chart-standfirst chart-guide-sr');
      assert.equal(await page.evaluate(() => document.querySelectorAll('#chart-guide-sr').length), 1, 'one sr note');
    };
    await step(DESK, W0);
    await step(PHONE, 343);
    await step(DESK, W0);
    assert.deepEqual(page.requests.filter((q) => /analytics_data/.test(q.url)).map((q) => q.url), [], 'a redraw fetches nothing');
    assertNoJsErrors(page);
  });

  test('no room in the plot (places 1 and 10 by turns): the same words as one line under the chart, read as is', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await chartPage(fresh, t, ZIGZAG);
    const r = await readGuide(page);
    assert.equal(r.lines, null, 'no note on the chart');
    assert.equal(r.fallback, 'Click a dot to see the full answer and who else was named.');
    assert.equal(r.describedBy, 'chart-standfirst', 'nothing hidden to describe it');
    assert.equal(r.sr, null);
    const order = await page.evaluate(() => [...document.querySelector('.chart-area').children].filter((e) => !e.hidden).map((e) => e.id || e.getAttribute('class')).slice(-3));
    assert.deepEqual(order, ['chart series-1', 'chart-guide-fallback', 'chart-source'], 'under the svg, over the zone line');
    const g = await measure(page, ZIGZAG);
    assert.equal(g.fallback, true);
    assert.deepEqual(chartViolations(g), []);
    assertNoJsErrors(page);
  });

  // ТЗ v5 G 7: the note no longer has the name, so a long one changes nothing; one answer on a phone (its dotted leader
  // halves the plot) still finds room, on up to four lines of the same words.
  test('ТЗ v5 G 7: the name does not change the note; one answer at W 343 says "the dot" on the chart, the same words on up to four lines', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await chartPage(fresh, t, S22, PHONE);
    const r = await page.evaluate(`(async () => {
      const { chartLayout } = await import('/admin/app.js');
      const s22 = ${JSON.stringify(S22)};
      const one = ${JSON.stringify(SPEC_SERIES['one answer, not named'])};
      const lay = (pts, o) => JSON.stringify(chartLayout(pts, o));
      return {
        same: lay(s22, { width: 343, narrow: true, touch: true }) === lay(s22, { width: 343, narrow: true, touch: true, name: 'The Grand Mercure Wembley Park Riverside Hotel' }),
        phone: chartLayout(s22, { width: 343, narrow: true, touch: true }).guide.lines,
        one: chartLayout(one, { width: 343, narrow: true, touch: true }).guide?.lines ?? null,
        oneDesk: chartLayout(one, { width: 556 }).guide?.lines ?? null,
      };
    })()`);
    assert.equal(r.same, true, 'the same layout whatever the name');
    assert.deepEqual(r.phone.map((l) => l.text), ['Tap a dot to see which', 'businesses were named.']);
    assert.ok(r.one && r.one.length >= 2 && r.one.length <= 4, `one answer at 343: on the chart (${r.one?.length} lines)`);
    assert.equal(r.one.map((l) => l.text).join(' '), 'Tap the dot to see which businesses were named.');
    assert.equal(r.oneDesk.map((l) => l.text).join(' '), 'Click the dot to see which businesses were named.');
    for (const l of [...r.phone, ...r.one, ...r.oneDesk]) assert.equal(l.strong, false, 'nothing bold');
    assertNoJsErrors(page);
  });

  // ---------------------------------------------------------------- review fixes (22 Oct 2026, G4)

  // V3: the note never sits on a grid line (it read as the 10th / 5th place's label): on the usual scale it is in a
  // band, 4px or more from every line (G7, also in the fuzz).
  test('review V3: 22.jpg and 23.jpg — the note sits between grid lines, never on one (G7), at 1280 and 375', { timeout: TEST_TIMEOUT }, async (t) => {
    for (const viewport of [DESK, PHONE]) {
      for (const points of [S22, S23]) {
        const { page } = await chartPage(fresh, t, points, viewport);
        const g = await measure(page, points);
        assert.deepEqual(chartViolations(g), [], `${viewport.width}: I1–I8, G1–G7`);
        const box = g.texts.find((x) => x.kind === 'guide');
        assert.ok(box, 'on the chart');
        const near = g.grids.filter((y) => y > box.y0 - 4 && y < box.y1 + 4);
        assert.deepEqual(near, [], `${viewport.width}: no grid line within 4px of the note ${JSON.stringify([box.y0, box.y1])} (lines ${g.grids})`);
        await page.close();
      }
    }
  });

  // V4/F2: one answer that didn't name the business, on a phone: its dotted leader halves the plot, and the note used
  // to fall under the chart. Now it is on the chart (on up to four lines).
  test('review V4/F2: one answer, not named (and named without a place) — the note is on the chart at 375, 1280 and 800', { timeout: 90000 }, async (t) => {
    for (const label of ['one answer, not named', 'one answer, named not ranked']) {
      const points = SPEC_SERIES[label];
      for (const viewport of [PHONE, DESK, WIDE]) {
        const { page } = await chartPage(fresh, t, points, viewport);
        const r = await readGuide(page);
        assert.equal(r.fallback, null, `${label} @${viewport.width}: no line under the chart`);
        assert.ok(r.lines?.length >= 2, `${label} @${viewport.width}: on the chart`);
        const words = r.lines.join(' ');
        if (label.includes('not named')) assert.match(words, /^(Click|Tap) the dot to see which businesses were named\.$/);
        else assert.match(words, /^(Click|Tap) the dot to see the full answer and who else was named\.$/);
        assert.equal(r.target, String(points[0].id));
        assert.deepEqual(chartViolations(await measure(page, points)), [], `${label} @${viewport.width}`);
        await page.close();
      }
    }
  });

  // F1: the note's width is estimated by script. ТЗ v5 G 7: the note has no name now, so names in CJK or Cyrillic
  // capitals (passed as before, and ignored) change nothing: the same words, I1–I8 and G1–G7 hold.
  test('review F1 / ТЗ v5 G 7: names in CJK and Cyrillic capitals do not reach the note; the plot holds I1–I8, G1–G7', { timeout: 90000 }, async (t) => {
    const { page } = await chartPage(fresh, t, S22, PHONE);
    const cases = [
      [343, S22, '東京ステーションホテル丸の内南口'], [556, S22.slice(-1), '東京ステーションホテル'], [760, S22.slice(-1), 'ГОСТИНИЦА МЕТРОПОЛЬ МОСКВА'],
      [343, S22.slice(-1), 'ГОСТИНИЦА МЕТРОПОЛЬ'], [556, S23, '東京ステーションホテル丸の内南口'], [343, S22, 'Щука и Жёлудь'], [556, S22, '🍷 Wine Bar 🍷'],
    ];
    const res = await page.evaluate(`(async () => {
      const measure = ${measureChart};
      const { positionChart } = await import('/admin/app.js');
      return ${JSON.stringify(cases)}.map(([W, points, name]) => {
        const box = document.createElement('div');
        box.className = 'chart-area';
        box.style.cssText = 'position:absolute;left:0;top:0;width:' + W + 'px';
        const svg = positionChart(points, () => {}, W, { name });
        svg.id = 'f1-chart';
        box.append(svg);
        document.body.append(box);
        const m = measure('#f1-chart', points);
        const lines = [...svg.querySelectorAll('g.guide tspan')].map((s) => s.textContent);
        box.remove();
        return { m, lines };
      });
    })()`);
    res.forEach(({ m, lines }, i) => {
      const [W, , name] = cases[i];
      assert.deepEqual(chartViolations(m), [], `${name} @W${W}: ${lines.join(' / ')}`);
      assert.ok(!lines.join(' ').includes(name) && !/wasn't named|Your business/.test(lines.join(' ')), `${name} @W${W}: ${lines.join(' / ')}`);
    });
    assertNoJsErrors(page);
  });

  // V9: with many answers the dots get small, but the latest keeps its full size inside its ring (it read as hollow).
  test('review V9: 60 answers on a phone — the latest dot keeps r 7 (hover 9) inside its ring; the others stay apart', { timeout: TEST_TIMEOUT }, async (t) => {
    const points = SPEC_SERIES['60 answers'];
    const { page } = await chartPage(fresh, t, points, PHONE);
    const g = await measure(page, points);
    assert.equal(g.compressed, true);
    const latest = g.dots.at(-1);
    assert.deepEqual([latest.r, latest.rHover, latest.sw], [7, 9, 2], 'the latest at full size');
    // Review H1/F1: the others smaller, never under 10px across on a phone; only the latest 19 of the 60 fit so.
    assert.ok(g.dots[0].r < 7 && g.dots[0].r >= 5, `the others compressed, not under the floor (r ${g.dots[0].r})`);
    assert.deepEqual([g.capped.shown, g.capped.total, g.dots.length], [19, 60, 19]);
    assert.equal(await page.evaluate(() => document.querySelector('.chart-cap').textContent), 'The chart shows the latest 19 of 60 answers.');
    assert.deepEqual(chartViolations(g), [], 'I1–I8 with the latest at its real size');
    assertNoJsErrors(page);
  });
});
