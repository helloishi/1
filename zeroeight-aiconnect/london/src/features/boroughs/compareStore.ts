// Whether the Compare two boroughs sheet is open (L-2e §4.7): component memory in effect, like `How we count`, shared
// between the link in the left panel and the host in the layout. Never in the URL.
import { useSyncExternalStore } from 'react';
import { createStore } from '../../lib/store';

const open = createStore(false);

/** Where focus goes back on close: the link that opened it (a click does not focus a button in every browser). */
let returnTarget: HTMLElement | null = null;

export function openCompare(opener: HTMLElement | null): void {
  returnTarget = opener;
  open.set(true);
}

export function closeCompare(): void {
  open.set(false);
}

/** Focus back to the link: called by the sheet once its modal <dialog> is closed (focus cannot leave it before). */
export function returnFocusFromCompare(): void {
  if (returnTarget?.isConnected === true) returnTarget.focus({ preventScroll: true });
  returnTarget = null;
}

export function useCompareOpen(): boolean {
  return useSyncExternalStore(open.subscribe, open.get);
}
