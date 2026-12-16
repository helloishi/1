// The shape language of the marks drawn at run time (L-2c §2.2 station marks, §2.4 Places to know pictograms): each
// mark is a few SVG path steps on a grid of CSS pixels, filled or stroked in one of three roles. The same steps draw
// the map image (runtimeIcons.ts, on a canvas) and the Display legend (inline SVG), so the two never drift apart.
// Colours are roles, never hex: the caller maps them to CSS tokens.

/** What a step is painted in: the mark itself, the light inside of an outlined mark, or the halo around the mark. */
export type ShapeRole = 'mark' | 'inside' | 'halo';

export interface ShapeStep {
  /** SVG path data on the shape's grid. */
  d: string;
  fill?: ShapeRole;
  stroke?: ShapeRole;
  /** Stroke width in CSS px; strokes have round caps and joins. */
  strokeWidth?: number;
}

export interface RuntimeShape {
  /** Size in CSS px, halo included. */
  width: number;
  height: number;
  steps: readonly ShapeStep[];
}

/** A rectangle as path data. */
export function rectPath(x: number, y: number, width: number, height: number): string {
  return `M${num(x)} ${num(y)}h${num(width)}v${num(height)}h${num(-width)}z`;
}

/** A square standing on its corner, centred on (cx, cy), `r` from the centre to each corner. */
export function diamondPath(cx: number, cy: number, r: number): string {
  return `M${num(cx)} ${num(cy - r)}L${num(cx + r)} ${num(cy)}L${num(cx)} ${num(cy + r)}L${num(cx - r)} ${num(cy)}z`;
}

/** Short decimals keep the path strings readable. */
function num(n: number): string {
  return String(Math.round(n * 100) / 100);
}
