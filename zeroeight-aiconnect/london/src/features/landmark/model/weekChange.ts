// What changed in 7 days (L-2e spec §4.5): the places named in the last 7 London days and not in the 7 before, and the
// other way round, over a fair pair of weeks: only questions asked in both weeks and models with an answer in both,
// and only from COMPARE_MIN analysed answers in each week. A place is listed when named in at least WEEK_LIST_MIN
// answers on its side. Alphabetical, never ranked; no arrow, no up or down. Pure, no React.
import type { Answer, AnswerMentions, Id } from '../../../api/model';
import {
  addDays,
  isInWindow,
  periodWindow,
  type DateWindow,
  type LondonDate,
} from '../../../lib/dates';
import { COMPARE_MIN } from '../../../lib/sampleRules';
import { passesFilters } from './slice';
import { analysedAnswers, namedPlaces, type AnalysedAnswer } from './summary';

/** A place is listed only when named in at least this many answers on its side. PROPOSED L-2e. */
export const WEEK_LIST_MIN = 2;

/** The two weeks: B ends at `to`, A is the 7 days before it. */
export interface WeekWindows {
  a: DateWindow;
  b: DateWindow;
}

export function weekWindows(to: LondonDate): WeekWindows {
  const b = periodWindow(to, 7);
  return { b, a: periodWindow(addDays(b.from, -1), 7) };
}

/** The counted answers of both weeks after `llm` and `q`: what the analytics are needed for. */
export function answersOfWeeks(
  all: readonly Answer[],
  windows: WeekWindows,
  filters: { llm: readonly Id[]; q: readonly Id[] },
): Answer[] {
  return all.filter(
    (answer) =>
      passesFilters(answer, filters) &&
      (isInWindow(answer.londonDate, windows.a) || isInWindow(answer.londonDate, windows.b)),
  );
}

export interface WeekPlace {
  placeKey: string;
  title: string;
  /** Answers naming it in its own week. */
  named: number;
}

export interface WeekChange {
  /** Analysed answers in each week, after the fair-pair rules. */
  countA: number;
  countB: number;
  /** Models with answers in only one of the two weeks: left out, and said. */
  oneWeekModels: Id[];
  enough: boolean;
  /** Named in B, not in A; alphabetical. */
  appeared: WeekPlace[];
  /** Named in A, not in B; alphabetical. */
  gone: WeekPlace[];
}

export function weekChange(
  answers: readonly Answer[],
  byAnswer: ReadonlyMap<Id, AnswerMentions>,
  windows: WeekWindows,
): WeekChange {
  const inA = answers.filter((answer) => isInWindow(answer.londonDate, windows.a));
  const inB = answers.filter((answer) => isInWindow(answer.londonDate, windows.b));
  const both = <K>(key: (answer: Answer) => K) => {
    const inFirst = new Set(inA.map(key));
    return new Set(inB.map(key).filter((value) => inFirst.has(value)));
  };
  const models = both((answer) => answer.modelId);
  const questions = both((answer) => answer.questionId);
  const allModels = new Set([...inA, ...inB].map((answer) => answer.modelId));
  const fair = (answer: Answer) => models.has(answer.modelId) && questions.has(answer.questionId);

  const analysedA = analysedAnswers(inA.filter(fair), byAnswer);
  const analysedB = analysedAnswers(inB.filter(fair), byAnswer);
  const enough = analysedA.length >= COMPARE_MIN && analysedB.length >= COMPARE_MIN;

  return {
    countA: analysedA.length,
    countB: analysedB.length,
    oneWeekModels: [...allModels].filter((id) => !models.has(id)).sort((x, y) => x - y),
    enough,
    appeared: enough ? onlyIn(analysedB, analysedA) : [],
    gone: enough ? onlyIn(analysedA, analysedB) : [],
  };
}

/** Places named in `side` (from WEEK_LIST_MIN answers) and in no answer of `other`. */
function onlyIn(side: readonly AnalysedAnswer[], other: readonly AnalysedAnswer[]): WeekPlace[] {
  const named = new Set(namedPlaces(other).map((place) => place.placeKey));
  return namedPlaces(side)
    .filter((place) => place.named >= WEEK_LIST_MIN && !named.has(place.placeKey))
    .map(({ placeKey, title, named: count }) => ({ placeKey, title, named: count }))
    .sort((a, b) => a.title.localeCompare(b.title, 'en'));
}
