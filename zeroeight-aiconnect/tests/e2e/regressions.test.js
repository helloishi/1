// Regressions found by exploratory testing (19 Oct 2026): save order and options removed elsewhere,
// Rename via keyboard, case-insensitive titles, analytics scroll/focus on phones, long words, no-hotel start.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, makeJwt, TEST_TIMEOUT } from './fixture.js';
import { offersSetup, offeringWrites, waitChart, until, signIn } from './ui.js';

e2eSuite('e2e: regressions', (fresh) => {
  test('a failing add comes before removes, so nothing kept is deleted', { timeout: TEST_TIMEOUT }, async (t) => {
    const s = await offersSetup(fresh, t, { env: { FAIL_POOL: '1' }, saved: ['A', 'B'] });
    await s.tick('A');
    await s.add('Pool');
    await s.save();
    await s.waitSaveError("Couldn't save \u201cPool\u201d. Your ticks are kept; press Save and continue to try again.");
    assert.deepEqual(await s.titles(), ['A', 'B'], 'A is not deleted when the add before it failed');
    assert.deepEqual(offeringWrites(s.page), ['POST /offerings'], 'stopped at the failing add');
  });

  test('rename of an option removed in another tab creates it under the new title', { timeout: TEST_TIMEOUT }, async (t) => {
    const s = await offersSetup(fresh, t, { saved: ['A'] });
    const [a] = await s.server();
    await s.rename('A', 'Z');
    await s.mock.api('DELETE', `/offerings/${a.id}`, { token: s.token });
    await s.save();
    await s.waitAnalytics();
    assert.deepEqual(await s.titles(), ['Z']);
  });

  test('removing an option already removed elsewhere counts as done', { timeout: TEST_TIMEOUT }, async (t) => {
    const s = await offersSetup(fresh, t, { saved: ['A', 'B'] });
    const a = (await s.server()).find((o) => o.title === 'A');
    await s.tick('A');
    await s.mock.api('DELETE', `/offerings/${a.id}`, { token: s.token });
    await s.save();
    await s.waitAnalytics();
    assert.deepEqual(await s.titles(), ['B']);
  });

  test('Esc cancels Rename and keeps the old title', { timeout: TEST_TIMEOUT }, async (t) => {
    const s = await offersSetup(fresh, t, { saved: ['A'] });
    await s.openRename('A');
    await s.setRename('Changed');
    await s.page.evaluate(() => document.querySelector('.own-rename input').focus());
    await s.page.press('Escape');
    await s.page.waitFor(() => !document.querySelector('.own-rename'), { message: 'rename field still open' });
    assert.deepEqual((await s.rows()).map((r) => r.title), ['A']);
  });

  test('titles are unique regardless of case: "spa" ticks the existing "Spa"', { timeout: TEST_TIMEOUT }, async (t) => {
    const s = await offersSetup(fresh, t, { saved: ['Spa', 'Gym'] });
    await s.tick('Spa');
    await s.add('spa');
    assert.deepEqual(await s.rows(), [{ title: 'Spa', ticked: true }, { title: 'Gym', ticked: true }]);
    await s.openRename('Gym');
    await s.submitRename('SPA');
    assert.equal(await s.renameOpen(), true, 'a case variant of another title is taken');
    assert.equal(await s.page.evaluate(() => document.getElementById('rename-error')?.textContent), '\u201cSPA\u201d is already in the list');
    assert.equal(await s.error(), '', 'said next to the field, not in the footer');
  });

  test('phone: switching on analytics keeps the scroll position and the focused switch', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page, mock, login } = await fresh(t, { viewport: { width: 375, height: 812, mobile: true } });
    await signIn({ page, login }, 2);
    await page.goto(`${mock.base}/admin/analytics?place=12`);
    await waitChart(page);
    await page.evaluate(() => document.querySelector('[data-focus="llm-2"]').scrollIntoView({ block: 'center' }));
    const before = await page.evaluate(() => window.scrollY);
    assert.ok(before > 100, `scrolled down (${before})`);
    await page.evaluate(() => document.querySelector('[data-focus="llm-2"]').click());
    // ТЗ v5 A.1: the tab adds Claude to ChatGPT.
    await until(() => page.evaluate(() => /llm=1,2/.test(location.search) && !!document.querySelector('svg.chart-multi')), 'chart for Claude');
    const after = await page.evaluate(() => window.scrollY);
    assert.ok(Math.abs(after - before) < 5, `scroll kept: ${before} → ${after}`);

    await page.evaluate(() => document.querySelector('[data-focus="offering-2"]').focus());
    await page.press('Enter');
    await until(() => page.evaluate(() => /offering=2/.test(location.search)), 'offering switched');
    assert.equal(await page.evaluate(() => document.activeElement?.dataset?.focus), 'offering-2', 'focus stays on the switch');
    assertNoJsErrors(page);
  });

  test('phone: a 300-character word in an offering wraps instead of widening the page', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page, mock, login } = await fresh(t, { viewport: { width: 375, height: 812, mobile: true } });
    const token = makeJwt(2);
    const long = await mock.seedOffering(token, 12, 'A'.repeat(300));
    await signIn({ page, login }, token);
    await page.goto(`${mock.base}/admin/analytics?place=12&offering=${long.id}`);
    await waitChart(page);
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    assert.ok(width <= 375, `scrollWidth ${width}`);
  });

  test('no hotels yet: the new-hotel form has no "Back to start" loop', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page, login } = await fresh(t);
    await login(1);
    await page.waitForPath('/admin/hotels/new');
    await page.waitFor(() => document.querySelector('#hotel-title'));
    assert.equal(await page.evaluate(() => [...document.querySelectorAll('header a')].some((a) => a.textContent === 'Back to start')), false);
  });
});
