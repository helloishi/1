// How the camera answers a URL change (spec §6.5, §4.4), pure. Back/Forward replay the start cascade. A newly chosen
// landmark or neighbourhood is flown to as a user move that writes `view`. A URL left with no camera at all (no view,
// landmark or neighbourhood, as after the title's full reset, t:236) shows whole London.

import type { Id } from '../../api/model';
import type { UrlState } from '../../state/urlSchema';
import type { UrlChange } from '../../state/urlState';
import type { PlacedLandmark } from '../frame';
import {
  cascadeTarget,
  districtTarget,
  findLandmark,
  FOLLOW,
  landmarksTarget,
  selectionTarget,
  USER_CHOICE,
  WHOLE_LONDON,
  type CameraTarget,
  type MoveOptions,
} from './cameraTarget';

export interface CameraMove {
  target: CameraTarget;
  options: MoveOptions;
}

export interface CameraNow {
  zoom: number;
  showsWholeLondon: boolean;
}

export function urlCameraMove(
  change: UrlChange,
  onMap: readonly PlacedLandmark[] | undefined,
  now: CameraNow,
  /** L-2m: the landmarks of a business of `Seen by`, by its /places id; undefined while unknown. */
  businessLandmarks?: (placeId: Id) => ReadonlySet<Id> | undefined,
): CameraMove | undefined {
  const { cause, previous, current } = change;

  if (cause === 'pop') {
    const target = cascadeTarget(current, onMap);
    return target && { target, options: FOLLOW };
  }

  if (current.anchor !== undefined && current.anchor !== previous.anchor) {
    // A landmark outside the map has no position: its drawer opens and the camera stays (spec §2.2).
    const landmark = onMap && findLandmark(current.anchor, onMap);
    return landmark && { target: selectionTarget(landmark, now.zoom), options: USER_CHOICE };
  }

  // L-2m: a business chosen in `Seen by` frames its landmarks; `All landmarks` leaves the camera where it is.
  if (current.as !== undefined && current.as !== previous.as) {
    const ids = businessLandmarks?.(current.as);
    const target = ids && onMap && landmarksTarget(ids, onMap);
    if (target) return { target, options: USER_CHOICE };
  }

  if (current.hood !== undefined && current.hood !== previous.hood) {
    const target = onMap && districtTarget(current.hood, onMap);
    return target && { target, options: USER_CHOICE };
  }

  if (!describesCamera(current) && describesCamera(previous) && !now.showsWholeLondon) {
    return { target: WHOLE_LONDON, options: FOLLOW };
  }
  return undefined;
}

/** Whether a reload of this URL would open anywhere but whole London (spec §4.5). */
function describesCamera(state: UrlState): boolean {
  return state.view !== undefined || state.anchor !== undefined || state.hood !== undefined;
}
