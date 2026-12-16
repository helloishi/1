// Fix round C of 55-39 (14 Nov 2026; the owner: «сделай максимально все…», «размеры шрифтов, отступы, расстояния,
// цвета, кнопки – все сделано для удобства», «Контракт источник правды»): the acceptance audit's verified items, within
// contract 1.5.1, the accepted design spec (docs/design-1.5.0/result.json and its boards) and one new word, a direct
// variant of the approved "Couldn't load …". The source and style rules that carry them; the screen itself: the e2e
// files of the areas touched (menu-site-55-39, question-tags, suggest-card, tags-own-55-39, why-summary-55-39, website,
// answer-popup). FRONT_DIR points the checks at another copy (a mutant or a deployed build).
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

test('the Insights menu: the status box kept with the name\'s last word (the board Main\'s "answers&nbsp;·&nbsp;ready"), so no empty line is left and the widest status stays reserved, wrapping inside the item under text spacing; the group labels 12/16; a hairline over every reading row; under 1024px the band\'s closing #CFCAC0 rule; from 1024px the last row closed', () => {
  assert.match(app, /h\('span', \{ class: 'side-item-label' \}, block\.title\.replace\(\/\\S\+\$\/, ''\), h\('span', \{ class: 'side-item-tail' \}, block\.title\.match\(\/\\S\+\$\/\)\[0\], markEl\)\)/);
  // Second fix of round C (WCAG 1.4.12): one inline box at most the item's width (was white-space: nowrap, which ran out
  // of the menu under a reader's text spacing), underlined with the item on hover.
  assert.match(ruleBody('.side-item-tail') ?? '', /display:\s*inline-block;\s*max-width:\s*100%/);
  assert.doesNotMatch(css, /\.side-item-tail \{[^}]*nowrap/);
  assert.match(css, /@media \(hover: hover\) \{ \.side-item:hover \.side-item-tail \{ text-decoration: underline;/);
  assert.match(ruleBody('.side-item-mark::after') ?? '', /content:\s*attr\(data-reserve\)[^}]*visibility:\s*hidden/, 'the widest status still reserved');
  assert.match(ruleBody('.side-group-title') ?? '', /font:\s*600 12px\/16px var\(--sans\);\s*letter-spacing:\s*0\.06em;\s*text-transform:\s*uppercase;\s*color:\s*var\(--ink-3\)/);
  assert.match(ruleBody('.side-reader') ?? '', /border-top:\s*1px solid var\(--hairline\)/, 'every width');
  assert.match(css, /@media \(max-width: 1023px\) \{ \.side-body \{ border-bottom: 1px solid var\(--hairline-strong\); \} \}/);
  assert.match(css, /@media \(min-width: 1024px\) \{ \.side-items \{ border-bottom: 1px solid var\(--hairline\); \} \}/);
  assert.doesNotMatch(css, /\.side\.is-many \.side-reader \{/, 'the phone\'s own copy of the rule is gone');
  // Second fix of round C: the folded phone row keeps the board Phone's words ("Insights, summary ready to read",
  // Phone.dc.html's aria-label and its note), the item its own ", ready to read" (menuIA's screen-reader words).
  const phoneBoard = fs.readFileSync(new URL('../../docs/design-1.5.0/project/Phone.dc.html', import.meta.url), 'utf8');
  assert.equal(T.sideNewsSummarySay, ', summary ready to read');
  assert.ok(phoneBoard.includes(`aria-label="Insights${T.sideNewsSummarySay}"`), 'the board Phone\'s folded row');
  assert.ok(phoneBoard.includes(`Readers hear ‘Insights${T.sideNewsSummarySay}’`), 'the board Phone\'s note');
  assert.equal(T.readyToReadSay, ', ready to read');
});

test('the chips: an unpressed tag and an unpressed suggestion take the fields\' border (#8A857B); pressed stays ink on ink', () => {
  assert.match(css, /--field-border:\s*#8A8A8A;/); // 55-62: design v4 greys (was #8A857B)
  for (const sel of ['.q-tag', '.suggest-chip']) assert.match(ruleBody(sel) ?? '', /border:\s*1px solid var\(--field-border\)/, sel);
  assert.match(ruleBody('.q-tag[aria-pressed="true"]') ?? '', /border-color:\s*var\(--ink\);\s*background:\s*var\(--ink\)/);
  assert.match(ruleBody('.suggest-chip[aria-expanded="true"]') ?? '', /border-color:\s*var\(--ink\);\s*background:\s*var\(--ink\)/);
});

test('on a phone: the small explanatory text of the 55-39 surfaces one size up (notes 12/16 → 13/18, sentences 13/18 → 14/20, their links with them, the 44px hit areas kept); Edit and Delete 6px under the row\'s text so their focus ring clears it', () => {
  const phone = block('@media (max-width: 599px)', '.chat-kicker-note, .reading-chart');
  assert.match(phone, /\.chat-note, \.answer-wrong, \.chat-section-note, \.reading-note, \.qe-readonly-note, \.q-tags-state, \.q-tags-comment \{ font-size: 13px; line-height: 18px; \}/);
  assert.match(phone, /\.md-table\.is-cut \+ \.md-scroll-hint:not\(\[hidden\]\) \{ font-size: 13px; line-height: 18px; \}/);
  assert.match(phone, /\.chat-kicker-note, \.reading-chart, \.why-footer, \.chat-branched, \.chat-list-line, \.chat-list-detail, \.why-list-line, \.why-list-detail \{ font-size: 14px; line-height: 20px; \}/);
  assert.match(phone, /\.reading-band > \.sum-late-note \{ font-size: 14px; line-height: 20px; \}/);
  assert.match(phone, /\.chat-show-other, \.chat-retry, \.why-retry \{ margin-top: -12px; margin-bottom: -12px; font-size: 14px; line-height: 20px; \}/, '(44 - 20) / 2');
  assert.match(phone, /\.qe-actions \{ margin-top: 6px; \}/);
  // After the rules it steps up (the cascade: the same specificity, later wins).
  for (const sel of ['.q-tags-state {', '.answer-wrong {', '.chat-note {', '.reading-note {', '.why-footer {', '.qe-readonly-note {', '.qe-actions {', '.reading-band > .sum-late-note {']) {
    assert.ok(css.indexOf(sel) < css.indexOf(phone), sel);
  }
  // The desktop keeps its sizes.
  assert.match(ruleBody('.answer-wrong') ?? '', /font:\s*12px\/16px/);
  assert.match(ruleBody('.why-footer') ?? '', /font:\s*13px\/18px/);
});

test('the summary\'s earlier ones read "Previous summary · Made …" (the board Summary\'s words), ink-2 under the #CFCAC0 rule; the why dialog\'s failed list: "Couldn\'t load earlier replies." + Try again, at the column\'s end, its own read per press', () => {
  const sum = fnSource('function summaryBlock(');
  assert.match(sum, /h\('h3', \{ class: 'reading-label' \}, `\$\{T\.summaryPrevious\} · \$\{T\.summaryMade\(whenLong\(r\.response\.created_at\)\)\}`\)/);
  assert.match(ruleBody('.sum-earlier .reading-earlier-item') ?? '', /border-top-color:\s*var\(--hairline-strong\)/);
  assert.match(ruleBody('.sum-earlier .reading-earlier-item > .md') ?? '', /color:\s*var\(--ink-2\)/);
  assert.equal(T.whyListFailed, "Couldn't load earlier replies.");
  assert.equal(T.tryAgain, 'Try again');
  const why = fnSource('function whyBlock(');
  assert.match(why, /col\.append\(before, answer, after, toggle, earlier, listBox\);/, 'at the column\'s end');
  assert.match(why, /onclick: \(\) => \{ if \(!list\.reading && isIdNo\(qid\)\) readChats\(qid\)\.catch\(\(\) => \{\}\); \}/, 'one read per press, never two on their way');
  assert.match(why, /const failedRead = !list\.rows && !!list\.failed && !list\.failed\.isAuth;/, 'unknown, not none: only while no read has answered; a sign-out says nothing');
  assert.match(why, /if \(hadRetry && listBox\.hidden\) ask\.focus\(\{ preventScroll: true \}\);/);
  assert.doesNotMatch(why, /setTimeout\(\(\) => (?!copy\.say|more\()|setInterval|addEventListener/, 'no timer or listener of its own (but the earlier replies\' drawing chain, below)');
  assert.match(ruleBody('.why-list-line, .why-list-detail') ?? '', /color:\s*var\(--ink-2\);\s*font:\s*13px\/18px var\(--sans\)/);
  assert.match(ruleBody('.why-retry') ?? '', /min-height:\s*var\(--tap\)/);
});

test('the big list: what a paint derives from it is worked out once per list read and reply received (memoBy: the rows array by identity, the received replies by count); the why dialog draws its folded earlier replies only once they are opened, 8 at once and the rest 8 a timer turn (second fix)', () => {
  assert.match(app, /const memoBy = \(\) => \{\n\s*let keys = null;\n\s*let value;\n\s*return \(now, make\) => \{\n\s*if \(!keys \|\| keys\.length !== now\.length \|\| keys\.some\(\(k, i\) => k !== now\[i\]\)\) \{ keys = now; value = make\(\); \}\n\s*return value;/);
  assert.match(fnSource('function followUpBlock('), /return lineMemo\(\[listed, sent\.length, rootId\], \(\) => \{/);
  assert.match(fnSource('function whyBlock('), /if \(open && key !== earlierKey\) \{/);
  // Second fix of round C: opened, the first EARLIER_STEP (8) at once, the rest EARLIER_STEP a timer turn, appended under
  // them; a newer list (earlierRun) or the dialog's closing (sheet.alive) stops the chain; nothing is asked for.
  assert.match(app, /^const EARLIER_STEP = 8;$/m);
  const why = fnSource('function whyBlock(');
  assert.match(why, /const run = \+\+earlierRun;/);
  assert.match(why, /replace\(earlier, older\.slice\(0, EARLIER_STEP\)\.map\(item\)\);/);
  assert.match(why, /const more = \(from\) => \{\s*if \(run !== earlierRun \|\| !sheet\.alive\(\) \|\| from >= older\.length\) return;\s*earlier\.append\(\.\.\.older\.slice\(from, from \+ EARLIER_STEP\)\.map\(item\)\);\s*setTimeout\(\(\) => more\(from \+ EARLIER_STEP\), 0\);\s*\};/);
  assert.match(why, /if \(older\.length > EARLIER_STEP\) setTimeout\(\(\) => more\(EARLIER_STEP\), 0\);/);
  assert.doesNotMatch(why.slice(why.indexOf('const more = '), why.indexOf('toggle.hidden = ')), /\bapi\(|readChats\(/, 'no request');
  // Build 55-41: the offer windows' replies are worked out the same way (offerBlock), a fourth.
  assert.equal((app.match(/= memoBy\(\);/g) || []).length, 4, 'the line, the counts, the why replies, the offer replies');
});
