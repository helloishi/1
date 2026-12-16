// Owner's decision 81, revised on the evening of 11 Nov 2026 (backend 94: the product owner's prompt asks roughly "why
// am I not in the results"), package P9 of build 55-36; contract c:281 (POST /responses/why_because), c:362-364 (its
// :question_id, the reply {:id, :response_text}). Rewritten for build 55-39 P3: the design spec the owner accepted on
// 13 Nov 2026 (function "why", boards Why and Phone; owner's questions 5, 6 and 15) and contract 1.5.1's category
// (owner's decisions of 13 Nov 2026). What changed from 55-36 (each old test kept, rewritten to the new decision):
// - opening the dialog (a press) reads the question's GET /responses once per question per page (P1's list; earlier
//   why replies are its category "why_because" rows), never on hover or focus — before, opening sent nothing;
// - "Ask again" keeps the earlier replies: the newest on top under "Reply n · <time> · newest", the earlier ones folded
//   under "Earlier replies (n)" — before, the new answer replaced the old one;
// - the waiting line and the owner's words are in the band under the context line (the words in red) — before, beside
//   Ask and under it; "Ask again" sits in the rail (outlined), "Ask AI why" under the intro (primary);
// - the reply's # is h4, under its label (h3).
// What stays: "Ask AI why" sends ONE POST with the flat body {"question_id": id} (backend 87) for the question the
// dialog names; while any AI call of the page is on its way it is locked (aria-disabled, the focus kept) and the band
// says so with no time promised; the reply is drawn with mdView, takes the focus and is kept per question until the page
// is reloaded. Any non-2xx, a network failure, a reply of another shape or a null / blank text shows the owner's words
// (11 Nov 2026) as plain text; 401 / 403 sign out (api.js). A question chosen while a call is on its way never gets
// that call's answer. Data: the owner's WOLK (tests/e2e/wolk.js: Claude never gives WOLK a position on questions 31 and
// 33, so the item shows with Claude alone); GET /responses and POST /responses/why_because are answered by the test.
// The new layout, the chart line, the links, the menu marks and the stored replies in depth: e2e/why-summary-55-39.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { e2eSuite, assertNoJsErrors, TEST_TIMEOUT, webOff } from './fixture.js';
import { apiCalls, until } from './ui.js';
import { wolkPage, settled, PHONE, QUESTIONS } from './wolk.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const C = fs.readFileSync(new URL('../../ai-connect/ai-connect-api-v2-contract-2.0.0-202612111640.txt', import.meta.url), 'utf8').split('\n');
// c:751: a Russian AI answer of the contract (a follow-up, # and ## headings, lists), read verbatim by line number.
const RU_TEXT = JSON.parse(`{${C[751 - 1].replace(/,$/, '')}}`).response_text; // 1.5.1: the new keys follow it
const ITEM = 'aside.side button.side-item[data-insight="why"]';
const DIALOG = 'dialog.reading-dialog';
const ASK = `${DIALOG} button.why-ask`;
const FAILED = 'Something went wrong. Please email us at hello@zeroeight.app, describe what you did step by step and attach a screenshot.';
const SESSION = /^today, \d{2}:\d{2} \(this session\)$/;
// Question 31 with Claude alone: five answers, none names WOLK (wolk.js WOLK_CLAUDE).
const CLAUDE = '?place=12&llm=2';
const WHY_PATH = /\/api\/v2\/responses\/why_because$/;
const LIST_RE = /\/api\/v2\/responses\?[^#]*$/;
// A made-up why answer: a heading, a paragraph with bold, a table and a list.
const EN_TEXT = ['# Why WOLK is not named', '', 'The answers lean on **reviews** that never mention WOLK.', '',
  '| Source | How often | What it says | Where |', '|---|---|---|---|', '| Guest reviews | Often | Creamy, light | Soho |', '| Food guides | Sometimes | A classic | London |', '', '- Say “cheesecake” on your website.', '- Ask guests to mention it.'].join('\n');
// A stored why_because row of GET /responses (contract 1.5.1's keys, c:724-734).
const whyRow = (id, qid, at, text) => ({ id, base_response_id: null, created_at: at, request_text: 'THE PRODUCT OWNER\'S PROMPT', response_text: text, question_id: qid, llm_id: 1, category: 'why_because' });

// The WOLK page with GET /responses answered by the test: `rows(qid)` (default: none stored).
const whyPage = (fresh, t, { rows = () => [], ...opts } = {}) => wolkPage(fresh, t, {
  suggested: [], query: CLAUDE, ...opts,
  before: async (ctx) => {
    await ctx.page.route(LIST_RE, (req) => ({ status: 200, body: rows(Number(new URL(req.url).searchParams.get('question_id'))) }));
    await opts.before?.(ctx);
  },
});
// POST /responses/why_because, each held until the test answers it: calls[i].answer({ status, body } | { fail: true }).
async function whyRoute(page) {
  const calls = [];
  await page.route(WHY_PATH, (req) => new Promise((resolve) => { calls.push({ method: req.method, answer: resolve }); }));
  return calls;
}
const callsIn = (calls, n) => until(() => calls.length === n, `${n} why_because call(s)`);
// Network.requestWillBeSent may come after the request is held: wait for the page's log to have them.
const sentIn = (page, n) => until(() => page.requests.filter((r) => WHY_PATH.test(r.url)).length === n, `${n} why_because request(s) logged`);
// The why_because requests the page sent: method, body as sent, Content-Type.
const whySent = (page) => page.requests.filter((r) => WHY_PATH.test(r.url))
  .map((r) => [r.method, r.postData, r.headers['Content-Type'] ?? r.headers['content-type'] ?? null]);
const lists = (page) => apiCalls(page, 'GET', /^\/responses$/).map((c) => c.query.question_id);
// The block as it is drawn: Ask (text, aria-disabled, disabled; where it is), its description, the band's lines (text,
// role), the newest reply (its label, the tags of its view, the view's lang, its text), the earlier replies' toggle and
// labels, the links shown, and the focus.
const readWhy = (page) => page.evaluate((sel) => {
  const d = document.querySelector(sel);
  if (!d) return null;
  const shown = (e) => !!e && !e.closest('[hidden]') && e.getClientRects().length > 0;
  const ask = d.querySelector('button.why-ask');
  const wait = d.querySelector('.why-wait');
  const error = d.querySelector('.why-error');
  const md = d.querySelector('.why-answer > .md');
  const label = d.querySelector('.why-answer > .why-reply-label');
  const toggle = d.querySelector('.why-earlier-toggle');
  const ae = document.activeElement;
  const describedBy = (ask?.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean)
    .map((id) => document.getElementById(id)?.textContent ?? null).filter(Boolean);
  return {
    ctx: d.querySelector('.sheet-context')?.textContent ?? null,
    ask: ask ? [ask.textContent, ask.getAttribute('aria-disabled'), ask.disabled] : null,
    askIn: !shown(ask) ? null : ask.closest('.reading-rail') ? 'rail' : ask.closest('.why-before') ? 'column' : 'elsewhere',
    described: describedBy,
    wait: wait ? [wait.textContent, wait.getAttribute('role')] : null,
    error: error ? [error.textContent, error.getAttribute('role')] : null,
    label: shown(label) ? label.textContent : null,
    answer: md ? { lang: md.getAttribute('lang'), h3: md.querySelectorAll('h3').length, h4: md.querySelectorAll('h4').length, h5: md.querySelectorAll('h5').length,
      tables: md.querySelectorAll('.md-table[role="region"] table').length, strong: md.querySelectorAll('strong').length, text: md.textContent } : null,
    earlier: shown(toggle) ? [toggle.textContent, toggle.getAttribute('aria-expanded')] : null,
    earlierLabels: [...d.querySelectorAll('#why-earlier .reading-label')].filter(shown).map((e) => e.textContent),
    links: [...d.querySelectorAll('.sheet-body a')].filter(shown).length,
    textLinks: d.querySelectorAll('.why-answer a, #why-earlier a').length,
    focus: ae === d ? 'dialog' : ae === ask ? 'ask' : ae?.classList?.contains('why-answer') ? 'answer'
      : ae?.matches?.('.dialog-close') ? 'close' : ae?.matches?.('.reading-copy') ? 'copy' : ae === document.body ? 'body' : ae?.tagName ?? null,
  };
}, DIALOG);
// Opens the dialog and waits for its block (the question's list read, held by nothing here).
// Build 55-41 (judgement call 55-41): with the two items of "This offer" the phone menu folds whenever a question is
// chosen (from 3 items), the why item inside the fold: opened first.
const unfold = (page) => page.evaluate(() => {
  const b = document.querySelector('aside.side button.side-toggle');
  if (b && b.getClientRects().length && b.getAttribute('aria-expanded') === 'false') b.click();
});
const openWhy = async (page) => {
  await unfold(page);
  await page.click(ITEM);
  await page.waitFor((s) => document.querySelector(s)?.open && document.querySelector(`${s} button.why-ask`)?.getClientRects().length > 0, { message: 'the why dialog' }, DIALOG);
};
const gone = (page) => page.waitFor((s) => !document.querySelector(s), { message: 'the why dialog closed' }, DIALOG);
const answerIn = (page, text) => page.waitFor((s, want) => document.querySelector(`${s} .why-answer > .md`)?.textContent.includes(want),
  { message: `the answer "${text}"` }, DIALOG, text);
const freed = (page) => page.waitFor((s) => document.querySelector(s) && !document.querySelector(s).hasAttribute('aria-disabled'), { message: 'Ask free again' }, ASK);
// Hover and focus over every control of the page and of the open dialog: nothing may be fetched for it.
const sweep = (page) => page.evaluate(() => {
  for (const b of document.querySelectorAll('button, a, select, [tabindex]')) {
    for (const type of ['pointerover', 'mouseover', 'mouseenter', 'mousemove']) b.dispatchEvent(new MouseEvent(type, { bubbles: true }));
    b.focus();
  }
});
const press = async (page, sel) => { await page.click(sel); await settled(page); await sleep(150); };

e2eSuite('e2e: "Why am I not in AI answers?" (owner\'s decision 81 revised, build 55-36 P9; build 55-39 P3)', (fresh) => {
  test('1280: opening (a press) reads the question\'s GET /responses once, hover and focus nothing; "Ask AI why" sends ONE flat POST {"question_id": 31}, locked while it waits (the focus kept, a second press and Enter send nothing) with the band line that promises no time; the reply drawn with mdView takes the focus, "Ask again" in the rail; closed and opened again it is still there with no request; "Ask again" sends one more, the reply before it stays until the new one comes, then folds under "Earlier replies (1)" (owner\'s question 6)', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await whyPage(fresh, t);
    const calls = await whyRoute(page);
    await sweep(page);
    await sleep(200);
    assert.deepEqual(apiCalls(page), [], 'hover and focus over the page send nothing');
    await openWhy(page);
    let w = await readWhy(page);
    assert.deepEqual(w, {
      ctx: `WOLK · cheesecake · ${QUESTIONS[0].text}`, ask: ['Ask AI why', null, false], askIn: 'column', described: [],
      wait: ['', 'status'], error: ['', 'alert'], label: null, answer: null, earlier: null, earlierLabels: [], links: 0, textLinks: 0, focus: 'dialog',
    }, 'the dialog names business · offer · question; the intro\'s Ask, an empty band, no reply');
    assert.deepEqual(lists(page), ['31'], 'one read of the question\'s responses, on the press');
    await sweep(page);
    await sleep(200);
    assert.deepEqual(apiCalls(page).map((c) => `${c.method} ${c.path}`), ['GET /responses'], 'hover and focus in the dialog send nothing more');
    page.requests.length = 0;
    await page.click(ASK);
    await callsIn(calls, 1);
    await sentIn(page, 1);
    assert.deepEqual(whySent(page), [['POST', '{"question_id":31}', 'application/json']], 'one POST, the flat body (backend 87), the question the dialog names');
    assert.deepEqual(apiCalls(page).map((c) => `${c.method} ${c.path}`), ['POST /responses/why_because']);
    w = await readWhy(page);
    assert.deepEqual([w.ask, w.wait, w.error[0], w.focus], [['Ask AI why', 'true', false], ['Asking AI… This can take a while.', 'status'], '', 'ask'],
      'locked (aria-disabled, never disabled: the focus stays on it), the band says so');
    assert.deepEqual(w.described, ['Asking AI… This can take a while.'], 'Ask is described by the line');
    assert.doesNotMatch(w.wait[0], /\d|minute|second/i, 'no time promised');
    await page.click(ASK);
    await page.press('Enter');
    await page.press(' ');
    await sleep(300);
    assert.equal(calls.length, 1, 'a second press, Enter and Space send nothing while it waits');
    calls[0].answer({ status: 200, body: { id: 501, response_text: EN_TEXT } });
    await answerIn(page, 'Why WOLK is not named');
    w = await readWhy(page);
    assert.deepEqual([w.ask, w.askIn, w.wait[0], w.error[0], w.focus, w.textLinks, w.earlier], [['Ask again', null, false], 'rail', '', '', 'answer', 0, null],
      'the reply takes the focus; Ask again in the rail; one reply: nothing folded');
    assert.match(w.label, /^Reply 1 · today, \d{2}:\d{2} \(this session\)$/, 'its label: the browser\'s clock at the press, no "newest" for one');
    assert.deepEqual([w.answer.lang, w.answer.h4, w.answer.tables, w.answer.strong], [null, 1, 1, 1], 'mdView: # under the label (h3) as h4, a real table, bold');
    assert.ok(!w.answer.text.includes('|') && !w.answer.text.includes('**'), 'no Markdown marks on screen');
    // Closed and opened again: the reply is kept for the question (page memory), nothing sent.
    await page.press('Escape');
    await gone(page);
    assert.equal(await page.evaluate((s) => document.activeElement?.matches(s), ITEM), true, 'Esc: the focus back on the item');
    page.requests.length = 0;
    await openWhy(page);
    w = await readWhy(page);
    assert.deepEqual([w.ask, w.answer?.h4, w.focus], [['Ask again', null, false], 1, 'dialog'], 'the reply from memory');
    assert.deepEqual(apiCalls(page), [], 'no request to show it again (the list is read once per question per page)');
    // Ask again: one more call; the reply before it stays while it waits; the new one on top, the old one folded.
    await page.click(ASK);
    await callsIn(calls, 2);
    await sentIn(page, 1);
    assert.deepEqual(whySent(page), [['POST', '{"question_id":31}', 'application/json']]);
    w = await readWhy(page);
    assert.deepEqual([w.ask, w.wait[0], w.answer?.h4], [['Ask again', 'true', false], 'Asking AI… This can take a while.', 1], 'waiting, the reply before it still there');
    calls[1].answer({ status: 200, body: { id: 502, response_text: RU_TEXT } });
    await answerIn(page, 'Spa-отели в центре Сочи');
    w = await readWhy(page);
    assert.deepEqual([w.ask, w.answer.lang, w.answer.h4, w.answer.h5, w.focus], [['Ask again', null, false], 'ru', 1, 1, 'answer'], 'the new reply, in its own language (langOf)');
    assert.match(w.label, /^Reply 2 · today, \d{2}:\d{2} \(this session\) · newest$/, 'numbered, "newest" from two');
    assert.deepEqual(w.earlier, ['Earlier replies (1)▸', 'false'], 'the reply before it folded, closed');
    assert.ok(!w.answer.text.includes('Why WOLK'), 'the reply before it is no longer on top');
    await page.click(`${DIALOG} .why-earlier-toggle`);
    w = await readWhy(page);
    assert.deepEqual(w.earlier, ['Earlier replies (1)▾', 'true']);
    assert.equal(w.earlierLabels.length, 1);
    assert.match(w.earlierLabels[0], /^Reply 1 · today, \d{2}:\d{2} \(this session\)$/);
    assert.equal(await page.evaluate((s) => document.querySelector(`${s} #why-earlier`).textContent.includes('Why WOLK is not named'), DIALOG), true, 'kept, not replaced');
    assert.deepEqual(apiCalls(page).map((c) => `${c.method} ${c.path}`), ['POST /responses/why_because'], 'Ask again\'s call only: no read for it');
    assertNoJsErrors(page);
  });

  test('failures: 500, 422, 504, a network failure, a 200 whose response_text is null, blank or missing, or whose id is not an integer → the owner\'s words exactly, as plain text in the band\'s alert line (in red); Ask free again with the focus on it; a failed "Ask again" keeps the reply before it; a new press hides the words while it waits; a failure that comes while the dialog is closed is shown when it opens again, once', { timeout: TEST_TIMEOUT * 2 }, async (t) => {
    const { page } = await whyPage(fresh, t);
    const calls = await whyRoute(page);
    await openWhy(page);
    const failures = [
      { status: 500, body: { error: 'boom' } }, { status: 422, body: { errors: { question_id: ['is invalid'] } } }, { status: 504, body: '' },
      { fail: true }, { status: 200, body: { id: 501, response_text: null } }, { status: 200, body: { id: 501, response_text: '  \n ' } },
      { status: 200, body: { id: 501 } }, { status: 200, body: { id: '501', response_text: EN_TEXT } }, { status: 201, body: [] },
    ];
    for (const [i, result] of failures.entries()) {
      await page.click(ASK);
      await callsIn(calls, i + 1);
      let w = await readWhy(page);
      assert.deepEqual([w.wait[0], w.error[0]], ['Asking AI… This can take a while.', ''], `${JSON.stringify(result)}: the earlier words hidden while it waits`);
      calls[i].answer(result);
      await freed(page);
      w = await readWhy(page);
      assert.deepEqual([w.error, w.wait[0], w.ask, w.askIn, w.answer, w.links, w.focus], [[FAILED, 'alert'], '', ['Ask AI why', null, false], 'column', null, 0, 'ask'],
        `${JSON.stringify(result)}: the owner's words, plain text`);
      assert.deepEqual(w.described, [FAILED], 'Ask is described by them');
    }
    assert.equal(await page.evaluate((s) => getComputedStyle(document.querySelector(`${s} .why-error`)).color, DIALOG), 'rgb(163, 22, 26)', 'red #A3161A: the owner\'s error words');
    assert.equal(calls.length, failures.length, 'one call per press');
    // A reply, then a failed Ask again: the reply stays, the words above it.
    await page.click(ASK);
    await callsIn(calls, failures.length + 1);
    calls.at(-1).answer({ status: 200, body: { id: 503, response_text: EN_TEXT } });
    await answerIn(page, 'Why WOLK is not named');
    assert.equal((await readWhy(page)).error[0], '', 'a reply clears the words');
    await page.click(ASK);
    await callsIn(calls, failures.length + 2);
    calls.at(-1).answer({ status: 500, body: {} });
    await freed(page);
    let w = await readWhy(page);
    assert.deepEqual([w.error[0], w.ask[0], w.answer?.h4, w.earlier], [FAILED, 'Ask again', 1, null], 'the reply before it kept under the words; nothing new to fold');
    // Review of P9 (12 Nov 2026): a failure the open dialog has shown is not shown, nor alerted, again by a dialog
    // opened after it: the alert line empty, the reply before it kept.
    await page.press('Escape');
    await gone(page);
    await openWhy(page);
    w = await readWhy(page);
    assert.deepEqual([w.error, w.ask, w.answer?.h4, w.focus], [['', 'alert'], ['Ask again', null, false], 1, 'dialog'], 'seen once: opened again, no words');
    // Closed while it waits: the call finishes, its failure is shown when the dialog opens again.
    await page.click(ASK);
    await callsIn(calls, failures.length + 3);
    await page.press('Escape');
    await gone(page);
    calls.at(-1).answer({ status: 502, body: {} });
    await sleep(200);
    await openWhy(page);
    w = await readWhy(page);
    assert.deepEqual([w.error[0], w.ask, w.answer?.h4], [FAILED, ['Ask again', null, false], 1], 'the failure, the reply before it');
    // Shown by this dialog: opened once more, it starts clean.
    await page.press('Escape');
    await gone(page);
    await openWhy(page);
    w = await readWhy(page);
    assert.deepEqual([w.error, w.ask, w.answer?.h4], [['', 'alert'], ['Ask again', null, false], 1], 'seen: opened again, no words');
    await page.click(ASK);
    await callsIn(calls, failures.length + 4);
    calls.at(-1).answer({ status: 500, body: {} });
    await freed(page);
    assert.equal((await readWhy(page)).error[0], FAILED, 'a new failure in it is shown');
    assertNoJsErrors(page);
  });

  test('review of P9 (12 Nov 2026): a reply that comes while the focus has moved on (Close) leaves the focus there, and the band says it has come (Ask described by it); a new press puts the waiting line back; a reply that comes with the focus on Ask takes the focus and leaves the line empty; a dialog opened again does not repeat the line', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await whyPage(fresh, t);
    const calls = await whyRoute(page);
    await openWhy(page);
    await page.click(ASK);
    await callsIn(calls, 1);
    await page.press('Tab', { shift: true });
    assert.equal((await readWhy(page)).focus, 'close', 'Shift+Tab: Close');
    calls[0].answer({ status: 200, body: { id: 501, response_text: EN_TEXT } });
    await answerIn(page, 'Why WOLK is not named');
    let w = await readWhy(page);
    assert.deepEqual([w.focus, w.wait, w.error[0], w.ask], ['close', ['AI answered. The answer is below.', 'status'], '', ['Ask again', null, false]],
      'the focus stays on Close; the band tells the reply has come');
    assert.deepEqual(w.described, ['AI answered. The answer is below.']);
    await page.click(ASK);
    await callsIn(calls, 2);
    w = await readWhy(page);
    assert.deepEqual([w.focus, w.wait[0]], ['ask', 'Asking AI… This can take a while.'], 'a new press: the waiting line');
    calls[1].answer({ status: 200, body: { id: 502, response_text: RU_TEXT } });
    await answerIn(page, 'Spa-отели в центре Сочи');
    w = await readWhy(page);
    assert.deepEqual([w.focus, w.wait[0]], ['answer', ''], 'the focus on the reply: nothing to tell');
    await page.press('Escape');
    await gone(page);
    await openWhy(page);
    assert.equal((await readWhy(page)).wait[0], '', 'opened again: no line');
    assertNoJsErrors(page);
  });

  test('403 on the call signs out (api.js), the dialog goes with the screen; nothing else is sent, no JS error', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await whyPage(fresh, t);
    const calls = await whyRoute(page);
    await openWhy(page);
    await page.click(ASK);
    await callsIn(calls, 1);
    calls[0].answer({ status: 403, body: { error: 'Forbidden' } });
    await page.waitForText('You are not signed in', { timeout: 10000 }).catch(() => page.waitForText('Your session has expired', { timeout: 5000 }));
    await sleep(200);
    assert.equal(await page.evaluate((s) => document.querySelectorAll(s).length, DIALOG), 0, 'the dialog is gone');
    assert.deepEqual(apiCalls(page).map((c) => `${c.method} ${c.path}`), ['GET /responses', 'POST /responses/why_because'], 'the opening\'s read, the call; nothing after');
    assertNoJsErrors(page);
  });

  test('review of P9 (12 Nov 2026): a redirect (302) on the call is a lost session, as api.js reads every redirect (redirect \'manual\': its status cannot be read): signed out, the dialog gone, the owner\'s words never shown, nothing else sent', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await whyPage(fresh, t);
    const calls = await whyRoute(page);
    await openWhy(page);
    await page.click(ASK);
    await callsIn(calls, 1);
    calls[0].answer({ status: 302, body: '' });
    await page.waitForText('Your session has expired', { timeout: 10000 });
    await sleep(200);
    assert.equal(await page.evaluate((s) => document.querySelectorAll(s).length, DIALOG), 0, 'the dialog is gone');
    assert.equal(await page.evaluate((f) => document.body.textContent.includes(f), FAILED), false, 'not an AI failure');
    assert.equal(await page.evaluate(() => document.cookie.includes('air_jwt=')), false, 'the token cleared');
    assert.deepEqual(apiCalls(page).map((c) => `${c.method} ${c.path}`), ['GET /responses', 'POST /responses/why_because']);
    assertNoJsErrors(page);
  });

  test('a question chosen while a call is on its way never gets its reply: 31\'s call waits, its dialog closed; question 33 (no position either) has the item, its dialog names 33 (its own list read) and its Ask is locked with "Waiting for another AI answer…"; 31\'s reply comes — nothing drawn under 33, Ask free, the focus where it was; a press sends 33; back on 31 its reply is there from memory; a dialog opened again while its own call waits shows the waiting line and takes the reply', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await whyPage(fresh, t);
    const calls = await whyRoute(page);
    await openWhy(page);
    await page.click(ASK);
    await callsIn(calls, 1);
    await page.press('Escape');
    await gone(page);
    await press(page, '[data-focus="question-33"]');
    await openWhy(page);
    assert.deepEqual(lists(page), ['31', '33'], 'each question\'s list read once, on its dialog\'s press');
    let w = await readWhy(page);
    assert.deepEqual([w.ctx, w.ask, w.wait, w.answer], [`WOLK · cheesecake · ${QUESTIONS[2].text}`, ['Ask AI why', 'true', false], ['Waiting for another AI answer…', 'status'], null],
      'one AI call at a time for the page: 33\'s Ask waits for 31\'s');
    assert.deepEqual(w.described, ['Waiting for another AI answer…']);
    await page.click(ASK);
    await sleep(200);
    assert.equal(calls.length, 1, 'nothing sent for 33 meanwhile');
    calls[0].answer({ status: 200, body: { id: 501, response_text: EN_TEXT } });
    await freed(page);
    await sleep(200);
    w = await readWhy(page);
    assert.deepEqual([w.ctx, w.ask, w.wait[0], w.error[0], w.answer, w.focus], [`WOLK · cheesecake · ${QUESTIONS[2].text}`, ['Ask AI why', null, false], '', '', null, 'ask'],
      '31\'s reply is never drawn under 33; the focus stays');
    page.requests.length = 0;
    await page.click(ASK);
    await callsIn(calls, 2);
    await sentIn(page, 1);
    assert.deepEqual(whySent(page), [['POST', '{"question_id":33}', 'application/json']], 'the question this dialog names');
    // Closed and opened again while its own call waits: the waiting line; the reply is drawn into the new dialog.
    await page.press('Escape');
    await gone(page);
    await openWhy(page);
    w = await readWhy(page);
    assert.deepEqual([w.ask, w.wait[0], w.focus], [['Ask AI why', 'true', false], 'Asking AI… This can take a while.', 'dialog']);
    calls[1].answer({ status: 200, body: { id: 502, response_text: RU_TEXT } });
    await answerIn(page, 'Spa-отели в центре Сочи');
    assert.equal((await readWhy(page)).focus, 'answer', 'the reply takes the focus from the dialog');
    await page.press('Escape');
    await gone(page);
    // Back on 31: its own reply, from memory.
    page.requests.length = 0;
    await press(page, '[data-focus="question-31"]');
    await openWhy(page);
    w = await readWhy(page);
    assert.deepEqual([w.ctx, w.ask[0], w.answer?.lang, w.answer?.text.includes('Why WOLK is not named')], [`WOLK · cheesecake · ${QUESTIONS[0].text}`, 'Ask again', null, true]);
    assert.deepEqual(apiCalls(page).filter((c) => c.path !== '/analytics_data.json'), [], 'nothing sent to show it (its list read before)');
    assertNoJsErrors(page);
  });

  test('page memory until reload: a reply that comes while the page is on another screen is there when the analytics page is opened again (no request), Ask is locked across screens while it waits; reloaded, the page keeps nothing itself (never in storage) and the reply comes back from GET /responses (its why_because row, contract 1.5.1) with its created_at, no AI call', { timeout: TEST_TIMEOUT }, async (t) => {
    const stored = [];
    const { page } = await whyPage(fresh, t, { rows: (qid) => stored.filter((r) => r.question_id === qid) });
    const calls = await whyRoute(page);
    const go = async (path) => {
      await page.evaluate((p) => { history.pushState(null, '', p); dispatchEvent(new PopStateEvent('popstate')); }, path);
    };
    await openWhy(page);
    await page.click(ASK);
    await callsIn(calls, 1);
    await page.press('Escape');
    await gone(page);
    await go('/admin/');
    await page.waitFor(() => document.querySelector('main h1')?.textContent === 'Your businesses', { message: 'the start screen' });
    await go(`/admin/analytics${CLAUDE}`);
    await settled(page);
    await openWhy(page);
    let w = await readWhy(page);
    assert.deepEqual([w.ask, w.wait[0]], [['Ask AI why', 'true', false], 'Asking AI… This can take a while.'], 'still on its way: locked, the waiting line');
    await page.press('Escape');
    await gone(page);
    await go('/admin/');
    await page.waitFor(() => document.querySelector('main h1')?.textContent === 'Your businesses', { message: 'the start screen' });
    // The backend stores the reply (backend 92: a stored answer is listed by GET /responses).
    stored.push(whyRow(501, 31, '2026-11-14T09:41:00.000Z', EN_TEXT));
    calls[0].answer({ status: 200, body: { id: 501, response_text: EN_TEXT } });
    await sleep(300);
    await go(`/admin/analytics${CLAUDE}`);
    await settled(page);
    page.requests.length = 0;
    await openWhy(page);
    w = await readWhy(page);
    assert.deepEqual([w.ask, w.answer?.h4, w.focus], [['Ask again', null, false], 1, 'dialog'], 'the reply, from the page\'s memory');
    assert.match(w.label, /^Reply 1 · today, \d{2}:\d{2} \(this session\)$/, 'the press\'s clock: no read brought its created_at yet');
    assert.deepEqual(apiCalls(page), []);
    await page.press('Escape');
    await gone(page);
    await page.reload();
    await settled(page);
    assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0], 'never in storage');
    page.requests.length = 0;
    await openWhy(page);
    // Fix round A of 55-39: until the list lands the dialog shows the intro and "Ask AI why" (no longer held empty).
    await answerIn(page, 'Why WOLK is not named');
    w = await readWhy(page);
    const when = await page.evaluate(async (iso) => (await import('/admin/texts.js')).fmtWhen(iso), '2026-11-14T09:41:00.000Z');
    assert.deepEqual([w.ask, w.askIn, w.answer?.text.includes('Why WOLK is not named'), w.label], [['Ask again', null, false], 'rail', true, `Reply 1 · ${when}`],
      'reloaded: the stored reply from GET /responses, its time from created_at');
    assert.deepEqual(apiCalls(page).map((c) => `${c.method} ${c.path}`), ['GET /responses'], 'no AI call to show it');
    assert.ok(!(await page.evaluate((s) => document.querySelector(s).textContent, DIALOG)).includes('PROMPT'), 'the row\'s request_text (the prompt) never shown');
    assertNoJsErrors(page);
  });

  test('the item\'s rule turning false while its dialog is open (a period with none of the answers) keeps the dialog — it names its question, its reply still there —; closed, the focus goes to step 4\'s title, the item being gone', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await whyPage(fresh, t);
    const calls = await whyRoute(page);
    await openWhy(page);
    await page.click(ASK);
    await callsIn(calls, 1);
    calls[0].answer({ status: 200, body: { id: 501, response_text: EN_TEXT } });
    await answerIn(page, 'Why WOLK is not named');
    // The page under the modal dialog is inert to the person; a script's click still redraws step 4 (none of Claude's
    // answers is in the last 7 days).
    await page.evaluate(() => document.querySelector('.period-btn[data-period="7"]').click());
    await page.waitFor(() => document.querySelector('.chart-area .notice-period'), { message: 'no answers in the period' });
    await sleep(150);
    assert.equal(await page.evaluate((s) => document.querySelector(s).closest('li').hidden, ITEM), true, 'the item is gone');
    const w = await readWhy(page);
    assert.deepEqual([w.ctx, w.answer?.h4, w.ask[0]], [`WOLK · cheesecake · ${QUESTIONS[0].text}`, 1, 'Ask again'], 'the dialog stays as it was');
    assert.equal(await page.evaluate((s) => document.querySelector(`${s} .reading-chart`).textContent, DIALOG),
      'On the chart: Claude gave WOLK no position in any of its 5 answers (All).', 'its chart line as when it opened');
    await page.press('Escape');
    await gone(page);
    assert.equal(await page.evaluate(() => document.activeElement?.id), 'chart-title', 'the focus on step 4\'s title');
    assertNoJsErrors(page);
  });

  test('keyboard and 375: Tab goes Close → Ask; Enter asks; a full-screen sheet, Ask 44px, the band under the context line, the owner\'s words wrap, a reply\'s table scrolls in its own box; after a reply the rail is one row (Ask again | Copy text, 44px each) and the links stack as 44px rows; no sideways scroll; Tab with a reply at 1280: Copy text → Close → Ask again', { timeout: TEST_TIMEOUT }, async (t) => {
    // At 375 without "From your website" (behind WEB_OFFERINGS): with it, WOLK (no website) gets that item too and the
    // menu folds at 3 items, the why item inside the fold (e2e/web-offerings-55-39.test.js pins the fold). Build 55-41:
    // the offer's two items fold it anyway; openWhy opens the fold first.
    const { page } = await whyPage(webOff(fresh), t, { viewport: PHONE });
    const calls = await whyRoute(page);
    await openWhy(page);
    const box = (sel) => page.evaluate((s) => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; }, sel);
    const wide = () => page.evaluate((s) => { const d = document.querySelector(s); return d.scrollWidth <= d.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth; }, DIALOG);
    assert.deepEqual(await box(DIALOG), [0, 0, 375, 812], 'a full-screen sheet');
    await page.press('Tab');
    assert.equal((await readWhy(page)).focus, 'close');
    await page.press('Tab');
    assert.equal((await readWhy(page)).focus, 'ask');
    const ask = await box(ASK);
    assert.ok(ask[3] >= 44, `Ask is a 44px target (${ask[3]})`);
    assert.ok(ask[0] >= 16 && ask[0] + ask[2] <= 375 - 16, `inside the 16px gutter (${ask})`);
    await page.press('Enter');
    await callsIn(calls, 1);
    const band = await box(`${DIALOG} .reading-band`);
    const ctx = await box(`${DIALOG} .reading-context`);
    assert.ok(band && band[1] >= ctx[1] + ctx[3] - 1 && band[1] + band[3] <= ask[1] + 1, `the band under the context line, over Ask (${band} / ${ctx} / ${ask})`);
    assert.equal(await wide(), true);
    calls[0].answer({ status: 500, body: {} });
    await freed(page);
    const err = await box(`${DIALOG} .why-error`);
    assert.ok(err[2] <= 375 - 32 && err[3] > 40, `the words wrap inside the gutter (${err})`);
    assert.equal(await wide(), true);
    await page.press('Enter');
    await callsIn(calls, 2);
    calls[1].answer({ status: 200, body: { id: 501, response_text: EN_TEXT } });
    await answerIn(page, 'Why WOLK is not named');
    assert.equal(await wide(), true, 'no sideways scroll with the reply');
    const scrolls = await page.evaluate((s) => { const b = document.querySelector(`${s} .md-table`); return [b.scrollWidth > b.clientWidth, b.getAttribute('tabindex')]; }, DIALOG);
    assert.deepEqual(scrolls, [true, '0'], 'the table scrolls in its own box (in the Tab order)');
    const [again, copy] = [await box(ASK), await box(`${DIALOG} .reading-copy-row`)];
    assert.equal(await box(`${DIALOG} .reading-copy-head`), null, 'Copy text left the head');
    assert.ok(again[3] >= 44 && copy[3] >= 44 && Math.abs(again[1] - copy[1]) <= 2 && again[0] < copy[0] && copy[0] + copy[2] <= 375 - 16 + 1, `one row: Ask again | Copy text (${again} / ${copy})`);
    const links = await page.evaluate((s) => [...document.querySelectorAll(`${s} .why-link`)].map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.height)]; }), DIALOG);
    assert.equal(links.length, 2);
    assert.ok(links.every(([, , hgt]) => hgt >= 44) && links[0][0] === links[1][0] && links[1][1] >= links[0][1] + 44, `stacked 44px rows (${JSON.stringify(links)})`);
    // 1280 with a reply: the head's Copy text first, then Close, then Ask again in the rail.
    await page.setViewport(1280, 900);
    await sleep(200);
    await page.evaluate((s) => document.querySelector(s).focus(), DIALOG);
    const order = [];
    for (let i = 0; i < 3; i += 1) { await page.press('Tab'); order.push((await readWhy(page)).focus); }
    assert.deepEqual(order, ['copy', 'close', 'ask'], 'Copy text → Close → Ask again');
    assert.equal(await wide(), true);
    assertNoJsErrors(page);
  });
});
