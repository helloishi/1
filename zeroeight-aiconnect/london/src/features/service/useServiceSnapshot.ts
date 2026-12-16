// What the query cache holds, for the service panel (L-2c §4.2): every loaded /responses, how many answers have no
// analysis yet, the queries in error and when /points, /questions and /llms loaded. Read from the cache on mount and
// then at most once a second while the cache changes (queryCache.subscribe), so the panel never slows the drawer.
// Reads only: nothing is fetched here.
import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { ApiError, isAuthError } from '../../api/errors';
import type { AnswerMentions, QuestionResponses } from '../../api/model';
import { queryKeys } from '../../api/queries';
import type { CachedResponses, FailedRequest } from './model/problems';

export interface CacheSnapshot {
  responses: CachedResponses[];
  /** Answers whose /analytics_data said "no analysis yet" (404). */
  notAnalysed: number;
  failedRequests: FailedRequest[];
  /** The latest load time (ms) of /points, /questions and /llms, of those loaded; undefined before any. */
  referenceLoadedAt: number | undefined;
}

/** At most one read of the cache a second while it changes (L-2c §4.2). */
const THROTTLE_MS = 1000;

export function useServiceSnapshot(): CacheSnapshot {
  const client = useQueryClient();
  const [snapshot, setSnapshot] = useState(() => readSnapshot(client));

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsubscribe = client.getQueryCache().subscribe(() => {
      if (timer !== undefined) return;
      timer = setTimeout(() => {
        timer = undefined;
        setSnapshot(readSnapshot(client));
      }, THROTTLE_MS);
    });
    return () => {
      unsubscribe();
      if (timer !== undefined) clearTimeout(timer);
    };
  }, [client]);

  return snapshot;
}

function readSnapshot(client: QueryClient): CacheSnapshot {
  const responses = client
    .getQueriesData<QuestionResponses>({ queryKey: queryKeys.allResponses })
    .flatMap(([key, data]): CachedResponses[] => {
      const questionId = key[1];
      return data === undefined || typeof questionId !== 'number'
        ? []
        : [{ questionId, responses: data }];
    });

  const notAnalysed = client
    .getQueriesData<AnswerMentions>({ queryKey: queryKeys.allAnalytics })
    .filter(([, data]) => data?.kind === 'notAnalysed').length;

  const failedRequests = client
    .getQueryCache()
    .getAll()
    .flatMap((query): FailedRequest[] => {
      const { status, error, errorUpdatedAt } = query.state;
      if (status !== 'error' || isAuthError(error)) return [];
      return [
        error instanceof ApiError
          ? { endpoint: error.path, status: error.status, at: errorUpdatedAt }
          : { endpoint: query.queryKey.join('/'), status: 0, at: errorUpdatedAt },
      ];
    });

  const loadTimes = [queryKeys.points, queryKeys.questions, queryKeys.llms]
    .map((key) => client.getQueryState(key)?.dataUpdatedAt ?? 0)
    .filter((at) => at > 0);

  return {
    responses,
    notAnalysed,
    failedRequests,
    referenceLoadedAt: loadTimes.length === 0 ? undefined : Math.max(...loadTimes),
  };
}

/** `Retry all`: refetches every query in error (not auth: that is the session's business). */
export function retryFailed(client: QueryClient): void {
  void client.refetchQueries({
    predicate: (query) => query.state.status === 'error' && !isAuthError(query.state.error),
  });
}
