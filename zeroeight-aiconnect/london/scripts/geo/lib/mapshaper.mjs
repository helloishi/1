// Thin wrapper around mapshaper (https://github.com/mbloch/mapshaper),
// a pure-JavaScript GIS tool: it reads Shapefiles with their .prj,
// reprojects, clips, dissolves, simplifies and writes GeoJSON.
//
// A pipeline is a list of steps; each step is one mapshaper command with its
// arguments, exactly as on the mapshaper command line but without shell
// quoting, for example:
//
//   await runMapshaper([
//     ['-i', 'in.shp'],
//     ['-proj', 'wgs84'],
//     ['-o', 'out.geojson'],
//   ]);

import mapshaper from 'mapshaper';

import { COORDINATE_PRECISION, TILES } from '../config.mjs';

/** Run a pipeline that reads and writes files. */
export async function runMapshaper(steps) {
  await mapshaper.runCommands(['-quiet', ...steps.flat()]);
}

/**
 * Run a pipeline on in-memory inputs and return its outputs.
 *
 * @param {string[][]} steps
 * @param {Record<string, string>} inputs  file name → contents
 * @returns {Promise<Record<string, string>>} output file name → contents
 */
export async function applyMapshaper(steps, inputs) {
  const outputs = await mapshaper.applyCommands(['-quiet', ...steps.flat()], inputs);
  return Object.fromEntries(Object.entries(outputs).map(([name, data]) => [name, String(data)]));
}

/**
 * The "-o" step that writes one layer as a GeoJSON FeatureCollection with
 * rounded coordinates.
 *
 * @param {string} path
 * @param {{ target?: string, bbox?: boolean }} [options]
 *   target: layer to write (default: the current one);
 *   bbox:   add a GeoJSON `bbox` member to the collection.
 */
export function writeGeojson(path, { target, bbox = false } = {}) {
  return [
    '-o', path,
    'format=geojson',
    'geojson-type=FeatureCollection',
    `precision=${COORDINATE_PRECISION}`,
    'fix-geometry', // undo self-intersections that rounding can create
    ...(target ? [`target=${target}`] : []),
    ...(bbox ? ['bbox'] : []),
  ];
}

/**
 * The "-o" step that writes a tile source for the archive (L-2 spec §3.2): a work file, not
 * published, with coordinates finer than a z15 tile unit.
 *
 * @param {string} path
 */
export function writeTileSource(path) {
  return [
    '-o', path,
    'format=geojson',
    'geojson-type=FeatureCollection',
    `precision=${TILES.sourcePrecision}`,
    'fix-geometry',
  ];
}

/** "-i" step that reads several Shapefiles of one schema as one layer. */
export function readShapefiles(paths, layerName) {
  return [
    ['-i', ...paths, 'combine-files'],
    ['-merge-layers', 'force', `name=${layerName}`],
  ];
}
