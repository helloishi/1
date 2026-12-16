// Unit tests: the `How we count` sections (src/features/methodology/methodologyText.ts, L-2c §4.7): owner-confirm
// sentences only when confirmed, source notes only for sources the build has.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { METHODOLOGY_CONFIRMED } from '../../src/config.ts';
import { methodologySections } from '../../src/features/methodology/methodologyText.ts';

const NOT_CONFIRMED = { REPEATED_ASKING: false, NO_PAID_PLACEMENT: false };
const text = (sections) => sections.flatMap((s) => s.paragraphs).join('\n');

test('both owner-confirm sentences are off in this build', () => {
  assert.deepEqual(METHODOLOGY_CONFIRMED, NOT_CONFIRMED);
});

test('without the manifest: the four general sections and the L-2e drawer ones, no source beyond OS and ONS', () => {
  const sections = methodologySections(undefined, NOT_CONFIRMED);
  // L-2e §5 adds the six drawer-feature sections after the four general ones.
  assert.deepEqual(
    sections.map((s) => s.heading),
    [
      'How we ask',
      'What we count',
      'Names we join',
      "What the numbers don't mean",
      'The map itself',
      "In AI's words",
      'Hidden gems',
      'Streets AI names',
      'Links in these answers',
      'What changed in 7 days',
      'AI magnets',
      // L-2e part 2 (§5): Night view and the exports.
      'Night view',
      'Postcard and print',
      // L-2i §B: Areas AI names.
      'Areas AI names',
      // L-2h: the questions' languages, times and days (contract 1.8.1).
      'Languages, times and days',
    ],
  );
  const all = text(sections);
  assert.doesNotMatch(all, /more than once over time|Nobody can pay|Historic England|Station marks/);
  assert.match(all, /at least 24 answers on each side/);
});

test('confirmed sentences appear only when confirmed', () => {
  const all = text(methodologySections(undefined, { REPEATED_ASKING: true, NO_PAID_PLACEMENT: true }));
  assert.match(all, /We ask several AI assistants the same questions, more than once over time\./);
  assert.match(all, /Nobody can pay to appear on this map\./);
  assert.equal((all.match(/We ask several AI assistants/g) ?? []).length, 1);
});

test('the built manifest: every L-2c source note and the Neighbourhood section', () => {
  const manifest = JSON.parse(readFileSync(new URL('../../public/geo/manifest.json', import.meta.url), 'utf8'));
  const build = {
    publishers: [...new Set(manifest.sources.map((s) => s.publisher))],
    dataFiles: Object.keys(manifest.dataFiles ?? {}),
  };
  const sections = methodologySections(build, NOT_CONFIRMED);
  assert.equal(sections.at(-1).heading, 'Neighbourhood lines');
  const all = text(sections);
  assert.match(all, /with Historic England, Natural England, ORR, DfT and DCMS where those layers are on/);
  assert.match(all, /at least 10 million rail entries and exits a year/);
  assert.match(all, /4 or more Tube platforms/);
  assert.match(all, /Thames Path/);
  assert.match(all, /not from AI answers/);
  // L-2e §4.6: the built manifest lists borough-languages.json, so the Census line is in the Neighbourhood section.
  assert.match(all, /2021 Census \(ONS table TS024, Open Government Licence v3\.0\)/);
});

test('a build with OS and ONS only names no other source', () => {
  const build = { publishers: ['Ordnance Survey', 'Office for National Statistics'], dataFiles: [] };
  const all = text(methodologySections(build, NOT_CONFIRMED));
  assert.match(all, /Station marks: London terminals and stations served by more than one kind of train/);
  assert.doesNotMatch(all, /ORR|Historic England|Natural England|Thames Path/);
});
