// "From your website" (GET /web_offerings?place_id=, contract 1.6.0 c:264, c:916) as the design spec accepted on
// 13 Nov 2026 draws it (docs/design-1.5.0/result.json, function "webOfferings"; boards WebOfferings, Main and Phone;
// owner's questions 10-12 and 15; README decision 83 and the owner's decision 12 of 13 Nov 2026: behind a flag,
// EXPERIMENTAL), on the mock's The Ned (website "https://the-ned.example/", 10 rows: tests/README "Mock assumptions").
// The release gate is the one constant WEB_OFFERINGS in ai-connect/texts.js:
// - the first test always runs: the mock serves texts.js with the gate set to false (WEB_OFFERINGS_FLAG=off, a mock-only
//   switch) and the page is exactly today's (no item, no panel, no GET /web_offerings, no 5-minute timer, no "Add your
//   website" in the header);
// - every other test drives the file as it is and is skipped while WEB_OFFERINGS is false there.
// The 5-minute checks run on a page-side clock (as e2e/chat-55-39.test.js drives its 2-minute check): a setTimeout of
// 60 s or more is held until __clock.advance moves Date.now past its time.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, TEST_TIMEOUT, makeJwt, factsOff } from './fixture.js';
import { apiCalls, until, waitChart, failOnce } from './ui.js';
import { WEB_OFFERINGS } from '../../ai-connect/texts.js';

const GATED = WEB_OFFERINGS ? false : 'WEB_OFFERINGS is false in ai-connect/texts.js: "From your website" is not built';
const CARD = 'section.web-card';
const TOGGLE = `${CARD} button.suggest-toggle`;
const SUGGEST = 'section.suggest-card';
const WEB_RE = /\/api\/v2\/web_offerings(\?[^#]*)?$/;
const OFFERINGS_RE = /\/api\/v2\/offerings$/;
const MIN = 60 * 1000;
const NED = 12;
const WIDE = { width: 1440, height: 900 };
const PHONE = { width: 375, height: 812, mobile: true };
const INK = 'rgb(20, 20, 19)';
const INK_2 = 'rgb(77, 75, 70)';
const INK_3 = 'rgb(114, 112, 107)';
const TINT = 'rgb(241, 239, 233)';
const HAIRLINE_STRONG = 'rgb(207, 202, 192)';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// The Ned's chips, newest first (one per title; "Dog-friendly" and "rooftop bar" are offers, so hidden and counted).
const NED_CHIPS = ['Вид на собор Святого Павла', 'Late checkout', 'Rooftop pool', 'Spa and gym', 'Afternoon tea', "Members' club"];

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
const installClock = (page) => page.send('Page.addScriptToEvaluateOnNewDocument', { source: CLOCK });
const advance = (page, ms) => page.evaluate((n) => window.__clock.advance(n), ms);
const timers = (page) => page.evaluate(() => window.__clock.pending());

// GET /web_offerings sent by the page, as their query strings.
const webGets = (page) => apiCalls(page, 'GET', /^\/web_offerings(\.json)?$/).map((r) => new URL(r.url).search);
const getsIn = (page, n) => until(() => webGets(page).length === n, `${n} GET /web_offerings (${webGets(page).length})`);

// The block as drawn: the item (name, status shown, what readers hear after the name, expanded), the panel's parts
// shown (screen-reader words left out of the seen text), the chips, the open detail, the foot and the focus.
const read = (page) => page.evaluate((c) => {
  const sec = document.querySelector(c);
  if (!sec) return null;
  const shown = (e) => !!e && e.isConnected && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
  const seen = (e) => { if (!shown(e)) return null; const x = e.cloneNode(true); x.querySelectorAll('.sr-only').forEach((n) => n.remove()); return x.textContent; };
  const count = sec.querySelector('.suggest-count');
  const d = sec.querySelector('li.web-detail');
  const ae = document.activeElement;
  const more = d?.querySelector('.web-more');
  return {
    name: sec.querySelector('.suggest-toggle-name').textContent,
    mark: count.hidden ? null : sec.querySelector('.suggest-count-n').textContent,
    said: count.hidden ? null : count.textContent,
    expanded: sec.querySelector('button.suggest-toggle').getAttribute('aria-expanded'),
    open: shown(sec.querySelector('.suggest-body')),
    tag: seen(sec.querySelector('.web-panel-head .web-tag')) ?? seen(sec.querySelector('.web-tag-line .web-tag')),
    intro: seen(sec.querySelector('.web-intro')),
    count: seen(sec.querySelector('.web-count-line')),
    countSaid: shown(sec.querySelector('.web-count-line')) ? [...sec.querySelector('.web-count-line').childNodes].filter((n) => n.getAttribute?.('aria-hidden') !== 'true').map((n) => n.textContent).join('') : null,
    listed: seen(sec.querySelector('.web-listed')),
    note: seen(sec.querySelector('.web-note')),
    status: sec.querySelector('.suggest-status')?.isConnected ? sec.querySelector('.suggest-status').textContent : null,
    chips: [...sec.querySelectorAll('button.web-chip')].map((b) => b.textContent),
    pressed: [...sec.querySelectorAll('button.web-chip[aria-expanded="true"]')].map((b) => b.textContent),
    detail: d ? {
      title: d.querySelector('.suggest-title').textContent, lang: d.querySelector('.suggest-title').getAttribute('lang'),
      quote: d.querySelector('.web-quote')?.textContent ?? null, quoteLang: d.querySelector('.web-quote')?.getAttribute('lang') ?? null,
      more: shown(more) ? [more.textContent, more.getAttribute('aria-expanded')] : null,
      source: seen(d.querySelector('.web-source')),
      add: d.querySelector('button.suggest-add') ? [d.querySelector('button.suggest-add').textContent, d.querySelector('button.suggest-add').getAttribute('aria-disabled')] : null,
      error: seen(d.querySelector('.suggest-error')),
      controlled: d.previousElementSibling?.querySelector('.web-chip')?.getAttribute('aria-controls') === d.id,
    } : null,
    check: shown(sec.querySelector('.web-check')) ? [sec.querySelector('.web-check').textContent, sec.querySelector('.web-check').getAttribute('aria-disabled')] : null,
    error: seen(sec.querySelector('.error-block p')),
    retry: seen(sec.querySelector('.error-block button')),
    link: shown(sec.querySelector('a.web-add-site')) ? [sec.querySelector('a.web-add-site').textContent, sec.querySelector('a.web-add-site').getAttribute('href')] : null,
    focus: !ae || ae === document.body ? 'body' : ae.matches('.web-chip') ? `chip ${ae.textContent}` : ae.matches('.suggest-toggle') ? `toggle ${ae.closest('section').className.split(' ')[0]}`
      : ae.matches('.web-check') ? 'check' : ae.matches('.suggest-status') ? 'status' : ae.matches('.suggest-error') ? 'error' : ae.matches('.suggest-add') ? 'add'
        : ae.closest('.error-block') ? 'retry' : ae.matches('.web-more') ? 'more' : ae.tagName,
  };
}, CARD);
// Build 55-41 (judgement call 55-41): the items of "This offer" (whenever an offer is chosen), between "Your business"
// and the question's; the lists below gained them.
const OFFER = ['How AI answers see this offer', 'How each AI sees this offer'];
// The shown items of the menu, each as its name and its status (readers' words left out).
const menu = (page) => page.evaluate(() => [...document.querySelectorAll('aside.side button.suggest-toggle, aside.side button.side-item')]
  .filter((b) => b.getClientRects().length > 0 && getComputedStyle(b).visibility !== 'hidden')
  .map((b) => { const x = b.cloneNode(true); x.querySelectorAll('.sr-only').forEach((n) => n.remove()); return x.textContent.replace(/\s+/g, ' ').trim(); }));
const shows = (page, fn, message, ...args) => page.waitFor(fn, { message }, CARD, ...args);
const cardWith = (page, mark) => shows(page, (c, m) => document.querySelector(c)?.querySelector('.suggest-count:not([hidden]) .suggest-count-n')?.textContent === m, `the item "· ${mark}"`, mark);
const openCard = async (page) => {
  await page.click(TOGGLE);
  await shows(page, (c) => document.querySelector(c).querySelector('button.suggest-toggle').getAttribute('aria-expanded') === 'true', 'the panel open');
};
const chip = async (page, title) => {
  await page.evaluate((c, w) => [...document.querySelectorAll(`${c} button.web-chip`)].find((b) => b.textContent === w).scrollIntoView({ block: 'center' }), CARD, title);
  await page.waitFor((c, w) => [...document.querySelectorAll(`${c} button.web-chip`)].some((b) => b.textContent === w), { message: `chip ${title}` }, CARD, title);
  const at = await page.evaluate((c, w) => { const r = [...document.querySelectorAll(`${c} button.web-chip`)].find((b) => b.textContent === w).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, CARD, title);
  await page.clickAt(at.x, at.y);
  await shows(page, (c, w) => document.querySelector(`${c} li.web-detail .suggest-title`)?.textContent === w, `the detail of ${title}`, title);
};
const pressAdd = (page) => page.click(`${CARD} li.web-detail button.suggest-add`);
// The summary item's top in the menu (what moves when the item above it grows).
const summaryAt = (page) => page.evaluate(() => Math.round(document.querySelector('aside.side button.side-item[data-insight="summary"]').getBoundingClientRect().top));
// The panel body's parts shown: [the part, its text, its role].
const bodyNow = (page) => page.evaluate((c) => [...document.querySelector(`${c} .suggest-body`).children]
  .filter((e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden')
  .map((e) => [e.classList.contains('loading-line') ? 'loading' : e.classList.contains('web-tag-line') ? 'tag' : e.classList.contains('suggest-status') ? 'status' : e.className, e.textContent, e.getAttribute('role')]), CARD);
// "Nothing yet" / "all added": the space between the note and the foot that holds Check again, and the foot's rule.
const footLook = (page) => page.evaluate((c) => {
  const note = document.querySelector(`${c} .web-note`), foot = document.querySelector(`${c} .web-foot`);
  return { gap: Math.round(foot.getBoundingClientRect().top - note.getBoundingClientRect().bottom), rule: getComputedStyle(foot).borderTopStyle };
}, CARD);
// A request held until `answer()` is called (the page sees it on its way).
async function hold(page, re, method) {
  const calls = [];
  await page.route(re, (req) => (req.method !== method ? null : new Promise((resolve) => { calls.push({ req, answer: resolve }); })));
  return calls;
}
// The Ned's analytics page (company 2's only business unless `seed` adds more; then opened by its address). The mock
// runs with ANSWERS_RU=1: the seed as this block was built on, a Russian title and quotes among the rows (the sample's
// "no internet access" text, c:926), for the page's lang="ru" on them; by default the mock reads every site in English
// since the backend asks for it (owner, 1 Dec 2026; api/contract.test.js pins both).
async function nedPage(fresh, t, { env = {}, viewport = WIDE, clock = false, seed = null, place = NED } = {}) {
  const ctx = await fresh(t, { env: { ANSWERS_RU: '1', ...env }, viewport });
  if (clock) await installClock(ctx.page);
  const token = makeJwt(2);
  const extra = seed ? await seed(ctx.mock, token) : null;
  await ctx.login(token);
  if (seed || place !== NED) {
    await ctx.page.waitFor(() => document.querySelector('ul.list') || location.pathname === '/admin/analytics', { message: 'the landing' });
    await ctx.page.goto(`${ctx.mock.base}/admin/analytics?place=${typeof place === 'function' ? place(extra) : place}`);
  }
  await waitChart(ctx.page);
  return { ...ctx, token, extra };
}
const seedPlace = async (mock, token, title, website = null) => {
  const r = await mock.api('POST', '/places', { token, body: { place: { title, category_id: 1, notes: '', ...(website ? { website_url: website } : {}) } } });
  assert.ok([200, 201].includes(r.status), JSON.stringify(r.data));
  await mock.seedOffering(token, r.data.id, `${title} offer`);
  return r.data;
};
const pickPlace = (page, id) => page.evaluate((v) => {
  const s = document.querySelector('select[data-focus="hotel"]');
  s.value = String(v);
  s.dispatchEvent(new Event('change', { bubbles: true }));
}, id);

// Build 55-44, step 2: these tests pin the menu as "From your website" built it, so they run without "Facts about your
// business" (its gate off: the mock's FACTS_FLAG=off); e2e/facts-55-44.test.js pins the facts item right after this one.
e2eSuite('e2e: "From your website" (web offerings) as the design spec of 13 Nov 2026 draws it, behind its release gate', (withFacts) => {
  const fresh = factsOff(withFacts);
  test('release gate: with WEB_OFFERINGS false (the mock serves texts.js with it set to false: WEB_OFFERINGS_FLAG=off) the page is exactly today\'s — no item, no panel, no GET /web_offerings, no 5-minute timer even an hour later, no "Add your website" in the header (a business with a website and one without)', { timeout: TEST_TIMEOUT * 2 }, async (t) => {
    const { page, mock, extra } = await nedPage(fresh, t, {
      env: { WEB_OFFERINGS_FLAG: 'off' }, clock: true, seed: (m, token) => seedPlace(m, token, 'Plain Cafe'),
    });
    const served = await (await fetch(`${mock.base}/admin/texts.js`)).text();
    assert.match(served, /^export const WEB_OFFERINGS = false;$/m, 'the gate as served');
    await page.waitFor(() => document.querySelector('section.suggest-card'), { message: 'the suggestions card (the menu is drawn)' });
    const none = () => page.evaluate(() => ({
      card: !!document.querySelector('section.web-card, .web-card-slot, .web-tag, a.head-add-site, a.web-add-site'),
      words: /From your website|Experimental|Add your website/i.test(document.body.innerText),
    }));
    assert.deepEqual(await none(), { card: false, words: false });
    assert.deepEqual(await menu(page), ['Suggested from AI answers5', ...OFFER, 'Summary of AI answers'], 'the menu as before');
    assert.deepEqual(await timers(page), [], 'no timer of 60 s or more');
    await advance(page, 61 * MIN);
    await sleep(300);
    assert.deepEqual(webGets(page), [], 'never asked');
    // The business without a website: no link in the header, no item.
    await pickPlace(page, extra.id);
    await waitChart(page, { place: extra.id });
    assert.deepEqual(await none(), { card: false, words: false });
    assert.deepEqual(webGets(page), []);
    assert.equal(apiCalls(page).filter((r) => r.path.startsWith('/web_offerings')).length, 0);
    assertNoJsErrors(page);
  });

  test('rows at 1440 × 900 (The Ned): "From your website · 6" right after "Suggested from AI answers" in YOUR BUSINESS (readers ", 6 to review"), one GET /web_offerings?place_id=12 with the page and none on hover, focus, opening or a chip; the same 360px panel beside the menu, one panel at a time; the head with "EXPERIMENTAL", the intro with the host, the count line (tabular), "Listed on" the newest created_at, the chips (one per title, newest first, offers hidden by title in any case, the flags ignored), Check again; Esc closes the panel', { skip: GATED, timeout: TEST_TIMEOUT }, async (t) => {
    const { page, mock, token } = await nedPage(fresh, t);
    await cardWith(page, '6');
    assert.deepEqual(webGets(page), [`?place_id=${NED}`], 'one GET with the page');
    assert.deepEqual(await menu(page), ['Suggested from AI answers5', 'From your website6', ...OFFER, 'Summary of AI answers']);
    const groups = await page.evaluate(() => [...document.querySelectorAll('aside.side .side-group-business > *')].map((e) => e.className));
    assert.deepEqual(groups, ['side-group-title', 'suggest-card-slot', 'web-card-slot'], 'in "Your business", right after the card');
    let s = await read(page);
    assert.deepEqual([s.name, s.mark, s.said, s.expanded, s.open], ['From your website', '6', ', 6 to review', 'false', false], 'closed until pressed');
    assert.equal(await page.evaluate((c) => document.querySelector(c).querySelector('.suggest-card-head').tagName, CARD), 'H4');
    // Nothing on hover or focus.
    const box = await page.evaluate((c) => { const r = document.querySelector(c).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, TOGGLE);
    await page.hoverAt(box.x, box.y);
    await page.evaluate((c) => document.querySelector(c).focus(), TOGGLE);
    await sleep(200);
    await openCard(page);
    s = await read(page);
    assert.deepEqual({ tag: s.tag, intro: s.intro, count: s.count, countSaid: s.countSaid, chips: s.chips, check: s.check, status: s.status, note: s.note }, {
      tag: 'Experimental', intro: 'What AI found on the-ned.example. Add the ones that are true.',
      count: 'Found 8 · 2 already in What you offer · 6 to review', countSaid: 'Found 8, 2 already in What you offer, 6 to review',
      chips: NED_CHIPS, check: ['Check again', 'false'], status: '', note: null,
    });
    const rows = (await mock.api('GET', `/web_offerings?place_id=${NED}`, { token })).data;
    const newest = rows.filter((r) => r.title).map((r) => r.created_at).sort().at(-1);
    const day = await page.evaluate((iso) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }), newest);
    assert.equal(s.listed, `Listed on ${day}`);
    // The board's measures: the panel beside the 200px menu, 360px (the page moves right of both: a 0.16 s transition);
    // the tag, the intro, the count line, "Listed on".
    await sleep(400);
    const look = await page.evaluate((c) => {
      const sec = document.querySelector(c);
      const cs = (sel) => getComputedStyle(sec.querySelector(sel));
      const r = (sel) => sec.querySelector(sel).getBoundingClientRect();
      const tag = cs('.web-panel-head .web-tag');
      return {
        head: [Math.round(r('.suggest-panel-head').left), Math.round(r('.suggest-panel-head').width), Math.round(r('.suggest-panel-head').height)],
        body: [Math.round(r('.suggest-body').left), Math.round(r('.suggest-body').width)],
        main: Math.round(document.querySelector('main').getBoundingClientRect().left) >= 560,
        title: [cs('.web-panel-title').fontWeight, cs('.web-panel-title').fontSize, cs('.web-panel-title').lineHeight],
        tag: [tag.fontSize, tag.lineHeight, tag.textTransform, tag.letterSpacing, tag.color, tag.borderTopWidth, tag.borderTopColor, tag.borderTopLeftRadius],
        intro: [cs('.web-intro').fontSize, cs('.web-intro').lineHeight, cs('.web-intro').color],
        count: [cs('.web-count-line').fontSize, cs('.web-count-line').lineHeight, cs('.web-count-line').color, cs('.web-count-line').fontVariantNumeric],
        listed: [cs('.web-listed').fontSize, cs('.web-listed').lineHeight, cs('.web-listed').color],
        pressed: [getComputedStyle(sec.querySelector('button.suggest-toggle')).backgroundColor, getComputedStyle(sec.querySelector('button.suggest-toggle')).borderLeftColor],
        chip: Math.round(sec.querySelector('button.web-chip').getBoundingClientRect().height),
        accent: [...sec.querySelectorAll('*')].some((e) => /rgb\(14, 107, 102\)/.test(getComputedStyle(e).color + getComputedStyle(e).backgroundColor + getComputedStyle(e).borderLeftColor)),
      };
    }, CARD);
    assert.deepEqual(look, {
      head: [200, 360, 56], body: [200, 360], main: true, title: ['600', '16px', '22px'],
      tag: ['10px', '14px', 'uppercase', '0.6px', INK_3, '1px', HAIRLINE_STRONG, '2px'],
      intro: ['13px', '18px', INK_2], count: ['13px', '18px', INK, 'tabular-nums'], listed: ['12px', '16px', INK_3],
      pressed: [TINT, INK], chip: 32, accent: false,
    });
    // The head: the name and the tag on one line; with WCAG 1.4.12 text spacing (line height 1.5, letters 0.12em, words
    // 0.16em, paragraphs 2em after) the tag goes under the name, which is never cut, and both stay in the 56px head.
    const head = await page.evaluate((c) => {
      const sec = document.querySelector(c);
      const t = sec.querySelector('.web-panel-title'), tag = sec.querySelector('.web-panel-head .web-tag'), box = sec.querySelector('.web-panel-head');
      const at = () => {
        const a = t.getBoundingClientRect(), b = tag.getBoundingClientRect(), h = box.getBoundingClientRect();
        return { cut: t.scrollWidth > t.clientWidth + 1, under: b.top >= a.bottom - 1, inHead: a.top >= h.top && b.bottom <= h.bottom, height: Math.round(h.height) };
      };
      const plain = at();
      const sheet = [...document.styleSheets].find((x) => { try { return !!x.cssRules; } catch { return false; } });
      const n = sheet.cssRules.length;
      sheet.insertRule('* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }', n);
      sheet.insertRule('p { margin-bottom: 2em !important; }', n + 1);
      const spaced = at();
      sheet.deleteRule(n + 1);
      sheet.deleteRule(n);
      return { plain, spaced, tagName: t.tagName };
    }, CARD);
    assert.deepEqual(head, { plain: { cut: false, under: false, inHead: true, height: 56 }, spaced: { cut: false, under: true, inHead: true, height: 56 }, tagName: 'DIV' });
    // One panel at a time: the suggestions' head closes it, and back.
    await page.click(`${SUGGEST} button.suggest-toggle`);
    await shows(page, (c) => document.querySelector(c).querySelector('button.suggest-toggle').getAttribute('aria-expanded') === 'false', 'closed by the other panel');
    await openCard(page);
    assert.equal(await page.evaluate((c) => document.querySelector(c).querySelector('button.suggest-toggle').getAttribute('aria-expanded'), SUGGEST), 'false');
    // Esc closes the panel, the focus on the item.
    await page.evaluate((c) => document.querySelector(c).querySelector('.web-check').focus(), CARD);
    await page.press('Escape');
    s = await read(page);
    assert.deepEqual([s.expanded, s.open, s.focus], ['false', false, 'toggle web-card']);
    await sleep(200);
    assert.deepEqual(webGets(page), [`?place_id=${NED}`], 'still one GET: none on hover, focus, opening, the other panel');
    assertNoJsErrors(page);
  });

  test('the first GET on its way: the item is drawn at once without a status (nothing claimed, no request more); opened meanwhile, the panel shows the card\'s loading line ("Loading…", role=status, 13/18 ink-2 at the top of the body), never an empty body; a count comes on the item\'s line, so the summary item under it does not move when the reply comes', { skip: GATED, timeout: TEST_TIMEOUT }, async (t) => {
    const ctx = await fresh(t, { viewport: WIDE });
    const held = await hold(ctx.page, WEB_RE, 'GET');
    await ctx.login(2);
    const { page } = ctx;
    await waitChart(page);
    await until(() => held.length === 1, 'the GET on its way');
    await page.waitFor(() => document.querySelector('section.suggest-card') && document.querySelector('aside.side button.side-item[data-insight="summary"]'), { message: 'the card and the summary item' });
    const before = await summaryAt(page);
    let s = await read(page);
    assert.deepEqual([s?.name, s?.mark, s?.said, s?.expanded], ['From your website', null, null, 'false']);
    assert.deepEqual(await menu(page), ['Suggested from AI answers5', 'From your website', ...OFFER, 'Summary of AI answers']);
    // Opened while the GET is on its way (review round 2: the body was empty, only the panel's head showed).
    await openCard(page);
    assert.deepEqual(await bodyNow(page), [['loading', 'Loading…', 'status']], 'the loading line, the body\'s only part (the tag is in the head)');
    const look = await page.evaluate((c) => {
      const l = document.querySelector(`${c} .suggest-body .loading-line`), b = document.querySelector(`${c} .suggest-body`);
      const cs = getComputedStyle(l);
      return [cs.color, cs.fontSize, cs.lineHeight, Math.round(l.getBoundingClientRect().top - b.getBoundingClientRect().top)];
    }, CARD);
    assert.deepEqual(look, [INK_2, '13px', '18px', 16], 'the card\'s loading line, at the top of the body (its 16px padding)');
    assert.deepEqual(await summaryAt(page), before, 'opening the panel moves nothing in the menu');
    held[0].answer(null);
    await cardWith(page, '6');
    assert.deepEqual(await summaryAt(page), before, 'a count comes on the item\'s line: nothing under it moved');
    s = await read(page);
    assert.equal(s.intro, 'What AI found on the-ned.example. Add the ones that are true.');
    assert.equal(await page.evaluate((c) => document.querySelector(c).querySelector('.loading-line'), CARD), null, 'the loading line gone');
    assert.deepEqual(webGets(page), [`?place_id=${NED}`], 'opening the panel asked nothing more');
    assertNoJsErrors(page);
  });

  test('a status in words after the first GET ("· nothing yet") does not fit the item\'s line in the 200px menu (the board Main draws only "· 4" on one line): the item goes from one line to two and the summary item under it moves down that one line, 20px (as built; tests/README: the owner\'s choice); a business switched to with the panel open shows the loading line until its first reply, at 1440 (the body\'s only part) and under 1024 (after the "EXPERIMENTAL" line)', { skip: GATED, timeout: TEST_TIMEOUT }, async (t) => {
    const ctx = await fresh(t, { viewport: WIDE });
    const held = await hold(ctx.page, WEB_RE, 'GET');
    const token = makeJwt(2);
    const second = await seedPlace(ctx.mock, token, 'Second Site Hotel', 'https://second-site.example/');
    const third = await seedPlace(ctx.mock, token, 'Third Site Hotel', 'https://third-site.example/');
    await ctx.login(token);
    const { page } = ctx;
    await page.waitFor(() => document.querySelector('ul.list') || location.pathname === '/admin/analytics', { message: 'the landing' });
    await page.goto(`${ctx.mock.base}/admin/analytics?place=${NED}`);
    await waitChart(page);
    const heldFor = async (id) => {
      await until(() => held.some((c) => c.req.url.endsWith(`place_id=${id}`)), `the GET of ${id} on its way`);
      return held.find((c) => c.req.url.endsWith(`place_id=${id}`));
    };
    const ned = await heldFor(NED);
    await page.waitFor(() => document.querySelector('section.suggest-card') && document.querySelector('aside.side button.side-item[data-insight="summary"]'), { message: 'the card and the summary item' });
    const itemH = () => page.evaluate((c) => Math.round(document.querySelector(c).getBoundingClientRect().height), TOGGLE);
    const before = [await itemH(), await summaryAt(page)];
    assert.equal(before[0], 44, 'one line while the GET is on its way');
    ned.answer({ status: 200, body: [] });
    await cardWith(page, 'nothing yet');
    assert.deepEqual([await itemH(), await summaryAt(page)], [64, before[1] + 20], 'two lines: the summary item one line (20px) lower');
    // Another business with a website, switched to with the panel open: the loading line until its first reply.
    await openCard(page);
    await pickPlace(page, second.id);
    const sec = await heldFor(second.id);
    await waitChart(page, { place: second.id });
    await shows(page, (c) => !!document.querySelector(c)?.querySelector('.suggest-body .loading-line'), 'the loading line of the business switched to');
    let s = await read(page);
    assert.deepEqual([s.mark, s.open], [null, true]);
    assert.deepEqual(await bodyNow(page), [['loading', 'Loading…', 'status']]);
    sec.answer({ status: 200, body: [] });
    await cardWith(page, 'nothing yet');
    assert.deepEqual(await bodyNow(page), [['status', '', 'status'], ['web-note', "Nothing from your website yet. It's checked by hand for now, so it can take a while.", null], ['web-foot', 'Check again', null]], 'its state replaces the loading line (the status line empty)');
    // Under 1024 (768, a mouse) the panel opens downwards with the "EXPERIMENTAL" line first, then the loading line.
    await page.setViewport(768, 1024, false);
    await sleep(300);
    await pickPlace(page, third.id);
    const thr = await heldFor(third.id);
    await waitChart(page, { place: third.id });
    await shows(page, (c) => !!document.querySelector(c)?.querySelector('.suggest-body .loading-line'), 'the loading line under 1024');
    s = await read(page);
    assert.deepEqual([s.mark, s.open], [null, true]);
    assert.deepEqual(await bodyNow(page), [['tag', 'Experimental', null], ['loading', 'Loading…', 'status']]);
    const gap = await page.evaluate((c) => {
      const t = document.querySelector(`${c} .web-tag-line`).getBoundingClientRect(), l = document.querySelector(`${c} .loading-line`).getBoundingClientRect();
      return Math.round(l.top - t.bottom);
    }, CARD);
    assert.equal(gap, 8, 'the tag line\'s 8px, as over the note');
    thr.answer(null);
    await cardWith(page, 'nothing yet');
    assert.equal(await page.evaluate((c) => document.querySelector(c).querySelector('.loading-line'), CARD), null);
    assert.deepEqual(webGets(page).sort(), [`?place_id=${NED}`, `?place_id=${second.id}`, `?place_id=${third.id}`].sort(), 'one GET per business');
    assertNoJsErrors(page);
  });

  test('a chip opens its detail on the tint (16px padding, one at a time, right after its chip): the title as sent with its lang, the argumentation as sent as a quote (Georgia italic 14/21 ink-2, a 2px rule) clamped to 3 lines with More / Less only when cut; no quote, no More; "Source: <url as sent>" only when the url is not the business\'s website (scheme case, "www." and a trailing "/" ignored); Esc gives the focus back to its chip; nothing sent', { skip: GATED, timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await nedPage(fresh, t);
    await cardWith(page, '6');
    await openCard(page);
    await chip(page, NED_CHIPS[0]);
    let s = await read(page);
    assert.deepEqual(s.pressed, [NED_CHIPS[0]]);
    assert.deepEqual({ ...s.detail, quote: s.detail.quote.startsWith('У меня нет доступа к интернету, поэтому открыть https://the-ned.example/') }, {
      title: 'Вид на собор Святого Павла', lang: 'ru', quote: true, quoteLang: 'ru',
      more: ['More', 'false'], source: null, add: ['Add', 'false'], error: null, controlled: true,
    }, 'its url is the website itself, so no Source line');
    const look = () => page.evaluate((c) => {
      const d = document.querySelector(`${c} li.web-detail`);
      const q = d.querySelector('.web-quote');
      const qs = getComputedStyle(q);
      const add = d.querySelector('button.suggest-add');
      const chipBtn = document.querySelector(`${c} button.web-chip[aria-expanded="true"]`);
      return {
        detail: [getComputedStyle(d).backgroundColor, getComputedStyle(d).paddingTop, getComputedStyle(d).paddingLeft],
        title: [getComputedStyle(d.querySelector('.suggest-title')).fontWeight, getComputedStyle(d.querySelector('.suggest-title')).fontSize, getComputedStyle(d.querySelector('.suggest-title')).lineHeight, getComputedStyle(d.querySelector('.suggest-title')).color],
        quote: [qs.fontStyle, qs.fontSize, qs.lineHeight, qs.color, /Georgia/.test(qs.fontFamily), qs.borderLeftWidth, qs.borderLeftColor],
        lines: Math.round(q.getBoundingClientRect().height / 21),
        add: [Math.round(add.getBoundingClientRect().height), getComputedStyle(add).borderTopColor, getComputedStyle(add).fontWeight, add.getBoundingClientRect().right > d.querySelector('.web-more').getBoundingClientRect().right],
        chip: [getComputedStyle(chipBtn).borderTopColor, getComputedStyle(chipBtn).fontWeight],
      };
    }, CARD);
    let l = await look();
    assert.deepEqual(l, {
      detail: [TINT, '16px', '16px'], title: ['600', '15px', '22px', INK], quote: ['italic', '14px', '21px', INK_2, true, '2px', HAIRLINE_STRONG],
      lines: 3, add: [32, INK, '600', true], chip: [INK, '600'],
    });
    await page.click(`${CARD} li.web-detail .web-more`);
    s = await read(page);
    assert.deepEqual([s.detail.more, s.focus], [['Less', 'true'], 'more']);
    assert.ok((await look()).lines > 3, 'the whole quote');
    await page.click(`${CARD} li.web-detail .web-more`);
    s = await read(page);
    assert.deepEqual(s.detail.more, ['More', 'false']);
    l = await look();
    assert.equal(l.lines, 3);
    // A short quote: no More; no argumentation: no quote, no More.
    await chip(page, 'Afternoon tea');
    s = await read(page);
    assert.deepEqual([s.pressed, s.detail.quote, s.detail.more, s.detail.source], [['Afternoon tea'], 'The website lists afternoon tea in the Parlour every day from 2 pm.', null, null]);
    assert.equal(await page.evaluate((c) => document.querySelectorAll(`${c} li.web-detail`).length, CARD), 1, 'one detail at a time');
    await chip(page, 'Late checkout');
    s = await read(page);
    assert.deepEqual([s.detail.quote, s.detail.more], [null, null]);
    // Forced colours (Windows High Contrast) drop the tint: the open detail gets an edge on every side, the open chip a
    // 2px frame (its size kept).
    const chipH = await page.evaluate((c) => document.querySelector(`${c} button.web-chip[aria-expanded="true"]`).getBoundingClientRect().height, CARD);
    await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }] });
    const forced = await page.evaluate((c) => {
      const d = getComputedStyle(document.querySelector(`${c} li.web-detail`)), b = document.querySelector(`${c} button.web-chip[aria-expanded="true"]`);
      return { edge: [d.borderTopWidth, d.borderRightWidth, d.borderBottomWidth, d.borderLeftWidth, d.borderTopStyle, d.borderBottomStyle], chip: [getComputedStyle(b).borderTopWidth, b.getBoundingClientRect().height] };
    }, CARD);
    await page.send('Emulation.setEmulatedMedia', { features: [] });
    assert.deepEqual(forced, { edge: ['1px', '1px', '1px', '1px', 'solid', 'solid'], chip: ['2px', chipH] });
    // Esc in the box closes the detail, the focus back on its chip.
    await page.evaluate((c) => document.querySelector(`${c} li.web-detail button.suggest-add`).focus(), CARD);
    await page.press('Escape');
    s = await read(page);
    assert.deepEqual([s.detail, s.pressed, s.focus, s.open], [null, [], 'chip Late checkout', true], 'the panel stays open');
    assert.deepEqual(webGets(page), [`?place_id=${NED}`], 'nothing sent for a chip');
    assert.equal(apiCalls(page, 'POST').length, 0);
    assertNoJsErrors(page);
  });

  test('the source rule on rows as the backend may send them: "Source: https://other.example/terrace" for another site; none for "HTTPS://WWW.the-ned.example" (scheme case, "www.", no trailing "/"); one for "http://the-ned.example/" (another scheme); plain text, never a link, never fetched', { skip: GATED, timeout: TEST_TIMEOUT }, async (t) => {
    const ctx = await fresh(t, { viewport: WIDE });
    const at = (i) => new Date(Date.UTC(2026, 10, 10, 11, 37, 45 + i)).toISOString();
    const row = (id, title, url) => ({ id, place_id: NED, prompt_id: 8, response_id: 100, already_included_offering: false, already_included_suggestion: false, already_included_web: false,
      argumentation: `About ${title}.`, comments: null, created_at: at(id), title, updated_at: at(id), url });
    await ctx.page.route(WEB_RE, () => ({ status: 200, body: [row(1, 'Garden terrace', 'https://other.example/terrace'), row(2, 'Valet parking', 'HTTPS://WWW.the-ned.example'), row(3, 'Bike storage', 'http://the-ned.example/')] }));
    await ctx.login(2);
    await waitChart(ctx.page);
    const { page } = ctx;
    await cardWith(page, '3');
    await openCard(page);
    const sources = {};
    for (const title of ['Garden terrace', 'Valet parking', 'Bike storage']) {
      await chip(page, title);
      sources[title] = (await read(page)).detail.source;
    }
    assert.deepEqual(sources, { 'Garden terrace': 'Source: https://other.example/terrace', 'Valet parking': null, 'Bike storage': 'Source: http://the-ned.example/' });
    assert.equal(await page.evaluate((c) => document.querySelectorAll(`${c} a`).length, CARD), 0, 'no link in the panel');
    const look = await page.evaluate((c) => { const p = getComputedStyle(document.querySelector(`${c} .web-source`)); return [p.fontSize, p.lineHeight, p.color, p.wordBreak]; }, CARD);
    assert.deepEqual(look, ['12px', '16px', INK_2, 'break-all'], 'board state 5: 12/16, small text on the tint is ink-2; a long url goes on after "Source:"');
    assert.ok(page.requests.every((r) => !/other\.example|the-ned\.example/.test(r.url)), 'never fetched');
    assertNoJsErrors(page);
  });

  test('Add: "Adding…" with every other Add of the page aria-disabled (the suggestions\' too: one shared Add map), then the status line "“Afternoon tea” is now in What you offer (step 1).", the chip gone, the focus on the next chip, "· 5" and "Found 8 · 3 already in What you offer · 5 to review", step 1 redrawn; POST /offerings (flat as built) + one GET /offerings, nothing else; a title added here leaves the suggestions and one added there leaves this panel', { skip: GATED, timeout: TEST_TIMEOUT * 2 }, async (t) => {
    const { page } = await nedPage(fresh, t);
    await cardWith(page, '6');
    // A suggestion's detail open (its panel then closed by this one: its Add stays in the page).
    await page.click(`${SUGGEST} button.suggest-toggle`);
    await page.waitFor((s) => document.querySelector(`${s} button.suggest-chip`), { message: 'suggestion chips' }, SUGGEST);
    await page.click(`${SUGGEST} button.suggest-chip`);
    await openCard(page);
    await chip(page, 'Afternoon tea');
    page.requests.length = 0;
    const posts = await hold(page, OFFERINGS_RE, 'POST');
    await pressAdd(page);
    await until(() => posts.length === 1, 'the POST on its way');
    let s = await read(page);
    assert.deepEqual([s.detail.add, s.chips.length], [['Adding…', 'true'], 6]);
    assert.equal(await page.evaluate((c) => document.querySelector(`${c} li.suggest-detail button.suggest-add`).getAttribute('aria-disabled'), SUGGEST), 'true', 'the suggestions\' Add waits too');
    assert.deepEqual(JSON.parse(posts[0].req.postData), { offering: { title: 'Afternoon tea', place_id: NED } });
    page.unroute(OFFERINGS_RE);
    posts[0].answer(null); // let it through to the mock
    await cardWith(page, '5');
    s = await read(page);
    assert.deepEqual({ status: s.status, chips: s.chips, count: s.count, focus: s.focus }, {
      status: '“Afternoon tea” is now in What you offer (step 1).', chips: NED_CHIPS.filter((x) => x !== 'Afternoon tea'),
      count: 'Found 8 · 3 already in What you offer · 5 to review', focus: "chip Members' club",
    });
    await page.waitFor(() => [...document.querySelectorAll('[data-focus^="offering-"]')].some((b) => b.textContent === 'Afternoon tea'), { message: 'step 1 lists it' });
    assert.equal(await page.evaluate((c) => document.querySelector(`${c} li.suggest-detail button.suggest-add`).getAttribute('aria-disabled'), SUGGEST), 'false');
    assert.deepEqual(apiCalls(page).map((r) => `${r.method} ${r.path}`), ['POST /offerings', 'GET /offerings'], 'no other request');
    // Shared with the suggestions: "Spa and gym" is in both lists. Added here, while another chip's detail is open
    // (its Add waits), it leaves the suggestions too.
    await chip(page, 'Spa and gym');
    const posts2 = await hold(page, OFFERINGS_RE, 'POST');
    await pressAdd(page);
    await until(() => posts2.length === 1, 'the second POST');
    await chip(page, 'Rooftop pool');
    s = await read(page);
    assert.deepEqual(s.detail.add, ['Add', 'true'], 'another Add of this panel waits');
    page.unroute(OFFERINGS_RE);
    posts2[0].answer(null);
    await cardWith(page, '4');
    s = await read(page);
    assert.equal(s.status, '“Spa and gym” is now in What you offer (step 1).');
    assert.equal(s.focus, 'chip Rooftop pool', 'the focus was elsewhere: it stays');
    await page.waitFor((x) => document.querySelector(`${x} .suggest-count-n`)?.textContent === '4'
      && ![...document.querySelectorAll(`${x} button.suggest-chip`)].some((b) => b.textContent === 'Spa and gym'), { message: 'the suggestions lost it too' }, SUGGEST);
    // "Members' club" added from the suggestions leaves this panel.
    await page.click(`${SUGGEST} button.suggest-toggle`);
    await page.evaluate((x) => [...document.querySelectorAll(`${x} button.suggest-chip`)].find((b) => b.textContent === "Members' club").click(), SUGGEST);
    await page.click(`${SUGGEST} li.suggest-detail button.suggest-add`);
    await cardWith(page, '3');
    s = await read(page);
    assert.deepEqual(s.chips, ['Вид на собор Святого Павла', 'Late checkout', 'Rooftop pool']);
    assert.equal(webGets(page).length, 0, 'no GET /web_offerings for any of it');
    assertNoJsErrors(page);
  });

  test('Add failed: a 422 says its words in place of Add with the focus on them ("Title has already been taken"); a 422 with nothing readable "Couldn\'t add “Rooftop pool”."; another failure "Couldn\'t add “Late checkout”." with Add reading Try again, which sends one more POST', { skip: GATED, timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await nedPage(fresh, t);
    await cardWith(page, '6');
    await openCard(page);
    await chip(page, 'Afternoon tea');
    await failOnce(page, OFFERINGS_RE, 'POST', { status: 422, body: { errors: { title: ['has already been taken'] } } });
    await pressAdd(page);
    await shows(page, (c) => document.querySelector(`${c} li.web-detail .suggest-error:not([hidden])`), 'the 422 words');
    let s = await read(page);
    assert.deepEqual([s.detail.add, s.detail.error, s.focus, s.mark], [null, 'Title has already been taken', 'error', '6']);
    assert.equal(await page.evaluate((c) => document.querySelector(`${c} li.web-detail .suggest-error`).getAttribute('role'), CARD), null, 'a 422: the focus is moved to its words, no alert');
    await chip(page, 'Rooftop pool');
    await failOnce(page, OFFERINGS_RE, 'POST', { status: 422, body: {} });
    await pressAdd(page);
    await shows(page, (c) => document.querySelector(`${c} li.web-detail .suggest-error:not([hidden])`), 'the plain words');
    s = await read(page);
    assert.deepEqual([s.detail.add, s.detail.error], [null, 'Couldn\'t add “Rooftop pool”.']);
    await chip(page, 'Late checkout');
    // WCAG 2.5.3 and 4.1.3: Add is named "Add “X” to what you offer" and described by the title; once it failed, its name is
    // what it shows ("Try again"), it is described by the title and the failure, and the failure is an alert (said once,
    // the focus kept on Try again).
    const addA11y = () => page.evaluate((c) => {
      const d = document.querySelector(`${c} li.web-detail`), b = d.querySelector('button.suggest-add'), e = d.querySelector('.suggest-error');
      return { label: b.getAttribute('aria-label'), described: (b.getAttribute('aria-describedby') || '').split(' ').map((id) => document.getElementById(id)?.textContent ?? `no #${id}`), role: e.getAttribute('role'), focus: document.activeElement === b };
    }, CARD);
    assert.deepEqual(await addA11y(), { label: 'Add “Late checkout” to what you offer', described: ['Late checkout'], role: null, focus: false });
    await failOnce(page, OFFERINGS_RE, 'POST', { status: 500, body: { error: 'boom' } });
    await pressAdd(page);
    await shows(page, (c) => document.querySelector(`${c} li.web-detail .suggest-error:not([hidden])`), 'the failure');
    s = await read(page);
    assert.deepEqual([s.detail.add, s.detail.error], [['Try again', 'false'], 'Couldn\'t add “Late checkout”.']);
    assert.deepEqual(await addA11y(), { label: null, described: ['Late checkout', 'Couldn\'t add “Late checkout”.'], role: 'alert', focus: true });
    // Shown again with its detail, the failure is no new alert.
    await chip(page, 'Spa and gym');
    await chip(page, 'Late checkout');
    assert.deepEqual(await addA11y(), { label: null, described: ['Late checkout', 'Couldn\'t add “Late checkout”.'], role: null, focus: false });
    page.requests.length = 0;
    await pressAdd(page);
    await cardWith(page, '5');
    s = await read(page);
    assert.equal(s.status, '“Late checkout” is now in What you offer (step 1).');
    assert.deepEqual(apiCalls(page).map((r) => `${r.method} ${r.path}`), ['POST /offerings', 'GET /offerings']);
    assertNoJsErrors(page);
  });

  test('everything already added: "· all added" and "Everything AI found on your website is already in What you offer." + Check again, no 5-minute check; reached by adding the last chip too (the status line stays, the focus on it)', { skip: GATED, timeout: TEST_TIMEOUT }, async (t) => {
    const ctx = await fresh(t, { viewport: WIDE });
    await installClock(ctx.page);
    const at = (i) => new Date(Date.UTC(2026, 10, 10, 11, 37, 45 + i)).toISOString();
    const row = (id, title) => ({ id, place_id: NED, prompt_id: 8, response_id: 100, already_included_offering: false, already_included_suggestion: false, already_included_web: false,
      argumentation: 'On the website.', comments: null, created_at: at(id), title, updated_at: at(id), url: 'https://the-ned.example/' });
    let rows = [row(1, 'Dog-friendly'), row(2, 'ROOFTOP BAR ')];
    let gate = null; // a promise: the GET waits for it
    await ctx.page.route(WEB_RE, async () => { if (gate) await gate; return { status: 200, body: rows }; });
    await ctx.login(2);
    const { page } = ctx;
    await waitChart(page);
    await cardWith(page, 'all added');
    await openCard(page);
    let s = await read(page);
    assert.deepEqual([s.said, s.note, s.check, s.chips, s.count, s.intro], [', all added', 'Everything AI found on your website is already in What you offer.', ['Check again', 'false'], [], null, null]);
    assert.deepEqual(await timers(page), [], 'no background check: the list is not empty');
    assert.deepEqual(await footLook(page), { gap: 2, rule: 'none' }, 'Check again right under the note (board state 2), not at the panel\'s foot');
    // Waiting for its GET, Check again reads as waiting: ink-3, no underline (as the page's other waiting links).
    let release = null;
    gate = new Promise((r) => { release = r; });
    await page.click(`${CARD} .web-check`);
    await shows(page, (c) => document.querySelector(`${c} .web-check`).getAttribute('aria-disabled') === 'true', 'Check again waiting');
    assert.deepEqual(await page.evaluate((c) => { const x = getComputedStyle(document.querySelector(`${c} .web-check`)); return [x.color, x.textDecorationLine]; }, CARD), [INK_3, 'none']);
    gate = null;
    release();
    await shows(page, (c) => document.querySelector(`${c} .web-check`).getAttribute('aria-disabled') === 'false', 'Check again back');
    assert.deepEqual(await page.evaluate((c) => { const x = getComputedStyle(document.querySelector(`${c} .web-check`)); return [x.color, x.textDecorationLine]; }, CARD), [INK, 'underline']);
    // Check again brings a new title: the count rises, said once.
    rows = [row(1, 'Dog-friendly'), row(2, 'ROOFTOP BAR '), row(3, 'Free parking')];
    await page.click(`${CARD} .web-check`);
    await cardWith(page, '1');
    s = await read(page);
    assert.deepEqual([s.chips, s.count, s.focus], [['Free parking'], 'Found 3 · 2 already in What you offer · 1 to review', 'check']);
    assert.equal(await page.evaluate(() => document.querySelector('aside.side > p[role="status"]').textContent), 'New from your website: 1.');
    await chip(page, 'Free parking');
    await pressAdd(page);
    await cardWith(page, 'all added');
    s = await read(page);
    assert.deepEqual([s.status, s.note, s.focus], ['“Free parking” is now in What you offer (step 1).', 'Everything AI found on your website is already in What you offer.', 'status']);
    // The status line 13/18 ink (board state 3), 8px over the note; Check again still right under the note.
    assert.deepEqual(await page.evaluate((c) => {
      const st = document.querySelector(`${c} .suggest-status`), note = document.querySelector(`${c} .web-note`), x = getComputedStyle(st);
      return [x.fontSize, x.lineHeight, x.color, Math.round(note.getBoundingClientRect().top - st.getBoundingClientRect().bottom)];
    }, CARD), ['13px', '18px', INK, 8]);
    assert.deepEqual(await footLook(page), { gap: 2, rule: 'none' });
    // A check that finds nothing any more: "nothing yet", and the last Add's line (about rows that are gone) is cleared.
    rows = [];
    await page.click(`${CARD} .web-check`);
    await cardWith(page, 'nothing yet');
    s = await read(page);
    assert.deepEqual([s.status, s.note, s.focus], ['', "Nothing from your website yet. It's checked by hand for now, so it can take a while.", 'check']);
    assertNoJsErrors(page);
  });

  test('nothing yet, then rows from a check (owner\'s question 12, page-side clock; the mock\'s WEB_OFFERINGS_AFTER=3): "· nothing yet" and the panel\'s words + Check again; one GET every 5 minutes (never before), the third read brings the rows: "· 6", the panel drawn, one polite "New from your website: 6.", the focus kept on Check again, no more checks', { skip: GATED, timeout: TEST_TIMEOUT * 2 }, async (t) => {
    const { page } = await nedPage(fresh, t, { env: { WEB_OFFERINGS_AFTER: '3' }, clock: true });
    await cardWith(page, 'nothing yet');
    await openCard(page);
    let s = await read(page);
    assert.deepEqual([s.said, s.note, s.check, s.chips, s.intro, s.count, s.listed], [', nothing yet', "Nothing from your website yet. It's checked by hand for now, so it can take a while.", ['Check again', 'false'], [], null, null, null]);
    assert.deepEqual(await footLook(page), { gap: 2, rule: 'none' }, 'board state 2: Check again 2px under the note, no rule');
    const p = await timers(page);
    assert.equal(p.length, 1);
    assert.ok(p[0].left > 5 * MIN - 3000 && p[0].left <= 5 * MIN, `the first check in 5 minutes (${p[0].left})`);
    await page.evaluate((c) => document.querySelector(c).querySelector('.web-check').focus(), CARD);
    await advance(page, 5 * MIN - 5000);
    await sleep(200);
    assert.equal(webGets(page).length, 1, 'not before 5 minutes');
    await advance(page, 5000);
    await getsIn(page, 2);
    await page.waitFor(() => window.__clock.pending().length === 1, { message: 'the next check scheduled' });
    s = await read(page);
    assert.equal(s.mark, 'nothing yet');
    await advance(page, 5 * MIN);
    await getsIn(page, 3);
    await cardWith(page, '6');
    s = await read(page);
    assert.deepEqual([s.chips, s.focus, s.open], [NED_CHIPS, 'check', true]);
    assert.equal(await page.evaluate(() => document.querySelector('aside.side > p[role="status"]').textContent), 'New from your website: 6.');
    assert.deepEqual(await timers(page), [], 'no check once rows came');
    await advance(page, 30 * MIN);
    await sleep(200);
    assert.equal(webGets(page).length, 3);
    assertNoJsErrors(page);
  });

  test('news are events (the spec\'s state "New rows from a check"): while "Summary of AI answers · ready" stays (it came with its dialog closed), rows from a 5-minute check are said once by the menu\'s status line ("New from your website: 6."), and the summary\'s words are not said again', { skip: GATED, timeout: TEST_TIMEOUT * 2 }, async (t) => {
    const SUM_ITEM = 'aside.side button.side-item[data-insight="summary"]';
    const SUM_DIALOG = 'dialog.reading-dialog.reading-summary';
    const { page } = await nedPage(fresh, t, { env: { SUMMARY_AFTER_POLLS: '2', WEB_OFFERINGS_AFTER: '3' }, clock: true });
    await cardWith(page, 'nothing yet');
    await page.click(SUM_ITEM);
    await page.waitFor((s) => document.querySelector(`${s} .sum-text > .md`), { message: 'the summary drawn' }, SUM_DIALOG);
    await page.click(`${SUM_DIALOG} button.sum-make`);
    await until(() => apiCalls(page, 'POST', /^\/summaries$/).length === 1, 'the POST');
    await page.waitFor(() => window.__clock.pending().some((x) => x.delay === 2 * 60 * 1000), { message: 'the summary\'s check waiting' });
    await page.press('Escape');
    await page.waitFor((s) => !document.querySelector(s), { message: 'the dialog closed' }, SUM_DIALOG);
    // What the menu's status line says from here on (each time its words change).
    await page.evaluate(() => {
      const line = document.querySelector('aside.side > p[role="status"]');
      window.__said = [];
      new MutationObserver(() => { if (line.textContent) window.__said.push(line.textContent); }).observe(line, { childList: true, characterData: true, subtree: true });
    });
    const ready = () => page.evaluate((s) => document.querySelector(`${s} .side-item-word`)?.textContent === 'ready', SUM_ITEM);
    for (let i = 0; i < 2 && !(await ready()); i++) {
      await advance(page, 2 * MIN);
      await sleep(300);
    }
    assert.ok(await ready(), 'the summary came: "· ready"');
    assert.deepEqual(await page.evaluate(() => window.__said), ['Summary of AI answers is ready.']);
    // The 5-minute checks in their slots (the third read brings the rows) while the summary's mark stays.
    // Comprehensive check of 55-41 (1 failure in 4 runs of the file): the check is set to its 5-minute slot
    // (Math.max(0, at - Date.now())), so its delay can be a few ms under 5 minutes; the summary's checks are 2 minutes.
    const slot = (await timers(page)).find((x) => x.delay > 5 * MIN - 3000 && x.delay <= 5 * MIN);
    assert.ok(slot, `the check at 5 minutes waiting (${JSON.stringify(await timers(page))})`);
    await advance(page, slot.left);
    await getsIn(page, 2);
    await page.waitFor(() => window.__clock.pending().some((x) => x.left > 4 * 60 * 1000 && x.left <= 5 * 60 * 1000), { message: 'the check at 10 minutes' });
    assert.equal((await read(page)).mark, 'nothing yet');
    await advance(page, 5 * MIN);
    await getsIn(page, 3);
    await cardWith(page, '6');
    assert.ok(await ready(), 'the summary\'s mark stays');
    assert.deepEqual(await page.evaluate(() => [window.__said, document.querySelector('aside.side > p[role="status"]').textContent]),
      [['Summary of AI answers is ready.', 'New from your website: 6.'], 'New from your website: 6.'], 'each said once, the newest stays');
    // The marks painted again (the panel opened and closed) say nothing more.
    await openCard(page);
    await page.press('Escape');
    await sleep(200);
    assert.deepEqual(await page.evaluate(() => window.__said), ['Summary of AI answers is ready.', 'New from your website: 6.']);
    assertNoJsErrors(page);
  });

  test('a pressed check that fails (owner\'s question 12): from "nothing yet" the failure is drawn ("· couldn\'t load", its words, the focus on Try again) and the 5-minute checks go on in their slots: one that answers [] draws "nothing yet" again (the focus on Check again), one that brings rows draws them, says "New from your website: 6." once and gives the focus to the first chip; with rows a failed press draws the failure and no check runs; Try again brings them back', { skip: GATED, timeout: TEST_TIMEOUT * 2 }, async (t) => {
    const { page } = await nedPage(fresh, t, { env: { WEB_OFFERINGS_AFTER: '3' }, clock: true });
    await cardWith(page, 'nothing yet');
    await openCard(page);
    await advance(page, 2 * MIN);
    await failOnce(page, WEB_RE, 'GET');
    await page.click(`${CARD} .web-check`);
    await cardWith(page, "couldn't load");
    let s = await read(page);
    assert.deepEqual([s.error, s.retry, s.focus, s.chips], ["Couldn't load what AI found on your website.", 'Try again', 'retry', []]);
    await page.waitFor(() => window.__clock.pending().length === 1, { message: 'the checks go on' });
    let p = await timers(page);
    assert.ok(p[0].left > 3 * MIN - 3000 && p[0].left <= 3 * MIN, `in their slot at 5 minutes (${p[0].left})`);
    await advance(page, 3 * MIN);
    await getsIn(page, 3);
    await cardWith(page, 'nothing yet');
    s = await read(page);
    assert.deepEqual([s.error, s.focus, s.check], [null, 'check', ['Check again', 'false']]);
    await page.waitFor(() => window.__clock.pending().length === 1, { message: 'the check at 10 minutes' });
    // Another failed press; the check at 10 minutes brings the rows.
    await failOnce(page, WEB_RE, 'GET');
    await page.click(`${CARD} .web-check`);
    await cardWith(page, "couldn't load");
    await page.waitFor(() => window.__clock.pending().length === 1, { message: 'the check at 10 minutes still waiting' });
    p = await timers(page);
    assert.ok(p[0].left > 5 * MIN - 3000 && p[0].left <= 5 * MIN, `its slot kept (${p[0].left})`);
    await advance(page, 5 * MIN);
    await cardWith(page, '6');
    s = await read(page);
    assert.deepEqual([s.chips, s.focus, s.error], [NED_CHIPS, `chip ${NED_CHIPS[0]}`, null]);
    assert.equal(await page.evaluate(() => document.querySelector('aside.side > p[role="status"]').textContent), 'New from your website: 6.');
    assert.deepEqual(await timers(page), []);
    // With rows (the spec's "Couldn't load" for a failed press), no check runs: the list is not empty.
    await failOnce(page, WEB_RE, 'GET');
    await page.click(`${CARD} .web-check`);
    await cardWith(page, "couldn't load");
    await sleep(200);
    assert.deepEqual(await timers(page), [], 'rows were known: no check');
    await page.click(`${CARD} .error-block button`);
    await cardWith(page, '6');
    assert.equal(webGets(page).length, 7, 'the page\'s GET, two checks, four presses');
    assertNoJsErrors(page);
  });

  test('the 5-minute checks while the list stays empty (WEB_OFFERINGS=empty): 12 of them, the last 60 minutes after the first empty reply, then none; Check again sends one at once and the next check keeps its slot; a failed check keeps "· nothing yet"; another business on screen stops them (no GET at the switch, back: the next slot); leaving the page ends them', { skip: GATED, timeout: TEST_TIMEOUT * 3 }, async (t) => {
    const { page, extra } = await nedPage(fresh, t, { env: { WEB_OFFERINGS: 'empty' }, clock: true, seed: (m, token) => seedPlace(m, token, 'Second House', 'https://second.example/') });
    await cardWith(page, 'nothing yet');
    await openCard(page);
    assert.equal(webGets(page).length, 1);
    // Check 1, then Check again at 7 minutes (one GET at once), and the next check still at 10.
    await advance(page, 5 * MIN);
    await getsIn(page, 2);
    await page.waitFor(() => window.__clock.pending().length === 1, { message: 'scheduled' });
    await advance(page, 2 * MIN);
    await page.click(`${CARD} .web-check`);
    await getsIn(page, 3);
    await page.waitFor(() => window.__clock.pending().length === 1, { message: 'rescheduled' });
    let p = await timers(page);
    assert.ok(p[0].left > 3 * MIN - 3000 && p[0].left <= 3 * MIN, `the slot at 10 minutes kept (${p[0].left})`);
    // Check 2 fails: the panel stays as it is, the next one is scheduled.
    await failOnce(page, WEB_RE, 'GET');
    await advance(page, 3 * MIN);
    await getsIn(page, 4);
    await page.waitFor(() => window.__clock.pending().length === 1, { message: 'scheduled after the failure' });
    let s = await read(page);
    assert.deepEqual([s.mark, s.error, s.note !== null], ['nothing yet', null, true]);
    // Checks 3..12 (15..60 minutes), then none.
    for (let i = 3; i <= 12; i++) {
      await advance(page, 5 * MIN);
      await getsIn(page, i + 2);
      if (i < 12) await page.waitFor(() => window.__clock.pending().length === 1, { message: `check ${i + 1} scheduled` });
    }
    await sleep(300);
    assert.deepEqual(await timers(page), [], 'no check after 60 minutes');
    await advance(page, 30 * MIN);
    await sleep(200);
    assert.equal(webGets(page).length, 14, '12 checks, the page\'s GET and one press');
    assert.ok(webGets(page).every((q) => q === `?place_id=${NED}`));
    // Another business: its own first GET; The Ned's checks stopped; back to The Ned: no GET at the switch.
    await pickPlace(page, extra.id);
    await getsIn(page, 15);
    assert.equal(webGets(page).at(-1), `?place_id=${extra.id}`);
    await cardWith(page, 'nothing yet');
    p = await timers(page);
    assert.equal(p.length, 1, 'the second business\'s checks');
    await advance(page, 2 * MIN);
    await pickPlace(page, NED);
    await sleep(300);
    assert.equal(webGets(page).length, 15, 'nothing sent at the switch');
    assert.deepEqual(await timers(page), [], 'The Ned\'s hour is over: no check');
    await pickPlace(page, extra.id);
    await sleep(300);
    assert.equal(webGets(page).length, 15, 'from memory');
    p = await timers(page);
    assert.equal(p.length, 1);
    assert.ok(p[0].left <= 3 * MIN && p[0].left > 3 * MIN - 3000, `its next slot (${p[0].left})`);
    // Leaving the page ends them.
    await page.click('a.col-link[href*="/offers"]');
    await page.waitFor(() => /\/offers$/.test(location.pathname), { message: 'the offers screen' });
    await sleep(200);
    assert.deepEqual(await timers(page), []);
    await advance(page, 10 * MIN);
    await sleep(200);
    assert.equal(webGets(page).length, 15);
    assertNoJsErrors(page);
  });

  test('couldn\'t load (WEB_OFFERINGS=error500): "· couldn\'t load", never opened on its own; opened: "Couldn\'t load what AI found on your website." + Try again (one GET each press, the focus kept on Try again); a Try again that brings rows draws them with the focus on the first chip; no 5-minute check after a failure', { skip: GATED, timeout: TEST_TIMEOUT }, async (t) => {
    const { page, mock, token } = await nedPage(fresh, t, { env: { WEB_OFFERINGS: 'error500' }, clock: true });
    await cardWith(page, "couldn't load");
    let s = await read(page);
    assert.deepEqual([s.said, s.expanded, s.open], [", couldn't load", 'false', false], 'not opened on its own');
    assert.deepEqual(await timers(page), []);
    await openCard(page);
    s = await read(page);
    assert.deepEqual([s.error, s.retry, s.check, s.chips], ["Couldn't load what AI found on your website.", 'Try again', null, []]);
    await page.click(`${CARD} .error-block button`);
    await getsIn(page, 2);
    await shows(page, (c) => document.activeElement?.closest?.(`${c} .error-block`), 'the focus on the new Try again');
    s = await read(page);
    assert.deepEqual([s.error, s.focus], ["Couldn't load what AI found on your website.", 'retry']);
    // The backend answers again.
    const ok = (await mock.api('GET', `/web_offerings?place_id=${NED}`, { token }));
    assert.equal(ok.status, 500, 'the mock fails them all');
    await page.route(WEB_RE, () => ({ status: 200, body: [{ id: 1, place_id: NED, title: 'Spa and gym', argumentation: 'On the site.', url: 'https://the-ned.example/', created_at: '2026-11-10T11:37:45.847Z' }] }));
    await page.click(`${CARD} .error-block button`);
    await cardWith(page, '1');
    s = await read(page);
    assert.deepEqual([s.chips, s.focus, s.error], [['Spa and gym'], 'chip Spa and gym', null]);
    assert.equal(webGets(page).length, 3);
    assertNoJsErrors(page);
  });

  test('no website: "From your website · add your website" (readers ", add your website"), no GET for it; the panel\'s words and the link "Add your website" to the offers screen; owner\'s question 10: the same link under the name in the analytics header (13px, underlined), none for a business with a website (the globe there)', { skip: GATED, timeout: TEST_TIMEOUT }, async (t) => {
    const { page, extra } = await nedPage(fresh, t, { seed: (m, token) => seedPlace(m, token, 'Plain Cafe'), place: (x) => x.id });
    await cardWith(page, 'add your website');
    assert.deepEqual(webGets(page), [], 'nothing to read: no request');
    // In the 200px menu the long status goes to its own line whole; "From your website" is never split.
    const lines = await page.evaluate((c) => {
      const n = document.querySelector(`${c} .suggest-toggle-name`).getClientRects();
      const m = document.querySelector(`${c} .suggest-count`).getBoundingClientRect();
      return [n.length, m.top >= n[0].bottom - 1, document.querySelector(`${c} .suggest-count`).getClientRects().length];
    }, CARD);
    assert.deepEqual(lines, [1, true, 1], 'the name on one line, the status whole (one box) under it');
    // Seams of the merge: the wrapped status starts flush with the name (the 5px before its dot is the name's).
    assert.equal(await page.evaluate((c) => Math.round(document.querySelector(`${c} .suggest-count`).getBoundingClientRect().left - document.querySelector(`${c} .suggest-toggle-name`).getBoundingClientRect().left), CARD), 0, 'flush');
    await openCard(page);
    let s = await read(page);
    assert.deepEqual([s.said, s.tag, s.note, s.link, s.check, s.chips], [', add your website', 'Experimental', 'Add your website so AI check can read what you offer there.', ['Add your website', `/admin/hotels/${extra.id}/offers`], null, []]);
    const head = await page.evaluate(() => {
      const a = document.querySelector('.analytics-head a.head-add-site');
      const cs = a && getComputedStyle(a);
      return a ? { text: a.textContent, href: a.getAttribute('href'), look: [cs.fontSize, cs.lineHeight, cs.textDecorationLine], under: a.getBoundingClientRect().top > document.querySelector('.analytics-head .hotel-switch, .analytics-head .hotel-name').getBoundingClientRect().top, globe: !!document.querySelector('.analytics-head .site-mark') } : null;
    });
    assert.deepEqual(head, { text: 'Add your website', href: `/admin/hotels/${extra.id}/offers`, look: ['13px', '18px', 'underline'], under: true, globe: false });
    // The Ned (a website): the globe, no link; its own GET.
    await pickPlace(page, NED);
    await cardWith(page, '6');
    assert.deepEqual(await page.evaluate(() => [!!document.querySelector('.analytics-head a.head-add-site'), !!document.querySelector('.analytics-head .site-mark')]), [false, true]);
    assert.deepEqual(webGets(page), [`?place_id=${NED}`]);
    // Back: from memory; the header link leads to the offers screen.
    await pickPlace(page, extra.id);
    await cardWith(page, 'add your website');
    await page.click('.analytics-head a.head-add-site');
    await page.waitFor((p) => location.pathname === p, { message: 'the offers screen' }, `/admin/hotels/${extra.id}/offers`);
    await page.waitForText('Add your website');
    assert.deepEqual(webGets(page), [`?place_id=${NED}`]);
    assertNoJsErrors(page);
  });

  test('phone (375, touch): the folded menu "Insights · 3" holds the item in a 48px row; the panel opens downwards in the page with the "EXPERIMENTAL" line first (12px clear of the opened head\'s hairline, which is also the suggestions\' only top edge), its small text one step up (fix round C); 44px chips, Add and More; no sideways scroll. 768 wide (under 1024): a 44px row, the panel downwards', { skip: GATED, timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await nedPage(fresh, t, { viewport: PHONE });
    await cardWith(page, '6');
    await page.click('aside.side button.side-toggle');
    await page.waitFor(() => document.querySelector('aside.side .side-toggle').getAttribute('aria-expanded') === 'true', { message: 'the menu open' });
    let row = await page.evaluate((c) => Math.round(document.querySelector(c).getBoundingClientRect().height), TOGGLE);
    assert.equal(row, 48);
    // Seams of the merge: in the folded menu an opened head's hairline is the top edge of what it opens — the
    // suggestions' box drops its own hairline right under it (no 2px rule).
    await page.click(`${SUGGEST} button.suggest-toggle`);
    await page.waitFor((c) => document.querySelector(`${c} .suggest-scroll`)?.getClientRects().length > 0, { message: 'the suggestions open' }, SUGGEST);
    const edge = await page.evaluate((c) => {
      const head = document.querySelector(`${c} .suggest-card-head`), box = document.querySelector(`${c} .suggest-scroll`);
      return [getComputedStyle(head).borderBottomWidth, Math.round(box.getBoundingClientRect().top - head.getBoundingClientRect().bottom), getComputedStyle(box).borderTopWidth];
    }, SUGGEST);
    assert.deepEqual(edge, ['1px', 0, '0px'], 'one hairline between the head and the chips');
    await openCard(page);
    assert.equal(await page.evaluate((c) => document.querySelector(`${c} button.suggest-toggle`).getAttribute('aria-expanded'), SUGGEST), 'false', 'one panel at a time');
    // The "EXPERIMENTAL" line clear of the head's hairline (12px + its line box, as under the unfolded row's words), and
    // the panel's small text one step up on a phone (fix round C: 12/16 → 13/18, 13/18 → 14/20; the tag kept).
    const phoneLook = await page.evaluate((c) => {
      const sec = document.querySelector(c);
      const cs = (sel) => { const x = getComputedStyle(sec.querySelector(sel)); return `${x.fontSize}/${x.lineHeight}`; };
      return {
        gap: Math.round(sec.querySelector('.web-tag-line .web-tag').getBoundingClientRect().top - sec.querySelector('.suggest-card-head').getBoundingClientRect().bottom) >= 12,
        intro: cs('.web-intro'), count: cs('.web-count-line'), listed: cs('.web-listed'), tag: cs('.web-tag-line .web-tag'), check: cs('.web-check'),
      };
    }, CARD);
    assert.deepEqual(phoneLook, { gap: true, intro: '14px/20px', count: '14px/20px', listed: '13px/18px', tag: '10px/14px', check: '14px/20px' });
    let s = await read(page);
    assert.equal(s.tag, 'Experimental');
    const geo = () => page.evaluate((c) => {
      const sec = document.querySelector(c);
      const t = sec.querySelector('button.suggest-toggle').getBoundingClientRect();
      const b = sec.querySelector('.suggest-body');
      return {
        below: b.getBoundingClientRect().top >= t.bottom - 1, position: getComputedStyle(b).position,
        tagFirst: b.firstElementChild.classList.contains('web-tag-line'),
        chips: Math.min(...[...sec.querySelectorAll('button.web-chip')].map((x) => Math.round(x.getBoundingClientRect().height))),
        sideways: document.documentElement.scrollWidth > window.innerWidth,
      };
    }, CARD);
    let g = await geo();
    assert.deepEqual(g, { below: true, position: 'static', tagFirst: true, chips: 44, sideways: false });
    await chip(page, NED_CHIPS[0]);
    const sizes = await page.evaluate((c) => ['button.suggest-add', '.web-more'].map((x) => Math.round(document.querySelector(`${c} li.web-detail ${x}`).getBoundingClientRect().height)), CARD);
    assert.ok(sizes.every((h) => h >= 44), `Add and More are 44px (${sizes})`);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), false);
    // 768 wide, a mouse: under 1024 the menu is a band at the top, the item a 44px row, the panel downwards.
    await page.setViewport(768, 1024, false);
    await sleep(300);
    row = await page.evaluate((c) => Math.round(document.querySelector(c).getBoundingClientRect().height), TOGGLE);
    assert.equal(row, 44);
    g = await geo();
    assert.deepEqual([g.below, g.position, g.sideways], [true, 'static', false]);
    s = await read(page);
    assert.equal(s.open, true);
    assertNoJsErrors(page);
  });
});
