// The numbers of one tour stop (L-2c §4.3), from the stop's loaded answers and their places, in the same filters as
// the drawer it opens (the period and `llm`; `q` is cleared when a landmark opens), so every number in the card equals
// the drawer's. The model comparison ignores `llm`, as `Where models disagree` does. Pure, no React.
import type { Answer, AnswerMentions, Id } from '../../api/model';
import type { DateWindow } from '../../lib/dates';
import { COMPARE_MIN } from '../../lib/sampleRules';
import {
  agreementBetween,
  agreementShare,
  concentration,
  modelsByAnswers,
} from '../landmark/model/agreement';
import { sortPlaces } from '../landmark/model/placesOrder';
import { inWindow, passesFilters } from '../landmark/model/slice';
import { analysedAnswers, namedPlaces } from '../landmark/model/summary';

export interface StopFacts {
  /** Analysed answers in the drawer's filters: the `{N answers}` of its caption. */
  answers: number;
  /** Places named in them: the `{n places}` of its table total. */
  places: number;
  /** The table's first row by its default order; undefined with no places. */
  first: { title: string; named: number } | undefined;
  /** Two comparable models with 24 analysed answers each (period only), else undefined. */
  agreement: { modelA: Id; modelB: Id; both: number; either: number } | undefined;
  /** From 24 analysed answers and three places, else undefined. */
  concentration: { k: number; n: number } | undefined;
}

export interface StopInput {
  /** Counted answers of every geo question of the landmark, all time. */
  answers: readonly Answer[];
  byAnswer: ReadonlyMap<Id, AnswerMentions>;
  window: DateWindow;
  /** The URL's `llm`; [] = all models. */
  llm: readonly Id[];
  /** Whether a model may be compared (lib/sampleRules.isComparable). */
  comparable: (modelId: Id) => boolean;
}

/** undefined while some answer of the period has no mentions result yet. */
export function stopFacts(input: StopInput): StopFacts | undefined {
  const inPeriod = inWindow(input.answers, input.window);
  if (inPeriod.some((answer) => !input.byAnswer.has(answer.id))) return undefined;

  const shown = inPeriod.filter((answer) => passesFilters(answer, { llm: input.llm, q: [] }));
  const analysed = analysedAnswers(shown, input.byAnswer);
  const rows = namedPlaces(analysed);
  const [first] = sortPlaces(rows, 'named.desc');
  const share = analysed.length >= COMPARE_MIN ? concentration(analysed, rows) : undefined;

  return {
    answers: analysed.length,
    places: rows.length,
    first: first === undefined ? undefined : { title: first.title, named: first.named },
    agreement: comparison(analysedAnswers(inPeriod, input.byAnswer), input.comparable),
    concentration: share,
  };
}

/** The two comparable models with the most analysed answers, if both reach COMPARE_MIN. */
function comparison(
  analysed: ReturnType<typeof analysedAnswers>,
  comparable: (modelId: Id) => boolean,
): StopFacts['agreement'] {
  const [a, b] = modelsByAnswers(analysed, comparable);
  if (a === undefined || b === undefined || b.answers < COMPARE_MIN) return undefined;
  const share = agreementShare(agreementBetween(analysed, a.modelId, b.modelId));
  return { modelA: a.modelId, modelB: b.modelId, both: share.both, either: share.either };
}
