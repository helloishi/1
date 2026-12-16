// Closes the Display popover when the user acts outside it (L-2 spec §2.8 "Closing"): a pointerdown, or focus moving
// to an element, outside `container`, which holds both the button and the panel. Focus stays where the user put it,
// and a pointerdown on the button itself is inside, so the button's own click closes the popover once.
import { useEffect, useRef, type RefObject } from 'react';

export function useCloseOutside(
  container: RefObject<HTMLElement | null>,
  open: boolean,
  close: () => void,
): void {
  const latestClose = useRef(close);
  useEffect(() => {
    latestClose.current = close;
  });

  useEffect(() => {
    const inside = container.current;
    if (!open || inside === null) return;

    const onPointerDown = (event: PointerEvent): void => {
      if (!event.composedPath().includes(inside)) latestClose.current();
    };

    // No relatedTarget: the window lost focus, or a click landed on plain text, which the pointer rule judges.
    const onFocusOut = (event: FocusEvent): void => {
      const next = event.relatedTarget;
      if (next instanceof Node && !inside.contains(next)) latestClose.current();
    };

    // Capture: no handler of the map can hide a pointerdown from this one.
    document.addEventListener('pointerdown', onPointerDown, true);
    inside.addEventListener('focusout', onFocusOut);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      inside.removeEventListener('focusout', onFocusOut);
    };
  }, [container, open]);
}
