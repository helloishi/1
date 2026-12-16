// When a drawer level replaces another, the control that had focus (`Read full answer`, the crumb, or anything when
// Escape is pressed) is gone and focus falls back to the page. This puts it on the new level's heading instead, on
// the level's first render. Opening and closing the drawer are useFocusOnOpen's (spec §6.8).
import { useEffect, type RefObject } from 'react';

export function useFocusWhenLost(
  target: RefObject<HTMLElement | null>,
  focusWasInDrawer: boolean,
): void {
  useEffect(() => {
    if (focusWasInDrawer && document.activeElement === document.body) target.current?.focus();
  }, [target, focusWasInDrawer]);
}
