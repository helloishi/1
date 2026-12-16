// Tests from mutation testing (20 Oct 2026). Each one pins behaviour that the rest of the suite let through
// when a deliberate bug was planted in a copy of the frontend; each fails on that bug and passes on the real
// code. The mutant it kills is named in the test title.
// The popup's strip and assistant tabs (ТЗ v3 Г, Д, 21 Oct 2026) are pinned in popup-nav.test.js; each of these
// mutants of a copy of app.js fails there: a detail request on focus on a strip dot (Г acceptance 10), ←/→ without the
// stale-response guard (12), no in-memory cache (11–13, 16, 17), a held key sending requests (14), Alt+← walking
// (14), a tie going to the later answer (16), another assistant's late list drawn over the current tab (Д stale).
// Save as PDF (ТЗ v3 Е) is pinned in popup-pdf.test.js; each of these mutants fails there: the details fetched all at
// once instead of in turn (19), ←/→ walking while a PDF is prepared (20), a cancelled run still printing (20, 21),
// the report left in the page after afterprint (19, 21, 22).
// The note on the chart (ТЗ v4 2) is pinned in chart-guide.test.js and the chart fuzz test: placeGuide without the
// check of the line's segments (box and leader) fails 2.8 there (G4 on the spec's series at every width) and the
// fallback test; without the leader's check alone it fails the fuzz (G6).
// The calendar in the popup (ТЗ v4 3) is pinned in popup-calendar.test.js; each of these mutants fails there: opening
// it fetches the detail of the open day's last answer (mutant a: 0 requests on open), keys in it reaching the popup's
// ←/→ (no stopPropagation and no .answer-cal exclusion), the position not locked while a PDF is prepared.
// Several assistants and the period (ТЗ v5 A/B, 22 Oct 2026) are pinned in compare.test.js, period.test.js,
// analytics.test.js and the chart fuzz test; each of these mutants of a copy of the frontend fails there: series laid
// out each on its own time scale instead of one shared row (near-simultaneous answers overlap: I1/I3, the arrows'
// order), a line in the accent, two series with one shape (M2), a "Latest" label with several series (M1), every
// active assistant loaded on start, a period change sending a request, the period left out of the address, an
// assistant switched on again re-fetched instead of taken from memory, three requests at once on load.
// Copy and search in the popup (ТЗ v5 E) are pinned in popup-copy-search.test.js; each of these mutants fails there:
// the copy links left live while an answer loads (they copy the answer before), Esc in the search field reaching the
// popup (it closes instead of clearing), ←/→ in the field walking the answers.
// The assistant colours (ТЗ v6 §2, 23 Oct 2026) are pinned in chart.test.js (Г1), compare.test.js (A.3, §2.1), the
// chart invariants (M2: one colour per series, pairwise different, never the accent, the line in its series' colour)
// and unit/series.test.js; each of these mutants of a copy of the frontend fails there: two series of one colour
// (.series-2 set to --series-1), named = accent (.chart .pt-named .dot filled with --accent), one assistant always
// drawn in the first colour (positionChart without its slot).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, makeJwt, TEST_TIMEOUT } from './fixture.js';
import { waitChart, clickPoint, readDialog, offersSetup, failOnce, apiCalls, offeringWrites, signIn } from './ui.js';

const POINTS_RE = /\/api\/v2\/analytics_data\.json\?/;
const answerRe = (id) => new RegExp(`/api/v2/analytics_data/${id}\\.json$`);
const json = (body, status = 200) => ({ status, body });
const DAY = '2026-10-19';

// Company 2 ("The Ned", id 12), with stubs installed before the analytics page loads.
async function ned(fresh, t, { stubs = [], viewport, query = '?place=12' } = {}) {
  const ctx = await fresh(t, viewport ? { viewport } : {});
  await signIn(ctx, 2);
  for (const [re, handler] of stubs) await ctx.page.route(re, handler);
  await ctx.page.goto(`${ctx.mock.base}/admin/analytics${query}`);
  return ctx;
}

const answer = (id, mentions) => ({
  id, created_at: `${DAY}T10:00:00.000Z`, mentions,
  question: { id: 1, offering_id: 1, text: 'Which hotels in London are best for dog-friendly?' },
  response_text: 'Here are a few options.',
});
const mention = (id, position, title, rid = id) => ({ id, position, context: `${title} is a good choice.`, recognized: { id: rid, category_id: 1, title } });

e2eSuite('e2e: mutation-testing regressions', (fresh) => {
  test('M06: the popup marks our hotel by its position even when the AI used a different name', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(fresh, t, { stubs: [
      [POINTS_RE, () => json([{ id: 9001, created_at: `${DAY}T10:00:00.000Z`, mentions_count: 1, min_position: 2 }])],
      [answerRe(9001), () => json(answer(9001, [mention(1, 1, 'The Savoy'), mention(2, 2, 'The Ned London'), mention(3, 3, 'Claridge\'s')]))],
    ] });
    await waitChart(page);
    await clickPoint(page, 0);
    const d = await readDialog(page);
    assert.equal(d.ours, 'Your business was named 2nd');
    assert.deepEqual(d.mentions.map((m) => [m.title, m.ours]), [['The Savoy', false], ['The Ned London', true], ['Claridge\'s', false]]);
    assertNoJsErrors(page);
  });

  test('M33: a not-named point marks nobody, even if the answer text names a hotel with our title', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(fresh, t, { stubs: [
      [POINTS_RE, () => json([{ id: 9002, created_at: `${DAY}T10:00:00.000Z`, mentions_count: 0, min_position: null }])],
      [answerRe(9002), () => json(answer(9002, [mention(1, 1, 'The Savoy'), mention(2, 2, 'The Ned')]))],
    ] });
    await waitChart(page);
    await clickPoint(page, 0);
    const d = await readDialog(page);
    assert.equal(d.ours, 'Your business was not named');
    assert.deepEqual(d.mentions.filter((m) => m.ours || m.tag), [], 'the point says not named, so nothing is marked');
  });

  test('M08: API records with non-integer ids never reach the screen or a request path', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(fresh, t, { stubs: [
      [/\/api\/v2\/offerings$/, () => json([
        { id: '1&x=y', place_id: 12, title: 'Bad id offering' },
        { id: 1, place_id: 12, title: 'Dog-friendly' },
      ])],
      [POINTS_RE, () => json([
        { id: '../../users/1', created_at: `${DAY}T09:00:00.000Z`, mentions_count: 1, min_position: 1 },
        { id: 9003, created_at: `${DAY}T10:00:00.000Z`, mentions_count: 1, min_position: 3 },
      ])],
    ] });
    await waitChart(page);
    const offerings = await page.evaluate(() => [...document.querySelectorAll('.col')[0].querySelectorAll('.switch')].map((b) => b.textContent));
    assert.deepEqual(offerings, ['Dog-friendly'], 'the record with a bad id is left out');
    assert.equal(await page.evaluate(() => document.querySelectorAll('svg.chart g.pt').length), 1, 'the point with a bad id is left out');
    await clickPoint(page, 0);
    await readDialog(page);
    assert.deepEqual(page.requests.map((r) => r.url).filter((u) => /x=y|users|%2F|\.\./.test(u)), [], 'no bad id in any URL');
    assert.equal(apiCalls(page, 'GET', /^\/analytics_data\/9003\.json$/).length, 1);
  });

  test('M12: points with an invalid date are skipped and nothing in the chart is NaN', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(fresh, t, { stubs: [
      [POINTS_RE, () => json([
        { id: 9004, created_at: `${DAY}T08:00:00.000Z`, mentions_count: 1, min_position: 2 },
        { id: 9005, created_at: 'not a date', mentions_count: 1, min_position: 4 },
        { id: 9006, created_at: `${DAY}T12:00:00.000Z`, mentions_count: 0, min_position: null },
      ])],
    ] });
    await waitChart(page);
    const chart = await page.evaluate(() => ({
      points: document.querySelectorAll('svg.chart g.pt').length,
      nan: [...document.querySelectorAll('svg.chart *')].some((el) => [...el.attributes].some((a) => /NaN|Infinity/.test(a.value))),
    }));
    assert.deepEqual(chart, { points: 2, nan: false });
    assertNoJsErrors(page);
  });

  test('M13: a not-named point is hollow and a named point is filled', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(fresh, t, { stubs: [
      [POINTS_RE, () => json([
        { id: 9007, created_at: `${DAY}T08:00:00.000Z`, mentions_count: 1, min_position: 2 },
        { id: 9008, created_at: `${DAY}T12:00:00.000Z`, mentions_count: 0, min_position: null },
      ])],
    ] });
    await waitChart(page);
    const fills = await page.evaluate(() => {
      const fill = (sel) => getComputedStyle(document.querySelector(sel)).fill;
      return { named: fill('svg.chart .pt-named .dot'), notNamed: fill('svg.chart .pt-not .dot'), paper: getComputedStyle(document.body).backgroundColor };
    });
    assert.equal(fills.notNamed, fills.paper, 'hollow: filled with the paper colour');
    assert.notEqual(fills.named, fills.paper, 'filled with ink');
  });

  test('M29: a 404 from a list endpoint (GET /llms) is "Couldn\'t load this page", not "Business not found"', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(fresh, t, { stubs: [[/\/api\/v2\/llms$/, () => json({ error: 'Not found' }, 404)]] });
    await page.waitForText("Couldn't load this page");
    assert.ok(!(await page.text()).includes('Business not found'));
  });

  test('M31: answers from one day get time labels only, and axis labels never repeat or overlap', { timeout: TEST_TIMEOUT }, async (t) => {
    const many = Array.from({ length: 12 }, (_, i) => ({
      id: 9100 + i, created_at: new Date(Date.UTC(2026, 9, 1 + (i < 3 ? 0 : i), 9 + i)).toISOString(), mentions_count: 1, min_position: (i % 5) + 1,
    }));
    for (const [label, points] of [
      ['one day', [
        { id: 9010, created_at: `${DAY}T14:43:36.550Z`, mentions_count: 1, min_position: 2 },
        { id: 9011, created_at: `${DAY}T14:50:40.478Z`, mentions_count: 1, min_position: 1 },
        { id: 9012, created_at: `${DAY}T14:50:40.478Z`, mentions_count: 1, min_position: null },
      ]],
      ['twelve answers, three on the first day', many],
    ]) {
      const { page } = await ned(fresh, t, { stubs: [[POINTS_RE, () => json(points)]] });
      await waitChart(page);
      // X labels: one text.axis each, a date tspan (left out when it repeats) over a time tspan.
      const labels = await page.evaluate(() => [...document.querySelectorAll('svg.chart text.axis')]
        .filter((el) => /\d\d:\d\d/.test(el.textContent))
        .map((el) => {
          const b = el.getBBox();
          return { text: el.textContent, date: el.querySelector('.axis-date')?.textContent ?? null,
            time: el.querySelector('.axis-time')?.textContent ?? null, x1: b.x, x2: b.x + b.width };
        }));
      assert.ok(labels.length >= 1, `${label}: the axis has time labels`);
      assert.ok(labels.every((l) => /^\d\d:\d\d$/.test(l.time)), `${label}: every label has its time ${JSON.stringify(labels)}`);
      assert.equal(new Set(labels.map((l) => l.text)).size, labels.length, `${label}: no repeated label ${JSON.stringify(labels)}`);
      const sorted = [...labels].sort((a, b) => a.x1 - b.x1);
      for (let i = 1; i < sorted.length; i++) assert.ok(sorted[i].x1 >= sorted[i - 1].x2, `${label}: labels overlap ${JSON.stringify(sorted)}`);
      const dates = sorted.map((l) => l.date).filter(Boolean);
      assert.equal(new Set(dates).size, dates.length, `${label}: no repeated date ${JSON.stringify(dates)}`);
      if (label === 'one day') assert.deepEqual(dates, [], 'one day: times only, the date is in the summary');
      else assert.ok(dates.length >= 2, `several days: dates shown ${JSON.stringify(dates)}`);
    }
  });

  test('M34: chart points have 44px tap targets on a phone', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(fresh, t, { viewport: { width: 375, height: 812, mobile: true } });
    await waitChart(page);
    const chart = await page.evaluate(() => ({
      points: document.querySelectorAll('svg.chart g.pt').length,
      hits: [...document.querySelectorAll('svg.chart .hits .hit')].map((c) => {
        const r = c.getBoundingClientRect();
        return Math.min(r.width, r.height);
      }),
    }));
    assert.ok(chart.points > 0);
    assert.equal(chart.hits.length, chart.points, 'one tap target per point');
    for (const s of chart.hits) assert.ok(s >= 44, `tap target ${s}px`);
  });

  test('tapping a visible dot opens that dot\'s answer even when tap areas overlap', { timeout: TEST_TIMEOUT }, async (t) => {
    // Two answers at the same position, spread 26px apart: the dots don't touch, but each 44px tap area
    // covers the neighbour's dot. Tapping a dot must still open that dot's own answer.
    const pts = [
      { id: 9201, created_at: `${DAY}T10:00:00.000Z`, mentions_count: 1, min_position: 3 },
      { id: 9202, created_at: `${DAY}T15:12:00.000Z`, mentions_count: 1, min_position: 3 },
      { id: 9203, created_at: '2026-10-25T10:00:00.000Z', mentions_count: 0, min_position: null },
    ];
    const { page } = await ned(fresh, t, { stubs: [
      [POINTS_RE, () => json(pts)],
      [/\/api\/v2\/analytics_data\/\d+\.json$/, (req) => {
        const id = Number(req.url.match(/analytics_data\/(\d+)\.json$/)[1]);
        return json(answer(id, [mention(1, 1, 'The Savoy'), mention(2, 3, 'The Ned')]));
      }],
    ] });
    await waitChart(page);
    const gap = await page.evaluate(() => {
      const [a, b] = [...document.querySelectorAll('svg.chart g.pt .dot')].map((c) => c.getBoundingClientRect());
      return Math.hypot((a.x + a.width / 2) - (b.x + b.width / 2), (a.y + a.height / 2) - (b.y + b.height / 2));
    });
    assert.ok(gap >= 26 - 0.5 && gap < 44, `precondition: dots ${gap.toFixed(1)}px apart — separate dots, overlapping tap areas`);
    for (const [i, id] of [[0, 9201], [1, 9202]]) {
      const before = apiCalls(page, 'GET', /^\/analytics_data\/\d+\.json$/).length;
      await page.evaluate((n) => {
        document.querySelectorAll('[data-e2e-dot]').forEach((el) => el.removeAttribute('data-e2e-dot'));
        document.querySelectorAll('svg.chart g.pt .dot')[n].setAttribute('data-e2e-dot', '1');
      }, i);
      await page.click('[data-e2e-dot]');
      await readDialog(page);
      const calls = apiCalls(page, 'GET', /^\/analytics_data\/\d+\.json$/);
      assert.equal(calls.length, before + 1);
      assert.equal(calls.at(-1).path, `/analytics_data/${id}.json`, `dot ${i} opens answer ${id}`);
      await page.press('Escape');
      await page.waitFor(() => !document.querySelector('dialog.answer-dialog'));
    }
  });

  test('several mentions at the best position: the one with our title is marked, competitors never', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(fresh, t, { stubs: [
      [POINTS_RE, () => json([{ id: 9301, created_at: `${DAY}T10:00:00.000Z`, mentions_count: 1, min_position: 2 }])],
      [answerRe(9301), () => json(answer(9301, [
        mention(1, 1, 'The Savoy', 1), mention(2, 2, 'Claridge\'s', 3), mention(3, 2, 'The Ned', 2), mention(4, 5, 'Claridge\'s', 3),
      ]))],
    ] });
    await waitChart(page);
    await clickPoint(page, 0);
    const d = await readDialog(page);
    assert.equal(d.ours, 'Your business was named 2nd');
    assert.deepEqual(d.mentions.filter((m) => m.ours).map((m) => `${m.pos} ${m.title}`), ['2. The Ned']);
  });

  test('min_position 0 or negative is not a position: the popup marks nobody and agrees with the chart', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(fresh, t, { stubs: [
      [POINTS_RE, () => json([
        { id: 9401, created_at: `${DAY}T10:00:00.000Z`, mentions_count: 0, min_position: 0 },
        { id: 9402, created_at: `${DAY}T12:00:00.000Z`, mentions_count: 0, min_position: -1 },
      ])],
      [/\/api\/v2\/analytics_data\/94\d\d\.json$/, (req) => {
        const id = Number(req.url.match(/analytics_data\/(\d+)\.json$/)[1]);
        return json(answer(id, [mention(1, 0, 'The Savoy'), mention(2, 2, 'The Ned')]));
      }],
    ] });
    await waitChart(page);
    for (const i of [0, 1]) {
      await clickPoint(page, i);
      const d = await readDialog(page);
      assert.equal(d.ours, 'Your business was not named');
      assert.deepEqual(d.mentions.filter((m) => m.ours), []);
      await page.press('Escape');
      await page.waitFor(() => !document.querySelector('dialog.answer-dialog'));
    }
  });

  test('answers with the same time and position are spread apart, inside the plot', { timeout: TEST_TIMEOUT }, async (t) => {
    const same = (id) => ({ id, created_at: '2026-10-25T10:00:00.000Z', mentions_count: 1, min_position: 1 });
    const { page } = await ned(fresh, t, { stubs: [[POINTS_RE, () => json([
      { id: 9501, created_at: `${DAY}T10:00:00.000Z`, mentions_count: 1, min_position: 4 }, same(9502), same(9503), same(9504),
    ])]] });
    await waitChart(page);
    const geo = await page.evaluate(() => {
      const svg = document.querySelector('svg.chart');
      const width = Number(svg.getAttribute('viewBox').split(' ')[2]);
      const dots = [...svg.querySelectorAll('g.pt .dot')].map((c) => Number(c.getAttribute('cx')));
      return { width, dots };
    });
    const last3 = geo.dots.slice(1);
    assert.equal(new Set(last3.map((x) => Math.round(x))).size, 3, `distinct x: ${last3}`);
    for (const x of geo.dots) assert.ok(x <= geo.width - 40 - 6, `dot ${x} stays left of the scale (width ${geo.width})`);
  });

  test('M35: after a failed save, an option renamed elsewhere shows the server\'s title and is not renamed back', { timeout: TEST_TIMEOUT }, async (t) => {
    const s = await offersSetup(fresh, t, { saved: ['A'] });
    const [a] = await s.server();
    await failOnce(s.page, /\/api\/v2\/offerings$/, 'POST');
    await s.add('B');
    // Another tab renames A meanwhile.
    await s.mock.api('PATCH', `/offerings/${a.id}`, { token: s.token, body: { offering: { title: 'A renamed elsewhere', place_id: s.place.id } } });
    await s.save();
    await s.waitSaveError("Couldn't save \u201cB\u201d. Your ticks are kept; press Save and continue to try again.");
    assert.ok((await s.rows()).some((r) => r.title === 'A renamed elsewhere'), 'the re-read shows the server title (not renamed here)');
    await s.save();
    await s.waitAnalytics();
    assert.deepEqual(await s.titles(), ['A renamed elsewhere', 'B']);
    assert.ok(!offeringWrites(s.page).some((w) => w.startsWith('PATCH')), 'no PATCH back to the stale title');
  });

  test('M36: AI-assistant labels use known product names only; "constructor" and empty values are safe', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(fresh, t, { stubs: [[/\/api\/v2\/llms$/, () => json([
      { id: 1, active: true, model: 'm-1', provider: 'constructor' },
      { id: 2, active: true, model: null, provider: null },
      { id: 3, active: true, model: 'gpt-4o', provider: 'openai' },
    ])]] });
    await page.waitFor(() => document.querySelectorAll('.llm-bar .switch:not(.switch-all)').length === 3, { message: 'three assistant tabs' });
    const labels = await page.evaluate(() => [...document.querySelectorAll('.llm-bar .switch:not(.switch-all)')].map((b) => b.textContent));
    assert.deepEqual(labels, ['Constructor · m-1', 'AI assistant 2', 'ChatGPT · gpt-4o'], 'an unknown provider capitalised (review L3), never a prototype lookup');
  });

  test('M37: a hotel without offerings: the chart box says so instead of staying blank', { timeout: TEST_TIMEOUT }, async (t) => {
    const ctx = await fresh(t);
    const token = makeJwt(2);
    const { data: place } = await ctx.mock.api('POST', '/places', { token, body: { place: { title: 'Empty Hotel', category_id: 1, notes: '' } } });
    await signIn(ctx, token);
    await ctx.page.goto(`${ctx.mock.base}/admin/analytics?place=${place.id}`);
    await ctx.page.waitFor(() => document.querySelector('.chart-area .notice'), { message: 'chart notice' });
    assert.equal(await ctx.page.evaluate(() => document.querySelector('.chart-area .notice').textContent), 'Nothing to show yet. Start by adding what your business offers.');
  });
});
