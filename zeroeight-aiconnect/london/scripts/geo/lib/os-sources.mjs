// Get the Shapefile layers we need from one Ordnance Survey product:
// download its archive(s) into the cache and extract only those layers.
//
// Inside every OS archive the files are named <SQUARE>_<Layer>.<ext>,
// e.g. "TQ_RailwayTrack.shp" (tiled products have one square per archive,
// OS Open Roads has all of Great Britain in one archive).

import { access } from 'node:fs/promises';
import { join } from 'node:path';

import { CACHE_DIR } from '../../lib/cache-dir.mjs';
import { log } from '../../lib/log.mjs';
import { extractMatching } from '../../lib/unzip.mjs';
import { downloadOsShapefile, fetchOsProduct } from './os-downloads.mjs';

const SHAPEFILE_PARTS = ['shp', 'shx', 'dbf', 'prj'];

/**
 * @param {{ id: string, tiled: boolean, layers: string[] }} product  From config.
 * @param {string[]} squares  100 km grid squares the frame touches.
 * @returns {Promise<{ meta: object, layers: Record<string, string[]> }>}
 *   Product metadata (name, release version) and, per layer, the paths of
 *   its .shp files, one per grid square.
 */
export async function prepareOsProduct(product, squares) {
  const meta = await fetchOsProduct(product.id);
  log(`${meta.name}, release ${meta.version}`);

  const archives = product.tiled
    ? squares.map((square) => ({ area: square, squares: [square] }))
    : [{ area: 'GB', squares }];

  const layers = Object.fromEntries(product.layers.map((layer) => [layer, []]));

  for (const archive of archives) {
    const zipPath = await downloadOsShapefile(product.id, archive.area, CACHE_DIR);
    const extractDir = join(CACHE_DIR, 'extract', product.id, meta.version);
    await extractMatching(zipPath, extractDir, entryPattern(archive.squares, product.layers));

    for (const square of archive.squares) {
      for (const layer of product.layers) {
        const shp = join(extractDir, `${square}_${layer}.shp`);
        if (await exists(shp)) layers[layer].push(shp);
      }
    }
  }

  return { meta, layers };
}

/** Matches e.g. ".../TQ_RailwayTrack.dbf" for the given squares and layers. */
function entryPattern(squares, layers) {
  return new RegExp(
    `(^|/)(${squares.join('|')})_(${layers.join('|')})\\.(${SHAPEFILE_PARTS.join('|')})$`,
  );
}

async function exists(path) {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}
