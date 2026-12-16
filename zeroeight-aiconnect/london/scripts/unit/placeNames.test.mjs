// Unit test (L-2g, minimal by the owner's word, 4 Dec 2026): the names of his screenshot through lib/placeNames.ts,
// and the same rule in AI check (ai-connect/texts.js): its PLACE_NAMES equals the JSON and both cleaners agree.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { namedPlaces } from '../../src/features/landmark/model/summary.ts';
import { answerPlaceRows, cleanQuote } from '../../src/lib/answerPlaces.ts';
import {
  cleanPlaceName,
  setPlaceAreas,
  placeKey,
  stopEntryOf,
} from '../../src/lib/placeNames.ts';
import { analysed, mention } from './fixtures.mjs';

const DATA = JSON.parse(
  readFileSync(new URL('../../src/lib/placeNames.data.json', import.meta.url), 'utf8'),
);
// L-2i: the app fetches the area names (lib/placeNames.loadPlaceAreas); here they are read from the file once.
const AREAS = JSON.parse(
  readFileSync(new URL('../../src/lib/placeAreas.data.json', import.meta.url), 'utf8'),
);
setPlaceAreas(AREAS.areas);
const AI_CHECK = new URL('../../../ai-connect/texts.js', import.meta.url);

const SAMPLES = [
  "Gail's Bakery",
  'GAIL’s Bakery',
  'Gail’s Bakery',
  'Pret',
  'Pret A Manger',
  'Google',
  'Monmouth',
  'Monmouth Coffee Company',
  'Caffè Nero',
  'The Fork',
  'Time Out Market',
  // L-2i level 2 (owner, 5 Dec 2026)
  "Gail's Richmond",
  'The T-Rooms',
  'T-Room',
  'Pembroke Lodge Café',
  'Pembroke Lodge Tea Rooms',
  'Pembroke Lodge Tearooms',
  'Pen Ponds Café',
  'Pen Ponds Kiosk',
  'Long Black Richmond',
  'Long Black',
  'Artisan Coffee East Sheen',
  'Artisan Coffee',
  'Pret A Manger Waterloo',
  'Richmond Café',
  'Café',
  'Café Richmond',
  'Blue Angel',
  // L-2i review: joining words, title words, guard-only districts
  'Museum of Richmond',
  'Museum of Croydon',
  'University of Westminster',
  'Queen Victoria',
  'The Queen',
  'Soho Café',
  'Soho Kiosk',
  'Kew Café',
  'Kew Bakery',
  "Gail's in Richmond",
  // L-2j review (6 Dec 2026)
  'Black Sheep',
  'Black Sheep Coffee',
  'Tik Tok',
  'Time Out Market London',
];

test('review cases stay apart: X of <area>, title words, districts off our lists', () => {
  const k = (t) => placeKey(t, 1);
  assert.notEqual(k('Museum of Richmond'), k('Museum of Croydon'));
  assert.notEqual(k('Queen Victoria'), k('The Queen'));
  assert.notEqual(k('Soho Café'), k('Soho Kiosk'));
  assert.notEqual(k('Kew Café'), k('Kew Bakery'));
  assert.equal(k("Gail's in Richmond"), 'c:gails');
  assert.equal(k('Long Black Richmond'), 'n:longblack');
});

test("Gail's in three spellings is one place", () => {
  const keys = new Set(["Gail's Bakery", 'GAIL’s Bakery', 'Gail’s Bakery'].map((t, i) => placeKey(t, i)));
  assert.deepEqual([...keys], ['c:gails']);
});

test('Pret and Pret A Manger are one place, and one answer naming both counts once', () => {
  assert.equal(placeKey('Pret', 1), placeKey('Pret A Manger', 2));
  const rows = namedPlaces([analysed(1, [[1, 'Pret'], [2, 'Pret A Manger']]), analysed(1, [[1, 'Pret']])]);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].named, 2);
  assert.equal(rows[0].title, 'Pret A Manger');
  assert.deepEqual(rows[0].alsoWritten, ['Pret']);
});

test('Google is a website, not a place; only exact names are stopped', () => {
  assert.equal(stopEntryOf('Google'), 'google');
  assert.equal(stopEntryOf('Google Maps'), 'google');
  assert.equal(stopEntryOf('Time Out Market'), null);
  assert.equal(stopEntryOf('The Fork'), null);
});

test('Monmouth and Monmouth Coffee Company stay two places', () => {
  assert.notEqual(placeKey('Monmouth', 1), placeKey('Monmouth Coffee Company', 2));
});

// ---------------------------------------------------------------- L-2i, level 2 (the owner's examples)

const sameKey = (...names) => new Set(names.map((name, i) => placeKey(name, i))).size === 1;

test('level 2: the owner’s examples join', () => {
  assert.equal(placeKey("Gail's Richmond", 1), 'c:gails');
  assert.equal(placeKey('Pret A Manger Waterloo', 1), 'c:pret');
  assert.ok(sameKey('The T-Rooms', 'T-Room'));
  assert.ok(sameKey('Pembroke Lodge Café', 'Pembroke Lodge Tea Rooms', 'Pembroke Lodge Tearooms'));
  assert.ok(sameKey('Pen Ponds Café', 'Pen Ponds Kiosk'));
  assert.ok(sameKey('Long Black Richmond', 'Long Black'));
  assert.ok(sameKey('Artisan Coffee East Sheen', 'Artisan Coffee'));
});

test('level 2 guard: only generic or area words never make a core', () => {
  assert.equal(placeKey('Richmond Café', 1), 'n:richmondcafe');
  assert.equal(placeKey('Café', 1), 'n:cafe');
  assert.equal(placeKey('Café Richmond', 1), 'n:caferichmond');
  assert.ok(!sameKey('Richmond Café', 'Richmond'));
  assert.ok(!sameKey('Long Black', 'Artisan Coffee'));
  assert.ok(!sameKey('Blue Angel', 'Blue')); // Angel is a station but on the notAreas list
});

test('a joined row shows the most frequent spelling and the others once', () => {
  const rows = namedPlaces([
    analysed(1, [[1, 'Pembroke Lodge Café']]),
    analysed(1, [[2, 'Pembroke Lodge Tea Rooms']]),
    analysed(1, [[1, 'Pembroke Lodge Café']]),
    analysed(1, [[3, 'pembroke lodge café']]),
  ]);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].title, 'Pembroke Lodge Café');
  assert.deepEqual(rows[0].alsoWritten, ['Pembroke Lodge Tea Rooms']);
});

test('one answer: one place = one row, first position, best quote, no Markdown', () => {
  const a = mention(1, 'Pembroke Lodge', 2, 1);
  a.quote = cleanQuote('**Pembroke Lodge** is a Georgian mansion. Its tea rooms look over the Thames valley.');
  a.quoteFromTable = false;
  const b = mention(1, 'Pembroke Lodge Tearooms', 2, 2);
  b.quote = cleanQuote('| **Pembroke Lodge Tearooms** | Café | Views of the Thames valley from the terrace |\n|---|---|---|');
  b.quoteFromTable = true;
  const c = mention(5, 'Pen Ponds Kiosk', 3, 3);
  const rows = answerPlaceRows([a, b, c]);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].first, a);
  assert.equal(rows[0].members.length, 2);
  assert.equal(rows[0].quote, 'Pembroke Lodge is a Georgian mansion.');
  assert.equal(b.quote, 'Pembroke Lodge Tearooms, Café, Views of the Thames valley from the terrace');
  assert.equal(rows[1].quote, null);
});

test('L-2j review: the stop list ignores spaces; L-2j.1 (owner): only "Black Sheep Coffee" is the chain', () => {
  // L-2j.1 (owner, 6 Dec 2026): a pub called "The Black Sheep" is not the coffee chain, and the name alone cannot tell
  // them apart, so the bare "Black Sheep" is not a chain form.
  assert.equal(placeKey('Black Sheep Coffee'), 'c:blacksheep');
  for (const n of ['Black Sheep', 'The Black Sheep', 'Black Sheep Café']) assert.notEqual(placeKey(n), 'c:blacksheep', n);
  assert.equal(stopEntryOf('Tik Tok'), 'tiktok');
  assert.equal(stopEntryOf('Time Out Market London'), null);
  // A spelling counts once per answer, after trimming (AI check counts the same way).
  const rows = namedPlaces([
    analysed(1, [[1, 'Foo Café'], [1, 'Foo Café'], [1, 'Foo Café ']]),
    analysed(1, [[1, 'Foo']]),
    analysed(1, [[1, 'Foo']]),
  ]);
  assert.equal(rows[0].title, 'Foo');
  assert.deepEqual(rows[0].alsoWritten, ['Foo Café']);
});

const QUOTES = [
  '- **The Savoy** — a classic',
  '1. **The Ned** opened in 2017',
  'from £300 * 2 nights at *Claridge’s*',
  '| **Pembroke Lodge Tearooms** | Café |\n|---|---|',
];

test('cleanQuote: list marks off, a lone times sign stays', () => {
  assert.deepEqual(QUOTES.slice(0, 3).map(cleanQuote), [
    'The Savoy — a classic',
    'The Ned opened in 2017',
    'from £300 * 2 nights at Claridge’s',
  ]);
});

test('AI check carries the same list and cleans the same way', async () => {
  const texts = await import(AI_CHECK.href);
  assert.deepEqual(texts.PLACE_NAMES, DATA);
  assert.deepEqual(texts.PLACE_AREAS, AREAS);
  for (const name of SAMPLES) {
    assert.equal(texts.cleanPlaceName(name), cleanPlaceName(name), name);
    assert.equal(texts.placeKey(name, 7), placeKey(name, 7), name);
    assert.equal(texts.stopEntryOf(name), stopEntryOf(name), name);
  }
  for (const quote of QUOTES) assert.equal(texts.cleanQuote(quote), cleanQuote(quote), quote);
});
