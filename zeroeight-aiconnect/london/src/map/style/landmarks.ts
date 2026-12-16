// The landmark layers, bottom to top (spec §6.4, L-2 §2.10; t:357, t:381, t:1738, t:1743, t:1753): `Not asked yet` on
// its own unclustered source, the other placed landmarks' plaques on a clustered one, both filtered by `hood`, and the
// selected landmark alone, shown even while its neighbours are grouped. Pure data; useLandmarkLayers draws it.

import type {
  ExpressionSpecification,
  FilterSpecification,
  GeoJSONSourceSpecification,
  LayerSpecification,
} from '@maplibre/maplibre-gl-style-spec';
import type { Feature, FeatureCollection, Point } from 'geojson';
import type { Id, LandmarkState } from '../../api/model';
import { copy } from '../../copy/en';
import type { PlacedLandmark } from '../frame';
import type { IconName } from '../icons/shapes';
import { FONT_MEDIUM, FONT_SEMIBOLD, labelHalo } from './basemap';
import type { MapTokens } from './tokens';

export const LANDMARK_SOURCE = 'landmarks';
/** The landmarks with no geo question, never grouped: the groups count plaques only (L-2 spec §2.10). */
export const NOT_ASKED_SOURCE = 'landmarks-not-asked';
export const SELECTED_SOURCE = 'landmark-selected';

export const LANDMARK_LAYER = {
  notAskedDot: 'landmark-not-asked-dot',
  notAskedRing: 'landmark-not-asked-ring',
  notAskedFocus: 'landmark-not-asked-focus',
  groups: 'landmark-groups',
  plaques: 'landmark-plaques',
  focus: 'landmark-focus',
  labels: 'landmark-labels',
  selectedPlaque: 'landmark-selected-plaque',
  selectedFocus: 'landmark-selected-focus',
  selectedLabel: 'landmark-selected-label',
} as const;

/** The lowest landmark layer: the walking rings go right under it, so landmarks win every collision (L-2 §2.9). */
export const FIRST_LANDMARK_LAYER = LANDMARK_LAYER.notAskedDot;

/** The single-landmark layers of the clustered source; the selected landmark is filtered out of them (spec §6.4). */
export const UNCLUSTERED_LAYERS = [
  LANDMARK_LAYER.plaques,
  LANDMARK_LAYER.focus,
  LANDMARK_LAYER.labels,
] as const;

/**
 * The `Not asked yet` layers, bottom to top: part of Display's `Landmarks` group (L-2 spec §2.8), and the selected
 * landmark is filtered out of them like out of the plaques (§2.10).
 */
export const NOT_ASKED_LAYERS = [
  LANDMARK_LAYER.notAskedDot,
  LANDMARK_LAYER.notAskedRing,
  LANDMARK_LAYER.notAskedFocus,
] as const;

/** The other plaques, dots and rings while one landmark is selected (t:1753). */
export const DIMMED_OPACITY = 0.55;

/** What dims beside a selection: each layer with the paint property that fades it (t:1753; L-2 spec §2.10). */
export const DIMMED_PAINT = [
  [LANDMARK_LAYER.notAskedDot, 'circle-opacity'],
  [LANDMARK_LAYER.notAskedRing, 'circle-stroke-opacity'],
  [LANDMARK_LAYER.plaques, 'icon-opacity'],
] as const;

/** The feature-state key the focus list sets on the landmark whose button has focus (spec §6.8). */
export const FOCUS_STATE = 'focus';

const GROUP_RADIUS_PX = 28; // t:381
const GROUP_MAX_ZOOM = 13; // groups at z9–13, never from z14 (t:1738)
const PICTOGRAM_MIN_ZOOM = 12; // t:357
const LABEL_MIN_ZOOM = 12; // below, titles show in the hover tooltip only (t:1062)
const LABEL_PX = 12; // t:357
const SELECTED_LABEL_PX = 14; // t:1753
/** Label distance from the point in ems: half the 16 px plaque plus 4 px, at 12 px. */
const LABEL_OFFSET_EM = 1;
/** The same for the 26 px selected plaque at 14 px. */
const SELECTED_LABEL_OFFSET_EM = 1.2;
/** Room between a group's border and its `{n} landmarks` text: [top, right, bottom, left] in px. */
const GROUP_TEXT_PADDING_PX: [number, number, number, number] = [1, 4, 1, 4];
const LABEL_ANCHORS: ('left' | 'right' | 'top' | 'bottom')[] = ['left', 'right', 'top', 'bottom'];

/** `Not asked yet` (t:376, t:1752): a 3 px dot below z12, not clickable; from z12 a 6 px ring, clickable (t:1504). */
const NOT_ASKED_RING_MIN_ZOOM = 12;
const NOT_ASKED_DOT_RADIUS_PX = 1.5;
/** MapLibre draws a circle's stroke outside its radius: 1.5 + 1.5 px outline = 3 px, a ring 6 px across. */
const NOT_ASKED_RING_RADIUS_PX = 1.5;
const NOT_ASKED_OUTLINE_PX = 1.5; // t:1504
/** The focus ring, 2 px --focus with a 2 px gap (t:1509): it starts 2 px outside the 3 px ring, at 5 px. */
const NOT_ASKED_FOCUS_RADIUS_PX = 5;
const FOCUS_WIDTH_PX = 2;

// ---------------------------------------------------------------- data

export interface LandmarkProperties {
  id: Id;
  title: string | null;
  typeTitle: string | null;
  /** 'notAsked' (no geo question) or 'unknown'; the asked states need №3 (O-1, L-2 spec §2.10). */
  state: LandmarkState;
}

export type LandmarkFeatures = FeatureCollection<Point, LandmarkProperties>;

/** The data of the two landmark sources: the not-asked landmarks on their own, the plaques for every other one. */
export interface LandmarkSourceData {
  plaques: LandmarkFeatures;
  notAsked: LandmarkFeatures;
}

export function landmarkFeatures(landmarks: readonly PlacedLandmark[]): LandmarkFeatures {
  return { type: 'FeatureCollection', features: landmarks.map(toFeature) };
}

/** Splits the landmarks to draw between the two sources by their state (L-2 spec §2.10). */
export function landmarkSourceData(landmarks: readonly PlacedLandmark[]): LandmarkSourceData {
  return {
    plaques: landmarkFeatures(landmarks.filter((landmark) => landmark.state !== 'notAsked')),
    notAsked: landmarkFeatures(landmarks.filter((landmark) => landmark.state === 'notAsked')),
  };
}

function toFeature(landmark: PlacedLandmark): Feature<Point, LandmarkProperties> {
  const { id, title, typeTitle, state, position } = landmark;
  return {
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [position.lng, position.lat] },
    properties: { id, title, typeTitle, state },
  };
}

// ---------------------------------------------------------------- sources

export function landmarkSources(): Record<string, GeoJSONSourceSpecification> {
  const empty = landmarkFeatures([]);
  return {
    [LANDMARK_SOURCE]: {
      type: 'geojson',
      data: empty,
      promoteId: 'id',
      cluster: true,
      clusterRadius: GROUP_RADIUS_PX,
      clusterMaxZoom: GROUP_MAX_ZOOM,
    },
    [NOT_ASKED_SOURCE]: { type: 'geojson', data: empty, promoteId: 'id' },
    [SELECTED_SOURCE]: { type: 'geojson', data: empty, promoteId: 'id' },
  };
}

// ---------------------------------------------------------------- filters

const IS_GROUP: FilterSpecification = ['has', 'point_count'];
const IS_SINGLE: ExpressionSpecification = ['!', ['has', 'point_count']];

/** Single landmarks, without the selected one, which its own source draws (no double drawing, spec §6.4). */
export function unclusteredFilter(selectedId: Id | undefined): FilterSpecification {
  return selectedId === undefined
    ? IS_SINGLE
    : ['all', IS_SINGLE, ['!=', ['get', 'id'], selectedId]];
}

/** Every not-asked landmark but the selected one, which `landmark-selected` draws (L-2 spec §2.10). */
export function notAskedFilter(selectedId: Id | undefined): FilterSpecification {
  return selectedId === undefined ? true : ['!=', ['get', 'id'], selectedId];
}

// ---------------------------------------------------------------- layers

export function landmarkLayers(tokens: MapTokens): LayerSpecification[] {
  const title: ExpressionSpecification = ['coalesce', ['get', 'title'], ''];
  const halo = labelHalo(tokens);
  const focused: ExpressionSpecification = ['boolean', ['feature-state', FOCUS_STATE], false];

  return [
    // Under the groups and plaques ("не спрошенные → … → плашки", t:1743), so a plaque always wins (t:382, t:1740).
    {
      id: LANDMARK_LAYER.notAskedDot,
      type: 'circle',
      source: NOT_ASKED_SOURCE,
      filter: notAskedFilter(undefined),
      maxzoom: NOT_ASKED_RING_MIN_ZOOM,
      paint: {
        'circle-radius': NOT_ASKED_DOT_RADIUS_PX,
        'circle-color': tokens.baseLine,
        'circle-opacity': 1,
      },
    },
    {
      id: LANDMARK_LAYER.notAskedRing,
      type: 'circle',
      source: NOT_ASKED_SOURCE,
      filter: notAskedFilter(undefined),
      minzoom: NOT_ASKED_RING_MIN_ZOOM,
      paint: {
        'circle-radius': NOT_ASKED_RING_RADIUS_PX,
        'circle-opacity': 0,
        'circle-stroke-width': NOT_ASKED_OUTLINE_PX,
        'circle-stroke-color': tokens.unknown,
        'circle-stroke-opacity': 1,
      },
    },
    {
      // Invisible until its focus-list button has focus (L-2 spec §2.10); a circle never hides or pushes anything.
      id: LANDMARK_LAYER.notAskedFocus,
      type: 'circle',
      source: NOT_ASKED_SOURCE,
      filter: notAskedFilter(undefined),
      minzoom: NOT_ASKED_RING_MIN_ZOOM,
      paint: {
        'circle-radius': NOT_ASKED_FOCUS_RADIUS_PX,
        'circle-opacity': 0,
        'circle-stroke-width': FOCUS_WIDTH_PX,
        'circle-stroke-color': tokens.focus,
        'circle-stroke-opacity': ['case', focused, 1, 0],
      },
    },
    {
      id: LANDMARK_LAYER.groups,
      type: 'symbol',
      source: LANDMARK_SOURCE,
      filter: IS_GROUP,
      layout: {
        'icon-image': 'group-frame' satisfies IconName,
        'icon-text-fit': 'both',
        'icon-text-fit-padding': GROUP_TEXT_PADDING_PX,
        'text-field': [
          'concat',
          ['number-format', ['get', 'point_count'], { locale: 'en-GB' }],
          copy.map.groupSuffix,
        ],
        'text-font': FONT_MEDIUM,
        'text-size': LABEL_PX,
        // A group never hides: it stands for landmarks that are not drawn on their own (t:381).
        'icon-allow-overlap': true,
        'text-allow-overlap': true,
      },
      paint: { 'text-color': tokens.ink },
    },
    {
      id: LANDMARK_LAYER.plaques,
      type: 'symbol',
      source: LANDMARK_SOURCE,
      filter: unclusteredFilter(undefined),
      layout: {
        'icon-image': [
          'step',
          ['zoom'],
          'plaque' satisfies IconName,
          PICTOGRAM_MIN_ZOOM,
          'plaque-dot' satisfies IconName,
        ],
        'icon-allow-overlap': true,
      },
      paint: { 'icon-opacity': 1 },
    },
    {
      id: LANDMARK_LAYER.focus,
      type: 'symbol',
      source: LANDMARK_SOURCE,
      filter: unclusteredFilter(undefined),
      layout: {
        'icon-image': 'plaque-focus' satisfies IconName,
        // The ring is invisible until focused, so it must neither hide nor push away anything.
        'icon-allow-overlap': true,
        'icon-ignore-placement': true,
      },
      paint: { 'icon-opacity': ['case', focused, 1, 0] },
    },
    {
      // A label that collides is dropped while its plaque, a layer of its own with icon-allow-overlap, stays.
      id: LANDMARK_LAYER.labels,
      type: 'symbol',
      source: LANDMARK_SOURCE,
      filter: unclusteredFilter(undefined),
      minzoom: LABEL_MIN_ZOOM,
      layout: {
        'text-field': title,
        'text-font': FONT_MEDIUM,
        'text-size': LABEL_PX,
        'text-variable-anchor': LABEL_ANCHORS,
        'text-radial-offset': LABEL_OFFSET_EM,
      },
      paint: { 'text-color': tokens.ink, ...halo },
    },
    {
      id: LANDMARK_LAYER.selectedPlaque,
      type: 'symbol',
      source: SELECTED_SOURCE,
      layout: { 'icon-image': 'plaque-selected' satisfies IconName, 'icon-allow-overlap': true },
    },
    {
      // The selected plaque's focus ring, like `landmark-focus`: its button stays in the focus list (spec §6.8).
      id: LANDMARK_LAYER.selectedFocus,
      type: 'symbol',
      source: SELECTED_SOURCE,
      layout: {
        'icon-image': 'plaque-selected-focus' satisfies IconName,
        'icon-allow-overlap': true,
        'icon-ignore-placement': true,
      },
      paint: { 'icon-opacity': ['case', focused, 1, 0] },
    },
    {
      // The top layer, so its label is placed first and wins every collision (t:1561).
      id: LANDMARK_LAYER.selectedLabel,
      type: 'symbol',
      source: SELECTED_SOURCE,
      layout: {
        'text-field': title,
        'text-font': FONT_SEMIBOLD,
        'text-size': SELECTED_LABEL_PX,
        'text-variable-anchor': LABEL_ANCHORS,
        'text-radial-offset': SELECTED_LABEL_OFFSET_EM,
      },
      paint: { 'text-color': tokens.ink, ...halo },
    },
  ];
}
