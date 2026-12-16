// Where a town centre's card appears (L-2d §3.8, §3.9): in the map's top-left corner, under the line above the map,
// while a card is open; docked at the bottom of the window, above the drawer, when the visible map is narrower than
// the card (the tour card's rule). The card's code is its own chunk, loaded on the first open. The card and the tour
// card are never open together: starting the tour closes this one (opening this one ends the tour, townCentreStore).
import { lazy, Suspense, useEffect } from 'react';
import { useElementWidth } from '../../hooks/useElementWidth';
import { useTourState } from '../tour/tourStore';
import { closeTownCentre, useOpenTownCentre } from './townCentreStore';
import styles from './TownCentreSlot.module.css';

const TownCentreCard = lazy(async () => ({
  default: (await import('./TownCentreCard')).TownCentreCard,
}));

/** Narrower than the card (its --tour-w, 320 px), the corner cannot hold it: it docks, as the tour card does. */
const CARD_MIN_CORNER_PX = 320;

export function TownCentreSlot() {
  const open = useOpenTownCentre();
  const tourOpen = useTourState().open;
  const [slotRef, width] = useElementWidth();

  useEffect(() => {
    if (tourOpen) closeTownCentre();
  }, [tourOpen]);

  return (
    <div ref={slotRef} className={styles.slot}>
      {open !== undefined && width > 0 && (
        <Suspense fallback={null}>
          <TownCentreCard open={open} docked={width < CARD_MIN_CORNER_PX} />
        </Suspense>
      )}
    </div>
  );
}
