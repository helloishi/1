// Puts the landmark layers and the walking rings on the map (style/landmarks.ts, style/rings.ts) and keeps them current
// with imperative calls only (t:1559): setData for the landmarks and `hood` (plaques and `Not asked yet` apart once
// /questions settles: L-2 §2.10, R-5) and for the rings (§2.9); filters and opacities for a selection, `hood` aside.
import type { LayerSpecification } from '@maplibre/maplibre-gl-style-spec';
import { useQueryClient } from '@tanstack/react-query';
import type { FeatureCollection } from 'geojson';
import type { GeoJSONSource, MapLibreMap } from 'maplibre-gl';
import { useEffect, useMemo, useState } from 'react';
import { queryKeys, useQuestions } from '../api/queries';
import { useUrlState } from '../state/useUrlState';
import { getUrlState } from '../state/urlState';
import type { PlacedLandmark } from './frame';
import { loadIcons, registerIcons, type IconImage } from './icons/registerIcons';
import { withVisibility } from './style/layerGroups';
import {
  DIMMED_OPACITY,
  DIMMED_PAINT,
  FIRST_LANDMARK_LAYER,
  LANDMARK_SOURCE,
  landmarkFeatures,
  landmarkLayers,
  landmarkSourceData,
  landmarkSources,
  NOT_ASKED_LAYERS,
  NOT_ASKED_SOURCE,
  notAskedFilter,
  SELECTED_SOURCE,
  UNCLUSTERED_LAYERS,
  unclusteredFilter,
} from './style/landmarks';
import { NO_RINGS, ringFeatures, ringLayers, RINGS_SOURCE, ringsSource } from './style/rings';
import { getMapTheme, readMapTokens, type MapTheme, type MapTokens } from './style/tokens';
import { useLandmarkPlacement } from './useLandmarkPlacement';

/**
 * How long after /points the landmarks wait for /questions (Revision 3 R-5). Past it they are drawn as neutral
 * plaques, and a late /questions then turns the not-asked ones into dots and rings.
 */
const QUESTIONS_WAIT_MS = 1500;

export function useLandmarkLayers(map: MapLibreMap): void {
  const { hood, anchor, ring } = useUrlState();
  const onMap = useLandmarkPlacement()?.onMap;
  const generation = useLandmarkStyle(map);
  const mayDraw = useMayDraw(onMap !== undefined);

  const sourceData = useMemo(() => {
    const drawn = mayDraw
      ? (onMap ?? []).filter((landmark) => hood === undefined || landmark.districtId === hood)
      : [];
    return landmarkSourceData(drawn);
  }, [onMap, hood, mayDraw]);
  const selected = useMemo(
    () => onMap?.find((landmark) => landmark.id === anchor),
    [onMap, anchor],
  );
  // By the numbers, not the object: a late /questions makes new landmark objects at the same positions.
  const lng = selected?.position.lng;
  const lat = selected?.position.lat;
  const rings = useMemo(
    () => (lng === undefined || lat === undefined ? NO_RINGS : ringFeatures({ lng, lat }, ring)),
    [lng, lat, ring],
  );

  // Each data effect also runs on a new style generation: a rebuilt style starts with empty sources (L-2 spec §2.9).
  useEffect(() => {
    if (generation > 0) setSourceData(map, LANDMARK_SOURCE, sourceData.plaques);
  }, [map, generation, sourceData.plaques]);

  useEffect(() => {
    if (generation > 0) setSourceData(map, NOT_ASKED_SOURCE, sourceData.notAsked);
  }, [map, generation, sourceData.notAsked]);

  useEffect(() => {
    if (generation > 0) showSelection(map, selected);
  }, [map, generation, selected]);

  // Here, not in a hook of its own: a setData before `addAll` has added the source does nothing, and only the style
  // generation runs it again, so a page opened with `anchor` gets its rings at once (L-2 spec §2.9).
  useEffect(() => {
    if (generation > 0) setSourceData(map, RINGS_SOURCE, rings);
  }, [map, generation, rings]);
}

/**
 * Adds the icons, sources and layers once the icons are decoded, and again on every `style.load` (a style rebuilt
 * after a lost WebGL context, or for Night view, L-2e §4.8, in the theme's colours); each step skips what is there
 * already. Returns the style generation: 0 until the
 * layers are first added, then one more on every re-add, so the data effects run again and refill the sources.
 */
function useLandmarkStyle(map: MapLibreMap): number {
  const [added, setAdded] = useState<{ map: MapLibreMap; generation: number }>();

  useEffect(() => {
    // The icons of each theme, decoded once (L-2e §4.8: a Night view switch rebuilds the style in the other theme).
    const icons = new Map<MapTheme, IconImage[]>();
    let cancelled = false;
    const addAll = (): void => {
      const theme = getMapTheme();
      const decoded = icons.get(theme);
      if (decoded === undefined) {
        void loadIcons(readMapTokens(theme), map.getPixelRatio()).then((loaded) => {
          if (cancelled) return;
          icons.set(theme, loaded);
          if (getMapTheme() === theme) addAll();
        });
        return;
      }
      registerIcons(map, decoded);
      addLandmarkLayers(map, readMapTokens(theme));
      setAdded((last) => ({ map, generation: (last?.map === map ? last.generation : 0) + 1 }));
    };
    addAll();
    map.on('style.load', addAll);
    return () => {
      cancelled = true;
      map.off('style.load', addAll);
    };
  }, [map]);

  return added?.map === map ? added.generation : 0;
}

/**
 * Whether the placed landmarks may be drawn (Revision 3 R-5): once /questions has settled, so each landmark appears in
 * its own look at once and no group count drops a moment later; or QUESTIONS_WAIT_MS after /points arrived, whichever
 * comes first. A failed /questions settles too: every landmark then a neutral plaque.
 */
function useMayDraw(landmarksPlaced: boolean): boolean {
  const client = useQueryClient();
  const questionsSettled = useQuestions(true).status !== 'pending';
  const [waited, setWaited] = useState(false);

  useEffect(() => {
    if (!landmarksPlaced || questionsSettled || waited) return;
    // Counted from /points' arrival, which may come before the map is ready: then the rest of the wait, or none.
    const pointsArrived = client.getQueryState(queryKeys.points)?.dataUpdatedAt ?? Date.now();
    const remainingMs = pointsArrived + QUESTIONS_WAIT_MS - Date.now();
    const timer = setTimeout(() => {
      setWaited(true);
    }, remainingMs);
    return () => {
      clearTimeout(timer);
    };
  }, [client, landmarksPlaced, questionsSettled, waited]);

  return landmarksPlaced && (questionsSettled || waited);
}

/**
 * On top of the basemap, the walking rings first, then the landmarks, so landmarks win every label collision (t:1561;
 * L-2 spec §2.9). Each layer carries its Display visibility as it is added, so a hidden one never shows (§2.8).
 */
function addLandmarkLayers(map: MapLibreMap, tokens: MapTokens): void {
  const sources = { [RINGS_SOURCE]: ringsSource(), ...landmarkSources() };
  for (const [id, source] of Object.entries(sources)) {
    if (map.getSource(id) === undefined) map.addSource(id, source);
  }
  const layersOn = getUrlState().layers;
  // Right under the first landmark layer if that is there already; else on top, and the landmark layers go above.
  const ringsBefore =
    map.getLayer(FIRST_LANDMARK_LAYER) === undefined ? undefined : FIRST_LANDMARK_LAYER;
  for (const layer of ringLayers(tokens)) {
    addMissingLayer(map, withVisibility(layer, layersOn), ringsBefore);
  }
  for (const layer of landmarkLayers(tokens)) {
    addMissingLayer(map, withVisibility(layer, layersOn));
  }
}

function addMissingLayer(map: MapLibreMap, layer: LayerSpecification, beforeId?: string): void {
  if (map.getLayer(layer.id) === undefined) map.addLayer(layer, beforeId);
}

/**
 * The selected landmark on its own source, hidden in the plaques and the not-asked layers, every other plaque, dot
 * and ring at 55% (t:1753; L-2 spec §2.10). Drawn at once, without waiting for /questions: the selected look is one.
 */
function showSelection(map: MapLibreMap, selected: PlacedLandmark | undefined): void {
  setSourceData(map, SELECTED_SOURCE, landmarkFeatures(selected === undefined ? [] : [selected]));
  for (const layer of UNCLUSTERED_LAYERS) map.setFilter(layer, unclusteredFilter(selected?.id));
  for (const layer of NOT_ASKED_LAYERS) map.setFilter(layer, notAskedFilter(selected?.id));
  const opacity = selected === undefined ? 1 : DIMMED_OPACITY;
  for (const [layer, property] of DIMMED_PAINT) map.setPaintProperty(layer, property, opacity);
}

function setSourceData(map: MapLibreMap, sourceId: string, data: FeatureCollection): void {
  void map.getSource<GeoJSONSource>(sourceId)?.setData(data);
}
