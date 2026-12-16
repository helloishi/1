// Owner's decision of 9 Nov 2026 (build 55-32): the left menu "Insights", its first item "Suggested from AI answers".
// From 1024px the menu is fixed at the left of the window (200px); its item opens a panel beside it (360px, Close ✕, Esc
// closes) and the page moves right to make room — nothing is covered. Under 1024px the menu is a line at the top of the
// page and the item opens downwards. No suggestions → no menu (CSS :has), so no empty menu and no gap. Owner's decision
// 77 (11 Nov 2026, build 55-36 P6): the menu shows whenever a business is open, with its other items: "Summary of AI
// answers" whenever a question is chosen (decision 79, build 55-37 P7) and "Why am I not in AI answers?" (decision 81
// revised, 11 Nov 2026, evening: only while step 4 shows answers and none gives the business a position, noneRanked;
// tests/e2e/insights-menu.test.js); only a menu with no item at all is not drawn. Data: the owner's WOLK
// (tests/e2e/wolk.js: ChatGPT ranks it on question 31, Claude never names it), the suggestions of tests/e2e/suggest.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, TEST_TIMEOUT, webOff } from './fixture.js';
import { apiCalls } from './ui.js';
import { wolkPage, PHONE } from './wolk.js';
import { sug, SUGGESTED, SHOWN, suggestStub } from './suggest.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CARD = 'section.suggest-card';
const TOGGLE = `${CARD} button.suggest-toggle`;
const CLOSE = `${CARD} button.suggest-close`;
// Build 55-41 (judgement call 55-41): the items of "This offer" (whenever an offer is chosen) come before the
// question's; with them the phone menu folds from 3 items, so a phone test opens it first.
const OFFER = ['How AI answers see this offer', 'How each AI sees this offer'];
const unfold = (page) => page.evaluate(() => {
  const b = document.querySelector('aside.side button.side-toggle');
  if (b && b.getClientRects().length && b.getAttribute('aria-expanded') === 'false') b.click();
});
const cardDrawn = (page) => page.waitFor((s) => document.querySelector(`${s} button.suggest-chip, ${s} .error-block`), { message: 'card drawn' }, CARD);
const geo = (page) => page.evaluate((s) => {
  const box = (sel) => { const e = document.querySelector(sel); if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; };
  const side = document.querySelector('aside.side');
  const ae = document.activeElement;
  return {
    side: side ? [getComputedStyle(side).display, getComputedStyle(side).position] : null, sideBox: box('aside.side'),
    title: document.querySelector('aside.side .side-title')?.textContent ?? null,
    panel: box(`${s} .suggest-body`), close: box(`${s} button.suggest-close`), main: box('main'),
    expanded: document.querySelector(`${s} button.suggest-toggle`)?.getAttribute('aria-expanded') ?? null,
    wide: document.documentElement.scrollWidth <= innerWidth,
    focus: ae?.matches?.(`${s} button.suggest-toggle`) ? 'toggle' : ae?.matches?.(`${s} button.suggest-close`) ? 'close' : ae?.tagName ?? null,
  };
}, CARD);

e2eSuite('e2e: the left menu "Insights" (owner\'s decision of 9 Nov 2026, build 55-32)', (withGate) => {
  // Build 55-39: this file pins the menu (its items, their order, the phone's fold from 3 items, the header) as it is
  // without "From your website", which sits behind the release gate WEB_OFFERINGS (texts.js): every test runs with the
  // gate off (webOff: the mock serves texts.js with it false), so it holds for either release value. The menu with that
  // item (after the card in "Your business", for a business without a website too, and the fold counting it):
  // e2e/web-offerings-55-39.test.js.
  const fresh = webOff(withGate);

  test('1280: the menu fixed at the left (200px), "Insights" over its item; the item opens a 360px panel beside it with Close ✕, the page moves right (nothing covered); Close closes it, the focus back on the item; no request', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { suggested: SUGGESTED });
    await cardDrawn(page);
    let g = await geo(page);
    assert.deepEqual([g.side, g.sideBox[0], g.sideBox[2], g.title, g.panel, g.expanded], [['block', 'fixed'], 0, 200, 'Insights', null, 'false']);
    assert.ok(g.main[0] >= 200, `the page starts right of the menu (${g.main[0]})`);
    const closedLeft = g.main[0];
    page.requests.length = 0;
    await page.click(TOGGLE);
    await sleep(200);
    g = await geo(page);
    assert.equal(g.expanded, 'true');
    assert.deepEqual([g.panel[0], g.panel[2]], [200, 360], 'the panel right beside the menu');
    assert.ok(g.main[0] >= 560, `the page moved right of the panel (${g.main[0]}, was ${closedLeft})`);
    assert.equal(g.wide, true, 'no sideways scroll');
    assert.ok(g.close, 'Close shown in the panel');
    assert.equal(await page.evaluate((c) => document.querySelector(c).textContent, CLOSE), 'Close', 'its text is the word alone (✕ drawn by CSS)');
    assert.equal(await page.evaluate((c) => getComputedStyle(document.querySelector(`${c} .dialog-close-x`), '::before').content, CLOSE), '"✕"');
    await page.click(CLOSE);
    await sleep(200);
    g = await geo(page);
    assert.deepEqual([g.expanded, g.panel, g.main[0], g.focus], ['false', null, closedLeft, 'toggle'], 'closed, the page back, the focus on the item');
    assert.deepEqual(apiCalls(page), [], 'opening and closing ask nothing');
    assertNoJsErrors(page);
  });

  test('Esc: in the panel it closes it (the focus back on the item); with a chip\'s detail open the first Esc closes the detail only', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { suggested: SUGGESTED });
    await cardDrawn(page);
    await page.click(TOGGLE);
    const i = await page.evaluate((s, w) => [...document.querySelectorAll(`${s} ul.suggest-chips > li`)].findIndex((li) => li.querySelector('.suggest-chip')?.textContent === w), CARD, SHOWN[0]);
    await page.click(`${CARD} ul.suggest-chips > li:nth-child(${i + 1}) button.suggest-chip`);
    await page.waitFor((s) => document.querySelector(`${s} li.suggest-detail`), { message: 'detail' }, CARD);
    await page.press('Escape');
    await sleep(100);
    assert.deepEqual(await page.evaluate((s) => [!!document.querySelector(`${s} li.suggest-detail`), document.querySelector(`${s} button.suggest-toggle`).getAttribute('aria-expanded'), document.activeElement?.textContent],
      CARD), [false, 'true', SHOWN[0]], 'the detail closed, the panel open, the focus on its chip');
    await page.press('Escape');
    await sleep(100);
    const g = await geo(page);
    assert.deepEqual([g.expanded, g.panel, g.focus], ['false', null, 'toggle']);
    assertNoJsErrors(page);
  });

  test('no suggestions: no card; the menu still there with its other items — the summary item whenever a question is chosen (decision 79, build 55-37), the why item where step 4 shows answers none of which gives WOLK a position (decisions 77 and 81 revised, 11 Nov 2026) —, the page right of it; a switch to a business with nothing to suggest and no question while the panel is open leaves no empty menu and no gap, back again the menu returns (one GET per business, 11 Nov 2026)', { timeout: TEST_TIMEOUT }, async (t) => {
    // The page centred in the window, as with no menu: (1280 − 1120) / 2, plus its own 16px side.
    const usual = (1280 - 1120) / 2 + 16;
    const items = (p) => p.evaluate(() => [...document.querySelectorAll('aside.side button.side-item')].filter((b) => b.getClientRects().length).map((b) => b.textContent));
    let { page } = await wolkPage(fresh, t, { suggested: [] });
    await sleep(300);
    let g = await geo(page);
    assert.deepEqual([g.side, g.sideBox[2], g.title, g.expanded], [['block', 'fixed'], 200, 'Insights', null], 'ChatGPT ranks WOLK on question 31, nothing to suggest: the menu, no card');
    assert.deepEqual(await items(page), [...OFFER, 'Summary of AI answers'], 'a question is chosen: the summary item alone (after the offer\'s two)');
    assert.ok(g.main[0] >= 200, `the page right of the menu (${g.main[0]})`);
    // Claude alone: none of its answers to question 31 names WOLK.
    ({ page } = await wolkPage(fresh, t, { suggested: [], query: '?place=12&llm=2' }));
    await sleep(300);
    g = await geo(page);
    assert.deepEqual([g.side, g.sideBox[2], g.title, g.expanded], [['block', 'fixed'], 200, 'Insights', null], 'decision 77: the menu, no card');
    assert.deepEqual(await items(page), [...OFFER, 'Summary of AI answers', 'Why am I not in AI answers?']);
    assert.ok(g.main[0] >= 200, `the page right of the menu (${g.main[0]})`);
    const stub = suggestStub({ perPlace: true, body: [...SUGGESTED, sug(20, 'Brunch on Sundays', 'Said of the Soho shop.', 24, { place_id: 14 })] });
    const places = [{ id: 12, title: 'WOLK', category_id: 2 }, { id: 15, title: 'WOLK Kiosk', category_id: 2 }];
    ({ page } = await wolkPage(fresh, t, { suggested: stub.handler, places }));
    await cardDrawn(page);
    await page.click(TOGGLE);
    await sleep(200);
    const pick = async (id) => {
      await page.evaluate((v) => { const s = document.querySelector('select[data-focus="hotel"]'); s.value = String(v); s.dispatchEvent(new Event('change', { bubbles: true })); }, id);
      await page.waitFor((v) => new URLSearchParams(location.search).get('place') === String(v), { message: `place ${id}` }, id);
      await sleep(300);
    };
    await pick(15);
    await page.waitFor(() => !document.querySelector('section.suggest-card'), { message: 'WOLK Kiosk answered' });
    g = await geo(page);
    assert.deepEqual([g.side?.[0], g.main[0]], ['none', usual], 'WOLK Kiosk has nothing to suggest and no question (no offer): no menu, no gap');
    await pick(12);
    g = await geo(page);
    assert.equal(g.side?.[0], 'block', 'back on WOLK: the menu again');
    assert.ok(g.main[0] >= 200);
    // Backend's answer to question 85 (11 Nov 2026): ?place_id= is required, so one GET per business; back on WOLK
    // the menu is drawn from memory.
    assert.deepEqual(stub.places, [12, 15], 'one GET per business, none on the switch back');
    assertNoJsErrors(page);
  });

  test('under 1024: the menu is a line at the top of the page (not fixed), the item opens downwards, no Close, Esc leaves it open; a window narrowed while Close had the focus gives it to the item', { timeout: TEST_TIMEOUT }, async (t) => {
    for (const viewport of [{ width: 1000, height: 800 }, PHONE]) {
      const { page } = await wolkPage(fresh, t, { suggested: SUGGESTED, viewport });
      await cardDrawn(page);
      let g = await geo(page);
      assert.deepEqual(g.side, ['block', 'static'], `${viewport.width}: in the page`);
      assert.ok(g.main[1] >= g.sideBox[1] + g.sideBox[3] - 1, `${viewport.width}: the page under the menu`);
      await unfold(page);
      await page.click(TOGGLE);
      await sleep(200);
      g = await geo(page);
      assert.equal(g.expanded, 'true');
      assert.equal(g.close, null, `${viewport.width}: no Close (the item closes it)`);
      assert.ok(g.panel[1] >= g.sideBox[1] && g.main[1] >= g.panel[1] + g.panel[3] - 1, `${viewport.width}: opens downwards, the page under it`);
      assert.equal(g.wide, true);
      await page.press('Escape');
      await sleep(100);
      assert.equal((await geo(page)).expanded, 'true', 'Esc is for the panel beside the menu only');
      assertNoJsErrors(page);
    }
    const { page } = await wolkPage(fresh, t, { suggested: SUGGESTED, viewport: { width: 1280, height: 900 } });
    await cardDrawn(page);
    await page.click(TOGGLE);
    await page.evaluate((c) => document.querySelector(c).focus(), CLOSE);
    assert.equal((await geo(page)).focus, 'close');
    await page.setViewport(1000, 900);
    await page.waitFor(() => !window.matchMedia('(min-width: 1024px)').matches, { message: 'narrowed' });
    await sleep(200);
    assert.equal((await geo(page)).focus, 'toggle', 'the focus on the item, not dropped to the page');
    assertNoJsErrors(page);
  });

  test('widths 1024–1700, the panel open and closed: nothing overlaps (the page right of the menu / panel), no sideways scroll', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { suggested: SUGGESTED, viewport: { width: 1024, height: 900 } });
    await cardDrawn(page);
    for (const open of [false, true]) {
      if (open) await page.click(TOGGLE);
      for (const w of [1024, 1100, 1280, 1366, 1440, 1700]) {
        await page.setViewport(w, 900);
        await sleep(250);
        const g = await geo(page);
        const edge = open ? g.panel[0] + g.panel[2] : g.sideBox[0] + g.sideBox[2];
        assert.ok(g.main[0] >= edge, `${w} ${open ? 'open' : 'closed'}: the page (${g.main[0]}) right of ${edge}`);
        assert.equal(g.wide, true, `${w} ${open ? 'open' : 'closed'}: no sideways scroll`);
        const overlap = await page.evaluate(() => {
          const r = (e) => e.getBoundingClientRect();
          const cols = [...document.querySelectorAll('.analytics > *')].filter((e) => e.getClientRects().length).map(r);
          return cols.some((a, i) => cols.some((b, j) => j > i && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1));
        });
        assert.equal(overlap, false, `${w} ${open ? 'open' : 'closed'}: the page's columns do not overlap`);
      }
    }
    assertNoJsErrors(page);
  });
});
