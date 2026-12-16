// Build 55-67 (owner, 6 Dec 2026: front only): "the assistants disagree" (factsDisagree, from the owner's own marks)
// and "prices in this answer" (pricesIn, priceCheck), plus the weekly check putting a disagreed fact's answers first.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const FRONT = process.env.FRONT_DIR
  ? pathToFileURL(path.resolve(process.env.FRONT_DIR) + path.sep)
  : new URL('../../ai-connect/', import.meta.url);
const { T, factsDisagree, pricesIn, priceCheck, weekOrder } = await import(new URL('texts.js', FRONT).href);

const LLMS = [{ id: 1, active: true }, { id: 2, active: true }, { id: 3, active: false }];
const at = '2026-12-02T10:00:00.000Z';
const fact = (id, title) => ({ id, title, description: '', place_id: 9, created_at: at, updated_at: at });
const chk = (id, fid, llm, status) => ({ id, fact_id: fid, llm_id: llm, status, created_at: '2026-12-02T11:00:00.000Z', updated_at: '2026-12-02T12:00:00.000Z', response: { response_text: 'An answer.' } });

test('factsDisagree: only facts marked both ways, hours first', () => {
  const facts = [fact(1, 'Kids menu: yes'), fact(2, 'Open Sunday till 22:00'), fact(3, 'Dogs welcome')];
  const checks = [
    chk(11, 1, 1, 'approved'), chk(12, 1, 2, 'rejected'),
    chk(21, 2, 1, 'rejected'), chk(22, 2, 2, 'approved'),
    chk(31, 3, 1, 'approved'), chk(32, 3, 2, 'received'),
  ];
  const d = factsDisagree(facts, checks, LLMS);
  assert.deepEqual(d.map((x) => x.fact.id), [2, 1]);
  assert.deepEqual(d[1].right.map((l) => l.id), [1]);
  assert.deepEqual(d[1].wrong.map((l) => l.id), [2]);
  assert.deepEqual(factsDisagree([], checks, LLMS), []);
});

test('factsDisagree: an inactive assistant and an answer to old words do not count', () => {
  const f = { ...fact(1, 'Kids menu'), updated_at: '2026-12-03T00:00:00.000Z' };
  const checks = [chk(11, 1, 1, 'approved'), chk(12, 1, 2, 'rejected'), chk(13, 1, 3, 'rejected')];
  assert.deepEqual(factsDisagree([f], checks, LLMS), []);
});

test('pricesIn: single prices, ranges, thousands; not £5m', () => {
  const p = pricesIn('Roast around £25–30, mains £12.50, a £5m deal, £1,200, £8 to £10, coffee £3.');
  assert.deepEqual(p.map((x) => [x.text, x.min, x.max]), [['£25–30', 25, 30], ['£12.50', 12.5, 12.5], ['£1,200', 1200, 1200], ['£8 to £10', 8, 10], ['£3', 3, 3]]);
  assert.deepEqual(pricesIn(null), []);
});

test('priceCheck: null without prices on both sides; same when the fact price lies in the range', () => {
  assert.equal(priceCheck('Kids menu', '£5'), null);
  assert.equal(priceCheck('Sunday roast £19.50', 'Very tasty.'), null);
  assert.deepEqual(priceCheck('Sunday roast — £19.50', 'It costs around £25–30.'), { mine: ['£19.50'], ai: ['£25–30'], same: false });
  assert.equal(priceCheck('Roast £27', 'around £25–30').same, true);
  assert.equal(priceCheck('Roast £19.50', 'about £19.50 each').same, true);
});

test('weekOrder: a row marked first comes before a better-ranked one', () => {
  const rows = [{ id: 1, text: 'Open till 22:00', at }, { id: 2, text: 'Kids menu', at, first: true }];
  assert.deepEqual(weekOrder(rows).map((x) => x.id), [2, 1]);
  assert.deepEqual(weekOrder(rows.map(({ first, ...x }) => x)).map((x) => x.id), [1, 2]);
});

test('the words', () => {
  assert.match(T.factsDisagreeNote(['Kids menu']), /disagree about “Kids menu”/);
  assert.match(T.factsDisagreeNote(['A', 'B']), /2 facts: “A”, “B”/);
  assert.equal(T.factsDisagreeHere(['ChatGPT'], ['Claude']).startsWith('The assistants disagree: you marked ChatGPT right and Claude wrong.'), true);
  assert.equal(T.factsDisagreeHere(['A', 'B', 'C'], ['D']).includes('A, B and C right'), true);
  assert.equal(T.factsPriceAi(['£25–30']), 'Prices in this answer: £25–30');
});
