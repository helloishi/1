// Build 55-39 P2: the answer popup's extras around the follow-up chat, as the design spec accepted on 13 Nov 2026 draws
// them (docs/design-1.5.0/result.json, function "chat", sections HINTS and PDF AND COPY; boards ChartFollowups,
// ChatCase1, ChatCase2, Phone; owner's questions 3, 4, 14 and 15):
// - option A: a 10 × 2 ink dash 3px under the strip dot of an answer the page knows has follow-ups (under its ring when
//   it is the open one, on a 1px white halo), the key "Has follow-ups" under the position, the position's count
//   ("· 2 follow-ups") and the dot's name (", 2 follow-up questions"), all from the question's one GET /responses (no
//   request of their own), nothing while it is unknown (on its way or failed), never on the main chart, and nothing moves
//   when it comes (the 8px under the band and the key's line are kept);
// - Save as PDF: "This answer and its follow-ups" right after "This answer" for an answer with follow-ups (they print
//   after its full answer, in the popup's words); "Last N" / "All N" stay originals only, their cover saying "Follow-up
//   questions are not included." when any of their answers has follow-ups, or when the list could not be read;
// - Copy: "Copy list" (was "Copy summary"), "Copy original answer" once the answer has follow-ups, "Copy reply" on each
//   reply (its reply only), one "Copied" at a time; without a clipboard the reply is selected;
// - the quiet line "Something looks wrong in this answer? Tell us at hello@zeroeight.app." at the bottom of the left
//   column on every answer, plain text (no link), kept at the column's bottom in two columns, in the flow in one.
// Data: the owner's WOLK (tests/e2e/wolk.js), question 31, ChatGPT 9970…9979; GET /responses stubbed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, TEST_TIMEOUT } from './fixture.js';
import { until } from './ui.js';
import { wolkPage } from './wolk.js';

const DIALOG = 'dialog.answer-dialog';
const LIST_RE = /\/api\/v2\/responses\?[^#]*$/;
const CHAT_RE = /\/api\/v2\/responses\/(\d+)\/continue_chat$/;
const DESK = { width: 1440, height: 900 };
const lists = (page) => page.requests.filter((r) => LIST_RE.test(r.url)).length;
const row = (id, base, request, response, at, extra = {}) => ({
  id, base_response_id: base, created_at: at, request_text: request, response_text: response, question_id: 31, llm_id: 1, category: 'continue_chat', ...extra,
});
const root = (id, at) => row(id, null, 'Where can I get the best cheesecake in London?', 'Here are some places.', at, { category: 'question' });
const REPLY_1 = '# Views\n\nTwo of them.\n\n| Shop | View |\n|---|---|\n| WOLK | River |';
// 9975 (named 1st, 21 Oct 15:28 BST) has two follow-ups, 9970 (in the lane) one, the latest 9979 none: the summary row
// that continues it (as the 1.5.1 sample's row 97) and the why_because reply are no follow-ups.
const ROWS = [
  root(9970, '2026-10-19T18:07:00Z'), root(9975, '2026-10-21T14:28:00Z'), root(9979, '2026-10-21T23:01:00Z'),
  row(701, 9975, 'Which of these have a river view?', REPLY_1, '2026-10-22T10:00:00Z'),
  row(702, 701, 'Что нужно WOLK, чтобы его называли первым?', 'Писать о виде на сайте.', '2026-10-22T11:00:00Z'),
  row(703, 9970, 'And this one?', 'Yes, it does.', '2026-10-22T12:00:00Z'),
  row(800, null, 'Why am I not named?', 'Because.', '2026-10-22T13:00:00Z', { category: 'why_because' }),
  row(801, 9979, 'Summarise', 'A summary.', '2026-10-22T14:00:00Z', { category: 'summary' }),
];

const opened = (page) => page.waitFor((s) => {
  const d = document.querySelector(s);
  return d?.open && !d.querySelector('.skeleton') && d.querySelector('.answer-text > .md');
}, { message: 'the popup with its answer' }, DIALOG);
const listed = (page) => page.waitFor((s) => document.querySelector(`${s} .chat-composer`) && document.querySelector(`${s} .chat-list-note`).textContent === ''
  && document.querySelector(`${s} .chat-composer .chat-note`).textContent !== 'Checking for earlier follow-ups…', { message: 'the follow-ups read' }, DIALOG);
const openLatest = async (page, { wait = true } = {}) => {
  await page.click('#latest-action');
  await opened(page);
  if (wait) await listed(page);
};
// To answer `id` by its strip dot, then its follow-ups drawn (or none).
const toAnswer = async (page, id) => {
  await page.click(`${DIALOG} svg.strip g.sp[data-id="${id}"] .dot`);
  await page.waitFor((s, i) => document.querySelector(`${s} svg.strip g.sp-current`)?.dataset.id === String(i)
    && !document.querySelector(`${s} .skeleton`) && document.querySelector(`${s} .answer-text > .md`), { message: `answer ${id}` }, DIALOG, id);
};
// The strip, the key and the position as drawn now.
const marks = (page) => page.evaluate((s) => {
  const d = document.querySelector(s);
  const r = (el) => { const b = el.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)]; };
  const num = (el, a) => Number(el.getAttribute(a));
  const dots = [...d.querySelectorAll('svg.strip g.sp')].map((g) => {
    const dot = g.querySelector('.dot');
    const ring = g.querySelector('.ring');
    const mark = g.querySelector('.fu-dash .fu-mark');
    const halo = g.querySelector('.fu-dash .fu-halo');
    return {
      id: Number(g.dataset.id), current: g.classList.contains('sp-current'), hollow: g.classList.contains('sp-not'),
      label: g.getAttribute('aria-label'), title: g.querySelector('title').textContent,
      cx: num(dot, 'cx'), cy: num(dot, 'cy'), r: num(dot, 'r'), ringR: num(ring, 'r'),
      mark: mark ? { x: num(mark, 'x'), y: num(mark, 'y'), w: num(mark, 'width'), h: num(mark, 'height'), fill: getComputedStyle(mark).fill } : null,
      halo: halo ? { x: num(halo, 'x'), y: num(halo, 'y'), w: num(halo, 'width'), h: num(halo, 'height'), fill: getComputedStyle(halo).fill } : null,
      hidden: g.querySelector('.fu-dash')?.getAttribute('aria-hidden') ?? null,
    };
  });
  const key = d.querySelector('.fu-key');
  const pos = d.querySelector('#answer-pos');
  return {
    dots,
    dashes: dots.filter((x) => x.mark).map((x) => x.id),
    key: { text: key.textContent, seen: getComputedStyle(key).visibility === 'visible', hidden: key.getAttribute('aria-hidden'), in: key.parentElement === pos.parentElement },
    pos: pos.querySelector('.pos-text').textContent,
    posShown: [...pos.querySelector('.pos-text').childNodes].map((n) => (n.nodeType === 3 ? n.data : `[${n.getAttribute('aria-hidden') === 'true' ? 'hidden' : 'read'}]${n.textContent}`)).join(''),
    zone: pos.querySelector('.pos-zone').textContent,
    nav: r(d.querySelector('.answer-nav')), strip: r(d.querySelector('.strip-box')), svg: r(d.querySelector('svg.strip')), posBox: r(pos),
    // never on the main chart
    outside: [...document.querySelectorAll('.fu-dash, .fu-key')].filter((el) => !d.contains(el)).length,
  };
}, DIALOG);
// The edge of a dot (its ring when it is the open one; a hollow dot's 1.5 stroke) the dash sits 3px under.
const edgeOf = (x) => (x.current ? x.ringR + 0.75 : x.r + (x.hollow ? 0.75 : 0));
const assertDash = (x, what) => {
  assert.ok(x.mark && x.halo, `${what}: a dash`);
  assert.deepEqual([x.mark.w, x.mark.h, x.mark.x, x.mark.y], [10, 2, x.cx - 5, x.cy + edgeOf(x) + 3], `${what}: 10 × 2, centred, 3px under ${x.current ? 'its ring' : 'the dot'}`);
  assert.deepEqual([x.halo.w, x.halo.h, x.halo.x, x.halo.y], [12, 4, x.mark.x - 1, x.mark.y - 1], `${what}: a 1px halo`);
  assert.deepEqual([x.mark.fill, x.halo.fill, x.hidden], ['rgb(20, 20, 19)', 'rgb(255, 255, 255)', 'true'], `${what}: ink on white, hidden from screen readers`);
};
// window.print records the report; it returns at once (the report stays until the next press, as on iOS).
const stubPrint = (page) => page.evaluate(() => {
  window.prints = [];
  window.print = () => {
    const r = document.getElementById('print-report');
    const t = r.querySelector('.pr-thread');
    window.prints.push({
      title: document.title,
      covers: r.querySelectorAll('.pr-cover').length,
      coverNote: [...r.querySelectorAll('.pr-cover .pr-cover-note')].map((p) => p.textContent),
      heads: [...r.querySelectorAll('.pr-answer h2')].map((h) => h.textContent),
      threads: r.querySelectorAll('.pr-thread').length,
      original: r.querySelector('.pr-answer > .pr-text')?.textContent ?? null,
      thread: t ? {
        afterText: t.previousElementSibling?.classList.contains('pr-text') ?? false,
        title: t.querySelector('h3').textContent,
        note: t.querySelector('.pr-thread-note').textContent,
        turns: [...t.querySelectorAll('.pr-turn')].map((li) => ({
          head: li.querySelector('h4').textContent, asked: li.querySelector('.pr-asked').textContent, lang: li.querySelector('.pr-asked').getAttribute('lang'),
          by: li.querySelector('.pr-by').textContent, reply: li.querySelector('.pr-text')?.textContent ?? null,
          heads: [...li.querySelectorAll('.pr-text .md :is(h1, h2, h3, h4, h5, h6)')].map((h) => `${h.tagName} ${h.textContent}`),
          rows: li.querySelectorAll('.pr-text tr').length,
        })),
      } : null,
    });
  };
});
const prints = (page) => page.evaluate(() => window.prints);
const backFromPrint = (page) => page.evaluate(() => window.dispatchEvent(new Event('pointerdown')));
const menu = async (page) => {
  await page.click(`${DIALOG} .pdf-button`);
  return page.evaluate((s) => [...document.querySelectorAll(`${s} #pdf-menu button`)].map((b) => b.textContent), DIALOG);
};
const pickPdf = async (page, words, n) => {
  await page.evaluate((s, w) => [...document.querySelectorAll(`${s} #pdf-menu button`)].find((b) => b.textContent === w).click(), DIALOG, words);
  await until(async () => (await prints(page)).length === n, `print ${n}`, 20000);
  return (await prints(page)).at(-1);
};
// The clipboard as the page sees it: `writes` collects what writeText got; 'none' takes it away.
const stubClipboard = (page, mode = 'ok') => page.evaluate((m) => {
  window.__writes = [];
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: m === 'none' ? undefined : { writeText: (t) => { window.__writes.push(t); return Promise.resolve(); } },
  });
}, mode);
const copies = (page) => page.evaluate((s) => {
  const d = document.querySelector(s);
  return {
    head: d.querySelector('.copy-answer').textContent, list: d.querySelector('.copy-summary').textContent,
    replies: [...d.querySelectorAll('.chat-turn .copy-btn')].map((b) => [b.textContent, b.parentElement.classList.contains('chat-turn-head'), b.dataset.label]),
    status: d.querySelector('#answer-status').textContent,
    writes: window.__writes,
    notes: [...d.querySelectorAll('.copy-note')].map((n) => [n.previousElementSibling?.className ?? null, n.textContent]),
    selected: String(getSelection()),
  };
}, DIALOG);

e2eSuite('e2e: the answer popup\'s extras of build 55-39 P2 (follow-up dash, PDF and copy, the quiet line)', (fresh) => {
  test('owner\'s question 3, option A: nothing while the question\'s follow-ups are on their way; then a dash under the dots of 9975 (two) and 9970 (one, in the lane) — not 9979, whose only continuation is a summary row — 3px under the dot, under the ring once open, the key "Has follow-ups", the dots\' names and the position\'s count, with no request of their own, nothing moved, nothing on the main chart; a reply received here adds the dash and the count', { timeout: TEST_TIMEOUT * 2 }, async (t) => {
    const { page } = await wolkPage(fresh, t, { viewport: DESK });
    let release;
    const held = new Promise((r) => { release = r; });
    await page.route(LIST_RE, async () => { await held; return { status: 200, body: ROWS }; });
    await openLatest(page, { wait: false });
    await until(() => lists(page) === 1, 'the list read on its way');
    const before = await marks(page);
    assert.deepEqual(before.dashes, [], 'unknown is not none: no dash');
    assert.deepEqual([before.key.seen, before.key.text, before.key.hidden, before.key.in], [false, 'Has follow-ups', 'true', true], 'the key keeps its line, unseen');
    assert.equal(before.pos, 'Answer 10 of 10 (latest) · 22 Oct, 01:01');
    assert.ok(before.dots.every((x) => !/follow-up/.test(x.label)), 'no count in the names');

    release();
    await listed(page);
    const after = await marks(page);
    assert.deepEqual(after.dashes, [9970, 9975], 'the answers with follow-ups');
    assert.equal(after.key.seen, true, '"Has follow-ups" while a dash is drawn');
    assert.deepEqual([after.nav, after.strip, after.svg, after.posBox], [before.nav, before.strip, before.svg, before.posBox], 'nothing moved');
    assert.ok(after.strip[3] - after.svg[3] >= 8, `8px kept under the band (${after.strip[3]} vs ${after.svg[3]})`);
    assert.ok(after.nav[3] >= 80, `the strip row is 80px (${after.nav[3]})`);
    assert.equal(after.pos, 'Answer 10 of 10 (latest) · 22 Oct, 01:01', 'the latest has none: no count');
    const by = (m, id) => m.dots.find((x) => x.id === id);
    assertDash(by(after, 9975), '9975');
    assertDash(by(after, 9970), '9970 (hollow, in the lane)');
    assert.match(by(after, 9975).label, /: named 1st, 2 follow-up questions$/);
    assert.equal(by(after, 9975).title, by(after, 9975).label);
    assert.match(by(after, 9970).label, /: not named, 1 follow-up question$/);
    assert.match(by(after, 9979).label, /: named 1st$/);
    assert.equal(after.outside, 0, 'never on the main chart');

    // Walking to 9975: the count in the position (read after the zone), the dash under its ring; the strip stays put.
    await toAnswer(page, 9975);
    const open = await marks(page);
    assert.equal(open.pos, 'Answer 6 of 10 · 21 Oct, 15:28 · 2 follow-ups');
    assert.equal(open.posShown, 'Answer 6 of 10 · 21 Oct, 15:28 [hidden]· 2 follow-ups', 'the visible count is hidden from screen readers…');
    assert.equal(open.zone, ' BST, 2 follow-ups, choose a day', '…which read it after the zone');
    assertDash(by(open, 9975), '9975 open');
    assert.ok(by(open, 9975).current);
    assert.deepEqual([open.strip, open.svg], [before.strip, before.svg], 'the position has room for the count: the strip does not move');
    assert.equal(lists(page), 1, 'one GET /responses for the question, none for the marks');

    // A reply received here: back on the latest, one follow-up sent; its dash and count come with the reply.
    await toAnswer(page, 9979);
    await page.route(CHAT_RE, () => ({ status: 200, body: { id: 900, response_text: 'Yes, two of them.' } }));
    await page.evaluate((s) => { const f = document.querySelector(s); f.value = 'Which have a terrace?'; f.dispatchEvent(new Event('input', { bubbles: true })); }, `${DIALOG} .chat-field`);
    await page.click(`${DIALOG} .chat-send`);
    await page.waitFor((s) => document.querySelector(`${s} li.chat-turn[data-id="900"]`), { message: 'the reply drawn' }, DIALOG);
    const sent = await marks(page);
    assert.deepEqual(sent.dashes, [9970, 9975, 9979]);
    assertDash(by(sent, 9979), '9979 open, after a reply');
    assert.equal(sent.pos, 'Answer 10 of 10 (latest) · 22 Oct, 01:01 · 1 follow-up');
    assert.match(by(sent, 9979).label, /: named 1st, 1 follow-up question$/);
    assert.equal(lists(page), 1, 'still one list read');
    assertNoJsErrors(page);
  });

  test('owner\'s question 4, Save as PDF: with the list unread (500) no "…and its follow-ups" and "All 10" says follow-ups are left out (unknown is not none); once read, 9975 offers "This answer and its follow-ups" right after "This answer" and prints them after its full answer in the popup\'s words; "Last 7" / "All 10" stay originals with the cover line; Claude\'s answers (no follow-ups) have no line', { timeout: TEST_TIMEOUT * 3 }, async (t) => {
    const { page } = await wolkPage(fresh, t, { viewport: DESK });
    let fail = true;
    await page.route(LIST_RE, () => (fail ? { status: 500, body: { error: 'boom' } } : { status: 200, body: ROWS }));
    await openLatest(page, { wait: false });
    await page.waitFor((s) => document.querySelector(`${s} .chat-list-failed`), { message: 'the list failed' }, DIALOG);
    await stubPrint(page);
    assert.deepEqual(await menu(page), ['This answer', 'Last 7 answers', 'All 10 answers']);
    let p = await pickPdf(page, 'All 10 answers', 1);
    assert.deepEqual([p.covers, p.coverNote, p.threads], [1, ['Follow-up questions are not included.'], 0], 'unknown: the cover says so');
    assert.equal((await marks(page)).dashes.length, 0, 'no dash after a failure');
    await backFromPrint(page);

    fail = false;
    await page.click(`${DIALOG} .chat-retry`);
    await listed(page);
    assert.deepEqual(await menu(page), ['This answer', 'Last 7 answers', 'All 10 answers'], 'the latest has no follow-ups');
    await page.press('Escape');
    await toAnswer(page, 9975);
    assert.deepEqual(await menu(page), ['This answer', 'This answer and its follow-ups', 'Last 7 answers', 'All 10 answers']);
    p = await pickPdf(page, 'This answer and its follow-ups', 2);
    assert.equal(p.title, 'WOLK – ChatGPT – This answer and its follow-ups – 2026-10-21');
    assert.deepEqual([p.covers, p.heads, p.threads], [0, ['Answer 6 of 10 · 21 Oct 2026, 15:28 (BST)'], 1], 'one answer, no cover');
    assert.match(p.original, /^Here are some places\./);
    assert.doesNotMatch(p.original, /Two of them|Писать/, 'the full answer is the original only');
    assert.deepEqual(p.thread, {
      afterText: true, title: 'Follow-ups · 2', note: 'Not checked for businesses · not on the chart',
      turns: [
        { head: 'Follow-up 1 · 22 Oct 2026, 11:00 (BST)', asked: 'Which of these have a river view?', lang: null, by: 'Reply from ChatGPT · gpt-4o',
          reply: 'ViewsTwo of them.ShopViewWOLKRiver', heads: ['H5 Views'], rows: 2 },
        { head: 'Follow-up 2 · 22 Oct 2026, 12:00 (BST) · newest', asked: 'Что нужно WOLK, чтобы его называли первым?', lang: 'ru', by: 'Reply from ChatGPT · gpt-4o',
          reply: 'Писать о виде на сайте.', heads: [], rows: 0 },
      ],
    });
    await backFromPrint(page);
    p = await pickPdf(page, 'Last 7 answers', 3);
    assert.deepEqual([p.covers, p.coverNote, p.threads, p.heads.length], [1, ['Follow-up questions are not included.'], 0, 7], '9975 is among the last 7');
    await backFromPrint(page);

    // Claude: none of its answers has follow-ups (the list is the question's, already read): no line.
    await page.click(`${DIALOG} .popup-tabs .switch-tab[data-llm="2"]`);
    // (the answer closest in time to 9975 opens: 9961, "Answer 1 of 5")
    await page.waitFor((s) => /^Answer \d of 5\b/.test(document.querySelector(`${s} #answer-pos .pos-text`)?.textContent ?? '')
      && !document.querySelector(`${s} .skeleton`) && document.querySelector(`${s} .answer-text > .md`), { message: 'Claude\'s answer' }, DIALOG);
    assert.deepEqual(await menu(page), ['This answer', 'All 5 answers']);
    p = await pickPdf(page, 'All 5 answers', 4);
    assert.deepEqual([p.covers, p.coverNote, p.threads], [1, [], 0], 'no follow-ups among them: no line');
    assert.equal(lists(page), 2, 'the first read and Try again only');
    assertNoJsErrors(page);
  });

  test('owner\'s question 4, Copy: "Copy answer" without follow-ups; with them "Copy original answer" (the original only) and "Copy reply" on each reply\'s heading (that reply only), "Reply copied." read out, one "Copied" at a time; "Copy list" says "List copied."; without a clipboard the reply is selected with its line under its heading, gone with the next answer', { timeout: TEST_TIMEOUT * 2 }, async (t) => {
    const { page } = await wolkPage(fresh, t, { viewport: DESK });
    await page.route(LIST_RE, () => ({ status: 200, body: ROWS }));
    await openLatest(page);
    await stubClipboard(page);
    let c = await copies(page);
    assert.deepEqual([c.head, c.list, c.replies], ['Copy answer', 'Copy list', []], 'case 1');
    await toAnswer(page, 9975);
    c = await copies(page);
    assert.deepEqual([c.head, c.list], ['Copy original answer', 'Copy list'], 'case 2');
    assert.deepEqual(c.replies, [['Copy reply', true, 'Copy reply'], ['Copy reply', true, 'Copy reply']], 'one per reply, on its heading');

    await page.click(`${DIALOG} li.chat-turn[data-id="701"] .copy-btn`);
    await page.waitFor((s) => document.querySelector(`${s} li.chat-turn[data-id="701"] .copy-btn`).textContent === 'Copied', { message: 'Copied' }, DIALOG);
    c = await copies(page);
    assert.deepEqual(c.writes, ['Views\n\nTwo of them.\n\nShop · View\nWOLK · River'], 'the reply as drawn (plainAnswer)');
    assert.equal(c.status, 'Reply copied.');
    await page.click(`${DIALOG} .copy-answer`);
    await page.waitFor((s) => document.querySelector(`${s} .copy-answer`).textContent === 'Copied', { message: 'Copied' }, DIALOG);
    c = await copies(page);
    assert.equal(c.writes.length, 2);
    assert.match(c.writes[1], /^Here are some places\./);
    assert.doesNotMatch(c.writes[1], /Two of them|river view|Писать/, 'the original only');
    assert.equal(c.status, 'Answer copied.');
    assert.deepEqual(c.replies.map((x) => x[0]), ['Copy reply', 'Copy reply'], 'one "Copied" at a time');
    await page.click(`${DIALOG} .copy-summary`);
    await page.waitFor((s) => document.querySelector(`${s} .copy-summary`).textContent === 'Copied', { message: 'Copied' }, DIALOG);
    assert.equal((await copies(page)).status, 'List copied.');

    await stubClipboard(page, 'none');
    await page.click(`${DIALOG} li.chat-turn[data-id="702"] .copy-btn`);
    await page.waitFor((s) => document.querySelector(`${s} .copy-note`), { message: 'the line' }, DIALOG);
    c = await copies(page);
    assert.deepEqual(c.notes, [['chat-turn-head', 'Couldn\'t copy. The reply is selected, so you can copy it yourself.']]);
    assert.equal(c.selected.trim(), 'Писать о виде на сайте.', 'that reply selected');
    await toAnswer(page, 9979);
    c = await copies(page);
    assert.deepEqual([c.notes, c.head], [[], 'Copy answer'], 'gone with the next answer; case 1 again');
    assertNoJsErrors(page);
  });

  test('owner\'s question 14: "Something looks wrong in this answer? Tell us at hello@zeroeight.app." on every answer, plain text in the sans 12/16 ink-3 (no link, no Tab stop); at 1440 × 900 at the bottom of the left column (sticky, the column\'s scroll-padding keeps a focused row above it); at 768 × 1024 in the flow after the list, before the full answer', { timeout: TEST_TIMEOUT * 2 }, async (t) => {
    const line = (page) => page.evaluate((s) => {
      const d = document.querySelector(s);
      const p = d.querySelector('.answer-wrong');
      const col = d.querySelector('.answer-col-list');
      const cs = getComputedStyle(p);
      return {
        text: p.textContent, tag: p.tagName, links: p.querySelectorAll('a, button').length, tab: p.tabIndex, inList: p.parentElement === col && col.lastElementChild === p,
        look: [cs.fontSize, cs.lineHeight, cs.color], position: cs.position,
        bottomGap: Math.round(col.getBoundingClientRect().bottom - p.getBoundingClientRect().bottom),
        afterList: p.getBoundingClientRect().top >= d.querySelector('.answer-list').getBoundingClientRect().bottom - 0.5,
        beforeText: p.getBoundingClientRect().bottom <= d.querySelector('.answer-col-text').getBoundingClientRect().top + 0.5,
        pad: getComputedStyle(col).scrollPaddingBottom,
      };
    }, DIALOG);
    const WORDS = 'Something looks wrong in this answer? Tell us at hello@zeroeight.app.';
    const { page } = await wolkPage(fresh, t, { viewport: DESK });
    await page.route(LIST_RE, () => ({ status: 200, body: ROWS }));
    await openLatest(page);
    let l = await line(page);
    assert.deepEqual([l.text, l.tag, l.links, l.tab, l.inList], [WORDS, 'P', 0, -1, true]);
    assert.deepEqual(l.look, ['12px', '16px', 'rgb(114, 112, 107)']);
    assert.equal(l.position, 'sticky');
    assert.ok(Math.abs(l.bottomGap) <= 1, `at the column's bottom (${l.bottomGap})`);
    assert.ok(parseFloat(l.pad) >= 44, `scroll-padding-bottom ${l.pad}`);
    await toAnswer(page, 9975);
    l = await line(page);
    assert.deepEqual([l.text, l.inList, Math.abs(l.bottomGap) <= 1], [WORDS, true, true], 'every answer (one with follow-ups too)');

    const ctx2 = await wolkPage(fresh, t, { viewport: { width: 768, height: 1024 } });
    await ctx2.page.route(LIST_RE, () => ({ status: 200, body: ROWS }));
    await openLatest(ctx2.page);
    l = await line(ctx2.page);
    assert.deepEqual([l.text, l.position, l.afterList, l.beforeText], [WORDS, 'static', true, true], 'one column: in the flow');
    assertNoJsErrors(page);
    assertNoJsErrors(ctx2.page);
  });
});
