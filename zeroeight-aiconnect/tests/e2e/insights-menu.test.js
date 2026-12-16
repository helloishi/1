// Owner's decision 77 (11 Nov 2026, contract 1.5.0, package P6 of build 55-36): the left menu "Insights" shows whenever
// a business is open (it replaces 55-32's "only while it holds the card"), its items in this order: "Suggested from AI
// answers" (the card, none when there is nothing to suggest), "From your website" (decision 83, not in this build),
// "Summary of AI answers" (decision 79, decided on 12 Nov 2026, build 55-37 P7: shown whenever a question is chosen in
// step 2, so the menu shows for every business with a chosen question; its block is tests/e2e/summary.test.js's), "Why
// am I not in AI answers?" (decision 81 revised, evening, on backend 94: shown only while step 4 shows
// answers to the question chosen in step 2 and none of them gives the business a position). A reader item opens a wide
// reading dialog: a sheet (modal, Close and Esc, the focus back on its item, a full-screen sheet under 600px), wider
// than the other sheets and of a fixed height from 600 × 500, headed by the block's name with the context line
// "Business · Offer · “question”". P6 is the frame: opening an item sends nothing (P9's why block, whose presses are
// tests/e2e/why.test.js's, draws "Ask AI why" and nothing more until it is pressed). One side panel
// at a time (panelGroup); the page moves right of the menu, and of the panel while it is open; with no item at all
// (nothing to suggest and no question chosen) there is no menu. Data: the owner's WOLK (tests/e2e/wolk.js; Claude never names WOLK on question 31, ChatGPT ranks
// it), the suggestions of tests/e2e/suggest.js; the long text is the summary sample c:1049, read verbatim from the
// contract text by line number.
// Build 55-39 P3 (the design spec accepted on 13 Nov 2026, owner's question 5), old tests kept and rewritten to it:
// from 840 × 600 the reading dialog takes the answer popup's 95% frame (95vw × 95dvh, centred), its body scrolling on
// its own under the head and the context, the text in a centred column of at most 680px; under that as before
// (min(1200, width − 48) × 88%; a full-screen sheet under 600px) with only the head sticking. Opening the why item now
// reads the question's GET /responses once per question per page (its earlier replies, contract 1.5.1's
// "why_because" rows; e2e/why.test.js), never on hover or focus.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { e2eSuite, assertNoJsErrors, TEST_TIMEOUT, webOff } from './fixture.js';
import { apiCalls, until } from './ui.js';
import { wolkPage, settled, PHONE, QUESTIONS, LLMS3, SERIES } from './wolk.js';
import { SUGGESTED } from './suggest.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// The page's clock on 5 Nov 2026, 12:00 UTC (Date.now moves on from there with real time), for the test whose periods
// must hold the WOLK answers of 20-21 Oct 2026 (tests/e2e/wolk.js) in 30 days but not in 7. Without it the 30-day
// period lost them on 20 Nov 2026 and decision 81's test failed (found in the review of 55-44 step 1, 29 Nov 2026; it
// failed before 55-44 too).
const NOV5 = `(() => { const realNow = Date.now.bind(Date); const offset = ${Date.parse('2026-11-05T12:00:00Z')} - realNow(); Date.now = () => realNow() + offset; })();`;
const onNov5 = (ctx) => ctx.page.send('Page.addScriptToEvaluateOnNewDocument', { source: NOV5 });
const C = fs.readFileSync(new URL('../../ai-connect/ai-connect-api-v2-contract-2.0.0-202612111640.txt', import.meta.url), 'utf8').split('\n');
const SUMMARY_TEXT = JSON.parse(`{${C[1049 - 1].replace(/,$/, '')}}`).response_text; // 1.6.0: the nested response's new keys follow it
const CARD = 'section.suggest-card';
const TOGGLE = `${CARD} button.suggest-toggle`;
const ITEM = (k) => `aside.side button.side-item[data-insight="${k}"]`;
const DIALOG = 'dialog.reading-dialog';
const WHY = 'Why am I not in AI answers?';
const SUMMARY = 'Summary of AI answers'; // build 55-37 P7: whenever a question is chosen
// Build 55-41 (judgement call 55-41): the items of "This offer", whenever an offer is chosen in step 1, before the
// question's (the group sits between "Your business" and "This question"). The lists below gained them.
const OFFER = ['How AI answers see this offer', 'How each AI sees this offer'];
const Q1 = QUESTIONS[0].text;
// Question 31 with Claude alone: five answers, none names WOLK (wolk.js WOLK_CLAUDE), so the why item shows.
const CLAUDE = '?place=12&llm=2';
// The page centred in the window with no menu at 1280: (1280 − 1120) / 2, plus its own 16px side.
const USUAL = (1280 - 1120) / 2 + 16;

// The menu as it is drawn: its display and position, its box, the names of its shown items in order (the card's head
// by its name; an item held unseen while step 4 loads is not shown), main's left / top, no sideways scroll, and where
// the focus is.
const readMenu = (page) => page.evaluate(() => {
  const side = document.querySelector('aside.side');
  const shown = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility === 'visible';
  const box = (e) => { if (!shown(e)) return null; const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; };
  const ae = document.activeElement;
  return {
    side: side ? [getComputedStyle(side).display, getComputedStyle(side).position] : null,
    box: box(side),
    items: side ? [...side.querySelectorAll('button.suggest-toggle, button.side-item')].filter(shown)
      // Build 55-39 P4: the words shown (an item's screen-reader words, ", ready to read" and the like, left out).
      .map((b) => {
        if (b.classList.contains('suggest-toggle')) return b.querySelector('.suggest-toggle-name').textContent;
        const c = b.cloneNode(true);
        c.querySelectorAll('.sr-only').forEach((x) => x.remove());
        return c.textContent;
      }) : [],
    heights: side ? [...side.querySelectorAll('button.suggest-toggle, button.side-item')].filter(shown).map((b) => Math.round(b.getBoundingClientRect().height)) : [],
    main: box(document.querySelector('main')),
    wide: document.documentElement.scrollWidth <= innerWidth,
    focus: ae?.matches?.('button.side-item') ? ['item', ae.dataset.insight] : ae?.matches?.('button.suggest-toggle') ? ['toggle'] : ae?.tagName ?? null,
    pressed: side ? [...side.querySelectorAll('button.side-item.is-open')].map((b) => b.dataset.insight) : [],
    panel: document.querySelector('section.suggest-card button.suggest-toggle')?.getAttribute('aria-expanded') ?? null,
  };
});
// The reading dialog, if any: open and modal, its box, its name (the h2 it is labelled by), the context line (text, the
// quotes CSS draws, the question's lang), its body, Close, the sticky top, and where the focus is.
const readReading = (page) => page.evaluate((sel) => {
  const d = document.querySelector(sel);
  if (!d) return null;
  const r = d.getBoundingClientRect();
  const h2 = document.getElementById(d.getAttribute('aria-labelledby'));
  const ctx = d.querySelector('.sheet-context');
  const q = ctx?.querySelector('.q');
  const close = d.querySelector('.dialog-close');
  const ae = document.activeElement;
  return {
    open: d.open, modal: d.matches(':modal'), cls: d.className,
    box: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)],
    name: [h2?.tagName ?? null, h2?.textContent ?? null, !!h2 && d.contains(h2)],
    ctx: ctx?.textContent ?? null,
    quotes: q ? [getComputedStyle(q, '::before').content, getComputedStyle(q, '::after').content] : null,
    qLang: q?.getAttribute('lang') ?? null,
    body: d.querySelector('.sheet-body')?.childNodes.length ?? null,
    close: close ? [close.textContent, Math.round(close.getBoundingClientRect().height) >= 44] : null,
    focus: ae === d ? 'dialog' : ae?.textContent ?? null,
    wide: d.scrollWidth <= d.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth,
  };
}, DIALOG);
// What a screen reader finds in the menu: the roles and names under the aside's landmark (ignored nodes skipped), a
// list with the number of its items.
const axMenu = async (page) => {
  await page.send('Accessibility.enable');
  const { nodes } = await page.send('Accessibility.getFullAXTree');
  const byId = new Map(nodes.map((n) => [n.nodeId, n]));
  const kids = (n) => (n.childIds || []).map((id) => byId.get(id)).filter(Boolean)
    .flatMap((c) => (c.ignored ? kids(c) : [c]));
  const side = nodes.find((n) => !n.ignored && n.role?.value === 'complementary');
  const out = [];
  const walk = (n) => {
    for (const c of kids(n)) {
      const role = c.role?.value;
      out.push(role === 'list' ? `list ${kids(c).length}` : `${role}: ${(c.name?.value ?? '').replace(/\s+/g, ' ').trim()}`);
      walk(c);
    }
  };
  if (side) walk(side);
  return out.filter((x) => /^(list|listitem|button|heading)\b/.test(x));
};
// Build 55-41: with the two offer items the phone menu folds whenever a question is chosen (from 3 items): opened first.
const unfold = (page) => page.evaluate(() => {
  const b = document.querySelector('aside.side button.side-toggle');
  if (b && b.getClientRects().length && b.getAttribute('aria-expanded') === 'false') b.click();
});
const openReader = async (page, key) => {
  await unfold(page);
  await page.click(ITEM(key));
  await page.waitFor((s) => document.querySelector(s)?.open, { message: `the ${key} dialog` }, DIALOG);
};
const gone = (page) => page.waitFor((s) => !document.querySelector(s), { message: 'the reading dialog closed' }, DIALOG);
// Hover and focus over every control of the page and of the open dialog: nothing may be fetched for it.
const sweep = (page) => page.evaluate(() => {
  for (const b of document.querySelectorAll('button, a, select')) {
    for (const type of ['pointerover', 'mouseover', 'mouseenter', 'mousemove']) b.dispatchEvent(new MouseEvent(type, { bubbles: true }));
    b.focus();
  }
});
// A press in step 2, 3 or 4, then step 4 drawn (from memory or after its load).
const press = async (page, sel) => { await page.click(sel); await settled(page); await sleep(150); };

e2eSuite('e2e: the Insights menu frame (owner\'s decision 77, build 55-36 P6)', (withGate) => {
  // Build 55-39: this file pins the menu (its items, their order, the phone's fold from 3 items, the header) as it is
  // without "From your website", which sits behind the release gate WEB_OFFERINGS (texts.js): every test runs with the
  // gate off (webOff: the mock serves texts.js with it false), so it holds for either release value. The menu with that
  // item (after the card in "Your business", for a business without a website too, and the fold counting it):
  // e2e/web-offerings-55-39.test.js.
  const fresh = webOff(withGate);

  test('1280, nothing to suggest, answers that never give WOLK a position: the menu is there (fixed, 200px) with "Why am I not in AI answers?", the page right of it; the item opens the reading dialog — its name, "WOLK · cheesecake · “question”", the 95% frame (build 55-39 P3) —, Close and Esc give the focus back to the item; only the first opening reads the question\'s responses, nothing on hover and focus', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { suggested: [], query: CLAUDE });
    let m = await readMenu(page);
    assert.deepEqual([m.side, m.box[0], m.box[2], m.items], [['block', 'fixed'], 0, 200, [...OFFER, SUMMARY, WHY]], 'the menu with its reading items, no card');
    assert.ok(m.main[0] >= 200, `the page right of the menu (${m.main[0]})`);
    assert.equal(m.wide, true);
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('aside.side button.side-item')].map((b) => [b.type, b.getAttribute('aria-haspopup'), b.closest('ul')?.getAttribute('role')])),
      [['button', 'dialog', 'list'], ['button', 'dialog', 'list'], ['button', 'dialog', 'list'], ['button', 'dialog', 'list']],
      'two readers since build 55-37: "Summary of AI answers" first (decision 77); build 55-41: the offer\'s two before them, in their own list');
    page.requests.length = 0;
    await openReader(page, 'why');
    let d = await readReading(page);
    assert.deepEqual([d.open, d.modal, d.name, d.focus], [true, true, ['H2', WHY, true], 'dialog'], 'a modal dialog named by its h2, the focus on it');
    assert.deepEqual([d.ctx, d.quotes, d.qLang], [`WOLK · cheesecake · ${Q1}`, ['"“"', '"”"'], null], 'business · offer · the question chosen in step 2, its quotes drawn by CSS');
    assert.deepEqual([d.box[2], d.box[3]], [Math.round(1280 * 0.95), Math.round(900 * 0.95)], 'the answer popup\'s 95% frame (owner\'s question 5), a fixed height');
    assert.ok(Math.abs(d.box[0] - (1280 - d.box[2]) / 2) <= 1 && Math.abs(d.box[1] - (900 - d.box[3]) / 2) <= 1, `centred (${d.box})`);
    assert.ok(d.cls.includes('sheet-dialog') && d.cls.includes('reading-why'), d.cls);
    assert.deepEqual([d.body, d.close], [2, ['Close', true]], 'the why block: the rail and column grid, its status line (tests/e2e/why.test.js)');
    m = await readMenu(page);
    assert.deepEqual(m.pressed, ['why'], 'its item reads as pressed while it is open');
    await sweep(page);
    await page.click(`${DIALOG} .dialog-close`);
    await gone(page);
    m = await readMenu(page);
    assert.deepEqual([m.focus, m.pressed], [['item', 'why'], []], 'Close: the focus back on its item');
    // The keyboard: Enter on the item, Esc.
    await page.evaluate((s) => document.querySelector(s).focus(), ITEM('why'));
    await page.press('Enter');
    await page.waitFor((s) => document.querySelector(s)?.open, { message: 'the why dialog' }, DIALOG);
    d = await readReading(page);
    assert.deepEqual([d.name[1], d.ctx, d.focus], [WHY, `WOLK · cheesecake · ${Q1}`, 'dialog']);
    await page.press('Escape');
    await gone(page);
    assert.deepEqual((await readMenu(page)).focus, ['item', 'why'], 'Esc: the focus back on its item');
    // The backdrop closes it too (a press that starts and ends on it).
    await openReader(page, 'why');
    await page.clickAt(8, 450);
    await gone(page);
    assert.deepEqual((await readMenu(page)).focus, ['item', 'why']);
    await sweep(page);
    await sleep(200);
    assert.deepEqual(apiCalls(page).map((c) => `${c.method} ${c.path}?${new URLSearchParams(c.query)}`), ['GET /responses?question_id=31'],
      'the first opening reads the question\'s responses (build 55-39 P3); opening again, closing, hover and focus send nothing');
    assertNoJsErrors(page);
  });

  test('with suggestions: the card first, then the reader; its panel open, the page right of it, the reader\'s dialog leaves it open and gives the focus back to the item; panelGroup closes every other panel, never the one opened', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { suggested: SUGGESTED, query: CLAUDE });
    await page.waitFor((s) => document.querySelector(`${s} .suggest-count:not([hidden])`), { message: 'card drawn' }, CARD);
    let m = await readMenu(page);
    assert.deepEqual(m.items, ['Suggested from AI answers', ...OFFER, SUMMARY, WHY], 'decision 77: the order');
    const closedLeft = m.main[0];
    await page.click(TOGGLE);
    await sleep(250);
    m = await readMenu(page);
    assert.equal(m.panel, 'true');
    assert.ok(m.main[0] >= 560, `the page right of the panel (${m.main[0]}, was ${closedLeft})`);
    page.requests.length = 0;
    await openReader(page, 'why');
    await page.press('Escape');
    await gone(page);
    m = await readMenu(page);
    assert.deepEqual([m.panel, m.focus], ['true', ['item', 'why']], 'the panel stays open; the focus on the item');
    assert.ok(m.main[0] >= 560);
    await page.click(TOGGLE);
    await sleep(250);
    m = await readMenu(page);
    assert.deepEqual([m.panel, m.main[0]], ['false', closedLeft], 'closed: the page back right of the menu');
    assert.deepEqual(apiCalls(page).map((c) => `${c.method} ${c.path}`), ['GET /responses'], 'the why dialog\'s one read (build 55-39 P3)');
    // The rule itself, as P11's "From your website" will use it.
    const calls = await page.evaluate(async () => {
      const { panelGroup } = await import('/admin/app.js');
      const g = panelGroup();
      const log = [];
      g.add('suggest', () => log.push('suggest'));
      g.add('web', () => log.push('web'));
      g.opened('suggest');
      g.opened('web');
      g.opened('other');
      return log;
    });
    assert.deepEqual(calls, ['web', 'suggest', 'suggest', 'web']);
    assertNoJsErrors(page);
  });

  test('the reader follows step 2: an offer with no question has none (build 55-41: the offer\'s two items stay, so the menu stays, the page with it); back on an offer with questions it returns; the dialog names the question chosen, its lang from langOf', { timeout: TEST_TIMEOUT }, async (t) => {
    const ru = 'Где в Лондоне лучший чизкейк?';
    const questions = [{ ...QUESTIONS[0], text: ru }, ...QUESTIONS.slice(1)];
    const offerings = [{ id: 5, place_id: 12, title: 'cheesecake' }, { id: 6, place_id: 12, title: 'Coffee' }];
    const { page } = await wolkPage(fresh, t, { suggested: [], questions, offerings, query: CLAUDE });
    let m = await readMenu(page);
    assert.deepEqual([m.side?.[0], m.items], ['block', [...OFFER, SUMMARY, WHY]]);
    const withMenu = m.main[0];
    page.requests.length = 0;
    await page.click('[data-focus="offering-6"]');
    await settled(page);
    await sleep(250);
    m = await readMenu(page);
    // Build 55-41 (was: no question, nothing to suggest — no menu, the page at its usual place): the offer's two items
    // need only the offer, so the menu stays with them, the page with it.
    assert.deepEqual([m.side?.[0], m.items, m.main[0]], ['block', OFFER, withMenu], 'no question: the offer\'s items alone, the page stays');
    assert.equal(m.wide, true);
    await page.click('[data-focus="offering-5"]');
    await settled(page);
    await sleep(250);
    m = await readMenu(page);
    assert.deepEqual([m.side?.[0], m.items, m.main[0]], ['block', [...OFFER, SUMMARY, WHY], withMenu]);
    await openReader(page, 'why');
    let d = await readReading(page);
    assert.deepEqual([d.ctx, d.qLang], [`WOLK · cheesecake · ${ru}`, 'ru'], 'the question as written, read with its own voice');
    await page.press('Escape');
    await gone(page);
    // Another question chosen (Claude: one answer names WOLK without a place, one does not name it): the next dialog
    // names it.
    await press(page, '[data-focus="question-33"]');
    await openReader(page, 'why');
    d = await readReading(page);
    assert.deepEqual([d.ctx, d.qLang], [`WOLK · cheesecake · ${QUESTIONS[2].text}`, null]);
    await page.press('Escape');
    await gone(page);
    assert.deepEqual(apiCalls(page).filter((c) => !/^\/analytics_data/.test(c.path)).map((c) => `${c.path} ${c.query.question_id}`), ['/responses 31', '/responses 33'],
      'besides the chart\'s own loads, each why dialog\'s question read once (build 55-39 P3)');
    assertNoJsErrors(page);
  });

  // Owner's decisions of 11 Nov 2026, evening (81 revised; backend 94: "Кнопку показывать, когда ± все точки на нуле
  // (позиций нет)"): the item follows what step 4 shows — the chosen assistants' answers to the chosen question in the
  // period —, from memory, with no request of its own.
  test('decision 81 revised: "Why am I not in AI answers?" only while step 4 shows answers and none gives WOLK a position — not with a ranked answer (ChatGPT, alone or beside Claude), not without answers (Asked tonight) or with none in the period; named without a place counts as no position; a redraw that keeps it leaves the focus on it', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { suggested: [], before: onNov5 });
    let m = await readMenu(page);
    assert.deepEqual([m.side?.[0], m.items], ['block', [...OFFER, SUMMARY]], 'ChatGPT ranks WOLK on question 31 and there is nothing to suggest: no why item (the summary item: a question is chosen, build 55-37)');
    const left = m.main[0];
    assert.ok(left >= 200 && left !== USUAL, `the page right of the menu (${left})`);
    page.requests.length = 0;
    await press(page, '[data-focus="llm-2"]');
    m = await readMenu(page);
    assert.deepEqual([m.side?.[0], m.items], ['block', [...OFFER, SUMMARY]], 'Claude beside ChatGPT: ChatGPT\'s answers still give WOLK a position');
    await press(page, '[data-focus="llm-1"]');
    m = await readMenu(page);
    assert.deepEqual([m.side?.[0], m.items, m.main[0]], ['block', [...OFFER, SUMMARY, WHY], left], 'Claude alone: none of its answers names WOLK');
    await press(page, '[data-focus="question-32"]');
    m = await readMenu(page);
    assert.equal(await page.evaluate(() => document.querySelector('.chart-area .notice-title')?.textContent), 'Asked tonight');
    assert.deepEqual([m.side?.[0], m.items, m.main[0]], ['block', [...OFFER, SUMMARY], left], 'no answers from Claude: no why item, the page stays');
    await press(page, '[data-focus="question-33"]');
    m = await readMenu(page);
    assert.deepEqual([m.side?.[0], m.items], ['block', [...OFFER, SUMMARY, WHY]], 'named without a place and not named: no position');
    // The period: none of its answers in the last 7 days (on the page's 5 Nov 2026), then all of them again.
    await press(page, '.period-btn[data-period="7"]');
    assert.ok(await page.evaluate(() => !!document.querySelector('.chart-area .notice-period')), 'step 4: no answers in the period');
    assert.deepEqual((await readMenu(page)).items, [...OFFER, SUMMARY], 'no answers shown: no why item');
    await press(page, '.period-btn[data-period="all"]');
    assert.deepEqual((await readMenu(page)).items, [...OFFER, SUMMARY, WHY]);
    // A drawing that keeps it shown never hides it for a moment: the focus stays on it.
    await page.evaluate((s) => document.querySelector(s).focus(), ITEM('why'));
    await page.evaluate(() => document.querySelector('.period-btn[data-period="30"]').click());
    await sleep(200);
    m = await readMenu(page);
    assert.deepEqual([m.items, m.focus], [[...OFFER, SUMMARY, WHY], ['item', 'why']], 'redrawn for 30 days: still shown, the focus on it');
    // Only step 4's own loads (Claude's answers to 31, 32 and 33); the item asks nothing.
    assert.deepEqual(apiCalls(page).map((c) => [c.path, c.query.question_id, c.query.llm_id]),
      [['/analytics_data.json', '31', '2'], ['/analytics_data.json', '32', '2'], ['/analytics_data.json', '33', '2']]);
    assertNoJsErrors(page);
  });

  test('decision 81 revised, while answers are on their way or failed: no item until every chosen assistant\'s answers are in (one still loading or one failed might give a position); Try again that brings none shows it', { timeout: TEST_TIMEOUT }, async (t) => {
    let release;
    const held = new Promise((r) => { release = r; });
    let geminiFails = true;
    const series = async (q) => {
      const key = `${q.question_id}:${q.llm_id}`;
      if (key === '31:2') { await held; return SERIES[key]; }
      if (key === '31:3') return geminiFails ? { status: 500, body: { error: 'boom' } } : [];
      return SERIES[key] ?? [];
    };
    const { page } = await wolkPage(fresh, t, { suggested: [], llms: LLMS3, query: CLAUDE, wait: false, series });
    await page.waitFor(() => document.querySelector('.chart-area .loading-line'), { message: 'Claude\'s answers on their way' });
    let m = await readMenu(page);
    assert.deepEqual([m.side?.[0], m.items], ['block', [...OFFER, SUMMARY]], 'loading: no why item (the summary item: a question is chosen)');
    release();
    await settled(page);
    await sleep(150);
    assert.deepEqual((await readMenu(page)).items, [...OFFER, SUMMARY, WHY], 'in: none names WOLK');
    // Gemini beside Claude: its load fails.
    await page.click('[data-focus="llm-3"]');
    await page.waitFor(() => document.querySelector('#chart-compare .compare-retry'), { message: 'Gemini failed' });
    await sleep(150);
    m = await readMenu(page);
    assert.deepEqual([m.side?.[0], m.items], ['block', [...OFFER, SUMMARY]], 'one assistant failed: no why item');
    geminiFails = false;
    await page.click('#chart-compare .compare-retry');
    await page.waitFor(() => !document.querySelector('#chart-compare .compare-retry, #chart-compare .skeleton'), { message: 'Gemini in' });
    await sleep(150);
    m = await readMenu(page);
    assert.deepEqual([m.side?.[0], m.items], ['block', [...OFFER, SUMMARY, WHY]], 'Gemini has no answers, Claude\'s give no position: the item');
    assertNoJsErrors(page);
  });

  // Review of P6's evening rework (12 Nov 2026): with nothing to suggest the why item was the menu's only item and every
  // load in step 4 hid it, so the aside and the page's shift left and came back (at 1280 the pressed question moved
  // 120px under the pointer and back; at 1024 the columns reflowed). An item shown before is now held, unseen, while
  // step 4 waits for answers; the final state decides.
  test('a load in step 4 holds the item\'s place unseen (1024 and 1280, nothing to suggest): the menu, the page, its columns and the pressed switch stay put while a question\'s or a newly chosen assistant\'s answers are on their way, nothing offered, focusable or read meanwhile; then the item again, or (since build 55-37) the summary item alone once the answers say so', { timeout: TEST_TIMEOUT * 2 }, async (t) => {
    for (const width of [1024, 1280]) {
      const holds = new Map();
      const series = async (q) => {
        const key = `${q.question_id}:${q.llm_id}`;
        if (['33:2', '33:3', '32:2'].includes(key)) await new Promise((r) => holds.set(key, r));
        return SERIES[key] ?? [];
      };
      const release = async (key) => { await until(() => holds.has(key), `${key} on its way`); holds.get(key)(); };
      const { page } = await wolkPage(fresh, t, { suggested: [], llms: LLMS3, query: CLAUDE, viewport: { width, height: 900 }, series });
      // The columns' and the switches' boxes in the page (left, top, width; a press may scroll it).
      const layout = () => page.evaluate(() => {
        const r = (e) => { const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top + scrollY), Math.round(b.width)]; };
        return [...[...document.querySelectorAll('.analytics > *')].filter((e) => e.getClientRects().length),
          ...['question-33', 'question-32', 'llm-3'].map((k) => document.querySelector(`[data-focus="${k}"]`))].map(r);
      });
      // Since build 55-37 the summary item stays shown (a question is chosen): the list reads as one item, the why
      // item's.
      const unseen = async (what) => {
        assert.equal(await page.evaluate((s) => { document.querySelector(s).focus(); return document.activeElement?.matches(s) ?? false; }, ITEM('why')), false, `${width}, ${what}: the item takes no focus`);
        const ax = await axMenu(page);
        assert.ok(!ax.some((x) => x.includes(WHY)) && ax.includes('list 1') && ax.includes(`button: ${SUMMARY}`), `${width}, ${what}: nothing of it read (${ax.join(' | ')})`);
      };
      let m = await readMenu(page);
      assert.deepEqual([m.side, m.items], [['block', 'fixed'], [...OFFER, SUMMARY, WHY]], `${width}: the items, no card`);
      const left = m.main[0];
      const before = await layout();
      await page.click('[data-focus="question-33"]');
      await page.waitFor(() => document.querySelector('.chart-area .loading-line'), { message: 'question 33 on its way' });
      await sleep(250);
      m = await readMenu(page);
      assert.deepEqual([m.side, m.items, m.main[0], m.wide], [['block', 'fixed'], [...OFFER, SUMMARY], left, true], `${width}, question 33 on its way: the menu and the page stay, the why item not offered`);
      assert.deepEqual(await layout(), before, `${width}: the columns and the switches stay put`);
      await unseen('question 33 on its way');
      await release('33:2');
      await settled(page);
      await sleep(250);
      m = await readMenu(page);
      assert.deepEqual([m.items, m.main[0]], [[...OFFER, SUMMARY, WHY], left], `${width}: Claude never ranks WOLK on 33: the item again`);
      // A newly chosen assistant's answers on their way: Gemini beside Claude, a loading row in the compare table.
      await page.click('[data-focus="llm-3"]');
      await page.waitFor(() => document.querySelector('#chart-compare .compare-loading'), { message: 'Gemini on its way' });
      await sleep(250);
      m = await readMenu(page);
      assert.deepEqual([m.side?.[0], m.items, m.main[0]], ['block', [...OFFER, SUMMARY], left], `${width}, Gemini on its way: the menu stays`);
      assert.deepEqual(await layout(), before, `${width}, Gemini on its way: the columns and the switches stay put`);
      await unseen('Gemini on its way');
      await release('33:3');
      await settled(page);
      await sleep(250);
      assert.deepEqual((await readMenu(page)).items, [...OFFER, SUMMARY, WHY], `${width}: Gemini has no answers to 33`);
      // Answers that say no: question 32 has none from either (Asked tonight). Held while Claude's are on their way,
      // then no why item (the summary item stays, and the menu with it).
      await page.click('[data-focus="question-32"]');
      await page.waitFor(() => document.querySelector('.chart-area .skeleton'), { message: 'question 32 on its way' });
      await sleep(250);
      m = await readMenu(page);
      assert.deepEqual([m.side?.[0], m.items, m.main[0]], ['block', [...OFFER, SUMMARY], left], `${width}, question 32 on its way: the menu stays`);
      await release('32:2');
      await settled(page);
      await sleep(250);
      m = await readMenu(page);
      assert.equal(await page.evaluate(() => document.querySelector('.chart-area .notice-title')?.textContent), 'Asked tonight');
      assert.deepEqual([m.side?.[0], m.items, m.main[0]], ['block', [...OFFER, SUMMARY], left], `${width}: no answers, no why item; the menu and the page stay`);
      assertNoJsErrors(page);
    }
  });

  // Review of P6's evening rework (12 Nov 2026): the readers' list stayed in the menu with no item shown, so after the
  // card a screen reader found "list, 0 items".
  // Since build 55-37 the summary item shows whenever a question is chosen: an offer with no question leaves the card
  // alone in the menu.
  test('no empty list in the menu: with the card and no reader item (an offer with no question) the readers\' list is not drawn nor read; with a question it is a list of one (the summary item), of two with the why item', { timeout: TEST_TIMEOUT }, async (t) => {
    const offerings = [{ id: 5, place_id: 12, title: 'cheesecake' }, { id: 6, place_id: 12, title: 'Coffee' }];
    const { page } = await wolkPage(fresh, t, { suggested: SUGGESTED, offerings, query: '?place=12&offering=6&llm=1' });
    await page.waitFor((s) => document.querySelector(`${s} .suggest-count:not([hidden])`), { message: 'card drawn' }, CARD);
    let m = await readMenu(page);
    assert.deepEqual(m.items, ['Suggested from AI answers', ...OFFER], 'build 55-41: the offer\'s items with the offer alone');
    assert.equal(await page.evaluate(() => document.querySelector('aside.side ul.side-items').getClientRects().length), 0, 'the list not drawn');
    let ax = await axMenu(page);
    // Build 55-41: the offer's own list of two is read (was: no list at all); never the question's empty one.
    assert.deepEqual(ax.filter((x) => /^list \d+$/.test(x)), ['list 2'], `only the offer's list read in the menu (${ax.join(' | ')})`);
    await press(page, '[data-focus="offering-5"]');
    m = await readMenu(page);
    assert.deepEqual(m.items, ['Suggested from AI answers', ...OFFER, SUMMARY], 'a question chosen (ChatGPT ranks WOLK): the summary item');
    ax = await axMenu(page);
    assert.deepEqual(ax.slice(ax.indexOf('list 1')), ['list 1', 'listitem: ', `button: ${SUMMARY}`], ax.join(' | '));
    assert.deepEqual(ax.slice(ax.indexOf('list 2'), ax.indexOf('list 2') + 5), ['list 2', 'listitem: ', `button: ${OFFER[0]}`, 'listitem: ', `button: ${OFFER[1]}`], 'build 55-41: the offer\'s list first');
    await press(page, '[data-focus="llm-2"]');
    await press(page, '[data-focus="llm-1"]');
    m = await readMenu(page);
    assert.deepEqual(m.items, ['Suggested from AI answers', ...OFFER, SUMMARY, WHY], 'Claude alone: the why item too');
    ax = await axMenu(page);
    assert.deepEqual(ax.slice(ax.lastIndexOf('list 2')), ['list 2', 'listitem: ', `button: ${SUMMARY}`, 'listitem: ', `button: ${WHY}`], ax.join(' | '));
    assertNoJsErrors(page);
  });

  test('the first load leaves no empty menu: no aside until the page is drawn; leaving the screen with a reading dialog open closes it', { timeout: TEST_TIMEOUT }, async (t) => {
    let release;
    const held = new Promise((r) => { release = r; });
    const { page } = await wolkPage(fresh, t, { suggested: [], query: CLAUDE, wait: false, places: async () => { await held; return { status: 200, body: [{ id: 12, title: 'WOLK', category_id: 2 }] }; } });
    await sleep(300);
    assert.equal(await page.evaluate(() => document.querySelectorAll('aside.side').length), 0, 'nothing while the page loads');
    release();
    await settled(page);
    assert.deepEqual((await readMenu(page)).items, [...OFFER, SUMMARY, WHY]);
    await openReader(page, 'why');
    // The browser's Back to the start screen (the modal dialog leaves no link of the page to press).
    await page.evaluate(() => { history.pushState(null, '', '/admin/'); dispatchEvent(new PopStateEvent('popstate')); });
    await page.waitFor(() => document.querySelector('main h1')?.textContent === 'Your businesses', { message: 'left the screen' });
    await sleep(300);
    assert.equal(await page.evaluate((s) => document.querySelectorAll(s).length, DIALOG), 0, 'closed with the screen');
    assertNoJsErrors(page);
  });

  // Build 55-39 P4 (the design spec accepted on 13 Nov 2026, function "menuIA"; owner's questions 8 and 9), rewritten:
  // the reading items now sit under the group label "This question" and the chosen question (no longer right under the
  // card), and on a phone the menu of three items is folded into one row until it is pressed open (the page right
  // under the menu either way). e2e/menu-site-55-39.test.js tests the groups and the fold themselves.
  test('under 1024 the menu is a line at the top of the page: the card, then "This question" and the readers, 44px, the page under it (a phone: folded, pressed open); the dialog at 1000 × 800 the 95% frame (build 55-39 P3), on a phone a full-screen sheet (Close 44px); no sideways scroll', { timeout: TEST_TIMEOUT }, async (t) => {
    for (const viewport of [{ width: 1000, height: 800 }, PHONE]) {
      const { page } = await wolkPage(fresh, t, { suggested: SUGGESTED, viewport, query: CLAUDE });
      await page.waitFor((s) => document.querySelector(`${s} .suggest-count:not([hidden])`), { message: 'card drawn' }, CARD);
      if (viewport.width < 600) {
        assert.deepEqual((await readMenu(page)).items, [], 'phone, three items: folded');
        await page.click('aside.side button.side-toggle');
      }
      const m = await readMenu(page);
      assert.deepEqual([m.side, m.items], [['block', 'static'], ['Suggested from AI answers', ...OFFER, SUMMARY, WHY]], `${viewport.width}: in the page`);
      assert.ok(m.heights.every((x) => x >= 44), `${viewport.width}: 44px targets (${m.heights})`);
      assert.ok(m.main[1] >= m.box[1] + m.box[3] - 1, `${viewport.width}: the page under the menu`);
      assert.equal(m.wide, true);
      // The card, then the question group (its label and the question), the readers right under them, the page right
      // under the menu.
      const order = await page.evaluate((s) => {
        const r = (sel) => document.querySelector(sel).getBoundingClientRect();
        const label = 'aside.side .side-group-question .side-group-title', cap = 'aside.side .side-caption';
        return { label: r(label).top >= r(s).bottom, item: Math.round(r('aside.side .side-items').top - r(cap).bottom), page: Math.round(r('main').top - r('aside.side').bottom) };
      }, CARD);
      assert.equal(order.label, true, `${viewport.width}: "This question" under the card`);
      assert.ok(order.item >= 0 && order.item <= 6, `${viewport.width}: the readers right under the question (${order.item})`);
      if (viewport.width < 600) assert.ok(order.page >= 0 && order.page <= 1, `phone: the page right under the menu (${order.page})`);
      page.requests.length = 0;
      await openReader(page, 'why');
      const d = await readReading(page);
      const want = viewport.width < 600 ? [0, 0, viewport.width, viewport.height] : [null, null, Math.round(viewport.width * 0.95), Math.round(viewport.height * 0.95)];
      assert.deepEqual(viewport.width < 600 ? d.box : [null, null, d.box[2], d.box[3]], want, `${viewport.width}: the dialog's box`);
      assert.deepEqual([d.ctx, d.close, d.wide], [`WOLK · cheesecake · ${Q1}`, ['Close', true], true]);
      await page.click(`${DIALOG} .dialog-close`);
      await gone(page);
      assert.deepEqual((await readMenu(page)).focus, ['item', 'why']);
      assert.deepEqual(apiCalls(page).map((c) => `${c.method} ${c.path}`), ['GET /responses'], 'the why dialog\'s one read (build 55-39 P3)');
      assertNoJsErrors(page);
    }
  });

  test('widths 1024–1700, the panel open and closed: the page right of the menu / panel, its columns apart, no sideways scroll; the reading dialog 95% wide (build 55-39 P3), centred, its rail and column a centred 220 + 40 + 680 grid', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { suggested: SUGGESTED, viewport: { width: 1024, height: 900 }, query: CLAUDE });
    await page.waitFor((s) => document.querySelector(`${s} .suggest-count:not([hidden])`), { message: 'card drawn' }, CARD);
    for (const open of [false, true]) {
      if (open) await page.click(TOGGLE);
      for (const w of [1024, 1100, 1280, 1366, 1440, 1700]) {
        await page.setViewport(w, 900);
        await sleep(250);
        const m = await readMenu(page);
        const edge = open ? 560 : 200;
        assert.ok(m.main[0] >= edge, `${w} ${open ? 'open' : 'closed'}: the page (${m.main[0]}) right of ${edge}`);
        assert.equal(m.wide, true, `${w}: no sideways scroll`);
        const overlap = await page.evaluate(() => {
          const r = (e) => e.getBoundingClientRect();
          const cols = [...document.querySelectorAll('.analytics > *')].filter((e) => e.getClientRects().length).map(r);
          return cols.some((a, i) => cols.some((b, j) => j > i && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1));
        });
        assert.equal(overlap, false, `${w} ${open ? 'open' : 'closed'}: the columns do not overlap`);
        if (open) continue;
        await openReader(page, 'why');
        const d = await readReading(page);
        assert.equal(d.box[2], Math.round(w * 0.95), `${w}: the dialog's width`);
        assert.ok(Math.abs(d.box[0] - (w - d.box[2]) / 2) <= 1, `${w}: centred (${d.box[0]})`);
        const g = await page.evaluate((s) => {
          const r = (e) => e.getBoundingClientRect();
          const d = document.querySelector(s);
          const [rail, col, ctx] = [d.querySelector('.reading-rail'), d.querySelector('.reading-col'), d.querySelector('.sheet-context')];
          return { d: [r(d).left + d.clientLeft, d.clientWidth], rail: [r(rail).left, r(rail).width], col: [r(col).left, r(col).width], ctx: r(ctx).left };
        }, DIALOG);
        const inner = Math.min(940, g.d[1] - 48);
        const left = g.d[0] + (g.d[1] - inner) / 2;
        assert.ok(Math.abs(g.rail[0] - left) <= 1 && Math.abs(g.rail[1] - 220) <= 1, `${w}: the rail 220px at the grid's left (${g.rail} vs ${left})`);
        assert.ok(Math.abs(g.col[0] - (left + 260)) <= 1 && Math.abs(g.col[1] - Math.min(680, inner - 260)) <= 1, `${w}: the column at most 680px, 40px from the rail (${g.col})`);
        assert.ok(Math.abs(g.ctx - left) <= 1, `${w}: the context line on the grid's left edge (${g.ctx})`);
        await page.press('Escape');
        await gone(page);
      }
    }
    assertNoJsErrors(page);
  });

  test('a long AI text in the frame (the summary c:1049 drawn with mdView): the dialog keeps its height and scrolls inside — from 840 × 600 its body under the still head and context line (build 55-39 P3), on a phone the sheet under its sticky head —; on a phone the table scrolls in its own box, not the sheet', { timeout: TEST_TIMEOUT }, async (t) => {
    for (const viewport of [{ width: 1280, height: 900 }, PHONE]) {
      const { page } = await wolkPage(fresh, t, { suggested: [], viewport, query: CLAUDE });
      await openReader(page, 'why');
      const before = (await readReading(page)).box;
      const r = await page.evaluate(async (sel, src) => {
        const { mdView } = await import('/admin/app.js');
        const { mdBlocks } = await import('/admin/texts.js');
        const d = document.querySelector(sel);
        const body = d.querySelector('.sheet-body');
        body.append(mdView(mdBlocks(src)));
        // The scroller: the body when it scrolls on its own (the 95% frame), else the sheet.
        const scroller = getComputedStyle(body).overflowY === 'auto' ? body : d;
        scroller.scrollTop = scroller.scrollHeight;
        await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
        const box = d.getBoundingClientRect(), top = d.querySelector('.dialog-head').getBoundingClientRect();
        const ctx = d.querySelector('.sheet-context').getBoundingClientRect();
        const table = d.querySelector('.md-table');
        return {
          box: [Math.round(box.left), Math.round(box.top), Math.round(box.width), Math.round(box.height)],
          scrolled: scroller.scrollTop > 0, headAtTop: Math.abs(top.top - box.top) <= 1,
          ctxStays: scroller === body ? ctx.top >= top.bottom - 1 : null, frameStill: scroller === body ? d.scrollTop === 0 : null,
          h3: d.querySelectorAll('.sheet-body h3').length,
          sheetWide: d.scrollWidth <= d.clientWidth + 1, pageWide: document.documentElement.scrollWidth <= innerWidth,
          tableScrolls: table.scrollWidth > table.clientWidth,
        };
      }, DIALOG, SUMMARY_TEXT);
      assert.deepEqual(r.box, before, `${viewport.width}: the same box with the text in it`);
      assert.deepEqual([r.scrolled, r.headAtTop, r.h3, r.sheetWide, r.pageWide], [true, true, 1, true, true], `${viewport.width}: scrolls inside, the head stays, # under the dialog's h2`);
      assert.deepEqual([r.ctxStays, r.frameStill], viewport.width >= 840 ? [true, true] : [null, null], `${viewport.width}: the context line stays with the head, the frame itself does not scroll`);
      if (viewport.width < 600) assert.equal(r.tableScrolls, true, 'the table scrolls in its own box');
      await page.press('Escape');
      await gone(page);
      assertNoJsErrors(page);
    }
  });

  // Review of P5 (11 Nov 2026): a table that mdBlocks nests in a list item sat in a list held to the 64ch measure, so in
  // the wide dialog its box scrolled sideways where the same table at the top showed in full. A list that holds a table
  // now lets it take the whole width, as at the top; the item's words keep the measure. Build 55-39 P3: that width is
  // the reading column's (at most 680px, the design spec: "the measure stays at 64ch / 680px however big the window
  // gets"), so the text is drawn into the column here.
  test('a table nested in a list item takes the reading column\'s width like one at the top (1280: both boxes the column\'s 680px), the item\'s words keep the 64ch measure; at 375 it scrolls in its own box, the page never does; in the why window and the offer window (comprehensive check of 55-41)', { timeout: TEST_TIMEOUT }, async (t) => {
    const row = '| Отель | Упоминаний | Позиции | Как подаётся | Вид | Цена |';
    const table = [row, '|---|---|---|---|---|---|', '| Hyatt | 3 | 1, 4, 1 | центр | море | высокая |'];
    const src = [`${'Вступление к разбору ответов ИИ. '.repeat(6)}`, '',
      `- ${'Пункт списка с длинным текстом, который переносится. '.repeat(4)}`, '', ...table.map((l) => `  ${l}`), '', ...table].join('\n');
    // Comprehensive check of 55-41: the offer windows ('existing', judgement call 55-41) number the AI's bullets as the
    // why window does, so the text is drawn into both.
    for (const [key, viewport] of ['why', 'existing'].flatMap((k) => [[k, { width: 1280, height: 900 }], [k, PHONE]])) {
      const { page } = await wolkPage(fresh, t, { suggested: [], viewport, query: CLAUDE });
      await openReader(page, key);
      const r = await page.evaluate(async (sel, s) => {
        const { mdView } = await import('/admin/app.js');
        const { mdBlocks } = await import('/admin/texts.js');
        const d = document.querySelector(sel);
        const md = mdView(mdBlocks(s));
        d.querySelector('.reading-col').append(md);
        await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
        const zero = document.createElement('span');
        zero.textContent = '0';
        md.querySelector('p').append(zero);
        const ch = zero.getBoundingClientRect().width;
        zero.remove();
        const left = md.getBoundingClientRect().left;
        const [nested, top] = [...md.querySelectorAll('.md-table')];
        const fit = (box) => [Math.round(box.getBoundingClientRect().width), box.scrollWidth > box.clientWidth + 1];
        return {
          nestedInLi: nested.parentElement.tagName, nested: fit(nested), top: fit(top),
          // How far right of the text's left edge the words reach: the intro and the item's line.
          words: [md.querySelector(':scope > p'), md.querySelector('li > p')].map((p) => p.getBoundingClientRect().right - left),
          measure: 64 * ch, mdWidth: md.getBoundingClientRect().width, col: d.querySelector('.reading-col').getBoundingClientRect().width,
          pageWide: document.documentElement.scrollWidth <= innerWidth, sheetWide: d.scrollWidth <= d.clientWidth + 1,
        };
      }, DIALOG, src);
      assert.equal(r.nestedInLi, 'LI');
      assert.deepEqual([r.pageWide, r.sheetWide], [true, true], `${viewport.width}: no sideways scroll of the page or the sheet`);
      if (viewport.width >= 600) {
        assert.equal(Math.round(r.col), 680, 'the reading column: 680px');
        assert.ok(Math.abs(r.mdWidth - r.col) <= 1, `the text takes the column (${r.mdWidth})`);
        // 55-40 visual (the owner's pass of 15 Nov 2026): in the why window, where this text is drawn, the AI's bullets
        // are numbered steps indented 40px (.reading-why .md > ul > li; the offer windows' alike), not the plain list's
        // 24px; the comprehensive check of 55-41 moved the expectation from 680 - 24 to 680 - 40, and the step's words
        // to 64ch less those 40px (styles.css), so they end at the measure as the intro's do.
        assert.deepEqual([r.nested[0], r.top[0]], [680 - 40, 680], `${key}: both boxes the column's width, the nested one less only the steps' 40px indent (nested ${r.nested}, top ${r.top})`);
        for (const w of r.words) assert.ok(w <= Math.min(r.measure, r.col) + 1 && w > Math.min(r.measure, r.col) - 80, `${key}: the words keep the measure (${r.words} vs ${r.measure})`);
      } else {
        assert.equal(r.nested[1], true, 'on a phone the nested table scrolls in its own box');
      }
      await page.press('Escape');
      await gone(page);
      assertNoJsErrors(page);
    }
  });
});
