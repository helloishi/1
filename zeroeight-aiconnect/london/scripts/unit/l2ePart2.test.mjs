// Unit tests: L-2e part 2's pure modules — the Census languages file (src/lib/boroughLanguagesFile.ts, §4.6), Compare
// two boroughs' rows (features/boroughs/compareRows.ts, §4.7), the postcard and print words (features/share, §4.11,
// §4.12: no AI text, place names only from 24 answers and by choice) and the view address with `to`.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { compareRows } from '../../src/features/boroughs/compareRows.ts';
import { exportFacts, viewUrl } from '../../src/features/share/exportFacts.ts';
import { postcardText } from '../../src/features/share/postcard/postcardLines.ts';
import { PRINT_ROWS, printText } from '../../src/features/share/print/printLines.ts';
import { summarisePlaces } from '../../src/features/landmark/model/summary.ts';
import { readBoroughFacts } from '../../src/lib/boroughFactsFile.ts';
import { readBoroughLanguages } from '../../src/lib/boroughLanguagesFile.ts';
import { answer, mention } from './fixtures.mjs';

const geo = (file) => JSON.parse(readFileSync(new URL(`../../public/geo/${file}`, import.meta.url), 'utf8'));

test('languages file: the built file reads whole; a borough that does not add up is left out', () => {
  const built = readBoroughLanguages(geo('borough-languages.json'));
  assert.equal(built.size, 33);
  const westminster = built.get('E09000033');
  assert.equal(westminster.english, 146375);
  assert.deepEqual(westminster.top[0], { name: 'Arabic', count: 7446 });
  const bad = readBoroughLanguages({
    E09000001: { base: 10, english: 5, top: [['French', 2]], rest: 2 },
    E09000002: { base: 10, english: 5, top: [['French', 2]], rest: 3 },
    X: { base: 1, english: 1, top: [], rest: 0 },
  });
  assert.deepEqual([...bad.keys()], ['E09000002']);
});

test('compare: four rows with sources, rounded as the Neighbourhood lines, no difference or ratio', () => {
  const facts = readBoroughFacts(geo('borough-facts.json'));
  const languages = readBoroughLanguages(geo('borough-languages.json'));
  const side = (code) => ({ facts: facts.find((f) => f.code === code), languages: languages.get(code) });
  const rows = compareRows(side('E09000033'), side('E09000001'));
  assert.deepEqual(rows.map((row) => row.key), ['residents', 'rail', 'museums', 'languages']);
  for (const row of rows) assert.ok(row.source.length > 0, row.key);
  assert.match(rows[0].a[0], /^About [\d,]+00$/);
  assert.equal(rows[2].b[0], 'No DCMS-sponsored museum here');
  assert.ok(rows[3].a.length <= 3);
  const all = JSON.stringify(rows);
  assert.doesNotMatch(all, /%|more than|times|busier|ratio|per resident/i);
});

test('compare: different periods are said, a missing languages file drops only that row', () => {
  const [a, b] = readBoroughFacts(geo('borough-facts.json'));
  const rows = compareRows(
    { facts: a, languages: undefined },
    { facts: { ...b, residentsPeriod: 'mid-2024' }, languages: undefined },
  );
  assert.equal(rows.length, 3);
  assert.match(rows[0].source, /different periods/);
});

/** Facts for 30 analysed answers naming Bar A in all and Bar B in 10; the answer text says "hidden gem". */
function facts30() {
  const answers = Array.from({ length: 30 }, () => ({
    ...answer(),
    text: { kind: 'shown', markdown: 'Bar A is a hidden gem.' },
  }));
  const byAnswer = new Map(answers.map((a, i) => [a.id, {
    kind: 'mentions',
    hidden: [],
    mentions: [
      { ...mention(1, 'Bar A', 1, 1), quote: 'Bar A is a hidden gem.' },
      ...(i < 10 ? [mention(2, 'Bar B', 2, 2)] : []),
    ],
  }]));
  return exportFacts({
    title: 'Trafalgar Square',
    position: { lng: -0.128, lat: 51.508 },
    places: summarisePlaces(answers, byAnswer),
    models: [],
    geoQuestions: [],
    q: [],
    sort: 'named.desc',
    fractions: true,
    window: { from: '2026-11-03', to: '2026-12-02' },
  });
}

test('postcard: fractions with N, place names only when chosen and from 24; never the answer text', () => {
  const facts = facts30();
  const options = { withPlaces: false, extraCredits: [], url: 'http://x/?to=2026-12-02', made: '2 Dec 2026' };
  const plain = postcardText(facts, options);
  assert.equal(plain.lines[0], 'AI named 2 places in 30 answers here.');
  assert.ok(!plain.lines.some((line) => line.includes('Bar A')));
  assert.deepEqual(plain.places, []);
  const named = postcardText(facts, { ...options, withPlaces: true });
  assert.ok(named.places.includes('Bar A · named in 30 of 30 answers here'));
  const text = JSON.stringify([plain, named]);
  assert.doesNotMatch(text, /hidden gem|%|≈|best|top/i);
  assert.match(plain.always, /No ads, no paid placements\. Not a ranking\. AI can be wrong\./);
});

test('print: the table in the drawer order with fractions, at most 20 rows, no answer text', () => {
  const text = printText(facts30(), { extraCredits: [], url: 'http://x', date: '2 Dec 2026' });
  assert.equal(text.rows[0].title, 'Bar A');
  assert.equal(text.rows[0].named, '30 of 30');
  assert.equal(text.heads.named, 'Named (of 30)');
  assert.ok(text.rows.length <= PRINT_ROWS);
  assert.equal(text.smallSample, false);
  assert.doesNotMatch(JSON.stringify(text), /hidden gem|access/i);
});

test('view address: `to` written out, commas literal', () => {
  assert.equal(
    viewUrl('http://h/admin/london/?llm=1,2&anchor=5', '2026-12-02'),
    'http://h/admin/london/?llm=1,2&anchor=5&to=2026-12-02',
  );
});
