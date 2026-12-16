// Unit tests: the shared text signals of L-2e (src/lib/textSignals, spec §3, §4.2–§4.4, §4.9): masking, the whole-word
// finder, negation, the quote span, the readable answers, words, hidden gems, links and streets. Fixture text here
// only; the app has none.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findWord } from '../../src/lib/textSignals/findWord.ts';
import { findGems } from '../../src/lib/textSignals/gems.ts';
import { countLinks, linkHosts, SOCIAL } from '../../src/lib/textSignals/links.ts';
import { maskTerms } from '../../src/lib/textSignals/maskTitles.ts';
import { isNegated } from '../../src/lib/textSignals/negation.ts';
import { plainText } from '../../src/lib/textSignals/plainText.ts';
import { quoteSpan, QUOTE_MAX } from '../../src/lib/textSignals/quoteSpan.ts';
import { readableAnswers, toTextAnswer } from '../../src/lib/textSignals/readableAnswers.ts';
import { answersNamingAny, isStreetName, matchStreets } from '../../src/lib/textSignals/streets.ts';
import { countWords, WORD_MIN_ANSWERS, WORDS_MIN_SLICE } from '../../src/lib/textSignals/words.ts';
import { answer, mention } from './fixtures.mjs';

const MARK = '[access detail removed]';

/** An analysed answer with this Markdown and these places [id, title, quote?]. */
function item(markdown, places = [], extra = {}) {
  const a = { ...answer(extra), text: { kind: 'shown', markdown } };
  const mentions = places.map(([id, title, quote = null], i) => ({ ...mention(id, title, i + 1, i + 1), quote }));
  return toTextAnswer({ answer: a, mentions }, MARK);
}

test('plain text: Markdown marks, list markers and link targets go; words and line breaks stay', () => {
  assert.equal(
    plainText('1. **The Langham**: a *grand* hotel on [Regent Street](https://x.example/a).\n- `cosy` bar'),
    'The Langham: a grand hotel on Regent Street.\ncosy bar',
  );
  assert.equal(plainText('| Name | Note |\n|---|---|\n| Bar | quiet |'), 'Name. Note\nBar. quiet');
});

test('masking keeps every offset and hides titles and the marker, any case', () => {
  const text = `The Quiet Room is quiet. ${MARK} Calm.`;
  const masked = maskTerms(text, ['the quiet room', MARK]);
  assert.equal(masked.length, text.length);
  assert.equal(masked.trim().startsWith('is quiet.'), true);
  assert.doesNotMatch(masked, /access/);
});

test('whole words only, variants as one, typographic apostrophes', () => {
  assert.deepEqual(findWord('Buzzy and buzzing; calmly calm.', ['buzzing', 'buzzy']).length, 2);
  assert.equal(findWord('calmly', ['calm']).length, 0);
  assert.equal(findWord('Regent’s Park', ["Regent's Park"], { caseSensitive: true }).length, 1);
  assert.equal(findWord('strand', ['Strand'], { caseSensitive: true }).length, 0);
});

test('negation: not, never, n’t, hardly, no longer, far from within three words, same sentence', () => {
  const at = (text, word) => isNegated(text, text.indexOf(word));
  assert.equal(at('It is not quiet.', 'quiet'), true);
  assert.equal(at("It isn't very quiet.", 'quiet'), true);
  assert.equal(at('It is no longer quiet.', 'quiet'), true);
  assert.equal(at('It is far from quiet.', 'quiet'), true);
  assert.equal(at('Not this one. That bar is quiet.', 'quiet'), false);
  assert.equal(at('Never mind the crowds, the garden at the back is quiet.', 'quiet'), false);
});

test('a quote is one sentence or 150 characters, cut at words, and stops before the marker', () => {
  const text = 'First sentence here. The bar is cosy and calm. Last one.';
  const q = quoteSpan(text, text.indexOf('cosy'), text.indexOf('cosy') + 4, MARK);
  assert.equal(q.text, 'The bar is cosy and calm.');
  assert.equal(q.text.slice(q.markStart, q.markEnd), 'cosy');
  const long = `${'word '.repeat(60)}cosy ${'more '.repeat(60)}`;
  const l = quoteSpan(long, long.indexOf('cosy'), long.indexOf('cosy') + 4, MARK);
  assert.ok(l.text.length <= QUOTE_MAX + 2, l.text.length);
  assert.ok(l.text.startsWith('…') && l.text.endsWith('…'));
  assert.equal(l.text.slice(l.markStart, l.markEnd), 'cosy');
  const marked = `Great views ${MARK} and a cosy bar.`;
  const m = quoteSpan(marked, marked.indexOf('cosy'), marked.indexOf('cosy') + 4, MARK);
  assert.doesNotMatch(m.text, /access/);
});

test('readable answers: nothing while /llms loads or failed; the legal-check models left out and counted', () => {
  const answers = [item('a', [], { model: 1 }), item('b', [], { model: 3 })];
  const analysed = answers.map(({ answer: a, mentions }) => ({ answer: a, mentions }));
  const base = { analysed, marker: MARK };
  assert.equal(readableAnswers({ ...base, rule: { kind: 'wait' } }).kind, 'wait');
  assert.equal(readableAnswers({ ...base, rule: { kind: 'none' } }).kind, 'noModels');
  const ready = readableAnswers({ ...base, rule: { kind: 'rule', comparable: (id) => id !== 3 } });
  assert.equal(ready.answers.length, 1);
  assert.deepEqual(ready.leftOutModels, [3]);
  assert.equal(ready.leftOutAnswers, 1);
});

test('words: from 12 answers, a word from 5 answers, per answer, titles and negations not counted', () => {
  const few = Array.from({ length: WORDS_MIN_SLICE - 1 }, () => item('A quiet bar.'));
  assert.deepEqual(countWords(few, MARK), { kind: 'tooFew', read: WORDS_MIN_SLICE - 1 });
  const texts = [
    ...Array.from({ length: WORD_MIN_ANSWERS - 1 }, (_, i) => `A quiet, quiet bar number ${String(i)}.`),
    'A quiet, quiet bar number 0.',
    ...Array.from({ length: 4 }, () => 'A cosy bar.'),
    'It is not quiet at all.',
    'The Quiet Room is lovely.',
    'Nothing here.',
  ];
  const result = countWords(
    texts.map((t) => item(t, [[9, 'The Quiet Room']])),
    MARK,
  );
  assert.equal(result.kind, 'counted');
  assert.deepEqual(
    result.words.map((w) => [w.word, w.answers]),
    [['quiet', WORD_MIN_ANSWERS]],
  );
  // At most 3 quotes, never the same sentence twice.
  assert.equal(result.words[0].quotes.length, 3);
  assert.equal(new Set(result.words[0].quotes.map((q) => q.span.text)).size, 3);
});

test('hidden gems: in the place quote, or a sentence with one title; otherwise for the answer only', () => {
  const answers = [
    item('Try Bar A.', [[1, 'Bar A', 'Bar A is a real hidden gem.']]),
    item('Bar B is a hidden gem. Bar C is fine.', [[2, 'Bar B'], [3, 'Bar C']]),
    item('Bar B and Bar C are hidden gems.', [[2, 'Bar B'], [3, 'Bar C']]),
    item('Bar D is not a hidden gem.', [[4, 'Bar D']]),
  ];
  const result = findGems(answers, MARK);
  assert.deepEqual(
    result.places.map((p) => [p.title, p.answers]),
    [
      ['Bar A', 1],
      ['Bar B', 1],
    ],
  );
  assert.equal(result.withoutPlace, 1);
});

test('links: host names only, www. dropped, profiles as one row, per answer', () => {
  assert.deepEqual(
    [...linkHosts('See [Time Out](https://www.timeout.com/london/bars) or www.example.co.uk, https://instagram.com/someone.')],
    ['timeout.com', SOCIAL, 'example.co.uk'],
  );
  // L-2k (owner, 6 Dec 2026): one row per page, with the full address the answer wrote (query kept, #… dropped).
  assert.deepEqual(
    countLinks([
      'https://a.example/x?utm_source=chatgpt.com https://a.example/y',
      'See [x](https://www.a.example/x/#top) and https://a.example',
      'nothing',
    ]),
    [
      { host: 'a.example/x', answers: 2, url: 'https://a.example/x?utm_source=chatgpt.com' },
      { host: 'a.example', answers: 1, url: 'https://a.example/' },
      { host: 'a.example/y', answers: 1, url: 'https://a.example/y' },
    ],
  );
  assert.deepEqual(countLinks(['www.example.co.uk/menu. https://instagram.com/someone']), [
    { host: 'example.co.uk/menu', answers: 1, url: 'https://www.example.co.uk/menu' },
    { host: SOCIAL, answers: 1 },
  ]);
  assert.deepEqual(countLinks(['javascript:alert(1) ftp://a.example/x mailto:a@b.example']), []);
});

test('streets: exact names with a type word or on the allow list; landmark names and the stop-list never', () => {
  assert.equal(isStreetName('Strand'), true);
  assert.equal(isStreetName('Regent Street'), true);
  assert.equal(isStreetName('Poultry'), false);
  const texts = [
    'On the Strand, near Regent Street.',
    'From Liverpool Street station, walk to Trafalgar Square.',
    'regent street in lower case does not count.',
  ];
  const candidates = ['Strand', 'Regent Street', 'Liverpool Street', 'Trafalgar Square', 'Victoria', 'Poultry'];
  assert.deepEqual(matchStreets(texts, candidates, ['Trafalgar Square']), [
    { name: 'Regent Street', answers: 1 },
    { name: 'Strand', answers: 1 },
  ]);
  assert.equal(answersNamingAny(texts, ['Strand', 'Regent Street']), 1);
});
