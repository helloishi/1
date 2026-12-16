// Unit tests: a town centre's words and near landmarks (L-2d §3.7, §3.8), the access guard (§4) and the How we count
// section (§3.11). Pure modules only.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { methodologySections } from '../../src/features/methodology/methodologyText.ts';
import { nearLandmarks } from '../../src/features/townCentre/nearLandmarks.ts';
import {
  cardLines,
  foodLines,
  townCentreTitle,
} from '../../src/features/townCentre/townCentreLines.ts';
import { isAccessQuestion } from '../../src/lib/accessQuestions.ts';
import { toTownCentresFile } from '../../src/map/townCentreFeatures.ts';

const ENTRY = { boundariesUpdated: '2025-12-23', registerCopy: '2026-12-01', nearMetres: 50 };

/** A square centre about 700 m wide around Soho Square, as the file gives it. */
function centre(overrides = {}) {
  const ring = [
    [-0.137, 51.512],
    [-0.127, 51.512],
    [-0.127, 51.518],
    [-0.137, 51.518],
    [-0.137, 51.512],
  ];
  return {
    id: 1,
    name: 'West End',
    kind: 'International',
    borough: 'Westminster',
    hectares: 259,
    label: { lng: -0.132, lat: 51.515 },
    food: { eat: 1950, drink: 300, shop: 400, stay: 64 },
    polygons: [[ring]],
    ...overrides,
  };
}

function landmark(id, title, lng, lat, state = 'unknown') {
  return {
    id,
    title,
    typeTitle: null,
    districtId: 1,
    districtTitle: null,
    position: lng === null ? null : { lng, lat },
    isBusinessPoint: false,
    state,
  };
}

test('tooltip: name and kind; the name alone when unclassified', () => {
  assert.equal(townCentreTitle(centre()), 'West End · International centre');
  assert.equal(townCentreTitle(centre({ name: 'Barbican', kind: 'Unclassified' })), 'Barbican');
});

test('card: kind and borough, the indicative line with the GLA date', () => {
  const lines = cardLines(centre(), ENTRY);
  assert.equal(lines.meta, 'International centre · Westminster');
  assert.equal(
    lines.indicative,
    'Boundary is indicative: drawn by the local planning authority (usually the borough) for planning, published by the GLA (December 2025).',
  );
  assert.equal(cardLines(centre({ kind: 'Unclassified', borough: 'City of London' }), ENTRY).meta, 'City of London');
  assert.equal(cardLines(centre({ kind: 'CAZ retail cluster' }), ENTRY).meta.startsWith('Central Activities Zone'), true);
});

test('food: the total with a thousands comma, four groups, a zero group says none found', () => {
  const food = foodLines({ eat: 1950, drink: 300, shop: 400, stay: 0 }, ENTRY);
  assert.equal(
    food.summary,
    'Food businesses on the register, inside the boundary or within 50 m: 2,650',
  );
  assert.deepEqual(food.groups, [
    { words: 'Restaurants, cafés and takeaways', count: '1,950' },
    { words: 'Pubs and bars', count: '300' },
    { words: 'Shops selling food', count: '400' },
    { words: 'Hotels and B&Bs', count: 'none found' },
  ]);
  assert.match(food.source, /^Food Standards Agency register, our copy of 1 December 2026; rated and exempt businesses only\./);
  assert.match(food.source, /a count, not a census\.$/);
});

test('food: the dates of the register files when the manifest has them (FSA terms)', () => {
  const dated = { ...ENTRY, registerFiles: { from: '2026-11-13', to: '2026-12-01' } };
  assert.match(
    foodLines(centre().food, dated).source,
    /^Food Standards Agency register, files dated 13 November to 1 December 2026, our copy of 1 December 2026; /,
  );
  const sameDay = { ...ENTRY, registerFiles: { from: '2026-12-01', to: '2026-12-01' } };
  assert.match(foodLines(centre().food, sameDay).source, /files dated 1 December 2026, our copy/);
  const twoYears = { ...ENTRY, registerFiles: { from: '2025-12-30', to: '2026-01-02' } };
  assert.match(foodLines(centre().food, twoYears).source, /files dated 30 December 2025 to 2 January 2026, /);
});

test('food: nothing found is a sentence, never a bare 0, and no percentage anywhere', () => {
  const food = foodLines({ eat: 0, drink: 0, shop: 0, stay: 0 }, ENTRY);
  assert.equal(
    food.summary,
    'No food business found on the register inside the boundary or within 50 m.',
  );
  assert.equal(food.groups, undefined);
  const all = JSON.stringify([food, foodLines(centre().food, ENTRY), cardLines(centre(), ENTRY)]);
  assert.doesNotMatch(all, /%|percent|top|best|busiest|popular/i);
});

test('card without the manifest entry: no dates, no food lines', () => {
  const lines = cardLines(centre(), undefined);
  assert.equal(lines.indicative, undefined);
  assert.equal(lines.food, undefined);
});

test('near landmarks: inside first by title, then by distance up to 250 m, none farther, none without a position', () => {
  const list = nearLandmarks(
    centre(),
    [
      landmark(1, 'Soho Square', -0.1322, 51.5153),
      landmark(2, 'Carnaby Street', -0.1389 + 0.0035, 51.5134),
      landmark(3, 'Just outside', -0.1267, 51.515), // about 20 m east of the edge
      landmark(4, 'Far away', -0.12, 51.515), // about 490 m
      landmark(5, 'No position', null, null),
      landmark(6, 'Edge walk', -0.1245, 51.515), // about 170 m
    ],
    250,
  );
  assert.deepEqual(
    list.map((n) => n.landmark.title),
    ['Carnaby Street', 'Soho Square', 'Just outside', 'Edge walk'],
  );
  assert.equal(list[0].metres, 0);
  assert.ok(list[2].metres > 15 && list[2].metres < 25);
});

test('the file: features with a bad kind, no label inside or bad counts are left out', () => {
  const square = [
    [
      [-0.137, 51.512],
      [-0.127, 51.512],
      [-0.127, 51.518],
      [-0.137, 51.518],
      [-0.137, 51.512],
    ],
  ];
  const feature = (properties) => ({
    type: 'Feature',
    geometry: { type: 'Polygon', coordinates: square },
    properties: {
      id: 1,
      name: 'West End',
      kind: 'International',
      borough: 'Westminster',
      hectares: 259,
      labelLng: -0.132,
      labelLat: 51.515,
      food: { eat: 1, drink: 2, shop: 3, stay: 4 },
      ...properties,
    },
  });
  const file = toTownCentresFile({
    type: 'FeatureCollection',
    features: [
      feature({}),
      feature({ id: 2, kind: 'Big' }),
      feature({ id: 3, labelLng: 0.5 }),
      feature({ id: 4, food: { eat: -1, drink: 0, shop: 0, stay: 0 } }),
    ],
  });
  assert.deepEqual(file.centres.map((c) => c.id), [1]);
  assert.deepEqual(file.features.features[0].properties, { id: 1 });
});

test('access guard: the phrases in any case; accessible by Tube, a lift or a ramp are not access questions', () => {
  for (const text of [
    'Is there step-free access to the platforms?',
    'Which cafés are Step Free near here?',
    'Where can I find a wheelchair accessible restaurant?',
    'Is there an accessible toilet nearby?',
    'Which pubs have an accessible entrance?',
    'Disabled access at the museum?',
    'Nearest disabled toilet?',
    'Level access to the shops?',
    'Does the theatre have a hearing loop?',
    'Cinemas with an induction loop?',
    'Accessibility of the market?',
    'Is there a Changing Places toilet at the museum?',
    'Where is the nearest Blue Badge parking?',
    'Which venues are disabled-friendly?',
    'Can I take a mobility scooter into the market?',
    'Is there lift access to the gallery?',
    'An accessible loo near the station?',
    'Can I reach every floor without using stairs?',
  ]) {
    assert.equal(isAccessQuestion(text), true, text);
  }
  for (const text of [
    'Where to get a coffee nearby?',
    'Which museums are accessible by Tube?',
    'Is there a bar with a lift to the roof?',
    'Skate parks with a ramp?',
    'Can I book a Blue Badge guide for a walk?',
    'Is the gallery accessible by bus?',
  ]) {
    assert.equal(isAccessQuestion(text), false, text);
  }
});

test('How we count: the access sentence always; the town centres section only with the manifest entry', () => {
  const none = { REPEATED_ASKING: false, NO_PAID_PLACEMENT: false };
  const plain = methodologySections(undefined, none);
  assert.match(plain[1].paragraphs.join(' '), /We do not show AI answers to questions about access/);
  assert.equal(plain.some((s) => s.heading === 'Town centres'), false);
  const build = { publishers: [], dataFiles: [], townCentres: ENTRY };
  const section = methodologySections(build, none).find((s) => s.heading === 'Town centres');
  assert.ok(section);
  const text = section.paragraphs.join(' ');
  assert.match(text, /published by the GLA \(December 2025\)/);
  assert.match(text, /in our copy of 1 December 2026,/);
  assert.match(text, /local planning authorities \(usually the boroughs\)/);
  const dated = { ...build, townCentres: { ...ENTRY, registerFiles: { from: '2026-11-13', to: '2026-12-01' } } };
  const datedText = methodologySections(dated, none)
    .find((s) => s.heading === 'Town centres')
    .paragraphs.join(' ');
  assert.match(datedText, /in our copy of 1 December 2026 \(files dated 13 November to 1 December 2026\),/);
  assert.match(text, /within 50 m of it/);
  assert.match(text, /ours within 250 m\./);
});
