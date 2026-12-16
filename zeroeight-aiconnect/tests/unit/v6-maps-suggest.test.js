// ТЗ v6 §3–§4 (owner's decisions 3 and 4 of 23 Oct 2026), the pure part in texts.js: the UK postcode and the Google
// Maps link; the quotes and the postcode of each row of "Who else gets named"; "What AI says about you" (the owner's
// quotes, deduplicated). tz-1.3.0 §A: "Ideas for what you offer" (a word count) is gone; "Suggested from AI answers"
// (GET /suggested_offerings) takes its place: suggestionsFor() and its texts.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const FRONT = process.env.FRONT_DIR
  ? pathToFileURL(path.resolve(process.env.FRONT_DIR) + path.sep)
  : new URL('../../ai-connect/', import.meta.url);
const { T, UK_POSTCODE, ukPostcode, mentionPostcode, postcodePieces, mapsUrl, rivalRows, aboutQuotes, suggestionsFor, titleKey, STOP_WORDS } = await import(new URL('texts.js', FRONT).href);

const pt = (id, d, min_position = null, mentions_count = min_position ? 1 : 0) => ({ id, created_at: `2026-10-${String(d).padStart(2, '0')}T09:00:00Z`, min_position, mentions_count });
const m = (id, position, title, context) => ({ id, position, context, recognized: { id, title } });
// An answer as the AI writes it: an intro, one line per business ("1. **Title** — context"), a closing line.
const answer = (p, mentions, llm = 1) => ({
  p, llm,
  r: { mentions, response_text: ['Here are a few options.', ...mentions.map((x) => `${x.position ?? '-'}. **${x.recognized.title}** — ${x.context}`), 'When choosing, check the opening times.'].join('\n\n') },
});

describe('ТЗ v6 §3: UK postcode and the Google Maps link', () => {
  test('ukPostcode finds the postcodes AI writes (upper case, the space optional, an NBSP too), the first one', () => {
    const found = {
      'TW9 3PS': 'TW9 3PS', 'Kew TW9 3PS.': 'TW9 3PS', '24 Hill Street, TW9 1TW.': 'TW9 1TW', 'SW1A 1AA': 'SW1A 1AA',
      'EC1A 1BB': 'EC1A 1BB', 'W1J 7NT': 'W1J 7NT', 'M1 1AE': 'M1 1AE', 'B33 8TH': 'B33 8TH', 'CR2 6XH': 'CR2 6XH',
      'DN55 1PT': 'DN55 1PT', 'N1C 4AG': 'N1C 4AG', 'GIR 0AA': 'GIR 0AA', 'Kew TW9 3PS': 'TW9 3PS', 'TW93PS': 'TW9 3PS',
      '… Kew TW9 3PS. Dedicated…': 'TW9 3PS', 'First TW9 1TW, then TW9 3PS': 'TW9 1TW',
    };
    for (const [s, want] of Object.entries(found)) assert.equal(ukPostcode(s), want, s);
    for (const s of ['tw9 3ps', 'TW9', '1–3 Hill Street', 'ABC 123', 'Q1 1AA', 'V1 1AA', '12 3AB', 'in 2024', 'TW9 3PSX', 'XTW9 3PS', '', null]) {
      assert.equal(ukPostcode(s), '', String(s));
    }
    assert.equal(UK_POSTCODE.flags.includes('g'), false, 'exec from the start every time');
  });

  test('mapsUrl: the title (and the postcode of its quote), encoded; nothing guessed; no title → ""', () => {
    assert.equal(mapsUrl('Megan’s Richmond', 'TW9 1TW'), 'https://www.google.com/maps/search/?api=1&query=Megan%E2%80%99s%20Richmond%20TW9%201TW');
    assert.equal(mapsUrl('The Cheesecake Shop, Kew', 'TW9 3PS'), 'https://www.google.com/maps/search/?api=1&query=The%20Cheesecake%20Shop%2C%20Kew%20TW9%203PS');
    assert.equal(mapsUrl('The Real Greek Richmond', 'TW9 1SX'), 'https://www.google.com/maps/search/?api=1&query=The%20Real%20Greek%20Richmond%20TW9%201SX');
    assert.equal(mapsUrl('Pret'), 'https://www.google.com/maps/search/?api=1&query=Pret', 'no postcode: the title only');
    assert.equal(mapsUrl('Ole & Steen', ''), 'https://www.google.com/maps/search/?api=1&query=Ole%20%26%20Steen');
    assert.equal(mapsUrl('Kew Shop TW9 3PS', 'TW9 3PS'), 'https://www.google.com/maps/search/?api=1&query=Kew%20Shop%20TW9%203PS', 'not twice');
    assert.equal(mapsUrl('Kew Shop tw93ps', 'TW9 3PS'), 'https://www.google.com/maps/search/?api=1&query=Kew%20Shop%20tw93ps', 'not twice, any case or space');
    assert.equal(mapsUrl('  Two\n spaces  '), 'https://www.google.com/maps/search/?api=1&query=Two%20spaces');
    assert.equal(mapsUrl(''), '');
    assert.equal(mapsUrl('   ', 'TW9 3PS'), '');
    assert.equal(mapsUrl(null), '');
    assert.equal(mapsUrl('A'.repeat(250)), `https://www.google.com/maps/search/?api=1&query=${'A'.repeat(200)}`, 'cut at 200');
  });

  test('texts: the map link and the two sections, as the spec writes them', () => {
    assert.equal(T.mapLink, 'Map');
    assert.equal(T.mapLabel('The Cheesecake Shop, Kew'), 'Open The Cheesecake Shop, Kew in Google Maps (new tab)');
    assert.equal(T.aboutTitle, 'What AI says about you');
    assert.equal(T.aboutIntro, "In the AI's own words, from these answers.");
    assert.deepEqual([T.aboutSaidIn(1), T.aboutSaidIn(3)], ['Said in 1 answer: ', 'Said in 3 answers: ']);
    assert.deepEqual([T.aboutAnswer('', '22 Oct, 01:01'), T.aboutAnswer('ChatGPT', '22 Oct, 01:01')], ['22 Oct, 01:01', 'ChatGPT, 22 Oct, 01:01']);
    assert.equal(T.aboutAnswerLabel('ChatGPT', '22 Oct, 01:01'), "Open ChatGPT's answer of 22 Oct, 01:01");
    assert.equal(T.aboutMore(4), '4 more');
    assert.equal(T.aboutNone('The Petersham Hotel'), "AI didn't name The Petersham Hotel in these answers.");
    assert.equal(T.aboutNoQuotes('The Petersham Hotel', 3, 15), 'AI named The Petersham Hotel in 3 of 15 answers but said nothing more about it.');
    // tz-1.3.0 §A.6
    assert.equal(T.suggestTitle, 'Suggested from AI answers');
    assert.equal(T.suggestIntro('The Ned'), 'Found in AI answers about The Ned. Add the ones that are true.');
    assert.equal(T.suggestLoading, 'Loading suggestions…');
    assert.equal(T.suggestCouldntLoad, "Couldn't load suggestions.");
    // 5 Nov 2026: no section when there is nothing to suggest (offers screen and card alike): no words for it.
    assert.equal('suggestNone' in T || 'suggestNoneMore' in T, false);
    assert.equal(T.suggestShowAll(9), 'Show all 9');
    assert.deepEqual([T.suggestAdd, T.suggestAdding, T.suggestAdded], ['Add', 'Adding…', 'Added']);
    assert.equal(T.suggestAddLabel('Spa and gym'), 'Add “Spa and gym” to what you offer');
    assert.equal(T.suggestAddedNote('Spa and gym'), '“Spa and gym” is now in What you offer (step\u00a01).', 'review b28 V5: "step 1" never broken');
    assert.equal(T.suggestAddedHere('Spa and gym'), '“Spa and gym” is now in your list.');
    assert.equal(T.suggestAddedLater('Spa and gym'), '“Spa and gym” was added. It will show in your list when you reload the page.');
    assert.equal(T.suggestCouldntAdd('Spa and gym'), "Couldn't add “Spa and gym”.");
    assert.equal(T.suggestRefused('Flat white'), "Couldn't add “Flat white”. It may already be in What you offer.");
    assert.equal(T.suggestTitleField, 'Title');
    assert.equal(Object.keys(T).some((k) => /^ideas/.test(k)), false, '§A.1: no T.ideas* left');
  });
});

describe('ТЗ v6 §4.2: rivalRows quotes and postcode', () => {
  const P = { title: 'WOLK' };
  test('quotes: every non-empty context, trimmed, newest answer first (two in one answer: both, in its order); the most frequent postcode, a tie → the newest, none → ""', () => {
    const rows = rivalRows([
      answer(pt(1, 17), [m(9, 1, 'Shop', ' Shop — TW9 3PS. Old. '), m(8, 2, 'Bar', 'Bar, TW9 1TW.')]),
      answer(pt(2, 18), [m(9, 1, 'Shop', 'Shop — TW9 3PS again.'), m(8, 2, 'Bar', 'Bar, SW1A 1AA.')]),
      answer(pt(3, 19), [m(9, 1, 'Shop', 'Now at TW9 1TW.'), m(9, null, 'Shop', ''), m(9, null, 'Shop', 'Shop again.'), m(7, 2, 'Cafe', '   ')]),
    ], P).rows;
    const shop = rows.find((r) => r.title === 'Shop');
    assert.deepEqual(shop.quotes.map((q) => [q.p.id, q.llm, q.text]), [[3, 1, 'Now at TW9 1TW.'], [3, 1, 'Shop again.'], [2, 1, 'Shop — TW9 3PS again.'], [1, 1, 'Shop — TW9 3PS. Old.']]);
    assert.equal(shop.postcode, 'TW9 3PS', 'two of three');
    assert.equal(rows.find((r) => r.title === 'Bar').postcode, 'SW1A 1AA', 'a tie: the newest answer\'s');
    assert.deepEqual([rows.find((r) => r.title === 'Cafe').quotes, rows.find((r) => r.title === 'Cafe').postcode], [[], '']);
    // The old fields are as they were.
    assert.deepEqual([shop.x, shop.best, shop.hits.map((h) => h.p.id)], [3, 1, [3, 2, 1]]);
  });
});

describe('ТЗ v6 §4.3: aboutQuotes', () => {
  const at = (id, d, llm = 1) => ({ p: pt(id, d, 1), llm });
  const q = (hit, text) => ({ ...hit, text });
  test('exact and near-exact (punctuation, quotes, case, Markdown) quotes join; a shorter piece under 90% stays apart; an answer once; most answers first, then the newest', () => {
    const a5 = at(5, 21), a4 = at(4, 20, 2), a3 = at(3, 19), a2 = at(2, 18), a1 = at(1, 17);
    const groups = aboutQuotes({ quotes: [
      q(a5, 'Creamy Basque cheesecake.'),
      q(a4, 'creamy basque cheesecake'),
      q(a3, '“Creamy **Basque** cheesecake!”'),
      q(a3, 'Creamy Basque cheesecake.'), // a second mention in the same answer: the answer once
      q(a3, 'Riverside terrace with views of the Thames too'),
      q(a2, 'Creamy Basque'),
      q(a2, 'Riverside terrace with views of the Thames.'), // 42 of 46 letters: near-exact
      q(a1, 'Riverside terrace with views of the Thames!'),
      q(a1, '...'),
    ] });
    assert.deepEqual(groups.map((g) => [g.text, g.hits.map((h) => [h.p.id, h.llm])]), [
      ['Creamy Basque cheesecake.', [[5, 1], [4, 2], [3, 1]]],
      ['Riverside terrace with views of the Thames too', [[3, 1], [2, 1], [1, 1]]],
      ['Creamy Basque', [[2, 1]]],
    ]);
    assert.deepEqual(aboutQuotes({ quotes: [] }), []);
    assert.deepEqual(aboutQuotes(null), []);
    // Same number of answers: the newest first.
    assert.deepEqual(aboutQuotes({ quotes: [q(a1, 'Old words.'), q(a5, 'New words.')] }).map((g) => g.text), ['New words.', 'Old words.']);
  });
});

// tz-1.3.0 §A.2: GET /suggested_offerings → the rows to show for one business. Since 11 Nov 2026 the request carries
// ?place_id= (backend's answer to question 85; the request itself: tests/e2e/suggest-per-place.test.js); the filter
// by business stays (a row of another business is never shown).
describe('tz-1.3.0 §A.2: suggestionsFor', () => {
  const S = (id, title, extra = {}) => ({
    id, base_response_id: 28, offering_id: null, place_id: 4, prompt_id: 3, response_id: 46,
    argumentation: `Об этом сказано: '${title}'`, comments: null, created_at: `2026-10-${String(10 + (id % 10)).padStart(2, '0')}T09:00:00Z`, title, updated_at: 'x', ...extra,
  });
  const P = { id: 4, title: 'The Ned' };
  const titles = (out) => out.map((x) => x.title);

  test('only this business (an integer place_id, no string), only objects with an integer id; a title that is a non-blank string', () => {
    const data = [S(1, 'Pool'), S(2, 'Spa', { place_id: 5 }), S(3, 'Gym', { place_id: '4' }), S(4.5, 'Bar'), S('6', 'Roof'), null, 'x', [S(7, 'In a list')],
      S(8, null), S(9, '   '), S(10, 7), S(11, ' Terrace  ')];
    assert.deepEqual(titles(suggestionsFor(data, P)), ['Terrace', 'Pool'], 'the title trimmed, newest first');
    assert.deepEqual(suggestionsFor(data, { id: '4' }), [], 'a place id that is not an integer: nothing');
    for (const d of [null, undefined, {}, 'x', 7]) assert.deepEqual(suggestionsFor(d, P), [], String(d));
  });

  test('linked to an offering (any value but null / absent) → hidden; the same title as one of `titles` (trim, spaces, any case) → hidden', () => {
    const data = [S(1, 'Rooftop pool'), S(2, 'Dogs welcome', { offering_id: 3 }), S(3, 'Zero', { offering_id: 0 }), S(4, 'Bar', { offering_id: undefined }),
      S(5, 'rooftop  BAR'), S(6, 'Spa and gym')];
    assert.deepEqual(titles(suggestionsFor(data, P, ['Rooftop bar', ' spa AND  gym ', null])), ['Bar', 'Rooftop pool']);
    assert.deepEqual(titles(suggestionsFor(data, P)), ['Spa and gym', 'rooftop  BAR', 'Bar', 'Rooftop pool'], 'shown as written');
  });

  test('the same title twice (trim, spaces, any case): the newest one; order newest first, then the higher id; a date that does not parse goes last', () => {
    const data = [S(1, 'Pool', { created_at: '2026-10-01T00:00:00Z', argumentation: 'old' }), S(2, 'POOL ', { created_at: '2026-10-05T00:00:00Z', argumentation: 'new' }),
      S(3, 'Bar', { created_at: 'soon' }), S(4, 'Gym', { created_at: '2026-10-05T00:00:00Z' }), S(5, 'Spa', { created_at: null }), S(6, 'Club', { created_at: '2026-10-03T00:00:00Z' })];
    const out = suggestionsFor(data, P);
    assert.deepEqual(titles(out), ['Gym', 'POOL', 'Club', 'Spa', 'Bar']);
    assert.equal(out[1].argumentation, 'new');
    assert.deepEqual(out.map((x) => x.key), ['gym', 'pool', 'club', 'spa', 'bar']);
  });

  test('argumentation as it comes (no translation, typos kept), "" when missing; lang "ru" on a Russian text; comments and the response ids not read', () => {
    const typo = "Об этом сказанно: 'Эти отели предлагают не только красивый вид'";
    const out = suggestionsFor([S(1, 'Вид на море', { argumentation: typo, comments: 'internal' }), S(2, 'Pool', { argumentation: null }),
      S(3, 'Bar', { argumentation: 'Guests mention the vaulted bar.' })], P);
    assert.deepEqual(out.map(({ title, argumentation, lang, titleLang }) => [title, argumentation, lang, titleLang]), [
      ['Bar', 'Guests mention the vaulted bar.', null, null],
      ['Pool', '', null, null],
      ['Вид на море', typo, 'ru', 'ru'],
    ]);
    assert.deepEqual(Object.keys(out[0]).sort(), ['argumentation', 'id', 'key', 'lang', 'title', 'titleLang']);
    assert.equal(titleKey('  Rooftop   BAR '), 'rooftop bar');
  });

  test('STOP_WORDS stay (mapQuery uses them)', () => {
    for (const w of ['the', 'popular', 'recommended', 'street', 'london']) assert.equal(STOP_WORDS.has(w), true, w);
    for (const w of ['terrace', 'garden', 'view', 'river']) assert.equal(STOP_WORDS.has(w), false, w);
  });
});

// Review v6 (23 Oct 2026): the postcode of a business, kept after the word-count ideas went (tz-1.3.0 §A.1).
describe('review v6: the postcode of a business', () => {
  test('F11: the map postcode is the business\'s own: one postcode → it; two → the first after its name; its name not in the quote → none; narrow and thin spaces; unknown areas ("PS5 2AA") are no postcode', () => {
    assert.equal(mentionPostcode('Unlike Bar B (TW10 6UZ), Cafe A is at TW9 1AA.', 'Cafe A'), 'TW9 1AA');
    assert.equal(mentionPostcode('Cafe A, TW9 1AA; unlike Bar B at TW10 6UZ.', 'Cafe A'), 'TW9 1AA');
    assert.equal(mentionPostcode('Near TW10 6UZ and TW9 1AA.', 'Cafe A'), '', 'two, no name: no guess');
    assert.equal(mentionPostcode('Cafe A at TW9 1AA, TW9 1AA.', 'Cafe A'), 'TW9 1AA');
    assert.equal(mentionPostcode('At TW9 1AA.', 'Cafe A'), 'TW9 1AA', 'one postcode, the name not needed');
    assert.equal(ukPostcode('London SW1A 2AA'), 'SW1A 2AA');
    assert.equal(ukPostcode('London SW1A 2AA'), 'SW1A 2AA');
    assert.equal(ukPostcode('PS5 2AA'), '');
    assert.equal(ukPostcode('QA1 1AA'), '');
    const rows = rivalRows([1, 2].map((i) => answer(pt(i, 10 + i), [m(9, 1, 'Cafe A', 'Unlike Bar B (TW10 6UZ), Cafe A is at TW9 1AA.')])), { title: 'X' }).rows;
    assert.equal(rows.find((r) => r.title === 'Cafe A').postcode, 'TW9 1AA');
  });

  test('F7: postcodePieces keeps the text and sets each postcode apart (for a no-wrap span)', () => {
    const pieces = postcodePieces('Fortnum & Mason, 181 Piccadilly, W1A 1ER. Also W1F 0SD');
    assert.deepEqual(pieces, ['Fortnum & Mason, 181 Piccadilly, ', { pc: 'W1A 1ER' }, '. Also ', { pc: 'W1F 0SD' }]);
    assert.equal(pieces.map((p) => (typeof p === 'string' ? p : p.pc)).join(''), 'Fortnum & Mason, 181 Piccadilly, W1A 1ER. Also W1F 0SD');
    assert.deepEqual(postcodePieces(''), []);
  });
});
