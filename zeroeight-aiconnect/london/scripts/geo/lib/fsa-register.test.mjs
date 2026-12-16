// Tests for lib/fsa-register.mjs (L-2d spec §5.1): the type groups and the rated filter.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { groupOf, parseEstablishments } from './fsa-register.mjs';

const row = (type, rating, lon = -0.13, lat = 51.5) => ({ type, rating, lon, lat });

test('the six types fall into their four groups', () => {
  assert.equal(groupOf(row('Restaurant/Cafe/Canteen', '5')), 'eat');
  assert.equal(groupOf(row('Takeaway/sandwich shop', '3')), 'eat');
  assert.equal(groupOf(row('Pub/bar/nightclub', '4')), 'drink');
  assert.equal(groupOf(row('Retailers - other', '2')), 'shop');
  assert.equal(groupOf(row('Retailers - supermarkets/hypermarkets', '1')), 'shop');
  assert.equal(groupOf(row('Hotel/bed & breakfast/guest house', '0')), 'stay');
});

test('other types do not count', () => {
  assert.equal(groupOf(row('Hospitals/Childcare/Caring Premises', '5')), null);
  assert.equal(groupOf(row('Other catering premises', '5')), null);
  assert.equal(groupOf(row('Mobile caterer', '5')), null);
});

test('rated 0–5 and Exempt count; awaiting inspection or publication do not', () => {
  assert.equal(groupOf(row('Pub/bar/nightclub', 'Exempt')), 'drink');
  assert.equal(groupOf(row('Pub/bar/nightclub', 'AwaitingInspection')), null);
  assert.equal(groupOf(row('Pub/bar/nightclub', 'AwaitingPublication')), null);
});

test('a row without a position does not count', () => {
  assert.equal(groupOf(row('Pub/bar/nightclub', '5', null, null)), null);
});

test('only type, rating and position are read, entities decoded', () => {
  const xml = '<EstablishmentDetail><FHRSID>1</FHRSID><BusinessName>A &amp; B</BusinessName>' +
    '<BusinessType>Hotel/bed &amp; breakfast/guest house</BusinessType><RatingValue>Exempt</RatingValue>' +
    '<Geocode><Longitude>-0.1</Longitude><Latitude>51.5</Latitude></Geocode></EstablishmentDetail>' +
    '<EstablishmentDetail><BusinessType>Pub/bar/nightclub</BusinessType><RatingValue>5</RatingValue>' +
    '<Geocode /></EstablishmentDetail>';
  assert.deepEqual(parseEstablishments(xml), [
    { type: 'Hotel/bed & breakfast/guest house', rating: 'Exempt', lon: -0.1, lat: 51.5 },
    { type: 'Pub/bar/nightclub', rating: '5', lon: null, lat: null },
  ]);
});
