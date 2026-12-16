// The chain for the selected landmark (spec §5.4; t:1199-1216): /questions once per session (already loaded beside
// /points, L-2 spec §2.10), then /responses for each of the landmark's geo questions, in parallel through the shared
// four-request queue. The Questions and Answers tabs fill as responses arrive.
import {
  queryOptions,
  useQueries,
  useQuery,
  type QueryStatus,
  type UseQueryResult,
} from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';
import { getResponses } from '../endpoints';
import { toQuestionResponses } from '../mapAdapter';
import type { Answer, FailedAnswer, Id, Question, QuestionResponses } from '../model';
import { compareNewestFirst } from '../order';
import { queryKeys } from './keys';
import { questionsQueryOptions } from './questions';
import { useSignedIn } from './session';

/**
 * One question's /responses, the same key and adapter as the drawer's chain: for a sequential read outside React
 * (AI magnets, L-2e §4.13), through queryClient.fetchQuery.
 */
export function responsesQueryOptions(questionId: Id) {
  return queryOptions({
    queryKey: queryKeys.responses(questionId),
    queryFn: async ({ signal }: { signal: AbortSignal }) =>
      toQuestionResponses(await getResponses(questionId, { signal }), questionId),
  });
}

export interface LandmarkChain {
  /**
   * `idle` without a landmark; `pending` until /questions and every /responses call of the landmark succeeded;
   * `error` when one failed (what arrived is kept, Retry refetches the failed ones); else `success`.
   */
  status: 'idle' | QueryStatus;
  /** The landmark's geo questions (point_id === landmark id), by id; undefined until /questions loaded. */
  geoQuestions: Question[] | undefined;
  /** Counted answers of all geo questions that have arrived so far, all time, newest first. */
  answers: Answer[];
  /** "question" rows with a null or blank text, for the failed-answers lines (t:285). */
  failedAnswers: FailedAnswer[];
}

export function useLandmarkChain(landmarkId: Id | undefined): LandmarkChain {
  const selected = landmarkId !== undefined;
  const signedIn = useSignedIn();
  // The same cache entry as the map's (api/queries/questions.ts); this observer is enabled only with a landmark.
  const questions = useQuery({ ...questionsQueryOptions, enabled: signedIn && selected });

  const geoQuestions = useMemo(
    () =>
      selected
        ? questions.data?.filter((q) => q.landmarkId === landmarkId).sort((a, b) => a.id - b.id)
        : undefined,
    [selected, landmarkId, questions.data],
  );

  const responses = useQueries({
    queries: (geoQuestions ?? []).map((question) => ({
      queryKey: queryKeys.responses(question.id),
      queryFn: async ({ signal }: { signal: AbortSignal }) =>
        toQuestionResponses(await getResponses(question.id, { signal }), question.id),
      enabled: signedIn,
    })),
    combine: combineResponses,
  });

  if (!selected) return { status: 'idle', geoQuestions: undefined, answers: [], failedAnswers: [] };
  return {
    status: overallStatus([questions.status, responses.status]),
    geoQuestions,
    answers: responses.answers,
    failedAnswers: responses.failed,
  };
}

/** Stable (module-level) so TanStack can memoise the combined result between renders. */
function combineResponses(results: UseQueryResult<QuestionResponses>[]) {
  const loaded = results.flatMap((result) => (result.data === undefined ? [] : [result.data]));
  return {
    answers: loaded.flatMap((r) => r.answers).sort(compareNewestFirst),
    failed: loaded.flatMap((r) => r.failed),
    status: overallStatus(results.map((r) => r.status)),
  };
}

/** Several requests as one: any failure is a failure, else anything still loading is loading. */
function overallStatus(statuses: readonly QueryStatus[]): QueryStatus {
  if (statuses.includes('error')) return 'error';
  if (statuses.includes('pending')) return 'pending';
  return 'success';
}

// ---------------------------------------------------------------- several landmarks at once (the tour, L-2c §4.3)

export interface ResponsesOf {
  /** Every question whose /responses has arrived, cached ones included. */
  byQuestion: ReadonlyMap<Id, QuestionResponses>;
  /** Questions whose /responses failed. */
  failed: ReadonlySet<Id>;
}

/**
 * /responses for any questions, through the same cache entries as the drawer's chain, so the tour and the drawer read
 * the same answers. Only `load` questions are fetched; the others are read from the cache if they are there.
 */
export function useResponsesOf(questionIds: readonly Id[], load: ReadonlySet<Id>): ResponsesOf {
  const signedIn = useSignedIn();
  const combine = useCallback(
    (results: UseQueryResult<QuestionResponses>[]): ResponsesOf => {
      const byQuestion = new Map<Id, QuestionResponses>();
      const failed = new Set<Id>();
      results.forEach((result, i) => {
        const id = questionIds[i];
        if (id === undefined) return;
        if (result.data !== undefined) byQuestion.set(id, result.data);
        if (result.status === 'error') failed.add(id);
      });
      return { byQuestion, failed };
    },
    [questionIds],
  );
  return useQueries({
    queries: questionIds.map((questionId) => ({
      queryKey: queryKeys.responses(questionId),
      queryFn: async ({ signal }: { signal: AbortSignal }) =>
        toQuestionResponses(await getResponses(questionId, { signal }), questionId),
      enabled: signedIn && load.has(questionId),
    })),
    combine,
  });
}
