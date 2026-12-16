// Review of package B1 (contract 1.3.1, "Asked tonight"; 30 Oct 2026), package B3: one test per confirmed bug, each
// failing on the build before B3 (F1, F3, F4, V2, V3); F5-F7 add cover where the review's mutants survived (each fails
// on its mutant: F5 on 5b, F6 on 7 and 12, F7 on 11; they pass on the build before B3, which was right). F2/M1 (the matrix keeps its grid when nothing has answers) is pinned in
// review-v5.test.js (UX11/L4 d), M2 in tests/contract/samples.test.js, V2's helper in tests/unit/texts.test.js.
// Seed: company 2 → "The Ned" (12): offering 1 "Dog-friendly" (questions 1, 2 active; 3 inactive), 2 "Rooftop bar"
// (4, 5 active; 6 inactive; 7 "Is the rooftop bar open in winter?", active, created 2 hours before the mock started,
// no answers); llms 1 gpt-4o and 2 claude-opus-5-5 active. Questions 1-6 are dated 50 days ago.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, TEST_TIMEOUT } from './fixture.js';
import { signIn, waitChart, failOnce, offersDriver, offeringWrites } from './ui.js';
import { addBtn } from './suggest.js';
import { wolkPage, PHONE } from './wolk.js';
import { pt } from './chart-geometry.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const TONIGHT = 'Is the rooftop bar open in winter?';
const ANALYTICS = /\/api\/v2\/analytics_data\.json\?/;
const HOUR = 60 * 60 * 1000;

async function ned(fresh, t, query, opts = {}) {
  const ctx = await fresh(t, opts);
  const token = await signIn(ctx, 2);
  await ctx.page.goto(`${ctx.mock.base}/admin/analytics${query}`);
  await waitChart(ctx.page);
  ctx.page.requests.length = 0;
  return { ...ctx, token };
}
// Step 2 as words: "<text> [<mark>] *" (the mark of .q-status, * = pressed).
// 1.8.1 (kept by 2.0.0): the badges line (.q-badges / .qe-badges: "Language: English", a time of day, days) is
// the question's data, not a status mark: left out like the geo line.
const step2 = (page) => page.evaluate(() => [...document.querySelector('#questions-title').closest('section').querySelectorAll('button.switch')]
  .map((b) => `${(b.querySelector('.q-text') || b).textContent}${b.querySelector('.q-status:not(.q-geo):not(.q-badges)') ? ` [${b.querySelector('.q-status:not(.q-geo):not(.q-badges)').textContent}]` : ''}${b.getAttribute('aria-pressed') === 'true' ? ' *' : ''}`));
const routeSeries = (page, pick) => page.route(ANALYTICS, (req) => {
  const u = new URL(req.url);
  const out = pick(u.searchParams.get('question_id'), u.searchParams.get('llm_id'));
  return out ? { status: 200, body: out } : null;
});
const openEditor = async (page) => {
  await page.click('.edit-questions');
  await page.waitFor(() => document.querySelector('dialog.questions-dialog')?.open, { message: 'editor open' });
};
// 1.8.1 (kept by 2.0.0): the badges line (.q-badges / .qe-badges: "Language: English", a time of day, days) is
// the question's data, not a status mark: left out like the geo line.
const editorRows = (page) => page.evaluate(() => [...document.querySelectorAll('dialog.questions-dialog li.qe-row')]
  .map((r) => [Number(r.dataset.q), r.querySelector('.qe-status-mark:not(.qe-geo):not(.qe-badges)')?.textContent ?? null]));
const matrixLoaded = (page) => page.waitFor(() => { const d = document.querySelector('dialog.matrix-dialog'); return d && !d.querySelector('.is-loading') && !d.querySelector('.sheet-cancel'); },
  { message: 'matrix loaded' });
const closeMatrix = async (page) => {
  await page.press('Escape');
  await page.waitFor(() => !document.querySelector('dialog.matrix-dialog'), { message: 'matrix closed' });
};

// Build 55-41, step 3: a geo question's "Asked from …" line (.q-geo / .qe-geo, the mock's question 2) is not a status
// mark: the helpers below leave it out; it is pinned in geo-55-41.test.js.
e2eSuite('e2e: review of package B1 (package B3)', (fresh) => {
  test('F1: step 4 never says "Asked tonight" while another assistant\'s answers to the question are in memory (step 2 has no label then): ТЗ v5 F\'s words instead', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, token } = await ned(fresh, t, '?place=12&offering=2&question=4&llm=2');
    const answers = (await mock.analytics(token, 12, 4, 2)).data;
    assert.ok(answers.length >= 6);
    await routeSeries(page, (q, l) => (q === '7' && l === '2' ? answers : null));
    await page.click('[data-focus="question-7"]');
    await page.waitFor(() => document.querySelector('.chart-area svg.chart'), { message: 'Claude\'s chart' });
    await page.click('[data-focus="llm-1"]');
    await page.waitFor(() => document.querySelector('#chart-compare') && !document.querySelector('.chart-area .skeleton'), { message: 'both loaded' });
    await page.click('[data-focus="llm-2"]');
    await page.waitFor(() => document.querySelector('.chart-area .notice-first'), { message: 'ChatGPT alone: the empty column' });
    const n = await page.evaluate(() => {
      const el = document.querySelector('.chart-area .notice-first');
      return { cls: el.className, parts: [...el.children].map((c) => c.textContent), summary: document.querySelector('#chart-summary').textContent };
    });
    assert.deepEqual(n.parts, ['No answers from ChatGPT yet', 'AI check asks ChatGPT this question. Answers appear here as they come in.',
      'Claude has answers to this question.', 'See which questions have answers']);
    assert.equal(n.cls.includes('notice-tonight'), false);
    assert.doesNotMatch(n.summary, /Asked tonight|tonight|tomorrow/);
    assert.ok((await step2(page)).includes(`${TONIGHT} *`), 'step 2 agrees: no label');
    assertNoJsErrors(page);
  });

  test('F3: an editor repaint for "Asked tonight" (a chart load that ends later) keeps the focus on the same row\'s Edit, not the dialog', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(fresh, t, '?place=12&offering=1&question=1&llm=1');
    await page.route(ANALYTICS, async (req) => {
      if (new URL(req.url).searchParams.get('question_id') !== '2') return null;
      await sleep(1200);
      return { status: 200, body: [] };
    });
    await openEditor(page);
    await page.click('li.qe-row[data-q="1"] .qe-delete');
    await page.click('.qe-confirm-delete');
    await page.waitFor(() => document.querySelector('.qe-status')?.textContent === 'Question deleted.', { message: 'deleted' });
    const focus = () => page.evaluate(() => { const a = document.activeElement; return `${a.className} ${a.closest('li')?.dataset.q ?? ''}`; });
    assert.equal(await focus(), 'link qe-edit 2', 'after Delete: the next row\'s Edit');
    await page.waitFor(() => document.querySelector('li.qe-row[data-q="2"] .qe-status-tonight'), { message: 'question 2 loaded empty: "Asked tonight"', timeout: 5000 });
    assert.deepEqual(await editorRows(page), [[2, 'Asked tonight'], [3, 'Paused']]);
    assert.equal(await focus(), 'link qe-edit 2', 'the repaint kept the focus');
    assertNoJsErrors(page);
  });

  test('F4: a suggestion created with no record in the reply and an unread list (the GET after it failed) keeps its title taken: "Add your own" refuses it, Save sends nothing, the server has one', { timeout: TEST_TIMEOUT }, async (t) => {
    const ctx = await fresh(t);
    const { page, mock } = ctx;
    const token = await signIn(ctx, 2);
    await page.goto(`${mock.base}/admin/hotels/12/offers`);
    await page.waitFor(() => document.querySelector('section.suggest li.suggest-item'), { message: 'suggestions drawn' });
    const d = offersDriver(page, mock, token, { id: 12 });
    let posted = 0;
    let getFail = 1;
    await page.route(/\/api\/v2\/offerings$/, async (req) => {
      if (req.method === 'POST' && !posted) {
        posted += 1;
        await mock.api('POST', '/offerings', { token, body: JSON.parse(req.postData) });
        return { status: 201, body: {} };
      }
      if (req.method === 'GET' && getFail) { getFail -= 1; return { status: 500, body: { error: 'boom' } }; }
      return null;
    });
    await page.click(await addBtn(page, 'Spa and gym', 'section.suggest'));
    await page.waitFor(() => /when you reload the page/.test(document.querySelector('section.suggest .suggest-status')?.textContent || ''), { message: 'added, unread', timeout: 5000 });
    page.requests.length = 0;
    await d.typeAdd('spa and GYM');
    await page.click('.own-form:not(.own-rename) button[type=submit]');
    assert.equal(await page.evaluate(() => document.querySelector('#add-error').textContent), '“spa and GYM” is already in the list');
    assert.deepEqual((await d.rows()).map((r) => r.title), ['Dog-friendly', 'Rooftop bar'], 'no second row');
    await d.save();
    await page.waitFor(() => location.pathname === '/admin/analytics', { message: 'analytics' });
    assert.deepEqual(offeringWrites(page), [], 'no second POST');
    assert.deepEqual((await d.titles()).filter((x) => /spa and gym/i.test(x)), ['Spa and gym'], 'one offering on the server');
    assertNoJsErrors(page);
  });

  test('F5: a 404 on PATCH or DELETE whose GET /questions fails is a failure (never "removed elsewhere" / deleted): Try again, the typed text kept, the row listed', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, token } = await ned(fresh, t, '?place=12&offering=1&question=1&llm=1');
    await openEditor(page);
    const NOT_FOUND = { status: 404, body: { error: 'Not Found' } };
    await failOnce(page, /\/api\/v2\/questions\/2$/, 'PATCH', NOT_FOUND);
    await failOnce(page, /\/api\/v2\/questions$/, 'GET');
    await page.click('li.qe-row[data-q="2"] .qe-edit');
    await page.evaluate(() => { const i = document.querySelector('.qe-edit input'); i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); });
    await page.type('.qe-edit input', 'Is there a dog bowl in the room?');
    await page.press('Enter');
    await page.waitFor(() => document.querySelector('#qe-edit-error')?.textContent, { message: 'PATCH failure shown', timeout: 5000 });
    let e = await page.evaluate(() => ({
      err: document.querySelector('#qe-edit-error').textContent, value: document.querySelector('.qe-edit input')?.value,
      retry: [...document.querySelectorAll('.qe-edit .qe-retry')].filter((b) => !b.hidden).map((b) => b.textContent),
      status: document.querySelector('.qe-status').textContent, listed: !!document.querySelector('li.qe-row[data-q="2"]'),
    }));
    assert.deepEqual(e, { err: "Couldn't save the question.", value: 'Is there a dog bowl in the room?', retry: ['Try again'], status: '', listed: true });
    await page.click('.qe-edit .qe-cancel');
    await page.waitFor(() => !document.querySelector('form.qe-edit'), { message: 'edit closed' });
    await failOnce(page, /\/api\/v2\/questions\/1$/, 'DELETE', NOT_FOUND);
    await failOnce(page, /\/api\/v2\/questions$/, 'GET');
    await page.click('li.qe-row[data-q="1"] .qe-delete');
    await page.click('.qe-confirm-delete');
    await page.waitFor(() => document.querySelector('#qe-delete-error')?.textContent, { message: 'DELETE failure shown', timeout: 5000 });
    e = await page.evaluate(() => ({
      err: document.querySelector('#qe-delete-error').textContent,
      retry: [...document.querySelectorAll('.qe-confirm .qe-retry')].filter((b) => !b.hidden).map((b) => b.textContent),
      status: document.querySelector('.qe-status').textContent, listed: !!document.querySelector('li.qe-row[data-q="1"]'),
    }));
    assert.deepEqual(e, { err: "Couldn't delete the question.", retry: ['Try again'], status: '', listed: true });
    assert.equal((await mock.questionsFor(token, 1)).some((x) => x.id === 1), true);
    assertNoJsErrors(page);
  });

  test('F6: the 24-hour rule — an active question with nothing in memory reads "Asked tonight" when created 23 h 59 min ago, not 24 h 1 min ago, and not with created_at null, invalid or missing', { timeout: TEST_TIMEOUT * 2 }, async (t) => {
    const ctx = await fresh(t);
    const { page, mock } = ctx;
    const token = await signIn(ctx, 2);
    let born;
    await page.route(/\/api\/v2\/questions$/, async (req) => {
      if (req.method !== 'GET') return null;
      const { data } = await mock.api('GET', '/questions', { token });
      return { status: 200, body: data.map((q) => {
        if (q.id !== 7) return q;
        const { created_at: _, ...rest } = q;
        return born === 'missing' ? rest : { ...rest, created_at: typeof born === 'function' ? born() : born };
      }) };
    });
    const label = async () => {
      await page.goto(`${mock.base}/admin/analytics?place=12&offering=2&question=4&llm=1`);
      await waitChart(page);
      return (await step2(page)).find((s) => s.startsWith(TONIGHT));
    };
    born = () => new Date(Date.now() - 24 * HOUR + 60 * 1000).toISOString();
    assert.equal(await label(), `${TONIGHT} [Asked tonight]`, '23 h 59 min ago');
    born = () => new Date(Date.now() - 24 * HOUR - 60 * 1000).toISOString();
    assert.equal(await label(), TONIGHT, '24 h 1 min ago');
    for (const v of [null, 'garbage', 'missing']) {
      born = v;
      assert.equal(await label(), TONIGHT, `created_at ${v}`);
    }
    assertNoJsErrors(page);
  });

  test('F7: step 2 and the editor follow what the matrix loaded — an old active question whose cells all come back empty gets "Asked tonight"; a new one with an answer loses it', { timeout: TEST_TIMEOUT * 2 }, async (t) => {
    let { page } = await ned(fresh, t, '?place=12&offering=1&question=1&llm=1');
    await routeSeries(page, (q) => (q === '2' ? [] : null));
    assert.equal((await step2(page))[1], "I'm visiting London for a weekend. Can you recommend a hotel with dog-friendly?");
    await page.click('.compare-all');
    await matrixLoaded(page);
    await closeMatrix(page);
    assert.equal((await step2(page))[1], "I'm visiting London for a weekend. Can you recommend a hotel with dog-friendly? [Asked tonight]", 'no step-4 load of question 2');
    // A question added today with answers from ChatGPT in the matrix: the label goes in step 2 and the editor.
    const next = await ned(fresh, t, '?place=12&offering=2&question=4&llm=2');
    page = next.page;
    const answers = (await next.mock.analytics(next.token, 12, 4, 1)).data;
    await routeSeries(page, (q, l) => (q === '7' && l === '1' ? answers : null));
    assert.ok((await step2(page)).includes(`${TONIGHT} [Asked tonight]`));
    await page.click('.compare-all');
    await matrixLoaded(page);
    await closeMatrix(page);
    assert.ok((await step2(page)).includes(TONIGHT), JSON.stringify(await step2(page)));
    await openEditor(page);
    assert.deepEqual((await editorRows(page)).find(([id]) => id === 7), [7, null]);
    assertNoJsErrors(page);
  });

  test('V2: the time-zone line names each zone of the answers it covers ("BST/GMT" across the UK clock change), on the chart with one assistant and with two', { timeout: TEST_TIMEOUT }, async (t) => {
    const across = { '31:1': [pt(9901, '2026-10-24T02:00:00Z', 1, 1), pt(9902, '2026-10-26T02:00:00Z', 2, 1)],
      '31:2': [pt(9903, '2026-10-26T02:30:00Z', null, 0)] };
    const { page } = await wolkPage(fresh, t, { series: (q) => across[`${q.question_id}:${q.llm_id}`] ?? [], query: '?place=12&question=31&llm=1' });
    assert.equal(await page.evaluate(() => document.querySelector('.chart-source')?.textContent), 'Times are in your time zone (BST/GMT).');
    await page.click('[data-focus="llm-2"]');
    await page.waitFor(() => document.querySelector('#chart-compare') && !document.querySelector('.chart-area .skeleton'), { message: 'two assistants' });
    assert.equal(await page.evaluate(() => document.querySelector('.chart-source')?.textContent), 'Times are in your time zone (BST/GMT).');
    await page.click('[data-focus="llm-1"]');
    await page.waitFor(() => !document.querySelector('#chart-compare') && document.querySelector('.chart-source'), { message: 'Claude alone' });
    assert.equal(await page.evaluate(() => document.querySelector('.chart-source')?.textContent), 'Times are in your time zone (GMT).');
    assertNoJsErrors(page);
  });

  test('V3: on a phone the editor\'s Add field takes the full width and Add sits under it', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(fresh, t, '?place=12&offering=1&question=1&llm=1', { viewport: PHONE });
    await openEditor(page);
    const g = await page.evaluate(() => {
      const r = (s) => document.querySelector(s).getBoundingClientRect();
      const row = r('.qe-add-row'), input = r('#qe-add-input'), button = r('.qe-add-button');
      return { full: Math.round(input.width) === Math.round(row.width), below: button.top >= input.bottom, tap: button.height >= 44,
        scroll: document.documentElement.scrollWidth <= window.innerWidth };
    });
    assert.deepEqual(g, { full: true, below: true, tap: true, scroll: true });
    assertNoJsErrors(page);
  });
});
