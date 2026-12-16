// A minimal event emitter: listeners subscribe, emit() calls each in turn. The module-level stores (lib/store.ts) and
// the URL module's change events are built on it, so no file hand-writes its own listener set.

export interface Emitter<E> {
  emit: (event: E) => void;
  /** Returns the function that unsubscribes, as useSyncExternalStore expects. */
  subscribe: (listener: (event: E) => void) => () => void;
}

export function createEmitter<E = void>(): Emitter<E> {
  const listeners = new Set<(event: E) => void>();
  return {
    emit: (event) => {
      for (const listener of listeners) listener(event);
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
