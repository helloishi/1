// Owner's decision (2) of 5 Nov 2026: "Suggested from AI answers" as a card under step 1 of the analytics page (in
// step 1's column, under "Edit what you offer"), moved out of "Who else gets named". Package P3 (owner's decision of
// 5 Nov 2026, after a real business with 180 suggestions): one closed line "Suggested from AI answers · N" on every
// width; pressed, every suggestion is a chip in a box that scrolls on its own; a chip opens its detail (title, quote,
// Add) right after it, one at a time, Esc closes it; Add is one POST /offerings + one GET /offerings, step 1 redrawn,
// the chip goes (N-1) and a status line at the top says where it went. One GET /suggested_offerings?place_id= per
// business while the page lives (backend's answer to question 85, 11 Nov 2026: the param is required, strictly): the
// business on screen on load, a business switched to for the first time; a switch back draws from memory (the rules
// in detail: tests/e2e/suggest-per-place.test.js). Data: the owner's WOLK (tests/e2e/wolk.js), the suggestions of
// tests/e2e/suggest.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, TEST_TIMEOUT, webOff } from './fixture.js';
import { apiCalls } from './ui.js';
import { wolkPage, settled, PHONE } from './wolk.js';
import { sug, SUGGESTED, SHOWN, RU, suggestStub } from './suggest.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CARD = 'section.suggest-card';
const TOGGLE = `${CARD} button.suggest-toggle`;
// Build 55-41 (judgement call 55-41): with the two items of "This offer" (whenever an offer is chosen) the phone menu
// holds the card, the offer's two and the summary, so it folds (from 3 items): a phone test opens it first.
const unfold = (page) => page.evaluate(() => {
  const b = document.querySelector('aside.side button.side-toggle');
  if (b && b.getClientRects().length && b.getAttribute('aria-expanded') === 'false') b.click();
});
const DETAIL_ADD = `${CARD} li.suggest-detail button.suggest-add`;
const calls = (page) => apiCalls(page).map((c) => `${c.method} ${c.path}`);
const posts = (page) => page.requests.filter((r) => r.method === 'POST' && /\/api\/v2\/offerings$/.test(r.url)).map((r) => r.postData);
const step1 = (page) => page.evaluate(() => [...document.querySelectorAll('[data-focus^="offering-"]')].map((b) => `${b.textContent}${b.getAttribute('aria-pressed') === 'true' ? '*' : ''}`));
const cardDrawn = (page) => page.waitFor((s) => document.querySelector(`${s} button.suggest-chip, ${s} .error-block`), { message: 'card drawn' }, CARD);
// A long list of WOLK's (place 12): Russian and English titles, some long enough to wrap inside their chip.
const MANY = Array.from({ length: 180 }, (_, i) => sug(1000 + i, i % 2
  ? `Whole cheesecakes made to order for birthdays and weddings, delivered across London no. ${i}`
  : `Баскский чизкейк кусочками на вынос, с кофе от местной обжарки №${i}`, i % 3 ? RU : 'Guests mention it.', String(10 + (i % 18)).padStart(2, '0'), { created_at: new Date(Date.UTC(2026, 9, 1) + i * 60000).toISOString() }));
const MANY_NEWEST = MANY.slice().reverse().map((x) => x.title);

// Everything the card shows.
const readCard = (page) => page.evaluate((s) => {
  const sec = document.querySelector(s);
  if (!sec) return null;
  const b = sec.querySelector('button.suggest-toggle'), body = sec.querySelector('.suggest-body'), count = sec.querySelector('.suggest-count');
  const det = sec.querySelector('li.suggest-detail');
  const ae = document.activeElement;
  const chipOf = (li) => li?.querySelector('.suggest-chip')?.textContent ?? null;
  let focus = ae?.textContent ?? null;
  if (ae?.classList.contains('suggest-chip')) focus = ['chip', ae.textContent];
  else if (ae && det?.contains(ae)) focus = ['detail', ae.textContent];
  else if (ae?.classList.contains('suggest-status')) focus = ['status', ae.textContent];
  else if (ae === b) focus = ['toggle'];
  const btn = det?.querySelector('button.suggest-add');
  const q = det?.querySelector('blockquote.suggest-quote');
  const err = det?.querySelector('.suggest-error');
  return {
    // Build 55-39 P4 (function "menuIA"): the card's head is an h4 under the group label "Your business" (h3).
    head: sec.querySelector('h4').textContent,
    name: sec.querySelector('.suggest-toggle-name')?.textContent ?? null,
    count: count.hidden ? null : count.querySelector('.suggest-count-n').textContent,
    expanded: b.getAttribute('aria-expanded'),
    controls: document.getElementById(b.getAttribute('aria-controls')) === body,
    bodyShown: !body.hidden && getComputedStyle(body).display !== 'none',
    // Owner's decision of 9 Nov 2026 (55-32): the card is the first item of the left menu "Insights".
    inStep1: sec.closest('aside.side') ? 'side' : sec.closest('section.col')?.getAttribute('aria-labelledby') ?? null,
    // 55-49: the facts item stands before it (FACTS_PLACE 'workspace'); under the group's label either way.
    after: (sec.parentElement.previousElementSibling?.matches('.facts-card-slot') ? sec.parentElement.previousElementSibling : sec.parentElement).previousElementSibling?.textContent ?? null,
    intro: sec.querySelector('.suggest-intro')?.textContent ?? null,
    more: sec.querySelector('.suggest-more')?.textContent ?? null,
    loading: sec.querySelector('.loading-line')?.textContent ?? null,
    error: sec.querySelector('.error-block p')?.textContent ?? null,
    errorDetail: sec.querySelector('.error-block .error-detail')?.textContent ?? null,
    chips: [...sec.querySelectorAll('button.suggest-chip')].map((x) => x.textContent),
    open: [...sec.querySelectorAll('button.suggest-chip[aria-expanded="true"]')].map((x) => x.textContent),
    details: sec.querySelectorAll('li.suggest-detail').length,
    detail: det ? {
      title: det.querySelector('.suggest-title').textContent,
      quote: q ? [q.textContent, q.getAttribute('lang')] : null,
      button: btn ? [btn.textContent, btn.getAttribute('aria-disabled'), btn.getAttribute('aria-label')] : null,
      error: err.hidden ? null : err.textContent,
      afterChip: chipOf(det.previousElementSibling),
      controlled: det.previousElementSibling?.querySelector('.suggest-chip')?.getAttribute('aria-controls') === det.id,
    } : null,
    status: sec.querySelector('.suggest-status')?.textContent ?? null,
    statusRole: sec.querySelector('.suggest-status')?.getAttribute('role') ?? null,
    statusFirst: body.firstElementChild?.classList.contains('suggest-status') ?? null,
    focus,
  };
}, CARD);
// The chip titled `title` (as a selector, by its item's place in the list).
const chip = async (page, title) => {
  const i = await page.evaluate((s, w) => [...document.querySelectorAll(`${s} ul.suggest-chips > li`)].findIndex((li) => li.querySelector('.suggest-chip')?.textContent === w), CARD, title);
  assert.ok(i >= 0, `chip ${title}`);
  return `${CARD} ul.suggest-chips > li:nth-child(${i + 1}) button.suggest-chip`;
};
const expand = async (page) => {
  if (await page.evaluate((tg) => document.querySelector(tg).getAttribute('aria-expanded'), TOGGLE) !== 'true') await page.click(TOGGLE);
};
// Opens the chip `title`'s detail (the card expanded first).
const openChip = async (page, title) => {
  await expand(page);
  if (await page.evaluate((s, w) => document.querySelector(`${s} li.suggest-detail .suggest-title`)?.textContent === w, CARD, title)) return;
  await page.click(await chip(page, title));
  await page.waitFor((s, w) => document.querySelector(`${s} li.suggest-detail .suggest-title`)?.textContent === w, { message: `detail ${title}` }, CARD, title);
};
const addFrom = async (page, title) => {
  await openChip(page, title);
  await page.click(DETAIL_ADD);
};
// GET and POST /offerings against a list that grows; `post(req, n)` may answer instead (n: the POST's number).
function offeringsStub({ post = null, list = [{ id: 5, place_id: 12, title: 'cheesecake' }] } = {}) {
  let n = 0;
  return {
    list,
    handler: async (req) => {
      if (req.method !== 'POST') return { status: 200, body: list };
      n += 1;
      const custom = post ? await post(req, n) : null;
      if (custom) return custom;
      const { offering } = JSON.parse(req.postData);
      const rec = { id: 100 + n, place_id: offering.place_id, title: offering.title, created_at: '2026-10-23T10:00:00Z', updated_at: '2026-10-23T10:00:00Z' };
      list.push(rec);
      return { status: 201, body: rec };
    },
  };
}
const open = async (page, sel) => {
  await page.click(sel);
  await page.waitFor(() => document.querySelector('dialog.sheet-dialog')?.open, { message: 'sheet open' });
};
const closeSheet = async (page) => {
  await page.press('Escape');
  await page.waitFor(() => !document.querySelector('dialog.sheet-dialog'), { message: 'sheet closed' });
};
const pickPlace = async (page, id) => {
  await page.evaluate((v) => { const s = document.querySelector('select[data-focus="hotel"]'); s.value = String(v); s.dispatchEvent(new Event('change', { bubbles: true })); }, id);
  await page.waitFor((v) => new URLSearchParams(location.search).get('place') === String(v), { message: `place ${id}` }, id);
};

e2eSuite('e2e: the card "Suggested from AI answers" under step 1 (owner\'s decision (2) of 5 Nov 2026; chips in their own scroll, package P3)', (fresh) => {
  test('load: exactly one GET /suggested_offerings?place_id=12 (the business on screen), with the page\'s own loads (the chart does not wait for it); nothing drawn until it replies; then one closed line in step 1\'s column under "Edit what you offer" on a desktop too ("Suggested from AI answers · 5", aria-expanded=false); pressed: every suggestion a chip, newest first, no "Show all"; no request on expand, a chip, hover, focus, a switch, "Who else gets named", the matrix or the editor', { timeout: TEST_TIMEOUT }, async (t) => {
    let release;
    const stub = suggestStub();
    stub.gate = new Promise((r) => { release = r; });
    const { page } = await wolkPage(fresh, t, { suggested: stub.handler });
    assert.equal(stub.gets, 1, 'asked once, with the page\'s loads; the chart is drawn while it is held');
    assert.deepEqual(stub.places, [12], '11 Nov 2026: ?place_id= of the business on screen');
    assert.equal(await page.evaluate(() => [document.querySelectorAll('section.suggest-card, .suggest-card-slot *').length, !!document.querySelector('.suggest-card-slot')].join()), '0,true', 'nothing while it loads');
    release();
    await cardDrawn(page);
    let r = await readCard(page);
    // Build 55-39 P4 (owner's question 8): the first item of the group "Your business"; readers hear ", 5 suggestions".
    assert.deepEqual([r.name, r.count, r.expanded, r.controls, r.bodyShown, r.inStep1, r.after], ['Suggested from AI answers', '5', 'false', true, false, 'side', 'Your business'], 'P3: closed on a desktop too (owner question 61); 55-32: the left menu\'s first item, under "Your business" since 55-39');
    assert.equal(r.head, 'Suggested from AI answers, 5 suggestions', 'review b28 A11Y-1: ", " for screen readers before the count; 55-39 P4: ", 5 suggestions"');
    const closedH = await page.evaluate((s) => Math.round(document.querySelector(s).getBoundingClientRect().height), CARD);
    assert.equal(closedH, 64, 'the closed item: the words on two lines in the 200px menu (55-32; review b28 V4)');
    page.requests.length = 0;
    await page.click(TOGGLE);
    r = await readCard(page);
    assert.deepEqual([r.expanded, r.bodyShown, r.chips, r.open, r.details, r.more, r.intro], ['true', true, SHOWN, [], 0, null, null], 'every suggestion a chip, newest first; no "Show all", no intro');
    assert.deepEqual([r.statusRole, r.statusFirst, r.status], ['status', true, ''], 'the status line at the top of the block, quiet until an Add');
    assert.deepEqual(r.focus, ['toggle']);
    // The look: hairlines, no box, never the accent; chips in a thin frame, ink words; the open one in ink.
    await page.click(await chip(page, SHOWN[0]));
    const look = await page.evaluate((s) => {
      const sec = document.querySelector(s), q = sec.querySelector('blockquote.suggest-quote'), title = sec.querySelector('li.suggest-detail .suggest-title');
      const probe = (v) => { const e = document.createElement('div'); e.style.color = `var(${v})`; document.body.append(e); const c = getComputedStyle(e).color; e.remove(); return c; };
      const accent = probe('--accent'), ink = probe('--ink');
      const cs = getComputedStyle(sec);
      const colors = [...sec.querySelectorAll('*')].flatMap((x) => { const c = getComputedStyle(x); return [c.color, c.borderTopColor, c.borderLeftColor, c.backgroundColor]; });
      const chip = getComputedStyle(sec.querySelector('button.suggest-chip[aria-expanded="false"]')), on = getComputedStyle(sec.querySelector('button.suggest-chip[aria-expanded="true"]'));
      const box = getComputedStyle(sec.querySelector('.suggest-scroll'));
      return { accent: colors.includes(accent) || cs.borderTopColor === accent, box: [cs.borderLeftWidth, cs.borderRightWidth, cs.backgroundColor],
        rule: cs.borderTopWidth, smaller: parseFloat(getComputedStyle(q).fontSize) < parseFloat(getComputedStyle(title).fontSize),
        chip: [chip.borderTopWidth, chip.color === ink, chip.backgroundColor], on: on.backgroundColor === ink,
        scroll: [box.overflowY, box.overscrollBehaviorY, box.borderTopWidth, box.borderBottomWidth] };
    }, CARD);
    // 55-32: an item of the left menu, under its title "Insights": no hairline of its own over it.
    assert.deepEqual(look, { accent: false, box: ['0px', '0px', 'rgba(0, 0, 0, 0)'], rule: '0px', smaller: true,
      chip: ['1px', true, 'rgba(0, 0, 0, 0)'], on: true, scroll: ['auto', 'contain', '1px', '1px'] });
    r = await readCard(page);
    assert.deepEqual(r.detail, { title: SHOWN[0], quote: [RU, 'ru'], button: ['Add', 'false', 'Add “Basque cheesecake by the slice” to what you offer'], error: null, afterChip: SHOWN[0], controlled: true });
    await page.click(await chip(page, 'Delivery'));
    assert.equal((await readCard(page)).detail.quote, null, 'no argumentation: no quote');
    // Hover and focus anywhere, a question, an assistant, the dialogs: no GET /suggested_offerings.
    await page.evaluate(() => {
      for (const b of document.querySelectorAll('button, a, select')) {
        for (const type of ['pointerover', 'mouseover', 'mouseenter', 'mousemove']) b.dispatchEvent(new MouseEvent(type, { bubbles: true }));
        b.focus();
      }
    });
    await page.click('[data-focus="question-32"]');
    await settled(page);
    await page.click('[data-focus="llm-2"]');
    await settled(page);
    await page.click('[data-focus="question-31"]');
    await settled(page);
    await open(page, '.who-else');
    await page.waitFor(() => { const d = document.querySelector('dialog.rivals-dialog'); return d && !d.querySelector('.sheet-cancel') && d.querySelector('table.rivals, .rivals-none'); }, { message: 'rivals settled', timeout: 20000 });
    assert.equal(await page.evaluate(() => document.querySelectorAll('dialog.rivals-dialog .suggest-chip, dialog.rivals-dialog .suggest-item, dialog.rivals-dialog .rivals-suggest, #rivals-suggest-title').length), 0, 'no suggestions in the dialog');
    await closeSheet(page);
    await open(page, '.compare-all');
    await page.waitFor(() => !document.querySelector('.matrix-dialog .sheet-cancel'), { message: 'matrix loaded', timeout: 20000 });
    await closeSheet(page);
    await open(page, '.edit-questions');
    await closeSheet(page);
    assert.equal(stub.gets, 1, 'still one');
    assert.deepEqual(stub.places, [12]);
    assert.deepEqual(apiCalls(page, 'GET', /^\/suggested_offerings$/), []);
    r = await readCard(page);
    assert.deepEqual([r.chips, r.open], [SHOWN, ['Delivery']], 'the card and its open chip kept through it all');
    assertNoJsErrors(page);
  });

  test('chips: a chip opens its detail directly after it (not at the end of the list), one at a time; the open chip pressed again closes it; Esc in the block closes it and gives the focus back to its chip; aria-expanded / aria-controls; no request', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { suggested: MANY, offerings: offeringsStub().handler });
    await cardDrawn(page);
    await expand(page);
    page.requests.length = 0;
    const mid = MANY_NEWEST[90];
    await page.click(await chip(page, mid));
    let r = await readCard(page);
    assert.deepEqual([r.open, r.details, r.detail.afterChip, r.detail.controlled, r.detail.title], [[mid], 1, mid, true, mid], 'right after its chip');
    const order = await page.evaluate((s) => { const items = [...document.querySelectorAll(`${s} ul.suggest-chips > li`)]; return [items.length, items.findIndex((li) => li.classList.contains('suggest-detail'))]; }, CARD);
    assert.deepEqual(order, [181, 91], '180 chips and one detail, at 91 (after the 91st chip)');
    const fits = await page.evaluate((s) => {
      const box = document.querySelector(`${s} .suggest-scroll`).getBoundingClientRect(), d = document.querySelector(`${s} li.suggest-detail`).getBoundingClientRect();
      return [d.top >= box.top - 1, d.bottom <= box.bottom + 1, Math.round(d.width) >= Math.round(box.width) - 8];
    }, CARD);
    assert.deepEqual(fits, [true, true, true], 'the detail in sight inside the box, a full-width row');
    // Another chip: the first detail closes.
    await page.click(await chip(page, MANY_NEWEST[3]));
    r = await readCard(page);
    assert.deepEqual([r.open, r.details, r.detail.afterChip], [[MANY_NEWEST[3]], 1, MANY_NEWEST[3]]);
    assert.equal(await page.evaluate((s, w) => [...document.querySelectorAll(`${s} button.suggest-chip`)].find((b) => b.textContent === w).getAttribute('aria-expanded'), CARD, mid), 'false');
    // The open chip again: closed.
    await page.click(await chip(page, MANY_NEWEST[3]));
    r = await readCard(page);
    assert.deepEqual([r.open, r.details, r.focus], [[], 0, ['chip', MANY_NEWEST[3]]]);
    // Esc from inside the detail (its Add focused): closed, the focus on its chip.
    await page.click(await chip(page, MANY_NEWEST[5]));
    await page.evaluate((s) => document.querySelector(s).focus(), DETAIL_ADD);
    await page.press('Escape');
    r = await readCard(page);
    assert.deepEqual([r.open, r.details, r.focus, r.expanded], [[], 0, ['chip', MANY_NEWEST[5]], 'true'], 'Esc: the detail closed, the focus back on its chip, the card stays open');
    // Keyboard: Enter on a chip opens it, Esc on the chip closes it.
    await page.press('Enter');
    assert.deepEqual((await readCard(page)).open, [MANY_NEWEST[5]]);
    await page.press('Escape');
    assert.deepEqual((await readCard(page)).open, []);
    assert.deepEqual(apiCalls(page), [], 'chips ask nothing');
    // Added deep in the list: the box keeps its scroll, the next chip has the focus and is in sight in the box.
    await addFrom(page, MANY_NEWEST[120]);
    await page.waitFor((s) => document.querySelectorAll(`${s} button.suggest-chip`).length === 179, { message: 'the chip gone' }, CARD);
    await sleep(150);
    const deep = await page.evaluate((s) => {
      const box = document.querySelector(`${s} .suggest-scroll`), b = box.getBoundingClientRect(), f = document.activeElement.getBoundingClientRect();
      return { top: box.scrollTop > 0, inBox: f.top >= b.top - 1 && f.bottom <= b.bottom + 1 };
    }, CARD);
    assert.deepEqual([(await readCard(page)).focus, deep], [['chip', MANY_NEWEST[121]], { top: true, inBox: true }]);
    assert.deepEqual(calls(page), ['POST /offerings', 'GET /offerings']);
    assertNoJsErrors(page);
  });

  test('180 suggestions: the block scrolls on its own (scrollHeight > clientHeight, focusable and named, the keyboard scrolls it; a wheel at its end does not move the page) and the page grows by less than 70vh when it opens — at 1280 and at 375 (step 2 still within reach)', { timeout: TEST_TIMEOUT }, async (t) => {
    for (const viewport of [undefined, PHONE]) {
      // The card in the menu as it is without "From your website" (behind WEB_OFFERINGS: with it, WOLK, which has no
      // website, gets that item too and the phone's menu folds at 3 items; e2e/web-offerings-55-39.test.js pins that).
      const { page } = await wolkPage(webOff(fresh), t, { suggested: MANY, viewport });
      await cardDrawn(page);
      await unfold(page);
      const before = await page.evaluate(() => document.documentElement.scrollHeight);
      page.requests.length = 0;
      await page.click(TOGGLE);
      const m = await page.evaluate((s) => {
        const box = document.querySelector(`${s} .suggest-scroll`);
        return { grew: document.documentElement.scrollHeight, vh: innerHeight, sh: box.scrollHeight, ch: box.clientHeight,
          tab: box.tabIndex, role: box.getAttribute('role'), label: box.getAttribute('aria-label'), wide: document.documentElement.scrollWidth <= innerWidth,
          chips: document.querySelectorAll(`${s} button.suggest-chip`).length, count: document.querySelector(`${s} .suggest-count-n`).textContent };
      }, CARD);
      const tag = viewport ? 'phone' : 'desktop';
      assert.deepEqual([m.chips, m.count, m.tab, m.role, m.label, m.wide], [180, '180', 0, 'region', 'Suggestions to add', true], tag);
      assert.ok(m.sh > m.ch * 2, `${tag}: the block scrolls inside (${m.sh} > ${m.ch})`);
      assert.ok(m.grew - before < 0.7 * m.vh, `${tag}: the page grew by ${m.grew - before}px, under 70vh of ${m.vh}`);
      // Long titles wrap inside their chip, nothing sticks out of the box.
      const chipsIn = await page.evaluate((s) => {
        const box = document.querySelector(`${s} .suggest-scroll`).getBoundingClientRect();
        return [...document.querySelectorAll(`${s} button.suggest-chip`)].every((b) => { const r = b.getBoundingClientRect(); return r.left >= box.left - 0.5 && r.right <= box.right + 0.5; });
      }, CARD);
      assert.equal(chipsIn, true, `${tag}: every chip inside the box's width`);
      // The keyboard scrolls the focused box; the page stays.
      await page.evaluate((s) => { document.querySelector(`${s} .suggest-scroll`).focus(); }, CARD);
      const y0 = await page.evaluate(() => scrollY);
      await page.press('End');
      await page.waitFor((s) => { const b = document.querySelector(`${s} .suggest-scroll`); return b.scrollTop > 0; }, { message: `${tag}: End scrolls the box` }, CARD);
      // A wheel over the box at its end does not scroll the page (overscroll-behavior: contain).
      await page.waitFor((s) => { const b = document.querySelector(`${s} .suggest-scroll`); return Math.abs(b.scrollTop + b.clientHeight - b.scrollHeight) < 2; }, { message: `${tag}: at the end` }, CARD);
      const y1 = await page.evaluate(() => scrollY);
      const p = await page.evaluate((s) => { const r = document.querySelector(`${s} .suggest-scroll`).getBoundingClientRect(); return { x: r.left + r.width / 2, y: Math.max(r.top, 0) + Math.min(r.height, innerHeight - Math.max(r.top, 0)) / 2 }; }, CARD);
      await page.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: p.x, y: p.y, deltaX: 0, deltaY: 600 });
      await sleep(400);
      assert.equal(await page.evaluate(() => scrollY), y1, `${tag}: the page did not move under the wheel`);
      assert.ok(Math.abs(y1 - y0) < 1 || viewport, `${tag}: End did not move the page`);
      if (viewport) {
        // Phone (55-32: the menu "Insights" is a line at the top of the page): the box leaves room for the page under it
        // (reachable by scrolling the page outside the box).
        // Decision 77 (11 Nov 2026): the menu's other items sit between the block and the page; they are not counted (a
        // list with no item shown is not drawn: review of P6's evening rework, 12 Nov 2026).
        const room = await page.evaluate((s) => {
          const box = document.querySelector(`${s} .suggest-scroll`).getBoundingClientRect(), main = document.querySelector('main').getBoundingClientRect();
          const list = document.querySelector('aside.side .side-items');
          const items = list.getClientRects().length ? list.getBoundingClientRect() : { top: box.bottom, height: 0 };
          // Build 55-41: the group "This offer" (its label, the offer, its two items) sits there too, not counted either;
          // nor are the groups' labels and captions now (the room under the block was 81px with the second label).
          const groups = ['.side-group-offer', '.side-group-question'].map((g) => document.querySelector(`aside.side ${g}`))
            .reduce((n, g) => n + (g.getClientRects().length ? g.getBoundingClientRect().height : 0), 0);
          return { boxH: Math.round(box.height), below: Math.round(main.top - box.bottom - groups), itemsUnder: items.top >= box.bottom };
        }, CARD);
        assert.ok(room.boxH <= 0.55 * 812, `phone: the box ${room.boxH}px leaves the rest of the screen to the page`);
        assert.ok(room.itemsUnder && room.below > 0 && room.below < 80, `phone: the page right under the block and the menu's other items (${room.below}px)`);
      }
      assert.deepEqual(apiCalls(page), [], `${tag}: nothing asked`);
      assertNoJsErrors(page);
    }
  });

  test('a business switch (11 Nov 2026, ?place_id= required): a business not asked yet → exactly one GET with its id, then its own chips; none for a business with nothing to suggest; back again → no GET (from memory); an open detail does not follow to another business', { timeout: TEST_TIMEOUT }, async (t) => {
    const stub = suggestStub({ perPlace: true, body: [...SUGGESTED, sug(20, 'Brunch on Sundays', 'Said of the Soho shop.', 24, { place_id: 14 }), sug(21, 'cheesecake', 'An offering here, not there.', 24, { place_id: 14 })] });
    const places = [{ id: 12, title: 'WOLK', category_id: 2 }, { id: 14, title: 'WOLK Soho', category_id: 2 }, { id: 15, title: 'WOLK Kiosk', category_id: 2 }];
    const offerings = [{ id: 5, place_id: 12, title: 'cheesecake' }, { id: 6, place_id: 14, title: 'Coffee' }];
    const { page } = await wolkPage(fresh, t, { suggested: stub.handler, places, offerings });
    await cardDrawn(page);
    await openChip(page, 'Coffee');
    assert.deepEqual((await readCard(page)).chips, SHOWN);
    const asked = () => apiCalls(page, 'GET', /^\/suggested_offerings$/).map((c) => c.query);
    page.requests.length = 0;
    await pickPlace(page, 14);
    await page.waitFor((s) => [...document.querySelectorAll(`${s} button.suggest-chip`)].some((b) => b.textContent === 'Brunch on Sundays'), { message: 'WOLK Soho\'s chips' }, CARD);
    let r = await readCard(page);
    assert.deepEqual([r.chips, r.count, r.open, r.details], [['cheesecake', 'Brunch on Sundays'], '2', [], 0], 'WOLK Soho\'s chips ("cheesecake" is not its offering)');
    assert.deepEqual(asked(), [{ place_id: '14' }], 'one GET for WOLK Soho');
    await pickPlace(page, 15);
    await page.waitFor(() => !document.querySelector('section.suggest-card'), { message: 'no card for WOLK Kiosk' });
    assert.deepEqual(asked(), [{ place_id: '14' }, { place_id: '15' }], 'one GET for WOLK Kiosk');
    await pickPlace(page, 12);
    r = await readCard(page);
    assert.deepEqual([r.chips, r.count], [SHOWN, '5'], 'back on WOLK: drawn at once, from memory');
    await pickPlace(page, 14);
    assert.deepEqual((await readCard(page)).chips, ['cheesecake', 'Brunch on Sundays']);
    await sleep(200);
    assert.deepEqual(stub.places, [12, 14, 15], 'one GET per business');
    assert.equal(asked().length, 2, 'no GET on a switch back');
    assertNoJsErrors(page);
  });

  test('Add from a chip\'s detail: exactly one POST (the contract body) then one GET /offerings, no other request; Adding… (every other Add aria-disabled, a press sends nothing) → the chip goes, the count 5 → 4, the status line at the top says it, the focus on the next chip; step 1 redrawn, the pressed offer and the chart stay; the last one added: the status line keeps the focus', { timeout: TEST_TIMEOUT }, async (t) => {
    let release;
    const gate = new Promise((r) => { release = r; });
    const stub = offeringsStub({ post: async () => { await gate; return null; } });
    let { page } = await wolkPage(fresh, t, { offerings: stub.handler, suggested: SUGGESTED });
    await cardDrawn(page);
    // 55-32: the panel opens beside the left menu and the page moves right (the chart is drawn again for its new width).
    await expand(page);
    await sleep(300);
    const chartBefore = await page.evaluate(() => document.querySelector('.chart-area').innerHTML);
    assert.deepEqual(await step1(page), ['cheesecake*']);
    page.requests.length = 0;
    await addFrom(page, SHOWN[0]);
    await page.waitFor((s) => document.querySelector(s)?.textContent === 'Adding…', { message: 'adding' }, DETAIL_ADD);
    assert.deepEqual((await readCard(page)).detail.button, ['Adding…', 'true', null]);
    await openChip(page, 'Coffee');
    assert.deepEqual((await readCard(page)).detail.button, ['Add', 'true', 'Add “Coffee” to what you offer'], 'one POST at a time');
    await page.evaluate((s) => document.querySelector(s).click(), DETAIL_ADD);
    await sleep(200);
    assert.equal(posts(page).length, 1, 'a press on another while adding does nothing');
    await openChip(page, SHOWN[0]);
    assert.deepEqual((await readCard(page)).detail.button, ['Adding…', 'true', null], 'its state kept while closed');
    await page.evaluate((s) => document.querySelector(s).focus(), DETAIL_ADD);
    release();
    await page.waitFor((s) => document.querySelectorAll(`${s} button.suggest-chip`).length === 4, { message: 'the chip gone' }, CARD);
    await page.waitFor(() => document.querySelectorAll('[data-focus^="offering-"]').length === 2, { message: 'step 1 redrawn' });
    await sleep(100);
    let r = await readCard(page);
    assert.deepEqual(posts(page), ['{"offering":{"title":"Basque cheesecake by the slice","place_id":12}}']);
    assert.deepEqual(calls(page), ['POST /offerings', 'GET /offerings'], 'one POST, then one GET; no analytics_data, no suggestions again');
    assert.deepEqual([r.chips, r.count, r.open, r.details], [SHOWN.slice(1), '4', [], 0], 'the chip gone, the count N-1');
    assert.deepEqual([r.status, r.statusFirst], ['“Basque cheesecake by the slice” is now in What you offer (step 1).', true]);
    assert.deepEqual(r.focus, ['chip', 'Whole cakes to order'], 'the focus on the next chip');
    assert.deepEqual(await step1(page), ['cheesecake*', 'Basque cheesecake by the slice'], 'the pressed offer stays pressed');
    assert.equal(await page.evaluate((s) => !!document.querySelector(s).closest('aside.side'), CARD), true, 'still in the left menu (55-32)');
    assert.equal(await page.evaluate(() => document.querySelector('.chart-area').innerHTML), chartBefore, 'the chart untouched');
    assert.deepEqual(stub.list.map((o) => o.title), ['cheesecake', 'Basque cheesecake by the slice']);
    // The last chip of the list: the focus goes to the one before it.
    await addFrom(page, 'Delivery');
    await page.waitFor((s) => document.querySelectorAll(`${s} button.suggest-chip`).length === 3, { message: 'Delivery gone' }, CARD);
    await sleep(100);
    r = await readCard(page);
    assert.deepEqual([r.chips, r.count, r.focus], [['Whole cakes to order', 'Coffee', 'Late opening'], '3', ['chip', 'Late opening']]);
    assertNoJsErrors(page);
    // One suggestion: once it is added the card keeps its status line (no chips, no count), the focus on it.
    ({ page } = await wolkPage(fresh, t, { offerings: offeringsStub().handler, suggested: [SUGGESTED[0]] }));
    await cardDrawn(page);
    await addFrom(page, SHOWN[0]);
    await page.waitFor((s) => !document.querySelector(`${s} button.suggest-chip`), { message: 'the only chip gone' }, CARD);
    await sleep(100);
    r = await readCard(page);
    assert.deepEqual([r.chips, r.count, r.expanded, r.status, r.focus], [[], null, 'true', '“Basque cheesecake by the slice” is now in What you offer (step 1).', ['status', '“Basque cheesecake by the slice” is now in What you offer (step 1).']]);
    assert.equal(await page.evaluate((s) => !!document.querySelector(`${s} .suggest-scroll`), CARD), false, 'no empty box');
    assertNoJsErrors(page);
  });

  test('Add failures: 422 → the field\'s message in place of the button, the focus on it, no GET, the chip stays; the list form as it is; a bare 422 says what may be wrong; 500 → "Couldn\'t add “X”." and Try again (one more POST); a title that became an offer meanwhile is no longer suggested (review b28 F6), no POST', { timeout: TEST_TIMEOUT }, async (t) => {
    const stub422 = offeringsStub({ post: () => ({ status: 422, body: { errors: { title: ['has already been taken'] } } }) });
    let { page } = await wolkPage(fresh, t, { offerings: stub422.handler, suggested: SUGGESTED });
    await cardDrawn(page);
    page.requests.length = 0;
    await addFrom(page, SHOWN[0]);
    await page.waitFor((s) => !document.querySelector(s), { message: 'refused' }, DETAIL_ADD);
    let r = await readCard(page);
    assert.deepEqual([r.detail.error, r.detail.button, r.focus, r.chips, r.count], ['Title has already been taken', null, ['detail', 'Title has already been taken'], SHOWN, '5']);
    assert.deepEqual(calls(page), ['POST /offerings'], 'no GET after a refusal');
    const list422 = offeringsStub({ post: () => ({ status: 422, body: { errors: ['Title is reserved'] } }) });
    ({ page } = await wolkPage(fresh, t, { offerings: list422.handler, suggested: SUGGESTED }));
    await cardDrawn(page);
    await addFrom(page, SHOWN[0]);
    await page.waitFor((s) => !document.querySelector(s), { message: 'refused' }, DETAIL_ADD);
    assert.equal((await readCard(page)).detail.error, 'Title is reserved');
    const bare = offeringsStub({ post: () => ({ status: 422, body: {} }) });
    ({ page } = await wolkPage(fresh, t, { offerings: bare.handler, suggested: SUGGESTED }));
    await cardDrawn(page);
    await addFrom(page, SHOWN[0]);
    await page.waitFor((s) => !document.querySelector(s), { message: 'refused' }, DETAIL_ADD);
    assert.equal((await readCard(page)).detail.error, "Couldn't add “Basque cheesecake by the slice”. It may already be in What you offer.");
    const stub500 = offeringsStub({ post: (req, n) => (n === 1 ? { status: 500, body: {} } : null) });
    ({ page } = await wolkPage(fresh, t, { offerings: stub500.handler, suggested: SUGGESTED }));
    await cardDrawn(page);
    page.requests.length = 0;
    await addFrom(page, SHOWN[0]);
    await page.waitFor((s) => document.querySelector(s).textContent === 'Try again', { message: 'failed' }, DETAIL_ADD);
    r = await readCard(page);
    // WCAG 2.5.3 / 4.1.3 (fix round 1 of 55-39 "From your website", the same Add): failed, the button's name is what it shows
    // ("Try again"), it is described by the title and the failure, and the failure is an alert.
    assert.deepEqual([r.detail.error, r.detail.button], ["Couldn't add “Basque cheesecake by the slice”.", ['Try again', 'false', null]]);
    assert.deepEqual(await page.evaluate((s) => {
      const b = document.querySelector(s), e = b.closest('li.suggest-detail').querySelector('.suggest-error');
      return [(b.getAttribute('aria-describedby') || '').split(' ').map((id) => document.getElementById(id)?.textContent ?? null), e.getAttribute('role')];
    }, DETAIL_ADD), [['Basque cheesecake by the slice', "Couldn't add “Basque cheesecake by the slice”."], 'alert']);
    assert.deepEqual(calls(page), ['POST /offerings']);
    await page.click(DETAIL_ADD);
    await page.waitFor((s) => document.querySelectorAll(`${s} button.suggest-chip`).length === 4, { message: 'added on Try again' }, CARD);
    assert.equal(posts(page).length, 2);
    // "COFFEE" reaches the offerings with the GET after the first Add: review b28 F6, the card filters again and Coffee
    // is no longer suggested.
    const later = offeringsStub({ post: (req, n) => { if (n === 1) later.list.push({ id: 300, place_id: 12, title: 'COFFEE' }); return null; } });
    ({ page } = await wolkPage(fresh, t, { offerings: later.handler, suggested: SUGGESTED }));
    await cardDrawn(page);
    await addFrom(page, SHOWN[0]);
    await page.waitFor(() => document.querySelectorAll('[data-focus^="offering-"]').length === 3, { message: 'step 1 with both' });
    await sleep(150);
    r = await readCard(page);
    assert.deepEqual([r.chips, r.count], [['Whole cakes to order', 'Late opening', 'Delivery'], '3']);
    assert.deepEqual(posts(page), ['{"offering":{"title":"Basque cheesecake by the slice","place_id":12}}']);
    assertNoJsErrors(page);
  });

  test('no card at all when there is nothing to suggest ([], everything filtered, a reply that is not a list); a failure → the line opens to "Couldn\'t load suggestions." + Try again (one GET; the focus on the card\'s head; open with its chips after it, review b29 A3), the connection line on a network error', { timeout: TEST_TIMEOUT }, async (t) => {
    let page;
    for (const body of [[], SUGGESTED.filter((x) => !SHOWN.includes(x.title) && x.id !== 8), { not: 'a list' }]) {
      const stub = suggestStub({ body });
      ({ page } = await wolkPage(fresh, t, { suggested: stub.handler }));
      await sleep(200);
      assert.deepEqual(stub.places, [12]);
      assert.equal(await page.evaluate(() => [document.querySelectorAll('section.suggest-card').length, document.querySelector('.suggest-card-slot').children.length].join()), '0,0', JSON.stringify(body));
    }
    const stub = suggestStub({ answer: (req, n) => (n === 1 ? { status: 500, body: {} } : null) });
    ({ page } = await wolkPage(fresh, t, { suggested: stub.handler }));
    await cardDrawn(page);
    let r = await readCard(page);
    // Review of 9 Nov 2026 (55-32): beside the left menu the item stays closed (the page would move) and says it failed.
    assert.deepEqual([r.error, r.errorDetail, r.chips, r.count, r.expanded], ["Couldn't load suggestions.", null, [], "couldn't load", 'false']);
    await page.click(TOGGLE);
    assert.equal(await page.evaluate((s) => document.querySelector(`${s} .error-block button`).textContent, CARD), 'Try again');
    page.requests.length = 0;
    await page.click(`${CARD} .error-block button`);
    await page.waitFor((s) => document.querySelector(`${s} button.suggest-chip`), { message: 'chips after Try again' }, CARD);
    assert.deepEqual(calls(page), ['GET /suggested_offerings']);
    assert.deepEqual(apiCalls(page, 'GET', /^\/suggested_offerings$/).map((c) => c.query), [{ place_id: '12' }], 'Try again asks for the business on screen');
    r = await readCard(page);
    assert.deepEqual([r.error, r.chips.length, r.count, r.expanded, r.bodyShown], [null, 5, '5', 'true', true], 'review b29 A3: Try again asked for them: the card stays open');
    assert.deepEqual(r.focus, ['toggle'], 'the focus on the card\'s head, not lost');
    ({ page } = await wolkPage(fresh, t, { suggested: () => ({ fail: true }) }));
    await cardDrawn(page);
    r = await readCard(page);
    assert.deepEqual([r.error, r.errorDetail], ["Couldn't load suggestions.", 'Check your internet connection.']);
    assertNoJsErrors(page);
  });

  test('phone 375 → 55-32: a closed one-line disclosure in the menu line at the top of the page ("Suggested from AI answers · 5", aria-expanded=false, 44px), the page right under it; a press opens it in place (chips, 44px targets; a chip\'s detail with Add under the quote), another closes it; no request; no sideways scroll', { timeout: TEST_TIMEOUT }, async (t) => {
    // The card in the menu as it is without "From your website" (behind WEB_OFFERINGS: with it, WOLK, which has no
    // website, gets that item too and the phone's menu folds at 3 items; e2e/web-offerings-55-39.test.js pins that).
    const { page } = await wolkPage(webOff(fresh), t, { viewport: PHONE, suggested: SUGGESTED });
    await page.waitFor((s) => document.querySelector(s), { message: 'card' }, CARD);
    await unfold(page);
    let r = await readCard(page);
    assert.deepEqual([r.name, r.count, r.expanded, r.bodyShown, r.controls], ['Suggested from AI answers', '5', 'false', false, true]);
    const closed = await page.evaluate((s, tg) => {
      const b = document.querySelector(tg).getBoundingClientRect(), sec = document.querySelector(s).getBoundingClientRect();
      const name = document.querySelector(`${tg} .suggest-toggle-name`).getBoundingClientRect(), count = document.querySelector(`${tg} .suggest-count`).getBoundingClientRect();
      const title = document.querySelector('aside.side .side-title').getBoundingClientRect(), main = document.querySelector('main').getBoundingClientRect();
      // Decision 77 (11 Nov 2026): the menu's other items come under the card, then the page. ChatGPT ranks WOLK, so no
      // why item (decision 81 revised); since build 55-37 the summary item is there (decision 79: a question is chosen),
      // so the list is drawn. Build 55-39 P4 (owner's question 8): under the card the group "This question" (its label
      // and the question), then the list; two items, so the menu is not folded (owner's question 9: from 3).
      const list = document.querySelector('aside.side .side-items');
      const items = list.getClientRects().length ? list.getBoundingClientRect() : { top: sec.bottom, bottom: sec.bottom };
      const cap = document.querySelector('aside.side .side-caption').getBoundingClientRect();
      const label = document.querySelector('aside.side .side-group-question .side-group-title').getBoundingClientRect();
      return { h: Math.round(b.height), card: Math.round(sec.height), oneLine: Math.abs(name.top - count.top) < 2 && name.height <= 20,
        under: Math.round(sec.top - title.bottom) >= 0, list: list.getClientRects().length > 0,
        items: label.top >= sec.bottom && items.top >= cap.bottom && items.top - cap.bottom <= 6, gap: Math.round(main.top - items.bottom),
        wide: document.documentElement.scrollWidth <= 375 };
    }, CARD, TOGGLE);
    // Fix round C of 55-39: under 1024px the band closes with its #CFCAC0 rule (1px) before the page. Build 55-41: with
    // the offer's two items the menu holds four, so it is folded and opened first (unfold): its rows are then 48px
    // (owner's question 9) and the card's head is ruled (1px) — was 44 and 44, the menu of two unfolded.
    assert.deepEqual(closed, { h: 48, card: 49, oneLine: true, under: true, list: true, items: true, gap: 1, wide: true }, 'under "Insights", the question group and its items after it, the band\'s closing rule, then the page');
    page.requests.length = 0;
    await page.click(TOGGLE);
    r = await readCard(page);
    assert.deepEqual([r.expanded, r.bodyShown, r.chips, r.more], ['true', true, SHOWN, null]);
    await page.click(await chip(page, SHOWN[0]));
    const opened = await page.evaluate((s) => {
      const d = document.querySelector(`${s} li.suggest-detail`);
      const b = d.querySelector('button.suggest-add').getBoundingClientRect(), t = d.querySelector('.suggest-title').getBoundingClientRect(), q = d.querySelector('.suggest-quote').getBoundingClientRect();
      return { order: t.bottom <= q.top + 1 && q.bottom <= b.top + 1,
        // Shown buttons only (Close ✕ belongs to the panel beside the menu, 55-32: not on a phone).
        taps: [...document.querySelectorAll(`${s} button`)].filter((x) => x.getClientRects().length).every((x) => x.getBoundingClientRect().height >= 44), wide: document.documentElement.scrollWidth <= 375 };
    }, CARD);
    assert.deepEqual(opened, { order: true, taps: true, wide: true }, 'title, quote, then Add');
    await page.click(TOGGLE);
    r = await readCard(page);
    assert.deepEqual([r.expanded, r.bodyShown, r.focus], ['false', false, ['toggle']]);
    assert.deepEqual(apiCalls(page), [], 'opening and closing ask nothing');
    assertNoJsErrors(page);
  });
  // Review b28: what the card does around an Add and a failed load.
  test('review b28 F1: two Adds in a row, the first one\'s GET /offerings answers last: step 1 keeps both offers (the older reply is not used)', { timeout: TEST_TIMEOUT }, async (t) => {
    let releaseFirst;
    const firstHeld = new Promise((r) => { releaseFirst = r; });
    const list = [{ id: 5, place_id: 12, title: 'cheesecake' }];
    let gets = 0, n = 0;
    const handler = async (req) => {
      if (req.method === 'POST') {
        n += 1;
        const { offering } = JSON.parse(req.postData);
        const rec = { id: 100 + n, place_id: 12, title: offering.title };
        list.push(rec);
        return { status: 201, body: rec };
      }
      gets += 1;
      const snap = [...list];
      if (gets === 2) await firstHeld; // the read after the first POST (1 is the page's load)
      return { status: 200, body: snap };
    };
    const { page } = await wolkPage(fresh, t, { offerings: handler, suggested: SUGGESTED });
    await cardDrawn(page);
    await addFrom(page, SHOWN[0]);
    await page.waitFor((s) => document.querySelector(s)?.textContent === 'Added', { message: 'added 1' }, DETAIL_ADD);
    await addFrom(page, SHOWN[1]);
    await page.waitFor(() => document.querySelectorAll('[data-focus^="offering-"]').length === 3, { message: 'step 1 with both' });
    releaseFirst();
    await sleep(500);
    assert.deepEqual(await step1(page), ['cheesecake*', 'Basque cheesecake by the slice', 'Whole cakes to order'], 'the older reply did not replace the newer one');
    assert.deepEqual((await readCard(page)).chips, SHOWN.slice(2), 'both chips gone');
    assert.equal(gets, 3);
    assertNoJsErrors(page);
  });

  test('review b28 F2: the business switched while an Add is on its way: no "is now in What you offer (step 1)" over the other business\'s chips; back on the first business that chip is gone', { timeout: TEST_TIMEOUT }, async (t) => {
    let release;
    const gate = new Promise((r) => { release = r; });
    const stub = offeringsStub({ post: async () => { await gate; return null; } });
    const places = [{ id: 12, title: 'WOLK', category_id: 2 }, { id: 14, title: 'WOLK Soho', category_id: 2 }];
    const soho = [sug(20, 'Brunch on Sundays', 'Said of the Soho shop.', 24, { place_id: 14 }), sug(21, 'Wifi', 'Fast wifi.', 23, { place_id: 14 })];
    const sugs = suggestStub({ perPlace: true, body: [...SUGGESTED, ...soho] });
    const { page } = await wolkPage(fresh, t, { offerings: stub.handler, suggested: sugs.handler, places });
    await cardDrawn(page);
    await addFrom(page, SHOWN[0]);
    await page.waitFor((s) => document.querySelector(s)?.textContent === 'Adding…', { message: 'adding' }, DETAIL_ADD);
    await pickPlace(page, 14);
    await settled(page);
    release();
    await sleep(500);
    let r = await readCard(page);
    assert.deepEqual(r.chips, ['Brunch on Sundays', 'Wifi']);
    assert.equal(r.status ?? '', '', 'nothing said about another business\'s step 1');
    assert.deepEqual(await step1(page), [], 'WOLK Soho has no offer');
    await pickPlace(page, 12);
    r = await readCard(page);
    assert.deepEqual([r.chips, r.count], [SHOWN.slice(1), '4']);
    assert.deepEqual(await step1(page), ['cheesecake*', 'Basque cheesecake by the slice']);
    // An Add said on WOLK, then WOLK Soho: the line about WOLK's step 1 is not carried over.
    await addFrom(page, 'Coffee');
    await page.waitFor(() => /now in What you offer/.test(document.querySelector('section.suggest-card .suggest-status')?.textContent || ''), { message: 'said' });
    await pickPlace(page, 14);
    assert.equal((await readCard(page)).status ?? '', '');
    assert.deepEqual(sugs.places, [12, 14], 'one GET per business (11 Nov 2026)');
    assertNoJsErrors(page);
  });

  test('review b28 F3: a business with no offer: the first Add from the card chooses it, as on load (pressed in step 1; step 4 no longer asks to add one); no chart request', { timeout: TEST_TIMEOUT }, async (t) => {
    const stub = offeringsStub({ list: [] });
    const { page } = await wolkPage(fresh, t, { offerings: stub.handler, suggested: SUGGESTED });
    await cardDrawn(page);
    assert.match(await page.evaluate(() => document.querySelector('.chart-area').innerText), /Start by adding what your business offers/);
    // With no offer, "cheesecake" is not filtered: its suggestion ("CHEESECAKE") is the newest.
    assert.equal((await readCard(page)).chips[0], 'CHEESECAKE');
    page.requests.length = 0;
    await addFrom(page, 'CHEESECAKE');
    await page.waitFor(() => document.querySelectorAll('[data-focus^="offering-"]').length === 1, { message: 'step 1 redrawn' });
    await sleep(200);
    assert.deepEqual(await step1(page), ['CHEESECAKE*']);
    const chart = await page.evaluate(() => document.querySelector('.chart-area').innerText);
    assert.doesNotMatch(chart, /Start by adding what your business offers/);
    assert.match(chart, /No questions for “CHEESECAKE” yet/);
    assert.equal(new URL(await page.evaluate(() => location.href)).searchParams.get('offering'), '101');
    assert.deepEqual(calls(page), ['POST /offerings', 'GET /offerings']);
    const r = await readCard(page);
    assert.deepEqual([r.chips[0], r.focus], [SHOWN[0], ['chip', SHOWN[0]]], 'the chip gone, the focus on the next one');
    assertNoJsErrors(page);
  });

  test('review b28 F6: the read after an Add brings another suggestion\'s title as an offer (added elsewhere): the card stops suggesting it (from memory)', { timeout: TEST_TIMEOUT }, async (t) => {
    const list = [{ id: 5, place_id: 12, title: 'cheesecake' }];
    let gets = 0;
    const handler = async (req) => {
      if (req.method === 'POST') {
        const { offering } = JSON.parse(req.postData);
        const rec = { id: 101, place_id: 12, title: offering.title };
        list.push(rec);
        return { status: 201, body: rec };
      }
      gets += 1;
      return { status: 200, body: gets >= 2 ? [...list, { id: 77, place_id: 12, title: 'Coffee' }] : [...list] };
    };
    const { page } = await wolkPage(fresh, t, { offerings: handler, suggested: SUGGESTED });
    await cardDrawn(page);
    page.requests.length = 0;
    await addFrom(page, SHOWN[0]);
    await page.waitFor(() => document.querySelectorAll('[data-focus^="offering-"]').length === 3, { message: 'step 1 redrawn' });
    await sleep(200);
    const r = await readCard(page);
    assert.deepEqual([r.chips, r.count], [['Whole cakes to order', 'Late opening', 'Delivery'], '3']);
    assert.deepEqual(calls(page), ['POST /offerings', 'GET /offerings']);
    assertNoJsErrors(page);
  });

  test('review b28 UX-1/F5, b29 A3: a failed first load opens the line on a phone (55-32: beside the left menu the item says "couldn\'t load" and opens when pressed); after Try again it stays open with its chips (Try again asked for them), the focus on the head', { timeout: TEST_TIMEOUT }, async (t) => {
    for (const viewport of [PHONE, undefined]) {
      const stub = suggestStub({ answer: (req, n) => (n === 1 ? { status: 500, body: {} } : null) });
      const { page } = await wolkPage(fresh, t, { suggested: stub.handler, viewport });
      await cardDrawn(page);
      assert.deepEqual([(await readCard(page)).expanded, (await readCard(page)).count], [viewport ? 'true' : 'false', "couldn't load"], 'the failure is shown');
      await unfold(page);
      if (!viewport) await page.click(TOGGLE);
      await page.click(`${CARD} .error-block button`);
      await page.waitFor((s) => document.querySelector(`${s} button.suggest-chip`), { message: 'chips' }, CARD);
      const r = await readCard(page);
      assert.deepEqual([r.expanded, r.bodyShown, r.count, r.chips.length, r.focus], ['true', true, '5', 5, ['toggle']]);
      assert.deepEqual(stub.places, [12, 12], 'Try again asks again for the business on screen');
    }
    // Pressed while it showed the failure: the user's choice stays.
    const stub = suggestStub({ answer: (req, n) => (n === 1 ? { status: 500, body: {} } : null) });
    const { page } = await wolkPage(fresh, t, { suggested: stub.handler, viewport: PHONE });
    await cardDrawn(page);
    await unfold(page);
    await page.click(TOGGLE);
    await page.click(TOGGLE);
    await page.click(`${CARD} .error-block button`);
    await page.waitFor((s) => document.querySelector(`${s} button.suggest-chip`), { message: 'chips' }, CARD);
    assert.equal((await readCard(page)).expanded, 'true');
    assertNoJsErrors(page);
  });

  test('review b28 A11Y-1/F7: the head\'s accessible name is "Suggested from AI answers, 5" (button, heading and region), not "…answers5"; the box is a region "Suggestions to add"; a chip is named by its title', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { suggested: SUGGESTED });
    await cardDrawn(page);
    await page.click(TOGGLE);
    await page.send('Accessibility.enable');
    const { nodes } = await page.send('Accessibility.getFullAXTree');
    const names = nodes.filter((x) => ['button', 'heading', 'region'].includes(x.role?.value) && /Suggest/.test(x.name?.value || ''))
      .map((x) => `${x.role.value}: ${x.name.value.replace(/\s+/g, ' ').trim()}`).sort();
    // Build 55-39 P4 (function "menuIA"): ", 5 suggestions".
    assert.deepEqual(names, ['button: Suggested from AI answers, 5 suggestions', 'heading: Suggested from AI answers, 5 suggestions', 'region: Suggested from AI answers, 5 suggestions', 'region: Suggestions to add']);
    const chips = nodes.filter((x) => x.role?.value === 'button' && SHOWN.includes(x.name?.value)).map((x) => x.name.value);
    assert.deepEqual(chips, SHOWN);
  });
});
