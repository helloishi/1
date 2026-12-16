// Build 55-41, step 1 (contract 1.6.0 groundwork): the pure helpers of texts.js for what 1.6.0 adds, against the
// contract text (c:N is a line of the 2.0.0 text) and small cases. Paths: existingOfferingPath, weightedOfferingPath
// (POST /responses/existing_offering, /weighted_offering, c:282-283, params c:366-373), offeringResponseListPath
// (GET /responses?offering_id=, c:721; one of the two params, c:722), pointsPath (GET /points, c:259). Readers:
// questionPoint (the point a geo question was asked from, c:898 / c:1206), pointMapQuery (what a map link would look a
// point up by), offeringReplies (the rows of one offering button). The replies of the two new POSTs are
// {:id, :response_text} like why_because's (c:368, c:373), so replyOf / answeredReply read them unchanged. Step 2 uses
// the offer paths, step 3 the geo readers and GET /points (the source rule at the end; step 3's own cases in
// geo-55-41.test.js). FRONT_DIR points the checks at another copy.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const FRONT = process.env.FRONT_DIR
  ? pathToFileURL(path.resolve(process.env.FRONT_DIR) + path.sep)
  : new URL('../../ai-connect/', import.meta.url);
const {
  existingOfferingPath, weightedOfferingPath, offeringResponseListPath, pointsPath, responseListPath, questionPoint, pointMapQuery,
  offeringReplies, replyOf, answeredReply,
} = await import(new URL('texts.js', FRONT).href);
const app = fs.readFileSync(new URL('app.js', FRONT), 'utf8');
// The contract text, always the repository's copy. c(n) is line n; block(a, b) the JSON of lines a to b.
const C = fs.readFileSync(new URL('../../ai-connect/ai-connect-api-v2-contract-2.0.0-202612111640.txt', import.meta.url), 'utf8').split('\n');
const c = (n) => C[n - 1];
const block = (a, b) => JSON.parse(C.slice(a - 1, b).join('\n'));
const QUESTIONS = block(788, 897); // GET /questions, row 7 a geo question
const POINTS = block(664, 704); // GET /points
const POPUP = block(1207, 1318); // GET /analytics_data/<response_id>.json
const RESPONSES = block(723, 779); // GET /responses?question_id=5
// A route line's path with /api/v2 left to api() and (.:format) dropped, as every path in app.js.
const routePath = (n, method) => {
  const [m, p] = c(n).trim().split(/\s+/);
  assert.equal(m, method, `c:${n}`);
  return p.replace('(.:format)', '').replace(/^\/api\/v2/, '');
};

describe('contract 1.6.0 paths (texts.js)', () => {
  test('existingOfferingPath and weightedOfferingPath are the two POST routes (c:282-283), each heading its params block (c:366, c:370); pointsPath is GET /points (c:259)', () => {
    assert.equal(existingOfferingPath(), routePath(282, 'POST'));
    assert.equal(existingOfferingPath(), '/responses/existing_offering');
    assert.equal(weightedOfferingPath(), routePath(283, 'POST'));
    assert.equal(weightedOfferingPath(), '/responses/weighted_offering');
    assert.equal(c(366), `POST /api/v2${existingOfferingPath()}`);
    assert.equal(c(370), `POST /api/v2${weightedOfferingPath()}`);
    assert.deepEqual([c(367), c(371), c(372)], ['    :offering_id *обязательно', '    :offering_id *обязательно', '    :llm_id *обязательно']);
    assert.equal(pointsPath(), routePath(259, 'GET'));
    assert.equal(pointsPath(), '/points');
  });

  test('offeringResponseListPath (c:721 "или /api/v2/responses?offering_id=42 …"): as the sample writes it; a safe integer above 0 only, else null — never both params (c:722)', () => {
    assert.equal(`/api/v2${offeringResponseListPath(42)}`, c(721).replace(/^или /, '').split(' ')[0]);
    assert.equal(c(722), 'один из параметров question_id ИЛИ offering_id передавать обязательно');
    for (const id of [0, -1, 1.5, '42', null, undefined, NaN, Infinity, 2 ** 53, 42n, [42], { id: 42 }]) {
      assert.equal(offeringResponseListPath(id), null, String(id));
    }
    assert.equal(offeringResponseListPath(Number.MAX_SAFE_INTEGER), `/responses?offering_id=${Number.MAX_SAFE_INTEGER}`);
    assert.doesNotMatch(offeringResponseListPath(7), /question_id/);
    assert.doesNotMatch(responseListPath(7), /offering_id/, 'the question form names only the question');
  });

  test('the replies of the two POSTs are {:id, :response_text} like why_because\'s (c:368, c:373 = c:364): replyOf and answeredReply read them unchanged', () => {
    assert.equal(c(368), c(364));
    assert.equal(c(373), c(364));
    assert.deepEqual(answeredReply({ id: 100003, response_text: '# How it comes across' }), { id: 100003, response_text: '# How it comes across' });
    assert.equal(answeredReply({ id: 100003, response_text: null }), null, 'a null text is a failure (backend question 87), not an empty answer');
    assert.equal(answeredReply({ id: 100003, response_text: '   ' }), null);
    assert.deepEqual(replyOf({ id: 1, response_text: null, offering_id: 7 }), { id: 1, response_text: null }, 'only the two keys');
  });
});

describe('questionPoint and pointMapQuery (texts.js)', () => {
  test('the geo question of GET /questions (row 7, c:850-896): Trafalgar Square from the decimal strings (c:868-869), district "city", category "famous", no place; rows 1 and 2 have no point', () => {
    assert.deepEqual(QUESTIONS.map(questionPoint), [null, null, {
      id: 2, title: 'Трафальгарская площадь', lat: 51.507923, lng: -0.12792, placeId: null, district: 'city', category: 'famous',
    }]);
    assert.equal(pointMapQuery(questionPoint(QUESTIONS[2])), '51.507923,-0.12792');
    assert.equal(pointMapQuery(QUESTIONS[2].point), '51.507923,-0.12792', 'a raw point (strings) as well');
  });

  test('the popup\'s question (c:1270-1316): the embedded point\'s own id (2), not point_id (1, c:1274)', () => {
    assert.deepEqual([POPUP.question.point_id, POPUP.question.point.id], [1, 2]);
    assert.equal(questionPoint(POPUP.question).id, 2);
    assert.equal(questionPoint({ ...POPUP.question, point_id: null, point: null }), null, 'a question that is not geo (assumed shape)');
  });

  test('a "place" point (GET /points, c:664-704): placeId is its place_id; the coordinates parse ("42.78", "24.55")', () => {
    assert.deepEqual(questionPoint({ point: POINTS[0] }), { id: 1, title: 'Wolk caffee', lat: 42.78, lng: 24.55, placeId: 3, district: 'city', category: 'place' });
  });

  test('coordinates: decimal strings or JSON numbers, finite and in range (lat −90…90, lng −180…180), else null each; a point with a title keeps it, one with neither a title nor both coordinates is null', () => {
    const at = (lat, lng, title = 'X') => questionPoint({ point: { id: 9, title, lat, lng } });
    assert.deepEqual([at('51.5', '-0.1').lat, at('51.5', '-0.1').lng], [51.5, -0.1]);
    assert.deepEqual([at(51.5, -0.1).lat, at(51.5, -0.1).lng], [51.5, -0.1], 'numbers too');
    assert.deepEqual([at(' 51.5 ', '+0.1').lat, at(' 51.5 ', '+0.1').lng], [51.5, 0.1]);
    assert.deepEqual([at('90', '180').lat, at('-90', '-180').lng], [90, -180], 'the ends of the range');
    for (const bad of ['90.0001', '-91', 'abc', '', '  ', '1e2', '0x10', '51,5', '51.5.1', null, undefined, NaN, Infinity, {}, [], true]) {
      assert.equal(at(bad, '0').lat, null, `lat ${String(bad)}`);
    }
    for (const bad of ['180.5', '-181', 'east', null]) assert.equal(at('0', bad).lng, null, `lng ${String(bad)}`);
    assert.deepEqual(at('abc', '0'), { id: 9, title: 'X', lat: null, lng: 0, placeId: null, district: null, category: null }, 'the title is enough');
    assert.equal(at('abc', '0', '  '), null, 'neither a title nor both coordinates');
    assert.equal(at('abc', '0', null), null);
    assert.deepEqual(at('1', '2', null), { id: 9, title: null, lat: 1, lng: 2, placeId: null, district: null, category: null }, 'both coordinates are enough (the title column is nullable, c:126)');
  });

  test('not a geo question: no point record (absent, null, an array, a string), or not a question at all', () => {
    for (const q of [null, undefined, 'x', 5, [], {}, { point: null }, { point: [] }, { point: 'Trafalgar Square' }, { point_id: 2 }]) {
      assert.equal(questionPoint(q), null, JSON.stringify(q) ?? String(q));
    }
  });

  test('the parts as sent: the title untrimmed, a non-integer id or place null, a blank district or category title null', () => {
    const p = questionPoint({ point: { id: '2', title: ' Trafalgar Square ', lat: '51.5', lng: '-0.1', place_id: '12', district: { title: ' ' }, point_category: { title: 7 } } });
    assert.deepEqual(p, { id: null, title: ' Trafalgar Square ', lat: 51.5, lng: -0.1, placeId: null, district: null, category: null });
  });

  test('pointMapQuery: "lat,lng" when both are valid, else the title, else null', () => {
    assert.equal(pointMapQuery({ lat: 51.5, lng: -0.1, title: 'X' }), '51.5,-0.1');
    assert.equal(pointMapQuery({ lat: null, lng: -0.1, title: 'Trafalgar Square' }), 'Trafalgar Square');
    assert.equal(pointMapQuery({ lat: '91', lng: '0', title: 'Far north' }), 'Far north');
    assert.equal(pointMapQuery({ lat: null, lng: null, title: '  ' }), null);
    for (const x of [null, undefined, 'x', [], 5]) assert.equal(pointMapQuery(x), null);
  });
});

describe('offeringReplies (texts.js)', () => {
  const row = (id, category, at, extra = {}) => ({ id, base_response_id: null, created_at: at, request_text: 'r', response_text: `# ${id}`, question_id: null, offering_id: 7, llm_id: 1, category, ...extra });

  test('one button\'s replies of one offering, oldest first (created_at, then id); another category, another offering, a blank text or a row of the wrong shape left out; an id given twice once', () => {
    const rows = [
      row(5, 'existing_offering', '2026-11-17T12:00:00Z'), row(3, 'weighted_offering', '2026-11-17T10:00:00Z'), row(4, 'existing_offering', '2026-11-17T09:00:00Z'),
      row(6, 'existing_offering', '2026-11-17T09:00:00Z'), row(7, 'existing_offering', '2026-11-17T08:00:00Z', { offering_id: 8 }),
      row(8, 'continue_chat', '2026-11-17T08:00:00Z', { base_response_id: 4 }), row(9, 'existing_offering', '2026-11-17T08:00:00Z', { response_text: ' ' }),
      row(10, 'existing_offering', 'garbage'), row(5, 'existing_offering', '2026-11-01T00:00:00Z', { response_text: 'a copy' }), { id: 11, category: 'existing_offering' },
    ];
    assert.deepEqual(offeringReplies(rows, 7, 'existing_offering').map((x) => x.id), [10, 4, 6, 5]);
    assert.equal(offeringReplies(rows, 7, 'existing_offering')[3], rows[0], 'the rows as they are, the first copy');
    assert.deepEqual(offeringReplies(rows, 7, 'weighted_offering').map((x) => x.id), [3]);
    const { offering_id: _, ...noKey } = row(12, 'weighted_offering', '2026-11-18T00:00:00Z');
    assert.deepEqual(offeringReplies([noKey], 7, 'weighted_offering').map((x) => x.id), [12], 'no key: kept (the server was asked for this offering)');
  });

  test('nothing for a bad call: not an array, an offering that is not an integer, a category that is not one of the two', () => {
    const rows = [row(1, 'existing_offering', '2026-11-17T12:00:00Z')];
    for (const [r, o, k] of [[null, 7, 'existing_offering'], [{}, 7, 'existing_offering'], [rows, '7', 'existing_offering'], [rows, null, 'existing_offering'],
      [rows, 7, 'continue_chat'], [rows, 7, 'question'], [rows, 7, undefined]]) {
      assert.deepEqual(offeringReplies(r, o, k), [], JSON.stringify([o, k]));
    }
    assert.deepEqual(offeringReplies(RESPONSES, 7, 'existing_offering'), [], 'the sample has no such row (row 88 names offering 7 but is "question")');
  });
});

// Step 2 of build 55-41 (the two offer windows, app.js offerBlock / askOffer / readOfferList; e2e and source rules in
// offer-insights-55-41.test.js) uses the offer helpers: was "step 1 is groundwork: app.js imports none of them". Step 3
// (geo questions, GET /points on the offers screen; tests/unit/geo-55-41.test.js) uses questionPoint (through
// askedPoint / askedFromText too) and texts.js's pointsPath, imported as pointListPath; was "the geo helpers and the
// point lists are not used yet". pointMapQuery is used through pointMapsUrl; GET /districts and /point_categories stay
// unused (their titles come embedded in each point; open backend question).
test('build 55-41: app.js sends the offer requests and GET /points only through the helpers (each in one place, never a hand-written path); GET /districts and /point_categories are never sent', () => {
  const code = app.replace(/\/\/.*$/gm, '');
  for (const [name, n] of [['existingOfferingPath', 1], ['weightedOfferingPath', 1], ['offeringResponseListPath', 1], ['pointListPath', 1]]) {
    assert.equal((code.match(new RegExp(`\\b${name}\\(`, 'g')) || []).length, n, name);
  }
  assert.doesNotMatch(code, /\/responses\/(existing|weighted)_offering|offering_id=/, 'never a hand-written path');
  assert.match(code, /\bpointsPath as pointListPath\b/, 'texts.js\'s pointsPath under another name');
  assert.match(code, /api\('GET', pointListPath\(\)\)/);
  for (const name of ['pointMapQuery', 'offeringReplies']) assert.equal(new RegExp(`\\b${name}\\b`).test(code), false, name);
  assert.match(code, /\bquestionPoint\(/);
  assert.doesNotMatch(code, /\/districts|\/point_categories|'\/points'/, 'not sent (a comment names them, the code never)');
  // app.js has a pointsPath of its own (the chart's GET /analytics_data.json), not texts.js's.
  assert.match(app, /const pointsPath = \(placeId, questionId, llmId\) => `\/analytics_data\.json\?/);
});
