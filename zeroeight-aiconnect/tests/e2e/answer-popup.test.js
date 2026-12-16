// The answer popup as a signed record (ТЗ v2, О1–О4; layout ТЗ v3 Б) and the calm style (С1): what it is and the
// result show at once from the chart's data, the AI's list and full answer after GET /analytics_data/<id>.json; focus
// comes back to the point; a full-screen sheet on a phone with one column. Seed: company 2 → "The Ned" (12), "Dog-friendly" (1), question 1,
// llm 1 = openai gpt-4o. Dates are pinned to Europe/Moscow, so every zone reads "GMT+3".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, TEST_TIMEOUT } from './fixture.js';
import { waitChart, clickPoint, readDialog, dialogGone, expectedPoints, failOnce, delay, apiCalls, ordinal, statusOf, signIn, readAs, itemNumbers } from './ui.js';

const ANSWER_RE = /\/api\/v2\/analytics_data\/\d+\.json$/;
const POINTS_RE = /\/api\/v2\/analytics_data\.json\?/;
const ZONE = 'Europe/Moscow';
const POPUP_TEXT = '#answer-title, .dialog-head button, .popup-tabs button, #answer-pos .pos-text, .headline-what, .headline-who, .dialog-ours, h3, .findings > li, .mention-title, .mention-context, label.chat-ask';

// Company 2 on its analytics page (default selection 12/1/1/1), dates in Moscow time. Stubs go in before the page loads.
async function ned(fresh, t, { viewport, stubs = [] } = {}) {
  const ctx = await fresh(t, viewport ? { viewport } : {});
  await ctx.page.setTimezone(ZONE);
  const token = await signIn(ctx, 2);
  for (const [re, handler] of stubs) await ctx.page.route(re, handler);
  await ctx.page.goto(`${ctx.mock.base}/admin/analytics?place=12`);
  await waitChart(ctx.page, { place: 12, offering: 1, question: 1, llm: 1 });
  return { ...ctx, token };
}

const popupNow = (page) => page.evaluate(() => {
  const d = document.querySelector('dialog.answer-dialog');
  if (!d?.open) return null;
  return {
    headline: [...d.querySelectorAll('.answer-headline .headline-what, .answer-headline .headline-who')].map((p) => p.textContent),
    zone: d.querySelector('#answer-pos .pos-zone')?.textContent ?? null,
    ours: d.querySelector('.dialog-ours')?.textContent ?? null,
    loading: d.querySelector('.loading-line')?.textContent ?? null,
    loadingRole: d.querySelector('.loading-line')?.getAttribute('role') ?? null,
    loadingIn: d.querySelector('.loading-line')?.parentElement.className ?? null,
    busy: d.querySelector('.answer-cols').getAttribute('aria-busy'),
    dim: d.querySelector('.answer-cols').classList.contains('is-loading'),
    error: d.querySelector('.error-block p')?.textContent ?? null,
    detail: d.querySelector('.error-block .error-detail')?.textContent ?? null,
    retries: [...d.querySelectorAll('button')].filter((b) => b.textContent === 'Try again').length,
    list: !!d.querySelector('ol.mentions'),
  };
});

// In-page checks. Text elements are those that show their own text (a non-blank text node). No exception (fix round C
// of 55-39: the Insights menu's group labels "YOUR BUSINESS" / "THIS QUESTION" are 12/16 caps, as "INSIGHTS" and the
// step rubrics; the exemption for their 11px is gone).
const smallText = () => [...document.querySelectorAll('body *')].filter((el) => el.getClientRects().length
  && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()))
  .filter((el) => parseFloat(getComputedStyle(el).fontSize) < 12)
  .map((el) => `<${el.tagName.toLowerCase()} class="${el.className?.baseVal ?? el.className}"> ${getComputedStyle(el).fontSize}: ${el.textContent.trim().slice(0, 30)}`);
const doubleLines = () => [...document.querySelectorAll('*')].flatMap((el) => {
  const cs = getComputedStyle(el);
  return ['Top', 'Right', 'Bottom', 'Left'].filter((side) => cs[`border${side}Style`] === 'double')
    .map((side) => `<${el.tagName.toLowerCase()} class="${el.className?.baseVal ?? el.className}"> border-${side.toLowerCase()}`);
});

e2eSuite('e2e: answer popup and style', (fresh) => {
  test('О2/Б: the popup reads top to bottom — head, assistant tabs, the strip\'s position, what it is, the result, what the AI named, the full answer, then the follow-up composer (decision 80 as reshaped by the design spec of 13 Nov 2026)', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, token } = await ned(fresh, t);
    const want = expectedPoints((await mock.analytics(token, 12, 1, 1)).data);
    const i = want.findIndex((p) => p.point.min_position >= 1);
    const point = want[i].point;
    await clickPoint(page, i);
    const d = await readDialog(page);
    const { data: answer } = await mock.api('GET', `/analytics_data/${point.id}.json`, { token });
    const offering = (await mock.api('GET', '/offerings', { token })).data.find((o) => o.id === 1);

    const sorted = [...answer.mentions].sort((x, y) => (x.position ?? 1e9) - (y.position ?? 1e9));
    const ours = (m) => m.recognized.title === 'The Ned';
    // "20 Oct, 15:57": the page's short form (the year only when it isn't this year), in the page's zone.
    const short = await page.evaluate((iso) => {
      const d = new Date(iso);
      return d.toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
        ...(d.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) });
    }, point.created_at);
    const expected = [
      'Answer from ChatGPT', 'Save as PDF', 'Close',
      // Д and Г: the assistant tabs, then where this answer sits among the question's answers.
      'ChatGPT · gpt-4o', 'Claude · claude-opus-5-5',
      `Answer ${i + 1} of ${want.length}${i === want.length - 1 ? ' (latest)' : ''} · ${short}`,
      `The Ned · ${offering.title} · ${answer.question.text}`,
      `Your business was named ${ordinal(point.min_position)}`,
      // tz-1.3.0 §D: the answer's findings (the mock gives every third answer some), under the result, before the list.
      ...(answer.findings.length ? ['Findings', ...answer.findings.map((f) => f.text)] : []),
      `Businesses named (${answer.mentions.length})`,
      ...sorted.flatMap((m) => [
        // ТЗ v6 §3: each row ends with its "Map ↗" link.
        `${m.position != null ? `${m.position}. ` : '–Not ranked. '}${m.recognized.title}, show it in the full answer${ours(m) ? ' — Your business' : ''}Map ↗`,
        ...(m.context ? [m.context] : []),
      ]),
      'Full answer',
      // Owner's decision 80 as reshaped by the design spec accepted on 13 Nov 2026 (build 55-39 P1): an answer with no
      // follow-up looks like the popup before ("Full answer", no section title of its own), plus the composer at the end
      // of its column (its label, "Ask a follow-up"). Until 55-38 an h3 "Follow-up questions" stood here.
      'Ask a follow-up',
    ];
    const shown = await page.evaluate((sel) => [...document.querySelector('dialog.answer-dialog').querySelectorAll(sel)]
      .map((e) => e.textContent.trim()), POPUP_TEXT);
    assert.deepEqual(shown, expected);
    assert.ok(sorted.some((m) => m.position == null), 'precondition: the seed has a mention without a place');
    assert.equal(d.labelledBy, 'answer-title');
    assert.equal(await page.evaluate(() => document.querySelector('dialog.answer-dialog').hasAttribute('aria-label')), false);
    assert.equal(await page.evaluate(() => document.querySelector('dialog.answer-dialog .answer-list > ol').getAttribute('role')), 'list');
    // Б.2: no "About this answer", no dl, no details/summary: the full answer is there at once, **x** in <strong>.
    const gone = await page.evaluate(() => {
      const d = document.querySelector('dialog.answer-dialog');
      return { dl: !!d.querySelector('dl'), details: !!d.querySelector('details, summary'), about: d.innerText.includes('About this answer'),
        strong: [...d.querySelectorAll('.answer-col-text .answer-text strong')].map((b) => b.textContent),
        region: [d.querySelector('.answer-col-text').getAttribute('role'), d.querySelector('.answer-col-text').getAttribute('tabindex'),
          d.querySelector('.answer-col-text').getAttribute('aria-labelledby')] };
    });
    assert.deepEqual([gone.dl, gone.details, gone.about], [false, false, false]);
    assert.deepEqual(gone.strong, [...answer.response_text.matchAll(/\*\*(.+?)\*\*/g)].map((x) => x[1]));
    assert.deepEqual(gone.region, ['region', '0', 'answer-text-title']);
    // Build 55-37 (owner's decision 78, second step): drawn from its Markdown, the numbers as the list's markers.
    assert.equal(d.fullText, readAs(answer.response_text), 'as read: lines and paragraph breaks kept');
    assert.deepEqual(d.listNumbers, itemNumbers(answer.response_text), 'the AI\'s own numbers, as list markers');
    assert.ok(d.listNumbers.flat().length >= 3);
    // О3: number and name on one line; the quote is the AI's words verbatim, quote marks only drawn by CSS.
    const rows = await page.evaluate(() => [...document.querySelectorAll('dialog.answer-dialog li.mention')].map((li) => ({
      same: li.querySelector('.mention-pos').getBoundingClientRect().top === li.querySelector('.mention-name').getBoundingClientRect().top,
      quote: li.querySelector('.mention-context') ? getComputedStyle(li.querySelector('.mention-context'), '::before').content : null,
    })));
    assert.ok(rows.every((r) => r.same), JSON.stringify(rows));
    assert.ok(rows.some((r) => r.quote === '"“"'), JSON.stringify(rows));
    assert.equal(apiCalls(page, 'GET', /^\/analytics_data\/\d+\.json$/).length, 1, 'one request, on the click');
    assertNoJsErrors(page);
  });

  test('О1/Г.4: while the answer loads, what it is and the result are already there, with "Loading the answer…" in the headline', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, token } = await ned(fresh, t);
    const want = expectedPoints((await mock.analytics(token, 12, 1, 1)).data);
    const i = want.findIndex((p) => p.point.min_position >= 1);
    const point = want[i].point;
    const question = (await mock.questionsFor(token, 1)).find((q) => q.id === 1);
    await delay(page, ANSWER_RE, 1500);
    await clickPoint(page, i);
    await page.waitFor(() => document.querySelector('dialog.answer-dialog')?.open, { message: 'popup not open' });
    const early = await popupNow(page);
    // ТЗ v5 G 15: no "assistant · time" line: the tab names the assistant, the position the time (its zone read after it).
    assert.deepEqual(early.headline, [`The Ned · Dog-friendly · ${question.text}`], 'from the snapshot, before the response');
    assert.equal(early.zone, ' GMT+3, choose a day');
    assert.equal(early.loadingIn, 'answer-headline');
    assert.equal(early.dim, true, 'the columns are dimmed while loading');
    assert.equal(early.ours, `Your business was named ${ordinal(point.min_position)}`);
    assert.equal(early.loading, 'Loading the answer…');
    assert.equal(early.loadingRole, 'status');
    assert.equal(early.busy, 'true');
    assert.equal(early.list, false);
    assert.equal(await page.evaluate(() => document.activeElement === document.querySelector('dialog.answer-dialog')), true,
      'focus starts on the dialog itself');

    const d = await readDialog(page);
    assert.equal(d.ours, early.ours, 'the result never changes after the response');
    assert.equal((await popupNow(page)).busy, null, 'aria-busy cleared');
    assert.equal((await popupNow(page)).dim, false);
    assert.ok(d.mentions.length > 0);
    assertNoJsErrors(page);
  });

  test('О2: a 500 keeps About and the result, says "Couldn\'t load this answer" with one Try again; status 0 adds the network line', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(fresh, t);
    // ТЗ v5 §1: an answer once loaded stays in the page's memory, so each kind of failure takes another point.
    for (const [kind, response, detail, i] of [['500', undefined, null, 0], ['network', { fail: true }, 'Check your internet connection.', 1]]) {
      await failOnce(page, ANSWER_RE, 'GET', response);
      await clickPoint(page, i);
      await readDialog(page);
      const p = await popupNow(page);
      assert.equal(p.headline.length, 1, `${kind}: the headline stays`);
      assert.ok(p.headline.every(Boolean), kind);
      assert.match(p.ours, /^Your business was /, kind);
      assert.equal(p.error, "Couldn't load this answer", kind);
      assert.equal(p.detail, detail, kind);
      assert.equal(p.retries, 1, `${kind}: one Try again`);
      assert.equal(p.busy, null, kind);
      await page.clickText('Try again', { within: 'dialog button' });
      await page.waitFor(() => document.querySelector('dialog ol.mentions'), { message: `${kind}: answer after retry` });
      assert.equal((await popupNow(page)).ours, p.ours, `${kind}: same result after the retry`);
      await page.press('Escape');
      await dialogGone(page);
    }
    assertNoJsErrors(page);
  });

  test('О2: the not-ranked note only for "named, not ranked" (null/1), not for 3/1 or null/0', { timeout: TEST_TIMEOUT }, async (t) => {
    const points = [
      { id: 9701, created_at: '2026-10-10T10:00:00.000Z', mentions_count: 1, min_position: 3 },
      { id: 9702, created_at: '2026-10-11T10:00:00.000Z', mentions_count: 1, min_position: null },
      { id: 9703, created_at: '2026-10-12T10:00:00.000Z', mentions_count: 0, min_position: null },
    ];
    const answer = (id) => ({
      id, created_at: points.find((p) => p.id === id).created_at,
      mentions: [{ id: 1, position: 1, context: 'Strand.', recognized: { id: 1, category_id: 1, title: 'The Savoy' } }],
      question: { id: 1, offering_id: 1, text: 'Stubbed question' }, response_text: '',
    });
    const { page } = await ned(fresh, t, { stubs: [
      [POINTS_RE, () => ({ status: 200, body: points })],
      [ANSWER_RE, (req) => ({ status: 200, body: answer(Number(req.url.match(/(\d+)\.json$/)[1])) })],
    ] });
    const seen = [];
    for (const i of [0, 1, 2]) {
      await clickPoint(page, i);
      const d = await readDialog(page);
      seen.push([d.ours, d.note]);
      if (i === 0) assert.equal(await page.evaluate(() => document.querySelector('dialog .answer-missing')?.textContent), "The full answer isn't available");
      await page.press('Escape');
      await dialogGone(page);
    }
    assert.deepEqual(seen, [
      ['Your business was named 3rd', null],
      ['Your business was named, not ranked', "ChatGPT mentioned your business but didn't give it a place in a list."],
      ['Your business was not named', null],
    ]);
    assertNoJsErrors(page);
  });

  test('Г4: point labels (row A) say "Answer i of n, date (zone): result", the <title> says the same', { timeout: TEST_TIMEOUT }, async (t) => {
    const rowA = [
      { id: 9801, created_at: '2026-09-08T04:29:00Z', mentions_count: 1, min_position: 4 },
      { id: 9802, created_at: '2026-09-29T11:02:00Z', mentions_count: 0, min_position: null },
      { id: 9803, created_at: '2026-10-17T06:12:00Z', mentions_count: 1, min_position: 1 },
      { id: 9804, created_at: '2026-10-20T12:57:00Z', mentions_count: 1, min_position: 3 },
    ];
    const { page } = await ned(fresh, t, { stubs: [[POINTS_RE, () => ({ status: 200, body: rowA })]] });
    const pts = await page.evaluate(() => [...document.querySelectorAll('svg.chart g.pt')]
      .map((g) => ({ label: g.getAttribute('aria-label'), title: g.querySelector('title')?.textContent, id: g.dataset.id })));
    assert.equal(pts[2].label, 'Answer 3 of 4, 17 Oct 2026, 09:12 (GMT+3): named 1st');
    assert.equal(pts[3].label, 'Answer 4 of 4 (latest), 20 Oct 2026, 15:57 (GMT+3): named 3rd');
    assert.deepEqual(pts.map((p) => statusOf(p.label)), ['named 4th', 'not named', 'named 1st', 'named 3rd']);
    assert.ok(pts.every((p) => p.title === p.label), 'the <title> repeats the aria-label');
    assert.deepEqual(pts.map((p) => p.id), rowA.map((p) => String(p.id)), 'data-id per point');
    assert.ok(pts.every((p) => !/position/i.test(p.label)), 'no "position" wording');
    assertNoJsErrors(page);
  });

  test('О4: focus returns to the point after Esc, after a backdrop click, and to the redrawn point after a resize', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(fresh, t);
    const focusedPoint = () => page.evaluate(() => (document.activeElement?.matches('g.pt') ? document.activeElement.dataset.id : null));
    const idOf = (i) => page.evaluate((n) => document.querySelectorAll('svg.chart g.pt')[n].dataset.id, i);

    await clickPoint(page, 1);
    await readDialog(page);
    await page.press('Escape');
    await dialogGone(page);
    assert.equal(await focusedPoint(), await idOf(1), 'after Esc');

    await clickPoint(page, 2);
    await readDialog(page);
    await page.clickAt(4, 4); // backdrop
    await dialogGone(page);
    assert.equal(await focusedPoint(), await idOf(2), 'after a backdrop click');

    // The chart is redrawn while the popup is open: the old point is gone, its new copy gets the focus.
    await clickPoint(page, 0);
    await readDialog(page);
    await page.evaluate(() => document.querySelector('svg.chart').setAttribute('data-e2e-old', '1'));
    await page.setViewport(1100, 900);
    await page.waitFor(() => !document.querySelector('svg.chart[data-e2e-old]'), { message: 'chart not redrawn' });
    await page.press('Escape');
    await dialogGone(page);
    assert.equal(await focusedPoint(), await idOf(0), 'after a redraw');
    assertNoJsErrors(page);
  });

  test('О4/Б.2 at 375px: a full-screen sheet in one column (list, then text); the dialog scrolls, the top sticks; no sideways scroll', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(fresh, t, { viewport: { width: 375, height: 812, mobile: true } });
    await clickPoint(page, 0);
    await readDialog(page);
    const cols = await page.evaluate(() => {
      const d = document.querySelector('dialog.answer-dialog');
      const l = d.querySelector('.answer-col-list').getBoundingClientRect();
      const r = d.querySelector('.answer-col-text').getBoundingClientRect();
      return { listAbove: l.bottom <= r.top + 0.5, sameLeft: l.left === r.left, width: [l.width, r.width],
        overflow: [getComputedStyle(d.querySelector('.answer-col-list')).overflowY, getComputedStyle(d.querySelector('.answer-col-text')).overflowY],
        top: getComputedStyle(d.querySelector('.dialog-top')).position };
    });
    assert.deepEqual([cols.listAbove, cols.sameLeft], [true, true], 'one column: the list above the full answer');
    assert.deepEqual(cols.width, [375, 375]);
    assert.deepEqual(cols.overflow, ['visible', 'visible'], 'the columns do not scroll on their own');
    assert.equal(cols.top, 'sticky');
    const g = await page.evaluate(() => {
      const d = document.querySelector('dialog.answer-dialog');
      const body = d.querySelector('.answer-cols');
      const r = d.getBoundingClientRect();
      d.scrollTop = 300;
      return {
        rect: [r.left, r.top, r.width, r.height].map(Math.round), vw: window.innerWidth, vh: window.innerHeight,
        overflow: getComputedStyle(d).overflowY, bodyOverflow: getComputedStyle(body).overflowY,
        scrolled: d.scrollTop, bodyScrolls: body.scrollHeight > body.clientHeight + 1 && getComputedStyle(body).overflowY !== 'visible',
        sideways: d.scrollWidth > d.clientWidth + 1 || document.documentElement.scrollWidth > window.innerWidth,
        headTop: Math.round(d.querySelector('.dialog-head').getBoundingClientRect().top),
      };
    });
    assert.deepEqual(g.rect, [0, 0, g.vw, g.vh], 'fills the viewport');
    assert.equal(g.overflow, 'auto');
    assert.equal(g.bodyOverflow, 'visible');
    assert.ok(g.scrolled > 0, 'the dialog itself scrolls');
    assert.equal(g.bodyScrolls, false);
    assert.equal(g.sideways, false);
    assert.equal(g.headTop, 0, 'the head sticks to the top while the dialog scrolls');
    assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).overflow), 'visible', 'the page is not locked');
    assertNoJsErrors(page);
  });

  test('О3 at 375px: the tinted "Your business" row runs to the sheet\'s edges (no 4px sliver), its text on the 16px gutter', { timeout: TEST_TIMEOUT }, async (t) => {
    const point = { id: 9901, created_at: '2026-10-20T12:57:00Z', min_position: 2, mentions_count: 1 };
    const { page } = await ned(fresh, t, { viewport: { width: 375, height: 812, mobile: true }, stubs: [
      [POINTS_RE, () => ({ status: 200, body: [point] })],
      [ANSWER_RE, () => ({ status: 200, body: { id: 9901, created_at: point.created_at, question: { id: 1, offering_id: 1, text: 'Q' }, response_text: 'A',
        mentions: [
          { id: 1, context: 'Near the old bank.', position: 1, recognized: { id: 70, category_id: 1, title: 'The Savoy' } },
          { id: 2, context: 'In the City.', position: 2, recognized: { id: 71, category_id: 1, title: 'The Ned' } },
        ] } })],
    ] });
    await clickPoint(page, 0);
    await readDialog(page);
    const r = await page.evaluate(() => {
      const li = document.querySelector('li.mention-ours').getBoundingClientRect();
      const title = document.querySelector('li.mention-ours .mention-title').getBoundingClientRect();
      return { left: li.left, right: li.right, vw: innerWidth, text: title.left };
    });
    assert.deepEqual([r.left, r.right], [0, r.vw], 'full bleed');
    assert.equal(r.text, 16, 'the row text stays on the gutter');
    assertNoJsErrors(page);
  });

  test('С1: no text under 12px and no double lines on start, analytics and the popup; warm paper, system sans', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, login } = await fresh(t);
    await page.goto(`${mock.base}/admin/`);
    await page.waitForText('You are not signed in');
    const report = {};
    const check = async (name) => {
      const small = await page.evaluate(smallText);
      const double = await page.evaluate(doubleLines);
      if (small.length || double.length) report[name] = { small, double };
    };
    await check('sign in');
    await login(2);
    await page.waitForPath('/admin/analytics'); // one business: the link opens its answers (Р3)
    await page.goto(`${mock.base}/admin/`);
    await page.waitForText('Your businesses');
    await check('start');
    await page.goto(`${mock.base}/admin/analytics?place=12`);
    await waitChart(page, { place: 12 });
    await check('analytics');
    await clickPoint(page, 0);
    await readDialog(page);
    await check('popup');
    assert.deepEqual(report, {}, JSON.stringify(report, null, 2));
    const look = await page.evaluate(() => ({
      bg: getComputedStyle(document.body).backgroundColor,
      font: getComputedStyle(document.body).fontFamily,
      h1: getComputedStyle(document.querySelector('main h1')).fontFamily,
      switch: getComputedStyle(document.querySelector('button.switch')).fontFamily,
      header: getComputedStyle(document.querySelector('header.header')).borderBottom,
    }));
    assert.equal(look.bg, 'rgb(250, 249, 246)');
    assert.match(look.font, /^system-ui/);
    assert.match(look.h1, /^Georgia/);
    assert.match(look.switch, /^system-ui/);
    assert.equal(look.header, '1px solid rgb(20, 20, 19)');
    assertNoJsErrors(page);
  });
});
