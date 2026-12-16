// Owner's decision 76 (11 Nov 2026, contract 1.5.0, package P4): a question that reads "own": false is read-only in the
// questions editor (no Edit, no Delete, a quiet "Can't be changed here"); only the JSON value false does it. What "own"
// means is backend question 90 (the contract gives a boolean in the sample only, c:793 true, c:827 false of 2.0.0). The pure
// rule (texts.js readOnlyQuestion) and its words; the screen: e2e/questions-own.test.js. The sample is read verbatim
// from the contract text by line number, so a change of the text fails here first.
// FRONT_DIR points the checks at another copy (a mutant or a deployed build), as in static.test.js.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const FRONT = process.env.FRONT_DIR
  ? pathToFileURL(path.resolve(process.env.FRONT_DIR) + path.sep)
  : new URL('../../ai-connect/', import.meta.url);
const { T, readOnlyQuestion } = await import(new URL('texts.js', FRONT).href);

// The contract text, always the repository's copy. lines(a, b) is lines a to b.
const C = fs.readFileSync(new URL('../../ai-connect/ai-connect-api-v2-contract-2.0.0-202612111640.txt', import.meta.url), 'utf8').split('\n');
const lines = (a, b) => C.slice(a - 1, b).join('\n');

describe('decision 76: readOnlyQuestion (texts.js)', () => {
  test('the golden sample of GET /questions (c:788-897 of 2.0.0) fed verbatim: question 1 (own true, c:793) is editable, question 2 (own false, c:827) and question 7 (1.6.0, a geo question, own false, c:855) are read-only', () => {
    assert.equal(C[786], '/api/v2/questions', 'c:787 is the sample label');
    assert.match(C[792], /^\s*"own": true,$/, 'c:793');
    assert.match(C[826], /^\s*"own": false,$/, 'c:827');
    const sample = JSON.parse(lines(788, 897));
    assert.match(C[854], /^\s*"own": false,$/, 'c:855');
    assert.deepEqual(sample.map((q) => [q.id, q.own]), [[1, true], [2, false], [7, false]]);
    assert.deepEqual(sample.map(readOnlyQuestion), [false, true, true]);
  });

  test('only the JSON value false: own missing, null, true, the string "false", 0, "" or anything else keeps a question editable', () => {
    const q = { id: 7, active: true, offering_id: 1, text: 'Is it quiet?' };
    assert.equal(readOnlyQuestion({ ...q, own: false }), true);
    assert.equal(readOnlyQuestion(JSON.parse(JSON.stringify({ ...q, own: false }))), true, 'as it comes off the wire');
    for (const own of [true, null, undefined, 'false', 'False', 0, '', 'no', [], {}, NaN, [false]]) {
      assert.equal(readOnlyQuestion({ ...q, own }), false, JSON.stringify(own) ?? String(own));
    }
    const { own: _, ...missing } = { ...q, own: false };
    assert.equal(readOnlyQuestion(missing), false, 'no "own" key at all (a backend before 1.5.0)');
  });

  test('not a record: never read-only (nothing to guard)', () => {
    for (const x of [null, undefined, false, 0, 'own', [{ own: false }], Object.assign([], { own: false })]) {
      assert.equal(readOnlyQuestion(x), false, String(x));
    }
  });

  test('the quiet line reads "Can\'t be changed here" (the owner\'s words, no period, as "Paused" and "Asked tonight")', () => {
    assert.equal(T.qeReadOnly, "Can't be changed here");
    assert.equal(T.paused, 'Paused');
  });
});
