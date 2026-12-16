// A descriptive word or phrase does not count when it is negated: not, never, n't, hardly, no longer or far from
// within the 3 words before it, in the same sentence (L-2e spec §0.1 "No negative surfaced", §3). Typographic
// apostrophes read as `'`, so `isn’t` is negating like `isn't`. Pure.

import { normaliseApostrophes } from './findWord';

const NEGATING_WORDS: ReadonlySet<string> = new Set(['not', 'never', 'hardly', 'no']);
const NEGATING_PAIRS: readonly (readonly [string, string])[] = [
  ['no', 'longer'],
  ['far', 'from'],
];

/** How many words before the match are looked at. */
const WORDS_BEFORE = 3;

/** True when the word starting at `index` is negated by one of the 3 words before it. */
export function isNegated(text: string, index: number): boolean {
  const before = normaliseApostrophes(text.slice(Math.max(0, index - 80), index));
  // Only the same sentence: a full stop, a line break or a semicolon ends the look-back.
  const sentence = before.split(/[.!?;\n]/).at(-1) ?? '';
  const words = (sentence.toLowerCase().match(/[\p{L}']+/gu) ?? []).slice(-WORDS_BEFORE);
  if (words.some((word) => NEGATING_WORDS.has(word) || word.endsWith("n't"))) return true;
  return NEGATING_PAIRS.some(([first, second]) =>
    words.some((word, i) => word === first && words[i + 1] === second),
  );
}
