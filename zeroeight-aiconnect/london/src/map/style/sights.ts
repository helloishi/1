// Places to know (L-2c §2.4, Q-7 night default; off by default, «по запросу»): museums, theatres and concert halls,
// bridges, parks and markets from public registers and our open list (scripts/geo/sights/sights.csv), as small line
// pictograms with their names. Tier A from z12 (names from z14), Tier B from z15. Not clickable, below plaques,
// station and street labels. useSights loads the file on the first switch-on and narrows these filters at run time:
// the kinds ticked in `sight`, and no pictogram where an AI landmark of the same name stands (the plaque wins).

import type {
  ExpressionSpecification,
  GeoJSONSourceSpecification,
  LayerSpecification,
} from '@maplibre/maplibre-gl-style-spec';
import type { FeatureCollection, Point } from 'geojson';
import type { SightKind } from '../../state/sights';
import { BASEMAP_LAYER, FONT_REGULAR, labelPaint } from './basemap';
import type { MapTokens } from './tokens';

export const SIGHTS_SOURCE = 'sights';

export type SightTier = 'A' | 'B';

/**
 * The layers, bottom to top (L-2c §2.4). Tier A is two layers split at SIGHT_NAMES_MIN_ZOOM:
 *   - `sights-a`, z12–14: the city view, where Tier A marks stand close together (the Covent Garden four are ~12 px
 *     apart at z12), so a mark that meets another label gives way whole, as before;
 *   - `sights-a-near`, from z14, and Tier B (from z15): the mark is always drawn, and only its name gives way. Placed
 *     under the street names and the stations, the marks would otherwise lose every collision with them (a bridge's
 *     point sits on its deck, under the road's name; the Royal Opera House under Bow Street's) and never show.
 */
export const SIGHT_LAYERS = [
  BASEMAP_LAYER.sightsB,
  BASEMAP_LAYER.sightsA,
  BASEMAP_LAYER.sightsANear,
] as const;
export type SightLayerId = (typeof SIGHT_LAYERS)[number];

const TIER_OF_LAYER: Readonly<Record<SightLayerId, SightTier>> = {
  [BASEMAP_LAYER.sightsA]: 'A',
  [BASEMAP_LAYER.sightsANear]: 'A',
  [BASEMAP_LAYER.sightsB]: 'B',
};
/** The first zoom any pictogram is drawn at: Tier A's. */
export const SIGHTS_MIN_ZOOM = 12;
/** Names appear from z14 (Tier A); Tier B starts at z15, so the same step serves it. */
const SIGHT_NAMES_MIN_ZOOM = 14;
/** Each layer's zooms: [from, to), `to` undefined for no end. */
const ZOOMS_OF_LAYER: Readonly<Record<SightLayerId, readonly [number, number | undefined]>> = {
  [BASEMAP_LAYER.sightsA]: [SIGHTS_MIN_ZOOM, SIGHT_NAMES_MIN_ZOOM],
  [BASEMAP_LAYER.sightsANear]: [SIGHT_NAMES_MIN_ZOOM, undefined],
  [BASEMAP_LAYER.sightsB]: [15, undefined],
};
/** The layers whose mark is drawn even where it meets another label (the name still gives way). */
const MARK_ALWAYS_DRAWN: Readonly<Record<SightLayerId, boolean>> = {
  [BASEMAP_LAYER.sightsA]: false,
  [BASEMAP_LAYER.sightsANear]: true,
  [BASEMAP_LAYER.sightsB]: true,
};
const SIGHT_LABEL_PX = 11;
const SIGHT_LABEL_GAP_EM = 0.7;
const SIGHT_LABEL_MAX_WIDTH_EM = 8;
const SIGHT_LABEL_ANCHORS: ('top' | 'bottom' | 'left' | 'right')[] = [
  'top',
  'bottom',
  'left',
  'right',
];

export interface SightProperties {
  name: string;
  kind: SightKind;
  tier: SightTier;
}

export type SightFeatures = FeatureCollection<Point, SightProperties>;

/** Empty until the file has loaded. */
export function sightsSource(): GeoJSONSourceSpecification {
  const empty: SightFeatures = { type: 'FeatureCollection', features: [] };
  return { type: 'geojson', data: empty };
}

/** The layer's own filter, the ticked kinds and the hidden ids (L-2c §2.4). */
export function sightsFilter(
  layer: SightLayerId,
  kinds: readonly SightKind[],
  hiddenIds: readonly number[],
): ExpressionSpecification {
  return [
    'all',
    ['==', ['get', 'tier'], TIER_OF_LAYER[layer]],
    ['in', ['get', 'kind'], ['literal', [...kinds]]],
    ['!', ['in', ['id'], ['literal', [...hiddenIds]]]],
  ];
}

export function sightLayers(tokens: MapTokens, kinds: readonly SightKind[]): LayerSpecification[] {
  return SIGHT_LAYERS.map((id) => {
    const [minzoom, maxzoom] = ZOOMS_OF_LAYER[id];
    return {
      id,
      type: 'symbol',
      source: SIGHTS_SOURCE,
      minzoom,
      ...(maxzoom === undefined ? {} : { maxzoom }),
      filter: sightsFilter(id, kinds, []),
      layout: {
        'icon-image': ['concat', 'sight-', ['get', 'kind']],
        'icon-allow-overlap': MARK_ALWAYS_DRAWN[id],
        'text-field': ['step', ['zoom'], '', SIGHT_NAMES_MIN_ZOOM, ['get', 'name']],
        'text-font': FONT_REGULAR,
        'text-size': SIGHT_LABEL_PX,
        'text-max-width': SIGHT_LABEL_MAX_WIDTH_EM,
        'text-variable-anchor': SIGHT_LABEL_ANCHORS,
        'text-radial-offset': SIGHT_LABEL_GAP_EM,
        'text-justify': 'auto',
        'text-optional': true,
      },
      paint: labelPaint(tokens.ink3, tokens),
    } satisfies LayerSpecification;
  });
}
