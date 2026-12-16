// Build 55-41, step 2: the two offer functions of contract 1.6.0 on the analytics page (judgement calls 55-41 under the
// owner's standing rule "build every function of the contract", modelled on "Why am I not in AI answers?"): the Insights
// group "This offer" with "How AI answers see this offer" (POST /responses/existing_offering, c:282, c:366-368) and "How
// each AI sees this offer" (POST /responses/weighted_offering, c:283, c:370-373), their earlier replies from GET
// /responses?offering_id= (c:721-722; category c:784-785). Here: the words, the paths, the pure helper offerReplies
// (the rows of one window: per category, per offering, per assistant, merged with the replies received on the page),
// the marks, and the source and style rules that carry the design. The screen: e2e/offer-insights-55-41.test.js.
// FRONT_DIR points the checks at another copy.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const FRONT = process.env.FRONT_DIR
  ? pathToFileURL(path.resolve(process.env.FRONT_DIR) + path.sep)
  : new URL('../../ai-connect/', import.meta.url);
const {
  T, offerReplies, offeringReplies, existingOfferingPath, weightedOfferingPath, offeringResponseListPath, markParts, answeredReply,
} = await import(new URL('texts.js', FRONT).href);
const app = fs.readFileSync(new URL('app.js', FRONT), 'utf8');
const code = app.replace(/\/\/.*$/gm, '');
const css = fs.readFileSync(new URL('styles.css', FRONT), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const C = fs.readFileSync(new URL('../../ai-connect/ai-connect-api-v2-contract-2.0.0-202612111640.txt', import.meta.url), 'utf8').split('\n');
const RESPONSES = JSON.parse(C.slice(723 - 1, 779).join('\n')); // the GET /responses sample, c:723-779
const fnSource = (head) => {
  const at = app.indexOf(head);
  assert.ok(at >= 0, `${head} found`);
  return app.slice(at, app.indexOf('\n}\n', at));
};
const ruleBody = (sel, from = '') => {
  const start = from ? css.indexOf(from) : 0;
  assert.ok(start >= 0, `${from} found`);
  const esc = sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?:^|[}\\n])\\s*${esc}\\s*\\{([^{}]*)\\}`).exec(css.slice(start))?.[1] ?? null;
};
// A GET /responses row of an offering (1.6.0 keys, c:724-734).
const row = (id, category, at, extra = {}) => ({ id, base_response_id: null, created_at: at, request_text: 'P', response_text: `t${id}`,
  question_id: null, offering_id: 7, llm_id: 1, category, ...extra });

describe('words (judgement calls 55-41, the owner can change them)', () => {
  test('the group, the two items and their dialogs, word for word', () => {
    assert.equal(T.sideOffer, 'This offer');
    assert.equal(T.insightOfferExisting, 'How AI answers see this offer');
    assert.equal(T.offerExistingIntro, 'AI reads the answers collected for this offer so far and tells you how the offer comes across in them.');
    assert.equal(T.offerExistingAsk, 'Ask AI');
    assert.equal(T.whyAskAgain, 'Ask again', 'after a reply: the why block\'s word');
    assert.equal(T.insightOfferWeighted, 'How each AI sees this offer');
    assert.equal(T.offerWeightedIntro, 'Each AI assistant tells you how it sees this offer from what it already knows, not from the collected answers.');
    assert.equal(T.offerAssistant, 'Assistant');
    assert.equal(T.offerWeightedAsk('Claude'), 'Ask Claude');
    assert.equal(T.offerWeightedAskAgain('Claude'), 'Ask Claude again');
    assert.equal(T.offerNoAssistant, 'No AI assistant is switched on.');
  });

  test('the rest is the why block\'s: marks, waiting lines, reply labels, earlier replies, copy, the list\'s failure, the owner\'s words', () => {
    const block = fnSource('function offerBlock(');
    for (const key of ['whyWaiting', 'aiWaitOther', 'whyAnswered', 'whyReply', 'whyNewest', 'whyEarlier', 'summaryCopy', 'copied', 'whyCopied',
      'copyFailText', 'whyListFailed', 'tryAgain', 'checkConnection', 'aiFailed', 'whyAskAgain', 'chatSessionTime']) {
      assert.match(block, new RegExp(`T\\.${key}\\b`), key);
    }
    assert.match(app, /^const offerMark = \(kind, oid\) => \(ai\.busy\?\.kind === kind && ai\.busy\.offeringId === oid \? T\.whyAskingMark : offerAi\.get\(oid\)\?\.\[kind\]\.ready \? T\.whyReadyMark : ''\);$/m);
    assert.deepEqual(markParts(T.whyReadyMark), { word: 'ready', ready: true, say: ', ready to read' }, 'the item\'s " · ready" in 600, read "ready to read"');
    assert.deepEqual(markParts(T.whyAskingMark), { word: 'asking…', ready: false, say: ', asking…' });
  });
});

describe('paths (contract 1.6.0)', () => {
  test('the two POSTs and the offering\'s list, as the route lines and the sample write them', () => {
    assert.equal(existingOfferingPath(), '/responses/existing_offering');
    assert.equal(weightedOfferingPath(), '/responses/weighted_offering');
    assert.ok(C[282 - 1].includes(`/api/v2${existingOfferingPath()}(.:format)`), 'c:282');
    assert.ok(C[283 - 1].includes(`/api/v2${weightedOfferingPath()}(.:format)`), 'c:283');
    assert.equal(offeringResponseListPath(1), '/responses?offering_id=1');
    assert.equal(offeringResponseListPath(null), null, 'never "?offering_id=null"');
  });
});

describe('offerReplies (judgement call 55-41, as whyReplies)', () => {
  test('existing: the offering\'s existing_offering rows with a text, oldest first by created_at then id (a time that does not parse first); another category, another offering, a blank text left out; a row naming no offering kept; the first copy of an id', () => {
    const rows = [
      row(3, 'existing_offering', '2026-11-17T12:00:00Z'), row(1, 'existing_offering', '2026-11-16T12:00:00Z'), row(2, 'existing_offering', '2026-11-17T12:00:00Z'),
      row(9, 'existing_offering', 'garbage'), row(4, 'weighted_offering', '2026-11-17T13:00:00Z'), row(5, 'continue_chat', '2026-11-17T13:00:00Z', { base_response_id: 3 }),
      row(6, 'existing_offering', '2026-11-17T13:00:00Z', { offering_id: 8 }), row(7, 'existing_offering', '2026-11-17T13:00:00Z', { response_text: ' \n' }),
      row(8, 'existing_offering', '2026-11-17T13:00:00Z', { offering_id: null }), row(3, 'existing_offering', '2026-11-20T00:00:00Z', { response_text: 'a copy' }),
      row(10, 'question', '2026-11-17T13:00:00Z', { question_id: 5 }), { id: 'x' }, null,
    ];
    const got = offerReplies(rows, 7, 'existing_offering');
    assert.deepEqual(got.map((x) => x.id), [9, 1, 2, 3, 8]);
    assert.deepEqual(got[1], { id: 1, response_text: 't1', created_at: '2026-11-16T12:00:00Z', at: null, llmId: 1 });
    assert.equal(got.find((x) => x.id === 3).response_text, 't3', 'the first copy');
    assert.deepEqual(offerReplies(rows, 7, 'existing_offering').map((x) => x.id), offeringReplies(rows, 7, 'existing_offering').map((x) => x.id), 'the same rows as step 1\'s offeringReplies while nothing was received here');
  });

  test('weighted with an assistant: only the rows whose llm_id is it (a row naming none left out); without one, every weighted row', () => {
    const rows = [
      row(1, 'weighted_offering', '2026-11-17T10:00:00Z', { llm_id: 1 }), row(2, 'weighted_offering', '2026-11-17T11:00:00Z', { llm_id: 2 }),
      row(3, 'weighted_offering', '2026-11-17T12:00:00Z', { llm_id: 2 }), row(4, 'weighted_offering', '2026-11-17T13:00:00Z', { llm_id: null }),
      row(5, 'existing_offering', '2026-11-17T14:00:00Z', { llm_id: 2 }),
    ];
    assert.deepEqual(offerReplies(rows, 7, 'weighted_offering', [], 2).map((x) => x.id), [2, 3]);
    assert.deepEqual(offerReplies(rows, 7, 'weighted_offering', [], 1).map((x) => x.id), [1]);
    assert.deepEqual(offerReplies(rows, 7, 'weighted_offering', [], 3), []);
    assert.deepEqual(offerReplies(rows, 7, 'weighted_offering').map((x) => [x.id, x.llmId]), [[1, 1], [2, 2], [3, 2], [4, null]]);
  });

  test('the replies received here: after the listed rows in the order they came, blank ones left out; a listed one keeps its row\'s time and the press\'s; with an assistant only its own; a reply received here keeps whatever its listed copy says', () => {
    const rows = [row(11, 'weighted_offering', '2026-11-17T10:00:00Z', { llm_id: 2 }), row(12, 'weighted_offering', '2026-11-17T11:00:00Z', { llm_id: 2 })];
    const got = [
      { id: 21, response_text: 'here, Claude', at: 100, llmId: 2 }, { id: 12, response_text: 't12', at: 50, llmId: 2 },
      { id: 22, response_text: 'here, ChatGPT', at: 200, llmId: 1 }, { id: 23, response_text: '  ', at: 300, llmId: 2 },
    ];
    assert.deepEqual(offerReplies(rows, 7, 'weighted_offering', got, 2).map((x) => [x.id, x.created_at, x.at, x.llmId]),
      [[11, '2026-11-17T10:00:00Z', null, 2], [12, '2026-11-17T11:00:00Z', 50, 2], [21, null, 100, 2]]);
    assert.deepEqual(offerReplies(rows, 7, 'weighted_offering', got, 1).map((x) => x.id), [22], 'ChatGPT\'s alone');
    assert.deepEqual(offerReplies(null, 7, 'weighted_offering', got, 2).map((x) => x.id), [21, 12], 'no read yet: the replies of this page');
    // Relabelled copies (the sample's row-97 pattern): kept under the call that made them, with the listed time.
    const relabelled = [row(31, 'continue_chat', '2026-11-17T09:00:00Z', { llm_id: 1 }), row(32, 'existing_offering', '2026-11-17T10:00:00Z', { response_text: null })];
    const mine = [{ id: 31, response_text: 'from the call', at: 7, llmId: 2 }, { id: 32, response_text: 'second', at: 8, llmId: 2 }];
    assert.deepEqual(offerReplies(relabelled, 7, 'weighted_offering', mine, 2), [
      { id: 31, response_text: 't31', created_at: '2026-11-17T09:00:00Z', at: 7, llmId: 2 },
      { id: 32, response_text: 'second', created_at: '2026-11-17T10:00:00Z', at: 8, llmId: 2 },
    ]);
    assert.deepEqual(offerReplies(relabelled, 7, 'weighted_offering', mine, 1), [], 'never under another assistant');
    const existing = [{ id: 41, response_text: 'existing here', at: 9, llmId: null }];
    assert.deepEqual(offerReplies([], 7, 'existing_offering', existing).map((x) => [x.id, x.llmId]), [[41, null]]);
  });

  test('nothing for a bad call; the contract\'s sample has no such row', () => {
    for (const [o, k] of [['7', 'existing_offering'], [null, 'weighted_offering'], [7, 'why_because'], [7, 'question'], [7, undefined]]) {
      assert.deepEqual(offerReplies([row(1, 'existing_offering', '2026-11-17T10:00:00Z')], o, k), [], JSON.stringify([o, k]));
    }
    assert.deepEqual(offerReplies('x', 7, 'existing_offering', 'y'), []);
    assert.deepEqual(offerReplies(RESPONSES, 7, 'existing_offering'), [], 'row 88 names offering 7 but is "question"');
    assert.deepEqual(offerReplies(RESPONSES, 57, 'weighted_offering'), [], 'row 97 names offering 57 but is "continue_chat"');
  });
});

describe('app.js', () => {
  test('askOffer: ONE flat POST per press with the params of c:366-373 only (backend 87), locked page-wide (ai.busy, with why_because and continue_chat) before it is sent; the reply through answeredReply; 401 / 403 left to api.js; any failure counted, the replies kept', () => {
    const ask = fnSource('async function askOffer(');
    assert.match(ask, /if \(ai\.busy \|\| \(!weighted && kind !== 'existing'\) \|\| !isIdNo\(offeringId\) \|\| \(weighted && !isIdNo\(llmId\)\)\) return;/);
    assert.match(ask, /ai\.busy = \{ kind, offeringId, llmId: weighted \? llmId : null \};/);
    assert.ok(ask.indexOf('ai.busy = { kind,') < ask.indexOf("api('POST'"), 'locked before it is sent');
    assert.match(ask, /api\('POST', weightedOfferingPath\(\), \{ offering_id: offeringId, llm_id: llmId \}\)/);
    assert.match(ask, /api\('POST', existingOfferingPath\(\), \{ offering_id: offeringId \}\)/);
    assert.match(ask, /reply = answeredReply\(data\);/);
    assert.match(ask, /if \(err\?\.isAuth\) \{ ai\.busy = null; return; \}/);
    assert.match(ask, /if \(!st\.got\.some\(\(x\) => x\.id === reply\.id\)\) st\.got\.push\(\{ id: reply\.id, response_text: reply\.response_text, at, llmId: weighted \? llmId : null \}\);/, 'kept, never replaced');
    assert.match(ask, /if \(!st\.open\) st\.ready = true;/, '"· ready" when it came while no window was open');
    assert.match(ask, /st\.failed = true;\s*st\.failure \+= 1;/);
    assert.equal(answeredReply({ id: 100003, response_text: '# Reply' }).id, 100003, 'c:368 / c:373: {:id, :response_text}');
    // The only callers: the windows' Ask.
    assert.equal((code.match(/askOffer\(/g) || []).length, 2, 'the definition and offerBlock\'s Ask');
  });

  test('readOfferList: one GET /responses?offering_id= per offer per page (a read on its way awaited), sent on a window\'s first opening and by its Try again only; never on hover or focus', () => {
    const read = fnSource('function readOfferList(');
    assert.match(read, /if \(list\.reading\) return list\.reading;/);
    assert.match(read, /const path = offeringResponseListPath\(oid\);\s*if \(!path\) return Promise\.reject/);
    assert.match(read, /list\.rows = responseRows\(data\);/);
    const block = fnSource('function offerBlock(');
    assert.match(block, /if \(isIdNo\(oid\) && !list\.rows && !list\.reading && !list\.checkedAt\) readOfferList\(oid\)\.catch\(\(\) => \{\}\);/, 'once per offer per page');
    assert.equal((code.match(/readOfferList\(oid\)\.catch/g) || []).length, 2, 'the opening and Try again');
    assert.doesNotMatch(block, /\bapi\(|setInterval|addEventListener|localStorage|sessionStorage|setAttribute\('style'|\.disabled\s*=/, 'no request of its own; aria-disabled, never disabled');
    assert.doesNotMatch(block, /setTimeout\(\(\) => (?!copy\.say|more\()/, 'only the copy label\'s 2 s timer and the earlier replies\' drawing chain');
  });

  test('offerBlock: memory per offer id; the replies per window (existing: all; weighted: the chosen assistant\'s) worked out once per list read, reply received and choice; the chooser sends nothing; the item loses "· ready" when opened; a reply takes the focus only from Ask or the window', () => {
    const block = fnSource('function offerBlock(');
    assert.match(block, /const oid = offering\.id;\s*const mem = offerOf\(oid\);\s*const st = mem\[kind\];/, 'its own offer\'s memory only');
    assert.match(block, /st\.open \+= 1;\s*st\.ready = false;/);
    assert.match(block, /const replies = repliesMemo\(\[list\.rows, st\.got\.length, chosen\],\s*\(\) => \(weighted && chosen === null \? \[\] : offerReplies\(list\.rows, oid, category, st\.got, chosen\)\)\);/);
    assert.match(block, /if \(weighted && !llms\.some\(\(l\) => l\.id === st\.chosen\)\) st\.chosen = \(llms\.find\(\(l\) => l\.id === first\) \?\? llms\[0\]\)\?\.id \?\? null;/, 'kept per offer; default step 3\'s first, else the first');
    const change = block.slice(block.indexOf('onchange: () => {'), block.indexOf('},', block.indexOf('onchange: () => {')));
    assert.match(change, /st\.chosen = l\.id;/);
    assert.doesNotMatch(change, /askOffer|readOfferList|api\(/, 'changing the chooser sends nothing');
    assert.match(block, /type: 'radio', class: 'offer-llm-input', name: `offer-llm-\$\{oid\}`/, 'native radios: one choice, the arrows move it');
    assert.match(block, /h\('fieldset', \{ class: 'offer-llms' \}, h\('legend', \{ class: 'offer-llms-legend' \}, T\.offerAssistant\)/);
    assert.match(block, /onclick: \(\) => askOffer\(kind, oid, weighted \? st\.chosen : null\)/);
    assert.match(block, /if \(!ae \|\| ae === document\.body \|\| ae === ask \|\| ae === sheet\.dialog \|\| !ae\.isConnected\) answer\.focus\(\{ preventScroll: true \}\);\s*else told = true;/);
    assert.match(block, /const failNo = weighted \? \(st\.failedBy\.get\(chosen\) \?\? 0\) : st\.failed \? st\.failure : 0;\s*const failed = !here && failNo > \(weighted \? \(skipBy\.get\(chosen\) \?\? 0\) : skip\);\s*if \(failed\) \{ if \(weighted\) st\.shownBy\.set\(chosen, failNo\); else st\.shown = failNo; \}\s*say\(error, failed \? T\.aiFailed : ''\);/, 'each failure shown by one window');
    assert.match(block, /say\(wait, here \? T\.whyWaiting : b \? T\.aiWaitOther : told \? T\.whyAnswered : ''\);/);
    assert.match(block, /dotLine\(label, \[T\.whyReply\(replies\.length\), who, whenOf\(newest\), replies\.length > 1 \? h\('span', \{ class: 'reading-newest' \}, T\.whyNewest\) : null\]\);/, 'the head names the assistant (weighted)');
    assert.match(block, /replace\(answer, newest \? \[label, mdView\(mdBlocks\(newest\.response_text\), \{ headBase: 4 \}\)\] : null\);/, 'text-only: mdView');
    assert.match(block, /replace\(earlier, older\.slice\(0, EARLIER_STEP\)\.map\(item\)\);/, 'the earlier replies staged as the why block\'s');
    assert.match(block, /onClose: \(\) => \{\s*ai\.views\.delete\(paint\);\s*st\.open -= 1;/, 'a closed window paints nothing');
    assert.match(app, /^const offerAi = new Map\(\);$/m, 'module memory: until the page is reloaded');
  });

  test('review of step 2, the weighted window is the chosen assistant\'s: a call for another chip is "another AI answer" there; its reply keeps the column and is read out ("Claude, ready to read"); a failure is its assistant\'s, shown while it is chosen, kept until that assistant\'s next reply; the existing window unchanged', () => {
    const block = fnSource('function offerBlock(');
    assert.match(block, /const here = mine && \(!weighted \|\| b\.llmId === chosen\);/, 'only the chosen assistant\'s call is this column\'s');
    assert.match(block, /const skipBy = weighted \? new Map\(st\.shownBy\) : null;/, 'failures shown by an earlier window, per assistant');
    assert.match(block, /const arrivedHere = arrived && \(!weighted \|\| waitedFor === chosen\);/);
    assert.match(block, /if \(arrived && !arrivedHere && st\.fresh\.has\(waitedFor\)\) \{\s*status\.textContent = '';\s*status\.textContent = `\$\{nameFor\(waitedFor\)\}\$\{T\.readyToReadSay\}`;\s*\}/, 'a reply for another chip (succeeded: in fresh) read out, no new words');
    assert.match(block, /waited = mine;\s*waitedFor = mine \? b\.llmId : null;/);
    assert.match(block, /if \(arrivedHere && newest\) \{/, 'the focus moves only for the column\'s own reply');
    assert.equal(T.readyToReadSay, ', ready to read', 'the chip\'s own words (markParts)');
    assert.equal(`Claude${T.readyToReadSay}`, `Claude${markParts(T.whyReadyMark).say}`);
    const ask = fnSource('async function askOffer(');
    assert.match(ask, /st\.fresh\.add\(llmId\);[^\n]*\n\s*st\.failedBy\.delete\(llmId\);/, 'a reply clears its own assistant\'s failure only');
    assert.match(ask, /st\.failure \+= 1;\s*if \(weighted\) st\.failedBy\.set\(llmId, st\.failure\);/);
    assert.match(app, /weighted: \{ \.\.\.calls\(\), chosen: null, fresh: new Set\(\), failedBy: new Map\(\), shownBy: new Map\(\) \}/);
  });

  test('the menu: "This offer" between "Your business" and "This question" (its caption the offer\'s title, its own list); its two items first in readerRows (group \'offer\'), shown whenever an offer is chosen, opening a window that names no question', () => {
    assert.match(code, /h\('div', \{ class: 'side-group side-group-offer' \}, h\('h3', \{ class: 'side-group-title' \}, T\.sideOffer\), offerCaption, offerList\)/);
    assert.ok(code.indexOf("class: 'side-group side-group-business'") < code.indexOf("class: 'side-group side-group-offer'")
      && code.indexOf("class: 'side-group side-group-offer'") < code.indexOf("class: 'side-group side-group-question'"));
    const rows = app.slice(app.indexOf('const readerRows = ['), app.indexOf('].map((block) =>', app.indexOf('const readerRows = [')));
    assert.ok(rows.indexOf("key: 'existing', group: 'offer'") >= 0 && rows.indexOf("key: 'existing'") < rows.indexOf("key: 'weighted'")
      && rows.indexOf("key: 'weighted', group: 'offer'") < rows.indexOf("key: 'summary'"), 'existing, weighted, then the question\'s items');
    assert.ok(rows.includes("mark: () => offerMark('existing', sel.offering?.id), marks: [T.whyAskingMark, T.whyReadyMark], fill: (sheet, base) => offerBlock(sheet, 'existing', base.offering)"));
    assert.ok(rows.includes("fill: (sheet, base) => offerBlock(sheet, 'weighted', base.offering, { llms: offerLlms(), first: sel.llms[0]?.id ?? null })"));
    assert.match(code, /const offerLlms = \(\) => activeLlms\.map\(\(l\) => \(\{ id: l\.id, name: nameOf\(l\) \}\)\);/, 'the active ones in GET /llms order, step 3\'s names');
    assert.match(code, /offerList\.append\(\.\.\.readerRows\.filter\(\(r\) => r\.block\.group === 'offer'\)\.map\(\(r\) => r\.row\)\);/);
    assert.match(code, /readerList\.append\(\.\.\.readerRows\.filter\(\(r\) => r\.block\.group !== 'offer'\)\.map\(\(r\) => r\.row\)\);/);
    const sync = app.slice(app.indexOf('const syncReaders = ('), app.indexOf('const openReader = ('));
    assert.match(sync, /const on = Boolean\(\(block\.group === 'offer' \? sel\.offering : sel\.question\) && block\.shown\(\)\);/);
    assert.match(sync, /const offerTitle = text\(sel\.offering\?\.title\);/);
    const open = app.slice(app.indexOf('const openReader = ('), app.indexOf('// Re-render the switches'));
    assert.match(open, /const base = \{ place: sel\.place, offering: sel\.offering, question: offerOnly \? null : sel\.question \};/);
    assert.match(open, /if \(!base\.place \|\| !base\.offering \|\| \(!offerOnly && !base\.question\)\) return;/);
    const dialog = fnSource('function readingDialog(');
    assert.match(dialog, /question \? \[' · ', h\('span', \{ class: 'q', lang: langOf\(question\.text\) \}, text\(question\.text\)\)\] : null/, 'no question: business · offer');
    // The phone's fold counts every reading item shown (readerRows), the offer's too.
    const side = app.slice(app.indexOf('const syncSide = () => {'), app.indexOf('\n  };', app.indexOf('const syncSide = () => {')));
    assert.match(side, /\+ readerRows\.filter\(\(r\) => !r\.row\.hidden\)\.length;/);
    assert.match(side, /const many = n >= 3;/);
  });
});

describe('styles.css', () => {
  test('the group: drawn while it has an item, held unseen with them; the caption Georgia italic 13/18 ink-3, two lines, no quotes; its list ruled as the question\'s', () => {
    assert.match(ruleBody('.side-group-offer:not(:has(.side-reader:not([hidden])))') ?? '', /display:\s*none/);
    assert.match(ruleBody('.side-group-offer:not(:has(.side-reader:not([hidden], .is-held)))') ?? '', /visibility:\s*hidden/);
    const cap = ruleBody('.side-offer-caption') ?? '';
    assert.match(cap, /-webkit-line-clamp:\s*2/);
    assert.match(cap, /color:\s*var\(--ink-3\);\s*font:\s*italic 400 13px\/18px var\(--serif\)/);
    assert.equal(ruleBody('.side-offer-caption::before'), null, 'no quotes');
    assert.match(ruleBody('.side-offer-items:not(:has(.side-reader:not([hidden])))') ?? '', /display:\s*none/);
    assert.match(css, /@media \(min-width: 1024px\) \{ \.side-offer-items \{ border-bottom: 1px solid var\(--hairline\); \} \}/);
    assert.match(css, /@media \(max-width: 599px\) \{\s*\.side\.is-many [^{}]*\{ margin-top: 18px; \}\s*\.side\.is-many \.side-offer-caption \{ display: block; margin-bottom: 6px; white-space: nowrap; text-overflow: ellipsis; \}/, 'the folded phone menu: one line, as the question');
    assert.match(css, /\.side\.is-many \.side-offer-caption \{[^{}]*\}\s*\.side\.is-many \.side-offer-items \{ border-bottom: 1px solid var\(--hairline\); \}\s*\}/, 'review of step 2: the opened phone fold closes the offer\'s list on a hairline, as the business group\'s heads');
  });

  test('the windows: the why block\'s look (the primary Ask 44px, the owner\'s words in red, the framed reply, numbered steps); the chooser\'s chips: ink when chosen, a ring on keyboard focus, 44px on a phone or a coarse pointer, a heavier frame in forced colours', () => {
    assert.match(ruleBody('.offer-before .offer-ask') ?? '', /min-width:\s*160px;\s*min-height:\s*var\(--tap\)/);
    assert.match(ruleBody('.reading-band > .offer-error') ?? '', /color:\s*var\(--error\)/);
    assert.match(ruleBody('.offer-intro') ?? '', /font:\s*17px\/28px var\(--sans\)/);
    assert.match(ruleBody('.reading-offer .offer-answer') ?? '', /border-top:\s*3px solid var\(--ink\)/);
    assert.match(ruleBody('.reading-offer .md > ul > li::before') ?? '', /content:\s*counter\(offer-step\)/);
    assert.match(ruleBody('.offer-llm:has(.offer-llm-input:checked)') ?? '', /background:\s*var\(--ink\);\s*color:\s*var\(--paper\)/);
    assert.match(ruleBody('.offer-llm:has(.offer-llm-input:focus-visible)') ?? '', /outline:\s*2px solid var\(--ink\)/);
    assert.match(ruleBody('.offer-llm-input') ?? '', /position:\s*absolute;\s*inset:\s*0;[^}]*opacity:\s*0/, 'the native radio over the whole chip');
    assert.match(css, /@media \(pointer: coarse\), \(max-width: 599px\) \{ \.offer-llm \{ min-height: var\(--tap\); \} \}/);
    const forced = css.slice(css.lastIndexOf('@media (forced-colors: active) {'));
    assert.match(forced, /\.offer-llm:has\(\.offer-llm-input:checked\) \{ border-width: 2px;/);
  });
});
