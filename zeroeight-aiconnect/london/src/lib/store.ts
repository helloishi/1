// One value that changes over time, outside React: get() returns the same snapshot until set() changes it, which is
// what useSyncExternalStore needs. The session, the announcements and the WebGL state are stores.
import { createEmitter } from './emitter';

export interface Store<T> {
  get: () => T;
  /** Notifies subscribers only when the value really changes (Object.is). */
  set: (next: T) => void;
  subscribe: (listener: () => void) => () => void;
}

export function createStore<T>(initial: T): Store<T> {
  let value = initial;
  const changes = createEmitter();
  return {
    get: () => value,
    set: (next) => {
      if (Object.is(next, value)) return;
      value = next;
      changes.emit();
    },
    subscribe: changes.subscribe,
  };
}
