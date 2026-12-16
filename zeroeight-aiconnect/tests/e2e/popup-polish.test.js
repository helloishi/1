// The answer popup v3 after the review of 22 Oct 2026 (popup v2 review, findings C1 and F1–F11): closing the popup
// stops a PDF at once (not a task later), headings of the AI's Markdown read as subheads on screen and on paper,
// the print report keeps an answer's tail together and says whose answer each page is, a failed answer is marked on
// the cover and runs on, the loading line is seen on a phone and moves nothing on a desktop, an assistant without
// answers gets a box that fits, the PDF failure line breaks only between times, the strip dots look locked while a
// PDF is prepared, the menu's cue is a drawn chevron, and a phone in landscape gets a full sheet with the answer
// starting on its first screen.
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
const LANDSCAPE = { width: 844, height: 390, mobile: true };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const idOf = (url) => Number(url.match(/(\d+)\.json$/)[1]);

// n answers a day apart from 2 Oct 2026 09:00Z, ids base+1 … base+n; `kinds` gives each one's result: a number is
// its place, 'u' named without a place, 'n' not named (default: 1st, 2nd, not named, again and again).
const series = (base, n, kinds = null) => Array.from({ length: n }, (_, k) => {
  const kind = kinds ? kinds[k] : k % 3 === 2 ? 'n' : (k % 3) + 1;
  return {
    id: base + k + 1,
    created_at: new Date(Date.UTC(2026, 9, 2 + k, 9, 0)).toISOString(),
    min_position: typeof kind === 'number' ? kind : null,
    mentions_count: kind === 'n' ? 0 : 1,
  };
});
// A long answer in the AI's light Markdown: headings, a numbered list, bullets and closing lines.
const LONG = (id) => [
  `Answer ${id}. London has plenty of dog-friendly hotels.`,
  '',
  '## Hotels in the centre',
  '',
  ...Array.from({ length: 8 }, (_, k) => [`${k + 1}. **Shop ${id}-${k}**: a hotel with a garden, a park nearby and staff who keep treats at the desk for every dog that stays.`, '']).flat(),
  `9. **The Ned**: second.`,
  '',
  '### Good to know',
  '',
  '- Ask about the size limits.',
  '- Ask about the extra fee.',
  '',
  'Policies change, so check before you book.',
].join('\n');
const answer = (id, created_at = '2026-10-20T12:00:00Z') => ({
  id, created_at,
  question: { id: 1, offering_id: 1, text: 'Which hotels in London are best for dog-friendly?' },
  response_text: LONG(id),
  mentions: [
    { id: 1, position: 1, context: 'a hotel with a garden', recognized: { id: id * 10 + 1, category_id: 1, title: `Shop ${id}-0` } },
    { id: 2, position: 2, context: 'second.', recognized: { id: 77, category_id: 1, title: 'The Ned' } },
  ],
});

// Company 2's analytics page with both assistants' points and the answers stubbed; window.print recorded and
// returning at once (as on iOS), so the report stays until the next press and can be looked at in print media.
async function popupPage(fresh, t, { viewport = DESK, gpt, claude = [], detail } = {}) {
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
  await page.evaluate(() => { window.prints = []; window.print = () => { window.prints.push(document.title); }; });
  page.requests.length = 0;
  return ctx;
}
const answerCalls = (page) => apiCalls(page, 'GET', /^\/analytics_data\/\d+\.json$/).map((c) => idOf(c.path));
const shown = (page, id) => page.waitFor((n) => {
  const d = document.querySelector('dialog.answer-dialog');
  return d && !d.querySelector('.answer-cols[aria-busy]') && d.querySelector('ol.mentions .mention-jump')?.firstChild.textContent === `Shop ${n}-0`;
}, { message: `answer ${id} not drawn` }, id);
const openMenu = async (page) => {
  await page.click('dialog .pdf-button');
  await page.waitFor(() => !document.querySelector('#pdf-menu').hidden, { message: 'PDF menu' });
};
const choose = (page, label) => page.clickText(label, { within: '#pdf-menu button' });
const waitPrints = (page, n) => page.waitFor((k) => window.prints.length >= k, { message: `print() called ${n} times` }, n);
const fmt = (page, iso) => page.evaluate((s) => new Date(s).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }), iso);
const printMedia = (page, on) => page.send('Emulation.setEmulatedMedia', on
  ? { media: 'print' }
  : { media: '', features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });

e2eSuite('e2e: answer popup v3 — review of 22 Oct 2026 (C1, F1–F11)', (fresh) => {
  // C1: Close, the backdrop and leaving the screen only call dialog.close(); its "close" event (which used to be the
  // only thing that stopped the run) comes a task later. A detail that settles in between must not send the next one.
  // fetch is replaced in the page so the response settles in the very task of the press, before the close event.
  test('C1: closing the popup while a PDF is prepared — a response that settles before the "close" event sends no further request', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await popupPage(fresh, t, { gpt: series(9300, 9) });
    await clickPoint(page, 8);
    await shown(page, 9309);
    await page.evaluate(() => {
      const real = window.fetch;
      window.calls = [];
      window.held = [];
      window.fetch = (url, opts) => {
        const m = String(url).match(/\/analytics_data\/(\d+)\.json$/);
        if (!m) return real(url, opts);
        const id = Number(m[1]);
        window.calls.push(id);
        const body = JSON.stringify({ id, created_at: '2026-10-05T09:00:00Z', question: { id: 1, offering_id: 1, text: 'q' }, response_text: 'x', mentions: [] });
        // A settled response whose body reads in microtasks only.
        return new Promise((resolve) => window.held.push(() => resolve({ type: 'basic', status: 200, ok: true, text: () => Promise.resolve(body) })));
      };
    });
    await openMenu(page);
    await choose(page, 'Last 7 answers');
    await page.waitFor(() => window.held.length === 1, { message: 'the first detail on its way' });
    // Dots look locked while preparing (review F8), as the arrows and the tabs do.
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('dialog svg.strip g.sp')).opacity), '0.45');
    const r = await page.evaluate(() => {
      const d = document.querySelector('dialog.answer-dialog');
      d.addEventListener('close', () => { window.atClose = window.calls.slice(); });
      d.querySelector('.dialog-close').click();
      window.held.shift()(); // the response settles now, in this task
      return window.calls.slice();
    });
    assert.deepEqual(r, [9308]);
    await dialogGone(page);
    await sleep(300);
    assert.deepEqual(await page.evaluate(() => [window.atClose, window.calls]), [[9308], [9308]], 'nothing sent after Close');
    assert.equal(await page.evaluate(() => window.prints.length), 0, 'no print');
    assert.equal(await page.evaluate(() => !!document.getElementById('print-report')), false);
    assertNoJsErrors(page);
  });

  // F2 on screen and F1/F2 on paper: heading lines are tagged and set as subheads; in print a paragraph never splits,
  // a list stays together, a heading stays with what follows, and the last three lines never stand alone.
  test('F1/F2: Markdown headings are subheads (bold, larger, the text unchanged); in print the lines keep together — heading with what follows, a list as one, the tail of three', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await popupPage(fresh, t, { gpt: series(9300, 3) });
    await clickPoint(page, 2);
    await shown(page, 9303);
    // Build 55-37 (owner's decision 78, second step): the text is drawn from its Markdown (mdView, line mode), so a
    // heading line is the heading itself, by the AI's level under the column's h3 ("##" → h4, "###" → h5), each line
    // of it still one .answer-line; "closer to what follows" is now its own margins (less below than above).
    const s = await page.evaluate(() => {
      const d = document.querySelector('dialog.answer-dialog');
      const lines = [...d.querySelectorAll('.answer-col-text .answer-line')];
      const heads = lines.filter((l) => /^H[1-6]$/.test(l.tagName));
      const body = lines.find((l) => l.tagName === 'SPAN');
      const px = (l, k) => parseFloat(getComputedStyle(l)[k]);
      return {
        heads: heads.map((l) => [l.tagName, l.className, l.textContent.trim()]),
        weight: heads.map((l) => getComputedStyle(l).fontWeight),
        bigger: heads.every((l) => px(l, 'fontSize') > px(body, 'fontSize')),
        closer: heads.every((l) => px(l, 'marginBottom') < px(l, 'marginTop')),
        hashes: lines.some((l) => l.textContent.includes('#')),
      };
    });
    assert.deepEqual(s, {
      heads: [['H4', 'md-h2 answer-line', 'Hotels in the centre'], ['H5', 'md-h3 answer-line', 'Good to know']],
      weight: ['700', '700'], bigger: true, closer: true, hashes: false,
    });
    await openMenu(page);
    await choose(page, 'This answer');
    await waitPrints(page, 1);
    await printMedia(page, true);
    // On paper: a line never splits, the lines of a paragraph keep together, an item stays whole, a bulleted list of
    // one-line items stays together (the numbered ranking may part between items, as its blank lines let it before),
    // a heading stays with what follows, the last block never stands alone; paragraphs spaced like print.
    const p = await page.evaluate(() => {
      const text = document.querySelector('#print-report .pr-text');
      const lines = [...text.querySelectorAll('.answer-line')];
      const cs = (l) => getComputedStyle(l);
      const heads = lines.filter((l) => /^H[1-6]$/.test(l.tagName));
      const items = (sel) => [...text.querySelectorAll(`${sel} > li`)];
      return {
        heads: heads.map((l) => [l.textContent.trim(), cs(l).fontWeight, cs(l).breakAfter]),
        inside: [...new Set(lines.map((l) => cs(l).breakInside))],
        items: [...new Set(items(':is(ul, ol)').map((li) => cs(li).breakInside))],
        bullets: items('ul').map((li) => cs(li).breakBefore),
        ranking: items('ol').map((li) => cs(li).breakBefore),
        tail: cs(text.querySelector('.md').lastElementChild).breakBefore,
        // paragraphs are spaced like print, not a full blank line
        gap: parseFloat(cs(text.querySelector('.md > p')).marginBottom) < parseFloat(cs(lines[0]).fontSize),
      };
    });
    await printMedia(page, false);
    assert.deepEqual(p.heads, [['Hotels in the centre', '700', 'avoid'], ['Good to know', '700', 'avoid']]);
    assert.deepEqual(p.inside, ['avoid']);
    assert.deepEqual(p.items, ['avoid'], 'an item never splits');
    assert.deepEqual(p.bullets, ['auto', 'avoid'], 'the bullets of one list stay together');
    assert.equal(p.ranking.length, 9);
    assert.deepEqual([...new Set(p.ranking)], ['auto'], 'the numbered ranking may part between its items');
    assert.equal(p.tail, 'avoid', 'the closing line never stands alone');
    assert.equal(p.gap, true);
    await page.evaluate(() => window.dispatchEvent(new Event('pointerdown')));
    assertNoJsErrors(page);
  });

  // F7 and F11: whose answer each page is, a serif head over the result, a one-answer report titled by its question;
  // a failed answer is marked on the cover and runs on under the one before instead of taking a page.
  test('F7/F11: report heads — every section names the business and assistant, the h2 is a serif title over a smaller result; one answer is titled by its question; a left-out answer is marked on the cover and runs on', { timeout: TEST_TIMEOUT }, async (t) => {
    const GPT = series(9300, 9);
    const { page } = await popupPage(fresh, t, { gpt: GPT, detail: async (id, body) => (id === 9305 ? { status: 500, body: { error: 'boom' } } : { status: 200, body: body(id) }) });
    await clickPoint(page, 8);
    await shown(page, 9309);
    await openMenu(page);
    await choose(page, 'This answer');
    await waitPrints(page, 1);
    await printMedia(page, true);
    const one = await page.evaluate(() => {
      const s = document.querySelector('#print-report .pr-answer');
      const px = (el) => parseFloat(getComputedStyle(el).fontSize);
      return {
        context: s.querySelector('.pr-context').textContent,
        question: [s.querySelector('h1.pr-question')?.textContent, getComputedStyle(s.querySelector('h1.pr-question')).fontFamily.includes('Georgia')],
        order: [...s.children].slice(0, 3).map((c) => c.className || c.tagName.toLowerCase()),
        titleOverHead: px(s.querySelector('.pr-question')) > px(s.querySelector('h2')),
      };
    });
    await printMedia(page, false);
    assert.deepEqual(one, {
      context: 'The Ned · Dog-friendly · ChatGPT (gpt-4o)',
      question: ['“Which hotels in London are best for dog-friendly?”', true],
      order: ['pr-context', 'pr-question', 'h2'],
      titleOverHead: true,
    });
    await page.evaluate(() => window.dispatchEvent(new Event('pointerdown')));
    await openMenu(page);
    await choose(page, 'Last 7 answers');
    await page.waitFor(() => document.querySelectorAll('.pdf-progress button').length === 3, { message: 'failure line' });
    await page.clickText('Save without them', { within: '.pdf-progress button' });
    await waitPrints(page, 2);
    await printMedia(page, true);
    const many = await page.evaluate(() => {
      const r = document.getElementById('print-report');
      const secs = [...r.querySelectorAll('.pr-answer')];
      const h2 = getComputedStyle(secs[0].querySelector('h2'));
      const res = getComputedStyle(secs[0].querySelector('.pr-result'));
      return {
        kickers: [...new Set(secs.map((s) => s.querySelector('.pr-kicker')?.textContent))],
        context: r.querySelectorAll('.pr-context, .pr-question').length,
        h2: [h2.fontFamily.includes('Georgia'), parseFloat(h2.fontSize) > parseFloat(res.fontSize) + 6],
        missingRow: [...r.querySelectorAll('.pr-summary tbody tr')].filter((tr) => tr.classList.contains('pr-row-missing')).map((tr) => tr.cells[2].textContent),
        rows: r.querySelectorAll('.pr-summary tbody tr').length,
        breaks: secs.map((s) => [s.classList.contains('pr-failed'), getComputedStyle(s).breakBefore]),
      };
    });
    await printMedia(page, false);
    assert.deepEqual(many.kickers, ['The Ned · ChatGPT (gpt-4o)']);
    assert.equal(many.context, 0, 'no one-answer title in a report of several');
    assert.deepEqual(many.h2, [true, true]);
    assert.equal(many.rows, 7);
    assert.deepEqual(many.missingRow, ['named 2nd · answer not included']);
    // newest first: 9309 … 9303; 9305 is the 5th section and runs on under 9306
    assert.deepEqual(many.breaks, [[false, 'auto'], [false, 'page'], [false, 'page'], [false, 'page'], [true, 'auto'], [false, 'page'], [false, 'page']]);
    await page.evaluate(() => window.dispatchEvent(new Event('pointerdown')));
    assertNoJsErrors(page);
  });

  // F3: on a phone a reader deep in the answer presses ‹: the loading line must be on screen at once.
  test('F3: at 375, scrolled deep into the answer, ‹ brings the sheet to the top at once — "Loading the answer…" is on screen while it loads', { timeout: TEST_TIMEOUT }, async (t) => {
    let release;
    const gate = new Promise((r) => { release = r; });
    const { page } = await popupPage(fresh, t, { viewport: PHONE, gpt: series(9300, 3), detail: async (id, body) => {
      if (id === 9302) await gate;
      return { status: 200, body: body(id) };
    } });
    await clickPoint(page, 2);
    await shown(page, 9303);
    const before = await page.evaluate(() => { const d = document.querySelector('dialog.answer-dialog'); d.scrollTop = 900; return d.scrollTop; });
    assert.ok(before > 400, `the sheet scrolls (${before})`);
    await page.click('dialog .nav-prev');
    await page.waitFor(() => document.querySelector('dialog .answer-headline .loading-line'), { message: 'loading line' });
    const s = await page.evaluate(() => {
      const d = document.querySelector('dialog.answer-dialog');
      const line = d.querySelector('.answer-headline .loading-line').getBoundingClientRect();
      const top = d.querySelector('.dialog-top').getBoundingClientRect();
      return { scroll: d.scrollTop, seen: line.top >= top.bottom - 1 && line.bottom <= innerHeight };
    });
    assert.deepEqual(s, { scroll: 0, seen: true });
    release();
    await shown(page, 9302);
    assert.deepEqual(answerCalls(page), [9303, 9302]);
    assertNoJsErrors(page);
  });

  // F4: walking the answers at 1440 never moves the columns: a result with the not-ranked note, one without, and
  // the loading line, all in the same height.
  test('F4: at 1440 the columns\' top edge stays put while walking — with and without the not-ranked note, and while "Loading the answer…" shows', { timeout: TEST_TIMEOUT }, async (t) => {
    let release;
    const gate = new Promise((r) => { release = r; });
    const GPT = series(9300, 3, [3, 'u', 1]);
    const { page } = await popupPage(fresh, t, { gpt: GPT, detail: async (id, body) => {
      if (id === 9302) await gate;
      return { status: 200, body: body(id) };
    } });
    const colsTop = () => page.evaluate(() => Math.round(document.querySelector('dialog .answer-cols').getBoundingClientRect().top));
    await clickPoint(page, 2);
    await shown(page, 9303);
    const top0 = await colsTop();
    await page.click('dialog .nav-prev');
    await page.waitFor(() => document.querySelector('dialog .answer-headline .loading-line'), { message: 'loading line' });
    const during = await page.evaluate(() => {
      const d = document.querySelector('dialog.answer-dialog');
      const line = d.querySelector('.answer-headline .loading-line').getBoundingClientRect();
      const head = d.querySelector('.answer-headline').getBoundingClientRect();
      const note = d.querySelector('.not-ranked-note');
      // the note's text, not its full-width block
      const rg = document.createRange();
      if (note) rg.selectNodeContents(note);
      return { inside: line.top >= head.top && line.bottom <= head.bottom, note: !!note, clear: !note || line.left >= rg.getBoundingClientRect().right };
    });
    assert.deepEqual(during, { inside: true, note: true, clear: true });
    assert.equal(await colsTop(), top0, 'loading, with the note');
    release();
    await shown(page, 9302);
    assert.equal(await colsTop(), top0, 'loaded, with the note');
    await page.click('dialog .nav-prev');
    await shown(page, 9301);
    assert.equal(await colsTop(), top0, 'loaded, without the note');
    assertNoJsErrors(page);
  });

  // F5: an assistant without answers gets a box that fits, without a rule under the headline; its answers back,
  // the fixed height is back.
  test('F5: at 1440 an assistant without answers — the box shrinks to what it has, no rule under the headline; back to ChatGPT, the fixed height again', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await popupPage(fresh, t, { gpt: series(9300, 3), claude: [] });
    await clickPoint(page, 2);
    await shown(page, 9303);
    const box = () => page.evaluate(() => {
      const d = document.querySelector('dialog.answer-dialog');
      const kids = [...d.children].reduce((s, c) => s + c.getBoundingClientRect().height, 0);
      return { h: Math.round(d.getBoundingClientRect().height), kids: Math.round(kids), rule: getComputedStyle(d.querySelector('.answer-headline')).borderBottomWidth };
    });
    const full = await box();
    assert.equal(full.h, 855, '95dvh (owner\'s decisions of 5 and 12 Nov 2026; it was min(88dvh, 920px))');
    await page.click('dialog .popup-tabs .switch-tab[data-llm="2"]');
    await page.waitFor(() => document.querySelector('dialog .answer-nav .notice'), { message: 'no answers' });
    const bare = await box();
    assert.ok(bare.h < 400 && bare.h <= bare.kids + 4, JSON.stringify(bare));
    assert.equal(bare.rule, '0px');
    await page.click('dialog .popup-tabs .switch-tab[data-llm="1"]');
    await shown(page, 9303);
    const back = await box();
    assert.deepEqual([back.h, back.rule], [855, '1px']);
    assertNoJsErrors(page);
  });

  // F6: the failure line breaks only between times, and on a phone its three actions share one row.
  test('F6: at 375 the PDF failure line keeps each time whole and its actions on one row; the bar stays compact', { timeout: TEST_TIMEOUT }, async (t) => {
    const GPT = series(9300, 9);
    const { page } = await popupPage(fresh, t, { viewport: PHONE, gpt: GPT, detail: async (id, body) => ([9301, 9303].includes(id) ? { status: 500, body: { error: 'boom' } } : { status: 200, body: body(id) }) });
    await clickPoint(page, 8);
    await shown(page, 9309);
    await openMenu(page);
    await choose(page, 'All 9 answers');
    await page.waitFor(() => document.querySelectorAll('.pdf-progress button').length === 3, { message: 'failure line' });
    const s = await page.evaluate(() => {
      const bar = document.querySelector('dialog .pdf-progress');
      const whens = [...bar.querySelectorAll('.pdf-when')];
      const tops = [...bar.querySelectorAll('button')].map((b) => { const r = b.getBoundingClientRect(); return Math.round((r.top + r.bottom) / 2); });
      return {
        text: bar.querySelector('.pdf-progress-text').textContent,
        whens: whens.map((w) => [w.textContent, getComputedStyle(w).whiteSpace, w.getClientRects().length]),
        oneRow: Math.max(...tops) - Math.min(...tops) <= 4,
        inside: [...bar.querySelectorAll('button')].every((b) => b.getBoundingClientRect().right <= innerWidth),
        h: Math.round(bar.getBoundingClientRect().height),
      };
    });
    const w1 = await fmt(page, GPT[0].created_at), w3 = await fmt(page, GPT[2].created_at);
    assert.equal(s.text, `2 of 9 answers couldn't be loaded: ${w1}; ${w3}.`);
    assert.deepEqual(s.whens, [[w1, 'nowrap', 1], [w3, 'nowrap', 1]]);
    assert.deepEqual([s.oneRow, s.inside], [true, true], JSON.stringify(s));
    assert.ok(s.h <= 110, `bar ${s.h}px`);
    await page.clickText('Cancel', { within: '.pdf-progress button' });
    assertNoJsErrors(page);
  });

  // F9: the menu's cue is drawn (no glyph to underline, no stray dot), and turns over when the menu is open.
  test('F9: Save as PDF\'s cue is a drawn chevron (no text), pointing down, up while the menu is open', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await popupPage(fresh, t, { gpt: series(9300, 3) });
    await clickPoint(page, 2);
    await shown(page, 9303);
    const cue = () => page.evaluate(() => {
      const a = getComputedStyle(document.querySelector('dialog .pdf-button'), '::after');
      return { content: a.content, down: a.borderTopWidth, up: a.borderBottomWidth };
    });
    assert.deepEqual(await cue(), { content: '""', down: '5px', up: '0px' });
    await openMenu(page);
    assert.deepEqual(await cue(), { content: '""', down: '0px', up: '5px' });
    assertNoJsErrors(page);
  });

  // F10: a phone in landscape gets the full sheet, and the list of businesses starts on the first screen.
  test('F10: at 844×390 the popup is a full sheet and the list title is on the first screen; the strip is the low one', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await popupPage(fresh, t, { viewport: LANDSCAPE, gpt: series(9300, 3), claude: series(9400, 2) });
    await clickPoint(page, 2);
    await shown(page, 9303);
    const s = await page.evaluate(() => {
      const d = document.querySelector('dialog.answer-dialog');
      const r = d.getBoundingClientRect();
      const title = d.querySelector('.answer-col-list .col-head').getBoundingClientRect();
      return {
        sheet: [Math.round(r.left), Math.round(r.top), Math.round(r.width) === innerWidth, Math.round(r.height) === innerHeight],
        titleSeen: title.bottom <= innerHeight - 40,
        stripH: Number(d.querySelector('svg.strip').getAttribute('viewBox').split(' ')[3]),
        navH: Math.round(d.querySelector('.answer-nav').getBoundingClientRect().height),
        sideways: d.scrollWidth > d.clientWidth + 1,
      };
    });
    assert.deepEqual([s.sheet, s.titleSeen, s.stripH, s.sideways], [[0, 0, true, true], true, 48, false], JSON.stringify(s));
    assert.ok(s.navH >= 48, `the strip row keeps its height (${s.navH})`);
    assertNoJsErrors(page);
  });
});
