// Spec §6.8: when the drawer opens, or shows another landmark, focus moves to its heading; when it closes, focus
// returns to the control that opened it (the search field, the map, a focus-list button) if focus was in the drawer
// and that control is still on the page. A page load has no opener, so a direct link moves nothing.
import { useLayoutEffect, type RefObject } from 'react';
import type { Id } from '../../../api/model';

export function useFocusOnOpen(
  drawer: RefObject<HTMLElement | null>,
  heading: RefObject<HTMLElement | null>,
  landmarkId: Id,
): void {
  // A layout effect, so the opener is read before the browser drops focus from controls hidden in the same update
  // (the narrow-width panel overlay closes as a landmark is chosen in it, spec §2.3).
  useLayoutEffect(() => {
    const root = drawer.current;
    const opener = document.activeElement;
    if (root === null || !(opener instanceof HTMLElement) || opener === document.body) return;
    heading.current?.focus({ preventScroll: true });

    return () => {
      // A focused control removed with the drawer leaves focus on the body; focus elsewhere is the user's choice.
      const focus = document.activeElement;
      const focusWasInDrawer = focus === document.body || root.contains(focus);
      if (focusWasInDrawer && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, [drawer, heading, landmarkId]);
}
