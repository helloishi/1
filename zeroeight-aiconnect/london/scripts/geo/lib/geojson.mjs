// Small helpers for GeoJSON objects.

import { COORDINATE_PRECISION } from '../config.mjs';

/** Round a coordinate to the output precision (5 decimals, about 1 m), for the files built here. */
export function roundCoordinate(value) {
  const factor = Math.round(1 / COORDINATE_PRECISION); // 100000 (1 / 0.00001 is not exact)
  return Math.round(value * factor) / factor;
}

/**
 * A FeatureCollection as text in mapshaper's layout (one feature per line), for the label files
 * this build writes itself (stations, water labels), so every file in public/geo reads alike.
 */
export function featureCollectionText(features) {
  const lines = features.map((feature) => JSON.stringify(feature)).join(',\n');
  return `{"type":"FeatureCollection", "features": [\n${lines}\n]}`;
}

/** Call `visit([lng, lat])` for every position of a geometry. */
export function forEachPosition(geometry, visit) {
  if (!geometry) return;
  if (geometry.type === 'GeometryCollection') {
    geometry.geometries.forEach((g) => forEachPosition(g, visit));
    return;
  }
  walk(geometry.coordinates, visit);
}

function walk(coordinates, visit) {
  if (typeof coordinates[0] === 'number') {
    visit(coordinates);
  } else {
    coordinates.forEach((c) => walk(c, visit));
  }
}

/**
 * Bounding box of a FeatureCollection.
 *
 * @returns {[number, number, number, number]} [west, south, east, north]
 */
export function bboxOf(collection) {
  const box = [Infinity, Infinity, -Infinity, -Infinity];
  for (const feature of collection.features) {
    forEachPosition(feature.geometry, ([lng, lat]) => {
      box[0] = Math.min(box[0], lng);
      box[1] = Math.min(box[1], lat);
      box[2] = Math.max(box[2], lng);
      box[3] = Math.max(box[3], lat);
    });
  }
  return box;
}

/** Number of positions in a FeatureCollection. */
export function countPositions(collection) {
  let count = 0;
  for (const feature of collection.features) {
    forEachPosition(feature.geometry, () => count++);
  }
  return count;
}

/** Round every number of a bbox, for stable output. */
export function roundBbox(bbox, decimals = 5) {
  const factor = 10 ** decimals;
  return bbox.map((value) => Math.round(value * factor) / factor);
}
