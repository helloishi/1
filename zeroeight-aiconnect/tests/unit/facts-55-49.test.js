// Build 55-49 (docs/design-facts-55-49/spec.md): the facts page's new pure helpers (texts.js: factRowWaiting, factsTally,
// factsMark, factIdea / factUnfinished), its words (the ban list over every facts* word: nothing the backend does not do
// may be said) and the two one-line switches FACTS and FACTS_PLACE. FRONT_DIR points the checks at another copy.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const FRONT = process.env.FRONT_DIR
  ? pathToFileURL(path.resolve(process.env.FRONT_DIR) + path.sep)
  : new URL('../../ai-connect/', import.meta.url);
const { T, FACTS_PLACE, FACT_FRESH_MS, factRowWaiting, factsTally, factsMark, factsAwaiting, factAssistants, factIdea, factUnfinished,
  factTopics, factRank, weekOrder, weekBatch, weekCanMore, dietWords, shortText, confirmedFacts, siteChecks } = await import(new URL('texts.js', FRONT).href);
const source = fs.readFileSync(new URL('texts.js', FRONT), 'utf8');
const app = fs.readFileSync(new URL('app.js', FRONT), 'utf8');
const css = fs.readFileSync(new URL('styles.css', FRONT), 'utf8');
const mock = fs.readFileSync(new URL('../../mock/server.js', import.meta.url), 'utf8');
const block = app.slice(app.indexOf('function factsBlock('), app.indexOf('// ---------------------------------------------------------------- analytics', app.indexOf('function factsBlock(')));

const { sampleText } = await import('../contract/check.js');
const LLMS = [{ id: 1, active: true }, { id: 2, active: true }, { id: 3, active: false }];
const HOUR = 60 * 60 * 1000;
const NOW = Date.parse('2026-11-30T12:00:00.000Z');
const iso = (ms) => new Date(ms).toISOString();
const fact = (id, age, extra = {}) => ({ id, place_id: 12, title: `Fact ${id}`, description: '', created_at: iso(NOW - age), updated_at: iso(NOW - age), user_id: 27, ...extra });
const row = (id, factId, llm, age, extra = {}) => ({ id, fact_id: factId, llm_id: llm, created_at: iso(NOW - age), status: 'received', comment: null, response: { response_text: 'Yes.' }, ...extra });
const waits = (id, factId, llm, age) => row(id, factId, llm, age, { status: 'requested', response: null });

describe('factRowWaiting and factsTally: what the page says is awaited', () => {
  test('the contract\'s sample (c:432-588 of 2.0.0): fact 1, assistant 2 answered (approved) and assistant 1 with no checking of an old fact — 1 answer, marked, nothing waiting, nothing lost, nothing blocked', () => {
    const facts = JSON.parse(sampleText('facts#index'));
    const checkings = JSON.parse(sampleText('fact_checkings#index'));
    const first = facts.find((f) => f.id === 1);
    const t = factsTally([first], checkings, LLMS, { now: NOW + 365 * 24 * HOUR });
    assert.deepEqual(t, { facts: 1, answers: 1, toCheck: 0, correct: 1, wrong: 0, waiting: 0, lost: 0 });
    assert.deepEqual(factAssistants(first, checkings, LLMS).map((a) => a.state), ['missing', 'answered']);
    assert.deepEqual(factsMark([first], checkings, LLMS, { now: NOW + 365 * 24 * HOUR }), { kind: 'done', n: 1 });
  });

  test('a checking without its answer: 2 hours old waiting, 2 days old lost (answer 127), an unparsable time waiting; an assistant with no checking: waiting only for a fact made in the last day or by this page', () => {
    const f = fact(7, 40 * HOUR);
    const one = (rows, opts) => factsTally([f], rows, LLMS.slice(0, 1), { now: NOW, ...opts });
    assert.deepEqual([one([waits(1, 7, 1, 2 * HOUR)]).waiting, one([waits(1, 7, 1, 2 * HOUR)]).lost], [1, 0]);
    assert.deepEqual([one([waits(1, 7, 1, 48 * HOUR)]).waiting, one([waits(1, 7, 1, 48 * HOUR)]).lost], [0, 1]);
    assert.equal(one([{ ...waits(1, 7, 1, 0), created_at: 'soon' }]).waiting, 1);
    assert.deepEqual([one([]).waiting, one([]).lost], [0, 0], 'no checking of an old fact: in no count');
    assert.equal(one([], { wrote: new Set([7]) }).waiting, 1);
    assert.equal(factsTally([fact(8, HOUR)], [], LLMS, { now: NOW }).waiting, 2, 'made an hour ago');
    assert.equal(factRowWaiting({ state: 'answered' }, f, { now: NOW }), false);
    assert.equal(factRowWaiting(null, f), false);
  });

  test('the same "fresh" rule as the checks (factsAwaiting), except a checking older than a day: still asked for once a minute, no longer said to be on its way', () => {
    for (const age of [0, HOUR, FACT_FRESH_MS - 1, FACT_FRESH_MS, 2 * FACT_FRESH_MS]) {
      const f = fact(9, age);
      const said = factRowWaiting(factAssistants(f, [], LLMS)[0], f, { now: NOW });
      assert.equal(said, factsAwaiting([f], [], LLMS, { now: NOW }), `a fact ${age} ms old`);
    }
    const f = fact(9, 72 * HOUR);
    assert.equal(factsAwaiting([f], [waits(1, 9, 1, 48 * HOUR)], LLMS, { now: NOW }), true);
    assert.equal((source.match(/now - at < freshMs/g) || []).length, 1, 'one rule');
  });

  test('done with a lost answer: every received answer marked, one that never came — counted apart, the mark "done for now"', () => {
    const facts = [fact(1, 72 * HOUR), fact(2, 72 * HOUR)];
    const rows = [row(1, 1, 1, 70 * HOUR, { status: 'approved' }), waits(2, 1, 2, 70 * HOUR), row(3, 2, 1, 70 * HOUR, { status: 'rejected' }), row(4, 2, 2, 70 * HOUR, { status: 'approved' })];
    assert.deepEqual(factsTally(facts, rows, LLMS, { now: NOW }), { facts: 2, answers: 3, toCheck: 0, correct: 2, wrong: 1, waiting: 0, lost: 1 });
    assert.deepEqual(factsMark(facts, rows, LLMS, { now: NOW }), { kind: 'done', n: 2 });
    assert.deepEqual(factsTally(null, null, null), { facts: 0, answers: 0, toCheck: 0, correct: 0, wrong: 0, waiting: 0, lost: 0 });
  });
});

describe('the sentence starts ("Need an idea?")', () => {
  test('a start alone is unfinished — with or without its space, its comma, "…", another case; anything after it is a fact', () => {
    for (const x of T.factsIdeas) {
      for (const s of [x.start, x.start.trim(), `${x.start.trim()}…`, `${x.start.trim()}...`, x.start.toUpperCase(), x.start.replace(',', '')]) assert.equal(factUnfinished(s), true, JSON.stringify(s));
      assert.equal(factIdea(x.start), x);
      assert.equal(factUnfinished(x.example), false, 'its own example is a fact');
    }
    for (const s of ['We are open until 22:00', 'Dogs are welcome', 'Dogs are…allowed', 'The price of a set lunch is £14', 'The entrance has no steps', 'Открыты до полуночи', '', null, undefined]) assert.equal(factUnfinished(s), false, String(s));
  });

  test('a start holds nothing about any business (no digit, price or time), and is a real beginning of its example', () => {
    for (const x of T.factsIdeas) {
      assert.doesNotMatch(x.start, /[\d£]/);
      assert.ok(x.example.startsWith(x.start), x.name);
    }
    assert.equal(T.factsIdeas.length, 6);
  });
});

describe('the facts words', () => {
  // Every word of the block, functions called with samples.
  const words = Object.entries(T).filter(([k]) => k.startsWith('facts')).flatMap(([k, v]) => {
    const flat = (x) => (typeof x === 'string' ? [x] : Array.isArray(x) ? x.flatMap(flat) : x && typeof x === 'object' ? Object.values(x).flatMap(flat) : []);
    return (typeof v === 'function' ? [v(1), v(2), v('Claude'), v({ correct: 5, wrong: 1 })] : flat(v)).map((s) => [k, String(s)]);
  });

  test('the ban list: nothing the backend does not do, no measure of AI, no time promised, no "checking" of AI', () => {
    assert.ok(words.length > 100);
    const BAN = /knows? about you|learn|remember|will use|accura|score|%|\bfixed\b|minutes|only you|all checked|asking AI|our translation/i;
    // 55-55: the owner's own line under the confirmed facts is the one exception to "only you"; 55-56 (owner, 6 Dec 2026):
    // "Only your team" (backend question 175 asks who exactly sees the facts).
    assert.deepEqual(words.filter(([k, s]) => BAN.test(s) && k !== 'factsConfirmedNote'), []);
    assert.equal(T.factsConfirmedNote, 'Not published yet.');
    // 55-55 (passport hackathon, jury): never "verified", "official", "checked by us", nor the inside words.
    const BAN_55 = /verif|official|checked by us|passport|evidence|contradict|certif|guarantee|safe for/i;
    assert.deepEqual(words.filter(([, s]) => BAN_55.test(s)), []);
    assert.deepEqual(['factsSkip', 'factsNotSure', 'factsAskLater'].filter((k) => k in T), [], 'no "Not sure": the contract has no such status');
  });

  test('the counted words', () => {
    assert.deepEqual([1, 2].map(T.factsToCheck), ['1 answer to check', '2 answers to check']);
    // 55-56 (owner, 6 Dec 2026): "small checks", the finish line, three short lines above and no steps list.
    assert.deepEqual([1, 5].map(T.factsWeekTitle), ['This week: 1 small check', 'This week: 5 small checks']);
    assert.deepEqual([1, 5].map(T.factsWeekAllDone), ["Done. That's this week.", "All 5 done. That's this week."]);
    assert.deepEqual([T.factsLead, T.factsHowLine, T.factsHonest].map((s) => typeof s), ['string', 'string', 'string']);
    assert.deepEqual(['factsSteps', 'factsWeekUndoNote'].filter((k) => k in T), [], '55-56: the steps list and the Undo note are gone');
    assert.deepEqual([T.factsDone({ correct: 5, wrong: 1 }), T.factsDone({ correct: 2 }), T.factsDone({ wrong: 1 })],
      ['Done for now. Every answer here is marked: 5 right, 1 wrong.', 'Done for now. Every answer here is marked: 2 right.', 'Done for now. Every answer here is marked: 1 wrong.']);
    assert.deepEqual([T.factsItemMarked({ correct: 2 }), T.factsItemMarked({ correct: 1, wrong: 1 })], ['marked: 2 right', 'marked: 1 right, 1 wrong']);
    assert.deepEqual([1, 2].map(T.factsLost), ['1 answer has not come.', '2 answers have not come.']);
  });

  test('the made-up example says so, and never uses a product\'s name', () => {
    assert.equal(T.factsExampleTag, 'Made-up example');
    assert.equal(T.factsExampleNote, 'Not your business. Nothing here is saved or counted.');
    assert.doesNotMatch(JSON.stringify([T.factsExampleFact, T.factsExampleAnswers]), /ChatGPT|Claude|Gemini|Perplexity|gpt/i);
  });
});

describe('the switches and the source', () => {
  test('FACTS_PLACE is one line of two values, and FACTS stays the one line the mock\'s gate replaces', () => {
    assert.equal((source.match(/^export const FACTS_PLACE = '(?:workspace|panel)';$/gm) || []).length, 1);
    assert.equal(FACTS_PLACE, 'workspace');
    const gate = mock.match(/const FACTS_GATE = \/(.+)\/m;/)[1];
    assert.equal((source.match(new RegExp(gate, 'gm')) || []).length, 1);
  });

  test('the block: nothing stored, no request of its own, nothing on focus, hover or visibility; the workspace rules are screen-only and hide the page by visibility', () => {
    assert.doesNotMatch(block, /localStorage|sessionStorage|indexedDB|innerHTML|setInterval|visibilitychange|onfocus|onmouse|pointerenter/);
    // 55-60: + the batch's Send, a POST /facts for each website card marked right (or corrected).
    // 55-61: + the batch's PATCH of a fact ("My fact has changed", sent with Send).
    assert.equal((block.match(/\bapi\('/g) || []).length, 8, 'a read of the checkings, a load\'s GET, POST, PATCH and DELETE of a fact, PATCH of a checking, the batch\'s POST and PATCH of a fact');
    const wide = css.slice(css.indexOf('/* Build 55-49, FACTS_PLACE'), css.indexOf('/* 55-40 visual'));
    assert.match(wide, /@media screen and \(min-width: 1024px\)/);
    assert.match(wide, /> :not\(\.side\) \{ visibility: hidden; \}/);
    assert.doesNotMatch(wide, /> :not\(\.side\) \{[^}]*display/);
    assert.doesNotMatch(css.slice(css.indexOf('/* "Facts about your business" (contract 1.7.0'), css.indexOf('.side:not(:has(.suggest-card')).match(/\.facts-[^}]*\}/g).join('\n'), /--accent|--series/);
  });
});

// Build 55-55 (passport hackathon, owner's "++" of 5 Dec 2026): the new pure helpers.
describe('55-55: "This week: 5 to check", the allergen line, confirmed facts, website ↔ facts', () => {
  test('topics by the published keyword rule; hours, address, phone, booking rank first, the rest after', () => {
    assert.deepEqual(factTopics('We are open until midnight on Fridays'), ['hours']);
    assert.deepEqual(factTopics('Our address is 5 High Street, TW9 1AA'), ['address']);
    assert.deepEqual(factTopics('Call us on 020 8940 1234'), ['phone']);
    assert.deepEqual(factTopics('To book, use our website'), ['booking']);
    assert.deepEqual(factTopics('Dogs are welcome inside'), ['dogs']);
    assert.deepEqual(factTopics('High chairs for children'), ['kids']);
    assert.deepEqual(factTopics('Best desserts around'), []);
    assert.deepEqual(factTopics('Лучшие десерты в округе'), []);
    assert.deepEqual(factTopics('The reopening of our bookshop'), [], 'whole words only');
    assert.deepEqual(['Open 9:00', 'Address: x', 'phone us', 'booking', 'dogs welcome', 'cake'].map(factRank), [0, 1, 2, 3, 4, 4]);
  });
  test('weekOrder: rank, then newest answer, then id; weekBatch: 5, "Show 5 more" up to 10, then a new batch', () => {
    const rows = [
      { id: 1, text: 'Best cake', at: '2026-12-05T10:00:00Z' },
      { id: 2, text: 'Dogs welcome', at: '2026-12-05T11:00:00Z' },
      { id: 3, text: 'We are open on Sundays', at: '2026-12-01T10:00:00Z' },
      { id: 4, text: 'Book online', at: '2026-12-04T10:00:00Z' },
      { id: 5, text: 'We open at 8:00', at: '2026-12-03T10:00:00Z' },
      { id: 6, text: 'Best cake', at: 'soon' },
    ];
    assert.deepEqual(weekOrder(rows).map((x) => x.id), [5, 3, 4, 2, 1, 6]);
    const q = Array.from({ length: 23 }, (_, i) => i + 1);
    const first = weekBatch([], q);
    assert.deepEqual(first, [1, 2, 3, 4, 5]);
    assert.deepEqual(weekBatch(first, q), first, 'stable without a press');
    const ten = weekBatch(first, q.slice(2), { more: true });
    assert.deepEqual(ten, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    assert.deepEqual(weekBatch(ten, q.slice(10), { more: true }), ten, 'never more than 10 while some are open');
    assert.equal(weekCanMore(ten, q.slice(10)), false);
    const all = () => true;
    assert.equal(weekCanMore(ten, q.slice(10), { done: all }), true);
    assert.deepEqual(weekBatch(ten, q.slice(10), { more: true, done: all }), [11, 12, 13, 14, 15]);
    assert.equal(weekCanMore([1, 2], []), false);
  });
  test('the allergen line, the short excerpt', () => {
    for (const s of ['Vegan options', 'vegetarian menu', 'Gluten-free bread', 'gluten free', 'Halal meat', 'Allergens listed']) assert.equal(dietWords(s), true, s);
    for (const s of ['Open late', 'Veganism talk', '', null]) assert.equal(dietWords(s), false, String(s));
    assert.equal(shortText('## Hi\n**bold** text'), 'Hi bold text');
    assert.ok(shortText('word '.repeat(100), 50).endsWith('…'));
    assert.ok(shortText('word '.repeat(100), 50).length <= 51);
  });
  test('confirmedFacts: facts with an approved current answer, newest mark first; nothing for rejected or unmarked', () => {
    const llms = [{ id: 1, active: true }, { id: 2, active: true }];
    const facts = [{ id: 1, place_id: 3, title: 'A' }, { id: 2, place_id: 3, title: 'B' }, { id: 3, place_id: 3, title: 'C' }];
    const c = (id, fid, llm, status, at) => ({ id, fact_id: fid, llm_id: llm, status, updated_at: at, created_at: at, response: { response_text: 'x' } });
    const rows = [c(1, 1, 1, 'approved', '2026-12-01T10:00:00Z'), c(2, 2, 1, 'approved', '2026-12-04T10:00:00Z'), c(3, 2, 2, 'approved', '2026-12-05T09:00:00Z'), c(4, 3, 1, 'rejected', '2026-12-05T10:00:00Z')];
    const out = confirmedFacts(facts, rows, llms);
    assert.deepEqual(out.map((x) => [x.fact.id, x.at, x.n]), [[2, '2026-12-05T09:00:00.000Z', 2], [1, '2026-12-01T10:00:00.000Z', 1]]);
    assert.deepEqual(confirmedFacts(null, null, null), []);
  });
  test('siteChecks: plain differences and missing topics only; agreement, doubt and other languages show nothing', () => {
    const f = (id, title) => ({ id, place_id: 3, title, description: '' });
    const site = (title) => ({ id: 1, title });
    assert.deepEqual(siteChecks([], [site('Dogs welcome')]), [{ topic: 'dogs', site: 'Dogs welcome', fact: null, kind: 'missing' }]);
    assert.deepEqual(siteChecks([f(1, 'No dogs inside')], [site('Dogs welcome')]), [{ topic: 'dogs', site: 'Dogs welcome', fact: 'No dogs inside', kind: 'differ' }]);
    assert.deepEqual(siteChecks([f(1, 'Dogs are welcome inside')], [site('Dogs welcome')]), []);
    assert.equal(siteChecks([f(1, 'Open daily 8:00 to 17:00')], [site('Open daily 9:00 to 18:00')])[0]?.kind, 'differ');
    assert.deepEqual(siteChecks([f(1, 'Open Fridays until midnight')], [site('Open daily 9:00 to 18:00')]), [], 'other days: not clear');
    assert.deepEqual(siteChecks([f(1, 'Open daily 8:00 to 17:00')], [site('Open daily 8:00 to 18:00')]), [], 'a time in common: not clear');
    assert.equal(siteChecks([f(1, 'Call 020 8940 1234')], [site('Phone 020 8940 9999')])[0]?.kind, 'differ');
    assert.deepEqual(siteChecks([f(1, 'Call 020 8940 1234')], [site('Phone +44 20 8940 1234')]), []);
    assert.equal(siteChecks([f(1, 'Our address: TW9 1AA')], [site('Address: TW10 6UY')])[0]?.kind, 'differ');
    assert.deepEqual(siteChecks([f(1, 'Dogs welcome')], [site('Вид на море'), site('Kids and dogs welcome')]), [], 'two topics in one title: unsure');
    assert.deepEqual(siteChecks([f(1, 'x')], null), []);
  });
  // Review 55-55: prices are not times; loose words (family, a bare book) and a "no" far from the topic make no hint.
  test('review 55-55: no price as a time, narrow website topics, "no" only next to the topic word', () => {
    const f = (id, title) => ({ id, place_id: 3, title, description: '' });
    const site = (title) => ({ id: 1, title });
    assert.deepEqual(factTopics('Flat white £3.50'), []);
    assert.equal(factRank('Flat white £3.50'), 4);
    assert.deepEqual(factTopics('Brunch from £12.50'), []);
    assert.deepEqual(factTopics('Open 9.30am to 5:30pm'), ['hours']);
    assert.deepEqual(siteChecks([f(1, 'Open 9am to 5pm')], [site('Brunch from £12.50')]), []);
    assert.deepEqual(siteChecks([f(1, 'Open 9am to 5pm')], [site('Happy hour 6pm to 7pm')]), [], 'no hours word on the website');
    assert.equal(siteChecks([f(1, 'Open 9am to 5pm')], [site('Open 10am to 11pm')])[0]?.kind, 'differ');
    assert.deepEqual(siteChecks([], [site('Family-run bakery since 1990'), site('Book club every Tuesday')]), []);
    assert.deepEqual(siteChecks([f(1, 'Dogs welcome')], [site('Dog bowls, no charge')]), []);
    assert.equal(siteChecks([f(1, 'Dogs welcome')], [site('Dogs are not allowed inside')])[0]?.kind, 'differ');
    assert.equal(siteChecks([f(1, 'To book, use our website')], [site('No booking needed')])[0]?.kind, 'differ');
    assert.deepEqual(siteChecks([f(1, 'No booking, walk-ins only')], [site('No booking needed')]), []);
    assert.equal(siteChecks([f(1, 'Kids welcome')], [site('Adults only')])[0]?.kind, 'differ');
  });
});

// 55-60 (owner, 6 Dec 2026): the batch of 10 with two kinds of card, Skip, the correction, the owner's box and Send.
test('55-61: the check words — Right / Wrong, Skip, Send only with the owner\'s box, the counts, the source order', async () => {
  const { T } = await import(new URL('../../ai-connect/texts.js', import.meta.url).href);
  assert.deepEqual([T.factsGroupAi, T.factsGroupSite, T.factsKindSystem], ['AI says', 'Your website says', 'System question']);
  assert.deepEqual([T.factsSiteRight, T.factsSiteWrong, T.factsWeekSkip, T.factsWeekSend, T.factsCloseCheck], ['Right', 'Wrong', 'Skip', 'Send', 'Close this check']);
  assert.deepEqual([T.factsAskAi('ChatGPT'), T.factsAskSite, T.factsSays('Claude')], ['Is ChatGPT right?', 'Is this right?', 'Claude says:']);
  assert.equal(T.factsVouch, "I'm the owner or a manager here");
  assert.deepEqual([T.factsSendN(1), T.factsSendN(3), T.factsSendFacts(1), T.factsToSendNote('Send 3 answers'), T.factsSendN(2, 1)], ['Send 1 answer', 'Send 3 answers', 'Send 1 fact change', '3 answers to send', 'Send 2 answers and 1 fact change']);
  assert.equal(T.factsCounts(1, 2, 1, 1), '1 right \u00B7 2 wrong \u00B7 1 skipped \u00B7 1 fact changed');
  assert.equal(T.factsLeaveTitle(3, 1), '3 answers and 1 fact change aren\u2019t sent yet');
  assert.equal(T.factsSentLine(3, 1, 2, true), 'Sent. Thank you! 3 answers, 1 fact changed. 2 skipped will come back later. We\u2019ve noted the wrong ones.');
  assert.match(T.factsConfirmedRank, /before your website and AI\.$/);
  assert.match(T.factsConfirmedWhen('6 Dec 2026'), /from a check$/);
  assert.equal(T.factsWeekHeld(true), '\u2713 Right. Not sent yet.');
  assert.equal(T.factsSiteRightHint, 'We save this line only if you write what\u2019s right.');
});
