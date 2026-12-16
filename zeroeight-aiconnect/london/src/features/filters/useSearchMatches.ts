// The search matches for a query, from the landmarks and neighbourhoods already loaded for the map and the chips
// (no request of its own). `ready` says whether an empty result really means "nothing matches". Spec §2.2 item 3.
import { useMemo } from 'react';
import { useDistricts, useLandmarks } from '../../api/queries';
import { buildSearchIndex, searchIndex, type SearchResult } from './searchMatch';

export interface SearchMatches {
  results: SearchResult[];
  /** /points has loaded, so no results is a real answer, not a list still on its way or a failed one. */
  ready: boolean;
}

export function useSearchMatches(query: string): SearchMatches {
  const landmarks = useLandmarks();
  const districts = useDistricts();

  const index = useMemo(
    () => buildSearchIndex(landmarks.data ?? [], districts.data ?? []),
    [landmarks.data, districts.data],
  );
  const results = useMemo(() => searchIndex(index, query), [index, query]);

  return { results, ready: landmarks.status === 'success' };
}
