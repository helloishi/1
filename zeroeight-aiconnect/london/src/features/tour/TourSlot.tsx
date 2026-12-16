// Where the tour card appears (L-2c §4.3): in the map's control row, bottom-left above `Display`, while the tour is
// open; docked at the bottom of the window when the visible map is too narrow for it. The card's code is its own chunk, loaded on the first click of the tour button (§5.3).
import { lazy, Suspense } from 'react';
import { useTourState } from './tourStore';

const TourCard = lazy(async () => ({ default: (await import('./TourCard')).TourCard }));

export interface TourSlotProps {
  /** The width of the map's corner the card would stand in (MapControls measures it). */
  cornerWidth: number;
  className?: string;
}

/**
 * Narrower than this, the corner cannot hold the card (its --tour-w, 320 px): it docks at the bottom of the window,
 * above the drawer (TourCard). Below 456 px the drawer covers the whole map, so on a phone it is always docked.
 */
const TOUR_CARD_MIN_CORNER_PX = 320;

export function TourSlot({ cornerWidth, className }: TourSlotProps) {
  const { open } = useTourState();
  if (!open) return null;
  return (
    <Suspense fallback={null}>
      <TourCard docked={cornerWidth < TOUR_CARD_MIN_CORNER_PX} className={className} />
    </Suspense>
  );
}
