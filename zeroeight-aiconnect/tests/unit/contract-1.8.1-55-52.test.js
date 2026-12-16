// Build 55-52 (contract 1.8.1): the new pure helpers of texts.js, minimal (owner: "just so it works").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { questionCreateBody, whenAsked, questionFacets, passesQuestionFilters } from '../../ai-connect/texts.js';

const en = { id: 1, code: 'english', title: 'English' };
const fr = { id: 2, code: 'french', title: 'French' };
const morning = { id: 1, title: 'Morning', from: 8, to: 10 };

test('questionCreateBody: never without a language; "Any time" sends no dayphase', () => {
  assert.equal(questionCreateBody({ text: 'Q', offeringId: 3, languageId: null }), null);
  assert.deepEqual(questionCreateBody({ text: 'Q', offeringId: 3, languageId: 2, dayphaseId: null }),
    { question: { text: 'Q', offering_id: 3, active: true, language_id: 2 } });
  assert.equal(questionCreateBody({ text: 'Q', offeringId: 3, languageId: 2, dayphaseId: 1 }).question.dayphase_id, 1);
});

test('whenAsked: days and/or time of day, else null', () => {
  const days = [{ id: 7, title: 'sunday' }, { id: 5, title: 'friday' }];
  assert.equal(whenAsked({ dayphase: morning, wdays: days }), 'on Fridays and Sundays, in the morning, 8–10 UTC');
  assert.equal(whenAsked({ wdays: days }), 'on Fridays and Sundays');
  assert.equal(whenAsked({ dayphase: morning, wdays: [] }), 'every day in the morning, 8–10 UTC');
  assert.equal(whenAsked({ wdays: [] }), null);
});

test('questionFacets and passesQuestionFilters', () => {
  const qs = [
    { id: 1, language: en, dayphase: morning, tags: [{ id: 9, title: 'x' }] },
    { id: 2, language: fr },
    { id: 3, language: fr, dayphase: morning },
    { id: 4 },
  ];
  const f = questionFacets(qs);
  assert.deepEqual(f.languages.map((v) => [v.key, v.n]), [[1, 1], [2, 2]]);
  assert.deepEqual(f.phases.map((v) => [v.key, v.n]), [[1, 2], ['none', 2]]);
  assert.deepEqual(qs.filter((q) => passesQuestionFilters(q, { lang: 2 })).map((q) => q.id), [2, 3]);
  assert.deepEqual(qs.filter((q) => passesQuestionFilters(q, { lang: 2, phase: 'none' })).map((q) => q.id), [2]);
  assert.deepEqual(qs.filter((q) => passesQuestionFilters(q, { tag: 9, phase: 1 })).map((q) => q.id), [1]);
  assert.equal(qs.filter((q) => passesQuestionFilters(q, {})).length, 4);
});

// Backend answers of 5 Dec 2026: hours are UTC; a French question's text gets lang="fr".
test('UTC hours in the badge and the option; question text lang from its code', async () => {
  const { T, questionTextLang } = await import('../../ai-connect/texts.js');
  assert.equal(T.badgePhaseText(morning), 'Morning 8–10 UTC');
  assert.equal(T.qePhaseOption(morning), 'Morning, 8–10 UTC');
  assert.equal(questionTextLang({ text: 'Où manger ?', language: fr }), 'fr');
  assert.equal(questionTextLang({ text: 'Where to eat?', language: en }), null);
});
