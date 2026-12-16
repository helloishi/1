// Reads landmarks and groups back from what the map has drawn: what a pointer is over (hover, click) and which
// single landmarks are in view (the focus list). Groups carry MapLibre's cluster fields; landmarks the properties
// of style/landmarks.ts; `Not asked yet` rings are picked in a box around the pointer (L-2 §2.10). Spec §6.5, §6.8.

import type { MapGeoJSONFeature, MapLibreMap, PointLike } from 'maplibre-gl';
import type { Id, LandmarkState } from '../../api/model';
import { notAskedTitle } from '../../state/seenByTitle';
import { copy } from '../../copy/en';
import type { LngLat } from '../../lib/coordinates';
import { LANDMARK_LAYER, SELECTED_SOURCE } from '../style/landmarks';

export interface PickedLandmark {
  kind: 'landmark';
  id: Id;
  title: string | null;
  position: LngLat;
  /** No geo question (L-2 spec §2.10): its tooltip and focus-list name say `Not asked yet`. */
  notAsked: boolean;
  /** Drawn as the selection, on its own source (style/landmarks.ts): the focus ring goes there. */
  selected: boolean;
}

export interface PickedGroup {
  kind: 'group';
  clusterId: number;
  position: LngLat;
}

/** A pointer position on the map, in CSS pixels from its top left corner (MapMouseEvent.point). */
export interface ScreenPoint {
  x: number;
  y: number;
}

/** Top first: the selected plaque sits above the others, which sit above the groups. */
const POINTABLE_LAYERS = [
  LANDMARK_LAYER.selectedPlaque,
  LANDMARK_LAYER.plaques,
  LANDMARK_LAYER.groups,
];
const PLAQUE_LAYERS = [LANDMARK_LAYER.selectedPlaque, LANDMARK_LAYER.plaques];
const RING_LAYERS = [LANDMARK_LAYER.notAskedRing];

/**
 * A not-asked ring answers within this many px on each side of the pointer: a 24 px target, as t:1518 gives places.
 * PROPOSED (needs owner), O-51.
 */
export const NOT_ASKED_HIT_PX = 12;

/**
 * Not-asked rings join the focus list from z14 only. At z12–13 they stay click-only, like grouped plaques, so a
 * central view puts no dozens of stops before Display and the zoom buttons (t:898; L-2 spec §2.10). PROPOSED (needs
 * owner), O-51.
 */
const RINGS_IN_FOCUS_LIST_MIN_ZOOM = 14;

/** The name a picked landmark gets in its tooltip and its focus-list button. */
export function pickedName(landmark: PickedLandmark): string {
  const title = landmark.title ?? copy.landmark.untitled;
  return landmark.notAsked ? notAskedTitle(title) : title;
}

/**
 * What a click or hover at a screen point is on: the plaque or group under it, the top one if several overlap; else
 * the not-asked ring nearest to it within NOT_ASKED_HIT_PX. Dots below z12 are never picked (t:376 "без клика").
 */
export function pickAt(
  map: MapLibreMap,
  point: ScreenPoint,
): PickedLandmark | PickedGroup | undefined {
  const under = map.queryRenderedFeatures([point.x, point.y], { layers: POINTABLE_LAYERS });
  for (const feature of under) {
    const picked = toPicked(feature);
    if (picked !== undefined) return picked;
  }
  return ringNear(map, point);
}

/**
 * The single landmarks drawn in the part of the map the drawer leaves visible, each once: the plaques in reading
 * order (north to south, then west to east; spec §6.8), then from z14 the not-asked rings in the same order.
 */
export function landmarksInView(map: MapLibreMap): PickedLandmark[] {
  const { clientWidth, clientHeight } = map.getContainer();
  const visibleWidth = clientWidth - (map.getPadding().right ?? 0);
  if (visibleWidth <= 0) return [];

  const box: [PointLike, PointLike] = [
    [0, 0],
    [visibleWidth, clientHeight],
  ];
  const plaques = landmarksIn(map, box, PLAQUE_LAYERS);
  if (map.getZoom() < RINGS_IN_FOCUS_LIST_MIN_ZOOM) return plaques;

  const listed = new Set(plaques.map((landmark) => landmark.id));
  const rings = landmarksIn(map, box, RING_LAYERS).filter((ring) => !listed.has(ring.id));
  return [...plaques, ...rings];
}

/** The landmarks of these layers inside a screen box, each once, in reading order. */
function landmarksIn(
  map: MapLibreMap,
  box: [PointLike, PointLike],
  layers: readonly string[],
): PickedLandmark[] {
  const byId = new Map<Id, PickedLandmark>();
  for (const feature of map.queryRenderedFeatures(box, { layers: [...layers] })) {
    const picked = toPicked(feature);
    if (picked?.kind === 'landmark') byId.set(picked.id, picked);
  }
  return [...byId.values()].sort(
    (a, b) => b.position.lat - a.position.lat || a.position.lng - b.position.lng,
  );
}

/** The not-asked ring closest to the point among those whose centre is within NOT_ASKED_HIT_PX of it on each side. */
function ringNear(map: MapLibreMap, point: ScreenPoint): PickedLandmark | undefined {
  const box: [PointLike, PointLike] = [
    [point.x - NOT_ASKED_HIT_PX, point.y - NOT_ASKED_HIT_PX],
    [point.x + NOT_ASKED_HIT_PX, point.y + NOT_ASKED_HIT_PX],
  ];
  let nearest: { landmark: PickedLandmark; distancePx: number } | undefined;
  for (const landmark of landmarksIn(map, box, RING_LAYERS)) {
    const at = map.project([landmark.position.lng, landmark.position.lat]);
    const dx = Math.abs(at.x - point.x);
    const dy = Math.abs(at.y - point.y);
    // The query also returns a ring that only touches the box, which would widen the 24 px target by its radius.
    if (dx > NOT_ASKED_HIT_PX || dy > NOT_ASKED_HIT_PX) continue;
    const distancePx = Math.hypot(dx, dy);
    if (nearest === undefined || distancePx < nearest.distancePx) {
      nearest = { landmark, distancePx };
    }
  }
  return nearest?.landmark;
}

function toPicked(feature: MapGeoJSONFeature): PickedLandmark | PickedGroup | undefined {
  if (feature.geometry.type !== 'Point') return undefined;
  const [lng, lat] = feature.geometry.coordinates;
  if (lng === undefined || lat === undefined) return undefined;
  const position = { lng, lat };

  const properties: Record<string, unknown> = feature.properties;
  if (typeof properties.cluster_id === 'number') {
    return { kind: 'group', clusterId: properties.cluster_id, position };
  }
  if (typeof properties.id !== 'number') return undefined;
  const title = typeof properties.title === 'string' ? properties.title : null;
  const notAsked = properties.state === ('notAsked' satisfies LandmarkState);
  const selected = feature.source === SELECTED_SOURCE;
  return { kind: 'landmark', id: properties.id, title, position, notAsked, selected };
}
