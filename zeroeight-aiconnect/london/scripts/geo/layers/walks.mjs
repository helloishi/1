// The walks layer (L-2c spec §2.3; Q-6 (a), night default): the Thames Path National Trail from
// Natural England, as published, clipped to the frame. "Where you can walk, not how many people do":
// a route anyone may walk, never a count of walkers. The shared-use streets of the same Display row
// are a flag on the archive's roads (layers/streets.mjs), not this layer.
//
//   walks.geojson        the fallback map's copy (lines), coordinates to 5 decimals
//   tile source `walks`  the archive's copy, z12–15, coordinates to 6 decimals
//
//   kind   "thames-path"
//   name   "Thames Path"
//
// Two steps, because the check needs the archive's water:
//   buildWalks()            step 3: the fallback file;
//   buildWalksTileSource()  step 6: the tile source, and the check of spec §2.3 — how far the path
//                           lies from the OS edge of the tidal Thames (review list "walks").

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { CACHE_DIR } from '../../lib/cache-dir.mjs';
import { log } from '../../lib/log.mjs';
import { CONTEXT_SOURCES, WALKS, outputPath, tileSourcePath } from '../config.mjs';
import { clipArgument } from '../lib/frame.mjs';
import { runMapshaper, writeGeojson, writeTileSource } from '../lib/mapshaper.mjs';
import { distanceMetres } from '../lib/points.mjs';
import { writeReview } from '../lib/review.mjs';

/** The cached Natural England file (downloaded and pinned in build.mjs step 2). */
const TRAILS_FILE = join(CACHE_DIR, 'downloads', CONTEXT_SOURCES.naturalEnglandTrails.cacheFile);

/** The mapshaper steps both copies share: only the Thames Path, inside the frame, our fields. */
function selectThamesPath(frame) {
  return [
    ['-i', TRAILS_FILE, 'name=walks'],
    ['-filter', `Name === ${JSON.stringify(WALKS.trailName)}`],
    ['-clip', clipArgument(frame)],
    ['-filter', 'remove-empty'],
    ['-explode'], // one line per piece, so each tile holds only the pieces it needs
    ['-each', `kind = ${JSON.stringify(WALKS.kind)}; name = ${JSON.stringify(WALKS.trailName)}`],
    ['-filter-fields', 'kind,name'],
  ];
}

/**
 * Step 3: walks.geojson for the fallback map.
 *
 * @param {{ frame: number[] }} build
 */
export async function buildWalks({ frame }) {
  const path = outputPath('walks');
  await runMapshaper([...selectThamesPath(frame), writeGeojson(path)]);
  const { features } = JSON.parse(await readFile(path, 'utf8'));
  if (features.length === 0) throw new Error(`Natural England: no "${WALKS.trailName}" in the frame`);
}

/**
 * Step 6 (after the water tile source): the tile source, then the river check.
 *
 * @param {{ frame: number[] }} build
 * @returns {Promise<string>} the tile source
 */
export async function buildWalksTileSource({ frame }) {
  const path = tileSourcePath('walks');
  await runMapshaper([
    ...selectThamesPath(frame),
    ['-each', `band = ${WALKS.band}`],
    writeTileSource(path),
  ]);
  const { features } = JSON.parse(await readFile(path, 'utf8'));
  await checkAgainstRiver(features);
  return path;
}

// ---------------------------------------------------------------------------
// The check of spec §2.3: does the path follow the OS river edge closely enough to draw it at z15?

async function checkAgainstRiver(walkFeatures) {
  const water = JSON.parse(await readFile(tileSourcePath('water'), 'utf8'));
  const edges = new EdgeIndex(WALKS.alongRiverMetres);
  for (const feature of water.features) {
    if (feature.properties.kind !== 'tidal') continue;
    const polygons = feature.geometry.type === 'Polygon'
      ? [feature.geometry.coordinates] : feature.geometry.coordinates;
    for (const ring of polygons.flat()) {
      for (let i = 1; i < ring.length; i++) edges.add(ring[i - 1], ring[i]);
    }
  }

  // Every vertex of the path with its distance to the nearest tidal edge (Infinity beyond reach).
  const lines = walkFeatures.map((feature) => feature.geometry.coordinates);
  const measured = lines.map((line) => line.map((point) => ({ point, metres: edges.nearest(point) })));
  const vertices = measured.flat();
  const along = vertices.filter((v) => v.metres <= WALKS.alongRiverMetres);
  const near = along.filter((v) => v.metres <= WALKS.nearRiverMetres);
  const share = along.length > 0 ? near.length / along.length : 0;
  const sorted = along.map((v) => v.metres).sort((a, b) => a - b);
  const percentile = (p) => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))] ?? 0;
  const drawTo = share >= WALKS.drawToZ15Share ? 15 : 14;
  const [west, south, east, north] = WALKS.centralBox;
  const centralAlong = along.filter(({ point: [lng, lat] }) =>
    lng >= west && lng <= east && lat >= south && lat <= north);
  const centralShare = centralAlong.length > 0
    ? centralAlong.filter((v) => v.metres <= WALKS.nearRiverMetres).length / centralAlong.length : 0;
  const length = lines.reduce((sum, line) => sum + lineLength(line), 0);

  // Stretches along the river but further than nearRiverMetres from its edge, longest first.
  const stretches = [];
  for (const line of measured) {
    let run = [];
    for (const v of [...line, { metres: 0 }]) {
      if (v.metres > WALKS.nearRiverMetres && v.metres <= WALKS.alongRiverMetres) {
        run.push(v);
        continue;
      }
      if (run.length > 1) stretches.push(run);
      run = [];
    }
  }
  stretches.sort((a, b) => lineLength(b.map((v) => v.point)) - lineLength(a.map((v) => v.point)));

  log(`  Thames Path: ${lines.length} pieces, ${vertices.length} vertices, ` +
    `${(length / 1000).toFixed(1)} km in the frame; ${along.length} vertices along the river ` +
    `(≤ ${WALKS.alongRiverMetres} m from the OS tidal edge), ${(share * 100).toFixed(0)} % of them ` +
    `≤ ${WALKS.nearRiverMetres} m (median ${percentile(0.5).toFixed(0)} m, 90th percentile ` +
    `${percentile(0.9).toFixed(0)} m; centre ${(centralShare * 100).toFixed(0)} % of ` +
    `${centralAlong.length}) → draw to z${drawTo}`);
  await writeReview('walks', [
    'The Thames Path against the OS edge of the tidal Thames (L-2c spec §2.3, config WALKS).',
    `Pieces in the frame: ${lines.length}; vertices: ${vertices.length}; length ${(length / 1000).toFixed(1)} km.`,
    `Vertices along the river (≤ ${WALKS.alongRiverMetres} m from the edge): ${along.length}; ` +
      `beyond (the path leaves the river): ${vertices.length - along.length}.`,
    `Of those along the river, ≤ ${WALKS.nearRiverMetres} m: ${near.length} ` +
      `(${(share * 100).toFixed(1)} %); median ${percentile(0.5).toFixed(1)} m, ` +
      `90th percentile ${percentile(0.9).toFixed(1)} m, largest ${percentile(1).toFixed(1)} m.`,
    `In the centre (Vauxhall Bridge to Tower Bridge, config WALKS.centralBox): ` +
      `${centralAlong.length} vertices along the river, ${(centralShare * 100).toFixed(1)} % ≤ ` +
      `${WALKS.nearRiverMetres} m.`,
    `Recommendation for the map style: draw the line to z${drawTo} ` +
      `(z15 needs ≥ ${WALKS.drawToZ15Share * 100} % within ${WALKS.nearRiverMetres} m).`,
    '',
    `Stretches along the river but more than ${WALKS.nearRiverMetres} m from its edge, longest first:`,
    ...stretches.slice(0, 40).map((run) => {
      const [lng, lat] = run[0].point;
      const furthest = Math.max(...run.map((v) => v.metres));
      return `  ${Math.round(lineLength(run.map((v) => v.point)))} m from ${lng.toFixed(5)}, ` +
        `${lat.toFixed(5)}; up to ${Math.round(furthest)} m from the edge`;
    }),
  ]);
}

function lineLength(line) {
  let metres = 0;
  for (let i = 1; i < line.length; i++) metres += distanceMetres(line[i - 1], line[i]);
  return metres;
}

/**
 * Line segments in a grid of square cells (local metres), for "how far is the nearest edge" within
 * `reachMetres`. London is small enough for one flat projection around its latitude.
 */
class EdgeIndex {
  constructor(reachMetres) {
    this.reach = reachMetres;
    this.cell = reachMetres;
    this.cells = new Map();
  }

  /** [lng, lat] → [x, y] in metres. */
  static toMetres([lng, lat]) {
    const metresPerDegree = 111_320;
    return [lng * metresPerDegree * Math.cos((51.5 * Math.PI) / 180), lat * metresPerDegree];
  }

  add(a, b) {
    const [ax, ay] = EdgeIndex.toMetres(a);
    const [bx, by] = EdgeIndex.toMetres(b);
    const segment = [ax, ay, bx, by];
    for (let x = Math.floor(Math.min(ax, bx) / this.cell); x <= Math.floor(Math.max(ax, bx) / this.cell); x++) {
      for (let y = Math.floor(Math.min(ay, by) / this.cell); y <= Math.floor(Math.max(ay, by) / this.cell); y++) {
        const key = `${x},${y}`;
        if (!this.cells.has(key)) this.cells.set(key, []);
        this.cells.get(key).push(segment);
      }
    }
  }

  /** Distance in metres to the nearest segment, or Infinity when none is within reach. */
  nearest(point) {
    const [px, py] = EdgeIndex.toMetres(point);
    const cx = Math.floor(px / this.cell);
    const cy = Math.floor(py / this.cell);
    let best = Infinity;
    for (let x = cx - 1; x <= cx + 1; x++) {
      for (let y = cy - 1; y <= cy + 1; y++) {
        for (const [ax, ay, bx, by] of this.cells.get(`${x},${y}`) ?? []) {
          best = Math.min(best, pointToSegment(px, py, ax, ay, bx, by));
        }
      }
    }
    return best <= this.reach ? best : Infinity;
  }
}

function pointToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lengthSquared));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}
