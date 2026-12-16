// Unit test (L-2h, minimal by the owner's word, 4 Dec 2026): contract 1.8.1's language, day phase and days through
// the adapter; the `lang`/`phase` scope and the facet counts; the Europe view's projection and point rule, with the
// built europe.json holding exactly the geo build's country list.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { toQuestion } from '../../src/api/mapAdapter.ts';
import { europePoints, project, readEuropeMap } from '../../src/features/europe/europePoints.ts';
import { allowedQuestions, questionFacets } from '../../src/lib/language.ts';
import { EUROPE } from '../geo/config.mjs';

const EN = { id: 1, code: 'english', title: 'English' };
const FR = { id: 2, code: 'french', title: 'French' };
const MORNING = { id: 1, title: 'Morning', from: 8, to: 10 };

const raw = (id, extra) => ({ id, text: `Q${id}`, active: true, tags: [], point_id: 7, ...extra });

test('toQuestion reads language, day phase and days defensively', () => {
  const q = toQuestion(
    raw(1, {
      language: { ...EN, created_at: 'x' },
      dayphase: MORNING,
      wdays: [{ id: 7, title: 'sunday' }, { id: 5, title: 'Friday' }, { id: 9, title: 'someday' }],
    }),
  );
  assert.deepEqual(q.language, EN);
  assert.deepEqual(q.dayphase, MORNING);
  assert.deepEqual(q.wdays, ['friday', 'sunday']);

  const bare = toQuestion(raw(2, { language: { id: 'x', code: '', title: 'French' }, dayphase: { id: 3, title: 'Night', from: '22' } }));
  assert.equal(bare.language, null);
  assert.equal(bare.dayphase, null);
  assert.deepEqual(bare.wdays, []);
});

test('lang and phase scope the questions; each facet ignores its own filter', () => {
  const questions = [
    toQuestion(raw(1, { language: EN, dayphase: MORNING })),
    toQuestion(raw(2, { language: FR, dayphase: MORNING })),
    toQuestion(raw(3, { language: FR })),
  ];
  assert.equal(allowedQuestions(questions, { lang: undefined, phase: undefined }), null);
  assert.deepEqual([...allowedQuestions(questions, { lang: 'french', phase: undefined })], [2, 3]);
  assert.deepEqual([...allowedQuestions(questions, { lang: 'french', phase: 1 })], [2]);

  const counts = new Map([[1, 4], [2, 3], [3, 2]]);
  const facets = questionFacets(questions, counts, counts);
  assert.deepEqual(
    facets.languages.map(({ key, count }) => [key, count]),
    [['english', 4], ['french', 5]],
  );
  assert.deepEqual(facets.phases.map(({ key, hours, count }) => [key, hours, count]), [[1, '8–10 UTC', 7]]);
  assert.equal(facets.noPhase, true);
});

test('Europe: the built file and the point rule', () => {
  const map = readEuropeMap(JSON.parse(readFileSync(new URL('../../public/geo/europe.json', import.meta.url), 'utf8')));
  assert.ok(map);
  assert.deepEqual(map.countries.map((c) => c.a3), EUROPE.countries);

  const paris = project({ lng: 2.35, lat: 48.86 }, map.proj);
  const london = project({ lng: -0.13, lat: 51.51 }, map.proj);
  assert.ok(paris.x > london.x && paris.y > london.y, 'Paris lies east and south of London');

  const point = (id, position) => ({ id, title: `P${id}`, position });
  const outside = [
    point(1, { lng: 2.35, lat: 48.86 }), // Paris
    point(2, null), // no position
    point(3, { lng: -74, lat: 40.7 }), // New York: beyond the view
    point(4, { lng: 23.7, lat: 37.98 }), // Athens: in view, Greece not drawn
  ];
  const countryAt = ({ x }) => (Math.abs(x - paris.x) < 1 ? 'FRA' : undefined);
  assert.deepEqual(
    europePoints(outside, map, countryAt).map(({ landmark, a3 }) => [landmark.id, a3]),
    [[1, 'FRA']],
  );
});

test('remarkGfmRead: GFM tables and strikethrough still parse without the Markdown writer', async () => {
  const { createElement } = await import('react');
  const { renderToStaticMarkup } = await import('react-dom/server');
  const { default: ReactMarkdown } = await import('react-markdown');
  const { remarkGfmRead } = await import('../../src/lib/remarkGfmRead.ts');
  const html = renderToStaticMarkup(
    createElement(ReactMarkdown, { remarkPlugins: [remarkGfmRead] }, '| A | B |\n|---|---|\n| 1 | 2 |\n\n~~x~~'),
  );
  assert.match(html, /<table>.*<td>1<\/td>/s);
  assert.match(html, /<del>x<\/del>/);
});
