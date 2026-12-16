// Each tour stop's state (L-2c §4.3): its answers and their places from the query cache, loaded only for the stops
// before `loadUpTo` (the shown stop and one ahead, tourStops.loadUpTo), never before the tour's button is clicked.
// The same cache entries as the drawer's, so a stop the user opens is not fetched twice.
import { useMemo } from 'react';
import type { Answer, Id, Model } from '../../api/model';
import { useMentions, useQuestions, useResponsesOf } from '../../api/queries';
import { compareNewestFirst } from '../../api/order';
import type { DateWindow } from '../../lib/dates';
import { modelComparison } from '../models/modelComparison';
import { modelLabel } from '../models/modelLabel';
import { inWindow } from '../landmark/model/slice';
import { stopFacts } from './stopFacts';
import type { ResolvedStop, StopState } from './tourStops';
import { stopSentence } from './tourText';

export interface TourFilters {
  window: DateWindow;
  llm: readonly Id[];
}

export function useTourStates(
  stops: readonly ResolvedStop[],
  loadUpTo: number,
  filters: TourFilters,
  models: readonly Model[] | undefined,
  /** /llms failed: no model can be judged by the Gemini rule, so the agreement stop compares nothing. */
  modelsFailed: boolean,
): StopState[] {
  const questions = useQuestions(true).data;

  // Every stop's geo questions; only the loaded stops' are fetched.
  const questionsOf = useMemo(
    () =>
      stops.map((stop) =>
        (questions ?? []).filter((q) => q.landmarkId === stop.landmarkId).map((q) => q.id),
      ),
    [stops, questions],
  );
  const allQuestionIds = useMemo(() => questionsOf.flat(), [questionsOf]);
  const loadQuestions = useMemo(
    () => new Set(questionsOf.slice(0, loadUpTo).flat()),
    [questionsOf, loadUpTo],
  );
  const responses = useResponsesOf(allQuestionIds, loadQuestions);

  // Each loaded stop's counted answers, all time, newest first, and the period's ids for their places.
  const answersOf = useMemo(
    () =>
      questionsOf.map((ids): Answer[] | undefined => {
        const loaded = ids.map((id) => responses.byQuestion.get(id));
        if (loaded.some((r) => r === undefined)) return undefined;
        return loaded.flatMap((r) => r?.answers ?? []).sort(compareNewestFirst);
      }),
    [questionsOf, responses.byQuestion],
  );
  const mentionIds = useMemo(
    () =>
      answersOf
        .slice(0, loadUpTo)
        .flatMap((answers) => inWindow(answers ?? [], filters.window).map((a) => a.id)),
    [answersOf, loadUpTo, filters.window],
  );
  const mentions = useMentions(mentionIds);
  const comparison = useMemo(() => modelComparison(models, modelsFailed), [models, modelsFailed]);

  return useMemo(
    () =>
      stops.map((stop, i): StopState => {
        if (questions === undefined) return { kind: 'unknown' };
        if (questionsOf[i]?.some((id) => responses.failed.has(id))) return { kind: 'skip' };
        const answers = answersOf[i];
        if (answers === undefined) return { kind: 'unknown' };
        const facts = stopFacts({
          answers,
          byAnswer: mentions.byAnswer,
          window: filters.window,
          llm: filters.llm,
          comparable: comparison.kind === 'rule' ? comparison.comparable : () => false,
        });
        if (facts === undefined) return { kind: 'unknown' };
        // Two models are compared only once /llms has loaded (the Gemini rule needs each model's label and
        // provider): the agreement stop waits while it loads and is skipped if it failed.
        if (stop.kind === 'agreement' && comparison.kind === 'wait') return { kind: 'unknown' };
        if (stop.kind === 'agreement' && comparison.kind === 'none') return { kind: 'skip' };
        const text = stopSentence(stop.kind, stop.title, facts, (id) => modelLabel(models, id));
        return text === undefined ? { kind: 'skip' } : { kind: 'fill', text };
      }),
    [
      stops,
      questions,
      questionsOf,
      responses.failed,
      answersOf,
      mentions.byAnswer,
      filters,
      models,
      comparison,
    ],
  );
}
