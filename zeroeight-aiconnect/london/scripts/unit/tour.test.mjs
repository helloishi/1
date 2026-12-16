// Unit tests: the tour's pure modules (L-2c §4.3, Q-13 night default): stops by title, the card's view, the stop
// numbers and the sentences' fill rules.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { stopFacts } from '../../src/features/tour/stopFacts.ts';
import {
  loadUpTo,
  previousFill,
  resolveStops,
  shownIndex,
  tourView,
} from '../../src/features/tour/tourStops.ts';
import { stopSentence } from '../../src/features/tour/tourText.ts';
import { TOUR_MIN_STOPS, TOUR_STOPS } from '../../src/features/tour/tours.ts';
import { answer, mention } from './fixtures.mjs';

const UNKNOWN = { kind: 'unknown' };
const SKIP = { kind: 'skip' };
const fill = (text) => ({ kind: 'fill', text });

test('the stops are the owner’s six production titles, three needed', () => {
  assert.deepEqual(
    TOUR_STOPS.map((s) => s.title),
    ['Seven Dials', 'Borough Market', 'Camden Market', 'Brixton Village', 'Greenwich Market', 'Richmond Station'],
  );
  assert.equal(TOUR_MIN_STOPS, 3);
});

test('stops resolve by exact title (trimmed, any case); missing ones are left out', () => {
  const landmarks = [
    { id: 5, title: ' borough market ' },
    { id: 6, title: 'Seven Dials' },
    { id: 7, title: null },
    { id: 8, title: 'Seven Dials' }, // a second landmark of the same title: the first wins
    { id: 9, title: 'Camden Markets' }, // not exact
  ];
  const stops = resolveStops(TOUR_STOPS, landmarks);
  assert.deepEqual(
    stops.map((s) => [s.landmarkId, s.kind]),
    [
      [6, 'summary'],
      [5, 'topPlace'],
    ],
  );
  assert.equal(stops[1].title, ' borough market ');
});

test('the view passes skipped stops and numbers the rest, closing stop included', () => {
  const states = [fill('a'), SKIP, fill('c'), fill('d')];
  assert.deepEqual(tourView(states, 0, 3), { kind: 'stop', index: 0, text: 'a', number: 1, total: 4 });
  assert.deepEqual(tourView(states, 1, 3), { kind: 'stop', index: 2, text: 'c', number: 2, total: 4 });
  assert.deepEqual(tourView(states, 4, 3), { kind: 'closing', number: 4, total: 4 });
  assert.equal(previousFill(states, 2), 0);
  assert.equal(previousFill(states, 0), undefined);
  assert.equal(previousFill(states, 4), 3);
});

test('a stop still loading shows loading; fewer than three fillable stops say not enough', () => {
  assert.deepEqual(tourView([fill('a'), UNKNOWN, UNKNOWN], 1, 3), { kind: 'loading', index: 1 });
  assert.deepEqual(tourView([fill('a'), SKIP, SKIP, UNKNOWN], 0, 3), { kind: 'notEnough' });
  assert.deepEqual(tourView([fill('a'), fill('b')], 0, 3), { kind: 'notEnough' });
});

test('answers load for the shown stop and one undecided stop ahead', () => {
  const states = [fill('a'), SKIP, UNKNOWN, UNKNOWN, UNKNOWN];
  const view = tourView(states, 0, 3);
  assert.equal(shownIndex(view, states.length), 0);
  assert.equal(loadUpTo(states, view), 3); // stop 0, skipped 1, and 2 ahead
  const waiting = tourView(states, 2, 3);
  assert.equal(loadUpTo(states, waiting), 4);
});

// ---------------------------------------------------------------- stop numbers

const WINDOW = { from: '2026-11-01', to: '2026-11-30' };

/** n answers of `model`, each naming `places`, with their mentions in `byAnswer`. */
function answersNaming(n, model, places, byAnswer, date = '2026-11-20') {
  return Array.from({ length: n }, () => {
    const a = answer({ model, date });
    byAnswer.set(a.id, {
      kind: 'mentions',
    hidden: [],
      mentions: places.map(([id, title], i) => mention(id, title, i + 1, i + 1)),
    });
    return a;
  });
}

test('stop facts wait for every answer of the period, then match the drawer', () => {
  const byAnswer = new Map();
  const answers = [
    ...answersNaming(3, 1, [[1, 'Dishoom'], [2, 'Monmouth']], byAnswer),
    ...answersNaming(1, 2, [[2, 'Monmouth']], byAnswer),
    ...answersNaming(2, 1, [[3, 'Old']], byAnswer, '2026-10-01'), // outside the period
  ];
  const pending = answer({ model: 1 });
  const input = { answers: [...answers, pending], byAnswer, window: WINDOW, llm: [], comparable: () => true };
  assert.equal(stopFacts(input), undefined);

  byAnswer.set(pending.id, { kind: 'notAnalysed' });
  const facts = stopFacts(input);
  assert.equal(facts.answers, 4); // the not-analysed one is left out, as in the caption
  assert.equal(facts.places, 2);
  assert.deepEqual(facts.first, { title: 'Monmouth', named: 4 });
  assert.equal(facts.agreement, undefined); // 3 and 1 answers: below 24
  assert.equal(facts.concentration, undefined);

  const onlyModel2 = stopFacts({ ...input, llm: [2] });
  assert.equal(onlyModel2.answers, 1);
});

test('comparison numbers appear from 24 answers per side, with excluded models left out', () => {
  const byAnswer = new Map();
  const answers = [
    ...answersNaming(24, 1, [[1, 'A'], [2, 'B']], byAnswer),
    ...answersNaming(24, 2, [[2, 'B'], [3, 'C']], byAnswer),
    ...answersNaming(30, 3, [[4, 'D']], byAnswer), // excluded (the jury rule stands in for it here)
  ];
  const facts = stopFacts({ answers, byAnswer, window: WINDOW, llm: [], comparable: (id) => id !== 3 });
  assert.deepEqual(facts.agreement, { modelA: 1, modelB: 2, both: 1, either: 3 });
  assert.deepEqual(facts.concentration, { k: 78, n: 78 });
});

test('sentences: plain stops need one answer, comparisons 24, numbers filled in', () => {
  const label = (id) => `model-${id}`;
  const none = { answers: 0, places: 0, first: undefined, agreement: undefined, concentration: undefined };
  for (const kind of ['summary', 'topPlace', 'agreement', 'concentration']) {
    assert.equal(stopSentence(kind, 'Seven Dials', none, label), undefined, kind);
  }
  const facts = {
    answers: 31,
    places: 12,
    first: { title: 'Dishoom', named: 9 },
    agreement: { modelA: 1, modelB: 2, both: 4, either: 10 },
    concentration: { k: 20, n: 31 },
  };
  assert.equal(
    stopSentence('summary', 'Seven Dials', facts, label),
    'At Seven Dials, AI named 12 places in 31 answers.',
  );
  assert.equal(stopSentence('topPlace', 'Seven Dials', facts, label), 'Dishoom was named in 9 of 31 answers here.');
  assert.equal(
    stopSentence('agreement', 'Camden Market', facts, label),
    'At Camden Market, model-1 and model-2: 4 of the 10 places named by either were named by both.',
  );
  assert.equal(
    stopSentence('concentration', 'Brixton Village', facts, label),
    'At Brixton Village, 3 places were named in 20 of 31 answers.',
  );
  const one = { ...facts, answers: 1, places: 1, first: { title: 'Dishoom', named: 1 } };
  assert.equal(stopSentence('summary', 'X', one, label), 'At X, AI named 1 place in 1 answer.');
});
