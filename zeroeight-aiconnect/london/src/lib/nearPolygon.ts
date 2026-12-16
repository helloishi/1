// Inside a (multi)polygon, and how far from its edge (L-2d §3.8: our landmarks within 250 m of a town centre). The same
// rules as the geo build's scripts/geo/lib/near-polygon.mjs: even-odd over every ring (holes count), distances in local
// flat metres around the point, far below 1 m off at these distances. Pure.

import { EARTH_RADIUS_M } from './geoDistance';
import type { LngLat } from './coordinates';

/** [lng, lat] rings: the outline first, then holes. */
export type Rings = readonly (readonly (readonly number[])[])[];

/** The polygons of a Polygon or MultiPolygon. */
export type PolygonList = readonly Rings[];

const RADIANS = Math.PI / 180;

export function isInside(point: LngLat, polygons: PolygonList): boolean {
  const { lng: x, lat: y } = point;
  let inside = false;
  for (const rings of polygons) {
    for (const ring of rings) {
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
        const [xi = 0, yi = 0] = ring[i] ?? [];
        const [xj = 0, yj = 0] = ring[j] ?? [];
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
      }
    }
  }
  return inside;
}

/** The shortest distance in metres from the point to any edge, holes included. */
export function edgeDistanceMetres(point: LngLat, polygons: PolygonList): number {
  const metresPerLat = EARTH_RADIUS_M * RADIANS;
  const metresPerLng = metresPerLat * Math.cos(point.lat * RADIANS);
  const flat = (position: readonly number[]): [number, number] => [
    ((position[0] ?? 0) - point.lng) * metresPerLng,
    ((position[1] ?? 0) - point.lat) * metresPerLat,
  ];
  let best = Infinity;
  for (const rings of polygons) {
    for (const ring of rings) {
      for (let i = 1; i < ring.length; i += 1) {
        const a = ring[i - 1];
        const b = ring[i];
        if (a !== undefined && b !== undefined) best = Math.min(best, toSegment(flat(a), flat(b)));
      }
    }
  }
  return best;
}

/** 0 inside the polygons, else the distance to the nearest edge, in metres. */
export function distanceToArea(point: LngLat, polygons: PolygonList): number {
  return isInside(point, polygons) ? 0 : edgeDistanceMetres(point, polygons);
}

/** Distance from the origin to the segment a–b, in flat metres. */
function toSegment([ax, ay]: [number, number], [bx, by]: [number, number]): number {
  const dx = bx - ax;
  const dy = by - ay;
  const lengthSquared = dx * dx + dy * dy;
  const t =
    lengthSquared === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / lengthSquared));
  return Math.hypot(ax + t * dx, ay + t * dy);
}
