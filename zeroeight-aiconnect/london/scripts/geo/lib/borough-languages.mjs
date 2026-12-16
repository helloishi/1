// The pure part of borough-languages.json (L-2e spec §4.6): ONS Census 2021 TS024 rows → per London borough the
// residents aged 3 and over, English, up to five other main languages by name and the rest as one number. No I/O, so
// it is unit-tested (borough-languages.test.mjs). Downloaded rows are untrusted data: every count is checked.

import { wholeNumber } from './csv.mjs';

/** TS024's CSV columns, as ONS names them (version 3). */
export const TS024_COLUMNS = {
  areaCode: 'Lower tier local authorities Code',
  categoryCode: 'Main language (detailed) (95 categories) Code',
  category: 'Main language (detailed) (95 categories)',
  count: 'Observation',
};

/**
 * The name the app shows: ONS's label after its group prefix (`East Asian language: Japanese` → `Japanese`); a label
 * without a prefix is kept whole (`French`).
 */
export function languageName(label) {
  const colon = label.indexOf(': ');
  return colon < 0 ? label : label.slice(colon + 2);
}

/**
 * @param {Array<Record<string, string>>} rows  TS024 rows (all of England and Wales)
 * @param {string[]} codes  the 33 borough codes to keep (E09…)
 * @param {typeof import('../config.mjs').BOROUGH_LANGUAGES} rules
 * @returns {Record<string, { base: number, english: number, top: [string, number][], rest: number }>}
 *   keyed by code, in the order of `codes`; `top` ordered by count (then name), `rest` = base − english − top
 */
export function boroughLanguages(rows, codes, rules) {
  const wanted = new Set(codes);
  /** code → category code → { label, count } */
  const byArea = new Map(codes.map((code) => [code, new Map()]));
  for (const row of rows) {
    const area = row[TS024_COLUMNS.areaCode];
    if (!wanted.has(area)) continue;
    const category = row[TS024_COLUMNS.categoryCode];
    const count = wholeNumber(row[TS024_COLUMNS.count]);
    if (count === null) throw new Error(`TS024: no count for ${area} category ${category}`);
    const categories = byArea.get(area);
    if (categories.has(category)) throw new Error(`TS024: ${area} has category ${category} twice`);
    categories.set(category, { label: row[TS024_COLUMNS.category], count });
  }

  const result = {};
  for (const code of codes) {
    const categories = byArea.get(code);
    if (categories.size !== rules.categoryCount) {
      throw new Error(`TS024: ${code} has ${categories.size} categories, expected ${rules.categoryCount}`);
    }
    const english = categories.get(rules.englishCode)?.count;
    if (english === undefined) throw new Error(`TS024: ${code} has no English row`);

    let base = 0;
    const named = [];
    for (const [category, { label, count }] of categories) {
      if (category === rules.outOfScopeCode) continue;
      base += count;
      if (category === rules.englishCode || category in rules.aggregateCodes) continue;
      if (count >= rules.minResidents) named.push([languageName(label), count]);
    }
    named.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'en-GB'));
    const top = named.slice(0, rules.shown);
    const rest = base - english - top.reduce((sum, [, count]) => sum + count, 0);
    result[code] = { base, english, top, rest };
  }
  return result;
}
