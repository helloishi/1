// The soft edge of the basemap, ours, one constant (not from the TZ): the geo files stop at the frame (Greater London
// plus 5 km), so a wide screen would see their straight cuts against bare --bg. Rings just inside the frame, filled
// with --bg at stepped opacity, fade the map into the paper; everything outside the frame is covered. Spec §6.3.

import type {
  GeoJSONSourceSpecification,
  LayerSpecification,
} from '@maplibre/maplibre-gl-style-spec';
import type { Feature, FeatureCollection, Polygon, Position } from 'geojson';
import type { LngLatBox } from '../../lib/coordinates';
import type { MapTokens } from './tokens';

/** The id of the source and of its one layer, the top of the basemap stack, under every landmark layer. */
export const EDGE_FADE = 'edge-fade';

/** How far in from the frame the fade reaches. The frame's margin is 5 km, so London itself is never under it. */
const FADE_KM = 3;
/** Rings across that band, each lighter than the one outside it. Fewer show as bands where water crosses the edge. */
const FADE_STEPS = 24;
const KM_PER_DEGREE = 111.32; // of latitude; of longitude it shrinks with cos(latitude)
/** The whole Web Mercator world: the outer ring of the cover outside the frame. */
const WORLD: LngLatBox = [-180, -85.051129, 180, 85.051129];

interface FadeProperties {
  /** Opacity of the --bg fill: 1 outside the frame, falling towards 0 inwards. */
  opacity: number;
}

/** Built at run time from manifest.maxBounds (spec §6.2), so there is no extra file to fetch. */
export function edgeFadeSource(frame: LngLatBox): GeoJSONSourceSpecification {
  return { type: 'geojson', data: edgeFadeFeatures(frame) };
}

export function edgeFadeLayer(tokens: MapTokens): LayerSpecification {
  return {
    id: EDGE_FADE,
    type: 'fill',
    source: EDGE_FADE,
    paint: {
      'fill-color': tokens.bg,
      'fill-opacity': ['get', 'opacity'],
      // The rings share their edges; antialiased outlines would draw a faint line along each one.
      'fill-antialias': false,
    },
  };
}

function edgeFadeFeatures(frame: LngLatBox): FeatureCollection<Polygon, FadeProperties> {
  const stepKm = FADE_KM / FADE_STEPS;
  // Ring k lies k to k + 1 steps in from the frame. Its opacity follows a smoothstep curve towards the inside, so
  // the steps are smallest at both ends of the band and no stair-step shows where the fade meets the map.
  const rings = Array.from({ length: FADE_STEPS }, (_, k) => {
    const opacity = 1 - smoothstep((k + 1) / (FADE_STEPS + 1));
    return ringBetween(inset(frame, k * stepKm), inset(frame, (k + 1) * stepKm), opacity);
  });
  const outside = ringBetween(WORLD, frame, 1);
  return { type: 'FeatureCollection', features: [outside, ...rings] };
}

/** The area between two nested boxes: the outer ring anticlockwise, the hole clockwise (RFC 7946). */
function ringBetween(
  outer: LngLatBox,
  hole: LngLatBox,
  opacity: number,
): Feature<Polygon, FadeProperties> {
  return {
    type: 'Feature',
    properties: { opacity },
    geometry: { type: 'Polygon', coordinates: [boxRing(outer), boxRing(hole).reverse()] },
  };
}

function boxRing([west, south, east, north]: LngLatBox): Position[] {
  return [
    [west, south],
    [east, south],
    [east, north],
    [west, north],
    [west, south],
  ];
}

/** The box moved in by `km` on every side, measured at its middle latitude. */
function inset([west, south, east, north]: LngLatBox, km: number): LngLatBox {
  const latitude = (south + north) / 2;
  const dLat = km / KM_PER_DEGREE;
  const dLng = km / (KM_PER_DEGREE * Math.cos((latitude * Math.PI) / 180));
  return [west + dLng, south + dLat, east - dLng, north - dLat];
}

/** 0 → 0, 1 → 1, with a flat start and end: t²(3 − 2t). */
function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}
