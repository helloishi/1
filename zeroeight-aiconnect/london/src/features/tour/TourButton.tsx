// `Take a 2-minute tour` in the line above the map (L-2c §4.3; H §2 I31): signed in, while nothing is open, when at
// least three of the tour's landmarks are on the map. Deciding this loads no answers: /points is enough (per-landmark
// loading stays the rule until the click, t:1216). Hidden while the tour runs and, after `Not enough answers yet`,
// for the rest of the page.
import { useMemo } from 'react';
import { useSession } from '../../auth/useSession';
import { copy } from '../../copy/en';
import { useLandmarkPlacement } from '../../map/useLandmarkPlacement';
import { useOpenLandmark } from '../../state/useOpenLandmark';
import { Button } from '../../ui/Button';
import { Separator } from '../../ui/Separator';
import { resolveStops } from './tourStops';
import { startTour, useTourState } from './tourStore';
import { TOUR_MIN_STOPS, TOUR_STOPS } from './tours';
import styles from './TourButton.module.css';

export function TourButton() {
  const signedIn = useSession() === 'signedIn';
  const landmarkOpen = useOpenLandmark() !== undefined;
  const { open, exhausted } = useTourState();
  const placement = useLandmarkPlacement();
  const stopCount = useMemo(
    () => resolveStops(TOUR_STOPS, placement?.onMap ?? []).length,
    [placement],
  );

  if (!signedIn || landmarkOpen || open || exhausted || stopCount < TOUR_MIN_STOPS) return null;
  return (
    <>
      <Separator />
      <Button variant="text" className={styles.button} onClick={startTour}>
        {copy.tour.button}
      </Button>
    </>
  );
}
