// "In AI's words" (L-2e spec §4.2, Q-1, Q-4): for each word of the published list, in how many of the readable answers
// AI used it, per answer, not per occurrence; place titles masked, negated uses skipped. The section counts only from
// WORDS_MIN_SLICE answers and lists a word only from WORD_MIN_ANSWERS different answers. Pure.
import { findWord, normaliseApostrophes } from './findWord';
import { isNegated } from './negation';
import { quoteSpan } from './quoteSpan';
import type { TextAnswer } from './readableAnswers';
import { QUOTES_PER_ITEM, type SignalQuote } from './signalQuote';
import { WORD_LIST, type WordEntry } from './wordList';

/** A word is listed only when it appears in at least this many different answers (hackathon jury rule). PROPOSED L-2e. */
export const WORD_MIN_ANSWERS = 5;

/** The section counts words only from this many readable answers. PROPOSED L-2e. */
export const WORDS_MIN_SLICE = 12;

export interface WordCount {
  word: string;
  /**
   * The spellings AI actually wrote, in the list's order (`buzzy` alone when no answer said `buzzing`), so a row never
   * puts a word in quotation marks that the AI did not write.
   */
  found: string[];
  /** Answers that used it at least once, not negated. */
  answers: number;
  /** Up to 3 different quotes, newest answers first. */
  quotes: SignalQuote[];
}

export type WordsResult =
  | { kind: 'tooFew'; read: number }
  /** `words`: only those from WORD_MIN_ANSWERS answers, by count, then alphabetically. */
  | { kind: 'counted'; read: number; words: WordCount[] };

/** `answers` newest first (the slice's order), so the quotes are the newest. */
export function countWords(
  answers: readonly TextAnswer[],
  marker: string,
  list: readonly WordEntry[] = WORD_LIST,
): WordsResult {
  if (answers.length < WORDS_MIN_SLICE) return { kind: 'tooFew', read: answers.length };
  const counts = list.map((entry) => wordCount(entry, answers, marker));
  const words = counts
    .filter((count) => count.answers >= WORD_MIN_ANSWERS)
    .sort((a, b) => b.answers - a.answers || a.word.localeCompare(b.word, 'en'));
  return { kind: 'counted', read: answers.length, words };
}

function wordCount(entry: WordEntry, answers: readonly TextAnswer[], marker: string): WordCount {
  let count = 0;
  const quotes: SignalQuote[] = [];
  const written = new Set<string>();
  for (const item of answers) {
    const matches = findWord(item.masked, entry.variants).filter(
      ({ start }) => !isNegated(item.masked, start),
    );
    const match = matches[0];
    if (match === undefined) continue;
    count += 1;
    for (const { start, end } of matches) {
      written.add(normaliseApostrophes(item.masked.slice(start, end)).toLowerCase());
    }
    if (quotes.length < QUOTES_PER_ITEM) {
      // The same sentence again (models repeat themselves) is not shown twice.
      const span = quoteSpan(item.plain, match.start, match.end, marker);
      if (!quotes.some((quote) => quote.span.text === span.text)) quotes.push({ item, span });
    }
  }
  const found = entry.variants.filter((variant) =>
    written.has(normaliseApostrophes(variant).toLowerCase()),
  );
  return { word: entry.word, found, answers: count, quotes };
}
