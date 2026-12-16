// Owner's decision 81, revised on the evening of 11 Nov 2026 (backend 94), package P9 of build 55-36; contract 2.0.0 c:281,
// c:362-364. The words of the why block, the reply rule (answeredReply: a null or blank text is a failure) and the
// source rules that carry the decision: one POST /responses/why_because with the flat body (backend 87) from one place,
// one AI call at a time for the page, the answer drawn with mdView, kept until reload (module memory, never storage),
// the 44px Ask that stays focusable while locked. The screen itself: e2e/why.test.js. FRONT_DIR points the checks at
// another copy (a mutant or a deployed build), as in static.test.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const FRONT = process.env.FRONT_DIR
  ? pathToFileURL(path.resolve(process.env.FRONT_DIR) + path.sep)
  : new URL('../../ai-connect/', import.meta.url);
const { T, answeredReply, replyOf, whyBecausePath } = await import(new URL('texts.js', FRONT).href);
const css = fs.readFileSync(new URL('styles.css', FRONT), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const app = fs.readFileSync(new URL('app.js', FRONT), 'utf8');
const C = fs.readFileSync(new URL('../../ai-connect/ai-connect-api-v2-contract-2.0.0-202612111640.txt', import.meta.url), 'utf8').split('\n');
const c = (n) => C[n - 1];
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

test('words: the owner\'s failure text word for word (11 Nov 2026), plain text; Ask AI why / Ask again; a waiting line that promises no time; the line for another AI call on its way', () => {
  assert.equal(T.aiFailed, 'Something went wrong. Please email us at hello@zeroeight.app, describe what you did step by step and attach a screenshot.');
  assert.doesNotMatch(T.aiFailed, /mailto:|https?:|</, 'not a link');
  assert.equal(T.whyAsk, 'Ask AI why');
  assert.equal(T.whyAskAgain, 'Ask again');
  assert.equal(T.whyWaiting, 'Asking AI… This can take a while.');
  assert.doesNotMatch(T.whyWaiting, /\d|minute|second|hour/i, 'no duration promised');
  assert.equal(T.aiWaitOther, 'Waiting for another AI answer…');
  assert.equal(T.insightWhy, 'Why am I not in AI answers?');
  // Review of P9 (12 Nov 2026): an answer that comes while the focus is elsewhere is told in the waiting line.
  assert.equal(T.whyAnswered, 'AI answered. The answer is below.');
  assert.doesNotMatch(T.whyAnswered, /\d|minute|second|hour/i);
});

test('answeredReply (c:362-364: "{:id, :response_text} полученного ответа"): replyOf\'s two keys when the text has something in it; a null, blank or non-string text, or any other shape, is null (shown as the failure)', () => {
  assert.equal(c(362), 'POST /api/v2/responses/why_because');
  assert.equal(c(363), '    :question_id *обязательно');
  assert.equal(c(364), 'в ответе отдается {:id, :response_text} полученного ответа');
  assert.deepEqual(answeredReply({ id: 98, response_text: '# Почему' }), { id: 98, response_text: '# Почему' });
  assert.deepEqual(answeredReply({ id: 98, response_text: ' x ', created_at: 'y' }), { id: 98, response_text: ' x ' }, 'the text as sent, other keys left out');
  for (const data of [{ id: 98, response_text: null }, { id: 98, response_text: '' }, { id: 98, response_text: ' \n\t ' }, { id: 98 },
    { id: '98', response_text: 'x' }, { id: 1.5, response_text: 'x' }, { response_text: 'x' }, { id: 98, response_text: 5 }, null, undefined, [], 'x']) {
    assert.equal(answeredReply(data), null, JSON.stringify(data));
  }
  // replyOf keeps a null text (the shape is right); answeredReply has nothing to show for it.
  assert.deepEqual(replyOf({ id: 98, response_text: null }), { id: 98, response_text: null });
});

test('app.js: one POST /responses/why_because, from askWhy only, with the flat body {question_id} (backend 87); nothing while another AI call of the page is on its way; the reply through answeredReply; 401 / 403 left to api.js', () => {
  assert.equal(whyBecausePath(), '/responses/why_because');
  assert.equal((app.match(/whyBecausePath\(\)/g) || []).length, 1, 'one place sends it');
  assert.doesNotMatch(app.replace(/\/\/.*$/gm, ''), /why_because/, 'never a hand-written path (only comments name it)');
  const ask = fnSource('async function askWhy(');
  assert.match(ask, /if \(ai\.busy \|\| !Number\.isSafeInteger\(questionId\) \|\| questionId <= 0\) return;/, 'one AI call at a time for the page; an id only');
  assert.match(ask, /api\('POST', whyBecausePath\(\), \{ question_id: questionId \}\)/, 'flat: never {"response": {…}}');
  assert.match(ask, /reply = answeredReply\(data\);/);
  assert.match(ask, /if \(err\?\.isAuth\) \{ ai\.busy = null; return; \}/);
  assert.ok(ask.indexOf('ai.busy = { kind:') < ask.indexOf("api('POST'"), 'locked before it is sent');
});

// Build 55-39 P3 (owner's question 6, contract 1.5.1's category): the replies are kept — the page's own (whyOf(qid).got)
// beside the question's stored why_because rows (whyReplies of P1's list) —, the newest drawn under its label, the
// earlier ones folded; a failure counter instead of the outcome object, so a failure is still shown by one dialog only.
test('app.js: the why block — the replies drawn with mdView (text-only), kept in module memory (never storage) with the stored ones of GET /responses, drawn only under the question its dialog names; the item opens it with that question', () => {
  assert.match(app, /^const ai = \{ busy: null, why: new Map\(\), views: new Set\(\) \};$/m, 'module memory: until the page is reloaded');
  assert.match(app, /^const whyOf = \(qid\) => \{\n\s*if \(!ai\.why\.has\(qid\)\) ai\.why\.set\(qid, \{ got: \[\], failed: false, failure: 0, shown: 0, ready: false, open: 0 \}\);/m);
  const block = fnSource('function whyBlock(');
  assert.match(block, /const qid = question\.id;/);
  assert.match(block, /const st = whyOf\(qid\);/, 'its own question\'s memory only');
  assert.match(block, /const replies = repliesMemo\(\[list\.rows, st\.got\.length\], \(\) => whyReplies\(list\.rows, qid, st\.got\)\);/, 'fix round A of 55-39: the column is never held empty (fix round C: once per list read and reply received)');
  assert.match(block, /replace\(answer, newest \? \[label, mdView\(mdBlocks\(newest\.response_text\), \{ headBase: 4 \}\)\] : null\);/);
  assert.match(block, /onclick: \(\) => askWhy\(qid\)/);
  // Review of P9 (12 Nov 2026): a failure an earlier dialog has shown is neither shown nor alerted again; an answer
  // that comes while the focus has moved on is told in the status line.
  assert.match(block, /const skip = st\.shown;/);
  assert.match(block, /const failed = !mine && st\.failed && st\.failure > skip;\n\s*if \(failed\) st\.shown = st\.failure;/);
  assert.match(block, /else told = true;/);
  assert.match(block, /say\(wait, mine \? T\.whyWaiting : ai\.busy \? T\.aiWaitOther : told \? T\.whyAnswered : ''\);/);
  assert.match(block, /onClose: \(\) => \{\s*ai\.views\.delete\(paint\);\s*st\.open -= 1;/, 'a closed dialog paints nothing');
  assert.doesNotMatch(block, /\bapi\(|setAttribute\('style'|\.disabled\s*=/, 'no request of its own (the list is readChats\'); aria-disabled, never disabled');
  assert.ok(app.includes('fill: (sheet, base) => whyBlock(sheet, base.question, whyContext(base))'));
  const ask = fnSource('async function askWhy(');
  assert.match(ask, /if \(!st\.got\.some\(\(x\) => x\.id === reply\.id\)\) st\.got\.push\(\{ id: reply\.id, response_text: reply\.response_text, at \}\);/, 'kept, never replaced');
  assert.match(ask, /if \(!st\.open\) st\.ready = true;/, '"· ready" when it came while no dialog was open');
});

test('styles.css: Ask is a 44px target, grey on tint while locked (aria-disabled); the band takes no room when empty; the answer has no focus ring (it takes the focus by script only)', () => {
  assert.match(ruleBody('.why-before .why-ask') ?? '', /min-height:\s*var\(--tap\)/);
  assert.match(ruleBody('.why-before .why-ask') ?? '', /min-width:\s*160px/);
  assert.match(ruleBody('.reading-rail-row .button') ?? '', /min-height:\s*var\(--tap\)/);
  assert.match(ruleBody('.reading-dialog .button[aria-disabled="true"]') ?? '', /color:\s*var\(--ink-2\)/);
  assert.match(ruleBody('.reading-band') ?? '', /flex-wrap:\s*wrap/);
  assert.match(ruleBody('.reading-band.is-idle') ?? '', /min-height:\s*0;\s*padding:\s*0;\s*border:\s*0/);
  assert.match(ruleBody('.why-answer:focus') ?? '', /outline:\s*none/);
});
