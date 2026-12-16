// Build 55-39 P4: the Insights menu and the website marker as the design spec accepted on 13 Nov 2026 draws them
// (docs/design-1.5.0/result.json, functions "menuIA" and "website"; boards Main, Website and Phone; owner's questions 8,
// 9, 10 and 15). What e2e/insights-menu.test.js (the menu's frame) and e2e/website.test.js (the field and the offers
// screen's line) do not pin:
// - owner's question 8: two groups, "YOUR BUSINESS" (the card, its head an h4 under the group's h3) and "THIS QUESTION"
//   (the chosen question under the label, Georgia italic 13/18 ink-3, two lines at most, quoted by CSS, its lang; then
//   the reading items), each label drawn only while its group has an item; the caption follows step 2;
// - the status grammar: "Name · status", the status in ink-2 after a dot screen readers skip, only "ready" in 600; they
//   hear ", being written" / ", ready to read"; the status's room reserved, so the words never move;
// - owner's question 9: on a phone, from 3 items, one closed 48px row "Insights · 3 ▾" (the chart's page right under
//   it), open "Insights ▴" with the groups in 48px rows; with "· ready" on the summary, "Insights · Summary ready ▾"
//   ("ready" in 600; readers: ", summary ready to read"); under 3 items the rows as before;
// - owner's question 10: the globe and the host (no scheme, no "www.", no trailing "/") after the name on the start list
//   (on a phone on its own line under it), under the name in the analytics header (cut at 32ch, the whole host in the
//   accessible text), in front of the offers screen's "Website: … · Change"; never a link, never the accent; no website:
//   nothing (no "Add your website" in the header: web offerings are not in this release); no request for it.
// Data: the owner's WOLK (tests/e2e/wolk.js) for the menu; the mock's The Ned (website "https://the-ned.example/") and a
// business without one for the marker.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, TEST_TIMEOUT, makeJwt, webOff } from './fixture.js';
import { signIn, until } from './ui.js';
import { wolkPage, settled, PHONE, QUESTIONS } from './wolk.js';
import { SUGGESTED } from './suggest.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const INK_2 = 'rgb(77, 75, 70)';
const INK_3 = 'rgb(114, 112, 107)';
const INK = 'rgb(20, 20, 19)';
const SUM_ITEM = 'aside.side button.side-item[data-insight="summary"]';
const TOGGLE = 'aside.side button.side-toggle';
const DIALOG = 'dialog.reading-dialog';
const SUM_RE = /\/api\/v2\/summaries(\?[^#]*)?$/;
const CLAUDE = '?place=12&llm=2'; // question 31 with Claude alone: WOLK never named, so the why item shows
const MIN = 60 * 1000;
// Build 55-41 (judgement call 55-41): "THIS OFFER" between the two groups whenever an offer is chosen in step 1, with its
// two items; the phone's fold counts them (so the WOLK menu below is 5 items, folded, and under 3 items means the offer
// alone). The lists below gained them.
const OFFER = ['How AI answers see this offer', 'How each AI sees this offer'];

// The page-side clock of e2e/summary.test.js: a setTimeout of 60 s or more is held until __clock.advance moves past it.
const CLOCK = `(() => {
  const realNow = Date.now.bind(Date), realSet = window.setTimeout.bind(window), realClear = window.clearTimeout.bind(window);
  let offset = 0, next = -1;
  const slow = new Map();
  Date.now = () => realNow() + offset;
  window.setTimeout = (fn, ms = 0, ...args) => {
    if (typeof fn !== 'function' || !(ms >= 60000)) return realSet(fn, ms, ...args);
    const id = next--;
    slow.set(id, { due: Date.now() + ms, run: () => fn(...args) });
    return id;
  };
  window.clearTimeout = (id) => { if (slow.has(id)) slow.delete(id); else realClear(id); };
  window.__clock = {
    pending: () => slow.size,
    advance: (ms) => {
      offset += ms;
      for (const [id, x] of [...slow].sort((a, b) => a[1].due - b[1].due)) if (x.due <= Date.now() && slow.has(id)) { slow.delete(id); x.run(); }
    },
  };
})();`;

// The menu as drawn: its groups (shown, the label's words, tag and look), the caption (words, lang, the quotes CSS
// draws, look, lines), the shown items' words (screen-reader words left out) and what readers hear for each, the
// phone row (shown, words, readers' words, aria-expanded, height, font), whether the body is shown, the focus.
const readSide = (page) => page.evaluate(() => {
  const side = document.querySelector('aside.side');
  if (!side) return null;
  const shown = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility === 'visible';
  const seen = (e) => { const c = e.cloneNode(true); c.querySelectorAll('.sr-only').forEach((x) => x.remove()); return c.textContent; };
  const said = (e) => [...e.querySelectorAll('.sr-only')].map((x) => x.textContent).join('');
  const cap = side.querySelector('.side-caption');
  const cs = getComputedStyle(cap);
  const toggle = side.querySelector('.side-toggle');
  const ts = getComputedStyle(toggle);
  return {
    shown: getComputedStyle(side).display !== 'none',
    groups: [...side.querySelectorAll('.side-group')].filter(shown).map((g) => {
      const t = g.querySelector('.side-group-title');
      const s = getComputedStyle(t);
      return [t.tagName, t.textContent, s.textTransform, [s.fontWeight, s.fontSize, s.lineHeight, s.letterSpacing, s.color]];
    }),
    caption: shown(cap) ? {
      text: cap.textContent, lang: cap.getAttribute('lang'), quotes: [getComputedStyle(cap, '::before').content, getComputedStyle(cap, '::after').content],
      look: [cs.fontStyle, cs.fontSize, cs.lineHeight, cs.color, /Georgia/.test(cs.fontFamily)], lines: Math.round(cap.getBoundingClientRect().height / 18),
    } : null,
    items: [...side.querySelectorAll('button.suggest-toggle, button.side-item')].filter(shown).map((b) => (b.classList.contains('suggest-toggle') ? b.querySelector('.suggest-toggle-name').textContent : seen(b))),
    said: [...side.querySelectorAll('button.side-item')].filter(shown).map(said),
    heights: [...side.querySelectorAll('button.suggest-toggle, button.side-item')].filter(shown).map((b) => Math.round(b.getBoundingClientRect().height)),
    toggle: shown(toggle) ? { seen: seen(toggle), said: said(toggle), expanded: toggle.getAttribute('aria-expanded'), height: Math.round(toggle.getBoundingClientRect().height), font: [ts.fontWeight, ts.fontSize, ts.lineHeight] } : null,
    title: shown(side.querySelector('.side-title')) && side.querySelector('.side-title').getBoundingClientRect().width > 1,
    body: shown(side.querySelector('.side-body')),
    focus: document.activeElement?.matches?.('.side-toggle') ? 'toggle' : document.activeElement?.dataset?.insight ?? document.activeElement?.tagName ?? null,
  };
});
// The website marker in `scope` (a selector): what is seen and what readers hear, the globe's drawing, the look, and
// whether any link is in or around it; null for none.
const readMark = (page, scope) => page.evaluate((s) => {
  const m = document.querySelector(s);
  if (!m) return null;
  const g = m.querySelector('svg.globe');
  const host = m.querySelector('.site-host');
  const c = host.cloneNode(true);
  c.querySelectorAll('.sr-only').forEach((x) => x.remove());
  const cs = getComputedStyle(m);
  return {
    seen: c.textContent, text: m.textContent, globe: g ? [g.getAttribute('aria-hidden'), g.getAttribute('viewBox'), Math.round(g.getBoundingClientRect().width), getComputedStyle(g).stroke, getComputedStyle(g).strokeWidth, g.querySelectorAll('circle, ellipse, line').length] : null,
    look: [cs.color, cs.fontSize, cs.lineHeight], link: !!m.querySelector('a') || !!m.closest('a[href*="example"]'),
  };
}, scope);

e2eSuite('e2e: the Insights menu and the website marker as the design spec draws them (build 55-39 P4)', (withGate) => {
  // Build 55-39: this file pins the menu (its items, their order, the phone's fold from 3 items, the header) as it is
  // without "From your website", which sits behind the release gate WEB_OFFERINGS (texts.js): every test runs with the
  // gate off (webOff: the mock serves texts.js with it false), so it holds for either release value. The menu with that
  // item (after the card in "Your business", for a business without a website too, and the fold counting it):
  // e2e/web-offerings-55-39.test.js.
  const fresh = webOff(withGate);

  test('owner\'s question 8 at 1440 × 900: "YOUR BUSINESS" (the card, an h4 under the h3) and "THIS QUESTION" (the chosen question in Georgia italic 13/18 ink-3, quoted, two lines at most), the reading items under it; the caption follows step 2 (a Russian question with lang="ru"); no request to draw it', { timeout: TEST_TIMEOUT }, async (t) => {
    const ru = { id: 33, active: true, offering_id: 5, text: 'Где купить целый чизкейк на день рождения в Лондоне?' };
    const { page } = await wolkPage(fresh, t, { suggested: SUGGESTED, query: CLAUDE, viewport: { width: 1440, height: 900 }, questions: [...QUESTIONS.slice(0, 2), ru, QUESTIONS[3]] });
    await page.waitFor(() => document.querySelector('section.suggest-card button.suggest-chip, section.suggest-card .suggest-count:not([hidden])'), { message: 'the card' });
    const label = ['600', '12px', '16px', '0.72px', INK_3]; // 12/16 capitals 0.06em ink-3 (fix round C of 55-39; was the spec's 11/16)
    let m = await readSide(page);
    assert.deepEqual(m.groups, [['H3', 'Your business', 'uppercase', label], ['H3', 'This offer', 'uppercase', label], ['H3', 'This question', 'uppercase', label]]);
    assert.equal(await page.evaluate(() => document.querySelector('section.suggest-card .suggest-card-head').tagName), 'H4', 'the card\'s head under its group');
    assert.deepEqual({ ...m.caption, lines: m.caption.lines <= 2 }, {
      text: QUESTIONS[0].text, lang: null, quotes: ['"“"', '"”"'], look: ['italic', '13px', '18px', INK_3, true], lines: true,
    });
    assert.deepEqual(m.items, ['Suggested from AI answers', ...OFFER, 'Summary of AI answers', 'Why am I not in AI answers?'], 'decision 77\'s order');
    // In the page's order: the business label, the card, (build 55-41) the offer's label, caption and items, the
    // question label, the caption, then the items.
    const order = await page.evaluate(() => ['.side-group-business .side-group-title', 'section.suggest-card', '.side-group-offer .side-group-title', '.side-offer-caption',
      '.side-offer-items', '.side-group-question .side-group-title', '.side-caption', '.side-items']
      .map((s) => Math.round(document.querySelector(s).getBoundingClientRect().top)));
    assert.deepEqual([...order].sort((a, b) => a - b), order, 'top to bottom');
    // A long question: two lines at most.
    await page.click('[data-focus="question-32"]');
    await settled(page);
    m = await readSide(page);
    assert.equal(m.caption.text, QUESTIONS[1].text, 'follows step 2');
    await page.click('[data-focus="question-33"]');
    await settled(page);
    m = await readSide(page);
    assert.deepEqual([m.caption.text, m.caption.lang, m.caption.lines <= 2], [ru.text, 'ru', true]);
    assert.ok(await page.evaluate(() => getComputedStyle(document.querySelector('.side-caption')).webkitLineClamp === '2'));
    assert.deepEqual(page.requests.filter((r) => !/\/analytics_data|\/responses\?|\/summaries/.test(r.url) && r.url.includes('/api/')), [], 'only step 4\'s loads');
    assertNoJsErrors(page);
  });

  test('each group only while it has an item: nothing to suggest — "THIS QUESTION" (build 55-41: after "THIS OFFER"); no question chosen — "YOUR BUSINESS" (and "THIS OFFER") without the question\'s caption', { timeout: TEST_TIMEOUT }, async (t) => {
    const a = await wolkPage(fresh, t, { suggested: [], query: CLAUDE });
    let m = await readSide(a.page);
    assert.deepEqual([m.groups.map((g) => g[1]), m.caption?.text, m.items], [['This offer', 'This question'], QUESTIONS[0].text, [...OFFER, 'Summary of AI answers', 'Why am I not in AI answers?']]);
    const b = await wolkPage(fresh, t, { suggested: SUGGESTED, questions: [], wait: false });
    await b.page.waitFor(() => document.querySelector('section.suggest-card .suggest-count:not([hidden])'), { message: 'the card' });
    m = await readSide(b.page);
    assert.deepEqual([m.groups.map((g) => g[1]), m.caption, m.items], [['Your business', 'This offer'], null, ['Suggested from AI answers', ...OFFER]]);
    assertNoJsErrors(a.page);
    assertNoJsErrors(b.page);
  });

  test('owner\'s question 9 on a phone: from 3 items one closed 48px row "Insights · 5 ▾" (600 15/22; build 55-41: the offer\'s two items counted) over the page, the heading kept for readers; pressed, "Insights ▴" and the groups in 48px rows, the caption on one line, the focus kept; pressed again, closed; under 3 items the rows as before', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { suggested: SUGGESTED, query: CLAUDE, viewport: PHONE });
    await page.waitFor((s) => document.querySelector(s)?.getClientRects().length > 0, { message: 'the row' }, TOGGLE);
    page.requests.length = 0;
    let m = await readSide(page);
    assert.deepEqual([m.toggle, m.body, m.title], [{ seen: 'Insights · 5', said: ', 5', expanded: 'false', height: 48, font: ['600', '15px', '22px'] }, false, false]);
    assert.equal(await page.evaluate(() => document.querySelector('aside.side .side-title').textContent), 'Insights', 'the heading stays for screen readers');
    const g = await page.evaluate(() => {
      const r = (s) => document.querySelector(s).getBoundingClientRect();
      return { side: r('aside.side').bottom, h1: r('main h1').top, step1: r('#offerings-title').top, arrow: getComputedStyle(document.querySelector('aside.side .side-toggle'), '::after').borderTopWidth, wide: document.documentElement.scrollWidth <= innerWidth };
    });
    assert.ok(g.side <= g.h1 && g.step1 < PHONE.height, `the page right under the row, step 1 on the first screen (${JSON.stringify(g)})`);
    assert.deepEqual([g.arrow, g.wide], ['6px', true], 'the ▾ drawn by CSS; no sideways scroll');
    await page.click(TOGGLE);
    m = await readSide(page);
    assert.deepEqual([m.toggle.seen, m.toggle.said, m.toggle.expanded, m.body, m.focus], ['Insights', '', 'true', true, 'toggle']);
    assert.deepEqual(m.groups.map((x) => x[1]), ['Your business', 'This offer', 'This question']);
    assert.deepEqual(m.items, ['Suggested from AI answers', ...OFFER, 'Summary of AI answers', 'Why am I not in AI answers?']);
    assert.ok(m.heights.every((h) => h >= 48), `48px rows (${m.heights})`);
    assert.equal(m.caption.lines, 1, 'the question on one line');
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('aside.side .side-toggle'), '::after').borderBottomWidth), '6px', '▴');
    await page.click(TOGGLE);
    m = await readSide(page);
    assert.deepEqual([m.toggle.seen, m.toggle.expanded, m.body], ['Insights · 5', 'false', false]);
    assert.deepEqual(page.requests.filter((r) => r.url.includes('/api/')), [], 'opening and closing send nothing');
    // Two items: no row, the items as rows under the heading. Build 55-41 (was: the card and the summary, ChatGPT ranking
    // WOLK — now four with the offer's two): nothing to suggest and an offer with no question, the offer's two alone.
    const two = await wolkPage(fresh, t, { suggested: [], questions: [], viewport: PHONE, wait: false });
    await two.page.waitFor(() => document.querySelector('aside.side button.side-item[data-insight="weighted"]')?.getClientRects().length > 0, { message: 'the offer\'s items' });
    m = await readSide(two.page);
    assert.deepEqual([m.toggle, m.body, m.title, m.items], [null, true, true, OFFER]);
    assertNoJsErrors(page);
    assertNoJsErrors(two.page);
  });

  test('the status grammar and the phone row\'s news: "Summary of AI answers · writing…" (ink-2, readers ", being written"), the status\'s room kept; "· ready" in 600 ink (readers ", ready to read", read out once); folded, "Insights · Summary ready ▾" ("ready" in 600; readers ", summary ready to read"); opened, the news goes', { timeout: TEST_TIMEOUT * 2 }, async (t) => {
    let rows = [];
    const { page } = await wolkPage(fresh, t, {
      suggested: SUGGESTED, query: CLAUDE, viewport: PHONE,
      before: async (ctx) => {
        await ctx.page.send('Page.addScriptToEvaluateOnNewDocument', { source: CLOCK });
        await ctx.page.route(SUM_RE, (req) => (req.method === 'POST' ? { status: 201, body: { id: 77 } } : { status: 200, body: rows }));
      },
    });
    await page.click(TOGGLE);
    const markBox = () => page.evaluate((s) => { const r = document.querySelector(`${s} .side-item-mark`).getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }, SUM_ITEM);
    const room = await markBox();
    assert.ok(room[0] > 40, 'the widest status\'s room is kept while there is none');
    await page.click(SUM_ITEM);
    await page.waitFor((s) => document.querySelector(`${s} button.sum-make`)?.getClientRects().length > 0, { message: 'Make' }, DIALOG);
    await page.click(`${DIALOG} button.sum-make`);
    await until(() => page.requests.some((r) => r.method === 'POST' && SUM_RE.test(r.url)), 'the POST');
    await until(async () => (await page.evaluate(() => window.__clock.pending())) === 1, 'the first check waiting');
    await page.press('Escape');
    await page.waitFor((s) => !document.querySelector(s), { message: 'closed' }, DIALOG);
    let m = await readSide(page);
    assert.deepEqual([m.items[3], m.said[2]], ['Summary of AI answers · writing…', ', being written'], 'build 55-41: after the card and the offer\'s two');
    const look = (sel) => page.evaluate((s) => { const e = document.querySelector(s); const cs = getComputedStyle(e); return [cs.color, cs.fontWeight, e.getAttribute('aria-hidden')]; }, sel);
    assert.deepEqual(await look(`${SUM_ITEM} .side-item-word`), [INK_2, '400', 'true'], 'the status in ink-2, hidden from readers');
    assert.deepEqual(await look(`${SUM_ITEM} .side-item-dot`), [INK_2, '400', 'true']);
    assert.deepEqual(await markBox(), room, 'nothing moved');
    // Folded meanwhile: the count, no news yet.
    await page.click(TOGGLE);
    assert.equal((await readSide(page)).toggle.seen, 'Insights · 5');
    rows = [{ id: 77, question_id: 31, response_id: 1077, created_at: '2026-11-14T10:00:00.000Z', from: null, to: null, updated_at: '2026-11-14T10:05:00.000Z',
      response: { id: 1077, base_response_id: null, created_at: '2026-11-14T10:05:00.000Z', request_text: 'INTERNAL PROMPT', response_text: '# The summary\n\nEvery answer names **Gail\'s Bakery** first.' } }];
    await page.evaluate((ms) => window.__clock.advance(ms), 2 * MIN);
    await page.waitFor((s) => document.querySelector(`${s} .side-toggle-news`)?.textContent.includes('Summary'), { message: 'the news' }, 'aside.side');
    m = await readSide(page);
    assert.deepEqual([m.toggle.seen, m.toggle.said, m.toggle.expanded], ['Insights · Summary ready', ', summary ready to read', 'false']);
    assert.deepEqual(await look(`${TOGGLE} .is-ready`), [INK, '600', null], '"ready" in 600 ink');
    assert.equal(await page.evaluate(() => document.querySelector('aside.side p.sr-only[role="status"]').textContent), 'Summary of AI answers is ready.', 'read out once');
    await page.click(TOGGLE);
    m = await readSide(page);
    assert.deepEqual([m.toggle.seen, m.items[3], m.said[2]], ['Insights', 'Summary of AI answers · ready', ', ready to read']);
    assert.deepEqual(await look(`${SUM_ITEM} .side-item-word`), [INK, '600', 'true']);
    assert.deepEqual(await markBox(), room, 'nothing moved');
    // Opened: seen, the mark goes; folded again, the count.
    await page.click(SUM_ITEM);
    await page.waitFor((s) => document.querySelector(`${s} .sum-text > .md`), { message: 'the summary' }, DIALOG);
    await page.press('Escape');
    await page.waitFor((s) => !document.querySelector(s), { message: 'closed' }, DIALOG);
    await page.click(TOGGLE);
    m = await readSide(page);
    assert.deepEqual([m.toggle.seen, m.toggle.said], ['Insights · 5', ', 5']);
    assertNoJsErrors(page);
  });

  test('fix round C of 55-39 (second fix): from 1024px "Summary of AI answers" is two lines, "answers" with the reserved status box on the second (no empty band; "Why am I not in AI answers?" right under it), the box the widest status\'s room; under WCAG 1.4.12 text spacing (letter 0.12em, word 0.16em, line 1.5) the word and the box wrap inside the item: the menu never scrolls sideways and nothing passes its edge', { timeout: TEST_TIMEOUT * 2 }, async (t) => {
    const SPACING = ['* { letter-spacing: 0.12em !important; word-spacing: 0.16em !important; line-height: 1.5 !important; }', 'p { margin-bottom: 2em !important; }'];
    for (const [width, height] of [[1440, 900], [1100, 900], [1024, 768]]) {
      const { page } = await wolkPage(fresh, t, { suggested: SUGGESTED, query: CLAUDE, viewport: { width, height } });
      await page.waitFor(() => document.querySelector('aside.side button.side-item[data-insight="why"]')?.getClientRects().length > 0, { message: 'the why item' });
      const measure = () => page.evaluate((s) => {
        const side = document.querySelector('aside.side');
        const item = document.querySelector(s);
        const r = (e) => e.getBoundingClientRect();
        const tail = item.querySelector('.side-item-tail');
        const mark = item.querySelector('.side-item-mark');
        const why = document.querySelector('aside.side button.side-item[data-insight="why"]');
        const lh = parseFloat(getComputedStyle(item).lineHeight);
        return {
          lines: Math.round((r(item).height - 24) / lh), tailOnLast: Math.abs(r(tail).bottom - r(item.querySelector('.side-item-label')).bottom) < 1,
          sameLine: Math.abs(r(mark).bottom - r(tail).bottom) < 1, room: Math.round(r(mark).width),
          whyGap: Math.round(r(why).top - r(item).bottom), sideways: side.scrollWidth > side.clientWidth,
          inside: Math.max(r(tail).right, r(mark).right) <= r(item).right + 0.5,
        };
      }, SUM_ITEM);
      const plain = await measure();
      assert.deepEqual([plain.lines, plain.tailOnLast, plain.sameLine, plain.sideways, plain.inside], [2, true, true, false, true], `${width}: two lines, the box beside "answers"`);
      assert.ok(plain.room > 80, `${width}: the widest status's room (${plain.room}px)`);
      assert.ok(plain.whyGap <= 1, `${width}: the next item right under it (${plain.whyGap}px)`);
      await page.evaluate((rules) => { const sh = [...document.styleSheets].find((x) => x.href?.includes('styles.css')); for (const rule of rules) sh.insertRule(rule, sh.cssRules.length); }, SPACING);
      const spaced = await measure();
      assert.deepEqual([spaced.sideways, spaced.inside], [false, true], `${width}, text spacing: no sideways scroll, nothing past the item's edge`);
      assertNoJsErrors(page);
    }
  });

  test('owner\'s question 10, the start list: the globe and the host after the name (14px, ink-3 13/18, never the accent), "Website: the-ned.example" for readers; a business without a website has nothing; on a phone the marker on its own line under the name, the globe beside the host', { timeout: TEST_TIMEOUT }, async (t) => {
    for (const viewport of [{ width: 1280, height: 900 }, PHONE]) {
      const ctx = await fresh(t, { viewport });
      await ctx.mock.seedPlace(makeJwt(2), 'Peggy Porschen');
      await signIn(ctx, 2);
      const { page } = ctx;
      await page.waitFor(() => document.querySelectorAll('ul.list a.row').length === 2, { message: 'the list' });
      const rows = await page.evaluate(() => [...document.querySelectorAll('ul.list a.row')].map((a) => [a.querySelector('.row-title').textContent, !!a.querySelector('.site-mark')]));
      assert.deepEqual(rows, [['The Ned', true], ['Peggy Porschen', false]], 'the mock\'s The Ned has "https://the-ned.example/"; the other none');
      const mark = await readMark(page, 'ul.list a.row .site-mark');
      assert.deepEqual(mark, {
        // Fix round B of 55-39: readers hear a comma before "Website: " (the link "The Ned, Website: the-ned.example")
        seen: 'the-ned.example', text: ', Website: the-ned.example', globe: ['true', '0 0 16 16', 14, INK_3, '1.25px', 3], look: [INK_3, '13px', '18px'], link: false,
      });
      const g = await page.evaluate(() => {
        const r = (s) => document.querySelector(`ul.list a.row ${s}`).getBoundingClientRect();
        const t = r('.row-title'), m = r('.site-mark'), gl = r('svg.globe'), h = r('.site-host');
        return { below: m.top >= t.bottom - 1, after: m.left >= t.right - 1, together: Math.abs((gl.top + gl.bottom) / 2 - (h.top + h.bottom) / 2) <= 3 && gl.right <= h.left };
      });
      if (viewport === PHONE) assert.deepEqual([g.below, g.together], [true, true], 'on a phone, its own line under the name');
      else assert.deepEqual([g.after, g.below, g.together], [true, false, true], 'after the name');
      assert.ok(page.requests.every((r) => r.url.startsWith(ctx.mock.base)), 'nothing asked from the website');
      assertNoJsErrors(page);
    }
  });

  test('owner\'s question 10, the analytics header and the offers screen: under the business\'s name the globe and the host, right-aligned (cut at 32ch, the whole host for readers); no website: nothing, and no "Add your website" link; the offers screen: the globe in front of "Website: https://the-ned.example/ · Change", none in front of "Add your website"', { timeout: TEST_TIMEOUT }, async (t) => {
    const ctx = await fresh(t, { viewport: { width: 1280, height: 900 } });
    const token = makeJwt(2);
    const peggy = await ctx.mock.seedPlace(token, 'Peggy Porschen');
    await signIn(ctx, 2);
    const { page, mock } = ctx;
    await page.goto(`${mock.base}/admin/analytics?place=12`);
    await settled(page);
    const head = () => page.evaluate(() => {
      const box = document.querySelector('.analytics-head .place-box');
      const m = box?.querySelector('.head-site');
      const host = m?.querySelector('.site-host');
      const r = (e) => e.getBoundingClientRect();
      return box ? {
        first: box.firstElementChild.matches('label.hotel-switch, p.hotel-name'), under: r(m).top >= r(box.firstElementChild).bottom - 1,
        right: Math.round(r(box.firstElementChild).right - r(m).right), host: host.textContent, cut: host.scrollWidth > host.clientWidth,
        overflow: getComputedStyle(host).textOverflow,
      } : { links: [...document.querySelectorAll('.analytics-head a, .analytics-head button')].map((e) => e.textContent), mark: !!document.querySelector('.analytics-head .site-mark') };
    });
    // Fix round B of 55-39: the readers' comma before "Website: " (sr-only) is part of the host's text
    assert.deepEqual(await head(), { first: true, under: true, right: 0, host: ', Website: the-ned.example', cut: false, overflow: 'ellipsis' });
    // A long host: cut at 32ch on screen, whole in the text.
    const long = 'https://www.a-rather-long-business-name-for-the-marker.example/menu/';
    assert.equal((await mock.api('PATCH', '/places/12', { token, body: { place: { website_url: long } } })).status, 200);
    await page.reload();
    await settled(page);
    const cut = await head();
    assert.deepEqual([cut.host, cut.cut, cut.overflow], [', Website: a-rather-long-business-name-for-the-marker.example/menu', true, 'ellipsis']);
    // The business without a website: nothing, and no link to add one.
    await page.goto(`${mock.base}/admin/analytics?place=${peggy.id}`);
    await settled(page);
    assert.deepEqual(await head(), { links: [], mark: false });
    assert.ok(!(await page.evaluate(() => document.body.innerText)).includes('Add your website'));
    // The offers screen.
    const offers = (id) => page.goto(`${mock.base}/admin/hotels/${id}/offers`)
      .then(() => page.waitFor(() => document.querySelector('main .site-line'), { message: 'the website line' }));
    await offers(12);
    const line = () => page.evaluate(() => {
      const l = document.querySelector('main .site-line');
      const g = l.querySelector('svg.globe');
      return { text: l.textContent, globe: g ? [g.closest('.site-url') === l.firstElementChild, g === l.querySelector('.site-url').firstChild, getComputedStyle(g).stroke] : null, link: !!l.querySelector('a') };
    });
    assert.deepEqual(await line(), { text: `Website: ${long} · Change`, globe: [true, true, INK_3], link: false });
    await offers(peggy.id);
    assert.deepEqual(await line(), { text: 'Add your website', globe: null, link: false });
    assert.ok(page.requests.every((r) => r.url.startsWith(mock.base)), 'nothing asked from the website');
    assertNoJsErrors(page);
  });
});
