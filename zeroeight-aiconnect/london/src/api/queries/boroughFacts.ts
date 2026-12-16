// geo/borough-facts.json through the query cache (L-2c §3): fetched on the first district choice, once per page,
// memory only. Our own static file, not the API: no token, kept over a session end (keys.ts). A failed load writes one
// console.warn and gives no facts, never the error banner: the lines are context, the map is whole without them.
import { useQuery } from '@tanstack/react-query';
import { readBoroughFacts, type BoroughFacts } from '../../lib/boroughFactsFile';
import { BOROUGH_FACTS_FILE } from '../../map/style/basemapSources';
import { getStaticJson } from '../client';
import { queryKeys } from './keys';

/** undefined until `wanted` and loaded; [] for good when the file failed. */
export function useBoroughFacts(wanted: boolean): readonly BoroughFacts[] | undefined {
  const { data } = useQuery({
    queryKey: queryKeys.boroughFacts,
    queryFn: loadBoroughFacts,
    enabled: wanted,
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
  });
  return data;
}

/** Never rejects, so the query never shows the banner. */
async function loadBoroughFacts({ signal }: { signal: AbortSignal }): Promise<BoroughFacts[]> {
  try {
    return readBoroughFacts(await getStaticJson(BOROUGH_FACTS_FILE, { signal }));
  } catch (error) {
    if (signal.aborted) throw error;
    const reason = error instanceof Error ? error.message : String(error);
    console.warn(`borough facts unavailable (${reason}); no neighbourhood lines`);
    return [];
  }
}
