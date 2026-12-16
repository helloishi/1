// Town centres (L-2d §3.6, H28; Q-2 night default: off): the boroughs' planning boundaries for town centres and high
// streets, published by the GLA. A faint warm fill with a thin outline from z11, a dotted outline from z13 that says
// "indicative" without words; no names on the map (they are in the tooltip and the card). Nothing depends on a count:
// no colour, width, opacity or order. Hover or keyboard focus deepens the fill (feature-state `hover`); the centre
// whose card is open gets a solid --ink-2 outline. Added late by useTownCentres on the first switch-on.

import type {
  ExpressionSpecification,
  GeoJSONSourceSpecification,
  LayerSpecification,
} from '@maplibre/maplibre-gl-style-spec';
import type { TownCentreFeatures } from '../townCentreFeatures';
import {
  TOWN_CENTRE_LAYER,
  TOWN_CENTRES_DOTTED_ZOOM,
  TOWN_CENTRES_MIN_ZOOM,
} from './townCentreLayers';
import type { MapTokens } from './tokens';

export const TOWN_CENTRES_SOURCE = 'town-centres';

const TOWN_CENTRES_FINE_ZOOM = 16;

/** Fill opacity by zoom band (z11–12, z13–15, z16+); hovered or focused, and selected, override it. */
const FILL_OPACITY = { city: 0.1, near: 0.07, street: 0.05, hover: 0.16, selected: 0.12 } as const;
const LINE = { px: 0.5, opacity: 0.6 } as const;
const DOTS = { px: 1, finePx: 1.25, opacity: 0.9, dash: [0.5, 2] } as const;
const SELECTED_PX = 2;

/** No feature has this id: the selected outline's filter while no card is open. */
const NONE = -1;

/** Empty until the file has loaded; `promoteId` makes the `id` property the feature-state key. */
export function townCentresSource(): GeoJSONSourceSpecification {
  const empty: TownCentreFeatures = { type: 'FeatureCollection', features: [] };
  return { type: 'geojson', data: empty, promoteId: 'id' };
}

/** The selected outline's filter: the open card's centre, or none. */
export function selectedFilter(id: number | undefined): ExpressionSpecification {
  return ['==', ['get', 'id'], id ?? NONE];
}

export function townCentreFill(tokens: MapTokens): LayerSpecification {
  const opacity = (base: number): ExpressionSpecification => [
    'case',
    ['boolean', ['feature-state', 'hover'], false],
    FILL_OPACITY.hover,
    ['boolean', ['feature-state', 'selected'], false],
    FILL_OPACITY.selected,
    base,
  ];
  return {
    id: TOWN_CENTRE_LAYER.fill,
    type: 'fill',
    source: TOWN_CENTRES_SOURCE,
    minzoom: TOWN_CENTRES_MIN_ZOOM,
    paint: {
      'fill-color': tokens.townCentre,
      'fill-opacity': [
        'step',
        ['zoom'],
        opacity(FILL_OPACITY.city),
        TOWN_CENTRES_DOTTED_ZOOM,
        opacity(FILL_OPACITY.near),
        TOWN_CENTRES_FINE_ZOOM,
        opacity(FILL_OPACITY.street),
      ],
    },
  };
}

/** z11–12: a thin solid outline. */
export function townCentreLine(tokens: MapTokens): LayerSpecification {
  return {
    id: TOWN_CENTRE_LAYER.line,
    type: 'line',
    source: TOWN_CENTRES_SOURCE,
    minzoom: TOWN_CENTRES_MIN_ZOOM,
    maxzoom: TOWN_CENTRES_DOTTED_ZOOM,
    layout: { 'line-join': 'round' },
    paint: { 'line-color': tokens.townCentre, 'line-width': LINE.px, 'line-opacity': LINE.opacity },
  };
}

/** From z13: a dotted outline, 1 px, 1.25 px from z16. */
export function townCentreDots(tokens: MapTokens): LayerSpecification {
  return {
    id: TOWN_CENTRE_LAYER.dots,
    type: 'line',
    source: TOWN_CENTRES_SOURCE,
    minzoom: TOWN_CENTRES_DOTTED_ZOOM,
    layout: { 'line-join': 'round', 'line-cap': 'round' },
    paint: {
      'line-color': tokens.townCentre,
      'line-width': ['step', ['zoom'], DOTS.px, TOWN_CENTRES_FINE_ZOOM, DOTS.finePx],
      'line-opacity': DOTS.opacity,
      'line-dasharray': [...DOTS.dash],
    },
  };
}

/** The open card's centre: a 2 px solid --ink-2 outline at every zoom the layer draws. */
export function townCentreSelected(tokens: MapTokens, id: number | undefined): LayerSpecification {
  return {
    id: TOWN_CENTRE_LAYER.selected,
    type: 'line',
    source: TOWN_CENTRES_SOURCE,
    minzoom: TOWN_CENTRES_MIN_ZOOM,
    filter: selectedFilter(id),
    layout: { 'line-join': 'round' },
    paint: { 'line-color': tokens.ink2, 'line-width': SELECTED_PX },
  };
}
