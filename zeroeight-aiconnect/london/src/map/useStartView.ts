// The start view (spec §6.5; t:1550): the URL's `view`, else its landmark at zoom 15, else its neighbourhood, else
// whole London, applied once with no animation. It waits for the landmarks when it needs their positions, and for
// the drawer's width when a landmark opens it, so the padding goes into the same jump and nothing slides.
import { useEffect } from 'react';
import { useLandmarks, useSeenBy } from '../api/queries';
import { useSession } from '../auth/useSession';
import { useOpenLandmark } from '../state/useOpenLandmark';
import { useUrlState } from '../state/useUrlState';
import type { Camera } from './interactions/camera';
import { cascadeTarget } from './interactions/cameraTarget';
import { useLandmarkPlacement } from './useLandmarkPlacement';

export function useStartView(camera: Camera, drawerWidth: number): void {
  const state = useUrlState();
  const signedIn = useSession() === 'signedIn';
  const openLandmark = useOpenLandmark();
  const landmarksStatus = useLandmarks().status;
  const onMap = useLandmarkPlacement()?.onMap;
  const seenBy = useSeenBy();
  // L-2m: a business of `Seen by` frames its landmarks at the start (cameraTarget.cascadeTarget).
  const seen =
    seenBy.kind === 'all'
      ? undefined
      : seenBy.kind === 'loading'
        ? 'loading'
        : seenBy.place.landmarkIds;

  useEffect(() => {
    // Signed out, or after a failed /points, no positions will come: the cascade goes on without them.
    const positionsComing = signedIn && landmarksStatus === 'pending';
    const target = cascadeTarget(state, onMap ?? (positionsComing ? undefined : []), seen);
    if (target === undefined) return;
    // The drawer's width arrives a frame after it mounts.
    const drawerComing = openLandmark !== undefined && drawerWidth === 0;
    if (drawerComing) return;
    camera.start(target);
  }, [camera, state, signedIn, openLandmark, landmarksStatus, onMap, drawerWidth, seen]);
}
