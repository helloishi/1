// The five `Places to know` pictograms (L-2c §2.4): our own line glyphs, 14 px, a 1.25 px stroke in --ink-3 on a
// 1.5 px --bg halo, with no container, so a pictogram never looks like a plaque or a place mark. Each is drawn on a
// 14 × 14 grid, then moved inside the halo's margin. PROPOSED (needs owner): the drawings.

import type { SightKind } from '../../state/sights';
import type { RuntimeShape, ShapeStep } from './runtimeShapes';

const GLYPH_PX = 14;
const STROKE_PX = 1.25;
const HALO_PX = 1.5;
/** Room for the halo on every side of the 14 px grid. */
const MARGIN_PX = 2;

/** The drawings on the 14 × 14 grid, one path each. */
const GLYPHS: Readonly<Record<SightKind, string>> = {
  // A pediment over three columns on a base.
  museum: 'M1.5 5L7 1.5L12.5 5Z M3.5 7V11 M7 7V11 M10.5 7V11 M1.5 12.5H12.5',
  // A proscenium: the frame, a curtain swag across its top and the two drapes falling at its sides.
  theatre:
    'M1.5 12.5V1.5H12.5V12.5 M1.5 1.5Q4.25 6 7 1.5Q9.75 6 12.5 1.5 M1.5 1.5Q5 7 3.5 12.5 M12.5 1.5Q9 7 10.5 12.5',
  // An arch under a deck line.
  bridge: 'M0.75 5H13.25 M1.5 12Q7 1.5 12.5 12 M4 5V8 M10 5V8',
  // A tree: a soft crown on a short trunk (no royal insignia; no cross bar, so it never reads as ♀).
  park: 'M7 1.5C9.75 1.5 11.25 3.5 10.75 5.75C12.5 6.5 12.25 9.75 9.5 9.75H4.5C1.75 9.75 1.5 6.5 3.25 5.75C2.75 3.5 4.25 1.5 7 1.5Z M7 9.75V12.75',
  // A scalloped awning over a counter.
  market:
    'M1.5 2H12.5V4.5Q11.13 6.5 9.75 4.5Q8.38 6.5 7 4.5Q5.63 6.5 4.25 4.5Q2.88 6.5 1.5 4.5Z M2.5 6.5V12.5 M11.5 6.5V12.5 M2.5 9.5H11.5 M1.5 12.5H12.5',
};

/** The map image name of a pictogram. */
export type SightIconName = `sight-${SightKind}`;

export function sightIconName(kind: SightKind): SightIconName {
  return `sight-${kind}`;
}

/** The shape MapLibre asks for by image name; undefined when it is not a pictogram. */
export function sightShapeFor(name: string): RuntimeShape | undefined {
  const match = /^sight-(museum|theatre|bridge|park|market)$/.exec(name);
  return match === null ? undefined : sightShape(match[1] as SightKind);
}

/** The halo first (the same path, wider, in the halo colour), then the line itself. */
export function sightShape(kind: SightKind): RuntimeShape {
  const d = translatePath(GLYPHS[kind], MARGIN_PX);
  const steps: ShapeStep[] = [
    { d, stroke: 'halo', strokeWidth: STROKE_PX + 2 * HALO_PX },
    { d, stroke: 'mark', strokeWidth: STROKE_PX },
  ];
  const side = GLYPH_PX + 2 * MARGIN_PX;
  return { width: side, height: side, steps };
}

/**
 * Moves the glyph inside the halo's margin: adds `by` to every coordinate of the path. The glyphs above use only
 * absolute M, L, H, V, Q and C commands, whose numbers are all coordinates.
 */
function translatePath(d: string, by: number): string {
  return d.replace(/([MLHVQC])([^MLHVQCZz]*)/g, (_all, command: string, args: string) => {
    const shifted = args
      .trim()
      .split(/[\s,]+/)
      .filter(Boolean)
      .map((value) => Number(value) + by);
    return `${command}${shifted.join(' ')} `;
  });
}
