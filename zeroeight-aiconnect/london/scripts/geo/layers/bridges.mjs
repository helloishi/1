// The archive's `bridges` source-layer: bridge decks over tidal water (L-2c spec §2.4, "Bridge decks,
// always drawn"), so the map can draw a thin casing either side of each deck from z13 and bridges
// read as bridges. Built from the archive's own tile sources, so it needs no new data:
//
//   1. the tidal water (the Thames, its creeks and the docks open to it) with OS's gaps at bridges
//      already closed (layers/water.mjs);
//   2. the parts of every street (not in a tunnel, kinds in BRIDGES.roadKinds) and every surface
//      railway that lie over that water;
//   3. kept only when long enough and straight enough to be a crossing (config BRIDGES): a short
//      piece is a road touching the bank; a crooked one follows the bank inside the water outline.
//
//   kind   "road" or "rail"
//
// Footbridges (Millennium Bridge, Golden Jubilee Bridges) have no OS road link and are not here.

import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { CACHE_DIR } from '../../lib/cache-dir.mjs';
import { log } from '../../lib/log.mjs';
import { BRIDGES, TILES, tileSourcePath } from '../config.mjs';
import { runMapshaper } from '../lib/mapshaper.mjs';
import { distanceMetres } from '../lib/points.mjs';
import { writeReview } from '../lib/review.mjs';

const WORK_DIR = join(CACHE_DIR, 'work', 'bridges');

/**
 * Runs after the roads, rail and water tile sources are written.
 *
 * @returns {Promise<string>} the tile source
 */
export async function buildBridges() {
  await rm(WORK_DIR, { recursive: true, force: true });
  await mkdir(WORK_DIR, { recursive: true });
  const tidal = join(WORK_DIR, 'tidal.geojson');
  const pieces = join(WORK_DIR, 'pieces.geojson');

  // 1. The tidal water.
  await runMapshaper([
    ['-i', tileSourcePath('water'), 'name=water'],
    ['-filter', "kind === 'tidal'"],
    ['-o', tidal, 'format=geojson'],
  ]);

  // 2. Streets and surface railway, clipped to it, one piece per crossing.
  const roadKinds = JSON.stringify(BRIDGES.roadKinds);
  const tunnelWords = JSON.stringify(BRIDGES.tunnelNameWords);
  await runMapshaper([
    ['-i', tileSourcePath('roads'), 'name=roads'],
    ['-filter', `${roadKinds}.includes(kind) && !tunnel && ` +
      `!${tunnelWords}.some((word) => String(name || '').split(' ').includes(word))`],
    ['-each', "deck = 'road'"],
    ['-filter-fields', 'deck,name'],
    ['-i', tileSourcePath('rail'), 'name=rail'],
    ['-filter', "kind === 'surface'"],
    ['-each', "deck = 'rail'"],
    ['-filter-fields', 'deck'],
    ['-merge-layers', 'target=roads,rail', 'force', 'name=decks'],
    ['-clip', tidal],
    ['-explode'],
    ['-o', pieces, 'format=geojson', `precision=${TILES.sourcePrecision}`],
  ]);

  // 3. Only crossings.
  const { features } = JSON.parse(await readFile(pieces, 'utf8'));
  const kept = [];
  const dropped = { short: 0, crooked: 0 };
  for (const feature of features) {
    const line = feature.geometry?.coordinates;
    if (!line || feature.geometry.type !== 'LineString') continue;
    const length = lineLength(line);
    if (length < BRIDGES.minLengthMetres) {
      dropped.short++;
      continue;
    }
    if (distanceMetres(line[0], line.at(-1)) / length < BRIDGES.minStraightness) {
      dropped.crooked++;
      continue;
    }
    kept.push({ feature, length });
  }
  kept.sort((a, b) => a.feature.geometry.coordinates[0][0] - b.feature.geometry.coordinates[0][0]);

  const out = kept.map(({ feature }) => ({
    type: 'Feature',
    geometry: feature.geometry,
    properties: { kind: feature.properties.deck, band: BRIDGES.band },
  }));
  const path = tileSourcePath('bridges');
  await writeFile(path, JSON.stringify({ type: 'FeatureCollection', features: out }));
  await rm(WORK_DIR, { recursive: true, force: true });

  log(`  ${features.length} pieces over tidal water → ${out.length} decks ` +
    `(${out.filter((f) => f.properties.kind === 'road').length} road, ` +
    `${out.filter((f) => f.properties.kind === 'rail').length} rail); dropped ` +
    `${dropped.short} shorter than ${BRIDGES.minLengthMetres} m, ${dropped.crooked} not straight`);
  await writeReview('bridges', [
    'Bridge decks over tidal water (L-2c spec §2.4), west to east: kind, street name, length, start,',
    'middle (the point halfway along the deck: where sights.csv places a bridge that has no register',
    'entry, such as London Bridge or the Golden Jubilee Bridges beside the Hungerford rail deck).',
    ...kept.map(({ feature, length }) => {
      const [lng, lat] = feature.geometry.coordinates[0];
      const [midLng, midLat] = pointAlong(feature.geometry.coordinates, length / 2);
      return `  ${feature.properties.deck} · ${feature.properties.name || '(no name)'} · ` +
        `${Math.round(length)} m · ${lng.toFixed(5)}, ${lat.toFixed(5)} · ` +
        `middle ${midLng.toFixed(5)}, ${midLat.toFixed(5)}`;
    }),
  ]);
  return path;
}

/** The point `metres` along a line from its start (the end when the line is shorter). */
function pointAlong(line, metres) {
  let left = metres;
  for (let i = 1; i < line.length; i++) {
    const step = distanceMetres(line[i - 1], line[i]);
    if (step >= left && step > 0) {
      const t = left / step;
      return [0, 1].map((axis) => line[i - 1][axis] + t * (line[i][axis] - line[i - 1][axis]));
    }
    left -= step;
  }
  return line.at(-1);
}

function lineLength(line) {
  let metres = 0;
  for (let i = 1; i < line.length; i++) metres += distanceMetres(line[i - 1], line[i]);
  return metres;
}
