// What the drawer says about a landmark's answers (spec §5.5.4, §5.5.6): the analysed answers and N_places, the places
// AI named with their counts and quotes, the parts of the definition caption (t:1384), the `Asked on …` dates and the
// last asked date. A place is a name key (L-2g, lib/placeNames.placeKey): exact match after cleaning plus the open chain
// list; websites and apps on the stop list never reach here (mapAdapter.toMentions). Pure functions, no React.

import type { Answer, AnswerMentions, Id, Mention } from '../../../api/model';
import type { LondonDate } from '../../../lib/dates';
import { sortedIds } from '../../../lib/ids';
import { addSpelling, placeTitles, type Spellings } from '../../../lib/placeNames';

/** One answer with the places it named; part of analysed(P). */
export interface AnalysedAnswer {
  answer: Answer;
  mentions: readonly Mention[];
}

/** One item of an expanded Places row: an answer that named the place, with its first mention of it. */
export interface PlaceQuote {
  answer: Answer;
  mention: Mention;
}

export interface NamedPlace {
  /** lib/placeNames.placeKey: one row per key, so `Pret` and `Pret A Manger` are one row. */
  placeKey: string;
  /** The chain's display name, else the most frequent spelling (ties: first seen). */
  title: string;
  /** Other spellings actually seen for this row, most frequent first (`also written as: …`). */
  alsoWritten: readonly string[];
  /** Answers with at least one mention of the place; each answer counts once. */
  named: number;
  /** Answers whose smallest non-null position for the place is ≤ 3 (t:435, c:60); null positions never count. */
  top3: number;
  /** One per answer that named it, newest first (spec §2.2). */
  quotes: readonly PlaceQuote[];
}

/** The denominator stated in full (t:1384): `{N answers} – {models}, {k questions}, asked on {dates}`. */
export interface DefinitionParts {
  answers: number;
  /** Models present in the analysed answers, by id. */
  modelIds: readonly Id[];
  questions: number;
  /** Distinct dates, ascending. */
  dates: readonly LondonDate[];
}

export interface PlacesSummary {
  /** In first-seen order; placesOrder.ts sorts them for the table. */
  rows: readonly NamedPlace[];
  /** N_places = |analysed(P)|: the denominators, the totals row and the caption. Normally equals N. */
  analysedCount: number;
  /** Slice answers with no analysis yet (/analytics_data 404): left out here and said (O-32, B-15). */
  notAnalysedCount: number;
  /** N = |slice(P)|. */
  sliceCount: number;
  definition: DefinitionParts;
  /** analysed(P) itself, newest first: what `Also named` and the concentration line count over (L-2c spec §4). */
  analysed: readonly AnalysedAnswer[];
  /** Mentions of websites and apps left out (L-2g §4): per answer, the distinct stop entries it named, summed. */
  hiddenMentions: number;
}

/** `In AI's first 3`: a position up to this one counts (t:435). */
const TOP_POSITIONS = 3;

// ---------------------------------------------------------------- the Places tab

/** Call only once every mention request of the slice has settled: partial counts would mislead (spec §5.4). */
export function summarisePlaces(
  slice: readonly Answer[],
  byAnswer: ReadonlyMap<Id, AnswerMentions>,
): PlacesSummary {
  const analysed = analysedAnswers(slice, byAnswer);
  return {
    rows: namedPlaces(analysed),
    analysedCount: analysed.length,
    notAnalysedCount: slice.length - analysed.length,
    sliceCount: slice.length,
    definition: definitionParts(analysed),
    analysed,
    hiddenMentions: hiddenMentions(slice, byAnswer),
  };
}

/** Over the analysed answers of the slice: each answer adds the number of distinct websites and apps it named. */
export function hiddenMentions(
  slice: readonly Answer[],
  byAnswer: ReadonlyMap<Id, AnswerMentions>,
): number {
  let n = 0;
  for (const answer of slice) {
    const result = byAnswer.get(answer.id);
    if (result?.kind === 'mentions') n += result.hidden.length;
  }
  return n;
}

/** analysed(P): the answers of the slice whose places have been extracted, in the slice's order (newest first). */
export function analysedAnswers(
  slice: readonly Answer[],
  byAnswer: ReadonlyMap<Id, AnswerMentions>,
): AnalysedAnswer[] {
  return slice.flatMap((answer): AnalysedAnswer[] => {
    const result = byAnswer.get(answer.id);
    return result?.kind === 'mentions' ? [{ answer, mentions: result.mentions }] : [];
  });
}

/**
 * Per place over analysed(P), which arrives newest first, so each row's quotes are newest first too. The tour reuses
 * it, so its numbers are the Places table's.
 */
export function namedPlaces(analysed: readonly AnalysedAnswer[]): NamedPlace[] {
  const rows = new Map<string, NamedPlace & { quotes: PlaceQuote[] }>();
  const spellings = new Map<string, Spellings>();
  for (const { answer, mentions } of analysed) {
    for (const [key, placeMentions] of groupByPlace(mentions)) {
      const [first] = placeMentions;
      if (first === undefined) continue;
      let row = rows.get(key);
      if (row === undefined) {
        row = { placeKey: key, title: '', alsoWritten: [], named: 0, top3: 0, quotes: [] };
        rows.set(key, row);
        spellings.set(key, new Map());
      }
      const seen = spellings.get(key);
      if (seen !== undefined) {
        // One sighting per spelling per answer (L-2j: trimmed first, as AI check's rivalRows).
        for (const title of new Set(placeMentions.map((m) => m.place.title.trim()))) {
          addSpelling(seen, title);
        }
      }
      row.named += 1;
      if (isInFirstThree(placeMentions)) row.top3 += 1;
      row.quotes.push({ answer, mention: first });
    }
  }
  for (const row of rows.values()) {
    const { title, alsoWritten } = placeTitles(
      row.placeKey,
      spellings.get(row.placeKey) ?? new Map<string, number>(),
    );
    row.title = title;
    row.alsoWritten = alsoWritten;
  }
  return [...rows.values()];
}

/** key → the row's display title over `analysed`: what every other list shows for that key. */
export function titlesByKey(analysed: readonly AnalysedAnswer[]): Map<string, string> {
  return new Map(namedPlaces(analysed).map((row) => [row.placeKey, row.title]));
}

function definitionParts(analysed: readonly AnalysedAnswer[]): DefinitionParts {
  const answers = analysed.map((item) => item.answer);
  return {
    answers: answers.length,
    modelIds: sortedIds(answers.map((answer) => answer.modelId)),
    questions: new Set(answers.map((answer) => answer.questionId)).size,
    dates: distinctDates(answers),
  };
}

// ---------------------------------------------------------------- dates

/** Distinct Europe/London dates, ascending: the `Asked on …` line and the caption (spec §5.5.6). */
export function distinctDates(answers: readonly Answer[]): LondonDate[] {
  return [...new Set(answers.map((answer) => answer.londonDate))].sort();
}

/** The newest date over the answers: `last asked {date}` and `Last asked {date}`; undefined for none. */
export function lastAskedDate(answers: readonly Answer[]): LondonDate | undefined {
  return distinctDates(answers).at(-1);
}

// ---------------------------------------------------------------- helpers

/** Mentions are in ordinal order, so each place's first mention is its earliest in the answer. */
export function groupByPlace(mentions: readonly Mention[]): Map<string, Mention[]> {
  const groups = new Map<string, Mention[]>();
  for (const mention of mentions) {
    const group = groups.get(mention.place.key);
    if (group === undefined) groups.set(mention.place.key, [mention]);
    else group.push(mention);
  }
  return groups;
}

function isInFirstThree(mentions: readonly Mention[]): boolean {
  return mentions.some((mention) => mention.position !== null && mention.position <= TOP_POSITIONS);
}
