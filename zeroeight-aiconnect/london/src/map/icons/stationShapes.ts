// The station marks (L-2c §2.2): neutral bars and diamonds by mode, three sizes by tier. No TfL colours, roundel or
// National Rail arrow (TfL brand terms; O-15), and no circle or square: plaques are squares (t:357), not-asked
// landmarks circles, and L-2b's place marks circle, square and empty circle.
//   rail (National Rail, Overground, Elizabeth line): a filled bar
//   tube (Underground): an outlined bar
//   lrt (DLR): an outlined diamond; tram: a filled diamond
//   multi (more than one kind of train): a filled bar over an outlined bar
// Every mark sits on a 1 px halo in --surface, so it reads cleanly over track. PROPOSED (needs owner): the sizes.

import type { ExpressionSpecification } from '@maplibre/maplibre-gl-style-spec';
import type { StationSymbol, StationTier } from '../style/stations';
import { diamondPath, rectPath, type RuntimeShape, type ShapeStep } from './runtimeShapes';

/**
 * Bar width × height and the diamond's size (corner to corner) per tier, in CSS px. Spec §2.2 proposed bars of
 * 12×5, 10×4 and 8×3; the bars here are 1 px taller and the diamonds a little larger, so an outlined mark keeps a
 * visible inside on a 1× screen (at 8×3 the Tube's outline closed up, and a small diamond read as a dot).
 */
const TIER_SIZE = {
  1: { barW: 12, barH: 6, stackH: 4, diamond: 11 },
  2: { barW: 10, barH: 5, stackH: 3.5, diamond: 10 },
  3: { barW: 8, barH: 4, stackH: 3, diamond: 9 },
} as const satisfies Record<StationTier, object>;

/** The outline of the outlined bar and diamond, in CSS px. */
const OUTLINE_PX = 1.25;
/** The halo around each mark, in CSS px. */
const HALO_PX = 1;

/** From z16 each mark grows by 2 px in width (L-2c §2.2): MapLibre scales the image by this factor. */
export const STATION_ICON_GROW_AT_ZOOM = 16;
const GROWTH_PX = 2;

export function stationIconGrowth(tier: StationTier): number {
  const { barW } = TIER_SIZE[tier];
  return (barW + GROWTH_PX) / barW;
}

/** The map image name of a mark: `station-rail-1`, `station-tube-3`… */
export type StationIconName = `station-${StationSymbol}-${StationTier}`;

/** The image name as a style expression, from the feature's `symbol`. */
export function stationIconName(
  symbol: ExpressionSpecification,
  tier: StationTier,
): ExpressionSpecification {
  return ['concat', 'station-', symbol, `-${String(tier)}`];
}

/** Parses an image name MapLibre asks for; undefined when it is not a station mark. */
export function stationShapeFor(name: string): RuntimeShape | undefined {
  const match = /^station-(rail|tube|lrt|tram|multi)-([123])$/.exec(name);
  if (match === null) return undefined;
  return stationShape(match[1] as StationSymbol, Number(match[2]) as StationTier);
}

export function stationShape(symbol: StationSymbol, tier: StationTier): RuntimeShape {
  const size = TIER_SIZE[tier];
  switch (symbol) {
    case 'rail':
      return bars(size.barW, [{ height: size.barH, outlined: false }]);
    case 'tube':
      return bars(size.barW, [{ height: size.barH, outlined: true }]);
    case 'multi':
      return bars(size.barW, [
        { height: size.stackH, outlined: false },
        { height: size.stackH, outlined: true },
      ]);
    case 'lrt':
      return diamond(size.diamond, true);
    case 'tram':
      return diamond(size.diamond, false);
  }
}

interface Bar {
  height: number;
  outlined: boolean;
}

/** One bar, or a stack of bars touching, each filled or outlined, on one halo. */
function bars(width: number, stack: readonly Bar[]): RuntimeShape {
  const height = stack.reduce((sum, bar) => sum + bar.height, 0);
  const steps: ShapeStep[] = [
    { d: rectPath(0, 0, width + 2 * HALO_PX, height + 2 * HALO_PX), fill: 'halo' },
  ];
  let y = HALO_PX;
  for (const bar of stack) {
    steps.push({ d: rectPath(HALO_PX, y, width, bar.height), fill: 'mark' });
    if (bar.outlined) {
      const inset = OUTLINE_PX;
      steps.push({
        d: rectPath(HALO_PX + inset, y + inset, width - 2 * inset, bar.height - 2 * inset),
        fill: 'inside',
      });
    }
    y += bar.height;
  }
  return { width: width + 2 * HALO_PX, height: height + 2 * HALO_PX, steps };
}

/** A diamond on its halo; outlined or filled. */
function diamond(size: number, outlined: boolean): RuntimeShape {
  const side = size + 2 * HALO_PX * Math.SQRT2;
  const c = side / 2;
  const r = size / 2;
  const steps: ShapeStep[] = [
    { d: diamondPath(c, c, r + HALO_PX * Math.SQRT2), fill: 'halo' },
    { d: diamondPath(c, c, r), fill: 'mark' },
  ];
  if (outlined) steps.push({ d: diamondPath(c, c, r - OUTLINE_PX * Math.SQRT2), fill: 'inside' });
  return { width: side, height: side, steps };
}
