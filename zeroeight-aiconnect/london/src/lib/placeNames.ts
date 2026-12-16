// One name for one place (L-2g, docs/L-2g-names-spec.md). The open list of London chains and the stop list of
// websites and apps live in placeNames.data.json; AI check keeps an exact copy (texts.js PLACE_NAMES) and runs the same
// cleaning, so the two fronts count the same. L-2i adds level 2 (spec "Level 2", owner 5 Dec 2026): names compared
// without spaces and with the last word singular, and trailing type words (Café, Tea Rooms) and area names from OUR
// geo lists (Richmond, East Sheen) taken off the end while a real name remains. Nothing fuzzy.

import data from './placeNames.data.json' with { type: 'json' };

/** A chain or a stop entry: its display name and the written forms that mean it. */
export interface NameEntry {
  id: string;
  display: string;
  forms: readonly string[];
}

export const CHAINS: readonly NameEntry[] = data.chains;
export const STOP_LIST: readonly NameEntry[] = data.stopList;

// ---------------------------------------------------------------- cleaning (spec §1)

const MARKS = /\p{M}/gu;
const APOSTROPHES = /['’‘`´ʼ′]/g;
const OTHER = /[^\p{L}\p{N}]+/gu;

/** The name compared: no accents, lower case, no apostrophes, & = and, no punctuation, no leading The / trailing Ltd. */
export function cleanPlaceName(name: string | null | undefined): string {
  let s = (name ?? '')
    .normalize('NFKD')
    .replace(MARKS, '')
    .toLowerCase()
    .replace(APOSTROPHES, '')
    .replace(/&/g, ' and ')
    .replace(OTHER, ' ')
    .trim();
  if (s.startsWith('the ') && s.length > 4) s = s.slice(4);
  s = s.replace(/ (ltd|limited)$/, '');
  return s;
}

/** Joined without spaces: `tea rooms` → `tearooms`, so `Tea Rooms` = `Tearooms` (level 2, rule 1). */
const noSpace = (s: string): string => s.replace(/ /g, '');

/**
 * Cleaned form without spaces → entry id, for one list. Chains are compared without spaces (level 2: `Pizza Express` =
 * `PizzaExpress`); L-2j (review, 6 Dec 2026): the stop list too, so `Tik Tok` = `TikTok`. Still the whole name only.
 */
function formIndex(entries: readonly NameEntry[]): Map<string, string> {
  const index = new Map<string, string>();
  for (const entry of entries) {
    for (const form of [entry.display, ...entry.forms]) {
      index.set(noSpace(cleanPlaceName(form)), entry.id);
    }
  }
  return index;
}

const CHAIN_FORMS = formIndex(CHAINS);
const STOP_FORMS = formIndex(STOP_LIST);
const CHAIN_DISPLAY = new Map(CHAINS.map((chain) => [chain.id, chain.display]));

// ---------------------------------------------------------------- level 2 lists (spec "Level 2")

/** The published type words (café … canteen), cleaned, without spaces: `cafe`, `tearooms`, `coffeeshop`. */
export const TYPE_WORDS: readonly string[] = data.typeWords;
const TYPES = new Set(TYPE_WORDS.map((word) => noSpace(cleanPlaceName(word))));
/** Words that never make a name on their own: the type words' words, small linking words, hotel, pub, inn. */
const GENERIC = new Set([
  ...data.genericWords,
  ...TYPE_WORDS.flatMap((word) => cleanPlaceName(word).split(' ')),
]);
/** Linking words left at the end once an area is taken off (`Gail's in Richmond` → `Gail's`). */
const CONNECTORS = new Set(data.connectors);
/** Words a name never ends on after a cut (`Museum of Richmond` never becomes `Museum of`; L-2i review). */
const JOINERS = new Set(data.joiners);
/**
 * District words that are not in our geo files (Soho, Kew…): a hand list used ONLY by the guard, never cut off as a
 * tail and never drawn, so `Soho Café` and `Kew Bakery` stay whole (L-2i review). Cleaned, without spaces.
 */
const GUARD_AREAS = new Set(data.guardAreas.map((area) => noSpace(cleanPlaceName(area))));
/**
 * Area names from our geo files (placeAreas.data.json, scripts/names/areas.mjs), less the common words of `notAreas`,
 * without spaces. Empty until api/placeAreas.loadPlaceAreas() has read the file: the list is data, not code (Vite
 * emits the JSON as a file, about 4 KB gzip, fetched once from our own path), so it costs no app JS.
 */
const NOT_AREAS = new Set(data.notAreas.map((area) => noSpace(cleanPlaceName(area))));
let AREAS: ReadonlySet<string> = new Set();

/** Uses these area names (the file's `areas`): the list less `notAreas`, without spaces. Tests call it directly. */
export function setPlaceAreas(areas: readonly string[]): void {
  AREAS = new Set(areas.map(noSpace).filter((area) => !NOT_AREAS.has(area)));
}

/** The `areas` of placeAreas.data.json as downloaded (untrusted data): the strings only; anything else gives none. */
export function readPlaceAreas(json: unknown): string[] {
  const areas = (json as { areas?: unknown } | null)?.areas;
  return Array.isArray(areas)
    ? areas.filter((area): area is string => typeof area === 'string')
    : [];
}

/** The longest area name is 6 words (`heathrow central terminals 2 and 3`); a type word is at most 2. */
const MAX_TAIL = 6;

/** `rooms` → `room`; only for words of 4+ letters, not `ss` (Express stays). Level 2, rule 1. */
function singular(word: string): string {
  return word.length >= 4 && word.endsWith('s') && !word.endsWith('ss') ? word.slice(0, -1) : word;
}

/** A type word: the tail without spaces, also with a plural `s` off (`cafes`, `kiosks`). */
function isType(tail: string): boolean {
  return TYPES.has(tail) || TYPES.has(singular(tail));
}

/**
 * The guard: what remains keeps at least one word that is neither generic nor part of an area name (ours or the guard
 * list), and does not end on a joining word, so `Richmond Café` never becomes `Richmond`, `Café Richmond` never `Café`
 * and `Museum of Croydon` never `Museum of`.
 */
function keepsName(words: readonly string[]): boolean {
  if (JOINERS.has(words[words.length - 1] ?? '')) return false;
  const named = words.filter((word) => !GENERIC.has(word)).join('');
  return named !== '' && !AREAS.has(named) && !GUARD_AREAS.has(named);
}

/**
 * One step: the words without their end when the end is (in this order, the longest first) an area name, a type word
 * or a linking word, and the guard holds; else null.
 */
function shorter(words: readonly string[]): string[] | null {
  const tests: ((tail: string, n: number) => boolean)[] = [
    (tail) => AREAS.has(tail),
    (tail) => isType(tail),
    (tail, n) => n === 1 && CONNECTORS.has(tail),
  ];
  for (const test of tests) {
    for (let n = Math.min(MAX_TAIL, words.length - 1); n >= 1; n--) {
      const rest = words.slice(0, words.length - n);
      if (test(words.slice(words.length - n).join(''), n) && keepsName(rest)) return rest;
    }
  }
  return null;
}

// ---------------------------------------------------------------- keys (spec §2, Level 2)

/**
 * `c:<chain>` when the cleaned title, or what remains of it after taking off area names, type words and linking words
 * from the end, is a chain form; else `n:<core>`: the core without spaces, its last word singular (`The T-Rooms` and
 * `T-Room` → `n:troom`; `Pembroke Lodge Tea Rooms` → `n:pembrokelodge`); a blank title → `id:<recognized id>`.
 */
export function placeKey(title: string | null | undefined, id: number | string): string {
  const cleaned = cleanPlaceName(title);
  if (cleaned === '') return `id:${String(id)}`;
  let words = cleaned.split(' ');
  for (;;) {
    const chain = CHAIN_FORMS.get(words.join(''));
    if (chain !== undefined) return `c:${chain}`;
    const next = shorter(words);
    if (next === null) break;
    words = next;
  }
  const last = words.length - 1;
  return `n:${[...words.slice(0, last), singular(words[last] ?? '')].join('')}`;
}

/** The stop entry's id when the cleaned title, without spaces, is exactly one of its forms, else null. */
export function stopEntryOf(title: string | null | undefined): string | null {
  return STOP_FORMS.get(noSpace(cleanPlaceName(title))) ?? null;
}

/** The chain's display name for a `c:` key, else undefined. */
export function chainTitle(key: string): string | undefined {
  return key.startsWith('c:') ? CHAIN_DISPLAY.get(key.slice(2)) : undefined;
}

// ---------------------------------------------------------------- display (spec §5)

/** Spellings of one key as seen, in first-seen order, each with how many answers wrote it that way. */
export type Spellings = Map<string, number>;

/** Adds one sighting of `title`; L-2j (review, 6 Dec 2026): trimmed, and a blank one is not a spelling (as AI check). */
export function addSpelling(spellings: Spellings, title: string): void {
  const t = title.trim();
  if (t !== '') spellings.set(t, (spellings.get(t) ?? 0) + 1);
}

/**
 * The row's name: the chain's display name, else the most frequent spelling (ties: first seen). `alsoWritten`: the
 * other spellings actually seen, most frequent first; one that differs only in the kind of apostrophe or in capitals is
 * not repeated.
 */
export function placeTitles(
  key: string,
  spellings: Spellings,
): { title: string; alsoWritten: string[] } {
  const seen = [...spellings].map(([title, count], order) => ({ title, count, order }));
  seen.sort((a, b) => b.count - a.count || a.order - b.order);
  const title = chainTitle(key) ?? seen[0]?.title ?? '';
  // Spellings that differ only in the kind of apostrophe look the same on screen: shown once.
  const shown = new Set([looksAs(title)]);
  const alsoWritten: string[] = [];
  for (const { title: spelling } of seen) {
    if (shown.has(looksAs(spelling))) continue;
    shown.add(looksAs(spelling));
    alsoWritten.push(spelling);
  }
  return { title, alsoWritten };
}

/** A spelling as it reads for a person: every kind of apostrophe as a straight one, and capitals ignored (L-2i). */
function looksAs(title: string): string {
  return title.replace(APOSTROPHES, "'").toLowerCase();
}
