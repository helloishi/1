// tz-1.3.0 §D (contract 1.3.0, c:459-466): GET /analytics_data/:id carries "findings". The answer popup shows them as a
// section "Findings" at the top of its left column, before "Businesses named" (one column: under the result, above
// the list), each text as it came (line breaks kept, lang="ru" for a Russian one), none when there are none, never
// while an answer loads or after a failure; Copy summary and Save as PDF carry them; the search of the full answer
// does not look at them; no request is added. Data: the owner's WOLK (tests/e2e/wolk.js); its latest ChatGPT answer
// 9979 gets two findings, 9978 none, 9977 fails once.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, TEST_TIMEOUT } from './fixture.js';
import { apiCalls, readDialog, signIn, waitChart, clickPoint } from './ui.js';
import { wolkPage, detailOf, PHONE } from './wolk.js';
import { WOLK_CHATGPT } from './chart-geometry.js';

const LATEST = WOLK_CHATGPT.at(-1); // 9979
const EN = 'So this is something missed here I suppose ...';
const RU = 'В ответе не сказано про басконский чизкейк.\nСтоит добавить его в описание.';
const FINDINGS = [
  { id: 2, created_at: '2026-10-22T00:03:00Z', text: EN, updated_at: '2026-10-22T00:03:00Z' },
  { id: 3, created_at: '2026-10-22T00:03:00Z', text: '   ', updated_at: '2026-10-22T00:03:00Z' }, // blank: left out
  { id: 4, created_at: '2026-10-22T00:03:00Z', text: RU, updated_at: '2026-10-22T00:03:00Z' },
];
const withFindings = (id, findings) => ({ status: 200, body: { ...detailOf(WOLK_CHATGPT.find((p) => p.id === id)), findings } });

const openLatest = async (page) => {
  await page.click('#latest-action');
  const d = await readDialog(page);
  page.requests.length = 0;
  return d;
};
const answerCalls = (page) => apiCalls(page, 'GET', /^\/analytics_data\/\d+\.json$/).map((c) => c.path);
// The left column as drawn: its children in order, the findings box, the li styles.
const leftCol = (page) => page.evaluate(() => {
  const d = document.querySelector('dialog.answer-dialog');
  const col = d.querySelector('.answer-col-list');
  const box = d.querySelector('section.answer-findings');
  const li = box?.querySelector('li');
  const cs = li && getComputedStyle(li);
  return {
    inCols: !!col && d.querySelector('.answer-cols').contains(col),
    // Build 55-39: the kicker (hidden in case 1, P1) is left out; the quiet line closes the column (P2, owner's question 14).
    order: col ? [...col.children].filter((c) => !c.hidden).map((c) => c.className) : [],
    hidden: box ? box.hidden : null,
    items: box ? box.querySelectorAll('li').length : 0,
    labelled: box?.getAttribute('aria-labelledby') ?? null,
    titleId: box?.querySelector('h3')?.id ?? null,
    titleClass: box?.querySelector('h3')?.className ?? null,
    li: cs ? { whiteSpace: cs.whiteSpace, borderLeft: `${cs.borderLeftWidth} ${cs.borderLeftStyle}`, color: cs.borderLeftColor, font: `${cs.fontSize}/${cs.lineHeight}`,
      family: cs.fontFamily, style: cs.fontStyle, list: getComputedStyle(li.parentElement).listStyleType, display: cs.display } : null,
    // Review C3 UX-F6: the sticky head of the list column covers the column's side padding and ends on a hairline.
    headShadow: col ? getComputedStyle(col.querySelector('.col-head')).boxShadow : null,
    colPad: col ? getComputedStyle(col).paddingLeft : null,
    headZ: col ? getComputedStyle(col.querySelector('.col-head')).zIndex : null,
    listZ: col?.querySelector('.answer-list') ? [getComputedStyle(col.querySelector('.answer-list')).position, getComputedStyle(col.querySelector('.answer-list')).zIndex] : null,
    hairlineStrong: getComputedStyle(document.documentElement).getPropertyValue('--hairline-strong').trim(),
  };
});

e2eSuite('e2e: Findings in the answer popup (tz-1.3.0 §D)', (fresh) => {
  test('D on the mock (contract 1.3.0): The Ned\'s answers with findings show them (the Russian one with lang="ru"), the others none; every popup request is the point\'s own', { timeout: TEST_TIMEOUT }, async (t) => {
    // ANSWERS_RU=1: the second finding in Russian, as the mock wrote it before the backend asked for English (owner,
    // 1 Dec 2026), for the page's lang="ru" on it.
    const ctx = await fresh(t, { env: { ANSWERS_RU: '1' } });
    const { page, mock } = ctx;
    const token = await signIn(ctx, 2);
    await waitChart(page, { place: 12, offering: 1, question: 1, llm: 1 });
    const points = (await mock.analytics(token, 12, 1, 1)).data; // the chart's own order: created_at
    const pick = [points.findIndex((p) => p.id % 6 === 1), points.findIndex((p) => p.id % 3 !== 1)];
    assert.ok(pick.every((i) => i >= 0), JSON.stringify(points.map((p) => p.id)));
    page.requests.length = 0;
    const seen = [];
    for (const i of pick) {
      await clickPoint(page, i);
      const d = await readDialog(page);
      const detail = (await mock.api('GET', `/analytics_data/${points[i].id}.json`, { token })).data;
      assert.deepEqual(d.findings, detail.findings.map((f) => f.text), `answer ${points[i].id}`);
      seen.push([d.findings.length, d.findingsLang]);
      await page.press('Escape');
      await page.waitFor(() => !document.querySelector('dialog.answer-dialog'), { message: 'closed' });
    }
    assert.deepEqual(seen, [[2, [null, 'ru']], [0, []]]);
    assert.deepEqual(answerCalls(page), pick.map((i) => `/analytics_data/${points[i].id}.json`));
    assertNoJsErrors(page);
  });

  test('D.1/D.2 at 1280: "Findings" first in the left column, the texts verbatim in API order (a blank one left out, line breaks kept, lang="ru"); another answer without findings has no section, not even while it loads; back from memory with no request; the search ignores them', { timeout: TEST_TIMEOUT }, async (t) => {
    let hold = null;
    const { page } = await wolkPage(fresh, t, {
      detail: async (id) => {
        if (id === LATEST.id) return withFindings(id, FINDINGS);
        if (id === 9978) { if (hold) await hold; return withFindings(id, []); }
        return null;
      },
    });
    const d = await openLatest(page);
    assert.equal(d.findingsTitle, 'Findings');
    assert.deepEqual(d.findings, [EN, RU], 'verbatim, in API order, the blank one left out');
    assert.deepEqual(d.findingsLang, [null, 'ru']);
    assert.equal(d.findingsBeforeList, true);
    assert.equal(d.listTitle, 'Businesses named (4)', 'the list is unchanged');
    const col = await leftCol(page);
    assert.deepEqual(col.order, ['answer-findings', 'col-head', 'answer-list', 'answer-wrong'], 'top of the left column, before the sticky head');
    assert.deepEqual([col.labelled, col.titleId, col.titleClass], ['answer-findings-title', 'answer-findings-title', 'mentions-title']);
    assert.equal(col.li.whiteSpace, 'pre-line', 'line breaks of a finding kept');
    // Review C3 UX-F7: AI check's notes are a plain bulleted list in sans, no rule: not one more quote of the AI.
    assert.equal(col.li.borderLeft, '0px none');
    assert.deepEqual([col.li.display, col.li.list, col.li.style], ['list-item', 'disc', 'normal']);
    assert.doesNotMatch(col.li.family, /Georgia/);
    assert.equal(col.li.font, '15px/22px');
    assert.equal(col.colPad, '24px');
    // The rows' "Map ↗" links (z-index 1) are confined to the list's own stacking context, under the head.
    assert.deepEqual([col.headZ, col.listZ], ['1', ['relative', '0']]);
    const sh = col.headShadow.split(/,\s*(?=rgb)/).map((x) => x.replace(/^rgba?\([^)]*\)\s*/, ''));
    assert.deepEqual(sh, ['-24px 0px 0px 0px', '24px 0px 0px 0px', '0px 1px 0px 0px'], col.headShadow);
    const lines = await page.evaluate(() => document.querySelectorAll('dialog section.answer-findings li')[1].getClientRects().length);
    assert.ok(lines >= 1);
    const ruHeight = await page.evaluate(() => {
      const li = document.querySelectorAll('dialog section.answer-findings li')[1];
      return Math.round(li.getBoundingClientRect().height / parseFloat(getComputedStyle(li).lineHeight));
    });
    assert.ok(ruHeight >= 2, `the Russian finding keeps its line break (${ruHeight} lines)`);
    // The search reads the full answer only: a word of the findings is not found.
    await page.type('dialog .find-input', 'missed');
    await page.waitFor(() => document.querySelector('dialog #find-count').textContent !== '', { message: 'count' });
    assert.equal(await page.evaluate(() => document.querySelector('dialog #find-count').textContent), 'No matches');
    assert.equal(await page.evaluate(() => document.querySelectorAll('dialog mark.find-hit').length), 0);
    await page.evaluate(() => { const i = document.querySelector('dialog .find-input'); i.value = ''; i.dispatchEvent(new Event('input')); });
    // 9978 has no findings: while it loads the old ones are gone at once, and none come with it.
    let release;
    hold = new Promise((r) => { release = r; });
    await page.click('dialog .nav-prev');
    await page.waitFor(() => document.querySelector('dialog .answer-cols')?.getAttribute('aria-busy') === 'true', { message: 'loading' });
    const busy = await leftCol(page);
    assert.deepEqual([busy.hidden, busy.items], [true, 0], 'no findings while the next answer loads');
    release();
    await page.waitFor(() => document.querySelector('dialog .answer-cols')?.getAttribute('aria-busy') !== 'true', { message: 'loaded' });
    const none = await readDialog(page);
    assert.deepEqual([none.findingsTitle, none.findings], [null, []]);
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('dialog section.answer-findings')).display), 'none');
    // Back to 9979 from memory: its findings again, no request.
    await page.click('dialog .nav-next');
    await page.waitFor(() => !document.querySelector('dialog section.answer-findings').hidden, { message: 'findings again' });
    assert.deepEqual((await readDialog(page)).findings, [EN, RU]);
    assert.deepEqual(answerCalls(page), ['/analytics_data/9978.json'], 'findings add no request');
    assertNoJsErrors(page);
  });

  test('D.2 at 1280 × 900 with many findings: they scroll with the left column, the "Businesses named / Copy summary" head stays at its top', { timeout: TEST_TIMEOUT }, async (t) => {
    const many = Array.from({ length: 16 }, (_, i) => ({ id: 100 + i, created_at: '2026-10-22T00:03:00Z', text: `Finding ${i + 1}: the answer misses a detail.`, updated_at: '2026-10-22T00:03:00Z' }));
    // A long list as well, so the head has somewhere to stick.
    const mentions = Array.from({ length: 14 }, (_, i) => ({ id: i + 1, position: i + 1, context: 'A good choice in the City, with a long line of praise.',
      recognized: { id: 600 + i, category_id: 2, title: i === 0 ? 'WOLK' : `Bakery ${i + 1}` } }));
    const { page } = await wolkPage(fresh, t, {
      detail: async (id) => (id === LATEST.id ? { status: 200, body: { ...withFindings(id, many).body, mentions } } : null),
    });
    const d = await openLatest(page);
    assert.equal(d.findings.length, 16);
    const v = await page.evaluate(() => {
      const col = document.querySelector('dialog .answer-col-list');
      const scrolls = getComputedStyle(col).overflowY === 'auto' && col.scrollHeight > col.clientHeight;
      const box = col.querySelector('section.answer-findings');
      col.scrollTop = box.offsetHeight + 200; // past the findings, into the list
      const top = col.getBoundingClientRect().top;
      return {
        scrolls,
        head: Math.round(col.querySelector('.col-head').getBoundingClientRect().top - top),
        findingsGone: col.querySelector('section.answer-findings').getBoundingClientRect().bottom <= top + 1,
        dialogScroll: document.querySelector('dialog.answer-dialog').scrollTop,
      };
    });
    assert.deepEqual(v, { scrolls: true, head: 0, findingsGone: true, dialogScroll: 0 });
    assertNoJsErrors(page);
  });

  test('D.2 at 375 (one column): result → Findings → Businesses named → Full answer, no sideways scroll; findings, not the accent', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { viewport: PHONE, detail: async (id) => (id === LATEST.id ? withFindings(id, FINDINGS) : null) });
    await openLatest(page);
    const v = await page.evaluate(() => {
      const d = document.querySelector('dialog.answer-dialog');
      const top = (sel) => d.querySelector(sel).getBoundingClientRect().top;
      const lis = [...d.querySelectorAll('section.answer-findings li')];
      return {
        tops: ['.dialog-ours', 'section.answer-findings', '#answer-list-title', '#answer-text-title'].map(top),
        wide: [document.documentElement.scrollWidth - innerWidth, d.scrollWidth - d.clientWidth],
        inside: lis.every((li) => { const r = li.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; }),
      };
    });
    assert.ok(v.tops.every((y, i) => i === 0 || y > v.tops[i - 1]), `in reading order: ${v.tops}`);
    assert.deepEqual(v.wide, [0, 0], 'no sideways scroll');
    assert.equal(v.inside, true);
    assertNoJsErrors(page);
  });

  test('D.2 after a failure no findings; Try again draws them. D.3 Copy summary: "Findings" and "– " lines after the result, then the list', { timeout: TEST_TIMEOUT }, async (t) => {
    let fail = 1;
    const { page } = await wolkPage(fresh, t, {
      detail: async (id) => {
        if (id === LATEST.id && fail-- > 0) return { status: 500, body: { error: 'boom' } };
        return id === LATEST.id ? withFindings(id, FINDINGS) : null;
      },
    });
    await page.click('#latest-action');
    await page.waitFor(() => document.querySelector('dialog .answer-cols .error-block'), { message: 'load error' });
    assert.equal(await page.evaluate(() => document.querySelector('dialog section.answer-findings')?.isConnected ?? false), false, 'the left column is not drawn at all');
    await page.clickText('Try again', { within: 'dialog button' });
    await page.waitFor(() => document.querySelector('dialog section.answer-findings:not([hidden])'), { message: 'findings after Try again' });
    await page.evaluate(() => {
      window.__writes = [];
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: (s) => { window.__writes.push(s); return Promise.resolve(); } } });
    });
    await page.click('dialog .copy-summary');
    await page.waitFor(() => window.__writes.length === 1, { message: 'copied' });
    const [summary] = await page.evaluate(() => window.__writes);
    assert.deepEqual(summary.split('\n').slice(3, 11), [
      'Your business was named 1st',
      '',
      'Findings',
      `– ${EN}`,
      '– В ответе не сказано про басконский чизкейк.',
      '  Стоит добавить его в описание.',
      '',
      'Businesses named (4)',
    ]);
    assertNoJsErrors(page);
  });

  test('D.4 Save as PDF: an answer with findings gets "Findings" + ul.pr-findings after its result, verbatim; one without gets none; no extra request for them', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { detail: async (id) => (id === LATEST.id ? withFindings(id, FINDINGS) : null) });
    await openLatest(page);
    await page.evaluate(() => {
      window.prints = [];
      window.print = () => {
        const r = document.getElementById('print-report');
        window.prints.push([...r.querySelectorAll('.pr-answer')].map((s) => ({
          head: s.querySelector('h2').textContent,
          h3: [...s.querySelectorAll('h3')].map((h) => h.textContent),
          findings: [...s.querySelectorAll('ul.pr-findings > li')].map((li) => [li.textContent, li.getAttribute('lang')]),
          afterResult: !!s.querySelector('.pr-result ~ h3 + ul.pr-findings'),
          ws: s.querySelector('ul.pr-findings > li') ? getComputedStyle(s.querySelector('ul.pr-findings > li')).whiteSpace : null,
        })));
      };
    });
    await page.click('dialog .pdf-button');
    await page.waitFor(() => !document.querySelector('#pdf-menu').hidden, { message: 'PDF menu' });
    await page.clickText('This answer', { within: '#pdf-menu button' });
    await page.waitFor(() => window.prints.length === 1, { message: 'printed' });
    let [one] = await page.evaluate(() => window.prints);
    assert.equal(one.length, 1);
    assert.deepEqual(one[0].h3, ['Findings', 'Businesses named (4)', 'Full answer']);
    assert.deepEqual(one[0].findings, [[EN, null], [RU, 'ru']]);
    assert.equal(one[0].afterResult, true);
    assert.equal(answerCalls(page).length, 0, 'This answer comes from memory');
    await page.evaluate(() => { window.dispatchEvent(new Event('afterprint')); window.dispatchEvent(new Event('pointerdown')); });
    // Several answers: only 9979's section has findings.
    await page.click('dialog .pdf-button');
    await page.waitFor(() => !document.querySelector('#pdf-menu').hidden, { message: 'PDF menu' });
    const labels = await page.evaluate(() => [...document.querySelectorAll('#pdf-menu button')].map((b) => b.textContent));
    await page.clickText(labels[1], { within: '#pdf-menu button' });
    await page.waitFor(() => window.prints.length === 2, { message: 'printed twice', timeout: 30000 });
    [, one] = await page.evaluate(() => window.prints);
    assert.ok(one.length >= 7, `${one.length} sections`);
    assert.deepEqual(one.map((s) => s.findings.length), [2, ...one.slice(1).map(() => 0)], 'newest first: only the latest has findings');
    assert.ok(one.slice(1).every((s) => !s.h3.includes('Findings')));
    assertNoJsErrors(page);
  });
});
