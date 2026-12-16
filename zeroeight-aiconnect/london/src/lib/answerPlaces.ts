// One answer's places, one row per place (L-2i, docs/L-2g-names-spec.md "Level 2", "One answer's list"). The backend
// may send two mentions of the same place in one answer: the answer names it, then repeats it in a summary table. Here
// the mentions are grouped by the L-2g/L-2i key (lib/placeNames.placeKey): the row keeps the first one (its AI
// position and ordinal), the best quote of the group and a note that the place was mentioned again. Pure, no React.
// AI check does the same in texts.js (answerPlaces, cleanQuote, bestQuote).
import type { Mention } from '../api/model';
import { addSpelling, cleanPlaceName, placeTitles, type Spellings } from './placeNames';

/** A table rule line: only pipes, colons, dashes and spaces, with at least one dash (`|---|:--:|`). */
const RULE_LINE = /^[\s|:-]*-[\s|:-]*$/;
/** A list mark at a line's start: `- `, `+ `, `* `, `1. `, `2) ` (L-2i review). */
const LIST_MARK = /^\s*([-+*]|\d+[.)])\s+/;
/** Stars touching a word (`**The Ned**`); a lone ` * ` between spaces (a times sign) stays. */
const EMPHASIS_STARS = /\*+(?!\s)|(?<!\s)\*+/g;

/**
 * A quote as plain words: table rule lines dropped, table pipes taken out (cells joined by a comma), Markdown emphasis
 * (`**`, `__`, `*`, `_word_`), heading marks, quote marks and list marks at a line's start removed, spaces collapsed.
 */
export function cleanQuote(text: string): string {
  return text
    .split('\n')
    .filter((line) => !RULE_LINE.test(line))
    .map((line) =>
      line
        .replace(/^\s*\|/, '')
        .replace(/\|\s*$/, '')
        .replace(/\s*\|\s*/g, ', ')
        .replace(/^\s*(#{1,6}|>)\s+/, '')
        .replace(LIST_MARK, ''),
    )
    .join(' ')
    .replace(EMPHASIS_STARS, '')
    .replace(/__/g, '')
    .replace(/(^|[^\p{L}\p{N}])_([^_]+)_(?=[^\p{L}\p{N}]|$)/gu, '$1$2')
    .replace(/\s+/g, ' ')
    .trim();
}

/** One place of one answer. */
export interface AnswerPlaceRow {
  /** The first mention of the place in the AI's order: its position, ordinal (the URL's `m`) and id. */
  first: Mention;
  /** Every mention of the place in this answer, in ordinal order (`first` included). */
  members: Mention[];
  /** The most frequent spelling in this answer (ties: first seen). */
  title: string;
  /** The other spellings in this answer (not repeating apostrophe or capital variants). */
  alsoWritten: string[];
  /** The best quote: the longest sentence that contains the name, preferring prose to a table row. */
  quote: string | null;
}

/** The mentions of one answer as rows, in the order the AI named the places (first mention of each). */
export function answerPlaceRows(mentions: readonly Mention[]): AnswerPlaceRow[] {
  const groups = new Map<string, Mention[]>();
  for (const mention of mentions) {
    const group = groups.get(mention.place.key);
    if (group === undefined) groups.set(mention.place.key, [mention]);
    else group.push(mention);
  }
  return [...groups.values()].map((members) => {
    const spellings: Spellings = new Map();
    for (const member of members) addSpelling(spellings, member.place.title);
    // An empty key: the answer's own spelling, never a chain's display name.
    const { title, alsoWritten } = placeTitles('', spellings);
    return { first: members[0] as Mention, members, title, alsoWritten, quote: bestQuote(members) };
  });
}

/** Sentences of a quote: split after . ! ? or … followed by a space. */
function sentences(quote: string): string[] {
  return quote
    .split(/(?<=[.!?…])\s+/u)
    .map((s) => s.trim())
    .filter((s) => s !== '');
}

/**
 * Prose before a table row (a table row is never a clean sentence); within that, the longest sentence that contains
 * one of the members' names (compared cleaned, without spaces), else the longest whole quote. No quotes: null.
 */
export function bestQuote(members: readonly Mention[]): string | null {
  const names = [
    ...new Set(members.map((m) => cleanPlaceName(m.place.title).replace(/ /g, ''))),
  ].filter((name) => name !== '');
  const candidates: { text: string; score: number }[] = [];
  for (const member of members) {
    if (member.quote === null || member.quote === '') continue;
    const prose = member.quoteFromTable ? 0 : 1;
    // Prose first, then a sentence with the name, then length (a quote is far shorter than a million characters).
    candidates.push({ text: member.quote, score: prose * 2e6 + member.quote.length });
    for (const sentence of sentences(member.quote)) {
      const flat = cleanPlaceName(sentence).replace(/ /g, '');
      const named = names.some((name) => flat.includes(name));
      candidates.push({ text: sentence, score: prose * 2e6 + (named ? 1e6 : 0) + sentence.length });
    }
  }
  let best: { text: string; score: number } | undefined;
  for (const candidate of candidates) {
    if (best === undefined || candidate.score > best.score) best = candidate;
  }
  return best?.text ?? null;
}
