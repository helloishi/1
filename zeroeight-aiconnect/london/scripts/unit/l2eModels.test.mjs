// Unit tests: L-2e's pure models — Answer Replay's text step (src/lib/replayText.ts, §4.1), What changed in 7 days
// (features/landmark/model/weekChange.ts, §4.5) and AI magnets (features/magnets/model, §4.13).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { magnetPlan } from '../../src/features/magnets/model/magnetPlan.ts';
import { magnetResult } from '../../src/features/magnets/model/magnets.ts';
import { weekChange, weekWindows } from '../../src/features/landmark/model/weekChange.ts';
import { rehypeReplayCut, replayPace, REPLAY_MAX_MS, toWordEnd } from '../../src/lib/replayText.ts';
import { answer, mention } from './fixtures.mjs';

test('replay: cut at word ends; any answer within 10 s', () => {
  assert.equal(toWordEnd('one two three', 5), 7);
  assert.equal(toWordEnd('one two', 99), 7);
  assert.equal(toWordEnd('one', 0), 0);
  const long = 20_000;
  assert.ok((long / replayPace(long)) * 1000 <= REPLAY_MAX_MS);
});

test('replay: the cut keeps K characters of text, lights fully shown marks once with their number', () => {
  const tree = () => ({
    type: 'root',
    children: [
      {
        type: 'element',
        tagName: 'p',
        properties: {},
        children: [
          { type: 'text', value: 'Try ' },
          { type: 'element', tagName: 'mark', properties: { dataOrdinal: '1' }, children: [{ type: 'text', value: 'Bar A' }] },
          { type: 'text', value: ' then ' },
          { type: 'element', tagName: 'mark', properties: { dataOrdinal: '2' }, children: [{ type: 'text', value: 'Bar B' }] },
        ],
      },
    ],
  });
  const badges = new Map([
    [1, 1],
    [2, 2],
  ]);
  const short = tree();
  rehypeReplayCut({ visible: 12, badges, caret: true })(short);
  const p = short.children[0];
  const marks = p.children.filter((c) => c.tagName === 'mark' && c.properties.dataOrdinal);
  assert.equal(marks[0].properties.dataLit, 'true');
  assert.equal(marks[0].properties.dataBadge, '1');
  assert.equal(marks.length, 1);
  assert.ok(p.children.some((c) => c.properties?.dataCaret === 'true'));
  const all = tree();
  rehypeReplayCut({ visible: Infinity, badges, caret: false })(all);
  assert.equal(all.children[0].children.filter((c) => c.properties?.dataLit).length, 2);
});

test('what changed: two London weeks; models of one week left out; 24 a side; lists alphabetical from 2 answers', () => {
  const windows = weekWindows('2026-11-30');
  assert.deepEqual(windows, { b: { from: '2026-11-24', to: '2026-11-30' }, a: { from: '2026-11-17', to: '2026-11-23' } });
  const answers = [];
  const byAnswer = new Map();
  const add = (date, model, places) => {
    const a = answer({ date, model });
    answers.push(a);
    byAnswer.set(a.id, { kind: 'mentions', hidden: [], mentions: places.map(([id, t], i) => mention(id, t, i + 1, i + 1)) });
  };
  for (let i = 0; i < 24; i += 1) {
    add('2026-11-18', 1, i < 3 ? [[1, 'Old Bar']] : [[9, 'Both']]);
    add('2026-11-25', 1, i < 2 ? [[2, 'New Cafe']] : i < 3 ? [[3, 'Once']] : [[9, 'Both']]);
  }
  add('2026-11-26', 7, [[5, 'Model seven only']]);
  const change = weekChange(answers, byAnswer, windows);
  assert.equal(change.enough, true);
  assert.deepEqual(change.oneWeekModels, [7]);
  assert.deepEqual(change.appeared.map((p) => [p.title, p.named]), [['New Cafe', 2]]);
  assert.deepEqual(change.gone.map((p) => [p.title, p.named]), [['Old Bar', 3]]);
  const thin = weekChange(answers.slice(0, 10), byAnswer, windows);
  assert.equal(thin.enough, false);
  assert.deepEqual(thin.appeared, []);
});

test('magnets: business points and paused-only landmarks are not planned', () => {
  const landmarks = [
    { id: 1, title: 'A', isBusinessPoint: false },
    { id: 2, title: 'B', isBusinessPoint: true },
    { id: 3, title: 'C', isBusinessPoint: false },
  ];
  const questions = [
    { id: 10, landmarkId: 1, active: true },
    { id: 11, landmarkId: 1, active: false },
    { id: 12, landmarkId: 2, active: true },
    { id: 13, landmarkId: 3, active: false },
  ];
  assert.deepEqual(magnetPlan(landmarks, questions), {
    landmarks: [{ landmarkId: 1, title: 'A', questionIds: [10] }],
    questions: 1,
    inactive: 1,
  });
  assert.equal(magnetPlan(undefined, questions), undefined);
});

test('magnets: places near 2 or more landmarks, grouped by count, alphabetical; landmarks without answers not counted', () => {
  const read = (landmarkId, title, analysed, places) => ({
    landmarkId,
    title,
    analysed,
    places: new Map(places.map(([id, t, named]) => [id, { title: t, named }])),
  });
  const result = magnetResult([
    read(1, 'Bank', 10, [[1, 'Zed', 2], [2, 'Alpha', 1], [3, 'Solo', 4]]),
    read(2, 'Angel', 8, [[1, 'Zed', 1], [2, 'Alpha', 5]]),
    read(3, 'Oval', 5, [[1, 'Zed', 1]]),
    read(4, 'Empty', 0, []),
  ]);
  assert.equal(result.landmarksRead, 3);
  assert.equal(result.answers, 23);
  assert.deepEqual(
    result.groups.map((g) => [g.count, g.places.map((p) => p.title)]),
    [
      [3, ['Zed']],
      [2, ['Alpha']],
    ],
  );
  assert.deepEqual(result.groups[1].places[0].landmarks.map((l) => l.title), ['Angel', 'Bank']);
});
