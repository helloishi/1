// The base map's street names around the open landmark (L-2e spec §4.9), shared by the map, which reads them from its
// tiles, and the drawer's Words tab, which matches them against the answers. A module store in memory, per landmark;
// nothing is kept beyond the page.
import { useSyncExternalStore } from 'react';
import type { Id } from '../../api/model';
import { createStore } from '../../lib/store';

export type StreetNames =
  /** The map has not read the tiles around this landmark yet. */
  | { kind: 'pending' }
  /** No map here (no WebGL): nothing can be read. */
  | { kind: 'noMap' }
  /**
   * `names`: street names within the radius; `notStreets`: landmark and station names the map knows, never counted
   * as streets; `simple`: the fallback map, main roads only.
   */
  | { kind: 'ready'; names: readonly string[]; notStreets: readonly string[]; simple: boolean };

const PENDING: StreetNames = { kind: 'pending' };

const store = createStore<ReadonlyMap<Id, StreetNames>>(new Map());

export function setStreetNames(landmarkId: Id, names: StreetNames): void {
  const next = new Map(store.get());
  next.set(landmarkId, names);
  store.set(next);
}

export function useStreetNames(landmarkId: Id | undefined): StreetNames {
  const all = useSyncExternalStore(store.subscribe, store.get);
  return landmarkId === undefined ? PENDING : (all.get(landmarkId) ?? PENDING);
}
