// Unit tests of borough-languages.json (L-2e spec §4.6, §8.1): 33 boroughs, the base equal to the sum of the
// categories without the under-3s, no aggregate category named. Run: npm run geo:test
// The first test reads the pinned TS024 copy in the geo cache when it is there (it is skipped otherwise).
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

import { CACHE_DIR } from '../../lib/cache-dir.mjs';
import { BOROUGH_LANGUAGES, CONTEXT_SOURCES } from '../config.mjs';
import { boroughLanguages, languageName, TS024_COLUMNS } from './borough-languages.mjs';
import { parseCsvObjects } from './csv.mjs';

const CODES = Array.from({ length: 33 }, (_, i) => `E09${String(i + 1).padStart(6, '0')}`);
const CACHED = join(CACHE_DIR, 'downloads', CONTEXT_SOURCES.onsCensusMainLanguage.cacheFile);

test('names: the part after the group prefix, or the whole label', () => {
  assert.equal(languageName('South Asian language: Bengali (with Sylheti and Chatgaya)'),
    'Bengali (with Sylheti and Chatgaya)');
  assert.equal(languageName('French'), 'French');
});

test('the pinned TS024 copy: 33 boroughs, base = sum without the under-3s, no aggregate named',
  { skip: !existsSync(CACHED) && 'TS024 not in the geo cache yet (npm run geo:build)' }, () => {
    const rows = parseCsvObjects(readFileSync(CACHED, 'utf8'));
    const result = boroughLanguages(rows, CODES, BOROUGH_LANGUAGES);
    assert.equal(Object.keys(result).length, 33);
    const aggregateNames = new Set(rows
      .filter((row) => row[TS024_COLUMNS.categoryCode] in BOROUGH_LANGUAGES.aggregateCodes)
      .map((row) => languageName(row[TS024_COLUMNS.category])));
    for (const code of CODES) {
      const own = rows.filter((row) => row[TS024_COLUMNS.areaCode] === code &&
        row[TS024_COLUMNS.categoryCode] !== BOROUGH_LANGUAGES.outOfScopeCode);
      const sum = own.reduce((total, row) => total + Number(row[TS024_COLUMNS.count]), 0);
      const { base, english, top, rest } = result[code];
      assert.equal(base, sum, code);
      assert.equal(english + top.reduce((s, [, n]) => s + n, 0) + rest, base, code);
      assert.ok(top.length <= BOROUGH_LANGUAGES.shown, code);
      for (const [name, count] of top) {
        assert.ok(count >= BOROUGH_LANGUAGES.minResidents, `${code} ${name}`);
        assert.ok(!aggregateNames.has(name), `${code} names the aggregate ${name}`);
        assert.ok(!/^English\b/.test(name), `${code} lists English twice`);
      }
    }
    // Westminster as published (ONS TS024 v3, read 2 Dec 2026).
    assert.equal(result.E09000033.english, 146375);
    assert.deepEqual(result.E09000033.top[0], ['Arabic', 7446]);
  });

test('a borough missing a category stops the build', () => {
  const rows = [{ [TS024_COLUMNS.areaCode]: 'E09000001', [TS024_COLUMNS.categoryCode]: '1',
    [TS024_COLUMNS.category]: 'English (English or Welsh in Wales)', [TS024_COLUMNS.count]: '10' }];
  assert.throws(() => boroughLanguages(rows, ['E09000001'], BOROUGH_LANGUAGES), /categories, expected 95/);
});
