// The focus ring on a plaque, a `Not asked yet` ring or the selected plaque (spec §6.8, t:1509; L-2 spec §2.10): while
// a landmark's focus-list button has focus, its feature gets feature-state `focus` on the source that draws it, which
// the ring layer's opacity follows (style/landmarks.ts), and its tooltip shows. A data reload is never needed (t:1559).

import type { MapLibreMap } from 'maplibre-gl';
import type { Id } from '../../api/model';
import {
  FOCUS_STATE,
  LANDMARK_SOURCE,
  NOT_ASKED_SOURCE,
  SELECTED_SOURCE,
} from '../style/landmarks';
import type { Pointer } from '../usePointedLandmark';
import type { PickedLandmark } from './pick';

export interface FocusRing {
  focus: (landmark: PickedLandmark) => void;
  blur: (landmark: PickedLandmark) => void;
  /**
   * Follows a new focus list: drops the ring when its landmark has left it (its button is gone, and with it the blur
   * event), and moves it when the landmark is drawn another way (a late /questions, a selection) or renamed.
   */
  keepOnly: (landmarks: readonly PickedLandmark[]) => void;
  clear: () => void;
}

/** A feature-state target: the landmark's id on the source that draws it. */
interface FocusTarget {
  source: string;
  id: Id;
}

export function createFocusRing(map: MapLibreMap, pointer: Pointer): FocusRing {
  // The focused landmark as its button knows it, and where `focus` set the state, so `clear` removes it there.
  let focused: { landmark: PickedLandmark; target: FocusTarget } | undefined;

  function clear(): void {
    if (focused === undefined) return;
    const { target } = focused;
    focused = undefined;
    pointer.unpoint('focus');
    if (hasSource(map, target.source)) map.removeFeatureState(target, FOCUS_STATE);
  }

  function focus(landmark: PickedLandmark): void {
    clear();
    const target = { source: sourceOf(landmark), id: landmark.id };
    focused = { landmark, target };
    if (hasSource(map, target.source)) map.setFeatureState(target, { [FOCUS_STATE]: true });
    pointer.point({ ...landmark, by: 'focus' });
  }

  return {
    focus,
    blur: (landmark) => {
      if (landmark.id === focused?.landmark.id) clear();
    },
    keepOnly: (landmarks) => {
      if (focused === undefined) return;
      const { id } = focused.landmark;
      const now = landmarks.find((landmark) => landmark.id === id);
      if (now === undefined) clear();
      // The list keeps its old entries while nothing changed, so a new entry means a new look, name or place.
      else if (now !== focused.landmark) focus(now);
    },
    clear,
  };
}

/** The source that draws the landmark: the selection has its own, `Not asked yet` too (style/landmarks.ts). */
function sourceOf(landmark: PickedLandmark): string {
  if (landmark.selected) return SELECTED_SOURCE;
  return landmark.notAsked ? NOT_ASKED_SOURCE : LANDMARK_SOURCE;
}

/**
 * Feature state needs the style: during a lost WebGL context and after the map is removed it has none, and MapLibre
 * would throw. A restored style is refilled by the data effects, and the next focus sets the ring again.
 */
function hasSource(map: MapLibreMap, source: string): boolean {
  return map.getSource(source) !== undefined;
}
