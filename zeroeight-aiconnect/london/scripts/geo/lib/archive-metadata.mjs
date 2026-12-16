// The archive's JSON metadata and its manifest.json entry (L-2 spec §3.4): name, the credit line,
// the source-layers with their zooms and fields, and the two libraries that cut the tiles.

import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { ARCHIVE, TILES } from '../config.mjs';
import { creditLine } from './attribution.mjs';

const TILE_LIBRARIES = ['@maplibre/geojson-vt', '@maplibre/vt-pbf'];

/**
 * @param {string} year  for the credit line
 * @param {Record<string, { minzoom: number, maxzoom: number }>} zooms  per source-layer
 */
export async function archiveMetadata(year, zooms) {
  const versions = [];
  for (const name of TILE_LIBRARIES) versions.push(`${name} ${await packageVersion(name)}`);
  return {
    name: ARCHIVE.name,
    attribution: creditLine(year),
    vector_layers: Object.entries(TILES.layers).map(([id, fields]) => ({
      id,
      ...zooms[id],
      fields,
    })),
    generator: versions.join(', '),
  };
}

/**
 * The manifest's `archive` entry. `zoomBytes`: the stored (gzip) bytes of every tile of each zoom.
 *
 * @param {{ file: string, bytes: number, sha256: string }} written
 * @param {Array<{ z: number, data: Buffer }>} tiles
 * @param {Record<string, { minzoom: number, maxzoom: number }>} zooms
 * @param {number[]} frame
 */
export function manifestEntry(written, tiles, zooms, frame) {
  const zoomBytes = {};
  for (let z = TILES.minZoom; z <= TILES.maxZoom; z++) zoomBytes[z] = 0;
  for (const tile of tiles) zoomBytes[tile.z] += tile.data.length;

  return {
    file: written.file,
    bytes: written.bytes,
    sha256: written.sha256,
    minzoom: TILES.minZoom,
    maxzoom: TILES.maxZoom,
    bounds: frame,
    layers: Object.fromEntries(Object.entries(TILES.layers).map(([id, fields]) => [id, {
      ...zooms[id],
      properties: Object.keys(fields),
    }])),
    zoomBytes,
  };
}

/** The installed version of a package: the nearest package.json above its entry file. */
async function packageVersion(name) {
  let dir = dirname(fileURLToPath(import.meta.resolve(name)));
  for (;;) {
    const manifest = await readFile(join(dir, 'package.json'), 'utf8').catch(() => null);
    if (manifest && JSON.parse(manifest).name === name) return JSON.parse(manifest).version;
    if (dirname(dir) === dir) throw new Error(`No package.json found for ${name}`);
    dir = dirname(dir);
  }
}
