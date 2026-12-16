// ТЗ v5 E: the answer popup copies what it shows and searches its full answer. "Copy list" (until build 55-39 P2 "Copy
// summary": owner's questions 15/16 of 13 Nov 2026; its words "List copied.") and "Copy answer" sit on
// the right of the columns' titles and write plain text through navigator.clipboard.writeText (stubbed here, the
// exact text checked), say "Copied" for 2 s and tell screen readers; without a clipboard, or when it refuses, the text
// is selected for the reader instead. The search row under "Full answer" marks matches (two characters or more, any
// case, typographic quotes as plain ones, across bold), counts "2 of 5", steps with Enter / Shift+Enter and ‹ ›, keeps
// its query from answer to answer, lives with the jump to a mention, and Esc in it clears it before anything else.
// None of it sends a request. Data: the owner's WOLK (tests/e2e/wolk.js), its latest ChatGPT answer 9979.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, TEST_TIMEOUT } from './fixture.js';
import { apiCalls, readDialog, dialogGone } from './ui.js';
import { wolkPage, detailOf, PHONE } from './wolk.js';
import { WOLK_CHATGPT } from './chart-geometry.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const apiCount = (page) => page.requests.filter((r) => r.url.includes('/api/')).length;
const LATEST = WOLK_CHATGPT.at(-1); // 9979, 22 Oct 2026 01:01 BST, named 1st

// What the popup shows for 9979 (detailOf), as the two links copy it.
const SUMMARY = [
  'WOLK · cheesecake',
  '“Where can I get the best cheesecake in London?”',
  'ChatGPT (gpt-4o) · 22 Oct 2026, 01:01 (BST)',
  'Your business was named 1st',
  '',
  'Businesses named (4)',
  '1. WOLK (your business)',
  '   “Creamy Basque cheesecake.”',
  "2. Gail's Bakery",
  '   “Light, airy and famous for it.”',
  '3. Crosstown',
  '   “A good choice in the City.”',
  '– Pret (not ranked)',
  '   “Handy for a quick slice.”',
].join('\n');
const PLAIN = [
  'Here are some places.',
  '',
  "Gail's Bakery — Light, airy and famous for it.",
  'Crosstown — A good choice in the City.',
  'Pret — Handy for a quick slice.',
  'WOLK — Creamy Basque cheesecake.',
].join('\n');

// A full answer to search: "basque" five times (one in capitals), "Gail's" with a typographic and a plain quote,
// "Bakery" once across the edge of a bold piece.
const SEARCH_TEXT = [
  '## Cheesecake in London',
  '',
  'Gail’s Bakery is light and “airy”, not Basque.',
  '',
  "- **Gail's Bak**ery: a Basque slice.",
  '- **WOLK**: creamy Basque cheesecake — the best basque in town.',
  '- Crosstown: a BASQUE bake.',
].join('\n');
// Build 55-37 (owner's decision 78, second step): the popup draws the Markdown (mdView, line mode): the heading an h4,
// the bullets a real list whose markers draw "•" (each item's line carries it as data-mark, for findMention), so a
// line's text is its words alone; every line a span (in its p, or in its item's p), the heading the h4 itself.
const LINES = ['Cheesecake in London', 'Gail’s Bakery is light and “airy”, not Basque.', "Gail's Bakery: a Basque slice.",
  'WOLK: creamy Basque cheesecake — the best basque in town.', 'Crosstown: a BASQUE bake.'];
const LINE_TAGS = [['H4', null], ['SPAN', null], ['SPAN', '•'], ['SPAN', '•'], ['SPAN', '•']];
const searchDetail = (text = SEARCH_TEXT) => (id) => (id !== LATEST.id ? null : {
  status: 200,
  body: {
    ...detailOf(LATEST), response_text: text,
    mentions: [
      { id: 1, position: 1, context: 'creamy Basque cheesecake', recognized: { id: 70, title: 'WOLK' } },
      { id: 2, position: 2, context: 'a Basque slice', recognized: { id: 501, title: "Gail's Bakery" } },
      { id: 3, position: 3, context: 'a BASQUE bake', recognized: { id: 503, title: 'Crosstown' } },
    ],
  },
});

const openLatest = async (page) => {
  await page.click('#latest-action');
  const d = await readDialog(page);
  page.requests.length = 0;
  return d;
};
// The clipboard as the page sees it: `writes` collects what writeText got; 'reject' refuses, 'none' takes it away.
const stubClipboard = (page, mode = 'ok') => page.evaluate((m) => {
  window.__writes = [];
  if (m === 'none') { Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true }); return; }
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: (t) => { window.__writes.push(t); return m === 'ok' ? Promise.resolve() : Promise.reject(new Error('denied')); } },
  });
}, mode);
const writes = (page) => page.evaluate(() => window.__writes);
const copyNow = (page) => page.evaluate(() => {
  const d = document.querySelector('dialog.answer-dialog');
  const b = (sel) => d.querySelector(sel);
  return {
    labels: [b('.copy-summary').textContent, b('.copy-answer').textContent],
    widths: [b('.copy-summary').getBoundingClientRect().width, b('.copy-answer').getBoundingClientRect().width],
    disabled: [b('.copy-summary'), b('.copy-answer'), b('.find-input')].map((e) => e.getAttribute('aria-disabled')),
    status: b('#answer-status').textContent,
    notes: [...d.querySelectorAll('.copy-note')].map((n) => [n.closest('.answer-col').classList.contains('answer-col-list') ? 'list' : 'text', n.textContent]),
    box: (() => {
      const t = b('textarea.copy-fallback');
      return t && { value: t.value, readOnly: t.readOnly, rows: t.rows, focused: document.activeElement === t, sel: [t.selectionStart, t.selectionEnd],
        afterHead: t.previousElementSibling?.classList.contains('copy-note') && t.previousElementSibling.previousElementSibling?.classList.contains('col-head') };
    })(),
    selection: (() => {
      const s = getSelection();
      const full = b('.answer-full');
      return s && s.rangeCount ? { text: s.toString().length > 0, inAnswer: full.contains(s.anchorNode) && s.containsNode(full.querySelector('.answer-text'), true) } : null;
    })(),
  };
});
const findNow = (page) => page.evaluate(() => {
  const d = document.querySelector('dialog.answer-dialog');
  if (!d?.open) return { open: false };
  const marks = [...d.querySelectorAll('mark.find-hit')];
  const cur = marks.filter((m) => m.classList.contains('is-current'));
  const col = d.querySelector('.answer-col-text');
  const box = (getComputedStyle(col).overflowY === 'auto' ? col : d).getBoundingClientRect();
  const r = cur[0]?.getBoundingClientRect();
  return {
    open: true,
    value: d.querySelector('.find-input').value,
    count: d.querySelector('#find-count').textContent,
    marks: marks.map((m) => [Number(m.dataset.i), m.textContent, m.parentElement.tagName]),
    current: cur.map((m) => m.textContent),
    curLine: cur[0] ? [...d.querySelectorAll('.answer-line')].indexOf(cur[0].closest('.answer-line')) : null,
    inView: r ? r.top >= box.top + 40 && r.bottom <= box.bottom : null,
    focus: document.activeElement?.classList.contains('find-input') ? 'search' : document.activeElement?.className ?? null,
    hit: [...d.querySelectorAll('.answer-line.is-hit')].map((l) => [...d.querySelectorAll('.answer-line')].indexOf(l)),
    pos: d.querySelector('#answer-pos .pos-text')?.textContent ?? null,
    steps: [...d.querySelectorAll('.find-step')].map((b) => b.getAttribute('aria-disabled')),
  };
});
const typeFind = (page, text) => page.type('dialog .find-input', text);
const setFind = async (page, text) => {
  await page.evaluate(() => { const i = document.querySelector('dialog .find-input'); i.value = ''; i.focus(); });
  await page.send('Input.insertText', { text });
};

e2eSuite('e2e: copy and search in the answer popup (ТЗ v5 E)', (fresh) => {
  test('E.1 copy: the exact summary and answer text through navigator.clipboard.writeText, "Copied" for 2 s at the same width, said to screen readers; no request, none on hover or focus', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t);
    const d = await openLatest(page);
    assert.equal(d.textTitle, 'Full answer', 'the column titles keep their own text');
    assert.equal(d.listTitle, 'Businesses named (4)');
    await stubClipboard(page);
    const before = await copyNow(page);
    assert.deepEqual(before.labels, ['Copy list', 'Copy answer']);
    assert.deepEqual(before.disabled, ['false', 'false', 'false']);
    // Hover and focus on the links and the search send nothing.
    for (const sel of ['.copy-summary', '.copy-answer', '.find-input', '.find-next']) {
      const at = await page.evaluate((s) => { const r = document.querySelector(`dialog ${s}`).getBoundingClientRect(); return { x: r.left + 4, y: r.top + 4 }; }, sel);
      await page.hoverAt(at.x, at.y);
      await page.evaluate((s) => document.querySelector(`dialog ${s}`).focus(), sel);
    }
    await page.click('dialog .copy-summary');
    await page.waitFor(() => document.querySelector('dialog .copy-summary').textContent === 'Copied', { message: 'Copied' });
    const one = await copyNow(page);
    assert.deepEqual(await writes(page), [SUMMARY]);
    assert.equal(one.status, 'List copied.');
    assert.ok(Math.abs(one.widths[0] - before.widths[0]) < 0.5, `the link keeps its width (${before.widths[0]} → ${one.widths[0]})`);
    assert.deepEqual(one.notes, []);
    await page.click('dialog .copy-answer');
    await page.waitFor(() => document.querySelector('dialog .copy-answer').textContent === 'Copied', { message: 'Copied (answer)' });
    const two = await copyNow(page);
    assert.deepEqual(await writes(page), [SUMMARY, PLAIN]);
    assert.equal(two.status, 'Answer copied.');
    assert.equal(two.labels[0], 'Copy list', 'one "Copied" at a time');
    assert.ok(Math.abs(two.widths[1] - before.widths[1]) < 0.5);
    // The copied answer is the text on screen, line by line.
    const shown = await page.evaluate(() => [...document.querySelectorAll('dialog .answer-line')].map((l) => l.textContent));
    assert.deepEqual(PLAIN.split('\n').filter(Boolean), shown);
    await sleep(2300);
    assert.deepEqual((await copyNow(page)).labels, ['Copy list', 'Copy answer'], 'back after 2 s');
    assert.equal(apiCount(page), 0, 'copying, hovering and focusing send nothing');
    assertNoJsErrors(page);
  });

  test('E.1 the links wait (aria-disabled) while an answer loads and copy nothing; the new answer is what they copy then', { timeout: TEST_TIMEOUT }, async (t) => {
    let hold = null;
    const { page } = await wolkPage(fresh, t, {
      detail: async (id) => { if (id === 9978 && hold) await hold; return null; },
    });
    await openLatest(page);
    await stubClipboard(page);
    let release;
    hold = new Promise((r) => { release = r; });
    await page.click('dialog .nav-prev');
    await page.waitFor(() => document.querySelector('dialog .answer-cols')?.getAttribute('aria-busy') === 'true', { message: 'loading' });
    const busy = await copyNow(page);
    assert.deepEqual(busy.disabled, ['true', 'true', 'true'], 'both links and the search wait');
    await page.evaluate(() => { document.querySelector('dialog .copy-summary').click(); document.querySelector('dialog .copy-answer').click(); });
    await sleep(200);
    assert.deepEqual(await writes(page), [], 'nothing copied before the answer is there');
    release();
    await page.waitFor(() => document.querySelector('dialog .answer-cols')?.getAttribute('aria-busy') !== 'true', { message: 'loaded' });
    assert.deepEqual((await copyNow(page)).disabled, ['false', 'false', 'false']);
    await page.click('dialog .copy-summary');
    await page.waitFor(() => document.querySelector('dialog .copy-summary').textContent === 'Copied', { message: 'Copied' });
    assert.match((await writes(page))[0], /^WOLK · cheesecake\n.*\nChatGPT \(gpt-4o\) · 21 Oct 2026, 22:45 \(BST\)\n/s, 'the answer now open');
    assert.deepEqual(apiCalls(page, 'GET').map((c) => c.path), ['/analytics_data/9978.json'], 'only the move loaded');
    assertNoJsErrors(page);
  });

  test('E.1 without a clipboard, or when it refuses: the answer is selected in place, the summary in a read-only box under its title, each with its line; gone with the next answer', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t);
    await openLatest(page);
    await stubClipboard(page, 'none');
    await page.click('dialog .copy-answer');
    await page.waitFor(() => document.querySelector('dialog .copy-note'), { message: 'answer note' });
    const a = await copyNow(page);
    assert.deepEqual(a.notes, [['text', "Couldn't copy. The answer is selected, so you can copy it yourself."]]);
    assert.deepEqual(a.selection, { text: true, inAnswer: true });
    assert.deepEqual(a.labels, ['Copy list', 'Copy answer'], 'no "Copied"');
    assert.equal(await page.evaluate(() => getSelection().toString().replace(/\n+/g, '\n').trim()), PLAIN.replace(/\n+/g, '\n'), 'the selection is the answer');
    await page.click('dialog .copy-summary');
    await page.waitFor(() => document.querySelector('dialog textarea.copy-fallback'), { message: 'summary box' });
    const s = await copyNow(page);
    assert.deepEqual(s.notes, [['list', "Couldn't copy. The summary is selected below, so you can copy it yourself."]]);
    assert.deepEqual(s.box, { value: SUMMARY, readOnly: true, rows: 6, focused: true, sel: [0, SUMMARY.length], afterHead: true });
    // A clipboard that refuses: the same.
    await page.evaluate(() => document.querySelector('dialog').focus());
    await stubClipboard(page, 'reject');
    await page.click('dialog .copy-summary');
    await sleep(200);
    assert.deepEqual(await writes(page), [SUMMARY], 'it was asked');
    const r = await copyNow(page);
    assert.equal(r.box?.value, SUMMARY);
    assert.equal(r.notes.length, 1);
    // Another answer: the box and the lines go.
    await page.click('dialog .nav-prev');
    await readDialog(page);
    await page.waitFor(() => document.querySelector('dialog .answer-cols')?.getAttribute('aria-busy') !== 'true', { message: 'loaded' });
    const after = await copyNow(page);
    assert.deepEqual([after.notes, after.box], [[], null]);
    assertNoJsErrors(page);
  });

  test('E.1/E.2 no full answer: "Copy answer" and the search row are not there; the summary still copies', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { detail: searchDetail('') });
    await openLatest(page);
    const v = await page.evaluate(() => {
      const d = document.querySelector('dialog.answer-dialog');
      const seen = (el) => !!el && el.getClientRects().length > 0;
      return { answer: seen(d.querySelector('.copy-answer')), find: seen(d.querySelector('.find-row')), summary: seen(d.querySelector('.copy-summary')), missing: d.querySelector('.answer-missing')?.textContent };
    });
    assert.deepEqual(v, { answer: false, find: false, summary: true, missing: "The full answer isn't available" });
    assertNoJsErrors(page);
  });

  test('E.2 search at 1280: from two characters, any case, quotes as plain ones, across bold; "1 of 5", Enter / Shift+Enter and ‹ › round; Esc clears (the DOM as it was), the next Esc closes; no request', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { detail: searchDetail() });
    await openLatest(page);
    const row = await page.evaluate(() => {
      const d = document.querySelector('dialog.answer-dialog');
      const i = d.querySelector('.find-input');
      return { type: i.type, label: i.getAttribute('aria-label'), placeholder: i.placeholder, live: d.querySelector('#find-count').getAttribute('aria-live'),
        steps: [...d.querySelectorAll('.find-step')].map((b) => [b.getAttribute('aria-label'), b.getAttribute('aria-disabled')]),
        width: i.getBoundingClientRect().width, height: i.getBoundingClientRect().height,
        lines: [...d.querySelectorAll('.answer-line')].map((l) => l.textContent),
        tags: [...d.querySelectorAll('.answer-line')].map((l) => [l.tagName, l.dataset.mark ?? null]),
        list: [...d.querySelectorAll('.answer-text ul > li')].length };
    });
    assert.deepEqual(row.lines, LINES);
    assert.deepEqual([row.tags, row.list], [LINE_TAGS, 3]);
    assert.deepEqual([row.type, row.label, row.placeholder, row.live], ['search', 'Search the full answer', 'Search', 'polite']);
    assert.deepEqual(row.steps, [['Previous match', 'true'], ['Next match', 'true']], 'nothing to step through yet');
    assert.deepEqual([Math.round(row.width), row.height], [280, 32]);
    const before = await page.evaluate(() => document.querySelector('dialog .answer-text').outerHTML);

    await typeFind(page, 'b');
    let f = await findNow(page);
    assert.deepEqual([f.count, f.marks.length], ['Type 2 or more letters', 0], 'one character finds nothing, and the count says why (review L1)');
    await page.send('Input.insertText', { text: 'asque' });
    f = await findNow(page);
    assert.equal(f.count, '1 of 5');
    assert.deepEqual(f.marks, [[0, 'Basque', 'SPAN'], [1, 'Basque', 'SPAN'], [2, 'Basque', 'SPAN'], [3, 'basque', 'SPAN'], [4, 'BASQUE', 'SPAN']]);
    assert.deepEqual([f.current, f.curLine, f.focus], [['Basque'], 1, 'search']);
    assert.deepEqual(f.steps, ['false', 'false']);
    const look = await page.evaluate(() => {
      const m = document.querySelector('dialog mark.find-hit.is-current'), o = document.querySelector('dialog mark.find-hit:not(.is-current)');
      return [getComputedStyle(m).backgroundColor, getComputedStyle(m).boxShadow, getComputedStyle(o).backgroundColor, getComputedStyle(o).boxShadow, getComputedStyle(m).color === getComputedStyle(m.parentElement).color];
    });
    assert.deepEqual(look, ['rgb(242, 223, 155)', 'rgb(20, 20, 19) 0px -2px 0px 0px inset', 'rgb(242, 223, 155)', 'none', true]);
    const walk = [];
    for (const [key, shift] of [['Enter'], ['Enter'], ['Enter', true], ['Enter', true], ['Enter', true], ['Enter']]) {
      await page.press(key, { shift: !!shift });
      f = await findNow(page);
      walk.push([f.count, f.curLine, f.inView, f.focus]);
    }
    assert.deepEqual(walk, [
      ['2 of 5', 2, true, 'search'], ['3 of 5', 3, true, 'search'], ['2 of 5', 2, true, 'search'],
      ['1 of 5', 1, true, 'search'], ['5 of 5', 4, true, 'search'], ['1 of 5', 1, true, 'search'],
    ], 'Enter forward, Shift+Enter back, round both ways; the focus stays in the field');
    await page.click('dialog .find-next');
    assert.equal((await findNow(page)).count, '2 of 5');
    await page.click('dialog .find-prev');
    await page.click('dialog .find-prev');
    assert.equal((await findNow(page)).count, '5 of 5');

    // Typographic quotes and dashes as plain ones; any case; a match across a bold edge is one match in two marks.
    await setFind(page, "GAIL'S");
    f = await findNow(page);
    assert.deepEqual([f.count, f.marks], ['1 of 2', [[0, 'Gail’s', 'SPAN'], [1, "Gail's", 'STRONG']]]);
    await setFind(page, '"airy", not');
    assert.equal((await findNow(page)).count, '1 of 1');
    await setFind(page, 'cheesecake - the');
    assert.equal((await findNow(page)).count, '1 of 1', 'an en/em dash found by "-"');
    await setFind(page, 'bakery');
    f = await findNow(page);
    assert.deepEqual([f.count, f.marks], ['1 of 2', [[0, 'Bakery', 'SPAN'], [1, 'Bak', 'STRONG'], [1, 'ery', 'SPAN']]]);
    await page.press('Enter');
    assert.deepEqual((await findNow(page)).current, ['Bak', 'ery'], 'both pieces are the current match');
    await setFind(page, 'zzz');
    f = await findNow(page);
    assert.deepEqual([f.count, f.marks.length, f.steps], ['No matches', 0, ['true', 'true']]);

    // Esc in the field with text clears the search, the popup stays; the answer's DOM is what it was.
    await setFind(page, 'bakery');
    await page.press('Escape');
    await sleep(150);
    f = await findNow(page);
    assert.deepEqual([f.open, f.value, f.count, f.marks.length, f.focus], [true, '', '', 0, 'search']);
    assert.equal(await page.evaluate(() => document.querySelector('dialog .answer-text').outerHTML), before, 'byte for byte');
    await page.press('Escape');
    await dialogGone(page);
    assert.equal(apiCount(page), 0, 'searching sends nothing');
    assertNoJsErrors(page);
  });

  test('E.2 with the jump to a mention; ←/→ in the field move the caret, not the answer; the query stays for the next answer (counted, none current until Enter; no scroll)', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { detail: searchDetail() });
    await openLatest(page);
    await typeFind(page, 'basque');
    // The mention's plate and the marks live together.
    await page.click('dialog .mention-jump');
    await page.waitFor(() => document.querySelector('dialog .answer-line.is-hit'), { message: 'jumped' });
    let f = await findNow(page);
    assert.deepEqual([f.hit, f.count, f.marks.length], [[3], '1 of 5', 5]);
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('dialog .answer-line.is-hit')).backgroundColor), 'rgb(228, 239, 236)', 'our plate');
    await page.evaluate(() => document.querySelector('dialog .find-input').focus());
    await page.press('Enter');
    f = await findNow(page);
    assert.deepEqual([f.hit, f.count, f.curLine], [[3], '2 of 5', 2], 'Enter keeps the plate');
    // ←/→ in the field: the caret moves, the answer stays.
    const caret0 = await page.evaluate(() => document.querySelector('dialog .find-input').selectionStart);
    await page.press('ArrowLeft');
    await page.press('ArrowLeft');
    await page.press('ArrowRight');
    await sleep(200);
    f = await findNow(page);
    assert.equal(f.pos, 'Answer 10 of 10 (latest) · 22 Oct, 01:01', 'still the latest answer');
    assert.equal(await page.evaluate(() => document.querySelector('dialog .find-input').selectionStart), caret0 - 1);
    assert.equal(apiCount(page), 0);
    // Another answer: the query stays, its matches are marked and counted (review L1: "1 match"), nothing scrolls; Enter
    // then shows the first.
    await page.click('dialog .nav-prev');
    await page.waitFor(() => document.querySelector('dialog .answer-cols')?.getAttribute('aria-busy') !== 'true'
      && document.querySelector('dialog #answer-pos .pos-text').textContent.startsWith('Answer 9 of 10'), { message: 'previous answer' });
    f = await findNow(page);
    assert.deepEqual([f.value, f.count, f.current, f.hit], ['basque', '1 match', [], []]);
    assert.deepEqual(await page.evaluate(() => [document.querySelector('dialog .answer-col-text').scrollTop, document.querySelector('dialog').scrollTop]), [0, 0]);
    await page.evaluate(() => document.querySelector('dialog .find-input').focus());
    await page.press('Enter');
    f = await findNow(page);
    assert.deepEqual([f.count, f.current], ['1 of 1', ['Basque']]);
    assert.deepEqual(apiCalls(page, 'GET').map((c) => c.path), ['/analytics_data/9978.json'], 'only the move loaded');
    assertNoJsErrors(page);
  });

  test('E.2 phone 375: the row scrolls with the sheet (not sticky), 44px targets, no sideways scroll; typed: "5 matches"; each Enter moves to a match and shows it under the sticky top', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { detail: searchDetail(), viewport: PHONE });
    await openLatest(page);
    const g = await page.evaluate(() => {
      const d = document.querySelector('dialog.answer-dialog');
      const r = (s) => d.querySelector(s).getBoundingClientRect();
      return {
        sideways: d.scrollWidth > d.clientWidth + 1, sticky: getComputedStyle(d.querySelector('.answer-col-text .col-head')).position,
        heights: ['.find-input', '.find-prev', '.find-next', '.copy-summary', '.copy-answer'].map((s) => Math.round(r(s).height)),
        right: Math.round(r('.find-next').right) <= innerWidth - 16, inputW: Math.round(r('.find-input').width),
      };
    });
    assert.deepEqual([g.sideways, g.sticky, g.right], [false, 'static', true], JSON.stringify(g));
    assert.ok(g.heights.every((x) => x >= 44), `44px targets: ${g.heights}`);
    assert.ok(g.inputW >= 150 && g.inputW <= 280, `the field ${g.inputW}`);
    await typeFind(page, 'basque');
    let f = await findNow(page);
    assert.deepEqual([f.count, f.current], ['5 matches', []], 'review L1: counted, none shown yet (the field stays in view)');
    await page.press('Enter');
    await sleep(700);
    f = await findNow(page);
    const under = await page.evaluate(() => {
      const m = document.querySelector('dialog mark.is-current').getBoundingClientRect();
      return m.top >= document.querySelector('dialog .dialog-top').getBoundingClientRect().bottom && m.bottom <= innerHeight;
    });
    assert.deepEqual([f.count, under, f.focus], ['1 of 5', true, 'search'], 'the first Enter shows the first match');
    await page.press('Enter');
    assert.equal((await findNow(page)).count, '2 of 5');
    // Two Esc right after each other (no time for timers between input events): the first clears, the second closes.
    await page.press('Escape');
    await page.press('Escape');
    await dialogGone(page);
    assert.equal(apiCount(page), 0);
    assertNoJsErrors(page);
  });
});
