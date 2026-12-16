// Adding a source and its layers to the map after the start (L-2c §5.3: nothing new loads before z11). MapLibre
// fetches a GeoJSON source as soon as it is added, whatever its layers' minzoom, so the late files are added only
// when first needed. Shared by the area names, the fallback map's Thames Path and Places to know.

import type { LayerSpecification, SourceSpecification } from '@maplibre/maplibre-gl-style-spec';
import type { MapLibreMap } from 'maplibre-gl';
import { getUrlState } from '../state/urlState';
import { withVisibility } from './style/layerGroups';

/** A layer and the ids it goes right under: the first of them the map has; on top when it has none. */
export interface LateLayer {
  layer: LayerSpecification;
  under: readonly string[];
}

/**
 * Adds the source and each missing layer, each with its Display visibility, so a hidden layer never shows a frame
 * (L-2 spec §2.8). Safe to call again: what is there already is skipped.
 */
export function addLate(
  map: MapLibreMap,
  sourceId: string,
  source: SourceSpecification,
  layers: readonly LateLayer[],
): void {
  if (map.getSource(sourceId) === undefined) map.addSource(sourceId, source);
  const layersOn = getUrlState().layers;
  for (const { layer, under } of layers) {
    if (map.getLayer(layer.id) !== undefined) continue;
    const before = under.find((id) => map.getLayer(id) !== undefined);
    map.addLayer(withVisibility(layer, layersOn), before);
  }
}
