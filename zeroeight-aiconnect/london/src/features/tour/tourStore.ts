// The tour's open state, shared by its button above the map and its card on the map (L-2c §4.3): memory only, never
// in the URL (the URL is the TZ's parameter list). `exhausted`: the card said `Not enough answers yet for a tour.`,
// so the button hides for the rest of the page.
import { useSyncExternalStore } from 'react';
import { createStore } from '../../lib/store';

interface TourState {
  open: boolean;
  exhausted: boolean;
}

const tour = createStore<TourState>({ open: false, exhausted: false });

export function startTour(): void {
  tour.set({ ...tour.get(), open: true });
}

export function endTour(): void {
  if (tour.get().open) tour.set({ ...tour.get(), open: false });
}

/** Hides the button for the rest of the page (the card stays until Exit). */
export function exhaustTour(): void {
  if (!tour.get().exhausted) tour.set({ ...tour.get(), exhausted: true });
}

export function useTourState(): TourState {
  return useSyncExternalStore(tour.subscribe, tour.get);
}
