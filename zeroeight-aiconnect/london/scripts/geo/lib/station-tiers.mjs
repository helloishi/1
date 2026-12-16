// Station modes, display names and tiers (L-2c spec §2.2). Pure functions over plain objects: the
// layer file (layers/stations.mjs) reads the files and passes the rows in, so this file can be
// tested without the cache. Every list and threshold comes from config `STATIONS`.

import { distanceMetres } from './points.mjs';
import { normaliseOsName } from './os-names.mjs';

// ---------------------------------------------------------------------------
// Modes

/**
 * The modes of one station (a group of same-name OS points), from their OS classes.
 *
 * @param {string[]} osClasses  OS `CLASSIFICA` of each point
 * @param {Record<string, string[]>} classModes  config STATIONS.osClassModes
 * @returns {string[]} unique modes in a fixed order
 */
export function modesOf(osClasses, classModes) {
  const modes = new Set();
  for (const osClass of osClasses) {
    const fromClass = classModes[osClass];
    if (!fromClass) throw new Error(`Unknown OS RailwayStation CLASSIFICA "${osClass}"`);
    for (const mode of fromClass) modes.add(mode);
  }
  return orderedModes([...modes]);
}

/** Modes are always written in this order, so "rail,underground" is never "underground,rail". */
export const MODE_ORDER = ['rail', 'underground', 'dlr', 'tram', 'lrt'];

/**
 * NaPTAN stations (StopType MET, active) with the mode their ATCO prefix gives, and for Tube
 * stations the number of active platforms (StopType PLT whose code starts with the station's).
 *
 * @param {Array<Record<string, string>>} rows  the NaPTAN CSV as objects
 * @param {{ naptanLightRail: Record<string, string>, naptanTubePrefix: string }} settings
 * @returns {Array<{ code: string, name: string, mode: string, position: number[], platforms: number }>}
 */
export function naptanStations(rows, { naptanLightRail, naptanTubePrefix }) {
  const active = rows.filter((row) => row.Status === 'active');
  const prefixes = { ...naptanLightRail, [naptanTubePrefix]: 'underground' };
  const modeOfCode = (code) =>
    Object.entries(prefixes).find(([prefix]) => code.startsWith(prefix))?.[1];

  const stations = active
    .filter((row) => row.StopType === 'MET' && modeOfCode(row.ATCOCode))
    .map((row) => ({
      code: row.ATCOCode,
      name: row.CommonName,
      mode: modeOfCode(row.ATCOCode),
      position: [Number(row.Longitude), Number(row.Latitude)],
      platforms: 0,
    }));

  const byCode = new Map(stations.map((station) => [station.code, station]));
  for (const row of active) {
    if (row.StopType !== 'PLT') continue;
    // A platform's code is its station's code plus a number: 9400ZZLUOXC1 → 9400ZZLUOXC.
    const station = byCode.get(row.ATCOCode.replace(/\d+$/, ''));
    if (station) station.platforms += 1;
  }
  return stations;
}

/**
 * The nearest of `candidates` within `maxMetres` of `position`, or null.
 *
 * @template {{ position: number[] }} C
 * @param {number[]} position
 * @param {C[]} candidates
 * @param {number} maxMetres
 * @returns {{ item: C, metres: number } | null}
 */
export function nearestWithin(position, candidates, maxMetres) {
  let best = null;
  for (const item of candidates) {
    const metres = distanceMetres(position, item.position);
    if (metres <= maxMetres && (!best || metres < best.metres)) best = { item, metres };
  }
  return best;
}

/** `modes` in MODE_ORDER, without repeats. */
export function orderedModes(modes) {
  return MODE_ORDER.filter((mode) => modes.includes(mode));
}

/**
 * The map's symbol for a station's modes: `multi` for two or more modes (spec §2.2), else the
 * mode's own symbol from config STATIONS.symbols.
 *
 * @param {string[]} modes
 * @param {Record<string, string>} symbols
 */
export function symbolOf(modes, symbols) {
  if (modes.length > 1) return 'multi';
  return symbols[modes[0]];
}

// ---------------------------------------------------------------------------
// Names

/**
 * The name shown on the map (spec §2.2, L2c-5): the OS name with its capitals fixed
 * (lib/os-names.mjs), a Tube-line suffix stripped ("Edgware Road Bakerloo Line" → "Edgware Road"),
 * and for a terminal the display name config gives ("London Marylebone" → "Marylebone").
 *
 * @param {string} osName
 * @param {{ terminals: Record<string, string>, lineSuffixes: string[] }} settings
 */
export function displayNameOf(osName, { terminals, lineSuffixes }) {
  if (terminals[osName]) return terminals[osName];
  const name = normaliseOsName(osName);
  const suffix = lineSuffixes.find((line) => name.endsWith(` ${line}`));
  return suffix ? name.slice(0, -suffix.length - 1) : name;
}

/**
 * The key ORR and OS names are compared by: lower case; apostrophes and full stops removed;
 * "&" read as "and"; a "London " prefix and a "(London)" suffix dropped; spaces collapsed.
 * Applied to both sides, so "London Kings Cross" and "King's Cross" both give "kings cross".
 *
 * @param {string} name
 */
export function orrNameKey(name) {
  return name
    .toLowerCase()
    .replace(/['’.]/g, '')
    .replace(/&/g, ' and ')
    .replace(/\(london\)/g, ' ')
    .replace(/^london /, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * ORR Table 1410 rows at or above the threshold: name, TLC, region and entries and exits.
 *
 * @param {Array<Record<string, string>>} rows  the table as objects (lib/csv.mjs parseCsvObjects)
 * @param {number} minEntriesExits
 * @param {(text: string) => number | null} toNumber
 */
export function orrLargeStations(rows, minEntriesExits, toNumber) {
  const column = 'Entries and exits: All tickets';
  if (rows.length === 0 || !(column in rows[0])) {
    throw new Error(`ORR Table 1410: no column "${column}"; the table's layout has changed`);
  }
  return rows
    .map((row) => ({
      name: row['Station name'],
      tlc: row['Three Letter Code (TLC)'],
      region: row.Region,
      entriesExits: toNumber(row[column]),
    }))
    .filter((row) => row.entriesExits !== null && row.entriesExits >= minEntriesExits);
}

// ---------------------------------------------------------------------------
// Tiers

/**
 * A station's tier and the reasons for it (printed by the build for review):
 *   1 — a London terminal (config STATIONS.terminals);
 *   2 — two or more modes, or ORR at or above the threshold, or enough NaPTAN Tube platforms;
 *   3 — every other station.
 *
 * @param {{ osName: string, modes: string[], orr: object | null, tubePlatforms: number }} station
 * @param {{ terminals: Record<string, string>, naptanMinTubePlatforms: number }} settings
 * @returns {{ tier: 1 | 2 | 3, reasons: string[] }}
 */
export function tierOf(station, { terminals, naptanMinTubePlatforms }) {
  if (terminals[station.osName]) return { tier: 1, reasons: ['London terminal'] };
  const reasons = [];
  if (station.modes.length > 1) reasons.push(`modes ${station.modes.join('+')}`);
  if (station.orr) {
    reasons.push(`ORR ${station.orr.entriesExits.toLocaleString('en-GB')} entries and exits ` +
      `(${station.orr.name})`);
  }
  if (station.tubePlatforms >= naptanMinTubePlatforms) {
    reasons.push(`${station.tubePlatforms} Tube platforms in NaPTAN`);
  }
  return reasons.length > 0 ? { tier: 2, reasons } : { tier: 3, reasons: [] };
}
