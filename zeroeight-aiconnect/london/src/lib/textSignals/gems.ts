// "Hidden gems" (L-2e spec §4.3): a phrase of the published list belongs to a place only when it sits in that place's
// quote (Mention.quote), or in a sentence of the answer that holds exactly one recognised title; otherwise it counts
// for the answer only. Negated uses skipped; per answer, not per occurrence. Pure.
import { chainTitle } from '../placeNames';
import { findWord, normaliseApostrophes } from './findWord';
import { GEM_PHRASES } from './gemPhrases';
import { isNegated } from './negation';
import { quoteSpan, sentenceBounds } from './quoteSpan';
import type { TextAnswer } from './readableAnswers';
import type { SignalQuote } from './signalQuote';

export interface GemPlace {
  placeKey: string;
  title: string;
  /** The phrases of the list AI wrote about it, in the list's order: the row quotes these, never a fixed label. */
  phrases: string[];
  /** Answers that called this place so. */
  answers: number;
  /** The newest one. */
  quote: SignalQuote;
}

export interface GemsResult {
  read: number;
  /** Alphabetical: never ordered by count. */
  places: GemPlace[];
  /** Answers with a phrase that names no single place. */
  withoutPlace: number;
}

export function findGems(answers: readonly TextAnswer[], marker: string): GemsResult {
  const places = new Map<string, GemPlace>();
  let withoutPlace = 0;
  for (const item of answers) {
    const found = gemsIn(item, marker);
    if (found.phrase && found.places.size === 0) withoutPlace += 1;
    for (const [placeKey, { title, quote, phrase: written }] of found.places) {
      const row = places.get(placeKey);
      if (row === undefined) {
        places.set(placeKey, { placeKey, title, phrases: [written], answers: 1, quote });
      } else {
        row.answers += 1;
        if (!row.phrases.includes(written)) row.phrases.push(written);
      }
    }
  }
  const order = (phrase: string) => GEM_PHRASES.indexOf(phrase);
  return {
    read: answers.length,
    places: [...places.values()]
      .map((place) => ({ ...place, phrases: place.phrases.sort((a, b) => order(a) - order(b)) }))
      .sort((a, b) => a.title.localeCompare(b.title, 'en')),
    withoutPlace,
  };
}

interface AnswerGems {
  /** A phrase was used at all, not negated. */
  phrase: boolean;
  places: Map<string, GemFind>;
}

interface GemFind {
  title: string;
  quote: SignalQuote;
  /** The list's phrase as AI wrote it (lower case). */
  phrase: string;
}

function gemsIn(item: TextAnswer, marker: string): AnswerGems {
  const places = new Map<string, GemFind>();
  let phrase = false;

  // 1. In a place's own quote.
  for (const mention of item.mentions) {
    if (mention.quote === null || places.has(mention.place.key)) continue;
    const quote = mention.quote;
    const match = firstPhrase(quote);
    if (match === undefined) continue;
    phrase = true;
    const span = quoteSpan(quote, match.start, match.end, marker);
    places.set(mention.place.key, {
      title: chainTitle(mention.place.key) ?? mention.place.title,
      quote: { item, span },
      phrase: phraseAt(quote, match),
    });
  }

  // 2. In a sentence of the answer with exactly one recognised title.
  for (const match of findWord(item.masked, GEM_PHRASES)) {
    if (isNegated(item.masked, match.start)) continue;
    phrase = true;
    const span = quoteSpan(item.plain, match.start, match.end, marker);
    // The one-place rule reads the whole sentence, not the quote cut from it (a title outside the quote counts).
    const bounds = sentenceBounds(item.plain, match.start, match.end, marker);
    const sentence = item.plain.slice(bounds.from, bounds.to).toLowerCase();
    const named = new Map(
      item.mentions
        .filter((mention) => mention.place.title.trim() !== '')
        .filter((mention) => sentence.includes(mention.place.title.toLowerCase()))
        .map(
          (mention) =>
            [mention.place.key, chainTitle(mention.place.key) ?? mention.place.title] as const,
        ),
    );
    const only = named.size === 1 ? [...named][0] : undefined;
    if (only === undefined) continue;
    const [placeKey, title] = only;
    if (!places.has(placeKey)) {
      places.set(placeKey, { title, quote: { item, span }, phrase: phraseAt(item.masked, match) });
    }
  }
  return { phrase, places };
}

/** The phrase as written at a match, lower case, apostrophes and hyphens as in the list. */
function phraseAt(text: string, match: { start: number; end: number }): string {
  const written = normaliseApostrophes(text.slice(match.start, match.end)).toLowerCase();
  return GEM_PHRASES.find((phrase) => phrase === written) ?? written;
}

function firstPhrase(text: string) {
  return findWord(text, GEM_PHRASES).find(({ start }) => !isNegated(text, start));
}
