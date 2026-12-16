// The entry copies exist only so static hosting answers those URLs; they must stay byte-identical to index.html
// (mutation M11: a stale copy would load an old app.js on /admin/analytics).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

// FRONT_DIR points the checks at another copy (a mutant or a deployed build), as for the mock.
const FRONT = process.env.FRONT_DIR
  ? pathToFileURL(path.resolve(process.env.FRONT_DIR) + path.sep)
  : new URL('../../ai-connect/', import.meta.url);
const index = fs.readFileSync(new URL('index.html', FRONT));

for (const copy of ['authorized/index.html', 'hotels/new/index.html', 'analytics/index.html']) {
  test(`${copy} is identical to index.html`, () => {
    assert.ok(fs.readFileSync(new URL(copy, FRONT)).equals(index), `${copy} differs from index.html`);
  });
}

test('index.html loads only same-origin /admin assets and has the empty favicon', () => {
  const html = index.toString();
  for (const m of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    assert.ok(m[1].startsWith('/admin/') || m[1] === 'data:,', `asset outside /admin: ${m[1]}`);
  }
  assert.match(html, /<link rel="icon" href="data:,">/);
});

// Contract 1.2.0: POST /places sends category_id from GET /categories; the 1.1.0 constant is gone.
test('app.js sends no "category" key and no "hotel" category constant', () => {
  const app = fs.readFileSync(new URL('app.js', FRONT), 'utf8');
  assert.doesNotMatch(app, /\bcategory\s*:/, 'a "category:" key');
  // The only 'hotel' literal left is the analytics select's focus key.
  assert.doesNotMatch(app.replaceAll("'data-focus': 'hotel'", ''), /'hotel'/, 'the 1.1.0 constant "hotel"');
  // The request body itself is checked in e2e (postData of POST /places), not as source text.
});

test('texts: the new place form copy', async () => {
  const { T } = await import(new URL('texts.js', FRONT).href);
  assert.equal(T.namePlaceholder('Cafe'), 'Cafe name');
  assert.equal(T.whatChecking, 'What are we checking?');
  assert.equal(T.noCategories, 'No categories available yet');
  for (const gone of ['whichHotel', 'hotelPlaceholder', 'hotelHint']) assert.equal(Object.hasOwn(T, gone), false, gone);
});

test('texts: "business" copy outside the form (owner, 21 Oct 2026), no hotel/guest wording left', async () => {
  const { T } = await import(new URL('texts.js', FRONT).href);
  assert.deepEqual({
    yourHotels: T.yourHotels, addAnotherHotel: T.addAnotherHotel, whatOffer: T.whatOffer, offerHint: T.offerHint,
    analyticsTitle: T.analyticsTitle, hotel: T.hotel, noOptions: T.noOptions, chartNeedsOption: T.chartNeedsOption,
    hotelsNamed: T.hotelsNamed, noHotelsNamed: T.noHotelsNamed, yourHotel: T.yourHotel, hotelNotFound: T.hotelNotFound,
  }, {
    yourHotels: 'Your businesses',
    addAnotherHotel: 'Add another business',
    whatOffer: 'What do you offer?',
    offerHint: "Tick 5–8 things people choose you for, in the words they'd use: a product, a service, a dish, an occasion. One line per idea, no repeats.",
    analyticsTitle: 'How AI names your business',
    hotel: 'Business',
    noOptions: 'Nothing added yet',
    chartNeedsOption: 'Nothing to show yet. Start by adding what your business offers.',
    hotelsNamed: 'Places AI named in this answer, in the order it named them', // 55-54: one place — one line, in AI's order
    noHotelsNamed: 'No businesses named in this answer',
    yourHotel: 'Your business',
    hotelNotFound: 'Business not found',
  });
  for (const [key, v] of Object.entries(T)) {
    // Standfirst templates return pieces (odd ones bold): checked as the text they make. A template that wants a list
    // (alsoWritten, L-2i) gets one.
    const call = (fn) => { try { return fn('X', 'Y'); } catch { return fn(['X', 'Y']); } };
    const text = typeof v === 'function' ? [call(v)].flat().join('') : String(v);
    assert.doesNotMatch(text, /hotel|guest/i, key);
  }
});

// The check above covers texts.js only. app.js also puts strings on screen and in aria-labels (template strings
// such as `${T.yourHotel}: …`), so a literal hardcoded there must not say hotel/guest either. Comments and regex
// literals (route patterns) are skipped; only the technical names that must stay (owner, 21 Oct 2026) are allowed.
// The mock's own data says "Hotel" (place titles, AI answers), so an e2e sweep of page text cannot do this.
function stringLiterals(src) {
  const out = [];
  let i = 0;
  let prev = ''; // last significant character outside literals: tells a regex "/" from a division
  const regexCanStart = () => prev === '' || /[(,=:[!&|?{};+\-*%<>~^]/.test(prev) || /\b(return|typeof|case|in|of)$/.test(src.slice(0, i).trimEnd());
  const skipRegex = () => {
    i++;
    let cls = false;
    while (i < src.length) {
      const c = src[i];
      if (c === '\\') { i += 2; continue; }
      if (c === '[') cls = true;
      else if (c === ']') cls = false;
      else if (c === '/' && !cls) { i++; break; }
      i++;
    }
    while (/[a-z]/i.test(src[i] || '')) i++;
  };
  const readQuoted = (q) => {
    let s = '';
    i++;
    while (i < src.length && src[i] !== q) {
      if (src[i] === '\\') { s += src[i + 1]; i += 2; } else s += src[i++];
    }
    i++;
    out.push(s);
  };
  // A template literal: each text piece between ${…} is one literal; the expressions are scanned as code.
  const readTemplate = () => {
    let s = '';
    i++;
    while (i < src.length && src[i] !== '`') {
      if (src[i] === '\\') { s += src[i + 1]; i += 2; continue; }
      if (src[i] === '$' && src[i + 1] === '{') {
        out.push(s); s = '';
        i += 2;
        scan('}');
        i++;
        continue;
      }
      s += src[i++];
    }
    i++;
    out.push(s);
  };
  const scan = (until) => {
    let depth = 0;
    while (i < src.length) {
      const c = src[i];
      if (until && c === until && depth === 0) return;
      if (c === '/' && src[i + 1] === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
      if (c === '/' && src[i + 1] === '*') { i = src.indexOf('*/', i + 2) + 2; continue; }
      if (c === '/' && regexCanStart()) { skipRegex(); prev = ')'; continue; }
      if (c === "'" || c === '"') { readQuoted(c); prev = ')'; continue; }
      if (c === '`') { readTemplate(); prev = ')'; continue; }
      if (c === '{') depth++;
      if (c === '}') depth--;
      if (!/\s/.test(c)) prev = c;
      i++;
    }
  };
  scan(null);
  return out;
}

// Technical names that stay as they were: URL paths, DOM ids/classes, the select's focus key.
const TECHNICAL = new Set(['/hotels/new', '/hotels/', 'hotel-title', 'hotel-error', 'hotel-hint', 'hotel-error hotel-hint',
  'hotel-switch', 'hotel-name']);
const HOTEL_WORDING = /hotel|guest/i;

test('the literal scanner finds strings and template pieces, skips comments and regex literals', () => {
  const sample = "// Your hotel\n/* guests */ const r = /hotels\\/(\\d+)/; h('p', { 'aria-label': 'Hotel' }, `${T.x}: Your hotels`, \"guests\", a / b / c);";
  assert.deepEqual(stringLiterals(sample), ['p', 'aria-label', 'Hotel', '', ': Your hotels', 'guests']);
});

test('app.js: no string or template literal says hotel/guest, except the technical names', () => {
  const app = fs.readFileSync(new URL('app.js', FRONT), 'utf8');
  // The select's focus key 'hotel' is allowed only in that one attribute, so a bare 'Hotel'/'hotel' label is still caught.
  const literals = stringLiterals(app.replaceAll("'data-focus': 'hotel'", "'data-focus': 'place'"));
  for (const known of ['answer-dialog', 'dialog-ours', 'aria-label', '/hotels/new', 'hotel-title']) {
    assert.ok(literals.includes(known), `scanner lost the literal "${known}"`);
  }
  const wording = literals.filter((s) => !TECHNICAL.has(s) && HOTEL_WORDING.test(s));
  assert.deepEqual(wording, [], 'hotel/guest wording in app.js literals');
});

test('index.html: the document title is "AI check" (screens name themselves once loaded, §9)', () => {
  const title = index.toString().match(/<title>([^<]*)<\/title>/)?.[1];
  assert.equal(title, 'AI check');
  assert.doesNotMatch(title, HOTEL_WORDING);
});

// Г1 / hard rule: nothing is fetched on hover or focus. The cheapest guarantee is that app.js listens to no hover or
// focus event at all (h()/svg() attach `on<event>` props, addEventListener the rest). Mutant M55 (a mouseenter on
// the 44px hit circle) slipped past the e2e hovers once; this catches any such listener anywhere.
test('app.js: no hover or focus listeners (mouseenter/over, pointerenter/over, focus/focusin)', () => {
  const literals = stringLiterals(fs.readFileSync(new URL('app.js', FRONT), 'utf8'));
  const src = fs.readFileSync(new URL('app.js', FRONT), 'utf8');
  const events = /^(?:on)?(mouseenter|mouseover|mousemove|pointerenter|pointerover|pointermove|focus|focusin)$/i;
  assert.deepEqual(literals.filter((s) => events.test(s)), [], 'an event name as a string');
  assert.doesNotMatch(src, /\bon(mouseenter|mouseover|mousemove|pointerenter|pointerover|pointermove|focus|focusin)\s*:/i, 'an on<event> prop');
});

// ТЗ v5 §0: nothing is stored but the JWT cookie (auth.js); the period and the chosen assistants live in the address,
// the page's memory in plain Maps. No style="" either (CSP style-src 'self'): dynamic values go through the CSSOM.
test('no storage API in the frontend (localStorage, sessionStorage, indexedDB, caches); no style attribute set from app.js', () => {
  for (const file of ['app.js', 'texts.js', 'api.js', 'auth.js', 'dom.js']) {
    const src = fs.readFileSync(new URL(file, FRONT), 'utf8');
    assert.doesNotMatch(src, /\b(localStorage|sessionStorage|indexedDB|caches\.open)\b/, `${file}: a storage API`);
  }
  const app = fs.readFileSync(new URL('app.js', FRONT), 'utf8');
  assert.doesNotMatch(app, /setAttribute\(\s*['"]style['"]|\bstyle:\s*['"`]|\.style\.cssText\s*=/, 'app.js sets a style attribute');
});

// ТЗ v5 §0/E.1: the clipboard is written only through navigator.clipboard.writeText (no execCommand('copy'), no
// clipboard.write with ClipboardItems), and nothing reads it.
test('clipboard: only navigator.clipboard.writeText writes, nothing reads', () => {
  for (const file of ['app.js', 'texts.js', 'api.js', 'auth.js', 'dom.js']) {
    const src = fs.readFileSync(new URL(file, FRONT), 'utf8').replace(/\/\/.*$/gm, '');
    assert.doesNotMatch(src, /execCommand|ClipboardItem|clipboard\.(write|read|readText)\s*\(/, `${file}: another clipboard API`);
    const uses = [...src.matchAll(/clipboard\??\.(\w+)/g)].map((m) => m[1]);
    assert.ok(uses.every((u) => u === 'writeText'), `${file}: ${uses}`);
  }
  assert.match(fs.readFileSync(new URL('app.js', FRONT), 'utf8'), /navigator\.clipboard\.writeText\(/);
});

// Review UX14/UX15: the search field has no browser-blue clear button (Esc clears it); tints that follow the pointer
// apply only where there is a pointer that hovers, so a tap on a phone leaves no cell or button tinted.
test('styles.css: no stock search clear button; the matrix cell and the search steps tint on hover only with (hover: hover)', () => {
  const css = fs.readFileSync(new URL('styles.css', FRONT), 'utf8');
  assert.match(css, /\.find-input::-webkit-search-cancel-button\s*\{[^}]*display:\s*none/);
  for (const sel of ['.matrix .cell:hover', '.find-step:hover']) {
    const at = css.indexOf(sel);
    assert.ok(at > 0, `${sel} is styled`);
    assert.match(css.slice(Math.max(0, at - 40), at), /@media \(hover: hover\) \{\s*$/, `${sel} only under (hover: hover)`);
  }
});

// ТЗ v6 §3 (owner's decision, 23 Oct 2026, a grey zone of the contract): the one address outside /api/v2 and
// /admin is the Google Maps search the person follows from "Map ↗"; nothing in the page requests it.
test('the only outside address in the frontend is the Google Maps search link; no fetch or api() with it', () => {
  const urls = [];
  for (const file of ['app.js', 'texts.js', 'api.js', 'auth.js', 'dom.js']) {
    const src = fs.readFileSync(new URL(file, FRONT), 'utf8');
    for (const s of stringLiterals(src)) if (/\b(?:https?:)?\/\/|www\./i.test(s)) urls.push(`${file}: ${s}`);
  }
  // Owner's decision 82 (11 Nov 2026): the bare "https://" websiteInput puts in front of a website typed without a
  // scheme ("hyatt.com" → "https://hyatt.com") is a value for website_url (c:293), not an address the page opens.
  // Build 55-39 P4 (the design spec accepted on 13 Nov 2026, function "website"; owner's question 15): the form's hint
  // under the website field names that scheme in words; it is shown, never opened.
  assert.deepEqual(urls, ['texts.js: Your own website, not a booking or review page. We add https:// if you leave it out.',
    'texts.js: https://www.google.com/maps/search/?api=1&query=', 'texts.js: https://', 'dom.js: http://www.w3.org/2000/svg'],
    'the website field\'s hint, the maps link, the scheme a typed website gets, and the SVG namespace (a name, never fetched)');
  for (const file of ['app.js', 'texts.js', 'dom.js', 'auth.js']) {
    assert.doesNotMatch(fs.readFileSync(new URL(file, FRONT), 'utf8').replace(/\/\/.*$/gm, ''), /\bfetch\s*\(|XMLHttpRequest|sendBeacon|new\s+(?:Image|EventSource|WebSocket)\b/, `${file}: a request`);
  }
  const app = fs.readFileSync(new URL('app.js', FRONT), 'utf8');
  assert.doesNotMatch(app, /\bapi\([^)]*(?:maps|mapsUrl|href)/, 'api() never takes the map link');
  assert.equal(app.match(/\bmapsUrl\(/g)?.length, 1, 'mapsUrl only builds the link\'s href');
  assert.match(app, /rel: 'noopener noreferrer'/);
});

// Owner's decision 78 (11 Nov 2026, package P5 of build 55-36): AI texts now come with Markdown tables, headings and
// lists (c:626, c:637, c:887), drawn by mdView in app.js with h() and text nodes only. Nothing in the frontend may turn
// a string into markup: no innerHTML (read or written), no outerHTML assignment (=, +=, ||=, ??=, &&=, an h() prop
// `outerHTML:` included), insertAdjacentHTML, DOMParser or Range's createContextualFragment, nor their kin
// document.write and the HTML Sanitizer API's setHTML / parseHTML with their Unsafe forms (sanitised or not, an <a href>
// or a <b> in an AI text would become a real link or bold; review of P5, 11 Nov 2026). The whole source is searched,
// comments included, as for the storage APIs above. The CSSOM calls the CSP allows (style.setProperty on a custom
// property, app.js) are not touched by this.
const HTML_SINKS = [
  [/\binnerHTML\b/, 'innerHTML'],
  [/\bouterHTML\b['"`]?\]?\s*(?:(?:\+|\|\||\?\?|&&)?=(?!=)|:)/, 'an outerHTML assignment'],
  [/\binsertAdjacentHTML\b/, 'insertAdjacentHTML'],
  [/\bDOMParser\b/, 'DOMParser'],
  [/\bcreateContextualFragment\b/, 'createContextualFragment'],
  [/\bdocument\s*\.\s*write(?:ln)?\s*\(/, 'document.write'],
  [/\b(?:setHTML|parseHTML)(?:Unsafe)?\b/, 'setHTML / parseHTML (Unsafe too)'],
];
const htmlSinks = (src) => HTML_SINKS.filter(([re]) => re.test(src)).map(([, name]) => name);

test('the HTML-sink search catches each form (and leaves text-only DOM code and the CSSOM alone)', () => {
  for (const form of ['el.innerHTML = s;', 'el.innerHTML += s;', "el['innerHTML'] = s;", "h('p', { innerHTML: s });", 'const t = el.innerHTML;']) {
    assert.deepEqual(htmlSinks(form), ['innerHTML'], form);
  }
  for (const form of ['x.outerHTML = s;', 'x.outerHTML=s;', 'x.outerHTML += s;', 'x.outerHTML ||= s;', 'x.outerHTML ??= s;', 'x.outerHTML &&= s;',
    "y['outerHTML'] = s;", "y['outerHTML'] ??= s;", "h('p', { outerHTML: s });"]) {
    assert.deepEqual(htmlSinks(form), ['an outerHTML assignment'], form);
  }
  assert.deepEqual(htmlSinks("el.insertAdjacentHTML('beforeend', s); new DOMParser(); range.createContextualFragment(s);"),
    ['insertAdjacentHTML', 'DOMParser', 'createContextualFragment']);
  assert.deepEqual(htmlSinks('document.write(s); document.writeln(s);'), ['document.write']);
  for (const form of ['el.setHTML(s);', 'Document.parseHTML(s);', 'el.setHTMLUnsafe(s);', 'Document.parseHTMLUnsafe(s);']) {
    assert.deepEqual(htmlSinks(form), ['setHTML / parseHTML (Unsafe too)'], form);
  }
  assert.deepEqual(htmlSinks("if (a.outerHTML === b.outerHTML || a.outerHTML ?? b.outerHTML && c.outerHTML) {} el.textContent = s; el.append(document.createTextNode(s)); el.style.setProperty('--gap', '2'); resetHTMLx(); parseHTMLish(s);"), []);
});

test('app.js, texts.js, dom.js, api.js and auth.js turn no string into markup (no innerHTML, DOMParser…)', () => {
  for (const file of ['app.js', 'texts.js', 'dom.js', 'api.js', 'auth.js']) {
    assert.deepEqual(htmlSinks(fs.readFileSync(new URL(file, FRONT), 'utf8')), [], file);
  }
  // mdView is there and builds with h(): the search above would be empty for a file that has no DOM code at all.
  const app = fs.readFileSync(new URL('app.js', FRONT), 'utf8');
  assert.match(app, /export function mdView\(/);
  assert.match(app, /h\('div', \{ class: 'md', lang \}/);
});

// 55-61: a second key with the same name silently replaces the first (factsEditLabel did, and the facts list broke).
test('texts.js: no key of T is written twice', () => {
  const src = fs.readFileSync(new URL('../../ai-connect/texts.js', import.meta.url), 'utf8');
  const start = src.indexOf('export const T = {');
  const body = src.slice(start, src.indexOf('\n};', start));
  const seen = new Map();
  for (const m of body.matchAll(/^  ([A-Za-z]\w*):/gm)) seen.set(m[1], (seen.get(m[1]) || 0) + 1);
  assert.deepEqual([...seen].filter(([, n]) => n > 1).map(([k]) => k), []);
});
