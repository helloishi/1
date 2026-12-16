// How far a point is from a line (L-2e §4.9: base map streets within 1 km of a landmark): the shortest distance to
// any segment, in local flat metres around the point, as lib/nearPolygon.ts measures; far below 1 m off at 1 km. Pure.
import type { LngLat } from './coordinates';
import { EARTH_RADIUS_M } from './geoDistance';

const RADIANS = Math.PI / 180;

/** [lng, lat] positions of each line. */
export type Lines = readonly (readonly (readonly number[])[])[];

export function lineDistanceMetres(point: LngLat, lines: Lines): number {
  const metresPerLat = EARTH_RADIUS_M * RADIANS;
  const metresPerLng = metresPerLat * Math.cos(point.lat * RADIANS);
  const flat = (position: readonly number[]): [number, number] => [
    ((position[0] ?? 0) - point.lng) * metresPerLng,
    ((position[1] ?? 0) - point.lat) * metresPerLat,
  ];
  let best = Infinity;
  for (const line of lines) {
    const first = line[0];
    if (line.length === 1 && first !== undefined) best = Math.min(best, Math.hypot(...flat(first)));
    for (let i = 1; i < line.length; i += 1) {
      const a = line[i - 1];
      const b = line[i];
      if (a !== undefined && b !== undefined) best = Math.min(best, toSegment(flat(a), flat(b)));
    }
  }
  return best;
}

/** Distance from the origin to the segment a–b, in flat metres. */
function toSegment([ax, ay]: [number, number], [bx, by]: [number, number]): number {
  const dx = bx - ax;
  const dy = by - ay;
  const length = dx * dx + dy * dy;
  const t = length === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / length));
  return Math.hypot(ax + t * dx, ay + t * dy);
}
