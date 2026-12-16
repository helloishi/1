// The analytics page around the chart (ТЗ v2, package C): П1 steps 1–4 and the intro, П3 the chart's passport
// (question, business · offer · assistant, standfirst, zone line) and its height budget, П5 the six states of step 4,
// С2 question and assistant switches without a re-render (and the phone scroll to step 3), Р1/Р2 the latest-answer
// preview with "Read the latest answer". Series are stubbed per question and assistant; dates are pinned to
// Europe/Moscow and expected times come from the page's own Intl call (month names come from ICU).
// Seed: company 2 → "The Ned" (12), offerings 1 "Dog-friendly" (questions 1, 2) and 2 "Rooftop bar" (4, 5);
// llms 1 openai gpt-4o and 2 anthropic claude-opus-5-5 active.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, makeJwt, uniq, TEST_TIMEOUT } from './fixture.js';
import { waitChart, apiCalls, chartQueries, readDialog, dialogGone, clickPoint, failOnce, until, signIn, switchLlm } from './ui.js';

const POINTS_RE = /\/api\/v2\/analytics_data\.json\?/;
const ANSWER_RE = /\/api\/v2\/analytics_data\/\d+\.json$/;
const ZONE = 'Europe/Moscow';
const PHONE = { width: 375, height: 667, mobile: true };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const pt = (id, created_at, min_position, mentions_count) => ({ id, created_at, min_position, mentions_count });
// Row A of the ТЗ (§14): 4/1, null/0, 1/1, 3/1.
const ROW_A = [
  pt(9801, '2026-09-08T04:29:00Z', 4, 1),
  pt(9802, '2026-09-29T11:02:00Z', null, 0),
  pt(9803, '2026-10-17T06:12:00Z', 1, 1),
  pt(9804, '2026-10-20T12:57:00Z', 3, 1),
];
// Another series, for the second question or the other assistant: its latest is "named, not ranked".
const ROW_B = [pt(9811, '2026-10-01T09:00:00Z', 2, 1), pt(9812, '2026-10-19T16:30:00Z', null, 1)];

const answerCalls = (page) => apiCalls(page, 'GET', /^\/analytics_data\/\d+\.json$/).map((c) => c.path);

// Company 2's analytics page with stubbed series. `series`: an array, or (query) => array (may be async, to
// hold a request). `setup(ctx)` runs before sign-in (init scripts, extra seed); `llms` replaces GET /llms.
async function openPage(fresh, t, { series = ROW_A, viewport, query = '?place=12', llms, setup, wait = true } = {}) {
  const ctx = await fresh(t, viewport ? { viewport } : {});
  const { page, mock } = ctx;
  await page.setTimezone(ZONE);
  if (setup) await setup(ctx);
  await signIn(ctx, 2);
  if (llms) await page.route(/\/api\/v2\/llms$/, () => ({ status: 200, body: llms }));
  const all = new Map();
  await page.route(POINTS_RE, async (req) => {
    const q = Object.fromEntries(new URL(req.url).searchParams);
    const body = typeof series === 'function' ? await series(q) : series;
    for (const p of body) all.set(p.id, p);
    return { status: 200, body };
  });
  await page.route(ANSWER_RE, (req) => {
    const id = Number(req.url.match(/analytics_data\/(\d+)\.json$/)[1]);
    const p = all.get(id);
    return { status: 200, body: {
      id, created_at: p?.created_at ?? '2026-10-20T12:57:00Z',
      mentions: [
        { id: 1, context: 'Near the old bank.', position: 1, recognized: { id: 70, category_id: 1, title: 'The Savoy' } },
        { id: 2, context: 'In the City.', position: 3, recognized: { id: 71, category_id: 1, title: 'The Ned' } },
      ],
      question: { id: 1, offering_id: 1, text: 'Stubbed question' },
      response_text: 'The full answer.',
    } };
  });
  await page.goto(`${mock.base}/admin/analytics${query}`);
  if (wait) await waitChart(page);
  return ctx;
}

// "20 Oct, 15:57" as the page writes it: en-GB in the page's zone, the year only when it isn't this year.
const when = (page, iso) => page.evaluate((s) => {
  const d = new Date(s);
  const opts = { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' };
  if (d.getFullYear() !== new Date().getFullYear()) opts.year = 'numeric';
  return d.toLocaleString('en-GB', opts);
}, iso);
const thisYearIs2026 = new Date().getFullYear() === 2026;

// Step 4 in one read.
const readStep4 = (page) => page.evaluate(() => {
  const area = document.querySelector('.chart-area');
  const one = (s) => area.querySelector(s);
  return {
    title: document.querySelector('#chart-title')?.textContent ?? null,
    titleCls: document.querySelector('#chart-title')?.className ?? null,
    question: one('.chart-question')?.textContent ?? null,
    standfirst: one('#chart-standfirst')?.textContent ?? null,
    bold: [...area.querySelectorAll('#chart-standfirst strong')].map((e) => e.textContent),
    summary: document.querySelector('#chart-summary')?.textContent ?? null,
    notice: one('.notice')?.textContent ?? null,
    noticeMore: one('.notice-more')?.textContent ?? null,
    noticeParts: one('.notice') ? [...one('.notice').childNodes].map((n) => n.textContent) : null,
    noticeTitle: one('.notice .notice-title')?.textContent ?? null,
    key: one('.chart-key')?.textContent ?? null,
    loading: one('.loading-line')?.textContent ?? null,
    loadingRole: one('.loading-line')?.getAttribute('role') ?? null,
    error: one('.error-block p')?.textContent ?? null,
    errorDetail: one('.error-block .error-detail')?.textContent ?? null,
    buttons: [...area.querySelectorAll('button')].map((b) => b.textContent),
    source: one('.chart-source')?.textContent ?? null,
    preview: !!document.querySelector('#latest-preview'),
    meta: document.querySelector('#latest-meta')?.textContent ?? null,
    svg: !!one('svg.chart'),
    liveInArea: !!area.closest('[aria-live]') || !!area.querySelector('[aria-live]'),
  };
});
const settled = (page) => page.waitFor(() => {
  const a = document.querySelector('.chart-area');
  return a && !a.querySelector('.skeleton') && document.querySelector('#chart-summary').textContent !== '';
}, { message: 'step 4 settled' });

e2eSuite('e2e: analytics page (П1, П3, П5, С2, Р1/Р2)', (fresh) => {
  // ------------------------------------------------------------------ П1

  for (const [name, viewport] of [['1280', null], ['375', PHONE]]) {
    test(`П1 at ${name}px: steps 1–4 numbered by a CSS counter ("Step 1, …" for screen readers), h2 text unchanged, the intro wraps`, { timeout: TEST_TIMEOUT }, async (t) => {
      const { page } = await openPage(fresh, t, { viewport });
      const r = await page.evaluate(() => ({
        h2: [...document.querySelectorAll('.analytics h2')].map((h) => h.textContent),
        colTitles: document.querySelectorAll('.col-title').length,
        steps: [...document.querySelectorAll('.step')].map((e) => `${e.tagName}#${e.id}`),
        before: [...document.querySelectorAll('.step')].map((e) => getComputedStyle(e, '::before').content),
        h3: [document.querySelector('#chart-title').textContent, document.querySelector('#chart-title').classList.contains('col-title')],
        listRoles: [...document.querySelectorAll('ul.switch-list')].map((u) => u.getAttribute('role')),
        sections: [...document.querySelectorAll('.analytics section.col')].map((s) => document.getElementById(s.getAttribute('aria-labelledby'))?.textContent ?? null),
        intro: (() => {
          const p = document.querySelector('p.analytics-intro');
          const r = p.getBoundingClientRect();
          const cs = getComputedStyle(p);
          const h1 = document.querySelector('main h1');
          return { text: p.textContent, left: r.left, right: r.right, cut: p.scrollHeight > p.clientHeight + 1 || p.scrollWidth > p.clientWidth + 1,
            lines: Math.round(r.height / parseFloat(cs.lineHeight)), font: [cs.fontSize, cs.lineHeight], max: cs.maxWidth, afterH1: (h1.compareDocumentPosition(p) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0 };
        })(),
        width: document.documentElement.scrollWidth,
      }));
      assert.deepEqual(r.h2, ['What you offer', 'Questions', 'AI assistant'], 'h2 text unchanged');
      assert.equal(r.colTitles, 3, 'still three .col-title');
      assert.deepEqual(r.steps, ['H2#offerings-title', 'H2#questions-title', 'H2#assistant-title', 'H3#chart-title']);
      assert.ok(r.before.every((c) => /^counter\(step\) " " \/ "Step " counter\(step\) ", "$/.test(c)), `::before content: ${JSON.stringify(r.before)}`);
      assert.deepEqual(r.h3, ['Answers over time', false], 'step 4 is an h3 without col-title');
      assert.deepEqual(r.listRoles, r.listRoles.map(() => null), 'no role on ul.switch-list');
      assert.deepEqual(r.sections, ['What you offer', 'Questions', 'AI assistant'], 'each section is labelled by its own h2');
      // The digits themselves: the accessible names of the headings carry the counter's value.
      await page.send('Accessibility.enable');
      const { nodes } = await page.send('Accessibility.getFullAXTree');
      const names = nodes.filter((n) => n.role?.value === 'heading').map((n) => n.name?.value ?? '').filter((n) => n.startsWith('Step '));
      // Sorted: the AX tree lists nodes by depth, and step 3's h2 now sits one box deeper (ТЗ v5 A.1: its row holds the
      // hint), so the array order is not the reading order; the DOM order is checked above (r.steps).
      assert.deepEqual(names.map((n) => n.toLowerCase()).sort(), ['step 1, what you offer', 'step 2, questions', 'step 3, ai assistant', 'step 4, answers over time']);
      // ТЗ v5 G 6: the numbered steps say what to choose; the intro says how to read the chart only.
      assert.equal(r.intro.text, 'Each dot on the chart is one answer: the higher the dot, the higher the AI assistant ranked your business.');
      assert.ok(r.intro.afterH1, 'the intro comes after the h1');
      assert.deepEqual(r.intro.font, ['15px', '22px']);
      assert.equal(r.intro.max, '640px');
      assert.equal(r.intro.cut, false, 'the intro is never cut');
      assert.ok(r.intro.left >= 0 && r.intro.right <= (viewport?.width ?? 1280), `inside the window: ${JSON.stringify(r.intro)}`);
      if (viewport) assert.ok(r.intro.lines >= 2 && r.intro.lines <= 3, `wraps on a phone (${r.intro.lines} lines; a line shorter since G 6)`);
      assert.ok(r.width <= (viewport?.width ?? 1280), `no sideways scroll (${r.width})`);
      assertNoJsErrors(page);
    });
  }

  // ------------------------------------------------------------------ П3

  test('П3 row A: question (hidden at 1280, ТЗ v3 A), standfirst with bold parts, #chart-summary, zone line (GMT+3)', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await openPage(fresh, t);
    const s = await readStep4(page);
    const [w4, w3] = [await when(page, ROW_A[3].created_at), await when(page, ROW_A[2].created_at)];
    if (thisYearIs2026) assert.deepEqual([w4, w3], ['20 Oct, 15:57', '17 Oct, 09:12'], 'Moscow time, no year this year');
    const want = `ChatGPT named The Ned in 3 of its 4 answers to this question. Latest answer (${w4}): named 3rd. Previous answer (${w3}): named 1st. Usually 3rd. Best 1st. Answered on 4 different days.`;
    // The visible finding is k of n only (the preview shows the latest answer); #chart-summary keeps both answers.
    assert.equal(s.standfirst, 'ChatGPT named The Ned in 3 of its 4 answers to this question.');
    assert.deepEqual(s.bold, ['3 of its 4']);
    assert.equal(s.summary, want, '#chart-summary carries the latest and previous answer, then the statistics (ТЗ v4 4.3)');
    assert.equal(s.title, 'Answers over time');
    assert.equal(s.question, 'Which hotels in London are best for dog-friendly?', 'textContent is the question; quotes come from CSS');
    assert.equal(s.source, 'Times are in your time zone (GMT+3).');
    assert.equal(s.liveInArea, false, 'no aria-live on .chart-area');
    const st = await page.evaluate(() => {
      const cs = (sel, pseudo) => getComputedStyle(document.querySelector(sel), pseudo);
      const sum = document.querySelector('#chart-summary');
      return {
        q: [cs('.chart-question').display, cs('.chart-question').fontSize, cs('.chart-question').lineHeight, cs('.chart-question').fontWeight, cs('.chart-question', '::before').content, cs('.chart-question', '::after').content],
        ctx: !!document.querySelector('.chart-context'),
        sf: [cs('#chart-standfirst').fontSize, cs('#chart-standfirst').lineHeight, cs('#chart-standfirst strong').fontWeight, cs('#chart-standfirst strong').fontSize],
        src: [cs('.chart-source').fontSize, cs('.chart-source').lineHeight, cs('.chart-source').borderTopWidth, cs('.chart-source').paddingTop],
        summary: [sum.getAttribute('aria-live'), sum.getAttribute('aria-atomic'), sum.className, sum.parentElement.classList.contains('col-chart')],
        svgDescribedBy: document.querySelector('svg.chart').getAttribute('aria-describedby').split(' ').map((id) => document.getElementById(id)?.id ?? null),
        caption: !!document.querySelector('.chart-caption'),
      };
    });
    assert.deepEqual(st.q, ['none', '16px', '22px', '400', '"“"', '"”"'], 'the question is in the DOM, not shown beside step 2');
    assert.equal(st.ctx, false, 'no passport line');
    assert.deepEqual(st.sf, ['16px', '24px', '600', '16px']);
    assert.deepEqual(st.src, ['12px', '18px', '0px', '0px'], 'no hairline over the zone line');
    assert.deepEqual(st.summary, ['polite', 'true', 'sr-only', true]);
    assert.deepEqual(st.svgDescribedBy, ['chart-standfirst', 'chart-guide-sr']);
    assert.equal(st.caption, false);
    assertNoJsErrors(page);
  });

  test('П3 standfirst: one answer, all named, none named, and a point from a past year gets its year', { timeout: TEST_TIMEOUT }, async (t) => {
    const cases = [
      // [label, points, visible finding, its bold parts, #chart-summary (the full sentence with the latest answer)]
      ['n=1', [ROW_A[3]], 'ChatGPT has answered this question once so far.', ['once'],
        (w) => `ChatGPT has given one answer to this question so far (${w[0]}): named 3rd. Each new answer adds a dot.`],
      ['k=n', [ROW_A[2], ROW_A[3]], 'ChatGPT named The Ned in all 2 of its answers to this question.', ['all 2'],
        (w) => `ChatGPT named The Ned in all 2 of its answers to this question. Latest answer (${w[0]}): named 3rd. Previous answer (${w[1]}): named 1st. Best 1st. Answered on 2 different days.`],
      ['k=0', [pt(9851, '2026-10-01T09:00:00Z', null, 0), pt(9852, '2026-10-20T12:57:00Z', null, 0)],
        'ChatGPT did not name The Ned in any of its 2 answers to this question.', ['any of its 2'],
        (w) => `ChatGPT did not name The Ned in any of its 2 answers to this question. Latest answer: ${w[0]}. Answered on 2 different days.`],
      ['past year', [pt(9861, '2025-12-28T07:00:00Z', 2, 1), pt(9862, '2026-10-20T12:57:00Z', null, 1)],
        'ChatGPT named The Ned in all 2 of its answers to this question.', ['all 2'],
        (w) => `ChatGPT named The Ned in all 2 of its answers to this question. Latest answer (${w[0]}): named, not ranked. Previous answer (${w[1]}): named 2nd. Best 2nd. Answered on 2 different days.`],
    ];
    for (const [label, points, text, bold, summary] of cases) {
      const { page } = await openPage(fresh, t, { series: points });
      const latest = points.at(-1), prev = points.at(-2);
      const w = [await when(page, latest.created_at), prev ? await when(page, prev.created_at) : null];
      if (label === 'past year') assert.match(w[1], /2025/, 'the year is shown for another year');
      if (label === 'n=1' && thisYearIs2026) assert.equal(w[0], '20 Oct, 15:57');
      const s = await readStep4(page);
      assert.equal(s.standfirst, text, label);
      assert.deepEqual(s.bold, bold, `${label}: bold parts`);
      assert.equal(s.summary, summary(w), `${label}: #chart-summary`);
      assert.equal(s.preview, true, `${label}: the preview is there whenever there is a point`);
      await page.close();
    }
  });

  test('П3 zone line: without a zone name from Intl it says "Times are your local time."', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await openPage(fresh, t, { setup: ({ page: p }) => p.send('Page.addScriptToEvaluateOnNewDocument', { source: `
      const parts = Intl.DateTimeFormat.prototype.formatToParts;
      Intl.DateTimeFormat.prototype.formatToParts = function (d) { return parts.call(this, d).filter((x) => x.type !== 'timeZoneName'); };
    ` }) });
    const s = await readStep4(page);
    assert.equal(s.source, 'Times are your local time.');
    assert.match(await page.evaluate(() => document.querySelector('svg.chart g.pt-latest').getAttribute('aria-label')), /\(your local time\): named 3rd$/);
    assertNoJsErrors(page);
  });

  test('П3: an unknown provider keeps its tab ("Mistral · mistral-large", review L3: capitalised) and names the passport and standfirst', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await openPage(fresh, t, { llms: [
      { id: 1, active: true, model: 'gpt-4o', provider: 'openai' },
      { id: 7, active: true, model: 'mistral-large', provider: 'mistral' },
    ] });
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('.llm-bar .switch')].map((b) => b.textContent)), ['ChatGPT · gpt-4o', 'Mistral · mistral-large']);
    await switchLlm(page, 7);
    await waitChart(page, { llm: 7 });
    await settled(page);
    const s = await readStep4(page);
    assert.match(s.standfirst, /^Mistral named The Ned in 3 of its 4 answers to this question\./);
    assert.match(s.meta, /^Latest answer · .* · named 3rd$/);
    assert.doesNotMatch(s.meta, /mistral/, 'the preview does not name the assistant (ТЗ v3 A)');
  });

  test('П3 height: 1280×800 has no sticky column and no column scroll; 1440×900 shows the svg and the zone line at once', { timeout: TEST_TIMEOUT }, async (t) => {
    const measure = (page) => page.evaluate(() => {
      window.scrollTo(0, 0);
      const col = document.querySelector('.col-chart');
      const cs = getComputedStyle(col);
      const rect = (s) => document.querySelector(s).getBoundingClientRect();
      return { position: cs.position, overflowY: cs.overflowY, scroll: [col.scrollHeight, col.clientHeight], colHeight: col.getBoundingClientRect().height,
        svgTop: rect('svg.chart').top, svgBottom: rect('svg.chart').bottom, srcTop: rect('.chart-source').top, srcBottom: rect('.chart-source').bottom, ih: innerHeight };
    });
    let { page } = await openPage(fresh, t, { viewport: { width: 1280, height: 800 } });
    let m = await measure(page);
    assert.equal(m.position, 'static', 'sticky off below 820px high');
    assert.equal(m.overflowY, 'visible');
    assert.ok(m.scroll[0] <= m.scroll[1] + 1, `no column scroll: ${m.scroll}`);
    assert.ok(m.svgTop <= m.ih - 150, `the svg starts on the first screen: top ${m.svgTop}`);
    await page.close();

    ({ page } = await openPage(fresh, t, { viewport: { width: 1440, height: 900 } }));
    m = await measure(page);
    assert.equal(m.position, 'sticky', 'sticky at ≥960 wide and ≥820 high');
    assert.ok(m.colHeight <= 756, `.col-chart ≤ 756px with the preview (${m.colHeight})`);
    assert.ok(m.scroll[0] <= m.scroll[1] + 1, `the column needs no scroll: ${m.scroll}`);
    assert.ok(m.svgBottom <= m.ih, `svg bottom ${m.svgBottom} within ${m.ih}`);
    assert.ok(m.srcTop >= 0 && m.srcBottom <= m.ih, `zone line visible: ${m.srcTop}…${m.srcBottom}`);
    assertNoJsErrors(page);
  });

  // ------------------------------------------------------------------ П5

  test('П5: no offer, no questions (one and two offers), no assistant — notices, column texts, #chart-summary, no passport, no preview', { timeout: TEST_TIMEOUT }, async (t) => {
    const token = makeJwt(2);
    let ids;
    const { page, mock } = await openPage(fresh, t, { setup: async ({ mock: m }) => {
      const empty = await m.seedPlace(token, uniq('Empty Place'), []);
      const noq1 = await m.seedPlace(token, uniq('Noq One'), ['noq a']);
      const noq2 = await m.seedPlace(token, uniq('Noq Two'), ['noq a', 'noq b']);
      ids = { empty: empty.id, noq1: noq1.id, noq2: noq2.id };
    } });
    // openPage loaded place 12 and its chart (the normal request of that page): only the visits below are counted.
    // (With wait: false that first chart query could land after the log was cleared, and this test flaked.)
    page.requests.length = 0;
    const visit = async (place) => {
      await page.goto(`${mock.base}/admin/analytics?place=${place}`);
      await waitChart(page, { place });
      await settled(page);
      return readStep4(page);
    };
    const bare = (s, label) => {
      assert.equal(s.title, 'Answers over time', `${label}: step 4 title`);
      assert.equal(s.question, null, `${label}: no question`);
      assert.equal(s.preview, false, `${label}: no preview`);
      assert.equal(s.svg, false);
    };

    let s = await visit(ids.empty);
    bare(s, 'no offer');
    assert.equal(s.notice, 'Nothing to show yet. Start by adding what your business offers.');
    assert.equal(s.summary, s.notice);
    const col1 = await page.evaluate(() => {
      const c = document.querySelector('.analytics section.col');
      return [c.querySelector('p.muted')?.textContent, c.querySelector('a.col-link')?.textContent, c.querySelector('a.col-link')?.className];
    });
    // Review L4 (c): step 4 explains it; the column has only its button.
    assert.deepEqual(col1, [null, 'Add what you offer', 'button button-secondary col-link']);

    s = await visit(ids.noq1);
    bare(s, 'no questions, one offer');
    // ТЗ v5 F: what questions are and where they will appear; one offer: no "Choose something else you offer."
    assert.deepEqual(s.noticeParts, ['No questions for “noq a” yet', 'Questions are what people ask AI assistants about it. Add one in step 2.']);
    assert.equal(s.summary, 'No questions for “noq a” yet. Questions are what people ask AI assistants about it. Add one in step 2.');
    // tz-1.3.0 §B.1 (replaces review L4 (c)'s dash in step 2): the column's own button, as "Add what you offer" in step 1.
    assert.deepEqual(await page.evaluate(() => {
      const c = document.querySelectorAll('.analytics section.col')[1];
      const b = c.querySelector('.edit-questions');
      return [c.querySelector('p.muted')?.textContent ?? null, b?.tagName, b?.textContent, b?.className];
    }), [null, 'BUTTON', 'Add a question', 'button button-secondary col-link edit-questions']);

    s = await visit(ids.noq2);
    bare(s, 'no questions, two offers');
    assert.deepEqual(s.noticeParts, ['No questions for “noq a” yet', 'Questions are what people ask AI assistants about it. Add one in step 2.',
      'Choose something else you offer.']);
    assert.equal(s.summary, 'No questions for “noq a” yet. Questions are what people ask AI assistants about it. Add one in step 2. Choose something else you offer.');

    await page.route(/\/api\/v2\/llms$/, () => ({ status: 200, body: [{ id: 1, active: false, model: 'gpt-4o', provider: 'openai' }] }));
    s = await visit(12);
    bare(s, 'no assistant');
    assert.equal(s.notice, 'No AI assistants available yet');
    assert.equal(s.summary, 'No AI assistants available yet');
    assert.deepEqual(chartQueries(page), [], 'nothing loaded in these states');
    assertNoJsErrors(page);
  });

  test('П5: loading shows the question and "Loading answers…" (role=status), #chart-summary empty, no preview', { timeout: TEST_TIMEOUT }, async (t) => {
    let release;
    const gate = new Promise((r) => { release = r; });
    const { page } = await openPage(fresh, t, { wait: false, series: async () => { await gate; return ROW_A; } });
    await page.waitFor(() => document.querySelector('.chart-area .loading-line'), { message: 'loading line' });
    const s = await readStep4(page);
    assert.equal(s.question, 'Which hotels in London are best for dog-friendly?');
    assert.equal(s.loading, 'Loading answers…');
    assert.equal(s.loadingRole, 'status');
    assert.equal(s.summary, '', 'only the loading line speaks while loading');
    assert.equal(s.preview, false);
    assert.equal(s.standfirst, null);
    assert.equal(await page.evaluate(() => document.querySelectorAll('.chart-area .skeleton-row').length), 0, 'no skeleton bars');
    release();
    await settled(page);
    assert.equal((await readStep4(page)).preview, true);
  });

  test('П5 / ТЗ v5 F (29 Oct 2026: "Asked tonight"): no answers yet — what happens and when; no blind "Try Claude" (review UX6: nothing of the others is in memory), the way on is the matrix; the key under it', { timeout: TEST_TIMEOUT }, async (t) => {
    const cases = [
      undefined,
      [{ id: 1, active: true, model: 'gpt-4o', provider: 'openai' }],
      [
        { id: 1, active: true, model: 'gpt-4o', provider: 'openai' },
        { id: 2, active: true, model: 'claude-opus-5-5', provider: 'anthropic' },
        { id: 4, active: true, model: 'gpt-4o-mini', provider: 'openai' },
        { id: 5, active: true, model: 'claude-haiku', provider: 'anthropic' },
        { id: 3, active: false, model: 'gemini-2.5-pro', provider: 'google' },
      ],
    ];
    const body = 'AI assistants will be asked this question tonight. Answers will appear on the chart tomorrow.';
    for (const llms of cases) {
      const { page } = await openPage(fresh, t, { series: [], llms });
      await settled(page);
      const s = await readStep4(page);
      assert.deepEqual(s.noticeParts, ['Asked tonight', body, 'See which questions have answers']);
      assert.equal(s.noticeTitle, 'Asked tonight', 'the title in bold');
      assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.chart-area .notice-title')).fontWeight), '600');
      assert.equal(s.summary, `Asked tonight. ${body}`);
      assert.equal(s.key, 'NamedNot named', 'the key explains the dots to come');
      assert.equal(s.question, 'Which hotels in London are best for dog-friendly?');
      assert.equal(s.preview, false);
      assert.equal(s.svg, false);
      await page.close();
    }
  });

  test('П5: an error says "Couldn\'t load the answers" with one "Try again"; status 0 adds "Check your internet connection."', { timeout: TEST_TIMEOUT }, async (t) => {
    for (const [label, response, detail] of [['500', { status: 500, body: { error: 'boom' } }, null], ['network', { fail: true }, 'Check your internet connection.']]) {
      const ctx = await fresh(t);
      const { page, mock } = ctx;
      await signIn(ctx, 2);
      await failOnce(page, POINTS_RE, 'GET', response);
      await page.goto(`${mock.base}/admin/analytics?place=12`);
      await waitChart(page);
      await settled(page);
      const s = await readStep4(page);
      assert.equal(s.error, "Couldn't load the answers", label);
      assert.equal(s.errorDetail, detail, `${label}: the network line only for status 0`);
      assert.deepEqual(s.buttons, ['Try again'], `${label}: one button`);
      assert.equal(s.summary, detail ? "Couldn't load the answers. Check your internet connection." : "Couldn't load the answers");
      assert.equal(s.question, 'Which hotels in London are best for dog-friendly?');
      assert.equal(s.preview, false);
      await page.clickText('Try again', { within: '.chart-area button' });
      await page.waitFor(() => document.querySelector('#latest-preview'), { message: `${label}: chart after retry` });
      const after = await readStep4(page);
      assert.ok(after.summary.startsWith(after.standfirst), `${label}: #chart-summary starts with the finding`);
      assert.match(after.summary, / Latest answer /, `${label}: #chart-summary carries the latest answer`);
      await page.close();
    }
  });

  // ------------------------------------------------------------------ С2

  // ТЗ v5 A.1: a tab is a toggle — a press on the second adds it (both pressed, one request, "llm=1,2"); a press on a
  // pressed one takes it away (no request).
  test('С2: a mouse click on a question or a tab changes only the chart — focus, no ring, same h1, address, one request', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await openPage(fresh, t, { series: (q) => (q.question_id === '2' || q.llm_id === '2' ? ROW_B : ROW_A) });
    await settled(page);
    const historyLength = await page.evaluate(() => history.length);
    for (const [focus, search, drawn] of [['question-2', /question=2&llm=1$/, '#latest-meta'], ['llm-2', /question=2&llm=1,2$/, 'table#chart-compare']]) {
      await page.evaluate(() => { window.__h1 = document.querySelector('main h1'); window.__cols = [...document.querySelectorAll('.analytics section.col')]; });
      const before = chartQueries(page).length;
      await page.click(`[data-focus="${focus}"]`);
      await page.waitFor((re, sel) => new RegExp(re).test(location.search) && document.querySelector(sel) && !document.querySelector('.chart-area .skeleton'),
        { message: `chart for ${focus}` }, search.source, drawn);
      const r = await page.evaluate(() => {
        const a = document.activeElement;
        return { focus: a?.dataset?.focus, outline: getComputedStyle(a).outlineStyle, h1: window.__h1.isConnected, cols: window.__cols.every((c) => c.isConnected),
          pressed: [...document.querySelectorAll('[data-focus^="question-"], [data-focus^="llm-"]')].filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.dataset.focus) };
      });
      assert.equal(r.focus, focus, 'focus stays on the pressed button');
      assert.equal(r.outline, 'none', 'no ring after a mouse click');
      assert.equal(r.h1, true, 'the h1 was not re-created');
      assert.equal(r.cols, true, 'the columns were not re-created');
      assert.deepEqual(r.pressed.sort(), focus === 'question-2' ? ['llm-1', 'question-2'] : ['llm-1', 'llm-2', 'question-2'], 'aria-pressed updated in place');
      assert.equal(chartQueries(page).length, before + 1, 'exactly one analytics_data.json');
    }
    assert.equal(await page.evaluate(() => history.length), historyLength, 'replaceState, no new entries');

    // Keyboard: Tab to the first tab and press Enter — it is taken away (Claude alone, from memory): the ring shows,
    // focus stays, no request.
    await page.evaluate(() => document.querySelector('[data-focus="question-2"]').focus());
    await page.press('Tab');
    // tz-1.3.0 §C.1: the paused question is the last of the list (its mark read after ", ").
    assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Old question about Dog-friendly, Paused');
    await page.press('Tab');
    // Owner's decision of 5 Nov 2026 (55-30): "Create a question" (the editor, tz-1.3.0 §B.1) comes first, above
    // "Compare all questions" (ТЗ v5 C.1); a focus sends nothing.
    assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Create a question');
    await page.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Compare all questions');
    await page.press('Tab');
    const before = chartQueries(page).length;
    assert.equal(await page.evaluate(() => document.activeElement.dataset.focus), 'llm-1');
    await page.press('Enter');
    await page.waitFor(() => /llm=2$/.test(location.search) && document.querySelector('#latest-meta'), { message: 'chart for llm 2 alone' });
    const k = await page.evaluate(() => ({ focus: document.activeElement.dataset.focus, outline: getComputedStyle(document.activeElement).outlineStyle }));
    assert.deepEqual(k, { focus: 'llm-1', outline: 'solid' }, 'keyboard focus shows the ring');
    assert.equal(chartQueries(page).length, before, 'taking an assistant away sends nothing');
    assert.match((await readStep4(page)).meta, /^Latest answer · .* · named, not ranked$/);

    // An offer still re-renders the columns and gives focus back by data-focus.
    await page.evaluate(() => { window.__h1 = document.querySelector('main h1'); });
    await page.click('[data-focus="offering-2"]');
    await page.waitFor(() => /offering=2/.test(location.search) && document.querySelector('#latest-meta'), { message: 'offer 2' });
    assert.deepEqual(await page.evaluate(() => [window.__h1.isConnected, document.activeElement?.dataset?.focus]), [false, 'offering-2']);
    assertNoJsErrors(page);
  });

  test('С2: a business change from the select still re-renders and keeps focus on the select', { timeout: TEST_TIMEOUT }, async (t) => {
    let second;
    const { page } = await openPage(fresh, t, { setup: async ({ mock }) => { second = await mock.seedPlace(makeJwt(2), uniq('Second Place'), ['Gym']); } });
    await page.evaluate(() => { window.__h1 = document.querySelector('main h1'); });
    await page.evaluate((id) => {
      const s = document.querySelector('.analytics-head select');
      s.focus();
      s.value = String(id);
      s.dispatchEvent(new Event('change', { bubbles: true }));
    }, second.id);
    await waitChart(page, { place: second.id });
    assert.deepEqual(await page.evaluate(() => [window.__h1.isConnected, document.activeElement?.dataset?.focus]), [false, 'hotel']);
  });

  test('С2 phone 375×667: a tap on the second question brings step 3 to the top (tabs and key in view); keyboard and an offer change do not scroll', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await openPage(fresh, t, { viewport: PHONE, series: (q) => (q.question_id === '2' ? ROW_B : ROW_A) });
    await settled(page);
    const centreAtBottom = (sel) => page.evaluate((s) => {
      const el = document.querySelector(s);
      el.scrollIntoView({ block: 'end' });
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, chartTitle: document.getElementById('chart-title').getBoundingClientRect().top, ih: innerHeight };
    }, sel);
    const steadyScroll = async () => {
      let last = -1;
      await until(async () => { const y = await page.evaluate(() => scrollY); const same = y === last; last = y; return same; }, 'scroll settled', 5000);
      return last;
    };

    const at = await centreAtBottom('[data-focus="question-2"]');
    assert.ok(at.chartTitle > at.ih, `precondition: step 4 is under the screen (${at.chartTitle})`);
    await page.tapAt(at.x, at.y);
    await page.waitFor(() => /question=2/.test(location.search) && document.querySelector('#latest-meta'), { message: 'chart for question 2' });
    await sleep(100);
    await steadyScroll();
    const v = await page.evaluate(() => {
      const box = (s) => { const r = document.querySelector(s).getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom)]; };
      return { title: box('#assistant-title'), key: box('.chart-key'), ih: innerHeight, focus: document.activeElement?.dataset?.focus, margin: getComputedStyle(document.getElementById('assistant-title')).scrollMarginTop };
    });
    assert.ok(v.title[0] >= 0 && v.title[1] <= v.ih, `#assistant-title in view: ${v.title}`);
    assert.ok(v.key[0] >= 0 && v.key[1] <= v.ih, `.chart-key in view: ${v.key}`);
    assert.equal(v.focus, 'question-2', 'the tapped switch keeps focus');
    assert.equal(v.margin, '8px');

    // Keyboard: Enter on a question gives a click with detail 0 — no scroll.
    await centreAtBottom('[data-focus="question-1"]');
    const y0 = await steadyScroll();
    await page.evaluate(() => document.querySelector('[data-focus="question-1"]').focus({ preventScroll: true }));
    await page.press('Enter');
    await page.waitFor(() => /question=1/.test(location.search) && document.querySelector('#latest-meta'), { message: 'chart for question 1' });
    assert.ok(Math.abs((await steadyScroll()) - y0) < 2, 'no scroll after a keyboard change');

    // An offer change by tap re-renders in place: no scroll to step 3.
    const off = await centreAtBottom('[data-focus="offering-2"]');
    const y1 = await steadyScroll();
    await page.tapAt(off.x, off.y);
    await page.waitFor(() => /offering=2/.test(location.search) && document.querySelector('#latest-meta'), { message: 'offer 2' });
    assert.ok(Math.abs((await steadyScroll()) - y1) < 5, 'no scroll after an offer change');
    assertNoJsErrors(page);
  });

  // ------------------------------------------------------------------ Р1 / Р2

  test('Р1 row A: the preview — one meta line and "Read the latest answer" (ТЗ v5 G 9: no "what is inside" line); between the standfirst and the key', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await openPage(fresh, t);
    const w = await when(page, ROW_A[3].created_at);
    const r = await page.evaluate(() => {
      const pv = document.querySelector('#latest-preview');
      const btn = pv.querySelector('button');
      const order = [...document.querySelector('.chart-area').children].filter((e) => !e.hidden || e.id === 'chart-guide-sr').map((e) => e.id || e.getAttribute('class'));
      return {
        meta: pv.querySelector('#latest-meta').textContent,
        label: pv.querySelector('.latest-label').textContent,
        time: [pv.querySelector('time.latest-when').getAttribute('datetime'), pv.querySelector('time.latest-when').textContent],
        result: pv.querySelector('strong.latest-result').textContent,
        tail: pv.querySelector('.latest-tail').textContent,
        inside: pv.querySelector('.latest-inside')?.textContent ?? null,
        lines: [...pv.querySelectorAll('p')].map((e) => e.id || e.className),
        btn: [btn.id, btn.type, btn.textContent, btn.getAttribute('aria-describedby'), btn.className],
        live: !!pv.querySelector('[aria-live], [role=status], [role=alert]') || pv.hasAttribute('aria-live'),
        order,
        tint: getComputedStyle(pv).backgroundColor,
      };
    });
    if (thisYearIs2026) assert.equal(r.meta, 'Latest answer · 20 Oct, 15:57 · named 3rd');
    assert.equal(r.meta, `Latest answer · ${w} · named 3rd`, 'ТЗ v3 A: no assistant name, its tab is pressed right above');
    assert.equal(r.tail, 'named 3rd', '.latest-tail holds the result only');
    assert.equal(r.label, 'Latest answer');
    assert.deepEqual(r.time, ['2026-10-20T12:57:00Z', w], '<time datetime> as received');
    assert.equal(r.result, 'named 3rd');
    assert.equal(r.inside, null, 'ТЗ v5 G 9: the guide on the chart already says what an answer holds');
    assert.deepEqual(r.lines, ['latest-meta'], 'one line of text');
    assert.deepEqual(r.btn, ['latest-action', 'button', 'Read the latest answer', 'latest-meta', 'link latest-action']);
    assert.equal(r.live, false, 'no live region in the preview');
    assert.deepEqual(r.order, ['chart-question', 'chart-standfirst', 'chart-stats', 'latest-preview', 'chart-key series-1', 'chart series-1', 'chart-guide-sr', 'chart-source'], 'ТЗ v6 §2: the key and the chart carry ChatGPT\'s colour class');
    assert.equal(r.tint, 'rgba(0, 0, 0, 0)', 'no background tint');
    assert.deepEqual(answerCalls(page), [], 'nothing fetched on render');
  });

  // ТЗ v3 A, acceptance 1: three columns side by side (≥ 960) do not repeat the question over the chart; stacked
  // columns keep it as one short line (two at most, the whole text in the DOM). No passport line anywhere.
  for (const [name, viewport, shown] of [['1440×900', { width: 1440, height: 900 }, false], ['800×900', { width: 800, height: 900 }, true], ['375', PHONE, true]]) {
    test(`A1 at ${name}: the question over the chart is ${shown ? 'one short line' : 'hidden'}, no passport line`, { timeout: TEST_TIMEOUT }, async (t) => {
      const { page } = await openPage(fresh, t, { viewport });
      const long = 'Which dog-friendly hotels in central London have a quiet garden, a late breakfast, staff who know the parks nearby and rooms large enough for a crate?';
      const r = await page.evaluate((q) => {
        const el = document.querySelector('.chart-area .chart-question');
        const cs = getComputedStyle(el);
        const short = { display: cs.display, height: el.getBoundingClientRect().height, font: [cs.fontFamily.split(',')[0], cs.fontSize, cs.lineHeight], marginBottom: cs.marginBottom };
        el.textContent = q;
        const tall = el.getBoundingClientRect().height;
        return { short, tall, text: el.textContent, context: !!document.querySelector('.chart-context'), first: document.querySelector('.chart-area').firstElementChild === el,
          sideways: document.documentElement.scrollWidth > innerWidth };
      }, long);
      assert.equal(r.context, false, 'no .chart-context');
      assert.equal(r.first, true, 'the question is still the first block of step 4');
      assert.equal(r.text, long, 'the whole question stays in the DOM');
      if (!shown) {
        assert.equal(r.short.display, 'none');
        assert.equal(r.tall, 0);
      } else {
        assert.notEqual(r.short.display, 'none');
        assert.deepEqual(r.short.font, ['Georgia', '16px', '22px']);
        assert.equal(r.short.marginBottom, '0px');
        assert.ok(r.short.height > 0 && r.short.height <= 44.5, `one or two lines (${r.short.height})`);
        assert.ok(r.tall <= 44.5, `a long question is clamped to two lines (${r.tall})`);
      }
      assert.equal(r.sideways, false);
      assertNoJsErrors(page);
    });
  }

  test('Р2: hover and focus fetch nothing; a click, Enter or Space opens the latest answer once — the same popup as the latest dot; Esc returns focus to the action', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await openPage(fresh, t);
    const centre = await page.evaluate(() => { const r = document.querySelector('#latest-action').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    await page.hoverAt(centre.x, centre.y);
    await page.evaluate(() => document.querySelector('#latest-action').focus());
    await page.hoverAt(5, 5);
    await sleep(300);
    assert.deepEqual(answerCalls(page), [], 'no /analytics_data/<id> on hover or focus');

    await page.click('#latest-action');
    const fromAction = await readDialog(page);
    assert.deepEqual(answerCalls(page), ['/analytics_data/9804.json'], 'one request, for the latest id');
    await page.press('Escape');
    await dialogGone(page);
    assert.equal(await page.evaluate(() => document.activeElement?.id), 'latest-action', 'focus back on the action');
    assert.equal((await readStep4(page)).meta, `Latest answer · ${await when(page, ROW_A[3].created_at)} · named 3rd`, 'the preview did not change');

    await clickPoint(page, 3);
    const fromDot = await readDialog(page);
    await page.press('Escape');
    await dialogGone(page);
    assert.equal(fromAction.ours, 'Your business was named 3rd');
    assert.equal(fromAction.ours, fromDot.ours);
    assert.equal(fromAction.when, fromDot.when);
    assert.deepEqual(fromAction.headline, fromDot.headline, 'the same headline (the same snapshot)');

    for (const key of ['Enter', ' ']) {
      const n = answerCalls(page).length;
      await page.evaluate(() => document.querySelector('#latest-action').focus());
      await page.press(key);
      await readDialog(page);
      // ТЗ v5 §1: the page keeps the answer it loaded, so opening it again asks nothing (55-22: one request each time).
      assert.deepEqual(answerCalls(page).slice(n), [], `${JSON.stringify(key)} opens it again from memory`);
      await page.press('Escape');
      await dialogGone(page);
      assert.equal(await page.evaluate(() => document.activeElement?.id), 'latest-action');
    }
    assertNoJsErrors(page);
  });

  test('Р2: two answers with the same created_at — the action opens the larger id', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await openPage(fresh, t, { series: [
      pt(9835, '2026-10-20T12:57:00Z', 2, 1),
      pt(9834, '2026-10-20T12:57:00Z', null, 0),
      pt(9833, '2026-10-17T06:12:00Z', 1, 1),
    ] });
    assert.match((await readStep4(page)).meta, / · named 2nd$/);
    await page.click('#latest-action');
    await readDialog(page);
    assert.deepEqual(answerCalls(page), ['/analytics_data/9835.json']);
  });

  test('Р1: a question or assistant switch drops the preview while loading and brings it back for the new latest answer', { timeout: TEST_TIMEOUT }, async (t) => {
    let slow = false;
    let release = () => {};
    const { page } = await openPage(fresh, t, { series: async (q) => {
      if (slow) await new Promise((r) => { release = r; });
      return q.llm_id === '2' ? ROW_B : ROW_A;
    } });
    slow = true;
    await switchLlm(page, 2); // ТЗ v5 A.1: Claude on, ChatGPT off — Claude alone, loading
    await page.waitFor(() => document.querySelector('.chart-area .loading-line'), { message: 'loading' });
    assert.equal((await readStep4(page)).preview, false, 'no preview while loading');
    slow = false;
    release();
    await page.waitFor(() => document.querySelector('#latest-meta'), { message: 'preview back' });
    const w = await when(page, ROW_B[1].created_at);
    assert.equal((await readStep4(page)).meta, `Latest answer · ${w} · named, not ranked`);
    await page.click('#latest-action');
    const d = await readDialog(page);
    assert.deepEqual(answerCalls(page), ['/analytics_data/9812.json']);
    // The popup names the chart it was opened from, not the first one (mutant M58: a stale snapshot).
    assert.equal(d.head, 'Answer from Claude');
    assert.equal(d.assistant, 'Claude (claude-opus-5-5)');
    assert.equal(d.ours, 'Your business was named, not ranked');
    await page.press('Escape');
    await dialogGone(page);
    // A question switch too: a dot of the new chart opens with the assistant and the offer of that chart.
    await page.click('[data-focus="question-2"]');
    await page.waitFor(() => /question=2/.test(location.search) && document.querySelector('#latest-meta'), { message: 'question 2' });
    await clickPoint(page, 0);
    const d2 = await readDialog(page);
    assert.equal(d2.head, 'Answer from Claude');
    assert.match(d2.headline[0], /^The Ned · Dog-friendly · /);
    assert.equal(d2.assistant, 'Claude (claude-opus-5-5)');
  });

  test('Р1 layout: one meta line and a one-line action at 1280 and 1440 (≤ 44px since ТЗ v5 G 9); on a 375 phone no sideways scroll and a 44/48px action', { timeout: TEST_TIMEOUT }, async (t) => {
    for (const viewport of [{ width: 1280, height: 900 }, { width: 1440, height: 900 }]) {
      const { page } = await openPage(fresh, t, { viewport });
      const r = await page.evaluate(() => {
        const pv = document.querySelector('#latest-preview');
        const meta = document.querySelector('#latest-meta');
        const cs = getComputedStyle(pv);
        const range = document.createRange();
        range.selectNodeContents(document.querySelector('#latest-action'));
        const label = getComputedStyle(document.querySelector('.latest-label'));
        return { client: pv.clientHeight, metaLines: Math.round(meta.getBoundingClientRect().height / 18), dir: cs.flexDirection,
          actionLines: new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size, label: [label.textTransform, label.fontSize, label.fontWeight],
          borders: [cs.borderTopWidth, cs.borderBottomWidth], radius: cs.borderRadius, shadow: cs.boxShadow,
          actionRight: document.querySelector('#latest-action').getBoundingClientRect().left > meta.getBoundingClientRect().right };
      });
      // The action never breaks (it used to, in the three-column chart: V3).
      assert.ok(r.client <= 44, `${viewport.width}: preview ${r.client}px`);
      assert.equal(r.actionLines, 1, `${viewport.width}: "Read the latest answer" on one line`);
      assert.deepEqual(r.label, ['none', '13px', '600'], 'the label in sentence case, not the small caps of the steps');
      assert.equal(r.metaLines, 1, `${viewport.width}: the meta on one line`);
      assert.equal(r.dir, 'row');
      assert.ok(r.actionRight, 'the action on the right of the text');
      assert.deepEqual(r.borders, ['1px', '1px']);
      assert.deepEqual([r.radius, r.shadow], ['0px', 'none']);
      await page.close();
    }
    for (const [viewport, min] of [[PHONE, 48], [{ width: 375, height: 667 }, 44]]) {
      const { page } = await openPage(fresh, t, { viewport });
      const r = await page.evaluate(() => {
        const a = document.querySelector('#latest-action').getBoundingClientRect();
        const text = document.querySelector('.latest-text').getBoundingClientRect();
        return { width: document.documentElement.scrollWidth, h: a.height, under: a.top >= text.bottom - 0.5, left: Math.abs(a.left - text.left) < 1 };
      });
      assert.ok(r.width <= 375, `no sideways scroll (${r.width})`);
      assert.ok(r.h >= min, `action ${r.h}px ≥ ${min}`);
      assert.ok(r.under && r.left, 'phone: the action under the text, left-aligned');
      await page.close();
    }
  });

  // ------------------------------------------------------------------ review fixes (21 Oct 2026)

  // Review M1/UX1: step 3's toggles are check boxes; on a phone they show the product only (the model stays in the
  // accessible name) and wrap whole to a second row when they must, never cut.
  test('phone 375: the assistant toggles show the product only, in one row here, text unchanged in the DOM, a check box each, no sideways scroll', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await openPage(fresh, t, { viewport: PHONE });
    const r = await page.evaluate(() => {
      const tabs = [...document.querySelectorAll('.llm-bar .switch')];
      const bar = document.querySelector('.llm-bar').getBoundingClientRect();
      return { text: tabs.map((b) => b.textContent), tops: tabs.map((b) => Math.round(b.getBoundingClientRect().top)),
        model: tabs.map((b) => b.querySelector('.tab-model').getBoundingClientRect().width <= 1),
        inside: tabs.every((b) => b.getBoundingClientRect().right <= bar.right + 0.5), width: document.documentElement.scrollWidth,
        box: (() => { const b = tabs.find((x) => x.getAttribute('aria-pressed') === 'true'); const s = getComputedStyle(b, '::before'); return [getComputedStyle(b).borderBottomWidth, s.width, s.height]; })() };
    });
    assert.deepEqual(r.text, ['ChatGPT · gpt-4o', 'Claude · claude-opus-5-5']);
    assert.deepEqual(r.model, [true, true], 'the model is hidden on a phone (read by screen readers)');
    assert.equal(new Set(r.tops).size, 1, `one row: ${r.tops}`);
    assert.ok(r.inside, 'inside the bar');
    assert.ok(r.width <= 375);
    assert.deepEqual(r.box, ['0px', '12px', '12px'], 'a check box, no underline (that is the period\'s single choice)');
    assertNoJsErrors(page);
  });

  test('phone 375: no "See the latest answer" link (owner, 22 Oct 2026): nothing appears above step 1 when the answers come, so the switches do not move', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await openPage(fresh, t, { viewport: { width: 375, height: 812, mobile: true } });
    await settled(page);
    const r = await page.evaluate(() => ({
      link: !!document.querySelector('.jump-latest'),
      text: document.body.innerText.includes('See the latest answer'),
      next: document.querySelector('.analytics-intro').nextElementSibling?.classList.contains('analytics'),
    }));
    assert.deepEqual(r, { link: false, text: false, next: true });
    assertNoJsErrors(page);
  });
});
