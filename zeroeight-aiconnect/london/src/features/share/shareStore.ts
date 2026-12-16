// What `Share ▾` has open (L-2e §4.10): nothing, the postcard dialog or the print sheet; in memory, not in the URL.
// Start code, shared by the menu in the header and the host in the layout, so it stays tiny. It also holds the way to
// ask the map for a picture: the map chunk (MapScene) provides it, so the export chunks never import map code and the
// map's own chunk is not split by them.
import { useSyncExternalStore } from 'react';
import type { LngLat } from '../../lib/coordinates';
import { createStore } from '../../lib/store';

export type ShareOpen = 'none' | 'postcard' | 'print';

const open = createStore<ShareOpen>('none');

/** Where focus goes back when the dialog or the print closes: the `Share` button. */
let returnTarget: HTMLElement | null = null;

export function openShare(what: Exclude<ShareOpen, 'none'>, opener: HTMLElement | null): void {
  returnTarget = opener;
  open.set(what);
}

export function closeShare(): void {
  open.set('none');
}

/**
 * Focus back to `Share`, when it is still on the page: called by the dialog or the sheet as it unmounts, once a modal
 * <dialog> is closed (focus cannot leave it before).
 */
export function returnFocusFromShare(): void {
  if (returnTarget?.isConnected === true) returnTarget.focus({ preventScroll: true });
  returnTarget = null;
}

export function useShareOpen(): ShareOpen {
  return useSyncExternalStore(open.subscribe, open.get);
}

// ---------------------------------------------------------------- the map's picture (map/snapshot.ts)

/** The day map around a landmark, and the extra credits of the layers it shows (map/creditLines.ts). */
export interface MapPicture {
  canvas: HTMLCanvasElement;
  extraCredits: readonly string[];
}

export type MapPictureTaker = (position: LngLat, aspect: number) => Promise<MapPicture | undefined>;

let pictureTaker: MapPictureTaker | undefined;

/** Called by the map while it is ready; returns the cleanup for an effect. */
export function provideMapPicture(taker: MapPictureTaker): () => void {
  pictureTaker = taker;
  return () => {
    if (pictureTaker === taker) pictureTaker = undefined;
  };
}

/** undefined when there is no map (it cannot be drawn on this device) or the picture failed. */
export function takeMapPicture(position: LngLat, aspect: number): Promise<MapPicture | undefined> {
  return pictureTaker === undefined ? Promise.resolve(undefined) : pictureTaker(position, aspect);
}
