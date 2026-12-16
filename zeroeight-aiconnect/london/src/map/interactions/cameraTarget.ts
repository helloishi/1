// Where the camera should go, decided without touching the map: the start-view cascade the URL describes (also used
// on Back/Forward), a selected landmark, a neighbourhood's landmarks, whole London (spec §6.5, §4.4; t:1550, O-16).
// interactions/camera.ts turns a target into a MapLibre move.

import type { Id } from '../../api/model';
import type { LngLatBox } from '../../lib/coordinates';
import type { CameraView, UrlState } from '../../state/urlSchema';
import { LANDMARK_ZOOM, SELECTION_ZOOM } from '../cameraConstants';
import type { PlacedLandmark } from '../frame';

export type CameraTarget =
  /** A centre and zoom: a `view` from the URL, a landmark, a group to expand. */
  | { kind: 'view'; view: CameraView }
  /** The box around a neighbourhood's placed landmarks (t:264; the outline needs №7). */
  | { kind: 'district'; box: LngLatBox }
  /** The 33 boroughs (t:254). */
  | { kind: 'london' };

export interface MoveOptions {
  /** false = an instant jump, as for the start view (t:1550). */
  animate: boolean;
  /** Marks the move as the user's, so `view` is written after it (spec §6.5). */
  userMove: boolean;
}

// Every camera move says whether it is the user's. Only the user's moves write `view` (spec §6.5); moveEvents.ts
// carries the same mark on raw MapLibre calls such as the zoom buttons.

/** The start view: an instant jump that writes nothing (t:1550). */
export const START: MoveOptions = { animate: false, userMove: false };
/** An animated move that writes nothing: following the URL (Back/Forward, a reset) or `Whole London`. */
export const FOLLOW: MoveOptions = { animate: true, userMove: false };
/** An animated move for the user's own choice (a landmark, a neighbourhood, a group): `view` is written after it. */
export const USER_CHOICE: MoveOptions = { animate: true, userMove: true };

export const WHOLE_LONDON: CameraTarget = { kind: 'london' };

/**
 * The camera a URL describes: its `view`, else the selected landmark at zoom 15, else the neighbourhood's
 * landmarks, else whole London. undefined while the landmarks it needs have not loaded yet.
 */
export function cascadeTarget(
  state: UrlState,
  onMap: readonly PlacedLandmark[] | undefined,
  seenBy?: SeenLandmarks,
): CameraTarget | undefined {
  if (state.view !== undefined) return { kind: 'view', view: state.view };
  if (state.anchor === undefined && state.hood === undefined) {
    // L-2m: `Seen by` one business frames its landmarks; while its lists load, the start waits.
    if (seenBy === undefined) return WHOLE_LONDON;
    if (seenBy === 'loading' || onMap === undefined) return undefined;
    return landmarksTarget(seenBy, onMap) ?? WHOLE_LONDON;
  }
  if (onMap === undefined) return undefined;

  const landmark = state.anchor === undefined ? undefined : findLandmark(state.anchor, onMap);
  if (landmark !== undefined) return pointTarget(landmark, LANDMARK_ZOOM);
  const district = state.hood === undefined ? undefined : districtTarget(state.hood, onMap);
  return district ?? WHOLE_LONDON;
}

/** A landmark picked in the app: the camera flies to it, keeping the zoom within 15–17 (O-16). */
export function selectionTarget(landmark: PlacedLandmark, currentZoom: number): CameraTarget {
  const zoom = Math.min(Math.max(currentZoom, SELECTION_ZOOM.min), SELECTION_ZOOM.max);
  return pointTarget(landmark, zoom);
}

/** The box around a neighbourhood's placed landmarks; undefined when it has none on the map. */
export function districtTarget(
  districtId: Id,
  onMap: readonly PlacedLandmark[],
): CameraTarget | undefined {
  const positions = onMap
    .filter((landmark) => landmark.districtId === districtId)
    .map((landmark) => landmark.position);
  if (positions.length === 0) return undefined;
  const lngs = positions.map((position) => position.lng);
  const lats = positions.map((position) => position.lat);
  return {
    kind: 'district',
    box: [Math.min(...lngs), Math.min(...lats), Math.max(...lngs), Math.max(...lats)],
  };
}

/**
 * L-2m: the landmarks of `Seen by` one business (their ids), 'loading' while its lists load, undefined for all
 * landmarks.
 */
export type SeenLandmarks = ReadonlySet<Id> | 'loading' | undefined;

/** L-2m: the box around these placed landmarks, as for a neighbourhood; undefined when none is on the map. */
export function landmarksTarget(
  ids: ReadonlySet<Id>,
  onMap: readonly PlacedLandmark[],
): CameraTarget | undefined {
  const placed = onMap.filter((landmark) => ids.has(landmark.id));
  const [only] = placed;
  if (only === undefined) return undefined;
  // One landmark: its own view at the start zoom, not a box of no size.
  if (placed.length === 1) return pointTarget(only, LANDMARK_ZOOM);
  const lngs = placed.map((landmark) => landmark.position.lng);
  const lats = placed.map((landmark) => landmark.position.lat);
  return {
    kind: 'district',
    box: [Math.min(...lngs), Math.min(...lats), Math.max(...lngs), Math.max(...lats)],
  };
}

export function findLandmark(id: Id, onMap: readonly PlacedLandmark[]): PlacedLandmark | undefined {
  return onMap.find((landmark) => landmark.id === id);
}

function pointTarget(landmark: PlacedLandmark, zoom: number): CameraTarget {
  return { kind: 'view', view: { lng: landmark.position.lng, lat: landmark.position.lat, zoom } };
}
