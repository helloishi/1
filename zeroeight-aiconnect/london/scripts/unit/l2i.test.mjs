// Unit tests, L-2i (docs/L-2i-spec.md): Areas AI names (src/lib/namedAreas.ts) on the shipped data file, and the
// Europe zoom maths (src/features/europe/europeZoom.ts). Minimal, as the owner asked.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { countNamedAreas, readAreaList } from '../../src/lib/namedAreas.ts';
import { clampView, HOME, panBy, zoomAt } from '../../src/features/europe/europeZoom.ts';

const list = readAreaList(
  JSON.parse(readFileSync(new URL('../../src/lib/namedAreas.data.json', import.meta.url), 'utf8')),
);

test('named areas: exact names once per answer, longest first, common words and masked titles out', () => {
  const { areas, naming } = countNamedAreas(
    [
      'Walk from Covent Garden to Soho, then Covent Garden again.',
      'Take the Tube to Acton Town. Mind the Bank holiday.', // Acton Town, not Acton; Bank is not an area
      'A café in                 here.', // a masked place title ("Pret A Manger Waterloo")
      'Richmond is lovely; so is Kingston.',
    ],
    list,
  );
  const named = Object.fromEntries(areas.map(({ area, answers }) => [area.name, answers]));
  assert.equal(named['Covent Garden'], 1);
  assert.equal(named['Acton Town'], 1);
  assert.equal(named.Acton, undefined);
  assert.equal(named.Bank, undefined);
  assert.equal(named.Richmond, 1); // the town centre wins the shared name
  assert.equal(named.Kingston, 1);
  assert.equal(naming, 3);
  assert.ok(Object.keys(named).includes('Soho') || !list.bySpelling.has('Soho'));
});

test('named areas: an area name inside a landmark or street name is not the area (L-2i review)', () => {
  const { areas } = countNamedAreas(
    [
      'Concerts at the Royal Albert Hall.',
      'The Victoria and Albert Museum is free.',
      'Offices on Queen Victoria Street.',
      'Stroll the Victoria Embankment.',
      'Arrive at Waterloo Station.',
      '- Visit Shoreditch for murals.',
    ],
    list,
  );
  const named = areas.map(({ area }) => area.name);
  for (const wrong of ['Royal Albert', 'Victoria', 'Victoria Street', 'Embankment']) {
    assert.ok(!named.includes(wrong), wrong);
  }
  assert.ok(named.includes('Waterloo'));
  assert.ok(named.includes('Shoreditch') || !list.bySpelling.has('Shoreditch'));
});

test('Europe zoom: about a point, clamped to cover the stage, home resets', () => {
  const w = 1000;
  const h = 600;
  const z = zoomAt(HOME, 2, 500, 300, w, h);
  assert.deepEqual(z, { s: 2, x: -500, y: -300 });
  assert.deepEqual(zoomAt(HOME, 0.5, 10, 10, w, h), HOME); // never below 1×
  assert.equal(zoomAt(HOME, 100, 0, 0, w, h).s, 6);
  assert.deepEqual(panBy(z, 10_000, -10_000, w, h), { s: 2, x: 0, y: -600 });
  assert.deepEqual(clampView({ s: 1, x: -5, y: 5 }, w, h), HOME);
});
