// Everything the service panel shows, gathered once for the button (its `· {n}`) and the panel (L-2c §4.2): the cache
// snapshot, the reference lists and the landmarks' placement, turned into problems and coverage by the pure model.
// `/llms` is loaded only once the panel opens (`loadModels`); before that the button reads what the cache holds.
import { useMemo } from 'react';
import type { Landmark, Model, Question } from '../../api/model';
import { useLandmarks, useModels, useQuestions } from '../../api/queries';
import { useLandmarkPlacement } from '../../map/useLandmarkPlacement';
import {
  collectProblems,
  coverage,
  problemCount,
  type Coverage,
  type Problems,
} from './model/problems';
import { useServiceSnapshot, type CacheSnapshot } from './useServiceSnapshot';

export interface ServiceReport {
  snapshot: CacheSnapshot;
  landmarks: readonly Landmark[] | undefined;
  questions: readonly Question[] | undefined;
  models: readonly Model[] | undefined;
  problems: Problems;
  /** The n of `Service · {n}`. */
  count: number;
  coverage: Coverage;
}

export function useServiceReport(loadModels: boolean): ServiceReport {
  const snapshot = useServiceSnapshot();
  const landmarks = useLandmarks().data;
  const placement = useLandmarkPlacement();
  // Both read the cache; /questions is loaded beside /points anyway (L-2 §2.10).
  const questions = useQuestions(false).data;
  const models = useModels(loadModels).data;

  return useMemo(() => {
    const problems = collectProblems({
      responses: snapshot.responses,
      notAnalysed: snapshot.notAnalysed,
      questions,
      models,
      landmarks,
      outside: placement?.outside,
      failedRequests: snapshot.failedRequests,
    });
    return {
      snapshot,
      landmarks,
      questions,
      models,
      problems,
      count: problemCount(problems),
      coverage: coverage(snapshot.responses, questions),
    };
  }, [snapshot, landmarks, questions, models, placement]);
}
