// Owner's decision 77 (11 Nov 2026, contract 1.5.0, package P6 of build 55-36): the Insights menu frame. Its words, and
// the style rules that carry the decision: the menu shown whenever a business is open (no longer "only while it holds
// the card"; not drawn only with no item at all), the page moved right of it and of whichever panel is open beside it
// (one at a time), and the wide reading dialog (wider than the sheets, a fixed height from 600 × 500, a full-screen
// sheet under that). "Summary of AI answers" (79, decided on 12 Nov 2026; build 55-37 P7) shows whenever a question is
// chosen (tests/unit/summary.test.js, e2e/summary.test.js); the why item (81 revised, on backend 94) reads "Why am I
// not in AI answers?" and shows only while step 4 shows answers and none gives the business a position (noneRanked).
// The screen itself: e2e/insights-menu.test.js.
// FRONT_DIR points the checks at another copy (a mutant or a deployed build), as in static.test.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const FRONT = process.env.FRONT_DIR
  ? pathToFileURL(path.resolve(process.env.FRONT_DIR) + path.sep)
  : new URL('../../ai-connect/', import.meta.url);
const { T, noneRanked } = await import(new URL('texts.js', FRONT).href);
const css = fs.readFileSync(new URL('styles.css', FRONT), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const app = fs.readFileSync(new URL('app.js', FRONT), 'utf8');
// The analytics_data sample of the contract (c:1182-1201), read from the text by line number: answers 1 (2nd), 6 (1st)
// and 7 (named, min_position null).
const C = fs.readFileSync(new URL('../../ai-connect/ai-connect-api-v2-contract-2.0.0-202612111640.txt', import.meta.url), 'utf8').split('\n');
const POINTS = JSON.parse(C.slice(1182 - 1, 1201).join('\n'));

// The body of the rule whose selector is exactly `sel` (comments out), searched from `from` (an @media head) on.
const ruleBody = (sel, from = '') => {
  const start = from ? css.indexOf(from) : 0;
  assert.ok(start >= 0, `${from} found`);
  const esc = sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?:^|[}\\n])\\s*${esc}\\s*\\{([^{}]*)\\}`).exec(css.slice(start))?.[1] ?? null;
};

test('words: the why item in the owner\'s words (decision 81 revised, evening), after "Insights", "Suggested from AI answers" and "Summary of AI answers" (decision 79, build 55-37)', () => {
  assert.equal(T.sideTitle, 'Insights');
  assert.equal(T.suggestTitle, 'Suggested from AI answers');
  assert.equal(T.insightSummary, 'Summary of AI answers');
  assert.equal(T.insightWhy, 'Why am I not in AI answers?');
});

test('noneRanked (decision 81 revised; backend 94 "позиций нет"): answers there and none with a position — the contract sample c:1182-1201', () => {
  assert.deepEqual(POINTS.map((p) => [p.id, p.min_position]), [[1, 2], [6, 1], [7, null]], 'the sample as read');
  assert.equal(noneRanked(POINTS), false, 'a 2nd and a 1st place');
  assert.equal(noneRanked([POINTS[2]]), true, 'named without a place gives no position');
  assert.equal(noneRanked([POINTS[2], { ...POINTS[2], id: 8, mentions_count: 0 }]), true, 'not named either');
  assert.equal(noneRanked([POINTS[2], POINTS[1]]), false, 'one ranked answer is enough');
  // isRanked's rule (the chart's, the popup's): min_position a number ≥ 1.
  assert.equal(noneRanked([{ ...POINTS[2], min_position: 0 }]), true);
  assert.equal(noneRanked([{ ...POINTS[2], min_position: '1' }]), true, 'a string is no position (as the chart draws it)');
  for (const none of [[], null, undefined, {}, 'x']) assert.equal(noneRanked(none), false, `no answers: ${JSON.stringify(none)}`);
});

// "From your website" (the design spec of 13 Nov 2026, function "webOfferings"; behind WEB_OFFERINGS in texts.js) is one
// more item of the menu (section.web-card): it counts as an item in the same rules (with the gate false it is never
// drawn, so the rules work as before).
test('styles.css: the menu is hidden only with no item at all (not "only while it holds the card"); the page moves right of it, and of an open side-block', () => {
  assert.equal(ruleBody('.side:not(:has(.suggest-card))'), null, '55-32\'s rule is gone');
  assert.match(ruleBody('.side:not(:has(.suggest-card, .web-card, .facts-card, .side-reader:not([hidden])))') ?? '', /display:\s*none/);
  const wide = '@media (min-width: 1024px) {\n  :root { --side-w';
  assert.match(ruleBody('.app:has(> .side :is(.suggest-card, .web-card, .facts-card, .side-reader:not([hidden])))', wide) ?? '', /--side-now:\s*var\(--side-w\);\s*margin-left:\s*max\(var\(--side-now\)/);
  assert.match(ruleBody('.app:has(> .side .side-block.is-open)', wide) ?? '', /--side-now:\s*calc\(var\(--side-w\) \+ var\(--panel-w\)\)/);
  assert.equal(ruleBody('.app:has(> .side .suggest-card.is-open)'), null, 'the panel rule is the generic one');
});

// Review of P6's evening rework (12 Nov 2026): every load in step 4 hid the why item, and with no card the whole menu
// and the page's shift with it (the page slid under the pointer and back); the readers' list stayed with no item shown
// ("list, 0 items" after the card). The screen itself: e2e/insights-menu.test.js.
test('styles.css and app.js: an item shown before is held, unseen, while step 4 waits for answers (its loading line, a loading compare row); a list with no item shown is not drawn, one whose items are all held is not read', () => {
  assert.match(ruleBody('.side-reader.is-held') ?? '', /visibility:\s*hidden/);
  assert.match(ruleBody('.side-items:not(:has(.side-reader:not([hidden])))') ?? '', /display:\s*none/);
  assert.match(ruleBody('.side-items:not(:has(.side-reader:not([hidden], .is-held)))') ?? '', /visibility:\s*hidden/);
  const sync = app.slice(app.indexOf('const syncReaders = ('), app.indexOf('const openReader = ('));
  assert.match(sync, /row\.classList\.toggle\('is-held', stepWaiting && !on && !row\.hidden\);\s*if \(!row\.classList\.contains\('is-held'\)\) row\.hidden = !on;/);
  const draw = app.slice(app.indexOf('const drawChart = ('), app.indexOf('const showCell = ('));
  assert.ok(draw.indexOf('stepWaiting = false;') < draw.indexOf('const settle = ('), 'reset with every drawing');
  const loading = draw.slice(draw.indexOf('const loadingLine = ('), draw.indexOf('const failed = ('));
  assert.match(loading, /stepWaiting = true;\s*syncReaders\(\);/);
  assert.match(draw, /stepWaiting = rows\.some\(\(r\) => r\.state === 'loading'\);\s*settle\(/);
});

test('styles.css: the reading dialog is wider than the sheets and of a fixed height only from 600 × 500 (a full-screen sheet under it, as the sheets); build 55-39 P3 (owner\'s question 5): from 840 × 600 the answer popup\'s 95% frame', () => {
  const body = ruleBody('.reading-dialog', '@media (min-width: 600px) and (min-height: 500px) {\n  .reading-dialog');
  assert.match(body ?? '', /width:\s*min\(1200px, 100% - 48px\)/);
  assert.match(body ?? '', /height:\s*88dvh/);
  // Nowhere else: a rule outside that block would override the phone's full-screen sheet. Fix round B of 55-39: one more
  // .reading-dialog rule, under 840 × 600, sets only its scroll-padding-top (the sticky head, WCAG 2.4.11), never a size.
  const others = [...css.matchAll(/(?:^|[}\n])\s*\.reading-dialog\s*\{([^}]*)\}/g)].map((m) => m[1].trim());
  assert.equal(others.length, 2);
  assert.deepEqual(others.filter((x) => !/width|height/.test(x)), ['scroll-padding-top: calc(var(--head-h, 52px) + 8px);']);
  const frame = ruleBody('.sheet-dialog.reading-dialog', '@media (min-width: 840px) and (min-height: 600px) {\n  .sheet-dialog.reading-dialog');
  assert.match(frame ?? '', /width:\s*95vw;\s*height:\s*95vh;\s*height:\s*95dvh;/, 'the same 95% as .answer-dialog from 840 × 600');
  assert.equal([...css.matchAll(/(^|[}\n])\s*\.sheet-dialog\.reading-dialog\s*\{/g)].length, 1, 'only in that block');
});

test('app.js: the reader items (the summary item whenever a question is chosen, decision 79; the why item shown by noneRanked of what step 4 shows), each opening readingDialog (a sheetDialog) that sends nothing itself', () => {
  assert.ok(app.includes("{ key: 'why', title: T.insightWhy, shown: () => noneRanked(stepAnswers), mark: () => whyMark(sel.question?.id), marks: [T.whyAskingMark, T.whyReadyMark], fill: (sheet, base) => whyBlock(sheet, base.question, whyContext(base)) }"),
    'the why item, its rule, its mark (build 55-39 P3), its possible marks (P4: the widest reserved) and its block (P9: the question its dialog names; P3: the chart line and the links)');
  const rows = app.slice(app.indexOf('const readerRows = ['), app.indexOf('].map((block) =>', app.indexOf('const readerRows = [')));
  assert.ok(rows.indexOf("key: 'summary'") >= 0 && rows.indexOf("key: 'summary'") < rows.indexOf("key: 'why'"), 'decision 77: the summary item before the why item');
  // The rule is read once step 4 has drawn its final state, never at the start of a drawing.
  const draw = app.slice(app.indexOf('const drawChart = ('), app.indexOf('const showCell = ('));
  assert.ok(draw.length > 1000, 'drawChart found');
  assert.match(draw, /const settle = \([^)]*\) => \{[^}]*syncReaders\(\);/, 'settle() syncs the items');
  assert.ok(draw.indexOf('stepAnswers = null;') < draw.indexOf('const settle = ('), 'reset before any state is drawn');
  assert.equal((draw.match(/stepAnswers = (?!null)/g) || []).length, 2, 'set by the two chart branches only');
  const fn = app.slice(app.indexOf('function readingDialog('), app.indexOf('\n}\n', app.indexOf('function readingDialog(')));
  assert.match(fn, /const sheet = sheetDialog\(\{[^]*\n  return sheet;$/, 'fix round B of 55-39: the sheet, then its head\'s height kept in --head-h');
  assert.doesNotMatch(fn, /\bapi\(/, 'no request in the frame');
});
