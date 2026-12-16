// Straight-line distance between two positions on a sphere of the mean Earth radius (haversine). It ranks and labels
// the nearest landmarks with questions (L-2 spec §2.10, t:1832), and its radius draws the walking rings (§2.9,
// lib/geoCircle.ts); positions are /points lat/lng (c:90-91). Shared by both, so its API stays put (L-2 spec §9.2).

import type { LngLat } from './coordinates';

/** The mean Earth radius in metres (IUGG), one value for distances and rings so the two always agree. */
export const EARTH_RADIUS_M = 6_371_008.8;

/** Great-circle distance from a to b in metres: about 0.5 % off the true ellipsoid, enough for `≈` and 10 m steps. */
export function distanceMetres(a: LngLat, b: LngLat): number {
  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);
  const halfDLat = (lat2 - lat1) / 2;
  const halfDLng = toRadians(b.lng - a.lng) / 2;

  const h = Math.sin(halfDLat) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(halfDLng) ** 2;

  // Rounding can lift h a hair above 1 for points on opposite sides of the Earth, where asin would give NaN.
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}
