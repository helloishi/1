// The late basemap files (L-2c §2.1, §2.3, §5.3), each added on the first moment it is needed and again after every
// `style.load` (a style rebuilt after a lost WebGL context starts without them):
//   - tiled map: OS area names, on the first zoom ≥ 12;
//   - simple map: the Thames Path (walks.geojson), on the first zoom ≥ 12 while Walks is on (L-2c §2.3).
import type { MapLibreMap } from 'maplibre-gl';
import { useEffect, useMemo } from 'react';
import { isLayerOn } from '../state/layers';
import { useUrlState } from '../state/useUrlState';
import type { BasemapChoice } from './archive';
import { addLate, type LateLayer } from './lateLayers';
import {
  areaLabelsLayer,
  AREA_LABELS_MIN_ZOOM,
  AREA_LABELS_SOURCE,
  areaLabelsSource,
} from './style/areaLabels';
import { BASEMAP_LAYER, geojsonSource } from './style/basemap';
import { readMapTokens } from './style/tokens';
import { walksLabels, walksLine, WALKS_MIN_ZOOM } from './style/walks';
import { useBoroughNames } from './useBoroughNames';
import { useMapZoom } from './useMapZoom';

const WALKS_SOURCE = 'walks';

export function useLateLayers(map: MapLibreMap, choice: BasemapChoice): void {
  const walksOn = isLayerOn('walks', useUrlState().layers);
  const tiled = choice.kind === 'tiled';
  // The area names wait for the borough names (a 5 KB file the map has already fetched), see style/areaLabels.ts;
  // read only once the map is first at z12, so the start view fetches nothing new (L-2c §5.3).
  const zoomedIn = useMapZoom(map) >= AREA_LABELS_MIN_ZOOM;
  const boroughs = useBoroughNames(tiled && zoomedIn);
  const boroughNames = useMemo(() => boroughs?.map((borough) => borough.name), [boroughs]);

  useEffect(() => {
    // MapScene mounts after the first `style.load`; while a lost context rebuilds the style, nothing may be added.
    let styleReady = true;
    const addIfNeeded = (): void => {
      if (!styleReady) return;
      const zoom = map.getZoom();
      // Read on every add: a Night view switch rebuilds the style in the other theme (L-2e §4.8).
      const tokens = readMapTokens();
      if (tiled && boroughNames !== undefined && zoom >= AREA_LABELS_MIN_ZOOM) {
        // Under every other label, so area names give way to all of them (L-2c §2.1).
        const layers: LateLayer[] = [
          { layer: areaLabelsLayer(tokens, boroughNames), under: [BASEMAP_LAYER.boroughLabels] },
        ];
        addLate(map, AREA_LABELS_SOURCE, areaLabelsSource(), layers);
      }
      if (!tiled && walksOn && zoom >= WALKS_MIN_ZOOM) {
        const from = { source: WALKS_SOURCE };
        const layers: LateLayer[] = [
          { layer: walksLine(from, tokens), under: [BASEMAP_LAYER.boroughLabels] },
          {
            layer: walksLabels(from, tokens),
            under: [BASEMAP_LAYER.roadLabelsB, BASEMAP_LAYER.roadLabelsMain],
          },
        ];
        addLate(map, WALKS_SOURCE, geojsonSource('walks'), layers);
      }
    };
    const onStyleLoad = (): void => {
      styleReady = true;
      addIfNeeded();
    };
    const onContextLost = (): void => {
      styleReady = false;
    };
    addIfNeeded();
    map.on('zoomend', addIfNeeded);
    map.on('style.load', onStyleLoad);
    map.on('webglcontextlost', onContextLost);
    return () => {
      map.off('zoomend', addIfNeeded);
      map.off('style.load', onStyleLoad);
      map.off('webglcontextlost', onContextLost);
    };
  }, [map, tiled, walksOn, boroughNames]);
}
