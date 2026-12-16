// Owner's decision 82 (11 Nov 2026, contract 1.5.0, package P10): the business's website (place param :website_url,
// c:289-293; no column, c:90-96; the sample's "https://hyatt.com", c:601).
// New business form: an optional "Website (optional)" field after the name; POST /places sends website_url only when
// something is typed; "hyatt.com" is shown as "https://hyatt.com" in the field and sent so; anything that is not an
// http(s) address is refused under the field and nothing is sent; a 422 about website_url lands under the field.
// Offers screen: a quiet line under the h1, "Website: <as the server gave it> · Change" or "Add your website"; it opens
// a field with Save that sends ONE PATCH /places/:id {"place": {"website_url": …}} (only it: never the title, the
// category or notes; owner's decision of 11 Nov 2026, evening, on the backend's answer 97), then GET /places/:id, and
// the line shows what that read says; one write at a time with "Save and continue" and the suggestions' Add; no Remove.
// The pure rule: unit/website.test.js.
// Seed: company 2 → "The Ned" (12, category 1, website "https://the-ned.example/"), nine suggestions (five shown).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, uniq, makeJwt, TEST_TIMEOUT } from './fixture.js';
import { apiCalls, until, signIn, pickCategory, offersDriver, OFFERS_PATH, ANALYTICS_PATH } from './ui.js';
import { addBtn } from './suggest.js';
import { PHONE } from './wolk.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PLACES = /\/api\/v2\/places$/;
const PLACE = /\/api\/v2\/places\/\d+$/;
const NED_SITE = 'https://the-ned.example/';
const INVALID = 'Enter a website address, like yourbusiness.co.uk';
// Fix round A of 55-39 (the spec's function "website": "Invalid: … with a 1px #A3161A border"): the field's
// aria-invalid and its border colour (#A3161A while invalid, also while focused; never for a failed save).
const RED = 'rgb(163, 22, 26)';
const fieldMark = (page, sel = '#place-website') => page.evaluate((x) => {
  const el = document.querySelector(x);
  return [el.getAttribute('aria-invalid'), getComputedStyle(el).borderTopColor];
}, sel);
const isRed = async (page, sel) => assert.deepEqual(await fieldMark(page, sel), ['true', RED], `${sel}: the red border`);
const notRed = async (page, sel) => {
  const [inv, color] = await fieldMark(page, sel);
  assert.ok(inv === null && color !== RED, `${sel}: no red border (${inv}, ${color})`);
};

const placePosts = (page) => page.requests.filter((r) => r.method === 'POST' && PLACES.test(new URL(r.url).pathname)).map((r) => JSON.parse(r.postData));
const placeCalls = (page) => apiCalls(page, null, /^\/places(\/\d+)?$/).map((c) => `${c.method} ${c.path}`);
const patches = (page) => page.requests.filter((r) => r.method === 'PATCH' && PLACE.test(new URL(r.url).pathname))
  .map((r) => [new URL(r.url).pathname.replace('/api/v2', ''), JSON.parse(r.postData)]);

// The new business form: the website field, its error, the name error and where the focus is.
const readForm = (page) => page.evaluate(() => {
  const site = document.querySelector('#place-website');
  return {
    value: site?.value ?? null,
    siteError: document.querySelector('#website-error')?.textContent ?? null,
    nameError: document.querySelector('#hotel-error')?.textContent ?? null,
    categoryError: document.querySelector('#category-error')?.textContent ?? null,
    active: document.activeElement?.id || document.activeElement?.tagName,
  };
});
// Company 1 (no businesses yet) on the new business form with a category picked and a name typed.
async function newForm(fresh, t, { viewport } = {}) {
  const ctx = await fresh(t, viewport ? { viewport } : {});
  await ctx.login(1);
  await ctx.page.waitForText('What are we checking?');
  await pickCategory(ctx.page, 'Cafe');
  const title = uniq('Website Cafe');
  await ctx.page.type('#hotel-title', title);
  ctx.page.requests.length = 0;
  return { ...ctx, title };
}
const typeSite = async (page, value, sel = '#place-website') => {
  await page.evaluate((s) => { const el = document.querySelector(s); el.value = ''; el.dispatchEvent(new Event('input', { bubbles: true })); }, sel);
  await page.type(sel, value);
};

// The offers screen's website: the line (its text, its button) or the open field, and the status line.
const readSite = (page) => page.evaluate(() => {
  const box = document.querySelector('main .site');
  if (!box) return null;
  const line = box.querySelector('p.site-line');
  const b = line?.querySelector('button');
  const form = box.querySelector('form.site-form');
  const ae = document.activeElement;
  return {
    line: line ? line.textContent : null,
    button: b ? [b.textContent, b.getAttribute('aria-label'), b.disabled] : null,
    links: box.querySelectorAll('a').length,
    field: form ? {
      value: form.querySelector('input').value,
      type: form.querySelector('input').type,
      label: form.querySelector('input').getAttribute('aria-label'),
      readOnly: form.querySelector('input').readOnly,
      error: form.querySelector('.field-error').textContent,
      describedBy: form.querySelector('input').getAttribute('aria-describedby'),
      save: [form.querySelector('.site-save').textContent, form.querySelector('.site-save').disabled, form.querySelector('.site-save').getAttribute('aria-disabled')],
      cancel: [form.querySelector('.site-cancel').textContent, form.querySelector('.site-cancel').getAttribute('aria-disabled')],
    } : null,
    status: box.querySelector('.site-status').textContent,
    statusRole: box.querySelector('.site-status').getAttribute('role'),
    focus: !ae || ae === document.body ? 'body' : ae.id || [...ae.classList].find((c) => c.startsWith('site-')) || ae.tagName,
  };
});
// Signed in as `company`, then the offers screen of `placeId`; `before(page, mock, token)` sets routes first. The log
// holds the offers screen's own requests only.
async function offers(fresh, t, { company = 2, placeId = 12, viewport, before = null, env = {} } = {}) {
  const ctx = await fresh(t, { env, ...(viewport ? { viewport } : {}) });
  const token = await signIn(ctx, company);
  const id = typeof placeId === 'function' ? await placeId(ctx.mock, token) : placeId;
  if (before) await before(ctx.page, ctx.mock, token, id);
  ctx.page.requests.length = 0;
  await ctx.page.goto(`${ctx.mock.base}/admin/hotels/${id}/offers`);
  await ctx.page.waitFor(() => document.querySelector('.own-form:not(.own-rename) input') && !document.querySelector('main > .skeleton'), { message: 'offers screen' });
  return { ...ctx, token, id, ...offersDriver(ctx.page, ctx.mock, token, { id }) };
}
const openField = async (page) => {
  await page.click('main .site-change');
  await page.waitFor(() => document.activeElement?.id === 'site-input', { message: 'website field open and focused' });
};
const saved = (page) => page.waitFor(() => document.querySelector('main .site-status')?.textContent === 'Website saved.', { message: 'website saved' });

e2eSuite('e2e: the business\'s website (owner\'s decision 82, 11 Nov 2026)', (fresh) => {
  test('new business form: "Website (optional)" after the name and its hint, a url field; Continue still needs only the name and the category; nothing typed → POST /places has no website_url key (as before 1.5.0)', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page, title } = await newForm(fresh, t);
    const v = await page.evaluate(() => {
      const site = document.querySelector('#place-website');
      const label = document.querySelector('label[for="place-website"]');
      const order = [...document.querySelector('form.form').querySelectorAll('input:not([type=radio]), label.field-label, #hotel-hint, .footer button')]
        .map((el) => el.id || el.textContent);
      return {
        label: label && [label.textContent, label.className], type: site.type, autocomplete: site.getAttribute('autocomplete'),
        spellcheck: site.getAttribute('spellcheck'), describedBy: site.getAttribute('aria-describedby'), placeholder: site.placeholder,
        errorRole: document.querySelector('#website-error').getAttribute('role'), errorAfter: site.nextElementSibling?.id, order,
        continueDisabled: document.querySelector('form.form button[type=submit]').disabled,
        hint: document.querySelector('#website-hint')?.textContent ?? null, hintAfter: document.querySelector('#website-error').nextElementSibling?.id ?? null,
      };
    });
    // Build 55-39 P4 (the design spec accepted on 13 Nov 2026, function "website"; owner's question 15): the field gets
    // the placeholder "e.g. example.com" and the hint under it (after the error line), which describes it too.
    assert.deepEqual(v, {
      label: ['Website (optional)', 'field-label'], type: 'url', autocomplete: 'url', spellcheck: 'false', describedBy: 'website-error website-hint', placeholder: 'e.g. yourbusiness.co.uk',
      errorRole: 'alert', errorAfter: 'website-error', order: ['Name', 'hotel-title', 'hotel-hint', 'Website (optional)', 'place-website', 'Continue'],
      continueDisabled: false,
      hint: 'Your own website, not a booking or review page. We add https:// if you leave it out.', hintAfter: 'website-hint',
    });
    // Keyboard: the name, then the website, then Continue.
    await page.evaluate(() => document.querySelector('#hotel-title').focus());
    await page.press('Tab');
    assert.equal((await readForm(page)).active, 'place-website');
    await page.press('Enter'); // Enter in the empty website field submits the form
    await page.waitForPath(OFFERS_PATH);
    assert.deepEqual(placePosts(page), [{ place: { title, category_id: 2, notes: '' } }], 'no website_url key at all');
    // The offers screen of a business with no website: "Add your website".
    await page.waitFor(() => document.querySelector('main p.site-line'), { message: 'site line' });
    assert.equal((await readSite(page)).line, 'Add your website');
    assertNoJsErrors(page);
  });

  test('new business form: "hyatt.com" is shown as "https://hyatt.com" in the field before the POST and sent so (a 500 keeps it; Try again sends the same body); the offers screen then says "Website: https://hyatt.com · Change"', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page, title } = await newForm(fresh, t);
    let fail = true;
    let seen = null;
    await page.route(PLACES, async (req) => {
      if (req.method !== 'POST') return null;
      seen = await page.evaluate(() => document.querySelector('#place-website').value); // what the field showed while it was sent
      if (!fail) return null;
      fail = false;
      return { status: 500, body: { error: 'boom' } };
    });
    await typeSite(page, '  hyatt.com ');
    await page.clickText('Continue');
    await page.waitForText("Couldn't create the business");
    assert.equal(seen, 'https://hyatt.com', 'shown in the field before it was sent');
    assert.equal((await readForm(page)).value, 'https://hyatt.com');
    await page.clickText('Try again');
    await page.waitForPath(OFFERS_PATH);
    const body = { place: { title, category_id: 2, notes: '', website_url: 'https://hyatt.com' } };
    assert.deepEqual(placePosts(page), [body, body], 'the same body twice, keys in the contract\'s order (c:290-293)');
    assert.deepEqual(Object.keys(placePosts(page)[0].place), ['title', 'category_id', 'notes', 'website_url']);
    await page.waitFor(() => document.querySelector('main p.site-line'), { message: 'site line' });
    const s = await readSite(page);
    assert.deepEqual([s.line, s.button], ['Website: https://hyatt.com · Change', ['Change', 'Change website', false]]);
    assertNoJsErrors(page);
  });

  test('new business form: anything that is not an http(s) address is refused under the field ("Enter a website address, like example.com"), the focus goes there and nothing is sent (review of P10: an e-mail typed there, a user name and password before the host too); typing clears it; an http(s) address typed with its scheme is sent as typed', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page, title } = await newForm(fresh, t);
    for (const bad of ['javascript:alert(1)', 'mailto:hello@zeroeight.app', 'ftp://cafe.example', 'cafe .example', 'https://',
      'info@cafe.example', 'https://admin:secret@cafe.example']) {
      await typeSite(page, bad);
      await page.evaluate(() => document.querySelector('form.form button[type=submit]').focus());
      await page.press('Enter');
      await page.waitFor((w) => document.querySelector('#website-error').textContent === w, { message: `refused ${bad}` }, INVALID);
      const f = await readForm(page);
      assert.deepEqual([f.value, f.siteError, f.nameError, f.active], [bad, INVALID, '', 'place-website'], bad);
      await isRed(page, '#place-website'); // focused: the red inside the focus ring
    }
    await sleep(150);
    assert.deepEqual(placePosts(page), [], 'nothing sent');
    await page.type('#place-website', 'x');
    assert.equal((await readForm(page)).siteError, '', 'typing clears the message');
    await notRed(page, '#place-website');
    await page.evaluate(() => document.querySelector('#place-website').blur());
    assert.deepEqual(await fieldMark(page), [null, 'rgb(138, 133, 123)'], 'the default border again');
    await typeSite(page, 'HTTP://Cafe.Example/Menu');
    await page.clickText('Continue');
    await page.waitForPath(OFFERS_PATH);
    assert.deepEqual(placePosts(page), [{ place: { title, category_id: 2, notes: '', website_url: 'HTTP://Cafe.Example/Menu' } }]);
    assertNoJsErrors(page);
  });

  test('new business form: a 422 about website_url lands under the website field with the focus there (the mock\'s hash, "Website is invalid"; the list shape\'s "Website url …" message); the name and the category keep theirs', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await newForm(fresh, t);
    await typeSite(page, 'https://invalid.example'); // the mock's hook: 422 {"errors": {"website_url": ["is invalid"]}}
    await page.clickText('Continue');
    await page.waitFor(() => document.querySelector('#website-error').textContent !== '', { message: '422 shown' });
    let f = await readForm(page);
    assert.deepEqual([f.siteError, f.nameError, f.categoryError, f.active], ['Website is invalid', '', '', 'place-website']);
    await isRed(page, '#place-website');
    assert.equal(placePosts(page).length, 1);
    let reply = null;
    await page.route(PLACES, (req) => (req.method === 'POST' ? reply : null));
    const submit = async (body) => {
      reply = { status: 422, body };
      const n = placePosts(page).length;
      await page.clickText('Continue');
      await until(() => placePosts(page).length === n + 1, 'POST sent');
      await page.waitFor(() => !document.querySelector('#place-website').disabled, { message: 'form released' });
      return readForm(page);
    };
    f = await submit({ errors: ['Website url is not a valid URL'] });
    assert.deepEqual([f.siteError, f.nameError, f.active], ['Website url is not a valid URL', '', 'place-website']);
    await isRed(page, '#place-website');
    f = await submit({ errors: ["Title can't be blank", 'Website url is too long'] });
    assert.deepEqual([f.siteError, f.nameError, f.active], ['Website url is too long', "Title can't be blank", 'hotel-title'], 'the name first');
    f = await submit({ errors: { title: ['is too long'], website_url: ['is invalid'] } });
    assert.deepEqual([f.siteError, f.nameError, f.active], ['Website is invalid', 'Name is too long', 'hotel-title']);
    f = await submit({ errors: { category_id: ['must exist'], website_url: ['is invalid'] } });
    assert.deepEqual([f.siteError, f.categoryError, f.active], ['Website is invalid', 'Category must exist', 'category-2']);
    // Nothing about the website: the old message goes (review C-2 routing unchanged).
    f = await submit({ errors: { base: ['Businesses are limited to 5 per company'] } });
    assert.deepEqual([f.siteError, f.nameError, f.active], ['', 'Businesses are limited to 5 per company', 'hotel-title']);
    await notRed(page, '#place-website');
    assertNoJsErrors(page);
  });

  test('offers screen: The Ned\'s "Website: https://the-ned.example/ · Change" (plain text, no link) under the h1; Change opens the field (focused, its value selected), Esc and Cancel close it with nothing sent and the focus back on Change; the same value or an empty field sends nothing (no Remove)', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await offers(fresh, t);
    let s = await readSite(page);
    assert.deepEqual([s.line, s.button, s.links, s.status, s.statusRole], [`Website: ${NED_SITE} · Change`, ['Change', 'Change website', false], 0, '', 'status']);
    assert.equal(await page.evaluate(() => document.querySelector('main h1').nextElementSibling?.className), 'site', 'right under the h1');
    assert.equal(await page.evaluate(() => document.querySelector('main .site .site-dot').getAttribute('aria-hidden')), 'true');
    assert.deepEqual(placeCalls(page), ['GET /places/12'], 'the screen\'s one read of the place');
    page.requests.length = 0;
    await openField(page);
    s = await readSite(page);
    assert.deepEqual(s.field, {
      value: NED_SITE, type: 'url', label: 'Website', readOnly: false, error: '', describedBy: null,
      save: ['Save', false, null], cancel: ['Cancel', null],
    });
    assert.deepEqual(await page.evaluate(() => { const i = document.activeElement; return [i.selectionStart, i.selectionEnd]; }), [0, NED_SITE.length]);
    await page.press('Escape');
    s = await readSite(page);
    assert.deepEqual([s.line, s.field, s.focus], [`Website: ${NED_SITE} · Change`, null, 'site-change']);
    await openField(page);
    await page.click('main .site-cancel');
    s = await readSite(page);
    assert.deepEqual([s.field, s.focus], [null, 'site-change']);
    // The same value (also typed without the scheme it already has): closed, nothing sent.
    await openField(page);
    await typeSite(page, ` ${NED_SITE} `, '#site-input');
    await page.press('Enter');
    s = await readSite(page);
    assert.deepEqual([s.field, s.focus], [null, 'site-change']);
    // Empty: no Save (no Remove: what a blank website_url does is backend question 97); Enter sends nothing.
    await openField(page);
    await typeSite(page, '', '#site-input');
    await page.evaluate(() => { const i = document.querySelector('#site-input'); i.value = '  '; i.dispatchEvent(new Event('input', { bubbles: true })); });
    s = await readSite(page);
    assert.deepEqual(s.field.save, ['Save', true, null]);
    await page.press('Enter');
    await sleep(150);
    assert.deepEqual(apiCalls(page).map((c) => `${c.method} ${c.path}`), [], 'nothing sent at all');
    assertNoJsErrors(page);
  });

  test('offers screen: Save sends exactly one PATCH /places/12 {"place": {"website_url": …}} (only it: never the title, the category or notes; owner\'s decision of 11 Nov 2026, evening, backend 97), "the-ned.example/rooms" shown as "https://the-ned.example/rooms" first; then GET /places/12; the line shows the saved value, "Website saved.", the focus on Change; a rename made elsewhere after the screen\'s read is never written back', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page, mock, token } = await offers(fresh, t, {
      before: (p, m, tk) => m.api('PATCH', '/places/12', { token: tk, body: { place: { notes: 'Kept by the backend' } } }),
    });
    page.requests.length = 0;
    await openField(page);
    await typeSite(page, 'the-ned.example/rooms', '#site-input');
    await page.press('Enter');
    await saved(page);
    assert.deepEqual(patches(page), [['/places/12', { place: { website_url: 'https://the-ned.example/rooms' } }]]);
    assert.deepEqual(placeCalls(page), ['PATCH /places/12', 'GET /places/12'], 'the PATCH, then the place read again');
    const s = await readSite(page);
    assert.deepEqual([s.line, s.field, s.status, s.focus], ['Website: https://the-ned.example/rooms · Change', null, 'Website saved.', 'site-change']);
    let server = (await mock.api('GET', '/places/12', { token })).data;
    assert.deepEqual([server.website_url, server.notes, server.title, server.category_id], ['https://the-ned.example/rooms', 'Kept by the backend', 'The Ned', 1]);
    // Renamed and moved to another category elsewhere after the screen read the place: the next Save leaves both.
    await mock.api('PATCH', '/places/12', { token, body: { place: { title: 'The Ned London', category_id: 2 } } });
    page.requests.length = 0;
    await openField(page);
    assert.equal((await readSite(page)).status, '', 'opening the field clears the old status');
    await typeSite(page, NED_SITE, '#site-input');
    await page.click('main .site-save');
    await saved(page);
    assert.deepEqual(patches(page), [['/places/12', { place: { website_url: NED_SITE } }]]);
    server = (await mock.api('GET', '/places/12', { token })).data;
    assert.deepEqual([server.website_url, server.title, server.category_id, server.notes], [NED_SITE, 'The Ned London', 2, 'Kept by the backend'],
      'the rename and the category are not written back, notes kept');
    assert.equal((await readSite(page)).line, `Website: ${NED_SITE} · Change`);
    assert.equal(await page.evaluate(() => document.querySelector('main h1').textContent), 'The Ned', 'the h1 is not changed');
    assertNoJsErrors(page);
  });

  test('offers screen: the line shows what GET /places/:id says after the PATCH (the server\'s own form of it); that GET failing, or its reply without a website_url key (review of P10: never "Add your website" beside "Website saved."): the value sent stands; "Add your website" for a business with none (missing, null, "" or not a string), and the first website added', { timeout: TEST_TIMEOUT }, async (t) => {
    let after = null; // the reply of GET /places/12 after the PATCH
    const { page } = await offers(fresh, t, {
      before: (p, mock, token) => p.route(PLACE, async (req) => {
        if (req.method !== 'GET' || !after) return null;
        if (after === 'fail') return { status: 500, body: { error: 'boom' } };
        const r = await mock.api('GET', '/places/12', { token });
        if (after === 'no key') return { status: 200, body: Object.fromEntries(Object.entries(r.data).filter(([k]) => k !== 'website_url')) };
        return { status: 200, body: { ...r.data, ...after } };
      }),
    });
    after = { website_url: 'https://the-ned.example/rooms/' };
    await openField(page);
    await typeSite(page, 'the-ned.example/rooms', '#site-input');
    await page.press('Enter');
    await saved(page);
    assert.equal((await readSite(page)).line, 'Website: https://the-ned.example/rooms/ · Change', 'the re-read, not the typed text');
    after = 'fail';
    await openField(page);
    await typeSite(page, 'the-ned.example/bar', '#site-input');
    await page.press('Enter');
    await saved(page);
    assert.equal((await readSite(page)).line, 'Website: https://the-ned.example/bar · Change', 'not read: the value sent stands');
    // Review of P10: GET /places/:id has no sample (only the list's has website_url, c:601); a reply without the key
    // says nothing about the website, so the value sent stands with "Website saved.", the focus on Change.
    after = 'no key';
    await openField(page);
    await typeSite(page, 'the-ned.example/spa', '#site-input');
    await page.press('Enter');
    await saved(page);
    const k = await readSite(page);
    assert.deepEqual([k.line, k.status, k.focus], ['Website: https://the-ned.example/spa · Change', 'Website saved.', 'site-change'], 'read without the key: the value sent stands');
    assert.deepEqual(page.consoleErrors, []);
    // A business without a website, however the reply says so (null, blank, not a string, no key).
    for (const none of [{ website_url: null }, { website_url: '' }, { website_url: '  ' }, { website_url: 7 }, { website_url: undefined }]) {
      const ctx2 = await offers(fresh, t, {
        before: (p, mock, token) => p.route(PLACE, async (req) => {
          if (req.method !== 'GET') return null;
          const r = await mock.api('GET', '/places/12', { token });
          return { status: 200, body: { ...r.data, ...none } };
        }),
      });
      const s = await readSite(ctx2.page);
      assert.deepEqual([s.line, s.button], ['Add your website', ['Add your website', null, false]], JSON.stringify(none));
      await ctx2.page.close();
    }
    assertNoJsErrors(page);
  });

  test('offers screen: a new business with no website adds one (one PATCH with only website_url), the line then reads it', { timeout: TEST_TIMEOUT }, async (t) => {
    const title = uniq('Site Bakery');
    const { page, mock, token, id } = await offers(fresh, t, {
      company: 1, placeId: async (m, tk) => (await m.seedPlace(tk, title, [])).id,
    });
    assert.deepEqual((await readSite(page)).line, 'Add your website');
    await openField(page);
    assert.equal((await readSite(page)).field.value, '');
    assert.deepEqual((await readSite(page)).field.save, ['Save', true, null], 'nothing typed: no Save');
    await page.type('#site-input', 'bakery.example');
    await page.press('Enter');
    await saved(page);
    assert.deepEqual(patches(page), [[`/places/${id}`, { place: { website_url: 'https://bakery.example' } }]]);
    assert.equal((await readSite(page)).line, 'Website: https://bakery.example · Change');
    assert.equal((await mock.api('GET', `/places/${id}`, { token })).data.website_url, 'https://bakery.example');
    assertNoJsErrors(page);
  });

  test('offers screen: a refused address says so under the field and sends nothing; a 422 ("Website is invalid", the list shape\'s message) and a 500 / network error ("Couldn\'t save the website." + the connection line) keep the field open with the text; Save sends the same PATCH again', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await offers(fresh, t);
    await openField(page);
    page.requests.length = 0;
    await typeSite(page, 'javascript:alert(1)', '#site-input');
    await page.press('Enter');
    let s = await readSite(page);
    assert.deepEqual([s.field.error, s.field.describedBy, s.focus], [INVALID, 'site-error', 'site-input']);
    await isRed(page, '#site-input');
    await sleep(150);
    assert.deepEqual(patches(page), []);
    await page.type('#site-input', 'x');
    assert.deepEqual([(await readSite(page)).field.error, (await readSite(page)).field.describedBy], ['', null], 'typing clears it');
    await notRed(page, '#site-input');
    // The mock's hook: a website_url with "invalid" → 422 {"errors": {"website_url": ["is invalid"]}}.
    await typeSite(page, 'invalid.example', '#site-input');
    await page.evaluate(() => document.querySelector('main .site-save').focus());
    await page.press('Enter');
    await page.waitFor(() => document.querySelector('main .site-form .field-error').textContent !== '', { message: '422 shown' });
    s = await readSite(page);
    assert.deepEqual([s.field.value, s.field.error, s.field.describedBy, s.field.save, s.focus],
      ['https://invalid.example', 'Website is invalid', 'site-error', ['Save', false, null], 'site-input']);
    await isRed(page, '#site-input');
    let reply = null;
    await page.route(PLACE, (req) => (req.method === 'PATCH' ? reply : null));
    reply = { status: 422, body: { errors: ['Title is too long', 'Website url is not a valid URL'] } };
    await page.press('Enter');
    await page.waitFor(() => document.querySelector('main .site-form .field-error').textContent === 'Website url is not a valid URL', { message: 'list 422' });
    await isRed(page, '#site-input');
    reply = { status: 500, body: { error: 'boom' } };
    await page.evaluate(() => document.querySelector('main .site-save').focus());
    await page.press('Enter');
    await page.waitFor(() => document.querySelector('main .site-form .field-error').textContent === "Couldn't save the website.", { message: '500 shown' });
    s = await readSite(page);
    assert.deepEqual([s.field.value, s.field.readOnly, s.field.save, s.focus], ['https://invalid.example', false, ['Save', false, null], 'site-save'], 'the focus stays on Save');
    await notRed(page, '#site-input'); // a failed save, not an invalid field
    reply = { fail: true };
    await page.press('Enter');
    await page.waitFor(() => /Check your internet connection\./.test(document.querySelector('main .site-form .field-error').textContent), { message: 'network error shown' });
    assert.equal((await readSite(page)).field.error, "Couldn't save the website.Check your internet connection.");
    await notRed(page, '#site-input');
    reply = null;
    await typeSite(page, 'the-ned.example/spa', '#site-input');
    await page.press('Enter');
    await saved(page);
    const sent = patches(page).map(([, b]) => b.place.website_url);
    assert.deepEqual(sent, ['https://invalid.example', 'https://invalid.example', 'https://invalid.example', 'https://invalid.example', 'https://the-ned.example/spa'],
      'one PATCH per press, the same body again after each failure');
    assert.equal((await readSite(page)).line, 'Website: https://the-ned.example/spa · Change');
    assertNoJsErrors(page);
  });

  test('one write at a time: while the website\'s PATCH (and its GET) runs, "Saving…", the field read-only, Save and continue disabled and every suggestion Add aria-disabled (a press sends nothing); while a suggestion\'s Add runs the website Save waits (aria-disabled, a press sends nothing)', { timeout: TEST_TIMEOUT }, async (t) => {
    let releasePatch, releasePost;
    let holdPatch = false, holdPost = false;
    const { page, saveButton } = await offers(fresh, t, {
      before: async (p) => {
        await p.route(PLACE, async (req) => { if (req.method === 'PATCH' && holdPatch) await new Promise((r) => { releasePatch = r; }); return null; });
        await p.route(/\/api\/v2\/offerings$/, async (req) => { if (req.method === 'POST' && holdPost) await new Promise((r) => { releasePost = r; }); return null; });
      },
    });
    await page.waitFor(() => document.querySelector('section.suggest li.suggest-item'), { message: 'suggestions drawn' });
    const offeringPosts = () => page.requests.filter((r) => r.method === 'POST' && /\/api\/v2\/offerings$/.test(r.url)).length;
    const adds = () => page.evaluate(() => [...document.querySelectorAll('section.suggest button.suggest-add')].map((b) => b.getAttribute('aria-disabled')));
    // The website first: its PATCH held.
    holdPatch = true;
    await openField(page);
    await typeSite(page, 'the-ned.example/hold', '#site-input');
    await page.evaluate(() => document.querySelector('main .site-save').focus());
    await page.press('Enter');
    await until(() => patches(page).length === 1, 'PATCH sent');
    let s = await readSite(page);
    assert.deepEqual([s.field.save, s.field.cancel, s.field.readOnly, s.focus], [['Saving…', false, 'true'], ['Cancel', 'true'], true, 'site-save'], 'the focus stays on Save');
    assert.equal((await saveButton()).disabled, true, 'Save and continue waits');
    assert.ok((await adds()).every((a) => a === 'true'), 'every Add waits');
    await page.evaluate(() => document.querySelector('section.suggest button.suggest-add').click());
    await page.evaluate(() => document.querySelector('.actions button.button').click());
    // The field can be neither closed nor sent again while it saves (Esc and Enter in it, Cancel, Save).
    await page.evaluate(() => document.querySelector('#site-input').focus());
    await page.press('Escape');
    await page.press('Enter');
    await page.evaluate(() => document.querySelector('main .site-cancel').click());
    await page.evaluate(() => document.querySelector('main .site-save').click());
    await sleep(200);
    assert.equal(offeringPosts(), 0, 'no POST /offerings');
    assert.equal(patches(page).length, 1, 'still one PATCH');
    assert.ok((await readSite(page)).field, 'still open');
    assert.equal(await page.evaluate(() => location.pathname), '/admin/hotels/12/offers');
    holdPatch = false;
    releasePatch();
    await saved(page);
    assert.ok((await adds()).every((a) => a === 'false'), 'the Adds are free again');
    assert.equal((await saveButton()).disabled, false);
    // Then a suggestion's Add held: the website's Save waits.
    holdPost = true;
    await openField(page);
    await typeSite(page, 'the-ned.example/later', '#site-input');
    await page.click(await addBtn(page, 'Rooftop pool', 'section.suggest'));
    await until(() => offeringPosts() === 1, 'POST /offerings sent');
    s = await readSite(page);
    assert.deepEqual([s.field.save, s.field.readOnly], [['Save', false, 'true'], false], 'Save waits for the Add; the field can still be typed in');
    await page.evaluate(() => document.querySelector('main .site-save').click());
    await page.evaluate(() => document.querySelector('#site-input').focus());
    await page.press('Enter');
    await sleep(200);
    assert.equal(patches(page).length, 1, 'no second PATCH while the Add runs');
    holdPost = false;
    releasePost();
    await page.waitFor(() => document.querySelector('main .site-save')?.getAttribute('aria-disabled') === null, { message: 'Save free again' });
    await page.evaluate(() => document.querySelector('#site-input').focus());
    await page.press('Enter');
    await saved(page);
    assert.equal(patches(page).length, 2);
    assertNoJsErrors(page);
  });

  test('review of P10: while "Save and continue" writes, the open website field waits: Enter in it and a press on Save send no PATCH (Save aria-disabled, the field read-only); Esc and Cancel do not close it (Cancel aria-disabled), so the focus never drops to the page; the write fails → the field is free again, the focus where it was', { timeout: TEST_TIMEOUT }, async (t) => {
    let release = null;
    let hold = false;
    const { page, typeAdd } = await offers(fresh, t, {
      before: (p) => p.route(/\/api\/v2\/offerings$/, async (req) => {
        if (req.method !== 'POST' || !hold) return null;
        await new Promise((r) => { release = r; });
        return { status: 500, body: { error: 'boom' } };
      }),
    });
    await openField(page);
    await typeSite(page, 'the-ned.example/wait', '#site-input');
    await typeAdd('Breakfast'); // applied by Save and continue: its POST /offerings is held
    hold = true;
    await page.click('.actions button.button');
    await until(() => typeof release === 'function', 'POST /offerings held');
    let s = await readSite(page);
    assert.deepEqual([s.field.readOnly, s.field.save, s.field.cancel], [true, ['Save', false, 'true'], ['Cancel', 'true']], 'the field waits');
    // Enter in the field and a click on Save: nothing sent.
    await page.evaluate(() => document.querySelector('#site-input').focus());
    await page.press('Enter');
    await page.evaluate(() => document.querySelector('main .site-save').click());
    await sleep(200);
    assert.deepEqual(patches(page), [], 'no PATCH while Save and continue writes');
    // Esc in the field and Cancel: the field stays, the focus with it (Change is disabled while the write runs).
    await page.evaluate(() => document.querySelector('#site-input').focus());
    await page.press('Escape');
    s = await readSite(page);
    assert.deepEqual([!!s.field, s.focus], [true, 'site-input'], 'Esc does not close it');
    await page.evaluate(() => document.querySelector('main .site-cancel').focus());
    await page.press('Enter');
    s = await readSite(page);
    assert.deepEqual([!!s.field, s.focus], [true, 'site-cancel'], 'Cancel does not close it');
    hold = false;
    release();
    await page.waitFor(() => document.querySelector('.actions .field-error')?.textContent, { message: 'Save and continue failed' });
    s = await readSite(page);
    assert.deepEqual([s.field.value, s.field.readOnly, s.field.save, s.field.cancel, s.focus],
      ['the-ned.example/wait', false, ['Save', false, null], ['Cancel', null], 'site-cancel'], 'free again, the focus kept');
    await page.press('Enter');
    s = await readSite(page);
    assert.deepEqual([s.field, s.button?.[2], s.focus], [null, false, 'site-change'], 'Cancel now closes it onto Change');
    assert.deepEqual(patches(page), []);
    assertNoJsErrors(page);
  });

  test('review of P10: a website save that ends after the focus moved on (into "Add your own") leaves the focus there, after "Website saved." and after a 422; a space typed then goes into that field, never onto Change', { timeout: TEST_TIMEOUT }, async (t) => {
    let release = null;
    let reply = null; // what the held PATCH answers (null: the mock's own reply)
    const { page } = await offers(fresh, t, {
      before: (p) => p.route(PLACE, async (req) => {
        if (req.method !== 'PATCH') return null;
        await new Promise((r) => { release = r; });
        return reply;
      }),
    });
    const moveOn = async (n) => {
      await until(() => patches(page).length === n && typeof release === 'function', `PATCH ${n} held`);
      await page.type('#add-own', 'Spa');
      assert.equal((await readSite(page)).focus, 'add-own');
    };
    // Success.
    await openField(page);
    await typeSite(page, 'the-ned.example/x', '#site-input');
    await page.press('Enter');
    await moveOn(1);
    release();
    release = null;
    await saved(page);
    let s = await readSite(page);
    assert.deepEqual([s.line, s.focus], ['Website: https://the-ned.example/x · Change', 'add-own'], 'the focus stays in Add your own');
    await page.press(' ');
    assert.equal(await page.evaluate(() => document.querySelector('#add-own').value), 'Spa ', 'the space goes into the field');
    assert.equal((await readSite(page)).field, null, 'Change was not pressed');
    // A 422.
    await page.evaluate(() => { const i = document.querySelector('#add-own'); i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); });
    reply = { status: 422, body: { errors: { website_url: ['is invalid'] } } };
    await openField(page);
    await typeSite(page, 'the-ned.example/y', '#site-input');
    await page.press('Enter');
    await moveOn(2);
    release();
    await page.waitFor(() => document.querySelector('#site-error')?.textContent === 'Website is invalid', { message: '422 shown' });
    s = await readSite(page);
    assert.deepEqual([s.field.describedBy, s.field.readOnly, s.focus], ['site-error', false, 'add-own'], 'the error under the field, the focus not taken');
    assertNoJsErrors(page);
  });

  test('offers screen: a place read with no category id, a string one or a blank title still offers Change / "Add your website" (owner\'s decision of 11 Nov 2026, evening, backend 97: the PATCH sends only website_url, so nothing else the screen read has to be valid), and its Save sends only website_url', { timeout: TEST_TIMEOUT }, async (t) => {
    for (const patch of [{ category_id: null }, { category_id: '1' }, { title: ' ' }, { category_id: null, website_url: null }]) {
      const none = patch.website_url === null;
      let written = false; // the first read only: after the PATCH GET /places/12 answers as the mock stores it
      const { page } = await offers(fresh, t, {
        before: (p, mock, token) => p.route(PLACE, async (req) => {
          if (req.method === 'PATCH') written = true;
          if (req.method !== 'GET' || written) return null;
          const r = await mock.api('GET', '/places/12', { token });
          return { status: 200, body: { ...r.data, ...patch } };
        }),
      });
      const s = await readSite(page);
      assert.deepEqual([s.line, s.button], none ? ['Add your website', ['Add your website', null, false]]
        : [`Website: ${NED_SITE} · Change`, ['Change', 'Change website', false]], JSON.stringify(patch));
      await openField(page);
      await typeSite(page, 'the-ned.example/bar', '#site-input');
      await page.press('Enter');
      await saved(page);
      assert.deepEqual(patches(page), [['/places/12', { place: { website_url: 'https://the-ned.example/bar' } }]], JSON.stringify(patch));
      assert.equal((await readSite(page)).line, 'Website: https://the-ned.example/bar · Change');
      assertNoJsErrors(page);
      await page.close();
    }
  });

  test('the website is saved on its own: "Save and continue" sends no place write and leaves an open, unsaved field behind (as Back to answers drops unsaved changes)', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page, save, mock, token } = await offers(fresh, t);
    await openField(page);
    await typeSite(page, 'the-ned.example/unsaved', '#site-input');
    await save();
    await page.waitForPath(ANALYTICS_PATH);
    assert.deepEqual(patches(page), []);
    assert.equal((await mock.api('GET', '/places/12', { token })).data.website_url, NED_SITE);
    assertNoJsErrors(page);
  });

  test('375px: the line, the field and its buttons fit with no sideways scroll; Change, Save and Cancel are at least 44px high; a long website wraps, and (review of P10) Change\'s 44px box covers none of its text, at 1024 and 1700 too; a short one keeps Change on its line', { timeout: TEST_TIMEOUT }, async (t) => {
    const long = `https://the-ned.example/${'very-long-path-segment/'.repeat(8)}`;
    const { page, mock, token } = await offers(fresh, t, {
      viewport: PHONE,
      before: (p, mock, token) => mock.api('PATCH', '/places/12', { token, body: { place: { website_url: long } } }),
    });
    const geo = () => page.evaluate(() => {
      const r = (el) => el && el.getBoundingClientRect();
      const main = r(document.querySelector('main'));
      const h1 = r(document.querySelector('main h1'));
      const url = r(document.querySelector('main .site-url'));
      return {
        scroll: document.documentElement.scrollWidth > document.documentElement.clientWidth,
        controls: [...document.querySelectorAll('main .site button, main .site input')].map((el) => [el.className.split(' ').find((c) => c.startsWith('site-')) || el.id, Math.round(r(el).height), r(el).right <= main.right + 0.5 && r(el).left >= main.left - 0.5]),
        urlInside: url ? url.right <= main.right + 0.5 : null,
        gap: url ? Math.round(url.top - h1.bottom) : null,
      };
    });
    let g = await geo();
    assert.equal(g.scroll, false);
    assert.equal(g.urlInside, true, 'the long website wraps inside the column');
    assert.ok(g.gap >= 8 && g.gap <= 16, `the line 12px under the h1, wrapped or not (${g.gap}px)`);
    assert.ok(g.controls.every(([, hgt, inside]) => hgt >= 44 && inside), JSON.stringify(g.controls));
    // Review of P10: a tap on the address (to copy it) never opens the field. Each of its text lines, at Change's
    // left, middle and right, hits the address, never Change; Change's box starts below the address. The line's text as
    // rendered stays one line (inline, no line break a copy or a screen reader would get).
    const cover = () => page.evaluate(() => {
      const url = document.querySelector('main .site-url');
      const ch = document.querySelector('main .site-change').getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(url);
      const lines = [...range.getClientRects()].filter((r) => r.width > 0);
      const hits = lines.flatMap((r) => [ch.left + 1, (ch.left + ch.right) / 2, ch.right - 1]
        .map((x) => document.elementFromPoint(Math.min(Math.max(x, r.left + 1), r.right - 1), (r.top + r.bottom) / 2))
        .filter((el) => el?.closest('.site-change')).map(() => Math.round(r.top)));
      return {
        lines: new Set(lines.map((r) => Math.round(r.top))).size, hits, below: ch.top >= url.getBoundingClientRect().bottom - 0.5,
        height: Math.round(ch.height), text: document.querySelector('main .site-line').innerText,
      };
    });
    for (const [width, mobile] of [[PHONE.width, true], [1024, false], [1700, false]]) {
      if (width !== PHONE.width) await page.setViewport(width, 900, mobile);
      const c = await cover();
      assert.ok(c.lines >= 2, `${width}: the long website wraps (${c.lines} lines)`);
      assert.deepEqual([c.hits, c.below, c.height >= 44, c.text], [[], true, true, `Website: ${long} · Change`], `${width}: ${JSON.stringify(c)}`);
    }
    await page.setViewport(PHONE.width, PHONE.height, true);
    await openField(page);
    g = await geo();
    assert.equal(g.scroll, false);
    assert.deepEqual(g.controls.map(([n]) => n), ['site-input', 'site-save', 'site-cancel']);
    assert.ok(g.controls.every(([, hgt, inside]) => hgt >= 44 && inside), JSON.stringify(g.controls));
    // A short website: " · Change" stays on the address's line (the flex row changes nothing there).
    await page.press('Escape');
    await mock.api('PATCH', '/places/12', { token, body: { place: { website_url: NED_SITE } } });
    await page.reload();
    await page.waitFor(() => document.querySelector('main .site-change') && !document.querySelector('main > .skeleton'), { message: 'offers screen again' });
    const one = await page.evaluate(() => {
      const r = (s) => document.querySelector(s).getBoundingClientRect();
      const [url, dot, ch] = [r('main .site-url'), r('main .site-dot'), r('main .site-change')];
      return { line: document.querySelector('main .site-line').innerText, rows: new Set([url, dot, ch].map((b) => Math.round(b.top + b.height / 2))).size, order: url.right <= dot.left + 0.5 && dot.right <= ch.left + 0.5 };
    });
    assert.deepEqual(one, { line: `Website: ${NED_SITE} · Change`, rows: 1, order: true });
    assertNoJsErrors(page);
  });

  test('fix round C of 55-39: a host with no dot ("zerobakery", "https://zerobakery", "localhost:3000"; second fix: digits or hex, "12345", "2130706433", which the URL parser dots) is refused on the new business form (#place-website) and on the offers screen (#site-input) with "Enter a website address, like example.com", nothing sent; an IDN host ("пример.рф") is sent as typed and shown by the globe', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page, title } = await newForm(fresh, t);
    for (const bad of ['zerobakery', 'https://zerobakery', 'localhost:3000', '12345']) {
      await typeSite(page, bad);
      await page.evaluate(() => document.querySelector('form.form button[type=submit]').focus());
      await page.press('Enter');
      await page.waitFor((w) => document.querySelector('#website-error').textContent === w, { message: `refused ${bad}` }, INVALID);
      const f = await readForm(page);
      assert.deepEqual([f.value, f.siteError, f.active], [bad, INVALID, 'place-website'], bad);
      await isRed(page, '#place-website');
    }
    await sleep(150);
    assert.deepEqual(placePosts(page), [], 'nothing sent');
    await typeSite(page, 'пример.рф');
    await page.clickText('Continue');
    await page.waitForPath(OFFERS_PATH);
    assert.deepEqual(placePosts(page), [{ place: { title, category_id: 2, notes: '', website_url: 'https://пример.рф' } }], 'the IDN host as typed, with "https://"');
    assertNoJsErrors(page);

    const o = await offers(fresh, t);
    await openField(o.page);
    o.page.requests.length = 0;
    for (const bad of ['zerobakery', 'http://zerobakery/', '2130706433']) {
      await typeSite(o.page, bad, '#site-input');
      await o.page.press('Enter');
      const r = await readSite(o.page);
      assert.deepEqual([r.field.value, r.field.error, r.field.describedBy, r.focus], [bad, INVALID, 'site-error', 'site-input'], bad);
      await isRed(o.page, '#site-input');
    }
    await sleep(150);
    assert.deepEqual(patches(o.page), [], 'nothing sent');
    await typeSite(o.page, 'пример.рф', '#site-input');
    await o.page.press('Enter');
    await saved(o.page);
    assert.deepEqual(patches(o.page), [['/places/12', { place: { website_url: 'https://пример.рф' } }]]);
    const r = await readSite(o.page);
    assert.equal(r.line, 'Website: https://пример.рф · Change', 'shown as sent, after the globe');
    assertNoJsErrors(o.page);
  });
});
