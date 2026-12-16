// Build 55-39 P3: "Why am I not in AI answers?" and "Summary of AI answers" as the design spec accepted on 13 Nov 2026
// draws them (docs/design-1.5.0/result.json, functions "why" and "summary"; owner's questions 5, 6, 7 and 15), with
// contract 1.5.1's category (owner's decisions of 13 Nov 2026). The words against the spec's own lists, the pure helpers
// of texts.js (whyReplies: the question's stored why_because rows and the replies received here; finishedSummaries:
// the earlier summaries of the same GET), and the source and style rules that carry the decisions. The screens:
// e2e/why.test.js, e2e/summary.test.js, e2e/why-summary-55-39.test.js. FRONT_DIR points the checks at another copy.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const FRONT = process.env.FRONT_DIR
  ? pathToFileURL(path.resolve(process.env.FRONT_DIR) + path.sep)
  : new URL('../../ai-connect/', import.meta.url);
const { T, whyReplies, finishedSummaries, latestSummary, andList } = await import(new URL('texts.js', FRONT).href);
const css = fs.readFileSync(new URL('styles.css', FRONT), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const app = fs.readFileSync(new URL('app.js', FRONT), 'utf8');
const code = app.replace(/\/\/.*$/gm, '');
const SPEC = JSON.parse(fs.readFileSync(new URL('../../docs/design-1.5.0/result.json', import.meta.url), 'utf8')).spec;
const C = fs.readFileSync(new URL('../../ai-connect/ai-connect-api-v2-contract-2.0.0-202612111640.txt', import.meta.url), 'utf8').split('\n');
const RESPONSES = JSON.parse(C.slice(723 - 1, 779).join('\n')); // the GET /responses sample, c:723-779 of 2.0.0
const words = (fn) => SPEC.functions.find((f) => f.fn === fn).words;
const fnSource = (head) => {
  const at = app.indexOf(head);
  assert.ok(at >= 0, `${head} found`);
  return app.slice(at, app.indexOf('\n}\n', at));
};
// The body of the rule whose selector is exactly `sel` (comments out), searched from `from` (an @media head) on.
const ruleBody = (sel, from = '') => {
  const start = from ? css.indexOf(from) : 0;
  assert.ok(start >= 0, `${from} found`);
  const esc = sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?:^|[}\\n])\\s*${esc}\\s*\\{([^{}]*)\\}`).exec(css.slice(start))?.[1] ?? null;
};

test('words (owner\'s question 15, approved as listed): every word of the spec\'s "why" list, the chart lines and intros built from their parts', () => {
  const list = words('why');
  const have = new Set([
    T.insightWhy,
    T.whyChartNone('Claude', 'The Petersham Hotel', 6, 'its', T.periodAll),
    T.whyChartNamed('Claude', 'The Petersham Hotel', 2, 6, 'its', T.periodAll),
    T.whyChartNone(andList(['ChatGPT', 'Claude']), 'The Petersham Hotel', 11, 'their', T.period30),
    T.whyIntroNone('The Petersham Hotel'), T.whyIntroUnranked('The Petersham Hotel'),
    T.whyAsk, T.whyAskAgain, T.summaryCopy, T.whyCopied, T.whyNote,
    [T.whyReply(2), T.chatSessionTime('14:22'), T.whyNewest].join(' · '), [T.whyReply(1), T.chatSessionTime('13:05')].join(' · '),
    T.whyEarlier(1), T.whyFooter, T.editOffer, T.createQuestion, T.whyWaiting, T.whyAnswered, T.aiWaitOther,
    T.whyAskingMark.trim(), T.whyReadyMark.trim(), T.aiFailed,
  ]);
  for (const w of list) assert.ok(have.has(w), `"${w}" is built word for word`);
  assert.equal(andList(['ChatGPT', 'Claude', 'Grok']), 'ChatGPT, Claude and Grok', 'three or more: the spec\'s "ChatGPT, Claude and Grok"');
  // Not in the spec (open for the owner): one answer, and the copy fallback.
  assert.equal(T.whyChartNone('Claude', 'WOLK', 1, 'its', 'All'), 'On the chart: Claude gave WOLK no position in its 1 answer (All).');
  assert.equal(T.whyChartNamed('Claude', 'WOLK', 1, 1, 'its', 'All'), 'On the chart: Claude named WOLK in its 1 answer but never gave it a place in a list (All).');
  assert.equal(T.copyFailText, 'Couldn\'t copy. The text is selected below, so you can copy it yourself.');
});

test('words (owner\'s question 15): every word of the spec\'s "summary" list except the later freshness line; "MADE" is "Made" in capitals by CSS', () => {
  const when = '10 Nov 2026, 10:55 (GMT)';
  const have = new Set([
    T.insightSummary, T.summaryWritingMark, T.summaryReadyMark, T.summaryNotReadyMark, T.summaryMadeTitle.toUpperCase(), T.summaryMade(when),
    T.summaryNote, T.summaryEarlier(2), `${T.summaryPrevious} · ${T.summaryMade(when)}`, T.summaryNone, T.summaryNoneMore, T.summaryMake,
    T.summaryMakeNew, T.summaryStarting, T.summaryWriting, T.summaryCloseNote, T.summaryStarted('14:20'), T.summaryArrived,
    T.summaryReadySay, T.summaryNotReady, T.summaryCheckAgain, T.summaryNotReadyMore, T.summaryLoading, T.summaryCouldntLoad,
    T.tryAgain, T.summaryCheckFailed, T.summaryCopy, T.scrollSideways,
  ]);
  for (const w of words('summary')) {
    if (/\(later\)$/.test(w)) continue; // "Since this summary was requested…": later, once the backend states the scope
    const bare = w.replace(/ \((screen readers, once|phone)\)$/, '');
    assert.ok(have.has(bare), `"${bare}" is built word for word`);
  }
  assert.match(ruleBody('.switch-label, .col-title, .chart-title, .mentions-title') ?? '', /text-transform:\s*uppercase/, '.col-title draws the capitals');
});

test('whyReplies (contract 1.5.1\'s category): only the question\'s "why_because" rows with a text, oldest first by created_at then id; then the replies received here no read has listed, in the order they came; a listed one keeps its row and the press\'s time; the 1.5.1 sample has none', () => {
  assert.deepEqual(whyReplies(RESPONSES, 5), [], 'c:723-779: question, continue_chat and summary rows only');
  const row = (id, at, extra = {}) => ({ id, base_response_id: null, created_at: at, request_text: 'P', response_text: `t${id}`, question_id: 5, llm_id: 1, category: 'why_because', ...extra });
  const rows = [
    row(3, '2026-11-13T10:00:00Z'), row(1, '2026-11-12T10:00:00Z'), row(2, '2026-11-13T10:00:00Z'), row(9, 'not a time'),
    row(4, '2026-11-14T10:00:00Z', { response_text: ' \n' }), row(5, '2026-11-14T10:00:00Z', { response_text: null }),
    row(6, '2026-11-14T10:00:00Z', { question_id: 6 }), row(7, '2026-11-14T10:00:00Z', { category: 'continue_chat' }),
    row(8, '2026-11-14T10:00:00Z', { category: null }), row(10, '2026-11-14T10:00:00Z', { category: undefined }), row(11, '2026-11-14T10:00:00Z', { category: 'summary' }),
    row(3, '2026-11-20T10:00:00Z', { response_text: 'a second copy' }), { id: 'x' }, null, row(12, '2026-11-14T11:00:00Z', { question_id: undefined }),
  ];
  assert.deepEqual(whyReplies(rows, 5).map((x) => x.id), [9, 1, 2, 3, 12], 'a time that does not parse first; a tie by id; the first copy; a row naming no question counts (the read was for this one)');
  assert.deepEqual(whyReplies(rows, 5)[1], { id: 1, response_text: 't1', created_at: '2026-11-12T10:00:00Z', at: null });
  const got = [{ id: 21, response_text: 'here 1', at: 100 }, { id: 2, response_text: 't2', at: 50 }, { id: 22, response_text: 'here 2', at: 200 }, { id: 23, response_text: ' ', at: 300 }];
  assert.deepEqual(whyReplies(rows, 5, got).map((x) => [x.id, x.created_at, x.at]),
    [[9, 'not a time', null], [1, '2026-11-12T10:00:00Z', null], [2, '2026-11-13T10:00:00Z', 50], [3, '2026-11-13T10:00:00Z', null], [12, '2026-11-14T11:00:00Z', null], [21, null, 100], [22, null, 200]],
    'a listed reply keeps its row (and the press\'s time); the others follow, blank ones left out');
  assert.deepEqual(whyReplies(null, 5, got).map((x) => x.id), [21, 2, 22], 'no read yet: the replies of this page');
  assert.deepEqual(whyReplies('x', 5, 'y'), []);
  // Fix round A of 55-39: a reply received here stays a why reply of this question whatever its listed copy says (no
  // category, another category, another question: the sample's row-97 pattern, backend question 100); that copy gives
  // it its created_at, and its text when it has some. A listed row the page did not receive is still filtered.
  const mine = [{ id: 555, response_text: 'from the call', at: 7 }, { id: 556, response_text: 'second', at: 8 }, { id: 557, response_text: 'third', at: 9 }];
  const relabelled = [row(555, '2026-11-13T09:00:00Z', { category: null }), row(556, '2026-11-13T10:00:00Z', { category: 'summary', response_text: '  ' }),
    row(557, '2026-11-13T11:00:00Z', { question_id: 6 }), row(558, '2026-11-13T12:00:00Z', { category: null })];
  assert.deepEqual(whyReplies(relabelled, 5, mine), [
    { id: 555, response_text: 't555', created_at: '2026-11-13T09:00:00Z', at: 7 },
    { id: 556, response_text: 'second', created_at: '2026-11-13T10:00:00Z', at: 8 },
    { id: 557, response_text: 't557', created_at: '2026-11-13T11:00:00Z', at: 9 },
  ], 'kept, with the listed time; 558 (not received here, no category) left out');
  assert.deepEqual(whyReplies([row(555, '2026-11-13T09:00:00Z', { category: null })], 5, []), [], 'without the call: not a why reply');
});

test('finishedSummaries (owner\'s question 7): the finished rows of the question, newest first in latestSummary\'s order, so [0] is latestSummary\'s; the rest are the earlier ones', () => {
  const r = (id, at, text = `s${id}`, qid = 5) => ({ id, question_id: qid, response_id: id + 100, created_at: at, from: null,
    response: { id: id + 100, base_response_id: null, created_at: at, request_text: 'p', response_text: text }, to: null, updated_at: at });
  const rows = [r(1, '2026-11-01T10:00:00Z'), r(4, '2026-11-08T10:00:00Z'), r(3, '2026-11-08T10:00:00Z'), r(2, 'bad'), r(5, '2026-11-12T10:00:00Z', ' '), r(6, '2026-11-13T10:00:00Z', 'x', 7), { id: 9 }];
  assert.deepEqual(finishedSummaries(rows, 5).map((x) => x.id), [4, 3, 1, 2], 'newest first; a tie: the larger id; an unparsed time last; unfinished and other questions left out');
  assert.equal(finishedSummaries(rows, 5)[0], latestSummary(rows, 5));
  for (let seed = 1; seed <= 50; seed += 1) {
    const list = Array.from({ length: 6 }, (_, i) => r((seed * 7 + i * 13) % 17, ['2026-11-01T10:00:00Z', '2026-11-02T10:00:00Z', 'bad', '2026-11-01T10:00:00Z'][(seed + i) % 4], i % 5 === 4 ? '' : 't'));
    assert.equal(finishedSummaries(list, 5)[0] ?? null, latestSummary(list, 5), `seed ${seed}`);
  }
  assert.deepEqual(finishedSummaries(null, 5), []);
});

test('app.js: the why block — the list read on the press only when never read (P1\'s cache), the column drawn as "nothing asked" meanwhile (fix round A of 55-39: never held empty), the replies kept and folded, the chart line a snapshot of step 4, the item\'s marks; nothing on hover or focus, no timers of its own', () => {
  const block = fnSource('function whyBlock(');
  assert.match(block, /if \(isIdNo\(qid\) && !list\.rows && !list\.reading && !list\.checkedAt\) readChats\(qid\)\.catch\(\(\) => \{\}\);/);
  // Fix round A of 55-39 (was: "const holding = …; before.hidden = holding || !!newest": nothing offered while the list
  // was on its way): the intro and "Ask AI why" until a reply is known, the list's or this page's.
  assert.doesNotMatch(block, /holding/);
  // Fix round C of 55-39: worked out once per list read and reply received (memoBy), not on every repaint.
  assert.match(block, /const replies = repliesMemo\(\[list\.rows, st\.got\.length\], \(\) => whyReplies\(list\.rows, qid, st\.got\)\);/);
  assert.match(block, /before\.hidden = !!newest;/, 'the intro and Ask while the list is on its way');
  assert.match(block, /const older = replies\.slice\(0, -1\)\.map\(\(r, i\) => \(\{ r, n: i \+ 1 \}\)\)\.reverse\(\);/, 'the earlier ones newest first, numbered oldest first');
  assert.match(block, /replies\.length > 1 \? h\('span', \{ class: 'reading-newest' \}, T\.whyNewest\) : null/, '"newest" from two replies');
  assert.match(block, /if \(newest\) placeKeep\(ask, railRow, copy\.row\); else placeKeep\(ask, before\);/, 'Ask moves to the rail with the first reply, the focus kept');
  assert.match(block, /onclick: \(\) => \{ sheet\.dialog\.close\(\); onCreate\(\); \}/, '"Create a question" closes the dialog first');
  // Second fix of round C of 55-39: besides the copy label's 2 s timer, the earlier replies' drawing chain (EARLIER_STEP
  // a timer turn once opened; no request, stopped by a newer list or the dialog's closing): fix-c-55-39.test.js.
  assert.doesNotMatch(block, /setTimeout\(\(\) => (?!copy\.say|more\()|setInterval|addEventListener|localStorage|sessionStorage/, 'only the copy label\'s 2 s timer and the drawing chain');
  const ctx = app.slice(app.indexOf('const whyContext = ('), app.indexOf('const readerRows = ['));
  assert.match(ctx, /const pts = Array\.isArray\(stepAnswers\) \? stepAnswers : \[\];/);
  assert.match(ctx, /const names = stepLlms\.map\(\(l\) => nameOf\(l\)\);/);
  assert.match(ctx, /period === 7 \? T\.period7 : period === 30 \? T\.period30 : T\.periodAll/);
  assert.match(ctx, /offersHref: paths\.offers\(base\.place\.id\)/);
  const draw = app.slice(app.indexOf('const drawChart = ('), app.indexOf('const showCell = ('));
  assert.match(draw, /stepAnswers = points;\s*stepLlms = \[llm\];/);
  assert.match(draw, /stepAnswers = drawn\.flatMap\(\(r\) => r\.pts\);\s*stepLlms = drawn\.map\(\(r\) => r\.llm\);/);
  assert.match(app, /^const whyMark = \(qid\) => \(ai\.busy\?\.kind === 'why' && ai\.busy\.questionId === qid \? T\.whyAskingMark : ai\.why\.get\(qid\)\?\.ready \? T\.whyReadyMark : ''\);$/m);
  const marks = app.slice(app.indexOf('const paintMarks = ('), app.indexOf('const syncReaders = ('));
  assert.match(marks, /if \(block\.key === 'summary' && mark === T\.summaryReadyMark && !row\.hidden\) ready = T\.summaryReadySay;/, 'only the summary is read out');
  assert.match(marks, /ai\.views\.add\(paintMarks\);/);
  assert.match(marks, /ctx\.onCleanup\(\(\) => \{ sums\.views\.delete\(paintMarks\); ai\.views\.delete\(paintMarks\); \}\);/);
});

test('app.js: the summary block — the earlier summaries from the same GET (no request of their own), the rail and the band, "Started" from the press, "Starting…", "· not ready yet"; the phone\'s table hint measured with a ResizeObserver and a scroll listener only', () => {
  const block = fnSource('function summaryBlock(');
  assert.equal((block.match(/readSummaries\(/g) || []).length, 3, 'the first read, Check again, Try again: no read for the earlier ones');
  assert.match(block, /say\(make, s\.posting \? T\.summaryStarting : latest \? T\.summaryMakeNew : T\.summaryMake\);/);
  assert.match(block, /say\(wait, writing \? `\$\{T\.summaryWriting\} \$\{T\.summaryCloseNote\}` : late \? T\.summaryNotReady : ''\);/);
  assert.match(block, /T\.summaryStarted\(timeOf\(new Date\(s\.started\)\)\)/);
  // Build 55-41, step 3: "Made …" may end " · by <assistant>" (byLine); "Previous summary · " goes in front while writing.
  assert.match(block, /const made = when \? `\$\{T\.summaryMade\(when\)\}\$\{byLine\(latest\.response\)\}` : '';\s*say\(dateline, made \? \(writing \? `\$\{T\.summaryPrevious\} · \$\{made\}` : made\) : ''\);/);
  assert.match(block, /status\.textContent = T\.summaryArrived;/, 'read out by a polite status; the band clears');
  assert.match(block, /if \(latest\) placeKeep\(make, railRow, copy\.row\); else placeKeep\(make, noneBox\);/);
  assert.doesNotMatch(block, /\bapi\(|setInterval|localStorage|sessionStorage|setAttribute\('style'/);
  assert.match(fnSource('async function makeSummary('), /s\.posting = true;\s*s\.started = Date\.now\(\);/);
  const hints = fnSource('function sideHints(');
  assert.match(hints, /new ResizeObserver\(\(\) => sync\(\)\)/);
  assert.deepEqual([...hints.matchAll(/addEventListener\('(\w+)'/g)].map((m) => m[1]), ['scroll'], 'a scroll listener only (never hover or focus)');
  assert.match(hints, /h\('p', \{ class: 'md-scroll-hint', 'aria-hidden': 'true' \}, T\.scrollSideways\)/);
  assert.doesNotMatch(code, /setInterval/);
});

test('styles.css (owner\'s question 5): from 840 × 600 the 95% frame, centred, its body scrolling on its own (its sr-only lines inside it) as a centred 220 + 40 + 680 grid with a sticky rail; under it one column with only the head sticking; "Copy text" in the head from 600px, in the rail\'s row on a phone; the owner\'s words in red; the phone\'s table hint', () => {
  const two = '@media (min-width: 840px) and (min-height: 600px) {\n  .sheet-dialog.reading-dialog';
  assert.match(ruleBody('.sheet-dialog.reading-dialog', two) ?? '', /width:\s*95vw;\s*height:\s*95vh;\s*height:\s*95dvh;\s*max-height:\s*none;\s*margin:\s*auto;\s*overflow:\s*hidden;/);
  assert.match(ruleBody('.reading-dialog > .sheet-body', two) ?? '', /position:\s*relative;[^}]*flex:\s*1 1 auto;\s*min-height:\s*0;[^}]*overflow-y:\s*auto;/);
  assert.match(ruleBody('.reading-grid', two) ?? '', /grid-template-columns:\s*220px minmax\(0, 680px\);\s*column-gap:\s*40px;\s*justify-content:\s*center;/);
  assert.match(ruleBody('.reading-rail', two) ?? '', /position:\s*sticky;\s*top:\s*0;/);
  assert.match(ruleBody('.reading-col', two) ?? '', /grid-column:\s*2;/, 'the column keeps its track while the rail is empty');
  const one = '@media (max-width: 839px), (max-height: 599px) {';
  assert.match(ruleBody('.reading-dialog .sheet-top', one) ?? '', /position:\s*static;\s*display:\s*contents;/);
  assert.match(ruleBody('.reading-dialog .dialog-head', one) ?? '', /position:\s*sticky;\s*top:\s*0;/);
  assert.match(ruleBody('.reading-col') ?? '', /max-width:\s*680px;/);
  assert.match(ruleBody('.reading-dialog .dialog-head .copy-btn.reading-copy-head', '@media (max-width: 599px) {\n  .md-table.is-cut') ?? '', /display:\s*none;/);
  assert.match(ruleBody('.reading-rail-row .reading-copy-row', '@media (min-width: 600px) {\n  .reading-rail-row') ?? '', /display:\s*none;/);
  assert.match(ruleBody('.reading-band > .why-error, .reading-band > .sum-error') ?? '', /color:\s*var\(--error\)/);
  assert.match(ruleBody('.md-scroll-hint') ?? '', /display:\s*none;/, 'the hint shows on a phone only');
  assert.match(ruleBody('.md-table.is-cut:not(.is-end)', '@media (max-width: 599px) {\n  .md-table.is-cut') ?? '', /mask-image:\s*linear-gradient\(to right, #000 calc\(100% - 24px\), transparent\)/);
  assert.match(ruleBody('.reading-newest') ?? '', /color:\s*var\(--ink\);\s*font-weight:\s*600;/, '"newest" in ink 600, never the accent');
});
