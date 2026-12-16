// The layers each Display toggle shows or hides, by id (L-2 spec §2.8, §3.8; t:250-251, t:306): the basemap groups, one
// map for both renderers (a layer the active renderer lacks is skipped), then the ring and landmark layers. Buildings,
// parks, water and water names have no toggle, and the selected landmark always stays. Pure data and two helpers.

import type { LayerSpecification } from '@maplibre/maplibre-gl-style-spec';
import { isLayerOn, type LayerToken } from '../../state/layers';
import { BASEMAP_LAYER } from './basemap';
import { LANDMARK_LAYER, NOT_ASKED_LAYERS, UNCLUSTERED_LAYERS } from './landmarks';
import { RINGS_LAYER } from './rings';
import { TOWN_CENTRE_LAYERS } from './townCentreLayers';

export const BASEMAP_GROUPS = {
  // Bridge decks are drawn with the streets (L-2c §2.4).
  streets: [
    BASEMAP_LAYER.bridgeDeck,
    BASEMAP_LAYER.bridgeCasing,
    BASEMAP_LAYER.roadsSmall,
    BASEMAP_LAYER.roadsMinor,
    BASEMAP_LAYER.roadsMain,
    BASEMAP_LAYER.roadsB,
    BASEMAP_LAYER.roadLabelsMinor,
    BASEMAP_LAYER.roadLabelsB,
    BASEMAP_LAYER.roadLabelsMain,
  ],
  rail: [
    BASEMAP_LAYER.rail,
    BASEMAP_LAYER.railTunnel,
    BASEMAP_LAYER.stationT3,
    BASEMAP_LAYER.stationT2,
    BASEMAP_LAYER.stationT1,
    BASEMAP_LAYER.stationT2Names,
  ],
  // OS area names and the selected borough sit under `Boroughs`, not `hoods` (L-2c L2c-4: `hoods` waits for №7).
  boroughs: [
    BASEMAP_LAYER.boroughsHalo,
    BASEMAP_LAYER.boroughsLine,
    BASEMAP_LAYER.boroughLabels,
    BASEMAP_LAYER.areaLabels,
    BASEMAP_LAYER.boroughSelectedFill,
    BASEMAP_LAYER.boroughSelectedLine,
  ],
  walks: [BASEMAP_LAYER.walksLine, BASEMAP_LAYER.walksLabels, BASEMAP_LAYER.streetsShared],
  sights: [BASEMAP_LAYER.sightsB, BASEMAP_LAYER.sightsA, BASEMAP_LAYER.sightsANear],
  // L-2d §3.6: the fill, both outlines and the open card's outline.
  centres: TOWN_CENTRE_LAYERS,
} as const satisfies Record<
  'streets' | 'rail' | 'boroughs' | 'walks' | 'sights' | 'centres',
  readonly string[]
>;

/** The tokens that have layers on 1.7.1, in token order; the others wait for their data (№1, №3, №7). */
const GROUP_TOKENS = [
  'rings',
  'landmarks',
  'streets',
  'rail',
  'boroughs',
  'walks',
  'sights',
  'centres',
] as const satisfies readonly LayerToken[];

type GroupToken = (typeof GROUP_TOKENS)[number];

export const LAYER_GROUPS: Readonly<Record<GroupToken, readonly string[]>> = {
  rings: [RINGS_LAYER.line, RINGS_LAYER.labels],
  // Every landmark layer, the not-asked ones included, but the selected landmark's own: a selection is state.
  landmarks: [...NOT_ASKED_LAYERS, LANDMARK_LAYER.groups, ...UNCLUSTERED_LAYERS],
  ...BASEMAP_GROUPS,
};

/** Every layer a toggle acts on: what useLayerVisibility walks. */
export const TOGGLED_LAYERS: readonly string[] = GROUP_TOKENS.flatMap(
  (token) => LAYER_GROUPS[token],
);

const TOKEN_OF_LAYER: ReadonlyMap<string, GroupToken> = new Map(
  GROUP_TOKENS.flatMap((token) => LAYER_GROUPS[token].map((id) => [id, token] as const)),
);

export type Visibility = 'visible' | 'none';

/** 'none' when the layer belongs to a toggle that is off (L-2 spec §2.8); every other layer is 'visible'. */
export function visibilityFor(layerId: string, layersOn: readonly LayerToken[]): Visibility {
  const token = TOKEN_OF_LAYER.get(layerId);
  return token === undefined || isLayerOn(token, layersOn) ? 'visible' : 'none';
}

/**
 * The layer with its toggle's visibility in its layout, for a style or an addLayer, so a hidden layer never shows a
 * frame (L-2 spec §2.8). A layer no toggle acts on comes back unchanged.
 */
export function withVisibility<L extends LayerSpecification>(
  layer: L,
  layersOn: readonly LayerToken[],
): L {
  if (!TOKEN_OF_LAYER.has(layer.id)) return layer;
  return { ...layer, layout: { ...layer.layout, visibility: visibilityFor(layer.id, layersOn) } };
}
