// Owner's decision 80 (11 Nov 2026), package P8 of build 55-37, reshaped in build 55-39 P1 by the design spec the owner
// accepted on 13 Nov 2026 (docs/design-1.5.0/result.json, function "chat"; owner's questions 0, 1, 2, 15) and the
// owner's decisions of 13 Nov 2026 (contract 1.5.1's category) and 14 Nov 2026 (the late reply); contract c:279-280,
// c:358-360, c:720-785; the backend's answers 87 and 92/93 of 11 Nov 2026. The words of the chat (the spec's, approved
// as listed), the pure helpers (responseListPath, followUps, followUpReply, isChatRow) on the c:723-779 sample and small
// cases, and the source rules that carry the decisions: one flat POST /responses/:id/continue_chat from one place,
// sharing the page-wide ai.busy with the why block, aborted by "Stop waiting"; one GET /responses?question_id= from
// one place, never two on their way, read when the popup first opens for the question; the late-reply checks as a
// setTimeout chain of 2 minutes for up to 30, stopped with the popup; ⌘/Ctrl+Enter sends, Enter is a new line; the
// navigation free while a reply is awaited (only Save as PDF of that answer waits); Find over the replies, the plates
// on the original only. The screen itself: e2e/follow-up.test.js and e2e/chat-55-39.test.js. FRONT_DIR points the
// checks at another copy (a mutant or a deployed build), as in static.test.js.
//
// Updated in 55-39 P1 to the new decisions (not deleted): the words test (decision 80's "Follow-up questions",
// "Earlier follow-ups", "Follow-up question", "Ask a follow-up question", "Send again" and the lost / not-found lines
// are gone: the spec's words instead), the 1.5.1 test (followUps now reads category: 97 "summary" leaves the line),
// followUpReply on the sample (97 is no reply any more; the 1.5.0 rows without category still give it), the source
// rules (Enter no longer sends; the GET is read on opening, no longer on a press; Stop waiting aborts; the navigation is
// no longer locked), the styles (the composer replaces the old form).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const FRONT = process.env.FRONT_DIR
  ? pathToFileURL(path.resolve(process.env.FRONT_DIR) + path.sep)
  : new URL('../../ai-connect/', import.meta.url);
const { T, responseListPath, followUps, followUpReply, continueChatPath, isChatRow, otherThreads } = await import(new URL('texts.js', FRONT).href);
const css = fs.readFileSync(new URL('styles.css', FRONT), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const app = fs.readFileSync(new URL('app.js', FRONT), 'utf8');
const api = fs.readFileSync(new URL('api.js', FRONT), 'utf8');
const code = app.replace(/^\s*\/\/.*$/gm, '');
const C = fs.readFileSync(new URL('../../ai-connect/ai-connect-api-v2-contract-2.0.0-202612111640.txt', import.meta.url), 'utf8').split('\n');
const c = (n) => C[n - 1];
const SAMPLE = JSON.parse(C.slice(723 - 1, 779).join('\n')); // GET /responses?question_id=5, c:723-779
const BARE = SAMPLE.map(({ question_id, offering_id, llm_id, category, ...rest }) => rest); // the same rows as 1.5.0 gave them
// The 1.5.1 sample's reading of row 97 ("summary", backend question 100), kept as a row of another category.
const AS_151 = SAMPLE.map((x) => (x.id === 97 ? { ...x, category: 'summary' } : x));
const SPEC = JSON.parse(fs.readFileSync(new URL('../../docs/design-1.5.0/result.json', import.meta.url), 'utf8')).spec;
const CHAT_WORDS = SPEC.functions.find((f) => f.fn === 'chat').words;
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

test('words: the design spec\'s, as approved (owner\'s question 15): the composer, the head, the turns, the states; decision 80\'s replaced words are gone; never "You asked", no time promised', () => {
  const who = 'ChatGPT · gpt-4o';
  const words = {
    ask: T.chatAsk, another: T.chatAskAnother, jump: T.chatJumpAsk, jumpAnother: T.chatJumpAskAnother, jump1: T.chatJumpCount(1), jump2: T.chatJumpCount(2),
    note: T.chatNote(who), noteThread: T.chatNoteThread(who), placeholder: T.chatPlaceholder, send: T.chatSend, mac: T.chatKeysMac, keys: T.chatKeysOther,
    type: T.chatTypeQuestion, full: T.fullAnswerTitle, col1: T.chatColTitle(1), col2: T.chatColTitle(2), first: T.chatJumpFirst, nav: T.chatNavLabel(2),
    navOriginal: T.chatNavOriginal, nav1: T.chatNavTurn(1, false), nav2: T.chatNavTurn(2, true), many: T.chatNavMany, num: T.chatNavNumber(4, true),
    find: T.findLabelThread, original: T.chatOriginal, onChart: T.chatOnChart, section: T.chatSection, sectionNote: T.chatSectionNote, turn: T.chatTurn(3),
    newest: T.chatNewest, session: T.chatSessionTime('14:22'), from: T.chatReplyFrom(who), kicker: T.chatKicker, kickerNote: T.chatKickerNote,
    loading: T.chatListLoading, checking: T.chatListChecking, failed: T.chatListFailed, waitingTurn: T.chatWaitingTurn, asking: T.chatAsking('ChatGPT'),
    waitingNote: T.chatWaitingNote('ChatGPT'), stop: T.chatStop, stoppedTurn: T.chatStoppedTurn, stopped: T.chatStoppedLine, check: T.chatCheck,
    checkFirst: T.chatCheckFirst, noReply: T.chatNoReplyYet('ChatGPT'), noReplyTurn: T.chatNoReplyTurn, checkFailed: T.chatCheckFailed,
    replied: T.chatReplied('ChatGPT'), newestLink: T.chatNewestLink, notAnswered: T.chatNotAnswered, other: T.aiWaitOther, dot: T.dotWaiting,
  };
  assert.deepEqual(words, {
    ask: 'Ask a follow-up', another: 'Ask another follow-up', jump: 'Ask a follow-up ↓', jumpAnother: 'Ask another follow-up ↓', jump1: '1 follow-up ↓', jump2: '2 follow-ups ↓',
    note: 'ChatGPT · gpt-4o replies with this answer in mind. Follow-ups don\'t change the chart.',
    noteThread: 'ChatGPT · gpt-4o replies with the whole conversation in mind. Follow-ups don\'t change the chart.',
    placeholder: 'e.g. Which of these are open late on Fridays?', send: 'Send', mac: '⌘↵', keys: 'Ctrl ↵', other: 'Waiting for another AI answer…',
    type: 'Type a question.', full: 'Full answer', col1: 'Answer and 1 follow-up', col2: 'Answer and 2 follow-ups', first: 'Follow-up 1 ↓',
    nav: 'Conversation: answer and 2 follow-ups', navOriginal: 'Original answer', nav1: 'Follow-up 1', nav2: 'Follow-up 2 (newest)', many: 'Follow-ups',
    num: '4 (newest)', find: 'Search the answer and follow-ups', original: 'Original answer', onChart: 'on the chart', section: 'Follow-ups',
    sectionNote: 'Not checked for businesses · not on the chart', turn: 'Follow-up 3', newest: 'newest', session: 'today, 14:22 (this session)',
    from: 'Reply from ChatGPT · gpt-4o', kicker: 'From the original answer', kickerNote: 'Follow-up replies aren\'t checked for businesses and don\'t change the chart.',
    loading: 'Looking for follow-ups…', checking: 'Checking for earlier follow-ups…', failed: 'Couldn\'t load follow-ups.', waitingTurn: 'waiting for the reply',
    asking: 'Asking ChatGPT… This can take a while.', waitingNote: 'Waiting for ChatGPT\'s reply…', stop: 'Stop waiting', stoppedTurn: 'stopped waiting',
    stopped: 'Stopped waiting. The reply may still come.', check: 'Check for the reply', checkFirst: 'Check for the reply first.',
    noReply: 'No reply has come yet. Sending again asks ChatGPT once more.', noReplyTurn: 'no reply yet', checkFailed: 'Couldn\'t check for the reply.',
    replied: 'ChatGPT replied.', newestLink: 'Newest follow-up ↓', notAnswered: 'not answered', dot: ', waiting for a reply',
  });
  assert.equal(T.chatKeysOther, 'Ctrl ↵');
  // Owner's rule of 6 Dec 2026 (every example London, no hotel words): the spec's "rooms with a river view" example is replaced.
  assert.doesNotMatch(T.chatPlaceholder, /room|hotel|guest/i);
  // Every word built here is in the spec's list of the chat's words (as listed, or as the piece the list composes).
  const listed = CHAT_WORDS.join('\n');
  for (const w of [T.chatAsk, T.chatAskAnother, T.chatJumpAsk, T.chatJumpAskAnother, T.chatNote('ChatGPT · gpt-4o'), T.chatNoteThread('ChatGPT · gpt-4o'),
    T.chatTypeQuestion, T.chatJumpFirst, T.chatNavLabel(2), T.findLabelThread, T.chatSectionNote, T.chatReplyFrom('ChatGPT · gpt-4o'),
    T.chatListLoading, T.chatListChecking, T.chatListFailed, T.chatAsking('ChatGPT'), T.chatWaitingNote('ChatGPT'), T.chatStoppedLine, T.chatCheckFirst,
    T.chatNoReplyYet('ChatGPT'), T.chatCheckFailed, T.chatNewestLink, T.aiWaitOther, T.aiFailed, `${T.chatColTitle(1)}`.toUpperCase(), T.chatAsk.toUpperCase(),
    T.chatKicker.toUpperCase(), T.chatKickerNote, `${T.chatTurn(3)} · ${T.chatNotAnswered}`, `${T.chatTurn(3)} · ${T.chatStoppedTurn}`, `${T.chatTurn(3)} · ${T.chatNoReplyTurn}`,
    `${T.chatTurn(3)} · ${T.chatSessionTime('14:31')} · ${T.chatWaitingTurn}`, `${T.chatNavOriginal} · ${T.chatNavTurn(1, false)} · ${T.chatNavTurn(2, true)}`,
    `${T.chatNavOriginal} · ${T.chatNavMany} 1 2 3 ${T.chatNavNumber(4, true)}`, `${T.chatOriginal} · 7 Nov, 23:12 · ${T.chatOnChart}`, `${T.chatSection} · 1`.toUpperCase()]) {
    assert.ok(listed.includes(w), w);
  }
  // Decision 80's words that the spec replaced are gone (owner's question 15), and so are the ones it has no place for.
  for (const k of ['chatTitle', 'chatEarlier', 'chatLoading', 'chatCouldntLoad', 'chatNone', 'chatAsked', 'chatField', 'chatWaiting', 'chatStopped',
    'chatRepliedAbove', 'chatLost', 'chatNotFound', 'chatSendAgain', 'chatBranched']) assert.equal(T[k], undefined, k);
  // Fix round A of 55-39: the spec's state "Branches in old data" in place of build 55-37's chatBranched, as listed.
  assert.ok(listed.includes(`${T.chatOtherThread(1, '9 Nov')} ${T.chatShowIt}`));
  assert.deepEqual([T.chatOtherThread(1, '9 Nov'), T.chatOtherThread(3, '9 Nov 2025'), T.chatOtherThread(2, ''), T.chatShowIt],
    ['This answer has another follow-up thread (1 question, 9 Nov).', 'This answer has another follow-up thread (3 questions, 9 Nov 2025).',
      'This answer has another follow-up thread (2 questions).', 'Show it']);
  for (const [k, v] of Object.entries(T)) {
    if (!/^chat/.test(k)) continue;
    const s = typeof v === 'function' ? String(v('X', true)) : v;
    assert.doesNotMatch(s, /\byou asked\b|minute|second|hour/i, k);
  }
  assert.match(T.aiFailed, /^Something went wrong\. Please email us at hello@zeroeight\.app/);
});

test('responseListPath (c:720 "/api/v2/responses?question_id=5"): as the sample writes it; a safe integer above 0 only. continueChatPath (c:280): a response id', () => {
  assert.equal(`/api/v2${responseListPath(5)}`, c(720).split(' ')[0], '1.6.0: the label goes on with " (стандарт)"');
  for (const id of [0, -1, 1.5, '5', null, undefined, NaN, 2 ** 53]) assert.equal(responseListPath(id), null, String(id));
  assert.equal(continueChatPath(97), '/responses/97/continue_chat');
  assert.equal(c(358), 'POST /api/v2/responses/:id/continue_chat');
  assert.equal(c(359), '    :message *обязательно');
  assert.equal(c(360), 'в ответе отдается {:id, :response_text} полученного ответа');
});

// Contract 1.5.1 (13 Nov 2026): the rows carry question_id, llm_id and category (1.6.0: and offering_id;
// c:730-733 … c:774-777; the values c:780-785). Owner's decisions of 13 Nov 2026: the follow-up line takes only
// "continue_chat" rows; a row without category (an older backend) keeps the base_response_id rule. 1.6.0: the
// sample's 97 says "continue_chat" (in 1.5.1 "summary": backend question 100, settled by the text), so the sample's
// line is 89 → 96 → 97; the 1.5.1 reading (AS_151) shows that a row of another category still leaves the line.
test('category: the line takes only continue_chat rows — on the 1.6.0 sample 89 → 96 → 97; a row of another category (the 1.5.1 sample\'s 97, "summary") is left out; the same rows without category (1.5.0) give 89 → 96 → 97', () => {
  assert.deepEqual(SAMPLE.map((r) => [r.id, r.base_response_id, r.category, r.llm_id]),
    [[88, null, 'question', 1], [90, null, 'question', 2], [89, null, 'question', 3], [96, 89, 'continue_chat', 1], [97, 96, 'continue_chat', 1]]);
  assert.deepEqual(c(779), ']');
  assert.deepEqual(C.slice(780 - 1, 785).map((l) => l.trim()), ['*category может быть:', 'question', 'continue_chat', 'why_because', 'existing_offering', 'weighted_offering']);
  const before = JSON.stringify(SAMPLE);
  assert.deepEqual(followUps(SAMPLE, 89), { items: [SAMPLE[3], SAMPLE[4]], branched: false });
  assert.equal(followUps(SAMPLE, 89).items[0], SAMPLE[3], 'the rows as they are');
  assert.deepEqual(followUps(SAMPLE, 96), { items: [SAMPLE[4]], branched: false });
  assert.deepEqual(followUps(AS_151, 89), { items: [SAMPLE[3]], branched: false }, 'the 1.5.1 reading: 97 ("summary") leaves the line');
  assert.deepEqual(followUps(AS_151, 96), { items: [], branched: false });
  assert.deepEqual(followUps(BARE, 89).items.map((r) => r.id), [96, 97], 'no category: the base_response_id rule');
  assert.equal(followUps(BARE, 89).items[1].request_text, 'Да я один в горы');
  for (const id of [88, 90, 97, 12345]) assert.deepEqual(followUps(SAMPLE, id), { items: [], branched: false }, String(id));
  assert.equal(JSON.stringify(SAMPLE), before, 'nothing is changed');
});

test('isChatRow: "continue_chat", or no category at all (absent or null); question, summary, why_because and anything else are not follow-ups', () => {
  for (const x of [{ id: 1 }, { id: 1, category: null }, { id: 1, category: 'continue_chat' }]) assert.equal(isChatRow(x), true, JSON.stringify(x));
  for (const x of [{ id: 1, category: 'question' }, { id: 1, category: 'summary' }, { id: 1, category: 'why_because' }, { id: 1, category: 'Continue_chat' },
    { id: 1, category: '' }, { id: 1, category: 5 }, null, 'x', []]) assert.equal(isChatRow(x), false, JSON.stringify(x));
  const r = (id, base, category, at = '2026-11-12T10:00:00Z') => ({ id, base_response_id: base, created_at: at, request_text: `q${id}`, response_text: `a${id}`, category });
  // A why_because and a summary answer of the question, newer than everything: on no line, whatever they continue.
  const rows = [r(1, null, 'question'), r(2, 1, 'continue_chat'), r(3, 2, 'why_because', '2026-11-13T00:00:00Z'), r(4, 1, 'summary', '2026-11-14T00:00:00Z'), r(5, 2, null, '2026-11-12T11:00:00Z')];
  assert.deepEqual(followUps(rows, 1).items.map((x) => x.id), [2, 5], 'the newer summary row is no branch; a row without category goes on the line');
  assert.equal(followUps(rows, 1).branched, false);
  assert.equal(followUpReply(rows, 2, 'q3'), null, 'a why_because row is never taken as a lost reply');
  assert.equal(followUpReply(rows, 1, 'q4'), null, 'nor a summary row');
  assert.equal(followUpReply(rows, 2, 'q5').id, 5);
  // Fix round A of 55-39 (was: "an id given twice keeps its first row: a list row that says "summary" is not made a
  // follow-up by a later copy"): a reply this page received from continue_chat (no category; it comes after the list's
  // rows) stays on the line when a later read lists its id under another category (the sample's row-97 pattern,
  // backend question 100), with that row's created_at; a later copy that is no follow-up still changes nothing.
  const sentCopy = { id: 9, base_response_id: 1, created_at: null, request_text: 'q9', response_text: 'a9', at: 1 };
  assert.deepEqual(followUps([r(9, 1, 'summary'), sentCopy], 1).items, [{ ...sentCopy, created_at: '2026-11-12T10:00:00Z' }]);
  assert.deepEqual(followUps([r(9, 1, 'summary'), r(9, 1, null)], 1).items.map((x) => [x.id, x.created_at]), [[9, '2026-11-12T10:00:00Z']]);
  assert.deepEqual(followUps([r(9, 1, null), r(9, 1, 'summary')], 1).items.map((x) => [x.id, x.category]), [[9, null]], 'a follow-up first copy is kept');
  assert.deepEqual(followUps([r(9, 1, 'summary'), r(9, 1, 'why_because')], 1).items, [], 'two copies that are no follow-up: none');
  assert.deepEqual(followUps([sentCopy, r(9, 1, 'summary')], 1).items, [sentCopy], 'the copy first: as before');
  // The turn numbers do not collapse: Follow-up 1 received here, listed as "summary", Follow-up 2 continues it.
  const two = followUps([r(9, 1, 'summary'), r(10, 9, 'continue_chat', '2026-11-12T11:00:00Z'), sentCopy], 1).items;
  assert.deepEqual(two.map((x) => x.id), [9, 10]);
});

// Fix round A of 55-39 (the spec's state "Branches in old data": "the newest chain is shown, plus ‘This answer has another
// follow-up thread (1 question, 9 Nov). Show it’"): the threads followUps did not follow.
test('otherThreads: at each step of the shown line, each other row that continues the same id (newest first) starts a thread — that row and the newest from it; `from` is its first turn\'s number; only follow-up rows; none when nothing branches', () => {
  const r = (id, base, at, extra = {}) => ({ id, base_response_id: base, created_at: at, request_text: `q${id}`, response_text: `a${id}`, ...extra });
  const rows = [
    r(1, 88, '2026-11-08T10:00:00Z'), r(2, 88, '2026-11-09T10:00:00Z'), r(3, 88, '2026-11-10T10:00:00Z'), // 3 newest: shown
    r(4, 3, '2026-11-10T11:00:00Z'), r(5, 3, '2026-11-11T11:00:00Z'), // 5 shown, 4 another thread at step 2
    r(6, 2, '2026-11-09T11:00:00Z'), r(7, 6, '2026-11-09T12:00:00Z'), r(8, 6, '2026-11-09T13:00:00Z'), // 2's thread: 2 → 6 → 8
    r(9, 1, '2026-11-08T11:00:00Z', { category: 'summary' }), // no follow-up
  ];
  assert.deepEqual(followUps(rows, 88).items.map((x) => x.id), [3, 5]);
  assert.deepEqual(otherThreads(rows, 88).map((t) => [t.from, t.items.map((x) => x.id)]), [[1, [2, 6, 8]], [1, [1]], [2, [4]]],
    'step 1: 2 (newer) then 1; step 2: 4; each followed by its newest');
  assert.deepEqual(otherThreads(rows, 3).map((t) => [t.from, t.items.map((x) => x.id)]), [[1, [4]]]);
  assert.deepEqual(otherThreads(rows.filter((x) => [3, 5].includes(x.id)), 88), [], 'no branch: none');
  // The sample has no branch; a reply received here (created_at null) counts as the newest.
  assert.deepEqual(otherThreads(SAMPLE, 89), []);
  assert.deepEqual(otherThreads([r(1, 88, '2026-11-08T10:00:00Z'), r(2, 88, null)], 88).map((t) => t.items.map((x) => x.id)), [[1]]);
  for (const id of [null, '88', 1.5]) assert.deepEqual(otherThreads(rows, id), [], String(id));
  assert.deepEqual(otherThreads(null, 88), []);
  // A cycle never loops.
  assert.deepEqual(otherThreads([r(1, 88, '2026-11-08T10:00:00Z'), r(2, 88, '2026-11-09T10:00:00Z'), r(3, 1, null), r(1, 3, null)], 88).map((t) => t.items.map((x) => x.id)), [[1, 3]]);
});

test('followUps: several children → the newest (created_at; null = just received here, the newest; unparsed = the oldest; a tie → the larger id), branched noted at any step; bad rows and a second copy of an id left out; no cycle', () => {
  const r = (id, base, at, extra = {}) => ({ id, base_response_id: base, created_at: at, request_text: `q${id}`, response_text: `a${id}`, ...extra });
  const rows = [
    r(1, 10, '2026-11-10T10:00:00Z'), r(2, 10, '2026-11-11T10:00:00Z'), // 2 newer
    r(3, 2, '2026-11-12T10:00:00Z'), r(4, 2, null), // 4 just received: newest
    r(5, 4, 'nope'), r(6, 4, '2026-11-01T00:00:00Z'), // 6 parses, 5 does not: 6
    r(7, 6, '2026-11-13T10:00:00Z'), r(8, 6, '2026-11-13T10:00:00Z'), // tie: 8
  ];
  let line = followUps(rows, 10);
  assert.deepEqual([line.items.map((x) => x.id), line.branched], [[2, 4, 6, 8], true]);
  line = followUps(rows.filter((x) => [1, 3].includes(x.id)).concat(r(9, 1, '2026-11-14T00:00:00Z')), 10);
  assert.deepEqual([line.items.map((x) => x.id), line.branched], [[1, 9], false]);
  const bad = [null, 'x', [], { id: '11', base_response_id: 10, created_at: null, request_text: null, response_text: null },
    r(12, '10', null), r(13, 10, 5), r(14, 10, null, { request_text: 5 }), r(15, 10, null, { response_text: {} }), r(1.5, 10, null)];
  assert.deepEqual(followUps(bad, 10).items, []);
  assert.deepEqual(followUps([r(20, 10, '2026-11-01T00:00:00Z'), r(20, 10, null, { request_text: 'copy' })], 10).items.map((x) => x.request_text), ['q20']);
  assert.deepEqual(followUps([r(30, 10, null), r(31, 30, null), r(10, 31, null)], 10).items.map((x) => x.id), [30, 31]);
  assert.deepEqual(followUps([r(40, 40, null)], 40).items, []);
  for (const d of [null, undefined, {}, 'x']) assert.deepEqual(followUps(d, 10), { items: [], branched: false });
  assert.deepEqual(followUps(rows, '10'), { items: [], branched: false });
});

test('followUpReply ("Check for the reply" and the late checks; backend 92/93: a stored reply is listed): a follow-up row continuing the target whose request_text is exactly the message sent, the newest of them, those already known left out; else null', () => {
  const r = (id, base, request, at = '2026-11-12T10:00:00Z') => ({ id, base_response_id: base, created_at: at, request_text: request, response_text: `a${id}` });
  const rows = [r(1, 89, 'Hi'), r(2, 89, 'Hi ', '2026-11-13T10:00:00Z'), r(3, 96, 'Hi'), r(4, 89, 'Hi', '2026-11-12T11:00:00Z'), r(5, 89, 'hi')];
  assert.equal(followUpReply(rows, 89, 'Hi').id, 4, 'the newest exact match');
  assert.equal(followUpReply(rows, 89, 'Hi', new Set([4])).id, 1, 'a reply the page already has is left out');
  assert.equal(followUpReply(rows, 96, 'Hi').id, 3);
  assert.equal(followUpReply(rows, 97, 'Hi'), null, 'another target');
  assert.equal(followUpReply(rows, 89, 'Hello'), null);
  assert.equal(followUpReply(BARE, 96, 'Да я один в горы').id, 97, 'the 1.5.0 rows keep the message as sent (c:772)');
  assert.equal(followUpReply(SAMPLE, 96, 'Да я один в горы').id, 97, '1.6.0: 97 says "continue_chat"');
  assert.equal(followUpReply(AS_151, 96, 'Да я один в горы'), null, 'the 1.5.1 reading: 97 says "summary", so it is not a follow-up\'s reply (backend question 100)');
  assert.equal(followUpReply(SAMPLE, 89, SAMPLE[3].request_text).id, 96);
  for (const [rs, t, m] of [[null, 89, 'Hi'], [rows, '89', 'Hi'], [rows, 89, null], [[{ id: 9 }], 89, 'Hi']]) assert.equal(followUpReply(rs, t, m), null);
});

test('app.js: ONE flat POST /responses/:id/continue_chat {"message"} (backend 87) from sendChat, locked page-wide (ai.busy, as the why block) before it is sent, with an abort signal; "Stop waiting" aborts it; status 0 / 502 / 504 or a stop → "stopped waiting"; any other failure → the owner\'s words; the field empties at the press and gets the text back on a failure', () => {
  assert.equal((app.match(/continueChatPath\(/g) || []).length, 1, 'one place builds the POST');
  assert.doesNotMatch(code, /['"`]\/responses/, 'never a hand-written path');
  const send = fnSource('async function sendChat(');
  assert.match(send, /if \(ai\.busy \|\| !path \|\| !isIdNo\(qid\) \|\| typeof message !== 'string' \|\| !message\.trim\(\)\) return;/);
  assert.ok(send.indexOf("ai.busy = { kind: 'chat'") < send.indexOf("api('POST'"), 'locked before it is sent');
  assert.match(send, /await api\('POST', path, \{ message \}, \{ signal: ctrl\?\.signal \}\)/, 'flat: never {"response": {…}}');
  assert.match(send, /reply = answeredReply\(data\);/);
  assert.match(send, /if \(e\?\.isAuth\) \{ ai\.busy = null; return; \}/);
  assert.match(send, /th\.draft = '';/, 'the field empties at the press');
  assert.match(send, /kind: stopped \|\| \(err && CHAT_LOST\.has\(err\.status\)\) \? 'lost' : 'failed'/);
  assert.match(send, /if \(!th\.draft\.trim\(\)\) th\.draft = message;/, 'the text goes back into the field');
  assert.match(send, /base_response_id: target, created_at: null, request_text: message, response_text: reply\.response_text, at/);
  assert.match(app, /^const CHAT_LOST = new Set\(\[0, 502, 504\]\);$/m, 'the spec: "Connection dropped (status 0, 502 or 504)"');
  assert.match(fnSource('async function askWhy('), /if \(ai\.busy \|\|/, 'the why block shares the lock');
  const stop = fnSource('function stopChat(');
  assert.match(stop, /b\.stopped = true;\s*b\.abort\?\.\(\);/);
  assert.doesNotMatch(stop, /ai\.busy = null/, 'the lock goes when the call has ended (sendChat)');
  // api.js passes the signal to fetch; an aborted request is a network error (status 0).
  assert.match(api, /export async function api\(method, path, body, \{ signal, keepalive = false \} = \{\}\)/);
  assert.match(api, /redirect: 'manual',\s*signal,/);
});

test('app.js: ONE GET /responses?question_id= from readChats (never two on their way): when a popup first opens for the question (after the answer\'s own request), Try again, "Check for the reply" and the late checks; an answered read settles the lost turns; module memory', () => {
  assert.equal((app.match(/responseListPath\(/g) || []).length, 1, 'one place builds the GET');
  const read = fnSource('function readChats(');
  assert.match(read, /if \(list\.reading\) return list\.reading;/);
  // Fix round A of 55-39: an id the path can't carry sends nothing (never "/api/v2null", c:15).
  assert.match(read, /const path = responseListPath\(qid\);\s*if \(!path\) return Promise\.reject\(new ApiError\(0, null, ''\)\);/);
  assert.match(read, /await api\('GET', path\)/);
  assert.match(read, /list\.rows = responseRows\(data\);\s*settleLate\(qid\);/);
  assert.match(read, /list\.checkedAt = Date\.now\(\);/);
  // The callers: the popup's first opening, Try again, the check, the late watch; since build 55-39 P3 also the why
  // dialog's opening (its earlier replies are the list's why_because rows: the same read, once per question per page);
  // since fix round C of 55-39 the why dialog's own Try again after a failed read (one read per press).
  const callers = [...code.matchAll(/(?<!function )readChats\((qid|question\.id)\)/g)].length;
  assert.equal(callers, 6, 'the opening, Try again, the check, the late watch, the why dialog and its Try again');
  assert.match(fnSource('function whyBlock('), /const list = chatList\(qid\);\s*(?:\/\/[^\n]*\n\s*)*if \(isIdNo\(qid\) && !list\.rows && !list\.reading && !list\.checkedAt\) readChats\(qid\)\.catch\(\(\) => \{\}\);/,
    'the why dialog reads it on its press only when the page has never read it (after a failure, as the popup: only Try again), and only for an id the path can carry (fix round A of 55-39, as the popup)');
  const open = fnSource('function openAnswer(');
  assert.match(open, /load\(\);\s*\/\/[^\n]*\n(?:\s*\/\/[^\n]*\n)*\s*if \(isIdNo\(question\?\.id\)\) \{\s*const list = chatList\(question\.id\);\s*if \(!list\.rows && !list\.reading && !list\.checkedAt\) readChats\(question\.id\)/,
    'once per question per page, after the answer\'s request; after a failure only Try again');
  const check = fnSource('async function checkChat(');
  assert.match(check, /try \{ await readChats\(qid\); \} catch \(err\) \{ failed = err; \}/);
  assert.match(check, /if \(failed\) f\.checkErr = failed;\s*else f\.kind = 'notFound';/);
  const settle = fnSource('function settleLate(');
  assert.match(settle, /followUpReply\(rows, f\.target, f\.message, new Set\(sent\.map\(\(x\) => x\.id\)\)\)/);
  assert.match(app, /^const chats = \{ lists: new Map\(\), sent: new Map\(\), threads: new Map\(\) \};$/m, 'module memory: until the page is reloaded');
  for (const fn of ['function readChats(', 'async function sendChat(', 'async function checkChat(', 'function settleLate(', 'function followUpBlock(']) {
    assert.doesNotMatch(fnSource(fn), /setTimeout|setInterval|localStorage|sessionStorage|addEventListener/, fn);
  }
});

test('app.js: the late-reply checks (owner\'s decision of 14 Nov 2026) — one setTimeout chain per popup, every 2 minutes, up to 30 minutes after the call ended, never at the opening, stopped when the popup closes; nothing on focus or visibility', () => {
  assert.match(app, /^const CHAT_EVERY_MS = 2 \* 60 \* 1000;$/m);
  assert.match(app, /^const CHAT_LIMIT_MS = 30 \* 60 \* 1000;$/m);
  const watch = fnSource('function lateWatch(');
  assert.match(watch, /const last = Math\.max\(openedAt, chatList\(qid\)\.checkedAt, \.\.\.list\.map\(\(th\) => th\.failure\.endedAt\)\);/);
  assert.match(watch, /const next = last \+ CHAT_EVERY_MS;/);
  assert.match(watch, /if \(!list\.some\(\(th\) => next <= th\.failure\.endedAt \+ CHAT_LIMIT_MS \+ CHAT_SLACK_MS\)\) return stop\(\);/);
  assert.match(app, /^const CHAT_SLACK_MS = 30 \* 1000;$/m);
  assert.match(watch, /if \(chatList\(qid\)\.reading\) return;/, 'never a second check while a read is on its way');
  assert.match(watch, /timer = setTimeout\(/);
  assert.match(watch, /if \(gone\(\)\) return;\s*readChats\(qid\)/);
  assert.doesNotMatch(watch, /setInterval|addEventListener/);
  const open = fnSource('function openAnswer(');
  assert.match(open, /const late = isIdNo\(question\?\.id\) \? lateWatch\(question\.id, \(\) => gone\(\)\) : null;/);
  assert.match(open, /ai\.views\.delete\(popupView\);\s*late\?\.stop\(\);/, 'stopped when the popup closes');
  assert.match(open, /ai\.views\.add\(popupView\);\s*late\?\.sync\(\);/, 'opened again within the 30 minutes: the next check 2 minutes after the opening');
  assert.doesNotMatch(code, /setInterval|visibilitychange/);
});

test('app.js: the composer — Enter is a new line, ⌘+Enter / Ctrl+Enter sends (a fine pointer only, never during an IME composition or for a held key); Send held until the list loads, while any AI call runs, after a lost reply and while a PDF is prepared; aimed at the newest stored turn, else the answer; a blank press says "Type a question."', () => {
  const block = fnSource('function followUpBlock(');
  assert.match(block, /if \(e\.key !== 'Enter' \|\| !\(e\.metaKey \|\| e\.ctrlKey\) \|\| e\.altKey \|\| e\.shiftKey \|\| e\.isComposing \|\| e\.keyCode === 229 \|\| !fine\) return;/);
  assert.match(block, /if \(!e\.repeat\) submit\(\);/);
  assert.match(block, /const fine = typeof matchMedia === 'function' && matchMedia\('\(pointer: fine\)'\)\.matches;/);
  assert.match(block, /'aria-keyshortcuts': fine \? \(mac \? 'Meta\+Enter' : 'Control\+Enter'\) : null/);
  assert.match(block, /const canSend = \(\) => !!chatList\(qid\)\.rows && !ai\.busy && !th\.checking && th\.failure\?\.kind !== 'lost' && !held\(\);/);
  assert.match(block, /if \(!message\) \{ blank = true; say\(T\.chatTypeQuestion\); paint\(\); return; \}/);
  assert.match(block, /sendChat\(\{ qid, root: rootId, target: line\(\)\.items\.at\(-1\)\?\.id \?\? rootId, message \}\)/);
  assert.match(block, /h\('p', \{ class: 'chat-asked', lang: langOf\(text\(row\.request_text\)\) \}, text\(row\.request_text\)\)/, 'the question as typed, plain text');
  assert.match(block, /mdView\(mdBlocks\(row\.response_text\), \{ headBase: 5, lines: true \}\)/, 'the reply\'s headings one level under the turn\'s h4');
  assert.match(block, /T\.chatReplyFrom\(replyWho\(row\)\)/);
  assert.match(block, /const replyWho = \(row\) => llmLabel\(\(Number\.isInteger\(row\.llm_id\) && llms\.find\(\(l\) => l\.id === row\.llm_id\)\) \|\| llm\);/,
    'llm_id when it names an assistant of GET /llms, else the original\'s (backend 92)');
  assert.doesNotMatch(block, /\.disabled\s*=|setAttribute\('style'|\bapi\(/, 'aria-disabled, never disabled; no request of its own');
});

test('app.js: the navigation stays free while a reply is awaited (only Save as PDF of that answer waits, and the composer locks with a PDF); the waiting dot says so; Find covers the replies, the mention\'s plates the original only', () => {
  assert.match(app, /const navLocked = \(\) => !!prep;/);
  assert.doesNotMatch(app, /chatLock|popupKey/);
  assert.match(app, /const waits = ai\.busy\?\.kind === 'chat' && state\.mode === 'points' && ai\.busy\.root === current\(\)\?\.id;\s*pdfBtn\.setAttribute\('aria-disabled', String\(locked \|\| state\.mode !== 'points' \|\| waits\)\);/);
  assert.match(app, /held: \(\) => !!prep,/);
  // Build 55-39 P2: the dot's name says its follow-ups first (", 2 follow-up questions"), then that one is awaited.
  assert.match(app, /const label = pointLabel\(c\.p, c\.i, n\) \+ \(fu \? T\.dotFollowUps\(fu\) : ''\) \+ \(ai\.busy\?\.kind === 'chat' && ai\.busy\.root === c\.p\.id \? T\.dotWaiting : ''\);/);
  assert.match(app, /const lines = drawnNow \? \[\.\.\.textBody\.querySelectorAll\('\.answer-line'\), \.\.\.chatBox\.querySelectorAll\('\.chat-reply \.answer-line'\)\] : \[\];/);
  assert.match(fnSource('function openAnswer('), /const showMention = \(m, li, mine\) => \{\s*clearHit\(\);\s*const lines = \[\.\.\.textBody\.querySelectorAll\('\.answer-line'\)\];/, 'plates: the original only');
  assert.match(app, /textHead, origHead, textBody, chatBox, composerBox\);/, 'the composer is the column\'s last child (it can stay pinned)');
  assert.match(app, /const pinnedNow = \(\) => !!chatBlock && twoCols\(\) && textCol\.clientHeight >= 520;/, 'owner\'s question 1');
});

test('styles.css: the composer pinned (sticky at the column\'s bottom) only in the two-column popup; the field grows (3 lines pinned, 5 in the flow) then scrolls; Send 44px, black, tint while aria-disabled; on a phone 16px text and a full-width 48px Send; the owner\'s words in red; the ink rule; hidden parts take no room', () => {
  const two = css.slice(css.indexOf('@media (min-width: 840px) and (min-height: 600px)'));
  assert.match(two, /\.answer-col-text\.chat-pinned > \.chat-composer \{ position: sticky; bottom: 0; z-index: 1; margin-top: auto; \}/);
  assert.match(two, /\.answer-col-text\.chat-pinned \{ display: flex; flex-direction: column; \}/, 'a short answer leaves it at the bottom too');
  assert.match(two, /\.answer-col-text\.chat-pinned \.chat-field \{ max-height: 88px; \}/);
  assert.match(two, /\.answer-col-text\.chat-pinned \{ padding-bottom: 0; scroll-padding-bottom: var\(--compose-h, 0px\); \}/);
  assert.match(two, /\.answer-col-text\.chat-thread-on \{ scroll-padding-top: 44px; \}/);
  assert.doesNotMatch(ruleBody('.chat-composer') ?? '', /sticky/, 'in the flow by default');
  const field = ruleBody('.chat-field');
  for (const re of [/min-height:\s*44px/, /max-height:\s*136px/, /field-sizing:\s*content/, /font:\s*15px\/22px var\(--sans\)/, /resize:\s*none/]) assert.match(field, re);
  const send = ruleBody('.chat-send');
  for (const re of [/height:\s*44px/, /background:\s*var\(--ink\)/, /font:\s*600 15px\/20px var\(--sans\)/]) assert.match(send, re);
  assert.match(ruleBody('.chat-send[aria-disabled="true"]'), /background:\s*var\(--tint\)/);
  const phone = css.slice(css.indexOf('@media (max-width: 599px) {\n  .answer-dialog {'));
  assert.match(phone, /\.chat-field \{ font-size: 16px; \}/);
  assert.match(phone, /\.chat-send \{ width: 100%; height: 48px; \}/);
  assert.match(ruleBody('.chat-error'), /color:\s*var\(--error\)/);
  assert.match(ruleBody('.chat-section'), /border-top:\s*1px solid var\(--rule\)/);
  assert.match(ruleBody('.chat-asked'), /border-left:\s*2px solid var\(--ink\)/);
  assert.match(ruleBody('.chat-asked'), /font:\s*600 17px\/26px var\(--serif\)/);
  for (const sel of ['.chat-jump', '.chat-stop', '.chat-check', '.chat-head-link', '.chat-newest-link', '.chat-retry']) assert.match(ruleBody(sel) ?? '', /min-height:\s*var\(--tap\)/, sel);
  assert.match(css, /\.answer-chat\[hidden\], \.chat-composer\[hidden\], \.chat-section\[hidden\]/);
});
