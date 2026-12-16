// The selected borough (L-2c §2.1, Q-8 night default): when the Neighbourhood dropdown's choice is a London borough by
// its exact name, its outline is drawn 2 px in --hood-selected over a 6 % --hood-hover fill (t:392's selected style),
// to z17. Both renderers; useSelectedBorough sets the code in the filters, '' (no borough) by default.

import type { ExpressionSpecification, LayerSpecification } from '@maplibre/maplibre-gl-style-spec';
import { BASEMAP_LAYER, sourceKeys, type FeaturesFrom } from './basemap';
import type { MapTokens } from './tokens';

const SELECTED_LINE_PX = 2;
const SELECTED_FILL_OPACITY = 0.06;

export const BOROUGH_SELECTED_LAYERS = [
  BASEMAP_LAYER.boroughSelectedFill,
  BASEMAP_LAYER.boroughSelectedLine,
] as const;

/** The filter that draws one borough by its ONS code; '' draws none. */
export function boroughCodeFilter(code: string): ExpressionSpecification {
  return ['==', ['get', 'code'], code];
}

/** The faint fill, low in the stack: under streets and labels. */
export function boroughSelectedFill(from: FeaturesFrom, tokens: MapTokens): LayerSpecification {
  return {
    id: BASEMAP_LAYER.boroughSelectedFill,
    type: 'fill',
    ...sourceKeys(from, boroughCodeFilter('')),
    paint: { 'fill-color': tokens.hoodHover, 'fill-opacity': SELECTED_FILL_OPACITY },
  };
}

/** The outline, over streets and rail, under every label. */
export function boroughSelectedLine(from: FeaturesFrom, tokens: MapTokens): LayerSpecification {
  return {
    id: BASEMAP_LAYER.boroughSelectedLine,
    type: 'line',
    ...sourceKeys(from, boroughCodeFilter('')),
    layout: { 'line-join': 'round' },
    paint: { 'line-color': tokens.hoodSelected, 'line-width': SELECTED_LINE_PX },
  };
}
