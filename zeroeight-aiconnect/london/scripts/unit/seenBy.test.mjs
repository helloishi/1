// Unit tests, L-2m `Seen by`: which businesses the list offers (mapAdapter.toBusinessPlaces) and where the camera goes
// for one (cameraTarget.landmarksTarget, urlCamera's `as` case).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { toBusinessPlaces } from '../../src/api/mapAdapter.ts';
import { cascadeTarget, landmarksTarget } from '../../src/map/interactions/cameraTarget.ts';
import { urlCameraMove } from '../../src/map/interactions/urlCamera.ts';
import { DEFAULT_URL_STATE } from '../../src/state/urlSchema.ts';

const q = (id, offeringId, landmarkId) => ({ id, text: 'x', landmarkId, offeringId, active: false, tagTitles: [], language: null, dayphase: null, wdays: [] });

test('only businesses with a landmark question are listed, A–Z, untitled last', () => {
  const places = [{ id: 56, title: 'Pame Gyros' }, { id: 12, title: 'WOLK' }, { id: 7, title: ' ' }, { id: 9, title: 'Aardvark' }];
  const offerings = [{ id: 120, place_id: 56 }, { id: 11, place_id: 12 }, { id: 3, place_id: 7 }, { id: 4, place_id: 9 }];
  const questions = [q(1, 120, 18), q(2, 120, 19), q(3, 120, 18), q(4, 11, null), q(5, 3, 30), q(6, null, 18)];
  const list = toBusinessPlaces(places, offerings, questions);
  assert.deepEqual(list.map((b) => [b.id, b.title, [...b.landmarkIds]]), [
    [56, 'Pame Gyros', [18, 19]],
    [7, null, [30]],
  ]);
  assert.deepEqual([...list[0].offeringIds], [120]);
});

const placed = [
  { id: 18, districtId: 9, position: { lng: -0.176, lat: 51.475 } },
  { id: 19, districtId: 9, position: { lng: -0.138, lat: 51.462 } },
  { id: 5, districtId: 4, position: { lng: -0.091, lat: 51.505 } },
];

test('a business frames the box of its landmarks; one landmark gets its own view', () => {
  assert.deepEqual(landmarksTarget(new Set([18, 19]), placed), { kind: 'district', box: [-0.176, 51.462, -0.138, 51.475] });
  assert.equal(landmarksTarget(new Set([18]), placed).kind, 'view');
  assert.equal(landmarksTarget(new Set([99]), placed), undefined);
});

test('the start waits for the business lists, then frames; no business is whole London', () => {
  assert.equal(cascadeTarget(DEFAULT_URL_STATE, placed, 'loading'), undefined);
  assert.equal(cascadeTarget(DEFAULT_URL_STATE, placed, new Set([18, 19])).kind, 'district');
  assert.deepEqual(cascadeTarget(DEFAULT_URL_STATE, placed), { kind: 'london' });
});

test('choosing a business moves the camera; `All landmarks` leaves it', () => {
  const now = { zoom: 11, showsWholeLondon: true };
  const of = (id) => (id === 56 ? new Set([18, 19]) : undefined);
  const chose = urlCameraMove({ cause: 'app', previous: DEFAULT_URL_STATE, current: { ...DEFAULT_URL_STATE, as: 56 } }, placed, now, of);
  assert.equal(chose?.target.kind, 'district');
  const cleared = urlCameraMove({ cause: 'app', previous: { ...DEFAULT_URL_STATE, as: 56 }, current: DEFAULT_URL_STATE }, placed, now, of);
  assert.equal(cleared, undefined);
});
