// Owner's decision 78 (11 Nov 2026, contract 1.5.0, package P5 of build 55-36): mdView in app.js draws the Markdown of
// an AI text, text-only, from the data tree of mdBlocks() (texts.js; unit/helpers-1.5.0.test.js): headings shifted
// under the dialog's own heading (# → h3 by default), paragraphs whose every line stays a line, **bold**, `code`,
// ul / ol with the AI's own numbers (li value), rules, and tables (thead / tbody, th scope=col, alignment by class) each
// in a box of its own that scrolls sideways (role=region, tabindex=0, named from texts.js) so the page never does;
// links, URLs and HTML stay plain text; lang from langOf on the container; print rules (cells wrap, rows not split,
// the header row repeats). No screen uses it yet (P7 will), so it is drawn here straight from the module the page
// loaded, on the sign-in screen (no token, no API call), into a box like the page's own column (div.app). The samples
// are read verbatim from the contract text by line number (c:740 answer 90, c:751 answer 89, c:1049 the summary).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { e2eSuite, assertNoJsErrors, TEST_TIMEOUT } from './fixture.js';

const C = fs.readFileSync(new URL('../../ai-connect/ai-connect-api-v2-contract-2.0.0-202612111640.txt', import.meta.url), 'utf8').split('\n');
const textOn = (n) => JSON.parse(`{${C[n - 1].replace(/,$/, '')}}`).response_text; // 1.5.1: a responses row's text line ends with ","
const DESK = { width: 1280, height: 900 };
const PHONE = { width: 375, height: 812, mobile: true };
const norm = (s) => s.replace(/\s+/g, ' ').trim();

// The sign-in screen (nothing is asked of the API), with the request log cleared.
async function blankPage(fresh, t, viewport = DESK) {
  const ctx = await fresh(t, { viewport });
  await ctx.page.goto(`${ctx.mock.base}/admin/`);
  await ctx.page.waitFor(() => document.querySelector('main h1'), { message: 'the sign-in screen' });
  await ctx.page.evaluate(async () => { await import('/admin/app.js'); await import('/admin/texts.js'); });
  ctx.page.requests.length = 0;
  return ctx;
}

// Draws `src` with mdView(mdBlocks(src), opts) into div.app#md-host (replacing an earlier one) and reads it back: the
// counts of every tag, the tree's own strong / code / heading texts beside the drawn ones (in document order), the
// texts, the attributes that matter, and mdPlain(src) to compare with.
const draw = (page, src, opts = {}) => page.evaluate(async (s, o) => {
  const { mdView } = await import('/admin/app.js');
  const { mdBlocks, mdPlain } = await import('/admin/texts.js');
  document.getElementById('md-host')?.remove();
  const host = document.createElement('div');
  host.id = 'md-host';
  host.className = 'app';
  const blocks = mdBlocks(s);
  host.append(mdView(blocks, o));
  document.body.append(host);
  const md = host.firstElementChild;
  const all = [...md.querySelectorAll('*')];
  const tags = {};
  for (const el of all) tags[el.tagName.toLowerCase()] = (tags[el.tagName.toLowerCase()] || 0) + 1;
  // The tree, depth first in block order: the same order as the drawn document.
  const flat = (bs) => bs.flatMap((b) => [b, ...(b.type === 'list' ? b.items.flatMap((it) => flat(it.blocks)) : [])]);
  const runsOf = (b) => (b.type === 'heading' ? b.runs : b.type === 'paragraph' ? b.lines.flatMap((l) => l.runs)
    : b.type === 'table' ? [b.head, ...b.rows].flat(2) : []);
  const runs = flat(blocks).flatMap(runsOf);
  const headings = flat(blocks).filter((b) => b.type === 'heading' && b.runs.map((r) => r.text).join('').trim());
  return {
    cls: md.className,
    lang: md.getAttribute('lang'),
    tags,
    styled: all.filter((el) => el.hasAttribute('style')).length + (md.hasAttribute('style') ? 1 : 0),
    text: md.textContent,
    inner: md.innerText,
    plain: mdPlain(s),
    strong: [...md.querySelectorAll('strong')].map((el) => el.textContent),
    treeStrong: runs.filter((r) => r.strong).map((r) => r.text),
    code: [...md.querySelectorAll('code')].map((el) => [el.textContent, el.parentElement.tagName.toLowerCase()]),
    treeCode: runs.filter((r) => r.code).map((r) => [r.text, r.strong ? 'strong' : null]),
    headings: [...md.querySelectorAll('h1, h2, h3, h4, h5, h6')].map((el) => [el.tagName.toLowerCase(), el.className, el.textContent]),
    treeHeadings: headings.map((b) => [b.level, b.runs.map((r) => r.text).join('')]),
    lists: [...md.querySelectorAll('ol, ul')].map((el) => [el.tagName.toLowerCase(), [...el.children].map((li) => (el.tagName === 'OL' ? li.value : li.getAttribute('value')))]),
    liKids: [...md.querySelectorAll('ol > li')].map((li) => [...li.children].map((k) => k.tagName.toLowerCase()).join(' ')),
    nested: [...md.querySelectorAll('ol')].map((ol) => [...ol.children].map((li) => li.querySelector(':scope > ul')?.children.length ?? 0)),
    boxes: [...md.querySelectorAll('.md-table')].map((box) => ({
      parent: box.parentElement === md, role: box.getAttribute('role'), tabindex: box.getAttribute('tabindex'), label: box.getAttribute('aria-label'),
      lang: box.getAttribute('lang'), kids: [...box.children].map((k) => k.tagName.toLowerCase()),
      tableLang: box.querySelector('table')?.getAttribute('lang') ?? null,
      head: [...box.querySelectorAll('thead th')].map((th) => [th.textContent, th.getAttribute('scope'), th.className]),
      headRows: box.querySelectorAll('thead tr').length,
      rows: [...box.querySelectorAll('tbody tr')].map((tr) => [...tr.children].map((td) => [td.tagName.toLowerCase(), td.textContent, td.className])),
    })),
    paras: [...md.querySelectorAll('p')].map((p) => ({ text: p.textContent, br: p.querySelectorAll('br').length })),
    links: md.querySelectorAll('a, img, em, i, b, u, script, iframe, [href], [src], [onerror]').length,
  };
}, src, opts);

// What every drawn text must hold: only the tags mdView makes, no style attribute, nothing that is no text node of the
// AI's words; its text is mdPlain's with the separators (line breaks, tabs) taken out, and read as laid out (innerText:
// a block a line, cells parted by tabs) it is mdPlain with the white space folded.
const TAGS = new Set(['div', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'br', 'strong', 'code', 'ul', 'ol', 'li', 'hr', 'table', 'thead', 'tbody', 'tr', 'th', 'td']);
function assertTextOnly(r) {
  assert.equal(r.cls, 'md');
  assert.deepEqual(Object.keys(r.tags).filter((t) => !TAGS.has(t)), [], 'only the tags mdView makes');
  assert.equal(r.styled, 0, 'no style attribute (CSP style-src self)');
  assert.equal(r.links, 0, 'no link, image, italics or anything an HTML parser would make');
  assert.equal(r.text, r.plain.replace(/[\n\t]/g, ''), 'textContent is mdPlain without its separators');
  assert.equal(norm(r.inner), norm(r.plain), 'innerText is mdPlain, white space folded');
  assert.deepEqual(r.strong, r.treeStrong, 'one strong per bold run of the tree, in order');
  assert.deepEqual(r.code.map(([t, parent]) => [t, parent === 'strong']), r.treeCode.map(([t, s]) => [t, s === 'strong']),
    'one code per code run, inside strong when the run is bold too');
}

e2eSuite('mdView: AI Markdown drawn text-only (owner\'s decision 78)', (fresh) => {
  test('c:1049 (the summary): # ## ### as h3 h4 h5 (1/3/15) under a dialog\'s h2, one table (4 th scope=col, 5 rows) in a named box, 1 rule, 3 code, lists with their numbers, lang ru; text = mdPlain', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await blankPage(fresh, t);
    const r = await draw(page, textOn(1049));
    assertTextOnly(r);
    assert.equal(r.lang, 'ru');
    assert.equal(r.tags.h3, 1);
    assert.equal(r.tags.h4, 3);
    assert.equal(r.tags.h5, 15);
    for (const tag of ['h1', 'h2', 'h6', 'em', 'a', 'br']) assert.equal(r.tags[tag], undefined, tag);
    assert.deepEqual(r.headings.map(([tag, cls, text]) => [Number(tag[1]) - 2, Number(cls.slice(4)), text]),
      r.treeHeadings.map(([level, text]) => [level, level, text]), 'each heading: the AI\'s level + 2, its class by the AI\'s level, its text');
    assert.equal(r.headings[0][2], 'Анализ ответов: «spa-отели с лучшим видом на море в центре Сочи»');
    assert.deepEqual(r.headings.slice(1, 3).map((x) => x[2]), ['1. Кто попадает в ответы', '2. Закономерности']);
    assert.equal(r.tags.hr, 1);
    assert.deepEqual(r.code, [['Hotel', 'p'], ['amenityFeature', 'p'], ['FAQPage', 'p']], 'three code spans in the line of a list item (### Г)');
    assert.equal(r.tags.strong, 15);
    // Lists: "### А" 1-4 numbered, the others bullets; 27 items in all; 40 paragraphs (those in items too).
    assert.deepEqual(r.lists.filter(([tag]) => tag === 'ol').map(([, v]) => v), [[1, 2, 3, 4]]);
    assert.equal(r.lists.filter(([tag]) => tag === 'ul').length, 7);
    assert.equal(r.tags.li, 27);
    assert.equal(r.tags.p, 40);
    // The table.
    assert.equal(r.boxes.length, 1);
    const [box] = r.boxes;
    assert.deepEqual({ ...box, head: undefined, rows: undefined }, {
      parent: true, role: 'region', tabindex: '0', label: 'Table', lang: 'en', kids: ['table'], tableLang: 'ru', headRows: 1, head: undefined, rows: undefined,
    }, 'a named region in the Tab order around the table; the box in English (its name), the table in Russian');
    assert.deepEqual(box.head, [['Отель', 'col', ''], ['Упоминаний (из 3)', 'col', ''], ['Позиции', 'col', ''], ['Как подаётся', 'col', '']]);
    assert.equal(box.rows.length, 5);
    assert.ok(box.rows.every((row) => row.length === 4 && row.every(([tag, , cls]) => tag === 'td' && cls === '')), '5 rows of 4 td, no alignment');
    assert.deepEqual(box.rows[0].map((c) => c[1]), ['Hyatt Regency Sochi', '3', '1, 4, 1', '«Самый сбалансированный», центр, порт, руфтоп']);
    assert.equal(r.paras.at(-1).text.startsWith('Коротко: ИИ рекомендует'), true, 'the closing paragraph after the rule');
    assert.equal(r.paras.find((p) => p.text.includes('5* и 4*')).text.includes('«цена/вид», 5* и 4*. Отель'), true, 'a lone * stays a star');
    assert.deepEqual(page.requests, [], 'drawing asks for nothing');
    assertNoJsErrors(page);
  });

  test('c:740 (answer 90): a 3-column table of 5 rows ("**… 5***": bold and a star), items 1-3, 4 bullets, no heading; text = mdPlain', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await blankPage(fresh, t);
    const r = await draw(page, textOn(740));
    assertTextOnly(r);
    assert.equal(r.lang, 'ru');
    assert.deepEqual(r.headings, []);
    assert.equal(r.boxes.length, 1);
    const [box] = r.boxes;
    assert.equal(box.label, 'Table');
    assert.deepEqual(box.head.map((c) => c[0]), ['Отель', 'Почему стоит рассмотреть', 'Нюанс']);
    assert.ok(box.head.every((c) => c[1] === 'col'));
    assert.equal(box.rows.length, 5);
    assert.ok(box.rows.every((row) => row.length === 3));
    assert.deepEqual(box.rows.map((row) => row[0][1]), ['Hyatt Regency Sochi 5*', 'Swissôtel Resort Sochi Kamelia 5*', 'Pullman Sochi Centre 5*',
      'Sea Galaxy Hotel Congress & SPA 4*', 'Grand Hotel Zhemchuzhina 4*']);
    assert.deepEqual(r.strong.slice(0, 2), ['Hyatt Regency Sochi 5', 'Sea View / Panoramic Sea View'], 'the star after "5" is outside the bold');
    assert.equal(r.tags.strong, 13);
    assert.deepEqual(r.lists, [['ol', [1, 2, 3]], ['ul', [null, null, null, null]]]);
    assert.equal(r.tags.p, 10);
    assert.equal(r.tags.br, undefined, 'the hard breaks of c:740 each end a paragraph (a list follows)');
    assert.equal(r.paras[0].text.startsWith('В центре Сочи (Центральный район'), true);
    assertNoJsErrors(page);
  });

  test('c:751 (answer 89): # and ## as h3 and h4, numbered lists that go on after a paragraph keep 1-3, 4-6, 7, each item a line and 2-3 bullets; text = mdPlain', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await blankPage(fresh, t);
    const r = await draw(page, textOn(751));
    assertTextOnly(r);
    assert.equal(r.lang, 'ru');
    assert.deepEqual(r.headings, [['h3', 'md-h1', 'Spa-отели в центре Сочи с видом на море'], ['h4', 'md-h2', 'Советы']]);
    assert.deepEqual(r.lists.filter(([tag]) => tag === 'ol').map(([, v]) => v), [[1, 2, 3], [4, 5, 6], [7]]);
    assert.equal(r.lists.filter(([tag]) => tag === 'ul').length, 8);
    assert.equal(r.tags.li, 26);
    assert.ok(r.liKids.every((k) => k === 'p ul'), 'a numbered item: its line, then its bullets');
    assert.deepEqual(r.nested, [[3, 2, 2], [2, 2, 2], [2]]);
    assert.equal(r.tags.strong, 14);
    assert.equal(r.tags.p, 30);
    assert.equal(r.boxes.length, 0);
    assert.equal(r.tags.table, undefined);
    assertNoJsErrors(page);
  });

  test('headBase, levels past h6, an empty heading, alignment classes, two tables numbered, line breaks, links / URLs / HTML as text, English: no lang', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await blankPage(fresh, t);
    const src = [
      '# One', '###### Six', '', '#', '',
      '| a | b | c |', '|:--|:-:|--:|', '| 1 | 2 | 3 | 4 |', '',
      'line one', 'line two  ', 'line three', '',
      'See [the site](https://example.com) or https://grandhotelrodina.ru/ <b>bold</b> <img src=x onerror="window.__mdXss=1"> *not italics* _nor this_ **`both`**',
      '', '| x | y |', '|---|---|',
    ].join('\n');
    const r = await draw(page, src, { headBase: 2 });
    assertTextOnly(r);
    assert.equal(r.lang, null, 'an English text: no lang (the page\'s own)');
    assert.deepEqual(r.headings, [['h2', 'md-h1', 'One'], ['h6', 'md-h6', 'Six']], '# → h2 with headBase 2; ###### stays h6; "#" alone draws no empty heading');
    assert.equal(r.boxes.length, 2);
    assert.deepEqual(r.boxes.map((b) => [b.label, b.lang, b.tableLang]), [['Table 1 of 2', null, null], ['Table 2 of 2', null, null]]);
    assert.deepEqual(r.boxes[0].head, [['a', 'col', 'md-left'], ['b', 'col', 'md-center'], ['c', 'col', 'md-right']]);
    assert.deepEqual(r.boxes[0].rows, [[['td', '1', 'md-left'], ['td', '2', 'md-center'], ['td', '3', 'md-right'], ['td', '4', '']]],
      'a long row keeps its extra cell, with no alignment');
    assert.deepEqual(r.boxes[1].rows, [], 'a table with no rows has no tbody');
    assert.equal(r.tags.tbody, 1);
    assert.deepEqual(r.paras[0], { text: 'line oneline twoline three', br: 2 }, 'every line stays a line: a br between them, a hard break too');
    assert.equal(r.paras[1].text, 'See [the site](https://example.com) or https://grandhotelrodina.ru/ <b>bold</b> <img src=x onerror="window.__mdXss=1"> *not italics* _nor this_ both');
    assert.deepEqual(r.code, [['both', 'strong']], 'code inside bold');
    assert.equal(await page.evaluate(() => new Promise((ok) => setTimeout(() => ok(window.__mdXss ?? null), 200))), null, 'nothing ran');
    assert.deepEqual(page.requests, [], 'no request (no image was made)');
    // Default headBase: "#" is an h3.
    assert.deepEqual((await draw(page, '# One\n## Two')).headings, [['h3', 'md-h1', 'One'], ['h4', 'md-h2', 'Two']]);
    // Not a tree: an empty container, no error.
    const empty = await page.evaluate(async () => {
      const { mdView } = await import('/admin/app.js');
      return [null, undefined, 'text', {}].map((x) => { const el = mdView(x); return [el.className, el.childNodes.length, el.getAttribute('lang')]; });
    });
    assert.deepEqual(empty, [['md', 0, null], ['md', 0, null], ['md', 0, null], ['md', 0, null]]);
    assertNoJsErrors(page);
  });

  // Review of P5 (11 Nov 2026): a text whose top heading is "##" or "###" drew h4 / h5 straight under the dialog's h2,
  // with nothing at h3 (a screen reader's jump by level found nothing; axe heading-order). The text's top drawn heading
  // (those in list items too, not an empty "#") now sits on headBase; the look stays the AI's level.
  test('headings: the text\'s top drawn heading sits on headBase whatever its level ("## A / ### B" → h3 / h4), counting those in list items and not an empty "#"; the class stays the AI\'s level', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await blankPage(fresh, t);
    const heads = async (src, opts) => { const r = await draw(page, src, opts); assertTextOnly(r); return r.headings; };
    assert.deepEqual(await heads('## Причины\n\nтекст\n\n### Деталь\n\nтекст'), [['h3', 'md-h2', 'Причины'], ['h4', 'md-h3', 'Деталь']]);
    assert.deepEqual(await heads('### Only'), [['h3', 'md-h3', 'Only']]);
    assert.deepEqual(await heads('### Small\n\n# Big'), [['h5', 'md-h3', 'Small'], ['h3', 'md-h1', 'Big']], 'a later "#" is the top: the earlier "###" stays two below it');
    assert.deepEqual(await heads('#\n\n## A\n\n### B'), [['h3', 'md-h2', 'A'], ['h4', 'md-h3', 'B']], 'an empty "#" is not drawn, so it is not the top');
    assert.deepEqual(await heads('- item\n\n  ## In the item\n\n### After'), [['h3', 'md-h2', 'In the item'], ['h4', 'md-h3', 'After']], 'a heading in a list item counts');
    assert.deepEqual(await heads('## A\n\n###### F'), [['h3', 'md-h2', 'A'], ['h6', 'md-h6', 'F']], 'none past h6');
    assert.deepEqual(await heads('## A\n\n### B', { headBase: 2 }), [['h2', 'md-h2', 'A'], ['h3', 'md-h3', 'B']]);
    assertNoJsErrors(page);
  });

  test('styles: serif at 64ch, no text-transform, code in monospace, th bold and aligned by class, cells 8em, the box scrolls sideways (overflow-x auto)', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await blankPage(fresh, t);
    await draw(page, `${textOn(1049)}\n\n| a | b | c |\n|:--|:-:|--:|\n| 1 | 2 | 3 |`);
    const s = await page.evaluate(() => {
      const md = document.querySelector('#md-host .md');
      const cs = (el) => getComputedStyle(el);
      const p = md.querySelector('p');
      const td = md.querySelector('td');
      const th = md.querySelector('th');
      const box = md.querySelector('.md-table');
      const heads = [...md.querySelectorAll('h3, h4, h5')];
      return {
        transform: [...md.querySelectorAll('*')].filter((el) => cs(el).textTransform !== 'none').length,
        pFont: cs(p).fontFamily, pWidth: p.getBoundingClientRect().width, ch: (() => { const x = document.createElement('span'); x.textContent = '0'; p.append(x); const w = x.getBoundingClientRect().width; x.remove(); return w; })(),
        mdWidth: md.getBoundingClientRect().width,
        codeFont: cs(md.querySelector('code')).fontFamily,
        thWeight: cs(th).fontWeight, thAlign: cs(th).textAlign, thScope: th.scope,
        aligned: [...[...md.querySelectorAll('.md-table')].at(-1).querySelectorAll('th, td')].map((c) => cs(c).textAlign),
        tdMin: cs(td).minWidth, tdWrap: cs(td).overflowWrap,
        boxOverflow: cs(box).overflowX, boxMax: cs(box).maxWidth,
        headWeights: [...new Set(heads.map((el) => cs(el).fontWeight))],
        headMargins: heads.slice(0, 2).map((el) => cs(el).marginTop),
        firstTop: cs(md.firstElementChild).marginTop,
        lastBottom: cs(md.lastElementChild).marginBottom,
      };
    });
    assert.equal(s.transform, 0, 'no text-transform: the text is shown, copied and read as the AI wrote it');
    assert.match(s.pFont, /Georgia/);
    assert.ok(s.pWidth <= 64 * s.ch + 1, `a paragraph keeps the 64ch measure (${s.pWidth} ≤ 64 × ${s.ch})`);
    assert.match(s.codeFont, /monospace/);
    assert.equal(s.thWeight, '700');
    assert.ok(['start', 'left'].includes(s.thAlign), s.thAlign);
    assert.deepEqual(s.aligned, ['left', 'center', 'right', 'left', 'center', 'right']);
    assert.equal(s.tdMin, '120px', '8em of 15px');
    assert.equal(s.tdWrap, 'break-word', 'on screen a cell breaks a word only when no column could hold it');
    assert.equal(s.boxOverflow, 'auto');
    assert.equal(s.boxMax, '100%');
    assert.deepEqual(s.headWeights, ['700']);
    assert.equal(s.firstTop, '0px', 'the first heading has no space above it');
    assert.notEqual(s.headMargins[1], '0px', 'a later heading is set off from what came before');
    assert.equal(s.lastBottom, '0px');
    assertNoJsErrors(page);
  });

  test('375px: the c:740 and c:1049 tables scroll sideways in their own box, the page never does; the box is in the Tab order and ←/→ scroll it', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await blankPage(fresh, t, PHONE);
    for (const n of [740, 1049]) {
      await draw(page, textOn(n));
      const m = await page.evaluate(() => {
        const md = document.querySelector('#md-host .md');
        const box = md.querySelector('.md-table');
        const out = [...md.querySelectorAll('*')].filter((el) => !el.closest('.md-table') && el.getBoundingClientRect().right > innerWidth + 0.5);
        return {
          sideways: document.documentElement.scrollWidth > innerWidth || document.scrollingElement.scrollWidth > innerWidth,
          boxScrolls: box.scrollWidth > box.clientWidth + 1, boxRight: box.getBoundingClientRect().right, mdRight: md.getBoundingClientRect().right,
          tableWider: box.querySelector('table').getBoundingClientRect().width > box.clientWidth,
          out: out.map((el) => el.tagName), vw: innerWidth,
        };
      });
      assert.equal(m.sideways, false, `c:${n}: no sideways scroll of the page`);
      assert.equal(m.boxScrolls, true, `c:${n}: the table scrolls in its box`);
      assert.equal(m.tableWider, true, `c:${n}`);
      assert.ok(m.boxRight <= m.vw - 16 + 0.5 && m.mdRight <= m.vw - 16 + 0.5, `c:${n}: inside the 16px gutter`);
      assert.deepEqual(m.out, [], `c:${n}: everything outside the table wraps`);
    }
    // Keyboard: Tab from a button placed right before the text reaches the box (with the focus ring); → scrolls it, ← back.
    await page.evaluate(() => {
      const b = document.createElement('button');
      b.id = 'md-before';
      b.textContent = 'before';
      document.getElementById('md-host').prepend(b);
      b.focus();
    });
    await page.press('Tab');
    assert.deepEqual(await page.evaluate(() => {
      const a = document.activeElement;
      return [a.matches('.md-table[role="region"]'), a.getAttribute('aria-label'), getComputedStyle(a).outlineStyle, getComputedStyle(a).outlineWidth];
    }), [true, 'Table', 'solid', '2px']);
    await page.press('ArrowRight');
    await page.press('ArrowRight');
    const moved = await page.waitFor(() => document.activeElement.scrollLeft > 0 && document.activeElement.scrollLeft, { message: '→ scrolls the box' });
    assert.ok(moved > 0);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth || scrollX !== 0), false, 'the page stays put');
    await page.press('ArrowLeft');
    await page.press('ArrowLeft');
    await page.waitFor(() => document.activeElement.scrollLeft === 0, { message: '← scrolls back' });
    assertNoJsErrors(page);
  });

  test('print: the box never cuts the table (overflow visible, cells wrap with no 8em), rows are not split, the header row repeats, a heading stays with what follows', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await blankPage(fresh, t, PHONE);
    await draw(page, textOn(740));
    await page.send('Emulation.setEmulatedMedia', { media: 'print' });
    const p = await page.evaluate(() => {
      const md = document.querySelector('#md-host .md');
      const box = md.querySelector('.md-table');
      const cs = (el) => getComputedStyle(el);
      const td = md.querySelector('td');
      return {
        overflow: cs(box).overflowX, tdMin: cs(td).minWidth, wrap: cs(td).overflowWrap, space: cs(td).whiteSpace,
        thead: cs(md.querySelector('thead')).display, row: cs(md.querySelector('tbody tr')).breakInside,
        fits: md.querySelector('table').getBoundingClientRect().width <= md.getBoundingClientRect().width + 0.5,
        cut: box.scrollWidth > box.clientWidth + 1,
      };
    });
    await draw(page, '# Head\ntext');
    const head = await page.evaluate(() => getComputedStyle(document.querySelector('#md-host h3')).breakAfter);
    await page.send('Emulation.setEmulatedMedia', { media: '' });
    assert.deepEqual(p, { overflow: 'visible', tdMin: '0px', wrap: 'anywhere', space: 'pre-wrap', thead: 'table-header-group', row: 'avoid', fits: true, cut: false });
    assert.equal(head, 'avoid');
    assertNoJsErrors(page);
  });

  // Review of P5 (11 Nov 2026): the PDF report's own heading rules (#print-report h1 / h2 / h3: the 8pt capitals label,
  // the serif titles) outweigh .md's, so a "#" drawn there (an h3 by default) printed as a small uppercase label below
  // its own "##". They now leave an AI text alone; the report's own headings keep their look.
  test('print inside the PDF report (#print-report, html.print-report): the AI\'s headings keep their own look (no capitals, the serif, # ≥ ## ≥ ### ≥ ####) at headBase 3, 2 and 1; the report\'s label and titles are unchanged', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await blankPage(fresh, t);
    const src = '# One\n\ntext\n\n## Two\n\ntext\n\n### Three\n\ntext\n\n#### Four\n\ntext';
    await page.evaluate(async (texts) => {
      const { mdView } = await import('/admin/app.js');
      const { mdBlocks } = await import('/admin/texts.js');
      const el = (tag, cls, s) => { const x = document.createElement(tag); if (cls) x.className = cls; if (s) x.textContent = s; return x; };
      const report = el('section');
      report.id = 'print-report';
      // As buildReport draws one answer: the question as the title, the answer's head, the label, the text.
      const answer = el('section', 'pr-answer pr-single');
      answer.append(el('h1', 'pr-question', 'Question'), el('h2', null, 'Answer 1 of 1'), el('h3', null, 'Full answer'));
      for (const [s, headBase] of texts) {
        const box = el('div', 'pr-text');
        box.append(mdView(mdBlocks(s), { headBase }));
        answer.append(box);
      }
      report.append(answer);
      document.body.append(report);
      document.documentElement.classList.add('print-report');
    }, [[textOn(1049), 3], [src, 3], [src, 2], [src, 1]]);
    await page.send('Emulation.setEmulatedMedia', { media: 'print' });
    const r = await page.evaluate(() => {
      const cs = (el) => getComputedStyle(el);
      const mds = [...document.querySelectorAll('#print-report .md')];
      return {
        shown: cs(document.getElementById('print-report')).display,
        heads: mds.map((md) => [...md.querySelectorAll('h1, h2, h3, h4, h5, h6')].map((x) => ({
          tag: x.tagName.toLowerCase(), cls: x.className, transform: cs(x).textTransform, spacing: cs(x).letterSpacing,
          family: cs(x).fontFamily, weight: cs(x).fontWeight, size: parseFloat(cs(x).fontSize),
        }))),
        para: parseFloat(cs(mds[1].querySelector('p')).fontSize),
        own: ['.pr-question', '.pr-answer > h2', '.pr-answer > h3'].map((sel) => {
          const x = document.querySelector(`#print-report ${sel}`);
          return [cs(x).textTransform, cs(x).fontFamily.split(',')[0], Math.round(parseFloat(cs(x).fontSize) * 0.75 * 10) / 10];
        }),
      };
    });
    await page.send('Emulation.setEmulatedMedia', { media: '' });
    await page.evaluate(() => { document.documentElement.classList.remove('print-report'); document.getElementById('print-report').remove(); });
    assert.equal(r.shown, 'block', 'the report is what prints');
    assert.deepEqual(r.heads.slice(1).map((hs) => hs.map((x) => x.tag)), [['h3', 'h4', 'h5', 'h6'], ['h2', 'h3', 'h4', 'h5'], ['h1', 'h2', 'h3', 'h4']]);
    const all = r.heads.flat();
    assert.equal(all.length, 19 + 12);
    for (const x of all) {
      assert.deepEqual([x.transform, x.spacing, x.weight], ['none', 'normal', '700'], `${x.tag}.${x.cls}: as the AI wrote it, bold`);
      assert.match(x.family, /Georgia/, `${x.tag}.${x.cls}: the serif`);
    }
    for (const hs of r.heads.slice(1)) {
      const sizes = hs.map((x) => x.size);
      assert.deepEqual(sizes, [...sizes].sort((a, b) => b - a), `by the AI's level, whatever the tag (${hs.map((x) => `${x.tag} ${x.size}`).join(', ')})`);
      assert.ok(sizes[0] > sizes[1] && sizes[0] > r.para, `"#" is the largest, above its "##" and its text (${sizes[0]} > ${sizes[1]}, ${r.para})`);
    }
    // The report's own: the question 18pt and the answer's head 13pt in Georgia (.pr-single), the label 8pt capitals.
    assert.deepEqual(r.own, [['none', 'Georgia', 18], ['none', 'Georgia', 13], ['uppercase', 'system-ui', 8]]);
    assertNoJsErrors(page);
  });
});
