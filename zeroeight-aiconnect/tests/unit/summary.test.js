// Owner's decision 79, as decided on 12 Nov 2026 (package P7 of build 55-37); contract 2.0.0 c:191-197, c:287-288,
// c:375-377, c:1036-1058; the backend's answer 95 (11 Nov 2026, evening). The words of "Summary of AI answers", the pure
// helpers of texts.js (the rows of GET /summaries for a question, which one is finished, the latest one, the POST's id,
// the GET's path as the samples write it) and the source rules that carry the decision: one GET path and one POST,
// flat (backend 87), from one place each; the background checks as a setTimeout chain of 2 minutes that stops with the
// screen and at 30 minutes; module memory, never storage; the item first among the readers, shown whenever a question
// is chosen. The screen itself: e2e/summary.test.js. FRONT_DIR points the checks at another copy (a mutant or a
// deployed build), as in static.test.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const FRONT = process.env.FRONT_DIR
  ? pathToFileURL(path.resolve(process.env.FRONT_DIR) + path.sep)
  : new URL('../../ai-connect/', import.meta.url);
const { T, summaryRows, finishedSummary, latestSummary, createdSummaryId, summaryListPath, summariesPath, summaryById } = await import(new URL('texts.js', FRONT).href);
const css = fs.readFileSync(new URL('styles.css', FRONT), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const app = fs.readFileSync(new URL('app.js', FRONT), 'utf8');
const code = app.replace(/\/\/.*$/gm, '');
const C = fs.readFileSync(new URL('../../ai-connect/ai-connect-api-v2-contract-2.0.0-202612111640.txt', import.meta.url), 'utf8').split('\n');
const c = (n) => C[n - 1];
const SAMPLE = () => JSON.parse(C.slice(1037 - 1, 1058).join('\n')); // the summaries sample, c:1037-1058 of 2.0.0
// The body of the rule whose selector is exactly `sel` (comments out).
const ruleBody = (sel) => {
  const esc = sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?:^|[}\\n])\\s*${esc}\\s*\\{([^{}]*)\\}`).exec(css)?.[1] ?? null;
};
// The source of a top-level function of app.js, up to the next line that closes one.
const fnSource = (head) => {
  const at = app.indexOf(head);
  assert.ok(at >= 0, `${head} found`);
  return app.slice(at, app.indexOf('\n}\n', at));
};

test('words (decision 79): the item, its marks, the dialog\'s words; no time promised; the owner\'s "Not ready yet" and "Check again"', () => {
  assert.equal(T.insightSummary, 'Summary of AI answers');
  assert.equal(T.insightSummary + T.summaryWritingMark, 'Summary of AI answers · writing…');
  assert.equal(T.insightSummary + T.summaryReadyMark, 'Summary of AI answers · ready');
  assert.deepEqual([T.summaryMake, T.summaryMakeNew, T.summaryCheckAgain, T.summaryCopy], ['Make a summary', 'Make a new summary', 'Check again', 'Copy text']);
  assert.equal(T.summaryNotReady, 'Not ready yet.');
  assert.equal(T.summaryWriting, 'Writing a new summary… This can take a while.');
  for (const words of [T.summaryWriting, T.summaryLoading, T.summaryArrived, T.summaryNone, T.summaryCheckFailed]) {
    assert.doesNotMatch(words, /\d|minute|second|hour/i, `no duration promised: ${words}`);
  }
  assert.equal(T.summaryMade('21 Oct 2026, 22:16 (BST)'), 'Made 21 Oct 2026, 22:16 (BST)');
  assert.notEqual(T.summaryCopy, T.copyList, 'not the popup\'s "Copy list" (its "Copy summary" until build 55-39 P2)');
});

test('summaryRows / finishedSummary / latestSummary on the sample c:1037-1058 and around it: the question\'s rows of the right shape; finished = a response with a text; latest = the newest created_at among the finished (one that does not parse is the oldest, a tie goes to the larger id)', () => {
  assert.equal(c(1036), '/api/v2/summaries?question_id=5');
  const data = SAMPLE();
  const [s] = data;
  assert.deepEqual(summaryRows(data, 5).map((r) => r.id), [2]);
  assert.equal(finishedSummary(s), true);
  assert.equal(latestSummary(data, 5), s, 'the row as it is');
  assert.equal(latestSummary(data, 4), null, 'another question');
  const at = (id, created, text = `# ${id}`, extra = {}) => ({ ...s, id, created_at: created, response: { ...s.response, id: id + 100, response_text: text }, ...extra });
  const rows = [
    at(3, '2026-11-10T09:00:00Z'),
    at(4, '2026-11-12T09:00:00Z', ' \n '), // newest, but nothing to show
    at(5, '2026-11-11T09:00:00Z'),
    at(6, 'not a date'),
    at(7, '2026-11-11T09:00:00Z'), // the same time as 5: the larger id
    { ...at(8, '2026-11-13T09:00:00Z'), question_id: 6 }, // another question
    { ...at(9, '2026-11-14T09:00:00Z'), response: null },
    { ...at(10, '2026-11-15T09:00:00Z'), response: { ...s.response, response_text: null } },
    null, 'x', [], { id: '11', question_id: 5, response: null },
  ];
  assert.deepEqual(summaryRows(rows, 5).map((r) => r.id), [3, 4, 5, 6, 7, 9, 10]);
  assert.equal(latestSummary(rows, 5).id, 7);
  assert.equal(latestSummary(rows.filter((r) => r?.id !== 7 && r?.id !== 5 && r?.id !== 3), 5).id, 6, 'an unparsed created_at still counts, as the oldest');
  for (const r of [rows[1], rows[6], rows[7], { id: 1 }, null, 'x']) assert.equal(finishedSummary(r), false, JSON.stringify(r));
  for (const d of [null, undefined, {}, 'x']) { assert.deepEqual(summaryRows(d, 5), []); assert.equal(latestSummary(d, 5), null); }
  assert.deepEqual(summaryRows(rows, '5'), [], 'an integer question only');
  // summaryById keeps its rule (build 55-35): the row with that id among the question's rows of the right shape.
  assert.equal(summaryById(rows, 5, 4), rows[1]);
  assert.equal(summaryById(rows, 5, 8), null);
});

test('createdSummaryId (c:377 "{:id} для созданной и запрошенной summary") and summaryListPath (c:377, c:1036): an id only when it is a safe integer above 0', () => {
  assert.ok(c(377).startsWith('в ответе отдается {:id} для созданной и запрошенной summary'));
  assert.equal(createdSummaryId({ id: 3 }), 3);
  assert.equal(createdSummaryId({ id: 3, response_id: null }), 3);
  for (const d of [{ id: '3' }, { id: 0 }, { id: -1 }, { id: 1.5 }, { id: 2 ** 53 }, {}, null, [], 'x', [{ id: 3 }]]) assert.equal(createdSummaryId(d), null, JSON.stringify(d));
  assert.equal(summaryListPath(5), '/summaries?question_id=5');
  assert.equal(`/api/v2${summaryListPath(5)}`, c(1036), 'as the sample writes it');
  assert.ok(c(377).includes(`/api/v2${summaryListPath(5).replace('=5', '=<5>')}`), 'and as c:377 does');
  for (const id of [0, -1, 1.5, '5', null, undefined, NaN, 2 ** 53]) assert.equal(summaryListPath(id), null, String(id));
  assert.equal(summariesPath(), '/summaries', 'the POST\'s path has no query');
});

test('app.js: one GET (readSummaries) and one POST (makeSummary, the flat body {question_id}, backend 87), each from one place; nothing while one is on its way; 401 / 403 left to api.js', () => {
  assert.equal((app.match(/summaryListPath\(/g) || []).length, 1, 'one place builds the GET');
  assert.equal((app.match(/summariesPath\(\)/g) || []).length, 1, 'one place sends the POST');
  assert.doesNotMatch(code, /['"`]\/summaries/, 'never a hand-written path');
  const read = fnSource('async function readSummaries(');
  assert.match(read, /if \(!path \|\| s\.reading\) return;\s*s\.reading = true;/, 'never two on their way for one question');
  assert.match(read, /await api\('GET', path\)/);
  assert.match(read, /s\.rows = summaryRows\(data, qid\);/);
  assert.match(read, /summaryById\(s\.rows, qid, p\.id\)/, 'recognised by the id its POST returned (c:377 "выбирать там по :id")');
  assert.match(read, /if \(finishedSummary\(row\)\)/);
  assert.match(read, /p\.checked - p\.at >= SUMMARY_LIMIT_MS\) p\.late = true;/);
  assert.match(read, /if \(err\?\.isAuth\) return;/);
  const make = fnSource('async function makeSummary(');
  assert.match(make, /if \(s\.posting \|\| \(s\.pending && !s\.pending\.late\) \|\| !Number\.isSafeInteger\(qid\) \|\| qid <= 0\) return;/, 'locked while one is being written; an id only');
  assert.match(make, /api\('POST', summariesPath\(\), \{ question_id: qid \}\)/, 'flat: never {"summary": {…}}');
  assert.match(make, /id = createdSummaryId\(data\);/);
  assert.ok(make.indexOf('s.posting = true;') < make.indexOf("api('POST'"), 'locked before it is sent');
  assert.doesNotMatch(make, /ai\.busy/, 'not one of the page\'s synchronous AI calls');
});

test('app.js: the background checks — a setTimeout chain of 2 minutes (never setInterval, nothing on focus or visibility), late at 30 minutes, stopped on a switch and with the screen (ctx.onCleanup), following the question chosen in step 2', () => {
  assert.match(app, /^const SUMMARY_EVERY_MS = 2 \* 60 \* 1000;$/m);
  assert.match(app, /^const SUMMARY_LIMIT_MS = 30 \* 60 \* 1000;$/m);
  assert.doesNotMatch(code, /setInterval|visibilitychange|addEventListener\(\s*['"](?:focus|focusin|blur|pageshow|online)['"]/);
  const watch = fnSource('function summaryWatch(');
  assert.match(watch, /if \(!ctx\.alive\(\) \|\| !p \|\| p\.late\) return stop\(\);\s*if \(timer \|\| s\.reading\) return;/, 'one at a time; none once there or late');
  assert.match(watch, /timer = setTimeout\(/);
  assert.match(watch, /\(p\.checked \?\? p\.at\) \+ SUMMARY_EVERY_MS - Date\.now\(\)/, '2 minutes after the POST or the last read');
  assert.match(watch, /if \(id === qid\) return;\s*stop\(\);/, 'another question stops them');
  assert.match(watch, /Date\.now\(\) - p\.at >= SUMMARY_LIMIT_MS\) \{\s*p\.late = true;/, 'back after 30 minutes: late, no check');
  assert.match(watch, /ctx\.onCleanup\(\(\) => \{ stop\(\); sums\.views\.delete\(sync\); qid = null; \}\);/);
  const sync = app.slice(app.indexOf('const syncReaders = ('), app.indexOf('const openReader = ('));
  assert.match(sync, /summaryChecks\.follow\(sel\.question\?\.id \?\? null\);/);
  assert.ok(app.includes('const summaryChecks = summaryWatch(ctx);'));
});

test('app.js: the summary block and item — module memory (never storage), drawn with mdView, the item first among the readers and shown whenever a question is chosen, its mark from summaryMark', () => {
  assert.match(app, /^const sums = \{ byQ: new Map\(\), views: new Set\(\) \};$/m, 'module memory: until the page is reloaded');
  const block = fnSource('function summaryBlock(');
  assert.match(block, /const qid = question\.id;/);
  assert.match(block, /mdView\(mdBlocks\(latest\.response\.response_text\)\)/);
  // Build 55-39 P3 (owner's question 7): the finished summaries of the same GET, newest first; [0] is latestSummary's.
  assert.match(block, /const all = listed \? finishedSummaries\(s\.rows, qid\) : \[\];\s*const latest = all\[0\] \?\? null;\s*const older = all\.slice\(1\);/);
  assert.match(block, /whenLong\(latest\.response\.created_at\)/, 'when it was written (backend 95)');
  assert.match(block, /mdView\(mdBlocks\(r\.response\.response_text\), \{ headBase: 4 \}\)/, 'an earlier one under its own "Made …" heading');
  assert.doesNotMatch(block, /request_text|\.from\b|\.to\b/, 'from, to and the prompt never shown');
  assert.match(block, /navigator\.clipboard\?\.writeText/);
  assert.match(block, /mdPlain\(at\.response\.response_text\)/);
  assert.doesNotMatch(block, /\bapi\(|setAttribute\('style'|\.disabled\s*=/, 'no request of its own; aria-disabled, never disabled');
  // Build 55-39 P4 (function "menuIA", the status grammar): the item also lists its possible marks, whose widest keeps
  // its width reserved.
  // Build 55-41, step 3: the block gets the page's GET /llms and step 3's names for the dateline's " · by <assistant>".
  assert.ok(app.includes("{ key: 'summary', title: T.insightSummary, shown: () => true, mark: () => summaryMark(sel.question?.id), marks: [T.summaryWritingMark, T.summaryReadyMark, T.summaryNotReadyMark], fill: (sheet, base) => summaryBlock(sheet, base.question, { llms, nameOf }) },"));
  const mark = app.slice(app.indexOf('const summaryMark = ('), app.indexOf('};', app.indexOf('const summaryMark = (')));
  // Build 55-39 P3 (the design spec, function "summary"): " · not ready yet" once it is late.
  assert.match(mark, /s\.posting \|\| \(s\.pending && !s\.pending\.late\) \? T\.summaryWritingMark : s\.ready \? T\.summaryReadyMark\s*: s\.pending\?\.late \? T\.summaryNotReadyMark : ''/);
});

// Build 55-39 P3 (the design spec, function "summary"): Make sits in the rail (outlined) or under "none yet" (primary);
// Check again in the band; the owner's words in red in the band (the old .sum-actions row and its rules are gone).
test('styles.css: Make and Check again 44px, grey on tint while locked (aria-disabled, ink-2: AA); hidden parts and empty lines take no room; the owner\'s words in red in the band; the mark quieter than the item', () => {
  assert.match(ruleBody('.reading-band .button-inline') ?? '', /min-height:\s*var\(--tap\)/);
  assert.match(ruleBody('.reading-rail-row .button') ?? '', /min-height:\s*var\(--tap\)/);
  assert.match(ruleBody('.sum-none-box .sum-make') ?? '', /min-height:\s*var\(--tap\)/);
  assert.match(ruleBody('.reading-dialog .button[aria-disabled="true"]') ?? '', /background:\s*var\(--tint\);[^}]*color:\s*var\(--ink-2\)/);
  assert.match(ruleBody('.reading-band .button-secondary[aria-disabled="true"]') ?? '', /color:\s*var\(--ink-2\)/);
  assert.match(ruleBody('.reading-band > p:empty, .reading-band > [hidden]') ?? '', /display:\s*none/);
  assert.match(ruleBody('.reading-band.is-idle') ?? '', /min-height:\s*0;\s*padding:\s*0;\s*border:\s*0/);
  assert.match(ruleBody('.reading-band > .why-error, .reading-band > .sum-error') ?? '', /color:\s*var\(--error\)/);
  assert.match(ruleBody('.sum-none-box[hidden], .sum-dateline[hidden]') ?? '', /display:\s*none/);
  assert.match(ruleBody('.side-item-mark') ?? '', /color:\s*var\(--ink-2\)/);
});
