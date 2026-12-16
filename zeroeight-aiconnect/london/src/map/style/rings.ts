// The walking-distance rings around the selected landmark (L-2 spec §2.9, Revision 3 R-1; t:250, t:309, t:414, t:1558;
// L-2c §4.1): the `rings` source, one line per radius in `ring`, each radius in its own colour and dash, and its
// `6 min walk` words along the line in the same colour. Pure data; useLandmarkLayers draws it right under the landmark
// layers, so landmark labels win every collision (t:1561).

import type {
  ExpressionSpecification,
  GeoJSONSourceSpecification,
  LayerSpecification,
} from '@maplibre/maplibre-gl-style-spec';
import type { FeatureCollection, LineString } from 'geojson';
import { copy } from '../../copy/en';
import type { LngLat } from '../../lib/coordinates';
import { circle } from '../../lib/geoCircle';
import type { RingRadius } from '../../state/layers';
import { FONT_MEDIUM, labelPaint } from './basemap';
import type { MapTokens } from './tokens';

/** The TZ's name for the source (t:1558). */
export const RINGS_SOURCE = 'rings';

export const RINGS_LAYER = {
  line: 'rings-line',
  labels: 'rings-labels',
} as const;

/**
 * Rings from z13, where the default 500 m and 1 km rings fit beside an open drawer (Revision 3 R-1; it was z15,
 * decision 9, O-39). Below it nothing is drawn.
 */
export const RINGS_MIN_ZOOM = 13;

/** Vertices per ring (L-2 spec §2.9): at z17 the 2 km ring's chords stray under 2 px from the true circle. */
const RING_VERTICES = 128;

// The look (L-2c §4.1; PROPOSED (needs owner)): 1.5 px at 90 %, words in Medium 12 at full opacity on the label
// halo (the 4.9:1 contrast holds only there); never blue (t:1515). The colours are --ring-200 … --ring-2000.
const RING_LINE_PX = 1.5;
const RING_LINE_OPACITY = 0.9;
const RING_LABEL_PX = 12;
/**
 * A dash per radius, in line widths, so colour is never the only cue: 200 m dotted, then longer dashes outward. The
 * Display chips draw the same dashes (RingSwatch), from this table.
 */
export const RING_DASH: Readonly<Record<RingRadius, readonly [number, number]>> = {
  200: [1, 2],
  500: [3, 2],
  1000: [6, 3],
  2000: [10, 4],
};
/** One label every 320 px along the line, so any visible arc carries its words (L-2 spec §2.9). */
const RING_LABEL_SPACING_PX = 320;
/** The most the line may bend under a label, in degrees between characters (L-2 spec §2.9). */
const RING_LABEL_MAX_ANGLE = 30;
/**
 * The words sit just outside the line, not on it: on the line the halo masks only the glyphs, so the dotted and
 * dashed rings showed through the word spaces ('6·min·walk'). In ems, perpendicular to the line.
 */
const RING_LABEL_OFFSET_EM = 0.8;

// ---------------------------------------------------------------- data

export interface RingProperties {
  /** `ring-500`; the feature id (promoteId). */
  key: string;
  radius: RingRadius;
  /** The words along the ring, from copy: t:414's numbers, never computed. */
  label: string;
}

export type RingFeatures = FeatureCollection<LineString, RingProperties>;

/** No rings: nothing selected, or the selection is under `Outside the map` (L-2 spec §2.9). */
export const NO_RINGS: RingFeatures = { type: 'FeatureCollection', features: [] };

/** One closed line per radius around the landmark's /points position (c:90-91), in a straight line (t:418). */
export function ringFeatures(center: LngLat, radii: readonly RingRadius[]): RingFeatures {
  return {
    type: 'FeatureCollection',
    features: radii.map((radius) => ({
      type: 'Feature',
      geometry: {
        type: 'LineString',
        coordinates: circle(center, radius, RING_VERTICES).map(({ lng, lat }) => [lng, lat]),
      },
      properties: { key: `ring-${String(radius)}`, radius, label: copy.display.ringLabel[radius] },
    })),
  };
}

// ---------------------------------------------------------------- source and layers

/** Empty in the style; useLandmarkLayers sets the data. */
export function ringsSource(): GeoJSONSourceSpecification {
  return { type: 'geojson', data: NO_RINGS, promoteId: 'key' };
}

/** Each radius's colour token, by radius: the one map from the four --ring-* tokens to the rings. */
export function ringColours(tokens: MapTokens): Readonly<Record<RingRadius, string>> {
  return { 200: tokens.ring200, 500: tokens.ring500, 1000: tokens.ring1000, 2000: tokens.ring2000 };
}

/** `['match', ['get', 'radius'], 200, <a>, 500, <b>, 1000, <c>, 2000, <d>, <fallback>]`. */
function byRadius(
  value: (radius: RingRadius) => string | ExpressionSpecification,
  fallback: string | ExpressionSpecification,
): ExpressionSpecification {
  return [
    'match',
    ['get', 'radius'],
    200,
    value(200),
    500,
    value(500),
    1000,
    value(1000),
    2000,
    value(2000),
    fallback,
  ];
}

/** Bottom to top: the line, then its words, placed on the line itself (L-2 spec §2.9). */
export function ringLayers(tokens: MapTokens): LayerSpecification[] {
  const colours = ringColours(tokens);
  const colour = byRadius((radius) => colours[radius], tokens.ink3);
  return [
    {
      id: RINGS_LAYER.line,
      type: 'line',
      source: RINGS_SOURCE,
      minzoom: RINGS_MIN_ZOOM,
      paint: {
        'line-color': colour,
        'line-width': RING_LINE_PX,
        'line-opacity': RING_LINE_OPACITY,
        // MapLibre 6 takes a data expression here, so one layer draws every dash.
        'line-dasharray': byRadius(
          (radius) => ['literal', [...RING_DASH[radius]]],
          ['literal', [3, 3]],
        ),
      },
    },
    {
      id: RINGS_LAYER.labels,
      type: 'symbol',
      source: RINGS_SOURCE,
      minzoom: RINGS_MIN_ZOOM,
      layout: {
        'symbol-placement': 'line',
        'symbol-spacing': RING_LABEL_SPACING_PX,
        'text-field': ['get', 'label'],
        'text-font': FONT_MEDIUM,
        'text-size': RING_LABEL_PX,
        'text-keep-upright': true,
        'text-max-angle': RING_LABEL_MAX_ANGLE,
        'text-offset': [0, -RING_LABEL_OFFSET_EM],
      },
      paint: labelPaint(colour, tokens),
    },
  ];
}
