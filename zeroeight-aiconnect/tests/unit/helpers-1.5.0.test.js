// Contract 1.5.0 groundwork (package P3-lite): the pure helpers in texts.js that no screen uses yet. The Markdown tree
// of AI texts (mdBlocks, mdInline, mdPlain: data only, how it is drawn is owner question 78), the shape checks of GET
// /responses, the chat replies and GET /summaries (responseRows, replyOf, summaryById), the parent → children map of a
// conversation (chainChildren: no order, no flattening) and the paths of the new POSTs. The samples are read verbatim
// from the contract text by line number ("c:740" is line 740 of contract 2.0.0), so a change of the text fails here first.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

// FRONT_DIR points the checks at another copy (a mutant or a deployed build), as in static.test.js.
const FRONT = process.env.FRONT_DIR
  ? pathToFileURL(path.resolve(process.env.FRONT_DIR) + path.sep)
  : new URL('../../ai-connect/', import.meta.url);
const {
  mdBlocks, mdInline, mdPlain, responseRows, replyOf, summaryById, chainChildren, continueChatPath, whyBecausePath, summariesPath,
} = await import(new URL('texts.js', FRONT).href);

// The contract text, always the repository's copy (a FRONT_DIR build need not carry it). c(n) is line n; lines(a, b)
// is lines a to b; textOn(n) is the response_text on line n (1.5.1: in a responses row question_id, llm_id and
// category follow it, so its line ends with a comma; 1.6.0: in the summary's nested response too).
const C = fs.readFileSync(new URL('../../ai-connect/ai-connect-api-v2-contract-2.0.0-202612111640.txt', import.meta.url), 'utf8').split('\n');
const c = (n) => C[n - 1];
const lines = (a, b) => C.slice(a - 1, b).join('\n');
const textOn = (n) => JSON.parse(`{${c(n).replace(/,$/, '')}}`).response_text;
const responsesSample = () => JSON.parse(lines(723, 779));
const summariesSample = () => JSON.parse(lines(1037, 1058));

// Every block of a tree, depth first (the blocks of list items too); every run of it; the text of runs.
const allBlocks = (blocks) => blocks.flatMap((b) => [b, ...(b.type === 'list' ? b.items.flatMap((it) => allBlocks(it.blocks)) : [])]);
const runsOf = (b) => (b.type === 'heading' ? b.runs : b.type === 'paragraph' ? b.lines.flatMap((l) => l.runs)
  : b.type === 'table' ? [b.head, ...b.rows].flat(2) : []);
const allRuns = (blocks) => allBlocks(blocks).flatMap(runsOf);
const textOf = (runs) => runs.map((r) => r.text).join('');
const ofType = (blocks, type) => allBlocks(blocks).filter((b) => b.type === type);
const para = (...texts) => ({ type: 'paragraph', lines: texts.map((t) => ({ runs: t === '' ? [] : [{ text: t }], hard: false })) });

// mulberry32 (as tests/fuzz/lib.js), kept here so this file depends on nothing but texts.js and the contract text.
const prng = (seed) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

describe('the samples are where the tests read them (contract 1.6.0)', () => {
  test('c:720 and c:1036 are the sample URLs; c:740, c:751 and c:1049 are response_text lines of those JSON blocks', () => {
    assert.equal(c(720), '/api/v2/responses?question_id=5 (стандарт)');
    assert.equal(c(1036), '/api/v2/summaries?question_id=5');
    const rows = responsesSample();
    assert.equal(textOn(740), rows.find((r) => r.id === 90).response_text);
    assert.equal(textOn(751), rows.find((r) => r.id === 89).response_text);
    assert.equal(textOn(1049), summariesSample()[0].response.response_text);
  });
});

describe('mdBlocks on the summary c:1049', () => {
  const blocks = mdBlocks(textOn(1049));

  test('headings by level: 1 × #, 3 × ##, 15 × ###; all at the top level', () => {
    const count = {};
    for (const h of ofType(blocks, 'heading')) count[h.level] = (count[h.level] || 0) + 1;
    assert.deepEqual(count, { 1: 1, 2: 3, 3: 15 });
    assert.equal(blocks.filter((b) => b.type === 'heading').length, 19);
    assert.equal(textOf(blocks[1].runs), '1. Кто попадает в ответы', 'a heading that starts with "1." is no list');
  });

  test('one table: 4 columns, 5 body rows of 4 cells, no alignment; bold names in the first column', () => {
    const tables = ofType(blocks, 'table');
    assert.equal(tables.length, 1);
    const [t] = tables;
    assert.deepEqual(t.head.map(textOf), ['Отель', 'Упоминаний (из 3)', 'Позиции', 'Как подаётся']);
    assert.deepEqual(t.align, [null, null, null, null]);
    assert.equal(t.rows.length, 5);
    assert.ok(t.rows.every((r) => r.length === 4));
    assert.deepEqual(t.rows[0][0], [{ text: 'Hyatt Regency Sochi', strong: true }]);
    assert.deepEqual(t.rows[0].slice(1).map(textOf), ['3', '1, 4, 1', '«Самый сбалансированный», центр, порт, руфтоп']);
    assert.deepEqual(t.rows[4][0], [{ text: 'Rodina, Radisson Collection Paradise, Marins Park, Sea Galaxy, Radisson Blu' }]);
  });

  test('one rule, right before the closing "**Коротко:**" paragraph', () => {
    assert.equal(ofType(blocks, 'rule').length, 1);
    const at = blocks.findIndex((b) => b.type === 'rule');
    assert.equal(at, blocks.length - 2);
    assert.deepEqual(blocks.at(-1).lines[0].runs[0], { text: 'Коротко:', strong: true });
  });

  test('three code spans: Hotel, amenityFeature, FAQPage', () => {
    assert.deepEqual(allRuns(blocks).filter((r) => r.code).map((r) => r.text), ['Hotel', 'amenityFeature', 'FAQPage']);
  });

  test('"5* и 4*" stays literal: no italics, no bold in that line', () => {
    const line = ofType(blocks, 'paragraph').flatMap((p) => p.lines).find((l) => textOf(l.runs).includes('5* и 4*'));
    assert.ok(line);
    assert.deepEqual(line.runs, [{ text: 'Модели раскладывают отели по категориям: «премиум», «самый центр у порта», «классика», «цена/вид», 5* и 4*. Отель с размытым позиционированием не попадает ни в одну категорию.' }]);
  });

  test('the lists: "### А" has items 1-4; nothing of the markup is left in mdPlain', () => {
    const a = blocks.findIndex((b) => b.type === 'heading' && textOf(b.runs) === 'А. Закрепить вид на море фактами');
    assert.deepEqual(blocks[a + 1].items.map((it) => it.number), [1, 2, 3, 4]);
    const plain = mdPlain(textOn(1049));
    for (const mark of ['**', '`', '|', '---']) assert.ok(!plain.includes(mark), mark);
    // No heading marks, bullets or item numbers: the lines that start with "1. " are the ## headings' own text.
    assert.deepEqual(plain.split('\n').filter((l) => /^\s*(#|- |\d+\. )/.test(l)), ['1. Кто попадает в ответы', '2. Закономерности', '3. Советы владельцу']);
    assert.ok(plain.includes('Отель\tУпоминаний (из 3)\tПозиции\tКак подаётся'));
  });
});

describe('mdBlocks on the answer c:740 (answer 90)', () => {
  const src = textOn(740);
  const blocks = mdBlocks(src);

  test('a 3-column table with 5 body rows; bold kept in the cells', () => {
    const [t, ...more] = ofType(blocks, 'table');
    assert.equal(more.length, 0);
    assert.deepEqual(t.head.map(textOf), ['Отель', 'Почему стоит рассмотреть', 'Нюанс']);
    assert.equal(t.rows.length, 5);
    assert.ok(t.rows.every((r) => r.length === 3));
    assert.deepEqual(t.rows.map((r) => r[0]), [
      'Hyatt Regency Sochi 5', 'Swissôtel Resort Sochi Kamelia 5', 'Pullman Sochi Centre 5', 'Sea Galaxy Hotel Congress & SPA 4',
      'Grand Hotel Zhemchuzhina 4',
    ].map((name) => [{ text: name, strong: true }, { text: '*' }]), '"**… 5***" is bold and a literal "*"');
    assert.deepEqual(t.rows[0][2], [
      { text: 'Бронировать строго категорию ' }, { text: 'Sea View / Panoramic Sea View', strong: true }, { text: ', высокий этаж.' },
    ]);
  });

  test('hard breaks: the 4 lines that end in two spaces carry hard, without the spaces', () => {
    assert.equal(src.split('\n').filter((l) => / {2}$/.test(l)).length, 4);
    const hard = ofType(blocks, 'paragraph').flatMap((p) => p.lines).filter((l) => l.hard);
    assert.deepEqual(hard.map((l) => textOf(l.runs)), [
      'Советы при бронировании:',
      'берите категорию Sea View / Panoramic Sea View, а не просто «вид на город»;',
      'просите высокий этаж и номер без крыши/вытяжек перед окнами;',
      'уточняйте, входит ли доступ в спа/бассейн в тариф — часто он платный или по записи;',
    ]);
  });

  test('the lists right under a paragraph line: items 1-3, then 4 bullets', () => {
    const lists = blocks.filter((b) => b.type === 'list');
    assert.deepEqual(lists.map((l) => [l.ordered, l.items.map((it) => it.number)]), [[true, [1, 2, 3]], [false, [null, null, null, null]]]);
    assert.deepEqual(blocks.map((b) => b.type), ['paragraph', 'table', 'paragraph', 'list', 'paragraph', 'list']);
    assert.deepEqual(lists[0].items[0].blocks[0].lines[0].runs, [{ text: 'Hyatt Regency Sochi', strong: true }, { text: ' — самый сбалансированный вариант.' }]);
  });

  test('mdPlain: a table row a line, its cells parted by a tab', () => {
    const plain = mdPlain(src).split('\n');
    assert.ok(plain.includes('Отель\tПочему стоит рассмотреть\tНюанс'));
    assert.ok(plain.some((l) => l.startsWith('Hyatt Regency Sochi 5*\tОдин из лучших вариантов в центре:')));
  });
});

describe('mdBlocks on the answer c:751 (answer 89)', () => {
  const blocks = mdBlocks(textOn(751));

  test('# and ## headings', () => {
    assert.deepEqual(ofType(blocks, 'heading').map((h) => [h.level, textOf(h.runs)]), [[1, 'Spa-отели в центре Сочи с видом на море'], [2, 'Советы']]);
  });

  test('numbered items keep their numbers (1-3, 4-6, 7) and hold 15 nested bullets', () => {
    const ordered = blocks.filter((b) => b.type === 'list' && b.ordered);
    assert.deepEqual(ordered.map((l) => l.items.map((it) => it.number)), [[1, 2, 3], [4, 5, 6], [7]]);
    for (const it of ordered.flatMap((l) => l.items)) {
      assert.deepEqual(it.blocks.map((b) => b.type), ['paragraph', 'list']);
      assert.equal(it.blocks[1].ordered, false);
    }
    const nested = ordered.map((l) => l.items.map((it) => it.blocks[1].items.length));
    assert.deepEqual(nested, [[3, 2, 2], [2, 2, 2], [2]]);
    assert.equal(nested.flat().reduce((a, b) => a + b), 15);
    assert.deepEqual(ordered[0].items[0].blocks[1].items[1].blocks, [para('Большой spa-комплекс.')]);
  });

  test('the bold lines between the lists are paragraphs; "## Советы" has 4 bullets', () => {
    assert.deepEqual(blocks.map((b) => b.type), ['heading', 'paragraph', 'list', 'paragraph', 'list', 'paragraph', 'list', 'heading', 'list', 'paragraph']);
    assert.deepEqual([1, 3, 5].map((i) => blocks[i].lines[0].runs), [
      [{ text: 'Премиум-сегмент', strong: true }], [{ text: 'Самый центр, у Морского порта', strong: true }], [{ text: 'Классика', strong: true }],
    ]);
    assert.equal(blocks[8].items.length, 4);
  });
});

describe('mdBlocks: tables', () => {
  test('pipes with no delimiter row stay a paragraph, line by line; so does a delimiter row with another cell count', () => {
    assert.deepEqual(mdBlocks('| a | b |\n| c | d |'), [para('| a | b |', '| c | d |')]);
    assert.deepEqual(mdBlocks('| a | b |\n|---|---|---|'), [para('| a | b |', '|---|---|---|')]);
    assert.deepEqual(mdBlocks('a\n---'), [para('a'), { type: 'rule' }], 'no pipe: no table (and no "Title\\n---" heading)');
  });

  test('alignment colons; a short row is padded, a long row keeps its cells', () => {
    const [t] = mdBlocks('| a | b | c | d |\n|:--|:-:|--:|---|\n| 1 |\n| 1 | 2 | 3 | 4 | 5 |');
    assert.deepEqual(t.align, ['left', 'center', 'right', null]);
    assert.deepEqual(t.rows.map((r) => r.map(textOf)), [['1', '', '', ''], ['1', '2', '3', '4', '5']]);
  });

  test('"\\|" is a pipe inside a cell; outer pipes are optional', () => {
    const [t] = mdBlocks('| a \\| b | c |\n|---|---|\n| x \\| y | z |');
    assert.deepEqual(t.head.map(textOf), ['a | b', 'c']);
    assert.deepEqual(t.rows.map((r) => r.map(textOf)), [['x | y', 'z']]);
    assert.deepEqual(mdBlocks('a | b\n--- | ---\n1 | 2')[0].rows.map((r) => r.map(textOf)), [['1', '2']]);
  });

  test('a table ends a paragraph above it; its rows run to a blank line', () => {
    const blocks = mdBlocks('Intro\n| a | b |\n|---|---|\n| 1 | 2 |\n\nAfter');
    assert.deepEqual(blocks.map((b) => b.type), ['paragraph', 'table', 'paragraph']);
    assert.equal(blocks[1].rows.length, 1);
  });
});

describe('mdBlocks: headings, rules, paragraphs', () => {
  test('# to ######, a closing run dropped; 7 marks or no space: text', () => {
    const blocks = mdBlocks('# a\n## b ##\n### c#\n#### d\n##### e\n###### f\n####### g\n#h');
    assert.deepEqual(blocks.slice(0, 6).map((h) => [h.type, h.level, textOf(h.runs)]),
      [['heading', 1, 'a'], ['heading', 2, 'b'], ['heading', 3, 'c#'], ['heading', 4, 'd'], ['heading', 5, 'e'], ['heading', 6, 'f']]);
    assert.deepEqual(blocks.slice(6), [para('####### g', '#h')]);
    assert.deepEqual(mdBlocks('## **Bold** `x`')[0].runs, [{ text: 'Bold', strong: true }, { text: ' ' }, { text: 'x', code: true }]);
  });

  test('rules: ---, ***, ___ and spaced; two marks stay text', () => {
    assert.deepEqual(mdBlocks('---\n***\n___\n- - -\n* * *\n--\n**'), [...Array(5).fill({ type: 'rule' }), para('--', '**')]);
  });

  test('every source line stays a line; a blank line parts paragraphs; leading spaces dropped', () => {
    assert.deepEqual(mdBlocks('one\n  two\n\n\nthree'), [para('one', 'two'), para('three')]);
  });

  test('CRLF and CR read as LF; null and undefined give nothing', () => {
    assert.deepEqual(mdBlocks('a\r\nb  \r\n\r\nc\rd'), mdBlocks('a\nb  \n\nc\nd'));
    assert.equal(mdBlocks('a\r\nb  \r\n')[0].lines[1].hard, true);
    assert.deepEqual([mdBlocks(null), mdBlocks(undefined), mdBlocks(''), mdBlocks('  \n\t\n')], [[], [], [], []]);
    assert.deepEqual([mdInline(null), mdInline(undefined), mdPlain(null), mdPlain(undefined)], [[], [], '', '']);
  });
});

describe('mdBlocks: lists', () => {
  test('source numbers kept; nesting by indentation; "1)" lists; blank lines between items keep one list', () => {
    const [list] = mdBlocks('3. a\n\n4. b\n   - c\n     - d');
    assert.deepEqual(list.items.map((it) => it.number), [3, 4]);
    const inner = list.items[1].blocks[1];
    assert.equal(inner.ordered, false);
    assert.deepEqual(inner.items[0].blocks.map((b) => b.type), ['paragraph', 'list']);
    assert.deepEqual(mdBlocks('1) x\n2) y')[0].items.map((it) => it.number), [1, 2]);
  });

  test('another marker kind starts another list', () => {
    assert.deepEqual(mdBlocks('- a\n* b\n1. c\n1) d').map((b) => [b.type, b.ordered]), [['list', false], ['list', false], ['list', true], ['list', true]]);
  });

  test('inside a paragraph only a bullet or "1." starts a list ("…\\n2. x" stays text)', () => {
    assert.deepEqual(mdBlocks('text\n2. x'), [para('text', '2. x')]);
    assert.deepEqual(mdBlocks('text\n1. x').map((b) => b.type), ['paragraph', 'list']);
    assert.deepEqual(mdBlocks('text\n- x').map((b) => b.type), ['paragraph', 'list']);
    assert.deepEqual(mdBlocks('text\n-'), [para('text', '-')], 'an empty item does not break into a paragraph');
  });

  test('a line not indented to the item continues its paragraph (lazy); after a blank line it does not', () => {
    assert.deepEqual(mdBlocks('- a\nb')[0].items[0].blocks, [para('a', 'b')]);
    assert.deepEqual(mdBlocks('- a\n\nb').map((b) => b.type), ['list', 'paragraph']);
  });

  test('"-5", "1.5" and "**x**" are no items', () => {
    assert.deepEqual(mdBlocks('-5\n1.5 million\n**x**').map((b) => b.type), ['paragraph']);
  });

  test('a guard: lists nest at most 32 deep, deeper markers stay text', () => {
    let blocks = mdBlocks(`${'- '.repeat(40)}x`);
    let depth = 0;
    while (blocks[0]?.type === 'list') { depth += 1; blocks = blocks[0].items[0].blocks; }
    assert.equal(depth, 32);
    assert.deepEqual(blocks, [para(`${'- '.repeat(8)}x`)]);
  });
});

describe('mdInline', () => {
  test('**…** pairs lazily: "**Hyatt Regency Sochi 5***" is bold and a literal "*"', () => {
    assert.deepEqual(mdInline('**Hyatt Regency Sochi 5***'), [{ text: 'Hyatt Regency Sochi 5', strong: true }, { text: '*' }]);
    assert.deepEqual(mdInline('a **b** c **d**'), [{ text: 'a ' }, { text: 'b', strong: true }, { text: ' c ' }, { text: 'd', strong: true }]);
  });

  test('an unclosed ** or one followed by a space stays literal; a ** after a space closes nothing', () => {
    for (const s of ['**a', 'a **b', '** a**', '**a **', '****', '**']) assert.deepEqual(mdInline(s), [{ text: s }], s);
    assert.deepEqual(mdInline('**a **b**'), [{ text: 'a **b', strong: true }]);
  });

  test('a single * or _ is never italics; __x__ is no bold', () => {
    for (const s of ['5* и 4*', '*x*', '_y_', '__z__', 'a * b * c']) assert.deepEqual(mdInline(s), [{ text: s }], s);
  });

  test('links, bare URLs, HTML tags and images stay text', () => {
    for (const s of ['[t](u)', 'https://x', '<b>x</b>', '![i](u)', '<https://x>', '&amp;']) assert.deepEqual(mdInline(s), [{ text: s }], s);
  });

  test('code spans: backticks closed by as many; one space trimmed from each end; unclosed: literal', () => {
    assert.deepEqual(mdInline('`a`'), [{ text: 'a', code: true }]);
    assert.deepEqual(mdInline('`` a`b ``'), [{ text: 'a`b', code: true }]);
    assert.deepEqual(mdInline('`a'), [{ text: '`a' }]);
    assert.deepEqual(mdInline('` `'), [{ text: ' ', code: true }]);
  });

  test('a code span inside bold is both; a ** inside a code span closes nothing', () => {
    assert.deepEqual(mdInline('**`x` y**'), [{ text: 'x', strong: true, code: true }, { text: ' y', strong: true }]);
    assert.deepEqual(mdInline('**a `**` b**'), [{ text: 'a ', strong: true }, { text: '**', strong: true, code: true }, { text: ' b', strong: true }]);
    assert.deepEqual(mdInline('`**a**`'), [{ text: '**a**', code: true }]);
  });

  test('a backslash before ASCII punctuation makes it plain; before anything else it stays', () => {
    assert.deepEqual(mdInline('\\*\\*a\\*\\*'), [{ text: '**a**' }]);
    assert.deepEqual(mdInline('C:\\Users \\\\ \\я'), [{ text: 'C:\\Users \\ \\я' }]);
  });
});

describe('mdPlain', () => {
  test('marks gone; a line per heading, paragraph line, item line and table row; blocks parted by a blank line', () => {
    const src = '# H\n\npara **b** `c`\nline2  \n\n- x\n  - y\n1. z\n\n| a | b |\n|---|---|\n| c |\n\n---\n\nend';
    assert.equal(mdPlain(src), 'H\n\npara b c\nline2\n\nx\ny\n\nz\n\na\tb\nc\t\n\nend');
  });

  // Fuzz: random Markdown-ish texts. Letters and , ! ? are never markup, so mdPlain keeps every one of them, in order
  // (none lost, none added); mdBlocks never throws and reads CRLF as LF.
  test('fuzz: every non-markup character survives in mdPlain, in order (seeded)', () => {
    const TOKENS = ['a', 'b', 'я', 'Z', ',', '!', '?', ' ', '  ', '\n', '\n\n', '\r\n', '\t', '*', '**', '***', '`', '``', '#', '# ',
      '### ', '- ', '* ', '+ ', '1. ', '2) ', '   ', '    ', '|', '| ', ' |', '|---', '|:-:', '---', '___', ':', '-', '\\', '_', '__',
      '[', ']', '(', ')', '<', '>', '.', '0', '9'];
    const keep = (s) => s.replace(/[^abяZ,!?]/g, '');
    const SEED = 0x15011110;
    for (let k = 0; k < 600; k += 1) {
      const r = prng(SEED + k);
      const n = Math.floor(r() * 120);
      let s = '';
      for (let i = 0; i < n; i += 1) s += TOKENS[Math.floor(r() * TOKENS.length)];
      const plain = mdPlain(s);
      assert.equal(keep(plain), keep(s), `seed ${SEED + k}: ${JSON.stringify(s)}`);
      assert.deepEqual(mdBlocks(s), mdBlocks(s.replace(/\r\n?/g, '\n')), `seed ${SEED + k}`);
    }
  });

  // Crafted one-line texts: 1 500 ** never closed, then runs of backticks that never close, each one longer than the
  // last (12 104 characters, in bytes the size of the summary c:1049); 6 000 such ** alone; 6 000 "\``" (an escaped
  // backtick, then one that never closes). Each ** used to walk to the end of the line, and each backtick run to walk
  // all later runs again: about 2 s, 0.6 s and 0.4 s for mdInline. Now a few ms; 200 ms is a guard far from both. All
  // of it stays text.
  test('a guard: crafted texts with many unclosed ** and backticks take well under 200 ms', () => {
    let ticks = '';
    for (let n = 1; ticks.length < 6000; n += 1) ticks += `${'`'.repeat(n)} `;
    for (const s of ['**a '.repeat(1500) + ticks, '**a '.repeat(6000), '\\``'.repeat(6000)]) {
      for (const f of [mdInline, mdBlocks, mdPlain]) {
        const t0 = performance.now();
        f(s);
        const ms = performance.now() - t0;
        assert.ok(ms < 200, `${f.name}: ${ms.toFixed(0)} ms on ${s.length} characters`);
      }
      assert.deepEqual(mdInline(s), [{ text: s.replace(/\\`/g, '`') }]);
    }
  });
});

describe('responseRows (GET /responses, c:720-779)', () => {
  test('the sample: all 5 rows, in API order (88, 90, 89, 96, 97), the same objects', () => {
    const data = responsesSample();
    const rows = responseRows(data);
    assert.deepEqual(rows.map((x) => x.id), [88, 90, 89, 96, 97]);
    assert.ok(rows.every((x, i) => x === data[i]));
  });

  test('rows of the wrong shape are dropped; not an array: []', () => {
    const good = { id: 1, base_response_id: null, created_at: '2026-11-10T11:16:22.292Z', request_text: 'q', response_text: 'a' };
    const bad = [
      { ...good, id: '1' }, { ...good, id: 1.5 }, { ...good, id: null }, { ...good, base_response_id: '89' },
      { ...good, base_response_id: 1.5 }, { ...good, base_response_id: undefined }, { ...good, created_at: null },
      { ...good, created_at: 1 }, { ...good, request_text: 5 }, { ...good, response_text: {} }, { ...good, response_text: undefined },
      null, 'x', 5, [good],
    ];
    const nulls = { ...good, id: 2, base_response_id: 1, request_text: null, response_text: null };
    assert.deepEqual(responseRows([...bad, good, nulls]), [good, nulls]);
    for (const data of [null, undefined, {}, 'x', { rows: [good] }]) assert.deepEqual(responseRows(data), []);
  });
});

describe('chainChildren (c:720-779)', () => {
  const sampleMap = new Map([[89, [96]], [96, [97]]]);

  test('the sample: 89 → [96], 96 → [97]; 88 and 90 have none (and no key)', () => {
    const map = chainChildren(responsesSample());
    assert.deepEqual(map, sampleMap);
    assert.equal(map.has(88), false);
    assert.equal(map.has(90), false);
    assert.equal(map.has(97), false);
  });

  test('every order of the sample rows gives the same map', () => {
    const rows = responsesSample();
    const orders = (list) => (list.length <= 1 ? [list] : list.flatMap((x, i) => orders([...list.slice(0, i), ...list.slice(i + 1)]).map((o) => [x, ...o])));
    const all = orders(rows);
    assert.equal(all.length, 120);
    for (const o of all) assert.deepEqual(chainChildren(o), sampleMap, o.map((x) => x.id).join(','));
  });

  test('children in API order; an id given twice: its first row; a missing parent: no key', () => {
    const row = (id, base) => ({ id, base_response_id: base, created_at: '', request_text: null, response_text: null });
    assert.deepEqual(chainChildren([row(1, null), row(3, 1), row(2, 1)]), new Map([[1, [3, 2]]]));
    assert.deepEqual(chainChildren([row(1, null), row(2, null), row(3, 1), row(3, 2)]), new Map([[1, [3]]]));
    assert.deepEqual(chainChildren([row(1, null), row(3, 1), row(3, 1)]), new Map([[1, [3]]]), 'never twice in a list');
    assert.deepEqual(chainChildren([row(7, 999)]), new Map());
    assert.deepEqual(chainChildren([row(1, null), { ...row(2, 1), id: '2' }]), new Map(), 'rows of the wrong shape count for nothing');
    for (const data of [null, undefined, {}, 'x']) assert.deepEqual(chainChildren(data), new Map());
  });

  test('a cycle never loops: its links are left out, a branch hanging off it is kept', () => {
    const row = (id, base) => ({ id, base_response_id: base, created_at: '', request_text: null, response_text: null });
    assert.deepEqual(chainChildren([row(5, 5)]), new Map());
    assert.deepEqual(chainChildren([row(1, 2), row(2, 1)]), new Map());
    assert.deepEqual(chainChildren([row(1, 3), row(2, 1), row(3, 2), row(4, 1), row(5, null), row(6, 5)]), new Map([[1, [4]], [5, [6]]]));
  });

  // Fuzz: random rows (bases among the ids, missing or null, ids repeated). Keys and children are ids of rows; a child
  // has one parent; a walk down from any key ends.
  test('fuzz: the map is a forest over the rows (seeded)', () => {
    const SEED = 0x96890097;
    for (let k = 0; k < 400; k += 1) {
      const r = prng(SEED + k);
      const n = 1 + Math.floor(r() * 12);
      const rows = Array.from({ length: n }, () => {
        const id = 1 + Math.floor(r() * n);
        const pick = r();
        const base = pick < 0.2 ? null : pick < 0.3 ? 100 + Math.floor(r() * 3) : 1 + Math.floor(r() * n);
        return { id, base_response_id: base, created_at: '', request_text: null, response_text: null };
      });
      const map = chainChildren(rows);
      const ids = new Set(rows.map((x) => x.id));
      const children = [...map.values()].flat();
      assert.ok([...map.keys(), ...children].every((id) => ids.has(id)), `seed ${SEED + k}`);
      assert.equal(new Set(children).size, children.length, `seed ${SEED + k}: a child twice`);
      for (const start of map.keys()) {
        const seen = new Set();
        const walk = (id) => { assert.ok(!seen.has(id), `seed ${SEED + k}: ${id} reached twice`); seen.add(id); for (const ch of map.get(id) ?? []) walk(ch); };
        walk(start);
      }
    }
  });
});

describe('summaryById (GET /summaries, c:1036-1058; "выбирать там по :id", c:377)', () => {
  test('the sample: question 5, id 2 → that row as it is, with its response 95 (the text of c:1049)', () => {
    const data = summariesSample();
    const row = summaryById(data, 5, 2);
    assert.equal(row, data[0]);
    assert.equal(row.response.id, 95);
    assert.equal(row.response.response_text, textOn(1049));
  });

  test('another id or question, or ids that are not integers: null', () => {
    const data = summariesSample();
    for (const [q, id] of [[5, 3], [4, 2], ['5', 2], [5, '2'], [5, 2.5], [null, 2], [5, undefined]]) assert.equal(summaryById(data, q, id), null, `${q} ${id}`);
    for (const d of [null, undefined, {}, 'x', data[0]]) assert.equal(summaryById(d, 5, 2), null);
  });

  test('the response: null is kept; one not shaped like a /responses row (or missing) makes the row unusable', () => {
    const [sample] = summariesSample();
    const pending = { ...sample, response_id: null, response: null };
    assert.equal(summaryById([pending], 5, 2), pending);
    for (const response of [{ ...sample.response, response_text: 5 }, { ...sample.response, id: '95' }, undefined, 'text', []]) {
      assert.equal(summaryById([{ ...sample, response }], 5, 2), null, JSON.stringify(response));
    }
    const { response: _, ...noKey } = sample;
    assert.equal(summaryById([noKey], 5, 2), null);
  });

  test('the first row of the right shape with that id', () => {
    const [sample] = summariesSample();
    const broken = { ...sample, response: { ...sample.response, created_at: null } };
    const other = { ...sample, question_id: 4 };
    const second = { ...sample };
    assert.equal(summaryById([broken, other, sample, second], 5, 2), sample);
  });
});

describe('replyOf (continue_chat c:358-360, why_because c:362-364)', () => {
  test('the contract says the reply is {:id, :response_text}', () => {
    assert.equal(c(360), 'в ответе отдается {:id, :response_text} полученного ответа');
    assert.equal(c(364), 'в ответе отдается {:id, :response_text} полученного ответа');
  });

  test('{ id, response_text }: only these two keys; response_text may be null', () => {
    assert.deepEqual(replyOf({ id: 98, response_text: '# Ответ' }), { id: 98, response_text: '# Ответ' });
    assert.deepEqual(replyOf({ id: 98, response_text: 'x', base_response_id: 97, created_at: 'y' }), { id: 98, response_text: 'x' });
    assert.deepEqual(replyOf({ id: 98, response_text: null }), { id: 98, response_text: null });
  });

  test('an id that is not an integer, a response_text that is not a string or null, or no object: null', () => {
    for (const data of [{ id: '98', response_text: 'x' }, { id: 1.5, response_text: 'x' }, { response_text: 'x' }, { id: null, response_text: 'x' },
      { id: 98, response_text: 5 }, { id: 98, response_text: {} }, { id: 98 }, null, undefined, [], 'x', 98]) {
      assert.equal(replyOf(data), null, JSON.stringify(data));
    }
  });
});

describe('paths of the new POSTs (routes c:280, c:281, c:288)', () => {
  // The route's path with /api/v2 left to api() (as every path in app.js), (.:format) dropped and :id filled in.
  const routePath = (n, method, id) => {
    const [m, p] = c(n).trim().split(/\s+/);
    assert.equal(m, method);
    return p.replace('(.:format)', '').replace(':id', String(id)).replace(/^\/api\/v2/, '');
  };

  test('each is its route, as the contract writes it', () => {
    assert.equal(continueChatPath(96), routePath(280, 'POST', 96));
    assert.equal(continueChatPath(96), '/responses/96/continue_chat');
    assert.equal(whyBecausePath(), routePath(281, 'POST'));
    assert.equal(whyBecausePath(), '/responses/why_because');
    assert.equal(summariesPath(), routePath(288, 'POST'));
    assert.equal(summariesPath(), '/summaries');
    assert.equal(continueChatPath(Number.MAX_SAFE_INTEGER), `/responses/${Number.MAX_SAFE_INTEGER}/continue_chat`);
  });

  test('continueChatPath takes only a safe integer above 0, else null', () => {
    for (const id of [0, -1, 1.5, '5', 2 ** 53, NaN, Infinity, null, undefined, 5n, [5], { id: 5 }]) {
      assert.equal(continueChatPath(id), null, String(id));
    }
  });
});
