// The answer popup v3, package P3 (ТЗ v3 Е; owner's decision 6 of 21 Oct 2026): Save as PDF through the browser's own
// print dialog. A menu by the number of answers (this one; all; the last 7; the last 14), nothing fetched before a
// choice; for several answers the details come one at a time, strictly in turn, newest first, from memory when
// already loaded, with "Preparing i of n…" and Cancel; failures are named and can be retried or left out. Then a
// print-only report (a cover and one section per answer), the title as the file name, window.print(), and all of it
// undone once printing is over (print() blocked until its dialog closed, else the next press or key in the page).
// window.print is stubbed: it records what would be printed.
// Seed: company 2 → "The Ned" (12), "Dog-friendly" (1), question 1; llm 1 = ChatGPT gpt-4o, llm 2 = Claude
// claude-opus-5-5 (both active). Points and answers are stubbed; dates in Europe/Moscow (GMT+3).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, TEST_TIMEOUT } from './fixture.js';
import { waitChart, apiCalls, signIn, clickPoint, dialogGone } from './ui.js';

const POINTS_RE = /\/api\/v2\/analytics_data\.json\?/;
const ANSWER_RE = /\/api\/v2\/analytics_data\/\d+\.json$/;
const ZONE = 'Europe/Moscow';
const DESK = { width: 1440, height: 900 };
const PHONE = { width: 375, height: 812, mobile: true };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// n answers of one assistant, a day apart from 2 Oct 2026 09:00Z; ids base+1 … base+n. Every third is not named,
// the rest named 1st…3rd, so the report has all three kinds of result.
const series = (base, n) => Array.from({ length: n }, (_, k) => ({
  id: base + k + 1,
  created_at: new Date(Date.UTC(2026, 9, 2 + k, 9, 0)).toISOString(),
  min_position: k % 3 === 2 ? null : (k % 3) + 1,
  mentions_count: k % 3 === 2 ? 0 : 1,
}));
const idOf = (url) => Number(url.match(/(\d+)\.json$/)[1]);
const answer = (id, created_at = '2026-10-20T12:00:00Z') => ({
  id, created_at,
  question: { id: 1, offering_id: 1, text: 'Which hotels in London are best for dog-friendly?' },
  response_text: `Answer ${id}.\n\n1. **Shop ${id}**: first.\n\n2. **The Ned**: second.`,
  mentions: [
    { id: 1, position: 1, context: 'first.', recognized: { id: id * 10 + 1, category_id: 1, title: `Shop ${id}` } },
    { id: 2, position: 2, context: 'second.', recognized: { id: 77, category_id: 1, title: 'The Ned' } },
  ],
});

// Company 2's analytics page with both assistants' points and the answers stubbed; window.print recorded.
async function pdfPage(fresh, t, { viewport = DESK, gpt, claude = [], detail } = {}) {
  const ctx = await fresh(t, { viewport });
  const { page } = ctx;
  const all = [...gpt, ...claude];
  await page.setTimezone(ZONE);
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await signIn(ctx, 2);
  await page.route(POINTS_RE, (req) => ({ status: 200, body: Number(new URL(req.url).searchParams.get('llm_id')) === 2 ? claude : gpt }));
  const body = (id) => answer(id, all.find((p) => p.id === id)?.created_at);
  await page.route(ANSWER_RE, (req) => (detail ? detail(idOf(req.url), body) : { status: 200, body: body(idOf(req.url)) }));
  await page.goto(`${ctx.mock.base}/admin/analytics?place=12`);
  await waitChart(page, { place: 12, offering: 1, question: 1, llm: 1 });
  await stubPrint(page);
  page.requests.length = 0;
  return ctx;
}
// window.print records the report as it is at that moment, and returns at once (as on iOS); `window.printBlockMs`
// makes it block that long first, as a desktop print dialog does until it is closed.
const stubPrint = (page) => page.evaluate(() => {
  window.prints = [];
  window.printBlockMs = 0;
  window.print = () => {
    const r = document.getElementById('print-report');
    const t0 = Date.now();
    while (Date.now() - t0 < window.printBlockMs) { /* the dialog is open */ }
    window.prints.push({
      title: document.title,
      inBody: r?.parentElement === document.body,
      ariaHidden: r?.getAttribute('aria-hidden') ?? null,
      screenDisplay: r ? getComputedStyle(r).display : null,
      covers: r ? r.querySelectorAll('.pr-cover').length : 0,
      cover: r?.querySelector('.pr-cover') ? {
        h1: r.querySelector('.pr-cover h1').textContent,
        facts: [...r.querySelectorAll('.pr-facts dt')].map((dt) => `${dt.textContent}: ${dt.nextElementSibling.textContent}`),
        rows: [...r.querySelectorAll('.pr-summary tbody tr')].map((tr) => [...tr.cells].map((c) => c.textContent).join(' | ')),
        zone: r.querySelector('.pr-zone').textContent,
      } : null,
      heads: r ? [...r.querySelectorAll('.pr-answer h2')].map((h) => h.textContent) : [],
      missing: r ? [...r.querySelectorAll('.pr-missing')].map((p) => p.closest('.pr-answer').querySelector('h2').textContent) : [],
      first: r?.querySelector('.pr-answer:not(.pr-failed)') ? (() => {
        const s = r.querySelector('.pr-answer:not(.pr-failed)');
        return {
          context: s.querySelector('.pr-context')?.textContent ?? null,
          question: s.querySelector('.pr-question')?.textContent ?? null,
          result: s.querySelector('.pr-result').textContent,
          h3: [...s.querySelectorAll('h3')].map((h) => h.textContent),
          names: [...s.querySelectorAll('.pr-mention')].map((li) => `${li.querySelector('.pr-name').textContent}${li.classList.contains('pr-ours') ? ' [ours]' : ''}`),
          bold: [...s.querySelectorAll('.pr-ours .pr-name strong')].map((b) => b.textContent),
          quotes: [...s.querySelectorAll('.pr-quote')].map((q) => q.textContent),
          text: s.querySelector('.pr-text').textContent,
          strong: [...s.querySelectorAll('.pr-text strong')].map((b) => b.textContent),
        };
      })() : null,
    });
  };
});
const prints = (page) => page.evaluate(() => window.prints);
// The stub returns at once, as print() does on iOS: the report and the title stay until the next press in the page
// (afterprint alone, early or late, changes nothing). This is the browser's afterprint, then that press.
const backFromPrint = (page) => page.evaluate(() => {
  window.dispatchEvent(new Event('afterprint'));
  window.dispatchEvent(new Event('pointerdown'));
});
const answerCalls = (page) => apiCalls(page, 'GET', /^\/analytics_data\/\d+\.json$/).map((c) => idOf(c.path));
const pointCalls = (page) => apiCalls(page, 'GET', /^\/analytics_data\.json$/).map((c) => Number(c.query.llm_id));
// The popup's PDF controls as shown now.
const pdf = (page) => page.evaluate(() => {
  const d = document.querySelector('dialog.answer-dialog');
  if (!d) return null;
  const btn = d.querySelector('.pdf-button');
  const menu = d.querySelector('#pdf-menu');
  const bar = d.querySelector('.pdf-progress');
  const ae = document.activeElement;
  return {
    button: btn.textContent, expanded: btn.getAttribute('aria-expanded'), controls: btn.getAttribute('aria-controls'), disabled: btn.getAttribute('aria-disabled'),
    menu: menu.hidden ? null : [...menu.querySelectorAll('button')].map((b) => b.textContent),
    bar: bar ? bar.querySelector('.pdf-progress-text').textContent : null,
    barButtons: bar ? [...bar.querySelectorAll('button')].map((b) => b.textContent) : [],
    locks: {
      prev: d.querySelector('.nav-prev')?.getAttribute('aria-disabled') ?? null,
      next: d.querySelector('.nav-next')?.getAttribute('aria-disabled') ?? null,
      tabs: [...d.querySelectorAll('.popup-tabs .switch-tab')].map((b) => b.getAttribute('aria-disabled')),
      dots: [...new Set([...d.querySelectorAll('svg.strip g.sp')].map((g) => g.getAttribute('aria-disabled')))],
    },
    report: !!document.getElementById('print-report'),
    title: document.title,
    focus: ae === d ? 'dialog' : ae?.matches('.pdf-button') ? 'pdf' : ae?.closest('.pdf-progress') ? `bar: ${ae.textContent}` : ae?.closest('#pdf-menu') ? `menu: ${ae.textContent}` : ae?.textContent ?? null,
  };
});
const openMenu = async (page) => {
  await page.click('dialog .pdf-button');
  await page.waitFor(() => !document.querySelector('#pdf-menu').hidden, { message: 'PDF menu' });
};
const choose = (page, label) => page.clickText(label, { within: '#pdf-menu button' });
const waitPrints = (page, n) => page.waitFor((k) => window.prints.length >= k, { message: `print() called ${n} times` }, n);
const shown = (page, id) => page.waitFor((n) => {
  const d = document.querySelector('dialog.answer-dialog');
  return d && !d.querySelector('.answer-cols[aria-busy]') && d.querySelector('ol.mentions .mention-jump')?.firstChild.textContent === `Shop ${n}`;
}, { message: `answer ${id} not drawn` }, id);
const fmt = (page, iso, year = false) => page.evaluate((s, y) => new Date(s).toLocaleString('en-GB', { day: 'numeric', month: 'short', ...(y ? { year: 'numeric' } : {}), hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }), iso, year);
const ymd = (page, iso) => page.evaluate((s) => new Date(s).toLocaleDateString('en-CA'), iso);

e2eSuite('e2e: answer popup v3 — Save as PDF (ТЗ v3 Е)', (fresh) => {
  test('Е acceptance 18: the menu by the number of answers — 1: this answer; 5: all 5; 7: all 7 (once); 8 and 9: last 7, all n; 14: last 7, last 14; opening it asks nothing; Esc and a click elsewhere close it', { timeout: TEST_TIMEOUT }, async (t) => {
    // ChatGPT has one answer, Claude five: both counts on one page, through the popup's tabs.
    let { page } = await pdfPage(fresh, t, { gpt: series(9300, 1), claude: series(9400, 5) });
    await clickPoint(page, 0);
    await shown(page, 9301);
    let s = await pdf(page);
    assert.deepEqual([s.button, s.expanded, s.controls, s.disabled, s.menu], ['Save as PDF', 'false', 'pdf-menu', 'false', null]);
    await openMenu(page);
    s = await pdf(page);
    assert.deepEqual([s.menu, s.expanded], [['This answer'], 'true']);
    // Esc closes the menu only: the focus back on the button, the popup stays.
    await page.press('Escape');
    s = await pdf(page);
    assert.deepEqual([s.menu, s.expanded, s.focus], [null, 'false', 'pdf']);
    assert.equal(await page.evaluate(() => document.querySelector('dialog.answer-dialog')?.open), true);
    await page.click('dialog .popup-tabs .switch-tab[data-llm="2"]');
    await shown(page, 9401); // Claude's answer closest in time to ChatGPT's 9301
    await openMenu(page);
    assert.deepEqual((await pdf(page)).menu, ['This answer', 'All 5 answers']);
    // A click elsewhere in the popup closes it.
    await page.click('dialog .answer-col-text');
    assert.equal((await pdf(page)).menu, null);
    // The keyboard: Enter opens, Tab walks the choices in order, then Close.
    await page.evaluate(() => document.querySelector('dialog .pdf-button').focus());
    await page.press('Enter');
    const order = [];
    for (let i = 0; i < 3; i++) { await page.press('Tab'); order.push((await pdf(page)).focus); }
    assert.deepEqual(order, ['menu: This answer', 'menu: All 5 answers', 'Close']);
    await page.press('Escape');
    assert.equal(await page.evaluate(() => !!document.querySelector('dialog.answer-dialog')), true, 'the first Esc after the menu closes the menu');
    await sleep(200);
    assert.deepEqual([answerCalls(page), pointCalls(page)], [[9301, 9401], [2]], 'opening the menu asks nothing');
    assert.equal((await prints(page)).length, 0);
    assertNoJsErrors(page);

    // Nine and fourteen.
    ({ page } = await pdfPage(fresh, t, { gpt: series(9300, 9), claude: series(9400, 14) }));
    await clickPoint(page, 8);
    await shown(page, 9309);
    await openMenu(page);
    assert.deepEqual((await pdf(page)).menu, ['This answer', 'Last 7 answers', 'All 9 answers']);
    await page.press('Escape');
    await page.click('dialog .popup-tabs .switch-tab[data-llm="2"]');
    await shown(page, 9409);
    await openMenu(page);
    assert.deepEqual((await pdf(page)).menu, ['This answer', 'Last 7 answers', 'Last 14 answers']);
    assertNoJsErrors(page);

    // Exactly seven (deviation from the table, owner's rule "fewer than N → all"): the same seven answers are
    // offered once, as "All 7", not twice.
    ({ page } = await pdfPage(fresh, t, { gpt: series(9300, 7), claude: series(9400, 8) }));
    await clickPoint(page, 6);
    await shown(page, 9307);
    await openMenu(page);
    assert.deepEqual((await pdf(page)).menu, ['This answer', 'All 7 answers']);
    await page.press('Escape');
    await page.click('dialog .popup-tabs .switch-tab[data-llm="2"]');
    await shown(page, 9407);
    await openMenu(page);
    assert.deepEqual((await pdf(page)).menu, ['This answer', 'Last 7 answers', 'All 8 answers']);
    assertNoJsErrors(page);
  });

  test('Е acceptance 19: Last 7 of 9 — exactly 7 requests, one after another, newest first, "Preparing i of 7…"; while printing the title is the file name and the report has a cover and 7 answers; the next press after printing undoes it all', { timeout: TEST_TIMEOUT }, async (t) => {
    const GPT = series(9300, 9);
    let page;
    let inflight = 0, most = 0;
    const seen = [];
    ({ page } = await pdfPage(fresh, t, { gpt: GPT, detail: async (id, body) => {
      inflight += 1; most = Math.max(most, inflight);
      if (seen.length || id !== 9301) seen.push(await page.evaluate(() => document.querySelector('.pdf-progress-text')?.textContent ?? null));
      await sleep(30);
      inflight -= 1;
      return { status: 200, body: body(id) };
    } }));
    await clickPoint(page, 0); // the oldest: not among the last 7
    await shown(page, 9301);
    const before = await page.evaluate(() => document.title);
    seen.length = 0; most = 0;
    await openMenu(page);
    await choose(page, 'Last 7 answers');
    await waitPrints(page, 1);
    assert.deepEqual(answerCalls(page), [9301, 9309, 9308, 9307, 9306, 9305, 9304, 9303], 'exactly 7, newest first');
    assert.equal(most, 1, 'never two at once: each starts after the one before has come');
    assert.deepEqual(seen, [1, 2, 3, 4, 5, 6, 7].map((i) => `Preparing ${i} of 7…`));
    const [p] = await prints(page);
    assert.equal(p.title, `The Ned – ChatGPT – Last 7 – ${await ymd(page, GPT[8].created_at)}`);
    assert.deepEqual([p.inBody, p.ariaHidden, p.screenDisplay], [true, 'true', 'none'], 'a direct child of body, never on screen');
    assert.equal(p.covers, 1);
    assert.equal(p.heads.length, 7);
    assert.equal(p.heads[0], `Answer 9 of 9 · ${await fmt(page, GPT[8].created_at, true)} (GMT+3)`);
    assert.equal(p.heads[6], `Answer 3 of 9 · ${await fmt(page, GPT[2].created_at, true)} (GMT+3)`);
    assert.equal(p.cover.h1, 'How AI names The Ned');
    // ТЗ v5 G 17: no "Business" fact: the h1 names the business.
    assert.deepEqual(p.cover.facts.slice(0, 6), [
      'You offer: Dog-friendly', 'Question: “Which hotels in London are best for dog-friendly?”',
      'AI assistant: ChatGPT (gpt-4o)',
      `Period: ${await fmt(page, GPT[2].created_at, true)} – ${await fmt(page, GPT[8].created_at, true)}`,
      'Answers: Last 7',
      // ТЗ v4 4.3: answers 3–9 of 9 (k % 3: 1st, 2nd, not named): 4 named, places 1, 1, 2, 2 (review F3: two middle
      // places, so no usual one), one a day; no "Not named in 3 answers" next to "4 of 7" (review A1/V5).
      'Summary: Named in 4 of 7 · Best 1st · Answered on 7 different days',
    ]);
    assert.match(p.cover.facts[6], /^Generated: \d{1,2} \w{3,4} \d{4}, \d\d:\d\d \(GMT\+3\)$/);
    assert.equal(p.cover.rows.length, 7);
    assert.equal(p.cover.rows[0], `9 of 9 | ${await fmt(page, GPT[8].created_at, true)} | not named`);
    assert.equal(p.cover.rows[1], `8 of 9 | ${await fmt(page, GPT[7].created_at, true)} | named 2nd`);
    assert.equal(p.cover.zone, 'Times are in your time zone (GMT+3).');
    // The newest answer in full: 9309 is not named; its list and its whole text are there anyway.
    assert.deepEqual([p.first.context, p.first.result], [null, 'Your business was not named']);
    assert.deepEqual(p.first.h3, ['Businesses named (2)', 'Full answer']);
    assert.deepEqual(p.first.names, ['1. Shop 9309', '2. The Ned']);
    assert.deepEqual(p.first.quotes, ['“first.”', '“second.”']);
    assert.deepEqual(p.first.strong, ['Shop 9309', 'The Ned'], '**x** stays bold');
    // During print the focus is on the button; once printing is over the report goes and the title comes back.
    assert.equal((await pdf(page)).focus, 'pdf');
    await backFromPrint(page);
    const s = await pdf(page);
    assert.deepEqual([s.report, s.title, s.bar, s.focus, s.disabled], [false, before, null, 'pdf', 'false']);
    assert.deepEqual([s.locks.prev, s.locks.next, s.locks.tabs, s.locks.dots], ['true', 'false', [null, null], [null]], 'the popup works again');
    // Again: all from memory now, no request, straight to print.
    await openMenu(page);
    await choose(page, 'Last 7 answers');
    await waitPrints(page, 2);
    assert.equal(answerCalls(page).length, 8, 'answers in memory are never asked again');
    await backFromPrint(page);
    assertNoJsErrors(page);
  });

  test('Е acceptance 20: Cancel at 3 of 7 — nothing more is asked, print is not called, no report; while preparing the arrows, dots, tabs and the button wait and ←/→ do nothing; Esc cancels too, then closes', { timeout: TEST_TIMEOUT }, async (t) => {
    let release;
    let gate = new Promise((r) => { release = r; });
    let hold = 9307;
    const { page } = await pdfPage(fresh, t, { gpt: series(9300, 9), claude: series(9400, 3), detail: async (id, body) => {
      if (id === hold) await gate;
      return { status: 200, body: body(id) };
    } });
    await clickPoint(page, 4);
    await shown(page, 9305);
    const title = await page.evaluate(() => document.title);
    await openMenu(page);
    await choose(page, 'Last 7 answers');
    await page.waitFor(() => document.querySelector('.pdf-progress-text')?.textContent === 'Preparing 3 of 7…', { message: '3 of 7' });
    let s = await pdf(page);
    assert.deepEqual(s.barButtons, ['Cancel']);
    assert.equal(s.focus, 'bar: Cancel', 'the menu choice is gone: the focus is on Cancel');
    assert.deepEqual(s.locks, { prev: 'true', next: 'true', tabs: ['true', 'true'], dots: ['true'] });
    assert.equal(s.disabled, 'true');
    // Nothing moves: keys, arrows, dots and tabs all wait.
    await page.evaluate(() => document.querySelector('dialog.answer-dialog').focus());
    await page.press('ArrowLeft');
    await page.click('dialog .nav-next');
    await page.click('dialog svg.strip g.sp[data-id="9301"] .dot');
    await page.click('dialog .popup-tabs .switch-tab[data-llm="2"]');
    await page.click('dialog .pdf-button');
    await sleep(200);
    assert.deepEqual(answerCalls(page), [9305, 9309, 9308, 9307]);
    assert.deepEqual(pointCalls(page), []);
    assert.equal((await pdf(page)).menu, null);
    assert.equal(await page.evaluate(() => document.querySelector('dialog #answer-pos .pos-text').textContent.startsWith('Answer 5 of 9')), true);
    // Reading still works: a business still jumps to its place in the full answer.
    await page.click('dialog .mention-jump');
    assert.equal(await page.evaluate(() => document.querySelectorAll('dialog .answer-line.is-hit').length), 1);
    await page.clickText('Cancel', { within: '.pdf-progress button' });
    s = await pdf(page);
    assert.deepEqual([s.bar, s.focus, s.disabled, s.locks.prev, s.locks.tabs], [null, 'pdf', 'false', 'false', [null, null]]);
    release();
    await sleep(300);
    assert.deepEqual(answerCalls(page), [9305, 9309, 9308, 9307], 'no request after Cancel');
    assert.deepEqual([(await prints(page)).length, (await pdf(page)).report, (await pdf(page)).title], [0, false, title]);
    // The popup is usable again; the late 9307 was kept.
    await page.press('ArrowRight');
    await shown(page, 9306);

    // Esc while preparing: cancels, the popup stays; the next Esc closes it.
    gate = new Promise((r) => { release = r; });
    hold = 9304;
    await openMenu(page);
    await choose(page, 'Last 7 answers'); // 9309, 9308, 9307, 9306, 9305 in memory; 9304 waits
    await page.waitFor(() => document.querySelector('.pdf-progress-text')?.textContent === 'Preparing 6 of 7…', { message: '6 of 7' });
    await page.press('Escape');
    s = await pdf(page);
    assert.deepEqual([s.bar, s.focus], [null, 'pdf']);
    assert.equal(await page.evaluate(() => document.querySelector('dialog.answer-dialog')?.open), true);
    release();
    await sleep(200);
    assert.deepEqual(answerCalls(page), [9305, 9309, 9308, 9307, 9306, 9304]);
    await page.press('Escape');
    await dialogGone(page);
    assert.equal((await prints(page)).length, 0);
    assertNoJsErrors(page);
  });

  test('Е acceptance 21: a 500 on one answer — "1 of 7 answers couldn\'t be loaded: <when>."; Try again asks for that one only; Save without them prints with "This answer couldn\'t be loaded."', { timeout: TEST_TIMEOUT }, async (t) => {
    const GPT = series(9300, 9);
    let fails = 2;
    const { page } = await pdfPage(fresh, t, { gpt: GPT, detail: async (id, body) => (id === 9305 && fails-- > 0 ? { status: 500, body: { error: 'boom' } } : { status: 200, body: body(id) }) });
    await clickPoint(page, 0);
    await shown(page, 9301);
    await openMenu(page);
    await choose(page, 'Last 7 answers');
    await page.waitFor(() => document.querySelector('.pdf-progress')?.querySelectorAll('button').length === 3, { message: 'failure line' });
    const failed = `1 of 7 answers couldn't be loaded: ${await fmt(page, GPT[4].created_at)}.`;
    let s = await pdf(page);
    assert.deepEqual([s.bar, s.barButtons, s.focus], [failed, ['Try again', 'Save without them', 'Cancel'], 'bar: Try again']);
    assert.deepEqual(answerCalls(page), [9301, 9309, 9308, 9307, 9306, 9305, 9304, 9303], 'the run went on after the failure');
    assert.equal((await prints(page)).length, 0);
    assert.equal(s.locks.prev, 'true', 'still preparing: the popup waits for a choice');
    await page.clickText('Try again', { within: '.pdf-progress button' });
    await page.waitFor((n) => document.querySelector('.pdf-progress-text')?.textContent === n && document.querySelectorAll('.pdf-progress button').length === 3, { message: 'failed again' }, failed);
    assert.deepEqual(answerCalls(page).slice(8), [9305], 'Try again asks for the failed one only');
    await page.clickText('Save without them', { within: '.pdf-progress button' });
    await waitPrints(page, 1);
    const [p] = await prints(page);
    assert.equal(p.heads.length, 7);
    assert.deepEqual(p.missing, [`Answer 5 of 9 · ${await fmt(page, GPT[4].created_at, true)} (GMT+3)`]);
    assert.equal(await page.evaluate(() => document.querySelector('#print-report .pr-missing').textContent), "This answer couldn't be loaded.");
    // ТЗ v4 4.3: the summary counts the answer left out too: it comes from the points, not from the details.
    assert.equal(p.cover.facts.find((f) => f.startsWith('Summary:')), 'Summary: Named in 4 of 7 · Best 1st · Answered on 7 different days');
    await backFromPrint(page);
    s = await pdf(page);
    assert.deepEqual([s.bar, s.report, s.locks.prev], [null, false, 'true'], 'done: the first answer is open, so ‹ is at its end');
    // Once it loads, the next PDF asks for that one only and has nothing missing.
    await openMenu(page);
    await choose(page, 'Last 7 answers');
    await waitPrints(page, 2);
    assert.deepEqual(answerCalls(page).slice(9), [9305]);
    assert.deepEqual((await prints(page))[1].missing, []);
    await backFromPrint(page);
    assertNoJsErrors(page);
  });

  test('Е: This answer — from memory with no request and no cover: the context line, the result, the businesses with ours marked, the full text; after a failed load, one request first', { timeout: TEST_TIMEOUT }, async (t) => {
    const GPT = series(9300, 5);
    let fail = 1;
    const { page } = await pdfPage(fresh, t, { gpt: GPT, detail: async (id, body) => (id === 9304 && fail-- > 0 ? { status: 500, body: { error: 'boom' } } : { status: 200, body: body(id) }) });
    await clickPoint(page, 4);
    await shown(page, 9305);
    await openMenu(page);
    await choose(page, 'This answer');
    await waitPrints(page, 1);
    assert.deepEqual(answerCalls(page), [9305], 'in memory: no request');
    let [p] = await prints(page);
    assert.equal(p.title, `The Ned – ChatGPT – This answer – ${await ymd(page, GPT[4].created_at)}`);
    assert.deepEqual([p.covers, p.heads], [0, [`Answer 5 of 5 · ${await fmt(page, GPT[4].created_at, true)} (GMT+3)`]]);
    // Review F7: the business, the offer and the assistant as a kicker, the question as the report's serif title.
    assert.deepEqual([p.first.context, p.first.question], ['The Ned · Dog-friendly · ChatGPT (gpt-4o)', '“Which hotels in London are best for dog-friendly?”']);
    assert.equal(p.first.result, 'Your business was named 2nd');
    assert.deepEqual(p.first.names, ['1. Shop 9305', '2. The Ned — Your business [ours]']);
    assert.deepEqual(p.first.bold, ['The Ned'], 'ours is bold');
    assert.match(p.first.text, /^Answer 9305\./);
    await backFromPrint(page);
    // 9304 fails to load in the popup; This answer then asks for it once and prints.
    await page.press('ArrowLeft');
    await page.waitFor(() => document.querySelector('dialog .answer-cols .error-block'), { message: 'load error' });
    await openMenu(page);
    await choose(page, 'This answer');
    await waitPrints(page, 2);
    assert.deepEqual(answerCalls(page), [9305, 9304, 9304]);
    p = (await prints(page))[1];
    assert.deepEqual([p.missing, p.first.result], [[], 'Your business was named 1st']);
    // Review F5: the answer is in memory now, so the popup shows it too, not the old "Couldn't load this answer".
    await shown(page, 9304);
    assert.equal(await page.evaluate(() => !!document.querySelector('dialog .answer-cols .error-block')), false);
    assert.deepEqual(answerCalls(page), [9305, 9304, 9304], 'drawn from memory, no extra request');
    await backFromPrint(page);
    assertNoJsErrors(page);
  });

  test('Е acceptance 22: in print only the report shows — #app and the dialog display:none, #print-report block, black text; on screen it is hidden; any other print (Cmd+P) prints the page', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await pdfPage(fresh, t, { gpt: series(9300, 3) });
    // Review F1: no report → a plain print shows the page, not a blank sheet.
    const plain = () => page.evaluate(() => ({
      app: getComputedStyle(document.getElementById('app')).display,
      dialog: document.querySelector('dialog.answer-dialog') ? getComputedStyle(document.querySelector('dialog.answer-dialog')).display : null,
      cls: document.documentElement.classList.contains('print-report'),
    }));
    await page.send('Emulation.setEmulatedMedia', { media: 'print' });
    const noPopup = await plain();
    await page.send('Emulation.setEmulatedMedia', { media: '' });
    assert.deepEqual([noPopup.app !== 'none', noPopup.dialog, noPopup.cls], [true, null, false], 'Cmd+P on the page');
    await clickPoint(page, 2);
    await shown(page, 9303);
    await page.send('Emulation.setEmulatedMedia', { media: 'print' });
    const withPopup = await plain();
    await page.send('Emulation.setEmulatedMedia', { media: '' });
    assert.notEqual(withPopup.app, 'none', 'Cmd+P with the popup open');
    assert.notEqual(withPopup.dialog, 'none');
    await openMenu(page);
    await choose(page, 'All 3 answers');
    await waitPrints(page, 1);
    assert.equal((await prints(page))[0].cover.facts.find((f) => f.startsWith('Answers:')), 'Answers: All 3');
    // ТЗ v4 4.3: all three (1st, 2nd, not named), one a day.
    assert.equal((await prints(page))[0].cover.facts.find((f) => f.startsWith('Summary:')), 'Summary: Named in 2 of 3 · Best 1st · Answered on 3 different days');
    const look = () => page.evaluate(() => {
      const cs = (el) => getComputedStyle(el);
      const r = document.getElementById('print-report');
      return {
        app: cs(document.getElementById('app')).display,
        dialog: cs(document.querySelector('dialog.answer-dialog')).display,
        report: cs(r).display,
        color: cs(r.querySelector('.pr-text')).color,
        h1: cs(r.querySelector('h1')).color,
        bg: cs(r.querySelector('.pr-mention')).backgroundColor,
        breakCover: cs(r.querySelector('.pr-cover')).breakAfter,
        breakAnswer: cs(r.querySelectorAll('.pr-answer')[1]).breakBefore,
        font: cs(r.querySelector('.pr-text')).fontFamily,
      };
    });
    const screen = await look();
    assert.equal(screen.report, 'none');
    assert.notEqual(screen.dialog, 'none');
    await page.send('Emulation.setEmulatedMedia', { media: 'print' });
    const paper = await look();
    await page.send('Emulation.setEmulatedMedia', { media: '' });
    assert.deepEqual([paper.app, paper.dialog, paper.report], ['none', 'none', 'block']);
    assert.deepEqual([paper.color, paper.h1, paper.bg], ['rgb(0, 0, 0)', 'rgb(0, 0, 0)', 'rgba(0, 0, 0, 0)']);
    assert.deepEqual([paper.breakCover, paper.breakAnswer], ['page', 'page']);
    assert.match(paper.font, /Georgia/);
    await backFromPrint(page);
    assert.equal((await pdf(page)).report, false);
    await page.send('Emulation.setEmulatedMedia', { media: 'print' });
    const after = await plain();
    await page.send('Emulation.setEmulatedMedia', { media: '' });
    assert.equal(after.cls, false);
    assert.notEqual(after.app, 'none', 'after the PDF, Cmd+P prints the page again');
    assertNoJsErrors(page);
  });

  test('Е: Last 14 of 14 — 13 requests (the open one is in memory), never more than 14 per press; another assistant\'s PDF after a tab switch; closing the popup while preparing stops it: no print, no report, the title unchanged', { timeout: TEST_TIMEOUT }, async (t) => {
    let release;
    const gate = new Promise((r) => { release = r; });
    const { page } = await pdfPage(fresh, t, { gpt: series(9300, 14), claude: series(9400, 8), detail: async (id, body) => {
      if (id === 9406) await gate;
      return { status: 200, body: body(id) };
    } });
    const title = await page.evaluate(() => document.title);
    await clickPoint(page, 0);
    await shown(page, 9301);
    await openMenu(page);
    await choose(page, 'Last 14 answers');
    await waitPrints(page, 1);
    const calls = answerCalls(page);
    assert.equal(calls.length, 14);
    assert.deepEqual(calls.slice(1), Array.from({ length: 13 }, (_, k) => 9314 - k), 'newest first; 9301 from memory');
    assert.equal((await prints(page))[0].heads.length, 14);
    await backFromPrint(page);
    // Claude in the popup: its PDF is Claude's own answers, and Claude's name is on it.
    await page.click('dialog .popup-tabs .switch-tab[data-llm="2"]');
    await shown(page, 9401);
    await openMenu(page);
    assert.deepEqual((await pdf(page)).menu, ['This answer', 'Last 7 answers', 'All 8 answers']);
    await choose(page, 'Last 7 answers');
    await page.waitFor(() => document.querySelector('.pdf-progress-text')?.textContent === 'Preparing 3 of 7…', { message: '3 of 7' });
    // Close the popup mid-way.
    await page.click('dialog .dialog-close');
    await dialogGone(page);
    release();
    await sleep(300);
    assert.deepEqual(answerCalls(page).slice(15), [9408, 9407, 9406], 'nothing after the popup closed');
    assert.equal((await prints(page)).length, 1);
    assert.equal(await page.evaluate(() => !!document.getElementById('print-report')), false);
    assert.equal(await page.evaluate(() => document.title), title);
    assert.equal(await page.evaluate(() => document.activeElement?.matches('svg.chart g.pt') && document.activeElement.dataset.id), '9301', 'the focus back on the point that opened it');
    assertNoJsErrors(page);
  });

  test('Е.5 after printing (review F4): a dialog that blocks — undone as print() returns; print() that returns at once (iOS) with an early afterprint — the report, the class and the file name stay until the next key or press; a screen that names itself meanwhile keeps its title', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await pdfPage(fresh, t, { gpt: series(9300, 3) });
    const before = await page.evaluate(() => document.title);
    const state = () => page.evaluate(() => ({
      report: !!document.getElementById('print-report'),
      cls: document.documentElement.classList.contains('print-report'),
      title: document.title,
    }));
    await clickPoint(page, 2);
    await shown(page, 9303);
    const file = `The Ned – ChatGPT – This answer – ${await ymd(page, series(9300, 3)[2].created_at)}`;
    // Desktop: print() blocks while its dialog is open; when it returns, printing is over.
    await page.evaluate(() => { window.printBlockMs = 700; });
    await openMenu(page);
    await choose(page, 'This answer');
    await waitPrints(page, 1);
    const [p1] = await prints(page);
    assert.deepEqual([p1.title, p1.inBody], [file, true], 'the file name while the dialog was open');
    assert.deepEqual(await state(), { report: false, cls: false, title: before }, 'all undone as print() returned');
    // iOS: print() returns at once and afterprint comes before the sheet has read the page.
    await page.evaluate(() => {
      window.printBlockMs = 0;
      const print = window.print;
      window.print = () => { print(); window.dispatchEvent(new Event('afterprint')); };
    });
    await openMenu(page);
    await choose(page, 'This answer');
    await waitPrints(page, 2);
    await sleep(100);
    assert.deepEqual(await state(), { report: true, cls: true, title: file }, 'an early afterprint changes nothing');
    await page.send('Emulation.setEmulatedMedia', { media: 'print' });
    const paper = await page.evaluate(() => getComputedStyle(document.getElementById('print-report')).display);
    await page.send('Emulation.setEmulatedMedia', { media: '' });
    assert.equal(paper, 'block', 'the sheet still gets the report');
    await page.press('Tab');
    assert.deepEqual(await state(), { report: false, cls: false, title: before }, 'the next key undoes it');
    // Again, and this time the page goes to another screen (Back, a link) before any press: the popup closes, the
    // print is undone, and the new screen's title is not overwritten by the old one.
    await openMenu(page);
    await choose(page, 'This answer');
    await waitPrints(page, 3);
    assert.equal((await state()).title, file);
    await page.evaluate(() => { history.pushState(null, '', '/admin/hotels/new'); window.dispatchEvent(new PopStateEvent('popstate')); });
    await dialogGone(page);
    await sleep(200);
    const after = await state();
    assert.deepEqual([after.report, after.cls], [false, false]);
    assert.notEqual(after.title, file);
    assert.notEqual(after.title, before, 'not the analytics page\'s title');
    assert.match(after.title, /AI check$/);
    assertNoJsErrors(page);
  });

  test('Е at 375: Save as PDF and Close fit in the head, the menu and the progress line stay on the sheet, no sideways scroll', { timeout: TEST_TIMEOUT }, async (t) => {
    let release;
    const gate = new Promise((r) => { release = r; });
    const { page } = await pdfPage(fresh, t, { viewport: PHONE, gpt: series(9300, 9), detail: async (id, body) => {
      if (id === 9308) await gate;
      return { status: 200, body: body(id) };
    } });
    await clickPoint(page, 8);
    await shown(page, 9309);
    await openMenu(page);
    const g = await page.evaluate(() => {
      const r = (s) => document.querySelector(s).getBoundingClientRect();
      const btn = r('dialog .pdf-button'), close = r('dialog .dialog-close'), menu = r('#pdf-menu'), title = r('#answer-title');
      return {
        row: Math.abs((btn.top + btn.bottom) / 2 - (close.top + close.bottom) / 2) < 1 && btn.right <= close.left && title.right <= btn.left,
        inside: btn.left >= 0 && close.right <= innerWidth && menu.left >= 0 && menu.right <= innerWidth,
        tall: [Math.round(btn.height), Math.round(document.querySelector('#pdf-menu button').getBoundingClientRect().height)],
        sideways: document.querySelector('dialog').scrollWidth > document.querySelector('dialog').clientWidth + 1,
      };
    });
    assert.deepEqual([g.row, g.inside, g.sideways], [true, true, false], JSON.stringify(g));
    assert.deepEqual(g.tall, [44, 48]);
    await choose(page, 'Last 7 answers');
    await page.waitFor(() => document.querySelector('.pdf-progress-text')?.textContent === 'Preparing 2 of 7…', { message: 'progress' }); // 9309 is in memory
    const bar = await page.evaluate(() => {
      const b = document.querySelector('dialog .pdf-progress').getBoundingClientRect();
      const head = document.querySelector('dialog .dialog-head').getBoundingClientRect();
      return { under: Math.abs(b.top - head.bottom) < 1, inside: b.left >= 0 && b.right <= innerWidth };
    });
    assert.deepEqual(bar, { under: true, inside: true });
    release();
    await waitPrints(page, 1);
    await backFromPrint(page);
    assertNoJsErrors(page);
  });

  // Review V5/A1/F5: the cover's summary in plain words: a business never named reads "Not named in any of 3", one named
  // in every answer at the same place "Named in all 3 · Always 1st"; never "Named in 0 of n", never the not-named count
  // beside "k of n".
  test('Е cover summary in plain words: "Not named in any of 3 · Answered on 3 different days"; "Named in all 3 · Always 1st · Answered on 3 different days"', { timeout: TEST_TIMEOUT }, async (t) => {
    const none = series(9300, 3).map((p) => ({ ...p, min_position: null, mentions_count: 0 }));
    const all1 = series(9400, 3).map((p) => ({ ...p, min_position: 1, mentions_count: 1 }));
    for (const [gpt, want] of [[none, 'Summary: Not named in any of 3 · Answered on 3 different days'], [all1, 'Summary: Named in all 3 · Always 1st · Answered on 3 different days']]) {
      const { page } = await pdfPage(fresh, t, { gpt });
      await clickPoint(page, 2);
      await shown(page, gpt[2].id);
      await openMenu(page);
      await choose(page, 'All 3 answers');
      await waitPrints(page, 1);
      const facts = (await prints(page))[0].cover.facts;
      assert.equal(facts.find((f) => f.startsWith('Summary:')), want);
      assert.ok(!facts.some((f) => /Named in 0 of|Not named in \d+ answer/.test(f)), facts.join(' | '));
      await backFromPrint(page);
      assertNoJsErrors(page);
      await page.close();
    }
  });
});
