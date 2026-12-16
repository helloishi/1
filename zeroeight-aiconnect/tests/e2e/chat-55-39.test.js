// Build 55-39 P1: the follow-up chat as the design spec accepted on 13 Nov 2026 draws it (docs/design-1.5.0/result.json,
// function "chat"; boards ChatCase1, ChatCase2, ChatStates, Phone; owner's questions 0, 1, 2), with contract 1.5.1's
// category (owner's decisions of 13 Nov 2026) and the late reply (owner's decision of 14 Nov 2026). What
// e2e/follow-up.test.js does not pin in depth:
// - owner's question 1: the composer pinned at the bottom of the answer column while the column is at least 520px tall
//   (1440 × 900), in the flow below that (1366 × 768) and in the one-column popup (768 × 1024), with the 44px jump link
//   at the end of the verdict line only while it is in the flow;
// - the line takes only "continue_chat" rows (a row without category keeps the old rule; why_because and summary rows
//   never join it, the sample's "summary" row 97 included: backend question 100 open); a reply's assistant from its
//   llm_id when GET /llms has it, else the original's;
// - the jump links (from two follow-ups): a press focuses that turn's heading, the one in view carries aria-current;
// - the late reply: after "Stop waiting" (the request aborted) or a lost connection the page looks for the reply in GET
//   /responses every 2 minutes, for up to 30 minutes after the call ended, while the popup is open (never at the
//   opening, stopped on close), on a page-side clock; on the mock with CHAT=storedhang (stored, no reply until the
//   page gives up) and CHAT=storeddrop (stored, the connection closed).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, TEST_TIMEOUT } from './fixture.js';
import { until, signIn } from './ui.js';
import { wolkPage, ZONE, detailOf } from './wolk.js';
import { WOLK_CHATGPT } from './chart-geometry.js';

const DIALOG = 'dialog.answer-dialog';
const BOX = `${DIALOG} section.answer-chat`;
const FIELD = `${DIALOG} .chat-composer textarea.chat-field`;
const CHAT_RE = /\/api\/v2\/responses\/(\d+)\/continue_chat$/;
const LIST_RE = /\/api\/v2\/responses\?[^#]*$/;
const MIN = 60 * 1000;
const LATEST = WOLK_CHATGPT.at(-1).id; // 9979, question 31, ChatGPT
const STOPPED = 'Stopped waiting. The reply may still come.';

// The page-side clock (as e2e/summary.test.js): a setTimeout of 60 s or more is held until __clock.advance moves
// Date.now past its time; shorter ones run on the real clock.
const CLOCK = `(() => {
  const realNow = Date.now.bind(Date), realSet = window.setTimeout.bind(window), realClear = window.clearTimeout.bind(window);
  let offset = 0, next = -1;
  const slow = new Map();
  Date.now = () => realNow() + offset;
  window.setTimeout = (fn, ms = 0, ...args) => {
    if (typeof fn !== 'function' || !(ms >= 60000)) return realSet(fn, ms, ...args);
    const id = next--;
    slow.set(id, { due: Date.now() + ms, delay: ms, run: () => fn(...args) });
    return id;
  };
  window.clearTimeout = (id) => { if (slow.has(id)) slow.delete(id); else realClear(id); };
  window.__clock = {
    pending: () => [...slow.values()].map((x) => ({ delay: x.delay, left: x.due - Date.now() })),
    advance: (ms) => {
      offset += ms;
      for (const [id, x] of [...slow].sort((a, b) => a[1].due - b[1].due)) if (x.due <= Date.now() && slow.has(id)) { slow.delete(id); x.run(); }
    },
  };
})();`;
const installClock = (page) => page.send('Page.addScriptToEvaluateOnNewDocument', { source: CLOCK });
const advance = (page, ms) => page.evaluate((n) => window.__clock.advance(n), ms);
const timers = (page) => page.evaluate(() => window.__clock.pending());

const lists = (page) => page.requests.filter((r) => LIST_RE.test(r.url)).map((r) => new URL(r.url).search);
const posts = (page) => page.requests.filter((r) => CHAT_RE.test(r.url)).map((r) => [Number(r.url.match(CHAT_RE)[1]), r.postData]);
const listsIn = (page, n) => until(() => lists(page).length === n, `${n} GET /responses`);
const shows = (page, fn, message, ...args) => page.waitFor(fn, { message }, DIALOG, ...args);
const opened = (page) => page.waitFor((s) => {
  const d = document.querySelector(s);
  return d?.open && !d.querySelector('.skeleton') && d.querySelector('.answer-text > .md');
}, { message: 'the popup with its answer' }, DIALOG);
const listed = (page) => shows(page, (s) => document.querySelector(`${s} .chat-composer`) && document.querySelector(`${s} .chat-list-note`).textContent === ''
  && document.querySelector(`${s} .chat-composer .chat-note`).textContent !== 'Checking for earlier follow-ups…', 'the follow-ups read');
const closed = (page) => page.waitFor((s) => !document.querySelector(s), { message: 'the popup closed' }, DIALOG);
const turnsIn = (page, n) => shows(page, (s, k) => [...document.querySelectorAll(`${s} section.answer-chat li.chat-turn:not(.chat-pending)`)].filter((li) => !li.closest('[hidden]')).length === k, `${n} follow-up(s)`, n);
const pendingIs = (page, words) => shows(page, (s, w) => document.querySelector(`${s} li.chat-pending .chat-turn-title`)?.textContent.endsWith(w), `the pending turn "${words}"`, words);
const typeIn = async (page, words) => {
  await page.evaluate((s) => { const f = document.querySelector(s); f.value = ''; f.dispatchEvent(new Event('input', { bubbles: true })); f.focus(); }, FIELD);
  await page.send('Input.insertText', { text: words });
};
const chord = async (page, modifiers = 2) => {
  const base = { key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13, modifiers };
  await page.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...base });
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
};
async function hold(page, re) {
  const calls = [];
  await page.route(re, (req) => new Promise((resolve) => { calls.push({ url: req.url, answer: resolve }); }));
  return calls;
}
const callsIn = (calls, n) => until(() => calls.length === n, `${n} held call(s)`);
const noMotion = (page) => page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
const openLatest = async (page) => {
  await page.click('#latest-action');
  await opened(page);
  await listed(page);
  page.requests.length = 0;
};
// A GET /responses row of question 31 (WOLK), as 1.5.1 shapes it; `extra` overrides (a key set to undefined is left out).
const row = (id, base, request, response, at, extra = {}) => {
  const r = { id, base_response_id: base, created_at: at, request_text: request, response_text: response, question_id: 31, llm_id: 1, category: 'continue_chat', ...extra };
  for (const k of Object.keys(r)) if (r[k] === undefined) delete r[k];
  return r;
};
const ROOT = row(LATEST, null, 'Where can I get the best cheesecake in London?', 'Here are some places.', '2026-10-21T20:00:00Z', { category: 'question' });

// Where the composer is and what it is: pinned, the jump link, the composer against the column.
const layout = (page) => page.evaluate((d) => {
  const dialog = document.querySelector(d);
  const col = dialog.querySelector('.answer-col-text');
  const comp = dialog.querySelector('.chat-composer');
  const r = (el) => el.getBoundingClientRect();
  const shown = (el) => !!el && !el.closest('[hidden]') && el.getClientRects().length > 0;
  return {
    pinned: col.classList.contains('chat-pinned'),
    position: getComputedStyle(comp).position,
    colH: col.clientHeight,
    jump: shown(dialog.querySelector('.chat-jump-box')) ? dialog.querySelector('.chat-jump').textContent : null,
    // The composer's bottom against the column's visible bottom (two columns) or the popup's (one column).
    bottomGap: Math.round((getComputedStyle(col).overflowY === 'auto' ? r(col).bottom : r(dialog).bottom) - r(comp).bottom),
    after: r(comp).top >= r(dialog.querySelector('.answer-full')).bottom - 0.5,
    pad: getComputedStyle(col).scrollPaddingBottom,
    twoCols: getComputedStyle(col).overflowY === 'auto',
  };
}, DIALOG);

e2eSuite('e2e: the follow-up chat of build 55-39 P1 (design spec of 13 Nov 2026, contract 1.5.1 category, late reply)', (fresh) => {
  test('owner\'s question 1: at 1440 × 900 the composer is pinned at the bottom of the answer column (sticky while the column scrolls, its height the column\'s scroll-padding-bottom), no jump link; at 1366 × 768 (a column under 520px) it is in the flow after the last turn with "Ask a follow-up ↓", which leads to the field; at 768 × 1024 (one column) in the flow with "Ask another follow-up ↓" once there is a follow-up', { timeout: TEST_TIMEOUT * 2 }, async (t) => {
    const reply = ['# Views', '', 'Two of them have river views.', '', ...Array.from({ length: 30 }, (_, i) => `- Line ${i + 1} of a long reply.`)].join('\n');
    let rows = [ROOT];
    const { page } = await wolkPage(fresh, t, { viewport: { width: 1440, height: 900 } });
    await noMotion(page);
    await page.route(LIST_RE, () => ({ status: 200, body: rows }));
    await openLatest(page);
    let l = await layout(page);
    assert.deepEqual([l.pinned, l.position, l.jump, l.twoCols], [true, 'sticky', null, true]);
    assert.ok(l.colH >= 520, `the column is ${l.colH}px tall`);
    assert.ok(Math.abs(l.bottomGap) <= 1, `pinned at the column's bottom (${l.bottomGap})`);
    assert.match(l.pad, /^\d+px$/);
    assert.ok(parseFloat(l.pad) > 80, `scroll-padding-bottom = the composer's height (${l.pad})`);
    // A long follow-up: the column scrolls, the composer stays at its bottom.
    rows = [ROOT, row(700, LATEST, 'Which have river views?', reply, '2026-11-10T11:16:00Z')];
    await page.press('Escape');
    await closed(page);
    t.diagnostic('a fresh page, so the list is read again');
    const ctx2 = await wolkPage(fresh, t, { viewport: { width: 1440, height: 900 } });
    await noMotion(ctx2.page);
    await ctx2.page.route(LIST_RE, () => ({ status: 200, body: rows }));
    await openLatest(ctx2.page);
    await turnsIn(ctx2.page, 1);
    for (const at of ['top', 'middle', 'end']) {
      await ctx2.page.evaluate((d, w) => { const c = document.querySelector(`${d} .answer-col-text`); c.scrollTop = w === 'top' ? 0 : w === 'middle' ? (c.scrollHeight - c.clientHeight) / 2 : c.scrollHeight; }, DIALOG, at);
      l = await layout(ctx2.page);
      assert.ok(l.pinned && Math.abs(l.bottomGap) <= 1, `${at}: pinned (${l.bottomGap})`);
    }
    // 1366 × 768: the column is under 520px: in the flow, after the last turn, with the jump link.
    await ctx2.page.setViewport(1366, 768);
    await ctx2.page.waitFor(() => innerWidth === 1366 && !document.querySelector('.answer-col-text').classList.contains('chat-pinned'), { message: '1366: in the flow' });
    await ctx2.page.evaluate((d) => { document.querySelector(`${d} .answer-col-text`).scrollTop = 0; }, DIALOG);
    l = await layout(ctx2.page);
    assert.deepEqual([l.pinned, l.position, l.jump, l.after], [false, 'static', 'Ask another follow-up ↓', true]);
    assert.ok(l.colH < 520 && l.bottomGap < 0, `below the column's fold (${l.colH}, ${l.bottomGap})`);
    await ctx2.page.click(`${DIALOG} .chat-jump`);
    assert.ok(await ctx2.page.evaluate((s) => document.activeElement === document.querySelector(s), FIELD), 'the link leads to the field');
    l = await layout(ctx2.page);
    assert.ok(l.bottomGap >= -1, `the composer brought into view (${l.bottomGap})`);
    // 768 × 1024: one column, the popup scrolls; in the flow.
    await ctx2.page.setViewport(768, 1024);
    await ctx2.page.waitFor(() => innerWidth === 768, { message: '768' });
    l = await layout(ctx2.page);
    assert.deepEqual([l.twoCols, l.pinned, l.position, l.jump, l.after], [false, false, 'static', 'Ask another follow-up ↓', true]);
    // Back to 1440 × 900: pinned again, the link gone.
    await ctx2.page.setViewport(1440, 900);
    await ctx2.page.waitFor(() => document.querySelector('.answer-col-text').classList.contains('chat-pinned'), { message: 'pinned again' });
    assert.equal((await layout(ctx2.page)).jump, null);
    assertNoJsErrors(page);
    assertNoJsErrors(ctx2.page);
  });

  test('contract 1.5.1 category: only continue_chat rows (and rows without category) join the line — a why_because answer and a summary answer that continue it are left out (the sample\'s 97 too); each reply\'s assistant from its llm_id when GET /llms has it, else the original\'s; the jump links focus their turn, the one in view carries aria-current', { timeout: TEST_TIMEOUT * 2 }, async (t) => {
    const long = (n) => [`# Reply ${n}`, '', ...Array.from({ length: 24 }, (_, i) => `Line ${i + 1} of reply ${n}.`)].join('\n\n');
    const rows = [
      ROOT,
      row(701, LATEST, 'First', long(1), '2026-11-10T10:00:00Z', { llm_id: 2 }), // Claude, by its llm_id
      row(702, LATEST, 'Why not us?', '# Why', '2026-11-11T10:00:00Z', { category: 'why_because' }), // newer, never a branch
      row(703, 701, 'Second', long(2), '2026-11-10T11:00:00Z', { llm_id: 99 }), // unknown assistant: the original's
      row(704, 703, 'As 97 of the sample', '# Summary', '2026-11-10T12:00:00Z', { category: 'summary' }), // backend question 100
      row(705, 703, 'Third', long(3), '2026-11-10T11:30:00Z', { category: undefined, llm_id: undefined, question_id: undefined }), // an older backend
    ];
    const { page } = await wolkPage(fresh, t, { viewport: { width: 1440, height: 900 } });
    await noMotion(page);
    await page.route(LIST_RE, () => ({ status: 200, body: rows }));
    await openLatest(page);
    await turnsIn(page, 3);
    const read = () => page.evaluate((s) => ({
      turns: [...document.querySelectorAll(`${s} li.chat-turn`)].map((li) => [Number(li.dataset.id), li.querySelector('.chat-asked').textContent, li.querySelector('.chat-by').textContent]),
      branched: !document.querySelector(`${s} .chat-branched`).hidden,
      nav: [...document.querySelectorAll('dialog .chat-head-links nav button')].map((b) => [b.textContent, b.getAttribute('aria-current')]),
      focus: document.activeElement?.closest('li')?.dataset.id ?? document.activeElement?.className ?? null,
    }), BOX);
    let r = await read();
    assert.deepEqual(r.turns, [[701, 'First', 'Reply from Claude · claude-opus-5-5'], [703, 'Second', 'Reply from ChatGPT · gpt-4o'], [705, 'Third', 'Reply from ChatGPT · gpt-4o']]);
    assert.equal(r.branched, false, 'a why_because or summary row is no branch');
    assert.deepEqual(r.nav, [['Original answer', 'true'], ['Follow-up 1', null], ['Follow-up 2', null], ['Follow-up 3 (newest)', null]]);
    // A jump link: the turn's heading takes the focus and comes under the sticky line; aria-current follows.
    await page.clickText('Follow-up 2', { within: 'dialog .chat-head-links button' });
    await page.waitFor((s) => document.activeElement?.closest('li')?.dataset.id === '703', { message: 'Follow-up 2 focused' }, BOX);
    await page.waitFor(() => document.querySelector('dialog .chat-nav-link[aria-current="true"]')?.textContent === 'Follow-up 2', { message: 'aria-current on Follow-up 2' });
    const gap = await page.evaluate((s) => {
      const t = document.querySelector(`${s} li[data-id="703"] .chat-turn-title`).getBoundingClientRect();
      const line = document.querySelector('dialog .answer-col-text .col-title-row').getBoundingClientRect();
      return Math.round(t.top - line.bottom);
    }, BOX);
    assert.ok(gap >= 0 && gap <= 40, `under the sticky line (${gap}px)`);
    await page.evaluate(() => { const c = document.querySelector('dialog .answer-col-text'); c.scrollTop = c.scrollHeight; });
    await page.waitFor(() => document.querySelector('dialog .chat-nav-link[aria-current="true"]')?.textContent === 'Follow-up 3 (newest)', { message: 'the end: the last one' });
    await page.clickText('Original answer', { within: 'dialog .chat-head-links button' });
    await page.waitFor(() => document.activeElement?.classList.contains('chat-orig'), { message: 'the original\'s label focused' });
    // Send goes to the newest stored follow-up (705), not to the newer summary row continuing 703.
    const calls = await hold(page, CHAT_RE);
    await typeIn(page, 'Fourth');
    await chord(page);
    await callsIn(calls, 1);
    assert.equal(Number(calls[0].url.match(CHAT_RE)[1]), 705);
    assertNoJsErrors(page);
  });

  // Fix round A of 55-39 (backend question 100 open: the sample's row 97 continues 96 but says "summary"): a reply the
  // page itself received from continue_chat stays on the line when a later read lists its id under another category.
  test('fix round A of 55-39: Follow-up 1 received here, Follow-up 2 lost (504); "Check for the reply" reads a list that labels Follow-up 1 "summary" — it stays, with the listed created_at and "newest", the turn after it "no reply yet"; Send then continues Follow-up 1 (no branch)', { timeout: TEST_TIMEOUT }, async (t) => {
    let rows = [ROOT];
    const { page } = await wolkPage(fresh, t, { viewport: { width: 1440, height: 900 } });
    await noMotion(page);
    await page.route(LIST_RE, () => ({ status: 200, body: rows }));
    const calls = await hold(page, CHAT_RE);
    await openLatest(page);
    await typeIn(page, 'First');
    await chord(page);
    await callsIn(calls, 1);
    calls[0].answer({ status: 200, body: { id: 100003, response_text: '# One' } });
    await turnsIn(page, 1);
    await typeIn(page, 'Second');
    await chord(page);
    await callsIn(calls, 2);
    calls[1].answer({ status: 504, body: null });
    await pendingIs(page, 'stopped waiting');
    rows = [ROOT, row(100003, LATEST, 'First', '# One', '2026-11-14T10:00:00Z', { category: 'summary' })];
    await page.click(`${BOX} .chat-check`);
    await pendingIs(page, 'no reply yet');
    const when = await page.evaluate(async (iso) => (await import('/admin/texts.js')).fmtWhen(iso), '2026-11-14T10:00:00Z');
    const turns = await page.evaluate((s) => [...document.querySelectorAll(`${s} li.chat-turn`)].map((li) => [li.dataset.id ?? 'pending', li.querySelector('.chat-turn-title').textContent]), BOX);
    assert.deepEqual(turns, [['100003', `Follow-up 1 · ${when} · newest`], ['pending', 'Follow-up 2 · no reply yet']], 'kept, with the listed time');
    assert.equal(lists(page).length, 1, 'one GET');
    await typeIn(page, 'Second');
    await chord(page);
    await callsIn(calls, 3);
    assert.equal(Number(calls[2].url.match(CHAT_RE)[1]), 100003, 'Send continues Follow-up 1');
    calls[2].answer({ status: 200, body: { id: 100004, response_text: '# Two' } });
    await turnsIn(page, 2);
    assertNoJsErrors(page);
  });

  test('the late reply (owner\'s decision of 14 Nov 2026, page-side clock): after "Stop waiting" nothing is sent at once; every 2 minutes ONE GET while the popup is open; the reply found is drawn and read out with the focus left where it was ("Newest follow-up ↓" leads to it); after a lost connection the checks end 30 minutes after the call ended; closing the popup stops them, and opening it again sends nothing at the opening', { timeout: TEST_TIMEOUT * 3 }, async (t) => {
    let rows = [ROOT];
    const { page } = await wolkPage(fresh, t, { viewport: { width: 1440, height: 900 }, before: (ctx) => installClock(ctx.page) });
    await noMotion(page);
    await page.route(LIST_RE, () => ({ status: 200, body: rows }));
    const calls = await hold(page, CHAT_RE);
    await openLatest(page);
    assert.deepEqual(await timers(page), [], 'no check before a reply is lost');
    await typeIn(page, 'Is WOLK open late?');
    await chord(page);
    await callsIn(calls, 1);
    await page.click(`${BOX} .chat-stop`);
    await pendingIs(page, 'stopped waiting');
    assert.deepEqual(lists(page), [], 'nothing sent at once');
    let pending = await timers(page);
    assert.equal(pending.length, 1);
    assert.ok(pending[0].left > 2 * MIN - 2000 && pending[0].left <= 2 * MIN, `the next check in 2 minutes (${pending[0].left})`);
    await advance(page, 2 * MIN - 5000);
    assert.deepEqual(lists(page), [], 'not before 2 minutes');
    await advance(page, 5000);
    await listsIn(page, 1);
    await page.waitFor(() => window.__clock.pending().length === 1, { message: 'the next check scheduled' });
    assert.equal(await page.evaluate((s) => document.querySelector(`${s} li.chat-pending .chat-turn-words`).textContent, BOX), STOPPED, 'not found: still stopped (a background check says nothing)');
    // The focus moves on (the tab row); the reply is listed at the next check.
    await page.evaluate(() => document.querySelector('dialog .popup-tabs .switch-tab, dialog .nav-prev').focus());
    rows = [ROOT, row(555001, LATEST, 'Is WOLK open late?', 'Open until **10pm**.', '2026-11-14T10:00:00Z')];
    await advance(page, 2 * MIN);
    await listsIn(page, 2);
    await turnsIn(page, 1);
    const c = await page.evaluate((d) => ({
      status: document.querySelector(`${d} #answer-status`).textContent,
      note: document.querySelector(`${d} .chat-note`).textContent,
      focus: document.activeElement?.className,
      field: [document.querySelector(`${d} .chat-field`).value, document.querySelector(`${d} .chat-field`).readOnly],
      pending: !!document.querySelector(`${d} li.chat-pending`)?.isConnected,
    }), DIALOG);
    assert.deepEqual([c.status, c.note, c.field, c.pending], ['ChatGPT replied.', 'Newest follow-up ↓', ['', false], false]);
    assert.match(c.focus, /nav-prev|switch-tab/, 'the focus left where it was');
    assert.deepEqual(await timers(page), [], 'nothing more to look for');
    await page.click(`${DIALOG} .chat-newest-link`);
    await page.waitFor((s) => document.activeElement?.closest('li')?.dataset.id === '555001', { message: 'the newest heading focused' }, BOX);
    // A lost connection (status 0): the checks go on for 30 minutes after the call ended, then stop.
    page.unroute(CHAT_RE);
    await page.route(CHAT_RE, () => ({ fail: true }));
    await typeIn(page, 'And on Sundays?');
    await chord(page);
    await pendingIs(page, 'stopped waiting');
    page.requests.length = 0;
    for (let i = 1; i <= 15; i += 1) {
      await page.waitFor(() => window.__clock.pending().length === 1, { message: `check ${i} scheduled` });
      await advance(page, 2 * MIN);
      await listsIn(page, i);
    }
    await page.waitFor(() => window.__clock.pending().length === 0, { message: 'no check after 30 minutes' });
    await advance(page, 10 * MIN);
    assert.equal(lists(page).length, 15, '15 checks: 2, 4 … 30 minutes');
    // "Check for the reply" still works by hand.
    await page.click(`${BOX} .chat-check`);
    await listsIn(page, 16);
    await pendingIs(page, 'no reply yet');
    // Another lost reply, then the popup closes: the checks stop; opened again, nothing at the opening, the next check
    // 2 minutes after it.
    await page.click(`${DIALOG} .chat-send`);
    await pendingIs(page, 'stopped waiting');
    page.requests.length = 0;
    assert.equal((await timers(page)).length, 1);
    await page.press('Escape');
    await closed(page);
    assert.deepEqual(await timers(page), [], 'stopped with the popup');
    await advance(page, 5 * MIN);
    assert.deepEqual(lists(page), []);
    await page.click('#latest-action');
    await opened(page);
    await new Promise((r) => setTimeout(r, 300));
    assert.deepEqual(lists(page), [], 'nothing sent at the opening');
    pending = await timers(page);
    assert.equal(pending.length, 1);
    assert.ok(pending[0].left > 2 * MIN - 2000, `2 minutes after the opening (${pending[0].left})`);
    await advance(page, 2 * MIN);
    await listsIn(page, 1);
    assertNoJsErrors(page);
  });

  test('the mock: CHAT=storedhang (stored, no reply until the page gives up) — "Stop waiting" aborts, the turn is "stopped waiting", and the first check 2 minutes later finds the stored reply; CHAT=storeddrop (stored, then the connection closed) — "stopped waiting" at once, found 2 minutes later; one POST each', { timeout: TEST_TIMEOUT * 2 }, async (t) => {
    for (const mode of ['storedhang', 'storeddrop']) {
      const ctx = await fresh(t, { env: { CHAT: mode } });
      const { page } = ctx;
      await page.setTimezone(ZONE);
      await noMotion(page);
      await installClock(page);
      await signIn(ctx, 2);
      await page.waitFor(() => document.querySelector('#latest-action'), { message: 'the analytics page' });
      await openLatest(page);
      await typeIn(page, `Asked with ${mode}`);
      await chord(page);
      if (mode === 'storedhang') {
        await until(() => posts(page).length === 1, 'the POST');
        await new Promise((r) => setTimeout(r, 300));
        assert.equal(await page.evaluate((s) => document.querySelector(`${s} li.chat-pending .chat-turn-words`).textContent, BOX), 'Asking ChatGPT… This can take a while.');
        await page.click(`${BOX} .chat-stop`);
      }
      await pendingIs(page, 'stopped waiting');
      assert.deepEqual(lists(page), [], `${mode}: nothing at once`);
      await advance(page, 2 * MIN);
      await listsIn(page, 1);
      await turnsIn(page, 1);
      const turn = await page.evaluate((s) => [document.querySelector(`${s} li.chat-turn .chat-asked`).textContent, document.querySelector(`${s} li.chat-turn .chat-by`).textContent], BOX);
      assert.deepEqual(turn, [`Asked with ${mode}`, 'Reply from ChatGPT · gpt-4o'], mode);
      assert.equal(posts(page).length, 1, `${mode}: one POST`);
      assertNoJsErrors(page);
    }
  });
  // Fix round B of 55-39 (the spec's principle "Focus and scroll never jump…": a column scrolls when the action started
  // from the control that still has the focus; WCAG 2.4.11 and 4.1.3): with the composer pinned, everything after Send
  // was drawn under it (the turn on its way, the owner's words, Check for the reply) and only the note changed.
  test('fix round B of 55-39: at 1440 × 900 (composer pinned), from the top of a long answer — the turn on its way ("Stop waiting"), the owner\'s words after a 500 and "Check for the reply" after Stop come into view just above the composer, the focus kept in the field or on Check; "Asking ChatGPT…", "Checking…" and "No reply has come yet…" said in the popup\'s live region, Check described by the turn\'s line; at 1366 × 768 (in the flow) a failure leaves the words and the field in the column', { timeout: TEST_TIMEOUT * 2 }, async (t) => {
    const longAnswer = (id) => {
      if (id !== LATEST) return null;
      const d = detailOf(WOLK_CHATGPT.at(-1));
      d.response_text = [d.response_text, ...Array.from({ length: 30 }, (_, i) => `Paragraph ${i + 1} of a long answer that fills the column with words.`)].join('\n\n');
      return { status: 200, body: d };
    };
    const { page } = await wolkPage(fresh, t, { viewport: { width: 1440, height: 900 }, detail: async (id) => longAnswer(id) });
    await noMotion(page);
    await page.route(LIST_RE, () => ({ status: 200, body: [ROOT] }));
    const calls = await hold(page, CHAT_RE);
    await openLatest(page);
    const where = () => page.evaluate((d) => {
      const dl = document.querySelector(d);
      const r = (el) => (el && !el.closest('[hidden]') && el.getClientRects().length ? el.getBoundingClientRect() : null);
      const col = dl.querySelector('.answer-col-text');
      const pend = dl.querySelector('li.chat-pending');
      const bottom = (sel) => Math.round(r(pend?.querySelector(sel))?.bottom ?? NaN);
      const ae = document.activeElement;
      return {
        pinned: col.classList.contains('chat-pinned'), line: Math.round(r(col).top + 44), colBottom: Math.round(r(col).bottom),
        composer: Math.round(r(dl.querySelector('.chat-composer')).top), field: Math.round(r(dl.querySelector('.chat-field')).bottom),
        title: Math.round(r(pend?.querySelector('.chat-turn-title'))?.top ?? NaN), stop: bottom('.chat-stop'), error: bottom('.chat-error'), check: bottom('.chat-check'),
        status: dl.querySelector('#answer-status').textContent, focus: ae?.classList.contains('chat-field') ? 'field' : ae?.classList.contains('chat-check') ? 'check' : ae?.className,
        described: ae?.getAttribute('aria-describedby') ? document.getElementById(ae.getAttribute('aria-describedby').split(' ')[0])?.textContent : null,
      };
    }, DIALOG);
    const top = () => page.evaluate((d) => { document.querySelector(`${d} .answer-col-text`).scrollTop = 0; }, DIALOG);
    await top();
    await typeIn(page, 'Which of these have rooms?');
    await chord(page);
    await callsIn(calls, 1);
    await pendingIs(page, 'waiting for the reply');
    let w = await where();
    assert.ok(w.pinned, 'pinned');
    assert.ok(w.stop <= w.composer && w.title >= w.line, `waiting: the turn between the sticky line and the composer (${JSON.stringify(w)})`);
    assert.deepEqual([w.status, w.focus], ['Asking ChatGPT… This can take a while.', 'field'], 'said once; the focus kept');
    calls[0].answer({ status: 500, body: { error: 'boom' } });
    await pendingIs(page, 'not answered');
    w = await where();
    assert.ok(w.error <= w.composer && w.title >= w.line, `failed: the owner's words above the composer (${JSON.stringify(w)})`);
    assert.equal(w.focus, 'field');
    await top();
    await typeIn(page, 'Which of these have rooms?');
    await chord(page);
    await callsIn(calls, 2);
    await pendingIs(page, 'waiting for the reply');
    await page.click(`${BOX} .chat-stop`);
    await pendingIs(page, 'stopped waiting');
    w = await where();
    assert.ok(w.check <= w.composer && w.title >= w.line, `stopped: Check above the composer (${JSON.stringify(w)})`);
    assert.deepEqual([w.focus, w.described], ['check', STOPPED], 'the focus on Check, which the turn\'s line describes');
    const said = [];
    await page.evaluate((d) => {
      window.__said = [];
      new MutationObserver(() => { const s = document.querySelector(`${d} #answer-status`).textContent; if (s) window.__said.push(s); })
        .observe(document.querySelector(`${d} #answer-status`), { childList: true, characterData: true, subtree: true });
    }, DIALOG);
    await page.click(`${BOX} .chat-check`);
    await pendingIs(page, 'no reply yet');
    said.push(...await page.evaluate(() => window.__said));
    assert.deepEqual(said, ['Checking for the reply…', 'No reply has come yet. Sending again asks ChatGPT once more.']);
    // 1366 × 768: the composer in the flow; a failure leaves the owner's words and the field inside the column.
    await page.setViewport(1366, 768);
    await page.waitFor((d) => !document.querySelector(`${d} .answer-col-text`).classList.contains('chat-pinned'), { message: '1366: in the flow' }, DIALOG);
    await page.click(`${DIALOG} .chat-jump`);
    await typeIn(page, 'Which of these have rooms?');
    await chord(page);
    await callsIn(calls, 3);
    calls[2].answer({ status: 500, body: { error: 'boom' } });
    await pendingIs(page, 'not answered');
    w = await where();
    assert.ok(!w.pinned && w.error <= w.colBottom && w.field <= w.colBottom && w.error <= w.composer, `in the flow: the words and the field in view (${JSON.stringify(w)})`);
    assertNoJsErrors(page);
  });
});
