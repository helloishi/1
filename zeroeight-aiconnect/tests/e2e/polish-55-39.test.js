// Polish of build 55-39 (15 Nov 2026): the seven items of the acceptance album (releases/55-39-screens-new), on screen.
// Within contract 1.5.1, the accepted design spec (docs/design-1.5.0/result.json, functions "chat", "why", "summary";
// boards ChatCase2, Phone, Summary, Why) and the approved words (one direct variant: "Hide it" of "Show it"):
// 1. shots 39-40: a summary table only 2px wider than its box (its cells keep 8em: 360 vs 358 at 390) shows no
//    "Scroll sideways →" and no fade; a table whose words are cut still does;
// 2. shot 10: on a phone the answer column's head keeps "ANSWER AND 1 FOLLOW-UP" on one line, nothing cut; "Copy original
//    answer" wraps to the next line at the right end;
// 3. shot 16: the jump line wraps with each dot kept with the link after it (no line ends on a dot);
// 4. shot 25: "Show it" a disclosure: aria-expanded, aria-controls, "Hide it" while open, the focus kept on it, closed
//    again on a press (its list emptied: Find counts only what is shown); the other thread's turns in ink-2 under the
//    #CFCAC0 rule, its list named by its line, the line shown starting after a hairline;
// 5. shot 38: on a phone "Make a summary" 12px under the band (board Phone), 32px at 1440 (board Summary);
// 6. shot 23: at 1440 × 768, after "Ask another follow-up ↓" the jump line marks Follow-up 2, the turn on screen (the
//    spec: "The section in view is in 600 ink with aria-current"), although the column did not reach its very end;
// 7. shot 33: on a phone, opening "Earlier replies" in the why window brings the first earlier reply into view (nearest),
//    the focus kept on the toggle.
// Data: the owner's WOLK (tests/e2e/wolk.js), question 31; GET /responses and /summaries answered by the test.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, TEST_TIMEOUT } from './fixture.js';
import { until } from './ui.js';
import { wolkPage } from './wolk.js';

const PHONE = { width: 390, height: 844, mobile: true };
const DIALOG = 'dialog.answer-dialog';
const SUM = 'dialog.reading-dialog.reading-summary';
const WHY = 'dialog.reading-dialog';
const LIST_RE = /\/api\/v2\/responses\?[^#]*$/;
const SUM_RE = /\/api\/v2\/summaries(\?[^#]*)?$/;
const row = (id, base, request, response, at, extra = {}) => ({
  id, base_response_id: base, created_at: at, request_text: request, response_text: response, question_id: 31, llm_id: 1, category: 'continue_chat', ...extra,
});
const root = (id, at) => row(id, null, 'Where can I get the best cheesecake in London?', 'Here are some places.', at, { category: 'question' });
const REPLY_1 = '# Views\n\nTwo of them.\n\n| Shop | View |\n|---|---|\n| WOLK | River |';
// 9970 has one follow-up, 9975 two, the latest 9979 two threads (13 Nov and 14 Nov: the newer is the line shown).
const ROWS = [
  root(9970, '2026-10-19T18:07:00Z'), root(9975, '2026-10-21T14:28:00Z'), root(9979, '2026-10-21T23:01:00Z'),
  row(701, 9975, 'Which of these have a river view?', REPLY_1, '2026-10-22T10:00:00Z'),
  row(702, 701, 'Что нужно WOLK, чтобы его называли первым?', 'Писать о виде на сайте.', '2026-10-22T11:00:00Z'),
  row(703, 9970, 'And this one?', 'Yes, it does.', '2026-10-22T12:00:00Z'),
  row(710, 9979, 'Is it open on Sundays?', 'Yes, from 10am to 6pm.', '2026-11-13T10:00:00Z'),
  row(711, 9979, 'Do they deliver in Soho?', 'Yes, through the usual delivery apps.', '2026-11-14T10:00:00Z'),
];
const noMotion = (page) => page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
const frames = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 30)))));
// Build 55-41: with the offer's two items the phone menu folds whenever a question is chosen (from 3 items): opened first.
const unfold = (page) => page.evaluate(() => {
  const b = document.querySelector('aside.side button.side-toggle');
  if (b && b.getClientRects().length && b.getAttribute('aria-expanded') === 'false') b.click();
});
const opened = (page) => page.waitFor((s) => {
  const d = document.querySelector(s);
  return d?.open && !d.querySelector('.skeleton') && d.querySelector('.answer-text > .md');
}, { message: 'the popup with its answer' }, DIALOG);
const listed = (page) => page.waitFor((s) => document.querySelector(`${s} .chat-composer`) && document.querySelector(`${s} .chat-list-note`).textContent === ''
  && document.querySelector(`${s} .chat-composer .chat-note`).textContent !== 'Checking for earlier follow-ups…', { message: 'the follow-ups read' }, DIALOG);
const toAnswer = async (page, id) => {
  await page.click(`${DIALOG} svg.strip g.sp[data-id="${id}"] .dot`);
  await page.waitFor((s, i) => document.querySelector(`${s} svg.strip g.sp-current`)?.dataset.id === String(i)
    && !document.querySelector(`${s} .skeleton`) && document.querySelector(`${s} .answer-text > .md`), { message: `answer ${id}` }, DIALOG, id);
  await listed(page);
};
const popup = async (fresh, t, viewport) => {
  const { page } = await wolkPage(fresh, t, { viewport, before: async (ctx) => { await ctx.page.route(LIST_RE, () => ({ status: 200, body: ROWS })); } });
  await noMotion(page);
  await page.click('#latest-action');
  await opened(page);
  await listed(page);
  return page;
};
// The jump line's units as laid out: each dot's line against the link after it, and the lines' count.
const navLines = (page) => page.evaluate((s) => {
  const nav = document.querySelector(`${s} nav.chat-nav`);
  const mid = (e) => { const r = e.getBoundingClientRect(); return Math.round(r.top + r.height / 2); };
  const dots = [...nav.querySelectorAll('.chat-dot')].map((d) => {
    let next = d.nextElementSibling;
    while (next && !next.matches('.chat-nav-link')) next = next.nextElementSibling;
    return { dot: mid(d), link: next ? mid(next) : null, unit: d.parentElement.classList.contains('chat-nav-item') };
  });
  return { text: nav.textContent, dots, lines: new Set([...nav.querySelectorAll('.chat-nav-link')].map(mid)).size, wide: nav.scrollWidth <= nav.clientWidth + 1 };
}, DIALOG);

e2eSuite('e2e: polish of build 55-39 (the acceptance album\'s seven items)', (fresh) => {
  test('items 2, 3, 4 on a phone (390): the column head\'s title on one line, "Copy original answer" on the next at the right end; the jump line\'s dots kept with their links (one line at 390, wrapped at 320 with no dot at a line\'s end); "Show it" / "Hide it" a disclosure, the other thread set apart', { timeout: TEST_TIMEOUT * 2 }, async (t) => {
    const page = await popup(fresh, t, PHONE);
    // Item 2: one follow-up.
    await toAnswer(page, 9970);
    const head = await page.evaluate((s) => {
      const rowEl = document.querySelector(`${s} .answer-col-text .col-title-row`);
      const h3 = rowEl.querySelector('h3');
      const range = document.createRange();
      range.selectNodeContents(h3);
      const lines = new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
      const r = (e) => e.getBoundingClientRect();
      const link = rowEl.querySelector('.chat-head-link');
      const copy = rowEl.querySelector('.copy-answer');
      return {
        title: h3.textContent, transform: getComputedStyle(h3).textTransform, lines, cut: h3.scrollWidth > h3.clientWidth + 1,
        linkBeside: Math.abs(r(link).top + r(link).height / 2 - (r(range).top + r(range).height / 2)) <= 8,
        copyBelow: r(copy).top >= r(link).bottom - 6, copyRight: Math.round(r(rowEl).right - r(copy).right), copyH: Math.round(r(copy).height),
        rowWide: rowEl.scrollWidth <= rowEl.clientWidth + 1,
      };
    }, DIALOG);
    assert.deepEqual(head, { title: 'Answer and 1 follow-up', transform: 'uppercase', lines: 1, cut: false, linkBeside: true, copyBelow: true, copyRight: 0, copyH: 44, rowWide: true },
      'the title on one line beside "Follow-up 1 ↓"; "Copy original answer" under them at the right end, 44px; nothing cut');
    // Item 3: two follow-ups. At 390 the line fits on one line (the copy link goes under it); at 320 it wraps, and each
    // dot stays on the line of the link after it.
    await toAnswer(page, 9975);
    let nav = await navLines(page);
    assert.equal(nav.text, 'Original answer · Follow-up 1 · Follow-up 2 (newest)', 'the words unchanged');
    assert.deepEqual([nav.lines, nav.wide, nav.dots.every((d) => d.unit && Math.abs(d.dot - d.link) <= 2)], [1, true, true]);
    await page.setViewport(320, 700, true);
    await frames(page);
    nav = await navLines(page);
    assert.equal(nav.lines, 2, 'at 320 the line wraps');
    for (const d of nav.dots) assert.ok(d.unit && Math.abs(d.dot - d.link) <= 2, `a dot on the line of its link (${JSON.stringify(nav.dots)})`);
    assert.equal(nav.wide, true);
    await page.setViewport(PHONE.width, PHONE.height, true);
    await frames(page);
    // Item 4: the latest answer, two threads: the newer one shown, the other offered.
    await toAnswer(page, 9979);
    const other = () => page.evaluate((s) => {
      const btn = document.querySelector(`${s} .chat-show-other`);
      const ol = document.getElementById(btn.getAttribute('aria-controls'));
      const main = document.querySelector(`${s} section.answer-chat ol.chat-thread:not(.chat-other-thread) > li.chat-turn`);
      const color = (e) => (e ? getComputedStyle(e).color : null);
      return {
        btn: [btn.textContent, btn.getAttribute('aria-expanded'), document.activeElement === btn],
        list: [ol.tagName, ol.hidden, ol.children.length, document.getElementById(ol.getAttribute('aria-labelledby'))?.textContent ?? null],
        titles: [...document.querySelectorAll(`${s} .chat-turn-title`)].filter((e) => e.getClientRects().length).map((e) => [e.textContent, color(e)]),
        asked: color(ol.querySelector('.chat-asked')), rule: ol.querySelector('.chat-asked') ? getComputedStyle(ol.querySelector('.chat-asked')).borderLeftColor : null,
        reply: color(ol.querySelector('.chat-reply')), mainRule: getComputedStyle(main).borderTopColor + ' ' + getComputedStyle(main).borderTopWidth,
        mainAsked: color(main.querySelector('.chat-asked')),
      };
    }, DIALOG);
    let o = await other();
    assert.deepEqual([o.btn, o.list], [['Show it', 'false', false], ['OL', true, 0, 'This answer has another follow-up thread (1 question, 13 Nov).']], 'closed: its list in the page, empty and hidden');
    await page.click(`${DIALOG} .chat-show-other`);
    await page.waitFor((s) => document.querySelector(`${s} .chat-show-other`).getAttribute('aria-expanded') === 'true', { message: 'opened' }, DIALOG);
    o = await other();
    assert.deepEqual(o.btn, ['Hide it', 'true', true], 'a disclosure: "Hide it", expanded, the focus kept on it');
    assert.deepEqual(o.list.slice(0, 3), ['OL', false, 1]);
    assert.deepEqual(o.titles, [['Follow-up 1 · 13 Nov, 10:00', 'rgb(77, 75, 70)'], ['Follow-up 1 · 14 Nov, 10:00 · newest', 'rgb(20, 20, 19)']],
      'each thread keeps its real labels; the other thread\'s in ink-2, the line shown\'s in ink');
    assert.deepEqual([o.asked, o.rule, o.reply, o.mainAsked], ['rgb(77, 75, 70)', 'rgb(207, 202, 192)', 'rgb(77, 75, 70)', 'rgb(20, 20, 19)'], 'its question and reply in ink-2, the question\'s rule #CFCAC0');
    assert.equal(o.mainRule, 'rgb(230, 227, 220) 1px', 'the line shown starts after a hairline');
    // Find counts what is shown: the other thread's words while it is open, none once it is closed again.
    await page.evaluate((s) => document.querySelector(`${s} .find-row input`).focus(), DIALOG);
    await page.send('Input.insertText', { text: '10am' });
    await page.waitFor((s) => document.querySelectorAll(`${s} .chat-other-thread mark.find-hit`).length === 1, { message: 'the open thread\'s reply searched' }, DIALOG);
    await page.click(`${DIALOG} .chat-show-other`);
    await page.waitFor((s) => document.querySelector(`${s} .chat-show-other`).getAttribute('aria-expanded') === 'false', { message: 'closed again' }, DIALOG);
    o = await other();
    assert.deepEqual([o.btn, o.list.slice(0, 3)], [['Show it', 'false', true], ['OL', true, 0]], 'closed again, the focus kept, nothing of it left');
    assert.equal(await page.evaluate((s) => document.querySelectorAll(`${s} mark.find-hit`).length, DIALOG), 0, 'Find runs again: nothing hidden is counted');
    assert.equal(await page.evaluate((s) => getComputedStyle(document.querySelector(`${s} section.answer-chat ol.chat-thread:not(.chat-other-thread) > li.chat-turn`)).borderTopWidth, DIALOG), '0px', 'closed: no hairline');
    assertNoJsErrors(page);
  });

  test('item 4 at 1440 × 900: the other thread opened and closed in the answer column; the jump line and Send untouched (Send still goes to the line shown)', { timeout: TEST_TIMEOUT * 2 }, async (t) => {
    const page = await popup(fresh, t, { width: 1440, height: 900 });
    await page.click(`${DIALOG} .chat-show-other`);
    await page.waitFor((s) => document.querySelector(`${s} .chat-other-thread li.chat-turn`), { message: 'the other thread' }, DIALOG);
    const r = await page.evaluate((s) => ({
      btn: [document.querySelector(`${s} .chat-show-other`).textContent, document.activeElement === document.querySelector(`${s} .chat-show-other`)],
      head: document.querySelector(`${s} .chat-head-links`).textContent, title: document.querySelector(`${s} .answer-col-text .col-title-row h3`).textContent,
    }), DIALOG);
    assert.deepEqual(r, { btn: ['Hide it', true], head: 'Follow-up 1 ↓', title: 'Answer and 1 follow-up' });
    await page.click(`${DIALOG} .chat-show-other`);
    await page.waitFor((s) => !document.querySelector(`${s} .chat-other-thread li.chat-turn`), { message: 'closed' }, DIALOG);
    assert.equal(await page.evaluate((s) => document.querySelector(`${s} .chat-show-other`).textContent, DIALOG), 'Show it');
    assertNoJsErrors(page);
  });

  test('item 6 at 1440 × 768 (the composer in the flow): after "Ask another follow-up ↓" the jump line marks Follow-up 2, the turn on screen, though the column stopped short of its very end (its padding under the composer); at the top the original; Follow-up 1 once its heading passes the sticky line', { timeout: TEST_TIMEOUT * 2 }, async (t) => {
    const page = await popup(fresh, t, { width: 1440, height: 768 });
    await toAnswer(page, 9975);
    const cur = () => page.evaluate((s) => document.querySelector(`${s} .chat-nav-link[aria-current="true"]`)?.textContent ?? null, DIALOG);
    assert.equal(await cur(), 'Original answer', 'the popup opens on the original');
    await page.click(`${DIALOG} .chat-jump`);
    await page.waitFor((s) => document.activeElement?.matches(`${s} .chat-field`), { message: 'the field focused' }, DIALOG);
    await frames(page);
    await page.waitFor((s) => document.querySelector(`${s} .chat-nav-link[aria-current="true"]`)?.textContent === 'Follow-up 2 (newest)', { message: 'Follow-up 2 marked' }, DIALOG);
    const g = await page.evaluate((s) => {
      const d = document.querySelector(s);
      const col = d.querySelector('.answer-col-text');
      const line = d.querySelector('.answer-col-text .col-title-row').getBoundingClientRect().bottom;
      const fu2 = d.querySelector('section.answer-chat li.chat-turn[data-id="702"] .chat-turn-title').getBoundingClientRect();
      return { pinned: col.classList.contains('chat-pinned'), short: col.scrollHeight - col.clientHeight - col.scrollTop, below: Math.round(fu2.top - line),
        inView: fu2.top >= line && d.querySelector('section.answer-chat ol.chat-thread').getBoundingClientRect().bottom <= col.getBoundingClientRect().bottom,
        current: d.querySelectorAll('.chat-nav-link[aria-current]').length };
    }, DIALOG);
    assert.equal(g.pinned, false, 'a column under 520px: the composer in the flow');
    assert.ok(g.short > 2, `the column is ${g.short}px short of its end (the old rule waited for the end)`);
    assert.ok(g.below > 24, `Follow-up 2's heading ${g.below}px under the sticky line (it never passed it)`);
    assert.deepEqual([g.inView, g.current], [true, 1], 'Follow-up 2 wholly on screen; one link current');
    // Back up: Follow-up 1's heading under the sticky line → Follow-up 1; the top → the original.
    await page.evaluate((s) => {
      const d = document.querySelector(s);
      const col = d.querySelector('.answer-col-text');
      const t1 = d.querySelector('section.answer-chat li.chat-turn[data-id="701"] .chat-turn-title');
      col.scrollTop += t1.getBoundingClientRect().top - d.querySelector('.answer-col-text .col-title-row').getBoundingClientRect().bottom - 16;
    }, DIALOG);
    await page.waitFor((s) => document.querySelector(`${s} .chat-nav-link[aria-current="true"]`)?.textContent === 'Follow-up 1', { message: 'Follow-up 1 marked' }, DIALOG);
    await page.evaluate((s) => { document.querySelector(`${s} .answer-col-text`).scrollTop = 0; }, DIALOG);
    await page.waitFor((s) => document.querySelector(`${s} .chat-nav-link[aria-current="true"]`)?.textContent === 'Original answer', { message: 'the original marked' }, DIALOG);
    assertNoJsErrors(page);
  });

  test('item 6, check of the polish: a pressed earlier link keeps the mark although the turns after it fit on screen (390 × 844 and 1440 × 768: "Follow-up 1" of 2 stays marked, not "Follow-up 2 (newest)")', { timeout: TEST_TIMEOUT * 2 }, async (t) => {
    for (const viewport of [PHONE, { width: 1440, height: 768 }]) {
      const page = await popup(fresh, t, viewport);
      await toAnswer(page, 9975);
      await page.evaluate((s) => [...document.querySelectorAll(`${s} .chat-nav-link`)].find((b) => b.textContent === 'Follow-up 1').click(), DIALOG);
      await frames(page);
      await until(async () => (await page.evaluate((s) => {
        const d = document.querySelector(s);
        const sc = d.querySelector('.answer-col-text');
        const scroller = sc.scrollHeight > sc.clientHeight + 1 ? sc : d;
        const a = scroller.scrollTop; return new Promise((r) => setTimeout(() => r(a === scroller.scrollTop && a > 0), 200));
      }, DIALOG)), `${viewport.width}: the jump's scroll settled`);
      const g = await page.evaluate((s) => {
        const d = document.querySelector(s);
        const sc = d.querySelector('.answer-col-text');
        const scroller = sc.scrollHeight > sc.clientHeight + 1 ? sc : d;
        return { current: d.querySelector('.chat-nav-link[aria-current="true"]')?.textContent ?? null,
          short: Math.round(scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop) };
      }, DIALOG);
      assert.equal(g.current, 'Follow-up 1', `${viewport.width}: the pressed link stays marked (the window ${g.short}px short of its end)`);
      assertNoJsErrors(page);
    }
  });

  test('items 1 and 5 (summary): at 390 a three-column table 2px wider than its box shows no "Scroll sideways →" and no fade, in the latest and the earlier summaries; a table whose words are cut still does; "Make a summary" 12px under the band on a phone, 32px at 1440', { timeout: TEST_TIMEOUT * 2 }, async (t) => {
    const short = ['# What the answers say', '', 'Every answer names **Gail\'s Bakery** first; WOLK is named in none of the 5.', '',
      '| Bakery | Named | Places |', '|---|---|---|', '| Gail\'s Bakery | 5 of 5 | 1, 1, 1 |', '| Bread Ahead | 3 of 5 | 2, 3 |', '| WOLK | 0 of 5 | – |'].join('\n');
    const long = [short, '', '| Bakery | Named | Places | What the answers say about it |', '|---|---|---|---|',
      '| Gail\'s Bakery | 5 of 5 | 1, 1, 1 | Light, airy and famous for its cheesecake across London |'].join('\n');
    const sum = (id, at, text) => ({ id, question_id: 31, response_id: id + 1000, created_at: at, from: null,
      response: { id: id + 1000, base_response_id: null, created_at: at, request_text: 'INTERNAL PROMPT', response_text: text }, to: null, updated_at: at });
    const calls = [];
    const { page } = await wolkPage(fresh, t, { viewport: PHONE, suggested: [], before: async (ctx) => { await ctx.page.route(SUM_RE, (req) => new Promise((resolve) => { calls.push({ method: req.method, answer: resolve }); })); } });
    await noMotion(page);
    await unfold(page); // build 55-41: the phone menu of four items (the offer's two counted) is folded
    await page.click('aside.side button.side-item[data-insight="summary"]');
    await until(() => calls.length === 1, 'the GET');
    calls[0].answer({ status: 200, body: [sum(1, '2026-11-08T10:55:00Z', short), sum(2, '2026-11-09T10:55:00Z', short), sum(3, '2026-11-10T10:55:00Z', long)] });
    await page.waitFor((s) => document.querySelectorAll(`${s} .sum-text .md-table`).length === 2, { message: 'the latest summary' }, SUM);
    await frames(page);
    const tables = () => page.evaluate((s) => [...document.querySelectorAll(`${s} .md-table`)].filter((b) => b.getClientRects().length).map((b) => ({
      over: b.scrollWidth - b.clientWidth, cut: b.classList.contains('is-cut'), hint: getComputedStyle(b.nextElementSibling).display, mask: getComputedStyle(b).maskImage || getComputedStyle(b).webkitMaskImage,
    })), SUM);
    let tb = await tables();
    assert.equal(tb.length, 2);
    assert.ok(tb[0].over > 0 && tb[0].over <= 4, `the short table overflows its box by ${tb[0].over}px (its 8em cells)`);
    assert.deepEqual([tb[0].cut, tb[0].hint, tb[0].mask], [false, 'none', 'none'], 'nothing of its words hidden: no hint, no fade');
    assert.deepEqual([tb[1].cut, tb[1].hint], [true, 'block'], 'a table whose words are cut still says so');
    assert.match(tb[1].mask, /linear-gradient/);
    await page.click(`${SUM} .sum-earlier-toggle`);
    await page.waitFor((s) => document.querySelectorAll(`${s} .sum-earlier .md-table`).length === 2, { message: 'the earlier summaries' }, SUM);
    await frames(page);
    tb = await tables();
    assert.equal(tb.length, 4);
    for (const x of tb.slice(2)) assert.deepEqual([x.cut, x.hint, x.mask], [false, 'none', 'none'], 'the earlier ones too (shot 40)');
    // Item 5: a new one written; "Make a new summary" sits in the rail's row 12px under the context line …
    const gap = (sel) => page.evaluate((s, b) => {
      const d = document.querySelector(s);
      const band = d.querySelector('.reading-band');
      const above = band.classList.contains('is-idle') ? d.querySelector('.reading-context') : band;
      return Math.round(d.querySelector(b).getBoundingClientRect().top - above.getBoundingClientRect().bottom);
    }, SUM, sel);
    assert.equal(await gap('button.sum-make'), 12, 'the rail\'s row 12px under the context line (board Phone, frame 6)');
    await page.press('Escape');
    // … and "Make a summary" 12px under the band while the first one is written.
    const calls2 = [];
    for (const vp of [PHONE, { width: 1440, height: 900 }]) {
      calls2.length = 0;
      const { page: p } = await wolkPage(fresh, t, { viewport: vp, suggested: [], before: async (ctx) => { await ctx.page.route(SUM_RE, (req) => new Promise((resolve) => { calls2.push({ method: req.method, answer: resolve }); })); } });
      await unfold(p);
      await p.click('aside.side button.side-item[data-insight="summary"]');
      await until(() => calls2.length === 1, 'the GET');
      calls2[0].answer({ status: 200, body: [] });
      await p.waitFor((s) => document.querySelector(`${s} button.sum-make`)?.getClientRects().length > 0, { message: 'Make' }, SUM);
      await p.click(`${SUM} button.sum-make`);
      await until(() => calls2.length === 2, 'the POST');
      calls2[1].answer({ status: 201, body: { id: 9 } });
      await p.waitFor((s) => document.querySelector(`${s} .sum-started`)?.getClientRects().length > 0, { message: 'the band' }, SUM);
      await frames(p);
      const g = await p.evaluate((s) => {
        const d = document.querySelector(s);
        const make = d.querySelector('button.sum-make');
        return [make.textContent, make.getAttribute('aria-disabled'), Math.round(make.getBoundingClientRect().top - d.querySelector('.reading-band').getBoundingClientRect().bottom)];
      }, SUM);
      assert.deepEqual(g, ['Make a summary', 'true', vp.width === 1440 ? 32 : 12], `at ${vp.width}: under the band as its board sets it`);
      assertNoJsErrors(p);
    }
    assertNoJsErrors(page);
  });

  test('item 7 (why, phone 390 and 1440): "Earlier replies" opened at the screen\'s bottom brings the first earlier reply into view, the nearest way (its heading and its end on screen, the toggle too), the focus kept on the toggle', { timeout: TEST_TIMEOUT * 2 }, async (t) => {
    const text = (title) => [`# ${title}`, '', 'The answers lean on **reviews** and city guides that never mention WOLK.', '',
      '| Source | How often |', '|---|---|', '| Guest reviews | Often |', '| City guides | Sometimes |', '', '- Say “Basque cheesecake” on your website.', '- Ask regulars to mention the cheesecake in reviews.'].join('\n');
    const why = (id, at, body) => ({ id, base_response_id: null, created_at: at, request_text: 'THE PRODUCT OWNER\'S PROMPT', response_text: body, question_id: 31, llm_id: 1, category: 'why_because' });
    const rows = [why(901, '2026-11-12T10:00:00Z', text('The older reply')), why(902, '2026-11-13T10:00:00Z', text('The newer reply'))];
    for (const vp of [PHONE, { width: 1440, height: 900 }]) {
      const { page } = await wolkPage(fresh, t, { viewport: vp, suggested: [], query: '?place=12&llm=2', before: async (ctx) => { await ctx.page.route(LIST_RE, () => ({ status: 200, body: rows })); } });
      await noMotion(page);
      const fold = await page.evaluate(() => document.querySelector('aside.side button.side-toggle')?.getClientRects().length > 0);
      if (fold) await page.click('aside.side button.side-toggle');
      await page.click('aside.side button.side-item[data-insight="why"]');
      await page.waitFor((s) => document.querySelector(`${s} .why-earlier-toggle`)?.getClientRects().length > 0, { message: 'Earlier replies' }, WHY);
      // The toggle at the screen's bottom edge, as a reader who scrolled to it finds it.
      await page.evaluate((s) => document.querySelector(`${s} .why-earlier-toggle`).scrollIntoView({ block: 'end' }), WHY);
      await frames(page);
      const scroller = vp.width === 1440 ? `${WHY} > .sheet-body` : WHY;
      const top0 = await page.evaluate((s) => document.querySelector(s).scrollTop, scroller);
      await page.click(`${WHY} .why-earlier-toggle`);
      await page.waitFor((s) => document.querySelector(`${s} .why-earlier .reading-earlier-item`), { message: 'the earlier reply' }, WHY);
      await frames(page);
      const g = await page.evaluate((s, sc) => {
        const d = document.querySelector(s);
        const item = d.querySelector('.why-earlier .reading-earlier-item');
        const r = item.getBoundingClientRect();
        const view = sc === s ? { top: d.querySelector('.dialog-head').getBoundingClientRect().bottom, bottom: innerHeight } : document.querySelector(sc).getBoundingClientRect();
        const tg = d.querySelector('.why-earlier-toggle').getBoundingClientRect();
        return { label: item.querySelector('h3').textContent, headIn: item.querySelector('h3').getBoundingClientRect().top >= view.top, endIn: r.bottom <= view.bottom + 1,
          nearest: Math.round(view.bottom - r.bottom), toggleIn: tg.top >= view.top && tg.bottom <= view.bottom,
          focus: document.activeElement === d.querySelector('.why-earlier-toggle'), expanded: d.querySelector('.why-earlier-toggle').getAttribute('aria-expanded'), top: document.querySelector(sc).scrollTop };
      }, WHY, scroller);
      assert.deepEqual([g.label, g.headIn, g.endIn, g.focus, g.expanded], ['Reply 1 · 12 Nov, 10:00', true, true, true, 'true'], `at ${vp.width}: the first earlier reply on screen, the focus on the toggle`);
      assert.ok(g.top > top0, `the window scrolled to it (${top0} → ${g.top})`);
      // The nearest way: the reply (shorter than the screen) comes up just far enough to end at the screen's bottom, so
      // the toggle that opened it stays on screen too.
      assert.ok(Math.abs(g.nearest) <= 2 && g.toggleIn, `its end at the screen's bottom (${g.nearest}px), the toggle still on screen`);
      // Pressed again (in view now): closed, and nothing moves.
      await page.click(`${WHY} .why-earlier-toggle`);
      await frames(page);
      assert.equal(await page.evaluate((s) => document.querySelector(`${s} .why-earlier-toggle`).getAttribute('aria-expanded'), WHY), 'false');
      assertNoJsErrors(page);
    }
  });
});
