// Section 11 / §9 across the screens: the tab title of each screen, the focus after a route change, the Р7 path
// line, and the static footer on the short screens (sign-in, new business).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, makeJwt, TEST_TIMEOUT } from './fixture.js';
import { waitChart, delay, ANALYTICS_PATH, OFFERS_PATH } from './ui.js';

// Where the focus is: "h1", an element id, a data-focus key, or the tag name.
const focusOf = (page) => page.evaluate(() => {
  const a = document.activeElement;
  if (!a || a === document.body) return 'body';
  if (a.matches('main h1')) return 'h1';
  return a.id || a.dataset?.focus || a.tagName;
});
const title = (page) => page.evaluate(() => document.title);

e2eSuite('e2e: screens (titles, focus, path line, footers)', (fresh) => {
  test('§9: each screen names the tab; after navigate() and popstate the h1 takes the focus, never after a switch', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, login } = await fresh(t);
    const token = makeJwt(2);
    const second = await mock.seedPlace(token, 'Second Place', []);
    await login(token);
    await page.waitFor(() => document.querySelector('ul.list a.row'), { message: 'start list' });
    assert.equal(await title(page), 'Your businesses · AI check');
    assert.equal(await focusOf(page), 'body', 'the first screen after the link: no route change, no focus move');

    await page.clickText('The Ned', { within: 'a.row .row-title' });
    await waitChart(page, { place: 12 });
    assert.equal(await title(page), 'How AI names The Ned · AI check');
    assert.equal(await focusOf(page), 'h1', 'a row (navigate) → the h1');
    assert.equal(await page.evaluate(() => document.querySelector('main h1').tabIndex), -1);
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('main h1')).outlineStyle), 'none', 'no ring around the heading');

    // A question switch re-renders nothing: the pressed button keeps the focus, the title stays.
    await page.click('[data-focus="question-2"]');
    await waitChart(page, { question: 2 });
    assert.equal(await focusOf(page), 'question-2');
    assert.equal(await title(page), 'How AI names The Ned · AI check');

    // A business switch re-renders (show()): the title follows, the focus stays on the select.
    await page.evaluate((id) => {
      const s = document.querySelector('.analytics-head select');
      s.focus();
      s.value = String(id);
      s.dispatchEvent(new Event('change', { bubbles: true }));
    }, second.id);
    await waitChart(page, { place: second.id });
    assert.equal(await title(page), 'How AI names Second Place · AI check');
    assert.equal(await focusOf(page), 'hotel', 'show() never moves the focus to the h1');

    // No offerings: "Add what you offer" → the empty offers screen, where the Add field wins over the h1.
    await page.clickText('Add what you offer');
    await page.waitForPath(OFFERS_PATH);
    await page.waitFor(() => document.getElementById('add-own'), { message: 'offers' });
    assert.equal(await title(page), 'Second Place — what you offer · AI check');
    assert.equal(await focusOf(page), 'add-own');

    await page.evaluate(() => history.back()); // popstate
    await waitChart(page, { place: second.id });
    assert.equal(await focusOf(page), 'h1', 'popstate → the h1');
    assert.equal(await title(page), 'How AI names Second Place · AI check');

    // While a screen loads the tab says just "AI check".
    await delay(page, /\/api\/v2\/places$/, 1500);
    await page.clickText('Back to start');
    await page.waitForPath('/admin/');
    assert.equal(await title(page), 'AI check', 'loading');
    await page.waitFor(() => document.querySelector('ul.list a.row'), { message: 'start list', timeout: 15000 });
    assert.equal(await title(page), 'Your businesses · AI check');
    assert.equal(await focusOf(page), 'h1', '"Back to start" → the h1');

    await page.clickText('Add another business');
    await page.waitForText('What are we checking?');
    await page.waitFor(() => document.querySelectorAll('#category-group .check-row').length === 4, { message: 'categories' });
    assert.equal(await title(page), 'New business · AI check');
    assert.equal(await focusOf(page), 'h1', 'several categories: the h1, not the name field');

    await page.goto(`${mock.base}/admin/hotels/999999/offers`);
    await page.waitForText('Business not found');
    assert.equal(await title(page), 'Business not found · AI check');
    assertNoJsErrors(page);
  });

  test('Р7: the path line on start, the new business form and offers, with the current step; none on analytics', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, login } = await fresh(t);
    const path = () => page.evaluate(() => {
      const ol = document.querySelector('main ol.path');
      return ol && {
        label: ol.getAttribute('aria-label'),
        steps: [...ol.children].map((li) => `${li.textContent}${li.getAttribute('aria-current') === 'step' ? '*' : ''}`),
        // Words only: no links, no arrows; the "·" comes from CSS and is not in the text.
        links: ol.querySelectorAll('a').length,
        text: ol.innerText.replace(/\s+/g, ' ').trim(),
        current: getComputedStyle(ol.querySelector('[aria-current]')).fontWeight,
        above: ol.nextElementSibling?.tagName === 'H1',
      };
    });
    await mock.seedPlace(makeJwt(2), 'Second Place', []);
    await login(2);
    await page.waitFor(() => document.querySelector('ul.list a.row'), { message: 'start list' });
    const start = await path();
    assert.deepEqual({ ...start, text: start.text.toUpperCase() }, {
      label: 'Steps', steps: ['Business*', 'What you offer', 'Answers'], links: 0,
      text: 'BUSINESS WHAT YOU OFFER ANSWERS', current: '600', above: true,
    });
    await page.clickText('Add another business');
    await page.waitForText('What are we checking?');
    assert.deepEqual((await path()).steps, ['Business*', 'What you offer', 'Answers'], 'the form');
    assert.equal((await path()).above, true);
    await page.goto(`${mock.base}/admin/hotels/12/offers`);
    await page.waitForText('2 selected');
    assert.deepEqual((await path()).steps, ['Business', 'What you offer*', 'Answers'], 'offers');
    assert.equal(await page.evaluate(() => document.querySelector('main h1').textContent), 'The Ned', 'the h1 stays the business');
    await page.goto(`${mock.base}/admin/analytics?place=12`);
    await waitChart(page, { place: 12 });
    assert.equal(await path(), null, 'analytics has its own steps 1–4');
    assertNoJsErrors(page);
  });

  // Owner's decision 82 (11 Nov 2026, build 55-36): the optional website field follows the name's hint, so Continue
  // stays right under that field, the form's last one (before, right under the hint).
  // Build 55-39 P4 (the design spec accepted on 13 Nov 2026, function "website"): the field's hint now sits under it, so
  // Continue is measured from that hint, the form's last line.
  test('С1: the new business form keeps Continue right under its last field, the website, and its hint (static footer, ≤ 48px at 1280×900)', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page, login } = await fresh(t, { viewport: { width: 1280, height: 900 } });
    await login(1);
    await page.waitForPath('/admin/hotels/new');
    await page.waitFor(() => document.querySelectorAll('#category-group .check-row').length === 4, { message: 'categories' });
    const v = await page.evaluate(() => {
      const hint = document.getElementById('hotel-hint').getBoundingClientRect();
      const site = document.getElementById('place-website').getBoundingClientRect();
      const siteHint = document.getElementById('website-hint').getBoundingClientRect();
      const b = document.querySelector('form.form button[type=submit]');
      return { gap: Math.round(b.getBoundingClientRect().top - siteHint.bottom), order: hint.bottom <= site.top && site.bottom <= siteHint.top, position: getComputedStyle(b.closest('.footer')).position };
    });
    assert.equal(v.position, 'static');
    assert.equal(v.order, true, 'the name\'s hint, then the website field, then its hint');
    assert.ok(v.gap >= 0 && v.gap <= 48, `the website's hint to Continue: ${v.gap}px`);
    assertNoJsErrors(page);
  });

  test('offers keeps its sticky footer (a long list: Save and the counter stay in view)', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, login } = await fresh(t);
    await login(2);
    await page.waitForPath(ANALYTICS_PATH);
    await page.goto(`${mock.base}/admin/hotels/12/offers`);
    await page.waitForText('2 selected');
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('main > .footer')).position), 'sticky');
    assertNoJsErrors(page);
  });

  // Review of 21 Oct 2026 (V9, V10, V12, V14): С1 type and rules, one primary width, a steady analytics head.
  test('look: sans business names, rubric labels, hairline section rules (ink only under the header), one button width, the analytics head as tall with one business as with a select', { timeout: TEST_TIMEOUT }, async (t) => {
    const { mock, page, login } = await fresh(t, { viewport: { width: 1280, height: 900 } });
    const STRONG = 'rgb(207, 202, 192)'; // --hairline-strong
    const INK2 = 'rgb(77, 75, 70)';
    const css = (sel, props) => page.evaluate((s, ps) => { const cs = getComputedStyle(document.querySelector(s)); return ps.map((p) => cs[p]); }, sel, props);
    const width = (sel) => page.evaluate((s) => Math.round(document.querySelector(s).getBoundingClientRect().width), sel);

    await page.goto(`${mock.base}/admin/`);
    await page.waitForText('You are not signed in');
    const signInWidth = await width('main a.button');
    assert.ok(signInWidth >= 240 && signInWidth < 400, `Sign in is not a full-width bar (${signInWidth})`);

    await mock.seedPlace(makeJwt(2), 'Second Place', []);
    await login(2);
    await page.waitFor(() => document.querySelector('ul.list a.row'), { message: 'start list' });
    const [family, weight, size, line] = await css('.row-title', ['fontFamily', 'fontWeight', 'fontSize', 'lineHeight']);
    assert.match(family, /^system-ui/, 'business names in sans, not bold Georgia');
    assert.deepEqual([weight, size, line], ['600', '17px', '24px']);
    assert.deepEqual(await css('ul.list', ['borderTopColor']), [STRONG]);
    assert.equal(await page.evaluate(() => document.querySelector('main .footer a').className), 'button button-secondary', 'the rows lead');
    const addWidth = await width('main .footer a');
    assert.ok(addWidth >= 240 && addWidth < 400, `one primary width (${addWidth})`);
    assert.deepEqual(await css('header.header', ['borderBottomColor']), ['rgb(20, 20, 19)'], 'the ink rule stays under the header');

    await page.clickText('Add another business');
    await page.waitFor(() => document.querySelector('#category-group legend') && document.querySelector('label.field-label'), { message: 'form' });
    for (const sel of ['#category-group legend', 'label.field-label[for=hotel-title]']) {
      assert.deepEqual(await css(sel, ['fontWeight', 'fontSize', 'lineHeight', 'letterSpacing', 'color']), ['600', '12px', '16px', '0.72px', INK2], `${sel}: the rubric style`);
    }
    assert.deepEqual(await css('#category-group legend', ['borderBottomColor']), [STRONG]);

    // Two businesses: a select in the head. One: the name as text. The page under it must not move.
    await page.goto(`${mock.base}/admin/analytics?place=12`);
    await waitChart(page, { place: 12 });
    const top = () => page.evaluate(() => Math.round(document.querySelector('.analytics-intro').getBoundingClientRect().top));
    const withSelect = await top();
    assert.ok(await page.evaluate(() => !!document.querySelector('.analytics-head select')));
    for (const sel of ['#offerings-title', '#assistant-title', '.llm-bar']) assert.deepEqual(await css(sel, ['borderBottomColor']), [STRONG], `${sel}: a hairline`);
    await page.route(/\/api\/v2\/places$/, () => ({ status: 200, body: [{ id: 12, title: 'The Ned', notes: '', category_id: 1 }] }));
    await page.goto(`${mock.base}/admin/analytics?place=12`);
    await waitChart(page, { place: 12 });
    assert.ok(await page.evaluate(() => !!document.querySelector('.analytics-head .hotel-name')));
    assert.equal(await top(), withSelect, 'the intro sits at the same height');
    assertNoJsErrors(page);
  });
});
