// Whether the `How we count` sheet is open (L-2c §4.7): component memory in effect, like About (L1 O-31), but shared,
// because three links open the one sheet (the header, the drawer's footer and the Neighbourhood lines). Never in the
// URL: the URL is the TZ's parameter list.
import { useSyncExternalStore } from 'react';
import { createStore } from '../../lib/store';

const open = createStore(false);

/** The section to scroll to when the sheet opens (L-2d §3.8: the card's link opens `Town centres`); read once. */
let section: string | undefined;

/** `heading`: open the sheet at the section with this heading. */
export function openMethodology(heading?: string): void {
  section = heading;
  open.set(true);
}

/** The section the sheet should open at, if any; cleared once read. */
export function takeMethodologySection(): string | undefined {
  const target = section;
  section = undefined;
  return target;
}

export function closeMethodology(): void {
  open.set(false);
}

export function useMethodologyOpen(): boolean {
  return useSyncExternalStore(open.subscribe, open.get);
}
