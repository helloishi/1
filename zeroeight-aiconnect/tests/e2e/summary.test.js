// Owner's decision 79, as decided on 12 Nov 2026 (package P7 of build 55-37); contract c:191-197 (summaries),
// c:287-288 (GET and POST /summaries), c:375-377 (POST's :question_id, the reply {:id}, "потом надо опрашивать
// /api/v2/summaries?question_id=<5> и выбирать там по :id"), c:1036-1058 (the sample); the backend's answer 95
// (11 Nov 2026, evening: a summary not ready is absent from the list, a failed one never appears; created_at = when it
// was asked for, response.created_at = when it was written). The Insights item "Summary of AI answers", shown whenever
// a question is chosen in step 2 (after the card, before "Why am I not in AI answers?", decision 77): pressed, it reads
// the question's summaries once (GET /summaries?question_id=, owner's decision 75 with the backend's answer 85) and
// shows the latest finished one with mdView and "Made <when it was written> (zone)", "Copy text" and "Make a new
// summary"; "Make a summary" sends ONE POST {"question_id": id} (flat, backend 87), locked while that summary is
// written; the page then checks every 2 minutes in the background while it stays on that question (the dialog open or
// closed), the item reading "· writing…", then "· ready"; 30 minutes without it: "Not ready yet." + "Check again". Any
// non-2xx: the owner's words. Long timers run on a page-side clock (`__clock`, installed before the page loads: a
// setTimeout of a minute or more waits until the test moves the clock past it, Date.now moves with it), so nothing
// here waits 2 minutes. Data: the mock's The Ned (company 2; its first Dog-friendly question has the seeded summary,
// c:1048-1049 verbatim; SUMMARY_AFTER_POLLS makes a posted one ready on the n-th read) and the owner's WOLK
// (tests/e2e/wolk.js) with GET and POST /summaries answered by the test.
// Build 55-39 P3 (the design spec accepted on 13 Nov 2026, function "summary"; owner's questions 5, 7 and 15), old tests
// kept and rewritten to it: the date sits in the rail under "MADE" (two columns; "Made …" over the text in one column),
// "Copy text" in the head (the rail's row on a phone); the band says "Writing a new summary… This can take a while. You
// can close this window; the menu will say when it's ready." with "Started HH:MM", the summary before it under "Previous
// summary · Made …"; a new summary that comes clears the band and is read out by a polite status ("The new summary is
// ready."); the earlier ones fold under "Earlier summaries (n)"; "none yet" stays (with its explanation) while the first
// one is written; 30 minutes: "It may still come…" under "Not ready yet." and the item reads "· not ready yet"; the
// menu's status line says "Summary of AI answers is ready.". The new parts in depth: e2e/why-summary-55-39.test.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { e2eSuite, assertNoJsErrors, TEST_TIMEOUT, webOff } from './fixture.js';
import { apiCalls, until, signIn } from './ui.js';
import { wolkPage, settled, PHONE, ZONE } from './wolk.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const C = fs.readFileSync(new URL('../../ai-connect/ai-connect-api-v2-contract-2.0.0-202612111640.txt', import.meta.url), 'utf8').split('\n');
const SAMPLE = JSON.parse(C.slice(1037 - 1, 1058).join('\n'))[0]; // the summaries sample, c:1037-1058
const ITEM = 'aside.side button.side-item[data-insight="summary"]';
const DIALOG = 'dialog.reading-dialog.reading-summary';
const MAKE = `${DIALOG} button.sum-make`;
const AGAIN = `${DIALOG} button.sum-again`;
const SUMMARY = 'Summary of AI answers';
const QUESTION_1 = 'Which hotels in London are best for dog-friendly?'; // The Ned's first Dog-friendly question (mock)
const WHY = 'Why am I not in AI answers?';
const FAILED = 'Something went wrong. Please email us at hello@zeroeight.app, describe what you did step by step and attach a screenshot.';
const WRITING = "Writing a new summary… This can take a while. You can close this window; the menu will say when it's ready.";
const LATE_NOTE = "It may still come. If it doesn't, please email us at hello@zeroeight.app.";
const ARRIVED = 'The new summary is ready.';
const NONE = 'No summary of the AI answers to this question yet.';
const SUM_RE = /\/api\/v2\/summaries(\?[^#]*)?$/;
const MIN = 60 * 1000;

// The page-side clock: a setTimeout of 60 s or more is held (a negative id) until __clock.advance moves Date.now past
// its time; shorter ones (the copy label's 2 s, a check due at once) run on the real clock.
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
const installClock = (ctx) => ctx.page.send('Page.addScriptToEvaluateOnNewDocument', { source: CLOCK });
const advance = (page, ms) => page.evaluate((n) => window.__clock.advance(n), ms);
const timers = (page) => page.evaluate(() => window.__clock.pending());

// The summaries requests the page sent: method, query, body.
const sumSent = (page) => page.requests.filter((r) => SUM_RE.test(r.url)).map((r) => [r.method, new URL(r.url).search, r.postData]);
const gets = (page) => sumSent(page).filter(([m]) => m === 'GET');
const posts = (page) => sumSent(page).filter(([m]) => m === 'POST');
const getsIn = (page, n) => until(() => gets(page).length === n, `${n} GET /summaries`);

// The mock's The Ned (company 2) on its analytics page, question 1 chosen (the seeded summary), on the page-side clock.
async function nedPage(fresh, t, { env = {}, viewport } = {}) {
  const ctx = await fresh(t, { env, viewport });
  await ctx.page.setTimezone(ZONE);
  await installClock(ctx);
  const token = await signIn(ctx, 2);
  await settled(ctx.page);
  ctx.page.requests.length = 0;
  return { ...ctx, token };
}

// GET and POST /summaries for the WOLK page, each held until the test answers it: calls[i].answer({ status, body }).
async function sumRoute(page) {
  const calls = [];
  await page.route(SUM_RE, (req) => new Promise((resolve) => { calls.push({ method: req.method, url: req.url, answer: resolve }); }));
  return calls;
}
const callsIn = (calls, n) => until(() => calls.length === n, `${n} summaries call(s)`);
// A summary row as c:1037-1058 shapes it.
const row = (id, qid, created, written, text, extra = {}) => ({
  id, question_id: qid, response_id: id + 1000, created_at: created, from: null,
  response: { id: id + 1000, base_response_id: null, created_at: written, request_text: 'INTERNAL PROMPT TEXT', response_text: text },
  to: null, updated_at: written, ...extra,
});
const EN_TEXT = ['# What the answers say', '', 'Every answer names **Gail\'s Bakery** first.', '',
  '| Bakery | Named | Places |', '|---|---|---|', '| Gail\'s Bakery | 5 of 5 | 1, 1, 1 |', '| WOLK | 0 of 5 | – |', '', '- Say “cheesecake” on your website.'].join('\n');

// The menu's shown items (their words), the summary item's words and the menu's status line. Build 55-39 P4 (function
// "menuIA", the status grammar): an item's words as shown; what screen readers hear instead of the dot (", being
// written", ", ready to read") is left out here and tested in e2e/menu-site-55-39.test.js.
const seenText = (b) => { if (!b) return null; const c = b.cloneNode(true); c.querySelectorAll('.sr-only').forEach((x) => x.remove()); return c.textContent; };
const ITEM_SEEN = `(${seenText})`;
const itemIs = (page, words, message) => page.waitFor((sel, w, fn) => (0, eval)(fn)(document.querySelector(sel)) === w, { message }, ITEM, words, ITEM_SEEN);
const readItems = (page) => page.evaluate((fn) => {
  const seen = (0, eval)(fn);
  const shown = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility === 'visible';
  const side = document.querySelector('aside.side');
  return {
    side: side ? getComputedStyle(side).display : null,
    items: side ? [...side.querySelectorAll('button.suggest-toggle, button.side-item')].filter(shown)
      .map((b) => (b.classList.contains('suggest-toggle') ? b.querySelector('.suggest-toggle-name').textContent : seen(b))) : [],
    summary: seen(document.querySelector('aside.side button.side-item[data-insight="summary"]')),
    status: side?.querySelector('p.sr-only[role="status"]')?.textContent ?? null,
  };
}, ITEM_SEEN);
// The summary block as it is drawn.
const readSum = (page) => page.evaluate((sel) => {
  const d = document.querySelector(sel);
  if (!d) return null;
  const shown = (e) => !!e && !e.closest('[hidden]') && e.getClientRects().length > 0;
  const make = d.querySelector('button.sum-make');
  const again = d.querySelector('button.sum-again');
  const md = d.querySelector('.sum-text > .md');
  const ae = document.activeElement;
  return {
    title: document.getElementById(d.getAttribute('aria-labelledby'))?.textContent ?? null,
    ctx: d.querySelector('.sheet-context')?.textContent ?? null,
    loading: d.querySelector('.sum-loading')?.textContent ?? null,
    firstError: d.querySelector('.sum-first .error-block p')?.textContent ?? null,
    make: shown(make) ? [make.textContent, make.getAttribute('aria-disabled'), make.disabled] : null,
    makeIn: !shown(make) ? null : make.closest('.reading-rail') ? 'rail' : make.closest('.sum-none-box') ? 'column' : 'elsewhere',
    again: shown(again) ? [again.textContent, again.getAttribute('aria-disabled')] : null,
    wait: d.querySelector('.sum-wait')?.textContent ?? null,
    started: shown(d.querySelector('.sum-started')) ? d.querySelector('.sum-started').textContent : null,
    lateNote: shown(d.querySelector('.sum-late-note')) ? d.querySelector('.sum-late-note').textContent : null,
    status: d.querySelector('.sheet-body > .sr-only[aria-live]')?.textContent ?? null,
    error: [d.querySelector('.sum-error')?.textContent ?? null, d.querySelector('.sum-error')?.getAttribute('role') ?? null],
    none: shown(d.querySelector('.sum-none')) ? d.querySelector('.sum-none').textContent : null,
    // The rail's "MADE" (its words, its capitals by CSS) and date (two columns); the dateline over the text.
    made: shown(d.querySelector('.sum-made-when')) ? [d.querySelector('.sum-made-title').textContent, getComputedStyle(d.querySelector('.sum-made-title')).textTransform, d.querySelector('.sum-made-when').textContent] : null,
    dateline: shown(d.querySelector('.sum-dateline')) ? d.querySelector('.sum-dateline').textContent : null,
    copy: [...d.querySelectorAll('.sum-copy')].filter(shown).map((b) => b.textContent)[0] ?? null,
    earlier: shown(d.querySelector('.sum-earlier-toggle')) ? [d.querySelector('.sum-earlier-toggle').textContent, d.querySelector('.sum-earlier-toggle').getAttribute('aria-expanded')] : null,
    md: md ? { lang: md.getAttribute('lang'), h3: md.querySelectorAll('h3').length, tables: md.querySelectorAll('.md-table table').length, text: md.textContent } : null,
    body: d.querySelector('.sheet-body').innerText,
    links: d.querySelectorAll('.sheet-body a').length,
    focus: ae === d ? 'dialog' : ae === make ? 'make' : ae === again ? 'again' : ae?.classList?.contains('sum-text') ? 'text'
      : ae?.matches?.('.sum-first button') ? 'retry' : ae?.matches?.('.copy-fallback') ? 'fallback' : ae?.tagName ?? null,
    wide: d.scrollWidth <= d.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth,
  };
}, DIALOG);
// Build 55-41 (judgement call 55-41): the items of "This offer" (whenever an offer is chosen) come between the card and
// the question's; with them the phone menu folds from 3 items, so it is opened first.
const OFFER = ['How AI answers see this offer', 'How each AI sees this offer'];
const unfold = (page) => page.evaluate(() => {
  const b = document.querySelector('aside.side button.side-toggle');
  if (b && b.getClientRects().length && b.getAttribute('aria-expanded') === 'false') b.click();
});
const openSum = async (page) => {
  await unfold(page);
  await page.click(ITEM);
  await page.waitFor((s) => document.querySelector(s)?.open, { message: 'the summary dialog' }, DIALOG);
};
const gone = (page) => page.waitFor((s) => !document.querySelector(s), { message: 'the summary dialog closed' }, DIALOG);
const shows = (page, fn, message) => page.waitFor(fn, { message }, DIALOG);
// "21 Oct 2026, 22:16 (GMT)" as the page's whenLong writes it, for an ISO time, in the page's zone.
const longWhen = (page, iso) => page.evaluate((x) => `${new Date(x).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })} (GMT)`, iso);
// Hover and focus over every control of the page and of an open dialog: nothing may be fetched for it.
const sweep = (page) => page.evaluate(() => {
  for (const b of document.querySelectorAll('button, a, select')) {
    for (const type of ['pointerover', 'mouseover', 'mouseenter', 'mousemove']) b.dispatchEvent(new MouseEvent(type, { bubbles: true }));
    b.focus();
  }
});

e2eSuite('e2e: Summary of AI answers (owner\'s decision 79, build 55-37 P7)', (withGate) => {
  // Build 55-39: this file pins the menu (its items, their order, the phone's fold from 3 items, the header) as it is
  // without "From your website", which sits behind the release gate WEB_OFFERINGS (texts.js): every test runs with the
  // gate off (webOff: the mock serves texts.js with it false), so it holds for either release value. The menu with that
  // item (after the card in "Your business", for a business without a website too, and the fold counting it):
  // e2e/web-offerings-55-39.test.js.
  const fresh = webOff(withGate);

  test('The Ned (mock): the item after the card; pressed, ONE GET /summaries?question_id=1 and the seeded summary (c:1049) drawn with mdView under "Made …" from response.created_at, the prompt never shown; Copy text; opened again from memory; "Make a new summary" sends ONE POST (two presses), the summary before it stays, checks every 2 minutes with the dialog open, then the new one', { timeout: TEST_TIMEOUT * 2 }, async (t) => {
    // ANSWERS_RU=1: the seeded summary is c:1049 verbatim (in Russian), as before the backend asked for English (owner,
    // 1 Dec 2026; by default the mock gives it translated, api/contract.test.js pins both), for its lang="ru".
    const { page, mock, token } = await nedPage(fresh, t, { env: { SUMMARY_AFTER_POLLS: '2', ANSWERS_RU: '1' } });
    let m = await readItems(page);
    assert.equal(m.side, 'block');
    assert.deepEqual(m.items.slice(0, 4), ['Suggested from AI answers', ...OFFER, SUMMARY], 'decision 77: right after the card (build 55-41: after the offer\'s two)');
    if (m.items.includes(WHY)) assert.ok(m.items.indexOf(WHY) > 3, 'before the why item');
    await sweep(page);
    await sleep(200);
    assert.deepEqual(apiCalls(page), [], 'hover and focus send nothing');
    await openSum(page);
    await shows(page, (s) => document.querySelector(`${s} .sum-text > .md`), 'the summary drawn');
    assert.deepEqual(sumSent(page), [['GET', '?question_id=1', null]], 'one read, for the question chosen in step 2');
    const seeded = (await mock.api('GET', '/summaries?question_id=1', { token })).data;
    assert.equal(seeded.length, 1);
    let s = await readSum(page);
    assert.deepEqual([s.title, s.ctx], [SUMMARY, `The Ned · Dog-friendly · ${QUESTION_1}`]);
    assert.deepEqual([s.md.lang, s.md.h3], ['ru', 1], 'the AI text in its language, its # under the dialog\'s h2');
    assert.ok(s.md.text.includes('Анализ ответов: «spa-отели с лучшим видом на море в центре Сочи»'), 'c:1049 verbatim');
    // Review of step 3 (build 55-41): at two columns the rail's "MADE" stands for the hidden dateline, so it names the
    // summary's assistant too (the seeded one's llm_id 1, c:1052: ChatGPT).
    assert.deepEqual(s.made, ['Made', 'uppercase', `${await longWhen(page, seeded[0].response.created_at)} · by ChatGPT`], 'the rail: "MADE" over when it was written (backend 95) and by whom');
    assert.equal(s.dateline, null, 'two columns: no dateline over the text (the rail has it)');
    assert.notEqual(seeded[0].response.created_at, seeded[0].created_at);
    assert.ok(!s.body.includes(SAMPLE.response.request_text.slice(0, 30)) && !/\bnull\b/.test(s.body), 'request_text, from and to never shown');
    assert.deepEqual([s.make, s.makeIn, s.again, s.none, s.copy, s.wait, s.error[0], s.links, s.earlier], [['Make a new summary', null, false], 'rail', null, null, 'Copy text', '', '', 0, null],
      'one summary: nothing folded');
    assert.equal(s.wide, true);
    // Copy text: mdPlain of the text, "Copied" on the link, "Summary copied." read out.
    await page.evaluate(() => {
      window.__copied = [];
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (x) => { window.__copied.push(x); } } });
    });
    await page.click(`${DIALOG} .sum-copy`);
    await shows(page, (d) => document.querySelector(`${d} .sum-copy`).textContent === 'Copied', 'Copied');
    const copied = await page.evaluate(async (sel, src) => {
      const { mdPlain } = await import('/admin/texts.js');
      return { same: window.__copied.length === 1 && window.__copied[0] === mdPlain(src), said: [...document.querySelectorAll(`${sel} .sr-only[aria-live]`)].map((e) => e.textContent) };
    }, DIALOG, SAMPLE.response.response_text);
    assert.deepEqual(copied, { same: true, said: ['Summary copied.'] }, 'the text as mdPlain gives it, said once');
    assert.equal(await page.evaluate((sel) => !!document.querySelector(sel).closest('.dialog-head'), `${DIALOG} .sum-copy`), true, 'in the head (the design spec)');
    await shows(page, (d) => document.querySelector(`${d} .sum-copy`).textContent === 'Copy text', 'the label back after 2 s');
    // Closed and opened again: from memory.
    await page.press('Escape');
    await gone(page);
    assert.equal(await page.evaluate((sel) => document.activeElement?.matches(sel), ITEM), true, 'Esc: the focus back on the item');
    await openSum(page);
    s = await readSum(page);
    assert.ok(s.md?.text.includes('Анализ ответов'), 'drawn at once');
    assert.equal(gets(page).length, 1, 'no second read');
    // Make a new summary: two presses, one POST with the flat body.
    await page.click(MAKE);
    await page.evaluate((sel) => document.querySelector(sel).click(), MAKE);
    await until(() => posts(page).length === 1, 'the POST');
    await shows(page, (d) => document.querySelector(`${d} button.sum-make`).getAttribute('aria-disabled') === 'true', 'Make locked');
    await sleep(300);
    assert.deepEqual(posts(page), [['POST', '', JSON.stringify({ question_id: 1 })]], 'one POST, flat (backend 87)');
    await until(async () => (await timers(page)).length === 1, 'the first check waiting');
    s = await readSum(page);
    assert.deepEqual([s.make, s.wait, s.focus], [['Make a new summary', 'true', false], WRITING, 'make'], 'locked (aria-disabled), the focus kept, no time promised');
    assert.match(s.started, /^Started \d{2}:\d{2}$/, 'the browser\'s clock at the press, on the band\'s right');
    assert.ok(s.md.text.includes('Анализ ответов'), 'the summary before it stays');
    // Build 55-41, step 3: the dateline names the summary's assistant (its nested response's llm_id, c:1052: the mock's
    // first assistant) as " · by ChatGPT".
    assert.equal(s.dateline, `Previous summary · Made ${await longWhen(page, seeded[0].response.created_at)} · by ChatGPT`, 'readable under "Previous summary · Made …"');
    assert.equal((await readItems(page)).summary, `${SUMMARY} · writing…`);
    assert.deepEqual((await timers(page)).map((x) => x.delay), [2 * MIN], 'the first check 2 minutes after the POST');
    // The checks: 2 minutes, and again 2 minutes after the first (the mock writes it on the second read).
    await advance(page, 2 * MIN - 30000);
    await sleep(300);
    assert.equal(gets(page).length, 1, 'not before 2 minutes');
    await advance(page, 30000);
    await getsIn(page, 2);
    assert.equal(gets(page)[1][1], '?question_id=1');
    await until(async () => (await timers(page)).length === 1, 'the next check waiting');
    // Weekly check of 15 Nov 2026: the next check is due 2 minutes after the read ANSWERED (app.js summaryWatch: checked +
    // 2 min - now), so the delay is 2 minutes less the few ms the page spent drawing that read (it read 119999 in 3 of 3
    // runs); the window the chat and web-offerings chains use (e2e/chat-55-39.test.js, web-offerings-55-39.test.js).
    // Was: exactly [2 * MIN] (the known 1 ms flake).
    const next = (await timers(page)).map((x) => x.delay);
    assert.ok(next.length === 1 && next[0] > 2 * MIN - 2000 && next[0] <= 2 * MIN, `the next one 2 minutes after the first came back (${next})`);
    assert.equal((await readSum(page)).wait, WRITING, 'not there yet: still writing');
    await advance(page, 2 * MIN);
    await getsIn(page, 3);
    await shows(page, (d) => document.querySelector(`${d} .sum-text > .md`)?.textContent.includes('Summary of the answers'), 'the new summary');
    s = await readSum(page);
    const fresh2 = (await mock.api('GET', '/summaries?question_id=1', { token })).data;
    assert.equal(fresh2.length, 2);
    assert.deepEqual(s.made, ['Made', 'uppercase', `${await longWhen(page, fresh2[1].response.created_at)} · by ChatGPT`], 'the mock\'s summary: the first assistant of GET /llms');
    assert.deepEqual([s.make, s.wait, s.started, s.error[0], s.status, s.dateline], [['Make a new summary', null, false], '', null, '', ARRIVED, null],
      'the band clears, a polite status reads it out, the focus where it was');
    assert.deepEqual(s.earlier, ['Earlier summaries (1)▸', 'false'], 'the one before it folded (owner\'s question 7)');
    assert.equal((await readItems(page)).summary, SUMMARY, 'the dialog open: no "· ready"');
    assert.deepEqual(await timers(page), [], 'no more checks');
    await advance(page, 10 * MIN);
    await sleep(300);
    assert.equal(gets(page).length, 3, 'none after it came');
    assertNoJsErrors(page);
  });

  test('The Ned (mock), the dialog closed: the item reads "· writing…", checks go on in the background; another question stops them (its item plain), back on the question they go on at once and the item reads "· ready" (read out); opened, it draws from memory and the mark goes', { timeout: TEST_TIMEOUT * 2 }, async (t) => {
    const { page } = await nedPage(fresh, t, { env: { SUMMARY_AFTER_POLLS: '2' } });
    await openSum(page);
    await shows(page, (s) => document.querySelector(`${s} .sum-text > .md`), 'the summary drawn');
    await page.click(MAKE);
    await until(() => posts(page).length === 1, 'the POST');
    await until(async () => (await timers(page)).length === 1, 'the first check waiting');
    await page.press('Escape');
    await gone(page);
    assert.equal((await readItems(page)).summary, `${SUMMARY} · writing…`);
    await advance(page, 2 * MIN);
    await getsIn(page, 2);
    await until(async () => (await timers(page)).length === 1, 'the next check waiting');
    // Question 2: the checks stop.
    await page.click('[data-focus="question-2"]');
    await settled(page);
    await sleep(200);
    let m = await readItems(page);
    assert.equal(m.summary, SUMMARY, 'question 2 has nothing on its way');
    assert.deepEqual(await timers(page), [], 'stopped');
    await advance(page, 10 * MIN);
    await sleep(300);
    assert.equal(gets(page).length, 2, 'no check for question 1 meanwhile');
    // Back on question 1 (its summary awaited for 12 minutes, the last check 10 minutes ago): a check at once.
    await page.click('[data-focus="question-1"]');
    await getsIn(page, 3);
    assert.equal(gets(page)[2][1], '?question_id=1');
    await itemIs(page, 'Summary of AI answers · ready', '· ready');
    m = await readItems(page);
    assert.equal(m.status, 'Summary of AI answers is ready.', 'read out once by the menu\'s status line (the design spec\'s words)');
    assert.deepEqual(await timers(page), []);
    await openSum(page);
    const s = await readSum(page);
    assert.ok(s.md?.text.includes('Summary of the answers'), 'the new summary, from memory');
    assert.deepEqual([s.wait, s.status], ['', ''], 'it came before the dialog was opened: nothing to say');
    assert.equal(gets(page).length, 3, 'opening sends nothing');
    m = await readItems(page);
    assert.deepEqual([m.summary, m.status], [SUMMARY, ''], 'opened: the mark goes');
    assertNoJsErrors(page);
  });

  test('WOLK (stubbed), nothing to suggest and ChatGPT ranking WOLK: the menu with the summary item alone; loading, couldn\'t load + Try again, none yet + "Make a summary"; a failed POST shows the owner\'s words; one check on its way at a time; 30 minutes without it: "Not ready yet." + "Check again" (the wait does not start again), then the summary; with no clipboard the text in a selected box', { timeout: TEST_TIMEOUT * 3 }, async (t) => {
    let calls = null;
    const { page } = await wolkPage(fresh, t, { suggested: [], before: async (ctx) => { await installClock(ctx); calls = await sumRoute(ctx.page); } });
    let m = await readItems(page);
    assert.deepEqual([m.side, m.items], ['block', [...OFFER, SUMMARY]], 'a question is chosen: the menu shows (ChatGPT ranks WOLK: no why item; build 55-41: the offer\'s two first)');
    await openSum(page);
    await callsIn(calls, 1);
    assert.equal(new URL(calls[0].url).search, '?question_id=31');
    let s = await readSum(page);
    assert.deepEqual([s.loading, s.make, s.focus], ['Loading the summary…', null, 'dialog']);
    calls[0].answer({ status: 500, body: { error: 'boom' } });
    await shows(page, (d) => document.querySelector(`${d} .sum-first .error-block`), 'couldn\'t load');
    s = await readSum(page);
    assert.deepEqual([s.firstError, s.make, s.focus], ["Couldn't load the summary", null, 'dialog']);
    await page.click(`${DIALOG} .sum-first button`);
    await callsIn(calls, 2);
    s = await readSum(page);
    assert.deepEqual([s.loading, s.focus], ['Loading the summary…', 'dialog'], 'Try again went with the error: the focus on the dialog');
    calls[1].answer({ status: 200, body: [] });
    await shows(page, (d) => !document.querySelector(`${d} .sum-none`).hidden, 'none yet');
    s = await readSum(page);
    assert.deepEqual([s.none, s.make, s.makeIn, s.made, s.copy], [NONE, ['Make a summary', null, false], 'column', null, null], 'none yet: the primary Make under the line');
    assert.equal(await page.evaluate((sel) => document.querySelector(`${sel} .sum-none-more`).textContent, DIALOG),
      'An AI assistant reads the answers to this question and writes one summary, often with tables. It takes a few minutes; you can close this window and keep working.');
    // A failed POST: the owner's words, Make free again.
    await page.click(MAKE);
    await callsIn(calls, 3);
    await page.evaluate((sel) => document.querySelector(sel).click(), MAKE);
    s = await readSum(page);
    assert.deepEqual([s.make, s.wait, (await readItems(page)).summary], [['Starting…', 'true', false], WRITING, `${SUMMARY} · writing…`], '"Starting…" while its POST is on its way');
    calls[2].answer({ status: 500, body: { error: 'boom' } });
    await shows(page, (d) => document.querySelector(`${d} .sum-error`).textContent !== '', 'the failure');
    s = await readSum(page);
    assert.deepEqual([s.error, s.make, s.wait, s.none], [[FAILED, 'alert'], ['Make a summary', null, false], '', NONE]);
    assert.equal((await readItems(page)).summary, SUMMARY);
    assert.equal(posts(page).length, 1, 'two presses while it was on its way: one POST');
    // Made: the id is remembered, a check every 2 minutes.
    await page.click(MAKE);
    await callsIn(calls, 4);
    calls[3].answer({ status: 201, body: { id: 7 } });
    await until(async () => (await timers(page)).length === 1, 'the first check waiting');
    s = await readSum(page);
    // Fix round B of 55-39 (the design spec's state "Writing: the band + ' · writing…'"): the "none yet" lines step aside
    // while the first summary is written (they contradicted the band); Make stays, aria-disabled. Was: none yet stayed.
    assert.deepEqual([s.error[0], s.wait, s.none, s.make], ['', WRITING, null, ['Make a summary', 'true', false]], 'the failure words go with the new press; none yet steps aside while it is written');
    await advance(page, 2 * MIN);
    await callsIn(calls, 5);
    // One check on its way at a time: the clock moves on, nothing more is sent.
    await advance(page, 5 * MIN);
    await sleep(300);
    assert.equal(calls.length, 5, 'never two on their way');
    calls[4].answer({ status: 200, body: [] });
    let n = 5;
    for (let i = 0; i < 20 && !(await readSum(page)).again; i += 1) {
      await until(async () => (await timers(page)).length === 1 || !!(await readSum(page)).again, 'the next check waiting, or late');
      if ((await readSum(page)).again) break;
      // 2 minutes after the last read answered, less the ms spent drawing it (see the first test; was: exactly [2 * MIN]).
      const next = (await timers(page)).map((x) => x.delay);
      assert.ok(next.length === 1 && next[0] > 2 * MIN - 2000 && next[0] <= 2 * MIN, `every 2 minutes (${next})`);
      await advance(page, 2 * MIN);
      n += 1;
      await callsIn(calls, n);
      calls[n - 1].answer({ status: 200, body: [] });
    }
    await shows(page, (d) => document.querySelector(`${d} button.sum-again`) && !document.querySelector(`${d} button.sum-again`).hidden, 'Not ready yet');
    // 2, then (held 5 minutes) 7, 9, … 31 minutes after the POST: the first check at 30 minutes or later finds nothing.
    assert.equal(n, 5 + 12, `checks until 30 minutes (${n - 3})`);
    s = await readSum(page);
    assert.deepEqual([s.wait, s.again, s.lateNote, s.make, s.none], ['Not ready yet.', ['Check again', null], LATE_NOTE, ['Make a summary', null, false], NONE]);
    assert.equal((await readItems(page)).summary, `${SUMMARY} · not ready yet`, 'no longer "· writing…": "· not ready yet" (the design spec)');
    assert.deepEqual(await timers(page), [], 'no more checks');
    await advance(page, 10 * MIN);
    await sleep(300);
    assert.equal(calls.length, n, 'nothing in the background');
    // Check again: one GET; still absent, still late, nothing waits.
    await page.click(AGAIN);
    await callsIn(calls, n + 1);
    assert.equal((await readSum(page)).again[1], 'true', 'locked while its read is on its way');
    calls[n].answer({ status: 200, body: [] });
    await shows(page, (d) => !document.querySelector(`${d} button.sum-again`).hasAttribute('aria-disabled'), 'Check again free');
    s = await readSum(page);
    assert.deepEqual([s.wait, s.again?.[0]], ['Not ready yet.', 'Check again']);
    assert.deepEqual(await timers(page), [], 'the 30 minutes do not start again');
    await page.click(AGAIN);
    await callsIn(calls, n + 2);
    const created = '2026-11-12T09:00:00.000Z', written = '2026-11-12T09:41:00.000Z';
    calls[n + 1].answer({ status: 200, body: [row(7, 31, created, written, EN_TEXT)] });
    await shows(page, (d) => document.querySelector(`${d} .sum-text > .md`), 'the summary');
    s = await readSum(page);
    assert.deepEqual([s.md.lang, s.md.tables, s.again, s.lateNote, s.make, s.wait, s.status], [null, 1, null, null, ['Make a new summary', null, false], '', ARRIVED]);
    assert.deepEqual(s.made, ['Made', 'uppercase', await longWhen(page, written)]);
    assert.equal((await readItems(page)).summary, SUMMARY, 'the dialog open: no mark');
    assert.ok(!s.body.includes('INTERNAL PROMPT TEXT'), 'the prompt never shown');
    assert.equal(gets(page).every(([, q]) => q === '?question_id=31'), true);
    // No clipboard: the text in a selected read-only box, with the line.
    await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined }));
    await page.click(`${DIALOG} .sum-copy`);
    await shows(page, (d) => document.querySelector(`${d} .copy-fallback`), 'the fallback box');
    const fb = await page.evaluate(async (sel, src) => {
      const { mdPlain } = await import('/admin/texts.js');
      const box = document.querySelector(`${sel} .copy-fallback`);
      return { same: box.value === mdPlain(src), selected: box.selectionStart === 0 && box.selectionEnd === box.value.length, note: document.querySelector(`${sel} #sum-copy-note`)?.textContent };
    }, DIALOG, EN_TEXT);
    assert.deepEqual(fb, { same: true, selected: true, note: "Couldn't copy. The summary is selected below, so you can copy it yourself." });
    assert.equal((await readSum(page)).focus, 'fallback');
    assertNoJsErrors(page);
  });

  test('WOLK (stubbed): leaving the screen stops the checks and coming back goes on; a listed summary with no text is a failure (the owner\'s words, once); a 401 on a check signs out and nothing more is sent', { timeout: TEST_TIMEOUT * 2 }, async (t) => {
    let rows = [];
    let next = { status: 201, body: { id: 9 } };
    let check = null;
    const route = (req) => {
      if (req.method === 'POST') return next;
      return check ? check() : { status: 200, body: rows };
    };
    const { page } = await wolkPage(fresh, t, { suggested: [], before: async (ctx) => { await installClock(ctx); await ctx.page.route(SUM_RE, route); } });
    await openSum(page);
    await shows(page, (d) => !document.querySelector(`${d} .sum-none`).hidden, 'none yet');
    await page.click(MAKE);
    await until(() => posts(page).length === 1, 'the POST');
    await until(async () => (await timers(page)).length === 1, 'the first check waiting');
    await page.press('Escape');
    await gone(page);
    // Leave the screen (the browser's Back to the start screen), the clock moves on: nothing.
    await page.evaluate(() => { history.pushState(null, '', '/admin/'); dispatchEvent(new PopStateEvent('popstate')); });
    await page.waitFor(() => document.querySelector('main h1')?.textContent === 'Your businesses', { message: 'left the screen' });
    assert.deepEqual(await timers(page), [], 'stopped with the screen');
    await advance(page, 10 * MIN);
    await sleep(300);
    assert.equal(gets(page).length, 1, 'no check while away');
    // Back on the analytics page, the same question, under 30 minutes: a check at once (page memory).
    rows = [row(9, 31, '2026-11-12T09:00:00.000Z', '2026-11-12T09:02:00.000Z', ' \n ')];
    await page.evaluate(() => { history.pushState(null, '', '/admin/analytics?place=12&llm=1'); dispatchEvent(new PopStateEvent('popstate')); });
    await settled(page);
    await getsIn(page, 2);
    await itemIs(page, 'Summary of AI answers', 'the mark gone');
    await openSum(page);
    let s = await readSum(page);
    assert.deepEqual([s.error, s.none, s.md, s.make], [[FAILED, 'alert'], NONE, null, ['Make a summary', null, false]], 'listed with no text: nothing to show, the owner\'s words');
    assert.equal(gets(page).length, 2, 'opened from memory');
    await page.press('Escape');
    await gone(page);
    await openSum(page);
    s = await readSum(page);
    assert.equal(s.error[0], '', 'shown once: a dialog opened after it starts clean');
    // Another summary; its check answers 401: signed out, nothing more.
    next = { status: 201, body: { id: 10 } };
    await page.click(MAKE);
    await until(() => posts(page).length === 2, 'the second POST');
    await until(async () => (await timers(page)).length === 1, 'its first check waiting');
    await page.press('Escape');
    await gone(page);
    check = () => ({ status: 401, body: { error: 'unauthorized' } });
    await advance(page, 2 * MIN);
    await page.waitFor(() => /Your session has expired|You are not signed in/.test(document.querySelector('main h1')?.textContent ?? ''), { message: 'signed out' });
    const after = gets(page).length;
    await advance(page, 20 * MIN);
    await sleep(300);
    assert.equal(gets(page).length, after, 'nothing after the sign-out');
    assert.deepEqual(await timers(page), []);
    assertNoJsErrors(page);
  });

  test('phone 375: the item a 44px line in the menu at the top, "· writing…" in it; the dialog a full-screen sheet, Make and Copy text 44px, the summary c:1049 with its table scrolling in its own box, no sideways scroll', { timeout: TEST_TIMEOUT }, async (t) => {
    let calls = null;
    const { page } = await wolkPage(fresh, t, { suggested: [], viewport: PHONE, before: async (ctx) => { await installClock(ctx); calls = await sumRoute(ctx.page); } });
    await openSum(page);
    await callsIn(calls, 1);
    calls[0].answer({ status: 200, body: [{ ...SAMPLE, question_id: 31 }] });
    await shows(page, (d) => document.querySelector(`${d} .sum-text > .md`), 'the summary');
    const g = await page.evaluate((sel) => {
      const d = document.querySelector(sel);
      const r = (e) => e.getBoundingClientRect();
      const table = d.querySelector('.md-table');
      return {
        box: [r(d).left, r(d).top, r(d).width, r(d).height].map(Math.round),
        make: Math.round(r(d.querySelector('button.sum-make')).height), copy: Math.round(r(d.querySelector('.sum-copy.reading-copy-row')).height),
        row: [d.querySelector('button.sum-make'), d.querySelector('.sum-copy.reading-copy-row')].map((e) => Math.round(r(e).top)),
        headCopy: d.querySelector('.sum-copy.reading-copy-head').getClientRects().length,
        dateline: d.querySelector('.sum-dateline').textContent,
        hint: [table.classList.contains('is-cut'), getComputedStyle(table.nextElementSibling).display, table.nextElementSibling.textContent, table.nextElementSibling.getAttribute('aria-hidden')],
        tableScrolls: table.scrollWidth > table.clientWidth,
        wide: d.scrollWidth <= d.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth,
      };
    }, DIALOG);
    assert.deepEqual(g.box, [0, 0, PHONE.width, PHONE.height], 'full screen');
    assert.ok(g.make >= 44 && g.copy >= 44, `44px targets (${g.make}, ${g.copy})`);
    assert.ok(Math.abs(g.row[0] - g.row[1]) <= 2 && g.headCopy === 0, `one row: Make a new summary | Copy text, none in the head (${g.row})`);
    // Build 55-41, step 3: the sample's llm_id 1 (c:1052) is WOLK's ChatGPT: " · by ChatGPT".
    assert.match(g.dateline, /^Made \d{1,2} \w{3} \d{4}, \d{2}:\d{2} \(\w+\) · by ChatGPT$/, 'one column: the dateline "Made …" over the text');
    assert.deepEqual([g.tableScrolls, g.wide], [true, true]);
    assert.deepEqual(g.hint, [true, 'block', 'Scroll sideways →', 'true'], 'the cut table says so under it (the design spec\'s phone)');
    await page.click(MAKE);
    await callsIn(calls, 2);
    calls[1].answer({ status: 201, body: { id: 3 } });
    await page.press('Escape');
    await gone(page);
    await itemIs(page, 'Summary of AI answers · writing…', '· writing…');
    const item = await page.evaluate((sel) => {
      const b = document.querySelector(sel);
      return { h: Math.round(b.getBoundingClientRect().height), side: getComputedStyle(document.querySelector('aside.side')).position, wide: document.documentElement.scrollWidth <= innerWidth };
    }, ITEM);
    assert.deepEqual([item.h >= 44, item.side, item.wide], [true, 'static', true]);
    assertNoJsErrors(page);
  });
});

