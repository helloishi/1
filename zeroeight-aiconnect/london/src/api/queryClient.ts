// The TanStack Query client: memory only, no persister (t:916). Defaults from spec §5.6: data stays fresh for
// 5 minutes and in memory for 30, no refetch on focus or reconnect, one retry for network failures and 5xx only.

import { QueryClient } from '@tanstack/react-query';
import { isRetryable } from './errors';

const MINUTE = 60 * 1000;

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 5 * MINUTE,
        gcTime: 30 * MINUTE,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
        // failureCount is 0 on the first failure: one retry, never for auth or 4xx.
        retry: (failureCount, error) => failureCount < 1 && isRetryable(error),
      },
    },
  });
}
