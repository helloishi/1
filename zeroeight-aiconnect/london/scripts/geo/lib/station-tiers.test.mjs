// Unit tests of station modes, names and tiers (L-2c spec §2.2, §10). Run: npm run geo:test
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { STATIONS } from '../config.mjs';
import {
  displayNameOf,
  modesOf,
  naptanStations,
  nearestWithin,
  orrLargeStations,
  orrNameKey,
  symbolOf,
  tierOf,
} from './station-tiers.mjs';
import { wholeNumber } from './csv.mjs';

test('modes come from the OS classes, union, fixed order', () => {
  assert.deepEqual(modesOf(['Railway Station And London Underground Station'], STATIONS.osClassModes),
    ['rail', 'underground']);
  assert.deepEqual(modesOf(['London Underground Station', 'Railway Station'], STATIONS.osClassModes),
    ['rail', 'underground']);
  assert.throws(() => modesOf(['Bus Station'], STATIONS.osClassModes), /Unknown OS/);
});

test('symbol: two or more modes → multi; DLR shares the light-rail diamond', () => {
  assert.equal(symbolOf(['rail', 'underground'], STATIONS.symbols), 'multi');
  assert.equal(symbolOf(['underground'], STATIONS.symbols), 'tube');
  assert.equal(symbolOf(['dlr'], STATIONS.symbols), 'lrt');
  assert.equal(symbolOf(['tram'], STATIONS.symbols), 'tram');
  assert.equal(symbolOf(['rail'], STATIONS.symbols), 'rail');
});

test('display names: line suffixes stripped, terminal names from config, nothing else', () => {
  assert.equal(displayNameOf('Edgware Road Bakerloo Line', STATIONS), 'Edgware Road');
  assert.equal(displayNameOf('Edgware Road Circle Line', STATIONS), 'Edgware Road');
  assert.equal(displayNameOf('Acton Main Line', STATIONS), 'Acton Main Line');
  assert.equal(displayNameOf('London Marylebone', STATIONS), 'Marylebone');
  assert.equal(displayNameOf('London Bridge', STATIONS), 'London Bridge');
  assert.equal(displayNameOf('London Fields', STATIONS), 'London Fields');
});

test('ORR and OS names meet on one key', () => {
  assert.equal(orrNameKey('London Kings Cross'), orrNameKey("King's Cross"));
  assert.equal(orrNameKey('Stratford (London)'), orrNameKey('Stratford'));
  assert.equal(orrNameKey('Highbury & Islington'), orrNameKey('Highbury and Islington'));
  assert.equal(orrNameKey('London St Pancras International'), orrNameKey('St Pancras International'));
  assert.notEqual(orrNameKey('Stratford International'), orrNameKey('Stratford'));
});

test('tiers: terminal 1; modes, ORR or Tube platforms 2; else 3', () => {
  const base = { modes: ['rail'], orr: null, tubePlatforms: 0 };
  assert.equal(tierOf({ ...base, osName: 'Waterloo' }, STATIONS).tier, 1);
  assert.equal(tierOf({ ...base, osName: 'X', modes: ['rail', 'underground'] }, STATIONS).tier, 2);
  assert.equal(tierOf({ ...base, osName: 'X', orr: { name: 'X', entriesExits: 10_000_000 } }, STATIONS).tier, 2);
  assert.equal(tierOf({ ...base, osName: 'X', modes: ['underground'], tubePlatforms: 4 }, STATIONS).tier, 2);
  assert.equal(tierOf({ ...base, osName: 'X', modes: ['underground'], tubePlatforms: 3 }, STATIONS).tier, 3);
});

test('NaPTAN: stations with mode and active platform count', () => {
  const rows = [
    { ATCOCode: '9400ZZLUOXC', CommonName: 'Oxford Circus', StopType: 'MET', Status: 'active', Longitude: '-0.1419', Latitude: '51.5152' },
    { ATCOCode: '9400ZZLUOXC1', StopType: 'PLT', Status: 'active' },
    { ATCOCode: '9400ZZLUOXC2', StopType: 'PLT', Status: 'active' },
    { ATCOCode: '9400ZZLUOXC3', StopType: 'PLT', Status: 'inactive' },
    { ATCOCode: '9400ZZCRWMB', CommonName: 'Wimbledon Tram Stop', StopType: 'MET', Status: 'active', Longitude: '-0.2058', Latitude: '51.4211' },
    { ATCOCode: '9400ZZALGWP', CommonName: 'Cable car', StopType: 'MET', Status: 'active', Longitude: '0', Latitude: '51.5' },
  ];
  const stations = naptanStations(rows, STATIONS);
  assert.deepEqual(stations.map((s) => [s.code, s.mode, s.platforms]),
    [['9400ZZLUOXC', 'underground', 2], ['9400ZZCRWMB', 'tram', 0]]);
});

test('nearestWithin respects the distance limit', () => {
  const candidates = [{ position: [0, 51.5] }, { position: [0.01, 51.5] }];
  assert.equal(nearestWithin([0.0001, 51.5], candidates, 250).item, candidates[0]);
  assert.equal(nearestWithin([0.05, 51.5], candidates, 250), null);
});

test('ORR rows at or above the threshold', () => {
  const rows = [
    { 'Station name': 'Big', 'Three Letter Code (TLC)': 'BIG', Region: 'London', 'Entries and exits: All tickets': '10,000,000' },
    { 'Station name': 'Small', 'Three Letter Code (TLC)': 'SML', Region: 'London', 'Entries and exits: All tickets': '9,999,999' },
  ];
  assert.deepEqual(orrLargeStations(rows, 10_000_000, wholeNumber).map((r) => r.name), ['Big']);
  assert.throws(() => orrLargeStations([{ x: '1' }], 1, wholeNumber), /layout has changed/);
});
