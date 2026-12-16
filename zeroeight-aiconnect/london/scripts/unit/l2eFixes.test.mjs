// Unit tests: the L-2e review fixes (2 Dec 2026) — negation with a typographic apostrophe, rows that quote only what
// AI wrote (the spelling of a word, the hidden-gem phrase), the one-place rule read on the whole sentence, and the
// export words (the concentration line names its 3 places; the print's `+{n} more` points at the Places table).
// Fixture text here only; the app has none.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { copy } from '../../src/copy/en.ts';
import { exportFacts } from '../../src/features/share/exportFacts.ts';
import { printText } from '../../src/features/share/print/printLines.ts';
import { summarisePlaces } from '../../src/features/landmark/model/summary.ts';
import { findGems } from '../../src/lib/textSignals/gems.ts';
import { isNegated } from '../../src/lib/textSignals/negation.ts';
import { toTextAnswer } from '../../src/lib/textSignals/readableAnswers.ts';
import { countWords } from '../../src/lib/textSignals/words.ts';
import { answer, mention } from './fixtures.mjs';

const MARK = '[access detail removed]';

function item(markdown, places = []) {
  const a = { ...answer(), text: { kind: 'shown', markdown } };
  const mentions = places.map(([id, title, quote = null], i) => ({ ...mention(id, title, i + 1, i + 1), quote }));
  return toTextAnswer({ answer: a, mentions }, MARK);
}

test('negation reads typographic apostrophes: isn’t, don’t, wouldn’t', () => {
  const at = (text, word) => isNegated(text, text.indexOf(word));
  assert.equal(at('The square isn’t quiet at weekends.', 'quiet'), true);
  assert.equal(at('I don’t find it cosy.', 'cosy'), true);
  assert.equal(at('I wouldn’t call it charming.', 'charming'), true);
  const gems = findGems([item('Dishoom isn’t a hidden gem any more.', [[1, 'Dishoom']])], MARK);
  assert.deepEqual(gems.places, []);
  assert.equal(gems.withoutPlace, 0);
});

test('a word row quotes only the spellings AI wrote', () => {
  const texts = [
    ...Array.from({ length: 6 }, (_, i) => `A buzzy bar, number ${String(i)}.`),
    ...Array.from({ length: 6 }, (_, i) => `Plain answer ${String(i)}.`),
  ];
  const result = countWords(texts.map((t) => item(t)), MARK);
  assert.equal(result.kind, 'counted');
  const row = result.words.find((w) => w.word === 'buzzing');
  assert.deepEqual(row.found, ['buzzy']);
  assert.equal(copy.words.line(row.found, row.answers, result.read), 'AI said “buzzy” in 6 of 12 answers here');
  assert.equal(copy.words.line(['cosy', 'cozy'], 5, 12), 'AI said “cosy” or “cozy” in 5 of 12 answers here');
});

test('a gem row quotes the phrase found, and the one-place rule reads the whole sentence', () => {
  const tucked = findGems([item('Monmouth Coffee is tucked away behind the market.', [[1, 'Monmouth Coffee']])], MARK);
  assert.deepEqual(tucked.places.map((p) => [p.title, p.phrases]), [['Monmouth Coffee', ['tucked away']]]);
  assert.equal(
    copy.gems.line('Monmouth Coffee', ['tucked away'], 1, 1),
    'AI said “tucked away” about Monmouth Coffee in 1 of 1 answers here',
  );
  // A sentence longer than the 150-character quote: Dishoom at its start, Flat Iron at its end.
  const long =
    'Dishoom serves a very good breakfast with bacon naan rolls and endless chai in a room that feels like an old Bombay café, and right around the corner nearby Flat Iron is a hidden gem.';
  const two = findGems([item(long, [[1, 'Dishoom'], [2, 'Flat Iron']])], MARK);
  assert.deepEqual(two.places, []);
  assert.equal(two.withoutPlace, 1);
});

test('exports: the concentration line says which 3 places; the print sends the rest to the Places table', () => {
  const answers = Array.from({ length: 24 }, () => ({ ...answer(), text: { kind: 'shown', markdown: 'x' } }));
  const byAnswer = new Map(
    answers.map((a, i) => [
      a.id,
      {
        kind: 'mentions',
    hidden: [],
        mentions: [
          mention(1, 'Bar A', 1, 1),
          ...(i < 12 ? [mention(2, 'Bar B', 2, 2)] : []),
          ...(i < 6 ? [mention(3, 'Bar C', 3, 3)] : []),
          ...Array.from({ length: 22 }, (_, k) => mention(10 + k, `Place ${String(k)}`, 4 + k, 4 + k)),
        ],
      },
    ]),
  );
  const facts = exportFacts({
    title: 'Trafalgar Square',
    position: undefined,
    places: summarisePlaces(answers, byAnswer),
    models: [],
    geoQuestions: [],
    q: [],
    sort: 'named.desc',
    fractions: true,
    window: { from: '2026-11-03', to: '2026-12-02' },
  });
  assert.equal(facts.concentration, 'The 3 places named most often here appear in 24 of 24 answers.');
  const text = printText(facts, { extraCredits: [], url: 'http://x', date: '2 Dec 2026' });
  assert.equal(text.more, '+5 more in the Places table online');
  assert.doesNotMatch(JSON.stringify(text), /on the map/);
});
