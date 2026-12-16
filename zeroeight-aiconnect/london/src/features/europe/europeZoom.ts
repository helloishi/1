// L-2i C (docs/L-2h-europe-spec.md "L-2i"): light zoom and drag of the Europe drawing. A view is a scale and an
// offset of the drawing in stage units (the hook uses a 1 × 1 stage; w and h are kept for clarity and tests); the drawing always covers the stage (no empty margin), from 1× to MAX_SCALE.
// Pure: the view's maths. The wheel, pointer, button and key handling is in useEuropeZoom.

export interface ZoomView {
  /** Scale, 1 = the whole of Europe. */
  s: number;
  /** Offset of the drawing's top-left corner from the stage's, in stage units (≤ 0). */
  x: number;
  y: number;
}

export const HOME: ZoomView = { s: 1, x: 0, y: 0 };
export const MAX_SCALE = 6;
/** One button press or key: zoom in or out by this factor. */
export const STEP = 1.5;
/** One arrow key: move by this share of the stage. */
export const PAN_SHARE = 0.15;

/** Zooms by `factor` keeping the stage point (px, py) still; clamped. */
export function zoomAt(
  view: ZoomView,
  factor: number,
  px: number,
  py: number,
  w: number,
  h: number,
): ZoomView {
  const s = Math.min(MAX_SCALE, Math.max(1, view.s * factor));
  const k = s / view.s;
  return clampView({ s, x: px - (px - view.x) * k, y: py - (py - view.y) * k }, w, h);
}

/** Moves the drawing by (dx, dy); clamped. */
export function panBy(view: ZoomView, dx: number, dy: number, w: number, h: number): ZoomView {
  return clampView({ s: view.s, x: view.x + dx, y: view.y + dy }, w, h);
}

/** Keeps the drawing over the whole stage: x in [w(1 − s), 0], y likewise. */
export function clampView(view: ZoomView, w: number, h: number): ZoomView {
  const clamp = (v: number, min: number) => Math.min(0, Math.max(min, v));
  return { s: view.s, x: clamp(view.x, w * (1 - view.s)), y: clamp(view.y, h * (1 - view.s)) };
}
