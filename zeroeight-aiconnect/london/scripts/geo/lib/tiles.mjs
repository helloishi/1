// Cuts the tile sources into the archive's vector tiles: per source-layer and band a geojson-vt
// index, each tile encoded by vt-pbf (MVT version 2), a tile's layers joined and gzipped.
// L-2 spec §3.2 step 7, §3.3, §3.4.

import { readFile } from 'node:fs/promises';

import { GeoJSONVT } from '@maplibre/geojson-vt';
import { fromGeojsonVt } from '@maplibre/vt-pbf';

import { log } from '../../lib/log.mjs';
import { TILES } from '../config.mjs';
import { gzip } from './gzip.mjs';
import { descendantRange, intersectRanges, tileRange, tilesOf } from './tile-grid.mjs';

const INDEX_OPTIONS = {
  maxZoom: TILES.maxZoom,
  indexMaxZoom: 0, // tiles are made on demand, one at a time
  extent: TILES.extent,
  buffer: TILES.buffer,
  tolerance: TILES.tolerance,
};
const MVT_OPTIONS = { version: 2, extent: TILES.extent };
const LAYER_NAMES = Object.keys(TILES.layers);

/**
 * How the cutting works:
 * - Each feature of a source has a `band`, the first zoom it is in. A source is indexed once per
 *   band from its features of that band and below, and each zoom takes its tiles from its own band:
 *   with roads in bands 9, 12, 14 and 15, z9–11 come from band 9, z12–13 from band 12, and so
 *   on.
 * - Only the tiles that cover the frame are cut; a source in parts (buildings, one per z10 block)
 *   is cut part by part, each only within its block, so one part is in memory at a time.
 * - A tile is one MVT message per source-layer. Protobuf messages joined end to end are one
 *   message with all their layers, so each layer is encoded alone and the tile is those bytes in
 *   TILES.layers order (checked: identical to encoding all layers at once).
 *
 * @param {Array<{ name: string, parts: Array<{ file: string, block?: object }> }>} sources
 *   in any order; a part's `block` is { z, x, y }
 * @param {number[]} frame  [west, south, east, north]
 * @returns {Promise<{ tiles: Array<{ z: number, x: number, y: number, data: Buffer }>,
 *   zooms: Record<string, { minzoom: number, maxzoom: number }> }>}
 *   tiles in z, y, x order with gzip-compressed data; each source-layer's zoom range
 */
export async function cutTiles(sources, frame) {
  const encoded = new Map(); // "z/x/y" → { z, x, y, layers: Uint8Array[] by TILES.layers order }
  const zooms = {};

  for (const source of sources) {
    const layerIndex = LAYER_NAMES.indexOf(source.name);
    if (layerIndex < 0) {
      throw new Error(`Unknown source-layer "${source.name}" (config TILES.layers)`);
    }
    const started = Date.now();
    let minzoom = TILES.maxZoom;
    let count = 0;

    for (const part of source.parts) {
      const features = await readSourceFeatures(part.file, source.name);
      count += cutPart(source.name, features, part, frame, (z, x, y, bytes) => {
        const key = `${z}/${x}/${y}`;
        if (!encoded.has(key)) encoded.set(key, { z, x, y, layers: [] });
        encoded.get(key).layers[layerIndex] = bytes;
      });
      minzoom = features.reduce((lowest, feature) => Math.min(lowest, feature.band), minzoom);
    }

    zooms[source.name] = { minzoom, maxzoom: TILES.maxZoom };
    log(`  ${source.name}: ${count} tiles from ${source.parts.length} part(s), ` +
      `z${minzoom}–${TILES.maxZoom}, ${((Date.now() - started) / 1000).toFixed(1)} s`);
  }

  const tiles = [...encoded.values()]
    .sort((a, b) => a.z - b.z || a.y - b.y || a.x - b.x)
    .map(({ z, x, y, layers }) => ({ z, x, y, data: gzip(Buffer.concat(layers.filter(Boolean))) }));
  return { tiles, zooms };
}

/** Cut one part band by band; `store` receives each non-empty tile. Returns the number of tiles. */
function cutPart(layer, features, part, frame, store) {
  const bands = [...new Set(features.map((feature) => feature.band))].sort((a, b) => a - b);
  let count = 0;

  bands.forEach((band, i) => {
    const lastZoom = i + 1 < bands.length ? bands[i + 1] - 1 : TILES.maxZoom;
    const inBand = features
      .filter((feature) => feature.band <= band)
      .map((feature) => feature.geojson);
    const index = new GeoJSONVT({ type: 'FeatureCollection', features: inBand }, INDEX_OPTIONS);

    for (let z = band; z <= lastZoom; z++) {
      const range = tilesToCut(part, frame, z);
      if (!range) continue;
      for (const [x, y] of tilesOf(range)) {
        const tile = index.getTile(z, x, y);
        if (!tile || tile.features.length === 0) continue;
        store(z, x, y, fromGeojsonVt({ [layer]: tile }, MVT_OPTIONS));
        count++;
      }
    }
  });
  return count;
}

/** The tiles of zoom `z` a part is cut into: the frame's, and for a block only the block's. */
function tilesToCut(part, frame, z) {
  const frameRange = tileRange(frame, z);
  if (!part.block) return frameRange;
  if (z < part.block.z) {
    throw new Error(`${part.file}: band z${z} is below its block's zoom z${part.block.z}`);
  }
  return intersectRanges(frameRange, descendantRange(part.block, z));
}

/**
 * Read a tile source: every feature with a geometry, its `band` checked, its properties reduced to
 * the layer's fields that have a value.
 */
async function readSourceFeatures(file, layer) {
  const fields = Object.keys(TILES.layers[layer]);
  const { features } = JSON.parse(await readFile(file, 'utf8'));
  const result = [];

  for (const feature of features) {
    if (!feature.geometry) continue;
    const band = feature.properties?.band;
    if (!Number.isInteger(band) || band < TILES.minZoom || band > TILES.maxZoom) {
      const zooms = `z${TILES.minZoom}–${TILES.maxZoom}`;
      throw new Error(`${file}: a feature has band ${band}, expected ${zooms}`);
    }
    const properties = {};
    for (const field of fields) {
      const value = feature.properties[field];
      if (value !== undefined && value !== null && value !== '' && value !== false) {
        properties[field] = value;
      }
    }
    result.push({ band, geojson: { type: 'Feature', geometry: feature.geometry, properties } });
  }
  return result;
}
