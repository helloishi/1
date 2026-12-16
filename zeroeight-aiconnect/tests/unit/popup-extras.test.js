// Build 55-39 P2: the answer popup's extras around the follow-up chat, as the design spec accepted on 13 Nov 2026 has
// them (docs/design-1.5.0/result.json, function "chat", sections HINTS and PDF AND COPY; boards ChartFollowups,
// ChatCase1, ChatCase2, Phone; owner's questions 3, 4, 14 and 15). The words (each in the spec's lists), the pure helper
// followUpCounts on the 1.5.1 sample and small cases, and the source rules that carry the decisions: the dash, the key,
// the position's count and the dot's name only in the popup (never on the main chart), from the question's rows already
// read (no request of their own, nothing while they are unknown); "This answer and its follow-ups" right after "This
// answer", for an answer with follow-ups; "Last N" / "All N" originals only with the cover line; "Copy list", "Copy
// original answer", "Copy reply"; the quiet line as plain text at the bottom of the left column. The screen itself:
// e2e/popup-extras-55-39.test.js. FRONT_DIR points the checks at another copy (a mutant or a deployed build).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const FRONT = process.env.FRONT_DIR
  ? pathToFileURL(path.resolve(process.env.FRONT_DIR) + path.sep)
  : new URL('../../ai-connect/', import.meta.url);
const { T, followUpCounts } = await import(new URL('texts.js', FRONT).href);
const TX = await import(new URL('texts.js', FRONT).href);
const css = fs.readFileSync(new URL('styles.css', FRONT), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const app = fs.readFileSync(new URL('app.js', FRONT), 'utf8');
const code = app.replace(/^\s*\/\/.*$/gm, '');
const C = fs.readFileSync(new URL('../../ai-connect/ai-connect-api-v2-contract-2.0.0-202612111640.txt', import.meta.url), 'utf8').split('\n');
const SAMPLE = JSON.parse(C.slice(723 - 1, 779).join('\n')); // GET /responses?question_id=5, c:723-779
const SPEC = JSON.parse(fs.readFileSync(new URL('../../docs/design-1.5.0/result.json', import.meta.url), 'utf8')).spec;
const CHAT = SPEC.functions.find((f) => f.fn === 'chat');
const WORDS = CHAT.words.join('\n');
const BOARD = (file) => SPEC.artboards.find((a) => a.file === file).brief;
// The source of a top-level function of app.js, up to the next line that closes one.
const fnSource = (head) => {
  const at = app.indexOf(head);
  assert.ok(at >= 0, `${head} found`);
  return app.slice(at, app.indexOf('\n}\n', at));
};
// The body of the rule whose selector is exactly `sel` in `src` (comments out).
const ruleBody = (sel, src = css) => {
  const esc = sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?:^|[}\\n])\\s*${esc}\\s*\\{([^{}]*)\\}`).exec(src)?.[1] ?? null;
};
const twoCols = css.slice(css.indexOf('@media (min-width: 840px) and (min-height: 600px)'));

test('words: the spec\'s, as approved (owner\'s questions 3, 4, 14 and 15): the position\'s count, the dot\'s name, the key, the PDF item and its cover line, Copy list / original / reply, the quiet line', () => {
  assert.deepEqual({
    pos1: T.stripPosition(5, 7, false, '7 Nov, 23:12') + T.posFollowUps(1), pos2: T.stripPosition(5, 7, false, '7 Nov, 23:12') + T.posFollowUps(2),
    sr1: T.posFollowUpsSr(1), sr2: T.posFollowUpsSr(2), dot1: T.dotFollowUps(1), dot2: T.dotFollowUps(2), key: T.followUpKey,
    pdf: T.pdfThread, cover: T.reportNoFollowUps, scope: T.reportScope('thread', 1), list: T.copyList, listed: T.copiedList,
    original: T.copyOriginal, reply: T.copyReply, replied: T.copiedReply, wrong: T.answerWrong,
  }, {
    pos1: 'Answer 5 of 7 · 7 Nov, 23:12 · 1 follow-up', pos2: 'Answer 5 of 7 · 7 Nov, 23:12 · 2 follow-ups',
    sr1: ', 1 follow-up', sr2: ', 2 follow-ups', dot1: ', 1 follow-up question', dot2: ', 2 follow-up questions', key: 'Has follow-ups',
    pdf: 'This answer and its follow-ups', cover: 'Follow-up questions are not included.', scope: 'This answer and its follow-ups',
    list: 'Copy list', listed: 'List copied.', original: 'Copy original answer', reply: 'Copy reply', replied: 'Reply copied.',
    wrong: 'Something looks wrong in this answer? Tell us at hello@zeroeight.app.',
  });
  // Each is in the spec's words for the chat (as listed, or as the piece the list composes)…
  for (const w of [T.stripPosition(5, 7, false, '7 Nov, 23:12') + T.posFollowUps(1), T.stripPosition(5, 7, false, '7 Nov, 23:12') + T.posFollowUps(2),
    `${T.dotFollowUps(2)} (dot name)`, `${T.followUpKey} (strip key)`, `${T.pdfThread} (Save as PDF menu)`, `${T.reportNoFollowUps} (PDF cover`,
    `${T.copyList} / ${T.copiedList}`, T.copyOriginal, T.copyReply, T.copiedReply, T.copyAnswer]) assert.ok(WORDS.includes(w), w);
  // …and the quiet line is owner's question 14's, word for word, on the board that places it.
  assert.ok(SPEC.ownerQuestions[14].q.includes(`‘${T.answerWrong}’`), 'owner\'s question 14');
  assert.ok(BOARD('ChatCase1.dc.html').includes(`‘${T.answerWrong}’`), 'board ChatCase1');
  assert.doesNotMatch(T.answerWrong, /https?:|mailto:/, 'plain text, no link');
  // "Summary copied." stays for "Summary of AI answers" (its Copy text); the popup's list says "List copied.".
  assert.equal(T.copiedSummary, 'Summary copied.');
  assert.equal(T.copySummary, undefined);
  // Not in the spec's lists (open for the owner): Copy reply without a clipboard, in the words of Copy answer's.
  assert.equal(T.copyFailReply, "Couldn't copy. The reply is selected, so you can copy it yourself.");
  assert.equal(T.copyFailAnswer.replace('answer', 'reply'), T.copyFailReply);
});

test('followUpCounts: each answer\'s follow-up turns (continue_chat rows, or rows without category; fix round C of 55-39: in all its threads, below); null before the rows are read (unknown is not none); on the 1.6.0 sample 89 has two (96, 97; in 1.5.1 97 said "summary" and was left out: such a row still is)', () => {
  assert.equal(followUpCounts(null, [1]), null);
  assert.equal(followUpCounts(undefined, [1]), null);
  assert.deepEqual([...followUpCounts([], [1, 2])], [[1, 0], [2, 0]]);
  assert.deepEqual([...followUpCounts(SAMPLE, [89, 96, 97, 1])], [[89, 2], [96, 1], [97, 0], [1, 0]]);
  const as151 = SAMPLE.map((x) => (x.id === 97 ? { ...x, category: 'summary' } : x)); // the 1.5.1 sample's row 97
  assert.deepEqual([...followUpCounts(as151, [89, 96, 97, 1])], [[89, 1], [96, 0], [97, 0], [1, 0]]);
  const r = (id, base, extra = {}) => ({ id, base_response_id: base, created_at: '2026-11-01T10:00:00Z', request_text: 'q', response_text: 'a', ...extra });
  const rows = [r(10, null, { category: 'question' }), r(11, 10), r(12, 11, { category: 'continue_chat' }), r(13, 10, { category: 'why_because' }),
    r(14, 10, { category: 'summary' }), r(20, null, { category: 'question' }), r(21, 20, { category: 'summary' })];
  assert.deepEqual([...followUpCounts(rows, [10, 11, 20, 'x', null])], [[10, 2], [11, 1], [20, 0], ['x', 0], [null, 0]]);
});

test('fix round C of 55-39: followUpCounts counts the follow-up turns of all the answer\'s threads, each once (two threads read "1 follow-up"); second fix: exactly the turns the popup lists — the shown line and every thread otherThreads lists (a branch off the shown line included; a branch inside another thread, which is not listed, not counted); a reply received here', () => {
  const { followUps, otherThreads } = TX;
  const r = (id, base, at, extra = {}) => ({ id, base_response_id: base, created_at: at, request_text: 'q', response_text: 'a', category: 'continue_chat', ...extra });
  // Answer 10: two threads (11 → 13, and 12, newer); 12 has a branch of its own (14, 15). Answer 20: one turn.
  const rows = [r(10, null, '2026-11-01T10:00:00Z', { category: 'question' }), r(11, 10, '2026-11-02T10:00:00Z'), r(12, 10, '2026-11-03T10:00:00Z'),
    r(13, 11, '2026-11-04T10:00:00Z'), r(14, 12, '2026-11-05T10:00:00Z'), r(15, 12, '2026-11-06T10:00:00Z'),
    r(20, null, '2026-11-01T10:00:00Z', { category: 'question' }), r(21, 20, '2026-11-02T10:00:00Z'), r(22, 20, '2026-11-03T10:00:00Z', { category: 'why_because' })];
  assert.equal(followUps(rows, 10).items.length, 2, 'the line shown: 12 → 15');
  assert.equal(otherThreads(rows, 10).length, 2, 'the other threads: 11 → 13, and 14');
  assert.deepEqual([...followUpCounts(rows, [10, 11, 12, 20, 21])], [[10, 5], [11, 1], [12, 2], [20, 1], [21, 0]], 'every turn, once');
  // The example of the audit: an answer with two threads of one question each says 2, not 1.
  const two = [r(1, null, '2026-11-01T10:00:00Z', { category: 'question' }), r(2, 1, '2026-11-02T10:00:00Z'), r(3, 1, '2026-11-03T10:00:00Z')];
  assert.deepEqual([followUps(two, 1).items.length, followUpCounts(two, [1]).get(1)], [1, 2]);
  // A reply received here (no category, no time yet) counts as the list's rows do; a cycle or a copy of an id counts once.
  assert.equal(followUpCounts([...two, { id: 4, base_response_id: 3, created_at: null, request_text: 'q', response_text: 'a' }], [1]).get(1), 3);
  assert.equal(followUpCounts([...two, r(2, 1, '2026-11-02T10:00:00Z'), r(5, 6, null), r(6, 5, null)], [1, 5]).get(1), 2);
  assert.equal(followUpCounts([r(5, 6, null), r(6, 5, null)], [5]).get(5), 1, 'a cycle: each other row once, never the answer itself');
  // Second fix of round C: 11's thread branches again (13 and 16, 16 newer): the popup lists 11 → 16 as the other thread
  // and never 13, so the count is what can be found there: the line (12 → 15) 2 + 11 → 16 2 + 14 1.
  const nested = [...rows, r(16, 11, '2026-11-07T10:00:00Z')];
  const shown = (id) => followUps(nested, id).items.length + otherThreads(nested, id).reduce((n, th) => n + th.items.length, 0);
  assert.deepEqual(otherThreads(nested, 10).map((th) => th.items.map((x) => x.id)), [[11, 16], [14]]);
  assert.deepEqual([followUpCounts(nested, [10]).get(10), shown(10)], [5, 5], 'the count is the listed turns');
  for (const id of [10, 11, 12, 13, 20]) assert.equal(followUpCounts(nested, [id]).get(id), shown(id), String(id));
});

test('app.js: the dash, the key, the count and the dot\'s name only in the popup\'s strip and position (never on the main chart), from the question\'s rows already read and the replies received here (no request of their own; nothing while unknown); redrawn when they change; nothing moves', () => {
  const open = fnSource('function openAnswer(');
  // Fix round C of 55-39: worked out once per list read, reply received and set of answers (memoBy), not per repaint.
  assert.match(open, /const fuCounts = \(\) => \{\s*const rows = isIdNo\(question\?\.id\) \? chatList\(question\.id\)\.rows : null;\s*if \(!rows\) return null;\s*const sent = chatSent\(question\.id\);\s*return fuMemo\(\[rows, sent\.length, state\.points, question\.id\], \(\) => followUpCounts\(\[\.\.\.rows, \.\.\.sent\], state\.points\.map\(\(p\) => p\.id\)\)\);\s*\};/);
  assert.doesNotMatch(open.slice(open.indexOf('const fuCounts'), open.indexOf('const fuCounts') + 400), /\bapi\(|readChats\(/, 'no request for the marks');
  assert.equal((code.match(/'fu-dash'/g) || []).length, 1, 'one place draws the dash');
  assert.ok(open.includes("'fu-dash'"), 'in the popup');
  assert.doesNotMatch(fnSource('export function positionChart('), /fu-dash|fuCounts|followUp/, 'never on the main chart');
  assert.doesNotMatch(fnSource('function multiChart('), /fu-dash|fuCounts|followUp/, 'never on the main chart (several assistants)');
  assert.match(open, /const edge = on \? L\.current\.ringR \+ 0\.75 : L\.r \+ \(c\.ranked \|\| c\.named \? 0 : 0\.75\);/, '3px under the dot, under the ring when open');
  assert.match(open, /svg\('rect', \{ class: 'fu-halo', x: c\.cx - 6, y: c\.cy \+ edge \+ 2, width: 12, height: 4 \}\)/);
  assert.match(open, /svg\('rect', \{ class: 'fu-mark', x: c\.cx - 5, y: c\.cy \+ edge \+ 3, width: 10, height: 2 \}\)/);
  assert.match(open, /fuKey\.classList\.toggle\('is-on', !!counts && state\.points\.some\(\(p\) => counts\.get\(p\.id\) > 0\)\);/);
  assert.match(open, /const fuKey = h\('p', \{ class: 'fu-key', 'aria-hidden': 'true' \}/, 'a legend: the names and the position say it in words');
  assert.match(open, /fu \? \[' ', h\('span', \{ class: 'pos-fu', 'aria-hidden': 'true' \}, T\.posFollowUps\(fu\)\.trimStart\(\)\)\] : null/);
  assert.equal(T.posFollowUps(2), ` ${T.posFollowUps(2).trimStart()}`, 'the space drawn before the count is the one the words start with');
  assert.match(open, /pos\.querySelector\('\.pos-zone'\)\.textContent = ` \$\{zoneText\(p\.created_at\)\}\$\{fu \? T\.posFollowUpsSr\(fu\) : ''\}\$\{pos === posBtn \? T\.posChoose : ''\}`;/, 'read after the zone');
  // Redrawn by the page's AI state (the list read, a reply come): popupView compares the counts it drew with.
  assert.match(fnSource('  function popupView() {'), /const fu = state\.mode === 'points' && stripSvg \? fuSig\(fuCounts\(\)\) : stripFu;\s*if \(w !== stripWait \|\| fu !== stripFu\)/);
});

test('app.js: Save as PDF — "This answer and its follow-ups" right after "This answer", only for an answer with follow-ups; it prints them after the full answer (buildReport kind "thread"); "Last N" / "All N" originals only, the cover line when any of their answers has follow-ups or the list is unread', () => {
  const open = fnSource('function openAnswer(');
  assert.match(open, /const items = \[\['this', 1, T\.pdfThis\]\];\s*(?:\/\/.*\n\s*)*if \(fuCounts\(\)\?\.get\(current\(\)\?\.id\) > 0\) items\.push\(\['thread', 1, T\.pdfThread\]\);\s*if \(n >= 14\)/);
  assert.match(open, /const thread = kind === 'thread' && known \? followUps\(known, current\(\)\.id\)\.items : null;/);
  assert.match(open, /const leftOut = !one && \(!known \|\| pts\.some\(\(p\) => followUps\(known, p\.id\)\.items\.length > 0\)\);/, 'unknown is not none');
  const report = fnSource('function buildReport(');
  assert.match(report, /leftOut \? h\('p', \{ class: 'pr-cover-note' \}, T\.reportNoFollowUps\) : null/);
  assert.match(report, /kind === 'thread' && thread\?\.length \? followUpsReport\(thread\) : null/, 'after the full answer, for "thread" only');
  assert.match(report, /const single = kind === 'this' \|\| kind === 'thread';/, 'one answer: no cover');
  assert.match(report, /mdView\(mdBlocks\(x\.response_text\), \{ headBase: 5, lines: true \}\)/, 'the reply as the popup draws it');
});

test('app.js: Copy — "Copy list" (class copy-summary kept), "Copy original answer" while the answer has follow-ups, "Copy reply" on each reply\'s heading (its reply only, plainAnswer), one "Copied" at a time; the quiet line is plain text at the end of the left column', () => {
  const open = fnSource('function openAnswer(');
  assert.match(open, /const copySumBtn = copyBtn\(T\.copyList, 'copy-summary', \(\) => copyNow\('summary'\)\);/);
  assert.match(open, /const label = original \? T\.copyOriginal : T\.copyAnswer;/);
  assert.match(app, /parts\.copyAnswer\(turns > 0\);/, 'case 2 (the column\'s title counts the same turns)');
  assert.match(app, /h\('div', \{ class: 'chat-turn-head' \}, title, copy\)/);
  assert.match(app, /'data-label': T\.copyReply, onclick: \(\) => parts\.copyReply\(copy, row, reply\)/);
  assert.match(open, /what === 'reply' \? plainAnswer\(reply\.row\.response_text\)/);
  assert.match(open, /for \(const b of \[copySumBtn, copyAnsBtn, \.\.\.chatBox\.querySelectorAll\('\.copy-btn'\)\]\) b\.firstChild\.textContent = b\.dataset\.label;/);
  assert.match(open, /say\(what === 'reply' \? T\.copiedReply : what === 'answer' \? T\.copiedAnswer : T\.copiedList\);/);
  assert.match(open, /const wrongLine = h\('p', \{ class: 'answer-wrong' \}, T\.answerWrong\);/, 'plain text: no link, no button');
  assert.match(open, /kicker, findingsBox, listHead, listBody, wrongLine\);/, 'the left column\'s last child');
});

test('styles.css: 8px kept under the strip\'s band and an 80px strip row; the key keeps its line (visibility); the dash in ink on a white halo, never pressed; the position has room for the count in two columns; the quiet line 12/16 ink-3, sticky at the bottom of the left column in two columns with the column\'s scroll-padding', () => {
  assert.match(ruleBody('.strip-box'), /padding-bottom:\s*8px/);
  assert.match(ruleBody('.answer-nav'), /min-height:\s*80px/);
  assert.match(ruleBody('.fu-key'), /visibility:\s*hidden/);
  assert.match(ruleBody('.fu-key.is-on'), /visibility:\s*visible/);
  assert.match(ruleBody('.fu-key'), /font:\s*12px\/16px var\(--sans\)/);
  assert.match(ruleBody('.fu-key'), /color:\s*var\(--ink-2\)/);
  assert.match(ruleBody('.fu-key-mark'), /width:\s*10px/);
  assert.match(ruleBody('.fu-key-mark'), /border-top:\s*2px solid var\(--ink\)/);
  assert.match(ruleBody('.strip .fu-mark'), /fill:\s*var\(--ink\)/);
  assert.match(ruleBody('.strip .fu-halo'), /fill:\s*var\(--surface\)/);
  assert.match(ruleBody('.strip .fu-dash'), /pointer-events:\s*none/);
  assert.doesNotMatch(css.match(/[^{}]*fu-[^{}]*\{[^{}]*\}/g).join('\n'), /--accent/, 'the accent is for "your business" only');
  assert.match(ruleBody('.answer-pos', twoCols), /min-width:\s*27em/);
  const wrong = ruleBody('.answer-wrong');
  for (const re of [/font:\s*12px\/16px var\(--sans\)/, /color:\s*var\(--ink-3\)/]) assert.match(wrong, re);
  const pinned = ruleBody('.answer-col-list > .answer-wrong', twoCols);
  for (const re of [/position:\s*sticky/, /bottom:\s*0/, /background:\s*var\(--surface\)/, /border-top:\s*1px solid var\(--hairline\)/, /margin:\s*auto -24px 0/]) assert.match(pinned, re);
  assert.match(ruleBody('.answer-col-list', twoCols), /scroll-padding-bottom:\s*56px/);
  assert.match(ruleBody('.answer-col-list', twoCols), /display:\s*flex; flex-direction:\s*column/);
});
