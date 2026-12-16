// Owner's decision 80 (11 Nov 2026), package P8 of build 55-37, reshaped in build 55-39 P1 by the design spec the owner
// accepted on 13 Nov 2026 (docs/design-1.5.0/result.json, function "chat"; boards ChatCase1, ChatCase2, ChatStates,
// Phone; owner's questions 0, 1, 2, 15) and the owner's decisions of 13 Nov 2026 (contract 1.5.1's category) and
// 14 Nov 2026 (the late reply); contract c:279-280 (GET /responses, POST /responses/:id/continue_chat), c:358-360, c:720-
// 778 (lines of contract 2.0.0); the backend's answers 87 (flat bodies) and 92/93 of 11 Nov 2026 (the same assistant replies; a reply the backend
// got is stored and a later GET /responses lists it, a failed call to the model has to be sent again).
// The follow-up chat in the answer popup: ONE GET /responses?question_id= when the popup first opens for the
// question ("Looking for follow-ups…", Send held until it has loaded); one question looks like the popup before plus
// the composer ("Ask a follow-up"); two or more read downwards, numbered ("Follow-up 1 · … · newest"), the original
// labelled, the left column's kicker, the head "Answer and 1 follow-up" / "Follow-up 1 ↓", from two follow-ups the jump
// links; Enter is a new line, ⌘/Ctrl+Enter or Send sends ONE flat POST to the newest stored turn (else the answer); while
// it waits the pending turn ("… · waiting for the reply", "Asking ChatGPT… This can take a while.", Stop waiting), the
// field emptied and read-only, the navigation free (only Save as PDF of that answer waits, its dot says so); a 0 / 502 /
// 504 or "Stop waiting" (the request aborted) → "stopped waiting" + "Check for the reply" (one GET); not listed → "no
// reply yet", Send free; any other non-2xx → "not answered" with the owner's words, the text back in the field; 401 /
// 403 sign out. Data: the mock's The Ned (company 2; CHAT switches; follow-ups seeded through the API) and the owner's
// WOLK (tests/e2e/wolk.js) with GET /responses and continue_chat answered by the test. The pinned / in-the-flow composer,
// the late-reply checks, the category and the jump links in depth: e2e/chat-55-39.test.js.
//
// Updated in 55-39 P1 to the new decisions (the 8 tests kept, each rewritten): no "Earlier follow-ups" button (the list
// is read on opening), no "Follow-up question" label (numbered turns), Enter no longer sends (⌘/Ctrl+Enter), the
// navigation is no longer locked while waiting, the field empties at the press, "Send again" and "No reply was found."
// are gone ("no reply yet" + Send), a 503 is the owner's words (the spec's lost statuses are 0, 502, 504), "Stop
// waiting" aborts the request.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { e2eSuite, assertNoJsErrors, TEST_TIMEOUT } from './fixture.js';
import { until, signIn } from './ui.js';
import { wolkPage, PHONE, ZONE } from './wolk.js';
import { WOLK_CLAUDE } from './chart-geometry.js';

const C = fs.readFileSync(new URL('../../ai-connect/ai-connect-api-v2-contract-2.0.0-202612111640.txt', import.meta.url), 'utf8').split('\n');
// c:772: the sample's second follow-up, verbatim ("Да я один в горы").
const RU_ASKED = JSON.parse(`{${C[772 - 1].replace(/,\s*$/, '')}}`).request_text;
const DIALOG = 'dialog.answer-dialog';
const BOX = `${DIALOG} section.answer-chat`;
const FIELD = `${DIALOG} .chat-composer textarea.chat-field`;
const SEND = `${DIALOG} .chat-composer .chat-send`;
const FAILED = 'Something went wrong. Please email us at hello@zeroeight.app, describe what you did step by step and attach a screenshot.';
const NOTE1 = 'ChatGPT · gpt-4o replies with this answer in mind. Follow-ups don\'t change the chart.';
const NOTE2 = 'ChatGPT · gpt-4o replies with the whole conversation in mind. Follow-ups don\'t change the chart.';
const STOPPED = 'Stopped waiting. The reply may still come.';
// Fix round A of 55-39: the spec's state "Branches in old data" (was build 55-37's "Some follow-ups here were continued in
// more than one way. Only the latest are shown.").
const BRANCHED = (n, day) => `This answer has another follow-up thread (${n} question${n === 1 ? '' : 's'}, ${day}). Show it`;
const SESSION = '\\d\\d:\\d\\d \\(this session\\)';
const CHAT_RE = /\/api\/v2\/responses\/(\d+)\/continue_chat$/;
const LIST_RE = /\/api\/v2\/responses\?[^#]*$/;
const DETAIL_RE = /\/api\/v2\/analytics_data\/(\d+)\.json$/;
// A made-up reply: a heading, a paragraph with bold, a table, a list.
const EN_TEXT = ['# Late opening', '', 'WOLK is **open until 10pm** on Fridays.', '', '| Day | Until |', '|---|---|', '| Friday | 22:00 |', '| Saturday | 21:00 |', '', '- Book ahead.'].join('\n');

// The requests the page sent: continue_chat as [id, body], GET /responses as its query, the answer details' ids.
const posts = (page) => page.requests.filter((r) => CHAT_RE.test(r.url)).map((r) => [Number(r.url.match(CHAT_RE)[1]), r.postData, r.method]);
const lists = (page) => page.requests.filter((r) => LIST_RE.test(r.url)).map((r) => [r.method, new URL(r.url).search]);
const details = (page) => page.requests.filter((r) => DETAIL_RE.test(r.url)).map((r) => Number(r.url.match(DETAIL_RE)[1]));
const postsIn = (page, n) => until(() => posts(page).length === n, `${n} continue_chat request(s)`);

// The chat as drawn: the column's head, the label over the original, the left column's kicker, the search's name, the
// list's line, the section line, the turns (heading, its name for screen readers, question, assistant, reply; the
// pending turn's line, Stop waiting, Check for the reply, the owner's words), the composer and the focus.
const readChat = (page) => page.evaluate((d) => {
  const dialog = document.querySelector(d);
  const box = dialog?.querySelector('section.answer-chat');
  const comp = dialog?.querySelector('.chat-composer');
  if (!box || box.hidden || !comp) return null;
  const shown = (e) => !!e && !e.closest('[hidden]') && e.getClientRects().length > 0;
  const field = comp.querySelector('.chat-field');
  const send = comp.querySelector('.chat-send');
  const ae = document.activeElement;
  const focus = ae === field ? 'field' : ae === send ? 'send' : ae?.classList?.contains('chat-check') ? 'check' : ae?.classList?.contains('chat-stop') ? 'stop'
    : ae?.classList?.contains('chat-turn-title') ? `title:${ae.closest('li').dataset.id ?? 'pending'}` : ae?.classList?.contains('chat-retry') ? 'retry'
      : ae?.tagName === 'DIALOG' ? 'dialog' : ae === document.body ? 'body' : ae?.className || ae?.tagName || null;
  const btn = (b) => (shown(b) ? [b.textContent, b.getAttribute('aria-disabled')] : null);
  return {
    title: dialog.querySelector('#answer-text-title').textContent,
    head: [...dialog.querySelectorAll('.chat-head-links button')].map((b) => b.textContent),
    orig: shown(dialog.querySelector('.chat-orig')) ? dialog.querySelector('.chat-orig').textContent : null,
    kicker: shown(dialog.querySelector('.chat-kicker')) ? [...dialog.querySelectorAll('.chat-kicker p')].map((p) => p.textContent) : null,
    find: dialog.querySelector('.find-input').getAttribute('aria-label'),
    list: box.querySelector('.chat-list-note').textContent,
    section: shown(box.querySelector('.chat-section-line')) ? box.querySelector('.chat-section-title').textContent : null,
    branched: shown(box.querySelector('.chat-branched')),
    turns: [...box.querySelectorAll('li.chat-turn')].filter(shown).filter((li) => !li.closest('.chat-other-thread')).map((li) => ({
      id: li.dataset.id ? Number(li.dataset.id) : null,
      title: li.querySelector('.chat-turn-title').textContent,
      name: li.querySelector('.chat-turn-title').getAttribute('aria-label'),
      tag: li.querySelector('.chat-turn-title').tagName,
      asked: li.querySelector('.chat-asked').textContent,
      lang: li.querySelector('.chat-asked').getAttribute('lang'),
      by: li.querySelector('.chat-by')?.textContent ?? null,
      reply: li.querySelector('.chat-reply')?.textContent ?? null,
      replyLang: li.querySelector('.chat-reply .md')?.getAttribute('lang') ?? null,
      heads: [...li.querySelectorAll('.chat-reply :is(h1, h2, h3, h4, h5, h6)')].map((x) => x.tagName),
      tables: li.querySelectorAll('.chat-reply .md-table[role="region"] table').length,
      line: li.querySelector('.chat-turn-words')?.textContent ?? null,
      stop: btn(li.querySelector('.chat-stop')),
      check: btn(li.querySelector('.chat-check')),
      error: li.querySelector('.chat-error') ? [li.querySelector('.chat-error').textContent, li.querySelector('.chat-error').getAttribute('role')] : null,
    })),
    label: comp.querySelector('label.chat-ask').textContent,
    labelFor: comp.querySelector('label.chat-ask').htmlFor === field.id,
    note: comp.querySelector('.chat-note').textContent,
    field: [field.value, field.readOnly, field.placeholder],
    send: [send.firstChild.textContent, send.getAttribute('aria-disabled'), send.disabled],
    jump: shown(dialog.querySelector('.chat-jump-box')) ? dialog.querySelector('.chat-jump').textContent : null,
    focus,
    status: dialog.querySelector('#answer-status').textContent,
    links: box.querySelectorAll('a').length + comp.querySelectorAll('a').length,
  };
}, DIALOG);
// The popup's navigation: ‹ ›, the tabs, the position, the strip's dots, Save as PDF, the open dot's name.
const navNow = (page) => page.evaluate((sel) => {
  const d = document.querySelector(sel);
  return {
    prev: d.querySelector('.nav-prev')?.getAttribute('aria-disabled') ?? null,
    next: d.querySelector('.nav-next')?.getAttribute('aria-disabled') ?? null,
    tabs: [...d.querySelectorAll('.popup-tabs .switch-tab')].map((b) => b.getAttribute('aria-disabled')),
    pos: d.querySelector('button#answer-pos')?.getAttribute('aria-disabled') ?? null,
    dots: [...new Set([...d.querySelectorAll('svg.strip g.sp')].map((g) => g.getAttribute('aria-disabled')))],
    pdf: d.querySelector('.pdf-button').getAttribute('aria-disabled'),
    dot: d.querySelector('svg.strip g.sp[aria-current="true"]')?.getAttribute('aria-label') ?? null,
  };
}, DIALOG);
const shows = (page, fn, message, ...args) => page.waitFor(fn, { message }, DIALOG, ...args);
const turnsIn = (page, n) => shows(page, (s, k) => [...document.querySelectorAll(`${s} section.answer-chat li.chat-turn:not(.chat-pending)`)].filter((li) => !li.closest('[hidden]') && !li.closest('.chat-other-thread')).length === k, `${n} follow-up(s) shown`, n);
const listed = (page) => shows(page, (s) => document.querySelector(`${s} .chat-composer`) && document.querySelector(`${s} .chat-list-note`).textContent === ''
  && document.querySelector(`${s} .chat-composer .chat-note`).textContent !== 'Checking for earlier follow-ups…', 'the follow-ups read');
const pendingIs = (page, words) => shows(page, (s, w) => document.querySelector(`${s} li.chat-pending .chat-turn-title`)?.textContent.endsWith(w), `the pending turn "${words}"`, words);
// Types into the field (focused, its text replaced).
const typeIn = async (page, words) => {
  await page.evaluate((s) => { const f = document.querySelector(s); f.value = ''; f.dispatchEvent(new Event('input', { bubbles: true })); f.focus(); }, FIELD);
  await page.send('Input.insertText', { text: words });
};
// ⌘+Enter (Meta, 4) or Ctrl+Enter (2) on the focused element, as the keyboard sends it.
const chord = async (page, modifiers = 2, extra = {}) => {
  const base = { key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13, modifiers, ...extra };
  await page.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...base });
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
};
// A key event the person's keyboard would give, dispatched on the field (an IME composition, a held key).
const keyOnField = (page, init) => page.evaluate((s, i) => {
  document.querySelector(s).dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true, cancelable: true, ...i }));
}, FIELD, init);
// Each matching request held until the test says: calls[i].answer(response | null to pass it on | { fail: true }).
async function hold(page, re) {
  const calls = [];
  await page.route(re, (req) => new Promise((resolve) => { calls.push({ url: req.url, method: req.method, answer: resolve }); }));
  return calls;
}
const callsIn = (calls, n) => until(() => calls.length === n, `${n} held call(s)`);
const opened = (page) => page.waitFor((s) => {
  const d = document.querySelector(s);
  return d?.open && !d.querySelector('.skeleton') && d.querySelector('.answer-text > .md');
}, { message: 'the popup with its answer' }, DIALOG);
const closed = (page) => page.waitFor((s) => !document.querySelector(s), { message: 'the popup closed' }, DIALOG);
const onAnswer = (page, id, same = true) => page.waitFor((s, x, eq) => (document.querySelector(`${s} svg.strip g.sp[aria-current="true"]`)?.dataset.id === String(x)) === eq
  && document.querySelector(`${s} .answer-text > .md`) && !document.querySelector(`${s} .skeleton`), { message: `answer ${id}` }, DIALOG, id, same);

// The mock's The Ned (company 2) on its analytics page: question 1, ChatGPT; the latest answer's id.
async function nedPage(fresh, t, { env = {}, viewport } = {}) {
  const ctx = await fresh(t, { env, viewport });
  await ctx.page.setTimezone(ZONE);
  await ctx.page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  const token = await signIn(ctx, 2);
  const pts = (await ctx.mock.analytics(token, 12, 1, 1)).data;
  const sorted = pts.slice().sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));
  return { ...ctx, token, latest: sorted.at(-1).id, before: sorted.at(-2).id, latestAt: sorted.at(-1).created_at };
}
// Opens the latest answer; by default waits until the follow-ups are read, and clears the log.
const openLatest = async (page, { wait = true, clear = true } = {}) => {
  await page.click('#latest-action');
  await opened(page);
  if (wait) await listed(page);
  if (clear) page.requests.length = 0;
};

e2eSuite('e2e: the follow-up chat in the answer popup (decision 80 as reshaped by the design spec, build 55-39 P1)', (fresh) => {
  test('The Ned (mock): opening reads the question\'s follow-ups once (after the answer); one question looks like the popup before plus the composer; Enter is a new line, a blank Send says "Type a question.", ⌘/Ctrl+Enter sends ONE flat POST to the answer; while it waits the pending turn, the emptied read-only field, the free navigation (Save as PDF and the dot of this answer wait); the reply numbered, drawn with mdView under "Reply from ChatGPT · gpt-4o", the focus back in the field; two follow-ups: the jump links; Find over the replies; reopened from memory', { timeout: TEST_TIMEOUT * 2 }, async (t) => {
    const { page, latest, before, latestAt } = await nedPage(fresh, t);
    await page.click('#latest-action');
    await opened(page);
    await listed(page);
    // ONE GET /responses?question_id=1, after the answer's own request.
    const order = page.requests.filter((r) => r.url.includes('/api/')).map((r) => (DETAIL_RE.test(r.url) ? 'detail' : LIST_RE.test(r.url) ? new URL(r.url).search : r.url));
    assert.deepEqual(order.filter((x) => x === 'detail' || x.startsWith('?')), ['detail', '?question_id=1']);
    page.requests.length = 0;
    let c = await readChat(page);
    const when = await page.evaluate((iso) => { const d = new Date(iso); return d.toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', ...(d.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) }); }, latestAt);
    assert.deepEqual(c, {
      title: 'Full answer', head: [], orig: null, kicker: null, find: 'Search the full answer', list: '', section: null, branched: false, turns: [],
      label: 'Ask a follow-up', labelFor: true, note: NOTE1, field: ['', false, 'e.g. Which of these are open late on Fridays?'], send: ['Send', 'true', false],
      jump: null, focus: 'dialog', status: '', links: 0,
    });
    // Nothing is sent by a blank Send (it says so), Enter / Shift+Enter (new lines), a composition, a held chord.
    await page.click(SEND);
    c = await readChat(page);
    assert.deepEqual([c.note, c.status], ['Type a question.', 'Type a question.']);
    await typeIn(page, 'Which of these allow big dogs?');
    assert.equal((await readChat(page)).note, NOTE1, 'typing clears it');
    await page.press('Enter');
    await page.send('Input.insertText', { text: 'And in the restaurant?' });
    await page.press('Enter', { shift: true });
    await page.send('Input.insertText', { text: 'Thanks' });
    for (const init of [{ ctrlKey: true, isComposing: true }, { ctrlKey: true, keyCode: 229 }, { metaKey: true, repeat: true }, { ctrlKey: true, altKey: true }, { ctrlKey: true, shiftKey: true }]) await keyOnField(page, init);
    await new Promise((r) => setTimeout(r, 300));
    assert.deepEqual(posts(page), [], 'nothing sent');
    const message = 'Which of these allow big dogs?\nAnd in the restaurant?\nThanks';
    assert.equal((await readChat(page)).field[0], message, 'Enter and Shift+Enter are new lines');
    // ⌘+Enter: ONE POST /responses/<the opened answer>/continue_chat {"message": …}, held here.
    const calls = await hold(page, CHAT_RE);
    await chord(page, 4);
    await callsIn(calls, 1);
    await chord(page, 2);
    await page.click(SEND);
    c = await readChat(page);
    assert.deepEqual([c.field, c.send[1], c.note, c.focus, c.label], [['', true, 'e.g. Which of these are open late on Fridays?'], 'true', 'Waiting for ChatGPT\'s reply…', 'send', 'Ask another follow-up']);
    assert.equal(c.turns.length, 1);
    assert.match(c.turns[0].title, new RegExp(`^Follow-up 1 · today, ${SESSION} · waiting for the reply$`));
    assert.match(c.turns[0].name, new RegExp(`^Follow-up 1, today, ${SESSION}, waiting for the reply$`), 'the dots are read as commas');
    assert.deepEqual([c.turns[0].id, c.turns[0].asked, c.turns[0].line, c.turns[0].stop, c.turns[0].check, c.turns[0].error],
      [null, message, 'Asking ChatGPT… This can take a while.', ['Stop waiting', null], null, ['', 'alert']]);
    assert.deepEqual([c.title, c.head, c.section], ['Answer and 1 follow-up', ['Follow-up 1 ↓'], 'Follow-ups · 1']);
    let nav = await navNow(page);
    assert.deepEqual([nav.prev, nav.pos, nav.dots, nav.tabs, nav.pdf], ['false', null, [null], [null, null], 'true'], 'the navigation is free; Save as PDF waits for this answer');
    assert.match(nav.dot, /, waiting for a reply$/);
    assert.equal(posts(page).length, 1, 'one POST for three presses');
    const [[id1, body1]] = posts(page);
    assert.deepEqual([id1, JSON.parse(body1)], [latest, { message }], 'to the opened answer, flat, the message trimmed as typed');
    // The answer before, while the reply is awaited: its own composer waits, a draft can be typed; back, the turn waits on.
    await page.click(`${DIALOG} .nav-prev`);
    await onAnswer(page, before);
    c = await readChat(page);
    assert.deepEqual([c.turns, c.note, c.title], [[], 'Waiting for another AI answer…', 'Full answer']);
    await typeIn(page, 'A draft');
    assert.deepEqual((await readChat(page)).send[1], 'true');
    assert.equal((await navNow(page)).pdf, 'false', 'Save as PDF waits for the waiting answer only');
    await page.click(`${DIALOG} .nav-next`);
    await onAnswer(page, latest);
    c = await readChat(page);
    assert.match(c.turns[0].title, /waiting for the reply$/);
    await page.evaluate((s) => document.querySelector(s).focus(), FIELD);
    page.unroute(CHAT_RE);
    calls[0].answer(null);
    await turnsIn(page, 1);
    c = await readChat(page);
    const [first] = c.turns;
    assert.ok(first.id > 100000, 'the reply\'s id (the mock\'s own sequence)');
    assert.match(first.title, new RegExp(`^Follow-up 1 · today, ${SESSION} · newest$`));
    assert.deepEqual([first.tag, first.asked, first.lang, first.by], ['H4', message, null, 'Reply from ChatGPT · gpt-4o']);
    assert.match(first.reply, new RegExp(`going on from the previous answer \\(${latest}, gpt-4o\\)`), 'the same assistant, continuing the answer (mock\'s marker)');
    assert.deepEqual([first.heads, first.tables, first.replyLang], [['H5'], 1, null], 'mdView one level under the turn\'s h4');
    assert.doesNotMatch(first.reply, /\|---|\*\*|^#/m, 'no Markdown left');
    assert.deepEqual([c.field, c.send[1], c.note, c.focus, c.status], [['', false, 'e.g. Which of these are open late on Fridays?'], 'true', NOTE2, 'field', 'ChatGPT replied.']);
    assert.deepEqual([c.title, c.head, c.orig, c.kicker, c.find, c.section], ['Answer and 1 follow-up', ['Follow-up 1 ↓'], `Original answer · ${when} · on the chart`,
      ['From the original answer', 'Follow-up replies aren\'t checked for businesses and don\'t change the chart.'], 'Search the answer and follow-ups', 'Follow-ups · 1']);
    nav = await navNow(page);
    assert.deepEqual([nav.prev, nav.pdf], ['false', 'false'], 'Save as PDF free again');
    assert.doesNotMatch(nav.dot, /waiting/);
    // The second follow-up continues the first reply (as c:770: 97 continues 96), sent with Send.
    await typeIn(page, 'Thanks, and the cheapest?');
    await page.click(SEND);
    await turnsIn(page, 2);
    assert.deepEqual(posts(page).map(([id, body]) => [id, JSON.parse(body)]), [[latest, { message }], [first.id, { message: 'Thanks, and the cheapest?' }]]);
    c = await readChat(page);
    assert.match(c.turns[1].reply, new RegExp(`\\(${first.id}, gpt-4o\\)`));
    assert.match(c.turns[0].title, new RegExp(`^Follow-up 1 · today, ${SESSION}$`), '"newest" has moved');
    assert.match(c.turns[1].title, /· newest$/);
    assert.deepEqual([c.title, c.head, c.section], ['Answer and 2 follow-ups', ['Original answer', 'Follow-up 1', 'Follow-up 2 (newest)'], 'Follow-ups · 2']);
    assert.equal(await page.evaluate((s) => document.querySelector(`${s} .chat-head-links nav`).getAttribute('aria-label'), DIALOG), 'Conversation: answer and 2 follow-ups');
    // Find covers the replies ("Hoxton" is in each reply's table); a business pressed in the list plates the original only.
    await page.evaluate(() => { const i = document.querySelector('dialog .find-input'); i.value = ''; i.focus(); });
    await page.send('Input.insertText', { text: 'Hoxton' });
    const marks = await page.evaluate((s) => [document.querySelectorAll(`${s} .chat-reply mark.find-hit`).length, document.querySelectorAll(`${s} .answer-full mark.find-hit`).length], BOX.replace(' section.answer-chat', ''));
    assert.ok(marks[0] >= 2, `marks in the replies (${marks})`);
    await page.evaluate(() => document.querySelector('dialog .mention-jump').click());
    assert.equal(await page.evaluate((s) => document.querySelectorAll(`${s} .is-hit`).length, BOX), 0, 'no plate in the follow-ups');
    // Closed (Esc clears the search, then closes) and opened again: both from memory, nothing sent.
    page.requests.length = 0;
    await page.press('Escape');
    await page.press('Escape');
    await closed(page);
    await openLatest(page, { clear: false });
    await turnsIn(page, 2);
    c = await readChat(page);
    assert.deepEqual([c.turns.map((x) => x.id), c.status, c.focus], [[first.id, c.turns[1].id], '', 'dialog']);
    assert.deepEqual([posts(page), lists(page)], [[], []], 'reopened from memory: no second GET');
    // Another answer of the same question: case 1, from memory.
    await page.click(`${DIALOG} .nav-prev`);
    await onAnswer(page, before);
    c = await readChat(page);
    assert.deepEqual([c.turns, c.title, c.field[0]], [[], 'Full answer', 'A draft'], 'its own draft kept');
    assert.deepEqual(lists(page), [], 'still one GET in all');
    assertNoJsErrors(page);
  });

  test('The Ned (mock): follow-ups seeded through the API (one answer continued twice, one on another answer) are drawn on opening — the newest at each step; the other thread offered as the spec draws it ("This answer has another follow-up thread (1 question, <day>). Show it"), "Show it" opens it read-only under its line (its turn numbered in its own conversation, nothing sent) and, a disclosure (polish of 55-39), reads "Hide it" with aria-expanded="true", the focus kept on it, and closes it again; the next message continues the newest stored turn; a Russian follow-up read with lang="ru"; the answer before shows its own', { timeout: TEST_TIMEOUT * 2 }, async (t) => {
    const { page, mock, token, latest, before } = await nedPage(fresh, t);
    const chat = async (id, message) => (await mock.api('POST', `/responses/${id}/continue_chat`, { token, body: { message } })).data;
    const a = await chat(latest, 'First follow-up');
    const b = await chat(a.id, 'Second, one way');
    const b2 = await chat(a.id, 'Second, another way');
    const o = await chat(before, 'On another answer');
    await page.click('#latest-action');
    await opened(page);
    await turnsIn(page, 2);
    let c = await readChat(page);
    assert.deepEqual(c.turns.map((x) => [x.id, x.asked]), [[a.id, 'First follow-up'], [b2.id, 'Second, another way']], 'the newest of the two that continue the first');
    assert.ok(!c.turns.some((x) => x.id === b.id));
    assert.equal(c.branched, true);
    // The other thread: b (1 question), with the day of its created_at; "Show it" opens it under its line, read-only.
    const bAt = (await mock.api('GET', '/responses?question_id=1', { token })).data.find((x) => x.id === b.id).created_at;
    const [day, when] = await page.evaluate(async (iso) => {
      const { dayOf, fmtWhen } = await import('/admin/texts.js');
      const d = new Date(iso);
      return [dayOf(d, d.getFullYear() !== new Date().getFullYear()), fmtWhen(iso)];
    }, bAt);
    assert.equal(await page.evaluate((s) => document.querySelector(`${s} .chat-branched`).textContent, BOX), BRANCHED(1, day));
    assert.deepEqual(await page.evaluate((s) => { const x = document.querySelector(`${s} .chat-show-other`); return [x.tagName, x.textContent, document.getElementById(x.getAttribute('aria-describedby'))?.textContent]; }, BOX),
      ['BUTTON', 'Show it', `This answer has another follow-up thread (1 question, ${day}).`]);
    await page.click(`${BOX} .chat-show-other`);
    await page.waitFor((s) => document.querySelector(`${s} .chat-other-thread li.chat-turn`), { message: 'the other thread' }, BOX);
    const otherNow = () => page.evaluate((s) => {
      const li = [...document.querySelectorAll(`${s} .chat-other-thread li.chat-turn`)];
      const btn = document.querySelector(`${s} .chat-show-other`);
      const ol = document.getElementById(btn.getAttribute('aria-controls'));
      return { turns: li.map((x) => [Number(x.dataset.id), x.querySelector('.chat-turn-title').textContent, x.querySelector('.chat-asked').textContent, !!x.querySelector('.chat-reply .md')]),
        focus: document.activeElement === btn, toggle: [btn.textContent, btn.getAttribute('aria-expanded'), !!ol?.classList.contains('chat-other-thread'), ol?.hidden],
        line: document.querySelector(`${s} .chat-other-line`).textContent, before: !!(document.querySelector(`${s} .chat-branched`).compareDocumentPosition(document.querySelector(`${s} ol.chat-thread:not(.chat-other-thread)`)) & Node.DOCUMENT_POSITION_FOLLOWING) };
    }, BOX);
    const other = await otherNow();
    assert.deepEqual(other, { turns: [[b.id, `Follow-up 2 · ${when}`, 'Second, one way', true]], focus: true, toggle: ['Hide it', 'true', true, false], line: `This answer has another follow-up thread (1 question, ${day}). Hide it`, before: true },
      'its turn numbered as in its own conversation, no "newest"; the toggle reads "Hide it", expanded, the focus kept on it; under the section line, over the line shown');
    // Pressed again: closed, its list emptied (nothing of it left for Find), the focus still on the toggle.
    await page.click(`${BOX} .chat-show-other`);
    await page.waitFor((s) => document.querySelector(`${s} .chat-show-other`).getAttribute('aria-expanded') === 'false', { message: 'closed again' }, BOX);
    assert.deepEqual(await otherNow(), { turns: [], focus: true, toggle: ['Show it', 'false', true, true], line: `This answer has another follow-up thread (1 question, ${day}). Show it`, before: true });
    await page.click(`${BOX} .chat-show-other`);
    await page.waitFor((s) => document.querySelector(`${s} .chat-other-thread li.chat-turn`), { message: 'the other thread again' }, BOX);
    c = await readChat(page);
    assert.deepEqual(c.turns.map((x) => x.id), [a.id, b2.id], 'the line shown is unchanged');
    assert.equal(c.turns[1].title.endsWith('newest'), true);
    // Listed rows carry their created_at: the date, not "(this session)".
    for (const x of c.turns) assert.doesNotMatch(x.title, /this session/);
    assert.deepEqual(c.head, ['Original answer', 'Follow-up 1', 'Follow-up 2 (newest)']);
    assert.deepEqual([lists(page), posts(page)], [[['GET', '?question_id=1']], []], '"Show it" sends nothing');
    page.requests.length = 0;
    await typeIn(page, 'Third');
    await chord(page);
    await turnsIn(page, 3);
    assert.deepEqual(posts(page).map(([id, body]) => [id, JSON.parse(body)]), [[b2.id, { message: 'Third' }]], 'to the newest stored turn');
    const third = (await readChat(page)).turns[2].id;
    await typeIn(page, RU_ASKED);
    await chord(page);
    await turnsIn(page, 4);
    c = await readChat(page);
    assert.deepEqual(posts(page).slice(1).map(([id, body]) => [id, JSON.parse(body)]), [[third, { message: RU_ASKED }]]);
    // A Russian message, an English reply (the backend asks every assistant for English, owner, 1 Dec 2026): the asked
    // line in its own voice (lang="ru"), the reply in the page's English (no lang).
    assert.deepEqual([c.turns[3].asked, c.turns[3].lang, c.turns[3].replyLang], [RU_ASKED, 'ru', null]);
    assert.match(c.turns[3].reply, /^Follow-up: Да я один в горы/);
    // From 4 follow-ups: "Original answer · Follow-ups 1 2 3 4 (newest)".
    assert.deepEqual(c.head, ['Original answer', '1', '2', '3', '4 (newest)']);
    assert.equal(await page.evaluate((s) => document.querySelector(`${s} .chat-head-links nav`).textContent, DIALOG), 'Original answer · Follow-ups 1 2 3 4 (newest)');
    assert.deepEqual(lists(page), [], 'no second GET');
    // The answer before: its own follow-up (read with the list on opening), and a message continues it.
    await page.click(`${DIALOG} .nav-prev`);
    await onAnswer(page, before);
    c = await readChat(page);
    assert.deepEqual([c.turns.map((x) => x.id), c.title], [[o.id], 'Answer and 1 follow-up']);
    await typeIn(page, 'A new question');
    await chord(page);
    await turnsIn(page, 2);
    assert.deepEqual(posts(page).slice(2).map(([id, body]) => [id, JSON.parse(body)]), [[o.id, { message: 'A new question' }]]);
    assert.deepEqual(lists(page), [], 'still one GET');
    assertNoJsErrors(page);
  });

  test('The Ned (mock, CHAT=stored504: stored, then 504): "stopped waiting" — the line, "Check for the reply" with the focus on it, the field read-only with the question, "Check for the reply first."; pressed, ONE GET finds the reply, the focus back in the emptied field; one POST in all', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page, latest } = await nedPage(fresh, t, { env: { CHAT: 'stored504' } });
    await openLatest(page);
    await typeIn(page, 'Is there a dog menu?');
    await chord(page);
    await pendingIs(page, 'stopped waiting');
    let c = await readChat(page);
    assert.deepEqual([c.turns[0].title, c.turns[0].line, c.turns[0].check, c.turns[0].stop, c.field, c.send[1], c.note, c.focus],
      ['Follow-up 1 · stopped waiting', STOPPED, ['Check for the reply', null], null, ['Is there a dog menu?', true, c.field[2]], 'true', 'Check for the reply first.', 'check']);
    assert.equal((await navNow(page)).pdf, 'false', 'nothing is awaited any more');
    await page.press('Enter'); // on "Check for the reply"
    await turnsIn(page, 1);
    c = await readChat(page);
    assert.deepEqual([c.turns[0].asked, c.turns.length, c.field[0], c.field[1], c.focus, c.status], ['Is there a dog menu?', 1, '', false, 'field', 'ChatGPT replied.']);
    assert.doesNotMatch(c.turns[0].title, /this session/, 'found in the list: its created_at');
    assert.deepEqual([posts(page).map(([id]) => id), lists(page)], [[latest], [['GET', '?question_id=1']]]);
    assertNoJsErrors(page);
  });

  test('The Ned (mock, CHAT=drop: the connection closes, nothing stored): the check finds nothing — "no reply yet", "No reply has come yet. Sending again asks ChatGPT once more.", the field editable with the question, Send free; Send asks once more, to the newest stored turn (the answer)', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page, latest } = await nedPage(fresh, t, { env: { CHAT: 'drop' } });
    await openLatest(page);
    await typeIn(page, 'Do you have parking?');
    await chord(page);
    await pendingIs(page, 'stopped waiting');
    await page.click(`${BOX} .chat-check`);
    await pendingIs(page, 'no reply yet');
    let c = await readChat(page);
    assert.deepEqual([c.turns[0].title, c.turns[0].line, c.turns[0].check, c.field[0], c.field[1], c.send[1], c.note, c.focus],
      ['Follow-up 1 · no reply yet', 'No reply has come yet. Sending again asks ChatGPT once more.', null, 'Do you have parking?', false, null, NOTE2, 'field']);
    await page.click(SEND);
    await postsIn(page, 2);
    await pendingIs(page, 'stopped waiting');
    assert.deepEqual(posts(page).map(([id, body]) => [id, body]), [[latest, '{"message":"Do you have parking?"}'], [latest, '{"message":"Do you have parking?"}']]);
    assert.deepEqual(lists(page), [['GET', '?question_id=1']]);
    c = await readChat(page);
    assert.deepEqual([c.turns.length, c.turns[0].line, c.focus], [1, STOPPED, 'check']);
    assertNoJsErrors(page);
  });

  test('The Ned (mock, CHAT=error500): "not answered" — the owner\'s words under the question (role=alert), the text back in the field, Send free; ⌘↵ sends again; opened again, the words already shown are not repeated and the text is still there', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await nedPage(fresh, t, { env: { CHAT: 'error500' } });
    await openLatest(page);
    await typeIn(page, 'Any rooms with a garden?');
    await chord(page);
    await pendingIs(page, 'not answered');
    let c = await readChat(page);
    assert.deepEqual([c.turns[0].title, c.turns[0].error, c.turns[0].line, c.turns[0].check, c.field, c.send[1], c.focus],
      ['Follow-up 1 · not answered', [FAILED, 'alert'], '', null, ['Any rooms with a garden?', false, c.field[2]], null, 'field']);
    assert.equal(await page.evaluate((s) => getComputedStyle(document.querySelector(`${s} .chat-error`)).color, BOX), 'rgb(163, 22, 26)', '#A3161A');
    await chord(page);
    await postsIn(page, 2);
    await shows(page, (s, w) => document.querySelector(`${s} li.chat-pending .chat-error`)?.textContent === w && !document.querySelector(`${s} li.chat-pending .chat-stop:not([hidden])`), 'failed again', FAILED);
    await page.press('Escape');
    await closed(page);
    await openLatest(page);
    c = await readChat(page);
    assert.deepEqual([c.turns, c.field[0], c.send[1]], [[], 'Any rooms with a garden?', null]);
    assertNoJsErrors(page);
  });

  test('WOLK (stubbed, Claude alone): "Stop waiting" aborts the request — "stopped waiting" with the focus on "Check for the reply", the page-wide lock free ("Ask AI why" works); the navigation stays free while waiting (another answer\'s composer waits); a follow-up waiting while the popup is closed holds "Ask AI why", its reply drawn on reopening, nothing sent', { timeout: TEST_TIMEOUT * 2 }, async (t) => {
    const { page } = await wolkPage(fresh, t, { query: '?place=12&llm=2' });
    const listCalls = [];
    await page.route(LIST_RE, (req) => { listCalls.push(req.url); return { status: 200, body: [] }; });
    const calls = await hold(page, CHAT_RE);
    const latest = WOLK_CLAUDE.at(-1).id;
    await openLatest(page);
    assert.equal(listCalls.length, 1);
    await typeIn(page, 'Is WOLK open late?');
    await chord(page);
    await callsIn(calls, 1);
    assert.equal(Number(calls[0].url.match(CHAT_RE)[1]), latest);
    let c = await readChat(page);
    assert.deepEqual([c.turns[0].line, c.note], ['Asking Claude… This can take a while.', 'Waiting for Claude\'s reply…']);
    // The answer before while waiting: free to open, its composer waits for the other AI answer.
    await page.click(`${DIALOG} .nav-prev`);
    await onAnswer(page, latest, false);
    c = await readChat(page);
    assert.deepEqual([c.turns, c.note, c.send[1]], [[], 'Waiting for another AI answer…', 'true']);
    await page.click(`${DIALOG} .nav-next`);
    await onAnswer(page, latest);
    // Stop waiting: the request is aborted; the turn says so once the call has ended.
    await page.click(`${BOX} .chat-stop`);
    await pendingIs(page, 'stopped waiting');
    c = await readChat(page);
    assert.deepEqual([c.turns[0].line, c.turns[0].check, c.field[0], c.field[1], c.note, c.focus], [STOPPED, ['Check for the reply', null], 'Is WOLK open late?', true, 'Check for the reply first.', 'check']);
    assert.deepEqual(await navNow(page).then((n) => [n.prev, n.pdf]), ['false', 'false']);
    calls[0].answer({ status: 200, body: { id: 555001, response_text: EN_TEXT } }); // too late: the page has let it go
    await new Promise((r) => setTimeout(r, 300));
    assert.equal((await readChat(page)).turns[0].id, null, 'an aborted call draws nothing');
    // The check: the list (stubbed) now has the reply.
    page.unroute(LIST_RE);
    await page.route(LIST_RE, (req) => { listCalls.push(req.url); return { status: 200, body: [{ id: 555001, base_response_id: latest, created_at: '2026-11-14T10:00:00.000Z', request_text: 'Is WOLK open late?', response_text: EN_TEXT, question_id: 31, llm_id: 2, category: 'continue_chat' }] }; });
    await page.click(`${BOX} .chat-check`);
    await turnsIn(page, 1);
    c = await readChat(page);
    assert.deepEqual([c.turns[0].id, c.turns[0].by, c.turns[0].heads, c.turns[0].tables, c.field, c.focus],
      [555001, 'Reply from Claude · claude-opus-5-5', ['H5'], 1, ['', false, c.field[2]], 'field']);
    // A second question; the popup is closed while it waits (Close works); "Ask AI why" waits for it.
    await typeIn(page, 'One more thing?');
    await chord(page);
    await callsIn(calls, 2);
    assert.equal(Number(calls[1].url.match(CHAT_RE)[1]), 555001, 'continues the reply');
    await page.click(`${DIALOG} .dialog-close`);
    await closed(page);
    await page.click('aside.side button.side-item[data-insight="why"]');
    await page.waitFor(() => document.querySelector('dialog.reading-dialog')?.open, { message: 'the why dialog' });
    assert.deepEqual(await page.evaluate(() => [document.querySelector('dialog.reading-dialog .why-ask').getAttribute('aria-disabled'), document.querySelector('dialog.reading-dialog .why-wait').textContent]),
      ['true', 'Waiting for another AI answer…']);
    calls[1].answer({ status: 200, body: { id: 555002, response_text: 'Yes, **every day**.' } });
    await page.waitFor(() => !document.querySelector('dialog.reading-dialog .why-ask').hasAttribute('aria-disabled'), { message: 'Ask AI why free' });
    await page.press('Escape');
    await page.waitFor(() => !document.querySelector('dialog.reading-dialog'), { message: 'the why dialog closed' });
    page.requests.length = 0;
    const before = listCalls.length;
    await openLatest(page);
    c = await readChat(page);
    assert.deepEqual(c.turns.map((x) => [x.id, x.asked]), [[555001, 'Is WOLK open late?'], [555002, 'One more thing?']]);
    assert.equal(c.turns[1].reply, 'Yes, every day.');
    assert.match(c.turns[1].title, new RegExp(`^Follow-up 2 · today, ${SESSION} · newest$`));
    assert.deepEqual([posts(page), listCalls.length - before], [[], 0], 'drawn from memory');
    assertNoJsErrors(page);
  });

  test('WOLK (stubbed): the list failing on opening ("Couldn\'t load follow-ups." + Try again, Send held), then the rows (a reply without text says so); 502 and 504 → "stopped waiting"; a failed check says so (a network failure adds the connection line) and keeps the check; the listed reply taken; 503, 422, a blank or null text, no id or a string id → the owner\'s words; a 401 signs out', { timeout: TEST_TIMEOUT * 2 }, async (t) => {
    const { page } = await wolkPage(fresh, t);
    const latest = 9979;
    let listAnswer = () => ({ status: 500, body: { error: 'boom' } });
    const listCalls = [];
    await page.route(LIST_RE, (req) => { listCalls.push(new URL(req.url).search); return listAnswer(); });
    let chatAnswer = () => ({ status: 502, body: { error: 'Bad Gateway' } });
    await page.route(CHAT_RE, (req) => chatAnswer(req));
    await openLatest(page, { wait: false });
    await shows(page, (s) => document.querySelector(`${s} .chat-list-failed`), 'the load error');
    let c = await readChat(page);
    assert.deepEqual([c.list, c.turns, c.title], ['Couldn\'t load follow-ups. Try again', [], 'Full answer']);
    await typeIn(page, 'Held');
    c = await readChat(page);
    assert.deepEqual([c.send[1], c.note], ['true', NOTE1.replace('ChatGPT · gpt-4o', 'ChatGPT · gpt-4o')]);
    await chord(page);
    await new Promise((r) => setTimeout(r, 200));
    assert.deepEqual(posts(page), [], 'Send held while the list is unknown');
    const row = (id, base, request, response, at, extra = {}) => ({ id, base_response_id: base, created_at: at, request_text: request, response_text: response, ...extra });
    listAnswer = () => ({ status: 200, body: [row(9979, null, 'Q', 'A', '2026-10-21T09:00:00Z', { category: 'question', llm_id: 1, question_id: 31 }), row(700, latest, 'Earlier one', null, '2026-11-10T11:16:22.292Z')] });
    await page.evaluate((s) => document.querySelector(`${s} .chat-retry`).focus(), BOX);
    await page.press('Enter');
    await turnsIn(page, 1);
    c = await readChat(page);
    assert.deepEqual([c.turns[0].asked, c.turns[0].reply, c.list, c.focus], ['Earlier one', 'The reply isn\'t available.', '', 'field']);
    assert.deepEqual(listCalls, ['?question_id=31', '?question_id=31']);
    // 502 and 504: stopped; the check fails (500), then cannot connect, then lists the reply.
    for (const status of [502, 504]) {
      chatAnswer = () => ({ status, body: { error: 'gateway' } });
      await typeIn(page, `Asked at ${status}`);
      await chord(page);
      await pendingIs(page, 'stopped waiting');
      assert.equal(posts(page).at(-1)[0], status === 502 ? 700 : 801, 'continues the newest stored turn');
      if (status === 502) {
        listAnswer = () => ({ status: 500, body: { error: 'boom' } });
        await page.click(`${BOX} .chat-check`);
        await shows(page, (s) => document.querySelector(`${s} li.chat-pending .chat-turn-words`).textContent === 'Couldn\'t check for the reply.', 'the check failed');
        listAnswer = () => ({ fail: true });
        await page.click(`${BOX} .chat-check`);
        await shows(page, (s) => document.querySelector(`${s} li.chat-pending .chat-turn-words`).textContent === 'Couldn\'t check for the reply. Check your internet connection.', 'no connection');
        c = await readChat(page);
        assert.deepEqual([c.turns.at(-1).check, c.field[1]], [['Check for the reply', null], true]);
        listAnswer = () => ({ status: 200, body: [row(700, latest, 'Earlier one', null, '2026-11-10T11:16:22.292Z'), row(801, 700, 'Asked at 502', '**Found** it.', '2026-11-12T10:00:00Z')] });
        await page.click(`${BOX} .chat-check`);
        await turnsIn(page, 2);
        c = await readChat(page);
        assert.deepEqual([c.turns.at(-1).id, c.turns.at(-1).reply, c.focus], [801, 'Found it.', 'field']);
      }
    }
    // 504's message: the list (read again) has no reply to it; then 503 is the owner's words (nothing stored).
    await page.click(`${BOX} .chat-check`);
    await pendingIs(page, 'no reply yet');
    for (const [status, body] of [[503, { error: 'unavailable' }], [422, { errors: { message: ['is too long'] } }]]) {
      chatAnswer = () => ({ status, body });
      const n = posts(page).length;
      await page.click(SEND);
      await postsIn(page, n + 1);
      await pendingIs(page, 'not answered');
      assert.deepEqual(posts(page).at(-1), [801, '{"message":"Asked at 504"}', 'POST'], `${status}: the same message to the newest stored turn`);
    }
    for (const body of [{ id: 802, response_text: '  ' }, { id: 803, response_text: null }, { response_text: 'No id' }, { id: '804', response_text: 'x' }]) {
      chatAnswer = () => ({ status: 200, body });
      const n = posts(page).length;
      await page.click(SEND);
      await postsIn(page, n + 1);
      await shows(page, (s, w) => document.querySelector(`${s} li.chat-pending .chat-error`)?.textContent === w && document.querySelector(`${s} li.chat-pending .chat-stop`).hidden, 'the owner\'s words', FAILED);
    }
    c = await readChat(page);
    assert.deepEqual([c.turns.length, c.turns.at(-1).title, c.field[0]], [3, 'Follow-up 3 · not answered', 'Asked at 504']);
    chatAnswer = () => ({ status: 401, body: { error: 'Please sign in again' } });
    await page.click(SEND);
    await page.waitForText('Your session has expired');
    await closed(page);
    assertNoJsErrors(page);
  });

  test('second fix of round C of 55-39: at 375 (phone) an answer with another thread — the jump link under the verdict counts what the section it leads to lists (the line 2 + the other thread 1: "3 follow-ups ↓"), as the position does ("· 3 follow-ups")', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page, mock, token, latest } = await nedPage(fresh, t, { viewport: PHONE });
    const chat = async (id, message) => (await mock.api('POST', `/responses/${id}/continue_chat`, { token, body: { message } })).data;
    const a = await chat(latest, 'First follow-up');
    await chat(a.id, 'Second, one way');
    const b2 = await chat(a.id, 'Second, another way');
    await openLatest(page);
    await turnsIn(page, 2);
    const c = await readChat(page);
    assert.deepEqual([c.turns.map((x) => x.id), c.branched, c.section], [[a.id, b2.id], true, 'Follow-ups · 2'], 'the line shown, the other thread offered');
    assert.equal(c.jump, '3 follow-ups ↓');
    const pos = await page.evaluate((s) => document.querySelector(`${s} #answer-pos .pos-text`)?.textContent ?? null, DIALOG);
    assert.match(pos, / · 3 follow-ups$/, 'the position counts the same turns');
    await page.click(`${DIALOG} .chat-jump`);
    assert.ok(await page.evaluate((s) => document.activeElement === document.querySelector(`${s} .chat-section-line`), BOX), 'to the follow-ups');
    assert.deepEqual(posts(page), [], 'nothing sent');
    assertNoJsErrors(page);
  });

  test('WOLK at 375 (phone): the composer in the flow with no sideways scroll, the field 16px text across the sheet, Send full width and 48px tall, no key hint; the jump link under the verdict ("Ask a follow-up ↓", then "1 follow-up ↓", which leads to the follow-ups); Stop waiting 44px; a reply\'s table scrolls in its own box; at 1024 and 1700 no sideways scroll either', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { viewport: PHONE });
    // No smooth scroll: a press lands where the link is drawn.
    await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    await page.route(LIST_RE, () => ({ status: 200, body: [] }));
    const wide = ['# Options', '', '| Place | Hours | Price | Notes | Booking |', '|---|---|---|---|---|',
      '| WOLK Soho Basque cheesecake counter | 08:00–22:00 every single day | £££ per whole cake | Big queue at weekends always | Online only through the website |'].join('\n');
    const calls = await hold(page, CHAT_RE);
    await openLatest(page);
    let c = await readChat(page);
    assert.equal(c.jump, 'Ask a follow-up ↓');
    await page.click(`${DIALOG} .chat-jump`);
    assert.equal((await readChat(page)).focus, 'field', 'the link leads to the field');
    await typeIn(page, 'Can I order a whole cake?');
    await chord(page);
    await new Promise((r) => setTimeout(r, 200));
    assert.equal(calls.length, 0, 'on touch only Send sends');
    await page.click(SEND);
    await callsIn(calls, 1);
    const sizes = () => page.evaluate((d) => {
      const dialog = document.querySelector(d);
      const r = (el) => el.getBoundingClientRect();
      const shown = (el) => el && !el.closest('[hidden]') && el.getClientRects().length > 0;
      const field = dialog.querySelector('.chat-field');
      const send = dialog.querySelector('.chat-send');
      // 55-40 visual (the owner's pass of 15 Nov 2026): the composer is one rounded chat box (.chat-form-row) across the
      // sheet, the field and Send inside it, less the box's 6px padding and 1px frame a side (14px in all). Before 55-40
      // the field itself spanned the sheet (>= innerWidth - 34); the comprehensive check of 55-41 moved that to the box.
      const box = field.closest('.chat-form-row');
      return {
        page: document.documentElement.scrollWidth <= innerWidth,
        dialog: dialog.scrollWidth <= innerWidth,
        field: [Math.round(r(box).width) >= innerWidth - 34 && Math.round(r(field).width) >= Math.round(r(box).width) - 14,
          r(box).right <= innerWidth - 15.5 && r(field).right <= r(box).right, getComputedStyle(field).fontSize],
        send: [r(send).height >= 48, Math.abs(r(send).width - r(field).width) < 1, Boolean(shown(send.querySelector('.chat-keys')))],
        heights: [dialog.querySelector('.chat-stop'), dialog.querySelector('.chat-jump')].filter(shown).map((el) => r(el).height >= 44),
        table: [...dialog.querySelectorAll('.chat-reply .md-table')].map((t) => [t.scrollWidth > t.clientWidth, r(t).right <= innerWidth + 0.5]),
      };
    }, DIALOG);
    let s = await sizes();
    assert.deepEqual(s, { page: true, dialog: true, field: [true, true, '16px'], send: [true, true, false], heights: [true, true], table: [] });
    calls[0].answer({ status: 200, body: { id: 556001, response_text: wide } });
    await turnsIn(page, 1);
    s = await sizes();
    assert.deepEqual(s, { page: true, dialog: true, field: [true, true, '16px'], send: [true, true, false], heights: [true], table: [[true, true]] });
    c = await readChat(page);
    assert.equal(c.jump, '1 follow-up ↓');
    await page.click(`${DIALOG} .chat-jump`);
    assert.ok(await page.evaluate((s) => document.activeElement === document.querySelector(`${s} .chat-section-line`), BOX), 'to the follow-ups');
    for (const [w, hgt] of [[1024, 768], [1700, 1000]]) {
      await page.setViewport(w, hgt);
      await page.waitFor((x) => innerWidth === x, { message: `${w}px` }, w);
      const d = await page.evaluate((sel) => {
        const col = document.querySelector(`${sel} .answer-col-text`).getBoundingClientRect();
        return [document.documentElement.scrollWidth <= innerWidth, document.querySelector(`${sel} .chat-composer`).getBoundingClientRect().right <= col.right + 0.5,
          document.querySelector(`${sel} .chat-field`).getBoundingClientRect().right <= col.right + 0.5];
      }, DIALOG);
      assert.deepEqual(d, [true, true, true], `${w}px`);
    }
    assertNoJsErrors(page);
  });
});
