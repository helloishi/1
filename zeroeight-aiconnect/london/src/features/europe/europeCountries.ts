// The Europe view's file (L-2h spec §8, §9). Which countries it draws is decided in the geo build alone
// (scripts/geo/config.mjs EUROPE.countries: every country whose capital lies west of Warsaw, 21.0°E, and Poland);
// How we count prints that rule, and the unit test checks the built file holds exactly that list.

/** As manifest.json `dataFiles` names it. */
export const EUROPE_FILE = 'europe.json';

/** The same file's path under the app's base. */
export const EUROPE_PATH = `geo/${EUROPE_FILE}`;
