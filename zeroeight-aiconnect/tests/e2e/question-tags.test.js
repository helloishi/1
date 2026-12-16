// Owner's decision 84 revised (11 Nov 2026, evening, after the backend's answer 99: tags are set by the product owner,
// their set and meaning not defined yet; meant for a "tag cloud" where pressing a tag shows only the questions with
// it), package P14 of build 55-36; contract c:175-179 (tags), c:680-688 (tags embedded in the GET /questions rows).
// Over step 2's list, a quiet line of the tags the offer's questions carry (one per id, in the order they first appear
// in step 2's order, blank titles left out, the title as sent with lang from langOf), only when there is one; each tag a
// toggle (aria-pressed) in a group named for screen readers; pressed, only the questions with it are listed; pressed
// again (or another tag) the filter changes, one tag at a time; nothing is sent (GET /tags is never called); the filter
// lives in page memory and an offer or a business switched drops it. Conservative choices (README P14): the chosen
// question and the chart stay as they are (a chosen question without the tag stays chosen and step 4 names it);
// "Compare all questions" and the questions editor are not filtered. Seed: company 2 → "The Ned" (12): offering 1
// "Dog-friendly" (questions 1, 2 active; 3 paused), 2 "Rooftop bar" (4, 5 active; 6 paused; 7 active, added today).
// The mock's QUESTION_TAGS=1 gives 1 and 4 "short" (tag 2), 2 and 5 "long" (tag 1); blank adds a tag with a blank title
// to 1 and 4; many gives 1 and 4 all 12 catalog tags and 2 and 5 three of them; elsewhere GET /questions is routed.
// The pure rules: unit/question-tags.test.js.
// Build 55-39 P4 (the design spec accepted on 13 Nov 2026, function "tags", option A; owner's question 13), old tests
// kept and read through the new line: "Filter questions by tag" is now its visible label (still the group's name), the
// first chip is "All · n" (pressed while no tag is), each tag shows its count, a status line says "Showing k of n
// questions" while one is pressed, and step 4's line for a chosen question the filter hides ends " · not tagged “x”".
// The helpers below read the tags (not "All") by their names, as before; the new parts themselves:
// e2e/tags-own-55-39.test.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, TEST_TIMEOUT, uniq } from './fixture.js';
import { waitChart, signIn, readAnalytics, chartQueries, chooseLanguage } from './ui.js';
import { contract } from '../contract/check.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const GROUP = 'Filter questions by tag';
const QUESTIONS = /\/api\/v2\/questions$/;
const TAG = (id) => `.q-tags [data-focus="tag-${id}"]`;
const PHONE = { width: 375, height: 812, mobile: true };

// Signed in as company 2 on the analytics page; `route(page)` is set before the page loads.
async function ned(fresh, t, { env = {}, query = '?place=12&offering=1&question=1&llm=1', viewport, route = null } = {}) {
  const ctx = await fresh(t, { env, viewport });
  const token = await signIn(ctx, 2);
  if (route) await route(ctx.page);
  await ctx.page.goto(`${ctx.mock.base}/admin/analytics${query}`);
  await waitChart(ctx.page);
  ctx.page.requests.length = 0;
  return { ...ctx, token };
}

// Step 2's tag line: where it sits, its group and each tag (text as drawn, aria-pressed, data-focus, lang); null: none.
const tagLine = (page) => page.evaluate(() => {
  const col = document.querySelector('#questions-title').closest('section');
  // Build 55-52 (1.8.1, kept by 2.0.0): the language and time-of-day rows (.q-filter-lang / .q-filter-phase) use the
  // same chips and sit over it; the contract 2.0.0 sample's question 1 has a dayphase (c:813-820), so its GET
  // /questions draws a time-of-day row first. The tag line is the one in .q-filter-tags.
  const line = col.querySelector('.q-filter-tags .q-tags');
  if (!line) return col.querySelector('.q-tag') ? 'a tag outside the line' : null;
  // Build 55-39 P4: the line sits in the filter box (the label, the chips, the status line); its name is the label's.
  const box = line.closest('.q-filter');
  return {
    role: line.getAttribute('role'), label: document.getElementById(line.getAttribute('aria-labelledby'))?.textContent ?? null,
    afterH2: box.previousElementSibling?.id === 'questions-title',
    beforeList: !!box.nextElementSibling?.matches('.q-lists'), // 55-68: the lists' box
    tags: [...line.querySelectorAll('.q-tag:not(.q-tag-all)')].map((b) => [b.tagName, b.type, b.querySelector('.q-tag-name').textContent, b.getAttribute('aria-pressed'), b.dataset.focus, b.getAttribute('lang')]),
  };
});
// Short forms: the tags' titles, the pressed one (null: none), the questions step 2 lists (ids) and the pressed one.
const titles = async (page) => ((await tagLine(page))?.tags || []).map((x) => x[2]);
const pressedTag = (page) => page.evaluate(() => document.querySelector('.q-tags .q-tag:not(.q-tag-all)[aria-pressed="true"] .q-tag-name')?.textContent ?? null);
// Build 55-39 P4: step 4's line for a chosen question the filter hides ends " · not tagged “x”" (its ", " for screen
// readers sits in textContent between the two).
const untagged = (title) => ` · , not tagged “${title}”`;
const listed = (page) => page.evaluate(() => [...document.querySelector('#questions-title').closest('section').querySelectorAll('button.switch')]
  .map((b) => Number(b.dataset.focus.replace('question-', ''))));
const chosen = (page) => page.evaluate(() => {
  const b = document.querySelector('#questions-title').closest('section').querySelector('button.switch[aria-pressed="true"]');
  return b ? Number(b.dataset.focus.replace('question-', '')) : null;
});
const focusKey = (page) => page.evaluate(() => document.activeElement?.dataset?.focus ?? document.activeElement?.tagName ?? null);
const apiCount = (page) => page.requests.filter((r) => r.url.includes('/api/')).length;
const tagsCalls = (page) => page.requests.filter((r) => /\/api\/v2\/tags(\.json)?(\?|$)/.test(r.url)).length;
const pickPlace = (page, id) => page.evaluate((v) => {
  const s = document.querySelector('.analytics-head select');
  s.value = String(v);
  s.dispatchEvent(new Event('change', { bubbles: true }));
}, id);
// Every tag hovered and focused, as a pointer and a keyboard would: nothing may be fetched for it.
const sweep = async (page) => {
  const centres = await page.evaluate(() => [...document.querySelectorAll('.q-tag')].map((b) => {
    const r = b.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  }));
  for (const [x, y] of centres) await page.hoverAt(x, y);
  await page.evaluate(() => {
    for (const b of document.querySelectorAll('.q-tag')) {
      for (const type of ['pointerover', 'mouseover', 'mouseenter', 'mousemove']) b.dispatchEvent(new MouseEvent(type, { bubbles: true }));
      b.focus();
    }
    document.activeElement?.blur();
  });
  await page.hoverAt(5, 5);
};

e2eSuite('e2e: question tags as a filter in step 2 (owner\'s decision 84 revised, 11 Nov 2026, evening)', (fresh) => {
  test('QUESTION_TAGS=1: a quiet line of the offer\'s tags over step 2\'s list; a tag pressed lists only its questions, pressed again all, another tag switches; nothing sent; a question chosen meanwhile keeps the filter; another offer drops it, the pressed offer pressed again keeps it; GET /tags never', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, token } = await ned(fresh, t, { env: { QUESTION_TAGS: '1' } });
    assert.deepEqual((await mock.questionsFor(token, 1)).map((q) => [q.id, q.tags.map((x) => x.title)]), [[1, ['short']], [2, ['long']], [3, []]], 'the mock under QUESTION_TAGS=1');
    // The line: right under step 2's title, over the list; a group named for screen readers; "short" first (question
    // 1's), then "long"; none pressed; no lang (English titles).
    assert.deepEqual(await tagLine(page), {
      role: 'group', label: GROUP, afterH2: true, beforeList: true,
      tags: [['BUTTON', 'button', 'short', 'false', 'tag-2', null], ['BUTTON', 'button', 'long', 'false', 'tag-1', null]],
    });
    assert.deepEqual([await listed(page), await chosen(page)], [[1, 2, 3], 1]);
    const before = await readAnalytics(page);
    await sweep(page);
    await sleep(150);
    assert.equal(apiCount(page), 0, 'hover and focus send nothing');
    // "long": only question 2; the focus stays on the tag; the address, the chosen question and the chart unchanged.
    await page.click(TAG(1));
    assert.deepEqual([await pressedTag(page), await listed(page), await chosen(page), await focusKey(page)], ['long', [2], null, 'tag-1']);
    assert.deepEqual((await tagLine(page)).tags.map((x) => x[3]), ['false', 'true']);
    const filtered = await readAnalytics(page);
    assert.deepEqual([filtered.search, filtered.chartQuestion, filtered.hasChart, filtered.points], [before.search, `${before.chartQuestion}${untagged('long')}`, true, before.points]);
    // Another tag switches the filter (one at a time); the same tag again shows every question.
    await page.click(TAG(2));
    assert.deepEqual([await pressedTag(page), await listed(page), await chosen(page), await focusKey(page)], ['short', [1], 1, 'tag-2']);
    await page.click(TAG(2));
    assert.deepEqual([await pressedTag(page), await listed(page), await chosen(page), await focusKey(page)], [null, [1, 2, 3], 1, 'tag-2']);
    await sleep(150);
    assert.equal(apiCount(page), 0, 'pressing tags sends nothing');
    // A question chosen with the filter on: its chart as always (one request), the filter stays.
    await page.click(TAG(1));
    await page.click('[data-focus="question-2"]');
    await waitChart(page, { question: 2 });
    assert.deepEqual(chartQueries(page).map((q) => q.question_id), ['2']);
    assert.deepEqual([await pressedTag(page), await listed(page), await chosen(page)], ['long', [2], 2]);
    // The pressed offer pressed again: the columns are drawn again (its first question chosen, as before), the filter
    // kept; question 1 is chosen but not listed.
    await page.click('[data-focus="offering-1"]');
    await waitChart(page, { offering: 1, question: 1 });
    assert.deepEqual([await pressedTag(page), await listed(page), await chosen(page)], ['long', [2], null]);
    // Another offer: its own tags, none pressed, every question; back on the first, still none pressed.
    await page.click('[data-focus="offering-2"]');
    await waitChart(page, { offering: 2 });
    assert.deepEqual([await titles(page), await pressedTag(page), await listed(page)], [['short', 'long'], null, [4, 5, 7, 6]]);
    await page.click(TAG(1));
    assert.deepEqual([await pressedTag(page), await listed(page)], ['long', [5]]);
    await page.click('[data-focus="offering-1"]');
    await waitChart(page, { offering: 1 });
    assert.deepEqual([await titles(page), await pressedTag(page), await listed(page)], [['short', 'long'], null, [1, 2, 3]]);
    assert.equal(tagsCalls(page), 0, 'GET /tags is never called');
    assertNoJsErrors(page);
  });

  test('a business switched drops the filter: the other business\'s offer shows its own tags, none pressed, and coming back finds every question', { timeout: TEST_TIMEOUT }, async (t) => {
    const ctx = await fresh(t, { env: { QUESTION_TAGS: '1' } });
    const { mock, page } = ctx;
    const token = await signIn(ctx, 2);
    const second = await mock.seedPlace(token, uniq('Second Tags Hotel'), ['Spa']);
    const [spa] = await mock.offeringsOf(token, second.id);
    const spaQs = (await mock.questionsFor(token, spa.id)).map((q) => q.id);
    await page.goto(`${mock.base}/admin/analytics?place=12&offering=1&question=1&llm=1`);
    await waitChart(page);
    await page.click(TAG(1));
    assert.deepEqual([await pressedTag(page), await listed(page)], ['long', [2]]);
    await pickPlace(page, second.id);
    await waitChart(page, { place: second.id });
    assert.deepEqual([await titles(page), await pressedTag(page), await listed(page)], [['short', 'long'], null, [spaQs[0], spaQs[1], spaQs[2]]]);
    await page.click(TAG(2));
    assert.deepEqual([await pressedTag(page), await listed(page)], ['short', [spaQs[0]]]);
    await pickPlace(page, 12);
    await waitChart(page, { place: 12 });
    assert.deepEqual([await pressedTag(page), await listed(page)], [null, [1, 2, 3]]);
    assert.equal(tagsCalls(page), 0);
    assertNoJsErrors(page);
  });

  test('no tags: no line, no group, step 2 as before (the mock\'s default, every question tags: [])', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(fresh, t);
    assert.equal(await tagLine(page), null);
    assert.deepEqual(await listed(page), [1, 2, 3]);
    assert.equal(await page.evaluate(() => document.querySelectorAll('.q-tags, .q-tag, [data-focus^="tag-"]').length), 0);
    assertNoJsErrors(page);
  });

  test('keyboard and screen reader: Tab reaches the tags between step 1 and the questions; Space and Enter toggle with the focus kept (a 2px ring); the group and its toggle buttons in the accessibility tree; a filtered list is a shorter list', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(fresh, t, { env: { QUESTION_TAGS: '1' } });
    await page.evaluate(() => document.querySelector('#offerings-title').closest('section').querySelector('.col-link').focus());
    const order = [];
    for (let i = 0; i < 4; i++) {
      await page.press('Tab');
      order.push(await focusKey(page));
    }
    assert.deepEqual(order, ['tag-all', 'tag-2', 'tag-1', 'question-1'], 'step 1, then "All" (build 55-39 P4) and the tags in their order, then the questions');
    await page.press('Tab', { shift: true });
    assert.equal(await focusKey(page), 'tag-1');
    await page.press(' ');
    assert.deepEqual([await pressedTag(page), await listed(page), await focusKey(page)], ['long', [2], 'tag-1']);
    const ring = await page.evaluate(() => {
      const s = getComputedStyle(document.activeElement);
      return [document.activeElement.matches(':focus-visible'), s.outlineStyle, s.outlineWidth];
    });
    assert.deepEqual(ring, [true, 'solid', '2px']);
    // The accessibility tree: a group with the owner's-decision name, its tags toggle buttons with their pressed
    // state; the questions' list has one item while filtered.
    await page.send('Accessibility.enable');
    const ax = async () => {
      const { nodes } = await page.send('Accessibility.getFullAXTree');
      const byId = new Map(nodes.map((n) => [n.nodeId, n]));
      const kids = (n) => (n.childIds || []).map((id) => byId.get(id)).filter(Boolean).flatMap((c) => (c.ignored ? kids(c) : [c]));
      const group = nodes.find((n) => !n.ignored && n.role?.value === 'group' && n.name?.value === GROUP);
      const pressed = (n) => n.properties?.find((p) => p.name === 'pressed')?.value?.value ?? null;
      const section = nodes.find((n) => !n.ignored && n.role?.value === 'region' && /questions/i.test(n.name?.value ?? ''));
      const lists = [];
      const walk = (n) => { for (const c of kids(n)) { if (c.role?.value === 'list') lists.push(kids(c).length); walk(c); } };
      if (section) walk(section);
      return { tags: group ? kids(group).map((c) => [c.role?.value, c.name?.value, pressed(c)]) : null, lists };
    };
    const on = await ax();
    // Build 55-39 P4: "All" first, released while a tag is pressed; each name ends with its count after ", ".
    assert.deepEqual(on.tags, [['button', 'All, 3', 'false'], ['button', 'short, 1', 'false'], ['button', 'long, 1', 'true']], 'buttons with their pressed state (aria-pressed: a screen reader says "toggle button")');
    assert.deepEqual(on.lists, [1], 'the questions\' list: one item');
    await page.press('Tab');
    assert.equal(await focusKey(page), 'question-2', 'the only question listed comes next');
    await page.press('Tab', { shift: true });
    await page.press('Enter');
    assert.deepEqual([await pressedTag(page), await listed(page), await focusKey(page)], [null, [1, 2, 3], 'tag-1']);
    const off = await ax();
    assert.deepEqual(off.tags, [['button', 'All, 3', 'true'], ['button', 'short, 1', 'false'], ['button', 'long, 1', 'false']]);
    assert.deepEqual(off.lists, [2], '55-68: the asked questions; the paused one is under its closed fold (no list in the tree)');
    assert.equal(apiCount(page), 0);
    assertNoJsErrors(page);
  });

  test('the golden sample of GET /questions (c:674-736) fed verbatim: "Ru" on question 1 only; tags of odd shapes are left out, a blank copy skipped, the first title of an id kept, a title shown as sent, a Russian one with lang="ru"', { timeout: TEST_TIMEOUT }, async (t) => {
    const sample = contract.samples['questions#index'].body;
    // 1.6.0: the sample's third question (7, a geo question) is offering 4's, which The Ned does not have: not listed.
    assert.deepEqual(sample.map((q) => [q.id, q.offering_id, q.tags.map((x) => [x.id, x.title])]), [[1, 1, [[1, 'Ru']]], [2, 1, []], [7, 4, []]]);
    let body = sample;
    const { page } = await ned(fresh, t, { route: (p) => p.route(QUESTIONS, (req) => (req.method === 'GET' ? { status: 200, body } : null)) });
    assert.deepEqual((await tagLine(page)).tags, [['BUTTON', 'button', 'Ru', 'false', 'tag-1', null]]);
    assert.deepEqual(await listed(page), [1, 2]);
    await page.click(TAG(1));
    assert.deepEqual([await pressedTag(page), await listed(page)], ['Ru', [1]]);
    await page.click(TAG(1));
    assert.deepEqual([await pressedTag(page), await listed(page)], [null, [1, 2]]);
    // Odd shapes (the contract shows only the sample's): not a record, no integer id, a title that is not a string or
    // is blank → left out; id 7's blank copy skipped, its later copy shown; id 1 keeps the first title it came with
    // ("Ru"), and question 2 carries it under another title ("long"); spaces kept as sent; tags that are not a list.
    const [q1, q2] = sample;
    body = [
      { ...q1, tags: [null, 'x', [], { id: '5', title: 'String id' }, { id: 2.5, title: 'Float id' }, { title: 'No id' }, { id: 7, title: '   ' }, { id: 8, title: null }, { id: 9, title: 42 }, ...q1.tags, { id: 7, title: 'Seven' }] },
      { ...q2, tags: [{ ...q1.tags[0], title: 'long' }, { id: 10, title: '  Spaced  out ' }, { id: 11, title: 'Для семьи' }] },
      { ...q2, id: 3, text: 'What is hotels with a pool in Sochi?', tags: 'Ru' },
      { ...q2, id: 4, text: 'What is hotels with a spa in Sochi?', tags: null },
    ];
    await page.goto(await page.evaluate(() => location.href));
    await waitChart(page);
    assert.equal(tagsCalls(page), 0, 'the load reads no GET /tags');
    page.requests.length = 0;
    assert.deepEqual((await tagLine(page)).tags.map((x) => [x[2], x[4], x[5]]), [['Ru', 'tag-1', null], ['Seven', 'tag-7', null], ['  Spaced  out ', 'tag-10', null], ['Для семьи', 'tag-11', 'ru']]);
    assert.deepEqual(await listed(page), [1, 2, 3, 4]);
    for (const [id, want] of [[1, [1, 2]], [7, [1]], [10, [2]], [11, [2]]]) {
      await page.click(TAG(id));
      assert.deepEqual([await pressedTag(page), await listed(page)], [(await tagLine(page)).tags.find((x) => x[4] === `tag-${id}`)[2], want], `tag ${id}`);
    }
    await sleep(150);
    assert.equal(apiCount(page), 0, 'pressing tags sends nothing');
    assertNoJsErrors(page);
  });

  test('filtered, the chosen question and the chart stay; "Compare all questions" and the editor list every question; the editor deleting the tag\'s last question drops the filter, a question added while filtered is listed once the tag is released', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, token } = await ned(fresh, t, { env: { QUESTION_TAGS: '1' } });
    const text = Object.fromEntries((await mock.questionsFor(token, 1)).map((q) => [q.id, q.text]));
    await page.click(TAG(1));
    const a = await readAnalytics(page);
    assert.deepEqual([await listed(page), await chosen(page), a.sel.question, a.chartQuestion, a.hasChart], [[2], null, '1', `${text[1]}${untagged('long')}`, true], 'question 1 chosen, step 4 names it (build 55-39 P4: and says it is not tagged "long")');
    // The matrix: every question of the offer.
    await page.click('.compare-all');
    await page.waitFor(() => document.querySelector('dialog.matrix-dialog')?.open, { message: 'matrix open' });
    const rowsShown = await page.evaluate(() => [...document.querySelectorAll('dialog.matrix-dialog table.matrix tbody tr:not(.matrix-row-total) th')].map((th) => th.textContent));
    assert.deepEqual(rowsShown.map((s) => [1, 2, 3].find((id) => s.startsWith(text[id]))), [1, 2, 3]);
    await page.click('.matrix-dialog .dialog-close');
    await page.waitFor(() => !document.querySelector('dialog.matrix-dialog'), { message: 'matrix closed' });
    assert.deepEqual([await pressedTag(page), await listed(page)], ['long', [2]]);
    // The editor: every question; deleting question 2 (the only "long" one) takes the tag away and the filter with it.
    const openEditor = async () => {
      await page.click('.edit-questions');
      await page.waitFor(() => document.querySelector('dialog.questions-dialog')?.open, { message: 'editor open' });
    };
    const closeEditor = async () => {
      await page.press('Escape');
      await page.waitFor(() => !document.querySelector('dialog.questions-dialog'), { message: 'editor closed' });
    };
    const status = (words) => page.waitFor((w) => document.querySelector('dialog.questions-dialog .qe-status')?.textContent === w, { message: words }, words);
    await openEditor();
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('dialog.questions-dialog li.qe-row')].map((li) => Number(li.dataset.q))), [1, 2, 3]);
    await page.click('li.qe-row[data-q="2"] .qe-delete');
    await page.click('.qe-confirm-delete');
    await status('Question deleted.');
    assert.deepEqual([await titles(page), await pressedTag(page), await listed(page)], [['short'], null, [1, 3]], 'step 2 behind the editor');
    await closeEditor();
    // "short" pressed, then a question added (no tags): not listed while "short" is pressed, listed once released.
    await page.click(TAG(2));
    assert.deepEqual(await listed(page), [1]);
    await openEditor();
    // Contract 2.0.0 c:355 (":language_id, *обязательно"): two languages served, none chosen in advance: English.
    await chooseLanguage(page, 'English');
    await page.type('#qe-add-input', 'Is there a dog menu?');
    await page.press('Enter');
    await status('Question added. AI assistants will be asked it tonight.');
    await closeEditor();
    const added = (await mock.questionsFor(token, 1)).find((q) => q.text === 'Is there a dog menu?');
    assert.deepEqual(added.tags, []);
    assert.deepEqual([await pressedTag(page), await listed(page)], ['short', [1]]);
    await page.click(TAG(2));
    assert.deepEqual([await pressedTag(page), await listed(page)], [null, [1, added.id, 3]]);
    assert.equal(tagsCalls(page), 0);
    assertNoJsErrors(page);
  });

  test('QUESTION_TAGS=many (12 tags, a long one, a Russian one), at 375 (phone), 1024 and 1700: the line wraps inside step 2\'s column, no sideways scroll, chips 44px on the phone and 32px on a desktop (a long title wraps inside its chip), the pressed one in ink', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(fresh, t, { env: { QUESTION_TAGS: 'many' }, viewport: PHONE });
    const LONG = 'A long tag title that names a very specific kind of question';
    const RU = 'Комфорт и сервис для гостей с детьми';
    assert.deepEqual(await titles(page), ['long', 'short', 'Ru', 'En', 'Brand', 'Generic', 'Seasonal', 'Price', 'Location', 'Family', RU, LONG]);
    assert.deepEqual((await tagLine(page)).tags.filter((x) => x[5]).map((x) => [x[2], x[5]]), [[RU, 'ru']]);
    // A finger tap on the phone (touch emulation: a click with detail 1, as on a phone).
    const ru = await page.evaluate((sel) => {
      const b = document.querySelector(sel);
      b.scrollIntoView({ block: 'center' });
      const r = b.getBoundingClientRect();
      return [r.left + r.width / 2, r.top + r.height / 2];
    }, TAG(3));
    await page.tapAt(...ru);
    await page.waitFor(() => document.querySelector('.q-tags .q-tag:not(.q-tag-all)[aria-pressed="true"]'), { message: 'a tag pressed by a tap' });
    assert.deepEqual([await pressedTag(page), await listed(page)], ['Ru', [1, 2]]);
    // Build 55-39 P4: more than 8 tags show the first 7 until "More tags (5)" is pressed; every one is measured below.
    await page.click('.q-tags-more');
    const measure = () => page.evaluate(() => {
      const col = document.querySelector('#questions-title').closest('section');
      const c = col.getBoundingClientRect();
      const h2 = col.querySelector('#questions-title').getBoundingClientRect();
      const list = col.querySelector('ul.switch-list').getBoundingClientRect();
      const line = col.querySelector('.q-tags').getBoundingClientRect();
      const chips = [...col.querySelectorAll('.q-tag:not(.q-tag-all)')].map((b) => {
        const r = b.getBoundingClientRect();
        const s = getComputedStyle(b);
        return { text: b.querySelector('.q-tag-name').textContent, l: r.left, r: r.right, h: r.height, lines: Math.round((r.height - 14) / 18), fits: b.scrollWidth <= b.clientWidth,
          font: s.fontSize, color: s.color, bg: s.backgroundColor, border: s.borderTopColor, pressed: b.getAttribute('aria-pressed') };
      });
      return { vw: innerWidth, doc: document.documentElement.scrollWidth, col: [c.left, c.right], gapTop: line.top - h2.bottom, gapBottom: list.top - line.bottom, chips };
    });
    for (const [w, mobile] of [[375, true], [1024, false], [1700, false]]) {
      if (w !== 375) await page.setViewport(w, 900, mobile);
      await sleep(100);
      const m = await measure();
      const at = `at ${w}`;
      assert.ok(m.doc <= m.vw, `${at}: no sideways scroll (${m.doc}/${m.vw})`);
      if (w === 375) assert.ok(m.col[0] >= 16 - 0.5 && m.col[1] <= 375 - 16 + 0.5, `${at}: the column in the 16px gutter ${JSON.stringify(m.col)}`);
      for (const c of m.chips) {
        assert.ok(c.l >= m.col[0] - 0.5 && c.r <= m.col[1] + 0.5, `${at}: "${c.text}" inside the column (${c.l}-${c.r} in ${m.col})`);
        assert.ok(c.fits, `${at}: "${c.text}" wraps inside its chip`);
        assert.equal(c.font, '13px');
        if (mobile) assert.ok(c.h >= 44, `${at}: "${c.text}" is ${c.h}px high`);
        else assert.ok(c.lines > 1 ? c.h > 32 : c.h === 32, `${at}: "${c.text}" is ${c.h}px high`);
      }
      if (w !== 1024) assert.ok(m.chips.some((c) => c.lines > 1), `${at}: the long title wraps (step 2's column is narrower than it)`);
      assert.ok(m.gapTop >= 7.5 && m.gapBottom >= 7.5, `${at}: air over and under the line (${m.gapTop}, ${m.gapBottom})`);
      const ru = m.chips.find((c) => c.text === 'Ru');
      const other = m.chips.find((c) => c.text === 'long');
      assert.deepEqual([ru.pressed, ru.bg, ru.color], ['true', 'rgb(20, 20, 19)', 'rgb(250, 249, 246)'], `${at}: the pressed tag in ink`);
      assert.deepEqual([other.pressed, other.bg, other.color, other.border], ['false', 'rgba(0, 0, 0, 0)', 'rgb(77, 75, 70)', 'rgb(138, 133, 123)'], `${at}: the others quiet, framed as the fields (fix round C of 55-39: --field-border, was #CFCAC0)`);
    }
    // A plain print drops backgrounds: the pressed tag prints as bold ink words in its ink frame, never paper on paper.
    await page.send('Emulation.setEmulatedMedia', { media: 'print' });
    const printed = await page.evaluate((sel) => {
      const s = getComputedStyle(document.querySelector(sel));
      return [s.backgroundColor, s.color, s.fontWeight, s.borderTopColor];
    }, TAG(3));
    await page.send('Emulation.setEmulatedMedia', { media: '' });
    assert.deepEqual(printed, ['rgba(0, 0, 0, 0)', 'rgb(20, 20, 19)', '600', 'rgb(20, 20, 19)']);
    assert.equal(apiCount(page), 0);
    assertNoJsErrors(page);
  });

  test('QUESTION_TAGS=blank: the catalog tag with a blank title is never drawn (no empty chip); question 1, which carries it beside "short", is listed under "short"', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, token } = await ned(fresh, t, { env: { QUESTION_TAGS: 'blank' } });
    assert.deepEqual((await mock.questionsFor(token, 1)).map((q) => q.tags.map((x) => [x.id, x.title])), [[[2, 'short'], [3, '']], [[1, 'long']], []]);
    assert.deepEqual((await tagLine(page)).tags.map((x) => [x[2], x[4]]), [['short', 'tag-2'], ['long', 'tag-1']]);
    assert.equal(await page.evaluate(() => [...document.querySelectorAll('.q-tag')].filter((b) => !b.textContent.trim()).length), 0);
    await page.click(TAG(2));
    assert.deepEqual(await listed(page), [1]);
    assertNoJsErrors(page);
  });

  // Review of P14 (12 Nov 2026): one test per confirmed finding, each failing on the P14 build before the fix.
  test('review of P14: at 1280 (from 960px step 4\'s question line is hidden, the question being pressed in step 2), a chosen question the filter leaves out of step 2 is still named by step 4: its line shown, in the page\'s text and in the accessibility tree; after a tag press, the pressed offer pressed again and a matrix cell; hidden again once step 2 lists it', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, token } = await ned(fresh, t, { env: { QUESTION_TAGS: '1' } });
    const text = Object.fromEntries((await mock.questionsFor(token, 1)).map((q) => [q.id, q.text]));
    await page.send('Accessibility.enable');
    // [the question's text in the line, shown, in the page's visible text, named in the accessibility tree, the words
    // after it (build 55-39 P4: " · not tagged “long”" while the filter hides it, screen-reader words left out)]
    // (null: no line).
    const line = async () => {
      const r = await page.evaluate(() => {
        const p = document.querySelector('.chart-area .chart-question');
        if (!p) return null;
        const q = p.firstChild.textContent;
        const note = p.querySelector('.chart-untagged')?.cloneNode(true);
        note?.querySelectorAll('.sr-only').forEach((x) => x.remove());
        return [q, getComputedStyle(p).display !== 'none', document.body.innerText.includes(q), note?.textContent ?? null];
      });
      const { nodes } = await page.send('Accessibility.getFullAXTree');
      return r && [...r.slice(0, 3), nodes.some((n) => !n.ignored && (n.name?.value ?? '').includes(r[0])), r[3]];
    };
    const named = (id) => [text[id], true, true, true, ' · not tagged “long”'];
    assert.equal(await page.evaluate(() => innerWidth), 1280);
    assert.deepEqual([await chosen(page), (await line()).slice(0, 2)], [1, [text[1], false]], 'pressed in step 2: the line hidden, as before');
    await page.click(TAG(1));
    assert.deepEqual([await listed(page), await chosen(page), await line()], [[2], null, named(1)], 'a tag press: question 1 named');
    await page.click(TAG(1));
    assert.deepEqual([await chosen(page), (await line()).slice(0, 2)], [1, [text[1], false]], 'released: listed and pressed again, hidden');
    // A question chosen in the filtered list carries the tag: hidden.
    await page.click(TAG(1));
    await page.click('[data-focus="question-2"]');
    await waitChart(page, { question: 2 });
    assert.deepEqual([await chosen(page), (await line()).slice(0, 2)], [2, [text[2], false]]);
    // The pressed offer pressed again: its first question chosen, not listed: named.
    await page.click('[data-focus="offering-1"]');
    await waitChart(page, { offering: 1, question: 1 });
    assert.deepEqual([await pressedTag(page), await listed(page), await chosen(page), await line()], ['long', [2], null, named(1)]);
    await page.click('[data-focus="question-2"]');
    await waitChart(page, { question: 2 });
    assert.equal((await line())[1], false);
    // A matrix cell of question 1 (not listed): named.
    await page.click('.compare-all');
    await page.waitFor(() => {
      const d = document.querySelector('dialog.matrix-dialog');
      return d?.open && !d.querySelector('.matrix .is-loading') && !d.querySelector('.sheet-cancel');
    }, { message: 'matrix loaded', timeout: 15000 });
    const cell = await page.evaluate((q) => {
      const row = [...document.querySelectorAll('dialog.matrix-dialog table.matrix tbody tr')].find((tr) => tr.querySelector('th')?.textContent.startsWith(q));
      const b = row.querySelector('button.cell');
      b.scrollIntoView({ block: 'center' });
      const r = b.getBoundingClientRect();
      return [r.left + r.width / 2, r.top + r.height / 2];
    }, text[1]);
    await page.clickAt(...cell);
    await page.waitFor(() => !document.querySelector('dialog.matrix-dialog'), { message: 'matrix closed' });
    await waitChart(page, { question: 1 });
    assert.deepEqual([await pressedTag(page), await listed(page), await chosen(page), await line()], ['long', [2], null, named(1)]);
    assertNoJsErrors(page);
  });

  test('review of P14: the pressed tag is in 600 as every pressed switch, so forced colours (Windows High Contrast, which replace its ink) still tell it from the others', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(fresh, t, { env: { QUESTION_TAGS: '1' } });
    await page.click(TAG(1));
    await page.evaluate(() => document.activeElement?.blur());
    const look = () => page.evaluate(() => ({
      forced: matchMedia('(forced-colors: active)').matches,
      chips: [...document.querySelectorAll('.q-tag')].map((b) => {
        const s = getComputedStyle(b);
        return [b.querySelector('.q-tag-name').textContent, b.getAttribute('aria-pressed'), s.fontWeight, s.color];
      }),
    }));
    // Build 55-39 P4: "All" first, released while "long" is pressed.
    const screen = await look();
    assert.deepEqual(screen.chips.map((c) => c.slice(0, 3)), [['All', 'false', '400'], ['short', 'false', '400'], ['long', 'true', '600']]);
    await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }] });
    const forced = await look();
    await page.send('Emulation.setEmulatedMedia', { features: [] });
    assert.equal(forced.forced, true);
    assert.equal(forced.chips[1][3], forced.chips[2][3], 'the ink replaced: both tags\' words in one colour');
    assert.deepEqual(forced.chips.map((c) => c.slice(0, 3)), [['All', 'false', '400'], ['short', 'false', '400'], ['long', 'true', '600']], 'the weight tells the pressed one');
    assertNoJsErrors(page);
  });

  test('review of P14: a press that moves no focus (a Safari click or tap, a VoiceOver double-tap: an unfocused click) keeps the pressed tag in place, pressed, the focus where it was; only the list changes', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(fresh, t, { env: { QUESTION_TAGS: '1' } });
    const press = () => page.evaluate(() => {
      document.activeElement?.blur();
      window.pressedTag ??= document.querySelector('.q-tags [data-focus="tag-1"]');
      window.pressedTag.click();
      return [window.pressedTag.isConnected, window.pressedTag.getAttribute('aria-pressed'), document.activeElement.tagName];
    });
    assert.deepEqual([await press(), await listed(page)], [[true, 'true', 'BODY'], [2]]);
    assert.deepEqual([await press(), await listed(page)], [[true, 'false', 'BODY'], [1, 2, 3]]);
    assert.equal(await page.evaluate(() => document.querySelector('.q-tags [data-focus="tag-1"]') === window.pressedTag), true, 'the same node');
    assert.equal(apiCount(page), 0);
    assertNoJsErrors(page);
  });
});
