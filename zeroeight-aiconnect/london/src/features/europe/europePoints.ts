// The Europe view's geometry (L-2h spec §3, §4): reading geo/europe.json, Web Mercator into its viewBox (the same
// projection the geo build used, scripts/geo/layers/europe.mjs), and which of our points outside London lie in a drawn
// country. Pure but for `countryAt`, which asks the browser's canvas whether a point is inside a country's path.

import type { Id, Landmark } from '../../api/model';
import type { LngLat } from '../../lib/coordinates';

export interface EuropeCountry {
  /** Natural Earth ADM0_A3, e.g. `FRA`. */
  a3: string;
  name: string;
  /** SVG path data in the viewBox. */
  d: string;
}

export interface EuropeMap {
  width: number;
  height: number;
  /** x = k·(λ − lng0), y = k·(y0 − ln tan(π/4 + φ/2)), angles in radians. */
  proj: { lng0: number; y0: number; k: number };
  countries: EuropeCountry[];
}

export interface Projected {
  x: number;
  y: number;
}

/** A point of ours drawn on the Europe view. */
export interface EuropePoint {
  landmark: Landmark & { position: LngLat };
  at: Projected;
  /** The drawn country it lies in. */
  a3: string;
}

/**
 * The file as written by the geo build (our own static file, checked there), or undefined when it lacks the parts the
 * view needs. Countries are taken as written.
 */
export function readEuropeMap(json: unknown): EuropeMap | undefined {
  const file = json as Partial<{
    viewBox: [number, number];
    proj: EuropeMap['proj'];
    countries: EuropeCountry[];
  }> | null;
  const [width = 0, height = 0] = file?.viewBox ?? [];
  const proj = file?.proj;
  const countries = file?.countries;
  if (width <= 0 || height <= 0 || proj === undefined || !Array.isArray(countries)) {
    return undefined;
  }
  return { width, height, proj, countries };
}

/** Web Mercator into the viewBox. */
export function project({ lng, lat }: LngLat, proj: EuropeMap['proj']): Projected {
  const lambda = (lng * Math.PI) / 180;
  const phi = (lat * Math.PI) / 180;
  return {
    x: proj.k * (lambda - proj.lng0),
    y: proj.k * (proj.y0 - Math.log(Math.tan(Math.PI / 4 + phi / 2))),
  };
}

/** Inside the viewBox (a point beyond it is not drawn, whatever country it is in). */
export function inView({ x, y }: Projected, map: Pick<EuropeMap, 'width' | 'height'>): boolean {
  return x >= 0 && x <= map.width && y >= 0 && y <= map.height;
}

/**
 * The points of `outside` (Outside the map) that lie in a drawn country, by `countryAt`. A point with no position,
 * beyond the view or in a country not drawn stays only in Outside the map.
 */
export function europePoints(
  outside: readonly Landmark[],
  map: EuropeMap,
  countryAt: (at: Projected) => string | undefined,
): EuropePoint[] {
  const points: EuropePoint[] = [];
  for (const landmark of outside) {
    const { position } = landmark;
    if (position === null) continue;
    const at = project(position, map.proj);
    if (!inView(at, map)) continue;
    const a3 = countryAt(at);
    if (a3 !== undefined) points.push({ landmark: { ...landmark, position }, at, a3 });
  }
  return points;
}

/** Ids of the Europe points: the Outside the map rows that say `on the Europe map`. */
export function europeIds(points: readonly EuropePoint[]): ReadonlySet<Id> {
  return new Set(points.map((point) => point.landmark.id));
}

/** The browser's point-in-path test over the countries' paths (even-odd, so holes such as San Marino count). */
export function canvasCountryAt(
  countries: readonly EuropeCountry[],
): (at: Projected) => string | undefined {
  const context = document.createElement('canvas').getContext('2d');
  const paths = countries.map((country) => ({ a3: country.a3, path: new Path2D(country.d) }));
  return ({ x, y }) =>
    context === null
      ? undefined
      : paths.find(({ path }) => context.isPointInPath(path, x, y, 'evenodd'))?.a3;
}
