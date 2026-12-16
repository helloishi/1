// Owner, 24 Oct 2026 (screenshot 27.jpg): "Map ↗" for "The Bolt Hole" opened another place with the same name. The
// Google Maps search now carries the most precise place the answer itself gives for the business (mapQuery in
// texts.js): 1 a full UK postcode in its quote, 2 a full postcode after its name on its line of the answer, 3 a place
// said of it there ("in Terrace Gardens", "Kew", "on Hill Street"), 4 the answer intro's district or area, 5 the
// question's place; else the title alone. No request; nothing from outside the answer and the question.
// The fixtures are real staging answers (Richmond breakfast, Richmond hotels, Soho and Richmond cheesecake, Sochi).
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const FRONT = process.env.FRONT_DIR
  ? pathToFileURL(path.resolve(process.env.FRONT_DIR) + path.sep)
  : new URL('../../ai-connect/', import.meta.url);
const { mapQuery, mentionMap, mentionLine, answerIntro, mapsUrl, rivalRows, MAP_BASES } = await import(new URL('texts.js', FRONT).href);

const MAPS = 'https://www.google.com/maps/search/?api=1&query=';
const m = (title, context = '', position = 1, id = null) => ({ id: 1, position, context, recognized: { id, category_id: 1, title } });
const q = (o) => { const r = mapQuery(o); return [r.query, r.basis]; };

// Staging, "Best breakfast in Richmond, London" (the owner's 24 Oct 2026 answer, verbatim lines).
const BREAKFAST_Q = 'Best breakfast in Richmond, London';
const BREAKFAST = [
  'Assuming you mean Richmond town centre (TW9), my picks depend on what you want:',
  '',
  '• Best all-round breakfast/brunch: **Antipodea Richmond** — Australian-style brunch…',
  '• Best setting/view: **Hollyhock Café** in Terrace Gardens — relaxed vegetarian café with Thames/river views…',
  '• Best classic no-frills full English: a local Richmond café rather than a brunch spot — **Café Tarte** or **The Tea Box** are good cosy options; check hours.',
].join('\n');
const breakfast = { response_text: BREAKFAST, question: { text: BREAKFAST_Q } };

// Staging, a hotel question about Richmond.
const HOTELS_Q = 'Which hotels in Richmond, London have the best reviews?';
const HOTELS = [
  'Here are a few well-reviewed places to stay in Richmond:',
  '',
  '1. **The Richmond Hill Hotel**: A classic Georgian hotel near Richmond Park.',
  '2. **The Bolt Hole**: While more of a luxury serviced apartment than a traditional hotel, The Bolt Hole offers guests a modern and comfortable base…',
].join('\n');
const hotels = { response_text: HOTELS, question: { text: HOTELS_Q } };

// Staging, cheesecake (Richmond / Kew), with addresses.
const CHEESECAKE_Q = 'Where can I eat cheesecake in Richmond, London?';
const CHEESECAKE = [
  'Good spots for cheesecake around Richmond:',
  '',
  '1. **The Cheesecake Shop, Kew** — 1 Station Parade, Kew TW9 3PS.',
  "2. **Megan's Richmond** — 24 Hill Street, TW9 1TW.",
  '3. **Pophams** — no address given.',
].join('\n');
const cheesecake = { response_text: CHEESECAKE, question: { text: CHEESECAKE_Q } };

// The contract 1.2.0 sample (Sochi), verbatim.
const SOCHI_Q = 'What is hotels with best sea views in the center of Sochi?';
const SOCHI = "As of my last update, Sochi offers several hotels with excellent sea views, especially given its location along the Black Sea coast. Here are a few options known for their prime locations and views:\n\n1. **Pullman Sochi Centre**: This hotel is centrally located and offers stunning views of the Black Sea, especially from the upper floors. It's known for its modern amenities and proximity to local attractions.\n\n2. **Hyatt Regency Sochi**: Situated near the beach, this hotel provides panoramic views of the sea from many of its rooms and its rooftop terrace. It combines luxury with convenience, being close to Sochi’s cultural and entertainment areas.\n\n3. **Swissôtel Resort Sochi Kamelia**: Set slightly outside the immediate city center, this resort boasts a picturesque garden leading down to the beach, offering ocean views and lush surroundings.\n\n4. **Mercure Sochi Centre**: This hotel is right by the seafront, with many rooms offering balconies overlooking the Black Sea. It’s part of a dual complex with the Pullman, providing shared amenities.\n\n5. **Radisson Blu Resort & Congress Centre Sochi**: While a bit further from the very center, it’s highly regarded for its views and facilities. The hotel offers balconies with sea views and has a luxurious spa and pool area.\n\nWhen choosing a hotel, it's always a good idea to check recent reviews and perhaps contact the hotel directly to confirm that you’ll get a room with a sea view, as that can sometimes be subject to availability.";
const sochi = { response_text: SOCHI, question: { text: SOCHI_Q } };

describe('mapQuery: the real staging answers', () => {
  test('Richmond breakfast: the intro\'s Richmond (not its TW9: final review F1), "in Terrace Gardens" on its line; no word twice ("Antipodea Richmond")', () => {
    const got = (title, context) => { const r = mentionMap(m(title, context), breakfast); return [r.query, r.basis]; };
    assert.deepEqual(got('Antipodea Richmond', 'Australian-style brunch…'), ['Antipodea Richmond London', 'question']);
    // Hollyhock is in TW10 (146 Petersham Road): the intro's TW9 would send it to the wrong district.
    assert.deepEqual(got('Hollyhock Café', 'relaxed vegetarian café with Thames/river views…'), ['Hollyhock Café Terrace Gardens Richmond', 'place']);
    assert.deepEqual(got('Café Tarte', 'Café Tarte or The Tea Box are good cosy options; check hours.'), ['Café Tarte Richmond London', 'intro']);
    assert.deepEqual(got('The Tea Box', 'Café Tarte or The Tea Box are good cosy options; check hours.'), ['The Tea Box Richmond London', 'intro'],
      'Café Tarte\'s line does not lend The Tea Box anything after its own name');
  });

  test('Richmond hotels: The Bolt Hole (the owner\'s 27.jpg) gets the question\'s "Richmond London"; a hotel "near Richmond Park"', () => {
    const bolt = mentionMap(m('The Bolt Hole', 'While more of a luxury serviced apartment than a traditional hotel, The Bolt Hole offers guests a modern and comfortable base…'), hotels);
    // The intro says "in Richmond", the question adds London.
    assert.deepEqual([bolt.query, bolt.basis, bolt.extra], ['The Bolt Hole Richmond London', 'intro', 'Richmond London']);
    assert.equal(mapsUrl('The Bolt Hole', bolt), `${MAPS}The%20Bolt%20Hole%20Richmond%20London`);
    // Without the intro: the question alone.
    assert.deepEqual(q({ title: 'The Bolt Hole', context: 'While more of a luxury serviced apartment than a traditional hotel, The Bolt Hole offers guests a modern and comfortable base…', question: HOTELS_Q }),
      ['The Bolt Hole Richmond London', 'question']);
    const hill = mentionMap(m('The Richmond Hill Hotel', 'A classic Georgian hotel near Richmond Park.'), hotels);
    assert.deepEqual([hill.query, hill.basis], ['The Richmond Hill Hotel London', 'question'],
      '"Richmond" and "Hotel" not repeated; "Park" alone (what is left of "Richmond Park") is no place (final review F7)');
  });

  test('cheesecake: the postcode of the quote, else of the line; ", Kew" in the title adds nothing; no address → the intro and the question', () => {
    assert.deepEqual(q({ title: 'The Cheesecake Shop, Kew', context: 'The Cheesecake Shop, Kew — 1 Station Parade, Kew TW9 3PS.' }), ['The Cheesecake Shop, Kew TW9 3PS', 'postcode']);
    assert.deepEqual(q({ title: 'The Cheesecake Shop', context: 'The Cheesecake Shop, Kew — 1 Station Parade, Kew TW9 3PS.' }), ['The Cheesecake Shop TW9 3PS', 'postcode']);
    assert.deepEqual(q({ title: "Megan's Richmond", context: "Megan's Richmond — 24 Hill Street, TW9 1TW." }), ["Megan's Richmond TW9 1TW", 'postcode']);
    const line = (title, context) => { const r = mentionMap(m(title, context), cheesecake); return [r.query, r.basis]; };
    assert.deepEqual(line('The Cheesecake Shop, Kew', 'A proper cheesecake specialist.'), ['The Cheesecake Shop, Kew TW9 3PS', 'line-postcode']);
    assert.deepEqual(line("Megan's Richmond", 'All-day brunch.'), ["Megan's Richmond TW9 1TW", 'line-postcode']);
    assert.deepEqual(line('Pophams', 'Laminated pastries.'), ['Pophams Richmond London', 'intro']);
    // The place without its postcode: ", Kew —" right after the name.
    assert.deepEqual(q({ title: 'The Cheesecake Shop', context: 'The Cheesecake Shop, Kew — 1 Station Parade.' }), ['The Cheesecake Shop Kew', 'place']);
    assert.deepEqual(q({ title: "Megan's Richmond", context: "Megan's Richmond — 24 Hill Street." }), ["Megan's Richmond Hill Street", 'place']);
    assert.deepEqual(q({ title: 'Megan’s', context: 'Brunch on Hill Street, Richmond.', question: CHEESECAKE_Q }), ['Megan’s Hill Street Richmond London', 'place']);
  });

  test('Soho bakery question: "Soho"', () => {
    assert.deepEqual(q({ title: 'Pophams', context: 'A good Basque cheesecake.', question: 'Which bakery in Soho has a good Basque cheesecake?' }), ['Pophams Soho', 'question']);
    assert.deepEqual(q({ title: 'Soho Bakehouse', context: 'Basque.', question: 'Which bakery in Soho has a good Basque cheesecake?' }), ['Soho Bakehouse', 'title'], 'Soho is in the title already');
  });

  test('Sochi (not UK): only the answer\'s and question\'s words, never London, a UK postcode or district', () => {
    const lines = SOCHI.split('\n');
    const titles = ['Pullman Sochi Centre', 'Hyatt Regency Sochi', 'Swissôtel Resort Sochi Kamelia', 'Mercure Sochi Centre', 'Radisson Blu Resort & Congress Centre Sochi'];
    for (const t of titles) {
      const ctx = lines.find((l) => l.includes(`**${t}**`)).split('**: ')[1].split('. ')[0];
      const r = mentionMap(m(t, `${ctx}.`), sochi);
      assert.deepEqual([r.query, r.basis], [t, 'title'], `${t}: Sochi is in the title; "the Black Sea", "the beach" are no place`);
    }
    assert.deepEqual(q({ title: 'Rodina Grand Hotel', context: 'Sea views.', question: SOCHI_Q }), ['Rodina Grand Hotel Sochi', 'question']);
    assert.equal(answerIntro(SOCHI).includes('Sochi'), true);
    for (const r of rivalRows([{ p: { id: 1, created_at: '2026-10-20T10:00:00Z' }, r: { ...sochi, mentions: titles.map((t, i) => m(t, '', i + 1, i + 1)) }, llm: 1 }], { title: 'X' }).rows) {
      if (r.map) assert.doesNotMatch(r.map.query, /London|UK|England|\b[A-Z]{1,2}\d/);
    }
  });
});

describe('mapQuery: the order of what is taken', () => {
  test('1 the quote\'s postcode beats everything; 2 the line\'s; 3 the place; 4 the intro; 5 the question; 6 the title', () => {
    const all = { title: 'Cafe A', context: 'Cafe A in Kew, TW9 3PS.', line: '**Cafe A** in Barnes, SW13 9AA.', intro: 'Assuming you mean Richmond (TW10):', question: 'Best cafe in Twickenham?' };
    assert.deepEqual(q(all), ['Cafe A TW9 3PS', 'postcode']);
    assert.deepEqual(q({ ...all, context: 'Cafe A in Kew.' }), ['Cafe A SW13 9AA', 'line-postcode']);
    assert.deepEqual(q({ ...all, context: 'Cafe A in Kew.', line: '**Cafe A** in Barnes.' }), ['Cafe A Kew Richmond', 'place'], 'the quote\'s place before the line\'s; then the intro\'s place (its district only alone)');
    assert.deepEqual(q({ ...all, context: 'Lovely.', line: '**Cafe A** in Barnes.' }), ['Cafe A Barnes Richmond', 'place']);
    assert.deepEqual(q({ ...all, context: 'Lovely.', line: '**Cafe A** — lovely.' }), ['Cafe A Richmond Twickenham', 'intro']);
    assert.deepEqual(q({ ...all, context: 'Lovely.', line: '', intro: '' }), ['Cafe A Twickenham', 'question']);
    assert.deepEqual(q({ title: 'Cafe A', context: 'Lovely.' }), ['Cafe A', 'title']);
    assert.deepEqual(MAP_BASES, ['postcode', 'line-postcode', 'place', 'intro', 'question', 'title']);
  });

  test('at most two places; a district code only when no place is named; nothing past 120 characters; no title → ""', () => {
    assert.deepEqual(q({ title: 'B', context: 'B in Kew.', intro: 'In Richmond (TW9) mostly:', question: 'Best in Barnes?' }), ['B Kew Richmond', 'place']);
    assert.deepEqual(q({ title: 'B', context: 'Nice.', intro: 'Around Richmond (TW9):', question: 'Best in Barnes?' }), ['B Richmond Barnes', 'intro']);
    assert.deepEqual(q({ title: 'B', context: 'Nice.', intro: 'All within TW9:' }), ['B TW9', 'intro']);
    const long = 'L'.repeat(110);
    assert.deepEqual(q({ title: long, context: 'In Kew.', question: 'In Richmond, London?' }), [`${long} Kew`, 'place']);
    assert.deepEqual(q({ title: 'L'.repeat(119), context: 'In Kew.' }), ['L'.repeat(119), 'title']);
    assert.deepEqual(q({ title: 'L'.repeat(250), context: 'In Kew, TW9 3PS.' }), ['L'.repeat(200), 'title'], 'the title cut at 200 leaves no room');
    assert.deepEqual(mapQuery({ title: '  ', context: 'TW9 3PS' }), { query: '', basis: 'title', extra: '' });
    assert.deepEqual(mapQuery(), { query: '', basis: 'title', extra: '' });
  });

  test('a postcode already in the title is not added twice; two postcodes in the quote → the one after the name', () => {
    assert.deepEqual(q({ title: 'Kew Shop TW9 3PS', context: 'At TW9 3PS.' }), ['Kew Shop TW9 3PS', 'title']);
    assert.deepEqual(q({ title: 'Cafe A', context: 'Unlike Cafe B (TW10 6UZ), Cafe A is at TW9 1AA.' }), ['Cafe A TW9 1AA', 'postcode']);
    assert.deepEqual(q({ title: 'Cafe A', context: 'Near TW10 6UZ and TW9 1AA.', line: '**Cafe A** — Near TW10 6UZ and TW9 1AA.' }), ['Cafe A TW10 6UZ', 'line-postcode'],
      'the quote doesn\'t say whose: the first after the name on its line');
    assert.deepEqual(q({ title: 'Cafe A', context: 'Lovely.', line: '**Cafe B** (TW10 6UZ) is near **Cafe A**.' }), ['Cafe A', 'title'], 'a postcode before the name on the line is not its');
  });
});

describe('mapQuery: the place said of the business', () => {
  const place = (context, title = 'Cafe A') => q({ title, context });
  test('after in / near / off / opposite / beside / around / outside; on and at only before a street or a house number', () => {
    assert.deepEqual(place('Cafe A in Terrace Gardens — relaxed.'), ['Cafe A Terrace Gardens', 'place']);
    assert.deepEqual(place('A café near Kew Green, with a garden.'), ['Cafe A Kew Green', 'place']);
    assert.deepEqual(place('Just off Carnaby Street.'), ['Cafe A Carnaby Street', 'place']);
    assert.deepEqual(place('Opposite Richmond Station.'), ['Cafe A Richmond Station', 'place']);
    assert.deepEqual(place('Tucked away on Hill Street.'), ['Cafe A Hill Street', 'place']);
    assert.deepEqual(place('Find it at 24 Hill Street.'), ['Cafe A Hill Street', 'place']);
    assert.deepEqual(place('Find it at 24a Hill Street.'), ['Cafe A Hill Street', 'place']);
    assert.deepEqual(place('Address: 1 Station Parade.'), ['Cafe A Station Parade', 'place']);
    assert.deepEqual(place('Busy on Sundays.'), ['Cafe A', 'title']);
    assert.deepEqual(place('Better than lunch at The Ivy.'), ['Cafe A', 'title']);
    assert.deepEqual(place('Popular on Instagram.'), ['Cafe A', 'title']);
    assert.deepEqual(place('Open at Christmas.'), ['Cafe A', 'title']);
  });

  test('capitalised words only, up to punctuation, a dash (—, –, -) or a lower-case word; the heart of / central / the skipped', () => {
    assert.deepEqual(place('In Terrace Gardens – relaxed.'), ['Cafe A Terrace Gardens', 'place']);
    assert.deepEqual(place('In Terrace Gardens—relaxed.'), ['Cafe A Terrace Gardens', 'place']);
    assert.deepEqual(place('In Terrace Gardens - relaxed.'), ['Cafe A Terrace Gardens', 'place']);
    assert.deepEqual(place('In Kew; great cakes.'), ['Cafe A Kew', 'place']);
    assert.deepEqual(place('In Richmond town centre.'), ['Cafe A Richmond', 'place']);
    assert.deepEqual(place('Right in the heart of Soho.'), ['Cafe A Soho', 'place']);
    assert.deepEqual(place('In central London.'), ['Cafe A London', 'place']);
    assert.deepEqual(place('In Kingston upon Thames.'), ['Cafe A Kingston upon Thames', 'place']);
    assert.deepEqual(place('In the Isle of Dogs.'), ['Cafe A Isle of Dogs', 'place']);
    assert.deepEqual(place('In St James\'s.'), ['Cafe A St James\'s', 'place']);
    assert.deepEqual(place('On King\'s Road.'), ['Cafe A King\'s Road', 'place']);
    assert.deepEqual(place('In richmond, by the river.'), ['Cafe A', 'title'], 'the AI\'s lower case is no place');
    assert.deepEqual(place('In Richmond on Saturdays.'), ['Cafe A Richmond', 'place']);
  });

  test('no place: "the City" (a word alone), a business ("near Gail\'s Bakery", "near Gail\'s", "Ole & Steen"), cuisines, media, days', () => {
    assert.deepEqual(place('A good choice in the City.'), ['Cafe A', 'title']);
    assert.deepEqual(place('Two doors down, near Gail\'s Bakery.'), ['Cafe A', 'title']);
    assert.deepEqual(place('Near Gail\'s, with a terrace.'), ['Cafe A', 'title']);
    assert.deepEqual(place('Near Gail\'s bakery.'), ['Cafe A', 'title']);
    assert.deepEqual(place('In Ole & Steen style.'), ['Cafe A', 'title']);
    assert.deepEqual(place('In Australian style.'), ['Cafe A', 'title']);
    assert.deepEqual(place('Featured in Time Out.'), ['Cafe A', 'title']);
    assert.deepEqual(place('In The Guardian\'s list.'), ['Cafe A', 'title']);
    assert.deepEqual(place('Listed in Michelin.'), ['Cafe A', 'title']);
    assert.deepEqual(place('In December it gets busy.'), ['Cafe A', 'title']);
  });

  test('right after the name: ", Kew —", ", Kew." at the end, "(Kew)"; not a list of other names', () => {
    assert.deepEqual(place('Cafe A, Kew — lovely.'), ['Cafe A Kew', 'place']);
    assert.deepEqual(place('Cafe A, Kew.'), ['Cafe A Kew', 'place']);
    assert.deepEqual(place('Cafe A (Kew Gardens) is lovely.'), ['Cafe A Kew Gardens', 'place']);
    assert.deepEqual(place('Cafe A, Cafe B and Pret are all fine.'), ['Cafe A', 'title']);
    assert.deepEqual(place('Cafe A, Antipodea, Pret.'), ['Cafe A', 'title']);
    assert.deepEqual(place('Cafe A, Kew and Barnes.'), ['Cafe A', 'title']);
  });

  test('"in" inside a name: the place is read after the name, never inside it', () => {
    assert.deepEqual(q({ title: 'Bed in Soho', context: 'Bed in Soho is a small hotel near Covent Garden.' }), ['Bed in Soho hotel Covent Garden', 'place']);
    assert.deepEqual(q({ title: 'Bed in Soho', context: 'Bed in Soho is lovely.', question: 'Best hotels in Soho?' }), ['Bed in Soho', 'title']);
    assert.deepEqual(q({ title: 'Rooms in Richmond', context: 'Rooms in Richmond offers lovely rooms.', question: 'Hotels in Richmond, London?' }), ['Rooms in Richmond London', 'question']);
    assert.deepEqual(q({ title: 'Kew Greenhouse', context: 'A glasshouse café in Kew.', question: 'Brunch in Kew?' }), ['Kew Greenhouse', 'title'], 'a place in the name: not repeated');
    assert.deepEqual(q({ title: 'The Ivy Richmond', context: 'In Richmond, on the Green.', question: 'Best in Richmond, London?' }), ['The Ivy Richmond London', 'question']);
  });

  test('a kind of business right after its name, only when the title doesn\'t say it; `kind` when known', () => {
    assert.deepEqual(q({ title: 'Hollyhock', line: '**Hollyhock** café in Terrace Gardens.' }), ['Hollyhock café Terrace Gardens', 'place']);
    assert.deepEqual(q({ title: 'Hollyhock', context: 'Hollyhock is a small vegetarian café by the river.' }), ['Hollyhock café', 'title']);
    assert.deepEqual(q({ title: 'Hollyhock Café', context: 'Hollyhock Café is a café.' }), ['Hollyhock Café', 'title']);
    assert.deepEqual(q({ title: 'The Bolt Hole', context: 'The Bolt Hole offers more of a serviced apartment than a hotel.' }), ['The Bolt Hole', 'title'], '"than a hotel" is no kind');
    assert.deepEqual(q({ title: 'The Bolt Hole', kind: 'Hotel', question: 'In Richmond?' }), ['The Bolt Hole Hotel Richmond', 'question']);
    assert.deepEqual(q({ title: 'The Bolt Hole', context: 'The Bolt Hole hotel, TW9 1AA.' }), ['The Bolt Hole TW9 1AA', 'postcode'], 'a postcode is enough');
  });
});

describe('mapQuery: the intro and the question', () => {
  test('intro: a district in brackets or two-letter ("SE1"); one-letter outside brackets is none ("M25", "E1 grade"); a full postcode gives its district', () => {
    assert.deepEqual(q({ title: 'B', intro: 'Assuming you mean Richmond town centre (TW9), my picks:' }), ['B Richmond', 'intro']);
    assert.deepEqual(q({ title: 'B', intro: 'Assuming you mean the town centre (TW9), my picks:' }), ['B TW9', 'intro']);
    assert.deepEqual(q({ title: 'B', intro: 'All of these are in SE1:' }), ['B SE1', 'intro']);
    assert.deepEqual(q({ title: 'B', intro: 'Near the M25 and some E1 grade roads:' }), ['B', 'title']);
    assert.deepEqual(q({ title: 'B', intro: 'Around Whitechapel (E1):' }), ['B Whitechapel', 'intro']);
    assert.deepEqual(q({ title: 'B', intro: 'Mostly in (E1):' }), ['B E1', 'intro']);
    assert.deepEqual(q({ title: 'B', intro: 'Everything here is within a walk of TW9 1AA.' }), ['B TW9', 'intro']);
    assert.deepEqual(q({ title: 'B', intro: 'Cut CO2 with a walk.' }), ['B', 'title']);
    assert.deepEqual(q({ title: 'B', intro: 'Here are some places.' }), ['B', 'title']);
  });

  test('question: "in Richmond, London", "in Soho", "in the center of Sochi", "near Kew Gardens"; a full postcode; lower case typed by a person', () => {
    const qq = (question, title = 'B') => q({ title, question });
    assert.deepEqual(qq('Best breakfast in Richmond, London'), ['B Richmond London', 'question']);
    assert.deepEqual(qq('Which bakery in Soho has a good Basque cheesecake?'), ['B Soho', 'question']);
    assert.deepEqual(qq('What is hotels with best sea views in the center of Sochi?'), ['B Sochi', 'question']);
    assert.deepEqual(qq('Brunch near Kew Gardens?'), ['B Kew Gardens', 'question']);
    assert.deepEqual(qq('Cafés near TW9 1AA?'), ['B TW9 1AA', 'question']);
    assert.deepEqual(qq('Cafés in TW9?'), ['B TW9', 'question']);
    assert.deepEqual(qq('best brunch in richmond london'), ['B richmond london', 'question']);
    assert.deepEqual(qq('where to eat in soho with kids'), ['B soho', 'question']);
    assert.deepEqual(qq('best hotels in the center of sochi?'), ['B sochi', 'question']);
    assert.deepEqual(qq('best brunch in town'), ['B', 'title']);
    assert.deepEqual(qq('Where to buy a whole cheesecake for a birthday?'), ['B', 'title']);
    assert.deepEqual(qq('Best cafés in Le Marais, Paris?'), ['B Le Marais Paris', 'question'], 'not UK: as asked, nothing added');
    assert.deepEqual(qq('Where can I get the best cheesecake in London?', 'London Cheesecake Co'), ['London Cheesecake Co', 'title']);
  });
});

describe('mapQuery: spelling', () => {
  test('Markdown **, curly quotes, accents and apostrophes in the name or the text', () => {
    assert.deepEqual(q({ title: "Megan's Richmond", context: 'All-day brunch.', line: '2. **Megan’s Richmond** — 24 Hill Street, TW9 1TW.' }), ["Megan's Richmond TW9 1TW", 'line-postcode']);
    assert.deepEqual(q({ title: 'Megan’s', context: 'Megan\'s, Kew — brunch.' }), ['Megan’s Kew', 'place']);
    assert.deepEqual(q({ title: 'Café Tarte', line: '**Cafe Tarte** in Barnes.' }), ['Café Tarte Barnes', 'place'], 'accents ignored to find the name');
    assert.deepEqual(q({ title: 'CAFÉ TARTE', line: '**café tarte** in Barnes.' }), ['CAFÉ TARTE Barnes', 'place'], 'any case');
    assert.deepEqual(q({ title: 'Hollyhock Café', line: '**Hollyhock Café** in **Terrace Gardens** — relaxed.' }), ['Hollyhock Café Terrace Gardens', 'place'], 'a bold place after "in"');
    assert.deepEqual(q({ title: 'Cafe A', line: '**Cafe A** is near **Cafe B** in Kew.' }), ['Cafe A', 'title'], 'another bold name ends the line');
    assert.deepEqual(q({ title: 'Cafe A', line: '**Cafe A**\n**Address:** 24 Hill Street, TW9 1TW' }), ['Cafe A TW9 1TW', 'line-postcode'], 'a bold label doesn\'t');
    assert.deepEqual(q({ title: 'Gaudí', context: 'Gaudí, Barcelona — tapas.' }), ['Gaudí Barcelona', 'place']);
    assert.deepEqual(q({ title: 'Rock & Rose', context: 'Rock & Rose in Richmond.' }), ['Rock & Rose Richmond', 'place']);
    assert.deepEqual(q({ title: 'Antipodea Richmond', question: 'Brunch in richmond?' }), ['Antipodea Richmond', 'title'], 'any case: no word twice');
    assert.deepEqual(q({ title: 'B', context: 'In “Kew”.' }), ['B Kew', 'place']);
  });
});

describe('mentionLine and answerIntro', () => {
  test('the line naming the business (findMention), with its sub-lines (indented, or an unmarked "Address:" line) up to a blank line or the next item', () => {
    const raw = [
      'Intro line.',
      '',
      '1. **Cafe A** — great.',
      '   - Address: 24 Hill Street, TW9 1TW',
      '2. **Cafe B** — fine.',
      'Address: 1 Station Parade, TW9 3PS',
      '',
      '3. **Cafe C** — ok.',
    ].join('\n');
    assert.equal(mentionLine(raw, m('Cafe A', 'great.')), '1. **Cafe A** — great.\n   • Address: 24 Hill Street, TW9 1TW');
    assert.equal(mentionLine(raw, m('Cafe B', 'fine.')), '2. **Cafe B** — fine.\nAddress: 1 Station Parade, TW9 3PS');
    assert.equal(mentionLine(raw, m('Cafe C', 'ok.')), '3. **Cafe C** — ok.');
    assert.equal(mentionLine(raw, m('Nobody', 'nothing like it')), '');
    assert.equal(mentionLine('', m('Cafe A')), '');
    const r = { response_text: raw, question: { text: 'Cafés in Richmond?' } };
    assert.deepEqual(['Cafe A', 'Cafe B', 'Cafe C'].map((t) => mentionMap(m(t, ''), r).query), ['Cafe A TW9 1TW', 'Cafe B TW9 3PS', 'Cafe C Richmond']);
  });

  test('the intro: the lines before the first heading, list item or bold name (at most two)', () => {
    assert.equal(answerIntro(BREAKFAST), 'Assuming you mean Richmond town centre (TW9), my picks depend on what you want:');
    assert.equal(answerIntro('Line one.\nLine two.\nLine three.'), 'Line one.\nLine two.');
    assert.equal(answerIntro('# Picks\nIn Kew.'), '');
    assert.equal(answerIntro('**Cafe A** is great.'), '');
    assert.equal(answerIntro('- Cafe A'), '');
    assert.equal(answerIntro(null), '');
  });

  test('mentionMap: the answer\'s own question, else the one given', () => {
    const r = { response_text: '**Cafe A** — lovely.' };
    assert.equal(mentionMap(m('Cafe A', 'lovely.'), r, 'Best cafe in Barnes?').query, 'Cafe A Barnes');
    assert.equal(mentionMap(m('Cafe A', 'lovely.'), { ...r, question: { text: 'Best cafe in Kew?' } }, 'Best cafe in Barnes?').query, 'Cafe A Kew');
    assert.equal(mentionMap(m('Cafe A', 'lovely.'), null).query, 'Cafe A');
    assert.equal(mentionMap({}, r).query, '');
  });
});

describe('mapsUrl with a map query', () => {
  test('the title (cut at 200) then the extra words; a postcode string as before', () => {
    assert.equal(mapsUrl('Hollyhock Café', { extra: 'Terrace Gardens TW9' }), `${MAPS}Hollyhock%20Caf%C3%A9%20Terrace%20Gardens%20TW9`);
    assert.equal(mapsUrl('The Bolt Hole', { extra: '' }), `${MAPS}The%20Bolt%20Hole`);
    assert.equal(mapsUrl('The Bolt Hole', null), `${MAPS}The%20Bolt%20Hole`);
    assert.equal(mapsUrl('Megan’s', { extra: 'Kew' }), `${MAPS}Megan%E2%80%99s%20Kew`);
    assert.equal(mapsUrl('Q&A Café', { extra: 'Soho' }), `${MAPS}Q%26A%20Caf%C3%A9%20Soho`);
    assert.equal(mapsUrl('A'.repeat(250), { extra: 'Kew' }), `${MAPS}${'A'.repeat(200)}`, 'no room after a 200-character title');
    assert.equal(mapsUrl('', { extra: 'Kew' }), '');
    assert.equal(mapsUrl('Pret', 'TW9 3PS'), `${MAPS}Pret%20TW9%203PS`);
  });
});

describe('rivalRows: one map query per business', () => {
  // Points that didn't name the owner's WOLK: every mention is another business's.
  const pt = (id, d) => ({ id, created_at: `2026-10-${String(d).padStart(2, '0')}T09:00:00Z`, min_position: null, mentions_count: 0 });
  const ans = (id, d, lines, mentions, question = 'Best cafe in Richmond, London?') => ({ p: pt(id, d), llm: 1, r: { mentions, question: { text: question }, response_text: lines.join('\n') } });
  test('a postcode wins (the most frequent; a tie: the newest); else the most common basis, and in it the most frequent place (a tie: the newest)', () => {
    const rows = rivalRows([
      ans(1, 17, ['**Shop** in Kew.'], [m('Shop', 'in Kew.', 1, 9)]),
      ans(2, 18, ['**Shop** in Kew.'], [m('Shop', 'in Kew.', 1, 9)]),
      ans(3, 19, ['**Shop** — TW9 3PS.'], [m('Shop', 'lovely.', 1, 9)]),
      ans(4, 20, ['**Bar** in Kew.', '**Cafe** — nice.'], [m('Bar', 'in Kew.', 1, 8), m('Cafe', 'nice.', 2, 7)]),
      ans(5, 21, ['**Bar** — nice.', '**Cafe** in Barnes.'], [m('Bar', 'nice.', 1, 8), m('Cafe', 'in Barnes.', 2, 7)]),
      ans(6, 22, ['**Bar** — nice.', '**Cafe** in Kew.'], [m('Bar', 'nice.', 1, 8), m('Cafe', 'in Kew.', 2, 7)]),
    ], { title: 'WOLK' }, 'ignored: each answer has its own').rows;
    const map = (t) => { const r = rows.find((x) => x.title === t).map; return [r.query, r.basis]; };
    assert.deepEqual(map('Shop'), ['Shop TW9 3PS', 'line-postcode'], 'one postcode beats two places');
    assert.deepEqual(map('Bar'), ['Bar Richmond London', 'question'], 'two questions against one place');
    assert.deepEqual(map('Cafe'), ['Cafe Kew Richmond London', 'place'], 'two places against one question: Kew and Barnes once each, the newest');
    assert.equal(rows.find((x) => x.title === 'WOLK').map, null, 'never named: none');
  });
  test('the dialog\'s question stands in for an answer without one; the row\'s spelling comes first in the link', () => {
    const rows = rivalRows([
      { p: pt(1, 17), llm: 1, r: { mentions: [m('Gail’s', 'fine.', 1, 5)], response_text: '**Gail’s** — fine.' } },
      { p: pt(2, 18), llm: 1, r: { mentions: [m("Gail's", 'fine.', 1, 5)], response_text: "**Gail's** — fine." } },
      { p: pt(3, 19), llm: 1, r: { mentions: [m("Gail's", 'fine.', 1, 5)], response_text: "**Gail's** — fine." } },
    ], { title: 'WOLK' }, 'Which bakery in Soho has a good Basque cheesecake?').rows;
    // L-2g (55-52): Gail's is a chain, so the key is c:gails and the row takes the chain's display name; the spelling
    // the answers used stands under it (the two apostrophes count as one spelling).
    const row = rows.find((x) => x.key === 'c:gails');
    assert.equal(row.title, "GAIL's Bakery");
    assert.deepEqual(row.alsoWritten, ["Gail's"]);
    assert.equal(row.map.extra, 'Soho');
    assert.equal(mapsUrl(row.title, row.map), `${MAPS}GAIL's%20Bakery%20Soho`);
  });
});

// Final review of the map query (24 Oct 2026): two reviewers, v1 F1–F10 and v2 F1–F12.
describe('final review: the intro\'s district, places said elsewhere, the question with no "in"', () => {
  const R_INTRO = 'Assuming you mean Richmond town centre (TW9), my picks:';
  test('v1 F1: the intro\'s or question\'s district only when no place is named (Richmond is TW9 and TW10)', () => {
    assert.deepEqual(q({ title: 'Petersham Nurseries Café', intro: R_INTRO, question: BREAKFAST_Q }), ['Petersham Nurseries Café Richmond London', 'intro']);
    assert.deepEqual(q({ title: 'The Ivy Café', context: 'In Wimbledon Village.', intro: R_INTRO, question: BREAKFAST_Q }), ['The Ivy Café Wimbledon Village Richmond', 'place']);
    assert.deepEqual(q({ title: 'B', context: 'In Kew.', question: 'Cafés near TW9 1AA?' }), ['B Kew', 'place']);
    assert.deepEqual(q({ title: 'Soho Bakehouse', intro: 'All of these are in Soho (W1F):', question: 'Best bakery in Soho?' }), ['Soho Bakehouse W1F', 'intro'],
      'the place names add nothing to the title: the district is the only location left');
    assert.deepEqual(q({ title: 'B', line: '**B** — 24 Hill Street, TW9 1TW.', intro: 'Around Richmond (TW10):' }), ['B TW9 1TW', 'line-postcode'], 'its own line\'s postcode still wins');
  });

  test('v1 F2: the intro\'s ", <place>" after its place ("Richmond, North Yorkshire"); not a business after the comma', () => {
    const intro = 'Assuming you mean Richmond, North Yorkshire, here are some options:';
    assert.deepEqual(q({ title: 'The Station', intro, question: 'Best breakfast in Richmond?' }), ['The Station Richmond North Yorkshire', 'intro']);
    assert.deepEqual(q({ title: 'Rustique', context: 'On Finkle Street.', intro, question: 'Best breakfast in Richmond?' }), ['Rustique Finkle Street Richmond North Yorkshire', 'place']);
    assert.deepEqual(q({ title: 'B', intro: 'In Richmond, Antipodea is great.' }), ['B Richmond', 'intro']);
  });

  test('v1 F3: the question\'s "on <street>" and the capitalised words that end it; never a Title Case question', () => {
    const qq = (question, title = 'X') => q({ title, question });
    assert.deepEqual(qq('Best curry on Brick Lane?', 'Aladin'), ['Aladin Brick Lane', 'question']);
    assert.deepEqual(qq('Best brunch spots Shoreditch', 'Albion'), ['Albion Shoreditch', 'question']);
    assert.deepEqual(qq('Best Indian restaurant Birmingham', 'Opheem'), ['Opheem Birmingham', 'question']);
    assert.deepEqual(qq('Top hotels Edinburgh'), ['X Edinburgh', 'question']);
    assert.deepEqual(qq('Best curry on Sundays?'), ['X', 'title']);
    assert.deepEqual(qq('Best Fish and Chips'), ['X', 'title']);
    assert.deepEqual(qq('Best Brunch Spots Shoreditch'), ['X', 'title']);
    assert.deepEqual(qq('Which bakery has the best Basque Cheesecake?'), ['X', 'title']);
    assert.deepEqual(qq('best brunch spots shoreditch'), ['X', 'title'], 'lower case: only after in / near / around / at');
  });

  test('v1 F4: a street that opens the quote or follows the name after a dash or a colon', () => {
    assert.deepEqual(q({ title: "Asha's", context: "Asha's — Newhall Street.", question: 'Best Indian restaurant Birmingham' }), ["Asha's Newhall Street Birmingham", 'place']);
    assert.deepEqual(q({ title: 'Ezra & Gil', line: '**Ezra & Gil** — Hilton Street, big plates', question: 'Brunch in Manchester?' }), ['Ezra & Gil Hilton Street Manchester', 'place']);
    assert.deepEqual(q({ title: 'Dishoom Shoreditch', context: 'Dishoom Shoreditch — Boundary Street.' }), ['Dishoom Shoreditch Boundary Street', 'place']);
    assert.deepEqual(q({ title: 'Pushkin Cafe', context: 'Pushkin Cafe: Tverskoy Boulevard.' }), ['Pushkin Cafe Tverskoy Boulevard', 'place']);
    assert.deepEqual(q({ title: 'Cafe A', context: 'Hilton Street, big plates.' }), ['Cafe A Hilton Street', 'place']);
    assert.deepEqual(q({ title: 'Cafe A', context: 'Church Street is home to it.' }), ['Cafe A', 'title'], 'only up to punctuation');
    assert.deepEqual(q({ title: 'Cafe A', context: 'Brunch on Hill Street, Richmond.' }), ['Cafe A Hill Street', 'place'], 'no "Brunch on Hill Street"');
    assert.deepEqual(q({ title: 'Cafe A', context: 'Cafe A — Great Portland Street.' }), ['Cafe A', 'title'], '"Great" is no place word');
  });

  test('v1 F5: a place the AI denies is not the business\'s, and the question\'s place it denies is not added', () => {
    assert.deepEqual(q({ title: 'Cafe A', context: 'Not in Richmond itself but in Twickenham.', question: BREAKFAST_Q }), ['Cafe A Twickenham', 'place']);
    assert.deepEqual(q({ title: 'Cafe A', context: 'Rather than in Soho, it sits in Fitzrovia.', question: 'Best cafe in Soho, London?' }), ['Cafe A Fitzrovia', 'place']);
    assert.deepEqual(q({ title: 'Dishoom Shoreditch', context: 'not on Brick Lane but close, on Boundary Street', question: 'Best curry on Brick Lane?' }), ['Dishoom Shoreditch Boundary Street', 'place']);
    assert.deepEqual(q({ title: 'Bar Pepito', line: "**Bar Pepito** — in King's Cross — not Soho", question: 'Best sherry bar in Soho?' }), ["Bar Pepito King's Cross", 'place']);
    assert.deepEqual(q({ title: 'Cafe A', context: 'Unlike Richmond Park cafés, it is quiet.', question: BREAKFAST_Q }), ['Cafe A', 'title']);
  });

  test('v1 F6, v2 F5: media, seasons, times of day, styles, "Zone", discourse words, acronyms and chains are no place', () => {
    for (const c of ['Featured in the Evening Standard.', 'Praised in the Times.', 'As seen in Vogue.', 'Mentioned in Eater London.', 'Listed in Eater London.',
      'In Condé Nast Traveller.', 'Set in Georgian splendour.', 'In Art Deco style.', 'In Zone 1.', 'Open in Summer.', 'Great in Spring.', 'In Summer, the terrace.',
      'In Addition, cakes.', 'Prices in GBP.', 'Reopened in COVID times.', 'Near Pret A Manger.', 'Just near Starbucks.']) {
      assert.deepEqual(q({ title: 'Cafe A', context: c, question: BREAKFAST_Q }), ['Cafe A Richmond London', 'question'], c);
    }
    const qq = (question) => q({ title: 'B', question });
    assert.deepEqual(qq('where to eat in summer in soho'), ['B soho', 'question'], 'a later place is still read');
    assert.deepEqual(qq('best coffee in the morning'), ['B', 'title']);
    assert.deepEqual(qq('cafes open in the evening'), ['B', 'title']);
    assert.deepEqual(qq('brunch in winter'), ['B', 'title']);
    assert.deepEqual(qq('Best rooftop bars in Summer?'), ['B', 'title']);
    assert.deepEqual(q({ title: 'B', intro: 'Prices in GBP across EC2:' }), ['B EC2', 'intro']);
  });

  test('v1 F7, v2 F8: what is left of a place must name one ("Park", "Green", "the Mews" alone are none); st = saint', () => {
    assert.deepEqual(q({ title: 'Cafe Alpha', context: 'Cafe Alpha is on the Green.', question: BREAKFAST_Q }), ['Cafe Alpha Richmond London', 'question']);
    assert.deepEqual(q({ title: 'Cafe A', context: 'Hidden in the Mews.', question: BREAKFAST_Q }), ['Cafe A Richmond London', 'question']);
    assert.deepEqual(q({ title: 'Kew Greenhouse', context: 'Near Kew Green.' }), ['Kew Greenhouse', 'title']);
    assert.deepEqual(q({ title: 'Saint Pancras Café', context: 'In St Pancras.' }), ['Saint Pancras Café', 'title']);
    assert.deepEqual(q({ title: 'Cafe A', context: 'On the Strand.' }), ['Cafe A Strand', 'place']);
    assert.deepEqual(q({ title: 'Cafe A', context: 'On Park Row.' }), ['Cafe A Park Row', 'place'], 'a whole street name stays');
  });

  test('v1 F9: a Russian question gives its place (never anything UK)', () => {
    assert.deepEqual(q({ title: 'Кофемания', question: 'Лучшие кафе в Москве?' }), ['Кофемания Москве', 'question']);
    assert.deepEqual(q({ title: 'Pushkin Cafe', question: 'Где лучше остановиться в Сочи?' }), ['Pushkin Cafe Сочи', 'question']);
    assert.deepEqual(q({ title: 'X', question: 'Кафе на Арбате?' }), ['X Арбате', 'question']);
    assert.deepEqual(q({ title: 'X', question: 'кафе на завтрак' }), ['X', 'title']);
  });
});

describe('final review: other businesses of the answer, abbreviations, spelling', () => {
  const ans = (text, titles, question) => ({ response_text: text, question: question ? { text: question } : undefined, mentions: titles.map((t, i) => m(t, '', i + 1)) });
  test('v2 F1: a postcode (or a place) after another business\'s name is not this one\'s', () => {
    const quote = 'Try Cafe A, Kew, or Cafe B in Barnes (SW13 9AA).';
    const r = ans(quote, ['Cafe A', 'Cafe B']);
    assert.equal(mentionMap(m('Cafe A', quote), r).query, 'Cafe A');
    assert.equal(mentionMap(m('Cafe B', quote, 2), r).query, 'Cafe B SW13 9AA');
    const r2 = ans('Try Cafe A or Cafe B in Barnes (SW13 9AA).', ['Cafe A', 'Cafe B']);
    assert.equal(mentionMap(m('Cafe A', 'Try Cafe A or Cafe B in Barnes (SW13 9AA).'), r2).query, 'Cafe A');
    assert.equal(mentionMap(m('Cafe A', '(SW13 9AA) is Cafe B; Cafe A is next door.'), ans('x', ['Cafe A', 'Cafe B'])).query, 'Cafe A', 'the postcode before the name, another name between');
    assert.deepEqual(q({ title: 'Cafe A', context: 'Cafe A (TW9 3PS), unlike Cafe B.', others: ['Cafe B'] }), ['Cafe A TW9 3PS', 'postcode']);
    assert.deepEqual(q({ title: 'Cafe A', context: 'Lovely (TW9 3PS).', others: ['Cafe B'] }), ['Cafe A TW9 3PS', 'postcode'], 'a quote naming nobody is its own');
    assert.deepEqual(q({ title: "Gail's Kew", context: "Gail's Kew, TW9 3PS.", others: ["Gail's"] }), ["Gail's Kew TW9 3PS", 'postcode'], 'a shorter rival inside its own name');
  });

  test('v2 F2: a sub-line is indented or an address label, and never one that names another business', () => {
    const r = ans('**Cafe A** — great.\nCafe B, Kew — TW9 3PS', ['Cafe A', 'Cafe B']);
    assert.equal(mentionMap(m('Cafe A', 'great.'), r).query, 'Cafe A');
    const raw = '**Cafe A** — great.\nAlso try the shop next door.\nCafe B: 1 Station Parade, TW9 3PS';
    assert.equal(mentionLine(raw, m('Cafe A', 'great.'), ['Cafe B']), '**Cafe A** — great.');
    assert.equal(mentionMap(m('Cafe A', 'great.'), ans(raw, ['Cafe A', 'Cafe B'])).query, 'Cafe A');
    assert.equal(mentionLine('**Cafe A** — great.\n**Location:** 24 Hill Street, TW9 1TW', m('Cafe A', 'great.')), '**Cafe A** — great.\n**Location:** 24 Hill Street, TW9 1TW');
    assert.equal(mentionLine('1. **Cafe A** — great.\n   - Next door: Cafe B', m('Cafe A', 'great.'), ['Cafe B']), '1. **Cafe A** — great.');
    assert.deepEqual(q({ title: 'Cafe A', line: '**Cafe A** is near Cafe B, TW9 3PS.', others: ['Cafe B'] }), ['Cafe A', 'title'], 'the line ends at a plain-text name');
  });

  test('v2 F3: "St." with a dot is read on; "St" alone is no place', () => {
    assert.deepEqual(q({ title: 'Cafe A', context: "Located in St. John's Wood.", question: 'Best cafe in London?' }), ["Cafe A St John's Wood London", 'place']);
    assert.deepEqual(q({ title: 'Cafe A', context: 'A bakery in St. Albans city centre.' }), ['Cafe A St Albans', 'place']);
    assert.deepEqual(q({ title: 'Cafe A', line: '**Cafe A** — on St. Ives Road' }), ['Cafe A St Ives Road', 'place']);
    assert.deepEqual(q({ title: 'B', question: 'Hotels in St. Ives?' }), ['B St Ives', 'question']);
    assert.deepEqual(q({ title: 'B', context: 'In St. and more.' }), ['B', 'title']);
  });

  test('v2 F6: a hyphenated place already in the title is not repeated', () => {
    assert.deepEqual(q({ title: 'Stoke-on-Trent Bakes', question: 'Best bakery in Stoke-on-Trent?' }), ['Stoke-on-Trent Bakes', 'title']);
    assert.deepEqual(q({ title: 'Henley-on-Thames Tea', context: 'In Henley-on-Thames.' }), ['Henley-on-Thames Tea', 'title']);
    assert.deepEqual(q({ title: 'Stoke Bakes', question: 'Best bakery in Stoke-on-Trent?' }), ['Stoke Bakes Stoke-on-Trent', 'question']);
  });

  test('v2 F9: never a malformed URL (an emoji cut in two, a lone surrogate)', () => {
    assert.doesNotThrow(() => mapsUrl(`${'A'.repeat(199)}😀`, { extra: '' }));
    assert.equal(mapsUrl(`${'A'.repeat(199)}😀`, { extra: '' }), `${MAPS}${'A'.repeat(199)}%F0%9F%98%80`);
    assert.equal(mapsUrl('Cafe \ud800', {}), `${MAPS}Cafe%20%EF%BF%BD`);
    assert.equal(mapsUrl('Cafe \udc00 B', 'TW9 3PS'), `${MAPS}Cafe%20%EF%BF%BD%20B%20TW9%203PS`);
    assert.doesNotThrow(() => mapsUrl('Cafe', { extra: 'Kew \ud800' }));
    const r = mapQuery({ title: `${'A'.repeat(199)}😀`, context: 'In Kew.' });
    assert.doesNotThrow(() => encodeURIComponent(r.query));
  });

  test('v2 F10: a code alone outside brackets is a district only where a place is meant', () => {
    assert.deepEqual(q({ title: 'B', intro: 'Rated IP68 and HD1 ready:' }), ['B', 'title']);
    assert.deepEqual(q({ title: 'B', intro: 'Borough, SE1 is the place:' }), ['B SE1', 'intro']);
    assert.deepEqual(q({ title: 'B', question: 'Cafés in TW9?' }), ['B TW9', 'question']);
  });

  test('v2 F11: the business\'s own list item, by its position, before a line that only compares it', () => {
    const cmp = 'Unlike **The Bolt Hole** in Barnes, these are central:\n\n1. **The Bolt Hole** — serviced flats in Kew.';
    assert.equal(mentionMap(m('The Bolt Hole', ''), { response_text: cmp }).query, 'The Bolt Hole Kew');
    const two = "1. **Gail's** in Soho\n2. **Pret** — fine\n3. **Gail's** in Kew";
    assert.equal(mentionMap(m("Gail's", '', 3), { response_text: two }).query, "Gail's Kew");
    assert.equal(mentionMap(m("Gail's", '', 1), { response_text: two }).query, "Gail's Soho");
  });

  test('v2 F12: "at <business>" and "on <words>" are no place; nothing generic is left after the title\'s words', () => {
    assert.deepEqual(q({ title: 'Cafe A', context: 'Better than lunch at Dishoom.' }), ['Cafe A', 'title']);
    assert.deepEqual(q({ title: 'Cafe A', context: 'Big on Brunch Club vibes.' }), ['Cafe A', 'title']);
    assert.deepEqual(q({ title: 'Kew Café', context: 'In Kew Village.', question: BREAKFAST_Q }), ['Kew Café Richmond London', 'question']);
    assert.deepEqual(q({ title: 'Richmond Bakery', context: 'Near Richmond Town Centre.' }), ['Richmond Bakery', 'title']);
  });
});

describe('final review: "Who else gets named"', () => {
  const pt = (id, d) => ({ id, created_at: `2026-10-${String(d).padStart(2, '0')}T09:00:00Z`, min_position: null, mentions_count: 0 });
  const ans = (id, d, lines, mentions, question = 'Best Basque cheesecake?') => ({ p: pt(id, d), llm: 1, r: { mentions, question: { text: question }, response_text: lines.join('\n') } });
  test('v2 F4: any place beats none, even when most answers give none', () => {
    const rows = rivalRows([
      ans(1, 17, ['**Shop** — good.'], [m('Shop', 'good.', 1, 9)]),
      ans(2, 18, ['**Shop** — good.'], [m('Shop', 'good.', 1, 9)]),
      ans(3, 19, ['**Shop** in Kew.'], [m('Shop', 'in Kew.', 1, 9)]),
    ], { title: 'WOLK' }).rows;
    assert.deepEqual(rows.find((x) => x.title === 'Shop').map, { query: 'Shop Kew', basis: 'place', extra: 'Kew' });
    const none = rivalRows([ans(1, 17, ['**Shop** — good.'], [m('Shop', 'good.', 1, 9)])], { title: 'WOLK' }).rows;
    assert.deepEqual(none.find((x) => x.title === 'Shop').map, { query: 'Shop', basis: 'title', extra: '' });
  });

  test('v2 F7: the row\'s spelling of the title never repeats a word of the place in the link', () => {
    const Q = 'Best brunch in Soho?';
    const rows = rivalRows([
      ans(1, 17, ['**Antipodea** in Richmond.'], [m('Antipodea', 'in Richmond.', 1, 9)], Q),
      ans(2, 18, ['**Antipodea** in Richmond.'], [m('Antipodea', 'in Richmond.', 1, 9)], Q),
      ans(3, 19, ['**Antipodea Richmond** — ok.'], [m('Antipodea Richmond', 'ok.', 1, 9)], Q),
      ans(4, 20, ['**Antipodea Richmond** — ok.'], [m('Antipodea Richmond', 'ok.', 1, 9)], Q),
      ans(5, 21, ['**Antipodea Richmond** in Kew.'], [m('Antipodea Richmond', 'in Kew.', 1, 9)], Q),
    ], { title: 'WOLK' }).rows;
    // L-2i (55-54): the key is the core without the area (n:antipodea); the most common spelling per answer names the row.
    const row = rows.find((x) => x.key === 'n:antipodea');
    assert.equal(row.title, 'Antipodea Richmond');
    assert.deepEqual(row.alsoWritten, ['Antipodea']);
    assert.equal(mapsUrl(row.title, row.map), `${MAPS}Antipodea%20Richmond%20Soho`);
    assert.equal(mapsUrl('Hollyhock Café', { extra: 'café Terrace Gardens' }), `${MAPS}Hollyhock%20Caf%C3%A9%20Terrace%20Gardens`);
  });
});
