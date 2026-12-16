// Backend's answer to question 85 (relayed by the owner, 11 Nov 2026): GET /suggested_offerings takes
// ?place_id=<the business> (the sample label c:740 shows it), required, strictly ("without it 500 or 404"); another
// company's id is an authorisation error (not 2xx). So the page asks per business, and only for a business it knows
// is the user's. The analytics page: once GET /places has been read and the business on screen picked (never an id
// from the address that is not in that list); one GET per business while the page lives, a switch back draws from
// memory; a reply that comes after the user switched away waits for its business; Try again asks again for the
// business on screen only; nothing on hover or focus. The offers screen: once GET /places/:id has succeeded, so an id
// typed into the address that is not the user's never reaches /suggested_offerings. Data: the owner's WOLK
// (tests/e2e/wolk.js) with WOLK Soho (14) and WOLK Kiosk (15), the suggestions of tests/e2e/suggest.js; the offers
// screen on the mock's The Ned (company 2, place 12).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, makeJwt, uniq, TEST_TIMEOUT } from './fixture.js';
import { apiCalls, signIn, failOnce, until } from './ui.js';
import { wolkPage, settled, PHONE } from './wolk.js';
import { sug, SUGGESTED, SHOWN, suggestStub, askedPlace } from './suggest.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CARD = 'section.suggest-card';
const TOGGLE = `${CARD} button.suggest-toggle`;
// Build 55-41 (judgement call 55-41): with the two items of "This offer" the phone menu holds the card, the offer's two
// and the summary, so it folds (from 3 items) from its first drawing: a phone test opens it before using the card.
const unfold = (page) => page.evaluate(() => {
  const b = document.querySelector('aside.side button.side-toggle');
  if (b && b.getClientRects().length && b.getAttribute('aria-expanded') === 'false') b.click();
});
const PLACES = [{ id: 12, title: 'WOLK', category_id: 2 }, { id: 14, title: 'WOLK Soho', category_id: 2 }, { id: 15, title: 'WOLK Kiosk', category_id: 2 }];
const SOHO = [sug(20, 'Brunch on Sundays', 'Said of the Soho shop.', 24, { place_id: 14 }), sug(21, 'Wifi', 'Fast wifi.', 23, { place_id: 14 })];
const SOHO_SHOWN = ['Brunch on Sundays', 'Wifi'];
// What the server holds for the three businesses (WOLK Kiosk: nothing); a perPlace stub answers each its own.
const ROWS = [...SUGGESTED, ...SOHO];

// The place_id of every GET /suggested_offerings in the log since it was cleared (null: sent without it).
const asked = (page) => apiCalls(page, 'GET', /^\/suggested_offerings$/).map((c) => c.query.place_id ?? null);
const chips = (page) => page.evaluate((s) => [...document.querySelectorAll(`${s} button.suggest-chip`)].map((b) => b.textContent), CARD);
const chipsAre = (page, want, message) => page.waitFor((s, w) => JSON.stringify([...document.querySelectorAll(`${s} button.suggest-chip`)].map((b) => b.textContent)) === w,
  { message }, CARD, JSON.stringify(want));
const count = (page) => page.evaluate((s) => { const c = document.querySelector(`${s} .suggest-count`); return c && !c.hidden ? c.querySelector('.suggest-count-n').textContent : null; }, CARD);
const pickPlace = async (page, id) => {
  await page.evaluate((v) => { const s = document.querySelector('select[data-focus="hotel"]'); s.value = String(v); s.dispatchEvent(new Event('change', { bubbles: true })); }, id);
  await page.waitFor((v) => new URLSearchParams(location.search).get('place') === String(v), { message: `place ${id}` }, id);
};
const expand = async (page) => {
  if (await page.evaluate((tg) => document.querySelector(tg).getAttribute('aria-expanded'), TOGGLE) !== 'true') await page.click(TOGGLE);
};
// A reply held until released (`replied` once the stub has answered it).
const hold = () => {
  const h = { replied: false };
  h.p = new Promise((r) => { h.release = r; });
  return h;
};
// Opens the chip `title`'s detail (the card expanded first).
const openChip = async (page, title) => {
  await expand(page);
  const i = await page.evaluate((s, w) => [...document.querySelectorAll(`${s} ul.suggest-chips > li`)].findIndex((li) => li.querySelector('.suggest-chip')?.textContent === w), CARD, title);
  assert.ok(i >= 0, `chip ${title}`);
  await page.click(`${CARD} ul.suggest-chips > li:nth-child(${i + 1}) button.suggest-chip`);
  await page.waitFor((s, w) => document.querySelector(`${s} li.suggest-detail .suggest-title`)?.textContent === w, { message: `detail ${title}` }, CARD, title);
};
// The card as the review of 11 Nov 2026 reads it: every chip with its aria-expanded, the details, the loading line,
// the error block (its words and the connection line), the head's aria-expanded; `left`: where main starts (the menu
// and the panel push it right from 1024px).
const cardState = (page) => page.evaluate((s) => {
  const sec = document.querySelector(s);
  const left = Math.round(document.querySelector('main').getBoundingClientRect().left);
  if (!sec) return { left };
  return {
    left,
    chips: [...sec.querySelectorAll('button.suggest-chip')].map((b) => `${b.textContent}:${b.getAttribute('aria-expanded')}`),
    details: sec.querySelectorAll('li.suggest-detail').length,
    loading: sec.querySelector('.loading-line')?.textContent ?? null,
    error: sec.querySelector('.error-block') ? [sec.querySelector('.error-block p').textContent, sec.querySelector('.error-block .error-detail')?.textContent ?? null] : null,
    expanded: sec.querySelector('button.suggest-toggle').getAttribute('aria-expanded'),
  };
}, CARD);
const closed = (titles) => titles.map((x) => `${x}:false`);

// Company 2 signed in, then the offers screen of business `id` (`before(page, mock, token)` sets routes first); not
// waited for. The request log holds the offers screen's own requests only.
async function offersOf(fresh, t, { id = 12, before = null } = {}) {
  const ctx = await fresh(t);
  const token = await signIn(ctx, 2);
  if (before) await before(ctx.page, ctx.mock, token);
  ctx.page.requests.length = 0;
  await ctx.page.goto(`${ctx.mock.base}/admin/hotels/${id}/offers`);
  return { ...ctx, token };
}
const offersShown = (page) => page.waitFor(() => document.querySelector('.own-form:not(.own-rename) input') && !document.querySelector('main > .skeleton'), { message: 'offers screen' });
const suggestionsShown = (page) => page.waitFor(() => document.querySelector('section.suggest li.suggest-item, section.suggest .error-block'), { message: 'suggestions drawn' });

e2eSuite('e2e: suggestions asked per business (backend\'s answer to question 85, 11 Nov 2026: ?place_id= required)', (fresh) => {
  test('analytics, load: nothing asked before GET /places has replied; then exactly one GET ?place_id= of the business on screen (the address\'s, once the list shows it is the user\'s, not the list\'s first); the chart is drawn while that GET is held (it does not wait for it); nothing in the card until it replies', { timeout: TEST_TIMEOUT }, async (t) => {
    let releasePlaces, releaseSuggest;
    const placesHeld = new Promise((r) => { releasePlaces = r; });
    let placesGets = 0;
    const stub = suggestStub({ perPlace: true, body: ROWS });
    stub.gate = new Promise((r) => { releaseSuggest = r; });
    // WOLK Soho first in the list: the address picks WOLK.
    const places = async () => { placesGets += 1; await placesHeld; return { status: 200, body: [PLACES[1], PLACES[0], PLACES[2]] }; };
    const { page } = await wolkPage(fresh, t, { suggested: stub.handler, places, query: '?place=12&llm=1', wait: false });
    await until(() => placesGets === 1, 'GET /places sent');
    await sleep(400);
    assert.equal(stub.gets, 0, 'nothing before the page has read the user\'s businesses');
    releasePlaces();
    await settled(page);
    assert.deepEqual(stub.places, [12], 'one GET, for WOLK (the business on screen)');
    assert.ok(apiCalls(page, 'GET', /^\/analytics_data\.json$/).length > 0, 'the chart was loaded and drawn while the suggestions are held');
    assert.equal(await page.evaluate(() => document.querySelector('.suggest-card-slot').children.length), 0, 'nothing in the card while it loads');
    releaseSuggest();
    await chipsAre(page, SHOWN, 'WOLK\'s chips');
    await sleep(200);
    assert.deepEqual([stub.places, asked(page)], [[12], ['12']], 'still one, with ?place_id=12');
    assertNoJsErrors(page);
  });

  test('analytics: a business in the address that is not one of the user\'s → "Business not found", and nothing reaches /suggested_offerings', { timeout: TEST_TIMEOUT }, async (t) => {
    const stub = suggestStub({ perPlace: true, body: ROWS });
    const { page } = await wolkPage(fresh, t, { suggested: stub.handler, places: PLACES, query: '?place=99&llm=1', wait: false });
    await page.waitForText('Business not found');
    await sleep(400);
    assert.deepEqual([stub.gets, asked(page)], [0, []]);
    assertNoJsErrors(page);
  });

  test('analytics, a switch: to a business not asked yet → exactly one GET with its id, then its own chips (never the other\'s); none and no card for a business with nothing to suggest; back to one asked → no GET, drawn at once from memory; hover and focus anywhere → no GET', { timeout: TEST_TIMEOUT }, async (t) => {
    const stub = suggestStub({ perPlace: true, body: ROWS });
    const { page } = await wolkPage(fresh, t, { suggested: stub.handler, places: PLACES });
    await chipsAre(page, SHOWN, 'WOLK\'s chips');
    assert.deepEqual(stub.places, [12]);
    await pickPlace(page, 14);
    await chipsAre(page, SOHO_SHOWN, 'WOLK Soho\'s chips');
    assert.deepEqual(asked(page), ['14'], 'one GET for WOLK Soho');
    await pickPlace(page, 12);
    assert.deepEqual([await chips(page), await count(page)], [SHOWN, '5'], 'back on WOLK: from memory, at once');
    await pickPlace(page, 14);
    assert.deepEqual([await chips(page), await count(page)], [SOHO_SHOWN, '2']);
    await pickPlace(page, 15);
    await page.waitFor((s) => !document.querySelector(s), { message: 'WOLK Kiosk: nothing to suggest, no card' }, CARD);
    assert.deepEqual(asked(page), ['14', '15'], 'one GET for WOLK Kiosk');
    await pickPlace(page, 12);
    assert.deepEqual(await chips(page), SHOWN);
    await page.evaluate(() => {
      for (const b of document.querySelectorAll('button, a, select, [tabindex]')) {
        for (const type of ['pointerover', 'mouseover', 'mouseenter', 'mousemove']) b.dispatchEvent(new MouseEvent(type, { bubbles: true }));
        b.focus();
      }
    });
    await expand(page);
    await sleep(300);
    assert.deepEqual(asked(page), ['14', '15'], 'no GET on a switch back, a hover, a focus or the card opened');
    assert.deepEqual(stub.places, [12, 14, 15], 'one GET per business while the page lives');
    assertNoJsErrors(page);
  });

  test('analytics, a reply that comes after the user switched away is not drawn on the business on screen, and is used (no new GET) when the user switches back — the first load\'s reply, and a later business\'s', { timeout: TEST_TIMEOUT }, async (t) => {
    const held = new Map([[12, hold()], [15, hold()]]);
    const rows = [...ROWS, sug(30, 'Hot chocolate', 'Said of the kiosk.', 25, { place_id: 15 })];
    const stub = suggestStub({ perPlace: true, body: rows, answer: async (req) => {
      const h = held.get(askedPlace(req));
      if (h) { await h.p; h.replied = true; }
      return null;
    } });
    const { page } = await wolkPage(fresh, t, { suggested: stub.handler, places: PLACES });
    assert.deepEqual(stub.places, [12]);
    assert.equal(await page.evaluate(() => document.querySelector('.suggest-card-slot').children.length), 0, 'WOLK\'s reply on its way: nothing in the card');
    await pickPlace(page, 14);
    await chipsAre(page, SOHO_SHOWN, 'WOLK Soho\'s chips');
    held.get(12).release();
    await until(() => held.get(12).replied, 'WOLK\'s reply sent');
    await sleep(400);
    assert.deepEqual([await chips(page), await count(page)], [SOHO_SHOWN, '2'], 'WOLK\'s late reply is not drawn on WOLK Soho');
    await pickPlace(page, 12);
    assert.deepEqual([await chips(page), await count(page)], [SHOWN, '5'], 'back on WOLK: its reply, kept, drawn at once');
    assert.deepEqual(asked(page), ['14'], 'no GET for WOLK again');
    // A business left while its reply is on its way: WOLK Kiosk, then back to WOLK, then its reply.
    await pickPlace(page, 15);
    await until(() => stub.places.length === 3, 'WOLK Kiosk asked');
    await pickPlace(page, 12);
    assert.deepEqual(await chips(page), SHOWN);
    held.get(15).release();
    await until(() => held.get(15).replied, 'WOLK Kiosk\'s reply sent');
    await sleep(400);
    assert.deepEqual([await chips(page), await count(page)], [SHOWN, '5'], 'WOLK Kiosk\'s reply is not drawn on WOLK');
    await pickPlace(page, 15);
    assert.deepEqual([await chips(page), await count(page)], [['Hot chocolate'], '1'], 'back on WOLK Kiosk: its reply, at once');
    await sleep(200);
    assert.deepEqual(asked(page), ['14', '15']);
    assert.deepEqual(stub.places, [12, 14, 15], 'one GET per business');
    assertNoJsErrors(page);
  });

  test('analytics, Try again asks again for the business on screen only: WOLK Soho\'s failed load is kept through switches (no GET either way); its Try again sends exactly one GET ?place_id=14; WOLK is never asked again', { timeout: TEST_TIMEOUT }, async (t) => {
    let soho = 0;
    const stub = suggestStub({ perPlace: true, body: ROWS, answer: (req) => (askedPlace(req) === 14 && ++soho === 1 ? { status: 500, body: {} } : null) });
    const { page } = await wolkPage(fresh, t, { suggested: stub.handler, places: PLACES });
    await chipsAre(page, SHOWN, 'WOLK\'s chips');
    await pickPlace(page, 14);
    await page.waitFor((s) => document.querySelector(`${s} .error-block`), { message: 'WOLK Soho failed' }, CARD);
    assert.equal(await count(page), "couldn't load");
    await pickPlace(page, 12);
    assert.deepEqual([await chips(page), await count(page)], [SHOWN, '5'], 'WOLK from memory');
    await pickPlace(page, 14);
    assert.equal(await page.evaluate((s) => !!document.querySelector(`${s} .error-block`), CARD), true, 'WOLK Soho\'s failure from memory');
    assert.deepEqual(asked(page), ['14'], 'no GET on either switch');
    page.requests.length = 0;
    await expand(page);
    await page.click(`${CARD} .error-block button`);
    await chipsAre(page, SOHO_SHOWN, 'WOLK Soho\'s chips after Try again');
    assert.deepEqual(asked(page), ['14'], 'Try again: one GET, for WOLK Soho');
    await pickPlace(page, 12);
    assert.deepEqual(await chips(page), SHOWN);
    await sleep(200);
    assert.deepEqual(asked(page), ['14']);
    assert.deepEqual(stub.places, [12, 14, 14]);
    assertNoJsErrors(page);
  });

  // Review of 11 Nov 2026: a switch closes the open detail for real (the chips drawn again after a loading line or an
  // error were left aria-expanded=true with no detail); the card already drawn keeps its place with the loading line
  // while a business switched to for the first time is asked (the menu and the panel move only if it has nothing).
  test('analytics, a switch while a chip\'s detail is open (review of 11 Nov 2026): back on WOLK every chip closed and no detail — after a business whose reply is on its way and after one that failed; meanwhile the card keeps its place with "Loading suggestions…" (1280: the panel open, main does not move), and goes once a business with nothing to suggest replies', { timeout: TEST_TIMEOUT }, async (t) => {
    const held = new Map([[14, hold()], [16, hold()]]);
    const stub = suggestStub({ perPlace: true, body: ROWS, answer: async (req) => {
      const pid = askedPlace(req);
      if (pid === 15) return { status: 500, body: {} };
      const h = held.get(pid);
      if (h) { await h.p; h.replied = true; }
      return null;
    } });
    const { page } = await wolkPage(fresh, t, { suggested: stub.handler, places: [...PLACES, { id: 16, title: 'WOLK Express', category_id: 2 }] });
    await chipsAre(page, SHOWN, 'WOLK\'s chips');
    await openChip(page, 'Coffee');
    await sleep(300);
    let s = await cardState(page);
    assert.deepEqual([s.chips, s.details], [SHOWN.map((x) => `${x}:${x === 'Coffee'}`), 1]);
    const left = s.left;
    const loadingShown = () => page.waitFor((c) => document.querySelector(`${c} .loading-line`), { message: 'the loading line' }, CARD);
    // WOLK Soho: its reply held.
    await pickPlace(page, 14);
    await loadingShown();
    await sleep(300);
    s = await cardState(page);
    assert.deepEqual([s.loading, s.chips, s.details, s.expanded, s.left], ['Loading suggestions…', [], 0, 'true', left], 'the card keeps its place, the panel open, main where it was');
    await pickPlace(page, 12);
    s = await cardState(page);
    assert.deepEqual([s.chips, s.details], [closed(SHOWN), 0], 'back on WOLK after a business still loading: every chip closed');
    // WOLK Kiosk: its load fails.
    await openChip(page, 'Coffee');
    await pickPlace(page, 15);
    await page.waitFor((c) => document.querySelector(`${c} .error-block`), { message: 'WOLK Kiosk failed' }, CARD);
    await pickPlace(page, 12);
    s = await cardState(page);
    assert.deepEqual([s.chips, s.details], [closed(SHOWN), 0], 'back on WOLK after a failed business: every chip closed');
    held.get(14).release();
    await until(() => held.get(14).replied, 'WOLK Soho\'s reply sent');
    await sleep(300);
    await pickPlace(page, 14);
    s = await cardState(page);
    assert.deepEqual([s.chips, s.details], [closed(SOHO_SHOWN), 0], 'WOLK Soho\'s reply, kept');
    // WOLK Express: nothing to suggest, its reply held: the loading line in place, then no card, no menu, no panel.
    await pickPlace(page, 12);
    await openChip(page, 'Coffee');
    await pickPlace(page, 16);
    await loadingShown();
    await sleep(300);
    s = await cardState(page);
    assert.deepEqual([s.loading, s.details, s.left], ['Loading suggestions…', 0, left]);
    held.get(16).release();
    await page.waitFor((c) => !document.querySelector(c), { message: 'WOLK Express: nothing to suggest, no card' }, CARD);
    await sleep(300);
    s = await cardState(page);
    assert.ok(s.left < left, `no menu and no panel: main moves left (${left} → ${s.left})`);
    assert.deepEqual(stub.places, [12, 14, 15, 16], 'one GET per business');
    assertNoJsErrors(page);
  });

  // Review of 11 Nov 2026: the error is drawn per business (it was drawn once for whichever business failed first).
  test('analytics, two failed businesses (review of 11 Nov 2026): each shows its own failure — WOLK offline ("Check your internet connection."), WOLK Soho 500 (no such line) — through switches both ways, no GET; on a phone the card closed on one failure opens on a switch to the other', { timeout: TEST_TIMEOUT }, async (t) => {
    const stub = suggestStub({ perPlace: true, body: ROWS, answer: (req) => (askedPlace(req) === 12 ? { fail: true } : askedPlace(req) === 14 ? { status: 500, body: {} } : null) });
    const { page } = await wolkPage(fresh, t, { suggested: stub.handler, places: PLACES, viewport: PHONE });
    const offline = ["Couldn't load suggestions.", 'Check your internet connection.'];
    const server = ["Couldn't load suggestions.", null];
    await page.waitFor((c) => document.querySelector(`${c} .error-block`), { message: 'WOLK failed' }, CARD);
    let s = await cardState(page);
    assert.deepEqual([s.error, s.expanded], [offline, 'true'], 'a failure opens the card on a phone');
    await unfold(page); // build 55-41: the card opens inside the folded menu
    await page.click(TOGGLE);
    await pickPlace(page, 14);
    await page.waitFor((c) => document.querySelector(`${c} .error-block`) && !document.querySelector(`${c} .error-block .error-detail`), { message: 'WOLK Soho failed' }, CARD);
    s = await cardState(page);
    assert.deepEqual([s.error, s.expanded], [server, 'true']);
    for (const [id, want] of [[12, offline], [14, server]]) {
      await unfold(page);
      await page.click(TOGGLE);
      await pickPlace(page, id);
      s = await cardState(page);
      assert.deepEqual([s.error, s.expanded], [want, 'true'], `back on ${id}: its own failure, the card opened to show it`);
    }
    await sleep(200);
    assert.deepEqual(stub.places, [12, 14], 'no GET on a switch between failed businesses');
    assertNoJsErrors(page);
  });

  test('offers screen: nothing asked while GET /places/12 is on its way; once it has succeeded exactly one GET ?place_id=12, after it; a failed GET /places/12 sends none, the screen\'s Try again then one', { timeout: TEST_TIMEOUT }, async (t) => {
    let release;
    const held = new Promise((r) => { release = r; });
    let placeGets = 0;
    let { page } = await offersOf(fresh, t, {
      before: (p) => p.route(/\/api\/v2\/places\/12$/, async (req) => { if (req.method !== 'GET') return null; placeGets += 1; await held; return null; }),
    });
    await until(() => placeGets === 1 && apiCalls(page, 'GET', /^\/offerings$/).length === 1, 'the screen\'s two requests sent');
    await sleep(400);
    assert.deepEqual(asked(page), [], 'nothing before GET /places/12 has replied');
    release();
    await offersShown(page);
    await suggestionsShown(page);
    await sleep(200);
    const log = apiCalls(page, 'GET').map((c) => c.path);
    assert.deepEqual(asked(page), ['12'], 'one GET, for this business');
    assert.ok(log.indexOf('/suggested_offerings') > log.indexOf('/places/12'), `after GET /places/12 (${log.join(', ')})`);
    assert.equal(await page.evaluate(() => document.querySelectorAll('section.suggest li.suggest-item').length), 5);
    assertNoJsErrors(page);
    // GET /places/12 fails: no suggestions asked; the screen's Try again reads it, then asks once.
    ({ page } = await offersOf(fresh, t, { before: (p) => failOnce(p, /\/api\/v2\/places\/12$/, 'GET') }));
    await page.waitFor(() => document.querySelector('main > .error-block'), { message: 'the screen\'s load error' });
    await sleep(400);
    assert.deepEqual(asked(page), [], 'none after a failed GET /places/12');
    await page.click('main > .error-block button');
    await offersShown(page);
    await suggestionsShown(page);
    await sleep(200);
    assert.deepEqual(asked(page), ['12']);
    assertNoJsErrors(page);
  });

  test('offers screen: an id typed into the address that is not the user\'s never reaches /suggested_offerings — another company\'s business and an unknown one ("Business not found"), and one the server refuses as unauthorised (signed out)', { timeout: TEST_TIMEOUT }, async (t) => {
    const ctx = await fresh(t);
    const { page, mock } = ctx;
    const foreign = await mock.seedPlace(makeJwt(1), uniq('Company One Hotel'), ['Gym']);
    await signIn(ctx, 2);
    for (const id of [foreign.id, 999999]) {
      await page.goto(`${mock.base}/admin/hotels/${id}/offers`);
      await page.waitForText('Business not found');
      await sleep(300);
    }
    // Backend's answer of 11 Nov 2026: another company's id is an authorisation error (not 2xx).
    await page.route(/\/api\/v2\/places\/77$/, () => ({ status: 403, body: { error: 'Forbidden' } }));
    await page.goto(`${mock.base}/admin/hotels/77/offers`);
    await page.waitFor(() => document.querySelector('a[href="/users/sign_in"]'), { message: 'signed out' });
    await sleep(300);
    assert.deepEqual(apiCalls(page, null, /^\/suggested_offerings/), []);
    assertNoJsErrors(page);
  });
});
