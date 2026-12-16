// The words on the postcard (L-2e §4.11, I33): our own lines, the landmark's name, counts as fractions, the models,
// dates and filter, the always-line and the credits. Never AI answer text or a quote, never `≈`, never a percentage.
// Place names only by choice (the checkbox) and only from 24 analysed answers (Q-5), in the Places table's order.
// Pure, no React, no canvas.
import { copy } from '../../../copy/en';
import { COMPARE_MIN } from '../../../lib/sampleRules';
import type { ExportFacts } from '../exportFacts';

/** At most this many place lines (§4.11). */
export const POSTCARD_PLACES = 3;

export interface PostcardText {
  brand: string;
  near: string;
  title: string;
  /** `AI named {P} places in {N} answers here.`, then the concentration line. */
  lines: readonly string[];
  /** The place lines, only when chosen and allowed (from 24 answers). */
  places: readonly string[];
  filters: string;
  always: string;
  /** The OS and ONS lines, the extra credits of the layers pictured, the view's address and `Made {date}`. */
  credits: readonly string[];
  alt: string;
}

export interface PostcardOptions {
  /** The checkbox `Add up to 3 places named here`. */
  withPlaces: boolean;
  /** The extra credits of the layers drawn in the picture (map/creditLines.ts). */
  extraCredits: readonly string[];
  url: string;
  /** `2 Dec 2026`. */
  made: string;
}

/** Whether place names may go on the card: from 24 analysed answers. */
export function placesAllowed(facts: ExportFacts): boolean {
  return facts.answers >= COMPARE_MIN;
}

export function postcardText(facts: ExportFacts, options: PostcardOptions): PostcardText {
  const t = copy.postcard;
  const lines = [t.summary(facts.places.length, facts.answers)];
  if (facts.concentration !== undefined) lines.push(facts.concentration);
  const places =
    options.withPlaces && placesAllowed(facts)
      ? facts.places
          .slice(0, POSTCARD_PLACES)
          .map((place) => t.place(place.title, place.named, facts.answers))
      : [];
  return {
    brand: t.brand,
    near: t.near,
    title: facts.title,
    lines,
    places,
    filters: t.filters(facts.models, facts.range, facts.questionShort ?? t.allQuestions),
    always: t.always,
    credits: [
      ...copy.map.attribution,
      ...(options.extraCredits.length === 0 ? [] : [copy.map.extraLine(options.extraCredits)]),
      `${options.url}  ${t.made(options.made)}`,
    ],
    alt: t.alt(facts.title, facts.places.length, facts.answers, facts.range),
  };
}
