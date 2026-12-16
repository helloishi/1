// geo/europe.json through the query cache (L-2h spec §10): fetched once, the first time the Europe view or the
// `Outside the map` list (opened) needs it, memory only; our own static file, kept over a session end (keys.ts). A
// failed load writes one console.warn and gives no Europe points, never the error banner: the view is context.
import { useQuery, type QueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { getStaticJson } from '../../api/client';
import { queryKeys } from '../../api/queries/keys';
import { useLandmarkPlacement } from '../../map/useLandmarkPlacement';
import { EUROPE_PATH } from './europeCountries';
import {
  canvasCountryAt,
  europePoints,
  readEuropeMap,
  type EuropeMap,
  type EuropePoint,
} from './europePoints';

export interface EuropeData {
  /** undefined while loading; null when the file failed or has another shape. */
  map: EuropeMap | null | undefined;
  /** The points of ours drawn on it; [] until the map is in. */
  points: EuropePoint[];
}

/** The one query of the file, for the hook and the prefetch. */
const EUROPE_QUERY = {
  queryKey: queryKeys.europe,
  queryFn: loadEuropeMap,
  staleTime: Infinity,
  gcTime: Infinity,
  retry: false,
} as const;

export function useEuropeData(wanted: boolean): EuropeData {
  const { data } = useQuery({ ...EUROPE_QUERY, enabled: wanted });
  const outside = useLandmarkPlacement()?.outside;
  const points = useMemo(
    () =>
      data == null || outside === undefined
        ? []
        : europePoints(outside, data, canvasCountryAt(data.countries)),
    [data, outside],
  );
  return { map: data, points };
}

/**
 * L-2i C: the background prefetch a few seconds after the first London map is idle (map/useEuropePrefetch): the same
 * query, so a later switch to Europe finds the file in memory.
 */
export function prefetchEuropeMap(client: QueryClient): void {
  client.query(EUROPE_QUERY).catch(() => undefined);
}

/** Never rejects, so the query never shows the banner. */
async function loadEuropeMap({ signal }: { signal: AbortSignal }): Promise<EuropeMap | null> {
  try {
    const map = readEuropeMap(await getStaticJson(EUROPE_PATH, { signal }));
    if (map === undefined) throw new Error('unexpected shape');
    return map;
  } catch (error) {
    if (signal.aborted) throw error;
    const reason = error instanceof Error ? error.message : String(error);
    console.warn(`europe map unavailable (${reason}); no Europe view`);
    return null;
  }
}
