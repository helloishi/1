// "From your website" (GET /web_offerings?place_id=, contract 1.6.0; c:292, c:1078-1170 of 2.0.0; README decision 83, the
// owner's decision 12 of 13 Nov 2026; the design spec accepted that day, function "webOfferings", owner's questions
// 11-13 and 15). The words against the spec's own list, the pure helpers of texts.js (webOfferingsPath: the path;
// webOfferingsFor: hide and count by title, one per title, the flags ignored; webCountPieces: the count line;
// webListedLine: "Listed on"; webSourceShown: the source rule; siteHost: the intro's host), the release gate (one
// constant, read only where the block is built), the request and timer rules of webBlock, and the styles the board
// measures. The screen: e2e/web-offerings-55-39.test.js (its first test pins the page with the gate false).
// FRONT_DIR points the checks at another copy.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const FRONT = process.env.FRONT_DIR
  ? pathToFileURL(path.resolve(process.env.FRONT_DIR) + path.sep)
  : new URL('../../ai-connect/', import.meta.url);
const {
  T, WEB_OFFERINGS, webOfferingsPath, webOfferingsFor, webCountPieces, webListedLine, webSourceShown, siteHost, titleKey, dayOf,
} = await import(new URL('texts.js', FRONT).href);
const app = fs.readFileSync(new URL('app.js', FRONT), 'utf8');
const texts = fs.readFileSync(new URL('texts.js', FRONT), 'utf8');
const css = fs.readFileSync(new URL('styles.css', FRONT), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const code = app.replace(/^\s*\/\/.*$/gm, '');
const SPEC = JSON.parse(fs.readFileSync(new URL('../../docs/design-1.5.0/result.json', import.meta.url), 'utf8')).spec;
const FN = SPEC.functions.find((f) => f.fn === 'webOfferings');
// The contract's sample (c:1078 the label, c:1079-1170 the rows, contract 2.0.0), read from the text by line number.
const C = fs.readFileSync(new URL('../../ai-connect/ai-connect-api-v2-contract-2.0.0-202612111640.txt', import.meta.url), 'utf8').split('\n');
const SAMPLE = JSON.parse(C.slice(1079 - 1, 1170).join('\n'));
const ruleBody = (sel, from = '') => {
  const start = from ? css.indexOf(from) : 0;
  assert.ok(start >= 0, `${from} found`);
  const esc = sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?:^|[}\\n{])\\s*${esc}\\s*\\{([^{}]*)\\}`).exec(css.slice(start))?.[1] ?? null;
};
const WIDE = '@media (min-width: 1024px) {\n  :root { --side-w';
const block = app.slice(app.indexOf('function webBlock('), app.indexOf('\n}\n', app.indexOf('function webBlock(')));

test('the release gate: one constant, WEB_OFFERINGS, a boolean on one line of texts.js (flipping it is a one-line change); app.js reads it only to build the block, its slot and the header link', () => {
  assert.equal(typeof WEB_OFFERINGS, 'boolean');
  assert.equal(texts.match(/^export const WEB_OFFERINGS = (?:true|false);$/gm)?.length, 1, 'one line');
  assert.equal(texts.match(/\bWEB_OFFERINGS\b/g).length, 2, 'declared once (and named in its comment)');
  const reads = code.match(/\bWEB_OFFERINGS\b[^\n]*/g);
  const starts = ['WEB_OFFERINGS, webOfferingsPath, ', "WEB_OFFERINGS ? h('div', { class: 'web-card-slot' })", 'WEB_OFFERINGS ? webBlock({',
    'WEB_OFFERINGS && !placeMark ? navLink(paths.offers(sel.place.id), T.websiteAdd'];
  assert.equal(reads.length, starts.length, reads.join('\n'));
  reads.forEach((l, i) => assert.ok(l.startsWith(starts[i]), l)); // the import, the slot, the block, the header link
  // Nothing else switches it: no address, storage or query read decides it.
  assert.doesNotMatch(code, /WEB_OFFERINGS\s*=|location[^\n]*web|searchParams[^\n]*web/i);
  // The block is built only there; everything that asks, waits or draws for it lives in webBlock.
  assert.equal(code.match(/\bwebBlock\(/g).length, 2, 'its definition and the one call behind the gate');
  assert.equal(code.match(/webOfferingsPath\(/g).length, 1);
  assert.ok(block.includes("api('GET', webOfferingsPath(pid))"));
  assert.ok(app.indexOf("api('GET', webOfferingsPath(pid))") > app.indexOf('function webBlock(') && app.indexOf("api('GET', webOfferingsPath(pid))") < app.indexOf('function webBlock(') + block.length);
  // The calls into it are optional (null with the gate false).
  assert.equal(code.match(/webCard\?\.draw\(\)/g).length, 3, 'show(), drawOfferings, reloadOfferings');
  assert.match(code, /if \(webCard\) \{\s*panels\.add\('web', \(\) => webCard\.close\(\)\);\s*ctx\.onCleanup\(\(\) => webCard\.stop\(\)\);\s*\}/);
});

test('words (owner\'s question 15: "From your website (all, gated)"): every word of the spec\'s list is built from texts.js; the boards\' screen-reader words', () => {
  const list = FN.words;
  const host = siteHost('https://petershamhotel.co.uk');
  const built = [
    `${T.webTitle} · 4`,
    `${T.webTitle} · ${T.webMarkNoSite}`,
    `${T.webTitle} · ${T.webMarkNothing}`,
    `${T.webTitle} · ${T.webMarkFailed}`,
    `${T.webTitle} · ${T.webMarkAllAdded}`,
    T.webExperimental.toUpperCase(), // capitals by CSS
    T.webIntro(host),
    webCountPieces(6, 2).join(' · '),
    T.webListed('10 Nov 2026'),
    `${T.webSource('<url as sent>')} (only when it is not your website)`,
    T.webMore, T.webLess, T.suggestAdd, T.suggestAdding,
    T.suggestAddedNote('Rooms with Thames views').replace(' ', ' '),
    T.webNoSite, T.webNothing, T.webCheckAgain, T.webAllAdded, T.webCouldntLoad, T.tryAgain,
    `${T.webNewSay(2)} (screen readers)`,
  ];
  assert.deepEqual(built, list, 'the list, in its order');
  assert.equal(T.websiteAdd, 'Add your website', 'the link (function "website")');
  assert.equal(T.suggestCouldntAdd('Rooms with Thames views'), 'Couldn\'t add “Rooms with Thames views”.', 'the state "Add failed"');
  assert.equal(T.webMarkFailed, T.suggestCountFailed, 'the card\'s "couldn\'t load"');
  // Boards Main and WebOfferings: readers hear ", 4 to review"; the chips' box is named "From your website, to review".
  for (const board of ['Main', 'WebOfferings']) {
    const html = fs.readFileSync(new URL(`../../docs/design-1.5.0/project/${board}.dc.html`, import.meta.url), 'utf8');
    assert.ok(html.includes(`, 4${T.webReviewSay}</span>`), `${board}: ", 4 to review"`);
  }
  assert.ok(fs.readFileSync(new URL('../../docs/design-1.5.0/project/WebOfferings.dc.html', import.meta.url), 'utf8').includes(`aria-label="${T.webScrollLabel}"`));
});

test('webOfferingsPath: GET /web_offerings?place_id=<id>, as c:1078 shows it', () => {
  assert.equal(webOfferingsPath(4), '/web_offerings?place_id=4');
  assert.equal(`/api/v2${webOfferingsPath(4)}`, C[1078 - 1]);
});

test('webOfferingsFor on the contract sample (c:1079-1170): all six rows of place 4 found, the one whose title is an offer counted as already there by title (any case, trimmed), the flags ignored (row 1 says already_included_offering: true but counts only by title), newest first, lang from langOf, the url kept', () => {
  assert.equal(SAMPLE.length, 6);
  const none = webOfferingsFor(SAMPLE, { id: 4 });
  assert.deepEqual([none.found, none.already, none.rows.length], [6, 0, 6], 'no offers: every row to review, whatever already_included_offering says');
  assert.deepEqual(none.rows.map((r) => r.id), [6, 5, 4, 3, 2, 1], 'newest first (created_at)');
  assert.equal(none.newest, '2026-11-10T11:37:45.911Z');
  assert.deepEqual(Object.keys(none.rows[0]), ['id', 'key', 'title', 'argumentation', 'lang', 'titleLang', 'url']);
  assert.deepEqual([none.rows[5].title, none.rows[5].lang, none.rows[5].titleLang, none.rows[5].url], ['Вид на море', 'ru', 'ru', 'https://grandhotelrodina.ru/']);
  const out = webOfferingsFor(SAMPLE, { id: 4 }, ['  вид на МОРЕ ', 'Pool']);
  assert.deepEqual([out.found, out.already, out.rows.length], [6, 1, 5]);
  assert.ok(!out.rows.some((r) => r.title === 'Вид на море'));
  assert.deepEqual(webCountPieces(out.found, out.already), ['Found 6', '1 already in What you offer', '5 to review']);
  // Another place's business, or an id that is not an integer: nothing.
  assert.deepEqual(webOfferingsFor(SAMPLE, { id: 5 }), { found: 0, already: 0, rows: [], newest: null });
  assert.deepEqual(webOfferingsFor(SAMPLE, { id: '4' }), { found: 0, already: 0, rows: [], newest: null });
  for (const d of [null, undefined, {}, 'x', 7]) assert.deepEqual(webOfferingsFor(d, { id: 4 }), { found: 0, already: 0, rows: [], newest: null }, String(d));
});

test('webOfferingsFor on rows as the schema allows them (web_offerings c:205-217): a null or blank title skipped; one per title (titleKey), the newest kept; the flags never read; argumentation null → \'\'; a blank url → null; a date that does not parse is the oldest', () => {
  const W = (id, title, extra = {}) => ({ id, place_id: 12, title, argumentation: `About ${title}`, url: 'https://the-ned.example/', created_at: `2026-11-1${id % 10}T10:00:00Z`, already_included_offering: true, already_included_suggestion: true, already_included_web: true, ...extra });
  const rows = [
    W(1, 'Rooftop pool', { url: 'https://the-ned.example/rooftop' }),
    W(2, 'rooftop  POOL ', { url: '  ' }), // the same title, newer
    W(3, null),
    W(4, '   '),
    W(5, 'Late checkout', { argumentation: null }),
    W(6, 'Afternoon tea', { created_at: 'yesterday' }),
    W(7, 'Dog-friendly'),
    { ...W(8, 'Elsewhere'), place_id: 13 },
    { ...W(9, 'String place'), place_id: '12' },
    { ...W(1.5, 'Not an id') },
  ];
  const out = webOfferingsFor(rows, { id: 12 }, ['Dog-friendly']);
  assert.deepEqual([out.found, out.already], [4, 1]);
  assert.deepEqual(out.rows.map((r) => [r.id, r.title, r.argumentation, r.url]), [
    [5, 'Late checkout', '', 'https://the-ned.example/'],
    [2, 'rooftop  POOL', 'About rooftop  POOL ', null],
    [6, 'Afternoon tea', 'About Afternoon tea', 'https://the-ned.example/'],
  ]);
  assert.equal(out.newest, '2026-11-17T10:00:00Z', 'the newest of the titles found (Dog-friendly\'s, an offer, counts)');
  assert.equal(out.rows[1].key, titleKey('Rooftop pool'), 'the key of the shared Add map');
  // The flags change nothing.
  const flipped = rows.map((r) => ({ ...r, already_included_offering: false, already_included_suggestion: null, already_included_web: false }));
  assert.deepEqual(webOfferingsFor(flipped, { id: 12 }, ['Dog-friendly']), out);
});

test('webListedLine: "Listed on <day>" with its year, the page\'s day (dayOf, the viewer\'s zone); nothing for what is not a date', () => {
  const iso = '2026-11-10T11:37:45.911Z';
  assert.equal(webListedLine(iso), `Listed on ${dayOf(new Date(iso), true)}`);
  assert.match(webListedLine('2026-11-10T12:00:00Z'), /^Listed on 10 Nov 2026$/);
  for (const x of [null, undefined, '', 'yesterday', 5, {}]) assert.equal(webListedLine(x), '', String(x));
});

test('webSourceShown, the spec\'s source rule: "Source:" only when the url is not the business\'s website, compared ignoring the scheme\'s case, "www." and one trailing "/"; no url, no line; no website, any url shows', () => {
  const site = 'https://petershamhotel.co.uk';
  for (const same of ['https://petershamhotel.co.uk/', 'HTTPS://petershamhotel.co.uk', 'https://www.petershamhotel.co.uk/', 'Https://WWW.petershamhotel.co.uk', '  https://petershamhotel.co.uk/  ']) {
    assert.equal(webSourceShown(same, site), false, same);
  }
  assert.equal(webSourceShown('https://petershamhotel.co.uk', 'https://www.petershamhotel.co.uk/'), false, 'the website with "www."');
  for (const other of ['https://petershamhotel.co.uk/rooms', 'http://petershamhotel.co.uk/', 'https://booking.example/petersham', 'petershamhotel.co.uk', 'https://petershamhotel.co.uk//']) {
    assert.equal(webSourceShown(other, site), true, other);
  }
  for (const no of [null, undefined, '', '   ', 7]) assert.equal(webSourceShown(no, site), false, String(no));
  for (const noSite of [null, '', '  ', undefined]) assert.equal(webSourceShown('https://petershamhotel.co.uk/', noSite), true, String(noSite));
  // The contract sample: every url is the site's root, so no line shows (the spec's note).
  assert.ok(SAMPLE.every((r) => !webSourceShown(r.url, 'https://grandhotelrodina.ru')));
  // Plain string steps (regex literals), never URL parsing: the url is shown, not opened.
  const fn = texts.slice(texts.indexOf('const siteKey ='), texts.indexOf('// ТЗ v5 C.2'));
  assert.doesNotMatch(fn, /new URL|URL\.|fetch|api\(/);
});

test('the intro\'s host (function "website": siteHost, plain string steps): "What AI found on petershamhotel.co.uk. Add the ones that are true."', () => {
  assert.equal(T.webIntro(siteHost('https://www.petershamhotel.co.uk/')), 'What AI found on petershamhotel.co.uk. Add the ones that are true.');
  assert.equal(T.webIntro(siteHost('https://the-ned.example/')), 'What AI found on the-ned.example. Add the ones that are true.');
  assert.equal(siteHost(null), '', 'no website: the block draws "add your website" instead');
});

test('webBlock: one GET per business with the page (none without a website), one per press of Check again / Try again, the 5-minute checks as a setTimeout chain (5 and 60 minutes, slots from the first empty reply, the business on screen only, never two at once), stopped by stop(); no setInterval, no hover or focus listener; text-only; Add through the card\'s Add map and its follow-up', () => {
  assert.match(code, /const WEB_EVERY_MS = 5 \* 60 \* 1000;/);
  assert.match(code, /const WEB_LIMIT_MS = 60 \* 60 \* 1000;/);
  assert.doesNotMatch(block, /setInterval|addEventListener\('(?:focus|focusin|mouseover|mouseenter|pointer\w*|visibilitychange)'|onfocus|onmouse|onpointer|innerHTML|localStorage|sessionStorage/);
  assert.equal(block.match(/setTimeout\(/g).length, 1, 'one timer');
  assert.match(block, /if \(start == null \|\| timerFor === pid \|\| busy\.has\(pid\) \|\| !emptyFor\(pid\)\) return;/, 'only while the list is empty, one at a time, never during a GET');
  assert.match(block, /const n = Math\.floor\(\(Date\.now\(\) - start\) \/ WEB_EVERY_MS\) \+ 1;\s*const at = start \+ n \* WEB_EVERY_MS;\s*if \(at - start > WEB_LIMIT_MS\) return;/);
  assert.match(block, /if \(alive\(\) && place\(\)\?\.id === pid && emptyFor\(pid\)\) load\(pid, 'auto'\);/);
  assert.match(block, /const stop = \(\) => \{ stopTimer\(\); adds\.views\.delete\(paint\); \};/);
  // Review round 2: a business's first GET on its way, the body is the card's loading line (role=status), never empty;
  // its word is the page's approved "Loading…" (the spec's list has none of its own).
  assert.equal(T.webLoading, T.cellLoading);
  assert.equal(T.webLoading, T.compareLoading);
  assert.match(block, /const loadingLine = h\('p', \{ class: 'skeleton loading-line', role: 'status' \}, T\.webLoading\);/);
  assert.match(block, /sig = `loading \$\{pid\}`;\s*els\.clear\(\);\s*openKey = null;\s*showMark\(''\);\s*fill\(tagLine, loadingLine\);/);
  assert.match(ruleBody('.web-card .loading-line.skeleton') ?? '', /margin:\s*0/, 'at the top of the body, as the note');
  assert.match(block, /if \(!host\) \{/, 'no website: no request');
  assert.ok(block.indexOf('if (!host) {') < block.indexOf("return load(pid, 'page')"));
  assert.equal(block.match(/\bapi\(/g).length, 2, 'the GET and the POST');
  assert.match(block, /api\('POST', '\/offerings', \{ offering: \{ title, place_id: pid \} \}\)/);
  assert.match(block, /onAdded\(created, saved, say, pid\)/);
  // The url and the argumentation are shown as text, never as a link or a request.
  assert.match(block, /h\('p', \{ class: 'web-source' \}, T\.webSource\(s\.url\)\)/);
  assert.doesNotMatch(block, /href: s\.url|h\('a', [^)]*s\.url|api\([^)]*s\.url/);
  // The analytics page: the shared Add map and the menu's status line.
  assert.match(code, /slot: webSlot, place: \(\) => sel\.place, adds: suggestAdds, alive: \(\) => ctx\.alive\(\),/);
  // News are events: "New from your website: 2." is said once as it comes, even while the summary's "· ready" stays; the
  // summary's words only when it turns ready.
  assert.match(code, /sideSay\.textContent = '';\s*lineSay = T\.webNewSay\(n\);/);
  assert.match(code, /if \(ready !== wasReady\) \{\s*wasReady = ready;\s*if \(ready\) lineSay = ready;/);
  assert.doesNotMatch(code, /if \(ready\) webSay = '';/);
});

test('styles.css, the board WebOfferings: the tag 10/14 capitals 0.06em ink-3 in a hairline-strong box; the intro 13/18 ink-2; the count line tabular; "Listed on" 12/16 ink-3; the detail on the tint with 16px padding; the quote Georgia italic 14/21 ink-2 on a 2px rule clamped to 3 lines; Add in ink; Check again 44px; the header link 13/18; the panel beside the menu from 1024px; never the accent', () => {
  assert.match(ruleBody('.web-tag') ?? '', /border:\s*1px solid var\(--hairline-strong\);\s*border-radius:\s*var\(--radius\);\s*color:\s*var\(--ink-3\);\s*font:\s*600 10px\/14px var\(--sans\);\s*letter-spacing:\s*0\.06em;\s*text-transform:\s*uppercase/);
  assert.match(ruleBody('.web-intro') ?? '', /color:\s*var\(--ink-2\);\s*font:\s*13px\/18px var\(--sans\)/);
  assert.match(ruleBody('.web-count-line') ?? '', /font-variant-numeric:\s*tabular-nums/);
  assert.match(ruleBody('.web-listed') ?? '', /color:\s*var\(--ink-3\);\s*font:\s*12px\/16px var\(--sans\)/);
  assert.match(ruleBody('.web-detail') ?? '', /padding:\s*16px;[^}]*background:\s*var\(--tint\)/);
  const quote = ruleBody('.web-card .web-quote') ?? '';
  assert.match(quote, /-webkit-line-clamp:\s*3/);
  assert.match(quote, /border-left:\s*2px solid var\(--hairline-strong\);\s*color:\s*var\(--ink-2\);\s*font:\s*italic 14px\/21px var\(--serif\)/);
  assert.match(ruleBody('.web-detail .suggest-add') ?? '', /border-color:\s*var\(--ink\)/);
  assert.match(ruleBody('.web-detail .suggest-add[aria-disabled="true"], .web-detail .suggest-add[aria-disabled="true"]:hover') ?? '', /color:\s*var\(--ink-2\)/, 'on the tint, ink-2');
  assert.match(ruleBody('.web-check, .web-add-site') ?? '', /min-height:\s*44px/);
  assert.match(ruleBody('.head-add-site') ?? '', /font:\s*13px\/18px var\(--sans\)/);
  assert.match(ruleBody('.side .web-card.is-open .suggest-body', WIDE) ?? '', /position:\s*fixed;\s*top:\s*56px;\s*bottom:\s*0;\s*left:\s*var\(--side-w\);[^}]*width:\s*var\(--panel-w\)/);
  assert.match(ruleBody('.web-tag-line', WIDE) ?? '', /display:\s*none/, 'the tag in the panel\'s head from 1024px');
  assert.doesNotMatch(css.match(/[^{}]*\.(?:web-|head-add-site)[^{}]*\{[^}]*\}/g).join('\n'), /accent/);
});

// Seams of the 55-39 merge (the block was built in a copy, then merged with fix round C): checked in Chrome at 1440,
// 1024, 768 and 390 on the mock; the screen: e2e/web-offerings-55-39.test.js (phone test).
test('seams of the merge: on a phone the panel\'s small text follows fix round C\'s step-up (12/16 → 13/18, 13/18 → 14/20, the tag, More and Check again kept); in the folded phone menu an opened head\'s hairline is the top edge (no second hairline over the suggestions\' box, 12px under it for what opens); a status in words wraps flush with the name, one box', () => {
  const at = css.indexOf('.chat-kicker-note, .reading-chart, .why-footer');
  const phone = css.slice(css.lastIndexOf('@media (max-width: 599px)', at), css.indexOf('\n}\n', at));
  assert.match(phone, /\.web-listed, \.web-source \{ font-size: 13px; line-height: 18px; \}/);
  assert.match(phone, /\.web-intro, \.web-count-line, \.web-note, \.web-card \.suggest-status, \.web-card \.loading-line\.skeleton \{ font-size: 14px; line-height: 20px; \}/);
  assert.doesNotMatch(phone, /\.web-tag\b|\.web-more|\.web-check/, 'the caps tag, More and Check again keep their sizes');
  for (const sel of ['.web-listed {', '.web-source {', '.web-intro {', '.web-count-line {', '.web-note {']) assert.ok(css.indexOf(sel) < css.indexOf(phone), `${sel} before the step-up`);
  const fold = css.slice(css.indexOf('.side.is-many .suggest-card-head {'), css.indexOf('\n}\n', css.indexOf('.side.is-many .suggest-card-head {')));
  assert.match(fold, /\.side\.is-many \.suggest-card \.suggest-status:empty \+ \.suggest-scroll \{ border-top: 0; \}/);
  assert.match(fold, /\.side\.is-many \.suggest-card \.suggest-body > :is\(\.loading-line, \.error-block, \.suggest-status:not\(:empty\)\):first-child \{ margin-top: 12px; \}/);
  assert.match(fold, /\.side\.is-many \.web-card \.suggest-body \{ padding-top: 12px; \}/);
  assert.match(ruleBody('.web-toggle .suggest-toggle-name') ?? '', /margin-right:\s*5px/);
  assert.match(ruleBody('.web-toggle .suggest-count::before') ?? '', /margin-left:\s*0/);
  assert.match(ruleBody('.web-toggle .suggest-count:not([hidden])') ?? '', /display:\s*inline-block/);
  assert.match(block, /h\('span', \{ class: 'suggest-toggle-name' \}, T\.webTitle\), h\('wbr'\), count\)/, 'the break before the status');
});
