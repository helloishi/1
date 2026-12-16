// Review b29 of package P3 (5 Nov 2026: the card "Suggested from AI answers" as chips in their own scroll): one test per
// confirmed bug, each failing on the P3 build (run with FRONT_DIR on the copy before the fixes). Data: the owner's WOLK
// (tests/e2e/wolk.js), the suggestions of tests/e2e/suggest.js; the offers screen on the mock's The Ned.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, TEST_TIMEOUT, webOff } from './fixture.js';
import { apiCalls, signIn } from './ui.js';
import { wolkPage, PHONE } from './wolk.js';
import { sug, SUGGESTED, SHOWN, RU, suggestStub } from './suggest.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CARD = 'section.suggest-card';
const TOGGLE = `${CARD} button.suggest-toggle`;
// Build 55-41 (judgement call 55-41): with the two items of "This offer" the phone menu holds the card, the offer's two
// and the summary, so it folds (from 3 items) from its first drawing: a phone test opens it before using the card.
const unfold = (page) => page.evaluate(() => {
  const b = document.querySelector('aside.side button.side-toggle');
  if (b && b.getClientRects().length && b.getAttribute('aria-expanded') === 'false') b.click();
});
const BOX = `${CARD} .suggest-scroll`;
const DETAIL_ADD = `${CARD} li.suggest-detail button.suggest-add`;
const calls = (page) => apiCalls(page).map((c) => `${c.method} ${c.path}`);
const cardDrawn = (page) => page.waitFor((s) => document.querySelector(`${s} button.suggest-chip, ${s} .error-block`), { message: 'card drawn' }, CARD);
const MANY = Array.from({ length: 180 }, (_, i) => sug(1000 + i, i % 2
  ? `Whole cheesecakes made to order for birthdays and weddings, delivered across London no. ${i}`
  : `Баскский чизкейк кусочками на вынос, с кофе от местной обжарки №${i}`, i % 3 ? RU : 'Guests mention it.', String(10 + (i % 18)).padStart(2, '0'), { created_at: new Date(Date.UTC(2026, 9, 1) + i * 60000).toISOString() }));
const MANY_NEWEST = MANY.slice().reverse().map((x) => x.title);
const chip = async (page, title) => {
  const i = await page.evaluate((s, w) => [...document.querySelectorAll(`${s} ul.suggest-chips > li`)].findIndex((li) => li.querySelector('.suggest-chip')?.textContent === w), CARD, title);
  assert.ok(i >= 0, `chip ${title}`);
  return `${CARD} ul.suggest-chips > li:nth-child(${i + 1}) button.suggest-chip`;
};
const openChip = async (page, title) => {
  await page.click(await chip(page, title));
  await page.waitFor((s, w) => document.querySelector(`${s} li.suggest-detail .suggest-title`)?.textContent === w, { message: `detail ${title}` }, CARD, title);
};
const focusOf = (page) => page.evaluate((tg) => {
  const ae = document.activeElement;
  return ae === document.querySelector(tg) ? 'toggle' : `${ae.tagName}.${ae.className}`;
}, TOGGLE);

e2eSuite('e2e: review b29 of package P3 (the card as chips in their own scroll)', (fresh) => {
  test('A1/V29-3 → 55-32: opened from the top of the page on a laptop (1280×800, 1024×768), the box is fully in the window (its bottom hairline in sight, the head too) — beside the left menu, so the page is not scrolled; under 1024 the page is scrolled to show it; no request; a failure that opens the card on load does not move the page', { timeout: TEST_TIMEOUT }, async (t) => {
    for (const viewport of [{ width: 1280, height: 800 }, { width: 1024, height: 768 }]) {
      const { page } = await wolkPage(fresh, t, { suggested: MANY, viewport });
      await cardDrawn(page);
      await page.evaluate(() => window.scrollTo(0, 0));
      page.requests.length = 0;
      await page.click(TOGGLE);
      await sleep(200);
      const g = await page.evaluate((b, tg) => {
        const r = document.querySelector(b).getBoundingClientRect(), h = document.querySelector(tg).getBoundingClientRect();
        return { boxBottom: Math.round(r.bottom), vh: innerHeight, headTop: Math.round(h.top), y: Math.round(scrollY) };
      }, BOX, TOGGLE);
      assert.ok(g.boxBottom <= g.vh, `${viewport.width}: the box ends in the window (${g.boxBottom} ≤ ${g.vh})`);
      assert.ok(g.headTop >= 0, `${viewport.width}: the head stays in sight (${g.headTop})`);
      // Owner's decision of 9 Nov 2026: from 1024px the box is a panel beside the left menu, in the window already.
      assert.equal(g.y, 0, `${viewport.width}: beside the left menu the page does not move`);
      assert.deepEqual(apiCalls(page), []);
      assertNoJsErrors(page);
    }
    // Under 1024 (the menu a line at the top of the page) a press leaves the box fully in view (the page is scrolled when it would not be).
    {
      const { page } = await wolkPage(fresh, t, { suggested: MANY, viewport: { width: 1000, height: 600 } });
      await cardDrawn(page);
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.click(TOGGLE);
      await sleep(200);
      const g = await page.evaluate((b, tg) => ({ boxBottom: Math.round(document.querySelector(b).getBoundingClientRect().bottom), vh: innerHeight,
        headTop: Math.round(document.querySelector(tg).getBoundingClientRect().top) }), BOX, TOGGLE);
      assert.ok(g.boxBottom <= g.vh && g.headTop >= 0, `1000: the box and its head in the window (${JSON.stringify(g)})`);
    }
    const stub = suggestStub({ answer: (req, n) => (n === 1 ? { status: 500, body: {} } : null) });
    const { page } = await wolkPage(fresh, t, { suggested: stub.handler, viewport: { width: 1000, height: 600 } });
    await cardDrawn(page);
    assert.equal(await page.evaluate(() => scrollY), 0, 'not on its own (only a press brings it into view)');
  });

  test('A2: Try again failing a second time keeps the focus on the card\'s head (it was dropped to <body>); on the offers screen on the section\'s heading', { timeout: TEST_TIMEOUT }, async (t) => {
    const stub = suggestStub({ answer: (req, n) => (n === 3 ? null : { status: 500, body: {} }) });
    let { page } = await wolkPage(fresh, t, { suggested: stub.handler });
    await cardDrawn(page);
    // 55-32: beside the left menu the failed item stays closed until it is pressed.
    await page.click(TOGGLE);
    await page.evaluate((s) => document.querySelector(`${s} .error-block button`).focus(), CARD);
    await page.press('Enter');
    await page.waitFor((s) => document.querySelector(`${s} .error-block`), { message: 'failed again' }, CARD);
    await sleep(150);
    assert.equal(await focusOf(page), 'toggle', 'the focus stays on the head');
    assert.equal(stub.gets, 2);
    // Offers screen (the mock's The Ned), the same path.
    const ctx = await fresh(t, { env: { SUGGESTED: 'error500' } });
    ({ page } = ctx);
    await signIn(ctx, 2);
    await page.goto(`${ctx.mock.base}/admin/hotels/12/offers`);
    await page.waitFor(() => document.querySelector('section.suggest .error-block'), { message: 'offers: failed' });
    await page.evaluate(() => document.querySelector('section.suggest .error-block button').focus());
    await page.press('Enter');
    await page.waitFor(() => document.querySelector('section.suggest .error-block') && !document.querySelector('section.suggest .loading-line'), { message: 'offers: failed again' });
    await sleep(150);
    assert.equal(await page.evaluate(() => document.activeElement?.id), 'suggest-title', 'the focus stays on the heading');
    assertNoJsErrors(page);
  });

  test('P3-B1: an Add that fails after its detail was closed (another chip pressed) is said in the status line at the top with its title — 422 with the server\'s words, 500 as "Couldn\'t add “X”."; the chip\'s detail shows it again when opened', { timeout: TEST_TIMEOUT }, async (t) => {
    for (const fail of [{ status: 422, body: { errors: { title: ['has already been taken'] } } }, { status: 500, body: {} }]) {
      let release;
      const gate = new Promise((r) => { release = r; });
      const offerings = async (req) => {
        if (req.method !== 'POST') return { status: 200, body: [{ id: 5, place_id: 12, title: 'cheesecake' }] };
        await gate;
        return fail;
      };
      const { page } = await wolkPage(fresh, t, { suggested: SUGGESTED, offerings });
      await cardDrawn(page);
      await page.click(TOGGLE);
      await openChip(page, SHOWN[0]);
      page.requests.length = 0;
      await page.click(DETAIL_ADD);
      await page.waitFor((s) => document.querySelector(s)?.textContent === 'Adding…', { message: 'adding' }, DETAIL_ADD);
      await openChip(page, SHOWN[1]);
      release();
      await page.waitFor((s) => document.querySelector(s).getAttribute('aria-disabled') === 'false', { message: 'settled' }, DETAIL_ADD);
      await sleep(100);
      const want = fail.status === 422 ? "Couldn't add “Basque cheesecake by the slice”. Title has already been taken" : "Couldn't add “Basque cheesecake by the slice”.";
      assert.equal(await page.evaluate((s) => document.querySelector(`${s} .suggest-status`).textContent, CARD), want, `${fail.status}: said at the top`);
      assert.deepEqual(calls(page), ['POST /offerings']);
      await openChip(page, SHOWN[0]);
      const d = await page.evaluate((s) => { const e = document.querySelector(`${s} li.suggest-detail .suggest-error`); return [e.hidden, e.textContent, document.querySelector(`${s} li.suggest-detail button.suggest-add`)?.textContent ?? null]; }, CARD);
      assert.deepEqual(d, fail.status === 422 ? [false, 'Title has already been taken', null] : [false, "Couldn't add “Basque cheesecake by the slice”.", 'Try again']);
      assertNoJsErrors(page);
    }
  });

  test('P3-B2: Esc after the box was scrolled away from the open chip gives the focus back to that chip in sight inside the box', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { suggested: MANY });
    await cardDrawn(page);
    await page.click(TOGGLE);
    await openChip(page, MANY_NEWEST[2]);
    await page.evaluate((b) => document.querySelector(b).focus(), BOX);
    await page.press('End');
    await page.waitFor((b) => { const x = document.querySelector(b); return Math.abs(x.scrollTop + x.clientHeight - x.scrollHeight) < 2; }, { message: 'at the end' }, BOX);
    await page.press('Escape');
    await sleep(100);
    const r = await page.evaluate((b) => {
      const box = document.querySelector(b).getBoundingClientRect(), f = document.activeElement.getBoundingClientRect();
      return [document.activeElement.textContent, f.top >= box.top - 1 && f.bottom <= box.bottom + 1];
    }, BOX);
    assert.deepEqual(r, [MANY_NEWEST[2], true]);
  });

  test('V29-1/V29-7: a box that can scroll is a tab stop and fades at its bottom until its end (at 375×812 too, where 8 chips ended flush on its hairline); a box where everything fits is no tab stop and has no fade', { timeout: TEST_TIMEOUT }, async (t) => {
    const state = (page) => page.evaluate((b) => { const x = document.querySelector(b); return [x.getAttribute('tabindex'), x.classList.contains('is-more'), getComputedStyle(x, '::after').content]; }, BOX);
    for (const viewport of [PHONE, undefined]) {
      // The card in the menu as it is without "From your website" (behind WEB_OFFERINGS: with it, WOLK, which has no
      // website, gets that item too and the phone's menu folds at 3 items; e2e/web-offerings-55-39.test.js pins that).
      const { page } = await wolkPage(webOff(fresh), t, { suggested: MANY, viewport });
      await cardDrawn(page);
      await unfold(page);
      await page.click(TOGGLE);
      await sleep(100);
      assert.deepEqual(await state(page), ['0', true, '""'], 'scrollable: a tab stop, the fade');
      await page.evaluate((b) => { const x = document.querySelector(b); x.scrollTop = x.scrollHeight; }, BOX);
      await page.waitFor((b) => !document.querySelector(b).classList.contains('is-more'), { message: 'no fade at the end' }, BOX);
      assertNoJsErrors(page);
    }
    const { page } = await wolkPage(fresh, t, { suggested: SUGGESTED });
    await cardDrawn(page);
    await page.click(TOGGLE);
    await sleep(100);
    assert.deepEqual(await state(page), [null, false, 'none'], 'five that fit: no tab stop, no fade');
    assertNoJsErrors(page);
  });

  test('P3-B3/V29-6: a chip\'s and an Add\'s focus ring fit inside the box\'s padding (not clipped); the last chip\'s detail draws no second rule over the box\'s bottom hairline', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { suggested: SUGGESTED });
    await cardDrawn(page);
    await page.click(TOGGLE);
    const ring = () => page.evaluate((b) => {
      const el = document.activeElement, cs = getComputedStyle(el), box = document.querySelector(b).getBoundingClientRect(), r = el.getBoundingClientRect();
      const out = parseFloat(cs.outlineWidth) + parseFloat(cs.outlineOffset);
      return { left: r.left - out >= box.left - 0.5, right: r.right + out <= box.right + 0.5 };
    }, BOX);
    await page.evaluate((s) => document.querySelector(`${s} button.suggest-chip`).focus(), CARD);
    await page.press('Enter');
    await page.press('Escape');
    assert.deepEqual(await ring(), { left: true, right: true }, 'chip');
    await page.click(await chip(page, SHOWN.at(-1)));
    await page.evaluate((s) => document.querySelector(s).focus(), DETAIL_ADD);
    await page.press('Tab', { shift: true });
    await page.press('Tab');
    assert.deepEqual(await ring(), { left: true, right: true }, 'Add');
    assert.equal(await page.evaluate((s) => getComputedStyle(document.querySelector(`${s} li.suggest-detail`)).borderBottomWidth, CARD), '0px');
    assertNoJsErrors(page);
  });
});
