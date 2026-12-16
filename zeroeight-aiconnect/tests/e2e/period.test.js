// ТЗ v5 B: the period over the chart ("7 days · 30 days · All"). It filters the points in the browser (no request),
// lives in the address only ("period=7", "period=30"; All has none), and everything step 4 says follows it: the
// finding and #chart-summary ("… in the last 7 days"), the statistics, the axis, the note, the table of several
// assistants; an empty period says so and offers the way back; the answer popup, its calendar and the PDF work on the
// period's points. Dates are relative to now (the period ends now); the edge itself is pinned in unit/texts.test.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, TEST_TIMEOUT } from './fixture.js';
import { apiCalls, chartQueries, readDialog, dialogGone, signIn } from './ui.js';
import { measureChart, chartViolations, pt } from './chart-geometry.js';

const POINTS_RE = /\/api\/v2\/analytics_data\.json\?/;
const ANSWER_RE = /\/api\/v2\/analytics_data\/\d+\.json$/;
const ZONE = 'Europe/London';
const PHONE = { width: 375, height: 812, mobile: true };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DAY = 864e5;
const ago = (ms) => new Date(Date.now() - ms).toISOString();

// ChatGPT: 6 answers over 40 days (named in 4); 5 in the last 30 days (named in 3); 3 in the last 7 (named in 2).
const gpt = () => [
  pt(9101, ago(40 * DAY), 2, 1), pt(9102, ago(20 * DAY), 3, 1), pt(9103, ago(10 * DAY), null, 0),
  pt(9104, ago(6 * DAY), 1, 1), pt(9105, ago(3 * DAY), null, 0), pt(9106, ago(1 * DAY), 2, 1),
];
// Claude: two answers, 12 and 9 days ago, neither named: none in the last 7 days.
const claude = () => [pt(9201, ago(12 * DAY), null, 0), pt(9202, ago(9 * DAY), null, 0)];

async function openPage(fresh, t, { viewport, query = '?place=12', series = { 1: gpt, 2: claude } } = {}) {
  const ctx = await fresh(t, viewport ? { viewport } : {});
  const { page, mock } = ctx;
  await page.setTimezone(ZONE);
  await signIn(ctx, 2);
  await page.route(/\/api\/v2\/places$/, () => ({ status: 200, body: [{ id: 12, title: 'WOLK', category_id: 2 }] }));
  const all = new Map();
  await page.route(POINTS_RE, (req) => {
    const llm = new URL(req.url).searchParams.get('llm_id');
    const body = series[llm] ? series[llm]() : [];
    for (const p of body) all.set(p.id, p);
    return { status: 200, body };
  });
  await page.route(ANSWER_RE, (req) => {
    const id = Number(req.url.match(/analytics_data\/(\d+)\.json$/)[1]);
    return { status: 200, body: {
      id, created_at: all.get(id)?.created_at ?? ago(DAY),
      mentions: [{ id: 1, context: 'Creamy Basque cheesecake.', position: 1, recognized: { id: 70, category_id: 2, title: `Shop ${id}` } }],
      question: { id: 1, offering_id: 1, text: 'Where can I get the best cheesecake in London?' },
      response_text: `Try Shop ${id}.`,
    } };
  });
  await page.goto(`${mock.base}/admin/analytics${query}`);
  await settled(page);
  return ctx;
}
const settled = (page) => page.waitFor(() => {
  const a = document.querySelector('.chart-area');
  return a && !a.querySelector('.skeleton') && document.querySelector('#chart-summary').textContent !== '';
}, { message: 'step 4 settled' });

// Step 4 as read now.
const step4 = (page) => page.evaluate(() => {
  const one = (q) => document.querySelector(q)?.textContent ?? null;
  const box = document.querySelector('.period');
  return {
    search: location.search,
    period: box && !box.hidden ? [...box.querySelectorAll('button')].map((b) => `${b.textContent}${b.getAttribute('aria-pressed') === 'true' ? ' *' : ''}`) : null,
    finding: one('#chart-standfirst'),
    stats: document.querySelector('#chart-stats .stats-text')?.textContent ?? null,
    latest: one('#latest-meta'),
    summary: one('#chart-summary'),
    points: [...document.querySelectorAll('svg.chart g.pt')].map((g) => g.dataset.id),
    firstLabel: document.querySelector('svg.chart .x-labels text')?.textContent ?? null,
    notice: [...document.querySelectorAll('.chart-area .notice-period p')].map((p) => p.textContent),
    showAll: one('.chart-area .show-all'),
    source: one('.chart-source'),
    key: !!document.querySelector('.chart-key'),
    focus: document.activeElement?.dataset?.period ?? document.activeElement?.className ?? null,
  };
});
const press = async (page, label) => {
  await page.clickText(label, { within: '.period button' });
  await page.waitFor((l) => document.querySelector('.period button[aria-pressed="true"]')?.textContent === l
    && !document.querySelector('.chart-area .skeleton'), { message: `period ${label}` }, label);
};
const shortDay = (page, iso) => page.evaluate((s) => new Date(s).toLocaleString('en-GB', { day: 'numeric', month: 'short' }), iso);

e2eSuite('e2e: the period over the chart (ТЗ v5 B)', (fresh) => {
  test('B.1/B.2: 7 days · 30 days · All — no request; the address, the pressed segment and the focus follow; the finding, #chart-summary, the points and the axis say the period; I1–I8 and G1–G7 hold', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await openPage(fresh, t);
    let s = await step4(page);
    assert.deepEqual(s.period, ['7 days', '30 days', 'All *'], 'All by default');
    assert.equal(s.finding, 'ChatGPT named WOLK in 4 of its 6 answers to this question.');
    assert.equal(s.points.length, 6);
    assert.doesNotMatch(s.search, /period/);
    const latestAll = s.latest;
    const group = await page.evaluate(() => {
      const g = document.querySelector('.period');
      return [g.getAttribute('role'), g.getAttribute('aria-label'), g.closest('.chart-head')?.querySelector('#chart-title') ? 'beside the step 4 label' : 'elsewhere'];
    });
    assert.deepEqual(group, ['group', 'Period', 'beside the step 4 label']);
    page.requests.length = 0;

    await press(page, '7 days');
    s = await step4(page);
    assert.deepEqual(s.period, ['7 days *', '30 days', 'All']);
    assert.match(s.search, /[?&]period=7$/);
    assert.equal(s.focus, '7', 'the focus stays on the pressed segment');
    assert.equal(s.finding, 'ChatGPT named WOLK in 2 of its 3 answers to this question in the last 7 days.');
    assert.match(s.summary, /^ChatGPT named WOLK in 2 of its 3 answers to this question in the last 7 days\. Latest answer \(/);
    assert.deepEqual(s.points, ['9104', '9105', '9106']);
    assert.equal(s.latest, latestAll, 'the latest answer of a period is the latest of all: the preview does not change');
    assert.ok(s.firstLabel.startsWith(await shortDay(page, gpt()[3].created_at)), `the axis starts with the period's first answer (${s.firstLabel})`);
    const m = await page.evaluate(`(${measureChart})('svg.chart', ${JSON.stringify(gpt().slice(3))})`);
    assert.deepEqual(chartViolations(m), [], 'the period\'s chart in harmony');

    await press(page, '30 days');
    s = await step4(page);
    assert.match(s.search, /[?&]period=30$/);
    assert.equal(s.finding, 'ChatGPT named WOLK in 3 of its 5 answers to this question in the last 30 days.');
    assert.equal(s.points.length, 5);

    await press(page, 'All');
    s = await step4(page);
    assert.doesNotMatch(s.search, /period/, 'All has no parameter');
    assert.equal(s.finding, 'ChatGPT named WOLK in 4 of its 6 answers to this question.');
    assert.equal(s.points.length, 6);
    assert.deepEqual(apiCalls(page, 'GET'), [], 'the period sends nothing');
    assertNoJsErrors(page);
  });

  test('B.1: "period=7" survives a reload; "period=14" or "period=all" reads as All and leaves the address', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page, mock } = await openPage(fresh, t, { query: '?place=12&period=7' });
    let s = await step4(page);
    assert.deepEqual(s.period, ['7 days *', '30 days', 'All']);
    assert.equal(s.points.length, 3);
    await page.reload();
    await settled(page);
    s = await step4(page);
    assert.deepEqual([s.period, s.points.length], [['7 days *', '30 days', 'All'], 3]);
    assert.match(s.search, /&period=7$/);
    for (const v of ['14', 'all', '']) {
      await page.goto(`${mock.base}/admin/analytics?place=12&period=${v}`);
      await settled(page);
      s = await step4(page);
      assert.deepEqual(s.period, ['7 days', '30 days', 'All *'], `period=${v}`);
      assert.doesNotMatch(s.search, /period/, `period=${v} leaves the address`);
    }
    assertNoJsErrors(page);
  });

  test('B.2: an empty period — two lines and "Show all answers" instead of the finding, statistics, preview, key, chart and zone line; the button brings All back and focuses it', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await openPage(fresh, t, { query: '?place=12&llm=2&period=7' });
    let s = await step4(page);
    const day = await shortDay(page, claude()[1].created_at);
    assert.deepEqual(s.notice, ['No answers in the last 7 days.', `The latest answer is from ${day}.`]);
    assert.equal(s.showAll, 'Show all answers');
    assert.deepEqual([s.finding, s.stats, s.latest, s.key, s.source, s.points.length], [null, null, null, false, null, 0]);
    assert.equal(s.summary, `No answers in the last 7 days. The latest answer is from ${day}.`);
    assert.deepEqual(s.period, ['7 days *', '30 days', 'All'], 'the segments stay: there is something to show');
    page.requests.length = 0;
    // The keyboard: Enter on the button.
    await page.evaluate(() => document.querySelector('.show-all').focus());
    await page.press('Enter');
    await page.waitFor(() => document.querySelector('svg.chart'), { message: 'all answers drawn' });
    s = await step4(page);
    assert.deepEqual(s.period, ['7 days', '30 days', 'All *']);
    assert.equal(s.focus, 'all', 'the focus on the All segment');
    assert.doesNotMatch(s.search, /period/);
    assert.equal(s.finding, 'Claude did not name WOLK in any of its 2 answers to this question.');
    assert.deepEqual(apiCalls(page, 'GET'), []);
    assertNoJsErrors(page);
  });

  // Review F5: "the last 7 days" are today and the six days before it, in the viewer's zone, from local midnight.
  test('B.2: the edge — an answer 3 minutes after local midnight six days back is in the last 7 days, one 3 minutes before it is not', { timeout: TEST_TIMEOUT }, async (t) => {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: ZONE, year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(new Date()).map((x) => [x.type, Number(x.value)]));
    const utc0 = Date.UTC(parts.year, parts.month - 1, parts.day - 6);
    const midnight = utc0 - Number(new Intl.DateTimeFormat('en-GB', { timeZone: ZONE, hour: 'numeric', hourCycle: 'h23' }).format(new Date(utc0))) * 36e5;
    const at = (ms) => new Date(ms).toISOString();
    const edge = () => [pt(9301, at(midnight - 3 * 60e3), 1, 1), pt(9302, at(midnight + 3 * 60e3), 2, 1), pt(9303, ago(60e3), 3, 1)];
    const { page } = await openPage(fresh, t, { query: '?place=12&period=7', series: { 1: edge } });
    const s = await step4(page);
    assert.deepEqual(s.points, ['9302', '9303']);
    assert.equal(s.finding, 'ChatGPT named WOLK in all 2 of its answers to this question in the last 7 days.');
    assertNoJsErrors(page);
  });

  test('B.3: the popup works on the period\'s points — "Answer 3 of 3", the calendar\'s days, another assistant\'s tab cut the same way, the PDF says "All 5 · last 30 days"', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await openPage(fresh, t, { query: '?place=12&period=7' });
    page.requests.length = 0;
    await page.click('svg.chart g.pt[data-id="9106"]');
    await readDialog(page);
    assert.match(await page.evaluate(() => document.querySelector('#answer-pos .pos-text').textContent), /^Answer 3 of 3 \(latest\)/);
    await page.click('dialog #answer-pos');
    await page.waitFor(() => !document.querySelector('#answer-cal').hidden, { message: 'calendar open' });
    const want = await page.evaluate((list) => [...new Set(list.map((iso) => new Date(iso).toLocaleDateString('en-CA')))], gpt().slice(3).map((p) => p.created_at));
    const shown = await page.evaluate(() => {
      const days = [...document.querySelectorAll('#answer-cal .cal-day')].map((b) => b.dataset.day);
      return { days, month: document.querySelector('#cal-month').textContent };
    });
    for (const d of shown.days) assert.ok(want.includes(d), `the calendar shows ${d}, a day of the period (${want})`);
    assert.ok(shown.days.length >= 1);
    await page.press('Escape'); // closes the calendar only
    // Claude has no answers in the last 7 days: its tab says so (one request for its list, as before).
    await page.click('dialog .popup-tabs .switch-tab[data-llm="2"]');
    await page.waitFor(() => document.querySelector('dialog .notice'), { message: 'Claude empty in the period' });
    assert.equal(await page.evaluate(() => document.querySelector('dialog .notice').textContent), 'Claude has no answers in the last 7 days.');
    assert.deepEqual(chartQueries(page).map((q) => q.llm_id), ['2']);
    await page.press('Escape');
    await dialogGone(page);

    // 30 days: the PDF of all the period's answers says so on its cover.
    await press(page, '30 days');
    await page.evaluate(() => {
      window.prints = [];
      window.print = () => {
        const r = document.getElementById('print-report');
        window.prints.push([...r.querySelectorAll('.pr-facts dt')].map((dt) => `${dt.textContent}: ${dt.nextElementSibling.textContent}`));
      };
    });
    await page.click('svg.chart g.pt[data-id="9106"]');
    await readDialog(page);
    await page.click('dialog .pdf-button');
    await page.waitFor(() => !document.querySelector('#pdf-menu').hidden, { message: 'PDF menu' });
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#pdf-menu button')].map((b) => b.textContent)), ['This answer', 'All 5 answers']);
    await page.clickText('All 5 answers', { within: '#pdf-menu button' });
    await page.waitFor(() => window.prints.length === 1, { timeout: 20000, message: 'printed' });
    const facts = await page.evaluate(() => window.prints[0]);
    assert.ok(facts.includes('Answers: All 5 · last 30 days'), JSON.stringify(facts));
    assertNoJsErrors(page);
  });

  test('B.2 with several assistants: the caption says the period; a row with none in it says so; all empty → the empty period', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await openPage(fresh, t, { query: '?place=12&llm=1,2&period=7' });
    const read = () => page.evaluate(() => {
      const tb = document.querySelector('#chart-compare');
      return tb ? { caption: tb.querySelector('caption').textContent, rows: [...tb.querySelectorAll('tbody tr')].map((tr) => [...tr.children].map((c) => c.textContent)) } : null;
    });
    let c = await read();
    assert.equal(c.caption, 'How often each AI assistant named WOLK in the last 7 days');
    assert.deepEqual(c.rows[0].slice(0, 2), ['ChatGPT', '2 of 3']);
    assert.deepEqual(c.rows[1], ['Claude', 'No answers in the last 7 days']);
    assert.deepEqual((await step4(page)).points, ['9104', '9105', '9106']);
    assert.match((await step4(page)).summary, /Claude has no answers in the last 7 days\.$/);
    await press(page, '30 days');
    c = await read();
    assert.equal(c.caption, 'How often each AI assistant named WOLK in the last 30 days');
    assert.deepEqual(c.rows[1].slice(0, 3), ['Claude', '0 of 2', '—']);
    assert.equal((await step4(page)).points.length, 7);
    await page.close();

    const { page: p2 } = await openPage(fresh, t, { query: '?place=12&llm=1,2&period=7', series: { 1: claude, 2: claude } });
    const s = await step4(p2);
    assert.equal(s.notice[0], 'No answers in the last 7 days.');
    assert.equal(await p2.evaluate(() => document.querySelector('#chart-compare')), null);
    assertNoJsErrors(p2);
  });

  test('B.1 layout: one row with the step 4 label, the rule under the whole row; 32px segments with a mouse, 44px on a phone, no sideways scroll', { timeout: TEST_TIMEOUT }, async (t) => {
    for (const viewport of [null, PHONE]) {
      const { page } = await openPage(fresh, t, { viewport });
      const r = await page.evaluate(() => {
        const head = document.querySelector('.chart-head').getBoundingClientRect();
        const title = document.querySelector('#chart-title').getBoundingClientRect();
        const btns = [...document.querySelectorAll('.period-btn')].map((b) => b.getBoundingClientRect());
        const cs = getComputedStyle(document.querySelector('.chart-head'));
        const bs = getComputedStyle(document.querySelector('.period-btn'));
        return {
          rule: [cs.borderBottomWidth, getComputedStyle(document.querySelector('#chart-title')).borderBottomWidth],
          sameRow: btns.every((b) => b.bottom > title.top && b.top < head.bottom),
          right: Math.abs(btns.at(-1).right - head.right) <= 1,
          inside: btns.every((b) => b.bottom <= head.bottom + 0.5),
          heights: btns.map((b) => Math.round(b.height)),
          font: [bs.fontSize, bs.lineHeight],
          headH: Math.round(head.height),
          width: document.documentElement.scrollWidth,
        };
      });
      assert.deepEqual(r.rule, ['1px', '0px'], 'the rule under the row, not under the label');
      assert.ok(r.sameRow && r.right && r.inside, JSON.stringify(r));
      assert.deepEqual(r.heights, viewport ? [44, 44, 44] : [32, 32, 32]);
      assert.deepEqual(r.font, ['13px', '18px']);
      assert.equal(r.headH, 25, 'as tall as the label with its padding and rule: no extra height');
      assert.ok(r.width <= (viewport ? 375 : 1280));
      assertNoJsErrors(page);
      await page.close();
    }
  });

  test('B: hover and focus on the segments send nothing; a press sends nothing either', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await openPage(fresh, t);
    page.requests.length = 0;
    const centres = await page.evaluate(() => [...document.querySelectorAll('.period-btn')].map((el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }));
    for (const [x, y] of centres) await page.hoverAt(x, y);
    await page.evaluate(() => { for (const el of document.querySelectorAll('.period-btn')) el.focus(); });
    await page.press('Enter'); // on All, already pressed
    await page.evaluate(() => document.querySelector('.period-btn').focus());
    await page.press(' ');
    await sleep(300);
    assert.match(await page.evaluate(() => location.search), /period=7$/);
    assert.deepEqual(apiCalls(page, 'GET'), []);
    assertNoJsErrors(page);
  });
});
