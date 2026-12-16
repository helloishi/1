// L-2i B (docs/L-2i-spec.md §B): Areas AI names, its own chunk, mounted while a landmark is open and the Display row
// is on. The boroughs, stations and town centres of our own geo files (lib/namedAreas.data.json, one position each)
// that the readable answers of the current slice name get a dot and the label `{name} · named in {k} of {n} answers`
// (fractions, never percentages), with a caption at the top of the map, also when none is named. The answers are the
// drawer's (useStreetMatches → useLandmarkView, so every drawer filter, `q` included, applies), after the access
// adapter. The places AI named themselves get no dot: the API gives them no position.
import { useQuery } from '@tanstack/react-query';
import type { FeatureCollection } from 'geojson';
import type { GeoJSONSource, MapLibreMap } from 'maplibre-gl';
import { useEffect, useMemo } from 'react';
import { getStaticJson } from '../api/client';
import type { Id } from '../api/model';
import { assetPath } from '../api/placeAreas';
import { queryKeys } from '../api/queries/keys';
import { copy } from '../copy/en';
import { useStreetMatches } from '../features/streets/useStreetMatches';
import areasUrl from '../lib/namedAreas.data.json?url';
import { countNamedAreas, readAreaList, type AreaCounts } from '../lib/namedAreas';
import { SeparatedText } from '../ui/SeparatedText';
import styles from './NamedAreasLayer.module.css';

const SOURCE = 'named-areas';
const DOTS = 'named-areas-dots';
const LABELS = 'named-areas-labels';

/** The dots' and labels' look, read from the map chunk at each (re)build so Night view applies (MapScene). */
export interface AreaLook {
  ink: string;
  surface: string;
  font: string[];
  halo: Record<string, string | number>;
}

export interface NamedAreasLayerProps {
  map: MapLibreMap;
  landmarkId: Id;
  /** From the map chunk (style/tokens, style/basemap), so this chunk does not split them out of it. */
  look: () => AreaLook;
}

export function NamedAreasLayer({ map, landmarkId, look }: NamedAreasLayerProps) {
  const list = useQuery({
    queryKey: queryKeys.namedAreas,
    queryFn: async ({ signal }) =>
      readAreaList(await getStaticJson(assetPath(areasUrl), { signal })) ?? null,
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
  });
  const { readable } = useStreetMatches(landmarkId);
  const counts = useMemo<AreaCounts | undefined>(
    () =>
      readable?.kind !== 'ready' || list.data == null
        ? undefined
        : countNamedAreas(
            readable.answers.map((item) => item.masked),
            list.data,
          ),
    [readable, list.data],
  );
  const read = readable?.kind === 'ready' ? readable.answers.length : 0;
  useAreaDots(map, counts, read, look);

  const caption = (() => {
    if (list.isError || list.data === null) return copy.namedAreas.failed;
    if (counts === undefined) return copy.namedAreas.waiting;
    if (counts.areas.length === 0) return copy.namedAreas.none(read);
    return copy.namedAreas.caption(counts.naming, read);
  })();
  return (
    <p className={styles.caption} role="status">
      <SeparatedText text={`${caption} · ${copy.namedAreas.noPlaces}`} />
    </p>
  );
}

/** The dots and labels; gone on unmount, again after a rebuilt style (Night view). */
function useAreaDots(
  map: MapLibreMap,
  counts: AreaCounts | undefined,
  read: number,
  look: () => AreaLook,
): void {
  useEffect(() => {
    const data: FeatureCollection = {
      type: 'FeatureCollection',
      features: (counts?.areas ?? []).map(({ area, answers }) => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [area.lng, area.lat] },
        properties: { label: copy.namedAreas.label(area.name, answers, read) },
      })),
    };
    const apply = (): void => {
      const source = map.getSource<GeoJSONSource>(SOURCE);
      if (source !== undefined) {
        void source.setData(data);
        return;
      }
      const tokens = look();
      map.addSource(SOURCE, { type: 'geojson', data });
      map.addLayer({
        id: DOTS,
        type: 'circle',
        source: SOURCE,
        paint: {
          'circle-radius': 5,
          'circle-color': tokens.ink,
          'circle-stroke-color': tokens.surface,
          'circle-stroke-width': 2,
        },
      });
      map.addLayer({
        id: LABELS,
        type: 'symbol',
        source: SOURCE,
        layout: {
          'text-field': ['get', 'label'],
          'text-font': tokens.font,
          'text-size': 12,
          'text-anchor': 'left',
          'text-offset': [0.8, 0],
          'text-max-width': 14,
          'text-justify': 'left',
        },
        paint: { 'text-color': tokens.ink, ...tokens.halo },
      });
    };
    apply();
    map.on('style.load', apply);
    return () => {
      map.off('style.load', apply);
      if (map.getLayer(LABELS) !== undefined) map.removeLayer(LABELS);
      if (map.getLayer(DOTS) !== undefined) map.removeLayer(DOTS);
      if (map.getSource(SOURCE) !== undefined) map.removeSource(SOURCE);
    };
  }, [map, counts, read, look]);
}
