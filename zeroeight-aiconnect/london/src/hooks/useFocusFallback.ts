// Stable places focus can go when the control that had it disappears and there is no opener to give it back to
// (the tour card's Exit or Escape, L-2c §4.3): the open drawer's heading if a drawer is open, else the line above the
// map. Each place is registered by the component that owns it, so whoever moves focus needs no other feature's DOM.
import { useEffect, type RefObject } from 'react';

export type FocusFallback = 'drawerHeading' | 'phraseLine';

/** First found wins. */
const ORDER: readonly FocusFallback[] = ['drawerHeading', 'phraseLine'];

const targets = new Map<FocusFallback, RefObject<HTMLElement | null>>();

/** Registers `ref` as the place of `kind` while the component is on the page. */
export function useFocusFallback(kind: FocusFallback, ref: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    targets.set(kind, ref);
    return () => {
      if (targets.get(kind) === ref) targets.delete(kind);
    };
  }, [kind, ref]);
}

/** Moves focus to the first registered place that is on the page. */
export function focusFallback(): void {
  for (const kind of ORDER) {
    const element = targets.get(kind)?.current;
    if (element?.isConnected) {
      element.focus({ preventScroll: true });
      return;
    }
  }
}
