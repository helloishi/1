// The answer popup v3, package P2 (ТЗ v3 Г and Д; owner's decisions 4 and 5 of 21 Oct 2026): the strip of this
// question's answers on top of the popup, walked with ‹ ›, ←/→ or a press on a dot, and the assistant tabs inside
// the popup. The hard rule: GET /analytics_data/<id>.json only on an explicit action for that answer, exactly one per
// action, none on hover or focus, none ahead; an answer loaded once is never asked again while the popup is open;
// another assistant's answers come from the same GET /analytics_data.json the page makes. Late responses never
// overwrite a newer choice. The page under the popup never changes.
// Seed: company 2 → "The Ned" (12), "Dog-friendly" (1), question 1; llm 1 = ChatGPT gpt-4o, llm 2 = Claude
// claude-opus-5-5 (both active). Points and answers are stubbed; dates in Europe/Moscow (GMT+3).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, TEST_TIMEOUT } from './fixture.js';
import { waitChart, apiCalls, readDialog, dialogGone, signIn, clickPoint, readAnalytics } from './ui.js';

const POINTS_RE = /\/api\/v2\/analytics_data\.json\?/;
const ANSWER_RE = /\/api\/v2\/analytics_data\/\d+\.json$/;
const ZONE = 'Europe/Moscow';
const DESK = { width: 1440, height: 900 };
const PHONE = { width: 375, height: 812, mobile: true };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const pt = (id, created_at, min_position, mentions_count) => ({ id, created_at, min_position, mentions_count });
// ChatGPT: five answers (the owner's screen 20.jpg has five); Claude: three, one of them a tie for the 4th.
const GPT = [
  pt(9101, '2026-10-15T06:12:00Z', null, 0), pt(9102, '2026-10-17T09:00:00Z', 3, 1), pt(9103, '2026-10-19T09:00:00Z', null, 1),
  pt(9104, '2026-10-20T12:00:00Z', 2, 1), pt(9105, '2026-10-21T19:16:00Z', 1, 1),
];
const CLAUDE = [pt(9201, '2026-10-20T11:00:00Z', 4, 1), pt(9202, '2026-10-20T13:00:00Z', null, 0), pt(9203, '2026-10-21T08:00:00Z', 6, 1)];

const idOf = (url) => Number(url.match(/(\d+)\.json$/)[1]);
const answer = (id) => {
  const p = [...GPT, ...CLAUDE].find((x) => x.id === id);
  return {
    id, created_at: p?.created_at ?? '2026-10-20T12:00:00Z',
    question: { id: 1, offering_id: 1, text: 'Which hotels in London are best for dog-friendly?' },
    response_text: `Answer ${id}.\n\n1. **Shop ${id}**: first.\n\n2. **The Ned**: second.`,
    mentions: [
      { id: 1, position: 1, context: 'first.', recognized: { id: id * 10 + 1, category_id: 1, title: `Shop ${id}` } },
      { id: 2, position: 2, context: 'second.', recognized: { id: 77, category_id: 1, title: 'The Ned' } },
    ],
  };
};

// Company 2's analytics page with the points of both assistants and the answers stubbed. `points(llm)` and
// `detail(id)` may replace them (a function may wait, to make a response slow).
async function navPage(fresh, t, { viewport = DESK, points = (llm) => (llm === 2 ? CLAUDE : GPT), detail = async (id) => ({ status: 200, body: answer(id) }) } = {}) {
  const ctx = await fresh(t, { viewport });
  const { page } = ctx;
  await page.setTimezone(ZONE);
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await signIn(ctx, 2);
  await page.route(POINTS_RE, async (req) => {
    const body = await points(Number(new URL(req.url).searchParams.get('llm_id')));
    return body && body.status ? body : { status: 200, body };
  });
  await page.route(ANSWER_RE, (req) => detail(idOf(req.url)));
  await page.goto(`${ctx.mock.base}/admin/analytics?place=12`);
  await waitChart(page, { place: 12, offering: 1, question: 1, llm: 1 });
  page.requests.length = 0;
  return ctx;
}
const answerCalls = (page) => apiCalls(page, 'GET', /^\/analytics_data\/\d+\.json$/).map((c) => idOf(c.path));
const pointCalls = (page) => apiCalls(page, 'GET', /^\/analytics_data\.json$/).map((c) => Number(c.query.llm_id));

// The popup's top and headline as shown now (no waiting).
const top = (page) => page.evaluate(() => {
  const d = document.querySelector('dialog.answer-dialog');
  if (!d?.open) return null;
  const cols = d.querySelector('.answer-cols');
  return {
    title: d.querySelector('#answer-title').textContent,
    tabs: [...d.querySelectorAll('.popup-tabs .switch-tab')].map((b) => `${b.textContent}${b.getAttribute('aria-pressed') === 'true' ? ' *' : ''}`),
    pos: d.querySelector('.answer-nav #answer-pos .pos-text')?.textContent ?? null,
    prev: d.querySelector('.answer-nav .nav-prev')?.getAttribute('aria-disabled') ?? null,
    next: d.querySelector('.answer-nav .nav-next')?.getAttribute('aria-disabled') ?? null,
    dots: [...d.querySelectorAll('svg.strip g.sp')].map((g) => g.dataset.id),
    current: [...d.querySelectorAll('svg.strip g.sp[aria-current="true"]')].map((g) => g.dataset.id),
    tabbable: [...d.querySelectorAll('svg.strip g.sp[tabindex="0"]')].map((g) => g.dataset.id),
    notice: d.querySelector('.answer-nav .notice')?.textContent ?? null,
    navError: d.querySelector('.answer-nav .error-block p')?.textContent ?? null,
    navLoading: d.querySelector('.answer-nav .loading-line')?.textContent ?? null,
    // ТЗ v5 G 14/15: no "assistant · time" line; the visible title is "Answer" with the tabs (the rest sr-only); the
    // zone is read after the position.
    who: d.querySelector('.headline-who')?.textContent ?? null,
    visibleTitle: [...d.querySelector('#answer-title').childNodes].filter((n) => !n.classList?.contains('sr-only')).map((n) => n.textContent).join(''),
    zone: d.querySelector('.answer-nav #answer-pos .pos-zone')?.textContent ?? null,
    ours: d.querySelector('.dialog-ours').hidden ? null : d.querySelector('.dialog-ours').textContent,
    loading: d.querySelector('.answer-headline .loading-line')?.textContent ?? null,
    busy: cols.getAttribute('aria-busy'),
    dim: cols.classList.contains('is-loading'),
    colsHidden: cols.hidden,
    first: d.querySelector('ol.mentions .mention-jump')?.firstChild.textContent ?? null,
    status: d.querySelector('#answer-status').textContent,
    focus: document.activeElement === d ? 'dialog'
      : document.activeElement?.matches('g.sp') ? `dot ${document.activeElement.dataset.id}`
        : document.activeElement?.matches('.nav-arrow') ? document.activeElement.getAttribute('aria-label')
          : document.activeElement?.matches('.switch-tab') ? `tab ${document.activeElement.dataset.llm}`
            : document.activeElement?.tagName ?? null,
  };
});
// Waits until answer `id` is drawn (its first business is "Shop <id>") and nothing is loading.
const shown = (page, id) => page.waitFor((n) => {
  const d = document.querySelector('dialog.answer-dialog');
  return d && !d.querySelector('.skeleton') && !d.querySelector('.answer-cols[aria-busy]')
    && d.querySelector('ol.mentions .mention-jump')?.firstChild.textContent === `Shop ${n}`;
}, { message: `answer ${id} not drawn` }, id);
const when = (page, iso) => page.evaluate((s) => new Date(s).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }), iso);
// A real key event with modifiers or auto-repeat (CDP), on the focused element.
const key = (page, k, { repeat = false, modifiers = 0 } = {}) => {
  const code = { ArrowLeft: 37, ArrowRight: 39 }[k];
  const base = { key: k, code: k, windowsVirtualKeyCode: code, nativeVirtualKeyCode: code, modifiers };
  return page.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', autoRepeat: repeat, ...base })
    .then(() => page.send('Input.dispatchKeyEvent', { type: 'keyUp', ...base }));
};
// Centre of an element in the viewport.
const centre = (page, sel) => page.waitFor((s) => {
  const el = document.querySelector(s);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}, { message: `${sel} not found` }, sel);

e2eSuite('e2e: answer popup v3 — the strip and the assistant tabs (ТЗ v3 Г, Д)', (fresh) => {
  test('Г.2: the popup opens on its answer in the strip — five dots, the open one ringed and current, "Answer 4 of 5 · …", ‹ › live; one request', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await navPage(fresh, t);
    await clickPoint(page, 3);
    await shown(page, 9104);
    const s = await top(page);
    assert.equal(s.title, 'Answer from ChatGPT');
    assert.deepEqual(s.tabs, ['ChatGPT · gpt-4o *', 'Claude · claude-opus-5-5']);
    assert.equal(s.pos, `Answer 4 of 5 · ${await when(page, GPT[3].created_at)}`);
    assert.deepEqual(s.dots, GPT.map((p) => String(p.id)));
    assert.deepEqual([s.current, s.tabbable], [['9104'], ['9104']], 'one current dot, the only one in the Tab order');
    assert.deepEqual([s.prev, s.next], ['false', 'false']);
    assert.deepEqual(answerCalls(page), [9104]);
    assert.deepEqual(pointCalls(page), [], 'the strip is the chart\'s own points: no request');
    const look = await page.evaluate(() => {
      const d = document.querySelector('dialog.answer-dialog');
      const strip = d.querySelector('svg.strip');
      const cur = strip.querySelector('g.sp[aria-current] ');
      const cs = (el) => getComputedStyle(el);
      return {
        label: strip.getAttribute('aria-label'), role: strip.getAttribute('role'),
        dotLabel: cur.getAttribute('aria-label'), title: cur.querySelector('title').textContent,
        ring: [cur.querySelector('.ring').getAttribute('r'), cs(cur.querySelector('.ring')).stroke],
        fills: [...strip.querySelectorAll('g.sp:not([aria-current]) .dot')].map((c) => cs(c).fill),
        cls: strip.getAttribute('class'), line: cs(strip.querySelector('polyline.line')).stroke, hollow: cs(strip.querySelector('g.sp-not .dot')).stroke,
        axes: strip.querySelectorAll('text').length,
        arrows: [...d.querySelectorAll('.nav-arrow')].map((b) => [b.getAttribute('aria-label'), b.textContent, Math.round(b.getBoundingClientRect().width), Math.round(b.getBoundingClientRect().height)]),
        order: [...d.querySelector('.dialog-top').children].map((c) => c.className),
        inside: (() => { const a = d.getBoundingClientRect(), b = strip.getBoundingClientRect(); return b.left >= a.left && b.right <= a.right; })(),
      };
    });
    assert.equal(look.label, "ChatGPT's answers to this question");
    assert.equal(look.role, 'group');
    assert.equal(look.dotLabel, 'Answer 4 of 5, 20 Oct 2026, 15:00 (GMT+3): named 2nd', 'the chart\'s own point label');
    assert.equal(look.title, look.dotLabel);
    assert.deepEqual(look.ring, ['8', 'rgb(20, 20, 19)'], 'the open answer: an ink ring r 8');
    // ТЗ v6 §2: in ChatGPT's colour (--series-1 #5188CD): hollow = not named (paper, a ring in it), filled = named.
    assert.deepEqual(look.fills, ['rgb(250, 249, 246)', 'rgb(81, 136, 205)', 'rgb(81, 136, 205)', 'rgb(81, 136, 205)'], 'hollow = not named, filled in the assistant\'s colour = named');
    assert.deepEqual([look.cls, look.line, look.hollow], ['strip series-1', 'rgb(81, 136, 205)', 'rgb(81, 136, 205)']);
    // The Claude tab: the strip is drawn again in Claude's colour (--series-2 #D26E00), the accent nowhere.
    await page.click('dialog .popup-tabs [data-llm="2"]');
    await page.waitFor(() => document.querySelector('dialog svg.strip.series-2 g.sp'), { message: 'Claude\'s strip' });
    const claude = await page.evaluate(() => {
      const strip = document.querySelector('dialog svg.strip');
      const cs = (el) => getComputedStyle(el);
      return { named: [...new Set([...strip.querySelectorAll('g.sp-named .dot')].map((c) => cs(c).fill))],
        not: [...new Set([...strip.querySelectorAll('g.sp-not .dot')].map((c) => cs(c).stroke))],
        line: [...new Set([...strip.querySelectorAll('polyline.line')].map((l) => cs(l).stroke))] };
    });
    // (Claude's ranked answers, 4th and 6th, have a not-named one between them: no line.)
    assert.deepEqual(claude, { named: ['rgb(210, 110, 0)'], not: ['rgb(210, 110, 0)'], line: [] }, 'Claude: --series-2');
    assert.equal(look.axes, 0, 'no axes or labels');
    assert.deepEqual(look.arrows, [['Previous answer', '‹', 44, 44], ['Next answer', '›', 44, 44]]);
    assert.deepEqual(look.order, ['dialog-head', 'popup-tabs', 'answer-nav']);
    assert.equal(look.inside, true);
    assertNoJsErrors(page);
  });

  test('Г acceptance 10: hover and focus on the strip dots, the arrows and the tabs send nothing; each press sends exactly one request', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await navPage(fresh, t);
    await clickPoint(page, 2);
    await shown(page, 9103);
    assert.deepEqual(answerCalls(page), [9103], 'opening is one request');
    const spots = await page.evaluate(() => [...document.querySelectorAll('dialog svg.strip g.sp .dot, dialog .nav-arrow, dialog .popup-tabs .switch-tab')]
      .map((el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }));
    assert.equal(spots.length, 5 + 2 + 2);
    for (const s of spots) { await page.hoverAt(s.x, s.y); await sleep(30); }
    await page.evaluate(() => document.querySelectorAll('dialog svg.strip g.sp, dialog .nav-arrow, dialog .popup-tabs .switch-tab').forEach((el) => el.focus()));
    // Tab through the whole top too: focus alone never loads.
    await page.evaluate(() => document.querySelector('dialog.answer-dialog').focus());
    for (let i = 0; i < 6; i++) await page.press('Tab');
    await sleep(300);
    assert.deepEqual(answerCalls(page), [9103], 'nothing on hover or focus');
    assert.deepEqual(pointCalls(page), []);
    // A real click on a strip dot: one request, for that answer.
    await page.click('dialog svg.strip g.sp[data-id="9105"] .dot');
    await shown(page, 9105);
    assert.deepEqual(answerCalls(page), [9103, 9105]);
    assert.equal((await top(page)).focus, 'dot 9105', 'from a dot, the focus is on the new current dot');
    // A click on ‹: one request; the focus stays on the arrow.
    await page.click('dialog .nav-prev');
    await shown(page, 9104);
    assert.deepEqual(answerCalls(page), [9103, 9105, 9104]);
    assert.equal((await top(page)).focus, 'Previous answer');
    assertNoJsErrors(page);
  });

  test('Г acceptance 11: → opens the next answer with exactly one request; at the latest › says aria-disabled and sends nothing; ← back to a loaded answer sends nothing', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await navPage(fresh, t);
    await clickPoint(page, 3);
    await shown(page, 9104);
    await page.press('ArrowRight');
    await shown(page, 9105);
    let s = await top(page);
    assert.equal(s.pos, `Answer 5 of 5 (latest) · ${await when(page, GPT[4].created_at)}`);
    assert.deepEqual([s.prev, s.next], ['false', 'true']);
    assert.deepEqual(s.current, ['9105']);
    assert.equal(s.ours, 'Your business was named 1st');
    assert.equal(s.status, 'Answer 5 of 5 (latest), 21 Oct 2026, 22:16 (GMT+3): named 1st', 'the move is said to screen readers');
    assert.deepEqual(answerCalls(page), [9104, 9105]);
    // At the end: the key and the arrow do nothing; the arrow keeps its focus.
    await page.press('ArrowRight');
    await page.click('dialog .nav-next');
    await sleep(300);
    s = await top(page);
    assert.deepEqual([s.current, s.focus], [['9105'], 'Next answer']);
    assert.equal(await page.evaluate(() => document.querySelector('dialog .nav-next').disabled), false, 'aria-disabled, not disabled: the focus stays');
    assert.deepEqual(answerCalls(page), [9104, 9105]);
    // Back: both answers come from memory.
    await page.press('ArrowLeft');
    await shown(page, 9104);
    assert.equal((await top(page)).pos, `Answer 4 of 5 · ${await when(page, GPT[3].created_at)}`);
    await page.press('ArrowRight');
    await shown(page, 9105);
    assert.deepEqual(answerCalls(page), [9104, 9105], 'no request for an answer already loaded');
    // To the first one: ‹ is then aria-disabled.
    for (let i = 0; i < 4; i++) { await page.press('ArrowLeft'); await sleep(50); }
    await shown(page, 9101);
    s = await top(page);
    assert.deepEqual([s.prev, s.next, s.pos.startsWith('Answer 1 of 5 · ')], ['true', 'false', true]);
    assert.deepEqual(answerCalls(page).slice(2).sort(), [9101, 9102, 9103], 'one request per answer stepped onto');
    assertNoJsErrors(page);
  });

  test('Г acceptance 12: a slow answer A, then a fast B — B is drawn and stays; A, when it comes, is kept but never drawn; back to A asks nothing', { timeout: TEST_TIMEOUT }, async (t) => {
    let release;
    const gate = new Promise((r) => { release = r; });
    const { page } = await navPage(fresh, t, { detail: async (id) => {
      if (id === 9103) await gate;
      return { status: 200, body: answer(id) };
    } });
    await clickPoint(page, 4);
    await shown(page, 9105);
    await page.click('dialog svg.strip g.sp[data-id="9103"] .dot'); // A: slow
    await page.waitFor(() => document.querySelector('dialog .answer-headline .loading-line'), { message: 'A loading' });
    await page.click('dialog svg.strip g.sp[data-id="9102"] .dot'); // B: fast
    await shown(page, 9102);
    release();
    for (let i = 0; i < 20 && answerCalls(page).length < 3; i++) await sleep(50);
    await sleep(400);
    let s = await top(page);
    assert.equal(s.first, 'Shop 9102', 'B stays');
    assert.equal(s.pos.startsWith('Answer 2 of 5 · '), true);
    assert.equal(s.ours, 'Your business was named 3rd');
    assert.deepEqual([s.loading, s.busy, s.dim], [null, null, false], 'no loading line left behind by A');
    assert.deepEqual(answerCalls(page), [9105, 9103, 9102]);
    await page.press('ArrowRight');
    await shown(page, 9103);
    assert.deepEqual(answerCalls(page), [9105, 9103, 9102], 'A came late but was kept: no second request');
    s = await top(page);
    assert.equal(s.ours, 'Your business was named, not ranked');
    assertNoJsErrors(page);
  });

  test('Г acceptance 13: while the next answer loads the columns are busy and dimmed, and the headline already shows its date and result; pressing the same answer again waits for the same request', { timeout: TEST_TIMEOUT }, async (t) => {
    let release;
    const gate = new Promise((r) => { release = r; });
    const { page } = await navPage(fresh, t, { detail: async (id) => {
      if (id === 9102) await gate;
      return { status: 200, body: answer(id) };
    } });
    await clickPoint(page, 2);
    await shown(page, 9103);
    await page.press('ArrowLeft');
    await page.waitFor(() => document.querySelector('dialog .answer-headline .loading-line'), { message: 'loading line' });
    const s = await top(page);
    assert.equal(s.loading, 'Loading the answer…');
    assert.deepEqual([s.busy, s.dim], ['true', true]);
    assert.equal(s.ours, 'Your business was named 3rd', 'the result of the new point, at once');
    // ТЗ v5 G 15: the time once, in the position (at once, from the point), its zone read after it.
    assert.match(s.pos, new RegExp(`· ${await when(page, GPT[1].created_at)}$`));
    assert.equal(s.zone, ' GMT+3, choose a day');
    assert.equal(s.who, null);
    assert.equal(s.first, 'Shop 9103', 'the old content stays under the dim');
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('dialog .answer-col-list')).opacity), '0.45');
    // Away and back while it is still on its way: still one request for it.
    await page.press('ArrowRight');
    await shown(page, 9103);
    await page.press('ArrowLeft');
    release();
    await shown(page, 9102);
    assert.deepEqual(answerCalls(page), [9103, 9102]);
    assertNoJsErrors(page);
  });

  test('Г acceptance 14: a held → (auto-repeat) sends nothing; Alt/Shift/Ctrl+← do not move; ←/→ on the tabs do not move', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await navPage(fresh, t);
    await clickPoint(page, 2);
    await shown(page, 9103);
    await key(page, 'ArrowRight', { repeat: true });
    await key(page, 'ArrowRight', { repeat: true });
    await key(page, 'ArrowLeft', { modifiers: 8 }); // Shift
    await key(page, 'ArrowLeft', { modifiers: 2 }); // Ctrl
    // Alt+← is the browser's Back: sent as a DOM event, so the test page stays.
    await page.evaluate(() => document.querySelector('dialog.answer-dialog').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', altKey: true, bubbles: true, cancelable: true })));
    await page.evaluate(() => document.querySelector('dialog .popup-tabs .switch-tab').focus());
    await page.press('ArrowRight');
    await page.press('ArrowLeft');
    await sleep(300);
    assert.deepEqual((await top(page)).current, ['9103']);
    assert.deepEqual(answerCalls(page), [9103]);
    assertNoJsErrors(page);
  });

  test('Г.3 keyboard on the strip: ←/→ on a dot open the neighbour and the focus follows; Home/End the first and the latest; Enter on the open one sends nothing', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await navPage(fresh, t);
    await page.evaluate(() => document.querySelectorAll('svg.chart g.pt')[2].focus());
    await page.press('Enter');
    await shown(page, 9103);
    // Tab from the dialog: Save as PDF, Close, the two tabs, the position (ТЗ v4 3), ‹, then the current dot.
    for (let i = 0; i < 7; i++) await page.press('Tab');
    assert.equal((await top(page)).focus, 'dot 9103');
    await page.press('Enter');
    await page.press(' ');
    await sleep(200);
    assert.deepEqual(answerCalls(page), [9103], 'Enter and Space on the open answer: nothing to load');
    await page.press('ArrowRight');
    await shown(page, 9104);
    assert.deepEqual([(await top(page)).focus, (await top(page)).tabbable], ['dot 9104', ['9104']]);
    await page.press('End');
    await shown(page, 9105);
    assert.equal((await top(page)).focus, 'dot 9105');
    await page.press('Home');
    await shown(page, 9101);
    assert.equal((await top(page)).focus, 'dot 9101');
    await page.press('ArrowLeft'); // the first: stays
    await sleep(200);
    assert.deepEqual(answerCalls(page), [9103, 9104, 9105, 9101]);
    // A keyboard ring on the focused dot (CSS only).
    assert.equal(await page.evaluate(() => getComputedStyle(document.activeElement.querySelector('.ring')).strokeWidth), '2px');
    // Focus in the list when → is pressed: the list is rebuilt, the focus goes to the dialog, ←/→ still work.
    await page.evaluate(() => document.querySelector('dialog .mention-jump').focus());
    await page.press('ArrowRight');
    await shown(page, 9102);
    assert.equal((await top(page)).focus, 'dialog');
    await page.press('ArrowLeft');
    await shown(page, 9101);
    assertNoJsErrors(page);
  });

  test('Д acceptance 16: Claude\'s tab — one points request, then one detail for its answer closest in time (a tie goes to the earlier); back to ChatGPT asks nothing', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await navPage(fresh, t);
    await clickPoint(page, 3); // 9104, 20 Oct 12:00Z: Claude has 11:00Z and 13:00Z, both an hour away
    await shown(page, 9104);
    await page.click('dialog .popup-tabs .switch-tab[data-llm="2"]');
    await shown(page, 9201);
    let s = await top(page);
    assert.deepEqual(pointCalls(page), [2]);
    assert.deepEqual(answerCalls(page), [9104, 9201], 'the tie goes to the earlier answer');
    const q = apiCalls(page, 'GET', /^\/analytics_data\.json$/)[0].query;
    assert.deepEqual(q, { place_id: '12', question_id: '1', llm_id: '2' }, 'the same call the page makes');
    assert.equal(s.title, 'Answer from Claude');
    assert.deepEqual(s.tabs, ['ChatGPT · gpt-4o', 'Claude · claude-opus-5-5 *']);
    assert.deepEqual(s.dots, CLAUDE.map((p) => String(p.id)), 'the strip is rebuilt for Claude');
    assert.equal(s.pos, `Answer 1 of 3 · ${await when(page, CLAUDE[0].created_at)}`);
    assert.deepEqual([s.who, s.zone, s.visibleTitle], [null, ' GMT+3, choose a day', 'Answer'], 'ТЗ v5 G 14/15: the tab names the assistant, the position the time');
    assert.equal(s.ours, 'Your business was named 4th');
    assert.equal(s.focus, 'tab 2', 'the focus stays on the tab');
    assert.equal(await page.evaluate(() => document.querySelector('dialog svg.strip').getAttribute('aria-label')), "Claude's answers to this question");
    // Walk Claude's answers: one request each, ← → work on the new strip.
    await page.evaluate(() => document.querySelector('dialog.answer-dialog').focus());
    await page.press('ArrowRight');
    await shown(page, 9202);
    // Back to ChatGPT: its points are in memory; closest to 13:00Z is 9104 (12:00Z), already loaded.
    await page.click('dialog .popup-tabs .switch-tab[data-llm="1"]');
    await shown(page, 9104);
    s = await top(page);
    assert.equal(s.title, 'Answer from ChatGPT');
    assert.deepEqual(s.dots, GPT.map((p) => String(p.id)));
    assert.deepEqual(pointCalls(page), [2], 'no request for ChatGPT\'s points');
    assert.deepEqual(answerCalls(page), [9104, 9201, 9202], 'no request for an answer already loaded');
    // A press on the tab already chosen does nothing.
    await page.click('dialog .popup-tabs .switch-tab[data-llm="1"]');
    await page.click('dialog .popup-tabs .switch-tab[data-llm="2"]');
    await shown(page, 9201); // closest to 9104 again: the tie, the earlier one
    assert.deepEqual([pointCalls(page), answerCalls(page)], [[2], [9104, 9201, 9202]], 'Claude again: all from memory');
    assertNoJsErrors(page);
  });

  test('Б.4/Б acceptance 6: after walking and switching assistants, Esc closes; the focus is on the point that opened it; the page is as it was', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await navPage(fresh, t);
    const before = await readAnalytics(page);
    const summary = await page.evaluate(() => document.querySelector('#chart-summary').textContent);
    const url = await page.evaluate(() => location.href);
    await clickPoint(page, 1);
    await shown(page, 9102);
    await page.press('ArrowRight');
    await shown(page, 9103);
    await page.click('dialog .popup-tabs .switch-tab[data-llm="2"]');
    await shown(page, 9201);
    await page.press('Escape');
    await dialogGone(page);
    assert.equal(await page.evaluate(() => document.activeElement?.matches('svg.chart g.pt') && document.activeElement.dataset.id), '9102');
    const after = await readAnalytics(page);
    assert.deepEqual(after.llms, before.llms, 'the page\'s assistant tab is unchanged');
    assert.deepEqual(after.points, before.points, 'the chart is unchanged');
    assert.equal(await page.evaluate(() => location.href), url);
    assert.equal(await page.evaluate(() => document.querySelector('#chart-summary').textContent), summary);
    assert.deepEqual(pointCalls(page), [2], 'the page did not reload its chart');
    assertNoJsErrors(page);
  });

  test('Д acceptance 17: an assistant without answers — the popup stays, says so in the strip row, no columns and no result; the tabs bring the answer back without a request', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await navPage(fresh, t, { points: (llm) => (llm === 2 ? [] : GPT) });
    await clickPoint(page, 4);
    await shown(page, 9105);
    await page.click('dialog .popup-tabs .switch-tab[data-llm="2"]');
    await page.waitFor(() => document.querySelector('dialog .answer-nav .notice'), { message: 'no-answers notice' });
    let s = await top(page);
    assert.equal(s.notice, "Claude hasn't answered this question yet.");
    assert.deepEqual([s.pos, s.prev, s.next, s.dots.length], [null, null, null, 0], 'no position, arrows or strip');
    assert.equal(s.colsHidden, true);
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('dialog .answer-cols')).display), 'none');
    assert.equal(s.ours, null, 'no result');
    assert.equal(s.who, null, 'ТЗ v5 G 15: no assistant line; the pressed tab names it');
    assert.equal(s.visibleTitle, 'Answer');
    assert.equal(s.title, 'Answer from Claude');
    assert.equal(await page.evaluate(() => document.querySelector('dialog.answer-dialog').open), true);
    assert.equal(await page.evaluate(() => document.querySelector('dialog .pdf-button').getAttribute('aria-disabled')), 'true', 'nothing to save: Save as PDF waits');
    await page.click('dialog .pdf-button');
    assert.equal(await page.evaluate(() => document.querySelector('#pdf-menu').hidden), true, 'and opens no menu');
    await page.evaluate(() => document.querySelector('dialog.answer-dialog').focus());
    await page.press('ArrowLeft');
    await sleep(200);
    assert.deepEqual(answerCalls(page), [9105]);
    await page.click('dialog .popup-tabs .switch-tab[data-llm="1"]');
    await shown(page, 9105);
    s = await top(page);
    assert.deepEqual([s.colsHidden, s.ours, s.current], [false, 'Your business was named 1st', ['9105']]);
    assert.equal(await page.evaluate(() => document.querySelector('dialog .pdf-button').getAttribute('aria-disabled')), 'false');
    assert.deepEqual([pointCalls(page), answerCalls(page)], [[2], [9105]]);
    assertNoJsErrors(page);
  });

  test('Д.5 errors: Claude\'s points fail — "Couldn\'t load the answers" with Try again in the strip row, no columns; Try again loads them; a failed answer retries its own id only', { timeout: TEST_TIMEOUT }, async (t) => {
    let failPoints = 1;
    let failAnswer = 1;
    const { page } = await navPage(fresh, t, {
      points: (llm) => (llm === 2 && failPoints-- > 0 ? { status: 500, body: { error: 'boom' } } : llm === 2 ? CLAUDE : GPT),
      detail: async (id) => (id === 9203 && failAnswer-- > 0 ? { status: 500, body: { error: 'boom' } } : { status: 200, body: answer(id) }),
    });
    await clickPoint(page, 4);
    await shown(page, 9105);
    await page.click('dialog .popup-tabs .switch-tab[data-llm="2"]');
    await page.waitFor(() => document.querySelector('dialog .answer-nav .error-block'), { message: 'points error' });
    let s = await top(page);
    assert.equal(s.navError, "Couldn't load the answers");
    assert.deepEqual([s.colsHidden, s.ours, s.dots.length], [true, null, 0]);
    await page.clickText('Try again', { within: 'dialog .answer-nav button' });
    // closest to 21 Oct 19:16Z is 9203 (21 Oct 08:00Z), which fails once
    await page.waitFor(() => document.querySelector('dialog .answer-cols .error-block'), { message: 'answer error' });
    s = await top(page);
    assert.deepEqual(s.dots, CLAUDE.map((p) => String(p.id)));
    assert.equal(s.ours, 'Your business was named 6th', 'the result stays: it is from the point');
    assert.deepEqual(pointCalls(page), [2, 2]);
    await page.clickText('Try again', { within: 'dialog .answer-cols button' });
    await shown(page, 9203);
    assert.deepEqual(answerCalls(page), [9105, 9203, 9203]);
    assertNoJsErrors(page);
  });

  test('Д stale guard: Claude\'s slow points, then back to ChatGPT at once — the late list is kept, never drawn; Claude again asks nothing', { timeout: TEST_TIMEOUT }, async (t) => {
    let release;
    const gate = new Promise((r) => { release = r; });
    const { page } = await navPage(fresh, t, { points: async (llm) => { if (llm === 2) await gate; return llm === 2 ? CLAUDE : GPT; } });
    await clickPoint(page, 3);
    await shown(page, 9104);
    await page.click('dialog .popup-tabs .switch-tab[data-llm="2"]');
    await page.waitFor(() => document.querySelector('dialog .answer-nav .loading-line'), { message: 'Loading answers…' });
    let s = await top(page);
    assert.deepEqual([s.navLoading, s.busy, s.dim, s.ours], ['Loading answers…', 'true', true, null]);
    await page.click('dialog .popup-tabs .switch-tab[data-llm="1"]');
    await shown(page, 9104);
    release();
    for (let i = 0; i < 20 && pointCalls(page).length < 1; i++) await sleep(50);
    await sleep(400);
    s = await top(page);
    assert.deepEqual([s.title, s.dots, s.current, s.first], ['Answer from ChatGPT', GPT.map((p) => String(p.id)), ['9104'], 'Shop 9104']);
    assert.deepEqual(answerCalls(page), [9104], 'no detail for Claude was asked');
    await page.click('dialog .popup-tabs .switch-tab[data-llm="2"]');
    await shown(page, 9201);
    assert.deepEqual(pointCalls(page), [2], 'Claude\'s late list was kept');
    assertNoJsErrors(page);
  });

  // Review (mutation): without `state.seq += 1` in switchLlm the whole suite passed, and a slow ChatGPT answer that
  // came after the Claude tab was pressed was drawn under "Answer from Claude".
  test('Д stale guard: ChatGPT\'s answer still on its way, then the Claude tab — it is kept, never drawn under Claude (Claude without answers; Claude\'s answers slower still)', { timeout: TEST_TIMEOUT }, async (t) => {
    for (const claudeCase of ['empty', 'slow']) {
      let releaseDetail, releasePoints;
      const detailGate = new Promise((r) => { releaseDetail = r; });
      const pointsGate = new Promise((r) => { releasePoints = r; });
      const { page } = await navPage(fresh, t, {
        points: async (llm) => {
          if (llm !== 2) return GPT;
          if (claudeCase === 'slow') await pointsGate;
          return claudeCase === 'empty' ? [] : CLAUDE;
        },
        detail: async (id) => { if (id === 9105) await detailGate; return { status: 200, body: answer(id) }; },
      });
      await clickPoint(page, 4);
      await page.waitFor(() => document.querySelector('dialog .answer-headline .loading-line'), { message: 'Loading the answer…' });
      await page.click('dialog .popup-tabs .switch-tab[data-llm="2"]');
      if (claudeCase === 'empty') await page.waitFor(() => document.querySelector('dialog .answer-nav .notice'), { message: 'no answers' });
      else await page.waitFor(() => document.querySelector('dialog .answer-nav .loading-line'), { message: 'Loading answers…' });
      releaseDetail();
      for (let i = 0; i < 20 && !answerCalls(page).includes(9105); i++) await sleep(50);
      await sleep(400);
      const s = await top(page);
      assert.equal(s.title, 'Answer from Claude', claudeCase);
      assert.notEqual(s.first, 'Shop 9105', `${claudeCase}: ChatGPT's answer drawn under Claude`);
      assert.equal(s.ours, null, `${claudeCase}: no result under Claude yet`);
      if (claudeCase === 'empty') assert.equal(s.colsHidden, true, 'no columns for an assistant without answers');
      else {
        releasePoints();
        await shown(page, 9203);
        assert.equal((await top(page)).first, 'Shop 9203');
        // Back to ChatGPT: 9105 came while Claude was open and is in memory; nothing is asked again.
        await page.click('dialog .popup-tabs .switch-tab[data-llm="1"]');
        await shown(page, 9105);
        assert.equal(answerCalls(page).filter((id) => id === 9105).length, 1);
      }
      assertNoJsErrors(page);
    }
  });

  // Review F7: dimmed for the mouse was not enough; Tab went into the outgoing list and Enter jumped in its text.
  test('Г.4: while another answer loads the old columns are inert — Tab never reaches their businesses or text; back to normal once it has come', { timeout: TEST_TIMEOUT }, async (t) => {
    let release;
    const gate = new Promise((r) => { release = r; });
    const { page } = await navPage(fresh, t, { detail: async (id) => { if (id === 9104) await gate; return { status: 200, body: answer(id) }; } });
    await clickPoint(page, 4);
    await shown(page, 9105);
    await page.press('ArrowLeft');
    await page.waitFor(() => document.querySelector('dialog .answer-cols[aria-busy]'), { message: 'loading 9104' });
    assert.equal(await page.evaluate(() => document.querySelector('dialog .answer-cols').inert), true);
    const reached = [];
    for (let i = 0; i < 14; i++) {
      await page.press('Tab');
      reached.push(await page.evaluate(() => !!document.activeElement?.closest('.answer-cols')));
    }
    assert.ok(!reached.includes(true), 'the focus never went into the old columns');
    assert.equal(await page.evaluate(() => document.querySelectorAll('dialog .answer-line.is-hit').length), 0);
    release();
    await shown(page, 9104);
    assert.equal(await page.evaluate(() => document.querySelector('dialog .answer-cols').inert), false);
    assertNoJsErrors(page);
  });

  test('Г.2/Б at 375: the position over the row ‹ strip ›, all inside the sheet; tabs and strip stick with the head; no sideways scroll; a tap on a dot opens it', { timeout: TEST_TIMEOUT }, async (t) => {
    const long = (id) => ({ ...answer(id), response_text: `${answer(id).response_text}\n\n${'More about the area and the prices. '.repeat(12)}\n\n`.repeat(4) });
    const { page } = await navPage(fresh, t, { viewport: PHONE, detail: async (id) => ({ status: 200, body: long(id) }) });
    await clickPoint(page, 1);
    await shown(page, 9102);
    const g = await page.evaluate(() => {
      const d = document.querySelector('dialog.answer-dialog');
      const r = (s) => d.querySelector(s).getBoundingClientRect();
      const pos = r('#answer-pos'), prev = r('.nav-prev'), strip = r('svg.strip'), next = r('.nav-next');
      const navTop = r('.answer-nav').top;
      d.scrollTop = 400;
      return {
        posAbove: pos.bottom <= Math.min(prev.top, strip.top) + 0.5,
        row: prev.right <= strip.left + 0.5 && strip.right <= next.left + 0.5 && Math.abs((prev.top + prev.bottom) / 2 - (next.top + next.bottom) / 2) < 1,
        inside: prev.left >= 0 && next.right <= innerWidth && strip.width > 150,
        arrows: [Math.round(prev.width), Math.round(prev.height)],
        stripH: Math.round(strip.height),
        sideways: d.scrollWidth > d.clientWidth + 1 || document.documentElement.scrollWidth > innerWidth,
        stuck: [r('.dialog-head').top, Math.round(r('.answer-nav').top - navTop), Math.round(r('.popup-tabs').top - r('.dialog-head').bottom)],
        scrolled: d.scrollTop,
      };
    });
    assert.deepEqual([g.posAbove, g.row, g.inside], [true, true, true], JSON.stringify(g));
    assert.deepEqual(g.arrows, [48, 48], 'touch: 48px arrows');
    assert.equal(g.stripH, 48, 'the narrow strip is 48 tall');
    assert.equal(g.sideways, false);
    assert.ok(g.scrolled > 0);
    assert.deepEqual(g.stuck, [0, 0, 0], 'the head, the tabs and the strip stick at the top while the sheet scrolls');
    const at = await centre(page, 'dialog svg.strip g.sp[data-id="9104"] .dot');
    await page.tapAt(at.x, at.y);
    await shown(page, 9104);
    assert.deepEqual(answerCalls(page), [9102, 9104]);
    assertNoJsErrors(page);
  });

  test('Д: with one active assistant the popup has no tab row; the strip still walks', { timeout: TEST_TIMEOUT }, async (t) => {
    const ctx = await fresh(t, { viewport: DESK });
    const { page } = ctx;
    await page.setTimezone(ZONE);
    await signIn(ctx, 2);
    await page.route(/\/api\/v2\/llms$/, () => ({ status: 200, body: [{ id: 1, active: true, model: 'gpt-4o', provider: 'openai' }, { id: 2, active: false, model: 'claude-opus-5-5', provider: 'anthropic' }] }));
    await page.route(POINTS_RE, () => ({ status: 200, body: GPT }));
    await page.route(ANSWER_RE, (req) => ({ status: 200, body: answer(idOf(req.url)) }));
    await page.goto(`${ctx.mock.base}/admin/analytics?place=12`);
    await waitChart(page, { place: 12, offering: 1, question: 1, llm: 1 });
    await clickPoint(page, 0);
    await readDialog(page);
    assert.equal(await page.evaluate(() => document.querySelector('dialog .popup-tabs')), null);
    await page.press('ArrowRight');
    await shown(page, 9102);
    assertNoJsErrors(page);
  });
});
