// Stations on the tiled basemap (L-2c §2.2, reversing L-2's text-only R-3 by Q-3's night default): one symbol layer
// per tier, each drawing a small neutral mark by mode and the station's name beside it. Larger tiers start earlier
// and win collisions. The source starts empty: useStationLabels fills it and adds the hide rule (L-2 spec §3.10) to
// these filters at run time. The marks themselves are drawn on demand (icons/runtimeIcons.ts).

import type {
  ExpressionSpecification,
  GeoJSONSourceSpecification,
  LayerSpecification,
} from '@maplibre/maplibre-gl-style-spec';
import type { FeatureCollection, Point } from 'geojson';
import {
  stationIconName,
  STATION_ICON_GROW_AT_ZOOM,
  stationIconGrowth,
} from '../icons/stationShapes';
import { BASEMAP_LAYER, FONT_MEDIUM, FONT_REGULAR, FONT_SEMIBOLD, labelPaint } from './basemap';
import type { MapTokens } from './tokens';

export const STATIONS_SOURCE = 'stations';

/** The three tiers of stations.geojson (`tier`, written by scripts/geo/lib/station-tiers.mjs). */
export const STATION_TIERS = [1, 2, 3] as const;
export type StationTier = (typeof STATION_TIERS)[number];

/** The marks by mode, as stations.geojson writes `symbol`: rail, Tube, DLR, tram, or more than one kind of train. */
export const STATION_SYMBOLS = ['rail', 'tube', 'lrt', 'tram', 'multi'] as const;
export type StationSymbol = (typeof STATION_SYMBOLS)[number];

export type StationLayerId =
  | typeof BASEMAP_LAYER.stationT1
  | typeof BASEMAP_LAYER.stationT2
  | typeof BASEMAP_LAYER.stationT3
  | typeof BASEMAP_LAYER.stationT2Names;

/** The first zoom any station mark is drawn at: the London terminals' (T1). */
export const STATION_MARKS_MIN_ZOOM = 11;

/**
 * Each tier's look (L-2c §2.2 table; PROPOSED (needs owner)): the zoom its mark and its name start at, and the
 * name's type. T1 = the 13 London terminals; T2 = more than one kind of train, ≥ 10 million rail entries and exits a
 * year (ORR) or ≥ 4 Tube platforms (NaPTAN); T3 = every other station (today's style).
 */
const TIER_LOOK = {
  1: {
    layer: BASEMAP_LAYER.stationT1,
    symbolFrom: STATION_MARKS_MIN_ZOOM,
    labelFrom: 12,
    font: FONT_SEMIBOLD,
    size: 12,
  },
  2: { layer: BASEMAP_LAYER.stationT2, symbolFrom: 12, labelFrom: 12, font: FONT_MEDIUM, size: 11 },
  3: {
    layer: BASEMAP_LAYER.stationT3,
    symbolFrom: 13,
    labelFrom: 14,
    font: FONT_REGULAR,
    size: 11,
  },
} as const satisfies Record<StationTier, object>;

/**
 * At z14 only, the T2 names leave their marks' layer for their own, placed after the A-road names (L-2 G6 check: at
 * z14 `Leicester Square` beside its mark took the room `Charing Cross Road` needs). The mark keeps its place above the
 * street names; only the name gives way to an A-road's, as a colliding name gives way anyway (text-optional).
 * From T2_NAMES_BACK_ZOOM the names return to their marks' layer, above the street names: from z15 the streets repeat
 * their names often, and below them Oxford Circus, Tottenham Court Road and Leicester Square lost their names to
 * `Oxford Street` and `Charing Cross Road` (final check, 30 Nov).
 */
export const T2_NAMES_OWN_LAYER_ZOOM = 14;
export const T2_NAMES_BACK_ZOOM = 15;

/**
 * From this zoom every station of a complex (King's Cross / St Pancras, Bank / Monument, Waterloo / Waterloo East)
 * carries its own name; below it the complex has one name (L-2c §2.2).
 */
export const COMPLEX_NAMES_SPLIT_ZOOM = 15;

/** The room kept around a name, and the gap between the mark and its name in ems. PROPOSED (needs owner), O-54. */
const STATION_TEXT_PADDING_PX = 4;
const STATION_LABEL_GAP_EM = 0.6;
/** The name sits right of its mark when it can, else left, above or below it. */
const STATION_LABEL_ANCHORS: ('left' | 'right' | 'top' | 'bottom')[] = [
  'left',
  'right',
  'top',
  'bottom',
];

/**
 * The London terminals' marks always draw (L-2c §2.2 done-check: T1 marks from z11): a T1 mark that meets another
 * label (the Trafalgar Square plaque's name beside Charing Cross, Moorgate's name beside Liverpool Street) stays, and
 * only its own name gives way. The mark still keeps its room, so later labels (streets, smaller stations) avoid it,
 * and it is drawn under the landmark layers. Only T1: 13 marks well apart; T2 and T3 keep giving way whole.
 */
const MARK_ALWAYS_DRAWN: Readonly<Record<StationTier, boolean>> = { 1: true, 2: false, 3: false };

/**
 * Inside a tier, who is placed first when two meet (a lower key first). Moorgate stands 435 m west of Liverpool
 * Street, so at z12–13 one name takes the room the other needs; Liverpool Street, the larger terminal, is placed
 * first and Moorgate's name moves to its free side. Editorial, PROPOSED (needs owner): the one place to change it.
 */
const PLACED_AFTER_THE_REST: readonly string[] = ['Moorgate'];
const PLACEMENT_ORDER: ExpressionSpecification = [
  'case',
  ['in', ['get', 'name'], ['literal', [...PLACED_AFTER_THE_REST]]],
  1,
  0,
];

/** Each layer's own filter: its tier. */
export const STATION_TIER_FILTERS: Readonly<Record<StationLayerId, ExpressionSpecification>> = {
  [BASEMAP_LAYER.stationT1]: ['==', ['get', 'tier'], 1],
  [BASEMAP_LAYER.stationT2]: ['==', ['get', 'tier'], 2],
  [BASEMAP_LAYER.stationT3]: ['==', ['get', 'tier'], 3],
  [BASEMAP_LAYER.stationT2Names]: ['==', ['get', 'tier'], 2],
};

/** The tiers whose names may hide only by the 120 m same-spot rule below z14 (map-3 option (b), L-2c §2.2, §8). */
export const INTERCHANGE_LAYERS: readonly StationLayerId[] = [
  BASEMAP_LAYER.stationT1,
  BASEMAP_LAYER.stationT2,
];

/** The features as the app puts them into the source, after the checks of useStationLabels. */
export interface StationProperties {
  /** The name shown once every station of a complex is named: OS's name, cleaned by the build (`display`). */
  name: string;
  /** The name shown below COMPLEX_NAMES_SPLIT_ZOOM: the complex's one name, '' for its other members. */
  farName: string;
  tier: StationTier;
  symbol: StationSymbol;
}

export type StationFeatures = FeatureCollection<Point, StationProperties>;

/** Empty in the style; the stations arrive with setData once the file has loaded. */
export function stationsSource(): GeoJSONSourceSpecification {
  const empty: StationFeatures = { type: 'FeatureCollection', features: [] };
  return { type: 'geojson', data: empty };
}

/** Bottom to top: T3, T2, T1, so the larger tiers are placed first and win collisions (t:1561). */
export function stationLayers(tokens: MapTokens): LayerSpecification[] {
  return [3, 2, 1].map((tier) => stationLayer(tier as StationTier, tokens));
}

/** The name a station shows at a zoom: none before `from`, one per complex below the split zoom, then each its own. */
function nameByZoom(from: number): ExpressionSpecification {
  return [
    'step',
    ['zoom'],
    '',
    from,
    ['get', 'farName'],
    COMPLEX_NAMES_SPLIT_ZOOM,
    ['get', 'name'],
  ];
}

/**
 * T2 names at z14 (T2_NAMES_OWN_LAYER_ZOOM up to T2_NAMES_BACK_ZOOM): text only, beside the mark drawn by `station-t2`
 * (the same anchors and gap, so each name sits where it would have), in the style just under the A-road names
 * (basemapTiled.ts). Below the complex split zoom, so the name is always the complex's one name (`farName`).
 */
export function stationT2Names(tokens: MapTokens): LayerSpecification {
  const look = TIER_LOOK[2];
  return {
    id: BASEMAP_LAYER.stationT2Names,
    type: 'symbol',
    source: STATIONS_SOURCE,
    minzoom: T2_NAMES_OWN_LAYER_ZOOM,
    maxzoom: T2_NAMES_BACK_ZOOM,
    filter: STATION_TIER_FILTERS[BASEMAP_LAYER.stationT2Names],
    layout: {
      'symbol-sort-key': PLACEMENT_ORDER,
      'text-field': ['get', 'farName'],
      'text-font': look.font,
      'text-size': look.size,
      'text-padding': STATION_TEXT_PADDING_PX,
      'text-variable-anchor': STATION_LABEL_ANCHORS,
      'text-radial-offset': STATION_LABEL_GAP_EM,
      'text-justify': 'auto',
    },
    paint: labelPaint(tokens.ink2, tokens),
  };
}

function stationLayer(tier: StationTier, tokens: MapTokens): LayerSpecification {
  const look = TIER_LOOK[tier];
  // T2's own names pause while its names layer has them (z14), then come back with each station's own name from the
  // complex split (z15 = T2_NAMES_BACK_ZOOM). One flat step: MapLibre allows ['zoom'] only in a top-level step.
  const name: ExpressionSpecification =
    tier === 2
      ? [
          'step',
          ['zoom'],
          '',
          look.labelFrom,
          ['get', 'farName'],
          T2_NAMES_OWN_LAYER_ZOOM,
          '',
          T2_NAMES_BACK_ZOOM,
          ['get', 'name'],
        ]
      : nameByZoom(look.labelFrom);
  return {
    id: look.layer,
    type: 'symbol',
    source: STATIONS_SOURCE,
    minzoom: look.symbolFrom,
    filter: STATION_TIER_FILTERS[look.layer],
    layout: {
      'icon-image': stationIconName(['get', 'symbol'], tier),
      'icon-size': ['step', ['zoom'], 1, STATION_ICON_GROW_AT_ZOOM, stationIconGrowth(tier)],
      'icon-allow-overlap': MARK_ALWAYS_DRAWN[tier],
      'symbol-sort-key': PLACEMENT_ORDER,
      // No name before the tier's label zoom; one name per complex below the split zoom; then each its own.
      'text-field': name,
      'text-font': look.font,
      'text-size': look.size,
      'text-padding': STATION_TEXT_PADDING_PX,
      'text-variable-anchor': STATION_LABEL_ANCHORS,
      'text-radial-offset': STATION_LABEL_GAP_EM,
      'text-justify': 'auto',
      // A name that collides drops; the mark stays (L-2c §2.2). (A T2/T3 mark that itself collides drops with its
      // name; a T1 mark never does, MARK_ALWAYS_DRAWN.)
      'text-optional': true,
    },
    paint: labelPaint(tier === 3 ? tokens.ink3 : tokens.ink2, tokens),
  };
}
