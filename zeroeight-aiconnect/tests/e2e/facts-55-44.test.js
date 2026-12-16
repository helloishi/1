// "Facts about your business" (contract 1.7.0: GET/POST/PATCH/DELETE /facts, GET /fact_checkings, PATCH
// /fact_checkings/:id; c:204-216, c:280-283, c:321-323, samples c:354-510; build 55-44, step 2; owner's decisions of 29
// Nov 2026: an item of the Insights menu right after "From your website" opening a side panel, "Correct" / "Wrong"
// under each assistant's answer, the comment field only after "Wrong", no follow-up chat; the judgement calls 55-44 of
// README "Build 55-44"; build 55-49 rebuilt the page — the words of texts.js's PROPOSED 55-49 block, the item first in
// its group (FACTS_PLACE), facts that fold, the form behind "Add a fact" — and its own tests are
// e2e/facts-page-55-49.test.js; here stay the requests, the races, the focus, the checks and each business's own state), on the mock's The Ned (company 2; its
// seed: tests/README "Mock assumptions, contract 1.7.0" — fact 1 "Dogs stay free in every room" judged by both, fact 2
// "Лучшие десерты в округе" with a second round to check (and a superseded first-round Claude row that never got its
// answer), fact 3 "Rooftop bar open all year" whose Claude answer never comes).
// Builds 55-55..55-63 (owner's design; texts.js "nothing is sent until Send"): a first mark is held on the page and
// sent by Send (the owner's box ticked; sendHeld below), a change of a saved mark is still sent at once; the check's
// head stands in place of the overview while it has cards; the facts list is folded into "All your facts" (openAll).
// The scenarios here drive that flow and still pin every request's method, path and body.
// The release gate is the one constant FACTS in ai-connect/texts.js: the first test runs with the mock serving it set
// to false (FACTS_FLAG=off) and the page sends nothing for facts; every other test drives the file as it is and is
// skipped while FACTS is false there.
// The checks (one GET /fact_checkings every 15 s, for at most 5 minutes) run on a page-side clock: a setTimeout of 15 s
// or more is held until __clock.advance moves Date.now past its time (as e2e/web-offerings-55-39.test.js holds its
// 5-minute ones). The mock's FACT_CHECK_AFTER_POLLS=1 moves a round one step per read (a new row, or its answer).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, TEST_TIMEOUT, makeJwt } from './fixture.js';
import { apiCalls, until, waitChart } from './ui.js';
import { FACTS } from '../../ai-connect/texts.js';

const GATED = FACTS ? false : 'FACTS is false in ai-connect/texts.js: "Facts about your business" is not built';
const CARD = 'section.facts-card';
const TOGGLE = `${CARD} button.suggest-toggle`;
const NED = 12;
const MIN = 60 * 1000;
const EVERY = 15 * 1000;
const WIDE = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844, mobile: true };
const PROMPT = 'Что тебе известно о моем факте? Что ты будешь говорить клиентам и отвечать на запросы?';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// No seed; a round moves one step per read, its rows and answers stamped at the write's time (the clock plan's times
// with no delay: an edit made seconds later is later than every row of the round before, as on the backend).
const STEPS = { FACTS: 'empty', FACT_CHECK_AFTER_POLLS: '1', FACT_CHECK_START_MS: '0', FACT_CHECK_MS: '0' };

const CLOCK = `(() => {
  const realNow = Date.now.bind(Date), realSet = window.setTimeout.bind(window), realClear = window.clearTimeout.bind(window);
  let offset = 0, next = -1;
  const slow = new Map();
  Date.now = () => realNow() + offset;
  window.setTimeout = (fn, ms = 0, ...args) => {
    if (typeof fn !== 'function' || !(ms >= ${EVERY})) return realSet(fn, ms, ...args);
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
const slowPending = (page) => page.evaluate((n) => window.__clock.pending().filter((x) => x.delay === n).length, 60 * 1000);
const checksPending = (page) => page.evaluate((n) => window.__clock.pending().filter((x) => x.delay === n).length, EVERY);

// The page's requests for facts: GETs as their path and query, writes with their JSON bodies.
const factGets = (page) => apiCalls(page, 'GET', /^\/fact/).map((r) => new URL(r.url).pathname.replace('/api/v2', '') + new URL(r.url).search);
const checkingReads = (page) => factGets(page).filter((p) => p.startsWith('/fact_checkings')).length;
const factWrites = (page) => page.requests.filter((r) => r.url.includes('/api/v2/fact') && r.method !== 'GET')
  .map((r) => [r.method, new URL(r.url).pathname.replace('/api/v2', ''), r.postData ? JSON.parse(r.postData) : null]);

// One 15-second check: the clock moved on, the read answered and drawn.
async function tick(page) {
  const before = checkingReads(page);
  await advance(page, EVERY);
  await until(() => checkingReads(page) === before + 1, `check ${before + 1}`);
  await page.waitFor(() => !document.querySelector('section.facts-card .facts-check[aria-disabled="true"]'), { message: 'the read answered' });
  await sleep(150);
}

// The block as drawn: the item (status shown, what readers hear, expanded), the panel's parts shown (screen-reader
// words left out), every fact with its assistants, and the focus (a control by its data-fk).
const read = (page) => page.evaluate((c) => {
  const sec = document.querySelector(c);
  if (!sec) return null;
  const shown = (e) => !!e && e.isConnected && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
  const seen = (e) => { if (!shown(e)) return null; const x = e.cloneNode(true); x.querySelectorAll('.sr-only').forEach((n) => n.remove()); return x.textContent.replace(/\s+/g, ' ').trim(); };
  const count = sec.querySelector('.suggest-count');
  const ae = document.activeElement;
  return {
    mark: count.hidden ? null : sec.querySelector('.suggest-count-n').textContent,
    said: count.hidden ? null : [...count.childNodes].filter((n) => n.getAttribute('aria-hidden') !== 'true').map((n) => n.textContent).join(''),
    expanded: sec.querySelector('button.suggest-toggle').getAttribute('aria-expanded'),
    open: shown(sec.querySelector('.suggest-body')),
    intro: seen(sec.querySelector('.facts-intro .facts-lead')),
    now: seen(sec.querySelector('.facts-now')),
    // 55-61: the check's head (in place of the overview while the check has cards).
    check: seen(sec.querySelector('.facts-check-title')),
    coming: seen(sec.querySelector('.facts-check-coming')),
    form: shown(sec.querySelector('form.facts-add')),
    status: sec.querySelector('.facts-status')?.isConnected ? sec.querySelector('.facts-status').textContent : null,
    addError: seen(sec.querySelector('#facts-card-add-error')),
    // With no fact: the form's own heading.
    empty: seen(sec.querySelector('.facts-add-title')),
    looked: seen(sec.querySelector('.facts-looked')),
    foot: seen(sec.querySelector('.facts-foot .facts-still')),
    error: seen(sec.querySelector('.error-block p')),
    facts: [...sec.querySelectorAll('li.facts-item')].map((li) => ({
      id: Number(li.dataset.fact),
      title: li.querySelector('.facts-fact-name')?.textContent ?? null,
      lang: li.querySelector('.facts-fact-name')?.getAttribute('lang') ?? null,
      status: seen(li.querySelector('.facts-fact-status'))?.replace(/^· /, '') ?? null,
      opened: shown(li.querySelector('.facts-fact-body')),
      notice: seen(li.querySelector('.facts-notice')),
      details: li.querySelector('.facts-fact-details')?.textContent ?? null,
      // The prompt, folded or not.
      asked: li.querySelector('.facts-asked-quote')?.textContent ?? null,
      askedLang: li.querySelector('.facts-asked-quote')?.getAttribute('lang') ?? null,
      editing: !!li.querySelector('form.facts-edit'),
      confirm: seen(li.querySelector('.facts-confirm')),
      answers: [...li.querySelectorAll('li.facts-answer')].map((a) => ({
        who: seen(a.querySelector('.facts-who')),
        check: a.dataset.check ? Number(a.dataset.check) : null,
        lang: a.querySelector('.facts-text .md')?.getAttribute('lang') ?? null,
        buttons: [...a.querySelectorAll('.facts-verdict button')].filter(shown).map((b) => b.textContent),
        marked: seen(a.querySelector('.facts-marked')),
        // 55-55: a first mark held until Send ("✓ Right. Not sent yet. Change").
        held: seen(a.querySelector('.facts-held')),
        quote: seen(a.querySelector('.facts-comment-quote')),
        comment: !!a.querySelector('form.facts-comment'),
        error: seen(a.querySelector('.facts-error')),
      })),
    })),
    focus: !ae || ae === document.body ? 'body' : ae.dataset?.fk ?? (ae.matches('.suggest-toggle') ? 'toggle' : ae.id || ae.tagName),
  };
}, CARD);
const fact = (s, title) => s.facts.find((f) => f.title === title);
const answer = (s, title, who) => fact(s, title)?.answers.find((a) => a.who?.startsWith(who));
// The shown items of the menu, each as its name and its status (readers' words left out).
const menu = (page) => page.evaluate(() => [...document.querySelectorAll('aside.side button.suggest-toggle, aside.side button.side-item')]
  .filter((b) => b.getClientRects().length > 0 && getComputedStyle(b).visibility !== 'hidden')
  .map((b) => { const x = b.cloneNode(true); x.querySelectorAll('.sr-only').forEach((n) => n.remove()); return x.textContent.replace(/\s+/g, ' ').trim(); }));
const sideSaid = (page) => page.evaluate(() => document.querySelector('aside.side > p[role="status"]').textContent);
const shows = (page, fn, message, ...args) => page.waitFor(fn, { message }, CARD, ...args);
const markIs = (page, m) => shows(page, (c, w) => {
  const sec = document.querySelector(c);
  const n = sec?.querySelector('.suggest-count');
  return !!sec && (w === null ? n.hidden : !n.hidden && sec.querySelector('.suggest-count-n').textContent === w);
}, `the item "· ${m}"`, m);
const openPanel = async (page) => {
  await page.click(TOGGLE);
  await shows(page, (c) => document.querySelector(c).querySelector('button.suggest-toggle').getAttribute('aria-expanded') === 'true', 'the panel open');
};
// 55-63 (owner, staging 6 Dec 2026): the 55-49 list of facts (edit, delete, the answers with their marks) is folded into
// "All your facts" (a <details>, closed at first) under the check; opened with the mouse, only when it is not open.
const openAll = async (page) => {
  if (await page.evaluate((c) => document.querySelector(`${c} details.facts-all`).open, CARD)) return;
  await page.click(`${CARD} details.facts-all > summary`);
  await shows(page, (c) => document.querySelector(`${c} details.facts-all`).open, '"All your facts" open');
};
// 55-49: a fact folds and the form stands behind "Add a fact" once there are facts; both opened with the mouse (only
// when they are not open).
const openFact = async (page, id) => {
  await openAll(page);
  if (await page.evaluate((c, i) => document.querySelector(`${c} [data-fk="fact-${i}"]`).getAttribute('aria-expanded'), CARD, id) === 'true') return;
  // The panel settles after "All your facts" opens (its answers are clamped after they are drawn): the head is clicked
  // once it stands still, so the press lands on it.
  await shows(page, (c, i) => {
    const b = document.querySelector(`${c} [data-fk="fact-${i}"]`);
    b.scrollIntoView({ block: 'center' });
    const y = Math.round(b.getBoundingClientRect().top);
    const same = window.__headY === y;
    window.__headY = y;
    return same;
  }, `fact ${id} still`, id);
  await page.click(`${CARD} [data-fk="fact-${id}"]`);
  await shows(page, (c, i) => document.querySelector(`${c} [data-fk="fact-${i}"]`).getAttribute('aria-expanded') === 'true'
    && document.querySelector(`${c} li.facts-item[data-fact="${i}"] .facts-fact-body`).getClientRects().length > 0, `fact ${id} open`, id);
};
// 55-55..55-61 (owner's design; texts.js: "nothing is sent until Send; a mark waits, "Change" takes it back"): a FIRST
// mark on an answer — "AI says it right", or "AI got it wrong" with its note — is held on the page ("✓ Right. Not sent
// yet. · Change", data-fk l-undo-<id>) and sends nothing; Send in the panel beside the cards, pressed with the owner's
// box ticked, sends one PATCH /fact_checkings/:id per held mark. A change of a SAVED mark is still sent at once.
// sendHeld ticks the box (when it is not ticked) and presses Send, then waits for its `n` writes and their end.
const sendHeld = async (page, n = 1) => {
  const before = factWrites(page).length;
  if (!(await page.evaluate(() => document.getElementById('facts-card-vouch').checked))) await page.click(`${CARD} label[for="facts-card-vouch"]`);
  await shows(page, (c) => document.querySelector(`${c} [data-fk="wk-send"]`).getAttribute('aria-disabled') !== 'true', 'Send ready');
  await page.click(`${CARD} [data-fk="wk-send"]`);
  await until(() => factWrites(page).length === before + n, `${n} sent by Send`);
  await shows(page, (c) => !/^Sending/.test(document.querySelector(`${c} [data-fk="wk-send"]`).textContent), 'Send over');
  await sleep(150);
};
const openForm = async (page) => {
  if (await page.evaluate((c) => document.querySelector(`${c} form.facts-add`)?.getClientRects().length > 0, CARD)) return;
  await page.click(`${CARD} .facts-add-open`);
};
// A control of the panel by its data-fk, clicked with the mouse.
const press = (page, fk) => page.click(`${CARD} [data-fk="${fk}"]`);
const fkOf = (s, title, who, kind) => `${kind}-${answer(s, title, who).check}`;
const storage = (page) => page.evaluate(() => [localStorage.length, sessionStorage.length]);
// Every request the page made went to /api/v2/* or /admin/* of the mock (hard rule).
const outside = (page, base) => page.requests.map((r) => r.url).filter((u) => !u.startsWith(`${base}/api/v2/`) && !u.startsWith(`${base}/admin/`) && !u.startsWith('data:'));

// The Ned's analytics page (company 2).
async function nedPage(fresh, t, { env = {}, viewport = WIDE, clock = true } = {}) {
  const ctx = await fresh(t, { env, viewport });
  if (clock) await installClock(ctx.page);
  await ctx.login(makeJwt(2));
  await waitChart(ctx.page);
  return ctx;
}
// The item in the menu, shown (review of step 2: its row is held unseen, .is-held, until GET /facts answers).
const cardIn = (page) => page.waitFor((c) => !!document.querySelector(`${c}:not(.is-held)`), { message: 'the facts item' }, CARD);

e2eSuite('Facts about your business (contract 1.7.0, build 55-44)', (fresh) => {
  test('release gate: with FACTS false (the mock serves texts.js with it set to false: FACTS_FLAG=off) the page sends nothing for facts, draws no item and holds no 15-second check, even five minutes later', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await nedPage(fresh, t, { env: { FACTS_FLAG: 'off' } });
    await sleep(500);
    assert.equal(await page.evaluate((c) => !!document.querySelector(c) || !!document.querySelector('.facts-card-slot'), CARD), false);
    assert.equal(await checksPending(page), 0);
    await advance(page, 5 * MIN);
    await sleep(300);
    assert.deepEqual(factGets(page), []);
    assert.deepEqual(factWrites(page), []);
    assert.ok(!(await menu(page)).some((m) => m.startsWith('Facts about your business')));
    assertNoJsErrors(page);
  });

  test('a backend without 1.7.0 (FACTS=404): the item is never drawn and nothing is said; the two lists are asked once with the page and never again', { skip: GATED, timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await nedPage(fresh, t, { env: { FACTS: '404' } });
    await until(() => factGets(page).length === 2, 'the two GETs');
    await sleep(500);
    assert.deepEqual(factGets(page).sort(), ['/fact_checkings', '/facts']);
    assert.equal(await page.evaluate((c) => document.querySelector(c), CARD), null);
    assert.equal(await page.evaluate(() => document.querySelector('.facts-card-slot').childNodes.length), 0);
    assert.equal(await sideSaid(page), '');
    assert.ok(!(await menu(page)).some((m) => m.startsWith('Facts')));
    assert.equal(await checksPending(page), 0);
    await advance(page, 6 * MIN);
    await sleep(300);
    assert.equal(factGets(page).length, 2, 'never asked again');
    assertNoJsErrors(page);
  });

  test('the seed at 1440 × 900 (55-49): "Facts about your business · 3 to check" first in "Your business" (one GET /facts and one GET /fact_checkings, no query); the workspace from the menu to the window\'s right edge with the overview and the facts newest first, each folded but the newest with something to check — titles and details as written with their lang, the prompt quoted in Russian, each assistant\'s answer (the Russian one lang="ru" under an English title, said to be in Russian), the question over Correct / Wrong, the marks given ("wrong" with its note), the superseded first-round row left out, Claude waiting; Esc closes and gives the focus back; nothing stored, nothing outside', { skip: GATED, timeout: TEST_TIMEOUT }, async (t) => {
    // ANSWERS_RU=1: the answers in Russian, as the mock gave them before the backend asked for English (owner, 1 Dec
    // 2026), for the page's own handling of a Russian answer (lang="ru", "This answer is in Russian").
    const { page, mock } = await nedPage(fresh, t, { env: { ANSWERS_RU: '1' } });
    await cardIn(page);
    await markIs(page, '3 to check');
    let s = await read(page);
    assert.deepEqual([s.mark, s.said, s.expanded, s.open], ['3 to check', ', 3 answers to check', 'false', false], 'closed until pressed; the work first, though Claude is awaited');
    assert.deepEqual(factGets(page).sort(), ['/fact_checkings', '/facts'], 'one of each, without params');
    const items = await menu(page);
    // The status after a dot drawn by CSS (as "From your website6" reads in its own test).
    assert.equal(items[0], 'Facts about your business3 to check');
    const groups = await page.evaluate(() => [...document.querySelectorAll('aside.side .side-group-business > *')].map((e) => e.className));
    assert.deepEqual(groups, ['side-group-title', 'facts-card-slot', 'suggest-card-slot', 'web-card-slot']);
    assert.equal(await page.evaluate((c) => document.querySelector(c).querySelector('.suggest-card-head').tagName, CARD), 'H4');
    await openPanel(page);
    s = await read(page);
    // 55-61 (owner's design v4): while the check has cards its head says what to do now, in place of the overview of
    // 55-49 ("3 answers to check"): the seed's three answers to check and The Ned's seven website lines.
    assert.deepEqual([s.check, s.now, s.form, s.intro], ['This check: 10 small checks', null, false, null], 'the check\'s head; the form and the introduction folded');
    const box = await page.evaluate((c) => { const r = document.querySelector(`${c} .suggest-body`).getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), innerWidth]; }, CARD);
    assert.deepEqual(box, [200, 1440, 1440], 'the workspace: from the 200px menu to the window\'s right edge');
    // 55-63: the facts are in "All your facts", closed at first.
    assert.equal(await page.evaluate((c) => document.querySelector(`${c} details.facts-all`).open, CARD), false, '"All your facts" closed at first');
    await openAll(page);
    s = await read(page);
    assert.deepEqual(s.facts.map((f) => [f.title, f.status, f.opened]), [
      ['Rooftop bar open all year', '1 to check', true], ['Лучшие десерты в округе', '2 to check', false], ['Dogs stay free in every room', 'marked: 1 right, 1 wrong', false],
    ], 'newest first; the newest with something to check is open');
    await openFact(page, 2);
    await openFact(page, 1);
    s = await read(page);
    const roof = fact(s, 'Rooftop bar open all year');
    assert.deepEqual([roof.lang, roof.details, roof.asked, roof.askedLang], [null, 'Heated terrace and blankets from November to March.', PROMPT, 'ru']);
    assert.deepEqual(roof.answers.map((a) => [a.who, a.lang, a.buttons]), [['ChatGPT', 'ru', ['AI says it right', 'AI got it wrong']], ['Claude · waiting for the answer', null, []]]);
    const sweets = fact(s, 'Лучшие десерты в округе');
    assert.deepEqual([sweets.lang, sweets.details], ['ru', null]);
    assert.deepEqual(sweets.answers.map((a) => [a.who, a.lang, a.buttons, a.marked]), [['ChatGPT', 'ru', ['AI says it right', 'AI got it wrong'], null], ['Claude', 'ru', ['AI says it right', 'AI got it wrong'], null]], 'the second round; its first-round Claude row is not shown');
    const dogs = fact(s, 'Dogs stay free in every room');
    assert.deepEqual(dogs.answers.map((a) => [a.who, a.marked, a.quote, a.buttons]), [
      ['ChatGPT', 'Marked: AI says it right · Change', null, ['Change']],
      ['Claude', 'Marked: AI got it wrong · Change', 'Dogs are welcome, but there is a £30 fee per night.', ['Change']],
    ]);
    // Readers: the buttons name the assistant, in a group named by the question over them.
    const names = await page.evaluate((c) => [...document.querySelectorAll(`${c} li.facts-item[data-fact="3"] .facts-verdict button`)].map((b) => b.getAttribute('aria-label')), CARD);
    assert.deepEqual(names, ["AI says it right: ChatGPT's answer", "AI got it wrong: ChatGPT's answer"]);
    const group = await page.evaluate((c) => { const g = document.querySelector(`${c} li.facts-item[data-fact="3"] .facts-match`); return [g.getAttribute('role'), document.getElementById(g.getAttribute('aria-labelledby')).textContent]; }, CARD);
    assert.deepEqual(group, ['group', "Is ChatGPT's answer right about your fact?"]);
    assert.equal(await page.evaluate((c) => document.querySelector(`${c} li.facts-item[data-fact="3"] .facts-in-russian`).textContent, CARD), 'This answer is in Russian. You can use a translator, or leave it for later.');
    // No follow-up chat on these answers (owner's decision 4).
    assert.equal(await page.evaluate((c) => document.querySelectorAll(`${c} .chat-form, ${c} textarea.chat-field`).length, CARD), 0);
    // The form.
    await openForm(page);
    const form = await page.evaluate((c) => [...document.querySelectorAll(`${c} form.facts-add label`)].map((l) => [l.textContent, document.getElementById(l.htmlFor)?.placeholder ?? null])
      .concat([[document.querySelector(`${c} .facts-add-button`).textContent, null]]), CARD);
    assert.deepEqual(form, [['Your fact', 'e.g. We are open until midnight on Fridays'], ['More details (optional)', ''], ['Add and ask AI', null]]);
    // Esc closes the panel beside the menu; the focus goes back to the item.
    await page.evaluate((c) => document.querySelector(c).focus(), TOGGLE);
    await page.press('Escape');
    s = await read(page);
    assert.deepEqual([s.open, s.expanded, s.focus], [false, 'false', 'toggle']);
    // Close ✕ in the panel's head does the same.
    await openPanel(page);
    await page.click(`${CARD} .suggest-close`);
    s = await read(page);
    assert.deepEqual([s.open, s.focus], [false, 'toggle']);
    assert.deepEqual(await storage(page), [0, 0], 'nothing in localStorage or sessionStorage');
    assert.deepEqual(outside(page, mock.base), [], 'only /api/v2/* and /admin/*');
    assertNoJsErrors(page);
  });

  test('one panel at a time: opening the facts closes "From your website" and the suggestions card, and the other way round', { skip: GATED, timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await nedPage(fresh, t);
    await cardIn(page);
    await page.click('section.web-card button.suggest-toggle');
    await openPanel(page);
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('aside.side .side-block.is-open')].map((e) => e.className.split(' ')[0])), ['facts-card']);
    await page.click('section.suggest-card button.suggest-toggle');
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('aside.side .side-block.is-open')].map((e) => e.className.split(' ')[0])), ['suggest-card']);
    assertNoJsErrors(page);
  });

  test('the checks: one GET /fact_checkings every 15 s while Claude\'s answer is awaited, none on hover, focus or opening; after 5 minutes one a minute (55-47, backend\'s answer 126), none in a hidden tab — "Some answers have not come. · Look for new answers"; a press reads once, says when it brought nothing and opens the window again (the focus to what it said); Claude\'s row, two hours old, reads "waiting for the answer" (55-49)', { skip: GATED, timeout: TEST_TIMEOUT * 2 }, async (t) => {
    const { page } = await nedPage(fresh, t);
    await cardIn(page);
    assert.equal(checkingReads(page), 1);
    const box = await page.evaluate((c) => { const r = document.querySelector(c).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, TOGGLE);
    await page.hoverAt(box.x, box.y);
    await page.evaluate((c) => document.querySelector(c).focus(), TOGGLE);
    await openPanel(page);
    await sleep(300);
    assert.equal(checkingReads(page), 1, 'nothing on hover, focus or opening');
    assert.equal(await checksPending(page), 1, 'one check waiting');
    await tick(page);
    await tick(page);
    assert.equal(checkingReads(page), 3);
    assert.equal((await read(page)).mark, '3 to check');
    // The window's end: the check due after it reads once more, then one a minute.
    await advance(page, 5 * MIN);
    await until(() => checkingReads(page) === 4, 'the check due at the end');
    await markIs(page, '3 to check');
    await sleep(200);
    assert.equal(await checksPending(page), 0, 'no 15-second check');
    assert.equal(await slowPending(page), 1, 'one a minute');
    await advance(page, MIN);
    await until(() => checkingReads(page) === 5, 'a minute later');
    await sleep(200);
    // A hidden tab: no request; shown again, the next minute's check reads.
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => window.__hidden === true }); window.__hidden = true; });
    await advance(page, MIN);
    await sleep(300);
    assert.equal(checkingReads(page), 5, 'none while hidden');
    await page.evaluate(() => { window.__hidden = false; });
    await advance(page, MIN);
    await until(() => checkingReads(page) === 6, 'read by the timer once shown');
    await sleep(200);
    let s = await read(page);
    assert.equal(answer(s, 'Rooftop bar open all year', 'Claude').who, 'Claude · waiting for the answer');
    assert.deepEqual([s.foot, s.looked], ['Some answers have not come. · Look for new answers', null]);
    assert.equal(s.said, ', 3 answers to check');
    await page.click(`${CARD} .facts-check`);
    await until(() => checkingReads(page) === 7, 'one read per press');
    await shows(page, (c) => document.querySelector(`${c} .facts-looked`), 'it brought nothing');
    s = await read(page);
    assert.deepEqual([s.foot, s.looked, s.status], [null, 'No new answers yet.', ''], 'said where the button was');
    assert.equal(await page.evaluate((c) => document.activeElement === document.querySelector(`${c} .facts-looked`), CARD), true, 'and the focus there');
    assert.equal(answer(s, 'Rooftop bar open all year', 'Claude').who, 'Claude · waiting for the answer');
    assert.equal(await checksPending(page), 1, 'the window open again');
    assertNoJsErrors(page);
  });

  test('no fact yet (FACTS=empty): the item "start here", the form open; a blank field says "Write a fact first." and sends nothing; a 422 shows the server\'s words under the field; an added fact (POST nested) waits for both assistants, the checks bring the rows and answers one by one (said once each: "Facts: 1 new answer to check."), then stop', { skip: GATED, timeout: TEST_TIMEOUT * 2 }, async (t) => {
    // ANSWERS_RU=1 (as above): a Latin-script fact answered in Russian by ChatGPT, so the lang comes from the answer.
    const { page } = await nedPage(fresh, t, { env: { ...STEPS, ANSWERS_RU: '1' } });
    await cardIn(page);
    let s = await read(page);
    assert.deepEqual([s.mark, s.said], ['start here', ', start here']);
    assert.equal((await menu(page))[0], 'Facts about your businessstart here');
    await openPanel(page);
    s = await read(page);
    // 55-56 (owner): the introduction's first line is texts.js's factsLead.
    assert.deepEqual([s.empty, s.intro, s.now], ['Add your first fact', 'Ten small checks at a time: is what AI and your website say about you right?', null]);
    const hints = () => page.evaluate(() => document.getElementById('facts-card-add-title').getAttribute('aria-describedby'));
    assert.equal(await hints(), 'facts-card-add-hint facts-card-add-example');
    await page.click(`${CARD} .facts-add-button`);
    s = await read(page);
    assert.deepEqual([s.addError, s.focus], ['Write a fact first.', 'facts-card-add-title']);
    assert.equal(await hints(), 'facts-card-add-error facts-card-add-hint facts-card-add-example', 'the error joins the hints');
    assert.equal(await page.evaluate(() => document.getElementById('facts-card-add-title').getAttribute('aria-invalid')), 'true');
    assert.deepEqual(factWrites(page), []);
    await page.type('#facts-card-add-title', 'Name already taken');
    s = await read(page);
    assert.equal(s.addError, null, 'a keystroke clears it');
    assert.equal(await hints(), 'facts-card-add-hint facts-card-add-example', 'the hints stay');
    await page.click(`${CARD} .facts-add-button`);
    await shows(page, (c) => document.querySelector(`${c} #facts-card-add-error`).textContent !== '', 'the 422');
    assert.equal((await read(page)).addError, 'Title has already been taken');
    await page.evaluate(() => { document.getElementById('facts-card-add-title').value = ''; });
    await page.type('#facts-card-add-title', 'Open until midnight on Fridays');
    await page.type('#facts-card-add-details', 'Kitchen closes at 23:00.');
    await page.click(`${CARD} .facts-add-button`);
    await shows(page, (c) => document.querySelector(`${c} li.facts-item`), 'the fact');
    assert.deepEqual(factWrites(page).slice(-1), [['POST', '/facts', { fact: { title: 'Open until midnight on Fridays', description: 'Kitchen closes at 23:00.', place_id: NED } }]]);
    s = await read(page);
    assert.equal(s.status, 'Added “Open until midnight on Fridays”. Each AI assistant will be asked automatically.');
    // 55-60/55-61: The Ned's website lines make a check even before any answer, so its head stands in place of the
    // overview ("Waiting for answers" in 55-49) and says that both assistants' answers are still coming.
    assert.deepEqual([s.form, s.intro, s.now, s.check, s.coming], [false, null, null, 'This check: 8 small checks', '2 AI answers are still coming. They will be in your next check.'], 'the form and the introduction fold');
    assert.equal(await page.evaluate((c) => document.activeElement === document.querySelector(`${c} .facts-add-open`), CARD), true, 'the focus on "Add a fact"');
    const f = s.facts[0];
    assert.deepEqual([f.title, f.details, f.asked, f.opened, f.status], ['Open until midnight on Fridays', 'Kitchen closes at 23:00.', null, true, 'waiting for answers']);
    assert.deepEqual(f.answers.map((a) => a.who), ['ChatGPT · waiting for the answer', 'Claude · waiting for the answer']);
    assert.deepEqual([s.mark, s.said], ['waiting', ', waiting for answers']);
    await tick(page); // ChatGPT's row
    assert.deepEqual((await read(page)).facts[0].answers.map((a) => a.who), ['ChatGPT · waiting for the answer', 'Claude · waiting for the answer']);
    await tick(page); // its answer
    s = await read(page);
    assert.deepEqual(s.facts[0].answers.map((a) => [a.who, a.buttons]), [['ChatGPT', ['AI says it right', 'AI got it wrong']], ['Claude · waiting for the answer', []]]);
    assert.equal(s.facts[0].asked, PROMPT);
    assert.equal(s.status, '', 'the line of the add is over');
    assert.equal(await sideSaid(page), 'Facts: 1 new answer to check.');
    await tick(page); // Claude's row
    await tick(page); // its answer
    s = await read(page);
    // A Latin-script fact: ChatGPT answers in Russian (lang="ru"), Claude in English (no lang).
    assert.deepEqual(s.facts[0].answers.map((a) => [a.who, a.lang, a.buttons]), [['ChatGPT', 'ru', ['AI says it right', 'AI got it wrong']], ['Claude', null, ['AI says it right', 'AI got it wrong']]]);
    assert.equal(s.mark, '2 to check');
    assert.equal(await checksPending(page), 0, 'nothing awaited: the checks stop');
    assert.equal(s.foot, null);
    await openForm(page);
    assert.deepEqual(await page.evaluate(() => [document.getElementById('facts-card-add-title').value, document.getElementById('facts-card-add-details').value]), ['', ''], 'the text sent left the form');
    assertNoJsErrors(page);
  });

  test('verdicts and edits on a fresh fact (55-55..55-61: a first mark is held — Change takes it back unsent — and Send, the box ticked, sends it): Correct is sent by Send as PATCH {status: "approved"}; Wrong opens the comment field (Cancel closes it), its button holds the mark and Send sends {status: "rejected", comment}; a change of a saved mark is sent at once; an empty comment is left out and no old comment is quoted; Change shows the buttons again; Save with nothing changed sends nothing; an edit sends PATCH {fact: {...}} nested and its re-check replaces the old answers (no stale verdict); Delete asks in place (Esc keeps it) and sends DELETE', { skip: GATED, timeout: TEST_TIMEOUT * 3 }, async (t) => {
    const { page } = await nedPage(fresh, t, { env: STEPS });
    await cardIn(page);
    await openPanel(page);
    const T1 = 'Open until midnight on Fridays';
    await page.type('#facts-card-add-title', T1);
    await page.type('#facts-card-add-details', 'Kitchen closes at 23:00.');
    await page.click(`${CARD} .facts-add-button`);
    await shows(page, (c) => document.querySelector(`${c} li.facts-item`), 'the fact');
    for (let i = 0; i < 4; i++) await tick(page);
    let s = await read(page);
    const id = s.facts[0].id;
    const gpt = answer(s, T1, 'ChatGPT').check;
    const claude = answer(s, T1, 'Claude').check;
    const writes = () => factWrites(page).filter(([m]) => m !== 'POST');
    await openFact(page, id);
    // 55-55..55-61: a first "AI says it right" is held, nothing sent; its Change (l-undo) takes it back, still unsent.
    await press(page, `correct-${gpt}`);
    s = await read(page);
    assert.deepEqual(writes(), [], 'a first mark sends nothing');
    assert.deepEqual([answer(s, T1, 'ChatGPT').held, answer(s, T1, 'ChatGPT').buttons, answer(s, T1, 'ChatGPT').marked, s.focus],
      ['✓ Right. Not sent yet. Change', ['Change'], null, `l-undo-${gpt}`]);
    await press(page, `l-undo-${gpt}`);
    s = await read(page);
    assert.deepEqual([answer(s, T1, 'ChatGPT').held, answer(s, T1, 'ChatGPT').buttons, s.focus, s.status],
      [null, ['AI says it right', 'AI got it wrong'], `correct-${gpt}`, 'Mark taken back. Nothing was sent.']);
    assert.deepEqual(writes(), [], 'taken back before Send: nothing sent');
    await press(page, `correct-${gpt}`);
    // Send (the box ticked): exactly one PATCH, the flat body.
    await sendHeld(page, 1);
    s = await read(page);
    assert.deepEqual(writes(), [['PATCH', `/fact_checkings/${gpt}`, { status: 'approved' }]]);
    // After Send the focus goes to the check's next card (Claude's "Read all"), the line says what was sent.
    assert.deepEqual([answer(s, T1, 'ChatGPT').marked, answer(s, T1, 'ChatGPT').held, s.focus, s.mark, s.status],
      ['Marked: AI says it right · Change', null, `wk-read-a${claude}`, '1 to check', 'Sent. Thank you! 1 answer.']);
    // Wrong: the field first; Cancel closes it.
    await press(page, `wrong-${claude}`);
    s = await read(page);
    assert.deepEqual([answer(s, T1, 'Claude').comment, s.focus], [true, `comment-${claude}`]);
    assert.equal(await page.evaluate((c, k) => document.querySelector(`${c} label[for="facts-card-comment-${k}"]`).textContent, CARD, claude), "What is wrong? (optional)");
    assert.equal(await page.evaluate((k) => document.getElementById(`facts-card-comment-hint-${k}`).textContent, claude), 'Saved with this answer. Not sent to the AI assistant.');
    assert.equal(writes().length, 1, 'nothing sent by Wrong');
    await press(page, `cancel-${claude}`);
    s = await read(page);
    assert.deepEqual([answer(s, T1, 'Claude').comment, answer(s, T1, 'Claude').buttons, s.focus], [false, ['AI says it right', 'AI got it wrong'], `wrong-${claude}`]);
    await press(page, `wrong-${claude}`);
    await page.type(`#facts-card-comment-${claude}`, '  They close at 22:00.  ');
    await press(page, `send-${claude}`);
    // The field's button holds the mark with its note (55-55); Send sends it.
    s = await read(page);
    assert.deepEqual([answer(s, T1, 'Claude').held, answer(s, T1, 'Claude').comment, s.focus], ['✗ Wrong. Not sent yet. Change', false, `l-undo-${claude}`]);
    assert.equal(writes().length, 1, 'nothing sent before Send');
    await sendHeld(page, 1);
    s = await read(page);
    assert.deepEqual(writes().slice(-1), [['PATCH', `/fact_checkings/${claude}`, { status: 'rejected', comment: 'They close at 22:00.' }]]);
    assert.equal(writes().length, 2);
    assert.deepEqual([answer(s, T1, 'Claude').marked, answer(s, T1, 'Claude').quote], ['Marked: AI got it wrong · Change', 'They close at 22:00.']);
    assert.deepEqual([s.mark, s.said], ['done', ', done for now']);
    // Change → Wrong: the note is there to be changed (55-49); sent with the field emptied: no comment sent, and the old
    // one stays quoted, as the hint says (review of 55-49; was: not quoted until a reload).
    await press(page, `change-${claude}`);
    s = await read(page);
    assert.deepEqual([answer(s, T1, 'Claude').buttons, s.focus], [['AI says it right', 'AI got it wrong', 'Cancel'], `correct-${claude}`]);
    await press(page, `wrong-${claude}`);
    assert.deepEqual(await page.evaluate((k) => [document.getElementById(`facts-card-comment-${k}`).value, document.getElementById(`facts-card-comment-hint-${k}`).textContent], claude),
      ['They close at 22:00.', "Saved with this answer. Not sent to the AI assistant. You can replace this note. It can't be removed here."]);
    await page.evaluate((k) => { document.getElementById(`facts-card-comment-${k}`).value = ''; }, claude);
    await press(page, `send-${claude}`);
    await shows(page, (c, k) => document.querySelector(`${c} [data-fk="change-${k}"]`), 'Change', claude);
    s = await read(page);
    assert.deepEqual(writes().slice(-1), [['PATCH', `/fact_checkings/${claude}`, { status: 'rejected' }]]);
    assert.deepEqual([answer(s, T1, 'Claude').marked, answer(s, T1, 'Claude').quote], ['Marked: AI got it wrong · Change', 'They close at 22:00.'], 'the server keeps it (answer 129): so does the page');
    // Change → Correct after a "wrong" with a comment: the comment is not quoted under "correct".
    await press(page, `change-${claude}`);
    await press(page, `correct-${claude}`);
    await shows(page, (c, k) => document.querySelector(`${c} [data-fk="change-${k}"]`), 'Change', claude);
    s = await read(page);
    assert.deepEqual(writes().slice(-1), [['PATCH', `/fact_checkings/${claude}`, { status: 'approved' }]]);
    assert.deepEqual([answer(s, T1, 'Claude').marked, answer(s, T1, 'Claude').quote], ['Marked: AI says it right · Change', null]);
    // Edit, Save with nothing changed: nothing sent, the editor closed, the focus on Edit.
    const n = writes().length;
    await press(page, `edit-${id}`);
    s = await read(page);
    assert.deepEqual([s.facts[0].editing, s.focus], [true, `edit-title-${id}`]);
    await press(page, `save-${id}`);
    s = await read(page);
    assert.deepEqual([s.facts[0].editing, s.focus, writes().length], [false, `edit-${id}`, n]);
    // Esc in the editor closes it too.
    await press(page, `edit-${id}`);
    await page.press('Escape');
    s = await read(page);
    assert.deepEqual([s.facts[0].editing, s.focus, s.open], [false, `edit-${id}`, true]);
    // An edit: PATCH nested; nobody is asked again (55-47): the answers and verdicts stay, "answered before the last edit".
    const T2 = 'Open until 1am on Fridays';
    await press(page, `edit-${id}`);
    await page.evaluate((i) => { document.querySelector(`[data-fk="edit-title-${i}"]`).value = ''; }, id);
    await page.type(`[data-fk="edit-title-${id}"]`, T2);
    await press(page, `save-${id}`);
    await shows(page, (c, w) => document.querySelector(`${c} .facts-status`).textContent.startsWith('Saved'), 'saved', T2);
    s = await read(page);
    assert.deepEqual(writes().slice(-1), [['PATCH', `/facts/${id}`, { fact: { title: T2, description: 'Kitchen closes at 23:00.', place_id: NED } }]]);
    assert.deepEqual([s.status, s.facts[0].notice], [`Saved “${T2}”. AI was not asked again.`, `Saved “${T2}”. AI was not asked again.`]);
    assert.deepEqual(s.facts[0].answers.map((a) => a.who), ['ChatGPT · answered before the last edit', 'Claude · answered before the last edit']);
    assert.equal(answer(s, T2, 'Claude').marked, 'Marked: AI says it right · Change', 'the verdict stays');
    assert.equal(s.focus, `edit-${id}`);
    assert.equal(s.mark, 'done');
    assert.equal(await checksPending(page), 0, 'nothing awaited after an edit');
    // Delete: asked in place, the focus on Keep; Esc keeps it (the focus back on Delete).
    await press(page, `delete-${id}`);
    s = await read(page);
    assert.deepEqual([s.facts[0].confirm, s.focus], ['Delete this fact? Its answers and marks will be gone from this page. You cannot undo this here.DeleteKeep', `delete-no-${id}`]);
    await page.press('Escape');
    s = await read(page);
    assert.deepEqual([s.facts[0].confirm, s.focus, s.open], [null, `delete-${id}`, true]);
    await press(page, `delete-${id}`);
    await press(page, `delete-yes-${id}`);
    await shows(page, (c) => !document.querySelector(`${c} li.facts-item`), 'no fact left');
    s = await read(page);
    assert.deepEqual(factWrites(page).slice(-1), [['DELETE', `/facts/${id}`, null]]);
    assert.deepEqual([s.status, s.empty, s.focus, s.mark], [`Deleted “${T2}”.`, 'Add your first fact', 'facts-card-add-title', 'start here']);
    assertNoJsErrors(page);
  });

  test('an edit (55-47, backend\'s answer 128): nobody is asked again; a round started by hand afterwards (FACT_RECHECK=keep) shows after a reload, without the note', { skip: GATED, timeout: TEST_TIMEOUT * 2 }, async (t) => {
    const { page } = await nedPage(fresh, t, { env: { FACT_CHECK_START_MS: '0', FACT_CHECK_MS: '100', FACT_RECHECK: 'keep' } });
    await cardIn(page);
    await openPanel(page);
    const DOGS = 'Dogs stay free in every room';
    await openFact(page, 1);
    await press(page, 'edit-1');
    await page.type('[data-fk="edit-details-1"]', 'Bowls and beds in every room.');
    await press(page, 'save-1');
    await shows(page, (c) => document.querySelector(`${c} .facts-status`).textContent.startsWith('Saved'), 'saved');
    let s = await read(page);
    assert.deepEqual(fact(s, DOGS).answers.map((a) => a.who), ['ChatGPT · answered before the last edit', 'Claude · answered before the last edit']);
    assert.equal(answer(s, DOGS, 'Claude').marked, 'Marked: AI got it wrong · Change');
    await sleep(600);
    await page.reload();
    await waitChart(page);
    await cardIn(page);
    await openPanel(page);
    await openFact(page, 1);
    s = await read(page);
    assert.deepEqual(fact(s, DOGS).answers.map((a) => [a.who, a.buttons]), [['ChatGPT', ['AI says it right', 'AI got it wrong']], ['Claude', ['AI says it right', 'AI got it wrong']]]);
    assertNoJsErrors(page);
  });

  test('a failed load (FACTS=error500): the item " · couldn\'t load", its panel "Couldn\'t load your facts." with Try again (both lists asked again); a failed verdict says so under its buttons', { skip: GATED, timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await nedPage(fresh, t, { env: { FACTS: 'error500' } });
    await cardIn(page);
    await markIs(page, "couldn't load");
    await openPanel(page);
    let s = await read(page);
    assert.equal(s.error, "Couldn't load your facts.");
    const before = factGets(page).length;
    await page.click(`${CARD} .error-block button`);
    await until(() => factGets(page).length === before + 2, 'both again');
    await sleep(200);
    s = await read(page);
    assert.equal(s.error, "Couldn't load your facts.");
    assertNoJsErrors(page);
  });

  test('a verdict that fails (500) when Send sends it (55-61): "Couldn\'t save. Try again." under the held mark, an alert; the mark stays held and a second Send sends it', { skip: GATED, timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await nedPage(fresh, t);
    await cardIn(page);
    await openPanel(page);
    const ONE = /\/api\/v2\/fact_checkings\/\d+$/;
    await page.route(ONE, (req) => (req.method === 'PATCH' ? { status: 500, body: { error: 'boom' } } : null));
    await openAll(page);
    let s = await read(page);
    const k = fkOf(s, 'Rooftop bar open all year', 'ChatGPT', 'correct');
    await press(page, k);
    await sendHeld(page, 1);
    await shows(page, (c) => document.querySelector(`${c} .facts-verdict .facts-error`), 'the failure');
    s = await read(page);
    const a = answer(s, 'Rooftop bar open all year', 'ChatGPT');
    // 55-61 (Send's failure): the mark stays held, to be sent again, with the words under it — an alert in the list,
    // and on its card in the check, which takes the focus; the line says what went and what did not.
    assert.deepEqual([a.error, a.held, a.buttons, a.marked], ["Couldn't save. Try again.", '✓ Right. Not sent yet. Change', ['Change'], null]);
    assert.equal(await page.evaluate((c) => document.querySelector(`${c} li.facts-answer .facts-verdict .facts-error`).getAttribute('role'), CARD), 'alert');
    assert.equal(await page.evaluate((c) => document.querySelector(`${c} li.facts-week-item.is-error .facts-error`)?.textContent, CARD), "Couldn't save. Try again.");
    assert.deepEqual([s.status, s.focus], ['Sent: 0 answers. 1 didn’t go through: try again.', `wk-change-a${a.check}`]);
    // Send again, the server well: the same flat body, once more; the mark is saved and the words go.
    page.unroute(ONE);
    await sendHeld(page, 1);
    s = await read(page);
    const b = answer(s, 'Rooftop bar open all year', 'ChatGPT');
    assert.deepEqual(factWrites(page), [['PATCH', `/fact_checkings/${a.check}`, { status: 'approved' }], ['PATCH', `/fact_checkings/${a.check}`, { status: 'approved' }]]);
    assert.deepEqual([b.error, b.held, b.marked], [null, null, 'Marked: AI says it right · Change']);
    assertNoJsErrors(page);
  });

  test('a business with nothing in it yet (no offer, no question, no website): the menu still shows, with the facts item alone in "Your business" besides the website\'s; its facts are its own (none), a fact added there is sent with its id, and back on The Ned only The Ned\'s show — from memory, no new GET /facts', { skip: GATED, timeout: TEST_TIMEOUT }, async (t) => {
    const ctx = await fresh(t, { viewport: WIDE });
    await installClock(ctx.page);
    const token = makeJwt(2);
    const bare = (await ctx.mock.api('POST', '/places', { token, body: { place: { title: 'Bare House', category_id: 1, notes: '' } } })).data;
    await ctx.login(token);
    await ctx.page.waitFor(() => document.querySelector('ul.list') || location.pathname === '/admin/analytics', { message: 'the landing' });
    await ctx.page.goto(`${ctx.mock.base}/admin/analytics?place=${bare.id}`);
    const { page } = ctx;
    await cardIn(page);
    await sleep(300);
    const look = await page.evaluate(() => ({
      side: getComputedStyle(document.querySelector('aside.side')).display,
      groups: [...document.querySelectorAll('aside.side .side-group')].filter((g) => getComputedStyle(g).display !== 'none').map((g) => g.className.split(' ')[1]),
    }));
    assert.deepEqual(look, { side: 'block', groups: ['side-group-business'] });
    assert.deepEqual((await menu(page)).filter((m) => m.startsWith('Facts')), ['Facts about your businessstart here']);
    await openPanel(page);
    let s = await read(page);
    assert.deepEqual([s.empty, s.facts.length], ['Add your first fact', 0], 'The Ned\'s facts are not this business\'s');
    await page.type('#facts-card-add-title', 'Quiet rooms at the back');
    await page.click(`${CARD} .facts-add-button`);
    await shows(page, (c) => document.querySelector(`${c} li.facts-item`), 'the fact');
    assert.deepEqual(factWrites(page), [['POST', '/facts', { fact: { title: 'Quiet rooms at the back', description: '', place_id: bare.id } }]]);
    const gets = factGets(page).filter((p) => p === '/facts').length;
    await page.evaluate((v) => {
      const sel = document.querySelector('select[data-focus="hotel"]');
      sel.value = String(v);
      sel.dispatchEvent(new Event('change', { bubbles: true }));
    }, NED);
    await shows(page, (c) => document.querySelectorAll(`${c} li.facts-item`).length === 3, 'The Ned\'s three');
    s = await read(page);
    assert.deepEqual(s.facts.map((f) => f.title), ['Rooftop bar open all year', 'Лучшие десерты в округе', 'Dogs stay free in every room']);
    assert.equal(s.status, '', 'the line was about the other business');
    assert.equal(factGets(page).filter((p) => p === '/facts').length, gets, 'from memory');
    assertNoJsErrors(page);
  });

  test('widths 1440, 1280, 1024, 768, 390 and 320: the panel fits (no sideways scroll, nothing wider than the panel); on a phone the menu folds and says the answers to check, the panel opens under its item and the verdict buttons are 44px or more', { skip: GATED, timeout: TEST_TIMEOUT * 2 }, async (t) => {
    const { page } = await nedPage(fresh, t, { viewport: PHONE });
    await cardIn(page);
    // The fold (from 3 items): the suggestions, the website, the facts, the offer's two and the summary.
    const fold = await page.evaluate(() => [document.querySelector('aside.side').classList.contains('is-many'), document.querySelector('.side-toggle').textContent]);
    assert.equal(fold[0], true);
    const shownItems = await page.evaluate(() => document.querySelectorAll('aside.side .suggest-card, aside.side .web-card, aside.side .facts-card, aside.side .side-reader:not([hidden])').length);
    // 55-49: the fold says the answers to check (with none, the count of its items).
    assert.ok(shownItems >= 3);
    assert.equal(fold[1], 'Insights · 3 to check, 3 fact answers to check');
    await page.click('.side-toggle');
    await openPanel(page);
    for (const [w, h, mobile] of [[390, 844, true], [320, 640, true], [768, 1024, true], [1024, 768, false], [1280, 900, false], [1440, 900, false]]) {
      await page.setViewport(w, h, mobile);
      await sleep(250);
      const look = await page.evaluate((c) => {
        const body = document.querySelector(`${c} .suggest-body`);
        const r = body.getBoundingClientRect();
        // 55-61 (owner's design v4): below 1024px Send stands in a bar at the panel's foot that bleeds over the panel's
        // own 16px sides (.facts-phone-bar, margin 0 -16px): measured on its own, never wider than the window.
        const bar = body.querySelector('.facts-phone-bar');
        const wide = [...body.querySelectorAll('*')].filter((e) => e.getClientRects().length && !e.closest('.md-table') && !e.closest('.facts-phone-bar')).some((e) => e.getBoundingClientRect().right > r.right + 1);
        const b = bar.getClientRects().length ? bar.getBoundingClientRect() : null;
        const btn = body.querySelector('.facts-verdict-buttons button');
        return { page: document.documentElement.scrollWidth <= innerWidth, inside: r.left >= 0 && r.right <= innerWidth + 0.5, wide,
          bar: b ? [Math.round(b.left - r.left), Math.round(b.right - r.right), b.left >= 0 && b.right <= innerWidth + 0.5] : null,
          btn: btn ? Math.round(btn.getBoundingClientRect().height) : 0 };
      }, CARD);
      assert.deepEqual([look.page, look.inside, look.wide], [true, true, false], `at ${w}`);
      assert.deepEqual(look.bar, w < 1024 ? [-16, 16, true] : null, `the phone's Send bar at ${w}`);
      if (mobile) assert.ok(look.btn >= 44, `44px buttons at ${w} (${look.btn})`);
    }
    assertNoJsErrors(page);
  });

  // ---- Review of step 2 (29 Nov 2026): the confirmed defects, one regression test each where practical.

  test('review of step 2: replies with the id alone (FACT_REPLY=id; the only create reply the text documents): the added fact shows under its business and its round is awaited; a verdict stays given (Change, the focus on it, described by the verdict); an edit keeps the answers and the verdict, "answered before the last edit" (55-47)', { skip: GATED, timeout: TEST_TIMEOUT * 3 }, async (t) => {
    const { page } = await nedPage(fresh, t, { env: { ...STEPS, FACT_REPLY: 'id' } });
    await cardIn(page);
    await openPanel(page);
    const T1 = 'Open until midnight on Fridays';
    await page.type('#facts-card-add-title', T1);
    await page.click(`${CARD} .facts-add-button`);
    await shows(page, (c) => document.querySelector(`${c} li.facts-item`), 'the fact, though the reply was {id}');
    let s = await read(page);
    assert.equal(s.status, `Added “${T1}”. Each AI assistant will be asked automatically.`);
    assert.deepEqual(s.facts.map((f) => [f.title, f.answers.map((a) => a.who)]), [[T1, ['ChatGPT · waiting for the answer', 'Claude · waiting for the answer']]]);
    await markIs(page, 'waiting');
    // The reply was not a usable fact: both lists read again.
    await until(() => factGets(page).filter((p) => p === '/facts').length === 2, 'the reload');
    for (let i = 0; i < 8 && (await read(page)).facts[0].answers.some((a) => !a.buttons.length); i++) await tick(page);
    s = await read(page);
    assert.deepEqual(s.facts[0].answers.map((a) => a.buttons), [['AI says it right', 'AI got it wrong'], ['AI says it right', 'AI got it wrong']]);
    const gpt = answer(s, T1, 'ChatGPT').check;
    const claude = answer(s, T1, 'Claude').check;
    await openFact(page, s.facts[0].id);
    // 55-55..55-61: the first mark is held and sent by Send; its reply is {id} alone.
    await press(page, `correct-${gpt}`);
    assert.deepEqual(factWrites(page).filter(([m]) => m === 'PATCH'), [], 'held: nothing sent yet');
    await sendHeld(page, 1);
    assert.deepEqual(factWrites(page).filter(([m]) => m === 'PATCH'), [['PATCH', `/fact_checkings/${gpt}`, { status: 'approved' }]]);
    await shows(page, (c, k) => document.querySelector(`${c} [data-fk="change-${k}"]`), 'Change, though the reply was {id}', gpt);
    s = await read(page);
    assert.deepEqual([answer(s, T1, 'ChatGPT').marked, answer(s, T1, 'ChatGPT').buttons, s.focus], ['Marked: AI says it right · Change', ['Change'], `wk-read-a${claude}`],
      'after Send the focus goes to the check\'s next card');
    // A change of the saved mark is sent at once (its reply {id} alone too): the verdict stays, the focus on its Change.
    await press(page, `change-${gpt}`);
    await press(page, `correct-${gpt}`);
    await until(() => factWrites(page).filter(([m]) => m === 'PATCH').length === 2, 'the change sent at once');
    await shows(page, (c, k) => document.querySelector(`${c} [data-fk="change-${k}"]`), 'Change again, though the reply was {id}', gpt);
    s = await read(page);
    assert.deepEqual(factWrites(page).filter(([m]) => m === 'PATCH').slice(-1), [['PATCH', `/fact_checkings/${gpt}`, { status: 'approved' }]]);
    assert.deepEqual([answer(s, T1, 'ChatGPT').marked, answer(s, T1, 'ChatGPT').buttons, s.focus], ['Marked: AI says it right · Change', ['Change'], `change-${gpt}`]);
    // Readers hear the verdict given with Change (its name is its aria-label).
    const described = await page.evaluate((c, k) => {
      const b = document.querySelector(`${c} [data-fk="change-${k}"]`);
      return b.getAttribute('aria-describedby').split(' ').map((id) => document.getElementById(id).textContent).join(' | ');
    }, CARD, gpt);
    assert.equal(described, 'Marked: AI says it right');
    // An edit answered {id}: nobody is asked again (55-47).
    const id = s.facts[0].id;
    await press(page, `edit-${id}`);
    await page.type(`[data-fk="edit-details-${id}"]`, 'Kitchen closes at 23:00.');
    await press(page, `save-${id}`);
    await shows(page, (c) => document.querySelector(`${c} .facts-status`).textContent.startsWith('Saved'), 'saved');
    s = await read(page);
    assert.deepEqual(s.facts[0].answers.map((a) => [a.who, a.marked]), [['ChatGPT · answered before the last edit', 'Marked: AI says it right · Change'], ['Claude · answered before the last edit', null]]);
    assertNoJsErrors(page);
  });

  test('review of step 2: an edit answered 204 (FACT_REPLY=none) with the browser\'s clock ten minutes ahead: the edit shows, its answers read "answered before the last edit", both lists are read again', { skip: GATED, timeout: TEST_TIMEOUT * 2 }, async (t) => {
    const { page } = await nedPage(fresh, t, { env: { FACT_REPLY: 'none' } });
    await cardIn(page);
    await openPanel(page);
    await advance(page, 10 * MIN);
    await sleep(200);
    const DOGS = 'Dogs stay free in every room';
    const before = factGets(page).filter((p) => p === '/facts').length;
    await openFact(page, 1);
    await press(page, 'edit-1');
    await page.type('[data-fk="edit-details-1"]', 'Bowls and beds in every room.');
    await press(page, 'save-1');
    await shows(page, (c) => document.querySelector(`${c} .facts-status`).textContent.startsWith('Saved'), 'saved');
    await until(() => factGets(page).filter((p) => p === '/facts').length === before + 1, 'the lists again');
    await sleep(300);
    const s = await read(page);
    assert.equal(fact(s, DOGS).details, 'Bowls and beds in every room.');
    assert.deepEqual(fact(s, DOGS).answers.map((a) => a.who), ['ChatGPT · answered before the last edit', 'Claude · answered before the last edit']);
    assertNoJsErrors(page);
  });

  test('review of step 2: a check on its way (GET /fact_checkings answered 1.5 s later with rows taken before the PATCH) never undoes a verdict saved meanwhile; the next check, sent after it, agrees', { skip: GATED, timeout: TEST_TIMEOUT * 2 }, async (t) => {
    const { page } = await nedPage(fresh, t, { env: { FACT_CHECKINGS_DELAY_MS: '1500' } });
    await cardIn(page);
    await openPanel(page);
    await markIs(page, '3 to check');
    const ROOF = 'Rooftop bar open all year';
    await openAll(page);
    let s = await read(page);
    const k = answer(s, ROOF, 'ChatGPT').check;
    // 55-55..55-61: the mark held first; the check goes out; Send's PATCH lands while the check is on its way.
    await press(page, `correct-${k}`);
    if (!(await page.evaluate(() => document.getElementById('facts-card-vouch').checked))) await page.click(`${CARD} label[for="facts-card-vouch"]`);
    const before = checkingReads(page);
    await advance(page, EVERY);
    await until(() => checkingReads(page) === before + 1, 'the check sent');
    await page.click(`${CARD} [data-fk="wk-send"]`);
    await shows(page, (c, x) => document.querySelector(`${c} [data-fk="change-${x}"]`), 'Change', k);
    assert.deepEqual(factWrites(page), [['PATCH', `/fact_checkings/${k}`, { status: 'approved' }]]);
    assert.equal(checkingReads(page), before + 1, 'the PATCH went while the check was on its way');
    const focus = (await read(page)).focus;
    assert.equal(focus, await page.evaluate((c) => document.querySelector(`${c} li.facts-week-item.is-next button`).dataset.fk, CARD), 'after Send: the next card');
    await sleep(2200); // the check's reply (taken before the PATCH) has landed
    s = await read(page);
    assert.deepEqual([answer(s, ROOF, 'ChatGPT').marked, s.focus, s.mark], ['Marked: AI says it right · Change', focus, '2 to check'], 'the verdict stays');
    await advance(page, EVERY);
    await until(() => checkingReads(page) === before + 2, 'the next check');
    await sleep(2000);
    s = await read(page);
    assert.equal(answer(s, ROOF, 'ChatGPT').marked, 'Marked: AI says it right · Change');
    assertNoJsErrors(page);
  });

  test('review of step 2: a load still on its way when a second add\'s reply asks for one (204 replies, FACT_REPLY=none) runs again after it: the second fact is not lost to the first load\'s older rows', { skip: GATED, timeout: TEST_TIMEOUT * 2 }, async (t) => {
    const { page, mock } = await nedPage(fresh, t, { env: { ...STEPS, FACT_REPLY: 'none' } });
    await cardIn(page);
    await openPanel(page);
    // The next GET /facts takes the mock's rows at once and answers only when let go (a snapshot from before the second add).
    let hold = true;
    let letGo;
    const gate = new Promise((r) => { letGo = r; });
    await page.route(/\/api\/v2\/facts$/, async (req) => {
      if (req.method !== 'GET' || !hold) return null;
      hold = false;
      const snap = await mock.api('GET', '/facts', { token: makeJwt(2) });
      await gate;
      return { status: 200, body: snap.data };
    });
    await page.type('#facts-card-add-title', 'First fact');
    await page.click(`${CARD} .facts-add-button`);
    await until(() => factGets(page).filter((p) => p === '/facts').length === 2, 'the first add\'s reload');
    await shows(page, (c) => document.querySelector(`${c} .facts-add-button`).getAttribute('aria-disabled') !== 'true', 'add again');
    await page.type('#facts-card-add-title', 'Second fact');
    await page.click(`${CARD} .facts-add-button`);
    await until(() => factWrites(page).length === 2, 'the second POST');
    await sleep(300);
    letGo();
    await shows(page, (c) => document.querySelectorAll(`${c} li.facts-item`).length === 2, 'both facts');
    const s = await read(page);
    assert.deepEqual(s.facts.map((f) => f.title), ['Second fact', 'First fact']);
    assert.equal(s.status, 'Added “Second fact”. Each AI assistant will be asked automatically.');
    assert.equal(factGets(page).filter((p) => p === '/facts').length, 3, 'once more after the first');
    assertNoJsErrors(page);
  });

  test('review of step 2: each business keeps its own add form — text typed for The Ned is not in another business\'s form (and comes back with The Ned); an add sent for The Ned that settles after a switch goes to The Ned, leaves no text behind and is said when The Ned comes back', { skip: GATED, timeout: TEST_TIMEOUT * 2 }, async (t) => {
    const ctx = await fresh(t, { viewport: WIDE });
    await installClock(ctx.page);
    const token = makeJwt(2);
    const bare = (await ctx.mock.api('POST', '/places', { token, body: { place: { title: 'Bare House', category_id: 1, notes: '' } } })).data;
    await ctx.login(token);
    await ctx.page.waitFor(() => document.querySelector('ul.list') || location.pathname === '/admin/analytics', { message: 'the landing' });
    await ctx.page.goto(`${ctx.mock.base}/admin/analytics?place=${NED}&offering=1&question=1&llm=1`);
    await waitChart(ctx.page);
    const { page } = ctx;
    const pick = (v) => page.evaluate((x) => {
      const sel = document.querySelector('select[data-focus="hotel"]');
      sel.value = String(x);
      sel.dispatchEvent(new Event('change', { bubbles: true }));
    }, v);
    const fields = () => page.evaluate(() => [document.getElementById('facts-card-add-title').value, document.getElementById('facts-card-add-details').value]);
    await cardIn(page);
    await openPanel(page);
    await openForm(page);
    await page.type('#facts-card-add-title', 'Dog friendly, no fee');
    await page.type('#facts-card-add-details', 'Water bowls at the door.');
    await pick(bare.id);
    await shows(page, (c) => !document.querySelector(`${c} li.facts-item`), 'Bare House\'s panel');
    assert.deepEqual(await fields(), ['', ''], 'not in the other business\'s form');
    await page.click(`${CARD} .facts-add-button`);
    assert.deepEqual(factWrites(page), [], 'nothing posted for Bare House');
    await pick(NED);
    await shows(page, (c) => document.querySelectorAll(`${c} li.facts-item`).length === 3, 'The Ned\'s facts');
    assert.deepEqual(await fields(), ['Dog friendly, no fee', 'Water bowls at the door.'], 'back with The Ned');
    assert.equal((await read(page)).form, true, 'and its form is open, as it was left');
    // Sent for The Ned, the reply held until Bare House is on screen.
    let letGo;
    const gate = new Promise((r) => { letGo = r; });
    await page.route(/\/api\/v2\/facts$/, async (req) => { if (req.method === 'POST') await gate; return null; });
    await page.click(`${CARD} .facts-add-button`);
    await until(() => factWrites(page).length === 1, 'the POST');
    await pick(bare.id);
    await shows(page, (c) => !document.querySelector(`${c} li.facts-item`), 'Bare House\'s panel');
    letGo();
    await until(() => page.evaluate(() => document.querySelector('section.facts-card .facts-add-button').getAttribute('aria-disabled') !== 'true'), 'the reply');
    await sleep(200);
    let s = await read(page);
    assert.deepEqual(factWrites(page), [['POST', '/facts', { fact: { title: 'Dog friendly, no fee', description: 'Water bowls at the door.', place_id: NED } }]]);
    assert.deepEqual([await fields(), s.status, s.facts.length], [['', ''], '', 0], 'nothing about The Ned on Bare House');
    await pick(NED);
    await shows(page, (c) => document.querySelectorAll(`${c} li.facts-item`).length === 4, 'The Ned\'s four');
    s = await read(page);
    assert.equal(s.status, 'Added “Dog friendly, no fee”. Each AI assistant will be asked automatically.');
    assert.equal(s.form, false, 'the form folded');
    await openForm(page);
    assert.deepEqual(await fields(), ['', ''], 'the text sent left The Ned\'s form');
    assert.equal(s.facts[0].title, 'Dog friendly, no fee');
    assertNoJsErrors(page);
  });

  // 55-55..55-61: a first mark is no longer sent at once (it waits for Send); a CHANGE of a saved mark still is — this
  // scenario of the review of step 2 runs on that path (the seed's Claude answer on "Dogs stay free in every room",
  // saved as wrong); the next test runs it on Send's.
  test('review of step 2: a slow verdict reply (a change of a saved mark, sent at once) leaves the focus where the owner went (the add field), and moves it to Change only from its own row', { skip: GATED, timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await nedPage(fresh, t);
    await cardIn(page);
    await openPanel(page);
    const DOGS = 'Dogs stay free in every room';
    await openFact(page, 1);
    const k = answer(await read(page), DOGS, 'Claude').check;
    let gate = null;
    let letGo;
    const hold = () => { gate = new Promise((r) => { letGo = r; }); };
    await page.route(/\/api\/v2\/fact_checkings\/\d+$/, async (req) => { if (req.method === 'PATCH' && gate) await gate; return null; });
    await openForm(page);
    hold();
    await press(page, `change-${k}`);
    await press(page, `correct-${k}`);
    await until(() => factWrites(page).length === 1, 'the PATCH on its way');
    await page.click('#facts-card-add-title');
    await page.type('#facts-card-add-title', 'Best desserts');
    letGo();
    await shows(page, (c, x) => document.querySelector(`${c} [data-fk="change-${x}"]`), 'Change', k);
    await sleep(150);
    assert.deepEqual(factWrites(page), [['PATCH', `/fact_checkings/${k}`, { status: 'approved' }]]);
    assert.equal((await read(page)).focus, 'facts-card-add-title', 'the focus stays in the field');
    assert.equal(await page.evaluate(() => document.getElementById('facts-card-add-title').value), 'Best desserts');
    // From its own row: the reply moves the focus to its Change.
    hold();
    await press(page, `change-${k}`);
    await press(page, `correct-${k}`);
    await until(() => factWrites(page).length === 2, 'the second PATCH on its way');
    letGo();
    await shows(page, (c, x) => document.querySelector(`${c} [data-fk="change-${x}"]`), 'Change again', k);
    await sleep(150);
    assert.equal((await read(page)).focus, `change-${k}`, 'the focus on Change');
    assertNoJsErrors(page);
  });

  test('review of step 2 on Send\'s path (55-61): a slow reply to Send leaves the focus where the owner went meanwhile (the add field: app.js\'s rule "A write\'s reply moves the focus only when it is still where the write started … or nowhere (stillAt)")', { skip: GATED, timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await nedPage(fresh, t);
    await cardIn(page);
    await openPanel(page);
    const ROOF = 'Rooftop bar open all year';
    await openAll(page);
    const k = answer(await read(page), ROOF, 'ChatGPT').check;
    let letGo;
    const gate = new Promise((r) => { letGo = r; });
    await page.route(/\/api\/v2\/fact_checkings\/\d+$/, async (req) => { if (req.method === 'PATCH') await gate; return null; });
    await openForm(page);
    await press(page, `correct-${k}`);
    await page.click(`${CARD} label[for="facts-card-vouch"]`);
    await page.click(`${CARD} [data-fk="wk-send"]`);
    await until(() => factWrites(page).length === 1, 'the PATCH on its way');
    await page.click('#facts-card-add-title');
    await page.type('#facts-card-add-title', 'Best desserts');
    letGo();
    await shows(page, (c, x) => document.querySelector(`${c} [data-fk="change-${x}"]`), 'Change', k);
    await sleep(150);
    assert.deepEqual(factWrites(page), [['PATCH', `/fact_checkings/${k}`, { status: 'approved' }]]);
    assert.equal((await read(page)).focus, 'facts-card-add-title', 'the focus stays in the field');
    assert.equal(await page.evaluate(() => document.getElementById('facts-card-add-title').value), 'Best desserts');
    assertNoJsErrors(page);
  });

  test('review of step 2: after a failed press of "Look for new answers", a later check that succeeds ends the failure line; the foot sits on the list\'s last rule (one hairline); below 1024px "No new answers yet." is in view, where the press was (review of 55-49)', { skip: GATED, timeout: TEST_TIMEOUT * 2 }, async (t) => {
    const { page } = await nedPage(fresh, t, { viewport: PHONE });
    await cardIn(page);
    await page.click('.side-toggle');
    await openPanel(page);
    await advance(page, 5 * MIN);
    await shows(page, (c) => document.querySelector(`${c} .facts-foot`)?.isConnected, 'the line');
    await sleep(300); // the check due at the window's end has answered (55-47)
    let s = await read(page);
    assert.equal(s.foot, 'Some answers have not come. · Look for new answers');
    assert.equal(await page.evaluate((c) => getComputedStyle(document.querySelector(`${c} .facts-foot`)).borderTopWidth, CARD), '0px', 'no second rule');
    // A press that fails (no connection): the window opens again, the failure said under the line.
    const LIST = /\/api\/v2\/fact_checkings$/;
    await page.route(LIST, () => ({ fail: true }));
    const n = checkingReads(page);
    await page.click(`${CARD} .facts-check`);
    await shows(page, (c) => document.querySelector(`${c} .facts-check-error`)?.textContent, 'the failure');
    s = await read(page);
    assert.equal(s.foot, 'Some answers have not come. · Look for new answers');
    page.unroute(LIST);
    // The next check succeeds: the line and its failure go (the window is open, the checks run).
    await advance(page, EVERY);
    await until(() => checkingReads(page) >= n + 2, 'the next check');
    await shows(page, (c) => !document.querySelector(`${c} .facts-foot`)?.isConnected, 'the line gone');
    s = await read(page);
    assert.equal(s.foot, null);
    // The window ends again; a press that brings nothing: its line takes the focus where the button was, in view.
    await advance(page, 5 * MIN);
    await shows(page, (c) => document.querySelector(`${c} .facts-foot`)?.isConnected, 'the line again');
    await page.evaluate((c) => document.querySelector(`${c} .facts-check`).scrollIntoView({ block: 'end' }), CARD);
    await page.click(`${CARD} .facts-check`);
    await shows(page, (c) => document.querySelector(`${c} .facts-looked`), 'read');
    await sleep(200);
    const view = await page.evaluate((c) => {
      const b = document.querySelector(`${c} .facts-looked`);
      const r = b.getBoundingClientRect();
      return [document.activeElement === b, r.top >= 0 && r.bottom <= innerHeight];
    }, CARD);
    assert.deepEqual(view, [true, true], 'the words in view');
    assertNoJsErrors(page);
  });

  test('review of step 2: a table in a collapsed answer leaves the tab order (Tab from Delete goes to Read all), the box stays at its top; Read all gives the table back', { skip: GATED, timeout: TEST_TIMEOUT }, async (t) => {
    const { page, mock } = await nedPage(fresh, t);
    const TABLE = 'Короткое вступление.\n\n| Факт | Уверенность |\n| --- | --- |\n| Терраса | высокая |\n| Пледы | средняя |\n\n' + 'Длинный хвост ответа. '.repeat(40);
    await page.route(/\/api\/v2\/fact_checkings$/, async (req) => {
      if (req.method !== 'GET') return null;
      const r = await mock.api('GET', '/fact_checkings', { token: makeJwt(2) });
      const rows = r.data.map((c) => (c.fact_id === 3 && c.llm_id === 1 && c.response ? { ...c, response: { ...c.response, response_text: TABLE } } : c));
      return { status: 200, body: rows };
    });
    await page.reload();
    await waitChart(page);
    await cardIn(page);
    await openPanel(page);
    await openAll(page);
    const k = answer(await read(page), 'Rooftop bar open all year', 'ChatGPT').check;
    await shows(page, (c, x) => !document.querySelector(`${c} [data-fk="more-${x}"]`).hidden, 'Read all', k);
    assert.equal(await page.evaluate((c, x) => document.querySelector(`#facts-card-text-${x} .md-table`).tabIndex, CARD, k), -1);
    await page.evaluate((c) => document.querySelector(`${c} [data-fk="delete-3"]`).focus(), CARD);
    await page.press('Tab');
    assert.equal((await read(page)).focus, `more-${k}`, 'past the cut table to Read all');
    assert.equal(await page.evaluate((x) => document.getElementById(`facts-card-text-${x}`).scrollTop, k), 0);
    await page.press('Enter');
    assert.equal(await page.evaluate((x) => document.querySelector(`#facts-card-text-${x} .md-table`).tabIndex, k), 0, 'open: the table is reachable');
    assertNoJsErrors(page);
  });

  test('review of step 2 (P4): the facts item\'s row is held unseen from the menu\'s first draw until GET /facts answers, so the items under it never move when it comes', { skip: GATED, timeout: TEST_TIMEOUT }, async (t) => {
    const ctx = await fresh(t, { viewport: WIDE });
    await installClock(ctx.page);
    let letGo;
    const gate = new Promise((r) => { letGo = r; });
    await ctx.page.route(/\/api\/v2\/facts$/, async (req) => { if (req.method === 'GET') await gate; return null; });
    await ctx.login(makeJwt(2));
    await waitChart(ctx.page);
    const { page } = ctx;
    const look = () => page.evaluate((c) => {
      const sec = document.querySelector(c);
      const under = document.querySelector('aside.side .side-group-offer .side-group-title, aside.side .side-group-question .side-group-title');
      return { held: !!sec?.classList.contains('is-held'), hidden: sec ? getComputedStyle(sec).visibility : null, under: under ? Math.round(under.getBoundingClientRect().top) : null };
    }, CARD);
    await page.waitFor(() => document.querySelector('aside.side .side-group-offer .side-group-title, aside.side .side-group-question .side-group-title'), { message: 'the items under it' });
    const before = await look();
    assert.deepEqual([before.held, before.hidden], [true, 'hidden'], 'held unseen while GET /facts is on its way');
    assert.ok(!(await menu(page)).some((m) => m.startsWith('Facts')), 'not shown');
    letGo();
    await cardIn(page);
    const after = await look();
    assert.deepEqual([after.held, after.hidden, after.under], [false, 'visible', before.under], 'shown in its row; nothing under it moved');
    assertNoJsErrors(page);
  });
});
