// ТЗ v5 D: "Who else gets named" — for the question on screen and the assistants drawn, the latest answers of the
// period (up to 14 each): their details strictly one at a time (never two), from memory when the popup or the PDF
// already read them; progress, Cancel and "Load the rest"; failures retried alone. Then one row per business: named
// in x of N, usually, best (the statistics' rule), sorted, the owner's row tinted in its place; a business lists the
// answers that named it, and a date opens that answer over the dialog with no request.
// Data: the owner's WOLK (tests/e2e/wolk.js): ChatGPT 10 answers, Claude 5, each naming Gail's Bakery and others.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, TEST_TIMEOUT } from './fixture.js';
import { apiCalls, readDialog, until } from './ui.js';
import { pt, WOLK_CHATGPT } from './chart-geometry.js';
import { wolkPage, PHONE, SERIES } from './wolk.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const details = (page) => apiCalls(page, 'GET', /^\/analytics_data\/\d+\.json$/).map((c) => Number(c.path.match(/(\d+)\.json$/)[1]));
const apiCount = (page) => page.requests.filter((r) => r.url.includes('/api/')).length;
// The API calls in the page log as "METHOD /path?query" (D.4: the popup's first opening reads the question's follow-ups).
const callList = (page) => apiCalls(page).map((c) => `${c.method} ${c.path}?${new URLSearchParams(c.query)}`);
const FOLLOW_UPS_31 = ['GET /responses?question_id=31'];
const open = async (page) => {
  await page.click('.who-else');
  await page.waitFor(() => document.querySelector('dialog.rivals-dialog')?.open, { message: 'rivals open' });
};
const done = (page) => page.waitFor(() => {
  const d = document.querySelector('dialog.rivals-dialog');
  return d && !d.querySelector('.sheet-cancel') && (d.querySelector('table.rivals, .rivals-none, .sheet-progress-actions button'));
}, { message: 'rivals settled', timeout: 20000 });
const readRivals = (page) => page.evaluate(() => {
  const d = document.querySelector('dialog.rivals-dialog');
  const t = d.querySelector('table.rivals');
  const visible = (el) => !el.closest('tr[hidden]');
  return {
    modal: d.matches(':modal'),
    labelledBy: d.getAttribute('aria-labelledby'),
    title: d.querySelector('#rivals-title').textContent,
    context: d.querySelector('.sheet-context').textContent, // the question's quotes are drawn by CSS
    quotes: [getComputedStyle(d.querySelector('.sheet-context .q'), '::before').content, getComputedStyle(d.querySelector('.sheet-context .q'), '::after').content],
    based: d.querySelector('.rivals-based')?.textContent ?? null, // gone (review M4): the context line says it
    bar: d.querySelector('.sheet-progress-text').textContent,
    barButtons: [...d.querySelectorAll('.sheet-progress-actions button')].map((b) => b.textContent),
    head: t ? [...t.querySelectorAll('thead th')].map((th) => th.textContent) : null,
    tableName: t?.getAttribute('aria-labelledby') ?? null,
    rows: t ? [...t.querySelectorAll('tbody tr.rival-row')].filter(visible).map((tr) => [
      tr.querySelector('.rival-name, .rival-name-text').textContent, tr.querySelector('.tag')?.textContent ?? '',
      [...tr.querySelector('.rival-named').childNodes].filter((n) => !(n.classList?.contains('ph') || n.classList?.contains('rival-by'))).map((n) => n.textContent).join(''),
      tr.querySelector('.rival-usual')?.textContent.replace('Usually ', '') ?? null, tr.querySelector('.rival-best').textContent.replace('Best ', ''),
    ]) : [],
    by: t ? [...t.querySelectorAll('tr.rival-row .rival-by')].filter(visible).map((e) => e.textContent) : [],
    gap: !!t?.querySelector('tr.rival-gap'),
    ours: t ? [...t.querySelectorAll('tr.rival-row.is-ours')].map((tr) => getComputedStyle(tr.querySelector('th')).backgroundColor) : [],
    more: d.querySelector('.rivals-all')?.textContent ?? null,
    none: d.querySelector('.rivals-none')?.textContent ?? null,
    note: [...d.querySelectorAll('.rivals-area > .sheet-note')].map((n) => n.textContent), // ТЗ v6 §4: the sections' intros are not this note
    focus: document.activeElement === d ? 'dialog' : document.activeElement?.textContent ?? null,
  };
});
const tint = (page) => page.evaluate(() => { const e = document.createElement('div'); e.style.color = 'var(--accent-tint)'; document.body.append(e); const c = getComputedStyle(e).color; e.remove(); return c; });
const OWNER_ROWS = [
  ["GAIL's Bakery", '', '10 of 10', '2nd', '1st'],
  ['WOLK', 'Your business', '9 of 10', '1st', '1st'],
  ['Pret A Manger', '', '5 of 10', '—', 'Not ranked'],
  ['Crosstown', '', '4 of 10', '—', '2nd'],
  ['Bread Ahead', '', '3 of 10', '—', '3rd'],
  ['Pophams', '', '3 of 10', '—', '3rd'],
];

e2eSuite('e2e: who else gets named (ТЗ v5 D)', (fresh) => {
  test('D.1–D.3 owner, ChatGPT: the link on the statistics\' line; hover and focus send nothing; 10 details one at a time; exact rows, the owner\'s row tinted in its place', { timeout: TEST_TIMEOUT }, async (t) => {
    const track = { now: 0, max: 0, hold: 60 };
    const { page } = await wolkPage(fresh, t, { track });
    const link = await page.evaluate(() => {
      const b = document.querySelector('.who-else');
      const r = b.getBoundingClientRect();
      return { in: b.closest('#chart-stats') ? 'chart-stats' : null, text: b.textContent, x: r.left + 5, y: r.top + 5 };
    });
    assert.deepEqual([link.in, link.text], ['chart-stats', 'Who else gets named']);
    await page.hoverAt(link.x, link.y);
    await page.evaluate(() => document.querySelector('.who-else').focus());
    await sleep(300);
    assert.equal(apiCount(page), 0, 'hover and focus send nothing');
    await open(page);
    const first = await readRivals(page);
    assert.equal(first.modal, true);
    assert.equal(first.focus, 'dialog');
    assert.match(first.bar, /^Loading \d+ of 10 answers…$/);
    assert.deepEqual(first.barButtons, ['Cancel']);
    await done(page);
    const r = await readRivals(page);
    assert.deepEqual(details(page), [9979, 9978, 9977, 9976, 9975, 9974, 9973, 9972, 9971, 9970], 'newest first, each once');
    assert.equal(track.max, 1, 'strictly one at a time');
    assert.equal(r.labelledBy, 'rivals-title');
    assert.equal(r.title, 'Who else gets named');
    assert.equal(r.context, 'Where can I get the best cheesecake in London? · From all 10 ChatGPT answers');
    assert.deepEqual(r.quotes, ['"“"', '"”"']);
    assert.equal(r.based, null);
    assert.deepEqual([r.bar, r.barButtons], ['', []]);
    assert.deepEqual(r.head, ['Business', 'Named in', 'Usually', 'Best']);
    assert.equal(r.tableName, 'rivals-title');
    assert.deepEqual(r.rows, OWNER_ROWS);
    assert.deepEqual(r.by, [], 'one assistant: no split by assistant');
    assert.deepEqual(r.ours, [await tint(page)], 'the owner\'s row on --accent-tint');
    assert.deepEqual(r.note, ['“Usually” appears when a business was ranked in more than half of these answers, and in at least three.']);
    // Close: the focus back on the link; again: all from memory, no progress line.
    await page.click('.rivals-dialog .dialog-close');
    await page.waitFor(() => !document.querySelector('dialog.rivals-dialog'), { message: 'closed' });
    assert.equal(await page.evaluate(() => document.activeElement?.classList.contains('who-else')), true);
    page.requests.length = 0;
    await open(page);
    await done(page);
    assert.deepEqual([(await readRivals(page)).bar, details(page)], ['', []]);
    assertNoJsErrors(page);
  });

  test('D.2 reuse: an answer read in the popup and the PDF\'s are not asked again; 22.jpg Claude alone: the owner\'s row with 0, last', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { query: '?place=12&llm=2' });
    await page.click('#latest-action');
    await readDialog(page);
    await page.click('.answer-dialog .dialog-close');
    await page.waitFor(() => !document.querySelector('dialog.answer-dialog'), { message: 'popup closed' });
    page.requests.length = 0;
    await open(page);
    await done(page);
    assert.deepEqual(details(page), [9964, 9963, 9962, 9961], 'the latest (read in the popup) comes from memory');
    const r = await readRivals(page);
    assert.equal(r.context, 'Where can I get the best cheesecake in London? · From all 5 Claude answers');
    assert.deepEqual(r.rows.at(-1), ['WOLK', 'Your business', '0 of 5', '—', '—'], 'never named: still a row, with 0, at the end');
    assert.equal(r.rows[0][0], "GAIL's Bakery");
    assertNoJsErrors(page);
  });

  test('D.2–D.3 two assistants: 15 details one at a time in the order of GET /llms; the context names both; the split by assistant under "Named in"', { timeout: TEST_TIMEOUT }, async (t) => {
    const track = { now: 0, max: 0, hold: 40 };
    const { page } = await wolkPage(fresh, t, { query: '?place=12&llm=1,2', track });
    const where = await page.evaluate(() => { const b = document.querySelector('.who-else'); return [b.parentElement.className, b.parentElement.previousElementSibling?.id]; });
    assert.deepEqual(where, ['chart-more', 'chart-compare'], 'under the table');
    track.max = 0; // the page's own load asked two series at once; from here on only the details count
    await open(page);
    await done(page);
    assert.deepEqual(details(page), [9979, 9978, 9977, 9976, 9975, 9974, 9973, 9972, 9971, 9970, 9965, 9964, 9963, 9962, 9961]);
    assert.equal(track.max, 1);
    const r = await readRivals(page);
    assert.equal(r.context, 'Where can I get the best cheesecake in London? · From all 10 ChatGPT answers and all 5 Claude answers');
    assert.deepEqual(r.rows.slice(0, 2), [["GAIL's Bakery", '', '15 of 15', '1st', '1st'], ['WOLK', 'Your business', '9 of 15', '1st', '1st']]);
    assert.deepEqual(r.by.slice(0, 2), ['ChatGPT 10 of 10 · Claude 5 of 5', 'ChatGPT 9 of 10 · Claude 0 of 5']);
    assertNoJsErrors(page);
  });

  test('D.2 at most 14 per assistant: 30 answers → the latest 14, said in the context', { timeout: TEST_TIMEOUT }, async (t) => {
    const many = Array.from({ length: 30 }, (_, i) => pt(7000 + i, new Date(Date.UTC(2026, 9, 1, 9) + i * 36e5 * 13).toISOString(), (i % 4) + 1, 1));
    const { page } = await wolkPage(fresh, t, { series: (q) => (q.question_id === '31' && q.llm_id === '1' ? many : SERIES[`${q.question_id}:${q.llm_id}`] ?? []) });
    await open(page);
    await done(page);
    assert.deepEqual(details(page), Array.from({ length: 14 }, (_, i) => 7029 - i));
    assert.equal((await readRivals(page)).context, 'Where can I get the best cheesecake in London? · From the latest 14 of 30 ChatGPT answers');
    assertNoJsErrors(page);
  });

  test('D.2 Cancel and Esc: the queue stops (nothing after), the table from what was read, "Loaded k of 10 answers." and "Load the rest" (focused) which asks only the rest', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { track: { now: 0, max: 0, hold: 350 } });
    await open(page);
    await page.waitFor(() => /^Loading 3 of/.test(document.querySelector('.sheet-progress-text')?.textContent), { message: 'third answer on its way' });
    await page.press('Escape');
    const sent = details(page).length;
    await sleep(1200);
    assert.equal(details(page).length, sent, 'nothing more after Cancel');
    const r = await readRivals(page);
    assert.equal(await page.evaluate(() => !!document.querySelector('dialog.rivals-dialog')?.open), true, 'Esc while loading keeps the dialog');
    assert.match(r.bar, /^Loaded 2 of 10 answers\.$/);
    assert.deepEqual(r.barButtons, ['Load the rest']);
    assert.equal(r.focus, 'Load the rest');
    assert.equal(r.based, null);
    assert.equal(r.context, 'Where can I get the best cheesecake in London? · From 2 of 10 ChatGPT answers', 'review M4: one scope, what was read');
    assert.equal(r.rows[0][2], '2 of 2', 'the table counts what was read');
    await page.press('Enter');
    await done(page);
    assert.equal(new Set(details(page)).size, 10, 'each answer asked once over the whole test');
    assert.equal(details(page).length, 10);
    assert.deepEqual((await readRivals(page)).rows, OWNER_ROWS);
    // Esc without loading closes; the focus back on the link.
    await page.press('Escape');
    await page.waitFor(() => !document.querySelector('dialog.rivals-dialog'), { message: 'closed by Esc' });
    assert.equal(await page.evaluate(() => document.activeElement?.classList.contains('who-else')), true);
    assertNoJsErrors(page);
  });

  test('D.2 failures: the queue goes on; the line names the failed answers by time; "Based on 8 of 10"; Try again asks only those; leaving the screen stops a run', { timeout: TEST_TIMEOUT }, async (t) => {
    const failing = new Set([9977, 9973]);
    const { page } = await wolkPage(fresh, t, { detail: (id) => (failing.has(id) ? { status: 500, body: {} } : null) });
    await open(page);
    await done(page);
    let r = await readRivals(page);
    assert.equal(r.bar, "2 of 10 answers couldn't be loaded: 21 Oct, 07:00; 21 Oct, 20:30.");
    assert.equal(await page.evaluate(() => [...document.querySelectorAll('.sheet-progress-text .sheet-when')].map((s) => getComputedStyle(s).whiteSpace).join()), 'nowrap,nowrap');
    assert.deepEqual(r.barButtons, ['Try again']);
    assert.equal(r.based, null);
    assert.equal(r.context, 'Where can I get the best cheesecake in London? · From 8 of 10 ChatGPT answers', 'review M4: one scope, what was read');
    failing.clear();
    page.requests.length = 0;
    await page.press('Enter');
    await done(page);
    assert.deepEqual(details(page).sort(), [9973, 9977]);
    r = await readRivals(page);
    assert.deepEqual([r.bar, r.based, r.rows, r.context], ['', null, OWNER_ROWS, 'Where can I get the best cheesecake in London? · From all 10 ChatGPT answers']);
    // A new run, then a route change: no request after.
    await page.click('.rivals-dialog .dialog-close');
    await page.click('[data-focus="question-32"]');
    await page.waitFor(() => /question=32/.test(location.search) && document.querySelector('.who-else'), { message: 'question 32' });
    await page.route(/\/api\/v2\/analytics_data\/\d+\.json$/, async () => { await sleep(400); return null; });
    page.requests.length = 0;
    await open(page);
    await page.evaluate(() => { history.pushState(null, '', '/admin/'); dispatchEvent(new PopStateEvent('popstate')); });
    await page.waitFor(() => !document.querySelector('dialog.rivals-dialog'), { message: 'route change closed it' });
    const n = details(page).length;
    await sleep(1200);
    assert.ok(n <= 1 && details(page).length === n, `nothing after leaving (${n})`);
    assertNoJsErrors(page);
  });

  test('D.3 more than 15 businesses: the first 15, the owner\'s row 16th after "⋯", "Show all 21" shows the rest without requests', { timeout: TEST_TIMEOUT }, async (t) => {
    const ten = WOLK_CHATGPT.map((p, i) => ({ ...p, min_position: i === 4 ? 5 : null, mentions_count: i === 4 ? 1 : 0 }));
    const name = (k) => `Bakery ${String(k + 1).padStart(2, '0')}`;
    const { page } = await wolkPage(fresh, t, {
      series: (q) => (q.question_id === '31' && q.llm_id === '1' ? ten : []),
      detail: (id) => {
        const j = ten.findIndex((p) => p.id === id);
        const ks = Array.from({ length: 20 }, (_, k) => k).filter((k) => (j + k) % 10 < 2);
        const mentions = ks.map((k, i) => ({ id: i, position: i + 1, context: 'Good.', recognized: { id: 600 + k, title: name(k) } }));
        if (ten[j].min_position) mentions.push({ id: 9, position: 5, context: 'Creamy.', recognized: { id: 70, title: 'WOLK' } });
        return { status: 200, body: { id, created_at: ten[j].created_at, mentions, question: { id: 31, text: 'Q' }, response_text: 'x' } };
      },
    });
    await open(page);
    await done(page);
    let r = await readRivals(page);
    assert.equal(r.rows.length, 16);
    // Review UX7: nobody ranked in more than half of the answers: no "Usually" column, a line says why.
    assert.deepEqual(r.head, ['Business', 'Named in', 'Best']);
    assert.deepEqual(r.note, ['No business was ranked in more than half of these answers.']);
    assert.deepEqual(r.rows.at(-1), ['WOLK', 'Your business', '1 of 10', null, '5th']);
    assert.equal(r.gap, true, 'a "⋯" before it');
    assert.equal(r.more, 'Show all 21');
    page.requests.length = 0;
    await page.click('.rivals-all');
    r = await readRivals(page);
    assert.deepEqual([r.rows.length, r.gap, r.more, apiCount(page)], [21, false, null, 0]);
    assert.equal(await page.evaluate(() => document.activeElement?.textContent), r.rows[15][0], 'the focus on the first row shown');
    assertNoJsErrors(page);
  });

  test('D.4 a business lists its answers (one open at a time); a date opens that answer over the dialog from memory (the only request: the follow-up list on the first popup opening, 55-39); Esc: the popup, then the list, then the dialog', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t);
    await open(page);
    await done(page);
    await page.click('tr.rival-row[data-key="c:pret"] .rival-name'); // Pret
    await page.click('tr.rival-row[data-key="c:gails"] .rival-name'); // Gail's Bakery
    const l = await page.evaluate(() => {
      const rows = [...document.querySelectorAll('tr.rival-row .rival-name')];
      const open = [...document.querySelectorAll('tr.rival-answers')].filter((tr) => !tr.hidden);
      const b = document.querySelector('tr.rival-row[data-key="c:gails"] .rival-name');
      return {
        expanded: rows.filter((x) => x.getAttribute('aria-expanded') === 'true').map((x) => x.textContent),
        controls: b.getAttribute('aria-controls') === open[0]?.id,
        open: open.length,
        title: open[0].querySelector('.rival-answers-title').textContent,
        dates: [...open[0].querySelectorAll('.rival-answer')].map((x) => x.textContent),
      };
    });
    assert.deepEqual(l.expanded, ["GAIL's Bakery"], 'one at a time');
    assert.equal(l.controls, true);
    assert.equal(l.open, 1);
    assert.equal(l.title, 'Named in these answers');
    assert.equal(l.dates.length, 10);
    assert.deepEqual(l.dates.slice(0, 2), ['22 Oct, 01:01 · 2nd', '21 Oct, 22:45 · 2nd'], 'review L5: date and place (one assistant: no heading)');
    page.requests.length = 0;
    await page.click('tr.rival-answers:not([hidden]) .rival-answer');
    const d = await readDialog(page);
    // The detail from memory. The one request is the follow-up list, read once per question on the popup's first
    // opening (build 55-39: owner's decision 1 of 13 Nov 2026, "Earlier follow-ups load as soon as the popup opens").
    await until(() => apiCount(page) >= 1, 'the follow-up list read');
    assert.deepEqual(callList(page), FOLLOW_UPS_31, 'the detail from memory; only the follow-up list is read');
    const both = await page.evaluate(() => [document.querySelector('dialog.answer-dialog').matches(':modal'), document.querySelector('dialog.rivals-dialog').open,
      document.querySelector('#answer-pos .pos-text').textContent]);
    assert.deepEqual(both, [true, true, 'Answer 10 of 10 (latest) · 22 Oct, 01:01']);
    assert.match(d.text, /Gail's Bakery/);
    await page.press('Escape');
    await page.waitFor(() => !document.querySelector('dialog.answer-dialog'), { message: 'the popup closes first' });
    assert.equal(await page.evaluate(() => document.activeElement?.textContent), '22 Oct, 01:01 · 2nd', 'the focus back on the date');
    assert.equal(await page.evaluate(() => !!document.querySelector('dialog.rivals-dialog')?.open), true);
    await page.press('Escape');
    assert.deepEqual(await page.evaluate(() => [document.activeElement?.textContent, document.activeElement?.getAttribute('aria-expanded'), document.querySelectorAll('tr.rival-answers:not([hidden])').length]),
      ["GAIL's Bakery", 'false', 0], 'then the list closes, the focus on the business');
    await page.press('Escape');
    await page.waitFor(() => !document.querySelector('dialog.rivals-dialog'), { message: 'then the dialog' });
    assert.deepEqual(callList(page), FOLLOW_UPS_31, 'closing sends nothing more');
    assertNoJsErrors(page);
  });

  test('D.1/D.3 phone 375: the link a line of its own (≥ 44px); a full-screen sheet; each business two lines, "In 10 of 10 answers · Usually 2nd · Best 1st"; no sideways scroll', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { viewport: PHONE });
    const link = await page.evaluate(() => {
      const b = document.querySelector('.who-else'), s = document.querySelector('#chart-stats .stats-text');
      return [Math.round(b.getBoundingClientRect().height), b.getBoundingClientRect().top >= s.getBoundingClientRect().bottom - 1];
    });
    assert.ok(link[0] >= 44 && link[1], `its own line, 44px (${link})`);
    await open(page);
    await done(page);
    const r = await page.evaluate(() => {
      const d = document.querySelector('dialog.rivals-dialog');
      const tr = d.querySelector('tr.rival-row');
      const name = tr.querySelector('.rival-name').getBoundingClientRect();
      const named = tr.querySelector('.rival-named').getBoundingClientRect();
      const before = (sel) => getComputedStyle(tr.querySelector(sel), '::before').content;
      return {
        sheet: [d.getBoundingClientRect().width, d.getBoundingClientRect().height],
        line2: tr.querySelector('.rival-named').textContent + before('.rival-usual').replace(/"/g, '').split(' / ')[0] + tr.querySelector('.rival-usual').textContent
          + before('.rival-best').replace(/"/g, '').split(' / ')[0] + tr.querySelector('.rival-best').textContent,
        below: named.top >= name.bottom - 1,
        wide: d.scrollWidth <= d.clientWidth,
      };
    });
    assert.deepEqual(r.sheet, [375, 812]);
    assert.equal(r.line2.replace(/ /g, ' '), 'In 10 of 10 answers · Usually 2nd · Best 1st');
    assert.ok(r.below, 'the numbers under the name');
    assert.ok(r.wide, 'no sideways scroll');
    assertNoJsErrors(page);
  });

  test('D.1 one answer: no statistics, the link alone on that line; an empty period: no link', { timeout: TEST_TIMEOUT }, async (t) => {
    const one = [pt(9990, new Date(Date.now() - 864e5).toISOString(), 2, 1)];
    const old = [pt(9991, new Date(Date.now() - 20 * 864e5).toISOString(), 2, 1)];
    const { page } = await wolkPage(fresh, t, { series: (q) => (q.question_id === '31' ? one : old) });
    assert.deepEqual(await page.evaluate(() => { const p = document.querySelector('.who-else').parentElement; return [p.tagName, p.className, p.id, p.textContent]; }),
      ['P', 'chart-stats', '', 'Who else gets named']);
    await page.click('[data-focus="question-32"]');
    await page.waitFor(() => /question=32/.test(location.search) && document.querySelector('#chart-standfirst'), { message: 'q32' });
    await page.click('.period-btn[data-period="7"]');
    await page.waitFor(() => document.querySelector('.notice-period'), { message: 'empty period' });
    assert.equal(await page.evaluate(() => !!document.querySelector('.who-else')), false);
    assertNoJsErrors(page);
  });
});
