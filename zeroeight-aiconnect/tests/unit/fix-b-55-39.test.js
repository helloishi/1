// Fix round B of 55-39 (14 Nov 2026; the owner: «размеры шрифтов, отступы, расстояния, цвета, кнопки – все сделано для
// удобства»): the UI/UX polish of build 55-39 from the visual-design and UX/accessibility audits, within the accepted
// design spec (docs/design-1.5.0/result.json, its principles 6, 10 and 11, functions "chat", "summary", "website") and
// with no new word. The source and style rules that carry it; the screen itself: the round B test of
// e2e/chat-55-39.test.js (the chat's turn in view and its live region) and the e2e files of the areas touched.
// FRONT_DIR points the checks at another copy (a mutant or a deployed build).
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
const ruleBody = (sel, src = css) => {
  const esc = sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?:^|[}\\n])\\s*${esc}\\s*\\{([^{}]*)\\}`).exec(src)?.[1] ?? null;
};
// The @media block (comments stripped) whose head is `head` and that holds `inside`.
const block = (head, inside = '') => {
  const at = css.lastIndexOf(head, inside ? css.indexOf(inside) : undefined);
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

test('principle 6 ("On tint, small text is ink-2"; the critic\'s "Disabled buttons on tint also take ink-2 text"): every greyed control or field on the tint has ink-2 text and placeholder; the key hint on a tinted Send too', () => {
  assert.match(ruleBody('.button:disabled') ?? '', /background:\s*var\(--tint\);\s*border-color:\s*var\(--tint\);\s*color:\s*var\(--ink-2\)/);
  assert.match(ruleBody('.input:disabled') ?? '', /color:\s*var\(--ink-2\);\s*background:\s*var\(--tint\)/);
  assert.match(ruleBody('.site-form .input[readonly]') ?? '', /color:\s*var\(--ink-2\);\s*background:\s*var\(--tint\)/);
  assert.match(ruleBody('.find-input[aria-disabled="true"]') ?? '', /color:\s*var\(--ink-2\);\s*background:\s*var\(--tint\)/);
  assert.match(ruleBody(':is(.input:disabled, .site-form .input[readonly], .find-input[aria-disabled="true"], .chat-field[readonly])::placeholder') ?? '', /color:\s*var\(--ink-2\)/);
  assert.match(ruleBody('.chat-send[aria-disabled="true"] .chat-keys') ?? '', /color:\s*var\(--ink-2\)/);
  assert.ok(css.indexOf('.chat-send[aria-disabled="true"] .chat-keys') > css.indexOf('.chat-keys {'), 'after the black Send\'s #CFCAC0');
  // No text in ink-3 on a tinted fill is left among the greyed states.
  for (const m of css.matchAll(/(?:^|[}\n])\s*([^{}@]+)\{([^{}]*)\}/g)) {
    if (/background:\s*var\(--tint\)/.test(m[2]) && /(?:disabled|readonly)/.test(m[1])) assert.doesNotMatch(m[2], /color:\s*var\(--ink-3\)/, m[1].trim());
  }
});

test('the answer popup: the turn head runs to the column\'s edge (board ChatCase2: "Copy reply" ends with the section line); on touch a business name is a 44px target; "Earlier summaries" draws its mark at the toggle\'s 14px', () => {
  assert.doesNotMatch(ruleBody('.chat-turn-head') ?? '', /max-width/);
  for (const sel of ['.chat-asked', '.chat-by', '.chat-turn-line', '.chat-error']) assert.match(ruleBody(sel) ?? '', /max-width:\s*64ch/, `${sel} keeps the measure`);
  assert.match(css, /@media \(pointer: coarse\) \{ \.mention-jump::after \{ inset: -11px -6px; \} \}/);
  assert.match(ruleBody('.mention-jump::after') ?? '', /inset:\s*-4px -6px/, 'a fine pointer keeps the line\'s own box');
  assert.match(ruleBody('.sum-earlier-toggle .reading-earlier-mark') ?? '', /font-size:\s*14px;\s*line-height:\s*20px/);
  assert.match(ruleBody('.reading-earlier-mark') ?? '', /font-size:\s*12px/, 'the why toggle keeps the board\'s 12px');
});

test('principle 10 (WCAG 2.4.11): every sticky top has its scroll-padding-top — the list column\'s head (two columns), the one-column popup\'s top (--top-h), a reading window\'s head under 840 × 600 (--head-h, measured by the page); the jumps keep landing 16px under it', () => {
  const two = block('@media (min-width: 840px) and (min-height: 600px) {', '.answer-col-list { display: flex;');
  assert.match(ruleBody('.answer-col-list', two) ?? '', /scroll-padding-bottom:\s*56px;\s*scroll-padding-top:\s*52px;/);
  const one = block('@media (max-width: 839px), (max-height: 599px) {\n  .answer-dialog');
  assert.match(ruleBody('.answer-dialog', one) ?? '', /scroll-padding-top:\s*calc\(var\(--top-h, 52px\) \+ 8px\)/);
  assert.match(ruleBody('.answer-line, .chat-orig, .chat-section-line, .chat-turn-title', one) ?? '', /scroll-margin-top:\s*8px/);
  for (const sel of ['.answer-line', '.chat-orig', '.chat-section-line', '.chat-turn-title']) {
    assert.match(ruleBody(sel) ?? '', /scroll-margin-top:\s*calc\(var\(--top-h, 52px\) \+ 16px\)/, `${sel}: the base rule as before (two columns override it)`);
    assert.ok(css.indexOf(one) > css.search(new RegExp(`(?:^|[}\\n])\\s*${sel.replace('.', '\\.')}\\s*\\{`)), `${sel}: the one-column rule comes after`);
  }
  const reading = block('@media (max-width: 839px), (max-height: 599px) {\n  .reading-dialog .sheet-top');
  assert.match(ruleBody('.reading-dialog', reading) ?? '', /scroll-padding-top:\s*calc\(var\(--head-h, 52px\) \+ 8px\)/);
  assert.match(ruleBody('.reading-earlier', reading) ?? '', /scroll-margin-top:\s*8px/);
  const fn = fnSource('function readingDialog(');
  assert.match(fn, /sheet\.dialog\.style\.setProperty\('--head-h', `\$\{Math\.round\(head\.offsetHeight\)\}px`\)/, 'through the CSSOM (the CSP allows no style attribute)');
  assert.match(fn, /new ResizeObserver\(\(\) => setHeadH\(\)\)/);
  assert.match(fn, /sheet\.dialog\.addEventListener\('close', \(\) => headSize\?\.disconnect\(\)\)/);
  assert.doesNotMatch(fn, /\bapi\(|addEventListener\('(?:focus|focusin|mouseover|pointer\w*|visibilitychange)'/);
});

test('the chat (function "chat"; principle 10; WCAG 4.1.3): the turn on its way or without a reply is brought into view when it comes or changes, only with the focus in the composer or on its buttons (or lost with them); its status lines said once in the popup\'s live region; Check described by the turn\'s line', () => {
  const fn = fnSource('function followUpBlock(');
  assert.match(fn, /h\('span', \{ id: 'chat-pend-line', class: 'chat-turn-words' \}\)/);
  assert.match(fn, /'aria-describedby': 'chat-pend-line', onclick: \(\) => checkChat\(qid, rootId\)/);
  assert.match(fn, /const turned = shownPend !== undefined && !!pend && pend !== shownPend;\s*if \(turned && \(inMine \|\| \(lostFocus && inBlock\)\)\) into\(pinned\(\) \? pendLi : composer, 'nearest'\);/);
  assert.match(fn, /if \(turned && pend === 'waiting'\) say\(T\.chatAsking\(who\)\);\s*else if \(turned && pend === 'notFound'\) say\(T\.chatNoReplyYet\(who\)\);/);
  assert.match(fn, /if \(shownPend !== undefined && th\.checking && !shownChecking\) say\(T\.chatChecking\);/);
  assert.ok(fn.indexOf('const turned =') > fn.indexOf('check.focus({ preventScroll: true })'), 'after the focus has moved to Check');
  assert.doesNotMatch(fn, /say\(T\.chatStoppedLine\)/, 'a lost reply is read with Check (its description), never said twice');
});

test('the summary (function "summary", state "Writing: the band + \' · writing…\'"): while the first summary is written the "none yet" lines step aside, Make stays (aria-disabled, the focus kept) and starts the column', () => {
  const fn = fnSource('function summaryBlock(');
  assert.match(fn, /const noneBox = h\('div', \{ class: 'sum-none-box', hidden: true \}, noneLine, noneMore, make\);/);
  assert.match(fn, /noneLine\.hidden = awaited && !s\.posting;\s*noneMore\.hidden = noneLine\.hidden;/);
  assert.match(fn, /make\.hidden = !listed;/, 'Make is never hidden by it');
  assert.match(ruleBody('.sum-none[hidden] ~ .sum-make') ?? '', /margin-top:\s*0/);
});

test('the start list\'s link reads "The Ned, Website: the-ned.example" (a comma for readers only, no new word); forced colours: a pressed item\'s bar or line only on the pressed one, a waiting control grey', () => {
  assert.match(app, /h\('span', \{ class: 'sr-only' \}, ', ', T\.siteMarkSay\), host\)/);
  const forced = css.slice(css.lastIndexOf('@media (forced-colors: active) {'));
  assert.ok(css.lastIndexOf('@media (forced-colors: active) {') > css.lastIndexOf('.side .side-item.is-open {'), 'after the menu\'s rules');
  assert.match(forced, /\.switch, \.side \.side-item, \.side \.suggest-toggle \{ border-left-color: Canvas; \}/);
  assert.match(forced, /\.switch\[aria-pressed="true"\], \.side \.side-item\.is-open, \.side \.suggest-card\.is-open \.suggest-toggle \{ border-left-color: CanvasText; \}/);
  assert.match(forced, /\.switch-tab \{ border-bottom-color: Canvas; \}\s*\.switch-tab\[aria-pressed="true"\] \{ border-bottom-color: CanvasText; \}/);
  assert.match(forced, /:is\(button, a\)\[aria-disabled="true"\] \{ color: GrayText !important; border-color: GrayText !important; \}/);
});
