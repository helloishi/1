// "Streets AI names" (L-2e spec §4.9, Q-7): which base map street names near the open landmark appear in the readable
// answers. A street counts when its OS name appears exactly (case-sensitive, whole word, apostrophes normalised, place
// titles masked) and it is a street by its name: a type word, or one of the one-word names on the allow list. Names
// that are also a landmark's or a station's, and a few that mostly mean something else, never count. Per answer.
// Pure.
import { findWord } from './findWord';

/** Base map streets within this distance of the landmark are looked for. PROPOSED L-2e. */
export const STREET_RADIUS_METRES = 1000;

/** A street's name must hold one of these words (or be on STREET_ALLOW). PROPOSED L-2e. */
export const STREET_TYPE_WORDS: readonly string[] = [
  'Street',
  'Road',
  'Lane',
  'Avenue',
  'Place',
  'Square',
  'Row',
  'Walk',
  'Hill',
  'Yard',
  'Gardens',
  'Terrace',
  'Way',
  'Mews',
  'Court',
];

/** One-word street names that count without a type word. PROPOSED L-2e (Q-7). */
export const STREET_ALLOW: readonly string[] = [
  'Strand',
  'Piccadilly',
  'Haymarket',
  'Whitehall',
  'Aldwych',
  'Kingsway',
  'Cheapside',
];

/** Names that mostly mean a station, a bank or an area in an answer. PROPOSED L-2e (Q-7). */
export const STREET_STOP: readonly string[] = [
  'Bank',
  'Victoria',
  'Angel',
  'Monument',
  'Temple',
  'Borough',
];

/** Streets named like a station: an occurrence followed by "station" is the station, not the street. */
const STATION_STREETS: readonly string[] = ['Cannon Street', 'Liverpool Street'];

export interface StreetCount {
  name: string;
  answers: number;
}

/** A street by its name alone: a type word as a whole word, or an allowed one-word name. */
export function isStreetName(name: string): boolean {
  if (STREET_ALLOW.includes(name)) return true;
  return name.split(/\s+/).some((word) => STREET_TYPE_WORDS.includes(word));
}

/**
 * Per candidate, the answers whose masked text names it: alphabetical, only those named at least once.
 * `notStreets`: landmark and station titles, which never count as streets (OS has `Trafalgar Square` as a street).
 */
export function matchStreets(
  maskedTexts: readonly string[],
  candidates: readonly string[],
  notStreets: readonly string[],
): StreetCount[] {
  const blocked = new Set([...STREET_STOP, ...notStreets].map((name) => name.toLowerCase()));
  const names = [...new Set(candidates)].filter(
    (name) => isStreetName(name) && !blocked.has(name.toLowerCase()),
  );
  const counts: StreetCount[] = [];
  for (const name of names) {
    const answers = maskedTexts.filter((text) => namesStreet(text, name)).length;
    if (answers > 0) counts.push({ name, answers });
  }
  return counts.sort((a, b) => a.name.localeCompare(b.name, 'en'));
}

/** Answers that name at least one of the streets: the map caption's `Streets named in {k} of {n} answers here`. */
export function answersNamingAny(maskedTexts: readonly string[], names: readonly string[]): number {
  return maskedTexts.filter((text) => names.some((name) => namesStreet(text, name))).length;
}

function namesStreet(text: string, name: string): boolean {
  return findWord(text, [name], { caseSensitive: true }).some(
    ({ end }) => !(STATION_STREETS.includes(name) && /^\s+station\b/i.test(text.slice(end))),
  );
}
