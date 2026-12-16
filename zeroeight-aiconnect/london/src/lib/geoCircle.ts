// A circle on the sphere: the positions at one distance around a centre, by the spherical destination formula with the
// radius lib/geoDistance.ts measures with, so a ring and a distance always agree. It draws the walking-distance rings
// (L-2 spec §2.9; t:414, t:418: straight lines, not walking routes). Pure.

import type { LngLat } from './coordinates';
import { EARTH_RADIUS_M } from './geoDistance';

/**
 * A closed ring of `steps` vertices at `radiusM` metres from `center`, clockwise from due north, with the first
 * vertex repeated at the end (steps + 1 positions). About 0.5 % off the true ellipsoid, enough for `≈`.
 */
export function circle(center: LngLat, radiusM: number, steps: number): LngLat[] {
  const angularDistance = radiusM / EARTH_RADIUS_M;
  const ring: LngLat[] = [];
  for (let step = 0; step < steps; step += 1) {
    const bearing = (2 * Math.PI * step) / steps;
    ring.push(destination(center, angularDistance, bearing));
  }
  const first = ring[0];
  if (first !== undefined) ring.push(first);
  return ring;
}

/** The position reached from `from` on a great circle: `angularDistance` in radians, `bearing` clockwise from north. */
function destination(from: LngLat, angularDistance: number, bearing: number): LngLat {
  const lat1 = toRadians(from.lat);
  const lng1 = toRadians(from.lng);
  const sinLat2 =
    Math.sin(lat1) * Math.cos(angularDistance) +
    Math.cos(lat1) * Math.sin(angularDistance) * Math.cos(bearing);
  const lat2 = Math.asin(sinLat2);
  const lng2 =
    lng1 +
    Math.atan2(
      Math.sin(bearing) * Math.sin(angularDistance) * Math.cos(lat1),
      Math.cos(angularDistance) - Math.sin(lat1) * sinLat2,
    );
  return { lng: toDegrees(lng2), lat: toDegrees(lat2) };
}

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

function toDegrees(radians: number): number {
  return (radians * 180) / Math.PI;
}
