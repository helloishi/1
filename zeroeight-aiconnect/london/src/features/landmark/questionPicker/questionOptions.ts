// The `Question` dropdown's rows, its field text and ticked row, what a choice does, and when it shows (L-2 spec §2.2
// with Revision 3 R-13, O-53, O-47). Pure: the landmark's geo questions from /questions (c:105, c:111, t:1200), and
// their answers in the period and model filter from model/slice.countByQuestion, the Questions tab's facet (t:1835).
import type { Id, Question } from '../../../api/model';
import { copy } from '../../../copy/en';
import type { ComboboxOption } from '../../../lib/filterCombobox';
import type { EmptyState } from '../model/emptyState';

/** The `All questions` row's id. Question rows use their question id as a string. */
export const ALL_QUESTIONS_OPTION = 'all-questions';

/** The field's text and the ticked row's id (undefined: no row ticked). */
export interface QuestionField {
  value: string;
  chosenId: string | undefined;
}

export type QuestionChoice =
  | { kind: 'all' }
  | { kind: 'one'; questionId: Id }
  /** The row already chosen: the list only closes. */
  | { kind: 'none' };

// ---------------------------------------------------------------- when it shows

export interface QuestionPickerInput {
  /** The chain is complete (LandmarkView.complete). */
  complete: boolean;
  geoQuestionCount: number;
  q: readonly Id[];
  emptyState: EmptyState | undefined;
}

/**
 * Shown above the table, the skeleton rows and the empty intersection, where another question is a way out. Hidden
 * while the chain loads and for a landmark not asked yet (no tabs then). Hidden too where it would change nothing,
 * unless `q` is set, so a set filter always stays visible and clearable (R-13, O-53): a landmark with one geo question,
 * and `No answers in the last {n} days…`, whose period has no answer for any question.
 */
export function showQuestionPicker({
  complete,
  geoQuestionCount,
  q,
  emptyState,
}: QuestionPickerInput): boolean {
  if (!complete || emptyState?.kind === 'notAsked') return false;
  if (q.length > 0) return true;
  return geoQuestionCount >= 2 && emptyState?.kind !== 'noAnswersInPeriod';
}

// ---------------------------------------------------------------- rows

/**
 * `All questions` first, with no count, then every geo question in the order given (by id, like the Questions tab):
 * its text exactly as asked and its answers in the current filters, `1 answer` / `{n} answers` (t:451). A question with
 * none is muted and stays selectable: choosing it gives the empty intersection, whose buttons lead out.
 */
export function questionOptions(
  questions: readonly Question[],
  counts: ReadonlyMap<Id, number>,
): ComboboxOption[] {
  return [
    { id: ALL_QUESTIONS_OPTION, label: copy.questions.all },
    ...questions.map((question) => {
      const answers = counts.get(question.id) ?? 0;
      return {
        id: String(question.id),
        label: question.text,
        detail: copy.plural.answer(answers),
        muted: answers === 0,
      };
    }),
  ];
}

// ---------------------------------------------------------------- the field

/**
 * What the closed field shows for `q`, and which row is ticked: `All questions` when `q` is empty; the question's text
 * when it holds one; `{n} questions` with no row ticked when it holds several (set from the Questions tab). An id that
 * is not a geo question of this landmark reads as absent: the drawer's data check drops it (useDrawerUrlChecks).
 */
export function questionField(questions: readonly Question[], q: readonly Id[]): QuestionField {
  const chosen = questions.filter((question) => q.includes(question.id));
  const [only, ...others] = chosen;
  if (only === undefined) return { value: copy.questions.all, chosenId: ALL_QUESTIONS_OPTION };
  if (others.length > 0) {
    return { value: copy.questions.several(chosen.length), chosenId: undefined };
  }
  return { value: only.text, chosenId: String(only.id) };
}

// ---------------------------------------------------------------- choosing

/** A question sets `q` to it alone; `All questions` clears `q`. The row already chosen only closes the list. */
export function questionChoice(optionId: string, q: readonly Id[]): QuestionChoice {
  if (optionId === ALL_QUESTIONS_OPTION) return q.length === 0 ? { kind: 'none' } : { kind: 'all' };
  const questionId = Number(optionId);
  const alreadyChosen = q.length === 1 && q[0] === questionId;
  return alreadyChosen ? { kind: 'none' } : { kind: 'one', questionId };
}
