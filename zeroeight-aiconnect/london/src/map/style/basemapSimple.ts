// The simple basemap: the L-1 style from the GeoJSON files (spec §6.3), and the map whenever the archive cannot be
// opened (L-2 spec §3.7, O-52). No buildings, extra streets, station or water names. `roads-b` joins on the first
// zoom ≥ 12 (spec §6.2), its labels now under the A-road labels (Revision 3 R-7). L-2c (O-52 kept): the clearer
// boroughs and the new ring look; the Thames Path joins while Walks is on at z12+ and Places to know on its first
// switch-on (useLateLayers, useSights); no area names, station marks, bridge decks or shared-use streets. Pure data.

import type {
  GeoJSONSourceSpecification,
  LayerSpecification,
  StyleSpecification,
} from '@maplibre/maplibre-gl-style-spec';
import { FADE_MS } from '../../config';
import type { LngLatBox } from '../../lib/coordinates';
import {
  backgroundLayer,
  BASEMAP_LAYER,
  boroughLabels,
  boroughsHalo,
  boroughsLine,
  geojsonSource,
  parkLabels,
  parksFill,
  railLine,
  roadsB,
  roadsMain,
  streetLabels,
  waterFill,
  waterShoreline,
} from './basemap';
import { GLYPHS_URL, type BasemapSourceId } from './basemapSources';
import { boroughSelectedFill, boroughSelectedLine } from './boroughSelected';
import { EDGE_FADE, edgeFadeLayer, edgeFadeSource } from './edgeFade';
import type { MapTokens } from './tokens';

/** The deferred source: B-roads, added on the first zoom at or above ROADS_B_MIN_ZOOM (spec §6.2). */
export const ROADS_B: BasemapSourceId = 'roads-b';

/**
 * The layers the deferred roads-b line and labels are added right under: the line under rail (spec §6.3); the labels
 * under the A-road labels, so A-roads win label collisions as in the tiled style (Revision 3 R-7; L-1 put them
 * under the soft edge, that is above the A-road labels).
 */
export const ROADS_B_BEFORE = {
  line: BASEMAP_LAYER.rail,
  labels: BASEMAP_LAYER.roadLabelsMain,
} as const;

/** Every source of the initial style: all but roads-b, which is added late (spec §6.2). */
const INITIAL_SOURCES: readonly BasemapSourceId[] = [
  'boroughs',
  'borough-labels',
  'parks',
  'water',
  'park-labels',
  'roads-main',
  'rail',
];

/** `frame` is manifest.maxBounds: where the geo files stop and the soft edge sits (style/edgeFade.ts). */
export function basemapSimpleStyle(tokens: MapTokens, frame: LngLatBox): StyleSpecification {
  return {
    version: 8,
    glyphs: GLYPHS_URL,
    transition: { duration: FADE_MS, delay: 0 }, // t:353
    sources: {
      ...Object.fromEntries(INITIAL_SOURCES.map((id) => [id, geojsonSource(id)])),
      [EDGE_FADE]: edgeFadeSource(frame),
    },
    layers: [
      backgroundLayer(tokens),
      boroughsHalo({ source: 'boroughs' }, tokens),
      boroughsLine({ source: 'boroughs' }, tokens),
      parksFill({ source: 'parks' }, tokens),
      waterFill({ source: 'water' }, tokens),
      ...waterShoreline({ source: 'water' }, tokens),
      boroughSelectedFill({ source: 'boroughs' }, tokens),
      roadsMain({ source: 'roads-main' }, tokens),
      railLine({ source: 'rail' }, tokens),
      boroughSelectedLine({ source: 'boroughs' }, tokens),
      // The Thames Path (late, useLateLayers) goes right here.
      boroughLabels(tokens),
      parkLabels(tokens),
      streetLabels(BASEMAP_LAYER.roadLabelsMain, { source: 'roads-main' }, tokens),
      edgeFadeLayer(tokens),
    ],
  };
}

export function roadsBSource(): GeoJSONSourceSpecification {
  return geojsonSource(ROADS_B);
}

export function roadsBLine(tokens: MapTokens): LayerSpecification {
  return roadsB({ source: ROADS_B }, tokens);
}

export function roadsBLabels(tokens: MapTokens): LayerSpecification {
  return streetLabels(BASEMAP_LAYER.roadLabelsB, { source: ROADS_B }, tokens);
}
