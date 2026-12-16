// Unit tests: the Neighbourhood lines (L-2c §3, Q-8 and Q-9 night defaults): reading borough-facts.json, matching a
// district title to a borough, and the words with their rounding, source and period.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { boroughOfDistrict } from '../../src/features/filters/boroughOfDistrict.ts';
import { factLines } from '../../src/features/filters/factLines.ts';
import { readBoroughFacts } from '../../src/lib/boroughFactsFile.ts';

const CAMDEN = {
  name: 'Camden',
  residents: 216658,
  residentsPeriod: 'mid-2025',
  railJourneys: 202266598,
  railPeriod: 'Apr 2025 – Mar 2026',
  railDays: 365,
  museums: { visits: 529778, month: 'September 2026' },
};

test('the reader keeps checked boroughs and drops any with a bad field', () => {
  const facts = readBoroughFacts({
    E09000007: CAMDEN,
    E09000001: { ...CAMDEN, name: 'City of London', museums: undefined },
    E09000002: { ...CAMDEN, residents: '12' }, // not a number
    E09000003: { ...CAMDEN, railDays: 0 }, // no per-day average possible
    E09000004: { ...CAMDEN, museums: { visits: -1, month: 'x' } },
    W06000001: CAMDEN, // not a London borough code
  });
  assert.deepEqual(
    facts.map((f) => f.code),
    ['E09000007', 'E09000001'],
  );
  assert.equal(facts[1].museums, undefined);
  assert.deepEqual(readBoroughFacts(null), []);
  assert.deepEqual(readBoroughFacts([CAMDEN]), []);
});

test('a district matches a borough by its exact name only (Q-8 (a))', () => {
  const boroughs = readBoroughFacts({
    E09000007: CAMDEN,
    E09000020: { ...CAMDEN, name: 'Kensington and Chelsea' },
    E09000001: { ...CAMDEN, name: 'City of London' },
  });
  assert.equal(boroughOfDistrict('Camden', boroughs)?.code, 'E09000007');
  assert.equal(boroughOfDistrict('  camden ', boroughs)?.code, 'E09000007');
  assert.equal(boroughOfDistrict('Kensington & Chelsea', boroughs)?.code, 'E09000020');
  assert.equal(boroughOfDistrict('city', boroughs), undefined); // the mock's district
  assert.equal(boroughOfDistrict('Camden Town', boroughs), undefined);
  assert.equal(boroughOfDistrict(null, boroughs), undefined);
  assert.equal(boroughOfDistrict('', boroughs), undefined);
});

test('the lines round as the spec says and name source and period', () => {
  const [camden] = readBoroughFacts({ E09000007: CAMDEN });
  assert.deepEqual(factLines(camden), [
    'About 216,700 people live here (ONS estimate, mid-2025).',
    'Rail journeys to or from its stations: about 202 million a year, roughly 554,000 a day on average (ORR, Apr 2025 – Mar 2026; Tube not included).',
    'Visits to national museums here: about 530,000 in September 2026 (DCMS).',
    'No current open data on tourists by borough.',
  ]);
});

test('no museum line without museums; small numbers stay honest', () => {
  const [small] = readBoroughFacts({
    E09000003: { ...CAMDEN, railJourneys: 400000, museums: { visits: 420, month: 'September 2026' } },
  });
  const lines = factLines(small);
  assert.match(lines[1], /under 1 million a year, roughly 1,000 a day/);
  assert.match(lines[2], /about 420 in September 2026/);
  const [none] = readBoroughFacts({ E09000003: { ...CAMDEN, museums: undefined } });
  assert.equal(factLines(none).length, 3);
});

test('the built file: all 33 boroughs read, and no line says visitors, busy or footfall', () => {
  const url = new URL('../../public/geo/borough-facts.json', import.meta.url);
  const facts = readBoroughFacts(JSON.parse(readFileSync(url, 'utf8')));
  assert.equal(facts.length, 33);
  for (const borough of facts) {
    for (const line of factLines(borough)) {
      assert.doesNotMatch(line, /visitor|busy|footfall|best|top|popular/i, line);
    }
  }
});
