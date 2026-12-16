// OS area names (Soho, Mayfair, Bloomsbury…) at z12–14 on the tiled map (L-2c §2.1, Q-5 night default: OS names
// only, no outlines, never presented as our neighbourhoods). Drawn in the TZ's neighbourhood label style (t:391-392)
// and placed last of all labels, so they give way to every station, street, park and water name. The file is not a
// start file: useLateSources adds it on the first zoom ≥ 12.

import type {
  ExpressionSpecification,
  GeoJSONSourceSpecification,
  LayerSpecification,
} from '@maplibre/maplibre-gl-style-spec';
import { BASEMAP_LAYER, FONT_MEDIUM, geojsonSource } from './basemap';
import type { MapTokens } from './tokens';

export const AREA_LABELS_SOURCE = 'area-labels';

/** The zoom the file is first needed at, and the zoom the names are gone from (L-2c §2.1). */
export const AREA_LABELS_MIN_ZOOM = 12;
const AREA_LABELS_END_ZOOM = 15;

/** The neighbourhood label style (t:391; L-2c §2.1): uppercase, 0.12 em apart, a 1.5 px halo of its own colour. */
const AREA_LETTER_SPACING_EM = 0.12;
const AREA_HALO_PX = 1.5;
/** z12 11 px at 70 %, z13 13 px at 90 %, z14 12 px at 50 % (t:§18.11.2 table). */
const AREA_LABEL_SIZE: ExpressionSpecification = ['step', ['zoom'], 11, 13, 13, 14, 12];
const AREA_LABEL_OPACITY: ExpressionSpecification = ['step', ['zoom'], 0.7, 13, 0.9, 14, 0.5];
const AREA_LABEL_MAX_WIDTH_EM = 8;

/** Each name from the zoom the build wrote into it (`minzoom`), so a name is never shown twice on one screen. */
const FROM_ITS_ZOOM: ExpressionSpecification = ['>=', ['zoom'], ['get', 'minzoom']];

/**
 * Where an area has a borough's name (Hackney, Islington, Greenwich…), its name waits until the borough names are
 * gone (z13), so the same word is never on the map twice in two styles (judged on the z12 screenshots).
 */
function notABoroughNameBeforeZ13(boroughNames: readonly string[]): ExpressionSpecification {
  return [
    'any',
    ['>=', ['zoom'], BOROUGH_NAMES_GONE_ZOOM],
    ['!', ['in', ['get', 'name'], ['literal', [...boroughNames]]]],
  ];
}
const BOROUGH_NAMES_GONE_ZOOM = 13;

export function areaLabelsSource(): GeoJSONSourceSpecification {
  return geojsonSource('area-labels');
}

/** `boroughNames`: the 33 borough names, for the rule above ([] when their file failed). */
export function areaLabelsLayer(
  tokens: MapTokens,
  boroughNames: readonly string[],
): LayerSpecification {
  return {
    id: BASEMAP_LAYER.areaLabels,
    type: 'symbol',
    source: AREA_LABELS_SOURCE,
    minzoom: AREA_LABELS_MIN_ZOOM,
    maxzoom: AREA_LABELS_END_ZOOM,
    filter: ['all', FROM_ITS_ZOOM, notABoroughNameBeforeZ13(boroughNames)],
    layout: {
      'text-field': ['get', 'name'],
      'text-font': FONT_MEDIUM,
      'text-size': AREA_LABEL_SIZE,
      'text-transform': 'uppercase',
      'text-letter-spacing': AREA_LETTER_SPACING_EM,
      'text-max-width': AREA_LABEL_MAX_WIDTH_EM,
      // Optional in every sense: it never pushes another label away (L-2c §2.1 "lowest sort key of all labels").
      'text-optional': true,
    },
    paint: {
      'text-color': tokens.hoodLabel,
      'text-halo-color': tokens.hoodLabelHalo,
      'text-halo-width': AREA_HALO_PX,
      'text-halo-blur': 0,
      'text-opacity': AREA_LABEL_OPACITY,
    },
  };
}
