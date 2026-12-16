// L-2i B (docs/L-2i-spec.md §B): which boroughs, stations and town centres of our own geo files the readable answers
// of the current slice name. A name counts when one of its spellings (lib/namedAreas.data.json, written by
// scripts/names/namedAreas.mjs) appears exactly: whole words, capitals as written, apostrophes normalised, in the
// answer text after the access adapter with place titles masked (so `Pret A Manger Waterloo` never counts Waterloo).
// The longest spelling wins where two overlap (`Acton Town` before `Acton`). Once per answer. Pure.
import { findWord, normaliseApostrophes } from './textSignals/findWord';

/** One row of the file (its kind, c / b / s, is for people reading the data; the map draws all alike). */
export interface NamedArea {
  name: string;
  lng: number;
  lat: number;
}

export interface AreaList {
  areas: readonly NamedArea[];
  /** Every spelling (apostrophes normalised) → its row in `areas`. */
  bySpelling: ReadonlyMap<string, number>;
}

export interface AreaCount {
  area: NamedArea;
  /** Answers that name it. */
  answers: number;
}

/** The data file, or undefined when it has another shape (rows that do not fit are left out). */
export function readAreaList(json: unknown): AreaList | undefined {
  const rows = (json as { areas?: unknown } | null)?.areas;
  if (!Array.isArray(rows)) return undefined;
  const areas: NamedArea[] = [];
  const bySpelling = new Map<string, number>();
  for (const row of rows as unknown[]) {
    if (!Array.isArray(row)) continue;
    const [name, , lng, lat, ...others] = row as unknown[];
    if (typeof name !== 'string' || typeof lng !== 'number' || typeof lat !== 'number') continue;
    for (const spelling of [name, ...others]) {
      if (typeof spelling === 'string') {
        bySpelling.set(normaliseApostrophes(spelling), areas.length);
      }
    }
    areas.push({ name, lng, lat });
  }
  return { areas, bySpelling };
}

export interface AreaCounts {
  /** Per area named at least once, the answers that name it; alphabetical (not a ranking). */
  areas: AreaCount[];
  /** Answers that name at least one area: the caption's `Areas named in {k} of {n} answers here`. */
  naming: number;
}

export function countNamedAreas(maskedTexts: readonly string[], list: AreaList): AreaCounts {
  const spellings = [...list.bySpelling.keys()];
  const counts = new Map<number, number>();
  let naming = 0;
  for (const text of maskedTexts) {
    const plain = maskLandmarks(normaliseApostrophes(text));
    const named = new Set<number>();
    for (const { start, end } of findWord(plain, spellings, { caseSensitive: true })) {
      if (inLongerName(plain, start, end)) continue;
      const row = list.bySpelling.get(plain.slice(start, end));
      if (row !== undefined) named.add(row);
    }
    if (named.size > 0) naming += 1;
    for (const row of named) counts.set(row, (counts.get(row) ?? 0) + 1);
  }
  const areas = [...counts]
    .map(([row, answers]) => ({ area: list.areas[row] as NamedArea, answers }))
    .sort((a, b) => a.area.name.localeCompare(b.area.name, 'en'));
  return { areas, naming };
}

// ---------------------------------------------------------------- an area name inside a longer name (L-2i review)

/** Landmark names that hold an area name with a small word between: masked before matching. */
const LANDMARKS = /\bVictoria (?:and|&) Albert\b|\bV ?& ?A\b/gu;

function maskLandmarks(text: string): string {
  return text.replace(LANDMARKS, (found) => ' '.repeat(found.length));
}

/**
 * Part of a longer proper name, so not the area: the next word is capitalised (`Royal Albert Hall`, `Victoria
 * Embankment`) and is not one that keeps the area's meaning (`Victoria Station`, `Camden Market`), or the previous word
 * is capitalised and does not start a sentence (`Queen Victoria Street`). Missing an area beats a dot in the wrong place.
 */
const NEXT_NAME =
  /^[ \t]+(?!(?:Station|Tube|Underground|Overground|DLR|Market|High|Village|Broadway)\b)\p{Lu}/u;
const PREVIOUS_NAME = /[^.!?:;\n\d\s*_"“‘(#>|+\-–—][\s*_"“‘(#>|+\-–—]*\p{Lu}[\p{L}'-]*[ \t]+$/u;

export function inLongerName(text: string, start: number, end: number): boolean {
  return NEXT_NAME.test(text.slice(end)) || PREVIOUS_NAME.test(text.slice(0, start));
}
