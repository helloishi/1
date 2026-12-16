// The screen-wide states that come from the whole cache rather than one query (spec §3): `Loading answers…` while the
// selected landmark's chain is in flight (t:280), and `Couldn't load · Retry` while a query on screen has failed
// (t:286). Auth failures never show the banner: they switch to "session expired" (spec §5.7.2).
import { useIsFetching, useQueryClient, type Query, type QueryClient } from '@tanstack/react-query';
import { useCallback, useSyncExternalStore } from 'react';
import { PUBLIC_MODE } from '../../config';
import { isAuthError } from '../errors';
import { isChainQuery, isDrawerQuery } from './keys';

/** True while any request of the selected landmark's chain is in flight. */
export function useChainLoading(): boolean {
  return useIsFetching({ predicate: isChainQuery }) > 0;
}

export interface FailedQueries {
  /** Some query that is on screen failed after its retry, for a reason other than auth (spec §3 "API error"). */
  hasFailures: boolean;
  /** Refetches the failed queries only (t:286). */
  retry: () => void;
}

export function useFailedQueries(): FailedQueries {
  return useFailures(isBannerFailure);
}

/**
 * The public build only (PUBLIC_MODE): a query the open drawer needs (/points, /questions, /responses,
 * /analytics_data) failed before any of its data came, and is not being fetched again. The drawer then says so with
 * its own Retry instead of skeleton rows that never end: on a phone it covers the banner, and there every failure
 * (the API closed, no CORS, an outage, a rate limit) ends here, as no 401 leads to a sign-in card. The signed-in build
 * keeps the banner alone, as before.
 */
export function useDrawerFailures(): FailedQueries {
  return useFailures(PUBLIC_MODE ? isDrawerFailure : never);
}

/** `isFailure` must be stable (module-level): it is a dependency of the store snapshot and of `retry`. */
function useFailures(isFailure: (query: Query) => boolean): FailedQueries {
  const client = useQueryClient();
  const subscribe = useCallback(
    (onChange: () => void) => client.getQueryCache().subscribe(onChange),
    [client],
  );
  const hasFailures = useSyncExternalStore(subscribe, () => anyFailure(client, isFailure));
  const retry = useCallback(() => {
    void client.refetchQueries({ predicate: isFailure });
  }, [client, isFailure]);
  return { hasFailures, retry };
}

function anyFailure(client: QueryClient, isFailure: (query: Query) => boolean): boolean {
  return client.getQueryCache().getAll().some(isFailure);
}

function isBannerFailure(query: Query): boolean {
  return (
    query.state.status === 'error' &&
    query.getObserversCount() > 0 &&
    !isAuthError(query.state.error)
  );
}

/** While Retry refetches, the drawer shows its loading state again. */
function isDrawerFailure(query: Query): boolean {
  return (
    isBannerFailure(query) &&
    query.state.data === undefined &&
    query.state.fetchStatus === 'idle' &&
    isDrawerQuery(query)
  );
}

function never(): boolean {
  return false;
}
