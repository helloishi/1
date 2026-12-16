// The map frame: the bounding box of Greater London grown by a margin.
// All layers are clipped to it and the app uses it as MapLibre `maxBounds`.

import { bboxOf } from './geojson.mjs';
import { applyMapshaper } from './mapshaper.mjs';

const METRES_PER_DEGREE_OF_LATITUDE = 111_320;
const DECIMALS = 5;

/**
 * Grow a WGS84 bbox by `marginMetres` on every side.
 *
 * @param {[number, number, number, number]} bbox  [west, south, east, north]
 * @param {number} marginMetres
 */
export function frameAround([west, south, east, north], marginMetres) {
  const dLat = marginMetres / METRES_PER_DEGREE_OF_LATITUDE;
  // A degree of longitude is shortest at the northern edge; measuring the
  // margin there makes it at least `marginMetres` wide everywhere.
  const northEdge = north + dLat;
  const dLng = marginMetres / (METRES_PER_DEGREE_OF_LATITUDE * Math.cos((northEdge * Math.PI) / 180));

  const factor = 10 ** DECIMALS;
  return [
    Math.floor((west - dLng) * factor) / factor,
    Math.floor((south - dLat) * factor) / factor,
    Math.ceil((east + dLng) * factor) / factor,
    Math.ceil(northEdge * factor) / factor,
  ];
}

/**
 * The same box in British National Grid metres (EPSG:27700): the bbox of
 * the reprojected rectangle, with its edges densified so curves count.
 */
export async function toBritishNationalGrid([west, south, east, north]) {
  const rectangle = {
    type: 'FeatureCollection',
    features: [{
      type: 'Feature',
      properties: { name: 'frame' },
      geometry: {
        type: 'Polygon',
        coordinates: [[[west, south], [east, south], [east, north], [west, north], [west, south]]],
      },
    }],
  };

  const outputs = await applyMapshaper(
    [
      ['-i', 'frame.json'],
      ['-proj', 'EPSG:27700', 'densify'],
      ['-o', 'frame.json', 'format=geojson', 'geojson-type=FeatureCollection'],
    ],
    { 'frame.json': JSON.stringify(rectangle) },
  );
  return bboxOf(JSON.parse(outputs['frame.json']));
}

/** The frame as the "-clip" argument mapshaper expects. */
export function clipArgument(frame) {
  return `bbox=${frame.join(',')}`;
}
