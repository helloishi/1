// The places named in answers (spec §5.4, §5.7.1): /analytics_data for every answer of the current slice, 200 ms after
// the slice stops changing (t:1300), and for the one open answer. A 404 means "no analysis yet", a state, not a
// failure (B-15).
import {
  queryOptions,
  skipToken,
  useQueries,
  useQuery,
  type UseQueryResult,
} from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';
import { DEBOUNCE_MS } from '../../config';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { getAnalytics } from '../endpoints';
import { ApiError, isNotFound } from '../errors';
import { NOT_ANALYSED, toMentions } from '../mapAdapter';
import { loadPlaceAreas } from '../placeAreas';
import type { AnswerMentions, Id } from '../model';
import { queryKeys } from './keys';
import { viewOf, type QueryView } from './queryView';
import { useSignedIn } from './session';

export interface MentionsBatch {
  /** Mentions, or "no analysis yet", for every answer whose request has settled. */
  byAnswer: ReadonlyMap<Id, AnswerMentions>;
  /** Every requested answer has settled. A failed request does not settle: the Places table waits (§5.7.1). */
  settled: boolean;
  /** A request failed (network, 5xx, or a 4xx other than 404); the banner shows and Retry refetches it. */
  failed: boolean;
}

/** Pass the ids newest first: the shared queue then serves the newest answers first. */
export function useMentions(answerIds: readonly Id[]): MentionsBatch {
  const signedIn = useSignedIn();
  const requestedKey = answerIds.join(',');
  const debouncedKey = useDebouncedValue(requestedKey, DEBOUNCE_MS);
  const ids = useMemo(
    () => (debouncedKey === '' ? [] : debouncedKey.split(',').map(Number)),
    [debouncedKey],
  );

  // Results come back in the order of `ids`, which is how each one finds its answer.
  const combine = useCallback(
    (results: UseQueryResult<AnswerMentions>[]) => ({
      byAnswer: new Map(
        results.flatMap((result, i) => {
          const id = ids[i];
          return result.data === undefined || id === undefined ? [] : [[id, result.data] as const];
        }),
      ),
      allSucceeded: results.every((result) => result.status === 'success'),
      failed: results.some((result) => result.status === 'error'),
    }),
    [ids],
  );

  const batch = useQueries({
    queries: ids.map((id) => ({
      queryKey: queryKeys.analytics(id),
      queryFn: ({ signal }: { signal: AbortSignal }) => fetchMentions(id, signal),
      enabled: signedIn,
    })),
    combine,
  });

  return {
    byAnswer: batch.byAnswer,
    settled: debouncedKey === requestedKey && batch.allSucceeded,
    failed: batch.failed,
  };
}

/** Mentions of one answer, for the answer level; shares the cache with useMentions. */
export function useMentionsOf(answerId: Id | undefined): QueryView<AnswerMentions> {
  const signedIn = useSignedIn();
  return viewOf(
    useQuery({
      queryKey: queryKeys.analytics(answerId ?? NO_ANSWER),
      queryFn:
        answerId === undefined || !signedIn
          ? skipToken
          : ({ signal }) => fetchMentions(answerId, signal),
    }),
  );
}

/**
 * One answer's /analytics_data, the same key and adapter as above (404 = not analysed yet): for a sequential read
 * outside React (AI magnets, L-2e §4.13), through queryClient.fetchQuery.
 */
export function analyticsQueryOptions(responseId: Id) {
  return queryOptions({
    queryKey: queryKeys.analytics(responseId),
    queryFn: ({ signal }: { signal: AbortSignal }) => fetchMentions(responseId, signal),
  });
}

/** The cache key used while no answer is open; never fetched (skipToken). */
const NO_ANSWER = -1;

async function fetchMentions(responseId: Id, signal: AbortSignal): Promise<AnswerMentions> {
  // L-2i: the area names of the name rule load beside the first answer's analysis (api/placeAreas). Their failure,
  // even a 404 of the file, is a failure (the Retry banner), never "not analysed yet" for every answer.
  const areas = loadPlaceAreas().catch(() => {
    throw new ApiError('network', 0, 'placeAreas');
  });
  try {
    const [raw] = await Promise.all([getAnalytics(responseId, { signal }), areas]);
    return toMentions(raw);
  } catch (error) {
    if (isNotFound(error)) return NOT_ANALYSED;
    throw error;
  }
}
