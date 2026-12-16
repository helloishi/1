// Is a point inside a (multi)polygon, and how far is it from the polygon's edge? For the town centre counts (L-2d
// spec §3.3): a register row counts when it is inside a boundary or within 50 m of its edge. Pure.
//
// Distances are measured in local flat metres around the point (an equirectangular projection at the point's
// latitude): over 50 m in London its error is far below a millimetre per metre, well under 1 m.

/** Mean Earth radius in metres (IUGG), as lib/points.mjs. */
const EARTH_RADIUS_M = 6_371_008.8;
const RADIANS = Math.PI / 180;

/**
 * The polygons of a Polygon or MultiPolygon geometry, each as rings of [lng, lat] (the first ring the outline, the
 * others holes).
 *
 * @param {{ type: string, coordinates: number[][][] | number[][][][] }} geometry
 * @returns {number[][][][]}
 */
export function polygonsOf(geometry) {
  if (geometry.type === 'Polygon') return [geometry.coordinates];
  if (geometry.type === 'MultiPolygon') return geometry.coordinates;
  throw new Error(`Not a polygon: ${geometry.type}`);
}

/**
 * Even-odd test over every ring of every polygon: inside an outline and outside its holes. A point exactly on an edge
 * may go either way, which does not matter here: it is 0 m from the edge.
 *
 * @param {number[]} point  [lng, lat]
 * @param {{ type: string, coordinates: unknown }} geometry  Polygon or MultiPolygon
 */
export function isInside([x, y], geometry) {
  let inside = false;
  for (const polygon of polygonsOf(geometry)) {
    for (const ring of polygon) {
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
        const [xi, yi] = ring[i];
        const [xj, yj] = ring[j];
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
      }
    }
  }
  return inside;
}

/**
 * The shortest distance in metres from the point to any edge of the geometry (holes included).
 *
 * @param {number[]} point  [lng, lat]
 * @param {{ type: string, coordinates: unknown }} geometry  Polygon or MultiPolygon
 */
export function edgeDistanceMetres(point, geometry) {
  const toMetres = localMetres(point);
  let best = Infinity;
  for (const polygon of polygonsOf(geometry)) {
    for (const ring of polygon) {
      for (let i = 1; i < ring.length; i += 1) {
        best = Math.min(best, segmentDistance(toMetres(ring[i - 1]), toMetres(ring[i])));
      }
    }
  }
  return best;
}

/** The distance in metres from the point to the segment a–b (all [lng, lat]). */
export function segmentDistanceMetres(point, a, b) {
  const toMetres = localMetres(point);
  return segmentDistance(toMetres(a), toMetres(b));
}

/** True when the point is inside the geometry or within `metres` of its edge. */
export function isWithin(point, geometry, metres) {
  return isInside(point, geometry) || edgeDistanceMetres(point, geometry) <= metres;
}

/** A function from [lng, lat] to flat [x, y] metres with the point at the origin. */
function localMetres([lng0, lat0]) {
  const metresPerDegreeLat = EARTH_RADIUS_M * RADIANS;
  const metresPerDegreeLng = metresPerDegreeLat * Math.cos(lat0 * RADIANS);
  return ([lng, lat]) => [(lng - lng0) * metresPerDegreeLng, (lat - lat0) * metresPerDegreeLat];
}

/** Distance from the origin to the segment a–b, all in flat metres. */
function segmentDistance([ax, ay], [bx, by]) {
  const dx = bx - ax;
  const dy = by - ay;
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / lengthSquared));
  return Math.hypot(ax + t * dx, ay + t * dy);
}

/**
 * A bounding box around a geometry, grown by `metres` on every side, as [west, south, east, north]: a quick test
 * before the exact ones.
 */
export function grownBbox(geometry, metres) {
  let [west, south, east, north] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const polygon of polygonsOf(geometry)) {
    for (const [lng, lat] of polygon[0]) {
      west = Math.min(west, lng);
      east = Math.max(east, lng);
      south = Math.min(south, lat);
      north = Math.max(north, lat);
    }
  }
  const dLat = metres / (EARTH_RADIUS_M * RADIANS);
  const dLng = dLat / Math.cos(((south + north) / 2) * RADIANS);
  return [west - dLng, south - dLat, east + dLng, north + dLat];
}
