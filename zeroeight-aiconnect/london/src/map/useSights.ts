// Places to know on the map (L-2c §2.4): on the first switch-on of `sights`, loads sights.geojson (not a start file),
// adds its source and two layers under the street names, and from then on keeps their filters current: the kinds
// ticked in `sight`, minus the pictograms an AI landmark of the same name stands on. Again after every `style.load`.
// The pictograms themselves are drawn on demand (icons/runtimeIcons.ts).
import type { GeoJSONSource, MapLibreMap } from 'maplibre-gl';
import { useEffect, useMemo, useState } from 'react';
import { getStaticJson } from '../api/client';
import { isLayerOn } from '../state/layers';
import { SIGHT_KINDS, type SightKind } from '../state/sights';
import { useUrlState } from '../state/useUrlState';
import { getUrlState } from '../state/urlState';
import { addLate } from './lateLayers';
import { BASEMAP_LAYER } from './style/basemap';
import { SIGHTS_FILE } from './style/basemapSources';
import {
  SIGHT_LAYERS,
  sightLayers,
  SIGHTS_SOURCE,
  sightsFilter,
  sightsSource,
  type SightFeatures,
  type SightTier,
} from './style/sights';
import { readMapTokens } from './style/tokens';
import { sightsToHide, type SightPoint } from './sightsToHide';
import { labelledLandmarks } from './stationsToHide';
import { isRecord, pointPosition } from './pointFeature';
import { useLandmarkPlacement } from './useLandmarkPlacement';

/**
 * Places to know go right under the B-road and A-road names (L-2c §2.4), above the minor street names: at z15 over
 * Covent Garden the minor street names would otherwise push out every pictogram's name, and the spec's done-check
 * wants the four Covent Garden names shown. They stay under station names, plaques and the larger roads' names.
 */
const SIGHTS_UNDER = [BASEMAP_LAYER.roadLabelsB, BASEMAP_LAYER.roadLabelsMain] as const;

export function useSights(map: MapLibreMap): void {
  const { layers, sight } = useUrlState();
  const on = isLayerOn('sights', layers);
  const file = useSightsFile(on);
  const hiddenIds = useHiddenSights(file);

  // Source and layers once the file is in, again after a style rebuild; then the data.
  useEffect(() => {
    if (file === undefined) return;
    const add = (): void => {
      // Read on every add: a Night view switch rebuilds the style in the other theme (L-2e §4.8).
      const tokens = readMapTokens();
      const under = [...SIGHTS_UNDER];
      const kinds = getUrlState().sight;
      addLate(
        map,
        SIGHTS_SOURCE,
        sightsSource(),
        sightLayers(tokens, kinds).map((layer) => ({ layer, under })),
      );
      void map.getSource<GeoJSONSource>(SIGHTS_SOURCE)?.setData(file.features);
    };
    add();
    map.on('style.load', add);
    return () => {
      map.off('style.load', add);
    };
  }, [map, file]);

  useEffect(() => {
    if (file === undefined) return;
    const apply = (): void => {
      for (const layer of SIGHT_LAYERS) {
        if (map.getLayer(layer) !== undefined) {
          map.setFilter(layer, sightsFilter(layer, sight, hiddenIds));
        }
      }
    };
    apply();
    map.on('style.load', apply);
    return () => {
      map.off('style.load', apply);
    };
  }, [map, file, sight, hiddenIds]);
}

// ---------------------------------------------------------------- the file, once per page, after the first switch-on

interface SightsFile {
  features: SightFeatures;
  points: SightPoint[];
}

let sightsLoad: Promise<SightsFile | undefined> | undefined;

function useSightsFile(on: boolean): SightsFile | undefined {
  const [file, setFile] = useState<SightsFile>();

  useEffect(() => {
    if (!on) return;
    let cancelled = false;
    sightsLoad ??= loadSights();
    void sightsLoad.then((loaded) => {
      if (!cancelled) setFile(loaded);
    });
    return () => {
      cancelled = true;
    };
  }, [on]);

  return file;
}

/** Never rejects: a failure is said once in the console, and the layer simply stays empty. */
async function loadSights(): Promise<SightsFile | undefined> {
  try {
    return toSightsFile(await getStaticJson(SIGHTS_FILE));
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.warn(`places to know unavailable (${reason}); drawing none`);
    return undefined;
  }
}

/** Keeps the features with a numeric id, a point, a name, a known kind and a tier; anything else is left out. */
function toSightsFile(json: unknown): SightsFile {
  if (!isRecord(json) || json.type !== 'FeatureCollection' || !Array.isArray(json.features)) {
    throw new TypeError(`${SIGHTS_FILE}: not a FeatureCollection`);
  }
  const features: SightFeatures['features'] = [];
  const points: SightPoint[] = [];
  for (const feature of json.features as unknown[]) {
    const sight = toSight(feature);
    if (sight === undefined) continue;
    const { id, name, kind, tier, position } = sight;
    features.push({
      type: 'Feature',
      id,
      geometry: { type: 'Point', coordinates: [position.lng, position.lat] },
      properties: { name, kind, tier },
    });
    points.push({ id, name, position });
  }
  return { features: { type: 'FeatureCollection', features }, points };
}

function toSight(
  feature: unknown,
): (SightPoint & { kind: SightKind; tier: SightTier }) | undefined {
  if (!isRecord(feature) || !isRecord(feature.geometry) || !isRecord(feature.properties)) {
    return undefined;
  }
  const { id, geometry, properties } = feature;
  const { name, kind, tier } = properties;
  const position = pointPosition(geometry);
  if (typeof id !== 'number' || !Number.isInteger(id) || position === undefined) return undefined;
  if (typeof name !== 'string' || name === '') return undefined;
  const knownKind = SIGHT_KINDS.find((known) => known === kind);
  if (knownKind === undefined || (tier !== 'A' && tier !== 'B')) return undefined;
  return { id, name, kind: knownKind, tier, position };
}

// ---------------------------------------------------------------- the same-name rule

const NONE: readonly number[] = [];

/** As for station names: only landmarks drawn with a label count (L-2 spec §3.10, R-2). */
function useHiddenSights(file: SightsFile | undefined): readonly number[] {
  const { hood, anchor, layers } = useUrlState();
  const onMap = useLandmarkPlacement()?.onMap;
  const landmarksShown = isLayerOn('landmarks', layers);

  return useMemo(() => {
    if (file === undefined || onMap === undefined) return NONE;
    const labelled = labelledLandmarks(onMap, hood, anchor).filter(
      (landmark) => landmarksShown || landmark.id === anchor,
    );
    return labelled.length === 0 ? NONE : sightsToHide(file.points, labelled);
  }, [file, onMap, hood, anchor, landmarksShown]);
}
