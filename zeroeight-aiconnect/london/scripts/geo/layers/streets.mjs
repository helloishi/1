// All streets for the archive's `roads` source-layer from OS Open Roads `RoadLink`: kind, name,
// tunnel, shared and band per link, joined into long lines, simplified 1 m (L-2 spec §3.2 step 2,
// §3.3). roads.mjs builds the fallback map's roads-main and roads-b; both apply the OS name fix
// (L-2c §2.6).
//
// L-2c (spec §2.3): `shared` is true on links OS marks as a Shared Use Carriageway (streets mainly
// for, or shared with, people on foot: Carnaby Street, Neal Street, Leicester Square…). They are in
// the tiles from z14 whatever their kind, and the build counts them in the central 4×4 km and stops
// if there are too few to be worth a map layer (config STREETS.shared, review list "shared-streets").
// The fallback map draws no shared streets (O-52), so roads.mjs does not write the flag.
//
// L-2d (spec §2.2): each joined shared line also gets `len`, its length in whole metres, written only when `shared`
// is true. The app's z16 label order reads it: of two shared streets, the longer one is named first, so Carnaby
// Street keeps the name it has at z15 when the shorter Ganton Street first fits at z16.

import { access, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';

import { CACHE_DIR } from '../../lib/cache-dir.mjs';
import { log } from '../../lib/log.mjs';
import { STREETS, tileSourcePath } from '../config.mjs';
import { clipArgument } from '../lib/frame.mjs';
import { OS_NAME_FUNCTION_SOURCE, namesToReview } from '../lib/os-names.mjs';
import { runMapshaper, writeTileSource } from '../lib/mapshaper.mjs';
import { distanceMetres } from '../lib/points.mjs';
import { writeReview } from '../lib/review.mjs';

const WORK_DIR = join(CACHE_DIR, 'work', 'streets');
const JOIN_FIELDS = 'kind,name,tunnel,shared,band';
const SHARED_FILE = join(WORK_DIR, 'shared.geojson');

/**
 * Three passes, as roads.mjs:
 *   1. per grid square (a whole RoadLink file is too big to hold with the others): give every link
 *      its kind, name, tunnel, shared and band, reproject, clip;
 *   2. all squares: drop the copies of links on square edges, keep a copy of the shared links for
 *      the check, join links that share all five properties into long lines; L-2d: give each joined
 *      shared line its length (`len`);
 *   3. simplify the joined lines (within pass 2 mapshaper would keep every link end fixed).
 * The per-square selections and the joined file are deleted at the end: they are large.
 *
 * @param {{ openRoads: Record<string, string[]>, frame: number[] }} sources
 * @returns {Promise<string>} the tile source
 */
export async function buildStreets({ openRoads, frame }) {
  await rm(WORK_DIR, { recursive: true, force: true });
  await mkdir(WORK_DIR, { recursive: true });

  const selected = [];
  for (const shapefile of openRoads.RoadLink) {
    const file = await selectStreets(shapefile, frame);
    if (file) selected.push(file);
  }

  const joined = join(WORK_DIR, 'joined.geojson');
  await runMapshaper([
    ['-i', ...selected, 'combine-files'],
    ['-merge-layers', 'force', 'name=roads'],
    // A link that crosses a grid-square edge is in both squares' files.
    ['-uniq', 'identifier'],
    // The shared links, one feature per OS link, for the check below (L-2c spec §2.3).
    ['-filter', 'shared', '+', 'name=shared'],
    ['-o', SHARED_FILE, 'target=shared', 'format=geojson', 'precision=0.0000001'],
    ['-filter-fields', JOIN_FIELDS, 'target=roads'],
    ['-dissolve', JOIN_FIELDS],
    ['-o', joined, 'format=geojson', 'precision=0.0000001'],
  ]);
  await checkSharedStreets();
  await addSharedLengths(joined);

  const path = tileSourcePath('roads');
  await runMapshaper([
    ['-i', joined, 'name=roads'],
    ['-simplify', 'dp', `interval=${STREETS.simplifyMetres}m`],
    ['-filter', 'remove-empty'],
    writeTileSource(path),
  ]);

  await rm(WORK_DIR, { recursive: true, force: true });
  await reviewStreetNames(path);
  return path;
}

/**
 * L-2d (spec §2.2): `len` on every joined line with `shared` true, its length in whole metres (the sum of the
 * great-circle distances between its vertices, all parts of a multi-part line together). Written only when `shared`
 * is true, as `shared` is; every other feature is written back unchanged.
 */
async function addSharedLengths(joined) {
  const collection = JSON.parse(await readFile(joined, 'utf8'));
  let count = 0;
  for (const feature of collection.features) {
    if (feature.properties?.shared !== true || !feature.geometry) continue;
    feature.properties.len = Math.round(lineLengthMetres(feature.geometry));
    count += 1;
  }
  await writeFile(joined, JSON.stringify(collection));
  log(`  shared-use lines with a length (len): ${count}`);
}

/** The length of a LineString or MultiLineString in metres. */
function lineLengthMetres(geometry) {
  const parts = geometry.type === 'LineString' ? [geometry.coordinates] : geometry.coordinates;
  let total = 0;
  for (const part of parts) {
    for (let i = 1; i < part.length; i += 1) total += distanceMetres(part[i - 1], part[i]);
  }
  return total;
}

/**
 * The review lists of the OS name fix (L-2c spec §2.6): every street name with a roman numeral in
 * capitals or a "Mc" + capital, and every name with a capitalised mid-name "Of", "And", "The" or
 * "Upon" (not changed, only listed).
 */
async function reviewStreetNames(path) {
  const { features } = JSON.parse(await readFile(path, 'utf8'));
  const { fixed, midNameCapitals } = namesToReview(features.map((f) => f.properties.name));
  log(`  OS name fix: ${fixed.length} street names with roman numerals or Mc capitals; ` +
    `${midNameCapitals.length} with a mid-name Of/And/The/Upon (listed, not changed)`);
  await writeReview('street-names', [
    'Street names after the OS name fix (L-2c spec §2.6, lib/os-names.mjs).',
    '',
    `Roman numerals in capitals or "Mc" + capital (${fixed.length}):`,
    ...fixed.map((name) => `  ${name}`),
    '',
    `Capitalised "Of", "And", "The" or "Upon" after the first word, NOT changed (${midNameCapitals.length}):`,
    ...midNameCapitals.map((name) => `  ${name}`),
  ]);
}

/**
 * The check of spec §2.3: how many shared-use links lie in the central 4×4 km, and are the spot-check
 * streets among them? Too few (config STREETS.shared.minCentralLinks) stops the build: the walks
 * layer would then show almost nothing but the Thames Path, and the spec says to drop the half.
 */
async function checkSharedStreets() {
  const { centralPoint, centralBoxMetres, minCentralLinks, spotChecks } = STREETS.shared;
  const { features } = JSON.parse(await readFile(SHARED_FILE, 'utf8'));
  const half = centralBoxMetres / 2;
  const inCentralBox = (feature) => {
    const [lng, lat] = feature.geometry.coordinates[Math.floor(feature.geometry.coordinates.length / 2)];
    return distanceMetres(centralPoint, [lng, centralPoint[1]]) <= half &&
      distanceMetres(centralPoint, [centralPoint[0], lat]) <= half;
  };
  const central = features.filter((feature) => feature.geometry?.type === 'LineString' && inCentralBox(feature));
  const names = [...new Set(central.map((feature) => feature.properties.name || '(no name)'))].sort();
  const missing = spotChecks.filter((name) => !names.includes(name));

  log(`  shared-use links: ${features.length} in the frame, ${central.length} in the central ` +
    `${centralBoxMetres / 1000}×${centralBoxMetres / 1000} km (${names.length} streets); ` +
    `spot checks ${missing.length === 0 ? 'all found' : `missing: ${missing.join(', ')}`}`);
  await writeReview('shared-streets', [
    'OS Open Roads links with formOfWay "Shared Use Carriageway" (L-2c spec §2.3, config STREETS.shared).',
    `In the frame: ${features.length} links. In the central ${centralBoxMetres / 1000}×` +
      `${centralBoxMetres / 1000} km around ${centralPoint.join(', ')}: ${central.length} links ` +
      `(at least ${minCentralLinks} needed).`,
    `Spot checks (${spotChecks.join(', ')}): ${missing.length === 0 ? 'all found' : `missing ${missing.join(', ')}`}.`,
    '',
    `Streets in the central box (${names.length}):`,
    ...names.map((name) => `  ${name} (${central.filter((f) => (f.properties.name || '(no name)') === name).length})`),
  ]);
  if (central.length < minCentralLinks) {
    throw new Error(`Only ${central.length} shared-use links in the central box ` +
      `(at least ${minCentralLinks}): drop the shared-street half of Walks (L-2c spec §2.3).`);
  }
}

/** Pass 1 for one grid square: the path of its selection, or null when none is in the frame. */
async function selectStreets(shapefile, frame) {
  const output = join(WORK_DIR, `${basename(shapefile, '.shp')}.geojson`);
  const kinds = JSON.stringify(STREETS.kinds);
  const bands = JSON.stringify(STREETS.bands);
  const { slipRoad, shared } = STREETS;

  await runMapshaper([
    ['-i', shapefile],
    // `function` is a JavaScript keyword, hence this.properties.function.
    ['-each', [
      `kind = ${kinds}[this.properties.function]`,
      'if (kind === undefined) ' +
        "throw new Error('Unknown OS Open Roads function: ' + this.properties.function)",
      // OS capitals fixed ("William Iv Street" → "William IV Street", L-2c spec §2.6).
      `name = (${OS_NAME_FUNCTION_SOURCE})(name1)`,
      `tunnel = structure === '${STREETS.tunnelStructure}'`,
      `band = formOfWay === '${slipRoad.formOfWay}' ? ${slipRoad.band} : ${bands}[kind]`,
      // L-2c: shared-use links from z14 whatever their kind (most are z15 access roads).
      `shared = formOfWay === '${shared.formOfWay}'`,
      `if (shared) band = Math.min(band, ${shared.band})`,
    ].join('; ')],
    ['-filter-fields', `identifier,${JOIN_FIELDS}`],
    ['-proj', 'wgs84'],
    ['-clip', clipArgument(frame)],
    ['-filter', 'remove-empty'],
    ['-o', output, 'format=geojson', 'precision=0.0000001'],
  ]);
  return (await exists(output)) ? output : null;
}

async function exists(path) {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}
