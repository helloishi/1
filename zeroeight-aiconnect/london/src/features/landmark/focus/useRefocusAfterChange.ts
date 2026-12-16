// Inside one drawer level, a control can remove itself: a Questions row opens the Answers tab, `Show 30 days` and
// `Remove …` replace the empty state, a chip that empties the slice swaps the tab body. Focus then falls back to the
// page; after every render this puts it on `target` (the open tab's panel) instead, so Tab goes on from there (§6.8).
import { useEffect, type RefObject } from 'react';

export function useRefocusAfterChange(
  target: RefObject<HTMLElement | null>,
  focusWasInDrawer: boolean,
): void {
  // No dependency list on purpose: any render can be the one that removed the focused control.
  useEffect(() => {
    if (focusWasInDrawer && document.activeElement === document.body) target.current?.focus();
  });
}
