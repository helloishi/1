// Which town centre's card is open, and which centre the mouse or the keyboard points at (L-2d §3.7–§3.9). Memory
// only, never in the URL, like About and the tour. Opening a card ends the tour: the two cards are never open
// together (TownCentreSlot closes this one when the tour starts).
import { useSyncExternalStore } from 'react';
import type { LngLat } from '../../lib/coordinates';
import { createStore } from '../../lib/store';
import { endTour } from '../tour/tourStore';

export interface OpenCard {
  /** The centre the card shows. */
  id: number;
  /** Every centre at the place it was opened from, smallest first; the others are the card's `Also here:`. */
  here: readonly number[];
}

const card = createStore<OpenCard | undefined>(undefined);

/** Where focus goes back to when the card closes with focus in it: the focus-list button that opened it. */
let returnTo: HTMLElement | null = null;

/** Opens the card on `here[0]`, or on `id` when given. `opener`: the keyboard button to give focus back to. */
export function openTownCentre(here: readonly number[], id = here[0], opener?: HTMLElement): void {
  if (id === undefined) return;
  endTour();
  returnTo = opener ?? null;
  card.set({ id, here });
}

/** `Also here:` switches the card to another centre of the same place. */
export function showTownCentre(id: number): void {
  const open = card.get();
  if (open !== undefined && open.id !== id) card.set({ ...open, id });
}

export function closeTownCentre(): void {
  if (card.get() !== undefined) card.set(undefined);
}

/** The button that opened the card by keyboard, if it is still on the page; read once on close. */
export function takeReturnTarget(): HTMLElement | null {
  const target = returnTo?.isConnected === true ? returnTo : null;
  returnTo = null;
  return target;
}

export function getOpenTownCentre(): OpenCard | undefined {
  return card.get();
}

export function useOpenTownCentre(): OpenCard | undefined {
  return useSyncExternalStore(card.subscribe, card.get);
}

// ---------------------------------------------------------------- the pointed centre (hover or focus)

export interface PointedCentre {
  id: number;
  by: 'hover' | 'focus';
  /**
   * Hover: the pointer's place, where the tooltip shows (a big centre's label point is often off screen; review of
   * 2 Dec 2026). Focus: absent, the tooltip sits at the label point, which the focus list keeps in view.
   */
  at?: LngLat;
}

const pointed = createStore<PointedCentre | undefined>(undefined);

export function pointTownCentre(next: PointedCentre): void {
  const current = pointed.get();
  const moved = current?.at?.lng !== next.at?.lng || current?.at?.lat !== next.at?.lat;
  if (current?.id !== next.id || current.by !== next.by || moved) pointed.set(next);
}

/** Ends the pointing of that kind; the other kind's stays. */
export function unpointTownCentre(by: PointedCentre['by']): void {
  if (pointed.get()?.by === by) pointed.set(undefined);
}

export function usePointedTownCentre(): PointedCentre | undefined {
  return useSyncExternalStore(pointed.subscribe, pointed.get);
}
