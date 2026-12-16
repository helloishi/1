// The parts both basemap renderers share (spec §6.3; L-2 spec §3.8, §3.9; t:332-342): glyph stacks, the label halo,
// the layer ids, every basemap constant, and one factory per layer. A factory takes where its features come from, so
// basemapSimple.ts (L-1's GeoJSON files) and basemapTiled.ts (the archive) draw a shared layer alike. Pure data.

import type {
  ExpressionSpecification,
  GeoJSONSourceSpecification,
  LayerSpecification,
  LineLayerSpecification,
} from '@maplibre/maplibre-gl-style-spec';
import { PARK_MIN_HA_CITY } from '../../config';
import { basemapUrl, type BasemapSourceId } from './basemapSources';
import { EDGE_FADE } from './edgeFade';
import type { MapTokens } from './tokens';

/** Label glyph stacks in public/fonts; every symbol layer uses one of them, never italics (t:854, t:855). */
export const FONT_REGULAR = ['Noto Sans Regular'];
export const FONT_MEDIUM = ['Noto Sans Medium'];
export const FONT_SEMIBOLD = ['Noto Sans SemiBold'];

/** Every basemap layer id, bottom to top. A layer both renderers draw has the same id in both (L-2 spec §3.9). */
export const BASEMAP_LAYER = {
  background: 'background',
  boroughsHalo: 'boroughs-halo', // L-2c §2.1: the soft inner band along borough borders, z9–12
  boroughsLine: 'boroughs-line',
  parksFill: 'parks-fill',
  waterFill: 'water-fill',
  waterShore: 'water-shore',
  waterShoreOuter: 'water-shore-outer',
  boroughSelectedFill: 'borough-selected-fill', // L-2c §2.1: the chosen Neighbourhood when it is a borough
  boroughSelectedLine: 'borough-selected-line',
  bridgeDeck: 'bridge-deck', // tiled only (L-2c §2.4)
  bridgeCasing: 'bridge-casing', // tiled only
  buildings: 'buildings', // tiled only
  streetsShared: 'streets-shared', // tiled only (L-2c §2.3), under the street lines
  roadsSmall: 'roads-small', // tiled only
  roadsMinor: 'roads-minor', // tiled only
  roadsMain: 'roads-main',
  roadsB: 'roads-b',
  rail: 'rail',
  railTunnel: 'rail-tunnel', // tiled only
  walksLine: 'walks-line', // L-2c §2.3: the Thames Path
  areaLabels: 'area-labels', // tiled only (L-2c §2.1), added on the first zoom ≥ 12
  boroughLabels: 'borough-labels',
  parkLabels: 'park-labels',
  waterLabels: 'water-labels', // tiled only
  walksLabels: 'walks-labels',
  sightsB: 'sights-b', // L-2c §2.4: Places to know, added on the first switch-on
  sightsA: 'sights-a', // Tier A, z12–14
  sightsANear: 'sights-a-near', // Tier A from z14, its mark always drawn
  roadLabelsMinor: 'road-labels-minor', // tiled only
  roadLabelsB: 'road-labels-b',
  roadLabelsMain: 'road-labels-main',
  stationT3: 'station-t3', // tiled only (L-2c §2.2): symbol and name in one layer per tier
  stationT2: 'station-t2', // tiled only
  stationT1: 'station-t1', // tiled only
  stationT2Names: 'station-t2-names', // tiled only: T2 names at z14, under the A-road names
  edgeFade: EDGE_FADE,
} as const;

// ---------------------------------------------------------------- constants, both renderers (spec §6.3)

const HAIRLINE_PX = 0.5; // borough borders from z14, shorelines, roads (t:333-336)
const RAIL_PX = 0.75; // t:337, t:1554
const RAIL_OPACITY = 0.6; // t:1554
/** Basemap label size (t:1485). */
export const LABEL_PX = 11;
const HALO_PX = 1.5; // labels on a --bg halo, no blur (t:1532)
const SHORE_GAP_PX = 2; // the outer Thames shoreline's distance from the bank; ours, one constant (spec §6.3)
const BOROUGH_LETTER_SPACING_EM = 0.08; // t:1486
const CITY_LEVEL_END_ZOOM = 12; // z9–11: large parks only (t:1543)
const STREET_LABELS_MIN_ZOOM = 14; // t:336

// Boroughs, clearer (L-2c §2.1, lead decision). PROPOSED (needs owner): judged on the screenshots.

/** Borough names stay one zoom longer than the city level: to z12, faded there; gone from z13. */
export const BOROUGH_LABELS_END_ZOOM = 13;
/** The border: 1 px --borough-line to z12, 0.75 px at z13, then the 0.5 px --base-line hairline from z14 (t:333). */
const BOROUGH_LINE_WIDTH: ExpressionSpecification = [
  'interpolate',
  ['linear'],
  ['zoom'],
  12,
  1,
  13,
  0.75,
  14,
  HAIRLINE_PX,
];
const BOROUGH_HAIRLINE_ZOOM = 14;
/**
 * The soft inner halo along each border (the TZ's neighbourhood halo, t:390, at half its strength): 6 px wide,
 * blurred 4 px, moved 3 px inside each borough, --borough-line at 12 %, fading out over z12–13.
 */
const BOROUGH_HALO = { widthPx: 6, blurPx: 4, offsetPx: 3, opacity: 0.12 } as const;
/** Borough names: 11 px at z9, 12 px at z10–11, 11 px at 60 % at z12 (L-2c §2.1). */
const BOROUGH_LABEL_SIZE: ExpressionSpecification = ['step', ['zoom'], 11, 10, 12, 12, 11];
const BOROUGH_LABEL_OPACITY: ExpressionSpecification = ['step', ['zoom'], 1, 12, 0.6];

// Park names by area (L-2c §2.5): the 179 names of park-labels.geojson, larger parks first. PROPOSED (needs owner).

const PARK_LABELS_MIN_ZOOM = 11;
/** The smallest park named at each zoom, in hectares: z11 ≥ 150 ha, z12 ≥ 40 ha, z13 and closer ≥ 20 ha. */
const PARK_LABEL_MIN_HA: ExpressionSpecification = ['step', ['zoom'], 150, 12, 40, 13, 20];
/** Medium while the large parks anchor the city view (z11–12), Regular from z13. */
const PARK_LABEL_FONT: ExpressionSpecification = [
  'step',
  ['zoom'],
  ['literal', ['Noto Sans Medium']],
  13,
  ['literal', ['Noto Sans Regular']],
];
/**
 * Names the OS greenspace file gives to a park that are not the park's name (a building inside it): never shown.
 * Green Park, which spec §2.5 adds by name, is not in the file under any name, so it stays unnamed.
 */
const PARK_LABELS_LEFT_OUT = ['The Orangery Cottage'];
const PARK_LABEL_MAX_WIDTH_EM = 8;

/** B-roads join at z12 (t:336); in the simple style their file is fetched only then (spec §6.2). */
export const ROADS_B_MIN_ZOOM = 12;

// ---------------------------------------------------------------- constants, tiled renderer (L-2 spec §3.9)

/** From z12 rail tunnels are drawn apart from surface track (t:1554, O-50). */
export const RAIL_DETAIL_MIN_ZOOM = 12;
const ALL_STREETS_MIN_ZOOM = 14; // minor and local streets, «все улицы с z14» (t:336)
const SMALL_STREETS_MIN_ZOOM = 15; // access, restricted and secondary roads, faint (t:1546; O-45)
const SMALL_STREETS_OPACITY = 0.5; // PROPOSED (needs owner), O-54
const BUILDINGS_MIN_ZOOM = 15; // t:338, t:1546
const BUILDINGS_OPAQUE_ZOOM = 15.5; // fade-in 0 → 1 from z15; PROPOSED (needs owner), O-54
/** Tunnels at the surface weight and opacity, dashed in line widths (Revision 3 R-6). PROPOSED (needs owner), O-50. */
const RAIL_TUNNEL_DASH = [3, 2];

// Water names, few and quiet (decision 11; scripts/geo/README.md "water-labels.geojson"). PROPOSED (needs owner), O-54.

const WATER_LABELS_MIN_ZOOM = 12; // the earliest `minzoom` the build writes (scripts/geo/config.mjs `earliestZoom`)
const WATER_LABEL_PX = 11; // PROPOSED (needs owner), O-54
const WATER_LABEL_MAX_WIDTH_EM = 8; // PROPOSED (needs owner), O-54
/**
 * Each label from the zoom the build wrote into it, `minzoom`: the main rivers and canals from z12, other names from
 * z14, a name never twice on one screen.
 */
const WATER_LABEL_FROM_ITS_ZOOM: ExpressionSpecification = ['>=', ['zoom'], ['get', 'minzoom']];
/**
 * A name is drawn at most once per screen, so a label that collides on the water (with a station name, say) may move
 * just above, below or beside its point rather than vanish and leave the river unnamed.
 */
const WATER_LABEL_ANCHORS: ('center' | 'bottom' | 'top' | 'left' | 'right')[] = [
  'center',
  'bottom',
  'top',
  'left',
  'right',
];
const WATER_LABEL_OFFSET_EM = 0.6; // the gap to the point when a label moves

/**
 * Street weights by zoom, tiled only: A-roads 0.5 px at z13 → 1 px at z15 → 1.5 px at z17, B-roads 0.5 → 0.75 → 1 px,
 * flat outside that range; minor and small streets stay 0.5 px (O-55, accepted by the lead in Revision 3).
 * PROPOSED (needs owner): t:336 fixes only the A-road weight at z9.
 */
export const ROADS_MAIN_WIDTH: ExpressionSpecification = widthByZoom(0.5, 1, 1.5);
export const ROADS_B_WIDTH: ExpressionSpecification = widthByZoom(0.5, 0.75, 1);

function widthByZoom(z13: number, z15: number, z17: number): ExpressionSpecification {
  return ['interpolate', ['linear'], ['zoom'], 13, z13, 15, z15, 17, z17];
}

// ---------------------------------------------------------------- where features come from

/**
 * A layer's features: a GeoJSON source of the simple style (`{ source: 'roads-main' }`), or a source-layer of the
 * archive, narrowed by a filter (`{ source: 'base', sourceLayer: 'roads', filter: <kind is motorway or a> }`).
 */
export interface FeaturesFrom {
  source: string;
  sourceLayer?: string;
  filter?: ExpressionSpecification;
}

/** A layer's source keys: `source`, `source-layer` when given, and the filter of `from` joined with its own. */
export function sourceKeys(from: FeaturesFrom, ownFilter?: ExpressionSpecification) {
  const filter = bothFilters(from.filter, ownFilter);
  return {
    source: from.source,
    ...(from.sourceLayer === undefined ? {} : { 'source-layer': from.sourceLayer }),
    ...(filter === undefined ? {} : { filter }),
  };
}

function bothFilters(
  a: ExpressionSpecification | undefined,
  b: ExpressionSpecification | undefined,
): ExpressionSpecification | undefined {
  if (a === undefined) return b;
  if (b === undefined) return a;
  return ['all', a, b];
}

/** One of our GeoJSON files as a source; MapLibre fetches it as soon as the source is in the style. */
export function geojsonSource(id: BasemapSourceId): GeoJSONSourceSpecification {
  return { type: 'geojson', data: basemapUrl(id) };
}

/** Labels only on features with a name: the simple files carry "" for none, the archive leaves the key out. */
const HAS_NAME: ExpressionSpecification = ['all', ['has', 'name'], ['!=', ['get', 'name'], '']];

// ---------------------------------------------------------------- the halo, shared with the landmark labels

/** The halo every map label sits on: --bg, 1.5 px, no blur (t:1532). Landmark labels use it too. */
export function labelHalo(tokens: MapTokens) {
  return { 'text-halo-color': tokens.bg, 'text-halo-width': HALO_PX, 'text-halo-blur': 0 };
}

/** A label's paint: its colour on the shared halo. */
export function labelPaint(color: string | ExpressionSpecification, tokens: MapTokens) {
  return { 'text-color': color, ...labelHalo(tokens) };
}

// ---------------------------------------------------------------- layers, bottom to top

export function backgroundLayer(tokens: MapTokens): LayerSpecification {
  return {
    id: BASEMAP_LAYER.background,
    type: 'background',
    paint: { 'background-color': tokens.bg },
  };
}

/**
 * Borough borders only, no fill (t:333): a 1 px --borough-line at city zoom, thinning to the --base-line hairline at
 * z14 (L-2c §2.1).
 */
export function boroughsLine(from: FeaturesFrom, tokens: MapTokens): LayerSpecification {
  const line = hairline(BASEMAP_LAYER.boroughsLine, from, tokens.boroughLine, BOROUGH_LINE_WIDTH);
  return {
    ...line,
    paint: {
      ...line.paint,
      'line-color': ['step', ['zoom'], tokens.boroughLine, BOROUGH_HAIRLINE_ZOOM, tokens.baseLine],
    },
  };
}

/**
 * The soft band just inside every border, z9–12 (L-2c §2.1). For polygons a positive line-offset draws inside the
 * ring, so two neighbouring boroughs each get half of a soft band centred on their shared border.
 */
export function boroughsHalo(from: FeaturesFrom, tokens: MapTokens): LayerSpecification {
  return {
    id: BASEMAP_LAYER.boroughsHalo,
    type: 'line',
    ...sourceKeys(from),
    maxzoom: BOROUGH_LABELS_END_ZOOM,
    layout: { 'line-join': 'round' },
    paint: {
      'line-color': tokens.boroughLine,
      'line-width': BOROUGH_HALO.widthPx,
      'line-blur': BOROUGH_HALO.blurPx,
      'line-offset': BOROUGH_HALO.offsetPx,
      'line-opacity': [
        'interpolate',
        ['linear'],
        ['zoom'],
        12,
        BOROUGH_HALO.opacity,
        BOROUGH_LABELS_END_ZOOM,
        0,
      ],
    },
  };
}

/**
 * Large parks at the city level (z9–11, at least PARK_MIN_HA_CITY), every park the source has from z12 (t:335).
 * Parks sit under water on purpose: their polygons contain their lakes (spec §6.3).
 */
export function parksFill(from: FeaturesFrom, tokens: MapTokens): LayerSpecification {
  const visible: ExpressionSpecification = [
    'any',
    ['>=', ['zoom'], CITY_LEVEL_END_ZOOM],
    ['>=', ['get', 'area_ha'], PARK_MIN_HA_CITY],
  ];
  return {
    id: BASEMAP_LAYER.parksFill,
    type: 'fill',
    ...sourceKeys(from, visible),
    paint: { 'fill-color': tokens.park },
  };
}

export function waterFill(from: FeaturesFrom, tokens: MapTokens): LayerSpecification {
  return {
    id: BASEMAP_LAYER.waterFill,
    type: 'fill',
    ...sourceKeys(from),
    paint: { 'fill-color': tokens.water },
  };
}

/** The double shoreline of the tidal Thames: one line on the edge, one 2 px outward (t:334, t:827, t:1500). */
export function waterShoreline(from: FeaturesFrom, tokens: MapTokens): LayerSpecification[] {
  const tidal: ExpressionSpecification = ['==', ['get', 'kind'], 'tidal'];
  const paint = { 'line-color': tokens.water, 'line-width': HAIRLINE_PX };
  return [
    { id: BASEMAP_LAYER.waterShore, type: 'line', ...sourceKeys(from, tidal), paint },
    // For polygons a negative line-offset draws outside the ring and a positive one inside it, whatever the winding
    // (style spec, paint_line.line-offset): negative puts this line on the bank, clear of the fill.
    {
      id: BASEMAP_LAYER.waterShoreOuter,
      type: 'line',
      ...sourceKeys(from, tidal),
      paint: { ...paint, 'line-offset': -SHORE_GAP_PX },
    },
  ];
}

/** Very light blocks from z15, fading in over half a zoom (t:338, t:1546; L-2 spec §3.9 row 6). */
export function buildingsFill(from: FeaturesFrom, tokens: MapTokens): LayerSpecification {
  return {
    id: BASEMAP_LAYER.buildings,
    type: 'fill',
    ...sourceKeys(from),
    minzoom: BUILDINGS_MIN_ZOOM,
    paint: {
      'fill-color': tokens.building,
      'fill-opacity': [
        'interpolate',
        ['linear'],
        ['zoom'],
        BUILDINGS_MIN_ZOOM,
        0,
        BUILDINGS_OPAQUE_ZOOM,
        1,
      ],
    },
  };
}

/**
 * A road link OS Open Roads marks as a Shared Use Carriageway: the archive writes `shared: true` only on those links
 * (scripts/geo/config.mjs `STREETS.shared`) and puts them in the tiles from z14 whatever their kind (L-2c §2.3).
 */
export const SHARED_STREET: ExpressionSpecification = ['==', ['get', 'shared'], true];

/**
 * "Small streets", faint from z15 (t:1546; O-45). A shared-use one (most are `access` roads: Carnaby Street, Neal
 * Street) is drawn from z14 at full strength, like the minor streets, so the Walks casing under it (walks.ts) always
 * has its street line inside it (L-2c §2.3). Zoom in a filter is read at whole zooms, which is what is needed here.
 */
export function roadsSmall(from: FeaturesFrom, tokens: MapTokens): LayerSpecification {
  const line = hairline(BASEMAP_LAYER.roadsSmall, from, tokens.baseLine);
  const fromZoomOrShared: ExpressionSpecification = [
    'any',
    ['>=', ['zoom'], SMALL_STREETS_MIN_ZOOM],
    SHARED_STREET,
  ];
  return {
    ...line,
    ...sourceKeys(from, fromZoomOrShared),
    minzoom: ALL_STREETS_MIN_ZOOM,
    paint: {
      ...line.paint,
      'line-opacity': ['case', SHARED_STREET, 1, SMALL_STREETS_OPACITY],
    },
  };
}

/** Every other street from z14 (t:336). */
export function roadsMinor(from: FeaturesFrom, tokens: MapTokens): LayerSpecification {
  return {
    ...hairline(BASEMAP_LAYER.roadsMinor, from, tokens.baseLine),
    minzoom: ALL_STREETS_MIN_ZOOM,
  };
}

/** Motorways and A-roads, drawn alike, tunnels like other roads (t:336; O-15). The simple style keeps 0.5 px. */
export function roadsMain(
  from: FeaturesFrom,
  tokens: MapTokens,
  width: LineWidth = HAIRLINE_PX,
): LayerSpecification {
  return hairline(BASEMAP_LAYER.roadsMain, from, tokens.baseLine, width);
}

/** B-roads from z12 (t:336). The simple style keeps 0.5 px. */
export function roadsB(
  from: FeaturesFrom,
  tokens: MapTokens,
  width: LineWidth = HAIRLINE_PX,
): LayerSpecification {
  return {
    ...hairline(BASEMAP_LAYER.roadsB, from, tokens.baseLine, width),
    minzoom: ROADS_B_MIN_ZOOM,
  };
}

/** Rail in one neutral style (t:1554; O-15). The tiled style's `from` leaves tunnels out from z12. */
export function railLine(from: FeaturesFrom, tokens: MapTokens): LayerSpecification {
  return {
    id: BASEMAP_LAYER.rail,
    type: 'line',
    ...sourceKeys(from),
    layout: { 'line-join': 'round' },
    paint: railPaint(tokens),
  };
}

/** Rail tunnels from z12: the surface line, dashed (Revision 3 R-6; O-50). Tiled only. */
export function railTunnel(from: FeaturesFrom, tokens: MapTokens): LayerSpecification {
  return {
    id: BASEMAP_LAYER.railTunnel,
    type: 'line',
    ...sourceKeys(from),
    minzoom: RAIL_DETAIL_MIN_ZOOM,
    layout: { 'line-join': 'round' },
    paint: { ...railPaint(tokens), 'line-dasharray': RAIL_TUNNEL_DASH },
  };
}

/** From borough-labels.geojson in both renderers (t:333, t:1486), to z12 (L-2c §2.1). */
export function boroughLabels(tokens: MapTokens): LayerSpecification {
  return {
    id: BASEMAP_LAYER.boroughLabels,
    type: 'symbol',
    source: 'borough-labels',
    maxzoom: BOROUGH_LABELS_END_ZOOM,
    layout: {
      'text-field': ['get', 'name'],
      'text-font': FONT_MEDIUM,
      'text-size': BOROUGH_LABEL_SIZE,
      'text-transform': 'uppercase',
      'text-letter-spacing': BOROUGH_LETTER_SPACING_EM,
    },
    paint: { ...labelPaint(tokens.ink3, tokens), 'text-opacity': BOROUGH_LABEL_OPACITY },
  };
}

/**
 * From park-labels.geojson in both renderers: park names by area and zoom, larger parks placed first (L-2c §2.5;
 * it was the three parks of t:335).
 */
export function parkLabels(tokens: MapTokens): LayerSpecification {
  return {
    id: BASEMAP_LAYER.parkLabels,
    type: 'symbol',
    source: 'park-labels',
    minzoom: PARK_LABELS_MIN_ZOOM,
    filter: [
      'all',
      ['>=', ['get', 'area_ha'], PARK_LABEL_MIN_HA],
      ['!', ['in', ['get', 'name'], ['literal', PARK_LABELS_LEFT_OUT]]],
    ],
    layout: {
      'text-field': ['get', 'name'],
      'text-font': PARK_LABEL_FONT,
      'text-size': LABEL_PX,
      'text-max-width': PARK_LABEL_MAX_WIDTH_EM,
      'symbol-sort-key': ['-', ['get', 'area_ha']],
    },
    paint: labelPaint(tokens.parkLabel, tokens),
  };
}

/**
 * River and canal names from water-labels.geojson, tiled only: few and quiet, upright and horizontal (no italics,
 * t:855). Each name from its own zoom and free to move off a collision (L-2 spec §3.11; decision 11, O-54).
 */
export function waterLabels(tokens: MapTokens): LayerSpecification {
  return {
    id: BASEMAP_LAYER.waterLabels,
    type: 'symbol',
    source: 'water-labels',
    minzoom: WATER_LABELS_MIN_ZOOM,
    filter: WATER_LABEL_FROM_ITS_ZOOM,
    layout: {
      'text-field': ['get', 'name'],
      'text-font': FONT_REGULAR,
      'text-size': WATER_LABEL_PX,
      'text-max-width': WATER_LABEL_MAX_WIDTH_EM,
      'text-variable-anchor': WATER_LABEL_ANCHORS,
      'text-radial-offset': WATER_LABEL_OFFSET_EM,
      'text-justify': 'auto',
    },
    paint: labelPaint(tokens.waterLabel, tokens),
  };
}

/** Street names along the line from z14 (t:336, t:1485). One look for the three road-label layers. */
export function streetLabels(
  id: string,
  from: FeaturesFrom,
  tokens: MapTokens,
): LayerSpecification {
  return {
    id,
    type: 'symbol',
    ...sourceKeys(from, HAS_NAME),
    minzoom: STREET_LABELS_MIN_ZOOM,
    layout: {
      'symbol-placement': 'line',
      'text-field': ['get', 'name'],
      'text-font': FONT_REGULAR,
      'text-size': LABEL_PX,
    },
    paint: labelPaint(tokens.streetLabel, tokens),
  };
}

// ---------------------------------------------------------------- helpers

type LineWidth = number | ExpressionSpecification;

/** A thin line in one colour, 0.5 px unless a width is given. */
function hairline(
  id: string,
  from: FeaturesFrom,
  color: string,
  width: LineWidth = HAIRLINE_PX,
): LineLayerSpecification {
  return {
    id,
    type: 'line',
    ...sourceKeys(from),
    layout: { 'line-join': 'round' },
    paint: { 'line-color': color, 'line-width': width },
  };
}

function railPaint(tokens: MapTokens) {
  return { 'line-color': tokens.baseLine, 'line-width': RAIL_PX, 'line-opacity': RAIL_OPACITY };
}
