// Every model id this session's /responses answers carry, counted and failed rows alike (L-2 spec §2.4): with /llms,
// what a model chip chooses over and what the `llm` check accepts (F6; c:442, an id /llms lacks). A plain read of
// the query cache at call time: no hook and no subscription, since the cache only ever adds ids.
import type { QueryClient } from '@tanstack/react-query';
import type { Id, QuestionResponses } from '../model';
import { queryKeys } from './keys';

/** Entries are dropped 30 minutes after their last use (gcTime, api/queryClient.ts): an accepted limit (§2.4). */
export function seenModelIds(client: QueryClient): Set<Id> {
  const ids = new Set<Id>();
  for (const [, data] of client.getQueriesData<QuestionResponses>({
    queryKey: queryKeys.allResponses,
  })) {
    for (const row of [...(data?.answers ?? []), ...(data?.failed ?? [])]) ids.add(row.modelId);
  }
  return ids;
}
