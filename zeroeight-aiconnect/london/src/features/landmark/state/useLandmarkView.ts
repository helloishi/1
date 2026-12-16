// Everything the landmark drawer shows, gathered in one place: the URL, the landmark from /points, its chain, the
// models and the slice's mentions, turned into the slice, the Places summary and the empty state by the pure modules.
// Spec §5.4 (the chain), §5.5 (the computations), §3 (states).

import { useMemo } from 'react';
import type { Answer, FailedAnswer, Id, Landmark, Model, Question } from '../../../api/model';
import { allowedQuestions, type QuestionScope } from '../../../lib/language';
import {
  useLandmarkChain,
  useLandmarks,
  useMentions,
  useModels,
  type MentionsBatch,
} from '../../../api/queries';
import { resolvePeriod } from '../../../state/period';
import type { UrlState } from '../../../state/urlSchema';
import { useUrlState } from '../../../state/useUrlState';
import { chooseEmptyState, type EmptyState } from '../model/emptyState';
import {
  failedByModel,
  sliceAnswers,
  type LandmarkSlice,
  type ModelFailures,
  type SliceFilters,
} from '../model/slice';
import { summarisePlaces, type PlacesSummary } from '../model/summary';

export interface LandmarkView {
  landmarkId: Id;
  urlState: UrlState;
  /** From /points; undefined while it loads. */
  landmark: Landmark | undefined;
  /** From /llms; undefined while it loads or when it failed (labels then say `Unknown model`). */
  models: readonly Model[] | undefined;
  /** The geo questions in the `lang` and `phase` filters, by id; undefined until /questions loaded. */
  geoQuestions: readonly Question[] | undefined;
  /** L-2h: every geo question of the landmark, whatever `lang` and `phase` say (the facet chips count over them). */
  allGeoQuestions: readonly Question[] | undefined;
  /** L-2h: inPeriod(P) before `lang` and `phase`: what the facet chips count. */
  inPeriodAnyQuestion: readonly Answer[];
  /** L-2h: the URL's `lang` and `phase`. */
  scope: QuestionScope;
  /**
   * /questions and every /responses call succeeded. Counts, dates, failed lines and empty states are shown only
   * then: a number that is still growing would mislead.
   */
  complete: boolean;
  /** 1, 7 or 30. */
  days: number;
  filters: SliceFilters;
  /** all(P), inPeriod(P) and slice(P) (spec §5.5.4). */
  answers: LandmarkSlice;
  /** "question" rows with a null or blank text, all time (t:285); `failures` counts them in the filters. */
  failedAnswers: readonly FailedAnswer[];
  failures: readonly ModelFailures[];
  emptyState: EmptyState | undefined;
  mentions: MentionsBatch;
  /** Once every mention request of the complete slice settled; undefined = skeleton rows (spec §5.4, §5.7.1). */
  places: PlacesSummary | undefined;
  /** The URL's `answer` among the landmark's counted answers (all time); undefined while loading or absent. */
  openAnswer: Answer | undefined;
  /** The open answer's question text; undefined while /questions loads. */
  openAnswerQuestion: string | undefined;
  /** The URL's `answer` is not a counted answer of this landmark (spec §3 "Answer not found"). */
  answerMissing: boolean;
}

export function useLandmarkView(landmarkId: Id): LandmarkView {
  const urlState = useUrlState();
  const landmarks = useLandmarks();
  const models = useModels();
  const chain = useLandmarkChain(landmarkId);
  const complete = chain.status === 'success';
  const period = resolvePeriod(urlState);

  const filters = useMemo<SliceFilters>(
    () => ({ window: { from: period.from, to: period.to }, llm: urlState.llm, q: urlState.q }),
    [period.from, period.to, urlState.llm, urlState.q],
  );
  // L-2h: `lang` and `phase` narrow the landmark to its questions in that language and time of day, before the slice,
  // so every count of the drawer (tabs, Places, Words, model chips, failed lines, What changed) follows them.
  const scope = useMemo<QuestionScope>(
    () => ({ lang: urlState.lang, phase: urlState.phase }),
    [urlState.lang, urlState.phase],
  );
  const allowed = useMemo(
    () => allowedQuestions(chain.geoQuestions, scope),
    [chain.geoQuestions, scope],
  );
  const scoped = useMemo(
    () => ({
      answers: onlyQuestions(chain.answers, allowed),
      failed: onlyQuestions(chain.failedAnswers, allowed),
      questions:
        allowed === null
          ? chain.geoQuestions
          : chain.geoQuestions?.filter(({ id }) => allowed.has(id)),
    }),
    [chain.answers, chain.failedAnswers, chain.geoQuestions, allowed],
  );
  const anyQuestion = useMemo(
    () => (allowed === null ? undefined : sliceAnswers(chain.answers, filters)),
    [allowed, chain.answers, filters],
  );
  const answers = useMemo(() => sliceAnswers(scoped.answers, filters), [scoped.answers, filters]);

  // Newest first, so the shared queue serves the newest answers first (spec §5.4).
  const mentions = useMentions(answers.filtered.map((answer) => answer.id));
  const placesReady = complete && mentions.settled;
  const places = useMemo(
    () => (placesReady ? summarisePlaces(answers.filtered, mentions.byAnswer) : undefined),
    [placesReady, answers.filtered, mentions.byAnswer],
  );

  const openAnswer =
    urlState.answer === undefined
      ? undefined
      : chain.answers.find(({ id }) => id === urlState.answer);

  return {
    landmarkId,
    urlState,
    landmark: landmarks.data?.find(({ id }) => id === landmarkId),
    models: models.data,
    geoQuestions: scoped.questions,
    allGeoQuestions: chain.geoQuestions,
    inPeriodAnyQuestion: (anyQuestion ?? answers).inPeriod,
    scope,
    complete,
    days: period.days,
    filters,
    answers,
    failedAnswers: scoped.failed,
    failures: complete ? failedByModel(scoped.answers, scoped.failed, filters) : [],
    emptyState: complete
      ? emptyStateOf({
          geoQuestions: chain.geoQuestions ?? [],
          answers,
          anyQuestion,
          filters,
          days: period.days,
          scope,
        })
      : undefined,
    mentions,
    places,
    openAnswer,
    openAnswerQuestion: chain.geoQuestions?.find(({ id }) => id === openAnswer?.questionId)?.text,
    answerMissing: complete && urlState.answer !== undefined && openAnswer === undefined,
  };
}

/** The rows of the allowed questions; all of them when `lang` and `phase` are unset. */
function onlyQuestions<T extends { questionId: Id }>(
  rows: readonly T[],
  allowed: ReadonlySet<Id> | null,
): readonly T[] {
  return allowed === null ? rows : rows.filter((row) => allowed.has(row.questionId));
}

interface EmptyStateOfInput {
  geoQuestions: readonly Question[];
  /** The slice in `lang` and `phase`. */
  answers: LandmarkSlice;
  /** The slice without them; undefined when neither is set. */
  anyQuestion: LandmarkSlice | undefined;
  filters: SliceFilters;
  days: number;
  scope: QuestionScope;
}

/**
 * Not asked, no answers in the period and an empty intersection are judged without `lang` and `phase`, as before
 * L-2h; when only they empty the slice, the drawer says so and offers to show all languages or times of day.
 */
function emptyStateOf(input: EmptyStateOfInput): EmptyState | undefined {
  const { geoQuestions, answers, anyQuestion, filters, days, scope } = input;
  const base = chooseEmptyState({
    geoQuestionCount: geoQuestions.length,
    answers: anyQuestion ?? answers,
    filters,
    days,
  });
  if (base !== undefined || anyQuestion === undefined || answers.filtered.length > 0) return base;
  const language = geoQuestions.find(({ language: l }) => l?.code === scope.lang)?.language?.title;
  const phase = geoQuestions.find(({ dayphase }) => dayphase?.id === scope.phase)?.dayphase?.title;
  return {
    kind: 'questionFilters',
    language: scope.lang === undefined ? undefined : (language ?? scope.lang),
    phase: scope.phase === undefined ? undefined : (phase ?? ''),
  };
}
