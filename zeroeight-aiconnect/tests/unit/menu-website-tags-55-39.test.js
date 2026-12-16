// Build 55-39 P4: the Insights menu, the website marker, the tag filter and own questions as the design spec accepted on
// 13 Nov 2026 draws them (docs/design-1.5.0/result.json, functions "menuIA", "website", "tags" and "own"; boards Main,
// Website, Tags, OwnQuestions and Phone; owner's questions 8, 9, 10, 13 and 15). The words against the spec's own
// lists, the pure helpers of texts.js (siteHost: the marker's host; markParts: an item's status as the menu draws and
// says it; tagCount: a chip's count; notOwnerRefusal: the backend's "you is not question owner"), and the source and
// style rules that carry the decisions (never a link, GET /tags never asked for; "From your website" and its "Add your
// website" in the header only behind the release gate WEB_OFFERINGS: e2e/web-offerings-55-39.test.js and
// unit/web-offerings-55-39.test.js). The screens: e2e/menu-site-55-39.test.js and e2e/tags-own-55-39.test.js (and the older files read
// through the new layout: e2e/insights-menu, question-tags, website, questions-own). FRONT_DIR points the checks at
// another copy.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const FRONT = process.env.FRONT_DIR
  ? pathToFileURL(path.resolve(process.env.FRONT_DIR) + path.sep)
  : new URL('../../ai-connect/', import.meta.url);
const { T, siteHost, markParts, tagCount, notOwnerRefusal, hasTag, WEB_OFFERINGS } = await import(new URL('texts.js', FRONT).href);
const css = fs.readFileSync(new URL('styles.css', FRONT), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const app = fs.readFileSync(new URL('app.js', FRONT), 'utf8');
const texts = fs.readFileSync(new URL('texts.js', FRONT), 'utf8');
const code = app.replace(/^\s*\/\/.*$/gm, '');
const SPEC = JSON.parse(fs.readFileSync(new URL('../../docs/design-1.5.0/result.json', import.meta.url), 'utf8')).spec;
const words = (fn) => SPEC.functions.find((f) => f.fn === fn).words;
// The body of the rule whose selector is exactly `sel` (comments out), searched from `from` (an @media head) on.
const ruleBody = (sel, from = '') => {
  const start = from ? css.indexOf(from) : 0;
  assert.ok(start >= 0, `${from} found`);
  const esc = sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?:^|[}\\n{])\\s*${esc}\\s*\\{([^{}]*)\\}`).exec(css.slice(start))?.[1] ?? null;
};
// The phone block of the menu (under 600px), found by its first rule.
const PHONE = '.side.is-many .side-title';
// Every string the page can show (the values of T, and what its functions give for a sample).
const call = (fn) => { try { return fn(5, 4, 3); } catch { return fn(['5', '4']); } }; // alsoWritten (L-2i) wants a list
const shown = Object.values(T).map((v) => (typeof v === 'function' ? String(call(v)) : String(v)));

test('words (owner\'s question 15, approved as listed): the spec\'s "menuIA" list — the group labels (capitals drawn by CSS), the items with their statuses, the phone row with its news, the screen-reader words', () => {
  const list = words('menuIA');
  const caps = (s) => s.toUpperCase();
  assert.ok(list.includes(caps(T.sideTitle)), 'INSIGHTS');
  assert.ok(list.includes(caps(T.sideBusiness)), 'YOUR BUSINESS');
  assert.ok(list.includes(caps(T.sideQuestion)), 'THIS QUESTION');
  assert.deepEqual([T.sideTitle, T.sideBusiness, T.sideQuestion], ['Insights', 'Your business', 'This question']);
  assert.ok(list.includes(`${T.suggestTitle} · 5`));
  assert.ok(list.includes(`${T.insightSummary}${T.summaryReadyMark}`));
  assert.ok(list.includes(T.insightWhy));
  assert.ok(list.includes(`${T.sideTitle} · 4 ▾ (phone)`), 'the folded row with its count (the triangle drawn by CSS)');
  assert.ok(list.includes(`${T.sideTitle} · ${T.sideNewsSummary} ▾ (phone)`), 'the folded row with the news');
  // ", 5 suggestions / , being written / , ready to read (screen readers)"
  assert.ok(list.includes(`, 5${T.suggestCountSay(5)} / ${T.summaryWritingSay} / ${T.readyToReadSay} (screen readers)`));
  assert.equal(T.suggestCountSay(1), ' suggestion');
  // "From your website · 4" belongs to web offerings (owner's questions 10-12): built behind the release gate
  // WEB_OFFERINGS (texts.js), its words only in its own keys (T.web*).
  assert.ok(list.includes(`${T.webTitle} · 4`));
  assert.equal(typeof WEB_OFFERINGS, 'boolean');
  assert.deepEqual(Object.entries(T).filter(([, v]) => /From your website/.test(typeof v === 'function' ? String(call(v)) : String(v))).map(([k]) => k),
    ['webTitle', 'webScrollLabel'], 'only the gated block\'s words');
});

test('words: the spec\'s "website" list — the form\'s placeholder and hint, the refusal, the offers screen\'s line and states, the marker text and what screen readers hear', () => {
  const list = words('website');
  // Owner's rule of 6 Dec 2026 (every example London): the placeholder and the refusal show a .co.uk address, not the spec's example.com.
  for (const w of [T.websitePlaceholder, T.websiteInvalid]) assert.match(w, /\.co\.uk$/, w);
  for (const w of [T.websiteOptional, T.websiteHint, T.websiteAdd, T.websiteSave, T.cancel, T.websiteSaving, T.websiteSaved, T.websiteCouldntSave]) {
    assert.ok(list.includes(w), w);
  }
  assert.ok(list.includes(`${T.websiteLine('https://petershamhotel.co.uk')} · ${T.websiteChange}`));
  assert.ok(list.includes(`${siteHost('https://petershamhotel.co.uk')} (marker text)`));
  assert.ok(list.includes(`${T.siteMarkSay}${siteHost('https://petershamhotel.co.uk')} (screen readers)`));
});

test('words: the spec\'s "tags" list (option A) — the label, "All · 4", the counts, the status line, the phone\'s " · Show all", " · not tagged “long”", "More tags (5)" / "Show fewer"; "Topics" (later) not built', () => {
  const list = words('tags');
  assert.ok(list.includes(`${T.tagFilter} (visible label, approved)`));
  assert.ok(list.includes(`${T.tagAll} · 4`), 'the dot between drawn by CSS');
  assert.ok(list.includes('short · 2') && list.includes('long · 2'));
  assert.ok(list.includes(T.tagShowing(2, 4)));
  assert.equal(T.tagShowing(1, 1), 'Showing 1 of 1 question');
  assert.ok(list.includes(` · ${T.tagShowAll} (phone only)`));
  assert.ok(list.includes(` · ${T.notTagged('long')}`));
  assert.ok(list.includes(T.tagMore(5)));
  assert.ok(list.includes(T.tagFewer));
  assert.ok(!shown.includes('Topics'), 'the later label is not built');
});

test('words: the spec\'s "own" list — the read-only note, the intro sentence, the mapped refusal and the built titles', () => {
  const list = words('own');
  for (const w of [T.qeReadOnly, T.qeOthers, T.qeNotOwner, T.editQuestions, T.qeAddTitle ?? 'Add a question', T.qeCouldntSave, T.qeCouldntDelete]) {
    assert.ok(list.includes(w), w);
  }
  assert.ok(!shown.some((v) => /not question owner/.test(v)), 'the raw refusal is never a word of the page');
});

test('siteHost (function "website"): the address minus the scheme, "www." and one trailing "/", cut with plain string steps (never URL.hostname: an .рф host stays readable); nothing for no website', () => {
  assert.equal(siteHost('https://petershamhotel.co.uk'), 'petershamhotel.co.uk');
  assert.equal(siteHost('https://www.petershamhotel.co.uk/'), 'petershamhotel.co.uk');
  assert.equal(siteHost('http://WWW.Example.com/'), 'Example.com', 'the case as sent, the scheme and "www." in any case');
  assert.equal(siteHost('  https://the-ned.example/  '), 'the-ned.example', 'trimmed first');
  assert.equal(siteHost('https://пример.рф/'), 'пример.рф');
  assert.equal(siteHost('https://xn--e1afmkfd.xn--p1ai'), 'xn--e1afmkfd.xn--p1ai', 'punycode as sent, not decoded');
  assert.equal(siteHost('https://example.com/menu/'), 'example.com/menu', 'a path stays (one trailing "/" goes)');
  assert.equal(siteHost('example.com'), 'example.com');
  for (const none of [null, undefined, '', '   ', 'https://', 'https://www.', 42, {}, ['https://a.com']]) {
    assert.equal(siteHost(none), '', `${JSON.stringify(none)}: no marker`);
  }
  const fn = texts.slice(texts.indexOf('export function siteHost('), texts.indexOf('\n}\n', texts.indexOf('export function siteHost(')));
  assert.doesNotMatch(fn, /new URL|hostname/, 'plain string steps only');
});

test('markParts (function "menuIA", the status grammar): the shown status after a dot readers skip, what they hear instead, only "ready" in 600; null for no mark', () => {
  assert.deepEqual(markParts(T.summaryWritingMark), { word: 'writing…', ready: false, say: ', being written' });
  assert.deepEqual(markParts(T.summaryReadyMark), { word: 'ready', ready: true, say: ', ready to read' });
  assert.deepEqual(markParts(T.summaryNotReadyMark), { word: 'not ready yet', ready: false, say: ', not ready yet' });
  assert.deepEqual(markParts(T.whyAskingMark), { word: 'asking…', ready: false, say: ', asking…' });
  assert.deepEqual(markParts(T.whyReadyMark), { word: 'ready', ready: true, say: ', ready to read' });
  for (const none of ['', null, undefined, 'ready', ' · ', 7]) assert.equal(markParts(none), null, JSON.stringify(none));
});

test('tagCount (function "tags"): how many of the questions carry the tag (by id, a question listing it twice counts once); anything odd counts nothing', () => {
  const qs = [
    { id: 1, tags: [{ id: 2, title: 'short' }] },
    { id: 2, tags: [{ id: 1, title: 'long' }, { id: 1, title: 'long' }] },
    { id: 3, tags: [{ id: 1, title: 'другой' }, { id: 2, title: 'short' }] },
    { id: 4, tags: [] },
    { id: 5 },
    null,
  ];
  assert.deepEqual([tagCount(qs, 1), tagCount(qs, 2), tagCount(qs, 3)], [2, 2, 0]);
  assert.equal(tagCount(qs, '1'), 0, 'an id that is not an integer');
  assert.equal(tagCount(null, 1), 0);
  assert.equal(tagCount(qs.slice(0, 4), 1), qs.slice(0, 4).filter((q) => hasTag(q, 1)).length);
});

test('notOwnerRefusal (function "own", backend 90): the 422\'s {"error"} or any string in its "errors" (a list or a hash of lists) saying "not question owner"; anything else is not', () => {
  assert.equal(notOwnerRefusal({ error: 'you is not question owner' }), true, 'the backend\'s words (mock assumption on the shape)');
  assert.equal(notOwnerRefusal({ errors: ['You are not the question owner'] }), true);
  assert.equal(notOwnerRefusal({ errors: { base: ['you is not question owner'] } }), true);
  assert.equal(notOwnerRefusal({ error: 'YOU IS NOT QUESTION OWNER.' }), true);
  for (const no of [null, undefined, 'you is not question owner', ['you is not question owner'], {}, { error: 'boom' },
    { errors: { text: ['has already been taken'] } }, { message: 'you is not question owner' }, { error: 'not the owner' }]) {
    assert.equal(notOwnerRefusal(no), false, JSON.stringify(no));
  }
});

test('app.js, the marker (owner\'s question 10): a 14px line globe (viewBox 16, circle r 6.25, meridian rx 2.75, the equator) hidden from readers, always with the host and "Website: " for readers; a span, never a link; in three places (start list, analytics header, offers screen); "Add your website" in the header only behind WEB_OFFERINGS', () => {
  assert.match(app, /svg\('svg', \{ class: 'globe', width: 14, height: 14, viewBox: '0 0 16 16', 'aria-hidden': 'true', focusable: 'false' \},\s*svg\('circle', \{ cx: 8, cy: 8, r: 6\.25 \}\),\s*svg\('ellipse', \{ cx: 8, cy: 8, rx: 2\.75, ry: 6\.25 \}\),\s*svg\('line', \{ x1: 1\.75, y1: 8, x2: 14\.25, y2: 8 \}\)\)/);
  const mark = app.slice(app.indexOf('const siteMark = ('), app.indexOf('};', app.indexOf('const siteMark = (')));
  assert.match(mark, /const host = siteHost\(place\?\.website_url\);/);
  assert.match(mark, /host \? h\('span', \{ class: `site-mark \$\{cls\}` \}, globe\(\),\s*h\('span', \{ class: 'site-host' \}, h\('span', \{ class: 'sr-only' \}, ', ', T\.siteMarkSay\), host\)\) : null/, 'fix round B of 55-39: a comma before "Website: " for readers');
  assert.doesNotMatch(mark, /h\('a'|href|target/, 'a status, never a link (decision 82)');
  assert.equal(code.match(/siteMark\(/g)?.length, 2, 'the start list and the analytics header (the offers screen draws the globe in its own line)');
  assert.match(code, /h\('span', \{ class: 'row-name' \}, h\('span', \{ class: 'row-title' \}, place\.title\), siteMark\(place, 'row-site'\)\)/);
  assert.match(code, /const placeMark = siteMark\(sel\.place, 'head-site'\);/);
  assert.match(code, /url \? h\('span', \{ class: 'site-url' \}, globe\(\), T\.websiteLine\(url\)\) : null/);
  // "Add your website": the offers screen as built; the header and the panel of "From your website" only behind the
  // release gate (owner's question 10: "only when From your website is released").
  assert.equal(code.match(/T\.websiteAdd\b/g)?.length, 3);
  assert.match(code, /const addSite = WEB_OFFERINGS && !placeMark \? navLink\(paths\.offers\(sel\.place\.id\), T\.websiteAdd, 'link head-add-site'\) : null;/);
  assert.match(code, /fill\(tagLine, note, navLink\(paths\.offers\(pid\), T\.websiteAdd, 'link web-add-site'\)\)/, 'the panel\'s (inside webBlock, built only behind the gate)');
  assert.doesNotMatch(code.replace(/^const webOfferingsPath[^\n]*$/m, ''), /['"`]\/web_offerings/, 'the route only through webOfferingsPath (texts.js)');
  // The form: the placeholder, and the hint after the error line, both named by the field.
  assert.match(code, /placeholder: T\.websitePlaceholder, 'aria-describedby': 'website-error website-hint',/);
  assert.match(code, /siteError,\s*h\('p', \{ id: 'website-hint', class: 'field-hint website-hint' \}, T\.websiteHint\),/);
});

test('styles.css, the marker: the globe a 1.25 line in currentColor, ink-3, never the accent; the host 13/18 ink-3; cut at 32ch in the header; on a phone under the name', () => {
  assert.match(ruleBody('.globe') ?? '', /fill:\s*none;\s*stroke:\s*currentColor;\s*stroke-width:\s*1\.25/);
  const mark = ruleBody('.site-mark') ?? '';
  assert.match(mark, /color:\s*var\(--ink-3\)/);
  assert.match(mark, /font:\s*400 13px\/18px var\(--sans\)/);
  assert.match(mark, /gap:\s*6px/);
  assert.doesNotMatch(css.match(/[^{}]*\.(?:globe|site-mark|site-host|site-url)[^{}]*\{[^}]*\}/g).join('\n'), /accent/, 'never the accent');
  assert.match(ruleBody('.head-site .site-host') ?? '', /max-width:\s*32ch;\s*overflow:\s*hidden;\s*text-overflow:\s*ellipsis;\s*white-space:\s*nowrap/);
  assert.match(ruleBody('.site-url .globe') ?? '', /color:\s*var\(--ink-3\)/);
  assert.match(ruleBody('.row-name', '@media (max-width: 599px) {\n  .row-name') ?? '', /flex-direction:\s*column/);
  assert.match(ruleBody('.field-hint.website-hint') ?? '', /font:\s*13px\/18px var\(--sans\)/);
});

test('app.js, the menu (owner\'s questions 8 and 9): two groups — "Your business" with the card (its head an h4), "This question" with the chosen question\'s caption then the reading items; the phone row a disclosure counting the shown items, folding from 3, carrying the summary\'s news', () => {
  // "From your website" (behind WEB_OFFERINGS: with it false the slot is null, nothing drawn) right after the card.
  // Build 55-41 (judgement call 55-41): "This offer" between the two (the offer's caption, then its two reading items).
  // Build 55-41, step 3: under the question's caption a geo question's "Asked from …" (sideGeo; empty otherwise).
  assert.match(code, /h\('div', \{ class: 'side-group side-group-business' \}, h\('h3', \{ class: 'side-group-title' \}, T\.sideBusiness\), businessSlots\),\s*h\('div', \{ class: 'side-group side-group-offer' \}, h\('h3', \{ class: 'side-group-title' \}, T\.sideOffer\), offerCaption, offerList\),\s*h\('div', \{ class: 'side-group side-group-question' \}, h\('h3', \{ class: 'side-group-title' \}, T\.sideQuestion\), sideCaption, sideGeo, readerList\)\)/);
  // Build 55-49: the facts first (FACTS_PLACE 'workspace'), or third as on 29 Nov ('panel').
  assert.match(code, /const businessSlots = FACTS_PLACE === 'workspace' \? \[factsSlot, suggestSlot, webSlot\] : \[suggestSlot, webSlot, factsSlot\];/);
  assert.match(code, /const webSlot = WEB_OFFERINGS \? h\('div', \{ class: 'web-card-slot' \}\) : null;/);
  assert.match(code, /const head = card \? h\('h4', \{ id: headId, class: 'suggest-card-head' \}, toggle\)/);
  assert.match(code, /type: 'button', class: 'side-toggle', 'aria-expanded': 'false', 'aria-controls': 'side-body',/);
  const sync = app.slice(app.indexOf('const syncSide = () => {'), app.indexOf('\n  };', app.indexOf('const syncSide = () => {')));
  assert.match(sync, /const n = \(suggestSlot\.querySelector\('\.suggest-card'\) \? 1 : 0\) \+ \(webSlot\?\.querySelector\('\.web-card'\) \? 1 : 0\)\s*\+ \(factsSlot\?\.querySelector\('\.facts-card'\) \? 1 : 0\) \+ readerRows\.filter\(\(r\) => !r\.row\.hidden\)\.length;/);
  assert.match(sync, /const many = n >= 3;/);
  assert.match(sync, /sumRow\.block\.mark\(\) === T\.summaryReadyMark/);
  assert.match(sync, /T\.sideNewsSummarySay/);
  // The caption follows the chosen question with its lang; the order of the items is decision 77's (summary, then why).
  assert.match(code, /const caption = text\(sel\.question\?\.text\);/);
  assert.match(code, /const lang = langOf\(caption\);/);
  assert.ok(code.indexOf("{ key: 'summary', title: T.insightSummary") < code.indexOf("{ key: 'why', title: T.insightWhy"));
  // A chat is never a menu item; nothing is fetched to draw the menu.
  assert.doesNotMatch(sync, /\bapi\(/);
  assert.doesNotMatch(code, /data-insight': 'chat'|key: 'chat'/);
});

test('styles.css, the menu: group labels 12/16 capitals (fix round C of 55-39; was 11/16) 0.06em ink-3, each only while its group has an item; the caption Georgia italic 13/18 ink-3 in two lines at most, quoted by CSS; the phone row 48px 600 15/22 under 600px only, its body hidden while closed; the status grammar ("ready" alone in 600, the widest status reserved)', () => {
  assert.match(ruleBody('.side-group-title') ?? '', /font:\s*600 12px\/16px var\(--sans\);\s*letter-spacing:\s*0\.06em;\s*text-transform:\s*uppercase;\s*color:\s*var\(--ink-3\)/);
  assert.match(ruleBody('.side-group-business:not(:has(.suggest-card, .web-card, .facts-card))') ?? '', /display:\s*none/);
  assert.match(ruleBody('.side-group-question:not(:has(.side-reader:not([hidden])))') ?? '', /display:\s*none/);
  const cap = ruleBody('.side-caption') ?? '';
  assert.match(cap, /-webkit-line-clamp:\s*2/);
  assert.match(cap, /color:\s*var\(--ink-3\);\s*font:\s*italic 400 13px\/18px var\(--serif\)/);
  assert.match(ruleBody('.side-caption::before') ?? '', /content:\s*'\\201C'/);
  assert.match(ruleBody('.side-toggle') ?? '', /display:\s*none/, 'never drawn above a phone');
  const row = ruleBody('.side.is-many .side-toggle', PHONE) ?? '';
  assert.match(row, /min-height:\s*48px/);
  assert.match(row, /font:\s*600 15px\/22px var\(--sans\)/);
  assert.match(ruleBody('.side.is-many:not(.is-expanded) .side-body', PHONE) ?? '', /display:\s*none/);
  assert.match(ruleBody('.side.is-many .suggest-toggle, .side.is-many .side-item', PHONE) ?? '', /min-height:\s*48px/);
  assert.match(ruleBody('.side-item-word.is-ready') ?? '', /color:\s*var\(--ink\);\s*font-weight:\s*600/);
  assert.match(ruleBody('.side-item-mark::after') ?? '', /content:\s*attr\(data-reserve\)[^}]*visibility:\s*hidden/);
});

test('app.js and styles.css, the tag filter (owner\'s question 13, option A): a polite status line "Showing k of n questions" while a tag is pressed; " · Show all" (phone only) back to All with the focus on All; "More tags (n)" past 8 tags; the counts ink-3 with tabular figures; the status 12/16 ink-2; no comment line (backend 99)', () => {
  assert.match(code, /h\('p', \{ class: 'q-tags-status', role: 'status' \}\)/);
  assert.match(code, /const words = anyFilter\(\) \? T\.tagShowing\(all\.filter\(\(q\) => passesQuestionFilters\(q, filtersNow\(\)\)\)\.length, all\.length\) : '';/);
  // 55-52: " · Show all" clears every filter (tag, language, time of day), then the focus goes to All.
  assert.match(code, /clearFilters\(\);\s*questionsCol\.querySelector\('\.q-tag-all'\)\?\.focus\(\{ preventScroll: true \}\);/);
  assert.match(code, /const TAGS_SHOWN = 7;/);
  assert.match(code, /tags\.length > TAGS_SHOWN \+ 1 \? h\('button', \{\s*type: 'button', class: 'link q-tags-more', 'aria-expanded': 'false',/);
  assert.match(code, /more\.textContent = tagsOpen \? T\.tagFewer : T\.tagMore\(hiddenN\);/);
  // Fix round A of 55-39 (the spec's tags function, accepted on 13 Nov 2026; was: "a tag's comments are not shown"): the
  // pressed tag's comment under the status line, text only, its lang, outside the live region; hidden without one.
  assert.doesNotMatch(code, /\.comments\b/, 'app.js reads no comments itself: questionTags gives `comment`');
  assert.match(code, /h\('p', \{ class: 'q-tags-comment', hidden: true \}\)\);\s*syncTags\(box\);/);
  assert.match(code, /const comment = tagFilter \? questionTags\(all\)\.find\(\(t\) => t\.id === tagFilter\.tag\)\?\.comment \?\? '' : '';\s*if \(note\.textContent !== comment\) note\.textContent = comment;/);
  assert.match(code, /note\.hidden = !comment;/);
  assert.match(ruleBody('.q-tags-comment') ?? '', /color:\s*var\(--ink-2\);\s*font:\s*12px\/16px var\(--sans\)/);
  assert.match(ruleBody('.q-tag-n') ?? '', /color:\s*var\(--ink-3\);[^}]*font-variant-numeric:\s*tabular-nums/);
  assert.match(ruleBody('.q-tags-state') ?? '', /color:\s*var\(--ink-2\);\s*font:\s*12px\/16px var\(--sans\)/);
  assert.match(ruleBody('.q-tags-dot, .q-tags-showall') ?? '', /display:\s*none/, '" · Show all" hidden above a phone');
  assert.match(ruleBody('.q-tags-state.is-filtered .q-tags-showall', '@media (max-width: 599px) {\n  .q-tags-state') ?? '', /min-height:\s*var\(--tap\)/);
});

test('app.js and styles.css, own questions (function "own"): one sentence after the intro while a read-only row is listed; the refusal mapped, the raw words never shown; the note 12/16 ink-3 and the text still in ink', () => {
  assert.match(code, /if \(notOwnerRefusal\(err\?\.body\)\) return T\.qeNotOwner;/);
  // Fix round A of 55-39 (backend 90 names no status, "не 2xx и не 403"): the refusal is known by its text on any
  // non-2xx that reaches here, and it is a refusal (the page's words, no Try again) whatever the status.
  assert.match(code, /const notOwner = !!failure && failure\.status !== 0 && notOwnerRefusal\(failure\.body\);/);
  assert.match(code, /const refused = failure\.status === 422 \|\| notOwner;/);
  assert.match(code, /h\('p', \{ class: 'sheet-note qe-intro' \}, T\.qeIntro\(text\(offering\.title\)\)\),\s*othersLine, waitLine, listBox, addForm, statusLine\);/);
  assert.match(code, /T\.qeOthers/);
  assert.match(ruleBody('.qe-readonly-note') ?? '', /color:\s*var\(--ink-3\);\s*font:\s*12px\/16px var\(--sans\)/);
  assert.match(ruleBody('.qe-others') ?? '', /font:\s*14px\/20px var\(--sans\)/);
});
