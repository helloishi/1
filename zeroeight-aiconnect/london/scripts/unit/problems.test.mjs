// Unit tests: the service panel's problems and coverage (src/features/service/model/problems.ts, L-2c §4.2).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  collectProblems,
  coverage,
  FAILED_REQUESTS_MAX,
  problemCount,
} from '../../src/features/service/model/problems.ts';
import { answer } from './fixtures.mjs';

const failed = (model, question, date) => ({ id: Math.random(), questionId: question, modelId: model, londonDate: date });
const question = (id, landmarkId, text = `Question ${id}`) => ({
  id,
  text,
  landmarkId,
  active: true,
  tagTitles: [],
  language: null,
  dayphase: null,
  wdays: [],
});
const landmark = (id, title) => ({
  id,
  title,
  typeTitle: null,
  districtId: 1,
  districtTitle: null,
  position: null,
  isBusinessPoint: false,
  state: 'unknown',
});

const EMPTY_INPUT = {
  responses: [],
  notAnalysed: 0,
  questions: undefined,
  models: undefined,
  landmarks: undefined,
  outside: undefined,
  failedRequests: [],
};

test('nothing loaded: no problems, no count', () => {
  const problems = collectProblems(EMPTY_INPUT);
  assert.equal(problemCount(problems), 0);
});

test('empty answers by model, with each question and its dates, k of n over all rows', () => {
  const responses = [
    {
      questionId: 10,
      responses: {
        answers: [answer({ model: 1, question: 10 }), answer({ model: 2, question: 10 })],
        failed: [failed(2, 10, '2026-11-29'), failed(2, 10, '2026-11-28'), failed(2, 10, '2026-11-29')],
      },
    },
    {
      questionId: 11,
      responses: { answers: [], failed: [failed(2, 11, '2026-11-30')] },
    },
  ];
  const problems = collectProblems({
    ...EMPTY_INPUT,
    responses,
    questions: [question(10, 5, 'Where can I get a coffee near here?'), question(11, 5)],
  });
  assert.equal(problems.emptyByModel.length, 1);
  const [claude] = problems.emptyByModel;
  assert.equal(claude.modelId, 2);
  assert.equal(claude.empty, 4);
  assert.equal(claude.total, 5);
  assert.deepEqual(claude.questions, [
    { questionId: 10, text: 'Where can I get a coffee near here?', dates: ['2026-11-28', '2026-11-29'] },
    { questionId: 11, text: 'Question 11', dates: ['2026-11-30'] },
  ]);
  assert.equal(problemCount(problems), 1);
});

test('models not in /llms only once /llms has loaded', () => {
  const responses = [{ questionId: 10, responses: { answers: [answer({ model: 9 })], failed: [failed(8, 10, '2026-11-30')] } }];
  assert.deepEqual(collectProblems({ ...EMPTY_INPUT, responses }).unknownModels, []);
  const models = [{ id: 9, label: 'gpt-4o', provider: 'openai', active: true }];
  assert.deepEqual(collectProblems({ ...EMPTY_INPUT, responses, models }).unknownModels, [8]);
});

test('untitled and off-map landmarks, not-analysed answers, failed requests newest first and capped', () => {
  const requests = Array.from({ length: FAILED_REQUESTS_MAX + 5 }, (_, i) => ({
    endpoint: `/responses?question_id=${i}`,
    status: 500,
    at: 1000 + i,
  }));
  const problems = collectProblems({
    ...EMPTY_INPUT,
    notAnalysed: 3,
    landmarks: [landmark(1, null), landmark(2, 'Bank'), landmark(3, null)],
    outside: [landmark(2, 'Bank')],
    failedRequests: requests,
  });
  assert.deepEqual(problems.untitled, [1, 3]);
  assert.deepEqual(problems.offMap.map((l) => l.title), ['Bank']);
  assert.equal(problems.failedRequests.length, FAILED_REQUESTS_MAX);
  assert.equal(problems.failedRequests[0].at, 1000 + FAILED_REQUESTS_MAX + 4);
  // not analysed + untitled + off map + 20 requests
  assert.equal(problemCount(problems), 3 + FAILED_REQUESTS_MAX);
});

test('coverage: geo questions checked of all geo questions, newest counted answer', () => {
  const questions = [question(10, 5), question(11, 5), question(12, null), question(13, 6)];
  const responses = [
    { questionId: 10, responses: { answers: [answer({ date: '2026-11-21' }), answer({ date: '2026-11-25' })], failed: [] } },
    { questionId: 12, responses: { answers: [answer({ date: '2026-11-29' })], failed: [] } }, // not a geo question
  ];
  const result = coverage(responses, questions);
  assert.equal(result.checked, 1);
  assert.equal(result.of, 3);
  assert.equal(result.newestAnswer, '2026-11-29');
  assert.deepEqual(coverage([], undefined), { checked: 0, of: undefined, newestAnswer: undefined });
});
