// Tests for lib/near-polygon.mjs (L-2d spec §5.1): inside, a hole, a multipolygon, 49 and 51 m from an edge.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { edgeDistanceMetres, isInside, isWithin } from './near-polygon.mjs';

/** Metres → degrees at 51.5° N, the same flat model the module uses. */
const LAT_PER_M = 1 / ((6_371_008.8 * Math.PI) / 180);
const LNG_PER_M = LAT_PER_M / Math.cos((51.5 * Math.PI) / 180);

/** A square `size` metres wide with its south-west corner at [lng, lat]. */
function square([lng, lat], size) {
  const e = lng + size * LNG_PER_M;
  const n = lat + size * LAT_PER_M;
  return [[lng, lat], [e, lat], [e, n], [lng, n], [lng, lat]];
}

const ORIGIN = [-0.13, 51.5];
const outer = square(ORIGIN, 1000);
const hole = square([ORIGIN[0] + 400 * LNG_PER_M, ORIGIN[1] + 400 * LAT_PER_M], 200);
const polygon = { type: 'Polygon', coordinates: [outer] };
const withHole = { type: 'Polygon', coordinates: [outer, hole] };
const at = (east, north) => [ORIGIN[0] + east * LNG_PER_M, 51.5 + north * LAT_PER_M];

test('a point in the middle is inside, one beyond the edge is not', () => {
  assert.equal(isInside(at(500, 500), polygon), true);
  assert.equal(isInside(at(1100, 500), polygon), false);
});

test('a point in a hole is outside, and the hole edge counts as an edge', () => {
  assert.equal(isInside(at(500, 500), withHole), false);
  assert.ok(Math.abs(edgeDistanceMetres(at(500, 500), withHole) - 100) < 0.5);
  assert.equal(isInside(at(300, 300), withHole), true);
});

test('a multipolygon: inside either part', () => {
  const far = square([ORIGIN[0] + 3000 * LNG_PER_M, ORIGIN[1]], 100);
  const multi = { type: 'MultiPolygon', coordinates: [[outer], [far]] };
  assert.equal(isInside(at(3050, 50), multi), true);
  assert.equal(isInside(at(2000, 50), multi), false);
});

test('49 m from an edge is near, 51 m is not', () => {
  assert.ok(Math.abs(edgeDistanceMetres(at(1049, 500), polygon) - 49) < 0.5);
  assert.equal(isWithin(at(1049, 500), polygon, 50), true);
  assert.equal(isWithin(at(1051, 500), polygon, 50), false);
  assert.equal(isWithin(at(500, -49), polygon, 50), true);
  assert.equal(isWithin(at(500, -51), polygon, 50), false);
});
