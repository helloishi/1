// Unit tests: src/features/landmark/model/agreement.ts (L-2c §4.4–§4.6) and the Gemini rule in lib/sampleRules.ts.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  agreementBetween,
  agreementShare,
  alsoNamed,
  answersByModel,
  concentration,
  modelsByAnswers,
  namedByAll,
  namedWithout,
} from '../../src/features/landmark/model/agreement.ts';
import { namedPlaces } from '../../src/features/landmark/model/summary.ts';
import { modelComparison } from '../../src/features/models/modelComparison.ts';
import { COMPARE_MIN, isComparable } from '../../src/lib/sampleRules.ts';
import { analysed, many } from './fixtures.mjs';

const DISHOOM = [1, 'Dishoom'];
const MONMOUTH = [2, 'Monmouth'];
const FLAT_WHITE = [3, 'Flat White'];
const OZONE = [4, 'Ozone'];

test('groups add up to the places named by either model', () => {
  const answers = [
    ...many(3, 7, [DISHOOM, MONMOUTH]),
    ...many(2, 8, [MONMOUTH, FLAT_WHITE]),
    analysed(9, [OZONE]), // a third model: ignored
  ];
  const result = agreementBetween(answers, 7, 8);
  assert.equal(result.answersA, 3);
  assert.equal(result.answersB, 2);
  assert.deepEqual(result.onlyA.map((p) => p.title), ['Dishoom']);
  assert.deepEqual(result.both.map((p) => p.title), ['Monmouth']);
  assert.deepEqual(result.onlyB.map((p) => p.title), ['Flat White']);
  assert.deepEqual(result.both[0], { placeKey: 'n:monmouth', title: 'Monmouth', namedByA: 3, namedByB: 2 });
  const share = agreementShare(result);
  assert.deepEqual(share, { both: 1, either: 3 });
  assert.equal(result.onlyA.length + result.both.length + result.onlyB.length, share.either);
});

test('a place named twice in one answer counts once', () => {
  const twice = analysed(7, [DISHOOM, DISHOOM]);
  const result = agreementBetween([twice, analysed(8, [DISHOOM])], 7, 8);
  assert.equal(result.both[0].namedByA, 1);
});

test('groups are ordered by count, then by title', () => {
  const answers = [...many(2, 7, [MONMOUTH]), analysed(7, [OZONE]), analysed(7, [DISHOOM])];
  const result = agreementBetween(answers, 7, 8);
  assert.deepEqual(result.onlyA.map((p) => p.title), ['Monmouth', 'Dishoom', 'Ozone']);
});

test('named by every model counts only places each model named', () => {
  const answers = [analysed(1, [DISHOOM, MONMOUTH]), analysed(2, [DISHOOM]), analysed(3, [DISHOOM, MONMOUTH])];
  assert.equal(namedByAll(answers, [1, 2, 3]), 1);
  assert.equal(namedByAll(answers, [1, 3]), 2);
  assert.equal(namedByAll(answers, []), 0);
});

test('models by answers: most first, excluded models left out', () => {
  const answers = [...many(3, 5, [DISHOOM]), ...many(5, 6, [DISHOOM]), ...many(4, 7, [DISHOOM])];
  assert.deepEqual(answersByModel(answers).get(6), 5);
  const ranked = modelsByAnswers(answers, (id) => id !== 6);
  assert.deepEqual(ranked, [
    { modelId: 7, answers: 4 },
    { modelId: 5, answers: 3 },
  ]);
});

test('the jury rule: Gemini and Google models are not comparable, others are', () => {
  assert.equal(isComparable({ label: 'gemini-2.5-pro', provider: null }), false);
  assert.equal(isComparable({ label: 'Gemini 3', provider: 'google' }), false);
  assert.equal(isComparable({ label: 'some-model', provider: 'google' }), false);
  assert.equal(isComparable({ label: 'gpt-4o', provider: 'openai' }), true);
  assert.equal(isComparable({ label: 'claude-opus-5-5', provider: 'anthropic' }), true);
  // A model /llms lacks cannot be judged, so it stays in.
  assert.equal(isComparable({ label: null, provider: null }), true);
  // Whole words only: no accidental match inside another name.
  assert.equal(isComparable({ label: 'geminiish', provider: null }), true);
  assert.equal(COMPARE_MIN, 24);
});

test('also named: places in the answers that named the place, m = those answers', () => {
  const answers = [
    analysed(1, [DISHOOM, MONMOUTH]),
    analysed(1, [DISHOOM, MONMOUTH, OZONE]),
    analysed(2, [DISHOOM, FLAT_WHITE]),
    analysed(2, [OZONE]),
  ];
  const result = alsoNamed(answers, 'c:dishoom', 5);
  assert.equal(result.base, 3);
  assert.deepEqual(
    result.rows.map((r) => [r.title, r.count]),
    [
      ['Monmouth', 2],
      ['Flat White', 1],
      ['Ozone', 1],
    ],
  );
  assert.equal(alsoNamed(answers, 'c:dishoom', 1).rows.length, 1);
});

test('named without: places in the answers that did not name the place, never the place itself', () => {
  const answers = [analysed(1, [DISHOOM]), analysed(1, [OZONE, MONMOUTH]), analysed(2, [OZONE])];
  const result = namedWithout(answers, 'c:dishoom', 5);
  assert.equal(result.base, 2);
  assert.deepEqual(
    result.rows.map((r) => [r.title, r.count]),
    [
      ['Ozone', 2],
      ['Monmouth', 1],
    ],
  );
  assert.ok(result.rows.every((r) => r.placeKey !== 'c:dishoom'));
});

test('concentration: answers naming any of the table’s first three places', () => {
  const answers = [
    ...many(10, 1, [DISHOOM]),
    ...many(8, 1, [MONMOUTH]),
    ...many(6, 1, [FLAT_WHITE, DISHOOM]),
    ...many(5, 1, [OZONE]),
  ];
  const rows = namedPlaces(answers);
  // Dishoom 16, Monmouth 8, Flat White 6, Ozone 5: the first three cover 24 of 29 answers.
  assert.deepEqual(concentration(answers, rows), { k: 24, n: 29 });
});

test('concentration: none with fewer than three places', () => {
  const answers = many(30, 1, [DISHOOM, MONMOUTH]);
  assert.equal(concentration(answers, namedPlaces(answers)), undefined);
});

test('model comparison waits for /llms, compares nothing if it failed, then applies the Gemini rule', () => {
  // While /llms loads, nothing is decided: an unknown model must not slip into a comparison (Gemini included).
  assert.deepEqual(modelComparison(undefined, false), { kind: 'wait' });
  // /llms failed: no model can be judged, so none is compared.
  assert.deepEqual(modelComparison(undefined, true), { kind: 'none' });

  const models = [
    { id: 1, label: 'gpt-4o', provider: 'openai', active: true },
    { id: 2, label: 'gemini-2.5-pro', provider: 'google', active: true },
  ];
  const loaded = modelComparison(models, false);
  assert.equal(loaded.kind, 'rule');
  assert.equal(loaded.comparable(1), true);
  assert.equal(loaded.comparable(2), false);
  // An id missing from a loaded /llms stays comparable (it cannot be judged, and /llms did answer).
  assert.equal(loaded.comparable(99), true);
  // Old data kept through a failed refetch still decides.
  assert.equal(modelComparison(models, true).kind, 'rule');
});

