// The answer sets the drawer counts (spec §5.5.4): all(P), inPeriod(P) and slice(P); the facets behind the Questions
// tab counts and the Answers chips, which ignore their own filter (t:1835); and the failed answers per model in the
// same filters (spec §5.5.3, t:285). Pure functions, no React.

import type { Answer, FailedAnswer, Id } from '../../../api/model';
import { isInWindow, type DateWindow } from '../../../lib/dates';
import { sortedIds } from '../../../lib/ids';

/**
 * The filters L-1 applies to a landmark's answers. L-2h's `lang` and `phase` act before the slice: they narrow the
 * landmark to its questions in that language and time of day (state/useLandmarkView, lib/language.allowedQuestions).
 */
export interface SliceFilters {
  window: DateWindow;
  /** Model ids; [] = all models. */
  llm: readonly Id[];
  /** Question ids; [] = all questions. */
  q: readonly Id[];
}

export interface LandmarkSlice {
  /** all(P): counted answers of every geo question, all time, newest first. */
  all: readonly Answer[];
  /** inPeriod(P): all(P) inside the period window. Its size is Y (meta line, `Showing x of y`). */
  inPeriod: readonly Answer[];
  /** slice(P): inPeriod(P) filtered by `llm` and `q`. Its size is N (Answers tab, `Showing x of y`). */
  filtered: readonly Answer[];
}

/** For one model: k failed rows of n "question" rows in the current filters, failed ones included (spec §5.5.3). */
export interface ModelFailures {
  modelId: Id;
  failed: number;
  total: number;
}

/** The fields a row needs to be filtered: counted and failed answers both have them. */
type FilterableRow = Pick<Answer, 'modelId' | 'questionId' | 'londonDate'>;

// ---------------------------------------------------------------- sets

export function sliceAnswers(all: readonly Answer[], filters: SliceFilters): LandmarkSlice {
  const inPeriod = inWindow(all, filters.window);
  return { all, inPeriod, filtered: inPeriod.filter((answer) => passesFilters(answer, filters)) };
}

export function inWindow<T extends FilterableRow>(rows: readonly T[], window: DateWindow): T[] {
  return rows.filter((row) => isInWindow(row.londonDate, window));
}

/** The model and question filters; an empty list lets everything through. */
export function passesFilters(
  row: FilterableRow,
  { llm, q }: Pick<SliceFilters, 'llm' | 'q'>,
): boolean {
  return (
    (llm.length === 0 || llm.includes(row.modelId)) &&
    (q.length === 0 || q.includes(row.questionId))
  );
}

// ---------------------------------------------------------------- facets

/** Answers per question with `q` ignored: the Questions tab counts and the `Question` dropdown's (L-2 spec §2.2). */
export function countByQuestion(
  inPeriod: readonly Answer[],
  llm: readonly Id[],
): ReadonlyMap<Id, number> {
  return countBy(
    inPeriod.filter((answer) => passesFilters(answer, { llm, q: [] })),
    (answer) => answer.questionId,
  );
}

/** Models with answers when `llm` is ignored, by id: the Answers model chips. */
export function modelFacet(inPeriod: readonly Answer[], q: readonly Id[]): Id[] {
  const present = inPeriod.filter((answer) => passesFilters(answer, { llm: [], q }));
  return sortedIds(present.map((answer) => answer.modelId));
}

// ---------------------------------------------------------------- failed answers

/**
 * failedByModel(P): over the "question" rows inside the period window and the `llm` and `q` filters, per model with
 * at least one failure, k failed of n rows. Ordered by model id.
 */
export function failedByModel(
  answers: readonly Answer[],
  failed: readonly FailedAnswer[],
  filters: SliceFilters,
): ModelFailures[] {
  const inFilters = <T extends FilterableRow>(rows: readonly T[]) =>
    inWindow(rows, filters.window).filter((row) => passesFilters(row, filters));
  const failedCounts = countBy(inFilters(failed), (row) => row.modelId);
  const countedCounts = countBy(inFilters(answers), (row) => row.modelId);

  return sortedIds([...failedCounts.keys()]).map((modelId) => {
    const k = failedCounts.get(modelId) ?? 0;
    return { modelId, failed: k, total: k + (countedCounts.get(modelId) ?? 0) };
  });
}

// ---------------------------------------------------------------- helpers

function countBy<T>(rows: readonly T[], key: (row: T) => Id): Map<Id, number> {
  const counts = new Map<Id, number>();
  for (const row of rows) counts.set(key(row), (counts.get(key(row)) ?? 0) + 1);
  return counts;
}
