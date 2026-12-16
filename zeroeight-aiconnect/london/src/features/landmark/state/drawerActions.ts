// The URL changes the drawer's own controls make: the `Question` dropdown, the Questions tab rows, `Show {date} only`,
// the empty-state buttons and the Places sort, all replacing history (spec §4.4). With state/urlActions.ts (which has
// the model chips, shared with the header, L-2 §2.4), the only callers of updateUrl. §2.2, §3; L-2 §2.2, §2.3.

import type { Id } from '../../../api/model';
import type { LondonDate } from '../../../lib/dates';
import { toggleModelChip } from '../../../state/urlActions';
import type { SortValue } from '../../../state/urlSchema';
import { getUrlState, updateUrl } from '../../../state/urlState';
import type { WayOut } from '../model/emptyState';

/** The `Question` dropdown (L-2 spec §2.2): one question, or `All questions` (undefined) clears `q`. */
export function chooseQuestion(questionId: Id | undefined): void {
  updateUrl({ q: questionId === undefined ? null : [questionId] });
}

/** A Questions tab row: toggles the question in `q` and switches to the Answers tab (t:1883). */
export function toggleQuestionAndShowAnswers(questionId: Id): void {
  updateUrl({ q: toggled(getUrlState().q, questionId), tab: 'answers' });
}

/**
 * One button under an empty intersection (t:282, t:1897). `Add {model}` is a click on that model's chip, over every
 * known model (`universe`, L-2 spec §2.4), so header, tab and button always agree.
 */
export function applyWayOut(wayOut: WayOut, universe: readonly Id[]): void {
  if (wayOut.kind === 'removeModel') removeModel(wayOut.modelId);
  else if (wayOut.kind === 'addModel') toggleModelChip(wayOut.modelId, universe);
  else if (wayOut.kind === 'removeQuestions') removeQuestions();
  else showThirtyDays();
}

/**
 * `Show {date} only` (L-2 spec §2.3; t:1914's `period=1d&to={run_date}`): the landmark's newest answer day. A `to`
 * equal to today is the default, so it is not written (state/urlSchema.ts).
 */
export function showOneDay(date: LondonDate): void {
  updateUrl({ period: '1d', to: date });
}

/** `Show 30 days` (t:281): 30 days is the default period, so it leaves the URL. */
export function showThirtyDays(): void {
  updateUrl({ period: null });
}

/** A sortable Places header (spec §2.2, §4.2). */
export function setSort(sort: SortValue): void {
  updateUrl({ sort });
}

/** `Remove {model}` (t:282). */
function removeModel(modelId: Id): void {
  updateUrl({ llm: getUrlState().llm.filter((id) => id !== modelId) });
}

/** `Remove {questions}` (t:282): one button for the whole questions part; L-2i §A: also the bar's `Show all`. */
export function removeQuestions(): void {
  updateUrl({ q: null });
}

function toggled(ids: readonly Id[], id: Id): Id[] {
  return ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id];
}
