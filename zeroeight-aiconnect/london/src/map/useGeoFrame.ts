// The basemap frame from public/geo/manifest.json (spec §6.2), loaded through the query cache like the API data, so
// a failure shows `Couldn't load · Retry` and Retry loads it again (spec §3). Fetched once; a session end keeps it
// (api/queries/keys.ts), so the map is never rebuilt. Loaded signed out too: the basemap always shows.
import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../api/queries';
import { loadGeoFrame, type GeoFrame } from './frame';

/** undefined while it loads or after it failed. */
export function useGeoFrame(): GeoFrame | undefined {
  const { data } = useQuery({
    queryKey: queryKeys.geoFrame,
    queryFn: ({ signal }) => loadGeoFrame({ signal }),
    staleTime: Infinity,
    gcTime: Infinity,
  });
  return data;
}
