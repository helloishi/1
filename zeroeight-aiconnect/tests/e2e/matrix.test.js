// ТЗ v5 C: "Compare all questions" — every question of the offer (paused ones too since 5 Nov 2026) against every active AI assistant, in a
// dialog. Loaded on the press only (never on hover or focus), one GET /analytics_data.json per pair not in memory, at
// most two at a time; progress and Cancel; Esc cancels a loading run first; Close and a route change stop the queue;
// a failure retries the failed pairs only. A cell puts its question and that one assistant on the page from memory.
// Data: the owner's WOLK (business WOLK, offer cheesecake, three questions, ChatGPT and Claude), tests/e2e/wolk.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, TEST_TIMEOUT } from './fixture.js';
import { chartQueries } from './ui.js';
import { pt } from './chart-geometry.js';
import { wolkPage, PHONE, SERIES, QUESTIONS, LLMS } from './wolk.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pairs = (page) => chartQueries(page).map((q) => `${q.question_id}:${q.llm_id}`);
const open = async (page) => {
  await page.click('.compare-all');
  await page.waitFor(() => document.querySelector('dialog.matrix-dialog')?.open, { message: 'matrix open' });
};
const loaded = (page) => page.waitFor(() => {
  const d = document.querySelector('dialog.matrix-dialog');
  return d && !d.querySelector('.matrix .is-loading') && !d.querySelector('.sheet-cancel');
}, { message: 'matrix loaded', timeout: 15000 });
// The dialog as read.
const readMatrix = (page) => page.evaluate(() => {
  const d = document.querySelector('dialog.matrix-dialog');
  if (!d) return null;
  const t = d.querySelector('table.matrix');
  return {
    modal: d.matches(':modal'),
    labelledBy: d.getAttribute('aria-labelledby'),
    title: d.querySelector('#matrix-title')?.textContent,
    context: d.querySelector('.sheet-context')?.textContent,
    bar: d.querySelector('.sheet-progress-text')?.textContent,
    barButtons: [...d.querySelectorAll('.sheet-progress-actions button')].map((b) => b.textContent),
    caption: t.querySelector('caption').textContent,
    captionSr: t.querySelector('caption').classList.contains('sr-only'),
    head: [...t.querySelectorAll('thead th')].map((th) => [th.getAttribute('scope'), th.textContent]),
    // 55-33: the totals ("All assistants" column, "All questions" row) are read apart, in `totals`.
    rows: [...t.querySelectorAll('tbody tr:not(.matrix-row-total)')].map((tr) => [tr.querySelector('th').getAttribute('scope'), tr.querySelector('th').textContent,
      ...[...tr.querySelectorAll('td:not(.matrix-total)')].map((td) => {
        const b = td.querySelector('button.cell');
        return b ? [...b.querySelectorAll('.cell-named, .cell-place')].map((e) => e.textContent).join(' / ') : td.querySelector('.cell-state, .cell-loading')?.textContent;
      })]),
    labels: [...t.querySelectorAll('button.cell')].map((b) => b.getAttribute('aria-label')),
    marks: [...t.querySelectorAll('.cell-mark')].map((m) => m.classList.contains('cell-mark-named') ? 'filled' : 'hollow'),
    // ТЗ v6 §2: each mark the column's assistant's shape (the cell's index in its row) and colour: fill or outline.
    markLook: [...t.querySelectorAll('button.cell')].map((b) => {
      const m = b.querySelector('.cell-mark');
      const s = getComputedStyle(m.querySelector('path'));
      const col = [...b.closest('tr').children].indexOf(b.closest('td'));
      return [col, m.getAttribute('class').match(/series-\d/)?.[0], m.classList.contains('cell-mark-named') ? s.fill : s.stroke,
        m.classList.contains('cell-mark-named') ? s.stroke : s.fill, (({ d }) => (/a/.test(d) ? 'circle' : /H/.test(d) ? 'square' : 'other'))({ d: m.querySelector('path').getAttribute('d') })];
    }),
    current: [...t.querySelectorAll('[aria-current="true"]')].map((e) => e.getAttribute('aria-label') || e.textContent),
    note: (() => { const n = d.querySelector('.matrix-note'); return n && !n.hidden ? n.textContent : null; })(),
    totals: {
      head: t.querySelector('thead th.matrix-total-head')?.textContent ?? null,
      byRow: [...t.querySelectorAll('tbody tr:not(.matrix-row-total)')].map((tr) => tr.querySelector('td.matrix-total')?.textContent ?? null),
      row: (() => { const tr = t.querySelector('tbody tr.matrix-row-total'); return tr ? [tr.querySelector('th').textContent, ...[...tr.querySelectorAll('td')].map((td) => td.textContent)] : null; })(),
      note: (() => { const n = d.querySelector('.matrix-totals-note'); return n && !n.hidden ? n.textContent : null; })(),
    },
    focus: document.activeElement === d ? 'dialog' : document.activeElement?.textContent ?? null,
  };
});

e2eSuite('e2e: compare all questions (ТЗ v5 C)', (fresh) => {
  test('C.1–C.3 owner: the link under the questions; hover and focus send nothing; the press opens the dialog and loads 7 pairs (the paused question\'s too), at most 2 at a time; exact cells', { timeout: TEST_TIMEOUT }, async (t) => {
    const track = { now: 0, max: 0, hold: 200 };
    const { page } = await wolkPage(fresh, t, { track });
    const link = await page.evaluate(() => {
      const b = document.querySelector('.compare-all');
      const col = b.closest('section.col');
      const r = b.getBoundingClientRect();
      return { tag: b.tagName, cls: b.className, text: b.textContent, col: col.querySelector('h2').id, afterList: b.previousElementSibling?.matches('button.edit-questions') && b.previousElementSibling.previousElementSibling?.matches('ul.switch-list'), x: r.left + r.width / 2, y: r.top + r.height / 2, h: r.height };
    });
    // Owner's decision of 5 Nov 2026 (55-30): under the questions "Create a question" first, then this link.
    assert.deepEqual([link.tag, link.cls, link.text, link.col, link.afterList], ['BUTTON', 'link col-link compare-all', 'Compare all questions', 'questions-title', true]);
    assert.ok(link.h >= 44, `a full tap target (${link.h})`);
    await page.hoverAt(link.x, link.y);
    await page.evaluate(() => document.querySelector('.compare-all').focus());
    await sleep(300);
    assert.deepEqual(page.requests.filter((r) => r.url.includes('/api/')).length, 0, 'hover and focus send nothing');
    await open(page);
    const first = await readMatrix(page);
    assert.equal(first.modal, true);
    assert.equal(first.labelledBy, 'matrix-title');
    assert.equal(first.focus, 'dialog', 'the focus on the dialog itself');
    assert.match(first.bar, /^Loading [2-8] of 8…$/);
    assert.deepEqual(first.barButtons, ['Cancel']);
    await loaded(page);
    const m = await readMatrix(page);
    assert.deepEqual(pairs(page).sort(), ['31:2', '32:1', '32:2', '33:1', '33:2', '34:1', '34:2'], 'the 7 pairs not in memory, each once (5 Nov 2026: the paused question 34 too)');
    assert.equal(track.max, 2, 'two at a time, never more');
    assert.equal(m.context, 'WOLK · cheesecake · All answers');
    assert.equal(m.title, 'Compare all questions');
    assert.deepEqual([m.caption, m.captionSr], ['How often each AI assistant named WOLK, by question', true]);
    assert.deepEqual(m.head, [['col', 'Question'], ['col', 'ChatGPT'], ['col', 'Claude'], ['col', 'All assistants']], '55-33: the totals\' column last');
    assert.deepEqual(m.rows, [
      ['row', 'Where can I get the best cheesecake in London?', 'Named in 9 of 10 / Usually 1st', 'Not named in any of 5'],
      ['row', 'Which bakery in Soho has a good Basque cheesecake?', 'Named in 3 of 5 / Usually 2nd · Best 1st', 'No answers yet'],
      ['row', 'Where to buy a whole cheesecake for a birthday?', 'No answers yet', 'Named in 1 of 2 / Not ranked'],
      ['row', 'An old question', 'Paused'],
    ], '5 Nov 2026: the paused question is the last row; loaded with no answers anywhere, one "Paused" across the assistants');
    assert.deepEqual(m.labels, [
      '“Where can I get the best cheesecake in London?”, ChatGPT: named in 9 of 10, usually 1st. Show on the chart',
      '“Where can I get the best cheesecake in London?”, Claude: not named in any of 5. Show on the chart',
      '“Which bakery in Soho has a good Basque cheesecake?”, ChatGPT: named in 3 of 5, usually 2nd, best 1st. Show on the chart',
      '“Where to buy a whole cheesecake for a birthday?”, Claude: named in 1 of 2, not ranked. Show on the chart',
    ]);
    assert.deepEqual(m.marks, ['filled', 'hollow', 'filled', 'filled'], 'filled only where the business was named');
    assert.deepEqual(m.markLook, [
      [1, 'series-1', 'rgb(81, 136, 205)', 'none', 'circle'], [2, 'series-2', 'rgb(210, 110, 0)', 'none', 'square'],
      [1, 'series-1', 'rgb(81, 136, 205)', 'none', 'circle'], [2, 'series-2', 'rgb(210, 110, 0)', 'none', 'square'],
    ], 'ChatGPT\'s circle in --series-1, Claude\'s square in --series-2; hollow: only the outline');
    assert.deepEqual(m.current, [m.labels[0]], 'the page\'s question × assistant is aria-current');
    assert.equal(m.note, "No answers yet: this AI assistant hasn't answered this question so far. Answers appear here as they come in.");
    assert.deepEqual([m.bar, m.barButtons], ['', []], 'all loaded: the progress line is empty');
    // Close: the focus back on the link; opening again sends nothing (all in memory) and shows no progress.
    await page.click('.matrix-dialog .dialog-close');
    await page.waitFor(() => !document.querySelector('dialog.matrix-dialog'), { message: 'closed' });
    assert.equal(await page.evaluate(() => document.activeElement?.classList.contains('compare-all')), true, 'the focus back on the link');
    page.requests.length = 0;
    await open(page);
    const again = await readMatrix(page);
    assert.deepEqual([again.bar, again.rows], ['', m.rows]);
    assert.deepEqual(pairs(page), [], 'from memory');
    assertNoJsErrors(page);
  });

  test('C.3 with two assistants on the page: 6 requests (the paused question\'s 2 too); both of the page\'s cells are current (review UX5)', { timeout: TEST_TIMEOUT }, async (t) => {
    const track = { now: 0, max: 0, hold: 150 };
    const { page } = await wolkPage(fresh, t, { track, query: '?place=12&llm=1,2' });
    await open(page);
    await loaded(page);
    assert.deepEqual(pairs(page).sort(), ['32:1', '32:2', '33:1', '33:2', '34:1', '34:2']);
    assert.ok(track.max <= 2, `≤ 2 at a time (${track.max})`);
    assert.equal((await readMatrix(page)).current.length, 2);
    assertNoJsErrors(page);
  });

  test('C.3 Cancel and Esc: the queue stops (no request after), the cells say "Not loaded", "Loaded k of 8." with "Load the rest" (focused), which loads only those; Esc then closes', { timeout: TEST_TIMEOUT }, async (t) => {
    const track = { now: 0, max: 0, hold: 700 };
    const { page } = await wolkPage(fresh, t, { track });
    await open(page);
    await page.waitFor(() => /^Loading/.test(document.querySelector('.sheet-progress-text')?.textContent), { message: 'loading' });
    await page.press('Escape'); // Esc while loading: Cancel, the dialog stays
    await sleep(100);
    const sent = pairs(page).length;
    assert.ok(sent >= 1 && sent <= 2, `the first two at most (${sent})`);
    let m = await readMatrix(page);
    assert.equal(await page.evaluate(() => !!document.querySelector('dialog.matrix-dialog')?.open), true, 'Esc while loading keeps the dialog');
    assert.match(m.bar, /^Loaded 1 of 8\.$/, 'only the page\'s own pair is loaded when it stopped');
    assert.deepEqual(m.barButtons, ['Load the rest']);
    assert.equal(m.focus, 'Load the rest', 'the new button takes the focus (it was on the dialog)');
    assert.equal(m.rows.flat().filter((c) => c === 'Not loaded').length, 7);
    await sleep(1600);
    assert.equal(pairs(page).length, sent, 'nothing more is sent after Cancel');
    m = await readMatrix(page);
    assert.match(m.bar, /^Loaded 1 of 8\.$/, 'answers on their way when it stopped land in memory and draw nothing');
    // Load the rest: only the pairs not in memory; the ones that were on their way come from memory.
    await page.press('Enter');
    await loaded(page);
    assert.equal(pairs(page).length, 7, `each pair asked once over the whole test (${pairs(page)})`);
    assert.equal(new Set(pairs(page)).size, 7);
    await page.press('Escape');
    await page.waitFor(() => !document.querySelector('dialog.matrix-dialog'), { message: 'Esc without loading closes' });
    assertNoJsErrors(page);
  });

  test('C.3 Close and leaving the screen stop the queue: no request after either', { timeout: TEST_TIMEOUT }, async (t) => {
    const track = { now: 0, max: 0, hold: 600 };
    const { page } = await wolkPage(fresh, t, { track });
    await open(page);
    await page.click('.matrix-dialog .sheet-cancel');
    await page.waitFor(() => document.querySelector('.sheet-progress-text')?.textContent.startsWith('Loaded'), { message: 'cancelled by the link' });
    await page.press('Enter'); // Load the rest
    await page.waitFor(() => document.querySelector('.sheet-progress-text')?.textContent.startsWith('Loading'), { message: 'loading again' });
    await page.click('.matrix-dialog .dialog-close');
    const n1 = pairs(page).length;
    await sleep(1500);
    assert.equal(pairs(page).length, n1, 'Close stops it');
    await open(page);
    await page.waitFor(() => document.querySelector('.sheet-progress-text')?.textContent.startsWith('Loading'), { message: 'loading a third time' });
    await page.evaluate(() => { history.pushState(null, '', '/admin/'); dispatchEvent(new PopStateEvent('popstate')); });
    await page.waitFor(() => !document.querySelector('dialog.matrix-dialog'), { message: 'the route change closed it' });
    const n2 = pairs(page).length;
    await sleep(1500);
    assert.equal(pairs(page).length, n2, 'a route change stops it');
    assert.ok(new Set(pairs(page)).size === pairs(page).length, 'never the same pair twice');
    assertNoJsErrors(page);
  });

  test('C.3 failures: the queue goes on; "2 of 8 couldn\'t be loaded." with Try again for the failed pairs only; status 0 adds the network line', { timeout: TEST_TIMEOUT }, async (t) => {
    let fail = { '32:1': { status: 500, body: {} }, '33:2': { fail: true } };
    const { page } = await wolkPage(fresh, t, {
      series: (q) => {
        const key = `${q.question_id}:${q.llm_id}`;
        if (fail[key]) { const out = fail[key]; delete fail[key]; return out; }
        return SERIES[key] ?? [];
      },
    });
    await open(page);
    await loaded(page);
    let m = await readMatrix(page);
    assert.equal(m.bar, "2 of 8 couldn't be loaded. Check your internet connection.");
    assert.deepEqual(m.barButtons, ['Try again']);
    assert.equal(m.focus, 'Try again');
    assert.deepEqual([m.rows[1][2], m.rows[2][3]], ["Couldn't load", "Couldn't load"]);
    page.requests.length = 0;
    fail = {};
    await page.press('Enter');
    await loaded(page);
    assert.deepEqual(pairs(page).sort(), ['32:1', '33:2'], 'only the failed pairs');
    m = await readMatrix(page);
    assert.deepEqual([m.bar, m.rows[1][2], m.rows[2][3]], ['', 'Named in 3 of 5 / Usually 2nd · Best 1st', 'Named in 1 of 2 / Not ranked']);
    assertNoJsErrors(page);
  });

  test('C.4 a cell: the dialog closes, its question and that one assistant (from two) are on the page from memory; the address follows; the focus on step 4\'s title; the period stays', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { query: '?place=12&llm=1,2' });
    await open(page);
    await loaded(page);
    page.requests.length = 0;
    await page.click('.matrix button.cell[aria-label^="“Which bakery"]');
    await page.waitFor(() => !document.querySelector('dialog.matrix-dialog') && document.querySelector('#chart-standfirst'), { message: 'one assistant on the page' });
    const r = await page.evaluate(() => ({
      search: location.search,
      pressed: [...document.querySelectorAll('[data-focus^="question-"], [data-focus^="llm-"]')].filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.dataset.focus),
      finding: document.querySelector('#chart-standfirst').textContent,
      focus: document.activeElement?.id,
      top: document.querySelector('#chart-title').getBoundingClientRect().top,
    }));
    assert.equal(r.search, '?place=12&offering=5&question=32&llm=1');
    assert.deepEqual(r.pressed, ['question-32', 'llm-1']);
    assert.equal(r.finding, 'ChatGPT named WOLK in 3 of its 5 answers to this question.');
    assert.equal(r.focus, 'chart-title');
    assert.ok(r.top >= 0 && r.top < 900, 'in view');
    assert.equal(page.requests.filter((q) => q.url.includes('/api/')).length, 0, 'no request');
    assertNoJsErrors(page);
  });

  test('C.2 with a period: the context says it, cells count the period\'s answers, an empty one says "No answers in this period"', { timeout: TEST_TIMEOUT }, async (t) => {
    const ago = (d) => new Date(Date.now() - d * 864e5).toISOString();
    const recent = { '31:1': [pt(9001, ago(20), 1, 1), pt(9002, ago(3), 2, 1), pt(9003, ago(1), null, 0)], '31:2': [pt(9011, ago(12), null, 0)],
      '32:1': [pt(9021, ago(2), 1, 1)], '32:2': [], '33:1': [], '33:2': [] };
    const { page } = await wolkPage(fresh, t, { query: '?place=12&llm=1&period=7', series: (q) => recent[`${q.question_id}:${q.llm_id}`] ?? [] });
    await open(page);
    await loaded(page);
    const m = await readMatrix(page);
    assert.equal(m.context, 'WOLK · cheesecake · Last 7 days');
    assert.deepEqual(m.rows.map((r) => r.slice(2)), [
      ['Named in 1 of 2 / Best 2nd', 'No answers in this period'],
      ['Named in its only answer / Best 1st', 'No answers yet'],
      ['Asked tonight'], // owner's decisions of 29 Oct 2026: an active row with no answer at all, one cell across
      ['Paused'], // 5 Nov 2026: the paused question, loaded, no answer at all: one cell across
    ]);
    assertNoJsErrors(page);
  });

  test('C.2 phone 375: a block per question, a row per assistant (its name on the left), each a button ≥ 44px; no sideways scroll; Tab reaches the cells in order', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { viewport: PHONE });
    await open(page);
    await loaded(page);
    const r = await page.evaluate(() => {
      const d = document.querySelector('dialog.matrix-dialog');
      const dr = d.getBoundingClientRect();
      const cells = [...d.querySelectorAll('button.cell')];
      return {
        sheet: [dr.left, dr.top, dr.width, dr.height],
        heads: getComputedStyle(d.querySelector('thead')).position,
        cells: cells.map((b) => {
          const who = b.querySelector('.cell-who');
          const named = b.querySelector('.cell-named');
          return { h: b.getBoundingClientRect().height, who: who.textContent, whoShown: getComputedStyle(who).display !== 'none', left: who.getBoundingClientRect().right <= named.getBoundingClientRect().left };
        }),
        wide: d.scrollWidth <= d.clientWidth,
        stacked: (() => { const th = d.querySelector('tbody th'); const td = d.querySelector('tbody td'); return td.getBoundingClientRect().top >= th.getBoundingClientRect().bottom - 1; })(),
      };
    });
    assert.deepEqual(r.sheet, [0, 0, 375, 812], 'a full-screen sheet');
    assert.equal(r.heads, 'absolute', 'the column heads are read, not shown');
    assert.ok(r.stacked, 'the question over its assistants');
    for (const c of r.cells) {
      assert.ok(c.h >= 44, `≥ 44px (${c.h})`);
      assert.ok(c.whoShown && c.left, `${c.who} on the left of its cell`);
    }
    assert.ok(r.wide, 'no sideways scroll');
    // Keyboard: Tab from the dialog goes Close, then the cells in reading order.
    await page.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Close');
    await page.press('Tab');
    assert.match(await page.evaluate(() => document.activeElement.getAttribute('aria-label')), /^“Where can I get the best cheesecake in London\?”, ChatGPT:/);
    await page.press('Tab');
    assert.match(await page.evaluate(() => document.activeElement.getAttribute('aria-label')), /^“Where can I get the best cheesecake in London\?”, Claude:/);
    await page.press('Enter');
    await page.waitFor(() => !document.querySelector('dialog.matrix-dialog') && /llm=2$/.test(location.search), { message: 'Enter on a cell picks it' });
    assertNoJsErrors(page);
  });

  test('C.1: the link only with something to compare — two questions or two assistants', { timeout: TEST_TIMEOUT }, async (t) => {
    const one = [{ id: 1, active: true, model: 'gpt-4o', provider: 'openai' }];
    // 5 Nov 2026: a paused question counts (it is loaded and charted like an active one).
    for (const [llms, questions, want] of [[one, QUESTIONS, true], [LLMS, [QUESTIONS[0]], true], [one, [QUESTIONS[0], QUESTIONS[3]], true], [one, [QUESTIONS[0]], false]]) {
      const { page } = await wolkPage(fresh, t, { llms, questions });
      assert.equal(await page.evaluate(() => !!document.querySelector('.compare-all')), want, `${llms.length} assistant(s), ${questions.length} question(s)`);
      assertNoJsErrors(page);
      await page.close();
    }
  });
});
