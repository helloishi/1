// Build 55-39 P3: "Why am I not in AI answers?" and "Summary of AI answers" as the design spec accepted on 13 Nov 2026
// draws them (docs/design-1.5.0/result.json, functions "why" and "summary", boards Why, Summary and Phone; owner's
// questions 5, 6, 7 and 15), with contract 1.5.1's category (owner's decisions of 13 Nov 2026). What e2e/why.test.js
// and e2e/summary.test.js do not pin in depth:
// - owner's question 5: both windows in the answer popup's 95% frame from 840 × 600, the body a centred grid (a 220px
//   rail, a 40px gap, a reading column of at most 680px) that scrolls on its own under the head and context, the rail
//   sticking; under that one column with only the head sticking;
// - why: the chart line and the intro follow what step 4 showed (never named / named but never given a place; one
//   assistant / several; the period), the primary "Ask AI why", the rail ("Ask again", the note), "Copy text" in the
//   head with the first reply, the footer and the two links ("Edit what you offer" → the offers screen; "Create a
//   question" → the questions editor), the menu's " · asking…" / " · ready";
// - owner's question 6 and the category: the earlier why replies are the question's GET /responses rows with category
//   "why_because" (a blank one, another question's, a follow-up, a summary or a row with no category never), oldest
//   numbered first, the newest on top, the earlier folded newest first; while the read is on its way the column is
//   "nothing asked" (fix round A of 55-39: the intro and "Ask AI why", never an empty window), an Ask pressed meanwhile
//   merges with the stored replies that land later; a failed read leaves "Ask AI why" and is not read again on the next
//   opening (once per question per page);
// - owner's question 7: the earlier summaries folded under "Earlier summaries (n)" in the rail, newest first, each
//   under "Previous summary · Made …" (fix round C of 55-39; was "Made …"), in ink-2 under the #CFCAC0 rule, in the
//   column after the latest (opened, the column brings them into view, the focus stays); the
//   rail's "MADE" and date; while one is written Make is grey on tint (ink-2).
// Data: the owner's WOLK (tests/e2e/wolk.js), with GET /responses, POST /responses/why_because and GET / POST
// /summaries answered by the test.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, TEST_TIMEOUT } from './fixture.js';
import { apiCalls, until } from './ui.js';
import { wolkPage, settled, LLMS3, SERIES, QUESTIONS } from './wolk.js';
import { pt } from './chart-geometry.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DIALOG = 'dialog.reading-dialog';
const WHY_ITEM = 'aside.side button.side-item[data-insight="why"]';
const SUM_ITEM = 'aside.side button.side-item[data-insight="summary"]';
const ASK = `${DIALOG} button.why-ask`;
const LIST_RE = /\/api\/v2\/responses\?[^#]*$/;
const WHY_PATH = /\/api\/v2\/responses\/why_because$/;
const SUM_RE = /\/api\/v2\/summaries(\?[^#]*)?$/;
const CLAUDE = '?place=12&llm=2';
// The page's clock on 5 Nov 2026, 12:00 UTC (Date.now moves on from there with real time), for the test whose 30-day
// period must hold the WOLK answers of 20-21 Oct 2026 (tests/e2e/wolk.js) and Gemini's of 1 Nov. Without it the period
// lost Claude's answers on 20 Nov 2026 and the "6 answers (30 days)" line failed (found in the full run of 55-44,
// 29 Nov 2026; the same date drift as e2e/insights-menu.test.js, fixed there the same way; not caused by 55-44).
const NOV5 = `(() => { const realNow = Date.now.bind(Date); const offset = ${Date.parse('2026-11-05T12:00:00Z')} - realNow(); Date.now = () => realNow() + offset; })();`;
const onNov5 = (ctx) => ctx.page.send('Page.addScriptToEvaluateOnNewDocument', { source: NOV5 });
const text = (title) => [`# ${title}`, '', 'The answers lean on **reviews** that never mention WOLK.', '',
  '| Source | How often |', '|---|---|', '| Guest reviews | Often |', '', '- Say “cheesecake” on your website.'].join('\n');
const whyRow = (id, qid, at, body, extra = {}) => ({ id, base_response_id: null, created_at: at, request_text: 'THE PRODUCT OWNER\'S PROMPT', response_text: body, question_id: qid, llm_id: 1, category: 'why_because', ...extra });
const sumRow = (id, created, written, body) => ({ id, question_id: 31, response_id: id + 1000, created_at: created, from: null,
  response: { id: id + 1000, base_response_id: null, created_at: written, request_text: 'INTERNAL PROMPT', response_text: body }, to: null, updated_at: written });

// The WOLK page; GET /responses answered by `list(qid)` (a value, or a promise the test resolves).
const page31 = (fresh, t, { list = () => ({ status: 200, body: [] }), ...opts } = {}) => wolkPage(fresh, t, {
  suggested: [], query: CLAUDE, ...opts,
  before: async (ctx) => {
    await ctx.page.route(LIST_RE, (req) => list(Number(new URL(req.url).searchParams.get('question_id'))));
    await opts.before?.(ctx);
  },
});
async function whyRoute(page) {
  const calls = [];
  await page.route(WHY_PATH, () => new Promise((resolve) => { calls.push({ answer: resolve }); }));
  return calls;
}
const openWhy = async (page) => {
  await page.click(WHY_ITEM);
  await page.waitFor((s) => document.querySelector(s)?.open, { message: 'the why dialog' }, DIALOG);
};
const gone = (page) => page.waitFor((s) => !document.querySelector(s), { message: 'the dialog closed' }, DIALOG);
const shown = (page, sel) => page.evaluate((s) => { const e = document.querySelector(s); return !!e && !e.closest('[hidden]') && e.getClientRects().length > 0; }, sel);
const box = (page, sel) => page.evaluate((s) => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map((v) => Math.round(v)); }, sel);
const words = (page, sel) => page.evaluate((s) => document.querySelector(s)?.textContent ?? null, sel);

e2eSuite('e2e: why and summary as the design spec draws them (build 55-39 P3)', (fresh) => {
  test('why at 1440 × 900 (owner\'s question 5): the 95% frame, centred; a centred grid — the 220px rail, 40px, the column at most 680px — that scrolls on its own, the rail sticking; the chart line and the intro (never named); the primary "Ask AI why"; after a reply "Copy text" in the head, the rail\'s "Ask again" and note, the footer and the two links: "Edit what you offer" leads to the offers screen, "Create a question" opens the questions editor (no request)', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await page31(fresh, t, { viewport: { width: 1440, height: 900 } });
    const calls = await whyRoute(page);
    await openWhy(page);
    await page.waitFor((s) => document.querySelector(s)?.getClientRects().length > 0, { message: 'Ask' }, ASK);
    const g = await page.evaluate((s) => {
      const d = document.querySelector(s);
      const r = (e) => e.getBoundingClientRect();
      const ask = d.querySelector('button.why-ask');
      const cs = getComputedStyle(ask);
      return {
        frame: [r(d).left, r(d).top, r(d).width, r(d).height].map(Math.round), inner: [r(d).left + d.clientLeft, d.clientWidth],
        rail: [r(d.querySelector('.reading-rail')).left, r(d.querySelector('.reading-rail')).width].map(Math.round),
        col: [r(d.querySelector('.reading-col')).left, r(d.querySelector('.reading-col')).width].map(Math.round),
        ctx: Math.round(r(d.querySelector('.sheet-context')).left),
        chart: d.querySelector('.reading-chart')?.textContent ?? null, intro: d.querySelector('.why-intro').textContent,
        ask: [ask.textContent, cs.backgroundColor, Math.round(r(ask).height) >= 44, Math.round(r(ask).width) >= 160, !!ask.closest('.reading-col')],
        copy: [...d.querySelectorAll('.reading-copy')].filter((e) => e.getClientRects().length).length,
        note: d.querySelector('.why-note').closest('[hidden]') !== null || d.querySelector('.why-note').hidden,
      };
    }, DIALOG);
    assert.deepEqual(g.frame, [36, 23, 1368, 855], 'the answer popup\'s 95vw × 95dvh, centred');
    const left = Math.round(g.inner[0] + (g.inner[1] - 940) / 2);
    assert.deepEqual([g.rail, g.col, g.ctx], [[left, 220], [left + 260, 680], left], 'a centred 220 + 40 + 680 grid; the context on its left edge');
    assert.equal(g.chart, 'On the chart: Claude gave WOLK no position in any of its 5 answers (All).', 'what step 4 shows: Claude alone, none named, All');
    assert.equal(g.intro, 'Ask an AI assistant why WOLK isn\'t named in answers to this question.');
    assert.deepEqual(g.ask, ['Ask AI why', 'rgb(20, 20, 19)', true, true, true], 'the primary black Ask under the intro, 44px, at least 160px');
    assert.deepEqual([g.copy, g.note], [0, true], 'no Copy text and no note before a reply');
    await page.click(ASK);
    await until(() => calls.length === 1, 'the call');
    calls[0].answer({ status: 200, body: { id: 501, response_text: `${text('Why WOLK is not named')}\n\n${'A long paragraph about reviews and guides. '.repeat(80)}` } });
    await page.waitFor((s) => document.querySelector(`${s} .why-answer > .md`), { message: 'the reply' }, DIALOG);
    const a = await page.evaluate((s) => {
      const d = document.querySelector(s);
      const vis = (e) => !!e && !e.closest('[hidden]') && e.getClientRects().length > 0;
      const copy = [...d.querySelectorAll('.reading-copy')].filter(vis);
      return {
        copy: copy.map((e) => [e.textContent, !!e.closest('.dialog-head')]), note: d.querySelector('.why-note').textContent,
        ask: [d.querySelector('button.why-ask').textContent, !!d.querySelector('button.why-ask').closest('.reading-rail')],
        footer: d.querySelector('.why-footer').textContent,
        links: [...d.querySelectorAll('.why-links > *')].filter(vis).map((e) => [e.tagName, e.textContent, e.getAttribute('href'), e.getAttribute('aria-hidden')]),
      };
    }, DIALOG);
    assert.deepEqual(a, {
      copy: [['Copy text', true]], note: 'AI\'s own reasoning about the answers. Check it before you act.', ask: ['Ask again', true],
      footer: 'This is AI\'s explanation, not a measurement. The chart shows what AI assistants actually answer.',
      // 55-40 visual: the two links are next-step buttons side by side, so the dot between them (aria-hidden) is not drawn
      // (it stays in the page, as on a phone).
      links: [['A', 'Edit what you offer', '/admin/hotels/12/offers', null], ['BUTTON', 'Create a question', null, null]],
    }, 'the head\'s Copy text, the rail, the honest footer and the next steps (the dot hidden from screen readers)');
    // The body scrolls on its own; the head, the context and the rail stay.
    const before = await page.evaluate((s) => { const d = document.querySelector(s); return [d.querySelector('.reading-rail').getBoundingClientRect().top, d.querySelector('.reading-col').getBoundingClientRect().top, d.querySelector('.sheet-context').getBoundingClientRect().top]; }, DIALOG);
    const after = await page.evaluate(async (s) => {
      const d = document.querySelector(s);
      d.querySelector('.sheet-body').scrollTop = 400;
      await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
      return [d.querySelector('.reading-rail').getBoundingClientRect().top, d.querySelector('.reading-col').getBoundingClientRect().top, d.querySelector('.sheet-context').getBoundingClientRect().top, d.scrollTop];
    }, DIALOG);
    assert.ok(Math.abs(after[0] - before[0]) <= 1 && after[1] < before[1] - 300 && after[2] === before[2] && after[3] === 0, `the rail sticks, the column scrolls, the context stays (${before} → ${after})`);
    // "Create a question": the dialog closes, the questions editor opens, nothing is sent; closed, the focus goes to
    // step 2's "Create a question".
    page.requests.length = 0;
    await page.click(`${DIALOG} .why-create`);
    await page.waitFor(() => document.querySelector('dialog.questions-dialog')?.open && !document.querySelector('dialog.reading-dialog'), { message: 'the questions editor' });
    await sleep(200);
    assert.deepEqual(apiCalls(page), [], 'opening the editor sends nothing');
    await page.press('Escape');
    await page.waitFor(() => !document.querySelector('dialog.questions-dialog'), { message: 'the editor closed' });
    assert.equal(await page.evaluate(() => document.activeElement?.matches('.edit-questions')), true, 'the focus on step 2\'s link');
    // "Edit what you offer": the offers screen of the business.
    await openWhy(page);
    await page.waitFor((s) => document.querySelector(`${s} .why-answer > .md`), { message: 'the reply from memory' }, DIALOG);
    await page.click(`${DIALOG} a.why-link`);
    await page.waitFor(() => location.pathname === '/admin/hotels/12/offers', { message: 'the offers screen' });
    await gone(page);
    assertNoJsErrors(page);
  });

  test('why: the chart line and the intro follow what step 4 shows — named but never given a place (question 33: "named WOLK in 1 of its 2 answers but never gave it a place in a list", "doesn\'t get a place"); two assistants and 30 days ("Claude and Gemini gave WOLK no position in any of their 6 answers (30 days)."); a snapshot when the dialog opened', { timeout: TEST_TIMEOUT }, async (t) => {
    const gemini = [pt(9991, '2026-11-01T08:00:00Z', null, 0)];
    const series = (q) => (`${q.question_id}:${q.llm_id}` === '31:3' ? gemini : SERIES[`${q.question_id}:${q.llm_id}`] ?? []);
    const { page } = await page31(fresh, t, { query: '?place=12&question=33&llm=2' });
    await openWhy(page);
    await page.waitFor((s) => document.querySelector(s)?.getClientRects().length > 0, { message: 'Ask' }, ASK);
    assert.deepEqual([await words(page, `${DIALOG} .reading-chart`), await words(page, `${DIALOG} .why-intro`)], [
      'On the chart: Claude named WOLK in 1 of its 2 answers but never gave it a place in a list (All).',
      'Ask an AI assistant why WOLK doesn\'t get a place in answers to this question.',
    ]);
    await page.press('Escape');
    await gone(page);
    const p2 = (await page31(fresh, t, { llms: LLMS3, series, query: '?place=12&llm=2,3&period=30', before: onNov5 })).page;
    await openWhy(p2);
    await p2.waitFor((s) => document.querySelector(s)?.getClientRects().length > 0, { message: 'Ask' }, ASK);
    assert.deepEqual([await words(p2, `${DIALOG} .reading-chart`), await words(p2, `${DIALOG} .why-intro`)], [
      'On the chart: Claude and Gemini gave WOLK no position in any of their 6 answers (30 days).',
      'Ask an AI assistant why WOLK isn\'t named in answers to this question.',
    ], 'several assistants: "their", the combined count, the period as its button reads');
    assertNoJsErrors(page);
    assertNoJsErrors(p2);
  });

  test('why, owner\'s question 6 and contract 1.5.1\'s category: the earlier replies are the question\'s GET /responses rows with category "why_because" (not a blank one, another question\'s, a follow-up, a summary or a row with no category), numbered oldest first, the newest on top with its created_at and "newest", the earlier folded newest first; while the read is on its way the intro and "Ask AI why" (fix round A of 55-39), then the stored replies with no focus taken; Copy text copies the newest ("Text copied.", else the text selected); a failed read leaves "Ask AI why" and is not sent again', { timeout: TEST_TIMEOUT }, async (t) => {
    let release;
    const held = new Promise((r) => { release = r; });
    const rows = [
      { id: 9961, base_response_id: null, created_at: '2026-10-21T14:29:00Z', request_text: QUESTIONS[0].text, response_text: 'An answer.', question_id: 31, llm_id: 2, category: 'question' },
      whyRow(812, 31, '2026-11-13T09:30:00.000Z', text('The newer reply')),
      whyRow(811, 31, '2026-11-12T10:00:00.000Z', text('The older reply')),
      whyRow(813, 31, '2026-11-13T11:00:00.000Z', '  \n '),
      whyRow(814, 32, '2026-11-13T12:00:00.000Z', text('Another question')),
      whyRow(815, 31, '2026-11-13T13:00:00.000Z', text('A follow-up'), { category: 'continue_chat', base_response_id: 9961 }),
      whyRow(816, 31, '2026-11-13T14:00:00.000Z', text('No category'), { category: null }),
      whyRow(817, 31, '2026-11-13T15:00:00.000Z', text('A summary'), { category: 'summary' }),
    ];
    const { page } = await page31(fresh, t, { list: async () => { await held; return { status: 200, body: rows }; } });
    await page.click(WHY_ITEM);
    await page.waitFor((s) => document.querySelector(s)?.open, { message: 'the dialog' }, DIALOG);
    await sleep(300);
    // Fix round A of 55-39 (was: "the column holds while the list is on its way": an empty window with no button): the
    // spec's "Open, nothing asked" state — the intro and the primary "Ask AI why", enabled — until the list lands.
    assert.deepEqual([await shown(page, ASK), await shown(page, `${DIALOG} .why-intro`), await shown(page, `${DIALOG} .why-answer > .md`), await words(page, ASK),
      await page.evaluate((s) => document.querySelector(s).getAttribute('aria-disabled'), ASK)], [true, true, false, 'Ask AI why', null],
    'the intro and "Ask AI why" while the list is on its way');
    const focusBefore = await page.evaluate(() => document.activeElement?.className ?? null);
    release();
    await page.waitFor((s) => document.querySelector(`${s} .why-answer > .md`), { message: 'the stored reply' }, DIALOG);
    assert.equal(await page.evaluate(() => document.activeElement?.className ?? null), focusBefore, 'a stored reply that lands takes no focus');
    assert.equal(await shown(page, `${DIALOG} .why-intro`), false, 'the intro goes with the first reply');
    const when = (iso) => page.evaluate(async (x) => (await import('/admin/texts.js')).fmtWhen(x), iso);
    let r = await page.evaluate((s) => {
      const d = document.querySelector(s);
      const label = d.querySelector('.why-answer > .why-reply-label');
      return { label: [label.tagName, label.textContent, label.getAttribute('aria-label')], newest: getComputedStyle(label.querySelector('.reading-newest')).fontWeight,
        dots: [...label.querySelectorAll('.reading-dot')].map((e) => e.getAttribute('aria-hidden')), md: d.querySelector('.why-answer > .md').textContent,
        toggle: [d.querySelector('.why-earlier-toggle').textContent, d.querySelector('.why-earlier-toggle').getAttribute('aria-expanded'), d.querySelector('.why-earlier-toggle').getAttribute('aria-controls')],
        ask: d.querySelector('button.why-ask').textContent, body: d.querySelector('.sheet-body').textContent };
    }, DIALOG);
    const [w2, w1] = [await when('2026-11-13T09:30:00.000Z'), await when('2026-11-12T10:00:00.000Z')];
    assert.deepEqual(r.label, ['H3', `Reply 2 · ${w2} · newest`, `Reply 2, ${w2}, newest`], 'its created_at; the dots hidden, commas for screen readers');
    assert.deepEqual([r.newest, r.dots], ['600', ['true', 'true']], '"newest" in 600');
    assert.ok(r.md.includes('The newer reply'), 'the newest on top');
    assert.deepEqual([r.toggle, r.ask], [['Earlier replies (1)▸', 'false', 'why-earlier'], 'Ask again'], 'only the two why replies of this question count');
    for (const left of ['Another question', 'A follow-up', 'No category', 'A summary', 'PROMPT']) assert.ok(!r.body.includes(left), `"${left}" is not a why reply`);
    await page.click(`${DIALOG} .why-earlier-toggle`);
    r = await page.evaluate((s) => [...document.querySelectorAll(`${s} #why-earlier .reading-earlier-item`)].map((e) => [e.querySelector('h3').textContent, e.querySelector('.md h4')?.textContent]), DIALOG);
    assert.deepEqual(r, [[`Reply 1 · ${w1}`, 'The older reply']], 'the earlier one, its # under its h3');
    // Copy text: the newest reply as mdPlain gives it; "Text copied." read out once.
    await page.evaluate(() => {
      window.__copied = [];
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (x) => { window.__copied.push(x); } } });
    });
    await page.click(`${DIALOG} .reading-copy-head`);
    await page.waitFor((s) => document.querySelector(`${s} .reading-copy-head`).textContent === 'Copied', { message: 'Copied' }, DIALOG);
    const copied = await page.evaluate(async (s, src) => {
      const { mdPlain } = await import('/admin/texts.js');
      return { same: window.__copied.length === 1 && window.__copied[0] === mdPlain(src), said: document.querySelector(`${s} .sheet-body > .sr-only[aria-live]`).textContent };
    }, DIALOG, text('The newer reply'));
    assert.deepEqual(copied, { same: true, said: 'Text copied.' });
    await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined }));
    await page.click(`${DIALOG} .reading-copy-head`);
    await page.waitFor((s) => document.querySelector(`${s} .copy-fallback`), { message: 'the fallback' }, DIALOG);
    const fb = await page.evaluate((s) => { const b = document.querySelector(`${s} .copy-fallback`); return [document.querySelector(`${s} #why-copy-note`).textContent, b.selectionEnd === b.value.length && b.value.includes('The newer reply'), document.activeElement === b]; }, DIALOG);
    assert.deepEqual(fb, ['Couldn\'t copy. The text is selected below, so you can copy it yourself.', true, true]);
    assertNoJsErrors(page);

    // A failed read: "Ask AI why" (the replies of this page only); opened again, nothing is sent (once per page).
    const p2 = (await page31(fresh, t, { list: () => ({ status: 500, body: { error: 'boom' } }) })).page;
    await openWhy(p2);
    await p2.waitFor((s) => document.querySelector(s)?.getClientRects().length > 0, { message: 'Ask' }, ASK);
    assert.equal(await words(p2, ASK), 'Ask AI why');
    await p2.press('Escape');
    await gone(p2);
    p2.requests.length = 0;
    await openWhy(p2);
    await sleep(300);
    assert.deepEqual(apiCalls(p2), [], 'not read again by the dialog');
    assertNoJsErrors(p2);
  });

  test('fix round A of 55-39: "Ask AI why" pressed while the list is still on its way sends ONE why_because; its reply shows at once, takes the focus from Ask and moves Ask to the rail as "Ask again"; the stored replies that land later merge under it — the page\'s own newest (Reply 3, "this session"), the two stored ones folded — with no second call and the focus kept', { timeout: TEST_TIMEOUT }, async (t) => {
    let release;
    const held = new Promise((r) => { release = r; });
    const rows = [whyRow(811, 31, '2026-11-12T10:00:00.000Z', text('The older reply')), whyRow(812, 31, '2026-11-13T09:30:00.000Z', text('The newer reply'))];
    const { page } = await page31(fresh, t, { list: async () => { await held; return { status: 200, body: rows }; } });
    const calls = await whyRoute(page);
    await openWhy(page);
    await page.waitFor((s) => document.querySelector(s)?.getClientRects().length > 0, { message: 'Ask while the list is on its way' }, ASK);
    await page.click(ASK);
    await until(() => calls.length === 1, 'the why call');
    calls[0].answer({ status: 200, body: { id: 900, response_text: text('Asked meanwhile') } });
    await page.waitFor((s) => document.querySelector(`${s} .why-answer > .md`)?.textContent.includes('Asked meanwhile'), { message: 'the reply' }, DIALOG);
    let r = await page.evaluate((s) => {
      const d = document.querySelector(s);
      return { label: d.querySelector('.why-reply-label').textContent, ask: [d.querySelector('button.why-ask').textContent, !!d.querySelector('button.why-ask').closest('.reading-rail')],
        focus: document.activeElement === d.querySelector('.why-answer'), toggle: d.querySelector('.why-earlier-toggle').hidden };
    }, DIALOG);
    assert.match(r.label, /^Reply 1 · today, \d\d:\d\d \(this session\)$/);
    assert.deepEqual([r.ask, r.focus, r.toggle], [['Ask again', true], true, true], 'Ask in the rail, the focus on the reply, nothing folded yet');
    release();
    await page.waitFor((s) => document.querySelector(`${s} .why-earlier-toggle`)?.textContent.startsWith('Earlier replies (2)'), { message: 'the stored replies merged' }, DIALOG);
    r = await page.evaluate((s) => {
      const d = document.querySelector(s);
      return { label: d.querySelector('.why-reply-label').textContent, md: d.querySelector('.why-answer > .md').textContent.includes('Asked meanwhile'),
        focus: document.activeElement === d.querySelector('.why-answer') };
    }, DIALOG);
    assert.match(r.label, /^Reply 3 · today, \d\d:\d\d \(this session\) · newest$/);
    assert.deepEqual([r.md, r.focus], [true, true], 'the page\'s own reply stays the newest; the focus stays');
    await page.click(`${DIALOG} .why-earlier-toggle`);
    const when = (iso) => page.evaluate(async (x) => (await import('/admin/texts.js')).fmtWhen(x), iso);
    const older = await page.evaluate((s) => [...document.querySelectorAll(`${s} #why-earlier .reading-earlier-item h3`)].map((e) => e.textContent), DIALOG);
    assert.deepEqual(older, [`Reply 2 · ${await when('2026-11-13T09:30:00.000Z')}`, `Reply 1 · ${await when('2026-11-12T10:00:00.000Z')}`]);
    await sleep(200);
    assert.equal(page.requests.filter((x) => WHY_PATH.test(x.url)).length, 1, 'one why_because');
    assert.equal(page.requests.filter((x) => LIST_RE.test(x.url)).length, 1, 'one GET /responses');
    assertNoJsErrors(page);
  });

  test('why, the menu (function "why"): closed while asking, the item reads "· asking…"; the reply comes while it is closed: "· ready" until a dialog is opened, never read out by the menu\'s status line (only the summary\'s is); a failure while closed leaves it plain', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await page31(fresh, t);
    const calls = await whyRoute(page);
    // Build 55-39 P4 (function "menuIA", the status grammar): the item's shown words (its screen-reader words left out),
    // the menu's status line, and what a screen reader hears for the status instead of the dot (", asking…", ", ready
    // to read"; e2e/menu-site-55-39.test.js).
    const item = () => page.evaluate((s) => {
      const b = document.querySelector(s).cloneNode(true);
      const said = [...b.querySelectorAll('.sr-only')].map((x) => x.textContent).join('');
      b.querySelectorAll('.sr-only').forEach((x) => x.remove());
      return [b.textContent, document.querySelector('aside.side p.sr-only[role="status"]').textContent, said];
    }, WHY_ITEM);
    assert.deepEqual(await item(), ['Why am I not in AI answers?', '', '']);
    await openWhy(page);
    await page.waitFor((s) => document.querySelector(s)?.getClientRects().length > 0, { message: 'Ask' }, ASK);
    await page.click(ASK);
    await until(() => calls.length === 1, 'the call');
    await page.press('Escape');
    await gone(page);
    assert.deepEqual(await item(), ['Why am I not in AI answers? · asking…', '', ', asking…']);
    calls[0].answer({ status: 200, body: { id: 501, response_text: text('Why') } });
    await page.waitFor((s) => document.querySelector(`${s} .side-item-word`)?.textContent === 'ready', { message: '· ready' }, WHY_ITEM);
    assert.deepEqual(await item(), ['Why am I not in AI answers? · ready', '', ', ready to read'], 'not read out by the menu');
    await openWhy(page);
    assert.equal((await item())[0], 'Why am I not in AI answers?', 'opened: seen');
    await page.click(ASK);
    await until(() => calls.length === 2, 'the second call');
    await page.press('Escape');
    await gone(page);
    calls[1].answer({ status: 500, body: {} });
    await page.waitFor((s) => !document.querySelector(s).textContent.includes('·'), { message: 'plain' }, WHY_ITEM);
    assert.deepEqual(await item(), ['Why am I not in AI answers?', '', '']);
    assertNoJsErrors(page);
  });

  test('summary at 1440 × 900 (owner\'s questions 5 and 7): the rail — "MADE" over the date, the outlined "Make a new summary" the rail\'s width, the note, "Earlier summaries (2)" closed —; opened, the column brings the two earlier summaries into view, newest first, each under "Previous summary · Made …" in ink-2 under the #CFCAC0 rule (fix round C of 55-39; a summary with no text is none of them), the focus on the toggle; writing: Make grey on tint (ink-2), the band with "Started HH:MM", the summary before it under "Previous summary · Made …"; at 768 one column: the rail a row over the text and only the head sticks', { timeout: TEST_TIMEOUT }, async (t) => {
    const rows = [
      sumRow(3, '2026-11-01T10:00:00.000Z', '2026-11-01T10:40:00.000Z', text('The oldest summary')),
      sumRow(5, '2026-11-10T10:00:00.000Z', '2026-11-10T10:55:00.000Z', text('The latest summary')),
      sumRow(6, '2026-11-11T10:00:00.000Z', '2026-11-11T10:20:00.000Z', ' '),
      sumRow(4, '2026-11-08T10:00:00.000Z', '2026-11-08T10:40:00.000Z', text('The middle summary')),
    ];
    const route = async (ctx) => { await ctx.page.route(SUM_RE, (req) => (req.method === 'POST' ? new Promise(() => {}) : { status: 200, body: rows })); };
    const { page } = await page31(fresh, t, { viewport: { width: 1440, height: 900 }, query: '?place=12&llm=1', before: route });
    await page.click(SUM_ITEM);
    await page.waitFor((s) => document.querySelector(`${s} .sum-text > .md`), { message: 'the summary' }, DIALOG);
    const long = (iso) => page.evaluate((x) => `${new Date(x).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })} (GMT)`, iso);
    let g = await page.evaluate((s) => {
      const d = document.querySelector(s);
      const r = (e) => e.getBoundingClientRect();
      const rail = d.querySelector('.reading-rail');
      const kids = [...rail.querySelectorAll('.sum-made-title, .sum-made-when, .sum-make, .sum-note, .sum-earlier-toggle')].filter((e) => e.getClientRects().length);
      return {
        frame: [r(d).width, r(d).height].map(Math.round),
        rail: kids.map((e) => [e.className.split(' ').find((c) => c.startsWith('sum-')), e.textContent, Math.round(r(e).width)]),
        make: getComputedStyle(d.querySelector('.sum-make')).borderTopColor,
        md: d.querySelector('.sum-text > .md').textContent, expanded: d.querySelector('.sum-earlier-toggle').getAttribute('aria-expanded'),
        earlier: d.querySelector('#sum-earlier').hidden,
      };
    }, DIALOG);
    assert.deepEqual(g.frame, [1368, 855], 'the 95% frame');
    assert.deepEqual(g.rail, [
      ['sum-made-title', 'Made', 220], ['sum-made-when', await long('2026-11-10T10:55:00.000Z'), 220], ['sum-make', 'Make a new summary', 220],
      ['sum-note', 'Written by AI from the answers to this question. Its numbers are the AI\'s own count and may differ from the chart.', 220], ['sum-earlier-toggle', 'Earlier summaries (2)▸', 220],
    ], 'the rail in the spec\'s order, the rail\'s width');
    assert.deepEqual([g.make, g.md.includes('The latest summary'), g.expanded, g.earlier], ['rgb(20, 20, 19)', true, 'false', true], 'outlined in ink; the latest; folded');
    await page.evaluate((s) => document.querySelector(`${s} .sum-earlier-toggle`).focus(), DIALOG);
    await page.press('Enter');
    await page.waitFor((s) => { const d = document.querySelector(s); const b = d.querySelector('.sheet-body').getBoundingClientRect(); const e = d.querySelector('#sum-earlier').getBoundingClientRect(); return !d.querySelector('#sum-earlier').hidden && e.top >= b.top - 1 && e.top < b.bottom - 100; },
      { message: 'the earlier ones in view' }, DIALOG);
    g = await page.evaluate((s) => ({
      items: [...document.querySelectorAll(`${s} #sum-earlier .reading-earlier-item`)].map((e) => [e.querySelector('h3').textContent, e.querySelector('.md h4').textContent]),
      // Fix round C of 55-39: the current text in ink, an earlier one in ink-2 under the #CFCAC0 rule.
      looks: [getComputedStyle(document.querySelector(`${s} .sum-text > .md`)).color, ...[...document.querySelectorAll(`${s} #sum-earlier .reading-earlier-item`)].map((e) => [getComputedStyle(e.querySelector('.md')).color, getComputedStyle(e).borderTopColor])],
      focus: document.activeElement?.className, expanded: document.querySelector(`${s} .sum-earlier-toggle`).getAttribute('aria-expanded'),
    }), DIALOG);
    // Fix round C of 55-39 (board Summary): an earlier one opened reads "Previous summary · Made …" (was "Made …", as the
    // current one in one column).
    assert.deepEqual(g.items, [[`Previous summary · Made ${await long('2026-11-08T10:40:00.000Z')}`, 'The middle summary'], [`Previous summary · Made ${await long('2026-11-01T10:40:00.000Z')}`, 'The oldest summary']], 'newest first, each under "Previous summary · Made …"');
    assert.deepEqual(g.looks, ['rgb(20, 20, 19)', ['rgb(77, 75, 70)', 'rgb(207, 202, 192)'], ['rgb(77, 75, 70)', 'rgb(207, 202, 192)']], 'the current summary in ink; the earlier ones ink-2 under the #CFCAC0 rule');
    assert.deepEqual([g.focus.includes('sum-earlier-toggle'), g.expanded], [true, 'true'], 'the focus stays on the toggle');
    // Writing: Make grey on tint, the band, "Previous summary · Made …".
    await page.click(`${DIALOG} button.sum-make`);
    await page.waitFor((s) => document.querySelector(`${s} .sum-started`) && !document.querySelector(`${s} .sum-started`).hidden, { message: 'writing' }, DIALOG);
    g = await page.evaluate((s) => {
      const d = document.querySelector(s);
      const make = getComputedStyle(d.querySelector('.sum-make'));
      return { make: [d.querySelector('.sum-make').textContent, make.backgroundColor, make.color], started: d.querySelector('.sum-started').textContent,
        band: getComputedStyle(d.querySelector('.reading-band')).backgroundColor, dateline: d.querySelector('.sum-dateline').textContent };
    }, DIALOG);
    assert.deepEqual([g.make, g.band], [['Starting…', 'rgb(241, 239, 233)', 'rgb(77, 75, 70)'], 'rgb(241, 239, 233)'], 'aria-disabled: tint and ink-2 (AA); the band in tint');
    assert.match(g.started, /^Started \d{2}:\d{2}$/);
    assert.equal(g.dateline, `Previous summary · Made ${await long('2026-11-10T10:55:00.000Z')}`);
    assertNoJsErrors(page);

    // 768 × 1024: one column, the rail a row over the text; only the head sticks.
    const p2 = (await page31(fresh, t, { viewport: { width: 768, height: 1024 }, query: '?place=12&llm=1', before: route })).page;
    await p2.click(SUM_ITEM);
    await p2.waitFor((s) => document.querySelector(`${s} .sum-text > .md`), { message: 'the summary' }, DIALOG);
    const o = await p2.evaluate(async (s) => {
      const d = document.querySelector(s);
      const r = (e) => e.getBoundingClientRect();
      const out = { make: Math.round(r(d.querySelector('.sum-make')).bottom), dateline: Math.round(r(d.querySelector('.sum-dateline')).top), madeBox: d.querySelector('.sum-made-box').getClientRects().length,
        datelineText: d.querySelector('.sum-dateline').textContent };
      const filler = document.createElement('div');
      filler.style.height = '2000px';
      d.querySelector('.sheet-body').append(filler);
      d.scrollTop = 600;
      await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
      out.head = Math.round(r(d.querySelector('.dialog-head')).top - r(d).top);
      out.ctx = Math.round(r(d.querySelector('.sheet-context')).bottom - r(d).top);
      return out;
    }, DIALOG);
    assert.ok(o.make < o.dateline && o.madeBox === 0, `the rail over the text, its "MADE" box as the dateline (${o.make} / ${o.dateline})`);
    assert.equal(o.datelineText, `Made ${await long('2026-11-10T10:55:00.000Z')}`);
    assert.ok(o.head <= 1 && o.ctx < 0, `scrolled: the head at the top, the context gone with the text (${o.head}, ${o.ctx})`);
    assertNoJsErrors(p2);
  });

  test('second fix of round C of 55-39: 20 stored why replies — "Earlier replies (19)" opened draws the 8 newest at once and the rest a timer turn after another under them, newest first (Reply 19 … Reply 1), the focus kept on the toggle, nothing sent; folded and opened again nothing is drawn twice; a dialog closed while they are drawn stops the drawing, and a new one draws them all again', { timeout: TEST_TIMEOUT }, async (t) => {
    const rows = Array.from({ length: 20 }, (_, i) => whyRow(900 + i, 31, new Date(Date.UTC(2026, 9, 20 + i, 10)).toISOString(), text(`Reply number ${i + 1}`)));
    const { page } = await page31(fresh, t, { list: () => ({ status: 200, body: rows }) });
    await openWhy(page);
    await page.waitFor((s) => document.querySelector(`${s} .why-earlier-toggle`)?.textContent === 'Earlier replies (19)▸', { message: 'the toggle' }, DIALOG);
    page.requests.length = 0;
    const items = () => page.evaluate((s) => [...document.querySelectorAll(`${s} #why-earlier .reading-earlier-item`)].map((e) => e.querySelector('.md h4').textContent), DIALOG);
    const atOnce = await page.evaluate((s) => {
      const tg = document.querySelector(`${s} .why-earlier-toggle`);
      tg.focus();
      tg.click();
      return document.querySelectorAll(`${s} #why-earlier .reading-earlier-item`).length;
    }, DIALOG);
    assert.equal(atOnce, 8, 'the first 8 at once');
    await page.waitFor((s) => document.querySelectorAll(`${s} #why-earlier .reading-earlier-item`).length === 19, { message: 'all 19' }, DIALOG);
    const want = Array.from({ length: 19 }, (_, i) => `Reply number ${19 - i}`);
    assert.deepEqual(await items(), want, 'newest first, each once');
    const heads = await page.evaluate((s) => [...document.querySelectorAll(`${s} #why-earlier .reading-earlier-item > h3`)].map((e) => e.textContent.split(' · ')[0]), DIALOG);
    assert.deepEqual(heads, Array.from({ length: 19 }, (_, i) => `Reply ${19 - i}`));
    assert.deepEqual(await page.evaluate((s) => [document.activeElement === document.querySelector(`${s} .why-earlier-toggle`), document.querySelector(`${s} .why-earlier-toggle`).getAttribute('aria-expanded')], DIALOG), [true, 'true']);
    await page.click(`${DIALOG} .why-earlier-toggle`);
    await page.click(`${DIALOG} .why-earlier-toggle`);
    await sleep(100);
    assert.deepEqual(await items(), want, 'folded and opened again: the same, nothing twice');
    // Closed while they are drawn: the drawing stops with the dialog (no error); a new dialog draws them all again.
    await page.press('Escape');
    await gone(page);
    await openWhy(page);
    await page.waitFor((s) => document.querySelector(`${s} .why-earlier-toggle`)?.textContent === 'Earlier replies (19)▸', { message: 'the toggle again' }, DIALOG);
    const left = await page.evaluate((s) => {
      const d = document.querySelector(s);
      d.querySelector('.why-earlier-toggle').click();
      const drawn = d.querySelectorAll('#why-earlier .reading-earlier-item');
      d.close();
      return drawn.length;
    }, DIALOG);
    assert.equal(left, 8);
    await sleep(200);
    await openWhy(page);
    await page.waitFor((s) => document.querySelector(`${s} .why-earlier-toggle`)?.textContent === 'Earlier replies (19)▸', { message: 'the toggle a third time' }, DIALOG);
    await page.click(`${DIALOG} .why-earlier-toggle`);
    await page.waitFor((s) => document.querySelectorAll(`${s} #why-earlier .reading-earlier-item`).length === 19, { message: 'all 19 again' }, DIALOG);
    assert.deepEqual(await items(), want);
    assert.deepEqual(apiCalls(page, null, /^\/responses/), [], 'nothing sent: the list is read once per question per page');
    assertNoJsErrors(page);
  });

  test('fix round C of 55-39: the why dialog when its GET /responses fails (mock RESPONSES=error500): the intro and an enabled "Ask AI why", then at the column\'s end the quiet "Couldn\'t load earlier replies. Try again" (13/18 ink-2, said once in the status line); Try again reads once more (held while it runs, the focus kept); asking still works and the line stays; a read that answers clears it, the focus to Ask', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, login } = await fresh(t, { env: { RESPONSES: 'error500' }, viewport: { width: 1440, height: 900 } });
    const token = await login(2);
    // A business AI never names (the mock's "zero" title hook), so the why item shows.
    const place = await mock.seedPlace(token, 'Zero why bakery', ['Coffee']);
    let answer = null; // null: the mock answers (500); else the test's reply
    await page.route(LIST_RE, () => answer);
    await page.goto(`${mock.base}/admin/analytics?place=${place.id}&llm=1`);
    await settled(page);
    page.requests.length = 0;
    await page.click(WHY_ITEM);
    await page.waitFor((s) => document.querySelector(`${s} .why-list-failed:not([hidden])`), { message: 'the failure line' }, DIALOG);
    const read = () => page.evaluate((s) => {
      const d = document.querySelector(s);
      const box = d.querySelector('.why-list-failed');
      const line = box.querySelector('.why-list-line');
      const cs = getComputedStyle(line);
      const ask = d.querySelector('button.why-ask');
      const col = d.querySelector('.reading-col');
      return {
        shown: !box.hidden, line: line.textContent, look: [cs.color, cs.fontSize, cs.lineHeight],
        retry: box.querySelector('button.why-retry') ? [box.querySelector('button.why-retry').textContent, box.querySelector('button.why-retry').getAttribute('aria-disabled'), Math.round(box.querySelector('button.why-retry').getBoundingClientRect().height)] : null,
        last: col.lastElementChild === box, detail: !box.querySelector('.why-list-detail').hidden,
        ask: [ask.textContent, ask.getAttribute('aria-disabled'), ask.closest('.why-before') ? 'column' : 'rail'],
        said: [...d.querySelectorAll('.sr-only[aria-live]')].map((e) => e.textContent).join('|'),
        focus: document.activeElement === box.querySelector('button.why-retry') ? 'retry' : document.activeElement === ask ? 'ask' : document.activeElement?.className ?? null,
        label: d.querySelector('.why-reply-label')?.textContent ?? null,
      };
    }, DIALOG);
    let r = await read();
    assert.deepEqual([r.shown, r.line, r.look, r.retry, r.last, r.detail], [true, "Couldn't load earlier replies. Try again", ['rgb(77, 75, 70)', '13px', '18px'], ['Try again', null, 44], true, false], 'the quiet line and its Try again at the column\'s end');
    assert.deepEqual(r.ask, ['Ask AI why', null, 'column'], 'asking stays possible');
    assert.equal(r.said, "Couldn't load earlier replies.", 'said once');
    assert.equal(apiCalls(page, 'GET', /^\/responses$/).length, 1, 'one read on the press');
    // Try again: one more read, held while it runs, the focus kept on it; it fails again.
    let release;
    answer = null;
    await page.route(LIST_RE, () => (answer === 'hold' ? new Promise((res) => { release = res; }) : answer));
    answer = 'hold';
    await page.evaluate((s) => document.querySelector(`${s} button.why-retry`).focus(), DIALOG);
    await page.press('Enter');
    await until(() => release, 'the read on its way');
    r = await read();
    assert.deepEqual([r.shown, r.retry[1], r.focus], [true, 'true', 'retry'], 'held while it runs, the focus kept');
    release({ status: 500, body: { error: 'Internal server error' } });
    await page.waitFor((s) => document.querySelector(`${s} button.why-retry`)?.getAttribute('aria-disabled') === null, { message: 'free again' }, DIALOG);
    r = await read();
    assert.deepEqual([r.shown, r.focus, apiCalls(page, 'GET', /^\/responses$/).length], [true, 'retry', 2]);
    // Asking still works: one POST, the reply drawn; the list is still unknown, so the line stays.
    answer = null;
    await page.click(ASK);
    await page.waitFor((s) => document.querySelector(`${s} .why-answer .md`), { message: 'the reply' }, DIALOG);
    r = await read();
    assert.match(r.label, /^Reply 1 · today, \d{2}:\d{2} \(this session\)$/);
    assert.deepEqual([r.ask[0], r.ask[2], r.shown, r.last], ['Ask again', 'rail', true, true], 'the reply, Ask in the rail, the line kept');
    assert.equal(apiCalls(page, 'POST', /^\/responses\/why_because$/).length, 1);
    // A read that answers clears the line; the focus on Try again goes to Ask.
    answer = { status: 200, body: [] };
    await page.evaluate((s) => document.querySelector(`${s} button.why-retry`).focus(), DIALOG);
    await page.press('Enter');
    await page.waitFor((s) => document.querySelector(`${s} .why-list-failed`).hidden, { message: 'cleared' }, DIALOG);
    r = await read();
    assert.deepEqual([r.shown, r.focus, r.ask[0]], [false, 'ask', 'Ask again']);
    assert.equal(apiCalls(page, 'GET', /^\/responses$/).length, 3, 'one read per press, nothing else');
    assertNoJsErrors(page);
  });
});
