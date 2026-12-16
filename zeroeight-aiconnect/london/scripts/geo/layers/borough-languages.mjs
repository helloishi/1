// borough-languages.json: the main language of residents aged 3 and over per London borough, from ONS Census 2021
// TS024 version 3 (L-2e spec §4.6; Q-9). Map context, never AI data, never joined to AI answers. Keyed by GSS code:
//
//   base     residents aged 3 and over: the sum of the 94 language categories ("Does not apply", the under-3s, out)
//   english  "English (English or Welsh in Wales)"
//   top      up to 5 other main languages with at least 100 residents, [name, count], names as ONS writes them after
//            its group prefix; categories gathering several languages ("Any other …", "Other language") never named
//   rest     every other main language together: base − english − the top counts
//
// Counts are written exactly as ONS publishes them (ONS adjusts small counts for privacy). The build stops if a
// borough lacks a category, has one twice, or a count is not a whole number.

import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { log } from '../../lib/log.mjs';
import { BOROUGH_LANGUAGES, ONS_BOROUGHS, STAGE_DIR } from '../config.mjs';
import { boroughLanguages } from '../lib/borough-languages.mjs';
import { readContextSource } from '../lib/context-sources.mjs';
import { parseCsvObjects } from '../lib/csv.mjs';
import { writeReview } from '../lib/review.mjs';

/**
 * @param {{ boroughs: { collection: object } }} sources  the 33 ONS boroughs (codes and names)
 */
export async function buildBoroughLanguages({ boroughs }) {
  const names = new Map(boroughs.collection.features.map((feature) => [
    feature.properties[ONS_BOROUGHS.codeField], feature.properties[ONS_BOROUGHS.nameField],
  ]));
  const codes = [...names.keys()].sort();
  const rows = parseCsvObjects(await readContextSource('onsCensusMainLanguage'));
  const languages = boroughLanguages(rows, codes, BOROUGH_LANGUAGES);

  await writeFile(join(STAGE_DIR, 'borough-languages.json'), `${JSON.stringify(languages)}\n`);
  log(`  33 boroughs: main language (ONS Census 2021 TS024 v3), up to ${BOROUGH_LANGUAGES.shown} named ` +
    `from ${BOROUGH_LANGUAGES.minResidents} residents`);
  await writeReview('borough-languages', [
    'Main language of residents aged 3 and over (L-2e spec §4.6), as written to borough-languages.json.',
    'Never named (kept in the rest):',
    ...Object.entries(BOROUGH_LANGUAGES.aggregateCodes).map(([code, why]) => `  ${code}: ${why}`),
    '',
    ...codes.map((code) => {
      const row = languages[code];
      const top = row.top.map(([name, count]) => `${name} ${count}`).join('; ');
      return `${code} ${names.get(code)}: base ${row.base}; English ${row.english}; ${top}; rest ${row.rest}`;
    }),
  ]);
}
