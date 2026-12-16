// Bridge decks over the tidal Thames (L-2c §2.4, always drawn with Streets, tiled map only): where an OS road or rail
// link crosses the river, the build writes the deck into the archive's `bridges` source-layer (z13–15). The map draws
// it as a strip of --bg edged by a 1 px --base-line casing either side, so a bridge reads as a bridge over the water;
// the road or rail line itself is drawn on top by its own layer. Footbridges without an OS link (Millennium) have no
// deck. PROPOSED (needs owner): the widths.

import type { ExpressionSpecification, LayerSpecification } from '@maplibre/maplibre-gl-style-spec';
import { BASEMAP_LAYER, sourceKeys, type FeaturesFrom } from './basemap';
import type { MapTokens } from './tokens';

/** The archive starts the decks at z13 (scripts/geo/config.mjs `TILES.layers.bridges`). */
const BRIDGES_MIN_ZOOM = 13;
const CASING_PX = 1;
/** The deck's width between its two casing lines: 3 px at z13, 6 px at z15, 10 px at z17. */
const DECK_GAP: ExpressionSpecification = [
  'interpolate',
  ['linear'],
  ['zoom'],
  13,
  3,
  15,
  6,
  17,
  10,
];
/** The --bg strip under the casing: the gap and both casing lines. */
const DECK_WIDTH: ExpressionSpecification = [
  'interpolate',
  ['linear'],
  ['zoom'],
  13,
  5,
  15,
  8,
  17,
  12,
];

/** Bottom to top: the deck strip, then its casing. */
export function bridgeLayers(from: FeaturesFrom, tokens: MapTokens): LayerSpecification[] {
  return [
    {
      id: BASEMAP_LAYER.bridgeDeck,
      type: 'line',
      ...sourceKeys(from),
      minzoom: BRIDGES_MIN_ZOOM,
      layout: { 'line-cap': 'butt', 'line-join': 'round' },
      paint: { 'line-color': tokens.bg, 'line-width': DECK_WIDTH },
    },
    {
      id: BASEMAP_LAYER.bridgeCasing,
      type: 'line',
      ...sourceKeys(from),
      minzoom: BRIDGES_MIN_ZOOM,
      layout: { 'line-cap': 'butt', 'line-join': 'round' },
      paint: { 'line-color': tokens.baseLine, 'line-width': CASING_PX, 'line-gap-width': DECK_GAP },
    },
  ];
}
