// While a card is docked at the bottom of the window (the tour card, L-2c §4.3; a town centre's card, L-2d §3.9), the
// drawer keeps the card's height and its gap to the window's edge free at its own bottom: the card sets
// --tour-dock-h on the root, which Layout.module.css reads. The two cards are never open together, so they share it.
import { useEffect, type RefObject } from 'react';
import { clearCssVar, px, setCssVar } from '../lib/cssVar';

/** The room the docked card needs at the drawer's bottom, read by Layout.module.css. */
const DOCK_HEIGHT_VAR = '--tour-dock-h';

export function useDockRoom(card: RefObject<HTMLElement | null>, docked: boolean): void {
  useEffect(() => {
    const element = card.current;
    const root = document.documentElement;
    if (!docked || element === null) return;
    const observer = new ResizeObserver(() => {
      const gap = parseFloat(getComputedStyle(element).insetBlockEnd) || 0;
      setCssVar(
        root,
        DOCK_HEIGHT_VAR,
        px(Math.ceil(element.getBoundingClientRect().height + 2 * gap)),
      );
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      clearCssVar(root, DOCK_HEIGHT_VAR);
    };
  }, [card, docked]);
}
