// Polish of build 55-39 (15 Nov 2026): the seven items of the acceptance album (releases/55-39-screens-new, shots 10, 16,
// 23, 25, 33, 38, 39-40), within contract 1.5.1, the accepted design spec (docs/design-1.5.0/result.json and its boards)
// and the approved words (one direct variant: "Hide it" of the approved "Show it"). The source and style rules that
// carry them; the screen itself: e2e/polish-55-39.test.js (and e2e/follow-up.test.js for "Show it" / "Hide it" on the
// mock). FRONT_DIR points the checks at another copy (a mutant or a deployed build).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const FRONT = process.env.FRONT_DIR
  ? pathToFileURL(path.resolve(process.env.FRONT_DIR) + path.sep)
  : new URL('../../ai-connect/', import.meta.url);
const css = fs.readFileSync(new URL('styles.css', FRONT), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const app = fs.readFileSync(new URL('app.js', FRONT), 'utf8');
const { T } = await import(new URL('texts.js', FRONT).href);
const ruleBody = (sel, src = css) => {
  const esc = sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?:^|[}\\n])\\s*${esc}\\s*\\{([^{}]*)\\}`).exec(src)?.[1] ?? null;
};
// The last @media block (comments stripped) whose head is `head` and that holds `inside`.
const block = (head, inside) => {
  const at = css.lastIndexOf(head, css.indexOf(inside));
  assert.ok(at >= 0, head);
  let depth = 0;
  for (let i = css.indexOf('{', at); i < css.length; i += 1) {
    if (css[i] === '{') depth += 1;
    else if (css[i] === '}' && --depth === 0) return css.slice(at, i + 1);
  }
  return '';
};
const fnSource = (head) => {
  const at = app.indexOf(head);
  assert.ok(at >= 0, head);
  return app.slice(at, app.indexOf('\n}\n', at) + 2);
};
const follow = fnSource('function followUpBlock(');

test('item 1 (shots 39-40): a table is cut only when its words are — a Range over each cell measured from the table\'s start, against the box; the box overflowing alone (the empty room of 8em cells) is not enough; the scroll listener stays the only listener', () => {
  const hints = fnSource('function sideHints(');
  assert.match(hints, /const cut = box\.scrollWidth > box\.clientWidth \+ 1 && wordsCut\(box\);/);
  assert.match(hints, /range\.selectNodeContents\(cell\);\s*const r = range\.getBoundingClientRect\(\);\s*if \(r\.width > 0\) right = Math\.max\(right, r\.right\);/);
  assert.match(hints, /const start = box\.getBoundingClientRect\(\)\.left \+ box\.clientLeft - box\.scrollLeft;/, 'whatever the scroll');
  assert.match(hints, /return right - start > box\.clientWidth \+ 1;/);
  assert.match(hints, /box\.querySelectorAll\('th, td'\)/);
  assert.deepEqual([...hints.matchAll(/addEventListener\('(\w+)'/g)].map((m) => m[1]), ['scroll']);
  assert.match(ruleBody('.md :is(th, td)') ?? '', /min-width:\s*8em/, 'the cells keep 8em (README P5)');
});

test('item 2 (shot 10): on a phone the answer column\'s head keeps its title on one line; what does not fit beside it wraps to the next line at the right end', () => {
  const phone = block('@media (max-width: 599px) {', '.answer-col-text .col-title-row { flex-wrap');
  assert.match(phone, /\.answer-col-text \.col-title-row \{ flex-wrap: wrap; row-gap: 0; \}/);
  assert.match(phone, /\.answer-col-text \.col-title-row > h3 \{ flex: none; white-space: nowrap; \}/);
  assert.match(phone, /\.answer-col-text \.col-title-row > \.copy-answer \{ margin-left: auto; \}/);
  assert.doesNotMatch(ruleBody('.col-title-row') ?? '', /flex-wrap/, 'wider screens keep one row (the sticky 44px line)');
});

test('item 3 (shot 16): each jump link is one unit with what goes before it (its dot; "· Follow-ups" before the first number; the space before a later number), so a wrap never leaves a dot at a line\'s end; the words are unchanged', () => {
  assert.match(follow, /if \(!i\) kids\.push\(btn\);/);
  assert.match(follow, /else if \(i === 1 && many\) kids\.push\(h\('span', \{ class: 'chat-nav-item' \}, sep\(\), h\('span', \{ class: 'chat-nav-many', 'aria-hidden': 'true' \}, T\.chatNavMany\), ' ', btn\)\);/);
  assert.match(follow, /else if \(many\) kids\.push\(h\('span', \{ class: 'chat-nav-item chat-nav-num' \}, ' ', btn\)\);/);
  assert.match(follow, /else kids\.push\(h\('span', \{ class: 'chat-nav-item' \}, sep\(\), btn\)\);/);
  assert.match(ruleBody('.chat-nav-item') ?? '', /display:\s*inline-flex;\s*align-items:\s*center;\s*white-space:\s*nowrap;/);
  assert.match(ruleBody('.chat-nav-num') ?? '', /margin-left:\s*0\.3em;/, 'a flex box drops a lone space: the margin draws it');
  assert.match(ruleBody('.chat-nav-item > .chat-nav-many') ?? '', /margin-right:\s*0\.3em;/);
});

test('item 4 (shot 25): "Show it" a disclosure — aria-expanded, aria-controls its list (named by its line), "Hide it" while open; the focus stays on it; the list emptied and hidden while closed; set apart as the board Summary sets apart an earlier summary', () => {
  assert.equal(T.chatShowIt, 'Show it');
  assert.equal(T.chatHideIt, 'Hide it', 'the direct variant of the approved "Show it", listed for the owner');
  assert.match(follow, /const ol = h\('ol', \{ id: `chat-other-turns-\$\{first\.id\}`, class: 'chat-thread chat-other-thread', role: 'list', 'aria-labelledby': words\.id, hidden: true \}\);/);
  assert.match(follow, /'aria-expanded': 'false', 'aria-controls': ol\.id, 'aria-describedby': words\.id,/);
  assert.match(follow, /if \(opened\.has\(first\.id\)\) opened\.delete\(first\.id\); else opened\.add\(first\.id\);\s*paint\(\);\s*onThread\(\);/);
  assert.match(follow, /put\(b\.btn, open \? T\.chatHideIt : T\.chatShowIt\);\s*b\.btn\.setAttribute\('aria-expanded', String\(open\)\);/);
  assert.match(follow, /if \(!sameKids\(b\.ol, turns\)\) replace\(b\.ol, turns\);\s*b\.ol\.hidden = !open;/);
  assert.doesNotMatch(follow, /otherDrawn\.get\(first\.id\)\?\.title\.focus/, 'no jump of the focus into the thread');
  assert.match(ruleBody('.chat-other .chat-other-thread[hidden]') ?? '', /display:\s*none;/);
  assert.match(ruleBody('.chat-other-thread :is(.chat-turn-title, .chat-asked, .chat-reply)') ?? '', /color:\s*var\(--ink-2\);/);
  assert.match(ruleBody('.chat-other-thread .chat-asked') ?? '', /border-left-color:\s*var\(--hairline-strong\);/);
  assert.match(ruleBody('.chat-branched:has(.chat-other-thread:not([hidden])) + .chat-thread > .chat-turn:first-child') ?? '',
    /margin-top:\s*16px;\s*padding-top:\s*24px;\s*border-top:\s*1px solid var\(--hairline\);/, '24px over and under a hairline, as turns are set apart');
});

test('item 5 (shot 38): on a phone the reading window\'s first row sits 12px under the band or the context line (board Phone, frame 6); 32px from 840 × 600 (board Summary)', () => {
  const phone = block('@media (max-width: 599px) {', '.reading-dialog > .sheet-body { padding-top');
  assert.match(phone, /\.reading-dialog > \.sheet-body \{ padding-top: 12px; \}/);
  const two = block('@media (min-width: 840px) and (min-height: 600px) {', '.reading-dialog > .sheet-body { position');
  assert.match(two, /\.reading-dialog > \.sheet-body \{ position: relative; flex: 1 1 auto; min-height: 0; padding: 32px 24px 48px;/);
});

test('item 6 (shot 23): the jump link in view follows what is on screen — the last turn once the line\'s end is above the column\'s visible bottom (the pinned composer\'s top, or the scroller\'s bottom), only after a scroll; read on the passive scroll, once a frame; no focus or pointer listener', () => {
  const sync = follow.slice(follow.indexOf('function syncCurrent()'), follow.indexOf('// The jump link under the verdict'));
  // Check of the polish: a heading at the reading line (just jumped to) keeps the mark; the end rule only applies
  // when no heading sits there (pressing "3" of 4 used to mark the newest).
  assert.match(sync, /if \(top <= line\) \{ cur = i; if \(top > line - 40\) atLine = i; \}/);
  assert.match(sync, /if \(atLine < 0 && sc && sc\.scrollHeight - sc\.clientHeight > 1 && sc\.scrollTop > 0\) \{/);
  assert.match(sync, /const bottom = pinned\(\) \? composer\.getBoundingClientRect\(\)\.top : sc\.getBoundingClientRect\(\)\.bottom;/);
  assert.match(sync, /if \(sc\.scrollTop \+ sc\.clientHeight >= sc\.scrollHeight - 2 \|\| list\.getBoundingClientRect\(\)\.bottom <= bottom \+ 1\) cur = nav\.length - 1;/);
  assert.match(app, /textCol\.addEventListener\('scroll', onScroll, \{ passive: true \}\);/);
  assert.match(app, /requestAnimationFrame\(\(\) => \{ scrollFrame = false; chatBlock\?\.syncCurrent\(\); \}\);/);
  assert.deepEqual([...app.matchAll(/addEventListener\('(focus|focusin|mouseover|mouseenter|visibilitychange|pointerover|pointerenter|pointermove)'/g)].map((m) => m[1]), []);
});

test('item 7 (shot 33): opening "Earlier replies" in the why window brings the first earlier reply into view, the nearest way, without animation under reduced motion; closing moves nothing', () => {
  const why = fnSource('function whyBlock(');
  assert.match(why, /onclick: \(\) => \{\s*open = !open;\s*paint\(\);\s*const first = open && !earlier\.hidden \? earlier\.firstElementChild : null;\s*if \(!first\) return;/);
  assert.match(why, /first\.scrollIntoView\(\{ block: 'nearest', behavior: reduce \? 'auto' : 'smooth' \}\);/);
  assert.match(why, /matchMedia\('\(prefers-reduced-motion: reduce\)'\)\.matches/);
});
