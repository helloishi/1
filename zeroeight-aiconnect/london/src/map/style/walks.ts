// Walks (L-2c §2.3, Q-6 night default: on by default, signed out too): where you can walk, not how many people do.
//   - the Thames Path National Trail (Natural England): a soft dashed --walk line from z12, its name along the line
//     from z13. The build's river check found 77 % of its riverside points within 30 m of the OS river edge (90 % was
//     the bar), so it is drawn only to z14 (spec §2.3 build checks; scripts/geo/config.mjs `WALKS`);
//   - streets OS Open Roads marks as `Shared Use Carriageway`: a soft --walk casing under the street line from z14,
//     tiled map only (the fallback map has the path alone, O-52).
// Never "main", "busiest", "popular" or "footfall".

import type { LayerSpecification } from '@maplibre/maplibre-gl-style-spec';
import { BASEMAP_LAYER, FONT_REGULAR, labelPaint, sourceKeys, type FeaturesFrom } from './basemap';
import type { MapTokens } from './tokens';

export { SHARED_STREET } from './basemap';

/** The path from z12 (the archive's `walks` minzoom), its name from z13, both gone from z15 (the river check). */
export const WALKS_MIN_ZOOM = 12;
const WALKS_LABEL_MIN_ZOOM = 13;
export const WALKS_END_ZOOM = 15;
const PATH_PX = 1.5;
/** A little under full strength: along the embankments it runs beside the double shoreline (judged on screenshots). */
const PATH_OPACITY = 0.65;
/** In line widths (L-2c §2.3). */
const PATH_DASH = [4, 3];
/** One name every 400 px along the path. */
const PATH_LABEL_SPACING_PX = 400;
const PATH_LABEL_PX = 11;

/**
 * Shared-use streets from z14: a 4 px casing at 25 % under the 0.5 px street line. The line itself is drawn from z14
 * for these links whatever their kind (basemap.roadsSmall) and named with the minor streets (basemapTiled.ts), so the
 * casing never floats without a street. The casing's weight is spec §2.3's; changing it is the owner's call.
 */
const SHARED_MIN_ZOOM = 14;
const SHARED_CASING_PX = 4;
const SHARED_CASING_OPACITY = 0.25;

/** The Thames Path line, from the archive's `walks` source-layer or the fallback's walks.geojson. */
export function walksLine(from: FeaturesFrom, tokens: MapTokens): LayerSpecification {
  return {
    id: BASEMAP_LAYER.walksLine,
    type: 'line',
    ...sourceKeys(from),
    minzoom: WALKS_MIN_ZOOM,
    maxzoom: WALKS_END_ZOOM,
    layout: { 'line-join': 'round', 'line-cap': 'butt' },
    paint: {
      'line-color': tokens.walk,
      'line-width': PATH_PX,
      'line-opacity': PATH_OPACITY,
      'line-dasharray': PATH_DASH,
    },
  };
}

/** `Thames Path` along the line from z13. */
export function walksLabels(from: FeaturesFrom, tokens: MapTokens): LayerSpecification {
  return {
    id: BASEMAP_LAYER.walksLabels,
    type: 'symbol',
    ...sourceKeys(from),
    minzoom: WALKS_LABEL_MIN_ZOOM,
    maxzoom: WALKS_END_ZOOM,
    layout: {
      'symbol-placement': 'line',
      'symbol-spacing': PATH_LABEL_SPACING_PX,
      'text-field': ['get', 'name'],
      'text-font': FONT_REGULAR,
      'text-size': PATH_LABEL_PX,
      'text-optional': true,
    },
    paint: labelPaint(tokens.ink3, tokens),
  };
}

/** The warm casing under shared-use streets; `from` is the archive's roads narrowed to `shared`. Tiled only. */
export function streetsShared(from: FeaturesFrom, tokens: MapTokens): LayerSpecification {
  return {
    id: BASEMAP_LAYER.streetsShared,
    type: 'line',
    ...sourceKeys(from),
    minzoom: SHARED_MIN_ZOOM,
    layout: { 'line-join': 'round', 'line-cap': 'round' },
    paint: {
      'line-color': tokens.walk,
      'line-width': SHARED_CASING_PX,
      'line-opacity': SHARED_CASING_OPACITY,
    },
  };
}
