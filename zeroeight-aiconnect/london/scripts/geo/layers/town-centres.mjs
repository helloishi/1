// town-centres.geojson: London's town centres and high streets (L-2d spec §3; idea H28). The outlines are the GLA's
// Town Centre Boundaries ("indicative boundaries", drawn by the boroughs for planning), with the number of food
// businesses on the FSA register inside each one or within 50 m of its edge. Nothing here comes from AI answers.
//
//   id         1–234, by name in code-point order (stable while the GLA file is)
//   name       the GLA `sitename`, as published ("King's Cross/ St Pancras")
//   kind       the GLA classification, normalised (config TOWN_CENTRES.kinds)
//   borough    the GLA `borough`
//   hectares   the GLA `hectares`
//   labelLng, labelLat  a point inside the shape (mapshaper's inner point), for the tooltip and the keyboard
//   food       { eat, drink, shop, stay }: rated or exempt register rows of those types (config TOWN_CENTRES.groups)
//
// Steps:
//   1. reproject the GeoPackage as EPSG:27700 (its CRS lacks the OSGB36 datum shift: without it every outline lands
//      about 120 m east-south-east of its place) and keep four fields and an inner point;
//   2. count the register rows on the full-detail outlines;
//   3. simplify 5 m and write the file;
//   4. review list (clusters, small counts, coverage by borough), never published;
//   5. checks that stop the build: 234 centres, 234 names, 33 boroughs, every label point inside its own outline, and
//      the datum check against the OS A- and B-roads.
// No register name, address, rating or position is written anywhere but the counts.

import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { CACHE_DIR } from '../../lib/cache-dir.mjs';
import { log } from '../../lib/log.mjs';
import { CONTEXT_SOURCES, TOWN_CENTRES, outputPath } from '../config.mjs';
import { fetchContextSource } from '../lib/context-sources.mjs';
import { readFsaRegister, groupOf } from '../lib/fsa-register.mjs';
import { featureCollectionText, roundCoordinate } from '../lib/geojson.mjs';
import { runMapshaper } from '../lib/mapshaper.mjs';
import {
  edgeDistanceMetres,
  grownBbox,
  isInside,
  polygonsOf,
  segmentDistanceMetres,
} from '../lib/near-polygon.mjs';
import { writeReview } from '../lib/review.mjs';

const WORK_DIR = join(CACHE_DIR, 'work', 'town-centres');
const GROUPS = ['eat', 'drink', 'shop', 'stay'];

/**
 * @returns {Promise<{ features: number, registerFilesDated: { from: string, to: string } }>} for the manifest's
 *   `townCentres` entry
 */
export async function buildTownCentres() {
  await rm(WORK_DIR, { recursive: true, force: true });
  await mkdir(WORK_DIR, { recursive: true });

  // 1. Full-detail outlines in WGS84, with the datum shift.
  const gpkg = await fetchContextSource('glaTownCentres');
  const fullFile = join(WORK_DIR, 'full.geojson');
  await runMapshaper([
    ['-i', gpkg],
    ['-proj', 'crs=wgs84', 'init=EPSG:27700'],
    ['-filter-fields', 'sitename,borough,classification,hectares'],
    ['-each', 'labelLng = this.innerX, labelLat = this.innerY'],
    ['-o', fullFile, 'format=geojson', 'precision=0.0000001'],
  ]);
  const centres = toCentres(JSON.parse(await readFile(fullFile, 'utf8')).features);

  // 2. The counts, on the full-detail outlines.
  const register = await readFsaRegister(CONTEXT_SOURCES.fsaRegister.localCopy);
  const counted = register.rows.filter((row) => groupOf(row) !== null);
  const clusters = countCentres(centres, counted);

  // 3. Simplified outlines with the properties.
  await writeSimplified(centres);

  // 4, 5. Review, then the checks.
  const published = JSON.parse(await readFile(outputPath('town-centres'), 'utf8')).features;
  await writeReviewList(centres, clusters, register);
  checkCentres(centres, published);
  await checkDatum(centres);

  logSpotCounts(centres, register.rows.length, counted.length);
  await rm(WORK_DIR, { recursive: true, force: true });
  return { features: centres.length, registerFilesDated: register.filesDated };
}

// ---------------------------------------------------------------- step 1: the centres

function toCentres(features) {
  const centres = features.map((feature) => {
    const { sitename, borough, classification, hectares, labelLng, labelLat } = feature.properties;
    const kind = TOWN_CENTRES.kinds[classification];
    if (kind === undefined) {
      throw new Error(`Town centres: unknown classification "${classification}" (${sitename}); ` +
        'add it to config TOWN_CENTRES.kinds after checking the GLA page');
    }
    if (typeof sitename !== 'string' || sitename.trim() === '') throw new Error('Town centres: a centre has no name');
    return {
      name: sitename.trim(),
      kind,
      borough: String(borough).trim(),
      hectares: Number(hectares),
      label: [labelLng, labelLat],
      geometry: feature.geometry,
      box: grownBbox(feature.geometry, TOWN_CENTRES.nearMetres),
      food: { eat: 0, drink: 0, shop: 0, stay: 0 },
      inside: 0,
    };
  });
  // Code-point order, the same on every machine (not localeCompare).
  centres.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  centres.forEach((centre, i) => {
    centre.id = i + 1;
  });
  return centres;
}

// ---------------------------------------------------------------- step 2: the counts

/**
 * Adds each counted row to every centre it lies inside or within `nearMetres` of (overlapping centres both count it).
 * Returns the register positions with how many counted rows each holds, for the cluster review.
 */
function countCentres(centres, rows) {
  const atPosition = new Map();
  for (const row of rows) {
    const point = [row.lon, row.lat];
    let countedHere = false;
    for (const centre of centres) {
      const [west, south, east, north] = centre.box;
      if (row.lon < west || row.lon > east || row.lat < south || row.lat > north) continue;
      const inside = isInside(point, centre.geometry);
      if (!inside && edgeDistanceMetres(point, centre.geometry) > TOWN_CENTRES.nearMetres) continue;
      centre.food[groupOf(row)] += 1;
      if (inside) centre.inside += 1;
      countedHere = true;
    }
    if (countedHere) {
      const key = `${row.lon},${row.lat}`;
      atPosition.set(key, (atPosition.get(key) ?? 0) + 1);
    }
  }
  return [...atPosition.entries()]
    .filter(([, n]) => n > TOWN_CENTRES.clusterRows)
    .sort((a, b) => b[1] - a[1]);
}

// ---------------------------------------------------------------- step 3: the published file

async function writeSimplified(centres) {
  const input = join(WORK_DIR, 'with-ids.geojson');
  const simplified = join(WORK_DIR, 'simplified.geojson');
  const features = centres.map((centre) => ({
    type: 'Feature',
    geometry: centre.geometry,
    properties: { id: centre.id },
  }));
  await writeFile(input, JSON.stringify({ type: 'FeatureCollection', features }));
  await runMapshaper([
    ['-i', input],
    ['-simplify', `interval=${TOWN_CENTRES.simplifyMetres}m`, 'keep-shapes'],
    ['-o', simplified, 'format=geojson', `precision=${TOWN_CENTRES.precision}`, 'fix-geometry'],
  ]);

  const byId = new Map(centres.map((centre) => [centre.id, centre]));
  const outlines = JSON.parse(await readFile(simplified, 'utf8')).features;
  const out = outlines
    .map((feature) => {
      const centre = byId.get(feature.properties.id);
      return {
        type: 'Feature',
        geometry: feature.geometry,
        properties: {
          id: centre.id,
          name: centre.name,
          kind: centre.kind,
          borough: centre.borough,
          hectares: centre.hectares,
          labelLng: roundCoordinate(centre.label[0]),
          labelLat: roundCoordinate(centre.label[1]),
          food: centre.food,
        },
      };
    })
    .sort((a, b) => a.properties.id - b.properties.id);
  await writeFile(outputPath('town-centres'), featureCollectionText(out));
}

// ---------------------------------------------------------------- step 4: the review list

async function writeReviewList(centres, clusters, register) {
  const total = (centre) => GROUPS.reduce((sum, group) => sum + centre.food[group], 0);
  const few = centres.filter((centre) => total(centre) < TOWN_CENTRES.fewRows);
  await writeReview('town-centres', [
    'Town centres (L-2d spec §3.3): GLA boundaries with FSA register counts. Local, never published.',
    `Register copy ${TOWN_CENTRES.registerCopy}: ${register.rows.length} rows in ${register.authorities.length} ` +
      'authorities.',
    '',
    `Register positions holding more than ${TOWN_CENTRES.clusterRows} counted rows (check for virtual offices ` +
      `or concession stores) (${clusters.length}):`,
    ...clusters.map(([position, n]) => `  ${position} (lon, lat): ${n} rows`),
    '',
    `Centres with fewer than ${TOWN_CENTRES.fewRows} counted rows (${few.length}):`,
    ...few.map((centre) => `  ${centre.name} (${centre.borough}): ${total(centre)}`),
    '',
    'Rows with a map position, by authority (coverage differs, so centres are never compared):',
    ...register.authorities.map(({ authority, rows, positioned }) =>
      `  ${authority}: ${positioned} of ${rows}`),
    '',
    'Every centre: total (inside the boundary) · eat, drink, shop, stay:',
    ...centres.map((centre) => `  ${centre.id} ${centre.name}: ${total(centre)} (${centre.inside}) · ` +
      GROUPS.map((group) => centre.food[group]).join(', ')),
  ]);
}

function logSpotCounts(centres, rows, counted) {
  const total = (centre) => GROUPS.reduce((sum, group) => sum + centre.food[group], 0);
  const spot = ['West End', 'Camden Town', 'Angel', 'Brixton', 'Kingston', 'Richmond', 'Marylebone High Street',
    'Abbey Wood Village'];
  log(`  ${centres.length} centres; register ${rows} rows, ${counted} of the six types, rated or exempt, with a ` +
    'position');
  log(`  counts: ${spot.map((name) => {
    const centre = centres.find((c) => c.name === name);
    return centre ? `${name} ${total(centre)} (inside ${centre.inside})` : `${name} missing`;
  }).join('; ')}`);
  const atLeast = centres.filter((centre) => total(centre) >= TOWN_CENTRES.fewRows).length;
  const none = centres.filter((centre) => total(centre) === 0).length;
  log(`  ${atLeast} of ${centres.length} centres have at least ${TOWN_CENTRES.fewRows}; ${none} have none`);
}

// ---------------------------------------------------------------- step 5: the checks

function checkCentres(centres, published) {
  const problems = [];
  const { features, boroughs } = TOWN_CENTRES.expected;
  if (centres.length !== features) problems.push(`${centres.length} centres, expected ${features}`);
  if (published.length !== features) problems.push(`${published.length} published, expected ${features}`);
  const names = new Set(centres.map((centre) => centre.name));
  if (names.size !== features) problems.push(`${names.size} distinct names, expected ${features}`);
  const boroughNames = new Set(centres.map((centre) => centre.borough));
  if (boroughNames.size !== boroughs) problems.push(`${boroughNames.size} boroughs, expected ${boroughs}`);
  for (const centre of centres) {
    if (!isInside(centre.label, centre.geometry)) problems.push(`${centre.name}: label point outside its outline`);
  }
  for (const feature of published) {
    const { name, labelLng, labelLat } = feature.properties;
    if (!isInside([labelLng, labelLat], feature.geometry)) {
      problems.push(`${name}: label point outside its simplified outline`);
    }
  }
  if (problems.length > 0) throw new Error(`Town centres check failed:\n  ${problems.join('\n  ')}`);
  log(`  checks: ${features} centres, ${features} names, ${boroughs} boroughs, every label point inside`);
}

/**
 * The datum check (spec §3.2): the boundaries follow OS mapping, so their vertices lie close to OS roads. The median
 * distance from every full-detail boundary vertex to the nearest A- or B-road line of this build (the fallback map's
 * roads-main and roads-b, staged in step 3) must be at most TOWN_CENTRES.datumCheckMaxMedianMetres. A reprojection
 * without the OSGB36 shift gives about 71 m.
 */
async function checkDatum(centres) {
  const segments = [];
  for (const name of ['roads-main', 'roads-b']) {
    const { features } = JSON.parse(await readFile(outputPath(name), 'utf8'));
    for (const feature of features) {
      const lines = feature.geometry.type === 'LineString' ? [feature.geometry.coordinates] : feature.geometry.coordinates;
      for (const line of lines) {
        for (let i = 1; i < line.length; i += 1) segments.push([line[i - 1], line[i]]);
      }
    }
  }
  const index = new SegmentGrid(segments);
  const distances = [];
  for (const centre of centres) {
    for (const polygon of polygonsOf(centre.geometry)) {
      for (const ring of polygon) {
        for (const vertex of ring.slice(1)) distances.push(index.nearestMetres(vertex));
      }
    }
  }
  distances.sort((a, b) => a - b);
  const median = distances[Math.floor(distances.length / 2)];
  const within30 = distances.filter((d) => d <= 30).length / distances.length;
  log(`  datum check: median distance from ${distances.length} boundary vertices to the nearest A/B road ` +
    `${median.toFixed(1)} m (at most ${TOWN_CENTRES.datumCheckMaxMedianMetres}); ` +
    `${Math.round(within30 * 100)} % within 30 m`);
  if (!(median <= TOWN_CENTRES.datumCheckMaxMedianMetres)) {
    throw new Error(`Town centres: median ${median.toFixed(1)} m from the OS roads, more than ` +
      `${TOWN_CENTRES.datumCheckMaxMedianMetres} m. Was the reprojection changed (it must be ` +
      '-proj crs=wgs84 init=EPSG:27700, with the datum shift)?');
  }
}

/** Road segments in square cells of about CELL_METRES, for the nearest-road search of the datum check. */
const CELL_METRES = 250;
/** Distances beyond this many cells are reported as that far: only the median matters. */
const SEARCH_CELLS = 3;

class SegmentGrid {
  constructor(segments) {
    this.cellLat = CELL_METRES / 111_195;
    this.cellLng = this.cellLat / Math.cos((51.5 * Math.PI) / 180);
    this.cells = new Map();
    for (const segment of segments) {
      const [[x1, y1], [x2, y2]] = segment;
      const [cx1, cy1] = this.cellOf([Math.min(x1, x2), Math.min(y1, y2)]);
      const [cx2, cy2] = this.cellOf([Math.max(x1, x2), Math.max(y1, y2)]);
      for (let cx = cx1; cx <= cx2; cx += 1) {
        for (let cy = cy1; cy <= cy2; cy += 1) {
          const key = `${cx},${cy}`;
          if (!this.cells.has(key)) this.cells.set(key, []);
          this.cells.get(key).push(segment);
        }
      }
    }
  }

  cellOf([lng, lat]) {
    return [Math.floor(lng / this.cellLng), Math.floor(lat / this.cellLat)];
  }

  nearestMetres(point) {
    const [cx, cy] = this.cellOf(point);
    let best = SEARCH_CELLS * CELL_METRES;
    for (let dx = -SEARCH_CELLS; dx <= SEARCH_CELLS; dx += 1) {
      for (let dy = -SEARCH_CELLS; dy <= SEARCH_CELLS; dy += 1) {
        for (const [a, b] of this.cells.get(`${cx + dx},${cy + dy}`) ?? []) {
          best = Math.min(best, segmentDistanceMetres(point, a, b));
        }
      }
    }
    return best;
  }
}

