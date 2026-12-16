// L-2i C: zoom and drag of the Europe drawing — the mouse wheel and a pinch zoom about the pointer, one finger or the
// mouse drags, the + / − / Reset buttons and the keys (+ − zoom, arrows move, 0 resets) on the focusable frame. The
// view is in stage units (the stage is 1 × 1, so a resize keeps it): EuropeView turns it into the SVG's viewBox (so
// borders and the line keep their 1 px) and CSS variables on the stage (--s, --tx, --ty) that move the plaques and
// labels, which keep their size. A press that starts on a button (a plaque) is a click, never a drag.
import { useCallback, useEffect, useState, type KeyboardEvent } from 'react';
import { setCssVar } from '../../lib/cssVar';
import { HOME, PAN_SHARE, STEP, panBy, zoomAt, type ZoomView } from './europeZoom';

export interface EuropeZoom {
  view: ZoomView;
  zoomIn: () => void;
  zoomOut: () => void;
  reset: () => void;
  onKeyDown: (event: KeyboardEvent) => void;
}

/** `element`: the stage, once mounted (a callback ref's state, so the listeners attach when it appears). */
export function useEuropeZoom(element: HTMLElement | null): EuropeZoom {
  const [view, setView] = useState<ZoomView>(HOME);

  const zoomCentre = useCallback((factor: number) => {
    setView((v) => zoomAt(v, factor, 0.5, 0.5, 1, 1));
  }, []);

  useEffect(() => {
    if (element === null) return;
    setCssVar(element, '--s', String(view.s));
    setCssVar(element, '--tx', String(view.x));
    setCssVar(element, '--ty', String(view.y));
  }, [element, view]);

  useEffect(() => {
    if (element === null) return;
    const pointers = new Map<number, { x: number; y: number }>();
    /** A pointer in stage units (0…1 across, 0…1 down). */
    const local = (event: { clientX: number; clientY: number }) => {
      const box = element.getBoundingClientRect();
      return {
        x: (event.clientX - box.left) / (box.width || 1),
        y: (event.clientY - box.top) / (box.height || 1),
      };
    };
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      const at = local(event);
      setView((v) => zoomAt(v, Math.exp(-event.deltaY * 0.002), at.x, at.y, 1, 1));
    };
    const down = (event: PointerEvent) => {
      if (event.target instanceof Element && event.target.closest('button') !== null) return;
      element.setPointerCapture(event.pointerId);
      pointers.set(event.pointerId, local(event));
    };
    const move = (event: PointerEvent) => {
      const before = pointers.get(event.pointerId);
      if (before === undefined) return;
      const at = local(event);
      const other = [...pointers].find(([id]) => id !== event.pointerId)?.[1];
      if (other === undefined) {
        setView((v) => panBy(v, at.x - before.x, at.y - before.y, 1, 1));
      } else {
        // Pinch: the change in finger distance zooms about the point between them.
        const was = Math.hypot(before.x - other.x, before.y - other.y);
        const now = Math.hypot(at.x - other.x, at.y - other.y);
        if (was > 0) {
          const mid = { x: (at.x + other.x) / 2, y: (at.y + other.y) / 2 };
          setView((v) => zoomAt(v, now / was, mid.x, mid.y, 1, 1));
        }
      }
      pointers.set(event.pointerId, at);
    };
    const up = (event: PointerEvent) => {
      pointers.delete(event.pointerId);
    };
    element.addEventListener('wheel', wheel, { passive: false });
    element.addEventListener('pointerdown', down);
    element.addEventListener('pointermove', move);
    element.addEventListener('pointerup', up);
    element.addEventListener('pointercancel', up);
    return () => {
      element.removeEventListener('wheel', wheel);
      element.removeEventListener('pointerdown', down);
      element.removeEventListener('pointermove', move);
      element.removeEventListener('pointerup', up);
      element.removeEventListener('pointercancel', up);
    };
  }, [element]);

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.target !== event.currentTarget) return;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [PAN_SHARE, 0],
      ArrowRight: [-PAN_SHARE, 0],
      ArrowUp: [0, PAN_SHARE],
      ArrowDown: [0, -PAN_SHARE],
    };
    const by = moves[event.key];
    if (by !== undefined) setView((v) => panBy(v, by[0], by[1], 1, 1));
    else if (event.key === '+' || event.key === '=') zoomCentre(STEP);
    else if (event.key === '-') zoomCentre(1 / STEP);
    else if (event.key === '0') setView(HOME);
    else return;
    event.preventDefault();
  };

  return {
    view,
    zoomIn: () => {
      zoomCentre(STEP);
    },
    zoomOut: () => {
      zoomCentre(1 / STEP);
    },
    reset: () => {
      setView(HOME);
    },
    onKeyDown,
  };
}
