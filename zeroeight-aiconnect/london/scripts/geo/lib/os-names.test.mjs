// Unit tests of the OS name fix (L-2c spec §2.6, §10). Run: npm run geo:test
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { OS_NAME_FUNCTION_SOURCE, namesToReview, normaliseOsName } from './os-names.mjs';

test('roman numerals in title case become capitals, as whole words only', () => {
  assert.equal(normaliseOsName('William Iv Street'), 'William IV Street');
  assert.equal(normaliseOsName('Charles Ii Street'), 'Charles II Street');
  assert.equal(normaliseOsName('King George Vi Avenue'), 'King George VI Avenue');
  assert.equal(normaliseOsName('Henry Viii Gate'), 'Henry VIII Gate');
  assert.equal(normaliseOsName('Ivy Lane'), 'Ivy Lane');
  assert.equal(normaliseOsName('Iver Heath'), 'Iver Heath');
});

test('V and X alone are left as they are', () => {
  assert.equal(normaliseOsName('V Road'), 'V Road');
  assert.equal(normaliseOsName('X Street'), 'X Street');
});

test('Mc + lower case gets its inner capital; Mac is never touched', () => {
  assert.equal(normaliseOsName('Mcleod Road'), 'McLeod Road');
  assert.equal(normaliseOsName("Mcleod's Mews"), "McLeod's Mews");
  assert.equal(normaliseOsName('Macclesfield Road'), 'Macclesfield Road');
  assert.equal(normaliseOsName('McLeod Road'), 'McLeod Road');
});

test('empty and missing names pass through', () => {
  assert.equal(normaliseOsName(''), '');
  assert.equal(normaliseOsName(null), null);
  assert.equal(normaliseOsName(undefined), undefined);
});

test('the source text works on its own, as mapshaper -each uses it', () => {
  const run = new Function('name1', `return (${OS_NAME_FUNCTION_SOURCE})(name1)`);
  assert.equal(run('George Iii Way'), 'George III Way');
});

test('review lists: fixed-looking names and mid-name capitals', () => {
  const { fixed, midNameCapitals } =
    namesToReview(['William IV Street', 'McLeod Road', 'Bank Of England', 'Soho', 'Of Alley', '']);
  assert.deepEqual(fixed, ['McLeod Road', 'William IV Street']);
  assert.deepEqual(midNameCapitals, ['Bank Of England']);
});
