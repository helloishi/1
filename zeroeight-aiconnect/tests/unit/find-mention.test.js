// ТЗ v3 В.2: where the AI named a business in its full answer. findMention(lines, mention) is pure (texts.js): it
// takes the lines of the answer as shown (a string, or { text, strong }) and a mention from GET
// /analytics_data/<id>.json, and returns the [first, last] lines to highlight, or null.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const FRONT = process.env.FRONT_DIR
  ? pathToFileURL(path.resolve(process.env.FRONT_DIR) + path.sep)
  : new URL('../../ai-connect/', import.meta.url);
const { findMention, normMention } = await import(new URL('texts.js', FRONT).href);

// The lines of an answer as answerText() shows them: "**x**" is bold (strong), "- " is "• ", headings lose "#".
const shown = (raw) => raw.split('\n').map((line) => {
  const clean = line.replace(/^\s{0,3}#{1,6}\s+/, '').replace(/^(\s*)[-*+]\s+/, '$1• ');
  return { text: clean.replaceAll('**', ''), strong: [...clean.matchAll(/\*\*(.+?)\*\*/g)].map((m) => m[1]) };
});
const m = (context, title) => ({ id: 1, position: 1, context, recognized: { id: 1, category_id: 1, title } });

// The contract 1.2.0 sample (analytics#show), verbatim.
const SAMPLE = "As of my last update, Sochi offers several hotels with excellent sea views, especially given its location along the Black Sea coast. Here are a few options known for their prime locations and views:\n\n1. **Pullman Sochi Centre**: This hotel is centrally located and offers stunning views of the Black Sea, especially from the upper floors. It's known for its modern amenities and proximity to local attractions.\n\n2. **Hyatt Regency Sochi**: Situated near the beach, this hotel provides panoramic views of the sea from many of its rooms and its rooftop terrace. It combines luxury with convenience, being close to Sochi’s cultural and entertainment areas.\n\n3. **Swissôtel Resort Sochi Kamelia**: Set slightly outside the immediate city center, this resort boasts a picturesque garden leading down to the beach, offering ocean views and lush surroundings.\n\n4. **Mercure Sochi Centre**: This hotel is right by the seafront, with many rooms offering balconies overlooking the Black Sea. It’s part of a dual complex with the Pullman, providing shared amenities.\n\n5. **Radisson Blu Resort & Congress Centre Sochi**: While a bit further from the very center, it’s highly regarded for its views and facilities. The hotel offers balconies with sea views and has a luxurious spa and pool area.\n\nWhen choosing a hotel, it's always a good idea to check recent reviews and perhaps contact the hotel directly to confirm that you’ll get a room with a sea view, as that can sometimes be subject to availability.";

describe('normMention', () => {
  test('marks, quotes, dashes, ellipsis, NBSP, spaces, case', () => {
    assert.equal(normMention('  1. **Gail’s  Bakery** — “cakes”…  '), 'gail\'s bakery - "cakes"...');
    assert.equal(normMention('## __Paul__'), 'paul');
    assert.equal(normMention('• - Hotel'), 'hotel');
    assert.equal(normMention('«Ritz» ‘x’ – y − z'), '"ritz" \'x\' - y - z');
    assert.equal(normMention(null), '');
  });
});

describe('findMention (acceptance 8)', () => {
  test('the contract sample: each context finds its own numbered line', () => {
    const lines = shown(SAMPLE);
    const contexts = [
      ['This hotel is centrally located and offers stunning views of the Black Sea, especially from the upper floors.', 'Pullman Sochi Centre', 2],
      ['Situated near the beach, this hotel provides panoramic views of the sea from many of its rooms and its rooftop terrace.', 'Hyatt Regency Sochi', 4],
      ['Set slightly outside the immediate city center, this resort boasts a picturesque garden leading down to the beach, offering ocean views and lush surroundings.', 'Swissôtel Resort Sochi Kamelia', 6],
      ['This hotel is right by the seafront, with many rooms offering balconies overlooking the Black Sea.', 'Mercure Sochi Centre', 8],
      ['While a bit further from the very center, it’s highly regarded for its views and facilities.', 'Radisson Blu Resort & Congress Centre Sochi', 10],
    ];
    for (const [context, title, line] of contexts) {
      assert.deepEqual(findMention(lines, m(context, title)), [line, line], title);
      assert.deepEqual(lines[line].strong, [title], `${title}: the hit line is the one that bolds it`);
    }
  });

  test('a context with ’ for \' and double spaces still matches', () => {
    const lines = shown("Intro.\n\n1. **Gail's Bakery**: It's a chain that  sometimes stocks cheesecake.\n\n2. **Paul**: French.");
    assert.deepEqual(findMention(lines, m('It’s a chain that sometimes  stocks cheesecake.', "Gail's Bakery")), [2, 2]);
  });

  test('a context with ** inside', () => {
    const lines = shown('Intro.\n\n1. **Gail\'s Bakery**: a chain.\n\n2. **Paul**: This French bakery has a rotating patisserie.');
    assert.deepEqual(findMention(lines, m('**Paul**: This French bakery has a rotating patisserie.', 'Paul')), [4, 4]);
  });

  test('a context over several lines gives the range of lines it touches', () => {
    const lines = shown('Top picks:\nThe Ned is grand.\nIt has a rooftop pool.\nEnd.');
    assert.deepEqual(findMention(lines, m('The Ned is grand. It has a rooftop pool.', 'The Ned')), [1, 2]);
  });

  test('a context rewritten after 80 characters matches by its start, cut at a word', () => {
    const lines = shown('Intro.\n\n1. **The Hoxton Shoreditch**: A relaxed, design-led hotel in the heart of Shoreditch with a buzzy lobby, good-value rooms and a free breakfast bag.');
    const context = 'A relaxed, design-led hotel in the heart of Shoreditch with a buzzy lobby, good-value suites and a rooftop';
    assert.ok(normMention(context).length > 80);
    assert.deepEqual(findMention(lines, m(context, 'Somewhere else')), [2, 2]);
    // A short context that doesn't match is not cut: the title decides.
    assert.deepEqual(findMention(lines, m('Not in the text at all.', 'The Hoxton Shoreditch')), [2, 2]);
  });

  test('only the title: the first bold one wins, else the first as a whole word', () => {
    const lines = shown('The Pullman next door is busy.\n\nMercure shares a lobby with the Pullman.\n\n1. **Pullman Sochi Centre**: central.');
    assert.deepEqual(findMention(lines, m('', 'Pullman')), [4, 4], 'inside the first bold name, not the plain first "Pullman"');
    assert.deepEqual(findMention(lines, m(null, 'Pullman Sochi Centre')), [4, 4]);
    const noBold = shown('The Pullman next door is busy.\n\nMercure shares a lobby with the Pullman.');
    assert.deepEqual(findMention(noBold, m('', 'Pullman')), [0, 0], 'never bold: the first one');
    const plain = shown('We like Paulette.\nPaul is good.\nPaul again.');
    assert.deepEqual(findMention(plain, m('', 'Paul')), [1, 1], 'not inside "Paulette"; the first whole word');
    assert.deepEqual(findMention(plain, { recognized: { title: 'PAUL' } }), [1, 1], 'case-insensitive, no context key at all');
  });

  // Review F3 (22 Oct 2026): a confident highlight on the wrong business is worse than the "not found" note.
  test('the title alone: a bold piece that is exactly the title beats a longer bold name that contains it', () => {
    const lines = shown('1. **Paul Rhodes Bakery**: great cakes.\n2. **Paul**: French bakery.');
    assert.deepEqual(findMention(lines, m('A French chain.', 'Paul')), [1, 1], 'not "Paul Rhodes Bakery"');
    assert.deepEqual(findMention(lines, m('', 'Paul Rhodes Bakery')), [0, 0]);
  });

  test('a context said of several businesses: the place on the line that names this one wins', () => {
    const lines = shown("• **Gail's**: Great cheesecake.\n• **Paul**: Great cheesecake.");
    assert.deepEqual(findMention(lines, m('Great cheesecake.', 'Paul')), [1, 1], "Paul's line, not Gail's");
    assert.deepEqual(findMention(lines, m('Great cheesecake.', "Gail's")), [0, 0]);
    // Under a heading: the same words after each name, the nearest after this business's name.
    const headed = shown("### Gail's\nA fine cheesecake, rich and dense.\n### Paul\nA fine cheesecake, rich and dense.");
    assert.deepEqual(findMention(headed, m('A fine cheesecake, rich and dense.', 'Paul')), [3, 3]);
  });

  test('a short context that is also in the intro: the line with the name, not the intro', () => {
    const lines = shown('Richmond has cafes with cheesecake.\n**Paul**: cheesecake.');
    assert.deepEqual(findMention(lines, m('cheesecake', 'Paul')), [1, 1]);
    // Short and only in the intro: the title decides; with no title in the text, the short context is the last resort.
    assert.deepEqual(findMention(shown('Cafes with cheesecake.\nPaul is one.'), m('cheesecake', 'Paul')), [1, 1]);
    assert.deepEqual(findMention(shown('Cafes with cheesecake.\nOthers.'), m('cheesecake', 'Paul')), [0, 0]);
  });

  test('nothing found, or neither context nor title → null', () => {
    const lines = shown(SAMPLE);
    assert.equal(findMention(lines, m('A sentence the AI never wrote.', 'The Savoy')), null);
    assert.equal(findMention(lines, m('', '')), null);
    assert.equal(findMention(lines, {}), null);
    assert.equal(findMention(lines, null), null);
    assert.equal(findMention([], m('This hotel is centrally located', 'Pullman Sochi Centre')), null);
    assert.equal(findMention(['Paulette only.'], m('', 'Paul')), null, 'no whole word');
  });

  test('plain strings work as lines; empty lines are skipped but keep their index', () => {
    assert.deepEqual(findMention(['a', '', '', 'The Ned is here.'], m('the ned is here', 'x')), [3, 3]);
  });
});
