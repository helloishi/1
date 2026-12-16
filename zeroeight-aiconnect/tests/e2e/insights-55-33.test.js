// Owner's decisions of 9 Nov 2026 (build 55-33): the assistants' marks — a black-and-white letter in a circle, in our
// style (no brand logos: "Можно взять похожее или букву просто") — and the insights the page can count without the
// backend: the totals of "Compare all questions" (a column "All assistants", a row "All questions", the pairs where
// they meet) and "Named by k of n AI assistants" under a question in step 2. Both from memory only: no request.
// Data: the owner's WOLK (tests/e2e/wolk.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, TEST_TIMEOUT } from './fixture.js';
import { apiCalls, clickPoint, chartQueries } from './ui.js';
import { wolkPage, settled, PHONE, LLMS, LLMS3, SERIES } from './wolk.js';
import { pt } from './chart-geometry.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ago = (d) => new Date(Date.now() - d * 864e5).toISOString();
const openMatrix = async (page) => {
  await page.click('.compare-all');
  await page.waitFor(() => document.querySelector('dialog.matrix-dialog')?.open, { message: 'matrix open' });
};
const matrixLoaded = (page) => page.waitFor(() => {
  const d = document.querySelector('dialog.matrix-dialog');
  return d && !d.querySelector('.cell-loading') && !d.querySelector('.sheet-cancel');
}, { message: 'matrix loaded', timeout: 20000 });
const closeMatrix = async (page) => {
  await page.press('Escape');
  await page.waitFor(() => !document.querySelector('dialog.matrix-dialog'), { message: 'matrix closed' });
};
// The totals as shown: the head of their column, each question's total (null: none, e.g. a row across), the row
// "All questions" (its cells' words, without the assistant's name a phone shows in each cell) and the note.
const readTotals = (page) => page.evaluate(() => {
  const t = document.querySelector('dialog.matrix-dialog table.matrix');
  const words = (td) => td.querySelector('.cell-state')?.textContent ?? null;
  const row = t.querySelector('tbody tr.matrix-row-total');
  const note = document.querySelector('dialog.matrix-dialog .matrix-totals-note');
  return {
    head: [...t.querySelectorAll('thead th')].map((th) => th.textContent),
    byQuestion: [...t.querySelectorAll('tbody tr:not(.matrix-row-total)')].map((tr) => { const td = tr.querySelector('td.matrix-total'); return td ? words(td) : null; }),
    row: row ? [row.querySelector('th').textContent, ...[...row.querySelectorAll('td')].map(words)] : null,
    last: t.querySelector('tbody tr:last-child')?.className ?? null,
    note: note && !note.hidden ? note.textContent : null,
  };
});
// Step 2's questions: their text and the agreement line under each (null: none).
const agreement = (page) => page.evaluate(() => [...document.querySelectorAll('.switch[data-focus^="question-"]')]
  .map((b) => [b.querySelector('.q-text')?.textContent ?? b.textContent, b.querySelector('.q-agree')?.textContent ?? null]));

e2eSuite('e2e: 55-33 — the assistants\' letters, the totals of "Compare all questions", "Named by k of n" in step 2 (owner\'s decisions of 9 Nov 2026)', (fresh) => {
  // ---- the letters
  test('letters: each assistant tab of step 3 and of the answer popup starts with a letter in a circle — "Ch" and "Cl" where two start alike, one letter otherwise; drawn by CSS (data-mark), hidden from screen readers, out of the tab\'s text and name', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { llms: LLMS3 });
    const read = (scope) => page.evaluate((sc) => [...document.querySelectorAll(`${sc} .switch-tab, ${sc} [data-focus^="llm-"]`)]
      // The assistants' own tabs (not "All").
      .filter((b, i, all) => all.indexOf(b) === i && (/^llm-\d+$/.test(b.dataset.focus || '') || /^\d+$/.test(b.dataset.llm || '')))
      .map((b) => {
        const m = b.querySelector('.llm-mark');
        const cs = m && getComputedStyle(m), before = m && getComputedStyle(m, '::before');
        return { mark: m?.getAttribute('data-mark') ?? null, first: b.firstElementChild === m, hidden: m?.getAttribute('aria-hidden') ?? null,
          drawn: before?.content ?? null, empty: m?.textContent ?? null, text: b.textContent,
          circle: cs ? [cs.borderRadius, cs.borderTopWidth, Math.round(m.getBoundingClientRect().width), Math.round(m.getBoundingClientRect().height)] : null };
      }), scope);
    const tabs = await read('.analytics');
    assert.deepEqual(tabs.map((x) => [x.mark, x.first, x.hidden, x.drawn, x.empty]), [
      ['Ch', true, 'true', '"Ch"', ''], ['Cl', true, 'true', '"Cl"', ''], ['G', true, 'true', '"G"', ''],
    ], 'ChatGPT and Claude both start with C: two letters each; Gemini one');
    assert.deepEqual(tabs.map((x) => x.text), ['ChatGPT · gpt-4o', 'Claude · claude-opus-5-5', 'Gemini · gemini-2.5-pro'], 'the text is the name alone (copied, read, searched)');
    for (const x of tabs) assert.deepEqual(x.circle, ['50%', '1px', 20, 20], 'a 20px circle with a 1px line');
    // The accessible names have no letter in them.
    await page.send('Accessibility.enable');
    const { nodes } = await page.send('Accessibility.getFullAXTree');
    const names = nodes.filter((n) => n.role?.value === 'button' && /gpt-4o|claude-opus|gemini-2\.5/.test(n.name?.value || '')).map((n) => n.name.value.trim());
    assert.ok(names.length >= 3 && names.every((n) => /^(ChatGPT|Claude|Gemini)\b/.test(n)), `names start with the product: ${JSON.stringify(names)}`);
    // The popup's tabs: the same marks.
    await clickPoint(page, 0);
    await page.waitFor(() => document.querySelector('dialog.answer-dialog .popup-tabs .switch-tab'), { message: 'popup tabs' });
    const pop = await read('dialog.answer-dialog .popup-tabs');
    assert.deepEqual(pop.map((x) => [x.mark, x.first, x.drawn, x.empty]), [['Ch', true, '"Ch"', ''], ['Cl', true, '"Cl"', ''], ['G', true, '"G"', '']]);
    assertNoJsErrors(page);
  });

  test('letters: one letter when no two assistants start alike; the model\'s first letter for an assistant with no provider; "AI" for one with neither', { timeout: TEST_TIMEOUT }, async (t) => {
    const llms = [LLMS[0], { id: 4, active: true, model: 'mistral-large', provider: '' }, { id: 5, active: true, model: '', provider: '' }];
    const { page } = await wolkPage(fresh, t, { llms });
    const marks = await page.evaluate(() => [...document.querySelectorAll('.analytics [data-focus^="llm-"] .llm-mark')].map((m) => m.getAttribute('data-mark')));
    assert.deepEqual(marks, ['C', 'M', 'A'], 'ChatGPT, mistral-large, "AI"');
    assertNoJsErrors(page);
  });

  test('owner\'s decision of 10 Nov 2026 (question 74): on a phone the answer popup\'s tabs have no letter and share one row; step 3 keeps its letters', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { viewport: PHONE });
    const step3 = await page.evaluate(() => [...document.querySelectorAll('.analytics [data-focus^="llm-"] .llm-mark')].map((m) => getComputedStyle(m).display !== 'none'));
    assert.deepEqual(step3, [true, true], 'step 3: the letters shown');
    await clickPoint(page, 0);
    await page.waitFor(() => document.querySelectorAll('dialog.answer-dialog .popup-tabs .switch-tab').length === 2, { message: 'popup tabs' });
    const r = await page.evaluate(() => {
      const tabs = [...document.querySelectorAll('dialog.answer-dialog .popup-tabs .switch-tab')];
      return { marks: tabs.map((b) => b.querySelector('.llm-mark')?.getClientRects().length ?? 0), oneRow: Math.abs(tabs[0].getBoundingClientRect().top - tabs[1].getBoundingClientRect().top) < 1,
        wide: document.documentElement.scrollWidth <= 375 };
    });
    assert.deepEqual(r, { marks: [0, 0], oneRow: true, wide: true });
    assertNoJsErrors(page);
  });

  // ---- the totals of "Compare all questions"
  test('totals: a column "All assistants" (named by k of the n that answered each question) and a last row "All questions" (named in k of the n questions each answered), "k of n pairs" where they meet; a row across ("Paused") has none; the note under the table; nothing asked for them', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t);
    await openMatrix(page);
    await matrixLoaded(page);
    const before = chartQueries(page).length;
    const r = await readTotals(page);
    assert.deepEqual(r, {
      head: ['Question', 'ChatGPT', 'Claude', 'All assistants'],
      // 31: ChatGPT named, Claude answered and never named; 32 and 33: one assistant answered each; 34: paused, across.
      byQuestion: ['Named by 1 of 2 AI assistants', 'Named by 1 of 1 AI assistants', 'Named by 1 of 1 AI assistants', null],
      // ChatGPT answered 31 and 32, named in both; Claude answered 31 (never named) and 33 (named once).
      row: ['All questions', 'Named in 2 of 2 questions', 'Named in 1 of 2 questions', '3 of 4 pairs'],
      last: 'matrix-row-total',
      note: 'Totals: named at least once in this period, out of those that answered.',
    });
    const idle = await page.evaluate(() => document.querySelector('dialog tr.matrix-row-idle td').getAttribute('colspan'));
    assert.equal(idle, '3', 'the row across spans the assistants and the totals\' column');
    // The look: the totals' column and row set apart by a line; the row's head in capitals like the column heads.
    const look = await page.evaluate(() => {
      const td = document.querySelector('dialog tbody tr:first-child td.matrix-total'), row = document.querySelector('dialog tr.matrix-row-total');
      return { col: getComputedStyle(td).borderLeftWidth, row: getComputedStyle(row.querySelector('th')).borderTopWidth };
    });
    assert.deepEqual(look, { col: '1px', row: '1px' });
    await sleep(200);
    assert.equal(chartQueries(page).length, before, 'counted from what the cells loaded');
    assertNoJsErrors(page);
  });

  test('totals: empty until every cell they count is loaded (no half-counted number while loading); a cell that failed keeps its totals empty; Try again fills them', { timeout: TEST_TIMEOUT }, async (t) => {
    let fail = true;
    const { page } = await wolkPage(fresh, t, {
      track: { now: 0, max: 0, hold: 300 },
      series: async (q) => {
        if (q.question_id === '32' && q.llm_id === '1' && fail) return { status: 500, body: {} };
        return SERIES[`${q.question_id}:${q.llm_id}`] ?? [];
      },
    });
    await openMatrix(page);
    // While loading: every total that counts a cell still loading is empty.
    const mid = await page.evaluate(() => [...document.querySelectorAll('dialog tr.matrix-row-total td .cell-state')].map((s) => s.textContent));
    assert.ok(mid.every((x) => x === ''), `nothing while loading: ${JSON.stringify(mid)}`);
    await page.waitFor(() => !document.querySelector('dialog .cell-loading'), { message: 'settled', timeout: 20000 });
    let r = await readTotals(page);
    assert.deepEqual([r.byQuestion[1], r.row[1], r.row[3]], ['', '', ''], 'question 32 and ChatGPT count the failed cell: empty; so do the pairs');
    assert.equal(r.byQuestion[0], 'Named by 1 of 2 AI assistants', 'question 31\'s cells all loaded: counted');
    assert.equal(r.row[2], 'Named in 1 of 2 questions', 'Claude\'s cells all loaded: counted');
    fail = false;
    await page.click('dialog .sheet-progress-actions button');
    await matrixLoaded(page);
    r = await readTotals(page);
    assert.deepEqual(r.row, ['All questions', 'Named in 2 of 2 questions', 'Named in 1 of 2 questions', '3 of 4 pairs']);
    assertNoJsErrors(page);
  });

  test('totals: a dash where nothing was answered (n = 0); one assistant: no column, the row only; one question: no row, the column only; the totals follow the period', { timeout: TEST_TIMEOUT }, async (t) => {
    // The period: 31 both answered lately, ChatGPT named; 32 ChatGPT named a month ago, Claude lately not.
    const recent = { '31:1': [pt(9101, ago(2), 1, 1)], '31:2': [pt(9102, ago(3), null, 0)], '32:1': [pt(9103, ago(20), 2, 1)], '32:2': [pt(9104, ago(1), null, 0)], '33:1': [], '33:2': [], '34:1': [], '34:2': [] };
    let { page } = await wolkPage(fresh, t, { query: '?place=12&llm=1&period=7', series: (q) => recent[`${q.question_id}:${q.llm_id}`] ?? [] });
    await openMatrix(page);
    await matrixLoaded(page);
    let r = await readTotals(page);
    assert.deepEqual([r.byQuestion, r.row], [
      ['Named by 1 of 2 AI assistants', 'Named by 0 of 1 AI assistants', null, null],
      ['All questions', 'Named in 1 of 1 questions', 'Named in 0 of 2 questions', '1 of 3 pairs'],
    ], 'last 7 days: ChatGPT\'s answer to 32 is older, so it counts as not answered');
    await closeMatrix(page);
    await page.click('.period-btn[data-period="all"]');
    await settled(page);
    await openMatrix(page);
    await matrixLoaded(page);
    r = await readTotals(page);
    assert.deepEqual([r.byQuestion, r.row], [
      ['Named by 1 of 2 AI assistants', 'Named by 1 of 2 AI assistants', null, null],
      ['All questions', 'Named in 2 of 2 questions', 'Named in 0 of 2 questions', '2 of 4 pairs'],
    ], 'all answers: ChatGPT\'s older answer counts');
    await closeMatrix(page);
    // Nothing answered in an assistant's column: a dash.
    ({ page } = await wolkPage(fresh, t, { series: (q) => (q.llm_id === '2' ? [] : recent[`${q.question_id}:1`] ?? []) }));
    await openMatrix(page);
    await matrixLoaded(page);
    r = await readTotals(page);
    assert.equal(r.row[2], '—', 'Claude answered nothing: a dash');
    // One assistant: no totals' column; the row only.
    ({ page } = await wolkPage(fresh, t, { llms: [LLMS[0]] }));
    await openMatrix(page);
    await matrixLoaded(page);
    r = await readTotals(page);
    assert.deepEqual([r.head, r.byQuestion, r.row], [['Question', 'ChatGPT'], [null, null, null, null], ['All questions', 'Named in 2 of 2 questions']]);
    // One question, two assistants: no row; the column only.
    ({ page } = await wolkPage(fresh, t, { questions: [{ id: 31, active: true, offering_id: 5, text: 'Where can I get the best cheesecake in London?' }] }));
    await openMatrix(page);
    await matrixLoaded(page);
    r = await readTotals(page);
    assert.deepEqual([r.head, r.byQuestion, r.row, r.last], [['Question', 'ChatGPT', 'Claude', 'All assistants'], ['Named by 1 of 2 AI assistants'], null, '']);
    assertNoJsErrors(page);
  });

  test('totals on a phone (375): the row "All questions" is a block like the others, each total under its assistant\'s name; the column\'s total is the last line of each question\'s block, "All assistants"; no sideways scroll', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { viewport: PHONE });
    await openMatrix(page);
    await matrixLoaded(page);
    const r = await page.evaluate(() => {
      const d = document.querySelector('dialog.matrix-dialog');
      const lines = (tr) => [...tr.querySelectorAll('td')].map((td) => {
        const who = td.querySelector('.cell-who'), state = td.querySelector('.cell-state');
        return [who && getComputedStyle(who).display !== 'none' ? who.textContent : null, state?.textContent ?? null];
      });
      const first = d.querySelector('tbody tr:first-child'), row = d.querySelector('tr.matrix-row-total');
      const tdL = (td) => Math.round(td.getBoundingClientRect().left);
      return {
        firstTotal: lines(first).at(-1),
        row: lines(row),
        stacked: [...row.querySelectorAll('td')].every((td) => tdL(td) === tdL(row.querySelector('td'))),
        wide: d.scrollWidth <= d.clientWidth + 1 && document.documentElement.scrollWidth <= 375,
      };
    });
    assert.deepEqual(r.firstTotal, ['All assistants', 'Named by 1 of 2 AI assistants']);
    assert.deepEqual(r.row, [['ChatGPT', 'Named in 2 of 2 questions'], ['Claude', 'Named in 1 of 2 questions'], ['All assistants', '3 of 4 pairs']]);
    assert.deepEqual([r.stacked, r.wide], [true, true]);
    assertNoJsErrors(page);
  });

  test('review of 9 Nov 2026: the table fits its dialog with the totals — 4 assistants at 1024 and 1280, 3 and 4 at 768, 3 at 700 (no sideways scroll, the totals in sight); the words of a cell wrap rather than push it out', { timeout: TEST_TIMEOUT }, async (t) => {
    const LLMS4 = [...LLMS3, { id: 4, active: true, model: 'grok-4', provider: 'xai' }];
    const series = (q) => SERIES[`${q.question_id}:${q.llm_id}`] ?? (q.llm_id === '4' ? [pt(9990 + Number(q.question_id), '2026-10-20T08:00:00Z', 12, 1)] : []);
    for (const [w, llms] of [[1024, LLMS4], [1280, LLMS4], [768, LLMS3], [768, LLMS4], [700, LLMS3]]) {
      const { page } = await wolkPage(fresh, t, { llms, series, viewport: { width: w, height: 900 } });
      await openMatrix(page);
      await matrixLoaded(page);
      const g = await page.evaluate(() => {
        const d = document.querySelector('dialog.matrix-dialog'), body = d.querySelector('.sheet-body');
        const head = d.querySelector('thead th.matrix-total-head').getBoundingClientRect(), b = body.getBoundingClientRect();
        return { fits: body.scrollWidth <= body.clientWidth + 1 && d.scrollWidth <= d.clientWidth + 1, inSight: head.right <= b.right + 1 };
      });
      assert.deepEqual(g, { fits: true, inSight: true }, `${w}px, ${llms.length} assistants`);
    }
  });

  test('review of 9 Nov 2026: the row "All questions" — on a desktop no rule between its assistants\' totals (only the corner set apart), its head never broken inside a word; on a phone hairlines between its lines, the ink rule over the block only', { timeout: TEST_TIMEOUT }, async (t) => {
    for (const viewport of [undefined, PHONE]) {
      const { page } = await wolkPage(fresh, t, { viewport });
      await openMatrix(page);
      await matrixLoaded(page);
      const r = await page.evaluate(() => {
        const row = document.querySelector('dialog tr.matrix-row-total');
        const tds = [...row.querySelectorAll('td')];
        const ink = (() => { const e = document.createElement('div'); e.style.color = 'var(--ink)'; document.body.append(e); const c = getComputedStyle(e).color; e.remove(); return c; })();
        return { left: tds.map((td) => getComputedStyle(td).borderLeftWidth), topInk: tds.map((td) => getComputedStyle(td).borderTopColor === ink),
          thInk: getComputedStyle(row.querySelector('th')).borderTopColor === ink, wrap: getComputedStyle(row.querySelector('th')).overflowWrap };
      });
      if (viewport) assert.deepEqual([r.left, r.topInk, r.thInk], [['0px', '0px', '0px'], [false, false, false], true], 'phone');
      else assert.deepEqual([r.left, r.topInk, r.thInk, r.wrap], [['0px', '0px', '1px'], [true, true, true], true, 'normal'], 'desktop');
      assertNoJsErrors(page);
    }
  });

  test('review of 9 Nov 2026: a popup tab locked while Save as PDF prepares greys its letter with its name', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t);
    await clickPoint(page, 0);
    await page.waitFor(() => document.querySelector('dialog.answer-dialog .popup-tabs .switch-tab .llm-mark'), { message: 'popup tabs' });
    const r = await page.evaluate(() => {
      const tab = document.querySelector('dialog.answer-dialog .popup-tabs .switch-tab[aria-pressed="true"]');
      tab.setAttribute('aria-disabled', 'true');
      const m = getComputedStyle(tab.querySelector('.llm-mark')), n = getComputedStyle(tab);
      return [m.color === n.color, m.borderTopColor === n.color];
    });
    assert.deepEqual(r, [true, true]);
    assertNoJsErrors(page);
  });

  // ---- "Named by k of n AI assistants" in step 2
  test('step 2: "Named by k of n AI assistants" under a question once every active assistant\'s answers to it are in memory (the matrix loads them) and two or more answered; none with one answering; read after ", "; nothing asked for it', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t);
    assert.deepEqual((await agreement(page)).map(([, a]) => a), [null, null, null, null], 'on load only ChatGPT\'s answers to the chosen question are in memory');
    await openMatrix(page);
    await matrixLoaded(page);
    await closeMatrix(page);
    page.requests.length = 0;
    const a = await agreement(page);
    // 31: both answered (ChatGPT named, Claude not); 32 and 33: one answered each; 34: no answers.
    assert.deepEqual(a.map(([, x]) => x), ['Named by 1 of 2 AI assistants', null, null, null]);
    const label = await page.evaluate(() => {
      const b = document.querySelector('.switch[data-focus="question-31"]');
      const line = b.querySelector('.q-agree');
      return { text: b.textContent, own: getComputedStyle(line).display, sr: line.previousElementSibling?.classList.contains('sr-only') };
    });
    assert.deepEqual(label, { text: 'Where can I get the best cheesecake in London?, Named by 1 of 2 AI assistants', own: 'block', sr: true }, 'a line of its own; ", " for screen readers only');
    await sleep(200);
    assert.deepEqual(apiCalls(page), [], 'from memory');
    assertNoJsErrors(page);
  });

  test('step 2: both assistants chosen on the page — the chosen question says it without the matrix; it follows the period (7 days: one answered → no line; all: "Named by 2 of 2"); one active assistant: never', { timeout: TEST_TIMEOUT }, async (t) => {
    const series = { '31:1': [pt(9201, ago(2), 1, 1)], '31:2': [pt(9202, ago(20), 3, 1)] };
    let { page } = await wolkPage(fresh, t, { query: '?place=12&question=31&llm=1,2&period=7', series: (q) => series[`${q.question_id}:${q.llm_id}`] ?? [] });
    let a = await agreement(page);
    assert.equal(a[0][1], null, 'last 7 days: only ChatGPT answered');
    await page.click('.period-btn[data-period="all"]');
    await settled(page);
    await page.waitFor(() => document.querySelector('.switch[data-focus="question-31"] .q-agree'), { message: 'line after the period' });
    a = await agreement(page);
    assert.equal(a[0][1], 'Named by 2 of 2 AI assistants');
    assert.equal(await page.evaluate(() => document.activeElement?.dataset.period ?? null), 'all', 'the focus stays on the period');
    await page.click('.period-btn[data-period="7"]');
    await settled(page);
    await page.waitFor(() => !document.querySelector('.switch[data-focus="question-31"] .q-agree'), { message: 'line gone' });
    const sixDaysAgo = (() => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - 6); d.setHours(1); return d.toISOString(); })();
    // Review of 9 Nov 2026: the line is counted with this drawing's moment, not the one before (a page left open over
    // midnight): ChatGPT's answer of six days ago drops out of "Last 7 days" a day later, so only Claude answered.
    ({ page } = await wolkPage(fresh, t, { query: '?place=12&question=31&llm=1,2', series: (q) => ({ '31:1': [pt(9301, sixDaysAgo, 1, 1)], '31:2': [pt(9302, ago(1), 2, 1)] })[`${q.question_id}:${q.llm_id}`] ?? [] }));
    await page.waitFor(() => document.querySelector('.switch[data-focus="question-31"] .q-agree'), { message: 'line' });
    assert.equal((await agreement(page))[0][1], 'Named by 2 of 2 AI assistants');
    await page.evaluate(() => { const real = Date.now; Date.now = () => real() + 864e5; });
    await page.click('.period-btn[data-period="7"]');
    await settled(page);
    assert.equal((await agreement(page))[0][1], null, 'a day later, last 7 days: ChatGPT\'s answer is out, one answered: no line');
    // One active assistant: nothing to agree on.
    ({ page } = await wolkPage(fresh, t, { llms: [LLMS[0]] }));
    a = await agreement(page);
    assert.ok(a.every(([, x]) => x === null));
    assertNoJsErrors(page);
  });
});
