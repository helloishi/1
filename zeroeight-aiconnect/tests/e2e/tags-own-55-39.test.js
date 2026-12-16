// Build 55-39 P4: the tag filter and own questions as the design spec accepted on 13 Nov 2026 draws them
// (docs/design-1.5.0/result.json, functions "tags" (option A) and "own"; boards Main, Tags and OwnQuestions; owner's
// questions 13 and 15). What e2e/question-tags.test.js and e2e/questions-own.test.js (the built filter and the
// read-only rows, read through the new line) do not pin:
// - tags: the visible label "Filter questions by tag" (13/18 ink-3) on its own line over the chips; "All · n" first,
//   pressed while no tag is; each tag with the number of the offer's questions that carry it (ink-3, tabular figures);
//   while a tag is pressed a polite status line "Showing k of n questions" (12/16 ink-2) under the chips, gone with
//   All; a tag pressed again, or All, shows everything (the focus on the pressed control); on a phone only, " · Show
//   all" (44px) after the status, which goes back to All with the focus on All; more than 8 tags: the first 7 and
//   "More tags (5)" / "Show fewer" (aria-expanded), a pressed tag past the seventh kept in sight; another offer starts
//   folded again; nothing sent (GET /tags never);
// - own: one sentence after the intro only while a read-only row is listed; "Add a question" always active (also with
//   no row of one's own); the backend's 422 "you is not question owner" (backend 90, the mock's {"error"}) in the page's
//   words, never the raw ones: GET /questions read again — the row now own: false turns read-only, its form or
//   confirmation closes with nothing sent again, the status line says so, the focus goes to the nearest row with Edit,
//   else the Add field; still own: true, the words under its field with no Try again.
// Seed: company 2 → "The Ned" (12): offering 1 "Dog-friendly" (questions 1, 2 active; 3 paused). QUESTION_TAGS=1: 1
// "short" (tag 2), 2 "long" (tag 1); QUESTION_TAGS=many: 1 carries the 12 catalog tags, 2 tags 1, 3 and 11. NOT_OWN=auto:
// the auto-created questions own: false.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, TEST_TIMEOUT } from './fixture.js';
import { waitChart, signIn } from './ui.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const INK_2 = 'rgb(77, 75, 70)';
const INK_3 = 'rgb(114, 112, 107)';
const PHONE = { width: 375, height: 812, mobile: true };
const QUESTIONS = /\/api\/v2\/questions$/;
const NOT_OWNER = "This question was added by someone else, so it can't be changed.";
const OTHERS = 'Questions marked “Can\'t be changed here” were added by someone else. Their answers still show on the chart.';

// Signed in as company 2 on the analytics page; `route(page, mock, token)` is set before the page loads.
async function ned(fresh, t, { env = {}, query = '?place=12&offering=1&question=1&llm=1', viewport, route = null } = {}) {
  const ctx = await fresh(t, { env, viewport });
  const token = await signIn(ctx, 2);
  if (route) await route(ctx.page, ctx.mock, token);
  await ctx.page.goto(`${ctx.mock.base}/admin/analytics${query}`);
  await waitChart(ctx.page);
  ctx.page.requests.length = 0;
  return { ...ctx, token };
}

// Step 2's filter as drawn: the label (words, look, own line), the chips shown (name, count, pressed; the count's look),
// "More tags" (words, aria-expanded), the status line (words, role, shown), " · Show all" (shown, height), the questions
// listed, the focus.
const readFilter = (page) => page.evaluate(() => {
  const col = document.querySelector('#questions-title').closest('section');
  const box = col.querySelector('.q-filter');
  if (!box) return null;
  const shown = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).display !== 'none';
  const label = box.querySelector('.q-tags-label');
  const ls = getComputedStyle(label);
  const chips = [...box.querySelectorAll('.q-tag')].filter(shown);
  const status = box.querySelector('.q-tags-status');
  const all = box.querySelector('.q-tags-showall');
  const more = box.querySelector('.q-tags-more');
  const n = chips.find((b) => b.getAttribute('aria-pressed') === 'false').querySelector('.q-tag-n'); // a released chip's count
  const ns = getComputedStyle(n);
  return {
    label: [label.textContent, ls.color, ls.fontSize, ls.lineHeight, label.getBoundingClientRect().bottom <= chips[0].getBoundingClientRect().top],
    chips: chips.map((b) => [b.querySelector('.q-tag-name').textContent, b.querySelector('.q-tag-n').lastChild.textContent, b.getAttribute('aria-pressed')]),
    // What is seen: the name, the dot CSS draws before the count (its alt text empty), the count (the ", " for screen
    // readers left out).
    seen: chips.map((b) => `${b.querySelector('.q-tag-name').textContent}${getComputedStyle(b.querySelector('.q-tag-n'), '::before').content.startsWith('"\u00a0·\u00a0"') ? ' · ' : '?'}${b.querySelector('.q-tag-n').lastChild.textContent}`),
    count: [ns.color, ns.fontVariantNumeric, /·/.test(getComputedStyle(n, '::before').content)],
    heights: [...new Set(chips.map((b) => Math.round(b.getBoundingClientRect().height)))],
    more: more ? [more.textContent, more.getAttribute('aria-expanded')] : null,
    status: [status.textContent, status.getAttribute('role'), shown(status) && status.getBoundingClientRect().height > 0],
    statusLook: [getComputedStyle(status).color, getComputedStyle(status).fontSize, getComputedStyle(status).lineHeight],
    showAll: shown(all) ? Math.round(all.getBoundingClientRect().height) : null,
    listed: [...col.querySelectorAll('button.switch')].map((b) => Number(b.dataset.focus.replace('question-', ''))),
    focus: document.activeElement?.dataset?.focus ?? null,
  };
});
const tag = (key) => `.q-tags [data-focus="tag-${key}"]`;
const apiCount = (page) => page.requests.filter((r) => r.url.includes('/api/')).length;

// The questions editor (as e2e/questions-own.test.js reads it).
const openEditor = async (page) => {
  await page.click('.edit-questions');
  await page.waitFor(() => document.querySelector('dialog.questions-dialog')?.open, { message: 'editor open' });
};
const rows = (page) => page.evaluate(() => [...document.querySelectorAll('dialog.questions-dialog li.qe-row')].map((li) => [
  Number(li.dataset.q), li.classList.contains('is-readonly'), li.querySelector('.qe-readonly-note')?.textContent ?? null,
  li.querySelectorAll('button').length]));
const others = (page) => page.evaluate(() => {
  const o = document.querySelector('dialog.questions-dialog .qe-others');
  return o && !o.hidden && o.getClientRects().length > 0 ? [o.previousElementSibling.classList.contains('qe-intro'), o.textContent] : null;
});
const addActive = (page) => page.evaluate(() => {
  const i = document.querySelector('#qe-add-input');
  const b = document.querySelector('dialog.questions-dialog .qe-add-button');
  return [!i.disabled && !i.readOnly, !b.disabled && b.getAttribute('aria-disabled') !== 'true'];
});
const focusOf = (page) => page.evaluate(() => {
  const ae = document.activeElement;
  if (ae?.id === 'qe-add-input') return 'add-input';
  const li = ae?.closest?.('li.qe-row');
  return li ? `${[...ae.classList].find((c) => c.startsWith('qe-')) || ae.tagName}@${li.dataset.q}` : ae?.tagName ?? null;
});
const status = (page, words) => page.waitFor((w) => document.querySelector('dialog.questions-dialog .qe-status')?.textContent === w, { message: `status "${words}"` }, words);
const qCalls = (page) => page.requests.filter((r) => /\/api\/v2\/questions/.test(r.url)).map((r) => `${r.method} ${new URL(r.url).pathname.replace('/api/v2', '')}`);

e2eSuite('e2e: the tag filter and own questions as the design spec draws them (build 55-39 P4)', (fresh) => {
  test('owner\'s question 13 at 1280: the label on its own line (13/18 ink-3), "All · 3" pressed, "short · 1", "long · 1" (counts ink-3, tabular; the dot drawn by CSS), 32px; a tag pressed: All released, "Showing 1 of 3 questions" (a polite status line, 12/16 ink-2), the focus kept; All: everything again, the line gone; pressed again: the same; " · Show all" never on a desktop; nothing sent', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(fresh, t, { env: { QUESTION_TAGS: '1' } });
    let f = await readFilter(page);
    assert.deepEqual(f.label, ['Filter questions by tag', INK_3, '13px', '18px', true]);
    assert.deepEqual(f.chips, [['All', '3', 'true'], ['short', '1', 'false'], ['long', '1', 'false']]);
    assert.deepEqual(f.seen, ['All · 3', 'short · 1', 'long · 1'], 'as the boards draw them');
    assert.deepEqual(f.count, [INK_3, 'tabular-nums', true]);
    assert.deepEqual(f.heights, [32]);
    assert.deepEqual([f.status, f.showAll, f.more, f.listed], [['', 'status', false], null, null, [1, 2, 3]]);
    await page.click(tag(1));
    f = await readFilter(page);
    assert.deepEqual([f.chips.map((c) => c[2]), f.status, f.listed, f.focus], [['false', 'false', 'true'], ['Showing 1 of 3 questions', 'status', true], [2], 'tag-1']);
    assert.deepEqual(f.statusLook, [INK_2, '12px', '16px']);
    assert.equal(f.showAll, null, 'no " · Show all" on a desktop');
    await page.click(tag('all'));
    f = await readFilter(page);
    assert.deepEqual([f.chips.map((c) => c[2]), f.status, f.listed, f.focus], [['true', 'false', 'false'], ['', 'status', false], [1, 2, 3], 'tag-all']);
    // All pressed while pressed: stays.
    await page.click(tag('all'));
    assert.deepEqual((await readFilter(page)).chips.map((c) => c[2]), ['true', 'false', 'false']);
    // The pressed tag pressed again: back to All.
    await page.click(tag(2));
    assert.deepEqual((await readFilter(page)).status[0], 'Showing 1 of 3 questions');
    await page.click(tag(2));
    f = await readFilter(page);
    assert.deepEqual([f.chips.map((c) => c[2]), f.status[0], f.listed, f.focus], [['true', 'false', 'false'], '', [1, 2, 3], 'tag-2']);
    await sleep(150);
    assert.equal(apiCount(page), 0, 'nothing sent');
    assertNoJsErrors(page);
  });

  test('on a phone: 44px chips; a tag pressed, "Showing 1 of 3 questions · Show all" (Show all 44px; one size, 13/18, fix round C of 55-39); Show all goes back to All with the focus on All', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(fresh, t, { env: { QUESTION_TAGS: '1' }, viewport: PHONE });
    let f = await readFilter(page);
    assert.ok(f.heights.every((h) => h >= 44), `44px chips (${f.heights})`);
    assert.equal(f.showAll, null);
    await page.click(tag(1));
    f = await readFilter(page);
    assert.equal(await page.evaluate(() => document.querySelector('.q-tags-state').innerText.replace(/\s+/g, ' ').trim()), 'Showing 1 of 3 questions · Show all');
    assert.ok(f.showAll >= 44, `Show all ${f.showAll}px`);
    // Fix round C of 55-39: on a phone the status line steps up to 13/18, one size with " · Show all" (was 12/16 and 13/18).
    assert.deepEqual(await page.evaluate(() => ['.q-tags-status', '.q-tags-dot', '.q-tags-showall'].map((s) => { const c = getComputedStyle(document.querySelector(s)); return `${c.fontSize}/${c.lineHeight}`; })),
      ['13px/18px', '13px/18px', '13px/18px'], 'one size');
    await page.click('.q-tags-showall');
    f = await readFilter(page);
    assert.deepEqual([f.chips.map((c) => c[2]), f.status[0], f.listed, f.focus, f.showAll], [['true', 'false', 'false'], '', [1, 2, 3], 'tag-all', null]);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'no sideways scroll');
    assertNoJsErrors(page);
  });

  test('more than 8 tags (QUESTION_TAGS=many): "All · 3", the first 7 and "More tags (5)"; pressed, all 12 and "Show fewer" (aria-expanded); a tag past the seventh pressed stays in sight when folded ("More tags (4)"); counts per tag; another offer starts folded again', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page, mock, token } = await ned(fresh, t, { env: { QUESTION_TAGS: 'many' } });
    const tags = (await mock.questionsFor(token, 1))[0].tags.map((x) => x.id);
    assert.equal(tags.length, 12);
    let f = await readFilter(page);
    assert.deepEqual([f.chips.length, f.chips[0], f.more], [8, ['All', '3', 'true'], ['More tags (5)', 'false']]);
    assert.deepEqual(f.chips.slice(1).map((c) => c[1]), tags.slice(0, 7).map((id) => String([1, 3, 11].includes(id) ? 2 : 1)), 'tags 1, 3 and 11 on two questions');
    await page.click('.q-tags-more');
    f = await readFilter(page);
    assert.deepEqual([f.chips.length, f.more, f.focus], [13, ['Show fewer', 'true'], null]);
    assert.equal(await page.evaluate(() => document.activeElement.classList.contains('q-tags-more')), true, 'the focus stays on it');
    await page.click(tag(11));
    f = await readFilter(page);
    assert.deepEqual([f.status[0], f.listed], ['Showing 2 of 3 questions', [1, 2]]);
    await page.click('.q-tags-more');
    f = await readFilter(page);
    assert.deepEqual([f.chips.length, f.chips.at(-1)[2], f.more], [9, 'true', ['More tags (4)', 'false']], 'the pressed tag kept in sight');
    // Unfolded, then another offer and back: folded again, the filter dropped.
    await page.click('.q-tags-more');
    await page.click('[data-focus="offering-2"]');
    await waitChart(page, { offering: 2 });
    await page.click('[data-focus="offering-1"]');
    await waitChart(page, { offering: 1 });
    f = await readFilter(page);
    assert.deepEqual([f.chips.length, f.chips[0][2], f.more, f.status[0]], [8, 'true', ['More tags (5)', 'false'], '']);
    assertNoJsErrors(page);
  });

  test('own: every question one\'s own — no sentence after the intro; none one\'s own (NOT_OWN=auto) — the sentence right after the intro, every row read-only, "Add a question" still active', { timeout: TEST_TIMEOUT }, async (t) => {
    const a = await ned(fresh, t);
    await openEditor(a.page);
    assert.deepEqual([await others(a.page), (await rows(a.page)).map((r) => r[1])], [null, [false, false, false]]);
    assert.deepEqual(await addActive(a.page), [true, true]);
    const b = await ned(fresh, t, { env: { NOT_OWN: 'auto' } });
    await openEditor(b.page);
    assert.deepEqual(await others(b.page), [true, OTHERS]);
    assert.deepEqual(await rows(b.page), [[1, true, "Can't be changed here", 0], [2, true, "Can't be changed here", 0], [3, true, "Can't be changed here", 0]]);
    assert.deepEqual(await addActive(b.page), [true, true], 'Add is always active');
    assert.equal(await b.page.evaluate(() => document.getElementById('questions-dialog-title').textContent), 'Edit questions', 'the title stays');
    assertNoJsErrors(a.page);
    assertNoJsErrors(b.page);
  });

  test('own, the backend\'s 422 "you is not question owner" (backend 90): GET /questions read again; the row now own: false turns read-only, its form or confirmation closed, nothing sent again, "This question was added by someone else, so it can\'t be changed." on the status line, the sentence after the intro, the focus to the nearest row with Edit, else the Add field; the raw words never shown', { timeout: TEST_TIMEOUT }, async (t) => {
    // The mock (NOT_OWN=auto) holds 1-3 own: false and refuses their writes with 422 {"error": "you is not question
    // owner"}; GET /questions is routed to say own: true for the ids in `mine` until a write to one is sent.
    const mine = new Set([1, 2, 3]);
    const { page } = await ned(fresh, t, {
      env: { NOT_OWN: 'auto' },
      route: async (p, mock, token) => {
        await p.route(QUESTIONS, async (req) => {
          if (req.method !== 'GET') return null;
          const r = await mock.api('GET', '/questions', { token });
          return { status: r.status, body: r.data.map((q) => (mine.has(q.id) ? { ...q, own: true } : q)) };
        });
        await p.route(/\/api\/v2\/questions\/\d+$/, (req) => { mine.delete(Number(new URL(req.url).pathname.split('/').pop())); return null; });
      },
    });
    await openEditor(page);
    assert.deepEqual([(await rows(page)).map((r) => r[1]), await others(page)], [[false, false, false], null]);
    // Save on 2: refused; the list read again says own: false.
    await page.click('li.qe-row[data-q="2"] .qe-edit');
    await page.evaluate(() => { const i = document.querySelector('.qe-edit input'); i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); });
    await page.type('.qe-edit input', 'Is there a dog menu?');
    await page.press('Enter');
    await status(page, NOT_OWNER);
    assert.deepEqual((await rows(page)).map((r) => [r[0], r[1]]), [[1, false], [2, true], [3, false]]);
    assert.equal(await page.evaluate(() => document.querySelectorAll('dialog.questions-dialog form.qe-edit, dialog.questions-dialog .qe-confirm').length), 0, 'the form closed');
    assert.deepEqual(await others(page), [true, OTHERS], 'the sentence after the intro, now that a read-only row is listed');
    assert.equal(await focusOf(page), 'qe-edit@3', 'the nearest row with Edit');
    // Delete on 1, then on 3: each refused, read-only; the last one sends the focus to the Add field.
    await page.click('li.qe-row[data-q="1"] .qe-delete');
    await page.click('.qe-confirm-delete');
    await page.waitFor(() => document.querySelector('li.qe-row[data-q="1"]')?.classList.contains('is-readonly'), { message: '1 read-only' });
    assert.equal(await focusOf(page), 'qe-edit@3');
    await page.click('li.qe-row[data-q="3"] .qe-delete');
    await page.click('.qe-confirm-delete');
    await page.waitFor(() => document.querySelector('li.qe-row[data-q="3"]')?.classList.contains('is-readonly'), { message: '3 read-only' });
    assert.equal(await page.evaluate(() => document.querySelector('dialog.questions-dialog .qe-status').textContent), NOT_OWNER);
    assert.equal(await focusOf(page), 'add-input', 'no row with Edit left: the Add field');
    assert.deepEqual(await addActive(page), [true, true]);
    await sleep(300);
    assert.deepEqual(qCalls(page), ['PATCH /questions/2', 'GET /questions', 'DELETE /questions/1', 'GET /questions', 'DELETE /questions/3', 'GET /questions'],
      'one write each, nothing sent again');
    assert.ok(!(await page.evaluate(() => document.body.innerText)).includes('question owner'), 'the raw words never shown');
    assertNoJsErrors(page);
  });

  test('own, the 422 "you is not question owner" while GET /questions still says own: true: the page\'s words under the field, no Try again, the form kept', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(fresh, t, {
      route: (p) => p.route(/\/api\/v2\/questions\/2$/, (req) => (req.method === 'PATCH' ? { status: 422, body: { error: 'you is not question owner' } } : null)),
    });
    await openEditor(page);
    await page.click('li.qe-row[data-q="2"] .qe-edit');
    await page.evaluate(() => { const i = document.querySelector('.qe-edit input'); i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); });
    await page.type('.qe-edit input', 'Is there a dog menu?');
    await page.press('Enter');
    await page.waitFor(() => document.querySelector('dialog.questions-dialog form.qe-edit .qe-error')?.textContent, { message: 'the error line' });
    const r = await page.evaluate(() => {
      const f = document.querySelector('dialog.questions-dialog form.qe-edit');
      return [f.querySelector('.qe-error').textContent, f.querySelector('.qe-retry')?.hidden ?? true, document.activeElement === f.querySelector('input')];
    });
    assert.deepEqual(r, [NOT_OWNER, true, true]);
    assert.deepEqual((await rows(page)).map((x) => [x[0], x[1]]), [[1, false], [2, false], [3, false]]);
    assert.deepEqual(qCalls(page), ['PATCH /questions/2', 'GET /questions'], 'read again once, nothing more');
    assert.ok(!(await page.evaluate(() => document.body.innerText)).includes('question owner'));
    assertNoJsErrors(page);
  });

  // Fix round A of 55-39: backend 90 names no status for "you is not question owner" ("не 2xx и не 403"); the 422 was
  // our assumption (and the mock's). Any non-2xx with those words is the same refusal.
  test('fix round A of 55-39 (backend 90 names no status): a 400 "you is not question owner" while GET /questions still says own: true — the page\'s words under the field, no Try again, read again once; a 500 with those words after which the list says own: false — the row read-only, the form closed, the status line says so; nothing sent again in either case', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(fresh, t, {
      route: (p) => p.route(/\/api\/v2\/questions\/2$/, (req) => (req.method === 'PATCH' ? { status: 400, body: { error: 'you is not question owner' } } : null)),
    });
    await openEditor(page);
    await page.click('li.qe-row[data-q="2"] .qe-edit');
    await page.evaluate(() => { const i = document.querySelector('.qe-edit input'); i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); });
    await page.type('.qe-edit input', 'Is there a dog menu?');
    await page.press('Enter');
    await page.waitFor(() => document.querySelector('dialog.questions-dialog form.qe-edit .qe-error')?.textContent, { message: 'the error line' });
    const r = await page.evaluate(() => {
      const f = document.querySelector('dialog.questions-dialog form.qe-edit');
      const retry = f.querySelector('.qe-retry');
      return [f.querySelector('.qe-error').textContent, !retry || retry.hidden || !retry.getClientRects().length, document.activeElement === f.querySelector('input')];
    });
    assert.deepEqual(r, [NOT_OWNER, true, true], 'the refusal, not "Couldn\'t save the question." with Try again');
    await sleep(200);
    assert.deepEqual(qCalls(page), ['PATCH /questions/2', 'GET /questions'], 'read again once, nothing more');
    assert.ok(!(await page.evaluate(() => document.body.innerText)).includes('question owner'));
    assertNoJsErrors(page);

    // 500, and the list now says own: false: as the 422 (the row read-only, the form closed, the status line).
    const mine = new Set([1, 2, 3]);
    const p2 = (await ned(fresh, t, {
      env: { NOT_OWN: 'auto' },
      route: async (p, mock, token) => {
        await p.route(QUESTIONS, async (req) => {
          if (req.method !== 'GET') return null;
          const res = await mock.api('GET', '/questions', { token });
          return { status: res.status, body: res.data.map((q) => (mine.has(q.id) ? { ...q, own: true } : q)) };
        });
        await p.route(/\/api\/v2\/questions\/\d+$/, (req) => {
          mine.delete(Number(new URL(req.url).pathname.split('/').pop()));
          return req.method === 'PATCH' ? { status: 500, body: { error: 'you is not question owner' } } : null;
        });
      },
    })).page;
    await openEditor(p2);
    await p2.click('li.qe-row[data-q="2"] .qe-edit');
    await p2.evaluate(() => { const i = document.querySelector('.qe-edit input'); i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); });
    await p2.type('.qe-edit input', 'Is there a dog menu?');
    await p2.press('Enter');
    await status(p2, NOT_OWNER);
    assert.deepEqual((await rows(p2)).map((x) => [x[0], x[1]]), [[1, false], [2, true], [3, false]]);
    assert.equal(await p2.evaluate(() => document.querySelectorAll('dialog.questions-dialog form.qe-edit').length), 0, 'the form closed');
    await sleep(200);
    assert.deepEqual(qCalls(p2), ['PATCH /questions/2', 'GET /questions'], 'nothing sent again');
    assertNoJsErrors(p2);
  });

  // Fix round A of 55-39 (the spec's tags function, accepted on 13 Nov 2026: "If the product owner fills in a tag's
  // comments, the comment shows under that line while the tag is pressed"; c:683). The mock's tags have "" (as the
  // samples), so GET /questions is routed to fill tag 2's comments.
  test('fix round A of 55-39: the pressed tag\'s comment from the product owner shows under "Showing 1 of 3 questions" (12/16 ink-2, its lang, outside the live region); a tag with a blank comment, All, or the tag released: no comment line; nothing sent', { timeout: TEST_TIMEOUT }, async (t) => {
    const NOTE = 'Короткие вопросы, в одну строку';
    const { page } = await ned(fresh, t, {
      env: { QUESTION_TAGS: '1' },
      route: (p, mock, token) => p.route(QUESTIONS, async (req) => {
        if (req.method !== 'GET') return null;
        const res = await mock.api('GET', '/questions', { token });
        return { status: res.status, body: res.data.map((q) => ({ ...q, tags: (q.tags || []).map((x) => (x.id === 2 ? { ...x, comments: NOTE } : x)) })) };
      }),
    });
    await page.waitFor(() => document.querySelector('.q-filter'), { message: 'the tag filter' });
    const note = () => page.evaluate(() => {
      const box = document.querySelector('.q-filter');
      const p = box.querySelector('.q-tags-comment');
      const shown = !!p && !p.hidden && p.getClientRects().length > 0;
      if (!shown) return null;
      const cs = getComputedStyle(p);
      const status = box.querySelector('.q-tags-status');
      return { text: p.textContent, lang: p.getAttribute('lang'), look: [cs.color, cs.fontSize, cs.lineHeight],
        under: p.getBoundingClientRect().top >= status.getBoundingClientRect().bottom, live: !!p.closest('[role="status"], [aria-live]'), status: status.textContent };
    });
    assert.equal(await note(), null, 'nothing pressed: no line');
    await page.click(tag(2));
    assert.deepEqual(await note(), { text: NOTE, lang: 'ru', look: [INK_2, '12px', '16px'], under: true, live: false, status: 'Showing 1 of 3 questions' });
    assert.equal((await readFilter(page)).focus, 'tag-2', 'the focus stays on the tag');
    await page.click(tag(1));
    assert.equal(await note(), null, 'a blank comment: no line');
    await page.click(tag(2));
    assert.equal((await note())?.text, NOTE);
    await page.click(tag(2));
    assert.equal(await note(), null, 'released: gone');
    await page.click(tag(2));
    await page.click(tag('all'));
    assert.equal(await note(), null, 'All: gone');
    await sleep(150);
    assert.equal(apiCount(page), 0, 'nothing sent');
    assertNoJsErrors(page);
  });
});
