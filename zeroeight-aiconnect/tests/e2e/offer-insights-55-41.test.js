// Build 55-41, step 2: the two offer functions of contract 1.6.0 on the analytics page (judgement calls 55-41 under the
// owner's standing rule "build every function of the contract", modelled on "Why am I not in AI answers?"): the Insights
// group "This offer" (between "Your business" and "This question", whenever an offer is chosen in step 1, its title as
// the caption) with "How AI answers see this offer" (POST /responses/existing_offering {"offering_id"}, c:254,
// c:308-310) and "How each AI sees this offer" (POST /responses/weighted_offering {"offering_id", "llm_id"},
// c:255, c:312-315; one assistant at a time, chosen under "Assistant"). Each opens a wide reading window naming the
// business and the offer; opening sends nothing but, once per offer per page, ONE GET /responses?offering_id= shared
// by both windows (c:607-608), whose existing_offering / weighted_offering rows are the earlier replies (so they survive
// a reload with no AI call). The page's AI calls go one at a time (ai.busy, with why_because and continue_chat: owner's
// decisions 80 and 81); any non-2xx shows the owner's words (T.aiFailed); 401 / 403 sign out. Nothing on hover or focus.
// Data: the mock's The Ned (company 2; offers 1 "Dog-friendly" and 2 "Rooftop bar"; ChatGPT and Claude active, Gemini
// not; EXISTING / WEIGHTED switches) and the owner's WOLK (tests/e2e/wolk.js: Claude never gives WOLK a position, so
// the why item shows) with the AI calls held by the test.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, TEST_TIMEOUT, makeJwt, factsOff } from './fixture.js';
import { apiCalls, until, signIn } from './ui.js';
import { wolkPage, settled, ZONE } from './wolk.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ITEM = (key) => `aside.side button.side-item[data-insight="${key}"]`;
const DIALOG = 'dialog.reading-dialog';
const ASK = `${DIALOG} button.offer-ask`;
const WHY_ASK = `${DIALOG} button.why-ask`;
const FAILED = 'Something went wrong. Please email us at hello@zeroeight.app, describe what you did step by step and attach a screenshot.';
const SESSION = '(?:today, \\d{2}:\\d{2} \\(this session\\))';
const STORED = '(?:\\d{1,2} \\w{3,4}, \\d{2}:\\d{2})'; // fmtWhen of a listed row's created_at ("18 Nov, 00:35")
const EXISTING_RE = /\/api\/v2\/responses\/existing_offering$/;
const WEIGHTED_RE = /\/api\/v2\/responses\/weighted_offering$/;
const WHY_RE = /\/api\/v2\/responses\/why_because$/;
const LIST_RE = /\/api\/v2\/responses\?[^#]*$/;

// The Ned (mock), signed in as company 2; `query` opens the analytics page with it after the landing.
async function nedPage(fresh, t, { env = {}, viewport, query = '' } = {}) {
  const ctx = await fresh(t, { env, ...(viewport ? { viewport } : {}) });
  await ctx.page.setTimezone(ZONE);
  await signIn(ctx, 2);
  if (query) {
    await ctx.page.goto(`${ctx.mock.base}/admin/analytics${query}`);
    await settled(ctx.page);
  }
  ctx.page.requests.length = 0;
  return ctx;
}
// The requests the page sent to /api/v2, as "GET /responses?offering_id=1", "POST /responses/existing_offering".
const sent = (page) => apiCalls(page).map((c) => `${c.method} ${c.path}${Object.keys(c.query).length ? `?${new URLSearchParams(c.query)}` : ''}`);
const offerLists = (page) => apiCalls(page, 'GET', /^\/responses$/).map((c) => c.query);
const bodies = (page, re) => page.requests.filter((r) => r.method === 'POST' && re.test(r.url)).map((r) => [JSON.parse(r.postData), r.headers['Content-Type'] ?? r.headers['content-type'] ?? null]);
// POSTs held until the test answers them: calls[i].answer({ status, body } | null to let it through to the mock).
async function hold(page, re) {
  const calls = [];
  await page.route(re, (req) => (req.method === 'POST' ? new Promise((resolve) => { calls.push({ answer: resolve }); }) : null));
  return calls;
}
const open = async (page, key) => {
  await page.click(ITEM(key));
  await page.waitFor((s) => document.querySelector(s)?.open, { message: `the ${key} window` }, DIALOG);
  await sleep(100);
};
const close = async (page) => {
  await page.press('Escape');
  await page.waitFor((s) => !document.querySelector(s), { message: 'the window closed' }, DIALOG);
};
const replyIn = (page, n) => page.waitFor((s, k) => document.querySelector(`${s} .offer-reply-label`)?.textContent.startsWith(`Reply ${k}`) && document.querySelector(`${s} .offer-answer > .md`),
  { message: `reply ${n}` }, DIALOG, n);
// The window as it is drawn.
const readOffer = (page) => page.evaluate((sel) => {
  const d = document.querySelector(sel);
  if (!d) return null;
  const shown = (e) => !!e && !e.closest('[hidden]') && e.getClientRects().length > 0;
  const ask = d.querySelector('button.offer-ask');
  const label = d.querySelector('.offer-answer > .offer-reply-label');
  const toggle = d.querySelector('.offer-earlier-toggle');
  const ae = document.activeElement;
  return {
    title: d.querySelector('.dialog-head h2').textContent,
    ctx: d.querySelector('.sheet-context').textContent,
    intro: shown(d.querySelector('.offer-intro')) ? d.querySelector('.offer-intro').textContent : null,
    none: shown(d.querySelector('.offer-none')) ? d.querySelector('.offer-none').textContent : null,
    chips: [...d.querySelectorAll('.offer-llm')].map((l) => [l.querySelector('.offer-llm-name').textContent, l.querySelector('input').checked, l.querySelector('.offer-llm-mark').textContent]),
    legend: d.querySelector('.offer-llms-legend')?.textContent ?? null,
    ask: shown(ask) ? [ask.textContent, ask.getAttribute('aria-disabled'), ask.closest('.reading-rail') ? 'rail' : 'column'] : null,
    wait: d.querySelector('.offer-wait').textContent,
    error: [d.querySelector('.offer-error').textContent, d.querySelector('.offer-error').getAttribute('role')],
    label: shown(label) ? label.textContent : null,
    earlier: shown(toggle) ? toggle.textContent : null,
    earlierLabels: [...d.querySelectorAll('#offer-earlier .reading-label')].filter(shown).map((e) => e.textContent),
    copy: [...d.querySelectorAll('.reading-copy')].filter(shown).length,
    list: shown(d.querySelector('.offer-list-failed')) ? d.querySelector('.offer-list-failed').textContent : null,
    focus: ae === d ? 'dialog' : ae === ask ? 'ask' : ae?.classList?.contains('offer-answer') ? 'answer' : ae?.matches?.('.offer-retry') ? 'retry'
      : ae?.matches?.('.offer-llm-input') ? `chip:${ae.closest('label').querySelector('.offer-llm-name').textContent}` : ae?.tagName ?? null,
  };
}, DIALOG);
// The menu as it is drawn: each group shown, its label, its caption and its items (with their marks).
const readMenu = (page) => page.evaluate(() => {
  const shown = (e) => !!e && !e.closest('[hidden]') && getComputedStyle(e).display !== 'none' && e.getClientRects().length > 0;
  return [...document.querySelectorAll('aside.side .side-group')].filter(shown).map((g) => ({
    label: g.querySelector('.side-group-title').textContent,
    caption: [...g.querySelectorAll('.side-caption, .side-offer-caption')].filter(shown).map((c) => c.textContent)[0] ?? null,
    items: [...g.querySelectorAll('section.suggest-card, section.web-card, .side-reader:not([hidden]) button.side-item')].filter(shown)
      .map((e) => (e.matches('button') ? e.textContent : e.matches('.web-card') ? 'web' : 'suggest')),
  }));
});
// Hover and focus over every control of the page (and of an open window): nothing may be fetched for it.
const sweep = (page) => page.evaluate(() => {
  for (const b of document.querySelectorAll('button, a, select, input, [tabindex]')) {
    for (const type of ['pointerover', 'mouseover', 'mouseenter', 'mousemove']) b.dispatchEvent(new MouseEvent(type, { bubbles: true }));
    b.focus();
  }
});

// Build 55-44, step 2: these tests pin the menu as build 55-41 drew it ("Insights · 5" on a phone), so they run without
// "Facts about your business" (the mock's FACTS_FLAG=off); e2e/facts-55-44.test.js pins the fold with the facts item.
e2eSuite('e2e: the offer windows of contract 1.6.0 (build 55-41, step 2)', (withFacts) => {
  const fresh = factsOff(withFacts);
  test('1440, The Ned: "This offer" between "Your business" and "This question" with the offer\'s title, following step 1; hover and focus send nothing; "How AI answers see this offer": ONE GET /responses?offering_id=1 on opening, the intro and "Ask AI"; ONE flat POST {"offering_id": 1}, the reply drawn and focused, "Ask again" in the rail; again: "Reply 2 · newest" over "Earlier replies (1)"; closed and opened: no request; after a reload the stored replies with no AI call', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page, mock } = await nedPage(fresh, t, { viewport: { width: 1440, height: 900 } });
    await page.waitFor(() => document.querySelector('aside.side .side-offer-caption')?.textContent === 'Dog-friendly', { message: 'the offer group' });
    assert.deepEqual(await readMenu(page), [
      { label: 'Your business', caption: null, items: ['suggest', 'web'] },
      { label: 'This offer', caption: 'Dog-friendly', items: ['How AI answers see this offer', 'How each AI sees this offer'] },
      { label: 'This question', caption: 'Which hotels in London are best for dog-friendly?', items: ['Summary of AI answers'] },
    ], 'the three groups, the offer\'s title unquoted under its label');
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.side-offer-caption'), '::before').content), 'none', 'no quotes');
    // Step 1: another offer, the caption follows (its questions too); back again.
    await page.clickText('Rooftop bar', { within: 'button.switch' });
    await page.waitFor(() => document.querySelector('.side-offer-caption').textContent === 'Rooftop bar', { message: 'the caption follows' });
    await page.clickText('Dog-friendly', { within: 'button.switch' });
    await page.waitFor(() => document.querySelector('.side-offer-caption').textContent === 'Dog-friendly', { message: 'back' });
    await settled(page);
    page.requests.length = 0;
    await sweep(page);
    await sleep(200);
    assert.deepEqual(sent(page), [], 'hover and focus over the page send nothing');

    await open(page, 'existing');
    await page.waitFor(() => !document.querySelector('.offer-list-failed:not([hidden])') && document.querySelector('.offer-ask'), { message: 'the block' });
    let w = await readOffer(page);
    assert.deepEqual([w.title, w.ctx, w.intro, w.ask, w.wait, w.error, w.label, w.copy, w.chips, w.focus], [
      'How AI answers see this offer', 'The Ned · Dog-friendly', 'AI reads the answers collected for this offer so far and tells you how the offer comes across in them.',
      ['Ask AI', null, 'column'], '', ['', 'alert'], null, 0, [], 'dialog',
    ], 'the window names the business and the offer (no question); the intro and the primary "Ask AI"');
    await until(() => offerLists(page).length === 1, 'the offer\'s list');
    assert.deepEqual(offerLists(page), [{ offering_id: '1' }], 'ONE GET /responses?offering_id=1, never with question_id (c:608)');
    await sweep(page);
    await sleep(200);
    assert.deepEqual(sent(page), ['GET /responses?offering_id=1'], 'hover and focus in the window send nothing more');
    page.requests.length = 0;
    await page.click(ASK);
    await replyIn(page, 1);
    w = await readOffer(page);
    assert.match(w.label, new RegExp(`^Reply 1 · ${SESSION}$`));
    assert.deepEqual([w.intro, w.ask, w.copy, w.focus, w.earlier], [null, ['Ask again', null, 'rail'], 1, 'answer', null], 'the reply takes the focus; "Ask again" in the rail; "Copy text" in the head');
    assert.deepEqual(bodies(page, EXISTING_RE), [[{ offering_id: 1 }, 'application/json']], 'ONE flat POST (backend 87)');
    await page.click(ASK);
    await replyIn(page, 2);
    w = await readOffer(page);
    assert.match(w.label, new RegExp(`^Reply 2 · ${SESSION} · newest$`));
    assert.equal(w.earlier, 'Earlier replies (1)▸');
    await page.click(`${DIALOG} .offer-earlier-toggle`);
    await page.waitFor((s) => document.querySelector(`${s} #offer-earlier .reading-label`), { message: 'the earlier reply' }, DIALOG);
    assert.match((await readOffer(page)).earlierLabels[0], new RegExp(`^Reply 1 · ${SESSION}$`));
    assert.equal(bodies(page, EXISTING_RE).length, 2);
    await close(page);
    assert.equal(await page.evaluate((s) => document.activeElement?.matches(s), ITEM('existing')), true, 'the focus back on the item');
    page.requests.length = 0;
    await open(page, 'existing');
    await replyIn(page, 2);
    await sleep(200);
    assert.deepEqual(sent(page), [], 'opened again: the replies from page memory, no request');
    await close(page);

    // A reload: the page memory is gone; the stored rows bring both replies back with no AI call.
    await page.reload();
    await settled(page);
    page.requests.length = 0;
    await open(page, 'existing');
    await replyIn(page, 2);
    w = await readOffer(page);
    assert.match(w.label, new RegExp(`^Reply 2 · ${STORED} · newest$`), 'the stored created_at');
    assert.equal(w.earlier, 'Earlier replies (1)▸');
    assert.deepEqual(sent(page), ['GET /responses?offering_id=1'], 'one read, no POST');
    const stored = await mock.api('GET', '/responses?offering_id=1', { token: makeJwt(2) });
    assert.deepEqual([stored.status, stored.data.filter((r) => r.category === 'existing_offering').length], [200, 2], 'the mock stored both');
    assertNoJsErrors(page);
  });

  test('1280, The Ned with Claude chosen in step 3: "How each AI sees this offer" — "ASSISTANT" chips of the active assistants in GET /llms order, Claude by default; ONE flat POST {"offering_id": 1, "llm_id": 2}, the reply\'s head naming Claude; the chooser (a click, the arrows) sends nothing and shows that assistant\'s replies only; both windows share the one list read; after a reload Claude\'s stored replies, ChatGPT none', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await nedPage(fresh, t, { query: '?place=12&offering=1&llm=2' });
    await open(page, 'weighted');
    await page.waitFor((s) => document.querySelector(`${s} .offer-ask`), { message: 'the block' }, DIALOG);
    let w = await readOffer(page);
    assert.deepEqual([w.title, w.ctx, w.legend, w.chips, w.intro, w.ask], [
      'How each AI sees this offer', 'The Ned · Dog-friendly', 'Assistant', [['ChatGPT', false, ''], ['Claude', true, '']],
      'Each AI assistant tells you how it sees this offer from what it already knows, not from the collected answers.', ['Ask Claude', null, 'column'],
    ], 'Gemini (inactive) is not offered; step 3\'s Claude is chosen');
    assert.equal(await page.evaluate(() => document.querySelector('.offer-llms').tagName), 'FIELDSET', 'a group named by its legend');
    await close(page);
    await open(page, 'existing');
    await sleep(200);
    await close(page);
    assert.deepEqual(offerLists(page), [{ offering_id: '1' }], 'one list read for both windows');
    await open(page, 'weighted');
    page.requests.length = 0;
    await page.click(ASK);
    await replyIn(page, 1);
    w = await readOffer(page);
    assert.match(w.label, new RegExp(`^Reply 1 · Claude · ${SESSION}$`));
    assert.deepEqual([w.ask, w.focus], [['Ask Claude again', null, 'rail'], 'answer']);
    assert.match(await page.evaluate((s) => document.querySelector(`${s} .offer-answer .md`).textContent, DIALOG), /claude-opus-5-5 sees/, 'the mock\'s reply for the assistant sent');
    assert.deepEqual(bodies(page, WEIGHTED_RE), [[{ offering_id: 1, llm_id: 2 }, 'application/json']]);
    // The chooser: ChatGPT (a click on its chip) — nothing sent, its own column (no reply yet).
    page.requests.length = 0;
    await page.click(`${DIALOG} .offer-llm:first-child`);
    await page.waitFor((s) => document.querySelector(`${s} .offer-ask`)?.textContent === 'Ask ChatGPT', { message: 'ChatGPT chosen' }, DIALOG);
    w = await readOffer(page);
    assert.deepEqual([w.chips.map((c) => c[1]), w.label, w.ask, w.intro !== null, w.copy], [[true, false], null, ['Ask ChatGPT', null, 'column'], true, 0]);
    // The arrows move the choice (native radios): back to Claude and its reply, the focus on its chip.
    await page.press('ArrowRight');
    await replyIn(page, 1);
    w = await readOffer(page);
    assert.deepEqual([w.chips.map((c) => c[1]), w.focus], [[false, true], 'chip:Claude']);
    await sleep(200);
    assert.deepEqual(sent(page), [], 'changing the chooser sends nothing');
    await page.click(ASK);
    await replyIn(page, 2);
    w = await readOffer(page);
    assert.match(w.label, new RegExp(`^Reply 2 · Claude · ${SESSION} · newest$`));
    assert.equal(w.earlier, 'Earlier replies (1)▸');
    await close(page);

    await page.reload();
    await settled(page);
    page.requests.length = 0;
    await open(page, 'weighted');
    await replyIn(page, 2);
    w = await readOffer(page);
    assert.match(w.label, new RegExp(`^Reply 2 · Claude · ${STORED} · newest$`), 'Claude\'s stored replies');
    await page.click(`${DIALOG} .offer-llm:first-child`);
    await page.waitFor((s) => document.querySelector(`${s} .offer-ask`)?.textContent === 'Ask ChatGPT', { message: 'ChatGPT chosen' }, DIALOG);
    assert.equal((await readOffer(page)).label, null, 'ChatGPT: none');
    assert.deepEqual(sent(page), ['GET /responses?offering_id=1'], 'one read, no POST');
    assertNoJsErrors(page);
  });

  test('one AI call at a time for the page (decisions 80 and 81), WOLK: an offer call on its way locks "Ask AI why" (the band: "Waiting for another AI answer…") and a press sends nothing; a window closed mid-call lets it finish (the item " · asking…", then " · ready" until opened, the reply waiting in page memory); a why call locks "Ask Claude" of the other window the same way', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, {
      suggested: [], query: '?place=12&llm=2',
      before: async (ctx) => { await ctx.page.route(LIST_RE, () => ({ status: 200, body: [] })); },
    });
    const existing = await hold(page, EXISTING_RE);
    const weighted = await hold(page, WEIGHTED_RE);
    const why = await hold(page, WHY_RE);
    const mark = (key) => page.evaluate((s) => document.querySelector(s).textContent, ITEM(key));
    await open(page, 'existing');
    await page.click(ASK);
    await until(() => existing.length === 1, 'the existing call');
    let w = await readOffer(page);
    assert.deepEqual([w.ask, w.wait], [['Ask AI', 'true', 'column'], 'Asking AI… This can take a while.'], 'locked (aria-disabled, the focus kept), no time promised');
    await close(page);
    assert.match(await mark('existing'), /How AI answers see this offer\s*· asking…/);
    await open(page, 'why');
    await page.waitFor((s) => document.querySelector(s), { message: 'Ask AI why' }, WHY_ASK);
    assert.deepEqual(await page.evaluate((s) => [document.querySelector(s).getAttribute('aria-disabled'), document.querySelector('dialog .why-wait').textContent], WHY_ASK),
      ['true', 'Waiting for another AI answer…']);
    await page.click(WHY_ASK);
    await sleep(300);
    assert.equal(why.length, 0, 'a press sends nothing while the offer call is on its way');
    existing[0].answer({ status: 200, body: { id: 7001, response_text: '# How the offer comes across\n\n- Cheesecake is named in two answers.' } });
    await page.waitFor((s) => !document.querySelector(s).hasAttribute('aria-disabled'), { message: 'Ask AI why freed' }, WHY_ASK);
    await close(page);
    assert.match(await mark('existing'), /How AI answers see this offer\s*· ready/, 'came while its window was closed');
    // A why call on its way locks the weighted window's Ask.
    await open(page, 'why');
    await page.click(WHY_ASK);
    await until(() => why.length === 1, 'the why call');
    await close(page);
    await open(page, 'weighted');
    await page.waitFor((s) => document.querySelector(s), { message: 'Ask Claude' }, ASK);
    w = await readOffer(page);
    assert.deepEqual([w.ask, w.wait], [['Ask Claude', 'true', 'column'], 'Waiting for another AI answer…']);
    await page.click(ASK);
    await sleep(300);
    assert.equal(weighted.length, 0, 'nothing sent while the why call is on its way');
    why[0].answer({ status: 200, body: { id: 7002, response_text: '# Why\n\nBecause.' } });
    await page.waitFor((s) => !document.querySelector(s).hasAttribute('aria-disabled'), { message: 'Ask Claude freed' }, ASK);
    assert.equal((await readOffer(page)).wait, '');
    await close(page);
    // The existing reply waited in page memory: opened, it is drawn and the item loses "· ready"; no request.
    page.requests.length = 0;
    await open(page, 'existing');
    await replyIn(page, 1);
    assert.match(await mark('existing'), /^How AI answers see this offer\s*$/);
    assert.deepEqual(sent(page), [], 'no request: the list was read once, on the first opening');
    assertNoJsErrors(page);
  });

  test('a reply is only ever drawn under its own offer (The Ned): an existing call for "Dog-friendly" on its way, step 1 switched to "Rooftop bar" — its window says "Waiting for another AI answer…" and gets no reply; back on "Dog-friendly" the item reads " · ready" and the reply is there; a weighted reply that comes while another assistant is chosen marks that assistant\'s chip " · ready" until it is chosen', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await nedPage(fresh, t, { query: '?place=12&offering=1&llm=1' });
    const calls = await hold(page, EXISTING_RE);
    await open(page, 'existing');
    await page.click(ASK);
    await until(() => calls.length === 1, 'the call');
    await close(page);
    await page.clickText('Rooftop bar', { within: 'button.switch' });
    await page.waitFor(() => document.querySelector('.side-offer-caption').textContent === 'Rooftop bar', { message: 'Rooftop bar' });
    await settled(page);
    await open(page, 'existing');
    let w = await readOffer(page);
    assert.deepEqual([w.ctx, w.ask, w.wait], ['The Ned · Rooftop bar', ['Ask AI', 'true', 'column'], 'Waiting for another AI answer…'], 'another offer\'s call');
    calls[0].answer(null); // through to the mock
    await page.waitFor((s) => !document.querySelector(s).hasAttribute('aria-disabled'), { message: 'freed' }, ASK);
    await sleep(200);
    w = await readOffer(page);
    assert.deepEqual([w.label, w.intro !== null, w.wait], [null, true, ''], 'no reply under "Rooftop bar"');
    assert.deepEqual(offerLists(page).map((q) => q.offering_id), ['1', '2'], 'each offer\'s own list');
    await close(page);
    await page.clickText('Dog-friendly', { within: 'button.switch' });
    await page.waitFor(() => document.querySelector('.side-offer-caption').textContent === 'Dog-friendly', { message: 'Dog-friendly' });
    await settled(page);
    assert.match(await page.evaluate((s) => document.querySelector(s).textContent, ITEM('existing')), /· ready, ready to read$/, 'readers: ", ready to read"');
    await open(page, 'existing');
    await replyIn(page, 1);
    await close(page);
    // Weighted: ask ChatGPT, choose Claude while it is on its way; the reply marks ChatGPT's chip until it is chosen.
    const held = await hold(page, WEIGHTED_RE);
    await open(page, 'weighted');
    await page.click(ASK);
    await until(() => held.length === 1, 'the weighted call');
    w = await readOffer(page);
    assert.deepEqual(w.chips, [['ChatGPT', true, ' · asking…, asking…'], ['Claude', false, '']], 'the asked assistant\'s chip says so (readers: ", asking…")');
    await page.click(`${DIALOG} .offer-llm:last-child`);
    await page.waitFor((s) => document.querySelector(`${s} .offer-ask`)?.textContent === 'Ask Claude', { message: 'Claude chosen' }, DIALOG);
    held[0].answer(null);
    await page.waitFor((s) => document.querySelector(`${s} .offer-llm:first-child .offer-llm-mark`).textContent.includes('ready'), { message: 'ChatGPT ready' }, DIALOG);
    w = await readOffer(page);
    assert.deepEqual([w.chips, w.label, w.wait], [[['ChatGPT', false, ' · ready, ready to read'], ['Claude', true, '']], null, ''], 'Claude\'s column unchanged; ChatGPT\'s chip " · ready"');
    await page.click(`${DIALOG} .offer-llm:first-child`);
    await replyIn(page, 1);
    assert.deepEqual((await readOffer(page)).chips, [['ChatGPT', true, ''], ['Claude', false, '']], 'seen');
    assertNoJsErrors(page);
  });

  test('failures: EXISTING=error500 — the owner\'s words in the band as an alert, "Ask AI" stays; a weighted call that fails after a reply keeps it (the band the owner\'s words) and the next one clears them; a 403 signs out, the window gone, nothing else sent', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await nedPage(fresh, t, { env: { EXISTING: 'error500' } });
    await open(page, 'existing');
    await page.click(ASK);
    await page.waitFor((s) => document.querySelector(`${s} .offer-error`).textContent !== '', { message: 'the owner\'s words' }, DIALOG);
    let w = await readOffer(page);
    assert.deepEqual([w.error, w.label, w.ask, w.focus], [[FAILED, 'alert'], null, ['Ask AI', null, 'column'], 'ask']);
    await close(page);
    // weighted (the mock answers it): a reply, then one 500, then a reply.
    let n = 0;
    await page.route(WEIGHTED_RE, (req) => (req.method === 'POST' && ++n === 2 ? { status: 500, body: { error: 'boom' } } : null));
    await open(page, 'weighted');
    await page.click(ASK);
    await replyIn(page, 1);
    await page.click(ASK);
    await page.waitFor((s) => document.querySelector(`${s} .offer-error`).textContent !== '', { message: 'the owner\'s words' }, DIALOG);
    w = await readOffer(page);
    assert.deepEqual([w.error[0], w.ask[0], w.earlier], [FAILED, 'Ask ChatGPT again', null]);
    assert.match(w.label, /^Reply 1 · ChatGPT · /, 'the reply kept');
    await page.click(ASK);
    await replyIn(page, 2);
    assert.equal((await readOffer(page)).error[0], '', 'a new call clears them');
    await close(page);
    assertNoJsErrors(page);

    const p2 = (await nedPage(fresh, t)).page;
    const calls = await hold(p2, EXISTING_RE);
    await open(p2, 'existing');
    await p2.click(ASK);
    await until(() => calls.length === 1, 'the call');
    calls[0].answer({ status: 403, body: { error: 'Forbidden' } });
    await p2.waitForText('You are not signed in', { timeout: 10000 }).catch(() => p2.waitForText('Your session has expired', { timeout: 5000 }));
    await sleep(200);
    assert.equal(await p2.evaluate((s) => document.querySelectorAll(s).length, DIALOG), 0, 'the window is gone');
    assert.deepEqual(sent(p2), ['GET /responses?offering_id=1', 'POST /responses/existing_offering'], 'the opening\'s read, the call; nothing after');
    assertNoJsErrors(p2);
  });

  test('review of step 2, "How each AI sees this offer" is the chosen assistant\'s (The Ned, Claude from step 3): Claude asked, ChatGPT chosen while it is on its way — the band "Waiting for another AI answer…" (not "Asking AI…"); Claude\'s 500 shows nothing above ChatGPT\'s column, its owner\'s words come back when Claude is chosen and stay after a ChatGPT reply; a Claude reply that comes while ChatGPT is shown keeps the column and the focus, and is read out "Claude, ready to read"; Claude\'s next reply clears its failure', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await nedPage(fresh, t, { query: '?place=12&offering=1&llm=2' });
    const held = await hold(page, WEIGHTED_RE);
    const said = () => page.evaluate((s) => document.querySelector(`${s} .sheet-body > p.sr-only[aria-live="polite"]`).textContent, DIALOG);
    const choose = async (name) => {
      await page.click(`${DIALOG} .offer-llm:${name === 'ChatGPT' ? 'first' : 'last'}-child`);
      await page.waitFor((s, n) => document.querySelector(`${s} .offer-ask`)?.textContent.startsWith(`Ask ${n}`), { message: `${name} chosen` }, DIALOG, name);
    };
    await open(page, 'weighted');
    await page.waitFor((s) => document.querySelector(`${s} .offer-ask`)?.textContent === 'Ask Claude', { message: 'Claude' }, DIALOG);
    await page.click(ASK);
    await until(() => held.length === 1, 'Claude\'s call');
    let w = await readOffer(page);
    assert.equal(w.wait, 'Asking AI… This can take a while.', 'its own column');
    await choose('ChatGPT');
    w = await readOffer(page);
    assert.deepEqual([w.wait, w.ask, w.error[0], w.chips], ['Waiting for another AI answer…', ['Ask ChatGPT', 'true', 'column'], '',
      [['ChatGPT', true, ''], ['Claude', false, ' · asking…, asking…']]], 'another assistant\'s call: "another AI answer" here, Ask locked');
    held[0].answer({ status: 500, body: { error: 'boom' } });
    await page.waitFor((s) => !document.querySelector(s).hasAttribute('aria-disabled'), { message: 'freed' }, ASK);
    await sleep(200);
    w = await readOffer(page);
    assert.deepEqual([w.error, w.wait, w.chips[1][2], await said()], [['', 'alert'], '', '', ''], 'Claude\'s failure is not drawn above ChatGPT\'s column');
    await choose('Claude');
    assert.deepEqual((await readOffer(page)).error, [FAILED, 'alert'], 'Claude chosen: its failure, the owner\'s words');
    // A ChatGPT reply (through to the mock) clears ChatGPT's failures only.
    await choose('ChatGPT');
    assert.equal((await readOffer(page)).error[0], '');
    await page.click(ASK);
    await until(() => held.length === 2, 'ChatGPT\'s call');
    held[1].answer(null);
    await replyIn(page, 1);
    await choose('Claude');
    w = await readOffer(page);
    assert.deepEqual([w.error[0], w.label], [FAILED, null], 'Claude\'s failure kept after ChatGPT\'s reply');
    // Claude asked again; ChatGPT chosen; Claude's reply comes: ChatGPT's column and the focus stay, the status says so.
    await page.click(ASK);
    await until(() => held.length === 3, 'Claude\'s second call');
    assert.equal((await readOffer(page)).error[0], '', 'its own call on its way: the failure steps aside');
    await choose('ChatGPT');
    const before = await readOffer(page);
    held[2].answer(null);
    await page.waitFor((s) => document.querySelector(`${s} .offer-llm:last-child .offer-llm-mark`).textContent.includes('ready'), { message: 'Claude ready' }, DIALOG);
    w = await readOffer(page);
    assert.deepEqual([w.label, w.focus, w.wait, w.error[0], await said()], [before.label, before.focus, '', '', 'Claude, ready to read'],
      'ChatGPT\'s reply kept, the focus not moved, the band clear; read out with the chip\'s words');
    assert.match(w.label, /^Reply 1 · ChatGPT · /);
    await choose('Claude');
    await replyIn(page, 1);
    w = await readOffer(page);
    assert.deepEqual([w.error[0], w.chips[1][2]], ['', ''], 'Claude\'s reply cleared its failure; seen');
    assert.match(w.label, /^Reply 1 · Claude · /);
    assertNoJsErrors(page);
  });

  test('the offer\'s list could not be read (no connection): "Couldn\'t load earlier replies. Try again" + "Check your internet connection." at the column\'s end, the window usable (the intro and Ask, a reply drawn); Try again sends one more read, the stored replies come in and the focus goes to Ask', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await nedPage(fresh, t);
    let fails = 1;
    await page.route(LIST_RE, (req) => (req.method === 'GET' && /offering_id=/.test(req.url) && fails-- > 0 ? { fail: true } : null));
    await open(page, 'existing');
    await page.waitFor((s) => document.querySelector(`${s} .offer-list-failed:not([hidden])`), { message: 'the list\'s failure' }, DIALOG);
    let w = await readOffer(page);
    assert.deepEqual([w.list, w.intro !== null, w.ask], ['Couldn\'t load earlier replies. Try againCheck your internet connection.', true, ['Ask AI', null, 'column']]);
    await page.click(ASK);
    await replyIn(page, 1);
    // Try again: one more read, which lists the reply just stored (the same one: drawn once).
    page.requests.length = 0;
    await page.click(`${DIALOG} .offer-retry`);
    await page.waitFor((s) => document.querySelector(`${s} .offer-list-failed`).hidden, { message: 'read at last' }, DIALOG);
    w = await readOffer(page);
    assert.deepEqual([w.list, w.focus, w.earlier], [null, 'ask', null], 'the focus from Try again to Ask; one reply, not two');
    assert.match(w.label, new RegExp(`^Reply 1 · ${STORED}$`), 'now with its stored created_at');
    assert.deepEqual(sent(page), ['GET /responses?offering_id=1']);
    assertNoJsErrors(page);
  });

  test('a phone (390 × 844): the menu folds ("Insights · 5": the card, the website, the two offer items, the summary), opened the offer on one line and 48px items; the weighted window full screen, its chips 44px, no sideways scroll; at 1024 the menu fixed on the left with the three groups', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await nedPage(fresh, t, { viewport: { width: 390, height: 844, mobile: true } });
    const row = await page.evaluate(() => {
      const b = document.querySelector('button.side-toggle');
      return [b.textContent, b.getAttribute('aria-expanded'), Math.round(b.getBoundingClientRect().height), getComputedStyle(document.querySelector('.side-body')).display];
    });
    assert.deepEqual(row, ['Insights · 5, 5', 'false', 48, 'none'], 'folded, counting every item shown');
    await page.click('button.side-toggle');
    await page.waitFor(() => document.querySelector('button.side-toggle').getAttribute('aria-expanded') === 'true', { message: 'opened' });
    const m = await page.evaluate(() => {
      const cap = document.querySelector('.side-offer-caption');
      const cs = getComputedStyle(cap);
      return {
        cap: [cs.whiteSpace, cs.textOverflow, Math.round(cap.getBoundingClientRect().height)],
        items: [...document.querySelectorAll('.side-offer-items button.side-item')].map((b) => Math.round(b.getBoundingClientRect().height)),
        wide: document.scrollingElement.scrollWidth <= 390,
      };
    });
    assert.deepEqual(m, { cap: ['nowrap', 'ellipsis', 18], items: [48, 48], wide: true });
    assert.deepEqual((await readMenu(page)).map((g) => g.label), ['Your business', 'This offer', 'This question']);
    await open(page, 'weighted');
    const d = await page.evaluate((s) => {
      const dlg = document.querySelector(s);
      const r = dlg.getBoundingClientRect();
      return {
        frame: [r.left, r.top, r.width, r.height].map(Math.round),
        chips: [...dlg.querySelectorAll('.offer-llm')].map((l) => Math.round(l.getBoundingClientRect().height) >= 44),
        ask: Math.round(dlg.querySelector('.offer-ask').getBoundingClientRect().height) >= 44,
        sideways: dlg.querySelector('.sheet-body').scrollWidth <= dlg.querySelector('.sheet-body').clientWidth,
        order: [...dlg.querySelectorAll('.offer-llms, .offer-intro, .offer-ask')].map((e) => e.className.split(' ')[0]),
      };
    }, DIALOG);
    assert.deepEqual(d, { frame: [0, 0, 390, 844], chips: [true, true], ask: true, sideways: true, order: ['offer-llms', 'offer-intro', 'button'] });
    await page.click(ASK);
    await replyIn(page, 1);
    assert.equal(await page.evaluate((s) => document.querySelector(s).querySelector('.sheet-body').scrollWidth <= 390, DIALOG), true, 'the reply\'s table fits (no sideways scroll)');
    await close(page);
    assertNoJsErrors(page);

    const p2 = (await nedPage(fresh, t, { viewport: { width: 1024, height: 768 } })).page;
    const side = await p2.evaluate(() => {
      const s = document.querySelector('aside.side');
      const cs = getComputedStyle(s);
      return [cs.position, Math.round(s.getBoundingClientRect().width)];
    });
    assert.deepEqual(side, ['fixed', 200]);
    assert.deepEqual((await readMenu(p2)).map((g) => [g.label, g.items.length]), [['Your business', 2], ['This offer', 2], ['This question', 1]]);
    assertNoJsErrors(p2);
  });

  test('comprehensive check of 55-41 (album shot 10 at 390): a reply\'s table cut at its box\'s edge gets the summary\'s fade and "Scroll sideways →" (sideHints), in the offer window as in the summary; a table that fits gets neither', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await nedPage(fresh, t, { viewport: { width: 390, height: 844, mobile: true } });
    const held = await hold(page, EXISTING_RE);
    await page.click('button.side-toggle');
    await page.waitFor(() => document.querySelector('button.side-toggle').getAttribute('aria-expanded') === 'true', { message: 'opened' });
    await open(page, 'existing');
    await page.click(ASK);
    await until(() => held.length === 1, 'the existing call');
    held[0].answer({ status: 200, body: { id: 7101, response_text: '# Tone\n\n| Assistant | Answers that mention it | Tone of the answers | What they repeat |\n|---|---|---|---|\n| ChatGPT | 4 of 6 answers | mostly positive | dog-friendly rooms in the City |\n| Claude | 2 of 6 answers | mixed | the rooftop bar and its views |\n\nShort table:\n\n| A | B |\n|---|---|\n| 1 | 2 |' } });
    await replyIn(page, 1);
    await page.waitFor((s) => document.querySelector(`${s} .md-table.is-cut`), { message: 'the wide table marked cut' }, DIALOG);
    const tables = await page.evaluate((s) => [...document.querySelector(s).querySelectorAll('.offer-answer .md-table')].map((box) => {
      const hint = box.nextElementSibling;
      return {
        cut: box.classList.contains('is-cut'),
        mask: getComputedStyle(box).maskImage !== 'none' || getComputedStyle(box).webkitMaskImage !== 'none',
        hint: hint?.classList.contains('md-scroll-hint') ? [hint.textContent, getComputedStyle(hint).display !== 'none', hint.getAttribute('aria-hidden')] : null,
      };
    }), DIALOG);
    assert.deepEqual(tables, [
      { cut: true, mask: true, hint: ['Scroll sideways →', true, 'true'] },
      { cut: false, mask: false, hint: ['Scroll sideways →', false, 'true'] },
    ]);
    await close(page);
    assertNoJsErrors(page);
  });
});
