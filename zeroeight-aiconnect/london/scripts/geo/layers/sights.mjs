// sights.geojson: "Places to know" (L-2c spec §2.4; Q-7 (a), night default) — museums, theatres and
// concert halls, Thames bridges, Royal Parks and gardens, markets. One point per row of
// scripts/geo/sights/sights.csv (a short list we keep in the open, DRAFT for owner review). Nothing
// here comes from AI answers.
//
//   id      the row's place in the CSV (1, 2, …), for the app's hover state
//   name    the row's display_name (the current public name)
//   kind    museum | theatre | bridge | park | market
//   tier    "A" (icon from z12, label from z14) | "B" (from z15)
//
// Every position comes from the source the row cites, never typed in, except the few `hand` rows:
//
//   nhle:<entry>          Historic England listed building: its register point (GOV.UK Planning
//                         Data). `nhle:<a>+<b>`: a bridge listed in two entries, one per bank or
//                         borough: the point midway between the two.
//   nhle-park:<entry>     Historic England registered park or garden: its register point.
//   oml-ib:<OS DISTNAME>  OS OpenMap Local ImportantBuilding (Museum, Art Gallery): a point inside
//                         the largest OS outline of that name.
//   hand                  the row's own lon, lat, placed on OS data as its `note` says (a building
//                         outline's inner point, the middle of an OS bridge deck).
//
// The build stops when a cited entry or OS name is missing, when a register's name differs from
// the row's `register_name` (a wrong list entry number), when a grade differs from the row's
// reason, or when any point falls outside the frame (L-2c spec §2.4: "fails if an id disappears").
//
// The file is not a start file: the app loads it on the first switch-on of Places to know.

import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { CACHE_DIR } from '../../lib/cache-dir.mjs';
import { log } from '../../lib/log.mjs';
import { CONTEXT_SOURCES, SIGHTS, outputPath } from '../config.mjs';
import { fetchContextSource } from '../lib/context-sources.mjs';
import { parseCsvObjects } from '../lib/csv.mjs';
import { clipArgument } from '../lib/frame.mjs';
import { featureCollectionText, roundCoordinate } from '../lib/geojson.mjs';
import { readShapefiles, runMapshaper } from '../lib/mapshaper.mjs';
import { planningDataUrl, readPlanningDataEntities } from '../lib/planning-data.mjs';
import { distanceMetres } from '../lib/points.mjs';
import { writeReview } from '../lib/review.mjs';

const COLUMNS = ['id', 'kind', 'display_name', 'register_name', 'source', 'reason', 'tier', 'lon',
  'lat', 'checked_on', 'note'];
const WORK_FILE = join(CACHE_DIR, 'work', 'points', 'sights-important-buildings.geojson');

/**
 * @param {{ openMapLocal: Record<string, string[]>, frame: number[] }} sources
 * @returns {Promise<Array<object>>} the rows with their positions, for ATTRIBUTION.md
 */
export async function buildSights({ openMapLocal, frame }) {
  // 1. The rows, checked for shape (columns, kinds, tiers, reasons, sources).
  const rows = await readRows();

  // 2. A position for every row, from the source it cites.
  await placeFromRegister(rows, 'nhle', 'historicEnglandListed');
  await placeFromRegister(rows, 'nhle-park', 'historicEnglandParks');
  await placeFromImportantBuildings(rows, openMapLocal.ImportantBuilding, frame);
  placeByHand(rows);

  const [west, south, east, north] = frame;
  const outside = rows.filter(({ position: [lng, lat] }) =>
    lng < west || lng > east || lat < south || lat > north);
  if (outside.length > 0) {
    throw new Error(`sights.csv: outside the map frame: ${outside.map((row) => row.id).join(', ')}`);
  }

  // 3. The file, in CSV order.
  const features = rows.map((row, i) => ({
    type: 'Feature',
    id: i + 1,
    geometry: { type: 'Point', coordinates: row.position.map(roundCoordinate) },
    properties: { name: row.display_name, kind: row.kind, tier: row.tier },
  }));
  await writeFile(outputPath('sights'), featureCollectionText(features));

  // 4. What was built, for a person to read.
  const count = (key, value) => rows.filter((row) => row[key] === value).length;
  log(`  ${rows.length} places: ` +
    `${SIGHTS.kinds.map((kind) => `${count('kind', kind)} ${kind}`).join(', ')}; ` +
    `tier A ${count('tier', 'A')}, tier B ${count('tier', 'B')}; ` +
    `by source: ${['nhle', 'nhle-park', 'oml-ib', 'hand']
      .map((type) => `${type} ${rows.filter((row) => row.sourceType === type).length}`).join(', ')}`);
  await writeReviewList(rows);
  return rows;
}

// ---------------------------------------------------------------------------
// 1. Rows

async function readRows() {
  const text = await readFile(SIGHTS.csv, 'utf8');
  // Lines starting with "#" are comments (the DRAFT header).
  const table = text.split('\n').filter((line) => !line.startsWith('#')).join('\n');
  const header = table.slice(0, table.indexOf('\n')).split(',');
  if (header.join(',') !== COLUMNS.join(',')) {
    throw new Error(`sights.csv: columns must be ${COLUMNS.join(', ')}`);
  }

  const rows = parseCsvObjects(table);
  const problems = [];
  const ids = new Set();
  for (const row of rows) {
    const where = `sights.csv row "${row.id}"`;
    if (!/^[a-z0-9-]+$/.test(row.id) || ids.has(row.id)) problems.push(`${where}: id empty, odd or repeated`);
    ids.add(row.id);
    if (!SIGHTS.kinds.includes(row.kind)) problems.push(`${where}: kind "${row.kind}"`);
    if (!SIGHTS.tiers.includes(row.tier)) problems.push(`${where}: tier "${row.tier}"`);
    if (!SIGHTS.reasons.includes(row.reason)) problems.push(`${where}: reason "${row.reason}"`);
    if (!row.display_name.trim()) problems.push(`${where}: no display_name`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(row.checked_on)) problems.push(`${where}: checked_on "${row.checked_on}"`);

    Object.assign(row, parseSource(row.source));
    if (!row.sourceType) problems.push(`${where}: source "${row.source}"`);
    if (row.sourceType === 'nhle-park' && row.kind !== 'park') problems.push(`${where}: nhle-park on a ${row.kind}`);
    if (row.reason.startsWith('Listed Grade') && row.sourceType !== 'nhle') {
      problems.push(`${where}: a listing grade needs an nhle: source`);
    }
    if (row.reason.startsWith('Registered park') && row.sourceType !== 'nhle-park') {
      problems.push(`${where}: a park grade needs an nhle-park: source`);
    }
    const hasPosition = row.lon !== '' || row.lat !== '';
    if (row.sourceType === 'hand' && !row.note.trim()) problems.push(`${where}: a hand row needs a note`);
    if (row.sourceType !== 'hand' && hasPosition) problems.push(`${where}: only hand rows carry lon, lat`);
    if (row.sourceType !== 'hand' && !row.register_name) problems.push(`${where}: no register_name`);
  }
  if (problems.length > 0) throw new Error(problems.join('\n'));
  return rows;
}

/** "nhle:1066392" → { sourceType: 'nhle', references: ['1066392'] }; unknown → {}. */
function parseSource(source) {
  let match = /^nhle:(\d+(?:\+\d+)*)$/.exec(source);
  if (match) return { sourceType: 'nhle', references: match[1].split('+') };
  match = /^nhle-park:(\d+)$/.exec(source);
  if (match) return { sourceType: 'nhle-park', references: [match[1]] };
  match = /^oml-ib:(.+)$/.exec(source);
  if (match) return { sourceType: 'oml-ib', osName: match[1] };
  if (source === 'hand') return { sourceType: 'hand' };
  return {};
}

// ---------------------------------------------------------------------------
// 2. Positions

/** nhle / nhle-park rows: one Planning Data query for all their list entries (cached, pinned). */
async function placeFromRegister(rows, sourceType, sourceKey) {
  const cited = rows.filter((row) => row.sourceType === sourceType);
  if (cited.length === 0) return;
  const register = CONTEXT_SOURCES[sourceKey];
  const url = planningDataUrl(register, cited.flatMap((row) => row.references));
  const entities = readPlanningDataEntities(
    await readFile(await fetchContextSource(sourceKey, { url }), 'utf8'), register);

  const problems = [];
  for (const row of cited) {
    const found = row.references.map((reference) => entities.get(reference));
    if (found.some((entity) => !entity)) {
      problems.push(`${row.id}: list entry ${row.references.join('+')} not in the register`);
      continue;
    }
    const names = found.map((entity) => entity.name).join(' + ');
    if (names !== row.register_name) {
      problems.push(`${row.id}: the register says "${names}", the row "${row.register_name}"`);
    }
    const grade = /Grade (I|II\*|II)$/.exec(row.reason)?.[1];
    if (grade && found.some((entity) => entity.grade !== grade)) {
      problems.push(`${row.id}: grade ${found.map((entity) => entity.grade).join('+')}, ` +
        `the row's reason says ${grade}`);
    }
    // One entry: its point. Two (a bridge listed per bank): the point midway between them.
    row.position = [0, 1].map((axis) =>
      found.reduce((sum, entity) => sum + entity.position[axis], 0) / found.length);
    row.registerGrade = found.map((entity) => entity.grade).join('+');
  }
  if (problems.length > 0) throw new Error(`sights.csv (${sourceType}):\n  ${problems.join('\n  ')}`);
}

/** oml-ib rows: a point inside the largest OS ImportantBuilding outline with that exact name. */
async function placeFromImportantBuildings(rows, shapefiles, frame) {
  const cited = rows.filter((row) => row.sourceType === 'oml-ib');
  if (cited.length === 0) return;
  const names = JSON.stringify([...new Set(cited.map((row) => row.osName))].sort());
  const classes = JSON.stringify(SIGHTS.importantBuildingClasses);

  await runMapshaper([
    ...readShapefiles(shapefiles, 'buildings'),
    // An outline on a grid-square edge is in both squares' files.
    ['-uniq', 'ID'],
    ['-filter', `${classes}.includes(CLASSIFICA) && ${names}.includes(DISTNAME)`],
    // Area in square metres on the British National Grid, before reprojecting.
    ['-each', 'area = Math.round(this.area)'],
    ['-points', 'inner'],
    ['-filter-fields', 'ID,DISTNAME,area'],
    ['-proj', 'wgs84'],
    ['-clip', clipArgument(frame)],
    ['-o', WORK_FILE, 'format=geojson', 'geojson-type=FeatureCollection', 'precision=0.0000001'],
  ]);
  const { features } = JSON.parse(await readFile(WORK_FILE, 'utf8'));

  const problems = [];
  for (const row of cited) {
    const outlines = features
      .filter((feature) => feature.properties.DISTNAME === row.osName)
      .sort((a, b) => b.properties.area - a.properties.area ||
        a.properties.ID.localeCompare(b.properties.ID));
    if (outlines.length === 0) {
      problems.push(`${row.id}: no OS ImportantBuilding named "${row.osName}" in the frame`);
      continue;
    }
    const [largest] = outlines;
    const far = outlines.filter((outline) => distanceMetres(outline.geometry.coordinates,
      largest.geometry.coordinates) > SIGHTS.importantBuildingSpreadMetres);
    if (far.length > 0) {
      problems.push(`${row.id}: OS has "${row.osName}" in more than one place ` +
        `(${far.length} outline(s) over ${SIGHTS.importantBuildingSpreadMetres} m from the largest)`);
      continue;
    }
    row.position = largest.geometry.coordinates;
    row.osOutlines = outlines.length;
    row.osArea = largest.properties.area;
  }
  if (problems.length > 0) throw new Error(`sights.csv (oml-ib):\n  ${problems.join('\n  ')}`);
}

/** hand rows: their own lon, lat (how each was placed on OS data is in its note). */
function placeByHand(rows) {
  for (const row of rows.filter((r) => r.sourceType === 'hand')) {
    const position = [Number(row.lon), Number(row.lat)];
    if (row.lon === '' || row.lat === '' || position.some((value) => !Number.isFinite(value))) {
      throw new Error(`sights.csv row "${row.id}": a hand row needs lon and lat`);
    }
    row.position = position;
  }
}

// ---------------------------------------------------------------------------
// 4. Review list

async function writeReviewList(rows) {
  const lines = [
    'Places to know (L-2c spec §2.4), resolved from sights.csv (DRAFT for owner review).',
    'id · kind · tier · display name · source → position · register name (grade) · reason',
    '',
  ];
  for (const row of rows) {
    const [lng, lat] = row.position;
    const register = row.sourceType === 'hand' ? 'hand row: ' + row.note
      : row.sourceType === 'oml-ib'
        ? `OS "${row.osName}" (${row.osOutlines} outline(s), largest ${row.osArea} m²)`
        : `"${row.register_name}" (${row.registerGrade})`;
    lines.push(`  ${row.id} · ${row.kind} · ${row.tier} · ${row.display_name} · ${row.source} → ` +
      `${lng.toFixed(5)}, ${lat.toFixed(5)} · ${register} · ${row.reason}`);
  }

  const close = [];
  rows.forEach((a, i) => rows.slice(i + 1).forEach((b) => {
    const metres = distanceMetres(a.position, b.position);
    if (metres < SIGHTS.reviewCloserThanMetres) close.push(`  ${a.id} ↔ ${b.id}: ${Math.round(metres)} m`);
  }));
  lines.push('', `Marks closer than ${SIGHTS.reviewCloserThanMetres} m to each other (${close.length}):`,
    ...close);
  await writeReview('sights', lines);
}
