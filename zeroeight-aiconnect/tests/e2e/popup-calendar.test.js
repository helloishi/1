// The calendar in the answer popup (ТЗ v4 3, owner's decision 3 of 22 Oct 2026): the position "Answer 2 of 4 · 21 Oct,
// 16:35" is a button (two or more answers) that opens a small month of this assistant's answers. Only days with
// answers can be pressed, the months turn over months with answers only, a day with one answer opens it, a day with
// several lists their times. The hard rule stays: opening it, turning months and picking a day with several answers
// send nothing; choosing an answer sends exactly one GET /analytics_data/<id>.json (none for the open one); nothing on
// hover or focus. Keyboard: a roving tabindex in the grid, Esc closes the calendar only; while a PDF is prepared the
// position waits (aria-disabled). Days are local days in the browser's zone (Europe/Moscow here, GMT+3).
// Mutant (a) of ТЗ v4 7 (opening the calendar fetches the detail of the open day's last answer) fails the first two
// tests here (0 requests on open).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, TEST_TIMEOUT } from './fixture.js';
import { waitChart, apiCalls, signIn, clickPoint, dialogGone } from './ui.js';

const POINTS_RE = /\/api\/v2\/analytics_data\.json\?/;
const ANSWER_RE = /\/api\/v2\/analytics_data\/\d+\.json$/;
const ZONE = 'Europe/Moscow';
const DESK = { width: 1440, height: 900 };
const PHONE = { width: 375, height: 812, mobile: true };
const LANDSCAPE = { width: 844, height: 390, mobile: true };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const pt = (id, created_at, min_position, mentions_count) => ({ id, created_at, min_position, mentions_count });
// ChatGPT, in Moscow time: 10 Aug (named 2nd); nothing in September; 5 Oct (not named); 20 Oct 11:00 (1st) and
// 16:35 (3rd); 21 Oct 13:00 (1st); and 21 Oct 21:30Z, which is 22 Oct 00:30 in Moscow (named, not ranked).
const GPT = [
  pt(9401, '2026-08-10T09:00:00Z', 2, 1), pt(9402, '2026-10-05T07:00:00Z', null, 0), pt(9403, '2026-10-20T08:00:00Z', 1, 1),
  pt(9404, '2026-10-20T13:35:00Z', 3, 1), pt(9405, '2026-10-21T10:00:00Z', 1, 1), pt(9406, '2026-10-21T21:30:00Z', null, 1),
];
// Claude: two answers, 19 and 21 Oct.
const CLAUDE = [pt(9501, '2026-10-19T10:00:00Z', 4, 1), pt(9502, '2026-10-21T12:00:00Z', null, 0)];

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

async function calPage(fresh, t, { viewport = DESK, points = (llm) => (llm === 2 ? CLAUDE : GPT), detail = async (id) => ({ status: 200, body: answer(id) }) } = {}) {
  const ctx = await fresh(t, { viewport });
  const { page } = ctx;
  await page.setTimezone(ZONE);
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await signIn(ctx, 2);
  await page.route(POINTS_RE, async (req) => ({ status: 200, body: await points(Number(new URL(req.url).searchParams.get('llm_id'))) }));
  await page.route(ANSWER_RE, (req) => detail(idOf(req.url)));
  await page.goto(`${ctx.mock.base}/admin/analytics?place=12`);
  await waitChart(page, { place: 12, offering: 1, question: 1, llm: 1 });
  page.requests.length = 0;
  return ctx;
}
const answerCalls = (page) => apiCalls(page, 'GET', /^\/analytics_data\/\d+\.json$/).map((c) => idOf(c.path));
const pointCalls = (page) => apiCalls(page, 'GET', /^\/analytics_data\.json$/).length;
const shown = (page, id) => page.waitFor((n) => {
  const d = document.querySelector('dialog.answer-dialog');
  return d && !d.querySelector('.skeleton') && !d.querySelector('.answer-cols[aria-busy]')
    && d.querySelector('ol.mentions .mention-jump')?.firstChild.textContent === `Shop ${n}`;
}, { message: `answer ${id} not drawn` }, id);

// A real key (CDP) on the focused element, with auto-repeat when asked.
const KEYS = {
  Enter: [13, '\r'], ' ': [32, ' '], Escape: [27], Tab: [9], ArrowLeft: [37], ArrowRight: [39], ArrowUp: [38], ArrowDown: [40],
  Home: [36], End: [35], PageUp: [33], PageDown: [34],
};
const key = async (page, k, { repeat = false } = {}) => {
  const [code, text] = KEYS[k];
  const base = { key: k, code: k === ' ' ? 'Space' : k, windowsVirtualKeyCode: code, nativeVirtualKeyCode: code };
  await page.send('Input.dispatchKeyEvent', { type: text ? 'keyDown' : 'rawKeyDown', autoRepeat: repeat, ...base, ...(text ? { text } : {}) });
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
};

// The calendar as shown now.
const calNow = (page) => page.evaluate(() => {
  const d = document.querySelector('dialog.answer-dialog');
  const cal = d?.querySelector('#answer-cal');
  const pos = d?.querySelector('#answer-pos');
  const ae = document.activeElement;
  const open = !!cal && cal.isConnected && !cal.hidden;
  return {
    dialog: !!d?.open,
    posTag: pos?.tagName ?? null,
    pos: pos?.querySelector('.pos-text')?.textContent ?? null,
    expanded: pos?.getAttribute('aria-expanded') ?? null,
    posDisabled: pos?.getAttribute('aria-disabled') ?? null,
    open,
    month: open ? cal.querySelector('#cal-month').textContent : null,
    prev: open ? cal.querySelector('.cal-prev').getAttribute('aria-disabled') : null,
    next: open ? cal.querySelector('.cal-next').getAttribute('aria-disabled') : null,
    days: open ? [...cal.querySelectorAll('.cal-day')].map((b) => Number(b.querySelector('.cal-num').textContent)) : [],
    off: open ? cal.querySelectorAll('td[aria-disabled="true"]').length : 0,
    selected: open ? [...cal.querySelectorAll('td[aria-selected="true"] .cal-num')].map((s) => Number(s.textContent)) : [],
    tabbable: open ? [...cal.querySelectorAll('.cal-day[tabindex="0"]')].map((b) => b.dataset.day) : [],
    times: open && !cal.querySelector('.cal-times').hidden
      ? [cal.querySelector('.cal-times-title').textContent, ...[...cal.querySelectorAll('.cal-time')].map((b) => `${b.textContent}${b.getAttribute('aria-current') === 'true' ? ' *' : ''}`)]
      : null,
    focus: ae === d ? 'dialog' : ae?.id === 'answer-pos' ? 'pos' : ae?.matches?.('.cal-day') ? `day ${ae.dataset.day}`
      : ae?.matches?.('.cal-time') ? `time ${ae.textContent}` : ae?.matches?.('.cal-nav') ? ae.getAttribute('aria-label') : ae?.tagName ?? null,
  };
});
const openPopup = async (page, i, id) => {
  await clickPoint(page, i);
  await shown(page, id);
};

e2eSuite('e2e: the calendar in the answer popup (ТЗ v4 3)', (fresh) => {
  test('3.1–3.3: the position is a button; the calendar shows only days with answers, skips empty months, a day with several answers lists their times; 0 requests until an answer is chosen, then exactly one', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await calPage(fresh, t);
    await openPopup(page, 5, 9406);
    page.requests.length = 0;
    const btn = await page.evaluate(() => {
      const b = document.querySelector('dialog #answer-pos');
      return { tag: b.tagName, type: b.type, controls: b.getAttribute('aria-controls'), name: b.textContent, caret: b.querySelector('.pos-caret').getAttribute('aria-hidden') };
    });
    assert.deepEqual(btn, { tag: 'BUTTON', type: 'button', controls: 'answer-cal', name: 'Answer 6 of 6 (latest) · 22 Oct, 00:30 GMT+3, choose a day', caret: 'true' });
    let s = await calNow(page);
    assert.deepEqual([s.expanded, s.open, s.pos], ['false', false, 'Answer 6 of 6 (latest) · 22 Oct, 00:30']);

    await page.click('dialog #answer-pos');
    s = await calNow(page);
    assert.deepEqual([s.expanded, s.open, s.month], ['true', true, 'October 2026']);
    assert.deepEqual(s.days, [5, 20, 21, 22], 'only the days with answers; 21:30Z is the 22nd in Moscow');
    assert.equal(s.off, 27, 'the other 27 days of October are plain numbers');
    assert.deepEqual([s.selected, s.tabbable, s.focus], [[22], ['2026-10-22'], 'day 2026-10-22'], 'the open answer\'s day: selected, in the Tab order, focused');
    assert.deepEqual([s.prev, s.next], ['false', 'true']);
    const look = await page.evaluate(() => {
      const cal = document.querySelector('#answer-cal');
      return {
        role: [cal.getAttribute('role'), cal.getAttribute('aria-label')],
        grid: [cal.querySelector('table').getAttribute('role'), cal.querySelector('table').getAttribute('aria-labelledby')],
        heads: [...cal.querySelectorAll('th')].map((th) => `${th.textContent}/${th.getAttribute('abbr')}`),
        labels: [...cal.querySelectorAll('.cal-day')].map((b) => b.getAttribute('aria-label')),
        marks: [...cal.querySelectorAll('.cal-mark')].map((m) => (m.classList.contains('cal-mark-named') ? 'named' : 'not')),
        markHidden: [...cal.querySelectorAll('.cal-mark')].every((m) => m.getAttribute('aria-hidden') === 'true'),
        // ТЗ v6 §2: the marks in the assistant's colour (ChatGPT: --series-1 #5188CD), never the accent.
        colours: [...cal.querySelectorAll('.cal-mark')].map((m) => (m.classList.contains('cal-mark-named') ? getComputedStyle(m).backgroundColor : getComputedStyle(m).borderTopColor)),
        firstBlank: [...cal.querySelectorAll('tbody tr:first-child td')].findIndex((td) => td.textContent !== ''),
        live: cal.querySelector('#cal-month').getAttribute('aria-live'),
      };
    });
    assert.deepEqual(look.role, ['group', 'Choose a day']);
    assert.deepEqual(look.grid, ['grid', 'cal-month']);
    assert.deepEqual(look.heads, ['Mo/Monday', 'Tu/Tuesday', 'We/Wednesday', 'Th/Thursday', 'Fr/Friday', 'Sa/Saturday', 'Su/Sunday']);
    assert.equal(look.firstBlank, 3, '1 October 2026 is a Thursday: the week starts on Monday');
    assert.deepEqual(look.labels, ['Monday 5 October: 1 answer', 'Tuesday 20 October: 2 answers', 'Wednesday 21 October: 1 answer', 'Thursday 22 October: 1 answer']);
    assert.deepEqual(look.marks, ['not', 'named', 'named', 'named'], 'the chart\'s marks: named that day (even without a place) or not');
    assert.equal(look.markHidden, true);
    assert.deepEqual(look.colours, Array(4).fill('rgb(81, 136, 205)'), 'filled or outlined in ChatGPT\'s colour');
    assert.equal(look.live, 'polite');

    // Hovering a day, turning months: nothing is sent. September has no answers and is skipped.
    const day = await page.evaluate(() => { const r = document.querySelector('.cal-day[data-day="2026-10-20"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    await page.hoverAt(day.x, day.y);
    await page.click('#answer-cal .cal-prev');
    s = await calNow(page);
    assert.deepEqual([s.month, s.days, s.prev, s.next, s.focus], ['August 2026', [10], 'true', 'false', 'Previous month']);
    await page.click('#answer-cal .cal-prev');
    assert.equal((await calNow(page)).month, 'August 2026', 'at the first month ‹ does nothing');
    await page.click('#answer-cal .cal-next');
    s = await calNow(page);
    assert.deepEqual([s.month, s.tabbable], ['October 2026', ['2026-10-22']]);

    // A day with two answers: their times, the first focused (the open answer is on another day). Still nothing sent.
    await page.click('#answer-cal .cal-day[data-day="2026-10-20"]');
    s = await calNow(page);
    assert.deepEqual(s.times, ['20 Oct · 2 answers', '11:00 · named 1st', '16:35 · named 3rd']);
    assert.equal(s.focus, 'time 11:00 · named 1st');
    assert.deepEqual([answerCalls(page), pointCalls(page)], [[], 0], 'opening, hovering, turning months and picking a day with several answers send nothing');

    // An answer: the calendar closes, the focus is on the position, exactly one request.
    await page.click('#answer-cal .cal-time[data-i="3"]');
    await shown(page, 9404);
    s = await calNow(page);
    assert.deepEqual([s.open, s.expanded, s.focus, s.pos], [false, 'false', 'pos', 'Answer 4 of 6 · 20 Oct, 16:35']);
    assert.deepEqual(answerCalls(page), [9404]);

    // Again: the open answer's day is ringed and focused, its times not listed until picked; the open one is marked.
    await page.click('dialog #answer-pos');
    s = await calNow(page);
    assert.deepEqual([s.selected, s.focus, s.times], [[20], 'day 2026-10-20', null]);
    await page.click('#answer-cal .cal-day[data-day="2026-10-20"]');
    s = await calNow(page);
    assert.deepEqual([s.times, s.focus], [['20 Oct · 2 answers', '11:00 · named 1st', '16:35 · named 3rd *'], 'time 16:35 · named 3rd']);
    // Choosing the open answer: closes, sends nothing.
    await page.click('#answer-cal .cal-time[data-i="3"]');
    s = await calNow(page);
    assert.deepEqual([s.open, s.focus], [false, 'pos']);
    assert.deepEqual(answerCalls(page), [9404]);
    // A day with one answer opens it at once.
    await page.click('dialog #answer-pos');
    await page.click('#answer-cal .cal-day[data-day="2026-10-05"]');
    await shown(page, 9402);
    s = await calNow(page);
    assert.deepEqual([s.open, s.focus, s.pos], [false, 'pos', 'Answer 2 of 6 · 5 Oct, 10:00']);
    assert.deepEqual(answerCalls(page), [9404, 9402]);
    // A second press on the position closes it; a click elsewhere in the popup too.
    await page.click('dialog #answer-pos');
    assert.equal((await calNow(page)).open, true);
    await page.click('dialog #answer-pos');
    s = await calNow(page);
    assert.deepEqual([s.open, s.expanded, s.focus], [false, 'false', 'pos']);
    await page.click('dialog #answer-pos');
    await page.click('dialog .headline-what');
    assert.equal((await calNow(page)).open, false);
    assert.deepEqual(answerCalls(page), [9404, 9402]);
    assert.equal((await calNow(page)).dialog, true);
    assertNoJsErrors(page);
  });

  test('3.3: opened on the earlier of two answers of a day, the calendar still sends nothing until another answer is chosen (mutant a)', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await calPage(fresh, t);
    await openPopup(page, 2, 9403);
    page.requests.length = 0;
    await page.click('dialog #answer-pos');
    let s = await calNow(page);
    assert.deepEqual([s.open, s.selected, s.focus], [true, [20], 'day 2026-10-20']);
    await key(page, 'Enter');
    s = await calNow(page);
    assert.deepEqual([s.times, s.focus], [['20 Oct · 2 answers', '11:00 · named 1st *', '16:35 · named 3rd'], 'time 11:00 · named 1st'], 'the open answer is marked and focused');
    await key(page, 'ArrowDown');
    await key(page, 'Escape');
    await sleep(150);
    assert.deepEqual(answerCalls(page), [], 'nothing ahead: not the other answer of the day, not on focus');
    await key(page, 'Enter');
    await key(page, 'Enter');
    await key(page, 'ArrowDown');
    await key(page, 'Enter');
    await shown(page, 9404);
    assert.deepEqual(answerCalls(page), [9404]);
    assertNoJsErrors(page);
  });

  test('3.3 keyboard: Enter opens; ←/→ ↑/↓ Home/End PageUp/PageDown move over days with answers (never walking the answers); Enter picks; a held key never picks; Esc closes the calendar only, the second Esc the popup', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await calPage(fresh, t);
    await openPopup(page, 5, 9406);
    page.requests.length = 0;
    await page.evaluate(() => document.querySelector('dialog #answer-pos').focus());
    await key(page, 'Enter');
    let s = await calNow(page);
    assert.deepEqual([s.open, s.focus], [true, 'day 2026-10-22']);
    const walk = [
      ['ArrowLeft', '2026-10-21'], ['ArrowLeft', '2026-10-20'], ['ArrowLeft', '2026-10-05'], ['ArrowLeft', '2026-08-10', 'August 2026'],
      ['ArrowLeft', '2026-08-10'], ['ArrowRight', '2026-10-05', 'October 2026'],
      // ↓ from 5 Oct: the day after it closest to 12 Oct is the 20th; ↑ from the 20th: the day before it closest to
      // 13 Oct is the 5th; ↑ from 5 Oct: 10 Aug; ↑ again: none before, stays.
      ['ArrowDown', '2026-10-20'], ['ArrowUp', '2026-10-05'], ['ArrowUp', '2026-08-10', 'August 2026'], ['ArrowUp', '2026-08-10'],
      ['End', '2026-08-10'],
      // PageDown from 10 Aug: October, the day closest to 10 Oct is the 5th.
      ['PageDown', '2026-10-05', 'October 2026'], ['End', '2026-10-22'], ['Home', '2026-10-05'], ['PageUp', '2026-08-10', 'August 2026'],
      ['PageDown', '2026-10-05', 'October 2026'], ['ArrowRight', '2026-10-20'],
    ];
    for (const [k, day, month] of walk) {
      await key(page, k);
      s = await calNow(page);
      assert.equal(s.focus, `day ${day}`, `${k} → ${day}`);
      assert.deepEqual(s.tabbable, [day], `${k}: one day in the Tab order`);
      if (month) assert.equal(s.month, month, `${k}: ${month}`);
    }
    assert.equal(s.pos, 'Answer 6 of 6 (latest) · 22 Oct, 00:30', 'the keys never walked the answers');
    // Tab order: ‹ › then the one day.
    const order = await page.evaluate(() => [...document.querySelectorAll('#answer-cal button')].filter((b) => b.tabIndex >= 0).map((b) => b.className.split(' ').at(-1)));
    assert.deepEqual(order, ['cal-prev', 'cal-next', 'cal-day']);
    // Enter on a day with two answers: the times; ↓/↑ move; Esc closes the calendar only.
    await key(page, 'Enter');
    s = await calNow(page);
    assert.deepEqual([s.times?.length, s.focus], [3, 'time 11:00 · named 1st']);
    await key(page, 'ArrowDown');
    assert.equal((await calNow(page)).focus, 'time 16:35 · named 3rd');
    await key(page, 'ArrowDown');
    assert.equal((await calNow(page)).focus, 'time 16:35 · named 3rd', 'stays at the end');
    await key(page, 'ArrowUp');
    assert.equal((await calNow(page)).focus, 'time 11:00 · named 1st');
    // ←/→ anywhere in the calendar (a time, a month button) never reach the popup's own ←/→.
    await key(page, 'ArrowRight');
    await key(page, 'ArrowLeft');
    await page.evaluate(() => document.querySelector('#answer-cal .cal-next').focus());
    await key(page, 'ArrowLeft');
    await key(page, 'ArrowRight');
    await sleep(150);
    s = await calNow(page);
    assert.deepEqual([s.open, s.focus, s.pos], [true, 'Next month', 'Answer 6 of 6 (latest) · 22 Oct, 00:30'], '←/→ in the calendar never walk the answers');
    await page.evaluate(() => document.querySelector('#answer-cal .cal-time').focus());
    assert.deepEqual(answerCalls(page), [], 'moving and picking a day with several answers sent nothing');
    await key(page, 'Escape');
    s = await calNow(page);
    assert.deepEqual([s.dialog, s.open, s.expanded, s.focus], [true, false, 'false', 'pos'], 'Esc closes the calendar only');
    // A held Enter on a day with one answer moves nothing and picks nothing; a plain one opens it.
    await key(page, 'Enter');
    await key(page, 'ArrowLeft');
    assert.equal((await calNow(page)).focus, 'day 2026-10-21');
    await key(page, 'Enter', { repeat: true });
    await sleep(150);
    s = await calNow(page);
    assert.deepEqual([s.open, answerCalls(page)], [true, []], 'a held key picks nothing');
    await key(page, ' ');
    await shown(page, 9405);
    s = await calNow(page);
    assert.deepEqual([s.open, s.focus, s.pos], [false, 'pos', 'Answer 5 of 6 · 21 Oct, 13:00']);
    assert.deepEqual(answerCalls(page), [9405], 'exactly one request, for the chosen answer');
    // Esc on the position with the calendar open closes it; the next Esc closes the popup.
    await key(page, 'Enter');
    await page.evaluate(() => document.querySelector('dialog #answer-pos').focus());
    await key(page, 'Escape');
    s = await calNow(page);
    assert.deepEqual([s.dialog, s.open], [true, false]);
    await key(page, 'Escape');
    await dialogGone(page);
    assert.deepEqual(answerCalls(page), [9405]);
    assertNoJsErrors(page);
  });

  test('3.3 PDF lock: while a PDF is prepared the position says aria-disabled, keeps the focus, and opens nothing; after Cancel it works again', { timeout: TEST_TIMEOUT }, async (t) => {
    let release;
    const gate = new Promise((r) => { release = r; });
    const { page } = await calPage(fresh, t, { detail: async (id) => { if (id !== 9406) await gate; return { status: 200, body: answer(id) }; } });
    await page.evaluate(() => { window.print = () => {}; });
    await openPopup(page, 5, 9406);
    page.requests.length = 0;
    await page.click('dialog #answer-pos');
    assert.equal((await calNow(page)).open, true);
    await page.click('dialog .pdf-button');
    assert.equal((await calNow(page)).open, false, 'opening the PDF menu closes the calendar');
    await page.clickText('All 6 answers', { within: '.pdf-item' });
    await page.waitFor(() => document.querySelector('dialog .pdf-progress'), { message: 'no progress line' });
    let s = await calNow(page);
    assert.deepEqual([s.posDisabled, s.open], ['true', false]);
    await page.click('dialog #answer-pos');
    s = await calNow(page);
    assert.deepEqual([s.open, s.expanded, s.focus], [false, 'false', 'pos'], 'a press does nothing; the focus stays on it');
    await key(page, 'Enter');
    await key(page, ' ');
    assert.equal((await calNow(page)).open, false);
    const look = await page.evaluate(() => getComputedStyle(document.querySelector('dialog #answer-pos')).color === getComputedStyle(document.querySelector('dialog .nav-next')).color);
    assert.equal(look, true, 'grey, as the arrows');
    await page.clickText('Cancel', { within: '.pdf-progress button' });
    s = await calNow(page);
    assert.equal(s.posDisabled, null);
    await page.click('dialog #answer-pos');
    assert.equal((await calNow(page)).open, true);
    release();
    // Only the PDF run asked for details (one at a time, the first still waiting when cancelled).
    assert.deepEqual(answerCalls(page), [9405]);
    assertNoJsErrors(page);
  });

  test('3.3 stale guard: a slow answer chosen in the calendar never draws over a newer choice', { timeout: TEST_TIMEOUT }, async (t) => {
    let release;
    const gate = new Promise((r) => { release = r; });
    const { page } = await calPage(fresh, t, { detail: async (id) => { if (id === 9404) await gate; return { status: 200, body: answer(id) }; } });
    await openPopup(page, 5, 9406);
    page.requests.length = 0;
    await page.click('dialog #answer-pos');
    await page.click('#answer-cal .cal-day[data-day="2026-10-20"]');
    await page.click('#answer-cal .cal-time[data-i="3"]');
    await page.waitFor(() => document.querySelector('dialog .answer-cols[aria-busy]'), { message: 'not loading' });
    // While 9404 is on its way: the calendar opens on its day; another day opens its answer.
    await page.click('dialog #answer-pos');
    assert.deepEqual((await calNow(page)).selected, [20]);
    await page.click('#answer-cal .cal-day[data-day="2026-10-21"]');
    await shown(page, 9405);
    release();
    await sleep(300);
    await shown(page, 9405);
    const s = await calNow(page);
    assert.equal(s.pos, 'Answer 5 of 6 · 21 Oct, 13:00');
    assert.deepEqual(answerCalls(page), [9404, 9405]);
    // A press on a day of a calendar that is no longer open does nothing (the old buttons are gone).
    assertNoJsErrors(page);
  });

  test('3.3: another assistant\'s tab closes the calendar; the next one is built from its answers; with one answer the position is text', { timeout: TEST_TIMEOUT }, async (t) => {
    let claude = CLAUDE;
    const { page } = await calPage(fresh, t, { points: (llm) => (llm === 2 ? claude : GPT) });
    await openPopup(page, 5, 9406);
    await page.click('dialog #answer-pos');
    await page.click('dialog .popup-tabs .switch-tab[data-llm="2"]');
    await shown(page, 9502);
    let s = await calNow(page);
    assert.deepEqual([s.open, s.expanded], [false, 'false']);
    page.requests.length = 0;
    await page.click('dialog #answer-pos');
    s = await calNow(page);
    assert.deepEqual([s.month, s.days, s.prev, s.next, s.selected], ['October 2026', [19, 21], 'true', 'true', [21]]);
    assert.deepEqual(answerCalls(page), []);
    await page.click('#answer-cal .cal-day[data-day="2026-10-19"]');
    await shown(page, 9501);
    assert.deepEqual(answerCalls(page), [9501]);
    assertNoJsErrors(page);

    // One answer: nothing to choose from, the position is plain text.
    claude = [CLAUDE[0]];
    const ctx2 = await calPage(fresh, t, { points: (llm) => (llm === 2 ? claude : GPT) });
    await openPopup(ctx2.page, 5, 9406);
    await ctx2.page.click('dialog .popup-tabs .switch-tab[data-llm="2"]');
    await shown(ctx2.page, 9501);
    s = await calNow(ctx2.page);
    assert.deepEqual([s.posTag, s.pos, s.expanded], ['P', 'Answer 1 of 1 (latest) · 19 Oct, 13:00', null]);
    // Back to ChatGPT: the button again.
    await ctx2.page.click('dialog .popup-tabs .switch-tab[data-llm="1"]');
    // Closest in time to 19 Oct 10:00Z: 20 Oct 08:00Z (9403).
    await shown(ctx2.page, 9403);
    s = await calNow(ctx2.page);
    assert.deepEqual([s.posTag, s.expanded], ['BUTTON', 'false']);
    assertNoJsErrors(ctx2.page);
  });

  test('3.2 phone 375×812: the calendar inside the sheet, no sideways scroll, days ≥ 44px; 844×390: it scrolls inside, inside the screen', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await calPage(fresh, t, { viewport: PHONE });
    await openPopup(page, 5, 9406);
    const at = await page.evaluate(() => { const r = document.querySelector('dialog #answer-pos').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, h: r.height }; });
    assert.ok(at.h >= 44, `the position is a 44px target on a phone (${at.h})`);
    await page.tapAt(at.x, at.y);
    await page.waitFor(() => !document.querySelector('#answer-cal').hidden, { message: 'calendar not open' });
    const g = await page.evaluate(() => {
      const r = document.querySelector('#answer-cal').getBoundingClientRect();
      const d = document.querySelector('dialog.answer-dialog');
      const days = [...document.querySelectorAll('.cal-day')].map((b) => b.getBoundingClientRect());
      return {
        left: r.left, right: r.right, bottom: r.bottom, vw: innerWidth, vh: innerHeight,
        sideways: d.scrollWidth > d.clientWidth + 1 || document.documentElement.scrollWidth > innerWidth,
        minDay: Math.min(...days.map((b) => Math.min(b.width, b.height))),
      };
    });
    assert.ok(g.left >= 0 && g.right <= g.vw && g.bottom <= g.vh, JSON.stringify(g));
    assert.equal(g.sideways, false);
    assert.ok(g.minDay >= 44, `days ${g.minDay}`);
    // A day with one answer, tapped.
    const day = await page.evaluate(() => { const r = document.querySelector('.cal-day[data-day="2026-10-21"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    await page.tapAt(day.x, day.y);
    await shown(page, 9405);
    assertNoJsErrors(page);

    const ctx2 = await calPage(fresh, t, { viewport: LANDSCAPE });
    await openPopup(ctx2.page, 5, 9406);
    await ctx2.page.evaluate(() => document.querySelector('dialog #answer-pos').click());
    await ctx2.page.waitFor(() => !document.querySelector('#answer-cal').hidden, { message: 'calendar not open' });
    const l = await ctx2.page.evaluate(() => {
      const cal = document.querySelector('#answer-cal');
      const r = cal.getBoundingClientRect();
      return { bottom: r.bottom, right: r.right, vw: innerWidth, vh: innerHeight, scrolls: cal.scrollHeight > cal.clientHeight, day: document.querySelector('.cal-day').getBoundingClientRect().height };
    });
    assert.ok(l.bottom <= l.vh && l.right <= l.vw, JSON.stringify(l));
    assert.equal(l.scrolls, true, 'on a short screen the calendar scrolls inside');
    assert.equal(l.day, 32);
    assertNoJsErrors(ctx2.page);
  });

  // ---------------------------------------------------------------- review fixes (22 Oct 2026, G4)

  // Many answers on one day (Moscow time): `k` on 21 Oct from 09:00, 55 minutes apart, after 18 and 20 Oct; with
  // `after`, one more on 22 Oct (then the open answer is on another day than the one picked).
  const busy = (k, after) => [
    pt(9601, '2026-10-18T09:00:00Z', 2, 1), pt(9602, '2026-10-20T09:00:00Z', null, 0),
    ...Array.from({ length: k }, (_, i) => pt(9610 + i, new Date(Date.UTC(2026, 9, 21, 6) + i * 3.3e6).toISOString(), (i % 3) + 1, 1)),
    ...(after ? [pt(9699, '2026-10-22T08:00:00Z', 1, 1)] : []),
  ];
  // What the calendar shows of a long list of times: the popover in the screen, its head and grid not scrolled away,
  // the list scrolling on its own with half a row showing at its edge, and the open answer's row (if listed) in view.
  const timesView = (page) => page.evaluate(() => {
    const cal = document.querySelector('#answer-cal');
    const c = cal.getBoundingClientRect();
    const head = cal.querySelector('.cal-head').getBoundingClientRect();
    const grid = cal.querySelector('.cal-grid').getBoundingClientRect();
    const list = cal.querySelector('.cal-time-list');
    const l = list.getBoundingClientRect();
    const rows = [...list.children].map((li) => li.getBoundingClientRect());
    const rowH = rows[0].height;
    const cur = list.querySelector('.cal-time[aria-current]')?.getBoundingClientRect() ?? null;
    return {
      inScreen: c.top >= 0 && c.bottom <= innerHeight + 0.5, calScroll: cal.scrollTop, calScrolls: cal.scrollHeight > cal.clientHeight + 1,
      headShown: head.top >= c.top - 0.5, gridShown: grid.top >= c.top - 0.5 && grid.bottom <= c.bottom,
      listScrolls: list.scrollHeight > list.clientHeight + 1, overflowY: getComputedStyle(list).overflowY,
      halfRow: Math.abs((list.clientHeight % rowH) - rowH / 2) < 1.5, rowH, shown: list.clientHeight / rowH, count: rows.length,
      curShown: cur ? cur.top >= l.top - 0.5 && cur.bottom <= l.bottom + 0.5 : null,
      // A row cut at the list's top edge (the list starts on a whole row).
      topCut: rows.some((r) => r.top < l.top - 0.5 && r.bottom > l.top + 0.5),
    };
  });

  test('review V1: phone 375×812, a day with 7 answers — only the times scroll, half a row shows there are more, every time can be reached; the month and the grid stay', { timeout: TEST_TIMEOUT }, async (t) => {
    const points = busy(7, true);
    const { page } = await calPage(fresh, t, { viewport: PHONE, points: () => points });
    await openPopup(page, points.length - 1, 9699);
    page.requests.length = 0;
    const tap = async (sel) => {
      const r = await page.evaluate((q) => { const b = document.querySelector(q).getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; }, sel);
      await page.tapAt(r.x, r.y);
    };
    await tap('dialog #answer-pos');
    await page.waitFor(() => !document.querySelector('#answer-cal').hidden, { message: 'calendar not open' });
    await tap('#answer-cal .cal-day[data-day="2026-10-21"]');
    await page.waitFor(() => !document.querySelector('#answer-cal .cal-times').hidden, { message: 'times not shown' });
    const v = await timesView(page);
    assert.equal(v.count, 7);
    assert.ok(v.inScreen, 'the calendar inside the screen');
    assert.deepEqual([v.calScroll, v.calScrolls], [0, false], 'the popover itself does not scroll');
    assert.ok(v.headShown && v.gridShown, 'the month and the grid stay in view');
    assert.deepEqual([v.listScrolls, v.overflowY], [true, 'auto'], 'the list of times scrolls on its own');
    assert.ok(v.halfRow, `half a row at the edge says there are more (${v.shown} rows shown)`);
    assert.equal(v.topCut, false, 'it starts on a whole row');
    // The last time can be reached, and chosen.
    const last = await page.evaluate(() => {
      const list = document.querySelector('#answer-cal .cal-time-list');
      list.scrollTop = list.scrollHeight;
      const b = list.lastElementChild.getBoundingClientRect(), l = list.getBoundingClientRect();
      return { shown: b.top >= l.top - 0.5 && b.bottom <= l.bottom + 0.5, text: list.lastElementChild.textContent };
    });
    assert.ok(last.shown, `the last time is reachable: ${last.text}`);
    assert.deepEqual(answerCalls(page), [], 'nothing sent yet');
    await tap('#answer-cal .cal-time-list li:last-child .cal-time');
    await shown(page, 9616);
    assert.deepEqual(answerCalls(page), [9616]);
    assertNoJsErrors(page);
  });

  test('review V2: desktop 1280×900, a day with 16 answers — the month, ‹ › and the grid stay put, only the times scroll; the open answer\'s time is in view', { timeout: TEST_TIMEOUT }, async (t) => {
    const points = busy(16, false);
    const { page } = await calPage(fresh, t, { viewport: { width: 1280, height: 900 }, points: () => points });
    await openPopup(page, points.length - 1, 9625);
    page.requests.length = 0;
    await page.click('dialog #answer-pos');
    await page.click('#answer-cal .cal-day[data-day="2026-10-21"]');
    const v = await timesView(page);
    assert.equal(v.count, 16);
    assert.ok(v.inScreen);
    assert.deepEqual([v.calScroll, v.calScrolls], [0, false], 'the head is never scrolled away');
    assert.ok(v.headShown && v.gridShown);
    assert.ok(v.listScrolls && v.halfRow, `the times scroll, half a row at the edge (${v.shown})`);
    assert.equal(v.curShown, true, 'the open answer (the last of the day) is in view');
    assert.equal(v.topCut, false, 'no row cut at the top');
    assert.equal((await calNow(page)).focus, 'time 22:45 · named 1st');
    assert.deepEqual(answerCalls(page), []);
    assertNoJsErrors(page);
  });

  // F4: the calendar comes right after the position in the DOM (Shift+Tab from it lands on the position), and Tab out
  // of it closes it rather than leaving it over the columns.
  test('review F4: Shift+Tab from ‹ month closes the calendar onto the position; Tab from the last time (or the day) closes it onto ‹ answer', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await calPage(fresh, t);
    await openPopup(page, 5, 9406);
    page.requests.length = 0;
    assert.equal(await page.evaluate(() => document.querySelector('dialog #answer-pos').nextElementSibling?.id), 'answer-cal', 'the calendar right after the position');
    await page.evaluate(() => document.querySelector('dialog #answer-pos').focus());
    await key(page, 'Enter');
    let s = await calNow(page);
    assert.deepEqual([s.open, s.focus], [true, 'day 2026-10-22']);
    await page.evaluate(() => document.querySelector('#answer-cal .cal-prev').focus());
    await page.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9, modifiers: 8 });
    await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9, modifiers: 8 });
    s = await calNow(page);
    assert.deepEqual([s.open, s.expanded, s.focus], [false, 'false', 'pos'], 'Shift+Tab out: closed, on the position');
    // Tab from the day (no times listed): closed, on ‹ (the previous answer).
    await key(page, 'Enter');
    assert.equal((await calNow(page)).focus, 'day 2026-10-22');
    await key(page, 'Tab');
    s = await calNow(page);
    assert.equal(s.open, false);
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Previous answer');
    // Tab from the last time of a day with two answers: the same.
    await page.evaluate(() => document.querySelector('dialog #answer-pos').focus());
    await key(page, 'Enter');
    await page.click('#answer-cal .cal-day[data-day="2026-10-20"]');
    await key(page, 'ArrowDown');
    assert.equal((await calNow(page)).focus, 'time 16:35 · named 3rd');
    await key(page, 'Tab');
    s = await calNow(page);
    assert.equal(s.open, false);
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Previous answer');
    assert.deepEqual(answerCalls(page), [], 'nothing sent');
    assertNoJsErrors(page);
  });

  // A2, A3, V10: the position sits where the one-answer text did; the open day, the picked day and the keyboard's
  // day look different from each other.
  test('review A2/A3/V10: the position button has no left padding; open day = thin inset ring, picked day = tint, focused day = ring 2px off', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await calPage(fresh, t);
    await openPopup(page, 2, 9403);
    const pos = await page.evaluate(() => {
      const b = document.querySelector('dialog #answer-pos');
      const nav = b.parentElement;
      return { pad: getComputedStyle(b).paddingLeft, textLeft: b.querySelector('.pos-text').getBoundingClientRect().left,
        navLeft: nav.getBoundingClientRect().left + parseFloat(getComputedStyle(nav).paddingLeft) };
    });
    assert.equal(pos.pad, '0px');
    assert.ok(Math.abs(pos.textLeft - pos.navLeft) < 0.5, `the words start at the row's edge (${pos.textLeft} vs ${pos.navLeft})`);
    await page.evaluate(() => document.querySelector('dialog #answer-pos').focus());
    await key(page, 'Enter');
    await key(page, 'Enter'); // 20 Oct (the open answer's day, two answers): picked
    await key(page, 'Escape');
    await key(page, 'Enter');
    await page.click('#answer-cal .cal-day[data-day="2026-10-20"]');
    await page.evaluate(() => document.querySelector('#answer-cal .cal-day[data-day="2026-10-20"]').focus());
    await key(page, 'ArrowRight'); // focus on 21, 20 stays picked and open
    const look = await page.evaluate(() => {
      const st = (d) => { const b = document.querySelector(`#answer-cal .cal-day[data-day="${d}"]`); const cs = getComputedStyle(b); return { bg: cs.backgroundColor, shadow: cs.boxShadow, outline: cs.outlineStyle, offset: cs.outlineOffset, picked: b.classList.contains('is-picked') }; };
      const tint = (() => { const i = document.createElement('i'); i.style.color = 'var(--tint)'; document.body.append(i); const c = getComputedStyle(i).color; i.remove(); return c; })();
      return { open: st('2026-10-20'), focused: st('2026-10-21'), plain: st('2026-10-05'), tint };
    });
    assert.equal(look.open.picked, true);
    assert.equal(look.open.bg, look.tint, 'the picked day is tinted');
    assert.match(look.open.shadow, /inset/, 'the open answer\'s day keeps its thin ring');
    assert.deepEqual([look.focused.outline, look.focused.offset], ['solid', '2px'], 'focus: a ring 2px off the edge');
    assert.equal(look.focused.shadow, 'none');
    assert.notEqual(look.plain.bg, look.tint);
    assertNoJsErrors(page);
  });
});
