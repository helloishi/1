// stations.geojson: OS OpenMap Local `RailwayStation` points in the frame, same-name points within
// 400 m merged (L-2 spec §3.5), each with its modes, the name the map shows and a tier
// (L-2c spec §2.2). Every list and threshold is in config `STATIONS`.
//
//   name         OS `DISTNAME` as given (the app's hide rule compares it with landmark titles)
//   display      the name shown: capitals fixed, Tube-line suffix stripped, terminal display name
//   modes        "rail", "underground", "dlr", "tram" or "lrt" (light rail NaPTAN could not
//                split), comma-joined in a fixed order: "rail,underground"
//   symbol       what the map draws: rail, tube, lrt (DLR), tram, multi (two or more modes)
//   tier         1 London terminal · 2 two or more modes, ≥ 10 million ORR rail entries and exits,
//                or ≥ 4 NaPTAN Tube platforms · 3 every other station
//   complex      only on the members of a complex (King's Cross St Pancras, Bank / Monument,
//                Waterloo): the one label shown for the group at z12–13
//   complexLead  true on the member that carries that label
//
// Sources: OS (already credited), DfT NaPTAN (DLR vs tram; Tube platform count) and ORR Table 1410
// (rail entries and exits), both downloaded and pinned in config CONTEXT_SOURCES. No NaPTAN or ORR
// number is written into the file: they only decide `modes` and `tier`.

import { writeFile } from 'node:fs/promises';

import { log } from '../../lib/log.mjs';
import { STATIONS, outputPath } from '../config.mjs';
import { readContextSource } from '../lib/context-sources.mjs';
import { parseCsvObjects, wholeNumber } from '../lib/csv.mjs';
import { featureCollectionText, roundCoordinate } from '../lib/geojson.mjs';
import { readOsPoints } from '../lib/os-points.mjs';
import { compareText, groupSameNameNearby } from '../lib/points.mjs';
import { writeReview } from '../lib/review.mjs';
import {
  displayNameOf,
  modesOf,
  naptanStations,
  nearestWithin,
  orrLargeStations,
  orrNameKey,
  orderedModes,
  symbolOf,
  tierOf,
} from '../lib/station-tiers.mjs';

/**
 * - `id`: 1, 2, 3… in order of OS name, then position, so it is the same on every build of the
 *   same data. A merged station sits at the mean position of its points.
 *
 * @param {{ openMapLocal: Record<string, string[]>, frame: number[] }} sources
 */
export async function buildStations({ openMapLocal, frame }) {
  // 1. OS points, merged per name.
  const points = await readOsPoints(openMapLocal.RailwayStation, frame, {
    layer: 'stations',
    fields: ['CLASSIFICA'],
  });
  const groups = groupSameNameNearby(points, STATIONS.mergeWithinMetres);
  const stations = groups.map(toStation).sort(
    (a, b) => compareText(a.osName, b.osName) ||
      a.position[0] - b.position[0] || a.position[1] - b.position[1],
  );

  // 2. NaPTAN: DLR or tram for light rail; Tube platforms for the tier.
  const naptan = naptanStations(parseCsvObjects(await readContextSource('naptan')), STATIONS);
  const unsplit = splitLightRail(stations, naptan);
  const unmatchedTube = countTubePlatforms(stations, naptan);

  // 3. ORR Table 1410: stations with at least the threshold of rail entries and exits.
  const orrLarge = orrLargeStations(parseCsvObjects(await readContextSource('orrStationUsage')),
    STATIONS.orrMinEntriesExits, wholeNumber);
  const orrOutside = joinOrr(stations, orrLarge);

  // 4. Tier, display name, symbol, complexes.
  for (const station of stations) {
    Object.assign(station, tierOf(station, STATIONS));
    station.display = displayNameOf(station.osName, STATIONS);
    station.symbol = symbolOf(station.modes, STATIONS.symbols);
  }
  checkTerminals(stations);
  markComplexes(stations);

  const features = stations.map((station, index) => ({
    type: 'Feature',
    id: index + 1,
    geometry: { type: 'Point', coordinates: station.position },
    properties: {
      name: station.osName,
      display: station.display,
      modes: station.modes.join(','),
      symbol: station.symbol,
      tier: station.tier,
      ...(station.complex ? { complex: station.complex } : {}),
      ...(station.complexLead ? { complexLead: true } : {}),
    },
  }));
  await writeFile(outputPath('stations'), featureCollectionText(features));

  // 5. Counts in the log, every decision in the review list.
  const merged = groups.filter((group) => group.length > 1).map((group) => group[0].name);
  log(`  ${points.length} OS points → ${stations.length} stations; merged: ${merged.join(', ')}`);
  log(`  symbols: ${countBy(stations, (s) => s.symbol)}; tiers: ${countBy(stations, (s) => `T${s.tier}`)}`);
  log(`  modes: ${countBy(stations.flatMap((s) => s.modes), (mode) => mode)}`);
  await writeReview('stations', reviewLines({ stations, unsplit, unmatchedTube, orrOutside }));
}

/** One station from a group of same-name OS points. */
function toStation(group) {
  const mean = (axis) => group.reduce((sum, point) => sum + point.position[axis], 0) / group.length;
  return {
    osName: group[0].name,
    position: [roundCoordinate(mean(0)), roundCoordinate(mean(1))],
    modes: modesOf(group.map((point) => point.properties.CLASSIFICA), STATIONS.osClassModes),
    tubePlatforms: 0,
    orr: null,
  };
}

/**
 * OS "light rail" → DLR or tram: the mode of the nearest NaPTAN DLR or tram station within reach.
 * Returns the stations left as `lrt`.
 */
function splitLightRail(stations, naptan) {
  const lightRail = naptan.filter((stop) => stop.mode === 'dlr' || stop.mode === 'tram');
  const unsplit = [];
  for (const station of stations.filter((s) => s.modes.includes('lrt'))) {
    const nearest = nearestWithin(station.position, lightRail, STATIONS.joinWithinMetres);
    if (!nearest) {
      unsplit.push(station.osName);
      continue;
    }
    const stop = nearest.item;
    station.modes = orderedModes(station.modes.map((mode) => (mode === 'lrt' ? stop.mode : mode)));
    station.naptanLightRail = `${stop.code} ${stop.name} (${Math.round(nearest.metres)} m)`;
  }
  return unsplit;
}

/**
 * Each NaPTAN Tube station gives its platform count to the nearest OS station with the
 * Underground mode within reach. Returns the NaPTAN stations with enough platforms that found none.
 */
function countTubePlatforms(stations, naptan) {
  const underground = stations.filter((station) => station.modes.includes('underground'));
  const unmatched = [];
  for (const stop of naptan.filter((s) => s.mode === 'underground')) {
    const nearest = nearestWithin(stop.position, underground, STATIONS.joinWithinMetres);
    if (!nearest) {
      if (stop.platforms >= STATIONS.naptanMinTubePlatforms) unmatched.push(stop.name);
      continue;
    }
    const station = nearest.item;
    station.tubePlatforms = Math.max(station.tubePlatforms, stop.platforms);
  }
  return unmatched;
}

/**
 * ORR stations at or above the threshold → OS stations with a rail mode, by name key or alias.
 * Stops the build when a London one finds no OS station or more than one. Returns the names of
 * the ORR stations outside London that found none (outside the frame, as expected).
 */
function joinOrr(stations, orrLarge) {
  const rail = stations.filter((station) => station.modes.includes('rail'));
  const problems = [];
  const outside = [];
  for (const orr of orrLarge) {
    const alias = STATIONS.orrNameAliases[orr.name];
    const matches = alias
      ? stations.filter((station) => station.osName === alias)
      : rail.filter((station) => orrNameKey(station.osName) === orrNameKey(orr.name));
    if (matches.length === 1) {
      matches[0].orr = orr;
    } else if (matches.length > 1) {
      problems.push(`${orr.name}: ${matches.length} OS stations (${matches.map((s) => s.osName).join(', ')})`);
    } else if (orr.region === 'London') {
      problems.push(`${orr.name} (${orr.tlc}): no OS station with a rail mode`);
    } else {
      outside.push(`${orr.name} (${orr.region})`);
    }
  }
  if (problems.length > 0) {
    throw new Error('ORR Table 1410 join failed; add the OS name to config ' +
      `STATIONS.orrNameAliases:\n  ${problems.join('\n  ')}`);
  }
  return outside;
}

/** Every terminal is found exactly once (spec §2.2: "the build fails if any T1 name is not found"). */
function checkTerminals(stations) {
  const problems = Object.keys(STATIONS.terminals)
    .map((name) => [name, stations.filter((station) => station.osName === name).length])
    .filter(([, count]) => count !== 1)
    .map(([name, count]) => `${name}: ${count} stations`);
  if (problems.length > 0) {
    throw new Error(`London terminals not found exactly once:\n  ${problems.join('\n  ')}`);
  }
}

/** `complex` on every member, `complexLead` on the lead; each member found exactly once. */
function markComplexes(stations) {
  for (const { label, lead, members } of STATIONS.complexes) {
    for (const member of members) {
      const found = stations.filter((station) => station.osName === member);
      if (found.length !== 1) {
        throw new Error(`Station complex "${label}": "${member}" found ${found.length} times`);
      }
      found[0].complex = label;
      if (member === lead) found[0].complexLead = true;
    }
  }
}

function reviewLines({ stations, unsplit, unmatchedTube, orrOutside }) {
  const line = (s) => `  ${s.display}${s.display !== s.osName ? ` [OS: ${s.osName}]` : ''} · ` +
    `${s.modes.join('+')} · ${s.reasons.join('; ')}`;
  const renamed = stations.filter((s) => s.display !== s.osName);
  return [
    'Stations (L-2c spec §2.2): tiers, modes and names, written by npm run geo:build.',
    '',
    `Tier 1 (${stations.filter((s) => s.tier === 1).length}):`,
    ...stations.filter((s) => s.tier === 1).map(line),
    '',
    `Tier 2 (${stations.filter((s) => s.tier === 2).length}):`,
    ...stations.filter((s) => s.tier === 2).map(line),
    '',
    `Display names that differ from the OS name (${renamed.length}):`,
    ...renamed.map((s) => `  ${s.osName} → ${s.display}`),
    '',
    `Light rail split by NaPTAN (${stations.filter((s) => s.naptanLightRail).length}):`,
    ...stations.filter((s) => s.naptanLightRail).map((s) => `  ${s.osName}: ${s.modes.join('+')} ← ${s.naptanLightRail}`),
    `Light rail left unsplit (lrt): ${unsplit.join(', ') || 'none'}`,
    `NaPTAN Tube stations with enough platforms but no OS Underground station within reach: ${unmatchedTube.join(', ') || 'none'}`,
    `ORR stations at or above the threshold outside London with no OS station (expected: outside the frame): ${orrOutside.join(', ') || 'none'}`,
    '',
    'Complexes:',
    ...stations.filter((s) => s.complex).map((s) => `  ${s.complex}: ${s.osName}${s.complexLead ? ' (lead)' : ''}`),
  ];
}

/** "rail 300, tube 200" */
function countBy(items, keyOf) {
  const counts = new Map();
  for (const item of items) counts.set(keyOf(item), (counts.get(keyOf(item)) ?? 0) + 1);
  return [...counts].sort(([a], [b]) => compareText(String(a), String(b)))
    .map(([key, count]) => `${key} ${count}`).join(', ');
}
