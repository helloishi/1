// Town centres on the map (L-2d §3.5–§3.7): on the first switch-on of `centres`, loads town-centres.geojson (never at
// the start), adds its source and four layers (the fill over the buildings, the outlines under the labels), again
// after every `style.load`; then keeps the map in step with the card and the pointer: the selected outline and
// feature-state `selected` for the open card, feature-state `hover` for the centre the mouse or keyboard points at.
// Switching the row off closes the card.
import type { GeoJSONSource, MapLibreMap } from 'maplibre-gl';
import { useEffect } from 'react';
import {
  closeTownCentre,
  getOpenTownCentre,
  unpointTownCentre,
  useOpenTownCentre,
  usePointedTownCentre,
} from '../features/townCentre/townCentreStore';
import { isLayerOn } from '../state/layers';
import { useUrlState } from '../state/useUrlState';
import { addLate } from './lateLayers';
import { BASEMAP_LAYER } from './style/basemap';
import { TOWN_CENTRE_LAYER } from './style/townCentreLayers';
import {
  selectedFilter,
  townCentreDots,
  townCentreFill,
  townCentreLine,
  townCentreSelected,
  TOWN_CENTRES_SOURCE,
  townCentresSource,
} from './style/townCentres';
import { readMapTokens } from './style/tokens';
import { loadTownCentres, useTownCentresFile } from './townCentresFile';

/** The fill sits right above the buildings: under the first street layer the map has (tiled, then simple). */
const FILL_UNDER = [
  BASEMAP_LAYER.streetsShared,
  BASEMAP_LAYER.roadsSmall,
  BASEMAP_LAYER.roadsMinor,
  BASEMAP_LAYER.roadsMain,
] as const;
/** The outlines sit right under the first label layer: the area names, else the borough names. */
const LINES_UNDER = [BASEMAP_LAYER.areaLabels, BASEMAP_LAYER.boroughLabels] as const;

export function useTownCentres(map: MapLibreMap): void {
  const on = isLayerOn('centres', useUrlState().layers);
  const file = useTownCentresFile();
  const open = useOpenTownCentre();
  const pointed = usePointedTownCentre();

  useEffect(() => {
    if (on) {
      loadTownCentres();
    } else {
      closeTownCentre();
      unpointTownCentre('hover');
      unpointTownCentre('focus');
    }
  }, [on]);

  // Source and layers once the file is in, again after a style rebuild; then the data.
  useEffect(() => {
    if (file === undefined) return;
    const add = (): void => {
      // Read on every add: a Night view switch rebuilds the style in the other theme (L-2e §4.8).
      const tokens = readMapTokens();
      addLate(map, TOWN_CENTRES_SOURCE, townCentresSource(), [
        { layer: townCentreFill(tokens), under: FILL_UNDER },
        { layer: townCentreLine(tokens), under: LINES_UNDER },
        { layer: townCentreDots(tokens), under: LINES_UNDER },
        { layer: townCentreSelected(tokens, getOpenTownCentre()?.id), under: LINES_UNDER },
      ]);
      void map.getSource<GeoJSONSource>(TOWN_CENTRES_SOURCE)?.setData(file.features);
    };
    add();
    map.on('style.load', add);
    return () => {
      map.off('style.load', add);
    };
  }, [map, file]);

  useFeatureState(map, file !== undefined, 'selected', open?.id);
  useFeatureState(map, file !== undefined, 'hover', pointed?.id);

  const openId = open?.id;
  useEffect(() => {
    if (file === undefined || map.getLayer(TOWN_CENTRE_LAYER.selected) === undefined) return;
    map.setFilter(TOWN_CENTRE_LAYER.selected, selectedFilter(openId));
  }, [map, file, openId]);
}

/** One feature-state flag on one centre at a time: set on `id`, cleared from the previous one. */
function useFeatureState(
  map: MapLibreMap,
  ready: boolean,
  key: 'selected' | 'hover',
  id: number | undefined,
): void {
  useEffect(() => {
    if (!ready || id === undefined || map.getSource(TOWN_CENTRES_SOURCE) === undefined) return;
    const target = { source: TOWN_CENTRES_SOURCE, id };
    map.setFeatureState(target, { [key]: true });
    return () => {
      if (map.getSource(TOWN_CENTRES_SOURCE) !== undefined) {
        map.setFeatureState(target, { [key]: false });
      }
    };
  }, [map, ready, key, id]);
}
