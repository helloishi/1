// The focus ring for the focus list's buttons (interactions/focusRing.ts), dropped when its landmark leaves the
// list and when the list unmounts (spec §6.8).
import type { MapLibreMap } from 'maplibre-gl';
import { useEffect, useMemo } from 'react';
import { createFocusRing, type FocusRing } from './interactions/focusRing';
import type { PickedLandmark } from './interactions/pick';
import type { Pointer } from './usePointedLandmark';

export function useFocusRing(
  map: MapLibreMap,
  pointer: Pointer,
  landmarks: readonly PickedLandmark[],
): FocusRing {
  const ring = useMemo(() => createFocusRing(map, pointer), [map, pointer]);
  useEffect(() => {
    ring.keepOnly(landmarks);
  }, [ring, landmarks]);
  useEffect(() => ring.clear, [ring]);
  return ring;
}
