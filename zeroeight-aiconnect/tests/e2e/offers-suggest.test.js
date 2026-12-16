// tz-1.3.0 §A (owner's decision A of 28 Oct 2026): "Suggested from AI answers" on the offers screen
// (/admin/hotels/:id/offers). GET /suggested_offerings?place_id=<this business> goes once the screen's own
// two requests have come (backend's answer to question 85, 11 Nov 2026: the param is required; it is sent only after
// GET /places/:id showed the business is the user's — tests/e2e/suggest-per-place.test.js); "Add" sends one
// POST /offerings at once (not with Save) and the new offering joins the list ticked, so Save never sends it again.
// Data: the mock's The Ned (company 2, place 12): offerings "Dog-friendly" and "Rooftop bar"; nine suggestions, five
// to show (one linked to "Dog-friendly", one "rooftop bar", an older duplicate title, one with a null title).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, TEST_TIMEOUT } from './fixture.js';
import { apiCalls, signIn, offersDriver, offeringWrites, failOnce, ANALYTICS_PATH } from './ui.js';
import { readSuggest, addBtn, sug, suggestStub, SUGGESTED_RE } from './suggest.js';
import { PHONE } from './wolk.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SEC = 'section.suggest';
const NED = ['Rooftop pool', 'Vaulted bar in the old bank hall', 'Spa and gym', 'Late-night dining', "Members' club"];
const calls = (page) => apiCalls(page).map((c) => `${c.method} ${c.path}`);
const posts = (page) => page.requests.filter((r) => r.method === 'POST' && /\/api\/v2\/offerings$/.test(r.url)).map((r) => r.postData);

// Company 2 signed in (its one business opens its analytics), then The Ned's offers screen; `before(page, mock, token)`
// sets routes first. The request log holds the offers screen's own requests only.
async function nedOffers(fresh, t, { env = {}, viewport, before = null } = {}) {
  const ctx = await fresh(t, { env, ...(viewport ? { viewport } : {}) });
  const { page, mock } = ctx;
  const token = await signIn(ctx, 2);
  if (before) await before(page, mock, token);
  page.requests.length = 0;
  await page.goto(`${mock.base}/admin/hotels/12/offers`);
  await page.waitFor(() => document.querySelector('.own-form:not(.own-rename) input') && !document.querySelector('main > .skeleton'), { message: 'offers screen' });
  return { ...ctx, token, ...offersDriver(page, mock, token, { id: 12 }) };
}
const drawn = (page) => page.waitFor((s) => !document.querySelector(`${s} .loading-line`) && (!document.querySelector('.suggest-slot') || document.querySelector('.suggest-slot').children.length === 0
  || document.querySelector(`${s} li.suggest-item, ${s} .error-block`)), { message: 'suggestions settled' }, SEC);
const addOf = (page, title) => addBtn(page, title, SEC);

e2eSuite('e2e: suggested from AI answers on the offers screen (tz-1.3.0 §A)', (fresh) => {
  test('§A.4 three requests on load (the place, the offerings, then the suggestions of this business, ?place_id=12); §A.3 the section between "Add your own" and the footer: h2, intro, five rows newest first, the AI\'s words verbatim (lang="ru" on Russian), no "Show all" for five; nothing on hover or focus', { timeout: TEST_TIMEOUT }, async (t) => {
    // ANSWERS_RU=1: some argumentation in Russian, as the mock gave it before the backend asked for English (owner, 1 Dec
    // 2026), for the page's lang="ru" on a Russian quote.
    const { page, rows } = await nedOffers(fresh, t, { env: { ANSWERS_RU: '1' } });
    await drawn(page);
    // Build 55-41, step 3 (judgement call 55-41): GET /points (the business's map points, e2e/geo-55-41.test.js) is sent
    // with the suggestions' read, once the screen's own two have come; was "three requests on load".
    assert.deepEqual(calls(page).sort(), ['GET /offerings', 'GET /places/12', 'GET /points', 'GET /suggested_offerings']);
    assert.deepEqual(calls(page).slice(2).sort(), ['GET /points', 'GET /suggested_offerings'], '11 Nov 2026: after the screen\'s own two');
    assert.deepEqual(apiCalls(page, 'GET', /^\/suggested_offerings$/).map((c) => c.query), [{ place_id: '12' }]);
    assert.deepEqual((await rows()).map((r) => r.title), ['Dog-friendly', 'Rooftop bar']);
    const r = await readSuggest(page, SEC);
    assert.deepEqual(r.head, ['H2', 'Suggested from AI answers']);
    assert.equal(r.intro, 'Found in AI answers about The Ned. Add the ones that are true.');
    assert.deepEqual(r.titles, NED);
    assert.deepEqual(r.quotes, [
      ["Об этом сказано: 'The Ned has a rooftop pool with views of St Paul's.'", null],
      ['Guests mention the vaulted bar in the old bank hall.', null],
      ["Об этом сказано: 'Ned's Club Spa с хаммамом и тренажёрным залом'.", 'ru'],
      ['ChatGPT lists several restaurants in the building that stay open until late.', null],
      ['В ответе говорится, что при отеле есть закрытый клуб с отдельными барами и спортзалом.', 'ru'],
    ]);
    assert.deepEqual(r.buttons[2], ['Add', 'false', 'Add “Spa and gym” to what you offer']);
    assert.equal(r.more, null);
    const where = await page.evaluate(() => {
      const kids = [...document.querySelector('main').children];
      const slot = document.querySelector('.suggest-slot');
      const sec = slot.querySelector('section.suggest');
      const cs = getComputedStyle(sec);
      const e = document.createElement('div'); e.style.color = 'var(--hairline-strong)'; document.body.append(e); const hs = getComputedStyle(e).color; e.remove();
      return { before: kids[kids.indexOf(slot) - 1].tagName, after: kids[kids.indexOf(slot) + 1].className, labelled: sec.getAttribute('aria-labelledby'),
        rule: cs.borderTopColor === hs, top: cs.marginTop };
    });
    assert.deepEqual(where, { before: 'FIELDSET', after: 'footer', labelled: 'suggest-title', rule: true, top: '32px' });
    page.requests.length = 0;
    await page.evaluate((s) => {
      for (const b of document.querySelectorAll(`${s} button`)) {
        for (const type of ['pointerover', 'mouseover', 'mouseenter', 'mousemove']) b.dispatchEvent(new MouseEvent(type, { bubbles: true }));
        b.focus();
      }
    }, SEC);
    await sleep(200);
    assert.deepEqual(calls(page), [], 'hover and focus send nothing');
    assertNoJsErrors(page);
  });

  test('§A.4 nothing to suggest (none, or all filtered): no section at all; a failure: the section with "Couldn\'t load suggestions." and Try again (one GET), the screen and its footer as usual', { timeout: TEST_TIMEOUT }, async (t) => {
    let { page, rows } = await nedOffers(fresh, t, { env: { SUGGESTED: 'empty' } });
    await drawn(page);
    assert.deepEqual([await page.evaluate(() => [!!document.querySelector('section.suggest'), document.querySelector('.suggest-slot').childElementCount]), (await rows()).length], [[false, 0], 2]);
    ({ page } = await nedOffers(fresh, t, { before: (p) => p.route(SUGGESTED_RE, () => ({ status: 200, body: [
      sug(1, 'ROOFTOP BAR', 'Same as an offer.', 20, { place_id: 12 }), sug(2, 'Dogs', 'Linked.', 20, { offering_id: 1 }), sug(3, 'Pool', 'Other place.', 20, { place_id: 13 }),
    ] })) }));
    await drawn(page);
    assert.equal(await page.evaluate(() => !!document.querySelector('section.suggest')), false);
    let addOwn;
    ({ page, add: addOwn } = await nedOffers(fresh, t, { before: (p) => failOnce(p, SUGGESTED_RE, 'GET') }));
    await drawn(page);
    let r = await readSuggest(page, SEC);
    assert.deepEqual([r.head[1], r.error, r.titles], ['Suggested from AI answers', "Couldn't load suggestions.", []]);
    assert.deepEqual(await page.evaluate(() => [document.querySelector('.actions button.button').textContent, document.querySelectorAll('label.check-row').length]), ['Save and continue', 2]);
    // A change of the list redraws the rows, not the error (its Try again keeps its place and the focus).
    await page.evaluate((s) => { document.querySelector(`${s} .error-block`).dataset.mark = 'kept'; }, SEC);
    await addOwn('Sauna');
    assert.equal(await page.evaluate((s) => document.querySelector(`${s} .error-block`)?.dataset.mark, SEC), 'kept');
    page.requests.length = 0;
    await page.click(`${SEC} .error-block button`);
    await page.waitFor((s) => document.querySelector(`${s} li.suggest-item`), { message: 'rows after Try again' }, SEC);
    assert.deepEqual(calls(page), ['GET /suggested_offerings']);
    assert.deepEqual(apiCalls(page, 'GET', /^\/suggested_offerings$/).map((c) => c.query), [{ place_id: '12' }], 'Try again asks for this business');
    r = await readSuggest(page, SEC);
    assert.deepEqual([r.error, r.titles.length], [null, 5]);
    assertNoJsErrors(page);
  });

  test('§A.4 Add: one POST {title, place_id} at once; while it is on its way Save and the other Adds wait; the reply\'s record joins the list ticked (no GET), the row reads Added with the focus on it; Save then sends nothing for it', { timeout: TEST_TIMEOUT }, async (t) => {
    let release;
    const gate = new Promise((r) => { release = r; });
    const { page, rows, counter, saveButton, titles, save, waitAnalytics } = await nedOffers(fresh, t, {
      before: (p) => p.route(/\/api\/v2\/offerings$/, async (req) => { if (req.method === 'POST') await gate; return null; }),
    });
    await drawn(page);
    page.requests.length = 0;
    await page.click(await addOf(page, 'Spa and gym'));
    await page.waitFor((s) => [...document.querySelectorAll(`${s} button.suggest-add`)].some((b) => b.textContent === 'Adding…'), { message: 'adding' }, SEC);
    let r = await readSuggest(page, SEC);
    assert.deepEqual(r.buttons.map((b) => b.slice(0, 2)), [['Add', 'true'], ['Add', 'true'], ['Adding…', 'true'], ['Add', 'true'], ['Add', 'true']]);
    assert.equal((await saveButton()).disabled, true, 'Save waits for the POST');
    await page.evaluate((s) => document.querySelector(`${s} li.suggest-item:first-child button`).click(), SEC);
    await sleep(150);
    assert.equal(posts(page).length, 1, 'one write at a time');
    release();
    await page.waitFor((s) => [...document.querySelectorAll(`${s} button.suggest-add`)].some((b) => b.textContent === 'Added'), { message: 'added' }, SEC);
    assert.deepEqual(posts(page), ['{"offering":{"title":"Spa and gym","place_id":12}}']);
    assert.deepEqual(calls(page), ['POST /offerings'], 'the record came back: no GET');
    assert.deepEqual(await rows(), [{ title: 'Dog-friendly', ticked: true }, { title: 'Rooftop bar', ticked: true }, { title: 'Spa and gym', ticked: true }]);
    assert.equal(await counter(), '3 selected');
    r = await readSuggest(page, SEC);
    assert.deepEqual([r.titles, r.buttons[2], r.status, r.focus], [NED, ['Added', 'true', null], '“Spa and gym” is now in your list.', ['Spa and gym', 'Added']]);
    assert.deepEqual(r.buttons.filter((b, i) => i !== 2).map((b) => b[1]), ['false', 'false', 'false', 'false']);
    assert.equal((await saveButton()).disabled, false);
    page.requests.length = 0;
    await save();
    await waitAnalytics();
    assert.deepEqual(offeringWrites(page), [], 'Save sends nothing for it');
    assert.deepEqual(await titles(), ['Dog-friendly', 'Rooftop bar', 'Spa and gym']);
    assertNoJsErrors(page);
  });

  test('§A.4 while Save is on its way every Add is aria-disabled and a press sends nothing', { timeout: TEST_TIMEOUT }, async (t) => {
    let release;
    const gate = new Promise((r) => { release = r; });
    const { page, tick, save, waitAnalytics, titles } = await nedOffers(fresh, t, {
      before: (p) => p.route(/\/api\/v2\/offerings\/\d+$/, async (req) => { if (req.method === 'DELETE') await gate; return null; }),
    });
    await drawn(page);
    await tick('Rooftop bar');
    page.requests.length = 0;
    await save();
    await page.waitFor(() => /^Saving/.test(document.querySelector('.actions button.button').textContent), { message: 'saving' });
    const r = await readSuggest(page, SEC);
    assert.deepEqual(r.buttons.map((b) => b[1]), ['true', 'true', 'true', 'true', 'true']);
    await page.evaluate((s) => document.querySelector(`${s} li.suggest-item:first-child button`).click(), SEC);
    await sleep(150);
    assert.deepEqual(posts(page), []);
    release();
    await waitAnalytics();
    assert.deepEqual(await titles(), ['Dog-friendly']);
    assertNoJsErrors(page);
  });

  test('§A.4 a reply without the record: one GET /offerings and the list reconciled (the row ticked, Save sends nothing); that GET failing: no row, "was added. It will show in your list when you reload the page."; a 422: the message at the row, the focus on it', { timeout: TEST_TIMEOUT }, async (t) => {
    let { page, rows, save, waitAnalytics, titles } = await nedOffers(fresh, t, {
      before: (p, mock, token) => p.route(/\/api\/v2\/offerings$/, async (req) => {
        if (req.method !== 'POST') return null;
        await mock.api('POST', '/offerings', { token, body: JSON.parse(req.postData) });
        return { status: 201, body: {} };
      }),
    });
    await drawn(page);
    page.requests.length = 0;
    await page.click(await addOf(page, 'Rooftop pool'));
    await page.waitFor(() => document.querySelectorAll('label.check-row').length === 3, { message: 'reconciled' });
    assert.deepEqual(calls(page), ['POST /offerings', 'GET /offerings']);
    assert.deepEqual((await rows()).at(-1), { title: 'Rooftop pool', ticked: true });
    let r = await readSuggest(page, SEC);
    assert.deepEqual([r.buttons[0], r.status], [['Added', 'true', null], '“Rooftop pool” is now in your list.']);
    page.requests.length = 0;
    await save();
    await waitAnalytics();
    assert.deepEqual(offeringWrites(page), []);
    assert.deepEqual(await titles(), ['Dog-friendly', 'Rooftop bar', 'Rooftop pool']);
    // The GET after it fails.
    ({ page, rows } = await nedOffers(fresh, t, {
      before: (p) => {
        let posted = false;
        return p.route(/\/api\/v2\/offerings$/, (req) => {
          if (req.method === 'POST') { posted = true; return { status: 201, body: {} }; }
          return posted ? { status: 500, body: {} } : null;
        });
      },
    }));
    await drawn(page);
    page.requests.length = 0;
    await page.click(await addOf(page, 'Rooftop pool'));
    await page.waitFor((s) => document.querySelector(`${s} .suggest-status`).textContent !== '', { message: 'status' }, SEC);
    r = await readSuggest(page, SEC);
    assert.deepEqual([r.buttons[0], r.status], [['Added', 'true', null], '“Rooftop pool” was added. It will show in your list when you reload the page.']);
    assert.deepEqual(calls(page), ['POST /offerings', 'GET /offerings']);
    assert.deepEqual((await rows()).map((x) => x.title), ['Dog-friendly', 'Rooftop bar'], 'no row: Save would send it twice');
    assert.equal(await page.evaluate(() => document.querySelector('.actions button.button').disabled), false);
    // A 422.
    ({ page } = await nedOffers(fresh, t, {
      before: (p) => p.route(/\/api\/v2\/offerings$/, (req) => (req.method === 'POST' ? { status: 422, body: { errors: { title: ['has already been taken'] } } } : null)),
    }));
    await drawn(page);
    page.requests.length = 0;
    await page.click(await addOf(page, 'Spa and gym'));
    await page.waitFor((s) => document.querySelector(`${s} .suggest-error:not([hidden])`), { message: 'refused' }, SEC);
    r = await readSuggest(page, SEC);
    assert.deepEqual([r.errors[2], r.buttons[2], r.focus], ['Title has already been taken', null, ['Spa and gym', 'Title has already been taken']]);
    assert.deepEqual(calls(page), ['POST /offerings']);
    assertNoJsErrors(page);
  });

  test('§A.4 a title typed into "Add your own" (any case) hides its suggestion; more than six: "Show all 8", the focus on the seventh Add; phone 375: Add on the right of the title, the quote under them, 44px targets, no sideways scroll', { timeout: TEST_TIMEOUT }, async (t) => {
    let { page, add } = await nedOffers(fresh, t);
    await drawn(page);
    await add('spa AND gym');
    assert.deepEqual((await readSuggest(page, SEC)).titles, NED.filter((x) => x !== 'Spa and gym'));
    const EIGHT = Array.from({ length: 8 }, (_, i) => sug(i + 1, `Idea ${i + 1}`, i % 2 ? 'Said in English.' : 'Сказано по-русски.', 20 - i));
    ({ page } = await nedOffers(fresh, t, { viewport: PHONE, before: (p) => p.route(SUGGESTED_RE, () => ({ status: 200, body: EIGHT })) }));
    await drawn(page);
    let r = await readSuggest(page, SEC);
    assert.deepEqual([r.titles, r.more], [EIGHT.slice(0, 6).map((x) => x.title), 'Show all 8']);
    page.requests.length = 0;
    await page.click(`${SEC} .suggest-more`);
    r = await readSuggest(page, SEC);
    assert.deepEqual([r.titles.length, r.more, r.focus], [8, null, ['Idea 7', 'Add']]);
    assert.deepEqual(calls(page), []);
    const geo = await page.evaluate((s) => {
      const li = document.querySelector(`${s} li.suggest-item`);
      const b = li.querySelector('button').getBoundingClientRect(), t = li.querySelector('.suggest-title').getBoundingClientRect(), q = li.querySelector('.suggest-quote').getBoundingClientRect();
      return { wide: document.documentElement.scrollWidth <= 375, beside: b.top < t.bottom && b.left >= t.right, under: q.top >= Math.max(b.bottom, t.bottom),
        tap: [...document.querySelectorAll(`${s} button`)].every((x) => x.getBoundingClientRect().height >= 44) };
    }, SEC);
    assert.deepEqual(geo, { wide: true, beside: true, under: true, tap: true });
    assertNoJsErrors(page);
  });

  // ---- review C3 (29 Oct 2026): each test below fails on the build before the fixes (baseline-55-25, FRONT_DIR).

  test('review C3 F2: a rename open with new text typed survives a suggestion\'s Add (and the reconcile after a reply without a record); the focus stays on the pressed row', { timeout: TEST_TIMEOUT }, async (t) => {
    let bare = false;
    const { page } = await nedOffers(fresh, t, {
      before: (p) => p.route(/\/api\/v2\/offerings$/, async (req) => {
        if (req.method !== 'POST' || !bare) return null;
        return { status: 201, body: {} }; // no record: the screen reads GET /offerings again
      }),
    });
    await drawn(page);
    const renameDog = async (typed) => {
      await page.evaluate(() => [...document.querySelectorAll('.check-row')].find((r) => r.textContent.includes('Dog-friendly')).querySelector('.row-action').click());
      await page.waitFor(() => document.querySelector('form.own-rename input'), { message: 'rename open' });
      await page.evaluate(() => { const i = document.querySelector('form.own-rename input'); i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); });
      await page.type('form.own-rename input', typed);
    };
    const read = () => page.evaluate(() => {
      const ae = document.activeElement;
      return { rename: document.querySelector('form.own-rename input')?.value ?? null,
        focus: ae?.closest?.('li.suggest-item') ? [ae.closest('li.suggest-item').querySelector('.suggest-title').textContent, ae.textContent] : ae?.tagName };
    });
    await renameDog('Dog friendly rooms');
    await page.click(await addOf(page, 'Spa and gym'));
    await page.waitFor((s) => document.querySelector(`${s} .suggest-status`)?.textContent, { message: 'added' }, SEC);
    await sleep(100);
    assert.deepEqual(await read(), { rename: 'Dog friendly rooms', focus: ['Spa and gym', 'Added'] });
    // A reply without a record: GET /offerings, reconcile, the list drawn again; the rename still holds its text.
    bare = true;
    await page.click(await addOf(page, 'Late-night dining'));
    await page.waitFor((s) => /Late-night dining/.test(document.querySelector(`${s} .suggest-status`)?.textContent || ''), { message: 'added 2' }, SEC);
    await sleep(100);
    assert.deepEqual(await read(), { rename: 'Dog friendly rooms', focus: ['Late-night dining', 'Added'] });
    // Typing in the rename while the list is drawn again keeps the focus and the caret in the field.
    await page.click('form.own-rename input');
    await page.press('End');
    bare = false;
    await page.evaluate((s) => { const b = [...document.querySelectorAll(`${s} li.suggest-item`)].find((li) => li.querySelector('.suggest-title').textContent === 'Rooftop pool').querySelector('button'); b.click(); document.querySelector('form.own-rename input').focus(); }, SEC);
    await page.waitFor((s) => /Rooftop pool/.test(document.querySelector(`${s} .suggest-status`)?.textContent || ''), { message: 'added 3' }, SEC);
    await page.type('form.own-rename input', '!');
    assert.equal((await read()).rename, 'Dog friendly rooms!');
    assertNoJsErrors(page);
  });

  test('review C3 UX-F2/UX-F3/UX-F4/L3: the title is the row\'s strongest line, the quote italic serif 15px in --ink-2 with its line breaks kept, the intro 14px; "Added" has no frame; the status line sits under the pressed row', { timeout: TEST_TIMEOUT }, async (t) => {
    const rows = [
      { id: 1, base_response_id: 1, offering_id: null, place_id: 12, prompt_id: 1, response_id: 2, argumentation: 'Об этом сказано:\n«Бассейн на крыше».', comments: null, created_at: '2026-10-27T09:00:00Z', title: 'Rooftop pool', updated_at: '2026-10-27T09:00:00Z' },
      { id: 2, base_response_id: 1, offering_id: null, place_id: 12, prompt_id: 1, response_id: 2, argumentation: 'Guests mention the spa.', comments: null, created_at: '2026-10-26T09:00:00Z', title: 'Spa and gym', updated_at: '2026-10-26T09:00:00Z' },
      { id: 3, base_response_id: 1, offering_id: null, place_id: 12, prompt_id: 1, response_id: 2, argumentation: 'A long line.', comments: null, created_at: '2026-10-25T09:00:00Z', title: 'Late-night dining', updated_at: '2026-10-25T09:00:00Z' },
    ];
    const { page } = await nedOffers(fresh, t, { before: (p) => p.route(SUGGESTED_RE, () => ({ status: 200, body: rows })) });
    await drawn(page);
    const look = await page.evaluate((s) => {
      const sec = document.querySelector(s);
      const cs = (el) => getComputedStyle(el);
      const ti = cs(sec.querySelector('.suggest-title')), qu = cs(sec.querySelector('.suggest-quote')), intro = cs(sec.querySelector('.suggest-intro'));
      return { title: [ti.fontWeight, ti.fontSize, ti.fontStyle], quote: [qu.fontSize, qu.fontStyle, qu.color, qu.whiteSpace], intro: [intro.fontSize, intro.lineHeight, intro.color],
        text: sec.querySelector('.suggest-quote').innerText, textContent: sec.querySelector('.suggest-quote').textContent };
    }, SEC);
    assert.deepEqual(look.title, ['600', '16px', 'normal']);
    assert.deepEqual(look.quote, ['15px', 'italic', 'rgb(77, 75, 70)', 'pre-line']);
    assert.ok(parseFloat(look.title[1]) > parseFloat(look.quote[0]), 'the title is larger than the quote');
    assert.deepEqual(look.intro, ['14px', '20px', 'rgb(77, 75, 70)']);
    assert.equal(look.textContent, 'Об этом сказано:\n«Бассейн на крыше».', 'verbatim');
    assert.equal(look.text, 'Об этом сказано:\n«Бассейн на крыше».', 'the line break is shown');
    // Add the second: "Added" without a frame; the status under that row, not at the end of the list.
    await page.click(await addOf(page, 'Spa and gym'));
    await page.waitFor((s) => document.querySelector(`${s} .suggest-status`)?.textContent, { message: 'added' }, SEC);
    const after = await page.evaluate((s) => {
      const lis = [...document.querySelectorAll(`${s} li.suggest-item`)];
      const done = lis[1].querySelector('button'), open = lis[0].querySelector('button');
      const st = document.querySelector(`${s} .suggest-status`);
      return { done: [done.textContent, getComputedStyle(done).borderTopColor, getComputedStyle(done).backgroundColor], open: getComputedStyle(open).borderTopColor,
        statusIn: lis.indexOf(st.closest('li.suggest-item')), statusText: st.textContent, role: st.getAttribute('role'),
        near: st.getBoundingClientRect().top - done.getBoundingClientRect().bottom };
    }, SEC);
    assert.deepEqual(after.done, ['Added', 'rgba(0, 0, 0, 0)', 'rgba(0, 0, 0, 0)']);
    assert.notEqual(after.open, 'rgba(0, 0, 0, 0)', 'an Add keeps its frame');
    assert.deepEqual([after.statusIn, after.statusText, after.role], [1, '“Spa and gym” is now in your list.', 'status']);
    assert.ok(after.near < 120, `close to the pressed button (${after.near}px)`);
    assertNoJsErrors(page);
  });
});
