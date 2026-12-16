// Which empty state the drawer shows, if any (spec §5.5.5, §3; t:281-282, t:467, t:1897): not asked yet, no answers
// in the period, or an empty filter intersection with its way-out buttons ordered by how many answers each brings
// back. Decided only on a complete chain, so a slow request never says "nothing". Pure, no React.

import type { Answer, Id } from '../../../api/model';
import { periodWindow, type LondonDate } from '../../../lib/dates';
import { isPressed } from '../../../state/modelChoice';
import { PERIOD_DAYS } from '../../../state/urlSchema';
import {
  inWindow,
  modelFacet,
  passesFilters,
  type LandmarkSlice,
  type SliceFilters,
} from './slice';
import { lastAskedDate } from './summary';

/** One button under the empty intersection; `brings` = the answers it brings back. */
export type WayOut =
  | { kind: 'removeModel'; modelId: Id; brings: number }
  /** Ticks a model `llm` leaves out, as its `Model` chip does (option B, L-2 spec §2.4). */
  | { kind: 'addModel'; modelId: Id; brings: number }
  | { kind: 'removeQuestions'; brings: number }
  | { kind: 'show30'; brings: number };

export type EmptyState =
  /** No geo questions, or not one counted answer in all time (t:467). */
  | { kind: 'notAsked' }
  /** Answers exist, none in the period window (t:281). `show30` when the period is not already 30 days. */
  | { kind: 'noAnswersInPeriod'; lastAsked: LondonDate; show30: boolean }
  /** Answers in the period, but `llm` and/or `q` remove all of them (t:282). */
  | { kind: 'emptyIntersection'; wayOuts: readonly WayOut[] }
  /**
   * L-2h: answers in the period and filters, but none to questions in the chosen language and/or time of day.
   * `language` is the language's title, `phase` the day phase's title; undefined = that filter is not set.
   */
  | { kind: 'questionFilters'; language: string | undefined; phase: string | undefined };

export interface EmptyStateInput {
  geoQuestionCount: number;
  answers: LandmarkSlice;
  filters: SliceFilters;
  /** 1, 7 or 30. */
  days: number;
}

const THIRTY_DAYS = PERIOD_DAYS['30d'];

/** A stable React key: one button per model, one for the questions, one for the period. */
export function wayOutKey(wayOut: WayOut): string {
  return wayOut.kind === 'removeModel' || wayOut.kind === 'addModel'
    ? `${wayOut.kind}-${String(wayOut.modelId)}`
    : wayOut.kind;
}

/** undefined = the slice has answers: no empty state. */
export function chooseEmptyState({
  geoQuestionCount,
  answers,
  filters,
  days,
}: EmptyStateInput): EmptyState | undefined {
  const lastAsked = lastAskedDate(answers.all);
  if (geoQuestionCount === 0 || lastAsked === undefined) return { kind: 'notAsked' };
  if (answers.inPeriod.length === 0) {
    return { kind: 'noAnswersInPeriod', lastAsked, show30: days !== THIRTY_DAYS };
  }
  if (answers.filtered.length === 0) {
    return { kind: 'emptyIntersection', wayOuts: wayOuts(answers, filters, days) };
  }
  return undefined;
}

/**
 * Remove a model, add a model back, remove the questions, widen to 30 days: most answers back first, ties in that
 * order. A model removal that brings nothing back is left out (t:282 offers `Remove French`, not `Remove Halal`). With
 * two or more models in `llm`, which every untick writes under option B (L-2 spec §2.4), each removal brings nothing,
 * so the way out is to add back a model with answers here that `llm` leaves out.
 */
function wayOuts(answers: LandmarkSlice, filters: SliceFilters, days: number): WayOut[] {
  const count = (rows: readonly Answer[], llm: readonly Id[], q: readonly Id[]) =>
    rows.filter((answer) => passesFilters(answer, { llm, q })).length;

  const removeModels = filters.llm
    .map((modelId): WayOut => ({
      kind: 'removeModel',
      modelId,
      brings: count(
        answers.inPeriod,
        filters.llm.filter((id) => id !== modelId),
        filters.q,
      ),
    }))
    .filter((wayOut) => wayOut.brings > 0);
  // Counted on `llm` plus the model: when that covers every known model the click clears `llm`, which counts the same.
  const addModels =
    removeModels.length > 0
      ? []
      : modelFacet(answers.inPeriod, filters.q)
          .filter((modelId) => !isPressed(modelId, filters.llm))
          .map((modelId): WayOut => ({
            kind: 'addModel',
            modelId,
            brings: count(answers.inPeriod, [...filters.llm, modelId], filters.q),
          }));
  const removeQuestions: WayOut[] =
    filters.q.length === 0
      ? []
      : [{ kind: 'removeQuestions', brings: count(answers.inPeriod, filters.llm, []) }];
  const show30: WayOut[] =
    days === THIRTY_DAYS
      ? []
      : [
          {
            kind: 'show30',
            brings: count(
              inWindow(answers.all, periodWindow(filters.window.to, THIRTY_DAYS)),
              filters.llm,
              filters.q,
            ),
          },
        ];

  return [...removeModels, ...addModels, ...removeQuestions, ...show30].sort(
    (a, b) => b.brings - a.brings,
  );
}
