// AI magnets' state (L-2e spec §4.13): a module store in memory until the page reloads, so a finished read survives
// the left panel's overlay closing and the 30-minute query cache; nothing is persisted or sent anywhere.
import { useSyncExternalStore } from 'react';
import { createStore } from '../../lib/store';
import type { LandmarkRead } from './model/magnets';

export type MagnetEnd = 'done' | 'stopped' | 'capped' | 'failed';

export interface MagnetProgress {
  /** Landmarks planned (T) and read so far (r). */
  total: number;
  read: number;
  /** Analysed answers read so far. */
  answers: number;
  reads: readonly LandmarkRead[];
  /** The period read, as words: `19 Oct–17 Nov 2026`. */
  period: string;
}

export type MagnetState =
  | { kind: 'idle' }
  | ({ kind: 'running' } & MagnetProgress)
  | ({ kind: 'finished'; end: MagnetEnd } & MagnetProgress);

const IDLE: MagnetState = { kind: 'idle' };

export const magnetStore = createStore<MagnetState>(IDLE);

export function useMagnetState(): MagnetState {
  return useSyncExternalStore(magnetStore.subscribe, magnetStore.get);
}
