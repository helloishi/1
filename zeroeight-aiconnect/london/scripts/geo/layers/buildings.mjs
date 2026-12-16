// Buildings for the archive's `buildings` source-layer: every OS OpenMap Local `Building` in the
// frame (O-45), reprojected, clipped and simplified 1.5 m, one tile source per z10 block.
// L-2 spec §3.2 step 3, §3.3.

import { access, mkdir, rm } from 'node:fs/promises';
import { basename, join } from 'node:path';

import { CACHE_DIR } from '../../lib/cache-dir.mjs';
import { log } from '../../lib/log.mjs';
import { BUILDINGS } from '../config.mjs';
import { clipArgument, toBritishNationalGrid } from '../lib/frame.mjs';
import { readShapefiles, runMapshaper, writeTileSource } from '../lib/mapshaper.mjs';
import { gridSquareBounds } from '../lib/os-grid.mjs';
import { PolygonShapefileWriter, readPolygonRecords } from '../lib/shapefile.mjs';
import { tileBounds, tileRange, tilesOf } from '../lib/tile-grid.mjs';

const WORK_DIR = join(CACHE_DIR, 'work', 'buildings');

/**
 * The OS files are too large for mapshaper whole (TQ alone holds 1.8 million buildings, 262 MB, and
 * mapshaper needs about 1.7 GB just to read it), so the work is split by z10 block:
 *   1. stream each grid square's Building.shp and copy every record, byte for byte, into a small
 *      Shapefile for each block it comes near (BUILDINGS.blockMarginMetres);
 *   2. per block, mapshaper reprojects from the square's own .prj (as every other layer), clips to
 *      the frame, simplifies and writes WGS84 GeoJSON; the copies are then deleted.
 * A building on a grid-square edge is in both squares' files, byte for byte; only the copy whose
 * box centre lies inside its square is kept. The tile cutter reads one block at a time and cuts
 * only that block's tiles.
 *
 * @param {{ openMapLocal: Record<string, string[]>, frame: number[] }} sources
 * @returns {Promise<Array<{ file: string, block: { z: number, x: number, y: number } }>>}
 */
export async function buildBuildings({ openMapLocal, frame }) {
  await rm(WORK_DIR, { recursive: true, force: true });
  await mkdir(WORK_DIR, { recursive: true });

  const blocks = await blocksOver(frame);
  for (const shapefile of openMapLocal.Building) {
    await copyIntoBlocks(shapefile, blocks);
  }

  const parts = [];
  for (const block of blocks) {
    const file = await convertBlock(block, frame);
    if (file) parts.push({ file, block: { z: block.z, x: block.x, y: block.y } });
  }
  return parts;
}

/** The z10 tiles over the frame, each with the BNG box of the buildings it needs. */
async function blocksOver(frame) {
  const margin = BUILDINGS.blockMarginMetres;
  const grow = ([w, s, e, n]) => [w - margin, s - margin, e + margin, n + margin];
  const frameBox = grow(await toBritishNationalGrid(frame));

  const blocks = [];
  const z = BUILDINGS.blockZoom;
  for (const [x, y] of tilesOf(tileRange(frame, z))) {
    const blockBox = grow(await toBritishNationalGrid(tileBounds(z, x, y)));
    const dir = join(WORK_DIR, `block-${x}-${y}`);
    await mkdir(dir, { recursive: true });
    blocks.push({ z, x, y, box: intersectBoxes(blockBox, frameBox), dir, files: [] });
  }
  return blocks;
}

/** Step 1 for one grid square: copy its records into the blocks they come near. */
async function copyIntoBlocks(shapefile, blocks) {
  const square = basename(shapefile).split('_')[0]; // "TQ" from "TQ_Building.shp"
  const [minE, minN, maxE, maxN] = gridSquareBounds(square);
  const prjPath = shapefile.replace(/\.shp$/, '.prj');
  const writers = new Map();
  let read = 0;

  for (const record of readPolygonRecords(shapefile)) {
    read++;
    const [x0, y0, x1, y1] = record.bbox;
    const centreE = (x0 + x1) / 2;
    const centreN = (y0 + y1) / 2;
    if (centreE < minE || centreE >= maxE || centreN < minN || centreN >= maxN) continue;

    for (const block of blocks) {
      if (!boxesMeet(record.bbox, block.box)) continue;
      if (!writers.has(block)) {
        writers.set(block, new PolygonShapefileWriter(join(block.dir, `${square}.shp`), prjPath));
      }
      writers.get(block).add(record);
    }
  }

  let copied = 0;
  for (const [block, writer] of writers) {
    writer.close();
    block.files.push(writer.path);
    copied += writer.count;
  }
  log(`  ${square}: ${read} buildings read, ${copied} copies into ${writers.size} blocks`);
}

/** Step 2 for one block. Returns its tile source, or null when no building is in it. */
async function convertBlock(block, frame) {
  const path = join(WORK_DIR, `block-${block.x}-${block.y}.geojson`);
  if (block.files.length > 0) {
    await runMapshaper([
      ...readShapefiles(block.files, 'buildings'),
      ['-proj', 'wgs84'],
      ['-clip', clipArgument(frame)],
      ['-simplify', `interval=${BUILDINGS.simplifyMetres}m`, 'keep-shapes'],
      ['-filter', 'remove-empty'],
      ['-each', `band = ${BUILDINGS.band}`],
      writeTileSource(path),
    ]);
  }
  await rm(block.dir, { recursive: true, force: true });
  return (await exists(path)) ? path : null;
}

function boxesMeet(a, b) {
  return a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1];
}

function intersectBoxes(a, b) {
  return [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])];
}

async function exists(path) {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}
