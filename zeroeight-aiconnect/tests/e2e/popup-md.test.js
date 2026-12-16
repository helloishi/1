// Owner's decision 78, second step (package P13 of build 55-37; contract c:740, c:751): the answer popup, its PDF and
// "Copy answer" on the Markdown view. The full answer is drawn by mdView in line mode (answerText in app.js): a real
// table (thead / tbody, th scope=col, in its own box that scrolls sideways), headings by the AI's level under the
// column's h3 "Full answer" (# → h4), lists with the AI's own numbers, every line one .answer-line, each table row
// too. The jump to a mention highlights the row or the line that names it, "your business" in the accent; the search
// marks inside the cells, cell by cell (a match never runs from one cell into the next); Copy answer writes
// plainAnswer() (a row a line, its cells joined by " · ", items after their markers); the PDF prints the real table,
// rows never split, the header repeated, the cells wrapped to the page. None of it sends a request. The texts are
// the contract's answers 90 (c:740) and 89 (c:751), read verbatim by line number; data: the owner's WOLK
// (tests/e2e/wolk.js), its latest ChatGPT answer 9979 (named 1st), its business named as the sample's hotel.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { e2eSuite, assertNoJsErrors, TEST_TIMEOUT } from './fixture.js';
import { readDialog } from './ui.js';
import { wolkPage, detailOf, PHONE } from './wolk.js';
import { WOLK_CHATGPT } from './chart-geometry.js';

const { plainAnswer } = await import(new URL('../../ai-connect/texts.js', import.meta.url).href);
const C = fs.readFileSync(new URL('../../ai-connect/ai-connect-api-v2-contract-2.0.0-202612111640.txt', import.meta.url), 'utf8').split('\n');
const textOn = (n) => JSON.parse(`{${C[n - 1].replace(/,$/, '')}}`).response_text; // 1.5.1: a responses row's text line ends with ","
const T324 = textOn(740);
const T334 = textOn(751);
const LATEST = WOLK_CHATGPT.at(-1); // 9979, named 1st: its position-1 mention is "your business"
const apiCount = (page) => page.requests.filter((r) => r.url.includes('/api/')).length;
// The lines Copy answer writes, as the popup's lines read (a nested item's indent is no text of its line).
const copyLines = (src) => plainAnswer(src).split('\n').filter(Boolean).map((l) => l.trimStart());

// c:740: Hyatt (ours, 1st) by its words in the table's first row, Swissôtel (2nd) by its words in the second row,
// Pullman (3rd) by its name alone: the line that bolds exactly that name, its own item "3." of the top-3 list.
const M324 = [
  { id: 1, position: 1, context: 'Один из лучших вариантов в центре: вид на Чёрное море и морской порт', recognized: { id: 70, category_id: 2, title: 'Hyatt Regency Sochi' } },
  { id: 2, position: 2, context: 'Курортный формат почти в центре: своя территория', recognized: { id: 71, category_id: 2, title: 'Swissôtel Resort Sochi Kamelia' } },
  { id: 3, position: 3, context: '', recognized: { id: 72, category_id: 2, title: 'Pullman Sochi Centre' } },
];
// c:751: Rodina (ours, 1st) and Hyatt (4th) by words in a nested bullet under their item, Swissôtel (2nd) by its name.
const M334 = [
  { id: 1, position: 1, context: 'Окружён субтропическим парком', recognized: { id: 80, category_id: 2, title: 'Rodina Grand Hotel & SPA' } },
  { id: 2, position: 2, context: '', recognized: { id: 81, category_id: 2, title: 'Swissôtel Resort Сочи Камелия' } },
  { id: 3, position: 4, context: 'Расположен рядом с портом и набережной.', recognized: { id: 82, category_id: 2, title: 'Hyatt Regency Сочи' } },
];
const detailWith = (text, mentions) => (id) => (id !== LATEST.id ? null : {
  status: 200, body: { ...detailOf(LATEST), response_text: text, mentions },
});
const HYATT = [{ id: 12, title: 'Hyatt Regency Sochi', category_id: 2 }];

const openLatest = async (page) => {
  await page.click('#latest-action');
  await readDialog(page);
  await page.waitFor(() => document.querySelector('dialog .answer-text > .md'), { message: 'the full answer drawn' });
  page.requests.length = 0;
};
// The full answer as drawn: each .answer-line read as findMention reads it (the item's marker, a row's cells joined by
// " · "), its tag, the table boxes, the headings, the numbered lists, and what no text of the AI should have.
const readMd = (page, root = 'dialog.answer-dialog .answer-col-text .answer-text > .md') => page.evaluate((sel) => {
  const md = document.querySelector(sel);
  const lines = [...md.querySelectorAll('.answer-line')];
  const lineText = (el) => [el.dataset.mark, el.tagName === 'TR' ? [...el.cells].map((c) => c.textContent).join(' · ') : el.textContent].filter(Boolean).join(' ');
  return {
    lang: md.getAttribute('lang'),
    lines: lines.map(lineText),
    tags: lines.map((l) => l.tagName),
    boxes: [...md.querySelectorAll('.md-table')].map((b) => ({
      role: b.getAttribute('role'), tabindex: b.getAttribute('tabindex'), label: b.getAttribute('aria-label'), lang: b.getAttribute('lang'),
      head: [...b.querySelectorAll('thead tr.answer-line > th')].map((th) => [th.textContent, th.getAttribute('scope')]),
      rows: b.querySelectorAll('tbody > tr.answer-line').length,
    })),
    headings: [...md.querySelectorAll('h1, h2, h3, h4, h5, h6')].map((el) => [el.tagName, el.className, el.textContent]),
    ordered: [...md.querySelectorAll('ol')].map((ol) => [...ol.children].map((li) => li.value)),
    bullets: md.querySelectorAll('ul > li').length,
    raw: /\|\s*:?-{3}|\*\*|(^|\n)#/.test(md.textContent),
    styled: md.querySelectorAll('[style]').length,
  };
}, root);
// The jump's highlight: per line its index, tag, marker, the number of the numbered item it is in (li value) and
// ours; the row's cells' plates and rules.
const hitNow = (page) => page.evaluate(() => {
  const d = document.querySelector('dialog.answer-dialog');
  const all = [...d.querySelectorAll('.answer-line')];
  const hits = all.filter((l) => l.classList.contains('is-hit'));
  const cs = (el) => getComputedStyle(el);
  return {
    at: hits.map((l) => all.indexOf(l)),
    tags: hits.map((l) => [l.tagName, l.dataset.mark ?? null, l.closest('ol > li')?.value ?? null]),
    ours: hits.map((l) => l.classList.contains('is-hit-ours')),
    text: hits.map((l) => l.textContent),
    focused: !!hits[0] && document.activeElement === hits[0],
    rowBg: hits[0]?.tagName === 'TR' ? cs(hits[0]).backgroundColor : null,
    cells: hits[0]?.tagName === 'TR' ? [...hits[0].cells].map((c) => [cs(c).backgroundColor, cs(c).boxShadow, cs(c).paddingLeft]) : null,
    lineBg: hits[0] && hits[0].tagName !== 'TR' ? cs(hits[0]).backgroundColor : null,
  };
});
const jump = async (page, name) => {
  await page.evaluate((n) => {
    document.querySelectorAll('[data-e2e-jump]').forEach((el) => el.removeAttribute('data-e2e-jump'));
    const b = [...document.querySelectorAll('dialog .mention-jump')].find((el) => el.firstChild.textContent === n);
    if (!b) throw new Error(`no jump for ${n}`);
    b.setAttribute('data-e2e-jump', '1');
  }, name);
  await page.click('[data-e2e-jump]');
  await page.waitFor(() => document.querySelector('dialog .answer-line.is-hit'), { message: `the line of ${name}` });
};
const findNow = (page) => page.evaluate(() => {
  const d = document.querySelector('dialog.answer-dialog');
  const all = [...d.querySelectorAll('.answer-line')];
  const marks = [...d.querySelectorAll('mark.find-hit')];
  const cur = marks.filter((m) => m.classList.contains('is-current'));
  const r = cur[0]?.getBoundingClientRect();
  const box = cur[0]?.closest('.md-table')?.getBoundingClientRect();
  return {
    count: d.querySelector('#find-count').textContent,
    marks: marks.map((m) => [Number(m.dataset.i), m.textContent, m.parentElement.tagName, m.closest('td, th')?.cellIndex ?? null]),
    curLine: cur[0] ? all.indexOf(cur[0].closest('.answer-line')) : null,
    inBox: r && box ? r.left >= box.left - 0.5 && r.right <= box.right + 0.5 : null,
  };
});
const setFind = async (page, text) => {
  await page.evaluate(() => { const i = document.querySelector('dialog .find-input'); i.value = ''; i.focus(); });
  await page.send('Input.insertText', { text });
};
const stubClipboard = (page) => page.evaluate(() => {
  window.__writes = [];
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: (t) => { window.__writes.push(t); return Promise.resolve(); } } });
});
const noSideScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

e2eSuite('e2e: the answer popup on the Markdown view (owner\'s decision 78, second step)', (fresh) => {
  test('c:740 at 1280: the table drawn for real (header and 5 rows, each a line), the intro, items 1-3, 4 bullets; the business\'s row highlighted in the accent, another\'s in the plate, a name alone finds its own item "3."; no request', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { places: HYATT, detail: detailWith(T324, M324) });
    await openLatest(page);
    const v = await readMd(page);
    assert.equal(v.lang, 'ru', 'the AI text in its language');
    assert.deepEqual(v.tags, ['SPAN', 'TR', 'TR', 'TR', 'TR', 'TR', 'TR', 'SPAN', 'SPAN', 'SPAN', 'SPAN', 'SPAN', 'SPAN', 'SPAN', 'SPAN', 'SPAN'],
      'the intro, the header row and 5 rows, the bold line, items 1-3, the hard-broken line, 4 bullets');
    assert.deepEqual(v.lines, copyLines(T324), 'each line as Copy answer writes it');
    assert.deepEqual(v.boxes, [{
      role: 'region', tabindex: '0', label: 'Table', lang: 'en',
      head: [['Отель', 'col'], ['Почему стоит рассмотреть', 'col'], ['Нюанс', 'col']], rows: 5,
    }]);
    assert.deepEqual([v.headings, v.ordered, v.bullets], [[], [[1, 2, 3]], 4]);
    assert.deepEqual([v.raw, v.styled], [false, 0], 'no "|---|", ** or # shown; no style attribute');
    assert.equal(await noSideScroll(page), true);

    await jump(page, 'Hyatt Regency Sochi');
    let h = await hitNow(page);
    assert.deepEqual([h.at, h.tags, h.ours, h.focused], [[2], [['TR', null, null]], [true], true], 'the first body row, focused');
    assert.equal(h.rowBg, 'rgba(0, 0, 0, 0)', 'the plate is on the cells, not the row');
    assert.deepEqual(h.cells.map((c) => c[0]), Array(3).fill('rgb(228, 239, 236)'), 'ours: the accent tint on every cell');
    assert.match(h.cells[0][1], /rgb\(14, 107, 102\) 2px 0px 0px 0px inset/, 'the accent rule on the first cell');
    assert.deepEqual(h.cells.map((c) => c[1] === 'none'), [false, true, true]);
    assert.equal(h.cells[0][2], '12px', 'the first cell keeps the rule\'s room');
    await jump(page, 'Swissôtel Resort Sochi Kamelia');
    h = await hitNow(page);
    assert.deepEqual([h.at, h.ours], [[3], [false]], 'the second row');
    assert.deepEqual(h.cells.map((c) => c[0]), Array(3).fill('rgb(243, 236, 216)'), 'a pale newsprint plate');
    assert.match(h.cells[0][1], /rgb\(20, 20, 19\) 2px 0px 0px 0px inset/, 'an ink rule');
    assert.equal(await page.evaluate(() => document.querySelectorAll('dialog .answer-line.is-hit, dialog .is-hit-ours').length), 1, 'one place at a time');
    await jump(page, 'Pullman Sochi Centre');
    h = await hitNow(page);
    assert.deepEqual([h.at, h.tags, h.text], [[10], [['SPAN', '3.', 3]], ['Pullman Sochi Centre — если важна городская локация и панорамный вид.']],
      'its own item of the top-3 (bold exactly its name, numbered as its position), not the table row');
    assert.equal(h.lineBg, 'rgb(243, 236, 216)');
    assert.equal(await noSideScroll(page), true);
    assert.equal(apiCount(page), 0, 'drawing and jumping send nothing');
    assertNoJsErrors(page);
  });

  test('c:740 search: matches inside the cells (in bold too) counted and stepped with the lines; never from one cell into the next; Esc leaves the table as it was; Copy answer writes rows with " · "', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { places: HYATT, detail: detailWith(T324, M324) });
    await openLatest(page);
    const before = await page.evaluate(() => document.querySelector('dialog .answer-text').outerHTML);
    const n = plainAnswer(T324).match(/sea view/gi).length;
    assert.equal(n, 4);
    await setFind(page, 'sea VIEW');
    let f = await findNow(page);
    assert.equal(f.count, '1 of 4', 'two columns: the first match shown at once');
    assert.deepEqual(f.marks, [
      [0, 'Sea View', 'STRONG', 2], [1, 'Sea View', 'STRONG', 2], [2, 'Sea View', 'STRONG', null], [3, 'Sea View', 'STRONG', null],
    ], 'two in the first row\'s third cell (bold), two in the first bullet');
    assert.deepEqual([f.curLine, f.inBox], [2, true]);
    await page.press('Enter');
    assert.deepEqual([(await findNow(page)).count, (await findNow(page)).curLine], ['2 of 4', 2]);
    await page.press('Enter');
    f = await findNow(page);
    assert.deepEqual([f.count, f.curLine], ['3 of 4', 12], 'then the bullet');
    // A cell's words found in the cell; "5*" ends the first cell and "Один" starts the next: no match across them.
    await setFind(page, 'вид на Чёрное море');
    f = await findNow(page);
    assert.deepEqual([f.count, f.marks.map((m) => m.slice(2))], ['1 of 1', [['TD', 1]]]);
    assert.ok(await page.evaluate(() => document.querySelectorAll('dialog tbody tr')[0].textContent.includes('5*Один')), 'the row\'s text runs on');
    await setFind(page, '5*Один');
    assert.equal((await findNow(page)).count, 'No matches', 'a match never runs from one cell into the next');
    await setFind(page, 'Нюанс');
    assert.deepEqual((await findNow(page)).marks.map((m) => m.slice(2)), [['TH', 2]], 'the header row is searched too');
    await page.press('Escape');
    assert.equal(await page.evaluate(() => document.querySelector('dialog .answer-text').outerHTML), before, 'byte for byte');

    await stubClipboard(page);
    await page.click('dialog .copy-answer');
    await page.waitFor(() => document.querySelector('dialog .copy-answer').textContent === 'Copied', { message: 'Copied' });
    const [words] = await page.evaluate(() => window.__writes);
    assert.equal(words, plainAnswer(T324));
    assert.ok(words.includes('\nОтель · Почему стоит рассмотреть · Нюанс\nHyatt Regency Sochi 5* · Один из лучших'), 'a row a line, cells joined by " · "');
    assert.ok(words.includes('\n1. Hyatt Regency Sochi — самый сбалансированный вариант.\n2. '), 'items after their numbers');
    assert.doesNotMatch(words, /\||\*\*/);
    assert.equal(await page.evaluate(() => document.querySelector('#answer-status').textContent), 'Answer copied.');
    assert.equal(apiCount(page), 0, 'searching and copying send nothing');
    assertNoJsErrors(page);
  });

  test('c:751: # and ## as h4 and h5 under "Full answer" (each a line), numbered items 1-3, 4-6, 7 with their bullets; words in a nested bullet highlight that bullet, ours in the accent; a name alone finds its item "2."; Copy answer indents the bullets', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { places: HYATT, detail: detailWith(T334, M334) });
    await openLatest(page);
    const v = await readMd(page);
    assert.equal(v.lang, 'ru');
    assert.deepEqual(v.headings, [['H4', 'md-h1 answer-line', 'Spa-отели в центре Сочи с видом на море'], ['H5', 'md-h2 answer-line', 'Советы']]);
    assert.equal(await page.evaluate(() => document.querySelector('#answer-text-title').tagName), 'H3', 'the column\'s own head above them');
    assert.deepEqual(v.ordered, [[1, 2, 3], [4, 5, 6], [7]], 'the AI\'s own numbers, going on after the bold lines');
    assert.equal(v.bullets, 3 + 2 + 2 + 2 + 2 + 2 + 2 + 4, 'the nested bullets of items 1-7 and the four advice bullets');
    assert.deepEqual(v.lines, copyLines(T334));
    assert.deepEqual([v.boxes, v.raw, v.styled], [[], false, 0]);
    const look = await page.evaluate(() => {
      const [h1, h2] = document.querySelectorAll('dialog .answer-text h4, dialog .answer-text h5');
      const body = document.querySelector('dialog .answer-text p > .answer-line');
      const cs = (el) => getComputedStyle(el);
      return { weight: [cs(h1).fontWeight, cs(h2).fontWeight], sizes: [h1, h2, body].map((el) => parseFloat(cs(el).fontSize)),
        textLeft: [h1, body].map((el) => el.getBoundingClientRect().left + parseFloat(cs(el).paddingLeft)) };
    });
    assert.deepEqual(look.weight, ['700', '700']);
    assert.ok(look.sizes[0] > look.sizes[1] && look.sizes[1] > look.sizes[2], `# > ## > text (${look.sizes})`);
    assert.ok(Math.abs(look.textLeft[0] - look.textLeft[1]) < 0.5, 'a heading line\'s words start where the text\'s do');

    await jump(page, 'Rodina Grand Hotel & SPA');
    let h = await hitNow(page);
    assert.deepEqual([h.tags, h.ours, h.text], [[['SPAN', '•', 1]], [true], ['Один из самых роскошных отелей города. Окружён субтропическим парком, есть свой пляж.']]);
    assert.equal(h.lineBg, 'rgb(228, 239, 236)');
    await jump(page, 'Hyatt Regency Сочи');
    h = await hitNow(page);
    assert.deepEqual([h.tags, h.ours, h.text], [[['SPAN', '•', 4]], [false], ['Расположен рядом с портом и набережной.']], 'the bullet under item 4');
    await jump(page, 'Swissôtel Resort Сочи Камелия');
    h = await hitNow(page);
    assert.deepEqual([h.tags, h.text], [[['SPAN', '2.', 2]], ['Swissôtel Resort Сочи Камелия (Курортный проспект)']]);

    await stubClipboard(page);
    await page.click('dialog .copy-answer');
    await page.waitFor(() => document.querySelector('dialog .copy-answer').textContent === 'Copied', { message: 'Copied' });
    const [words] = await page.evaluate(() => window.__writes);
    assert.equal(words, plainAnswer(T334));
    assert.ok(words.startsWith('Spa-отели в центре Сочи с видом на море\n\nПремиум-сегмент\n\n1. Rodina Grand Hotel & SPA (ул. Виноградная)\n   • Один из самых роскошных'));
    assert.equal(apiCount(page), 0);
    assertNoJsErrors(page);
  });

  test('PDF (This answer) of c:740: the real table in the report (header and 5 rows), the same lines as on screen; in print its box never cuts it (cells wrap to the page, no 8em), rows are not split, the header row repeats; no plate room', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { places: HYATT, detail: detailWith(T324, M324) });
    await openLatest(page);
    await page.evaluate(() => { window.prints = []; window.print = () => { window.prints.push(document.title); }; });
    await page.click('dialog .pdf-button');
    await page.waitFor(() => !document.querySelector('#pdf-menu').hidden, { message: 'PDF menu' });
    await page.clickText('This answer', { within: '#pdf-menu button' });
    await page.waitFor(() => window.prints.length === 1, { message: 'print() called' });
    const v = await readMd(page, '#print-report .pr-text > .md');
    assert.deepEqual(v.lines, copyLines(T324), 'the report\'s lines are the popup\'s');
    assert.deepEqual(v.boxes.map((b) => [b.head, b.rows]), [[[['Отель', 'col'], ['Почему стоит рассмотреть', 'col'], ['Нюанс', 'col']], 5]]);
    assert.deepEqual([v.ordered, v.bullets, v.raw, v.styled], [[[1, 2, 3]], 4, false, 0]);
    assert.equal(await page.evaluate(() => document.querySelector('#print-report .pr-text').previousElementSibling.textContent), 'Full answer');
    await page.send('Emulation.setEmulatedMedia', { media: 'print' });
    const p = await page.evaluate(() => {
      const text = document.querySelector('#print-report .pr-text');
      const box = text.querySelector('.md-table');
      const cs = (el) => getComputedStyle(el);
      return {
        shown: cs(document.getElementById('print-report')).display,
        overflow: cs(box).overflowX,
        fits: box.querySelector('table').getBoundingClientRect().width <= text.getBoundingClientRect().width + 0.5,
        head: cs(box.querySelector('thead')).display,
        rows: [...new Set([...box.querySelectorAll('tr')].map((tr) => cs(tr).breakInside))],
        minWidth: [...new Set([...box.querySelectorAll('th, td')].map((c) => cs(c).minWidth))],
        firstPad: [...new Set([...box.querySelectorAll('tr > :first-child')].map((c) => cs(c).paddingLeft))],
        lines: [...new Set([...text.querySelectorAll('.answer-line')].map((l) => cs(l).breakInside))],
        uppercase: [...text.querySelectorAll('*')].some((el) => cs(el).textTransform === 'uppercase'),
      };
    });
    await page.send('Emulation.setEmulatedMedia', { media: '' });
    assert.deepEqual(p, {
      shown: 'block', overflow: 'visible', fits: true, head: 'table-header-group', rows: ['avoid'], minWidth: ['0px'], firstPad: ['0px'],
      lines: ['avoid'], uppercase: false,
    });
    assert.equal(apiCount(page), 0, 'This answer comes from memory');
    await page.evaluate(() => window.dispatchEvent(new Event('pointerdown')));
    assertNoJsErrors(page);
  });

  test('375: the c:740 table scrolls sideways in its own box, the page never does; a match in its last column is brought into the box\'s view; the business\'s row is highlighted and focused', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { places: HYATT, detail: detailWith(T324, M324), viewport: PHONE });
    // The sheet's scrolls are instant (a smooth one would still be moving the list under the next press).
    await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    await openLatest(page);
    const box = await page.evaluate(() => {
      const b = document.querySelector('dialog .answer-text .md-table');
      return { x: getComputedStyle(b).overflowX, scrolls: b.scrollWidth > b.clientWidth + 1, left: b.scrollLeft };
    });
    assert.deepEqual(box, { x: 'auto', scrolls: true, left: 0 });
    assert.equal(await noSideScroll(page), true);
    await setFind(page, 'уточнять состояние спа');
    let f = await findNow(page);
    assert.deepEqual([f.count, f.marks.map((m) => m.slice(2))], ['1 match', [['TD', 2]]], 'one column: counted, shown on Enter');
    await page.press('Enter');
    await page.waitFor(() => document.querySelector('dialog .answer-text .md-table').scrollLeft > 0, { message: 'the box scrolled to the match' });
    f = await findNow(page);
    assert.deepEqual([f.count, f.curLine], ['1 of 1', 6], 'the fifth row');
    await page.waitFor(() => {
      const m = document.querySelector('dialog mark.find-hit.is-current').getBoundingClientRect();
      const b = document.querySelector('dialog .answer-text .md-table').getBoundingClientRect();
      return m.left >= b.left - 0.5 && m.right <= b.right + 0.5;
    }, { message: 'the match inside the box\'s view' });
    await jump(page, 'Hyatt Regency Sochi');
    const h = await hitNow(page);
    assert.deepEqual([h.at, h.ours, h.focused], [[2], [true], true]);
    assert.equal(await noSideScroll(page), true, 'still no sideways scroll');
    assert.equal(apiCount(page), 0);
    assertNoJsErrors(page);
  });
});
