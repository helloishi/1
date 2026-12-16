// The town centre layers' ids and zooms (L-2d §3.6), apart from their style (style/townCentres.ts): the Display
// toggle (layerGroups.ts) and the credit (creditLines.ts) need only these, so the style and the rest of the layer's
// code stay in the chunk loaded on the first switch-on (TownCentresLayer).

/** The layers, bottom to top: the fill goes over the buildings, the outlines under the labels (useTownCentres). */
export const TOWN_CENTRE_LAYER = {
  fill: 'town-centres-fill',
  line: 'town-centres-line', // z11–12, solid
  dots: 'town-centres-dots', // from z13, dotted
  selected: 'town-centres-selected',
} as const;

export const TOWN_CENTRE_LAYERS = Object.values(TOWN_CENTRE_LAYER);

/** Nothing is drawn below this zoom; the credit names the source from here (creditLines.ts). */
export const TOWN_CENTRES_MIN_ZOOM = 11;
/** From here the outline is dotted, and the focus list holds the centres in view (CentreFocusList). */
export const TOWN_CENTRES_DOTTED_ZOOM = 13;
