// The answer popup v3, package P1 (ТЗ v3 Б and В, owner's decisions 2 and 3 of 21 Oct 2026): a wide popup in two
// columns that scroll on their own (≥ 840 × 600), one column below that and on a phone; a business in the list
// shows where the AI named it in the full answer (highlight, scroll, focus), or says it can't be found. Requests:
// exactly one GET /analytics_data/<id>.json per opening, none on hover or focus, none for showing a mention.
// Seed: company 2 → "The Ned" (12), "Dog-friendly" (1), question 1, llm 1 = openai gpt-4o; Moscow time.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, TEST_TIMEOUT } from './fixture.js';
import { waitChart, apiCalls, readDialog, dialogGone, signIn, clickPoint, readAs, itemNumbers } from './ui.js';

const POINTS_RE = /\/api\/v2\/analytics_data\.json\?/;
const ANSWER_RE = /\/api\/v2\/analytics_data\/\d+\.json$/;
const ZONE = 'Europe/Moscow';
const DESK = { width: 1440, height: 900 };
const MID = { width: 800, height: 900 };
const PHONE = { width: 375, height: 812, mobile: true };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const pt = (id, created_at, min_position, mentions_count) => ({ id, created_at, min_position, mentions_count });
const POINTS = [pt(9901, '2026-10-17T06:12:00Z', 1, 1), pt(9902, '2026-10-20T12:57:00Z', 3, 1)];

// A long answer: eight businesses with a sentence each, then long closing paragraphs, so both columns scroll.
const NAMES = ['The Savoy', "Claridge's", 'The Ned', 'The Connaught', 'Rosewood London', 'The Langham', 'Corinthia London', 'The Beaumont'];
const ABOUT = (name, i) => `${name} is known for its ${['river views', 'art deco suites', 'rooftop pool', 'quiet mews', 'courtyard', 'afternoon tea', 'spa', 'bar'][i]} and staff who remember the names of returning dogs and their owners.`;
const LONG_TEXT = [
  'London has plenty of dog-friendly hotels. Here are the ones that come up most often:',
  '',
  ...NAMES.flatMap((n, i) => [`${i + 1}. **${n}**: ${ABOUT(n, i)}`, '']),
  ...Array.from({ length: 10 }, (_, k) => `Paragraph ${k + 1}: availability and policies change, so check with each hotel before you book, and ask about the size limits, the extra fee and the parks nearby.`),
].join('\n');
const longAnswer = (id) => ({
  id, created_at: POINTS.find((p) => p.id === id)?.created_at ?? '2026-10-20T12:57:00Z',
  question: { id: 1, offering_id: 1, text: 'Which hotels in London are best for dog-friendly?' },
  response_text: LONG_TEXT,
  mentions: [
    ...NAMES.map((n, i) => ({ id: i + 1, position: i + 1, context: ABOUT(n, i), recognized: { id: 70 + i, category_id: 1, title: n } })),
    // Named in passing, in words the full answer doesn't have: the jump can't find it.
    { id: 99, position: null, context: 'A sentence the assistant never wrote in its answer.', recognized: { id: 99, category_id: 1, title: 'The Goring' } },
  ],
});

// Company 2's analytics page, the points and the long answer stubbed; `answer(id)` may replace the detail.
async function popupPage(fresh, t, { viewport = DESK, answer = longAnswer, reduce = true } = {}) {
  const ctx = await fresh(t, { viewport });
  const { page } = ctx;
  await page.setTimezone(ZONE);
  // Scrolls jump at once unless a test asks for the smooth scroll.
  if (reduce) await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await signIn(ctx, 2);
  await page.route(POINTS_RE, () => ({ status: 200, body: POINTS }));
  await page.route(ANSWER_RE, (req) => ({ status: 200, body: answer(Number(req.url.match(/(\d+)\.json$/)[1])) }));
  await page.goto(`${ctx.mock.base}/admin/analytics?place=12`);
  await waitChart(page, { place: 12, offering: 1, question: 1, llm: 1 });
  page.requests.length = 0;
  return ctx;
}
const answerCalls = (page) => apiCalls(page, 'GET', /^\/analytics_data\/\d+\.json$/).map((c) => c.path);

// Presses the jump button of the business named `name` (a real click on its centre).
async function jump(page, name) {
  await page.evaluate((n) => {
    document.querySelectorAll('[data-e2e-jump]').forEach((el) => el.removeAttribute('data-e2e-jump'));
    const b = [...document.querySelectorAll('dialog .mention-jump')].find((el) => el.firstChild.textContent === n);
    if (!b) throw new Error(`no jump for ${n}`);
    b.setAttribute('data-e2e-jump', '1');
  }, name);
  await page.click('[data-e2e-jump]');
}

// What the jump did: the highlighted lines, where the first one sits, the focus, the note and the live text. Since
// build 55-37 (owner's decision 78, second step) a numbered item's number is its list's marker; a line reads here as
// findMention reads it: the item's marker (data-mark, "7.") and the line's words.
const hitNow = (page) => page.evaluate(() => {
  const d = document.querySelector('dialog.answer-dialog');
  const hits = [...d.querySelectorAll('.answer-line.is-hit')];
  const col = d.querySelector('.answer-col-text');
  const box = (getComputedStyle(col).overflowY === 'auto' ? col : d).getBoundingClientRect();
  const top = d.querySelector('.dialog-top').getBoundingClientRect();
  const r = hits[0]?.getBoundingClientRect();
  return {
    lines: hits.map((l) => [l.dataset.mark, l.textContent.replace(/\n$/, '')].filter(Boolean).join(' ')),
    marks: hits.map((l) => [l.tagName, l.closest('li')?.value ?? null]),
    ours: hits.map((l) => l.classList.contains('is-hit-ours')),
    inView: !!r && r.top >= box.top && r.bottom <= box.bottom,
    belowTop: !!r && r.top >= top.bottom,
    lineTop: r ? r.top - box.top : null,
    focused: !!hits[0] && document.activeElement === hits[0],
    bg: hits[0] ? getComputedStyle(hits[0]).backgroundColor : null,
    rule: hits[0] ? getComputedStyle(hits[0]).boxShadow : null,
    notes: [...d.querySelectorAll('.mention-note')].map((n) => [n.closest('li').querySelector('.mention-jump').firstChild.textContent, n.textContent]),
    status: d.querySelector('#answer-status').textContent,
    scroll: [d.scrollTop, col.scrollTop, d.querySelector('.answer-col-list').scrollTop],
  };
});

e2eSuite('e2e: answer popup v3 — two columns and the jump to a mention (ТЗ v3 Б, В)', (fresh) => {
  test('Б acceptance 3 → 12 Nov 2026: at 1440×900 the popup is 95% of the window (1368 × 855), two columns side by side scroll on their own, the top stays still', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await popupPage(fresh, t);
    await clickPoint(page, 1);
    const d = await readDialog(page);
    assert.equal(d.listTitle, `Businesses named (${NAMES.length + 1})`);
    // Build 55-37 (owner's decision 78, second step): drawn from its Markdown, the numbers as the list's markers.
    assert.equal(d.fullText, readAs(LONG_TEXT), 'read as it came: lines and paragraph breaks');
    assert.deepEqual(d.listNumbers, itemNumbers(LONG_TEXT));
    assert.ok(d.listNumbers.flat().length >= 3);
    const rhythm = await page.evaluate(() => {
      const l = [...document.querySelectorAll('dialog .answer-line')];
      const gap = (a, b) => l[b].getBoundingClientRect().top - l[a].getBoundingClientRect().bottom;
      return { first: gap(0, 1), inPara: gap(l.length - 2, l.length - 1), tags: [l[0].tagName, l.at(-1).tagName] };
    });
    // Build 55-37: every line a span in its paragraph (or its item's), the blocks spaced as the other AI texts (.md p,
    // 12px), no longer a full 26px blank line; the lines of a paragraph still touch.
    assert.deepEqual(rhythm, { first: 12, inPara: 0, tags: ['SPAN', 'SPAN'] }, 'blocks 12px apart; lines of a paragraph touch');
    const g = await page.evaluate(() => {
      const dlg = document.querySelector('dialog.answer-dialog');
      const list = dlg.querySelector('.answer-col-list'), text = dlg.querySelector('.answer-col-text');
      const r = (el) => el.getBoundingClientRect();
      const cs = (el) => getComputedStyle(el);
      return {
        width: r(dlg).width, height: r(dlg).height, dialogOverflow: cs(dlg).overflowY,
        side: Math.abs(r(list).top - r(text).top) < 1 && r(list).right <= r(text).left + 1,
        widths: [r(list).width, r(text).width],
        overflow: [cs(list).overflowY, cs(text).overflowY],
        scrolls: [list.scrollHeight > list.clientHeight, text.scrollHeight > text.clientHeight],
        rule: cs(text).borderLeft,
        heads: [...dlg.querySelectorAll('.col-head')].map((h) => [h.querySelector('h3').textContent, cs(h).position, cs(h).top]),
        // ТЗ v5 E: the copy link on the right of each title, on its baseline; the search row in the sticky head.
        links: [...dlg.querySelectorAll('.col-head')].map((h) => {
          const b = h.querySelector('.copy-btn'), t = h.querySelector('h3');
          return [b.textContent, Math.round(r(h).right - r(b).right) <= 24, Math.abs(r(b).bottom - 7 - (r(t).bottom - 8)) <= 3];
        }),
        findIn: !!dlg.querySelector('.answer-col-text .col-head .find-row:not([hidden])'),
        headH: [...dlg.querySelectorAll('.col-head')].map((h) => Math.round(r(h).height)),
        textMax: cs(dlg.querySelector('.answer-text')).maxWidth,
      };
    });
    // Owner's decision of 5 Nov 2026 (55-30): about 90% of the window (it was at most 1100 × min(88dvh, 920px));
    // 12 Nov 2026: about 95%.
    assert.ok(Math.abs(g.width - 0.95 * 1440) <= 1, `width 95vw: ${g.width}`);
    assert.ok(Math.abs(g.height - 0.95 * 900) <= 1, `a fixed height, 95dvh: ${g.height}`);
    assert.equal(g.dialogOverflow, 'hidden', 'the popup itself does not scroll');
    assert.equal(g.side, true, 'the list on the left, the full answer on the right');
    assert.ok(g.widths[0] >= 300 && g.widths[1] > g.widths[0], `4fr | 6fr: ${g.widths}`);
    assert.deepEqual(g.overflow, ['auto', 'auto']);
    assert.deepEqual(g.scrolls, [true, true], 'precondition: both columns are longer than the popup');
    assert.match(g.rule, /^1px solid/, 'a hairline between the columns');
    assert.deepEqual(g.heads, [[`Businesses named (${NAMES.length + 1})`, 'sticky', '0px'], ['Full answer', 'sticky', '0px']]);
    assert.deepEqual(g.links, [['Copy list', true, true], ['Copy answer', true, true]], JSON.stringify(g.links));
    assert.equal(g.findIn, true, 'the search row is in the text column\'s sticky head');
    assert.deepEqual(g.headH, [44, 84], 'the titles add no height; the search row adds 40');
    assert.ok(parseFloat(g.textMax) > 0, `the text column is measure-limited (${g.textMax})`);

    const before = await page.evaluate(() => ({ head: document.querySelector('.answer-headline').getBoundingClientRect().top,
      list: document.querySelector('.answer-col-list').scrollTop }));
    // A real wheel over the right column scrolls it and nothing else.
    const at = await page.evaluate(() => { const r = document.querySelector('.answer-col-text').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + 200 }; });
    await page.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: at.x, y: at.y, deltaX: 0, deltaY: 600 });
    await page.waitFor(() => document.querySelector('.answer-col-text').scrollTop > 0, { message: 'the text column scrolled' });
    const after = await page.evaluate(() => ({ head: document.querySelector('.answer-headline').getBoundingClientRect().top,
      list: document.querySelector('.answer-col-list').scrollTop, dialog: document.querySelector('dialog.answer-dialog').scrollTop,
      page: window.scrollY, headSticky: document.querySelector('#answer-text-title').getBoundingClientRect().top - document.querySelector('.answer-col-text').getBoundingClientRect().top }));
    assert.equal(after.list, before.list, 'the list did not move');
    assert.equal(after.head, before.head, 'the headline did not move');
    assert.equal(after.dialog, 0);
    assert.ok(Math.abs(after.headSticky) < 1, 'the "Full answer" title stays at the top of its column');
    assert.deepEqual(answerCalls(page), ['/analytics_data/9902.json'], 'one request, on the click');
    assertNoJsErrors(page);
  });

  test('В acceptance 7: a business in the list highlights its line in the full answer, scrolls it into its column and focuses it; no request', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await popupPage(fresh, t);
    await clickPoint(page, 1);
    await readDialog(page);
    // The click helper brings the button to the middle of the list first (as a person would scroll to it).
    const listAt = await page.evaluate(() => {
      const b = [...document.querySelectorAll('dialog .mention-jump')].find((el) => el.firstChild.textContent === 'Corinthia London');
      b.scrollIntoView({ block: 'center', inline: 'center' });
      return document.querySelector('.answer-col-list').scrollTop;
    });
    await jump(page, 'Corinthia London');
    const h1 = await hitNow(page);
    assert.deepEqual(h1.lines, [`7. Corinthia London: ${ABOUT('Corinthia London', 6)}`], 'the line where the AI named it');
    assert.deepEqual(h1.marks, [['SPAN', 7]], 'the line of item 7 of the drawn list');
    assert.equal(h1.inView, true, 'in view in the text column');
    assert.ok(h1.lineTop >= 84 && h1.lineTop <= 84 + 24 + 2, `24px under the sticky column head, title and search row (${h1.lineTop})`);
    assert.equal(h1.focused, true, 'the focus is on the place, for screen readers');
    assert.equal(h1.bg, 'rgb(243, 236, 216)', 'a pale newsprint plate');
    assert.match(h1.rule, /rgb\(20, 20, 19\) 2px 0px 0px 0px inset/, 'an ink rule on the left');
    assert.equal(h1.scroll[0], 0, 'the popup itself did not scroll');
    assert.equal(h1.scroll[2], listAt, 'the list did not scroll');

    // The next press moves the highlight; our own business is highlighted in the accent.
    await jump(page, 'The Ned');
    const h2 = await hitNow(page);
    assert.deepEqual(h2.lines, [`3. The Ned: ${ABOUT('The Ned', 2)}`]);
    assert.deepEqual(h2.ours, [true]);
    assert.equal(h2.bg, 'rgb(228, 239, 236)', 'ours: the accent tint');
    assert.match(h2.rule, /rgb\(14, 107, 102\) 2px 0px 0px 0px inset/);
    assert.equal(await page.evaluate(() => document.querySelectorAll('dialog .answer-line.is-hit').length), 1, 'one place at a time');
    assert.equal(h2.focused, true);
    assert.deepEqual(answerCalls(page), ['/analytics_data/9902.json'], 'showing a mention sends nothing');
    assertNoJsErrors(page);
  });

  test('В acceptance 9: a mention the full answer doesn\'t have — no scroll, a note under that business, the same words for screen readers; gone on the next press', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await popupPage(fresh, t);
    await clickPoint(page, 1);
    await readDialog(page);
    await page.evaluate(() => { document.querySelector('.answer-col-text').scrollTop = 120; });
    await jump(page, 'The Goring');
    const miss = await hitNow(page);
    assert.deepEqual(miss.lines, []);
    assert.deepEqual(miss.notes, [['The Goring', "Couldn't find this in the full answer."]]);
    assert.equal(miss.status, "Couldn't find this in the full answer.");
    assert.equal(miss.scroll[1], 120, 'the text column did not scroll');
    const look = await page.evaluate(() => { const cs = getComputedStyle(document.querySelector('.mention-note')); return [cs.fontSize, cs.color]; });
    assert.deepEqual(look, ['13px', 'rgb(77, 75, 70)'], '13px, ink-2');
    await jump(page, 'The Savoy');
    const next = await hitNow(page);
    assert.deepEqual(next.notes, [], 'the note goes with the next press');
    assert.equal(next.lines.length, 1);
    assertNoJsErrors(page);
  });

  test('В keyboard (Б.4): Tab goes Save as PDF → Close → the assistant tabs → the position (ТЗ v4 3) → ‹, the open answer\'s strip dot, › → each business → the full answer; Enter and Space on a business jump; Esc closes and the point gets the focus back', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await popupPage(fresh, t);
    await page.evaluate(() => document.querySelectorAll('svg.chart g.pt')[1].focus());
    await page.press('Enter');
    await readDialog(page);
    const order = [];
    for (let i = 0; i < 2 * NAMES.length + 16; i++) {
      await page.press('Tab');
      order.push(await page.evaluate(() => {
        const a = document.activeElement;
        if (a.matches('.mention-jump')) return a.firstChild.textContent;
        if (a.matches('.find-input')) return 'search';
        if (a.matches('.find-step')) return a.getAttribute('aria-label');
        if (a.matches('.answer-col-text')) return 'text';
        if (a.matches('.nav-arrow')) return a.getAttribute('aria-label');
        if (a.id === 'answer-pos') return `${a.tagName} ${a.querySelector('.pos-text').textContent.split(' · ')[0]}`;
        if (a.matches('g.sp')) return `dot ${a.dataset.id}${a.getAttribute('aria-current') === 'true' ? ' (current)' : ''}`;
        return a.textContent;
      }));
    }
    // ТЗ v5 E: each column's copy link right after its title, the search row under "Full answer" (its ‹ › wait,
    // aria-disabled, while there is nothing to step through).
    assert.deepEqual(order, ['Save as PDF', 'Close', 'ChatGPT · gpt-4o', 'Claude · claude-opus-5-5', 'BUTTON Answer 2 of 2 (latest)', 'Previous answer', 'dot 9902 (current)', 'Next answer',
      // ТЗ v6 §3: each business's "Map ↗" right after it.
      'Copy list', ...NAMES.flatMap((n) => [n, 'Map ↗']), 'The Goring', 'Map ↗', 'text', 'Copy answer', 'search', 'Previous match', 'Next match']);
    const names = await page.evaluate(() => [...document.querySelectorAll('dialog .mention-jump')].map((b) => b.textContent));
    assert.equal(names[0], 'The Savoy, show it in the full answer', 'the button says what it does');
    const ring = await page.evaluate(() => {
      const b = document.querySelector('dialog .mention-jump');
      b.focus();
      return getComputedStyle(b, '::after').outlineStyle;
    });
    assert.equal(ring, 'solid', 'the keyboard ring around the row');
    await page.press('Enter');
    assert.deepEqual((await hitNow(page)).lines, [`1. The Savoy: ${ABOUT('The Savoy', 0)}`]);
    await page.evaluate(() => document.querySelectorAll('dialog .mention-jump')[1].focus());
    await page.press(' ');
    const h = await hitNow(page);
    assert.deepEqual(h.lines, [`2. Claridge's: ${ABOUT("Claridge's", 1)}`]);
    assert.equal(h.focused, true);
    await page.press('Escape');
    await dialogGone(page);
    assert.equal(await page.evaluate(() => document.activeElement?.matches('g.pt') && document.activeElement.dataset.id), '9902');
    assert.deepEqual(answerCalls(page), ['/analytics_data/9902.json']);
    assertNoJsErrors(page);
  });

  test('Б/В requests: opening is one request; hover and focus on the businesses, the columns and the close button send none', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await popupPage(fresh, t);
    await clickPoint(page, 0);
    await readDialog(page);
    assert.deepEqual(answerCalls(page), ['/analytics_data/9901.json']);
    const spots = await page.evaluate(() => [...document.querySelectorAll('dialog .mention-jump, dialog .answer-col-text, dialog .dialog-close')]
      .map((el) => { const r = el.getBoundingClientRect(); return { x: r.left + Math.min(r.width / 2, 40), y: r.top + Math.min(r.height / 2, 10) }; }));
    for (const s of spots) await page.hoverAt(s.x, s.y);
    await page.evaluate(() => document.querySelectorAll('dialog .mention-jump, dialog .answer-col-text').forEach((el) => el.focus()));
    await sleep(300);
    assert.deepEqual(answerCalls(page), ['/analytics_data/9901.json'], 'nothing on hover or focus');
    assertNoJsErrors(page);
  });

  test('Б 600–839: at 800×900 one column 720 wide, the popup scrolls under its sticky top; a jump lands below the top', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await popupPage(fresh, t, { viewport: MID });
    await clickPoint(page, 1);
    await readDialog(page);
    const g = await page.evaluate(() => {
      const d = document.querySelector('dialog.answer-dialog');
      const l = d.querySelector('.answer-col-list').getBoundingClientRect(), x = d.querySelector('.answer-col-text').getBoundingClientRect();
      return { width: d.getBoundingClientRect().width, overflow: getComputedStyle(d).overflowY, oneCol: l.bottom <= x.top + 0.5 && l.left === x.left,
        cols: [getComputedStyle(d.querySelector('.answer-col-list')).overflowY, getComputedStyle(d.querySelector('.answer-col-text')).overflowY],
        top: getComputedStyle(d.querySelector('.dialog-top')).position, topH: d.style.getPropertyValue('--top-h') };
    });
    assert.ok(Math.abs(g.width - 720) <= 1, `width ${g.width}`);
    assert.equal(g.overflow, 'auto');
    assert.equal(g.oneCol, true);
    assert.deepEqual(g.cols, ['visible', 'visible']);
    assert.equal(g.top, 'sticky');
    assert.match(g.topH, /^\d+px$/, '--top-h set through the CSSOM');
    await jump(page, 'Rosewood London');
    const h = await hitNow(page);
    assert.deepEqual(h.lines, [`5. Rosewood London: ${ABOUT('Rosewood London', 4)}`]);
    assert.equal(h.inView, true);
    assert.equal(h.belowTop, true, 'not hidden under the sticky top');
    assert.ok(h.scroll[0] > 0, 'the popup scrolled');
    assertNoJsErrors(page);
  });

  test('Б acceptance 5 + В at 375: one column (list above the text), no sideways scroll; a jump scrolls the sheet to the line below the sticky top, smoothly', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await popupPage(fresh, t, { viewport: PHONE, reduce: false });
    await clickPoint(page, 1);
    await readDialog(page);
    const g = await page.evaluate(() => {
      const d = document.querySelector('dialog.answer-dialog');
      const l = d.querySelector('.answer-col-list').getBoundingClientRect(), x = d.querySelector('.answer-col-text').getBoundingClientRect();
      return { rect: [d.getBoundingClientRect().width, d.getBoundingClientRect().height], vw: innerWidth, vh: innerHeight,
        listAbove: l.bottom <= x.top + 0.5, sideways: d.scrollWidth > d.clientWidth + 1 || document.documentElement.scrollWidth > innerWidth,
        pad: getComputedStyle(d.querySelector('.answer-col-text')).paddingLeft };
    });
    assert.deepEqual(g.rect, [g.vw, g.vh]);
    assert.equal(g.listAbove, true);
    assert.equal(g.sideways, false);
    assert.equal(g.pad, '16px');
    await jump(page, 'The Langham');
    await page.waitFor(() => {
      const line = document.querySelector('dialog .answer-line.is-hit');
      const top = document.querySelector('dialog .dialog-top').getBoundingClientRect().bottom;
      const r = line?.getBoundingClientRect();
      return r && r.top >= top && r.top <= top + 24 && document.activeElement === line;
    }, { message: 'the Langham line just under the sticky top' });
    const h = await hitNow(page);
    assert.deepEqual(h.lines, [`6. The Langham: ${ABOUT('The Langham', 5)}`]);
    assert.equal(h.inView, true);
    assertNoJsErrors(page);
  });

  test('В.1: without a full answer the names are plain text (no buttons) and "The full answer isn\'t available" stands in the right column', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await popupPage(fresh, t, { answer: (id) => ({ ...longAnswer(id), response_text: '' }) });
    await clickPoint(page, 1);
    const d = await readDialog(page);
    assert.equal(d.jumps, 0);
    assert.deepEqual(d.mentions.map((m) => m.title), [...NAMES, 'The Goring']);
    assert.equal(await page.evaluate(() => document.querySelector('dialog .answer-col-text .answer-missing')?.textContent), "The full answer isn't available");
    assertNoJsErrors(page);
  });

  test('Б errors: a 500 fills the columns with "Couldn\'t load this answer" across both, the result stays; Try again repeats this id only', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await popupPage(fresh, t);
    await page.unroute(ANSWER_RE);
    let first = true;
    await page.route(ANSWER_RE, (req) => {
      const id = Number(req.url.match(/(\d+)\.json$/)[1]);
      if (first) { first = false; return { status: 500, body: { error: 'boom' } }; }
      return { status: 200, body: longAnswer(id) };
    });
    await clickPoint(page, 1);
    await page.waitFor(() => document.querySelector('dialog .answer-cols > .error-block'), { message: 'error in the columns' });
    const e = await page.evaluate(() => {
      const d = document.querySelector('dialog.answer-dialog');
      const block = d.querySelector('.answer-cols > .error-block').getBoundingClientRect();
      return { ours: d.querySelector('.dialog-ours').textContent, cols: d.querySelectorAll('.answer-col').length,
        wide: block.width > d.getBoundingClientRect().width / 2, busy: d.querySelector('.answer-cols').getAttribute('aria-busy') };
    });
    assert.deepEqual(e, { ours: 'Your business was named 3rd', cols: 0, wide: true, busy: null });
    await page.clickText('Try again', { within: 'dialog button' });
    const d = await readDialog(page);
    assert.equal(d.mentions.length, NAMES.length + 1);
    assert.deepEqual(answerCalls(page), ['/analytics_data/9902.json', '/analytics_data/9902.json']);
    assertNoJsErrors(page);
  });

  test('Б.6 stale guard: a slow answer from a popup closed meanwhile never draws into the next one', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await popupPage(fresh, t);
    let release;
    const gate = new Promise((r) => { release = r; });
    await page.unroute(ANSWER_RE);
    await page.route(ANSWER_RE, async (req) => {
      const id = Number(req.url.match(/(\d+)\.json$/)[1]);
      if (id === 9901) {
        await gate;
        return { status: 200, body: { ...longAnswer(id), mentions: [{ id: 1, position: 1, context: 'Stale.', recognized: { id: 1, category_id: 1, title: 'Stale Hotel' } }] } };
      }
      return { status: 200, body: longAnswer(id) };
    });
    await clickPoint(page, 0); // A: slow
    await page.waitFor(() => document.querySelector('dialog .loading-line'), { message: 'A loading' });
    await page.press('Escape');
    await dialogGone(page);
    await clickPoint(page, 1); // B: fast
    const b = await readDialog(page);
    release();
    await until(() => answerCalls(page).length === 2);
    await sleep(400);
    const now = await readDialog(page);
    assert.deepEqual(now.mentions.map((m) => m.title), b.mentions.map((m) => m.title), 'B stays as drawn');
    assert.ok(!now.text.includes('Stale Hotel'));
    assert.equal(await page.evaluate(() => document.querySelectorAll('dialog').length), 1);
    assertNoJsErrors(page);
  });

  // Review F2: a phone in landscape is 667–932 wide, so the rule is keyed on the height alone.
  test('Б short screens (375×500, phones in landscape 844×390 and 667×375): only the head sticks, the popup as tall as the screen allows; a jump still lands below the head', { timeout: TEST_TIMEOUT }, async (t) => {
    for (const viewport of [{ width: 375, height: 500, mobile: true }, { width: 844, height: 390, mobile: true }, { width: 667, height: 375, mobile: true }]) {
      const at = `${viewport.width}×${viewport.height}`;
      const { page } = await popupPage(fresh, t, { viewport });
      await clickPoint(page, 1);
      await readDialog(page);
      const s = await page.evaluate(() => {
        const d = document.querySelector('dialog.answer-dialog');
        return {
          top: getComputedStyle(d.querySelector('.dialog-top')).display,
          head: getComputedStyle(d.querySelector('.dialog-head')).position,
          topH: d.style.getPropertyValue('--top-h'),
          tall: Math.round(d.getBoundingClientRect().height) >= innerHeight - 17,
          headH: Math.round(d.querySelector('.dialog-head').getBoundingClientRect().height),
          sideways: d.scrollWidth > d.clientWidth + 1,
        };
      });
      assert.deepEqual([s.top, s.head, s.tall, s.sideways], ['contents', 'sticky', true, false], `${at}: ${JSON.stringify(s)}`);
      assert.notEqual(s.topH, '0px', `${at}: --top-h is the head's height`);
      assert.ok(s.headH <= 60, `${at}: only the head sticks (${s.headH}px)`);
      await jump(page, 'The Beaumont');
      const h = await page.evaluate(() => {
        const d = document.querySelector('dialog.answer-dialog');
        const line = d.querySelector('.answer-line.is-hit').getBoundingClientRect();
        d.scrollTop += 300; // the tabs and the strip scroll away, the head stays
        return { top: line.top, head: d.querySelector('.dialog-head').getBoundingClientRect().bottom, headTop: Math.round(d.querySelector('.dialog-head').getBoundingClientRect().top - d.getBoundingClientRect().top) };
      });
      assert.ok(h.top >= h.head, `${at}: below the sticky head (${h.top} ≥ ${h.head})`);
      assertNoJsErrors(page);
    }
  });

  // Review F6: only the title line is the jump's target; the AI's quote under it stays text that can be selected.
  test('В.1: the quote under a business is plain text — the jump\'s target is the title line only; a press on the quote jumps nowhere', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await popupPage(fresh, t);
    await clickPoint(page, 1);
    await readDialog(page);
    const g = await page.evaluate(() => {
      const li = [...document.querySelectorAll('dialog li.mention')].find((el) => el.querySelector('.mention-jump').firstChild.textContent === 'The Savoy');
      const q = li.querySelector('.mention-context').getBoundingClientRect();
      const tl = li.querySelector('.mention-title').getBoundingClientRect();
      const atQuote = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
      // ТЗ v6 §3: the title line ends with "Map ↗" (its own target, over the button's); the rest of the line is the button.
      const map = li.querySelector('.map-link').getBoundingClientRect();
      const atTitle = document.elementFromPoint(map.left - 4, tl.top + tl.height / 2);
      const atMap = document.elementFromPoint(tl.left + tl.width - 4, tl.top + tl.height / 2);
      return {
        quote: !!atQuote?.closest('.mention-context'),
        title: !!atTitle?.closest('.mention-jump') && !!atMap?.closest('.map-link'),
        x: q.left + 20, y: q.top + q.height / 2,
      };
    });
    assert.deepEqual([g.quote, g.title], [true, true], 'the quote is on top of its own area; the whole title line is the button');
    await page.clickAt(g.x, g.y);
    await sleep(150);
    assert.equal(await page.evaluate(() => document.querySelectorAll('dialog .answer-line.is-hit').length), 0, 'a press on the quote is not a jump');
    // A double click on the quote selects its words.
    for (const type of ['mousePressed', 'mouseReleased']) await page.send('Input.dispatchMouseEvent', { type, x: g.x, y: g.y, button: 'left', clickCount: 2 });
    const sel = await page.evaluate(() => String(getSelection()).trim());
    assert.ok(sel.length > 0, 'a word of the quote is selected');
    assert.equal(await page.evaluate(() => document.querySelectorAll('dialog .answer-line.is-hit').length), 0);
    assertNoJsErrors(page);
  });
});

async function until(fn, timeout = 5000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) { if (await fn()) return; await sleep(50); }
  throw new Error('timed out');
}
