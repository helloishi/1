// Build 55-44, step 1 (contract 1.7.0 groundwork): the pure helpers of texts.js for the fact checks, against the
// contract text (c:N is a line of the 2.0.0 text) and small cases, and the release gate FACTS. Paths: factsPath (GET /facts
// c:235, POST /facts c:236), factPath (PATCH / DELETE /facts/:id, c:240, c:242), factCheckingsPath (GET /fact_checkings,
// c:230), factCheckingPath (PATCH /fact_checkings/:id, c:232; the params block c:379 is headed "POST", a route the table
// does not have: judgement call 55-44). Bodies (judgement calls 55-44): factBody, nested {"fact": {...}} (c:336-339),
// factVerdictBody, flat {status[, comment]} (c:379-381). Step 1 builds no facts item, so app.js calls none of them yet
// (the source rule at the end). FRONT_DIR points the checks at another copy.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const FRONT = process.env.FRONT_DIR
  ? pathToFileURL(path.resolve(process.env.FRONT_DIR) + path.sep)
  : new URL('../../ai-connect/', import.meta.url);
const texts = await import(new URL('texts.js', FRONT).href);
const {
  FACTS, factsPath, factPath, factCheckingsPath, factCheckingPath, factBody, factVerdictBody,
  FACT_ROUND_SLACK_MS, factAssistants, factsAwaiting, factsMark, factUnchanged,
  factRowUsable, factAfterWrite, checkingAfterVerdict,
} = texts;
const { sampleText } = await import('../contract/check.js');
const app = fs.readFileSync(new URL('app.js', FRONT), 'utf8');
const textsSource = fs.readFileSync(new URL('texts.js', FRONT), 'utf8');
// The contract text, always the repository's copy. c(n) is line n.
const C = fs.readFileSync(new URL('../../ai-connect/ai-connect-api-v2-contract-2.0.0-202612111640.txt', import.meta.url), 'utf8').split('\n');
const c = (n) => C[n - 1];
// A route line's path with /api/v2 left to api() and (.:format) dropped, as every path in app.js.
const routePath = (n, method, id) => {
  const [m, p] = c(n).trim().split(/\s+/);
  assert.equal(m, method, `c:${n}`);
  return p.replace('(.:format)', '').replace(/^\/api\/v2/, '').replace(':id', String(id));
};
// app.js without its comments (they name the routes), for the source rule.
const code = app.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => l.replace(/(^|[^:'"`\\])\/\/.*$/, '$1')).join('\n');

describe('contract 1.7.0 paths (texts.js)', () => {
  test('factsPath is GET /facts and POST /facts (c:235-236); factPath(id) PATCH / PUT / DELETE /facts/:id (c:240-242); factCheckingsPath GET /fact_checkings (c:230); factCheckingPath(id) PATCH / PUT /fact_checkings/:id (c:232-233)', () => {
    assert.equal(factsPath(), routePath(235, 'GET'));
    assert.equal(factsPath(), routePath(236, 'POST'));
    for (const [n, m] of [[240, 'PATCH'], [241, 'PUT'], [242, 'DELETE']]) assert.equal(factPath(7), routePath(n, m, 7));
    assert.equal(factCheckingsPath(), routePath(230, 'GET'));
    for (const [n, m] of [[232, 'PATCH'], [233, 'PUT']]) assert.equal(factCheckingPath(12), routePath(n, m, 12));
    // The block's header (c:379; PATCH since 1.7.1).
    assert.equal(c(379), `PATCH /api/v2${factCheckingPath(12).replace('12', ':id')}`);
    assert.equal(C.some((l) => /^POST\s+\/api\/v2\/fact_checkings\S*\s+fact_checkings#/.test(l)), false, 'no POST route for fact checkings in the table');
  });

  test('an id must be a safe integer above 0, else null (nothing to send): never a string, a fraction, 0 or a huge number', () => {
    for (const bad of [0, -1, 1.5, '7', null, undefined, NaN, 2 ** 53, Infinity]) {
      assert.equal(factPath(bad), null, String(bad));
      assert.equal(factCheckingPath(bad), null, String(bad));
    }
    assert.deepEqual([factPath(1), factCheckingPath(Number.MAX_SAFE_INTEGER)], ['/facts/1', `/fact_checkings/${Number.MAX_SAFE_INTEGER}`]);
  });
});

describe('contract 1.7.0 bodies (texts.js; judgement calls 55-44)', () => {
  test('factBody: {"fact": {title, description, place_id}} with the three keys of c:337-339 in that order; the title trimmed and required, the description as typed ("" allowed), the place a safe integer id', () => {
    assert.deepEqual([c(336), c(337), c(338), c(339)], ['facts:', '    :title, *обязательно', '    :description,', '    :place_id, *обязательно']);
    const b = factBody({ title: '  Лучшие десерты в округе ', description: '', placeId: 3 });
    assert.deepEqual(b, { fact: { title: 'Лучшие десерты в округе', description: '', place_id: 3 } });
    assert.deepEqual(Object.keys(b.fact), ['title', 'description', 'place_id']);
    assert.deepEqual(factBody({ title: 'best seats', description: '  by the window  ', placeId: 3 }).fact.description, '  by the window  ', 'as typed');
    assert.deepEqual(factBody({ title: 'best seats', placeId: 3 }).fact.description, '', 'nothing typed: ""');
    assert.deepEqual(factBody({ title: 'best seats', description: null, placeId: 3 }).fact.description, '');
    for (const bad of [{ title: '   ', placeId: 3 }, { title: '', placeId: 3 }, { placeId: 3 }, { title: 5, placeId: 3 }, { title: 'x', placeId: '3' }, { title: 'x', placeId: 0 }, { title: 'x' }, undefined, null]) {
      assert.equal(factBody(bad), null, JSON.stringify(bad));
    }
  });

  test('factVerdictBody: flat {"status": "approved"} or {"status": "rejected"[, "comment"]} (c:380-381: the two values the line names); the comment only with "rejected" and only when it is not blank, trimmed; any other status -> null', () => {
    assert.ok(c(380).includes("'approved' или 'rejected'"));
    assert.equal(c(381), '    :comment');
    assert.deepEqual(factVerdictBody('approved'), { status: 'approved' });
    assert.deepEqual(factVerdictBody('approved', 'Looks right'), { status: 'approved' }, 'no comment with approved');
    assert.deepEqual(factVerdictBody('rejected', '  We have no desserts.  '), { status: 'rejected', comment: 'We have no desserts.' });
    assert.deepEqual(factVerdictBody('rejected', ' \n '), { status: 'rejected' });
    assert.deepEqual(factVerdictBody('rejected'), { status: 'rejected' });
    assert.deepEqual(factVerdictBody('rejected', 42), { status: 'rejected' });
    for (const bad of ['received', 'Approved', '', null, undefined]) assert.equal(factVerdictBody(bad), null, String(bad));
  });
});

describe('release gate FACTS (texts.js) and the groundwork rule', () => {
  test('FACTS is one line "export const FACTS = true;" (a boolean; the owner flips that line only), next to WEB_OFFERINGS', () => {
    assert.equal(textsSource.match(/^export const FACTS = (?:true|false);$/gm)?.length, 1, 'one line');
    assert.equal(FACTS, true);
    assert.ok(textsSource.indexOf('export const FACTS') > textsSource.indexOf('export const WEB_OFFERINGS'), 'after WEB_OFFERINGS');
    assert.ok(textsSource.indexOf('export const FACTS') < textsSource.indexOf('export const LONDON_MAP'), 'before the temporary map link');
  });

  // Build 55-44, step 2 (the page): app.js draws the facts item from these helpers, and from them only — no path or
  // body of its own for /facts or /fact_checkings (step 1 pinned the opposite: nothing imported yet).
  test('step 2: app.js imports every fact helper and the gate, and writes no /facts or /fact_checkings path itself', () => {
    const imports = code.slice(0, code.indexOf("} from './texts.js';"));
    for (const name of ['FACTS', 'factsPath', 'factPath', 'factCheckingsPath', 'factCheckingPath', 'factBody', 'factVerdictBody',
      'factAssistants', 'factsAwaiting', 'factsMark', 'factUnchanged']) {
      assert.match(imports, new RegExp(`\\b${name}\\b`), name);
    }
    assert.doesNotMatch(code, /['"`]\/fact(s|_checkings)\b/);
    assert.match(code, /const factsCard = FACTS \? factsBlock\(/, 'built only behind the gate');
  });
});

// Review of step 1 (29 Nov 2026): the amended judgement calls 55-44 the page of step 2 draws from (texts.js).
describe('fact state (texts.js; judgement calls 55-44, amended after the review of step 1)', () => {
  const LLMS = [{ id: 1, active: true }, { id: 2, active: true }, { id: 3, active: false }];
  const fact = { id: 7, updated_at: '2026-11-29T10:00:00.000Z' };
  const row = (id, llm, created, extra = {}) => ({
    id, fact_id: 7, llm_id: llm, created_at: created, status: 'received', comment: null,
    response: { response_text: '## Answer' }, ...extra,
  });
  const st = (rows, opts) => factAssistants(fact, rows, LLMS, opts).map((a) => [a.llm.id, a.state, a.verdict, a.comment, a.checking?.id ?? null]);

  test('the golden samples verbatim (c:432-566 with c:568-588 and GET /llms): rows of assistants 3, 4 and 5 (not in GET /llms) are left out; fact 1 has Claude\'s approved answer and no ChatGPT row; fact 2 one answer per listed assistant, its newest (16 for ChatGPT, 12 for Claude)', () => {
    const facts = JSON.parse(sampleText('facts#index'));
    const rows = JSON.parse(sampleText('fact_checkings#index'));
    const llms = JSON.parse(sampleText('llms#index'));
    const view = (f) => factAssistants(f, rows, llms).map((a) => [a.llm.id, a.state, a.verdict, a.checking?.id ?? null]);
    assert.deepEqual(view(facts[0]), [[1, 'missing', null, null], [2, 'answered', 'approved', 11]]);
    assert.deepEqual(view(facts[1]), [[1, 'answered', null, 16], [2, 'answered', null, 12]]);
    assert.deepEqual(factsMark(facts, rows, llms, false), { kind: 'toCheck', n: 2 }, 'per assistant, not the six rows');
    assert.equal(factsAwaiting(facts, rows, llms, { now: Date.parse('2026-11-23T15:56:00Z') }), true, 'fact 1 written a minute ago, ChatGPT not asked yet');
    assert.equal(factsAwaiting(facts, rows, llms, { now: Date.parse('2026-11-29T12:00:00Z') }), false, 'days later: nothing to wait for');
  });

  test('backend\'s answer 127 (30 Nov 2026): a "requested" checking is waiting even with text, no buttons; "received" with text is answered', () => {
    const at = '2026-11-29T10:00:01.000Z';
    assert.deepEqual(st([row(1, 1, at, { status: 'requested', response: null })])[0], [1, 'waiting', null, null, 1]);
    assert.deepEqual(st([row(1, 1, at, { status: 'requested' })])[0], [1, 'waiting', null, null, 1], 'text but still requested');
    assert.deepEqual(st([row(1, 1, at, { status: 'received' })])[0], [1, 'answered', null, null, 1]);
    assert.deepEqual(factsMark([fact], [row(1, 1, at, { status: 'requested' })], LLMS, { now: Date.parse(at) + 1000 }), { kind: 'waiting', n: 1 }, 'nothing to check yet');
  });

  test('a newest row made before the fact\'s updated_at (less FACT_ROUND_SLACK_MS) is about the earlier wording (55-47, backend\'s answer 128): shown with its verdict, `earlier`; at or after it, not; newest by id among the rows; an unparsable time is not `earlier`', () => {
    assert.equal(FACT_ROUND_SLACK_MS, 100);
    const old = row(1, 1, '2026-11-29T09:59:50.000Z', { status: 'approved' });
    const early = (rows) => factAssistants(fact, rows, LLMS)[0].earlier;
    assert.deepEqual(st([old]), [[1, 'answered', 'approved', null, 1], [2, 'missing', null, null, null]]);
    assert.equal(early([old]), true);
    assert.equal(early([row(1, 1, '2026-11-29T09:59:59.950Z')]), false, 'within the margin');
    assert.equal(early([row(1, 1, '2026-11-29T09:59:59.899Z')]), true, 'just past it');
    assert.equal(early([row(1, 1, 'yesterday')]), false, 'an unparsable time');
    assert.equal(early([]), false);
    assert.equal(early([old, row(2, 1, '2026-11-29T10:00:08.000Z')]), false, 'a newer answer');
    assert.equal(early([row(1, 1, '2026-11-29T09:00:00.000Z', { response: null })]), false, 'no answer yet');
    assert.deepEqual(st([old, row(2, 1, '2026-11-29T10:00:08.000Z', { response: null })])[0], [1, 'waiting', null, null, 2]);
    assert.deepEqual(st([row(5, 1, 'yesterday'), row(4, 1, '2026-11-29T10:00:01.000Z')])[0][4], 5);
    assert.deepEqual(st([row(1, 1, '2026-11-29T09:00:00.000Z')], {}).length, 2, 'the inactive assistant 3 is not expected');
    assert.deepEqual(factAssistants({ id: 7, updated_at: null }, [old], LLMS)[0].state, 'answered', 'no updated_at: cannot judge');
    assert.deepEqual(st([row(1, 3, '2026-11-29T10:00:01.000Z'), row(2, 9, '2026-11-29T10:00:01.000Z')]).map((x) => x[1]), ['missing', 'missing'], 'rows of other assistants left out');
    for (const bad of [null, {}, { id: '7' }]) assert.deepEqual(factAssistants(bad, [old], LLMS), []);
  });

  test('waiting = a current row with no text (response null or blank); verdict only on an answered row; the comment only with "rejected", not blank, and not for a checking judged here with an empty field (noComment)', () => {
    const at = '2026-11-29T10:00:05.000Z';
    assert.deepEqual(st([row(1, 1, at, { response: { response_text: ' \n ' } })])[0][1], 'waiting');
    assert.deepEqual(st([row(1, 1, at, { response: null, status: 'approved' })])[0], [1, 'waiting', null, null, 1]);
    assert.deepEqual(st([row(1, 1, at, { status: 'approved', comment: 'Dogs pay £30.' })])[0], [1, 'answered', 'approved', null, 1], 'never under "correct"');
    assert.deepEqual(st([row(1, 1, at, { status: 'rejected', comment: 'Dogs pay £30.' })])[0], [1, 'answered', 'rejected', 'Dogs pay £30.', 1]);
    assert.deepEqual(st([row(1, 1, at, { status: 'rejected', comment: 'Dogs pay £30.' })], { noComment: new Set([1]) })[0][3], null);
    assert.deepEqual(st([row(1, 1, at, { status: 'rejected', comment: '  ' })])[0][3], null);
    assert.deepEqual(st([row(1, 1, at, { status: 'pending' })])[0][2], null, 'any other status with text: still to check');
  });

  test('factsAwaiting: a waiting row always; a missing assistant only on a fact made in the last day (55-47) or by the page (wrote), never because of an edit; factsMark (55-49: the work first): no fact "start", else "toCheck" n, else "waiting", else "done" (some answer, all marked), else "count" n', () => {
    const now = Date.parse('2026-11-29T10:01:00.000Z');
    const answered = [row(1, 1, '2026-11-29T10:00:05.000Z'), row(2, 2, '2026-11-29T10:00:15.000Z', { status: 'approved' })];
    assert.equal(factsAwaiting([fact], answered, LLMS, { now }), false);
    const made = { ...fact, created_at: '2026-11-29T10:00:00.000Z' };
    const edited = { ...fact, created_at: '2026-11-01T10:00:00.000Z' };
    assert.equal(factsAwaiting([made], [answered[0]], LLMS, { now }), true, 'Claude missing, a minute after the fact was made');
    assert.equal(factsAwaiting([made], [answered[0]], LLMS, { now: now + 10 * 60 * 1000 }), true, 'ten minutes later');
    assert.equal(factsAwaiting([made], [answered[0]], LLMS, { now: now + 25 * 60 * 60 * 1000 }), false, 'a day later');
    assert.equal(factsAwaiting([edited], [answered[0]], LLMS, { now }), false, 'an old fact edited a minute ago');
    assert.equal(factsAwaiting([fact], [answered[0]], LLMS, { now: now + 10 * 60 * 1000, wrote: new Set([7]) }), true);
    assert.equal(factsAwaiting([fact], [answered[0], row(3, 2, '2026-11-29T10:00:15.000Z', { response: null })], LLMS, { now: now + 10 * 60 * 1000 }), true);
    const waits = row(3, 2, '2026-11-29T10:00:15.000Z', { response: null });
    const opts = { now };
    assert.deepEqual(factsMark([fact], [answered[0]], LLMS, opts), { kind: 'toCheck', n: 1 });
    assert.deepEqual(factsMark([fact], [answered[0], waits], LLMS, opts), { kind: 'toCheck', n: 1 }, 'ready work is never hidden by a wait');
    assert.deepEqual(factsMark([fact], answered, LLMS, opts), { kind: 'toCheck', n: 1 });
    assert.deepEqual(factsMark([fact], [{ ...answered[0], status: 'approved' }, waits], LLMS, opts), { kind: 'waiting', n: 1 });
    assert.deepEqual(factsMark([fact], [{ ...answered[0], status: 'approved' }, waits], LLMS, { now: now + 25 * 60 * 60 * 1000 }), { kind: 'done', n: 1 }, 'a day later nothing is said to be on its way');
    assert.deepEqual(factsMark([fact], [answered[1]], LLMS, opts), { kind: 'done', n: 1 });
    assert.deepEqual(factsMark([fact], [], LLMS, { now: now + 25 * 60 * 60 * 1000 }), { kind: 'count', n: 1 }, 'no answer at all');
    assert.deepEqual(factsMark([], [], LLMS, opts), { kind: 'start', n: 0 });
  });

  test('factUnchanged: the trimmed title and the description against the stored ones, null and "" equal (Save sends nothing then)', () => {
    const sweets = { id: 2, title: 'Лучшие десерты в округе', description: null };
    assert.equal(factUnchanged(sweets, { title: 'Лучшие десерты в округе', description: '' }), true);
    assert.equal(factUnchanged(sweets, { title: ' Лучшие десерты в округе  ' }), true);
    assert.equal(factUnchanged(sweets, { title: 'Лучшие десерты в городе', description: '' }), false);
    assert.equal(factUnchanged(sweets, { title: 'Лучшие десерты в округе', description: ' ' }), false, 'the description as typed');
    assert.equal(factUnchanged({ title: 'best seats', description: '' }, { title: 'best seats', description: null }), true);
    assert.equal(factUnchanged(null, { title: 'x' }), false);
  });
});

// Build 55-49: the facts page's words, the block "PROPOSED 55-49, owner may change" of texts.js (the owner's decisions 2
// and 3 of 29 Nov fix "Correct" / "Wrong" and the optional note only after "Wrong"); the ban list over every facts* word
// is in unit/facts-55-49.test.js.
describe('the facts words (texts.js, PROPOSED 55-49)', () => {
  const { T } = texts;
  test('the block is marked for the owner, and holds the words of the decisions and the spec', () => {
    assert.match(textsSource, /\/\/ PROPOSED 55-49, owner may change\./);
    assert.ok(textsSource.indexOf('// PROPOSED 55-49') < textsSource.indexOf("factsTitle: 'Facts about your business'"));
    assert.deepEqual([T.factsTitle, T.factsCorrect, T.factsWrong, T.factsCommentLabel, T.factsSend, T.cancel],
      ['Facts about your business', 'AI says it right', 'AI got it wrong', 'What is wrong? (optional)', 'Save as wrong', 'Cancel']);
    assert.deepEqual([T.factsFactLabel, T.factsFactPlaceholder, T.factsDetailsLabel, T.factsAdd, T.factsAdding],
      ['Your fact', 'e.g. We are open until midnight on Fridays', 'More details (optional)', 'Add and ask AI', 'Adding…']);
    // 55-56 (owner, 6 Dec 2026): three short lines — what and how much, how, the honest line.
    assert.equal(T.factsLead, 'Ten small checks at a time: is what AI and your website say about you right?'); // 55-60
    assert.equal(T.factsHowLine, 'Write a fact. Each AI assistant is asked once. Then mark its answer: “AI says it right” or “AI got it wrong”.');
    assert.equal(T.factsHonest, 'The assistants answer our question, not a real customer. Your marks are not sent to AI.');
    assert.deepEqual([T.factsEdit, T.factsDelete, T.factsDeleteAsk], ['Edit', 'Delete', 'Delete this fact? Its answers and marks will be gone from this page. You cannot undo this here.']);
    assert.deepEqual([T.factsReadAll, T.factsShowLess, T.factsMarkedCorrect, T.factsMarkedWrong, T.factsChange],
      ['Read all', 'Show less', 'Marked: AI says it right', 'Marked: AI got it wrong', 'Change']);
    assert.deepEqual([T.factsWaiting, T.factsNoAnswer, T.factsStillWaiting, T.factsCheckAgain, T.factsCheckNote],
      ['waiting for the answer', 'no answer yet', 'Some answers have not come.', 'Look for new answers', 'This does not ask AI again.']);
    assert.deepEqual(['factsIntro', 'factsMarkChecking', 'factsEmpty', 'factsAsked'].filter((k) => k in T), [], 'gone with 55-49');
    assert.equal(T.brandHead, 'AI check 08 / 1211'); // the stamp of contract 2.0.0 (…-202612111640)
  });
  test('the item\'s statuses in words ("start here", "N to check" — readers "N answers to check" —, "waiting", "done for now", "N facts"), the phone fold\'s, and the news line', () => {
    assert.deepEqual([T.factsMarkStart, T.factsMarkWaiting, T.factsMarkWaitingSay, T.factsMarkDone, T.factsMarkDoneSay, T.factsMarkFailed], ['start here', 'waiting', 'waiting for answers', 'done', 'done for now', "couldn't load"]);
    assert.deepEqual([1, 2].map(T.factsMarkToCheck), ['1 to check', '2 to check']);
    assert.deepEqual([1, 2].map(T.factsMarkToCheckSay), ['1 answer to check', '2 answers to check']);
    assert.deepEqual([1, 3].map(T.factsMarkCount), ['1 fact', '3 facts']);
    assert.deepEqual([1, 2].map(T.factsFoldSay), [', 1 fact answer to check', ', 2 fact answers to check']);
    assert.deepEqual([1, 2].map(T.factsNewSay), ['Facts: 1 new answer to check.', 'Facts: 2 new answers to check.']);
  });
  test('app.js: the item is built only behind the gate, and its checks use one 15-second timer for at most 5 minutes (no interval, no hover or focus)', () => {
    assert.match(code, /const FACT_EVERY_MS = 15 \* 1000;/);
    assert.match(code, /const FACT_WINDOW_MS = 5 \* 60 \* 1000;/);
    const at = app.indexOf('function factsBlock(');
    const block = app.slice(at, app.indexOf('// ---------------------------------------------------------------- analytics', at));
    assert.ok(at > 0 && block.length > 1000, 'the block');
    assert.doesNotMatch(block, /setInterval|localStorage|sessionStorage|innerHTML/);
    assert.match(block, /setTimeout\(/);
    assert.match(code, /const factsSlot = FACTS \? h\('div', \{ class: 'facts-card-slot' \}\) : null;/);
    assert.match(code, /const factsCard = FACTS \? factsBlock\(/);
  });
});

// Review of step 2 (29 Nov 2026), judgement calls 55-44: what the page keeps after its own write, whatever the reply (the
// text documents none for these routes; its only documented create reply is an id alone, summaries).
describe('after a write (texts.js; judgement calls 55-44, review of step 2)', () => {
  const LLMS = [{ id: 1, active: true }, { id: 2, active: true }];
  const old = { id: 5, place_id: 12, title: 'Dogs stay free', description: '', created_at: '2026-11-29T09:00:00.000Z', updated_at: '2026-11-29T09:00:00.000Z', user_id: null };
  const rows = [
    { id: 30, fact_id: 5, llm_id: 1, created_at: '2026-11-29T09:00:08.000Z', status: 'approved', response: { response_text: 'Yes' } },
    { id: 31, fact_id: 5, llm_id: 2, created_at: '2026-11-29T09:00:20.000Z', status: 'rejected', comment: 'No', response: { response_text: 'No' } },
    { id: 40, fact_id: 6, llm_id: 1, created_at: '2026-11-29T11:00:00.000Z', status: 'received', response: null },
  ];
  const sent = { title: 'Dogs stay free, £10 a night', description: 'Bowls in every room.', place_id: 12 };

  test('factRowUsable: a record with the id, an integer place_id, a string title and an updated_at that parses; anything less is null', () => {
    assert.equal(factRowUsable(old), old);
    assert.equal(factRowUsable(old, 5), old);
    assert.equal(factRowUsable(old, 6), null, 'another id');
    for (const bad of [null, [], 'x', { id: 5 }, { ...old, place_id: '12' }, { ...old, title: null }, { ...old, updated_at: 'soon' }, { ...old, updated_at: undefined }, { ...old, id: 0 }]) {
      assert.equal(factRowUsable(bad), null, JSON.stringify(bad));
    }
  });

  test('an add: a usable reply is the fact (sure); an id alone is what was sent with that id, no time (unsure: reload); 204 or a wrapped body is nothing (unsure)', () => {
    const full = { ...old, id: 9, ...sent };
    assert.deepEqual(factAfterWrite(null, sent, full), { row: full, sure: true });
    const lone = factAfterWrite(null, sent, { id: 9 });
    assert.deepEqual(lone, { row: { id: 9, ...sent }, sure: false });
    assert.equal(lone.row.place_id, 12, 'drawn under its business (the bug: an id-only row had none and never showed)');
    assert.deepEqual(factAssistants(lone.row, rows, LLMS).map((a) => a.state), ['missing', 'missing']);
    assert.equal(factsAwaiting([lone.row], rows, LLMS, { wrote: new Set([9]) }), true, 'its round awaited');
    for (const reply of [null, undefined, '', { fact: full }]) assert.deepEqual(factAfterWrite(null, sent, reply), { row: null, sure: false });
  });

  test('an edit: an id alone (or 204) keeps the fact with what was sent and a provisional updated_at just after its newest checking (server times, slack included), so the old answers read `earlier` and nothing is awaited (55-47); a usable reply wins', () => {
    for (const reply of [{ id: 5 }, null]) {
      const { row, sure } = factAfterWrite(old, sent, reply, rows);
      assert.equal(sure, false);
      assert.deepEqual({ ...row, updated_at: undefined }, { ...old, ...sent, updated_at: undefined });
      assert.equal(row.updated_at, new Date(Date.parse(rows[1].created_at) + FACT_ROUND_SLACK_MS + 1).toISOString(), 'only this fact\'s rows count');
      assert.ok(factAssistants(row, rows, LLMS).filter((a) => a.state === 'answered').every((a) => a.earlier), 'about the earlier wording');
      // A round started by hand later (made after the edit on the server) is not.
      const next = [...rows, { id: 50, fact_id: 5, llm_id: 1, created_at: '2026-11-29T09:30:00.000Z', status: 'received', response: { response_text: 'New' } }];
      assert.deepEqual(factAssistants(row, next, LLMS).map((a) => [a.state, a.earlier])[0], ['answered', false]);
    }
    // The reply's own time, when it parses, is taken; a usable reply is the fact.
    assert.equal(factAfterWrite(old, sent, { id: 5, updated_at: '2026-11-29T09:10:00.000Z' }, rows).row.updated_at, '2026-11-29T09:10:00.000Z');
    const full = { ...old, ...sent, updated_at: '2026-11-29T09:10:00.000Z' };
    assert.deepEqual(factAfterWrite(old, sent, full, rows), { row: full, sure: true });
    assert.deepEqual(factAfterWrite(old, sent, { ...full, id: 6 }, rows).row.id, 5, 'another id is not this fact');
    // No checking at all: its own updated_at stays.
    assert.equal(factAfterWrite(old, sent, null, []).row.updated_at, old.updated_at);
  });

  test('checkingAfterVerdict: the reply laid over the page\'s copy, but its status only when "approved" or "rejected" (an id alone or a "received" left over must not bring the buttons back); the comment sent when the reply has none', () => {
    const base = rows[0];
    assert.deepEqual(checkingAfterVerdict({ ...base, status: 'received' }, { id: 30 }, 'approved'), { ...base, status: 'approved' });
    assert.deepEqual(checkingAfterVerdict({ ...base, status: 'received' }, null, 'rejected', 'Closed on Mondays'), { ...base, status: 'rejected', comment: 'Closed on Mondays' });
    assert.deepEqual(checkingAfterVerdict({ ...base, status: 'received' }, { id: 30, status: 'received' }, 'approved').status, 'approved');
    assert.deepEqual(checkingAfterVerdict(base, { id: 30, status: 'rejected', comment: 'x', user_id: 42 }, 'rejected', 'y'), { ...base, status: 'rejected', comment: 'x', user_id: 42 });
    assert.deepEqual(checkingAfterVerdict(base, { id: 99, status: 'rejected' }, 'approved'), { ...base, status: 'approved' }, 'another id is not this row');
  });

  test('app.js: the writes go through these helpers, reads and loads are numbered against writes (pinned copies), a load asked for while one is on its way runs again, and a slow reply moves the focus only from where it started', () => {
    const at = app.indexOf('function factsBlock(');
    const block = app.slice(at, app.indexOf('// ---------------------------------------------------------------- analytics', at));
    assert.match(block, /factAfterWrite\(null, req\.fact, data\)/);
    assert.match(block, /factAfterWrite\(f, req\.fact, data, checkings\)/);
    assert.match(block, /checkingAfterVerdict\(checkings\[i\], data, verdict, req\.comment\)/);
    assert.match(block, /checkings = overlay\('c', records\(data\), sent\)/);
    assert.match(block, /facts = overlay\('f', records\(f\.data\), sent\)/);
    assert.match(block, /if \(loading\) \{ again = true; return; \}/);
    assert.doesNotMatch(block, /const usable =/, 'no id-only check of its own');
    assert.equal((block.match(/if \(go\) focusKey/g) || []).length, 2, 'Save and the verdict');
  });
});
