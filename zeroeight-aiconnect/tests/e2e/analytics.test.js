// Analytics screen (contract v1.1.0): switches (hotel, offering, question, AI assistant) kept in the address,
// the chart from GET /analytics_data.json and the answer popup from GET /analytics_data/:id.json.
// Seed: company 2 → "The Ned" (12) with offerings 1 "Dog-friendly" (questions 1, 2 active; 3 inactive) and
// 2 "Rooftop bar" (4, 5 active; 6 inactive); llms 1 gpt-4o, 2 claude-opus-5-5 active, 3 gemini inactive.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, uniq, makeJwt, TEST_TIMEOUT } from './fixture.js';
import {
  readAnalytics, waitChart, pressedText, chartQueries, expectedPoints, clickPoint, readDialog, dialogGone,
  failOnce, delay, apiCalls, until, statusOf, ordinal, productOf, signIn, switchLlm, readAs, itemNumbers,
} from './ui.js';

const CHART_RE = /\/api\/v2\/analytics_data\.json\?/;
const ANSWER_RE = /\/api\/v2\/analytics_data\/\d+\.json$/;
const LLMS = ['ChatGPT · gpt-4o', 'Claude · claude-opus-5-5'];
const q = (place, question, llm) => ({ place_id: String(place), question_id: String(question), llm_id: String(llm) });
const sel = (place, offering, question, llm) => ({ place: String(place), offering: String(offering), question: String(question), llm: String(llm) });

// Signs in as company 2 and opens the analytics address `query`.
async function ned(fresh, t, query = '?place=12', opts = {}) {
  const ctx = await fresh(t, opts);
  const token = await signIn(ctx, 2);
  await ctx.page.goto(`${ctx.mock.base}/admin/analytics${query}`);
  return { ...ctx, token };
}

const activeQuestions = async (mock, token, offeringId) => (await mock.questionsFor(token, offeringId)).filter((x) => x.active);
// The llm record behind tab `id`, and how the popup names it: product for the head, "Product (model)" for the row.
const llmOf = async (mock, token, id) => (await mock.api('GET', '/llms', { token })).data.find((l) => l.id === id);
const named = (llm) => ({ product: productOf(llm), assistant: `${productOf(llm)} (${llm.model})` });

e2eSuite('e2e: analytics', (fresh) => {
  test('default selection: first offering, its first active question, first active AI assistant; address completed in place', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, token } = await ned(fresh, t);
    const a = await waitChart(page, sel(12, 1, 1, 1));
    const historyLength = await page.evaluate(() => history.length);
    assert.equal(a.h1, 'How AI names your business');
    assert.equal(a.hotelName, 'The Ned', 'one hotel: name, no select');
    assert.equal(a.select, null);
    assert.deepEqual(a.offerings, [{ text: 'Dog-friendly', pressed: 'true' }, { text: 'Rooftop bar', pressed: 'false' }]);
    const qs = await activeQuestions(mock, token, 1);
    // tz-1.3.0 §C.1: the active questions first, then the paused one, marked "Paused" (5 Nov 2026).
    const idle = (await mock.questionsFor(token, 1)).filter((x) => !x.active);
    assert.equal(idle.length, 1);
    assert.deepEqual(a.questions, [...qs.map((x, i) => ({ text: x.text, pressed: String(i === 0) })), { text: idle[0].text, pressed: 'false', paused: true }],
      'questions of offering 1 only, the paused one last with its mark');
    // Build 55-68: the paused one is folded under "Paused questions (1)" (closed: not in the visible text).
    assert.ok(a.questionsText.includes('Paused questions (1)') && !a.questionsText.includes('Old question'), a.questionsText);
    assert.deepEqual(a.llms, [{ text: LLMS[0], pressed: 'true' }, { text: LLMS[1], pressed: 'false' }]);
    assert.ok(!/gemini/i.test(await page.text()), 'inactive llm (gemini) not shown');
    assert.equal(a.chartQuestion, qs[0].text);
    assert.deepEqual(chartQueries(page), [q(12, 1, 1)]);
    assert.deepEqual(a.offersLink, { text: 'Edit what you offer', href: '/admin/hotels/12/offers', cls: 'link col-link' });
    const cols = await page.evaluate(() => [...document.querySelectorAll('.col-title')].map((h) => h.textContent));
    assert.deepEqual(cols, ['What you offer', 'Questions', 'AI assistant']);
    assert.equal(await page.evaluate(() => document.getElementById(document.querySelector('.llm-bar').getAttribute('aria-labelledby'))?.textContent), 'AI assistant',
      'the AI-assistant group is named by its visible title');
    assert.equal(await page.evaluate(() => history.length), historyLength, 'replaceState, no new history entry');
    assertNoJsErrors(page);
  });

  test('switching offering / question / AI assistant updates the address and refetches with the right query', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, token } = await ned(fresh, t);
    await waitChart(page, sel(12, 1, 1, 1));
    const historyLength = await page.evaluate(() => history.length);
    const rooftop = await activeQuestions(mock, token, 2);
    const check = async (want, offering, question, llm) => {
      const a = await waitChart(page, want);
      assert.deepEqual(a.sel, want);
      assert.deepEqual(pressedText(a.offerings), [offering]);
      assert.deepEqual(pressedText(a.questions), [question]);
      assert.deepEqual(pressedText(a.llms), [llm]);
      assert.equal(a.chartQuestion, question);
      const { data } = await mock.analytics(token, want.place, want.question, want.llm);
      assert.deepEqual(a.points.map((p) => p.cls), expectedPoints(data).map((p) => p.cls), `points for ${JSON.stringify(want)}`);
      assert.deepEqual(chartQueries(page).at(-1), q(want.place, want.question, want.llm));
    };

    await page.clickText('Rooftop bar', { within: 'button.switch' });
    await check(sel(12, 2, rooftop[0].id, 1), 'Rooftop bar', rooftop[0].text, LLMS[0]);
    assert.ok(!(await readAnalytics(page)).questionsText.includes('dog-friendly'), 'questions of the selected offering only');

    // 1.8.1 (kept by 2.0.0, GET /api/v2/languages c:244): the switch also reads its badges ("Language: English"), so
    // its text (.q-text) is the one clicked, as in tests/contract/consumer.test.js.
    await page.clickText(rooftop[1].text, { within: 'button.switch .q-text' });
    await check(sel(12, 2, rooftop[1].id, 1), 'Rooftop bar', rooftop[1].text, LLMS[0]);

    await switchLlm(page, 2);
    await check(sel(12, 2, rooftop[1].id, 2), 'Rooftop bar', rooftop[1].text, LLMS[1]);

    const dog = await activeQuestions(mock, token, 1);
    await page.clickText('Dog-friendly', { within: 'button.switch' });
    await check(sel(12, 1, dog[0].id, 2), 'Dog-friendly', dog[0].text, LLMS[1]);

    assert.deepEqual(chartQueries(page), [q(12, 1, 1), q(12, 4, 1), q(12, 5, 1), q(12, 5, 2), q(12, 1, 2)],
      'one chart request per switch');
    assert.equal(await page.evaluate(() => history.length), historyLength, 'switches replace the address, no history spam');
    assertNoJsErrors(page);
  });

  test('reload with the full query restores the same selection', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(fresh, t, '?place=12&offering=2&question=5&llm=2');
    const want = sel(12, 2, 5, 2);
    const before = await waitChart(page, want);
    assert.deepEqual(pressedText(before.offerings), ['Rooftop bar']);
    assert.deepEqual(pressedText(before.llms), [LLMS[1]]);
    await page.reload();
    const after = await waitChart(page, want);
    for (const k of ['sel', 'offerings', 'questions', 'llms', 'chartQuestion', 'points']) assert.deepEqual(after[k], before[k], k);
    assert.deepEqual(chartQueries(page), [q(12, 5, 2), q(12, 5, 2)]);
    assertNoJsErrors(page);
  });

  test('stale or mismatched ids in the address fall back to the first option and the address is corrected', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page } = await ned(fresh, t, '?place=12&offering=999&question=5&llm=3');
    let a = await waitChart(page);
    assert.deepEqual(a.sel, sel(12, 1, 1, 1), 'unknown offering, question of another offering, inactive llm');
    assert.deepEqual(chartQueries(page), [q(12, 1, 1)]);

    await page.goto(`${mock.base}/admin/analytics?place=12&offering=1&question=3&llm=2`);
    a = await waitChart(page);
    assert.deepEqual(a.sel, sel(12, 1, 3, 2), 'tz-1.3.0 §C.1: paused question 3 in the address is chosen');
    assert.deepEqual(chartQueries(page), [q(12, 1, 1), q(12, 3, 2)], '5 Nov 2026: loaded like an active one');

    await page.goto(`${mock.base}/admin/analytics?offering=2`);
    a = await waitChart(page);
    assert.deepEqual(a.sel, sel(12, 2, 4, 1), 'no place in the address: the first hotel');

    await page.goto(`${mock.base}/admin/analytics`);
    a = await waitChart(page);
    assert.deepEqual(a.sel, sel(12, 1, 1, 1));
    assertNoJsErrors(page);
  });

  test('hotel select only with 2+ hotels; switching hotel resets offering and question, keeps the assistant', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, login } = await fresh(t);
    const token = makeJwt(1);
    const h1 = await mock.seedPlace(token, uniq('First Hotel'), ['Gym', 'Spa']);
    const h2 = await mock.seedPlace(token, uniq('Second Hotel'), ['Pool', 'Bar']);
    const [gym, spa] = await mock.offeringsOf(token, h1.id);
    const [pool] = await mock.offeringsOf(token, h2.id);
    assert.equal(gym.title, 'Gym');
    const spaQ = await activeQuestions(mock, token, spa.id);
    const poolQ = await activeQuestions(mock, token, pool.id);
    await login(token);
    await page.waitForText('Your businesses');
    await page.goto(`${mock.base}/admin/analytics?place=${h1.id}&offering=${spa.id}&question=${spaQ[1].id}&llm=2`);
    let a = await waitChart(page, sel(h1.id, spa.id, spaQ[1].id, 2));
    assert.equal(a.hotelName, null);
    assert.deepEqual(a.select, { value: String(h1.id), options: [`${h1.id}:${h1.title}`, `${h2.id}:${h2.title}`] });
    assert.equal(await page.evaluate(() => document.querySelector('.hotel-switch .switch-label')?.textContent), 'Business', 'labelled "Business"');

    await page.evaluate((id) => {
      const s = document.querySelector('.analytics-head select');
      s.value = String(id);
      s.dispatchEvent(new Event('change', { bubbles: true }));
    }, h2.id);
    a = await waitChart(page, sel(h2.id, pool.id, poolQ[0].id, 2));
    assert.equal(a.select.value, String(h2.id));
    assert.deepEqual(a.offerings, [{ text: 'Pool', pressed: 'true' }, { text: 'Bar', pressed: 'false' }]);
    assert.deepEqual(pressedText(a.questions), [poolQ[0].text]);
    assert.deepEqual(pressedText(a.llms), [LLMS[1]]);
    assert.deepEqual(chartQueries(page).at(-1), q(h2.id, poolQ[0].id, 2));
    assert.deepEqual(a.offersLink?.href, `/admin/hotels/${h2.id}/offers`);
    assertNoJsErrors(page);
  });

  test('chart: one point per answer, classes and status labels match the API, points are focusable buttons', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, token } = await ned(fresh, t);
    for (const [offering, question, llm] of [[1, 1, 1], [1, 2, 2], [2, 4, 1], [2, 5, 2]]) {
      await page.goto(`${mock.base}/admin/analytics?place=12&offering=${offering}&question=${question}&llm=${llm}`);
      const a = await waitChart(page, sel(12, offering, question, llm));
      const { data } = await mock.analytics(token, 12, question, llm);
      const want = expectedPoints(data);
      assert.ok(data.length > 0);
      assert.equal(a.points.length, data.length, 'points count equals API points');
      assert.deepEqual(a.points.map((p) => p.cls), want.map((p) => p.cls), 'pt-named / pt-not');
      assert.deepEqual(a.points.map((p) => statusOf(p.label)), want.map((p) => p.status), 'aria-label status');
      assert.ok(a.points.every((p) => p.role === 'button' && p.tabindex === '0'));
      assert.ok(want.some((p) => p.cls === 'named') && want.some((p) => p.cls === 'not'), 'seed has both kinds');
    }
    assertNoJsErrors(page);
  });

  test('stubbed points: drawn in time order; ranked / named without position / not named', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page, mock, token } = await ned(fresh, t, '?place=12&offering=1&question=1&llm=1', {});
    await waitChart(page, sel(12, 1, 1, 1));
    const claude = named(await llmOf(mock, token, 2));
    const points = [
      { id: 9001, created_at: '2026-10-10T10:00:00.000Z', mentions_count: 1, min_position: null },
      { id: 9000, created_at: '2026-10-01T10:00:00.000Z', mentions_count: 2, min_position: 3 },
      { id: 9002, created_at: '2026-10-15T10:00:00.000Z', mentions_count: 0, min_position: null },
    ];
    const detail = {
      id: 9001,
      created_at: '2026-10-10T10:00:00.000Z',
      mentions: [
        { id: 3, context: 'Also worth a look.', position: null, recognized: { id: 99, category_id: 1, title: 'The Ned' } },
        { id: 2, context: 'Mayfair.', position: 2, recognized: { id: 3, category_id: 1, title: "Claridge's" } },
        { id: 1, context: 'Strand.', position: 1, recognized: { id: 1, category_id: 1, title: 'The Savoy' } },
      ],
      question: { id: 1, offering_id: 1, text: 'Stubbed question text' },
      response_text: '1. The Savoy\n2. Claridge\'s\nAlso The Ned.',
    };
    await page.route(CHART_RE, () => ({ status: 200, body: points }));
    await page.route(/\/api\/v2\/analytics_data\/9001\.json$/, () => ({ status: 200, body: detail }));
    await switchLlm(page, 2);
    const a = await waitChart(page, sel(12, 1, 1, 2));
    assert.deepEqual(a.points.map((p) => [p.cls, statusOf(p.label)]),
      [['named', 'named 3rd'], ['named', 'named, not ranked'], ['not', 'not named']]);

    await clickPoint(page, 1);
    const d = await readDialog(page);
    assert.equal(d.ours, 'Your business was named, not ranked');
    assert.equal(d.note, `${claude.product} mentioned your business but didn't give it a place in a list.`);
    assert.equal(d.question, 'Stubbed question text');
    assert.deepEqual(d.mentions.map((m) => [m.pos, m.title, m.ours, m.tag]), [
      ['1.', 'The Savoy', false, null],
      ['2.', "Claridge's", false, null],
      ['–', 'The Ned', true, 'Your business'],
    ], 'ordered by position, no-position last, our hotel marked by title');
    assert.equal(d.head, `Answer from ${claude.product}`);
    assert.equal(d.assistant, claude.assistant);
    await page.clickText('Close', { within: 'dialog button' });
    await dialogGone(page);
    assertNoJsErrors(page);
  });

  test('an answer that names nobody (mentions: []): "Businesses named" + "No businesses named in this answer"', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(fresh, t, '?place=12&offering=1&question=1&llm=1', {});
    await waitChart(page, sel(12, 1, 1, 1));
    const points = [{ id: 9100, created_at: '2026-10-12T10:00:00.000Z', mentions_count: 0, min_position: null }];
    const detail = {
      id: 9100,
      created_at: '2026-10-12T10:00:00.000Z',
      mentions: [],
      question: { id: 1, offering_id: 1, text: 'Stubbed empty question' },
      response_text: 'No recommendations this time.',
    };
    await page.route(CHART_RE, () => ({ status: 200, body: points }));
    await page.route(/\/api\/v2\/analytics_data\/9100\.json$/, () => ({ status: 200, body: detail }));
    await switchLlm(page, 2);
    const a = await waitChart(page, sel(12, 1, 1, 2));
    assert.deepEqual(a.points.map((p) => [p.cls, statusOf(p.label)]), [['not', 'not named']]);

    await clickPoint(page, 0);
    const d = await readDialog(page);
    assert.equal(d.question, 'Stubbed empty question');
    assert.equal(d.ours, 'Your business was not named');
    assert.equal(d.note, null, 'the not-ranked note only for "named, not ranked"');
    assert.equal(d.listTitle, 'Businesses named', 'no count for zero rows');
    assert.deepEqual(d.mentions, [], 'no list items');
    const after = await page.evaluate(() => {
      // ТЗ v5 E: the heading shares its row with "Copy summary"; the list (here the line) follows that row.
      const first = document.querySelector('dialog.answer-dialog #answer-list-title').closest('.col-head').nextElementSibling?.firstElementChild;
      return { cls: first?.className, text: first?.textContent };
    });
    assert.deepEqual(after, { cls: 'muted', text: 'No businesses named in this answer' }, 'the muted line right under the heading');
    assert.equal(d.fullText, 'No recommendations this time.');
    await page.clickText('Close', { within: 'dialog button' });
    await dialogGone(page);
    assertNoJsErrors(page);
  });

  test('a ranked point opens the answer: question, "Your business was named Nth", our business marked at min_position, full answer', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, token } = await ned(fresh, t);
    await waitChart(page, sel(12, 1, 1, 1));
    const want = expectedPoints((await mock.analytics(token, 12, 1, 1)).data);
    const i = want.findIndex((p) => p.point.min_position != null);
    const point = want[i].point;
    await clickPoint(page, i);
    const d = await readDialog(page);
    assert.ok(apiCalls(page, 'GET', new RegExp(`^/analytics_data/${point.id}\\.json$`)).length === 1, 'GET /analytics_data/:id.json');
    const { data: answer } = await mock.api('GET', `/analytics_data/${point.id}.json`, { token });

    assert.equal(d.open && d.modal, true, 'modal dialog');
    assert.equal(d.question, answer.question.text);
    const chatgpt = named(await llmOf(mock, token, 1));
    assert.equal(d.ours, `Your business was named ${ordinal(point.min_position)}`);
    assert.equal(d.note, null);
    assert.equal(d.listTitle, `Businesses named (${answer.mentions.length})`);
    assert.equal(d.head, `Answer from ${chatgpt.product}`);
    assert.equal(d.assistant, chatgpt.assistant);
    const sorted = [...answer.mentions].sort((x, y) => (x.position ?? 1e9) - (y.position ?? 1e9));
    assert.deepEqual(d.mentions.map((m) => [m.pos, m.title, m.context]),
      sorted.map((m) => [m.position != null ? `${m.position}.` : '–', m.recognized.title, m.context]));
    const atMin = d.mentions[sorted.findIndex((m) => m.position === point.min_position)];
    assert.deepEqual([atMin.title, atMin.ours, atMin.tag], ['The Ned', true, 'Your business']);
    for (const m of d.mentions) assert.equal(m.ours, m.title === 'The Ned', `only our hotel is marked: ${m.title}`);
    assert.equal(d.textTitle, 'Full answer');
    // Light Markdown is shown as text: no raw asterisks, **bold** as <strong>; since build 55-37 (owner's decision 78,
    // second step) drawn from it, the numbered hotels a real list (its markers draw the numbers).
    assert.equal(d.fullText.trimEnd(), readAs(answer.response_text));
    assert.deepEqual(d.listNumbers, itemNumbers(answer.response_text));
    const bold = await page.evaluate(() => [...document.querySelectorAll('dialog.answer-dialog .answer-text strong')].map((e) => e.textContent));
    assert.deepEqual(bold, [...answer.response_text.matchAll(/\*\*(.+?)\*\*/g)].map((x) => x[1]));

    // ТЗ v3 Б.2: the full answer is on screen at once, no toggle.
    assert.equal(await page.evaluate(() => !!document.querySelector('dialog details, dialog summary')), false);
    assert.ok(await page.evaluate(() => document.querySelector('dialog .answer-col-text .answer-text').getClientRects().length > 0));
    await page.clickText('Close', { within: 'dialog button' });
    await dialogGone(page);
    assertNoJsErrors(page);
  });

  test('a not-named point: "Your business was not named", nobody marked; Esc, backdrop click and Enter on a focused point', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, token } = await ned(fresh, t);
    await waitChart(page, sel(12, 1, 1, 1));
    const want = expectedPoints((await mock.analytics(token, 12, 1, 1)).data);
    const i = want.findIndex((p) => p.cls === 'not');
    await clickPoint(page, i);
    let d = await readDialog(page);
    assert.equal(d.ours, 'Your business was not named');
    assert.ok(d.mentions.length > 0);
    assert.ok(d.mentions.every((m) => !m.ours && m.tag === null && m.title !== 'The Ned'), 'nobody is marked as ours');
    assert.equal(await page.evaluate(() => document.querySelectorAll('.mention-ours').length), 0);

    await page.press('Escape');
    await dialogGone(page);

    // Keyboard: focus a point and press Enter.
    const j = want.findIndex((p) => p.cls === 'named');
    await page.evaluate((n) => document.querySelectorAll('svg.chart g.pt')[n].focus(), j);
    await page.press('Enter');
    d = await readDialog(page);
    assert.equal(d.ours, `Your business was ${want[j].status}`);
    assert.equal(await page.evaluate(() => document.querySelectorAll('dialog.answer-dialog').length), 1);

    await page.clickAt(4, 4); // backdrop
    await dialogGone(page);
    // Only one dialog at a time: opening twice in a row leaves a single one.
    await clickPoint(page, i);
    await readDialog(page);
    await page.press('Escape');
    await dialogGone(page);
    await clickPoint(page, j);
    await readDialog(page);
    assert.equal(await page.evaluate(() => document.querySelectorAll('dialog').length), 1);
    assertNoJsErrors(page);
  });

  test('leaving the screen closes the popup', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page, login } = await fresh(t);
    await signIn({ page, login }, 2);
    await page.clickText('Back to start');
    await page.waitForText('Your businesses');
    await page.clickText('The Ned', { within: 'a.row .row-title' });
    await waitChart(page, sel(12, 1, 1, 1));
    await clickPoint(page, 0);
    await readDialog(page);
    await page.evaluate(() => history.back());
    await page.waitForText('Your businesses');
    await dialogGone(page);
    assertNoJsErrors(page);
  });

  test('a hotel never named ("zero"): every point is "not named"', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, login } = await fresh(t);
    const token = makeJwt(1);
    const place = await mock.seedPlace(token, uniq('Zero Hotel'), ['Gym']);
    await signIn({ page, login }, token);
    await page.goto(`${mock.base}/admin/analytics?place=${place.id}`);
    const a = await waitChart(page, { place: place.id });
    assert.ok(a.points.length > 0);
    assert.ok(a.points.every((p) => p.cls === 'not' && statusOf(p.label) === 'not named'));
    await clickPoint(page, a.points.length - 1);
    const d = await readDialog(page);
    assert.equal(d.ours, 'Your business was not named');
    assert.ok(d.mentions.every((m) => !m.ours));
    assertNoJsErrors(page);
  });

  test('empty states: no options, no questions ("noq"), no answers ("nodata"), no active AI assistants', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, login } = await fresh(t);
    const token = makeJwt(1);
    const empty = await mock.seedPlace(token, uniq('Empty Hotel'), []);
    const noq = await mock.seedPlace(token, uniq('Noq Hotel'), ['noq option']);
    const nodata = await mock.seedPlace(token, uniq('Nodata Hotel'), ['nodata option']);
    await login(token);
    await page.waitForText('Your businesses');

    await page.goto(`${mock.base}/admin/analytics?place=${empty.id}`);
    let a = await waitChart(page, { place: empty.id });
    // Review L4 (c): step 4 says it; the column holds only its button (no second "Nothing added yet").
    assert.ok(!a.offeringsText.includes('Nothing added yet'), a.offeringsText);
    // Exact copy, not a substring: an added word ("... you offer guests") must fail.
    assert.deepEqual(await page.evaluate(() => [
      [...document.querySelectorAll('.analytics section.col p.muted')].map((p) => p.textContent)[0],
      document.querySelector('.chart-area .notice')?.textContent,
    ]), [null, 'Nothing to show yet. Start by adding what your business offers.']);
    assert.deepEqual(a.offersLink, { text: 'Add what you offer', href: `/admin/hotels/${empty.id}/offers`, cls: 'button button-secondary col-link' });
    assert.deepEqual(a.questions, []);
    assert.equal(a.sel.offering, undefined, 'no offering in the address');
    assert.equal(a.hasChart, false);
    assert.deepEqual(chartQueries(page), [], 'nothing to load');

    await page.goto(`${mock.base}/admin/analytics?place=${noq.id}`);
    a = await waitChart(page, { place: noq.id });
    assert.deepEqual(pressedText(a.offerings), ['noq option']);
    // tz-1.3.0 §B.1: "Add a question" instead of review L4 (c)'s dash.
    assert.ok(!a.questionsText.includes('No questions yet') && !a.questionsText.includes('None yet') && a.questionsText.includes('Add a question'), a.questionsText);
    // ТЗ v5 F: what questions are and where they will appear (one offer: no "Choose something else you offer.").
    assert.deepEqual(await page.evaluate(() => [...document.querySelector('.chart-area .notice').childNodes].map((n) => n.textContent)),
      ['No questions for “noq option” yet', 'Questions are what people ask AI assistants about it. Add one in step 2.']);
    assert.equal(await page.evaluate(() => document.querySelector('#chart-summary').textContent),
      'No questions for “noq option” yet. Questions are what people ask AI assistants about it. Add one in step 2.');
    assert.equal(a.sel.question, undefined);
    assert.equal(a.hasChart, false);
    assert.deepEqual(chartQueries(page), []);

    await page.goto(`${mock.base}/admin/analytics?place=${nodata.id}`);
    a = await waitChart(page, { place: nodata.id });
    assert.equal(a.questions.length, 3, 'tz-1.3.0 §C.1: two active and the paused one');
    assert.equal(a.questions.filter((x) => x.paused).length, 1);
    // ТЗ v5 F: the first entry: what it is and what happens; the way on is the matrix (review UX6: Claude's answers are
    // not in memory, so it is not suggested); the key under it (review UX10: with the intro, what a dot will mean).
    assert.deepEqual(await page.evaluate(() => [...document.querySelector('.chart-area .notice').children].map((n) => [n.tagName, n.textContent])), [
      ['P', 'Asked tonight'], // owner's decisions of 29 Oct 2026
      ['P', 'AI assistants will be asked this question tonight. Answers will appear on the chart tomorrow.'],
      ['BUTTON', 'See which questions have answers'],
    ]);
    assert.equal(await page.evaluate(() => document.querySelector('.chart-area .chart-key')?.textContent), 'NamedNot named', 'the key says what the dots will mean');
    assert.equal(a.hasChart, false);
    assert.equal(chartQueries(page).length, 1);

    await page.route(/\/api\/v2\/llms$/, () => ({ status: 200, body: [
      { id: 1, active: false, model: 'gpt-4o', provider: 'openai' },
      { id: 3, active: false, model: 'gemini-2.5-pro', provider: 'google' },
    ] }));
    await page.goto(`${mock.base}/admin/analytics?place=${nodata.id}`);
    await page.waitForText('No AI assistants available yet');
    a = await readAnalytics(page);
    assert.deepEqual(a.llms, []);
    assert.equal(a.sel.llm, undefined);
    assert.equal(chartQueries(page).length, 1, 'no chart request without an assistant');

    // "Add what you offer" opens the offers screen of that business.
    page.unroute(/\/api\/v2\/llms$/);
    await page.goto(`${mock.base}/admin/analytics?place=${empty.id}`);
    await page.clickText('Add what you offer');
    await page.waitForPath(`/admin/hotels/${empty.id}/offers`);
    await page.waitForText('Add at least one'); // an empty list shows no counter
    assertNoJsErrors(page);
  });

  test('AI assistant labels: product names for known providers, unknown providers as they come', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, login } = await fresh(t);
    await signIn({ page, login }, 2);
    await page.route(/\/api\/v2\/llms$/, () => ({ status: 200, body: [
      { id: 2, active: true, model: 'claude-opus-5-5', provider: 'anthropic' },
      { id: 7, active: true, model: 'mistral-large', provider: 'mistral' },
      { id: 3, active: false, model: 'gemini-2.5-pro', provider: 'google' },
    ] }));
    await page.goto(`${mock.base}/admin/analytics?place=12`);
    const a = await waitChart(page, { llm: 2 });
    assert.deepEqual(a.llms, [{ text: 'Claude · claude-opus-5-5', pressed: 'true' }, { text: 'Mistral · mistral-large', pressed: 'false' }]);
    assert.deepEqual(chartQueries(page), [q(12, 1, 2)]);
    assertNoJsErrors(page);
  });

  test('foreign or unknown hotel in the address → "Business not found", nothing else loads', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, login } = await fresh(t);
    const foreign = await mock.seedPlace(makeJwt(1), uniq('Company One Hotel'), ['Gym']);
    await signIn({ page, login }, 2);
    for (const id of [foreign.id, 999999]) {
      await page.goto(`${mock.base}/admin/analytics?place=${id}&offering=1&question=1&llm=1`);
      await page.waitForText('Business not found');
      assert.deepEqual(await page.evaluate(() => ({
        main: [...document.querySelector('main').children].map((e) => `${e.tagName}${e.className ? `.${e.className}` : ''}:${e.textContent}`),
        title: document.title,
      })), {
        main: ['H1:Business not found', 'P.muted:It may have been removed, or the link is wrong.', 'P:Back to start'],
        title: 'Business not found · AI check',
      }, '404: heading, why, the way back');
      const text = await page.text();
      assert.ok(text.includes('Back to start'));
      assert.ok(!text.includes(foreign.title) && !text.includes('How AI names your business'), 'nothing of the screen is shown');
    }
    assert.deepEqual(chartQueries(page), []);
    await page.clickText('Back to start');
    await page.waitForText('Your businesses');
    assertNoJsErrors(page);
  });

  test('500 on analytics_data → "Couldn\'t load the answers" in the chart, retry loads it', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, login } = await fresh(t);
    const token = await signIn({ page, login }, 2);
    await failOnce(page, CHART_RE, 'GET');
    await page.goto(`${mock.base}/admin/analytics?place=12`);
    let a = await waitChart(page, sel(12, 1, 1, 1));
    assert.equal(a.error, "Couldn't load the answers");
    assert.equal(a.hasChart, false);
    assert.ok(a.chartQuestion, 'question stays above the error');
    assert.equal(a.offerings.length, 2, 'switches stay usable');
    await page.clickText('Try again', { within: '.chart-area button' });
    await page.waitFor(() => document.querySelector('svg.chart'), { message: 'chart after retry' });
    a = await readAnalytics(page);
    assert.equal(a.error, null);
    assert.equal(a.points.length, (await mock.analytics(token, 12, 1, 1)).data.length);
    assert.deepEqual(chartQueries(page), [q(12, 1, 1), q(12, 1, 1)]);
    assertNoJsErrors(page);
  });

  test('500 on the answer → "Couldn\'t load this answer" inside the popup, "Try again" loads it', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(fresh, t);
    await waitChart(page, sel(12, 1, 1, 1));
    await failOnce(page, ANSWER_RE, 'GET');
    await clickPoint(page, 0);
    let d = await readDialog(page);
    assert.equal(d.error, "Couldn't load this answer");
    await page.clickText('Try again', { within: 'dialog button' });
    await page.waitFor(() => document.querySelector('dialog ol.mentions'), { message: 'answer after retry' });
    d = await readDialog(page);
    assert.equal(d.error, null);
    assert.ok(d.ours.startsWith('Your business was '));
    assertNoJsErrors(page);
  });

  test('500 while loading the screen (GET /questions) → "Couldn\'t load this page", retry renders it', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, login } = await fresh(t);
    await signIn({ page, login }, 2);
    await failOnce(page, /\/api\/v2\/questions$/, 'GET');
    await page.goto(`${mock.base}/admin/analytics?place=12&offering=2`);
    await page.waitForText("Couldn't load this page");
    await page.clickText('Try again', { within: 'button' });
    const a = await waitChart(page, { place: 12, offering: 2 });
    assert.deepEqual(pressedText(a.offerings), ['Rooftop bar'], 'the address is kept through the retry');
    assertNoJsErrors(page);
  });

  test('a slow chart answer for an old selection does not overwrite the new one', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, login } = await fresh(t);
    const token = await signIn({ page, login }, 2);
    await delay(page, CHART_RE, 1500);
    await page.goto(`${mock.base}/admin/analytics?place=12`);
    await page.waitFor(() => document.querySelector('.llm-bar button'), { message: 'switches' });
    await switchLlm(page, 2);
    const a = await waitChart(page, sel(12, 1, 1, 2));
    await until(() => chartQueries(page).length === 2, 'both chart requests');
    await new Promise((r) => setTimeout(r, 1800)); // the slow llm=1 answer arrives now
    const after = await readAnalytics(page);
    const want = expectedPoints((await mock.analytics(token, 12, 1, 2)).data);
    const old = expectedPoints((await mock.analytics(token, 12, 1, 1)).data);
    assert.notDeepEqual(want.map((p) => p.status), old.map((p) => p.status), 'the two series differ');
    assert.deepEqual(after.points.map((p) => statusOf(p.label)), want.map((p) => p.status), 'still the llm=2 chart');
    assert.deepEqual(after.points, a.points);
    assertNoJsErrors(page);
  });
});
