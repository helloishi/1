// The tiled basemap (L-2 spec §3.9; t:332-342; L-2c §2): all geometry from the archive's source-layers, the label
// files for boroughs, parks and water names, and the stations filled at run time (useStationLabels). Shared layers
// keep the simple style's ids and look; buildings, all streets, tunnels apart, bridge decks, shared-use streets,
// water names and stations are its own. Area names and Places to know join later (useLateLayers, useSights).

import type {
  ExpressionSpecification,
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
  buildingsFill,
  geojsonSource,
  parkLabels,
  parksFill,
  RAIL_DETAIL_MIN_ZOOM,
  railLine,
  railTunnel,
  roadsB,
  ROADS_B_WIDTH,
  roadsMain,
  ROADS_MAIN_WIDTH,
  roadsMinor,
  roadsSmall,
  streetLabels,
  waterFill,
  waterLabels,
  waterShoreline,
  type FeaturesFrom,
} from './basemap';
import { GLYPHS_URL } from './basemapSources';
import { boroughSelectedFill, boroughSelectedLine } from './boroughSelected';
import { bridgeLayers } from './bridges';
import { EDGE_FADE, edgeFadeLayer, edgeFadeSource } from './edgeFade';
import { stationLayers, stationsSource, STATIONS_SOURCE, stationT2Names } from './stations';
import type { MapTokens } from './tokens';
import { SHARED_STREET, streetsShared, walksLabels, walksLine } from './walks';

/** The archive's style source (L-2 spec §3.8). */
const BASE_SOURCE = 'base';

/** The archive's source-layers (L-2 spec §3.3). */
type ArchiveLayer =
  | 'roads'
  | 'buildings'
  | 'rail'
  | 'water'
  | 'parks'
  | 'boroughs'
  | 'bridges' // L-2c §2.4, z13–15
  | 'walks'; // L-2c §2.3, z12–15

/** The `kind`s of the `roads` source-layer each road layer draws (L-2 spec §3.3, §3.9 rows 7–10). */
const ROAD_KINDS = {
  small: ['access', 'restricted', 'secondary'],
  minor: ['minor', 'local'],
  main: ['motorway', 'a'],
  b: ['b'],
} as const;

/** Every rail kind at the city level (t:1554), surface track only once tunnels are drawn apart. */
const RAIL_SURFACE_FROM_DETAIL: ExpressionSpecification = [
  'any',
  ['<', ['zoom'], RAIL_DETAIL_MIN_ZOOM],
  ['==', ['get', 'kind'], 'surface'],
];
const RAIL_TUNNEL: ExpressionSpecification = ['==', ['get', 'kind'], 'tunnel'];

/** `sourceUrl` is `pmtiles://…` from map/archive.ts; `frame` is manifest.maxBounds, where the soft edge sits. */
export function basemapTiledStyle(
  tokens: MapTokens,
  frame: LngLatBox,
  sourceUrl: string,
): StyleSpecification {
  return {
    version: 8,
    glyphs: GLYPHS_URL,
    transition: { duration: FADE_MS, delay: 0 }, // t:353
    sources: {
      [BASE_SOURCE]: { type: 'vector', url: sourceUrl },
      'borough-labels': geojsonSource('borough-labels'),
      'park-labels': geojsonSource('park-labels'),
      'water-labels': geojsonSource('water-labels'),
      [STATIONS_SOURCE]: stationsSource(),
      [EDGE_FADE]: edgeFadeSource(frame),
    },
    // Higher layers place their labels first: stations, then A-road, B-road and minor street names, then water,
    // parks and boroughs (t:1561), so `Strand` wins over `Craven Street` (t:336).
    layers: [
      backgroundLayer(tokens),
      boroughsHalo(fromArchive('boroughs'), tokens),
      boroughsLine(fromArchive('boroughs'), tokens),
      parksFill(fromArchive('parks'), tokens),
      waterFill(fromArchive('water'), tokens),
      ...waterShoreline(fromArchive('water'), tokens),
      boroughSelectedFill(fromArchive('boroughs'), tokens),
      ...bridgeLayers(fromArchive('bridges'), tokens),
      buildingsFill(fromArchive('buildings'), tokens),
      streetsShared(fromArchive('roads', SHARED_STREET), tokens),
      roadsSmall(roads(ROAD_KINDS.small), tokens),
      roadsMinor(roads(ROAD_KINDS.minor), tokens),
      roadsMain(roads(ROAD_KINDS.main), tokens, ROADS_MAIN_WIDTH),
      roadsB(roads(ROAD_KINDS.b), tokens, ROADS_B_WIDTH),
      railLine(fromArchive('rail', RAIL_SURFACE_FROM_DETAIL), tokens),
      railTunnel(fromArchive('rail', RAIL_TUNNEL), tokens),
      boroughSelectedLine(fromArchive('boroughs'), tokens),
      walksLine(fromArchive('walks'), tokens),
      // Area names (late, useLateLayers) go right here, under every other label.
      boroughLabels(tokens),
      parkLabels(tokens),
      waterLabels(tokens),
      walksLabels(fromArchive('walks'), tokens),
      minorStreetLabels(tokens),
      // Places to know (late, useSights) go right here, under the B- and A-road names and the stations.
      streetLabels(BASEMAP_LAYER.roadLabelsB, roads(ROAD_KINDS.b), tokens),
      // T2 station names from z14 give way to the A-road names; their marks are still placed first (stations.ts).
      stationT2Names(tokens),
      streetLabels(BASEMAP_LAYER.roadLabelsMain, roads(ROAD_KINDS.main), tokens),
      ...stationLayers(tokens),
      edgeFadeLayer(tokens),
    ],
  };
}

function fromArchive(sourceLayer: ArchiveLayer, filter?: ExpressionSpecification): FeaturesFrom {
  return { source: BASE_SOURCE, sourceLayer, ...(filter === undefined ? {} : { filter }) };
}

function roads(kinds: readonly string[]): FeaturesFrom {
  return fromArchive('roads', ['in', ['get', 'kind'], ['literal', kinds]]);
}

/** Shared-use streets are placed before the other minor names (L-2c §2.3). */
const SHARED_FIRST: ExpressionSpecification = ['case', SHARED_STREET, 0, 1];

/**
 * At z16, the longer shared-use street first (L-2d §2.2): `len` is its length in whole metres (scripts/geo streets).
 * The rule: a shared-use name that already shows at z15 keeps its place when a shorter neighbour first fits at z16
 * (Carnaby Street, whose one label anchor otherwise loses to Ganton Street's new name at their crossing).
 */
const LONGER_SHARED_FIRST: ExpressionSpecification = [
  'case',
  SHARED_STREET,
  ['-', ['coalesce', ['get', 'len'], 0]],
  1,
];

/**
 * The sort key by zoom. Layout is evaluated per tile at its integer zoom, so the z16 step covers 16.0–16.99 only. At
 * z17 and above the old order already names both streets, and the longer-first order would cost Foubert's Place its
 * name at z17 (measured, L-2d §2.2), so it is not used there.
 */
const MINOR_LABEL_ORDER: ExpressionSpecification = [
  'step',
  ['zoom'],
  SHARED_FIRST,
  16,
  LONGER_SHARED_FIRST,
  17,
  SHARED_FIRST,
];

/**
 * The minor streets' names, plus the small streets OS marks as shared use (L-2c §2.3): the Walks casing picks out
 * Carnaby Street or Neal Street, so they carry their names like the streets around them, and are placed first among
 * the minor names (a lower sort key) so the streets the casing marks are the ones that keep their names; at z16 the
 * longer of two shared streets goes first (L-2d §2.2).
 */
function minorStreetLabels(tokens: MapTokens): LayerSpecification {
  const from = fromArchive('roads', [
    'any',
    ['in', ['get', 'kind'], ['literal', ROAD_KINDS.minor]],
    ['all', ['in', ['get', 'kind'], ['literal', ROAD_KINDS.small]], SHARED_STREET],
  ]);
  const layer = streetLabels(BASEMAP_LAYER.roadLabelsMinor, from, tokens);
  if (layer.type !== 'symbol') return layer;
  return {
    ...layer,
    layout: { ...layer.layout, 'symbol-sort-key': MINOR_LABEL_ORDER },
  };
}
