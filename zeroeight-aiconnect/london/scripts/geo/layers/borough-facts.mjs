// borough-facts.json: two or three context numbers per London borough for the Neighbourhood lines
// (L-2c spec §3; Q-9 (a)). Map context, never AI data. Keyed by GSS code (E09000001…E09000033):
//
//   name             the ONS borough name ("Kensington and Chelsea")
//   residents        ONS mid-year estimate, all ages (Nomis NM_2002_1), a whole number
//   residentsPeriod  "mid-2025"
//   railJourneys     ORR Table 1595: rail journeys a year with either end at a station in the
//                    borough (a journey inside the borough counted once); National Rail, Elizabeth
//                    line and Overground, no Tube; trips, not people
//   railPeriod       "Apr 2025 – Mar 2026"
//   railDays         days in that period (365), so the app's per-day average needs no typed number
//   museums          only where DCMS-sponsored museums are listed for the borough
//                    (config BOROUGH_FACTS.dcmsMuseums): { visits, month } — visits, not people
//
// Numbers are written exactly as the sources give them; the app rounds them for display (spec §3).
// The build stops if any of the 33 boroughs lacks residents or rail journeys, if a listed DCMS
// museum is missing from the table, or if a DCMS row is neither placed nor listed as left out.

import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { CACHE_DIR } from '../../lib/cache-dir.mjs';
import { log } from '../../lib/log.mjs';
import { BOROUGH_FACTS, ONS_BOROUGHS, STAGE_DIR } from '../config.mjs';
import { fetchContextSource, readContextSource } from '../lib/context-sources.mjs';
import { parseCsvObjects, signedWholeNumber, wholeNumber } from '../lib/csv.mjs';
import { readOdsSheet } from '../lib/ods.mjs';
import { writeReview } from '../lib/review.mjs';

/**
 * @param {{ boroughs: { collection: object } }} sources  the 33 ONS boroughs (codes and names)
 */
export async function buildBoroughFacts({ boroughs }) {
  const names = new Map(boroughs.collection.features.map((feature) => [
    feature.properties[ONS_BOROUGHS.codeField], feature.properties[ONS_BOROUGHS.nameField],
  ]));
  const codes = [...names.keys()].sort();

  const residents = residentsByCode(parseCsvObjects(await readContextSource('onsMidYear')));
  const rail = railJourneysByCode(
    parseCsvObjects(await readContextSource('orrJourneysBetweenAuthorities')));
  const museums = await museumVisitsByCode();

  const problems = codes.flatMap((code) => [
    ...(residents.has(code) ? [] : [`${code} ${names.get(code)}: no ONS residents`]),
    ...(rail.has(code) ? [] : [`${code} ${names.get(code)}: no ORR rail journeys`]),
  ]);
  if (problems.length > 0) throw new Error(`borough-facts:\n  ${problems.join('\n  ')}`);

  const facts = Object.fromEntries(codes.map((code) => [code, {
    name: names.get(code),
    residents: residents.get(code),
    residentsPeriod: BOROUGH_FACTS.residentsPeriod,
    railJourneys: rail.get(code),
    railPeriod: BOROUGH_FACTS.railPeriod,
    railDays: BOROUGH_FACTS.railDays,
    ...(museums.byCode.has(code)
      ? { museums: { visits: museums.byCode.get(code), month: BOROUGH_FACTS.dcmsMonth } }
      : {}),
  }]));
  await writeFile(join(STAGE_DIR, 'borough-facts.json'), `${JSON.stringify(facts, null, 2)}\n`);

  log(`  33 boroughs: residents (ONS ${BOROUGH_FACTS.residentsPeriod}), rail journeys ` +
    `(ORR ${BOROUGH_FACTS.railPeriod}); DCMS museum visits for ${museums.byCode.size} boroughs`);
  await writeReview('borough-facts', [
    'Neighbourhood facts (L-2c spec §3), as written to borough-facts.json, with the numbers the',
    'app will show after its rounding (residents to 100; rail to a million a year and 1,000 a day;',
    'museum visits to 1,000).',
    '',
    ...codes.map((code) => {
      const row = facts[code];
      const perDay = row.railJourneys / row.railDays;
      return `${code} ${row.name}: residents ${row.residents} (~${round(row.residents, 100)}); ` +
        `rail ${row.railJourneys} a year (~${Math.round(row.railJourneys / 1e6)} million; ` +
        `~${round(perDay, 1000)} a day)` +
        (row.museums ? `; museum visits ${row.museums.visits} in ${row.museums.month} ` +
          `(~${round(row.museums.visits, 1000)})` : '');
    }),
    '',
    'DCMS rows placed in a borough:',
    ...museums.used.map(([museum, code, visits]) => `  ${museum} → ${code} ${names.get(code)}: ${visits}`),
    'DCMS rows left out (each with its reason from BOROUGH_FACTS.dcmsLeftOut):',
    ...museums.unused.map((museum) => `  ${museum}`),
  ]);
}

/** ONS Nomis CSV → code → residents (mid-year, all ages, persons). */
function residentsByCode(rows) {
  const byCode = new Map();
  for (const row of rows) {
    if (row.DATE_NAME !== '2025') throw new Error(`ONS: unexpected date "${row.DATE_NAME}"`);
    const value = wholeNumber(row.OBS_VALUE);
    if (value === null) throw new Error(`ONS: no number for ${row.GEOGRAPHY_CODE}`);
    byCode.set(row.GEOGRAPHY_CODE, value);
  }
  return byCode;
}

/**
 * ORR Table 1595 → code → journeys a year with either end in the borough. Each row is one pair of
 * local authorities ("Camden to or from Westminster"); a row whose two ends are the same borough
 * is a journey inside it and counts once. ORR's few negative rows (adjustments) are added as
 * they are, so the sums match ORR's own figures.
 */
function railJourneysByCode(rows) {
  const byCode = new Map();
  const add = (code, journeys) => byCode.set(code, (byCode.get(code) ?? 0) + journeys);
  const period = rows.filter((row) => row.time_period === BOROUGH_FACTS.railPeriodRow);
  if (period.length === 0) throw new Error(`ORR 1595: no rows for "${BOROUGH_FACTS.railPeriodRow}"`);

  for (const row of period) {
    const journeys = signedWholeNumber(row.journeys); // a few small negative adjustments exist
    if (journeys === null) throw new Error(`ORR 1595: no number in "${row.local_authority_flow}"`);
    const first = row.local_authority_county_or_unitary_code_1;
    const second = row.local_authority_county_or_unitary_code_2;
    add(first, journeys);
    if (second !== first) add(second, journeys);
  }
  return byCode;
}

/** DCMS Table 1a, the configured month → code → visits, plus what was used and left out. */
async function museumVisitsByCode() {
  const ods = await fetchContextSource('dcmsMuseumVisits');
  const rows = await readOdsSheet(ods, join(CACHE_DIR, 'extract', 'DCMS'), BOROUGH_FACTS.dcmsSheet);

  const header = rows.find((row) => row[0] === 'Museum Name');
  const column = header?.indexOf(BOROUGH_FACTS.dcmsMonth) ?? -1;
  if (column < 0) throw new Error(`DCMS: no column "${BOROUGH_FACTS.dcmsMonth}" in ${BOROUGH_FACTS.dcmsSheet}`);

  const byCode = new Map();
  const used = [];
  const unused = [];
  const found = new Set();
  for (const row of rows.slice(rows.indexOf(header) + 1)) {
    if (!row[0]) continue;
    const museum = row[0].replace(/\s*\[Note \d+\]/g, '').trim();
    const code = BOROUGH_FACTS.dcmsMuseums[museum];
    if (!code) {
      checkLeftOut(museum, row[column]);
      unused.push(`${museum} (${BOROUGH_FACTS.dcmsLeftOut[museum]})`);
      continue;
    }
    const visits = wholeNumber(row[column]);
    if (visits === null) throw new Error(`DCMS: no number for ${museum} in ${BOROUGH_FACTS.dcmsMonth}`);
    byCode.set(code, (byCode.get(code) ?? 0) + visits);
    used.push([museum, code, visits]);
    found.add(museum);
  }
  const missing = Object.keys(BOROUGH_FACTS.dcmsMuseums).filter((museum) => !found.has(museum));
  if (missing.length > 0) throw new Error(`DCMS: listed museums not in the table: ${missing.join(', ')}`);
  return { byCode, used, unused };
}

/**
 * A DCMS row that is not placed in a borough must be named in BOROUGH_FACTS.dcmsLeftOut, and a
 * row left out as 'closed' must have no visits. Otherwise a London site could silently drop out of
 * its borough's museum line (as V&A East Storehouse once did), so the build stops.
 */
function checkLeftOut(museum, cell) {
  const reason = BOROUGH_FACTS.dcmsLeftOut[museum];
  if (!reason) {
    throw new Error(`DCMS: row "${museum}" is neither placed in a borough (BOROUGH_FACTS.dcmsMuseums) ` +
      'nor listed with a reason (BOROUGH_FACTS.dcmsLeftOut)');
  }
  if (reason === 'closed' && (wholeNumber(cell) ?? 0) > 0) {
    throw new Error(`DCMS: "${museum}" is listed as closed but has ${cell} visits`);
  }
}

function round(value, step) {
  return (Math.round(value / step) * step).toLocaleString('en-GB');
}
