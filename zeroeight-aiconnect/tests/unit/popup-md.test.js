// Owner's decision 78, second step (package P13 of build 55-37; contract c:740, c:751 of 2.0.0): the answer popup, its PDF and
// "Copy answer" on the Markdown view. Here: what Copy answer writes (plainAnswer, from the same tree mdView draws, a
// table row a line with its cells joined by " · ", list items after their markers), that answerLines() stays the line
// model of the maps and the rivals, and the source and style rules that carry it (answerText draws with mdView in line
// mode; the search goes cell by cell; the line text findMention reads; the print rules). The popup itself:
// e2e/popup-md.test.js. FRONT_DIR points the checks at another copy (a mutant or a deployed build).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const FRONT = process.env.FRONT_DIR
  ? pathToFileURL(path.resolve(process.env.FRONT_DIR) + path.sep)
  : new URL('../../ai-connect/', import.meta.url);
const { plainAnswer, answerLines, mdBlocks, mdPlain, mentionLine } = await import(new URL('texts.js', FRONT).href);
const css = fs.readFileSync(new URL('styles.css', FRONT), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const app = fs.readFileSync(new URL('app.js', FRONT), 'utf8');
const C = fs.readFileSync(new URL('../../ai-connect/ai-connect-api-v2-contract-2.0.0-202612111640.txt', import.meta.url), 'utf8').split('\n');
const textOn = (n) => JSON.parse(`{${C[n - 1].replace(/,$/, '')}}`).response_text; // 1.5.1: a responses row's text line ends with ","
// The body of the rule whose selector is exactly `sel` (comments out); inside @media print too.
const ruleBody = (sel) => {
  const esc = sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?:^|[}\\n])\\s*${esc}\\s*\\{([^{}]*)\\}`).exec(css)?.[1] ?? null;
};
const printCss = css.slice(css.indexOf('@media print {'));
const fnSource = (head) => {
  const at = app.indexOf(head);
  assert.ok(at >= 0, `${head} found`);
  return app.slice(at, app.indexOf('\n}\n', at));
};

test('plainAnswer on c:740 (answer 90): the intro, the table as 6 lines (header and 5 rows, cells joined by " · "), "1." to "3." with their own numbers, 4 bullets; no |, **, delimiter row or trailing white space', () => {
  const src = textOn(740);
  const out = plainAnswer(src);
  const blocks = out.split('\n\n');
  assert.equal(blocks.length, 6, 'one blank line between the six top-level blocks');
  assert.match(blocks[0], /^В центре Сочи \(Центральный район/);
  const table = blocks[1].split('\n');
  assert.equal(table.length, 6, 'the header row and 5 rows, no delimiter row');
  assert.equal(table[0], 'Отель · Почему стоит рассмотреть · Нюанс');
  assert.ok(table.every((row) => row.split(' · ').length === 3), 'three cells a row');
  assert.match(table[1], /^Hyatt Regency Sochi 5\* · Один из лучших вариантов в центре: .* · Бронировать строго категорию Sea View \/ Panoramic Sea View, высокий этаж\.$/);
  assert.equal(blocks[2], 'Мой топ-3 по «вид + спа + центр»:');
  assert.deepEqual(blocks[3].split('\n').map((l) => l.slice(0, 3)), ['1. ', '2. ', '3. ']);
  assert.equal(blocks[3].split('\n')[0], '1. Hyatt Regency Sochi — самый сбалансированный вариант.');
  assert.equal(blocks[4], 'Советы при бронировании:', 'the hard break\'s two spaces are not copied');
  assert.deepEqual(blocks[5].split('\n').map((l) => l.slice(0, 2)), ['• ', '• ', '• ', '• ']);
  assert.doesNotMatch(out, /\||\*\*|---|[ \t]$/m);
  assert.equal(out, out.trim(), 'nothing before or after');
});

test('plainAnswer on c:751 (answer 89): no #; the numbered items keep 1-3, 4-6, 7 as written; their bullets under the item\'s text (3 spaces after "1. "); the bold run-in headings as lines', () => {
  const out = plainAnswer(textOn(751));
  const lines = out.split('\n');
  assert.equal(lines[0], 'Spa-отели в центре Сочи с видом на море');
  assert.doesNotMatch(out, /#|\*\*/);
  assert.deepEqual(lines.filter((l) => /^\d+\. /.test(l)).map((l) => Number.parseInt(l, 10)), [1, 2, 3, 4, 5, 6, 7]);
  assert.ok(lines.includes('4. Hyatt Regency Сочи (ул. Навагинская)'));
  assert.ok(lines.includes('   • Расположен рядом с портом и набережной.'), 'a nested bullet under its item\'s text');
  assert.ok(lines.includes('Премиум-сегмент') && lines.includes('Советы'), 'a bold line and the ## heading, marks gone');
  assert.ok(lines.filter((l) => l.startsWith('• ')).length === 4, 'the four top-level advice bullets');
});

test('plainAnswer: a row\'s cells joined by " · ", "\\|" a pipe, the empty cells a short row was filled with left out (an empty cell inside a row kept), the alignment row never copied; rules, code marks and item numbers as drawn', () => {
  assert.equal(plainAnswer('| a | b | c |\n|:-|:-:|-:|\n| 1 |\n| x \\| y | | z |'), 'a · b · c\n1\nx | y ·  · z');
  assert.equal(plainAnswer('Top\n\n---\n\nEnd'), 'Top\n\nEnd', 'a rule is no line');
  assert.equal(plainAnswer('Use `npm test` and **bold `code`**.'), 'Use npm test and bold code.');
  assert.equal(plainAnswer('1. First\n   second line\n   - sub\n10. Ten'), '1. First\n   second line\n   • sub\n10. Ten');
  assert.equal(plainAnswer('4) four\n5) five'), '4. four\n5. five', 'the marker as drawn: an ol shows "4."');
  assert.equal(plainAnswer('<b>x</b> [a](https://e.x) https://e.x 5* и 4*'), '<b>x</b> [a](https://e.x) https://e.x 5* и 4*', 'links, URLs, HTML and lone stars as written');
  assert.equal(plainAnswer('- \n- b'), '• b', 'an empty item has no line');
  // The same words as mdPlain (the summary's Copy text), only parted otherwise.
  for (const n of [740, 751, 1049]) {
    const fold = (s) => s.replace(/^\s*(?:\d+\. |• )/gm, '').replace(/ · |\t/g, ' ').replace(/\s+/g, ' ').trim();
    assert.equal(fold(plainAnswer(textOn(n))), fold(mdPlain(textOn(n))), `c:${n}`);
  }
});

test('answerLines stays the line model of the maps and the rivals (unchanged, a table\'s raw lines kept); mentionLine still reads it', () => {
  assert.deepEqual(answerLines('| a | b |\n|---|---|\n| **c** | d |').map((l) => l.text), ['| a | b |', '|---|---|', '| c | d |']);
  assert.deepEqual(answerLines('## Best\n\n- **A** b').map((l) => [l.text, l.head, l.gap]), [['Best', true, 1], ['• A b', false, 0]]);
  const src = textOn(740);
  assert.match(mentionLine(src, { position: 1, context: '', recognized: { title: 'Hyatt Regency Sochi' } }), /Hyatt Regency Sochi/);
  assert.ok(Array.isArray(mdBlocks(src)));
});

test('app.js: answerText draws with mdView in line mode under the column\'s h3 (headBase 4); answerLines no longer drawn by the popup; mdView marks lines, rows and item markers; the search goes cell by cell; findMention reads a row\'s cells joined by " · " and an item\'s marker', () => {
  assert.match(fnSource('function answerText(raw)'), /return mdView\(mdBlocks\(raw\), \{ headBase: 4, lines: true \}\);/);
  assert.doesNotMatch(app.slice(0, app.indexOf("from './texts.js'")), /\banswerLines\b/, 'not imported by app.js');
  const md = fnSource('export function mdView(');
  assert.match(md, /\{ headBase = 3, lines = false \} = \{\}/);
  assert.match(md, /h\('tr', \{ class: line \}/, 'every table row, the header row too, is a line in line mode');
  assert.match(md, /h\('span', \{ class: line \}/, 'each paragraph line a span');
  assert.match(md, /first\.dataset\.mark = b\.ordered \? `\$\{it\.number\}\.` : '•'/);
  assert.match(app, /const units = lines\.flatMap\(\(line\) => \(line\.tagName === 'TR' \? \[\.\.\.line\.cells\] : \[line\]\)\);/);
  assert.match(app, /const lineText = \(el\) => \[el\.dataset\.mark, el\.tagName === 'TR' \? \[\.\.\.el\.cells\]\.map\(\(c\) => c\.textContent\)\.join\(' · '\) : el\.textContent\]/);
  assert.match(app, /text: lineText\(el\), strong:/);
  assert.match(fnSource('function buildReport('), /h\('div', \{ class: 'pr-text' \}, answerText\(r\.response_text\)\)/, 'the PDF draws the same view');
  assert.match(app, /const words = what === 'answer' \? plainAnswer\(r\.response_text\)/, 'Copy answer writes plainAnswer');
  assert.doesNotMatch(app, /--gap/, 'the old blank-line spacing is gone');
});

test('styles.css: the old line model\'s rules are gone; a row stays a table row with its plate on its cells (the first keeps the rule\'s room); a heading line keeps the plate\'s room; print keeps lines, paragraphs, items and short lists together and drops the plate room', () => {
  assert.doesNotMatch(css, /p\.answer-line|\.is-head|--gap/, 'no rule of the old p / span lines');
  assert.match(ruleBody('.answer-text:has(.md-table)'), /max-width:\s*none/);
  assert.match(ruleBody('.md tr.answer-line'), /display:\s*table-row/);
  assert.match(ruleBody('.md tr.answer-line > :first-child'), /padding-left:\s*12px/);
  assert.match(ruleBody('.md tr.answer-line.is-hit > *'), /background:\s*var\(--hit\)/);
  assert.match(ruleBody('.md tr.answer-line.is-hit-ours > *'), /background:\s*var\(--accent-tint\)/);
  assert.match(ruleBody('.md tr.answer-line.is-hit > :first-child'), /box-shadow:\s*inset 2px 0 0 var\(--ink\)/);
  assert.match(ruleBody('.md :is(h1, h2, h3, h4, h5, h6).answer-line'), /margin-inline:\s*-12px -8px/);
  for (const [sel, rule] of [
    ['.pr-text .answer-line', /break-inside:\s*avoid/],
    ['.pr-text .answer-line + .answer-line', /break-before:\s*avoid/],
    ['.pr-text .md li', /break-inside:\s*avoid/],
    ['.pr-text .md > :last-child:not(:first-child)', /break-before:\s*avoid/],
    ['.pr-text .md tr.answer-line > :first-child', /padding-left:\s*0/],
  ]) {
    const bodies = printCss.split(`\n  ${sel} {`).slice(1).map((s) => s.slice(0, s.indexOf('}')));
    assert.ok(bodies.some((b) => rule.test(b)), `${sel} in print: ${rule}`);
  }
  assert.match(printCss, /\.pr-text \.md ul:not\(:has\(> li > :nth-child\(2\), > li > p > \.answer-line \+ \.answer-line\)\) > li \+ li \{ break-before: avoid; \}/,
    'a bulleted list of one-line items stays together (a numbered one may part)');
});
