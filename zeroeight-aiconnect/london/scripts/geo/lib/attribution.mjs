// Writes ATTRIBUTION.md from the sources actually used in this build, so the
// credits always name the exact data releases. Written to the staging folder;
// lib/publish.mjs copies it into public/geo. L-2 spec §3.14.

import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { CONTEXT_SOURCES, STAGE_DIR } from '../config.mjs';

const OGL = 'Open Government Licence v3.0 — https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/';
const OS_TERMS = 'OS OpenData licence — http://os.uk/opendata/licence (as in doc/licence.txt of each archive)';
const ONS_TERMS = 'ONS geography licences — https://www.ons.gov.uk/methodology/geography/licences';

/**
 * The credit line shown on the map (t:340, t:804), also the archive's metadata `attribution`.
 *
 * @param {string} year  the newest year among the data releases
 */
export function creditLine(year) {
  return `Contains OS data © Crown copyright and database right ${year}. ` +
    `Contains National Statistics data © Crown copyright and database right ${year}.`;
}

/**
 * @param {{ year: string, sources: object[], sights: object[] }} build
 *   year:    copyright year for the credit lines;
 *   sources: one entry per source, see build.mjs; `usedFor` lists output file names;
 *   sights:  the rows of sights.csv as layers/sights.mjs resolved them (L-2c spec §5.4: each
 *            row's register name is listed).
 */
export async function writeAttribution({ year, sources, sights }) {
  const osLine = `Contains OS data © Crown copyright and database right ${year}`;
  const onsLine = 'Source: Office for National Statistics licensed under the Open Government Licence v.3.0';

  // OS and the ONS boundaries (L-1, L-2) keep their sections exactly; the L-2c context sources
  // (they carry their own `credit`) get theirs after them.
  const baseSections = sources.filter((source) => !source.credit).map((source) => [
    `### ${source.name} (${source.version})`,
    '',
    `- Publisher: ${source.publisher}`,
    `- Licence: ${OGL}`,
    `- Terms: ${source.publisher === 'Ordnance Survey' ? OS_TERMS : ONS_TERMS}`,
    `- Product page: ${source.url}`,
    ...(source.dataUrl ? [`- Data service: ${source.dataUrl}`] : []),
    ...(source.areas ? [`- Areas downloaded: ${source.areas.join(', ')}`] : []),
    `- Used for: ${source.usedFor.join(', ')}`,
    `- Credit: ${source.publisher === 'Ordnance Survey' ? osLine : `${onsLine}. ${osLine}`}`,
    '',
  ].join('\n'));
  const contextSections = sources.filter((source) => source.credit).map(contextSection);
  const layerCredits = Object.values(CONTEXT_SOURCES)
    .filter((source) => source.mapCredit)
    .map((source) => `- \`${source.mapCredit}\` (${source.publisher}) — while ${source.mapCreditWhile} is drawn`);

  // Places to know (L-2c spec §2.4, §5.4): where each row's position comes from, by name. A hand row has no
  // register to point to, so its line carries the whole story here, in the public file: where it was placed (its
  // note, which names the OS data used) and the position itself. sights.csv stays in the build's repository only.
  const sightLines = sights.map((row) => {
    const from = {
      'nhle': `Historic England list entry ${row.references?.join(' and ')}: "${row.register_name}"`,
      'nhle-park': `Historic England register of parks and gardens, entry ${row.references?.[0]}: "${row.register_name}"`,
      'oml-ib': `Ordnance Survey OpenMap Local ImportantBuilding "${row.register_name}"`,
      'hand': handPlacement(row),
    }[row.sourceType];
    return `- ${row.display_name} (${row.kind}) — ${from}; reason: ${row.reason}`;
  });

  const text = [
    '# Map data: sources and attribution',
    '',
    'Written by `npm run geo:build` (scripts/geo). Do not edit by hand.',
    '',
    '## Credit shown on the map',
    '',
    'Bottom right, always visible, and in print (TZ §6, layer 9):',
    '',
    `> ${creditLine(year)}`,
    '',
    ALL_OPEN_DATA,
    'No OpenStreetMap, Google, TfL or Wikidata data is used.',
    '',
    '## Extra credits shown only while a layer is drawn (L-2c spec §5.4)',
    '',
    ...layerCredits,
    '',
    'The Neighbourhood lines (borough-facts.json) name their own source and period in each line',
    '(ONS, ORR, DCMS), so they add nothing to the credit on the map.',
    '',
    '## Places to know (sights.geojson)',
    '',
    'A short list we keep in the open: every row is listed below, with where its position comes from and',
    'why it is included (DRAFT for owner review; the build reads it from `scripts/geo/sights/sights.csv`).',
    'Not from AI answers. Inclusion reasons are external and checkable: "DCMS-sponsored" against the',
    'DCMS museums and galleries table below; listing and park grades against the Historic England',
    'registers (checked by the build); "Royal Park" against Schedule 1 of The Royal Parks and Other',
    'Open Spaces Regulations 1997 (SI 1997/1639), legislation.gov.uk, read 30 Nov 2026: contains',
    'public sector information licensed under the Open Government Licence v3.0.',
    '',
    ...sightLines,
    '',
    '## Sources',
    '',
    ...baseSections,
    ...contextSections,
    '## Map label font',
    '',
    'Glyphs in `../fonts/` are built from Noto Sans by `npm run glyphs:build`.',
    'Noto Sans © The Noto Project Authors, SIL Open Font License 1.1 (`../fonts/OFL.txt`).',
    'Noto Sans Math © The Noto Project Authors, SIL Open Font License 1.1 ' +
      '(`../fonts/OFL-NotoSansMath.txt`):',
    'the source of `≈` (U+2248), merged into range `8704-8959` of all three stacks.',
    '',
  ].join('\n');

  await writeFile(join(STAGE_DIR, 'ATTRIBUTION.md'), text);
}

/**
 * The ATTRIBUTION.md line about licences. L-2h: the Europe view's Natural Earth shapes are the one exception to the
 * Open Government Licence.
 */
export const ALL_OPEN_DATA = 'All map data here is open data under the Open Government Licence v3.0, except the ' +
  "Europe view's country shapes: Natural Earth, public domain (see Sources).";

/** One L-2c-style source section (a context source with its own `credit`); `licence` defaults to the OGL. */
export function contextSection(source) {
  return [
    `### ${source.name} (${source.version})`,
    '',
    `- Publisher: ${source.publisher}`,
    `- Licence: ${source.licence ?? OGL}`,
    `- Product page: ${source.url}`,
    `- File: ${source.dataUrl}`,
    `- Downloaded: ${source.downloaded}${source.sha256 ? ` (${sha256Words(source)})` : ''}`,
    `- Used for: ${source.use} — ${source.usedFor.join(', ')}`,
    `- Credit: ${source.credit}`,
    '',
  ].join('\n');
}

/** A hand row's line: placed by hand on OS data, how (its note), and where (lon, lat to 5 decimals, about 1 m). */
function handPlacement(row) {
  const [lng, lat] = row.position;
  const note = row.note.trim().replace(/\.$/, '');
  return `placed by hand on Ordnance Survey data at ${lng.toFixed(5)}, ${lat.toFixed(5)} (lon, lat): ${note}`;
}

/** 'SHA-256 …', or 'SHA-256 of the copy's manifest.json …' when the hash is of a file that pins the others. */
function sha256Words(source) {
  return source.sha256Of ? `SHA-256 of ${source.sha256Of} ${source.sha256}` : `SHA-256 ${source.sha256}`;
}
