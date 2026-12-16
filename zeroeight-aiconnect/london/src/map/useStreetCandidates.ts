// The base map's street names within 1 km of the open landmark (L-2e spec §4.9), read from the map's own tiles: the
// archive's `roads` source-layer (OS Open Roads names), or on the fallback map its A and B roads only. Read on every
// `idle` from z13 and kept, so names of tiles that load later join; published to the street store for the Words tab
// and the map's fading. Landmark and station names the map knows are passed along: they never count as streets.
import type { GeoJSONFeature, MapLibreMap } from 'maplibre-gl';
import { useEffect } from 'react';
import type { Landmark } from '../api/model';
import { useLandmarks } from '../api/queries';
import { setStreetNames } from '../features/streets/streetStore';
import type { LngLat } from '../lib/coordinates';
import { lineDistanceMetres } from '../lib/nearLine';
import { STREET_RADIUS_METRES } from '../lib/textSignals/streets';
import type { BasemapChoice } from './archive';

/** Below this zoom the tiles hold no street names worth reading. */
export const STREET_NAMES_MIN_ZOOM = 13;

/** `stationsSource`: the station names' source id (style/stations.ts), passed in from the map chunk. */
export function useStreetCandidates(
  map: MapLibreMap,
  landmark: Landmark | undefined,
  choice: BasemapChoice,
  stationsSource: string,
): void {
  const landmarks = useLandmarks().data;
  const position = landmark?.position ?? undefined;
  const landmarkId = landmark?.id;

  useEffect(() => {
    if (landmarkId === undefined || position === undefined) return;
    const names = new Set<string>();
    const stations = new Set<string>();
    const titles = (landmarks ?? []).flatMap((l) => (l.title === null ? [] : [l.title]));
    let published = -1;

    const read = (): void => {
      if (map.getZoom() < STREET_NAMES_MIN_ZOOM) return;
      for (const feature of roadFeatures(map, choice)) {
        const name = feature.properties.name as unknown;
        if (typeof name !== 'string' || name === '' || names.has(name)) continue;
        if (isNear(feature, position)) names.add(name);
      }
      if (map.getSource(stationsSource) !== undefined) {
        for (const feature of map.querySourceFeatures(stationsSource)) {
          const name = feature.properties.name as unknown;
          if (typeof name === 'string') stations.add(name);
        }
      }
      if (names.size === published) return;
      published = names.size;
      setStreetNames(landmarkId, {
        kind: 'ready',
        names: [...names],
        notStreets: [...titles, ...stations],
        simple: choice.kind === 'simple',
      });
    };

    read();
    map.on('idle', read);
    return () => {
      map.off('idle', read);
    };
  }, [map, choice, landmarkId, position, landmarks, stationsSource]);
}

function roadFeatures(map: MapLibreMap, choice: BasemapChoice): GeoJSONFeature[] {
  if (choice.kind === 'tiled') return map.querySourceFeatures('base', { sourceLayer: 'roads' });
  return ['roads-main', 'roads-b'].flatMap((source) =>
    map.getSource(source) === undefined ? [] : map.querySourceFeatures(source),
  );
}

function isNear(feature: GeoJSONFeature, position: LngLat): boolean {
  const { geometry } = feature;
  if (geometry.type === 'LineString') {
    return lineDistanceMetres(position, [geometry.coordinates]) <= STREET_RADIUS_METRES;
  }
  if (geometry.type === 'MultiLineString') {
    return lineDistanceMetres(position, geometry.coordinates) <= STREET_RADIUS_METRES;
  }
  return false;
}
