// Build 55-49 (docs/design-facts-55-49/spec.md §9): the facts page as it was rebuilt — the requests are those of 55-48;
// the made-up example, the sentence starts, the folds and "How this works" send and store nothing; the workspace beside
// the menu (and FACTS_PLACE 'panel', the placement of 29 Nov); the way through marking (overview, Go to, Next, done);
// facts never move or fold by themselves and news keep what the owner is doing; heights, widths and taps. The races,
// the checks and each business's own state are e2e/facts-55-44.test.js. The page-side clock is that file's.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { e2eSuite, assertNoJsErrors, TEST_TIMEOUT, makeJwt } from './fixture.js';
import { apiCalls, until, waitChart } from './ui.js';
import { FACTS } from '../../ai-connect/texts.js';

const GATED = FACTS ? false : 'FACTS is false in ai-connect/texts.js: "Facts about your business" is not built';
const CARD = 'section.facts-card';
const TOGGLE = `${CARD} button.suggest-toggle`;
const NED = 12;
const EVERY = 15 * 1000;
const WIDE = { width: 1440, height: 900 };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const STEPS = { FACTS: 'empty', FACT_CHECK_AFTER_POLLS: '1', FACT_CHECK_START_MS: '0', FACT_CHECK_MS: '0' };
const T1 = 'We are open until midnight on Fridays';

const CLOCK = `(() => {
  const realNow = Date.now.bind(Date), realSet = window.setTimeout.bind(window), realClear = window.clearTimeout.bind(window);
  let offset = 0, next = -1;
  const slow = new Map();
  Date.now = () => realNow() + offset;
  window.setTimeout = (fn, ms = 0, ...args) => {
    if (typeof fn !== 'function' || !(ms >= ${EVERY})) return realSet(fn, ms, ...args);
    const id = next--;
    slow.set(id, { due: Date.now() + ms, run: () => fn(...args) });
    return id;
  };
  window.clearTimeout = (id) => { if (slow.has(id)) slow.delete(id); else realClear(id); };
  window.__clock = { advance: (ms) => {
    offset += ms;
    for (const [id, x] of [...slow].sort((a, b) => a[1].due - b[1].due)) if (x.due <= Date.now() && slow.has(id)) { slow.delete(id); x.run(); }
  } };
})();`;
const advance = (page, ms) => page.evaluate((n) => window.__clock.advance(n), ms);

const factCalls = (page) => page.requests.filter((r) => r.url.includes('/api/v2/fact'))
  .map((r) => [r.method, new URL(r.url).pathname.replace('/api/v2', '') + new URL(r.url).search, r.postData ? JSON.parse(r.postData) : null]);
const writes = (page) => factCalls(page).filter(([m]) => m !== 'GET');
const reads = (page) => apiCalls(page, 'GET', /^\/fact_checkings/).length;
const storage = (page) => page.evaluate(() => [localStorage.length, sessionStorage.length, document.cookie.split(';').map((x) => x.split('=')[0].trim()).filter((x) => x && x !== 'air_jwt')]);
const shows = (page, fn, message, ...args) => page.waitFor(fn, { message }, CARD, ...args);
const q = (page, sel) => page.evaluate((c, x) => { const e = document.querySelector(`${c} ${x}`); return e && e.getClientRects().length ? e.textContent : null; }, CARD, sel);
const on = (page, sel, attr) => page.evaluate((c, x, a) => document.querySelector(`${c} ${x}`)?.getAttribute(a) ?? null, CARD, sel, attr);
const focus = (page) => page.evaluate(() => document.activeElement?.dataset?.fk ?? document.activeElement?.className ?? null);
const click = (page, sel) => page.click(`${CARD} ${sel}`);
// The list: each fact's id and whether it is open, in order.
const folds = (page) => page.evaluate((c) => [...document.querySelectorAll(`${c} li.facts-item`)].map((li) => [Number(li.dataset.fact), !li.querySelector('.facts-fact-body').hidden]), CARD);
async function tick(page) {
  const n = reads(page);
  await advance(page, EVERY);
  await until(() => reads(page) === n + 1, `check ${n + 1}`);
  await sleep(200);
}

e2eSuite('The facts page (build 55-49)', (fresh) => {
  async function ned(t, { env = {}, viewport = WIDE, place = null, open = true } = {}) {
    const ctx = await fresh(t, { env, viewport });
    const { page, mock } = ctx;
    await page.send('Page.addScriptToEvaluateOnNewDocument', { source: CLOCK });
    // FACTS_PLACE: the one line of texts.js replaced in what the page loads (no mock change).
    if (place) {
      const src = fs.readFileSync(new URL('../../ai-connect/texts.js', import.meta.url), 'utf8').replace(/^export const FACTS_PLACE = '\w+';$/m, `export const FACTS_PLACE = '${place}';`);
      await page.route(/\/admin\/texts\.js/, () => ({ status: 200, body: src, type: 'text/javascript; charset=utf-8' }));
    }
    await ctx.login(makeJwt(2));
    await waitChart(page);
    await page.waitFor((c) => !!document.querySelector(`${c}:not(.is-held)`), { message: 'the facts item' }, CARD);
    if (open) {
      if (viewport.width < 600) await page.click('.side-toggle');
      await page.click(TOGGLE);
      await shows(page, (c) => document.querySelector(c).classList.contains('is-open'), 'open');
    }
    return ctx;
  }
  // A fact added in the open form, both answers brought.
  async function addAnswered(page) {
    await page.type('#facts-card-add-title', T1);
    await click(page, '.facts-add-button');
    await shows(page, (c) => document.querySelector(`${c} li.facts-item`), 'the fact');
    for (let i = 0; i < 4; i++) await tick(page);
    return page.evaluate((c) => [...document.querySelectorAll(`${c} li.facts-answer[data-check]`)].map((li) => Number(li.dataset.check)), CARD);
  }

  test('the requests of a whole visit are those of 55-48 — POST nested, PATCH approved at once, PATCH rejected with and without a note, PATCH of an edit, DELETE, the reads without params; nothing else is sent by any press in between, and nothing is stored', { skip: GATED, timeout: TEST_TIMEOUT * 2 }, async (t) => {
    const { page } = await ned(t, { env: STEPS });
    const [gpt, claude] = await addAnswered(page);
    const id = (await folds(page))[0][0];
    const n = factCalls(page).length;
    assert.deepEqual(factCalls(page).filter(([m]) => m === 'GET').map(([, p]) => p), ['/facts', '/fact_checkings', ...Array(4).fill('/fact_checkings')]);
    // Presses that send nothing.
    for (const sel of ['.facts-how', '.facts-how', `[data-fk="fact-${id}"]`, `[data-fk="fact-${id}"]`, '.facts-go', `[data-fk="asked-${id}"]`, '.facts-add-open', '.facts-add-cancel', `[data-fk="wrong-${claude}"]`, `[data-fk="cancel-${claude}"]`]) await click(page, sel);
    await sleep(200);
    assert.equal(factCalls(page).length, n, 'no request');
    await click(page, `[data-fk="correct-${gpt}"]`);
    await shows(page, (c, k) => document.querySelector(`${c} [data-fk="change-${k}"]`), 'marked', gpt);
    await click(page, `[data-fk="wrong-${claude}"]`);
    await page.type(`#facts-card-comment-${claude}`, ' It added a booking. ');
    await click(page, `[data-fk="send-${claude}"]`);
    await shows(page, (c, k) => document.querySelector(`${c} [data-fk="change-${k}"]`), 'marked', claude);
    await click(page, `[data-fk="change-${gpt}"]`);
    await click(page, `[data-fk="wrong-${gpt}"]`);
    await click(page, `[data-fk="send-${gpt}"]`);
    await until(() => writes(page).length === 4, 'wrong, no note');
    await shows(page, (c, k) => document.querySelector(`${c} [data-fk="change-${k}"]`), 'marked', gpt);
    await click(page, `[data-fk="edit-${id}"]`);
    await page.type(`[data-fk="edit-details-${id}"]`, 'The bar too.');
    await click(page, `[data-fk="save-${id}"]`);
    await shows(page, (c) => document.querySelector(`${c} .facts-notice`), 'saved');
    await click(page, `[data-fk="delete-${id}"]`);
    await click(page, `[data-fk="delete-yes-${id}"]`);
    await shows(page, (c) => !document.querySelector(`${c} li.facts-item`), 'gone');
    assert.deepEqual(writes(page), [
      ['POST', '/facts', { fact: { title: T1, description: '', place_id: NED } }],
      ['PATCH', `/fact_checkings/${gpt}`, { status: 'approved' }],
      ['PATCH', `/fact_checkings/${claude}`, { status: 'rejected', comment: 'It added a booking.' }],
      ['PATCH', `/fact_checkings/${gpt}`, { status: 'rejected' }],
      ['PATCH', `/facts/${id}`, { fact: { title: T1, description: 'The bar too.', place_id: NED } }],
      ['DELETE', `/facts/${id}`, null],
    ]);
    assert.equal(factCalls(page).length, n + 5, 'and no read of their own');
    assert.deepEqual(await storage(page), [0, 0, []]);
    assertNoJsErrors(page);
  });

  test('the first visit: why, three steps, the honest line, the made-up example (said to be made up; no control, no tab stop, not in the list or any count), the form open with its one filled button; "How this works" brings them back once there is a fact', { skip: GATED, timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(t, { env: STEPS });
    const look = await page.evaluate((c) => {
      const b = document.querySelector(`${c} .suggest-body`);
      const fig = b.querySelector('figure.facts-example');
      const shown = (e) => e.getClientRects().length > 0;
      return {
        order: [...b.querySelector('.facts-col').children].filter((e) => shown(e) && e.textContent).map((e) => e.className.split(' ')[0]),
        heads: [...b.querySelectorAll('h5')].filter(shown).map((e) => e.textContent),
        steps: [...b.querySelectorAll('.facts-step-name')].map((e) => e.textContent),
        example: fig.querySelectorAll('button, a, input, textarea, select, [tabindex], [role="button"], .llm-mark').length,
        label: document.getElementById(fig.getAttribute('aria-labelledby')).textContent,
        inList: !!fig.closest('.facts-list-box, li.facts-item'),
        filled: [...b.querySelectorAll('button.button:not(.button-secondary)')].filter(shown).map((e) => e.textContent),
        mark: document.querySelector(`${c} .suggest-count-n`).textContent,
      };
    }, CARD);
    assert.deepEqual(look, {
      order: ['facts-intro', 'facts-example-box', 'facts-add'], heads: ['How AI repeats your facts', 'Add your first fact'],
      steps: ['Write one fact.', 'Each AI assistant is asked once.', 'Mark each answer Correct or Wrong.'], example: 0,
      label: 'Made-up example Not your business. Nothing here is saved or counted.', inList: false, filled: ['Add and ask AI'], mark: 'start here',
    });
    assert.deepEqual(writes(page), []);
    await addAnswered(page);
    assert.deepEqual([await q(page, '.facts-intro'), await q(page, '.facts-example'), await q(page, 'form.facts-add')], [null, null, null], 'folded');
    assert.equal(await on(page, '.facts-how', 'aria-expanded'), 'false');
    await click(page, '.facts-how');
    assert.equal(await on(page, '.facts-how', 'aria-expanded'), 'true');
    assert.match(await q(page, '.facts-honest'), /^The assistants answer our question, not a real customer\./);
    assert.match(await q(page, '.facts-example-tag'), /^Made-up example$/);
    assert.deepEqual([await q(page, '.facts-now'), (await folds(page)).length], ['2 answers to check', 1], 'the example is in no count');
    assertNoJsErrors(page);
  });

  test('an idea puts only the start of a sentence in an empty field (or over another start), never over the owner\'s words, shows its example and gives the field the focus, the caret at the end; a start alone is not sent ("Finish the sentence first."); finished it is sent once; a failed add keeps the text under its error', { skip: GATED, timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(t, { env: STEPS });
    const field = () => page.evaluate(() => { const f = document.getElementById('facts-card-add-title'); return [f.value, document.activeElement === f, f.selectionStart]; });
    const idea = (name) => page.clickText(name, { within: `${CARD} .facts-idea` });
    assert.deepEqual(await page.evaluate((c) => [...document.querySelectorAll(`${c} .facts-idea`)].map((b) => [b.textContent, b.type]), CARD),
      ['Opening hours', 'Holiday hours', 'Prices', 'Booking', 'Dogs', 'Access'].map((x) => [x, 'button']));
    await idea('Opening hours');
    assert.deepEqual(await field(), ['We are open ', true, 12]);
    assert.equal(await q(page, '.facts-add-example'), 'Example: “We are open until midnight on Fridays.”');
    await idea('Booking');
    assert.deepEqual(await field(), ['To book, ', true, 9], 'another start takes its place');
    await click(page, '.facts-add-button');
    assert.deepEqual([await q(page, '#facts-card-add-error'), await q(page, '.facts-add-example')], ['Finish the sentence first.', 'Example: “To book, call us or use our website.”']);
    assert.equal(await on(page, '#facts-card-add-title', 'aria-describedby'), 'facts-card-add-error facts-card-add-hint facts-card-add-example');
    assert.deepEqual([(await field())[1], await on(page, '#facts-card-add-title', 'aria-invalid'), writes(page).length], [true, 'true', 0]);
    await idea('Prices');
    assert.equal(await q(page, '#facts-card-add-error'), null, 'a new start ends the error');
    await page.type('#facts-card-add-title', 'a set lunch is £14');
    await idea('Dogs');
    assert.deepEqual((await field()).slice(0, 2), ['The price of a set lunch is £14', true], 'the owner\'s words stay');
    assert.equal(await q(page, '.facts-add-example'), 'Example: “Dogs are welcome inside.”');
    assert.equal(factCalls(page).length, 2, 'the two lists only');
    // A failure: under the field, the text kept.
    const LIST = /\/api\/v2\/facts$/;
    await page.route(LIST, (r) => (r.method === 'POST' ? { status: 500, body: { error: 'boom' } } : null));
    await click(page, '.facts-add-button');
    await shows(page, (c) => document.querySelector(`${c} #facts-card-add-error`).textContent, 'the failure');
    assert.deepEqual([await q(page, '#facts-card-add-error'), (await field()).slice(0, 2)], ["Couldn't add the fact. Your text is still here.", ['The price of a set lunch is £14', true]]);
    page.unroute(LIST);
    await click(page, '.facts-add-button');
    await shows(page, (c) => document.querySelector(`${c} li.facts-item`), 'the fact');
    assert.deepEqual(writes(page).slice(-1), [['POST', '/facts', { fact: { title: 'The price of a set lunch is £14', description: '', place_id: NED } }]]);
    // The form again: reset; Cancel (and Esc) fold it and keep what was typed.
    await click(page, '.facts-add-open');
    assert.equal(await q(page, '.facts-add-example'), 'Clear: “Dogs are welcome inside.” Too vague: “Best seats.”');
    await page.type('#facts-card-add-title', 'Half a thought');
    await page.press('Escape');
    assert.deepEqual([await q(page, 'form.facts-add'), await on(page, '.facts-add-open', 'aria-expanded'), (await focus(page)).includes('facts-add-open')], [null, 'false', true], 'Esc folds the form, not the panel');
    await page.press('Enter');
    assert.deepEqual((await field()).slice(0, 2), ['Half a thought', true]);
    await click(page, '.facts-add-cancel');
    assert.equal(await q(page, 'form.facts-add'), null);
    assert.equal(writes(page).length, 2);
    assertNoJsErrors(page);
  });

  test('the workspace: the page under it keeps its boxes and its scroll, shows nothing and takes no focus; Close gives the focus back; a reading dialog from the menu opens over it and returns its focus; print is untouched', { skip: GATED, timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(t, { open: false });
    await page.evaluate(() => window.scrollTo(0, 120));
    const boxes = () => page.evaluate(() => [scrollY, ...['h1', '.header', '.chart-area', '.footer'].map((x) => { const r = document.querySelector(x)?.getBoundingClientRect(); return r ? [r.left, r.top, r.width, r.height].map(Math.round) : null; })]);
    const before = await boxes();
    await page.evaluate((x) => document.querySelector(x).click(), TOGGLE);
    await sleep(300);
    assert.deepEqual(await boxes(), before, 'nothing under it moved');
    const under = await page.evaluate(() => {
      const seen = [...document.querySelectorAll('.app > :not(.side), .app > :not(.side) *')].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
      const link = document.querySelector('.header a, .header button');
      link.focus();
      return [seen.length, document.activeElement === link];
    });
    assert.deepEqual(under, [0, false]);
    await page.send('Emulation.setEmulatedMedia', { media: 'print' });
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.app > :not(.side)')).visibility), 'visible', 'print');
    await page.send('Emulation.setEmulatedMedia', { media: '' });
    await click(page, '.suggest-close');
    assert.deepEqual([await boxes(), await page.evaluate((x) => document.activeElement === document.querySelector(x), TOGGLE)], [before, true]);
    // The panel's head names the business.
    await page.click(TOGGLE);
    assert.equal(await page.evaluate((c) => document.querySelector(`${c} .facts-panel-title`).textContent, CARD), 'Facts about your business · The Ned');
    await page.click('button.side-item[data-insight="summary"]');
    await page.waitFor(() => document.querySelector('dialog[open]'), { message: 'the reading dialog' });
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('dialog[open]')).visibility), 'visible');
    await page.press('Escape');
    await page.waitFor(() => !document.querySelector('dialog[open]'), { message: 'closed' });
    assert.equal(await page.evaluate(() => document.activeElement?.dataset?.insight), 'summary');
    assertNoJsErrors(page);
  });

  test('FACTS_PLACE \'panel\' gives the placement of 29 Nov back: the third item, the 360px panel beside the menu, the page moved right and shown; the same inside, and nothing wider than the panel', { skip: GATED, timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(t, { place: 'panel' });
    const look = await page.evaluate((c) => {
      const b = document.querySelector(`${c} .suggest-body`);
      const r = b.getBoundingClientRect();
      return [[...document.querySelectorAll('aside.side .side-group-business > *')].map((e) => e.className), Math.round(r.left), Math.round(r.width),
        getComputedStyle(document.querySelector('.app > :not(.side)')).visibility, b.querySelector('.facts-now').textContent,
        [...b.querySelectorAll('*')].filter((e) => e.getClientRects().length && e.getBoundingClientRect().right > r.right + 1).length];
    }, CARD);
    assert.deepEqual(look, [['side-group-title', 'suggest-card-slot', 'web-card-slot', 'facts-card-slot'], 200, 360, 'visible', '3 answers to check', 0]);
    await click(page, '.facts-add-open');
    await click(page, '.facts-how');
    assert.equal(await page.evaluate((c) => { const b = document.querySelector(`${c} .suggest-body`); return b.scrollWidth <= b.clientWidth; }, CARD), true);
    assertNoJsErrors(page);
  });

  test('marking: "Go to the next answer" opens the fact and takes the focus to the assistant; the last mark of a fact says so and offers the next fact (Next opens it, the focus on its answer); facts never fold or change places by themselves; the overview ends with what is marked and one answer still awaited', { skip: GATED, timeout: TEST_TIMEOUT * 2 }, async (t) => {
    const { page } = await ned(t);
    assert.deepEqual(await folds(page), [[3, true], [2, false], [1, false]]);
    assert.equal(await q(page, '.facts-now-notes'), 'Waiting for 1 more answer.');
    await click(page, '[data-fk="fact-3"]');
    assert.deepEqual(await folds(page), [[3, false], [2, false], [1, false]], 'folded by the owner');
    await click(page, '.facts-go');
    const roof = await page.evaluate((c) => Number(document.querySelector(`${c} li[data-fact="3"] li[data-check]`).dataset.check), CARD);
    assert.deepEqual([await folds(page), await focus(page)], [[[3, true], [2, false], [1, false]], `who-${roof}`]);
    await click(page, `[data-fk="correct-${roof}"]`);
    await shows(page, (c, k) => document.querySelector(`${c} [data-fk="change-${k}"]`), 'marked', roof);
    assert.equal(await q(page, 'li[data-fact="3"] .facts-fact-done'), null, 'Claude is still awaited');
    assert.equal(await q(page, '.facts-now'), '2 answers to check');
    await click(page, '.facts-go');
    const [a, b] = await page.evaluate((c) => [...document.querySelectorAll(`${c} li[data-fact="2"] li[data-check]`)].map((x) => Number(x.dataset.check)), CARD);
    assert.equal(await focus(page), `who-${a}`);
    // A fact opened by the owner offers its Next (from the top) while another has something to check.
    await click(page, '[data-fk="fact-1"]');
    assert.equal(await q(page, '[data-fk="next-1"]'), 'Next fact: “Лучшие десерты в округе”');
    await click(page, '[data-fk="next-1"]');
    assert.equal(await focus(page), `who-${a}`);
    await click(page, `[data-fk="correct-${a}"]`);
    await shows(page, (c, k) => document.querySelector(`${c} [data-fk="change-${k}"]`), 'marked', a);
    await click(page, `[data-fk="wrong-${b}"]`);
    await click(page, `[data-fk="send-${b}"]`);
    await shows(page, (c, k) => document.querySelector(`${c} [data-fk="change-${k}"]`), 'marked', b);
    assert.equal(await focus(page), `change-${b}`, 'the focus stays on the mark');
    assert.equal(await q(page, 'li[data-fact="2"] .facts-fact-done-words'), 'Every answer to this fact is marked.');
    assert.equal(await q(page, '[data-fk="next-2"]'), null, 'nothing left to check');
    assert.match(await q(page, 'li[data-fact="2"] .facts-todo'), /^What you can do about a wrong answerSay this fact clearly on your own website and profiles\./);
    assert.deepEqual(await page.evaluate((c) => [...document.querySelectorAll(`${c} .facts-todo`)].map((e) => e.querySelectorAll('a, button').length), CARD), [0, 0], 'one box per fact with a wrong answer, text only');
    assert.deepEqual(await folds(page), [[3, true], [2, true], [1, true]], 'nothing folded or moved by itself');
    assert.deepEqual([await q(page, '.facts-now'), await q(page, '.facts-go')], ['Waiting for answers', null]);
    assert.equal(await q(page, '.facts-now-notes'), 'Nothing more to do now. We do not know how long it takes. You can close this page and come back.');
    assert.deepEqual(await page.evaluate((c) => [...document.querySelectorAll(`${c} .suggest-body button.button:not(.button-secondary)`)].filter((x) => x.getClientRects().length).map((x) => x.textContent), CARD), ['Add a fact'], 'one filled button');
    assertNoJsErrors(page);
  });

  test('done: every answer here is marked, with the numbers; news (a check\'s answer, said once) keeps what the owner is doing — the text and the caret of the form and of the note, the folds, the panel\'s scroll', { skip: GATED, timeout: TEST_TIMEOUT * 2 }, async (t) => {
    const { page } = await ned(t, { env: STEPS });
    const [gpt, claude] = await addAnswered(page);
    await click(page, `[data-fk="correct-${gpt}"]`);
    await shows(page, (c, k) => document.querySelector(`${c} [data-fk="change-${k}"]`), 'marked', gpt);
    await click(page, `[data-fk="wrong-${claude}"]`);
    await click(page, `[data-fk="send-${claude}"]`);
    await shows(page, (c, k) => document.querySelector(`${c} [data-fk="change-${k}"]`), 'marked', claude);
    assert.deepEqual([await q(page, '.facts-now'), await q(page, '.facts-now-notes'), await q(page, '.facts-fact-status')],
      ['Done for now. Every answer here is marked: 1 correct, 1 wrong.', 'Something new or changed? Add a fact.', ' · , marked: 1 correct, 1 wrong']);
    // A second fact, its answers on the way: the owner types a third, a note open under the first fact's answer.
    await click(page, '.facts-add-open');
    await page.type('#facts-card-add-title', 'Dogs are welcome inside');
    await click(page, '.facts-add-button');
    await shows(page, (c) => document.querySelectorAll(`${c} li.facts-item`).length === 2, 'two facts');
    const before = await folds(page);
    assert.deepEqual(before.map((x) => x[1]), [true, true], 'the new one opened, the other as it was');
    await click(page, `[data-fk="change-${claude}"]`);
    await click(page, `[data-fk="wrong-${claude}"]`);
    await page.type(`#facts-card-comment-${claude}`, 'It added a booking');
    await page.evaluate((k) => document.getElementById(`facts-card-comment-${k}`).setSelectionRange(3, 8), claude);
    // Review of 55-49: the news come above the note being written; the note stays where it is in the window.
    const noteTop = () => page.evaluate((k) => { const a = document.getElementById(`facts-card-comment-${k}`); return Math.round(a.closest('li.facts-answer').getBoundingClientRect().top); }, claude);
    await page.evaluate((k) => document.getElementById(`facts-card-comment-${k}`).scrollIntoView({ block: 'center' }), claude);
    const at = await noteTop();
    for (let i = 0; i < 2; i++) await tick(page);
    assert.equal(await page.evaluate(() => document.querySelector('aside.side > p[role="status"]').textContent), 'Facts: 1 new answer to check.');
    assert.deepEqual(await page.evaluate((k) => { const a = document.getElementById(`facts-card-comment-${k}`); return [a.value, document.activeElement === a, a.selectionStart, a.selectionEnd]; }, claude), ['It added a booking', true, 3, 8]);
    assert.ok(Math.abs(await noteTop() - at) <= 1, 'the note where it was');
    assert.deepEqual(await folds(page), before);
    await click(page, '.facts-add-open');
    await page.type('#facts-card-add-title', 'Step-free entrance');
    await page.evaluate(() => document.getElementById('facts-card-add-title').setSelectionRange(2, 4));
    for (let i = 0; i < 2; i++) await tick(page);
    assert.deepEqual(await page.evaluate(() => { const f = document.getElementById('facts-card-add-title'); return [f.value, document.activeElement === f, f.selectionStart, f.selectionEnd]; }), ['Step-free entrance', true, 2, 4]);
    assertNoJsErrors(page);
  });

  test('heights: the first visit at 1440 × 900 and 1280 × 900 shows "Add and ask AI" whole, at 1024 × 900 and 390 × 900 (the panel scrolled to its item) the fact field; below 1024px the example stands behind "See a made-up example"', { skip: GATED, timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(t, { env: STEPS });
    const bottom = (sel) => page.evaluate((c, x) => Math.ceil(document.querySelector(`${c} ${x}`).getBoundingClientRect().bottom), CARD, sel);
    for (const w of [1440, 1280]) {
      await page.setViewport(w, 900, false);
      await sleep(200);
      assert.ok(await bottom('.facts-add-button') <= 900, `the button at ${w}`);
    }
    await page.setViewport(1024, 900, false);
    await sleep(200);
    assert.ok(await bottom('#facts-card-add-title') <= 900, 'the field at 1024');
    assert.equal(await q(page, '.facts-example-show'), null);
    await page.setViewport(390, 900, true);
    await sleep(200);
    await page.evaluate((x) => { document.querySelector('.side-toggle').getAttribute('aria-expanded') === 'false' && document.querySelector('.side-toggle').click(); document.querySelector(x).scrollIntoView({ block: 'start' }); }, TOGGLE);
    await sleep(100);
    assert.ok(await bottom('#facts-card-add-title') <= 900, 'the field on a phone');
    assert.equal(await q(page, 'figure.facts-example'), null, 'folded');
    await click(page, '.facts-example-show');
    assert.equal(await on(page, '.facts-example-show', 'aria-expanded'), 'true');
    assert.match(await q(page, 'figure.facts-example'), /^Made-up example/);
    assertNoJsErrors(page);
  });

  test('widths 1440 to 320, with text spacing too: no sideways scroll, nothing cut; on touch every control of the panel is 44px or more; the fold says the work left', { skip: GATED, timeout: TEST_TIMEOUT * 2 }, async (t) => {
    const { page } = await ned(t, { viewport: { width: 390, height: 844, mobile: true } });
    for (const sel of ['[data-fk="fact-2"]', '[data-fk="fact-1"]', '[data-fk="asked-3"]', '.facts-add-open', '.facts-how', '.facts-example-show']) await click(page, sel);
    const check = () => page.evaluate((c) => {
      const b = document.querySelector(`${c} .suggest-body`);
      const r = b.getBoundingClientRect();
      const shown = (e) => e.getClientRects().length > 0;
      return {
        page: document.documentElement.scrollWidth <= innerWidth,
        wide: [...b.querySelectorAll('*')].filter((e) => shown(e) && !e.closest('.md-table') && !e.classList.contains('sr-only') && e.getBoundingClientRect().right > r.right + 1).map((e) => e.className).slice(0, 3),
        low: [...b.querySelectorAll('button, input, textarea')].filter((e) => shown(e) && e.getBoundingClientRect().height < 43.5).map((e) => [e.className, Math.round(e.getBoundingClientRect().height)]).slice(0, 5),
      };
    }, CARD);
    for (const [w, h, mobile] of [[390, 844, true], [320, 640, true], [768, 1024, true], [1024, 768, false], [1280, 900, false], [1440, 900, false]]) {
      await page.setViewport(w, h, mobile);
      await sleep(250);
      const look = await check();
      assert.deepEqual([look.page, look.wide, mobile ? look.low : []], [true, [], []], `at ${w}`);
    }
    await page.setViewport(320, 640, true);
    await page.evaluate((c) => { for (const e of document.querySelectorAll(`${c}, ${c} *`)) { e.style.letterSpacing = '0.12em'; e.style.wordSpacing = '0.16em'; e.style.lineHeight = '1.5'; } }, CARD);
    await sleep(150);
    const spaced = await check();
    assert.deepEqual([spaced.page, spaced.wide], [true, []], 'text spacing at 320');
    assert.equal(await page.evaluate(() => document.querySelector('aside.side').classList.contains('is-many')), true);
    assertNoJsErrors(page);
  });

  // The review of 55-49 (1 Dec 2026), one test a finding.
  const inView = (page, sel) => page.evaluate((c, x) => {
    const r = document.querySelector(`${c} ${x}`)?.getBoundingClientRect();
    return !!r && r.height > 0 && r.top >= -1 && r.bottom <= innerHeight + 1;
  }, CARD, sel);
  const slow = (ms, result) => async () => { await sleep(ms); return result; };

  test('review: after "Add and ask AI" and after Cancel the words that say what happened and the press are in the window (320, 390, 768), without a scroll of the owner\'s', { skip: GATED, timeout: TEST_TIMEOUT * 2 }, async (t) => {
    for (const [width, height] of [[390, 844], [320, 700], [768, 1024]]) {
      const { page } = await ned(t, { env: STEPS, viewport: { width, height } });
      for (const title of [T1, 'Dogs are welcome inside']) {
        if (title !== T1) await click(page, '.facts-add-open');
        await page.type('#facts-card-add-title', title);
        await click(page, '.facts-add-button');
        await shows(page, (c, x) => [...document.querySelectorAll(`${c} .facts-fact-name`)].some((e) => e.textContent === x), 'the fact', title);
        await sleep(150);
        for (const sel of ['.facts-status', '.facts-now', '.facts-add-open', '.facts-fact-head']) assert.equal(await inView(page, sel), true, `${width}: ${sel} after "${title}"`);
        assert.match(await focus(page), /facts-add-open/);
      }
      await click(page, '.facts-add-open');
      await click(page, '.facts-add-cancel');
      for (const sel of ['.facts-now', '.facts-add-open']) assert.equal(await inView(page, sel), true, `${width}: ${sel} after Cancel`);
      assertNoJsErrors(page);
    }
  });

  test('review: Esc while an add is on its way does not fold the form; its failure is said under the field', { skip: GATED, timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(t);
    await click(page, '.facts-add-open');
    await page.type('#facts-card-add-title', 'Kitchen open until ten');
    await page.route(/\/api\/v2\/facts$/, async (req) => (req.method === 'POST' ? slow(500, { status: 500, body: '{}' })() : null));
    await click(page, '.facts-add-button');
    await sleep(100);
    await page.press('Escape');
    assert.equal(await q(page, '.facts-add-button'), 'Adding…');
    await shows(page, (c) => document.querySelector(`${c} form.facts-add .facts-error`)?.textContent, 'the failure');
    assert.equal(await q(page, 'form.facts-add .facts-error'), "Couldn't add the fact. Your text is still here.");
    assert.equal(await page.evaluate(() => document.getElementById('facts-card-add-title').value), 'Kitchen open until ten');
  });

  test('review: the status line is never taken out of the page, nor the add form while the owner types in it (an add, the news, the window\'s end, a look)', { skip: GATED, timeout: TEST_TIMEOUT * 2 }, async (t) => {
    const { page } = await ned(t, { env: STEPS });
    await page.evaluate((c) => {
      window.__out = [];
      new MutationObserver((ms) => { for (const m of ms) for (const n of m.removedNodes) if (n.nodeType === 1) window.__out.push(n.className); }).observe(document.querySelector(`${c} .suggest-body`), { childList: true, subtree: true });
    }, CARD);
    await page.type('#facts-card-add-title', T1);
    await click(page, '.facts-add-button');
    await shows(page, (c) => document.querySelector(`${c} li.facts-item`), 'the fact');
    assert.match(await q(page, '.facts-status'), /^Added “We are open until midnight on Fridays”\. Each AI assistant will be asked automatically\.$/);
    await click(page, '.facts-add-open');
    await page.type('#facts-card-add-title', 'Dogs');
    await page.evaluate(() => { window.__out = window.__out.filter((x) => x.includes('facts-status')); });
    await tick(page);
    await tick(page);
    await advance(page, 5 * 60 * 1000);
    await sleep(300);
    assert.deepEqual(await page.evaluate(() => window.__out.filter((x) => /facts-status|facts-add\b/.test(x))), []);
    assert.equal(await page.evaluate(() => document.activeElement?.id), 'facts-card-add-title');
  });

  test('review: "Look for new answers" pressed while the page\'s own check is on its way is answered by it — one request, its words said; its failure too', { skip: GATED, timeout: TEST_TIMEOUT * 2 }, async (t) => {
    const { page } = await ned(t);
    const LIST = /\/api\/v2\/fact_checkings$/;
    await advance(page, 5 * 60 * 1000 + EVERY);
    await shows(page, (c) => document.querySelector(`${c} .facts-foot`)?.isConnected, 'the line');
    await sleep(300);
    const rows = await page.evaluate(async () => { const r = await fetch('/api/v2/fact_checkings', { headers: { Authorization: `Bearer ${decodeURIComponent(document.cookie.match(/air_jwt=([^;]+)/)[1])}` } }); return r.ok ? r.text() : null; });
    for (const fails of [false, true]) {
      await page.route(LIST, slow(700, fails ? { status: 500, body: '{}' } : { status: 200, body: rows }));
      const n = reads(page);
      await advance(page, 60 * 1000);
      await until(() => reads(page) === n + 1, 'the page\'s own check');
      await click(page, '.facts-check');
      await sleep(1100);
      page.unroute(LIST);
      assert.equal(reads(page), n + 1, 'one request');
      if (fails) assert.equal(await q(page, '.facts-check-error'), "Couldn't load your facts.");
      else {
        assert.equal(await q(page, '.facts-looked'), 'No new answers yet.');
        assert.equal(await focus(page), 'facts-looked');
        await advance(page, 5 * 60 * 1000 + EVERY);
        await shows(page, (c) => document.querySelector(`${c} .facts-foot`)?.isConnected, 'the line again');
        await sleep(300);
      }
    }
  });

  test('review: each fact keeps its own editor — Edit or Delete of another fact, and a fold, leave what was typed', { skip: GATED, timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(t);
    const n = writes(page).length;
    await click(page, '[data-fk="edit-3"]');
    await page.type('[data-fk="edit-title-3"]', 'TYPED');
    await click(page, '[data-fk="fact-3"]');
    await click(page, '[data-fk="fact-2"]');
    await click(page, '[data-fk="edit-2"]');
    await page.type('[data-fk="edit-title-2"]', 'TOO');
    await click(page, '[data-fk="fact-1"]');
    await click(page, '[data-fk="delete-1"]');
    await click(page, '[data-fk="delete-no-1"]');
    await click(page, '[data-fk="fact-3"]');
    assert.deepEqual(await page.evaluate(() => [3, 2].map((i) => document.querySelector(`[data-fk="edit-title-${i}"]`)?.value)), ['TYPED', 'TOO']);
    await page.evaluate(() => document.querySelector('[data-fk="edit-title-2"]').focus());
    await page.press('Escape');
    assert.equal(await focus(page), 'edit-2');
    assert.equal(await page.evaluate(() => document.querySelector('[data-fk="edit-title-3"]').value), 'TYPED', 'the other editor stays');
    assert.equal(writes(page).length, n);
  });

  test('review: a delete or an edit that fails inside a folded fact opens it, its words in an alert', { skip: GATED, timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(t);
    await page.route(/\/api\/v2\/facts\/3$/, slow(500, { status: 500, body: '{}' }));
    await click(page, '[data-fk="delete-3"]');
    await click(page, '[data-fk="delete-yes-3"]');
    await click(page, '[data-fk="fact-3"]');
    await shows(page, (c) => document.querySelector(`${c} li[data-fact="3"] .facts-error`), 'the failure');
    assert.deepEqual([await q(page, 'li[data-fact="3"] .facts-error'), await on(page, 'li[data-fact="3"] .facts-error', 'role')], ["Couldn't delete the fact.", 'alert']);
    await click(page, '[data-fk="delete-no-3"]');
    await click(page, '[data-fk="edit-3"]');
    await page.type('[data-fk="edit-title-3"]', 'Rooftop bar');
    await click(page, '[data-fk="save-3"]');
    await click(page, '[data-fk="fact-3"]');
    await shows(page, (c) => document.querySelector(`${c} li[data-fact="3"] form.facts-edit .facts-error`)?.textContent, 'the failure');
    assert.equal(await q(page, 'li[data-fact="3"] form.facts-edit .facts-error'), "Couldn't save the fact.");
  });

  test('review: marking an answer leaves its place in the window (390 × 844 and 1440 × 700)', { skip: GATED, timeout: TEST_TIMEOUT * 2 }, async (t) => {
    for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 700 }]) {
      const { page } = await ned(t, { env: STEPS, viewport });
      for (const id of await addAnswered(page)) {
        await page.evaluate((c, k) => { const b = document.querySelector(`${c} [data-fk="correct-${k}"]`); b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'center' }); }, CARD, id);
        await sleep(100);
        const top = () => page.evaluate((k) => document.querySelector(`li[data-check="${k}"]`).getBoundingClientRect().top, id);
        const before = await top();
        await page.evaluate((c, k) => document.querySelector(`${c} [data-fk="correct-${k}"]`).click(), CARD, id);
        await shows(page, (c, k) => document.querySelector(`${c} [data-fk="change-${k}"]`), 'marked', id);
        await sleep(200);
        const after = await top();
        assert.ok(Math.abs(after - before) <= 2, `${viewport.width}, answer ${id}: ${before} → ${after}`);
        assert.equal(await inView(page, `[data-fk="change-${id}"]`), true);
      }
    }
  });

  test('review: Change says the mark that stands and can be left by Cancel and by Esc, without a request; Esc after a press on plain text closes the workspace', { skip: GATED, timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await ned(t);
    const n = factCalls(page).length;
    await click(page, '[data-fk="fact-1"]');
    const id = await page.evaluate((c) => [...document.querySelectorAll(`${c} li[data-fact="1"] li[data-check]`)].at(-1).dataset.check, CARD);
    const row = `li[data-check="${id}"]`;
    const marked = await q(page, `${row} .facts-marked`);
    assert.equal(marked, 'Marked wrong · Change');
    for (const leave of ['Cancel', 'Esc']) {
      await click(page, `[data-fk="change-${id}"]`);
      assert.deepEqual([await q(page, `${row} .facts-now-marked`), await focus(page)], ['Now marked wrong.', `correct-${id}`]);
      if (leave === 'Cancel') await click(page, `[data-fk="change-cancel-${id}"]`); else await page.press('Escape');
      assert.deepEqual([await q(page, `${row} .facts-marked`), await focus(page)], [marked, `change-${id}`], leave);
    }
    assert.equal(factCalls(page).length, n);
    await click(page, '.facts-now');
    await page.press('Escape');
    assert.equal(await page.evaluate((c) => document.querySelector(c).classList.contains('is-open'), CARD), false);
    assert.equal(await page.evaluate((c) => document.activeElement === document.querySelector(c), TOGGLE), true);
    assertNoJsErrors(page);
  });
});
