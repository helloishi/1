// Build 55-41, step 3: the geo part of contract 1.6.0 and the small display changes (judgement calls 55-41). A question
// with `point` is a geo question asked from that point (c:737, c:1044): "Asked from <point title>" wherever the page names
// it — step 2 (part of the button's name), the questions editor (read-only; PATCH keeps the contract's body), the menu's
// "This question" caption, the summary and why windows, the answer popup (with "Map ↗", a Google Maps search for the
// point's lat,lng in a new tab: the page requests nothing), its PDF and "Copy list". The popup prefers the answer's own
// question (GET /analytics_data/:id, now the full object). The offers screen sends ONE GET /points per opening (c:231)
// and shows the business's own map point(s), "Map point: The Ned" with "Map ↗"; a failure or no point shows nothing and
// never holds the screen. The summary's dateline ends " · by ChatGPT" when its nested response's llm_id (c:890) is
// an assistant of GET /llms. Data: the mock's The Ned (company 2, place 12; offer 1 "Dog-friendly"; question 2 is the
// geo question, asked from point 2 "Trafalgar Square" 51.507923 / -0.12792; point 1 "The Ned" is the business's own,
// 51.513613 / -0.090221; the seeded summary of question 1 written by the first assistant, ChatGPT).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, TEST_TIMEOUT } from './fixture.js';
import { apiCalls, signIn, clickPoint, readDialog, delay, until } from './ui.js';
import { settled, ZONE } from './wolk.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DESK = { width: 1440, height: 900 };
const Q2 = "I'm visiting London for a weekend. Can you recommend a hotel with dog-friendly?";
const Q1 = 'Which hotels in London are best for dog-friendly?';
const GEO = 'Asked from Trafalgar Square';
const MAPS = 'https://www.google.com/maps/search/?api=1&query=';
const POINTS_RE = /\/api\/v2\/points$/;
const READER = 'dialog.reading-dialog';

// The Ned (mock), signed in as company 2; `query` opens the analytics page with it after the landing.
async function nedPage(fresh, t, { env = {}, viewport = DESK, query = '' } = {}) {
  const ctx = await fresh(t, { env, viewport });
  await ctx.page.setTimezone(ZONE);
  await signIn(ctx, 2);
  if (query) {
    await ctx.page.goto(`${ctx.mock.base}/admin/analytics${query}`);
    await settled(ctx.page);
  }
  ctx.page.requests.length = 0;
  return ctx;
}
// Step 2's rows as drawn: [the question, its geo line or null, the button's accessible text (its text content)].
const step2 = (page) => page.evaluate(() => [...document.querySelector('#questions-title').closest('section').querySelectorAll('button.switch')]
  .map((b) => [(b.querySelector('.q-text') || b).textContent, b.querySelector('.q-geo')?.textContent ?? null, b.textContent]));
// Every request the page sent that is not to the mock (an outside address), and the API calls.
const outside = (page, base) => page.requests.map((r) => r.url).filter((u) => !u.startsWith(base));
const pointReads = (page) => apiCalls(page, 'GET', /^\/points$/).length;
// The link as drawn.
const linkOf = (page, sel) => page.evaluate((s) => {
  const a = document.querySelector(s);
  return a ? { text: a.textContent, href: a.getAttribute('href'), target: a.getAttribute('target'), rel: a.getAttribute('rel'), label: a.getAttribute('aria-label') } : null;
}, sel);
// Hover and focus over every control (of the page and an open dialog): nothing may be fetched for it.
const sweep = (page) => page.evaluate(() => {
  for (const b of document.querySelectorAll('button, a, select, input, [tabindex]')) {
    for (const type of ['pointerover', 'mouseover', 'mouseenter', 'mousemove']) b.dispatchEvent(new MouseEvent(type, { bubbles: true }));
    b.focus();
  }
});
const openItem = async (page, key) => {
  await page.click(`aside.side button.side-item[data-insight="${key}"]`);
  await page.waitFor((s) => document.querySelector(s)?.open, { message: `the ${key} window` }, READER);
};
const closeReader = async (page) => {
  await page.press('Escape');
  await page.waitFor((s) => !document.querySelector(s), { message: 'the window closed' }, READER);
};
// window.print records the report as it is at that moment, and returns at once.
const stubPrint = (page) => page.evaluate(() => {
  window.prints = [];
  window.print = () => {
    const r = document.getElementById('print-report');
    window.prints.push({
      question: r?.querySelector('.pr-question')?.textContent ?? null,
      geo: [...(r?.querySelectorAll('.pr-geo') ?? [])].map((p) => p.textContent),
      facts: [...(r?.querySelectorAll('.pr-facts dt') ?? [])].map((dt) => `${dt.textContent}: ${dt.nextElementSibling.textContent}`),
      links: r ? r.querySelectorAll('a').length : 0,
    });
  };
});
const backFromPrint = (page) => page.evaluate(() => {
  window.dispatchEvent(new Event('afterprint'));
  window.dispatchEvent(new Event('pointerdown'));
});

e2eSuite('e2e: geo questions, GET /points, the summary\'s assistant (contract 1.6.0, build 55-41 step 3)', (fresh) => {
  test('1440, The Ned: step 2 says "Asked from Trafalgar Square" under the geo question only (part of its name); the menu\'s caption and the summary window follow the chosen question; the editor shows it read-only and PATCH keeps the contract\'s body; nothing on hover or focus', { timeout: TEST_TIMEOUT * 2 }, async (t) => {
    const { page, mock } = await nedPage(fresh, t, { query: '?place=12&offering=1&question=1&llm=1' });
    const rows = await step2(page);
    assert.deepEqual(rows.map(([q, g]) => [q, g]).filter(([, g]) => g !== null), [[Q2, GEO]], 'the geo question only');
    assert.ok(rows.length >= 2, 'other questions listed');
    const q2 = rows.find(([q]) => q === Q2);
    assert.match(q2[2], new RegExp(`^${Q2.replace(/[.?]/g, '\\$&')}, ${GEO}`), 'read as part of the row: "…, Asked from Trafalgar Square"');
    // The geo line sits under the text (a block of its own).
    const box = await page.evaluate((q) => {
      const b = [...document.querySelectorAll('button.switch')].find((x) => x.querySelector('.q-text')?.textContent === q);
      const r = (e) => e.getBoundingClientRect();
      return { below: r(b.querySelector('.q-geo')).top >= r(b.querySelector('.q-text')).bottom - 1 };
    }, Q2);
    assert.ok(box.below);

    // The menu: question 1 has no geo line; question 2's caption has one.
    const side = () => page.evaluate(() => ({ caption: document.querySelector('.side-caption').textContent, geo: document.querySelector('.side-caption-geo').textContent,
      shown: document.querySelector('.side-caption-geo').getClientRects().length > 0 }));
    assert.deepEqual(await side(), { caption: Q1, geo: '', shown: false });
    await page.clickText(Q2, { within: 'button.switch', exact: false });
    await page.waitFor((q) => document.querySelector('.side-caption')?.textContent === q, { message: 'the caption follows' }, Q2);
    await settled(page);
    assert.deepEqual(await side(), { caption: Q2, geo: GEO, shown: true });

    // The summary window of question 2 names it with its geo line under the context line.
    await openItem(page, 'summary');
    const ctx = await page.evaluate((s) => ({ line: document.querySelector(`${s} .sheet-context`).textContent, geo: document.querySelector(`${s} .sheet-context-geo`)?.textContent ?? null }), READER);
    assert.deepEqual(ctx, { line: `The Ned · Dog-friendly · ${Q2}`, geo: GEO });
    await closeReader(page);
    // The offer windows name no question: no geo line.
    await openItem(page, 'existing');
    assert.equal(await page.evaluate((s) => document.querySelector(`${s} .sheet-context-geo`), READER), null);
    await closeReader(page);
    await settled(page);
    page.requests.length = 0;
    await sweep(page);
    await sleep(200);
    assert.deepEqual(apiCalls(page).map((c) => `${c.method} ${c.path}`), [], 'hover and focus send nothing');
    assert.deepEqual(outside(page, mock.base), []);

    // The questions editor: the geo line under question 2's text, none elsewhere; Edit and Save send the contract's body.
    await page.click('.edit-questions');
    await page.waitFor(() => document.querySelector('dialog.questions-dialog li.qe-row'), { message: 'the editor' });
    const editor = await page.evaluate(() => [...document.querySelectorAll('dialog.questions-dialog li.qe-row')]
      .map((r) => [r.querySelector('.qe-text').textContent, r.querySelector('.qe-geo')?.textContent ?? null]));
    assert.deepEqual(editor.filter(([, g]) => g), [[Q2, GEO]]);
    const id = await page.evaluate((q) => [...document.querySelectorAll('li.qe-row')].find((r) => r.querySelector('.qe-text').textContent === q).dataset.q, Q2);
    page.requests.length = 0;
    await page.click(`li.qe-row[data-q="${id}"] .qe-edit`);
    await page.waitFor(() => document.querySelector('.qe-edit input'), { message: 'the edit field' });
    await page.evaluate(() => { const i = document.querySelector('.qe-edit input'); i.value = 'A weekend in London with a dog: which hotel?'; i.dispatchEvent(new Event('input', { bubbles: true })); });
    await page.click('.qe-save');
    await page.waitFor(() => document.querySelector('.qe-status')?.textContent, { message: 'saved' });
    const patch = page.requests.find((r) => r.method === 'PATCH');
    assert.deepEqual(JSON.parse(patch.postData), { question: { text: 'A weekend in London with a dog: which hotel?', offering_id: 1 } }, 'no point_id (c:295-298)');
    await page.waitFor((g) => [...document.querySelectorAll('li.qe-row')].some((r) => r.querySelector('.qe-text').textContent.startsWith('A weekend') && r.querySelector('.qe-geo')?.textContent === g),
      { message: 'still a geo question after the save' }, GEO);
    await page.press('Escape');
    await page.waitFor(() => !document.querySelector('dialog.questions-dialog'), { message: 'editor closed' });
    assert.ok((await step2(page)).some(([q, g]) => q === 'A weekend in London with a dog: which hotel?' && g === GEO), 'step 2 keeps the line');
    assertNoJsErrors(page);
  });

  test('the answer popup of the geo question: "Asked from Trafalgar Square" with "Map ↗" (Google Maps for 51.507923,-0.12792, a new tab, noopener noreferrer, named for the point), the page requesting nothing for it; "Copy list" has the line; the PDF of this answer and of all of them say it, with no link; a plain question\'s popup has none', { timeout: TEST_TIMEOUT * 2 }, async (t) => {
    const { page, mock } = await nedPage(fresh, t, { query: '?place=12&offering=1&question=2&llm=1' });
    const n = await page.evaluate(() => document.querySelectorAll('svg.chart g.pt').length);
    assert.ok(n > 0, 'question 2 has answers');
    await clickPoint(page, n - 1);
    await readDialog(page);
    await page.waitFor(() => document.querySelector('dialog.answer-dialog .headline-geo:not([hidden])'), { message: 'the geo line' });
    const head = await page.evaluate(() => {
      const d = document.querySelector('dialog.answer-dialog');
      const g = d.querySelector('.headline-geo');
      return { what: d.querySelector('.headline-what').textContent, words: g.querySelector('.headline-geo-words').textContent, h: Math.round(g.getBoundingClientRect().height),
        below: g.getBoundingClientRect().top >= d.querySelector('.headline-what').getBoundingClientRect().bottom - 1 };
    });
    assert.deepEqual(head, { what: `The Ned · Dog-friendly · ${Q2}`, words: GEO, h: 18, below: true });
    const link = await linkOf(page, 'dialog.answer-dialog .headline-geo a.map-link');
    assert.deepEqual(link, { text: 'Map ↗', href: `${MAPS}51.507923%2C-0.12792`, target: '_blank', rel: 'noopener noreferrer', label: 'Open Trafalgar Square in Google Maps (new tab)' });
    assert.equal(new URL(link.href).searchParams.get('query'), '51.507923,-0.12792');
    // The page asks nothing for the link: hover and focus on it, and nothing outside the mock ever.
    page.requests.length = 0;
    await page.evaluate(() => {
      const a = document.querySelector('dialog.answer-dialog .headline-geo a.map-link');
      for (const type of ['pointerover', 'mouseover', 'mouseenter', 'mousemove']) a.dispatchEvent(new MouseEvent(type, { bubbles: true }));
      a.focus();
    });
    await sleep(300);
    assert.deepEqual(page.requests.map((r) => r.url), [], 'no request on hover or focus of "Map ↗"');
    assert.deepEqual(outside(page, mock.base), []);

    // "Copy list": the line under the question, no link.
    await page.evaluate(() => {
      window.__writes = [];
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: (s) => { window.__writes.push(s); return Promise.resolve(); } } });
    });
    await page.click('dialog.answer-dialog .copy-summary');
    await page.waitFor(() => window.__writes.length === 1, { message: 'copied' });
    const copied = (await page.evaluate(() => window.__writes[0])).split('\n');
    assert.deepEqual(copied.slice(0, 3), ['The Ned · Dog-friendly', `“${Q2}”`, GEO]);
    assert.doesNotMatch(copied.join('\n'), /google|https?:/i);

    // The PDF: this answer (under its question), then all of them (the cover).
    await stubPrint(page);
    await page.click('dialog .pdf-button');
    await page.waitFor(() => !document.querySelector('#pdf-menu').hidden, { message: 'PDF menu' });
    await page.clickText('This answer', { within: '#pdf-menu button' });
    await page.waitFor(() => window.prints.length === 1, { message: 'printed' });
    let [p] = await page.evaluate(() => window.prints);
    assert.deepEqual([p.question, p.geo, p.links], [`“${Q2}”`, [GEO], 0]);
    await backFromPrint(page);
    await page.waitFor(() => !document.getElementById('print-report'), { message: 'report undone' });
    await page.click('dialog .pdf-button');
    await page.waitFor(() => !document.querySelector('#pdf-menu').hidden, { message: 'PDF menu' });
    const last = await page.evaluate(() => [...document.querySelectorAll('#pdf-menu button')].at(-1).textContent);
    assert.equal(last === 'This answer', n === 1, `the menu's last choice: ${last}`);
    if (n > 1) {
      await page.clickText(last, { within: '#pdf-menu button' });
      await page.waitFor(() => window.prints.length === 2, { message: 'printed all' }, null);
      p = (await page.evaluate(() => window.prints))[1];
      assert.ok(p.facts.includes(`Question: “${Q2}” · ${GEO}`), p.facts.join(' | '));
      assert.equal(p.links, 0);
      await backFromPrint(page);
    }
    await page.press('Escape');
    await page.waitFor(() => !document.querySelector('dialog.answer-dialog'), { message: 'popup closed' });

    // Question 1 (not geo): no line, no link.
    await page.clickText(Q1, { within: 'button.switch', exact: false });
    await settled(page);
    const m = await page.evaluate(() => document.querySelectorAll('svg.chart g.pt').length);
    await clickPoint(page, m - 1);
    await readDialog(page);
    await sleep(200);
    assert.deepEqual(await page.evaluate(() => { const g = document.querySelector('dialog.answer-dialog .headline-geo'); return [g.hidden, g.textContent]; }), [true, '']);
    assert.deepEqual(outside(page, mock.base), []);
    assertNoJsErrors(page);
  });

  test('the popup prefers the answer\'s own question (GET /analytics_data/:id): point null there hides the page\'s geo line; a point there shows it for a plain question of the page', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await nedPage(fresh, t, { query: '?place=12&offering=1&question=2&llm=1' });
    // `point`: what the answers' records say (the mock's own record otherwise names the page's question's point).
    let point = null;
    await page.route(/\/api\/v2\/analytics_data\/\d+\.json$/, async (req) => {
      const res = await fetch(req.url, { headers: req.headers });
      const body = await res.json();
      return { status: 200, body: { ...body, question: { ...body.question, point_id: point?.id ?? null, point } } };
    });
    // Question 2 is geo on the page, but its answers' records say point null: the line goes once the record has come.
    const n = await page.evaluate(() => document.querySelectorAll('svg.chart g.pt').length);
    await clickPoint(page, n - 1);
    await readDialog(page);
    await page.waitFor(() => document.querySelector('dialog.answer-dialog .headline-geo')?.hidden === true, { message: 'no geo line once the record says so' });
    await page.press('Escape');
    await page.waitFor(() => !document.querySelector('dialog.answer-dialog'), { message: 'popup closed' });
    // Question 1 is plain on the page, but its answers' records name a point: the line and its link come with the record.
    point = { id: 5, district_id: 1, place_id: null, point_category_id: 2, created_at: '2026-11-13T07:57:02.298Z', district: { id: 1, title: 'city' },
      lat: '51.5014', lng: '-0.1419', place: null, point_category: { id: 2, title: 'famous' }, title: 'Buckingham Palace', updated_at: '2026-11-13T07:57:02.298Z' };
    await page.clickText(Q1, { within: 'button.switch', exact: false });
    await settled(page);
    const m = await page.evaluate(() => document.querySelectorAll('svg.chart g.pt').length);
    await clickPoint(page, m - 1);
    await readDialog(page);
    await page.waitFor(() => document.querySelector('dialog.answer-dialog .headline-geo-words')?.textContent === 'Asked from Buckingham Palace', { message: 'the record\'s point' });
    assert.equal((await linkOf(page, 'dialog.answer-dialog .headline-geo a.map-link')).href, `${MAPS}51.5014%2C-0.1419`);
    assertNoJsErrors(page);
  });

  test('offers screen: ONE GET /points per opening, after GET /places/:id; "Map point: The Ned" with "Map ↗" (Google Maps for 51.513613,-0.090221) under the website; the landmark (no place) is not shown; nothing on hover or focus; a reload opens it again with one more read', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page, mock } = await nedPage(fresh, t);
    await page.goto(`${mock.base}/admin/hotels/12/offers`);
    await page.waitFor(() => document.querySelector('.own-form input') && !document.querySelector('.skeleton') && document.querySelector('.point-line'), { message: 'the offers screen and its map point' });
    const lines = await page.evaluate(() => [...document.querySelectorAll('main .point-slot .point-line')].map((p) => p.querySelector('.point-words').textContent));
    assert.deepEqual(await page.evaluate(() => [document.querySelector('main .site').nextElementSibling?.className, document.querySelectorAll('main .site a').length]), ['point-slot', 0],
      'right under the website\'s box, which keeps no link (decision 82)');
    assert.deepEqual(lines, ['Map point: The Ned']);
    const link = await linkOf(page, '.point-line a.map-link');
    assert.deepEqual(link, { text: 'Map ↗', href: `${MAPS}51.513613%2C-0.090221`, target: '_blank', rel: 'noopener noreferrer', label: 'Open The Ned in Google Maps (new tab)' });
    const calls = apiCalls(page).map((c) => `${c.method} ${c.path}`);
    assert.equal(calls.filter((c) => c === 'GET /points').length, 1);
    assert.ok(calls.indexOf('GET /places/12') < calls.indexOf('GET /points'), 'after GET /places/:id');
    assert.deepEqual(calls.filter((c) => /districts|point_categories/.test(c)), [], 'never GET /districts or /point_categories');
    // The point line sits under the website line.
    assert.ok(await page.evaluate(() => document.querySelector('.point-line').getBoundingClientRect().top >= document.querySelector('.site-line').getBoundingClientRect().bottom - 12));
    page.requests.length = 0;
    await sweep(page);
    await sleep(300);
    assert.equal(pointReads(page), 0, 'nothing on hover or focus');
    assert.deepEqual(outside(page, mock.base), []);
    await page.goto(`${mock.base}/admin/hotels/12/offers`);
    await page.waitFor(() => document.querySelector('.point-line'), { message: 'opened again' });
    assert.equal(pointReads(page), 1, 'one more for the new opening');
    assertNoJsErrors(page);
  });

  test('offers screen: a failed GET /points (500) or none of this business ([]) shows nothing and never holds the screen; a slow one comes after the screen is drawn', { timeout: TEST_TIMEOUT }, async (t) => {
    for (const POINTS of ['error500', 'empty']) {
      const { page, mock } = await nedPage(fresh, t, { env: { POINTS } });
      await page.goto(`${mock.base}/admin/hotels/12/offers`);
      await page.waitFor(() => document.querySelector('.own-form input') && !document.querySelector('.skeleton'), { message: 'the offers screen' });
      await until(() => pointReads(page) === 1, 'the read');
      await sleep(400);
      const s = await page.evaluate(() => ({ lines: document.querySelectorAll('.point-line').length, slot: getComputedStyle(document.querySelector('.point-slot')).display,
        alerts: [...document.querySelectorAll('[role="alert"]')].map((e) => e.textContent).filter(Boolean), title: document.querySelector('h1').textContent }));
      assert.deepEqual(s, { lines: 0, slot: 'none', alerts: [], title: 'The Ned' }, POINTS);
      assertNoJsErrors(page);
    }
    const { page, mock } = await nedPage(fresh, t);
    await delay(page, POINTS_RE, 1500);
    await page.goto(`${mock.base}/admin/hotels/12/offers`);
    await page.waitFor(() => document.querySelector('.own-form input') && !document.querySelector('.skeleton'), { message: 'the offers screen' });
    assert.equal(await page.evaluate(() => document.querySelectorAll('.point-line').length), 0, 'the screen is drawn while the read is on its way');
    await page.waitFor(() => document.querySelector('.point-line'), { message: 'the point comes later', timeout: 5000 });
    assertNoJsErrors(page);
  });

  test('the summary\'s dateline: "Made … · by ChatGPT" (the nested response\'s llm_id 1, an assistant of GET /llms), and the rail\'s "MADE" at two columns; an unknown assistant adds nothing', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await nedPage(fresh, t, { query: '?place=12&offering=1&question=1&llm=1' });
    await openItem(page, 'summary');
    await page.waitFor((s) => document.querySelector(`${s} .sum-dateline:not([hidden])`), { message: 'the dateline' }, READER);
    const line = await page.evaluate((s) => document.querySelector(`${s} .sum-dateline`).textContent, READER);
    assert.match(line, /^Made \d{1,2} \w{3,4} \d{4}, \d{2}:\d{2} \(\w+\) · by ChatGPT$/);
    // Review of step 3: at two columns (here 1280) the dateline is hidden and the rail's "MADE" stands for it, so it
    // names the assistant too; seen and read.
    const rail = await page.evaluate((s) => {
      const d = document.querySelector(s);
      const made = d.querySelector('.sum-made-when');
      return [made.textContent, made.getClientRects().length > 0, getComputedStyle(d.querySelector('.sum-dateline')).display];
    }, READER);
    assert.match(rail[0], /^\d{1,2} \w{3,4} \d{4}, \d{2}:\d{2} \(\w+\) · by ChatGPT$/, 'the rail\'s "MADE" names the assistant');
    assert.deepEqual(rail.slice(1), [true, 'none'], 'at two columns the rail shows it, the dateline is hidden');
    await closeReader(page);
    assertNoJsErrors(page);

    const other = await nedPage(fresh, t);
    const at = '2026-11-17T10:55:17.966Z';
    await other.page.route(/\/api\/v2\/summaries\?/, (req) => (req.method === 'GET' ? { status: 200, body: [{
      id: 7, question_id: 1, response_id: 900, created_at: '2026-11-17T10:54:03.256Z', from: null,
      response: { id: 900, base_response_id: null, created_at: at, request_text: 'P', response_text: '# A summary', question_id: 1, offering_id: null, llm_id: 99, category: 'summary' },
      to: null, updated_at: at,
    }] } : null));
    await other.page.goto(`${other.mock.base}/admin/analytics?place=12&offering=1&question=1&llm=1`);
    await settled(other.page);
    await openItem(other.page, 'summary');
    await other.page.waitFor((s) => document.querySelector(`${s} .sum-dateline:not([hidden])`), { message: 'the dateline' }, READER);
    assert.match(await other.page.evaluate((s) => document.querySelector(`${s} .sum-dateline`).textContent, READER), /^Made \d{1,2} \w{3,4} 2026, \d{2}:\d{2} \(\w+\)$/, 'no " · by …"');
    assert.match(await other.page.evaluate((s) => document.querySelector(`${s} .sum-made-when`).textContent, READER), /^\d{1,2} \w{3,4} 2026, \d{2}:\d{2} \(\w+\)$/, 'nor in the rail');
    assertNoJsErrors(other.page);
  });
});
