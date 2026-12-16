// Chart re-layout on resize must settle (final review, 20 Oct 2026): with real, layout-taking scrollbars a page
// scrollbar that appears and disappears must not make the chart redraw in a loop.
import { describe, before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { launchChrome, chromeFound, SKIP_REASON } from './cdp.js';
import { startMock, makeJwt } from '../helpers/mock.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

describe('e2e: chart resize with real scrollbars', { skip: chromeFound() ? false : SKIP_REASON }, () => {
  let browser, mock;
  before(async () => { mock = await startMock({}); browser = await launchChrome({ scrollbars: true }); });
  after(async () => { await browser?.close(); await mock?.stop(); });

  test('a page scrollbar toggling near the chart\'s size switch does not make it redraw in a loop', { timeout: 60000 }, async () => {
    const page = await browser.newPage({ width: 1081, height: 2000 });
    try {
      await page.goto(`${mock.base}/admin/authorized?token=${makeJwt(2)}`);
      await page.waitForText('The Ned');
      await page.goto(`${mock.base}/admin/analytics?place=12`);
      await page.waitFor(() => document.querySelector('svg.chart'), { message: 'chart' });
      // Classic 15px scrollbars (as on Windows, or macOS with a mouse), added through the CSSOM of styles.css.
      await page.evaluate(() => {
        const sheet = [...document.styleSheets].find((s) => s.href && s.href.endsWith('/styles.css'));
        sheet.insertRule('::-webkit-scrollbar { width: 15px; height: 15px; }', sheet.cssRules.length);
        sheet.insertRule('::-webkit-scrollbar-thumb { background: #888; }', sheet.cssRules.length);
      });
      await sleep(300);
      const contentBottom = await page.evaluate(() => Math.round(document.querySelector('.analytics').getBoundingClientRect().bottom + scrollY + 8));
      await page.evaluate(() => {
        window.__redraws = 0;
        new MutationObserver((recs) => {
          for (const r of recs) for (const n of r.addedNodes) if (n.nodeName === 'svg') window.__redraws += 1;
        }).observe(document.querySelector('.chart-area'), { childList: true });
      });
      // A viewport just shorter than the page: the scrollbar appears and narrows the chart box by 15px.
      await page.setViewport(1081, contentBottom - 20);
      await sleep(2000);
      const redraws = await page.evaluate(() => window.__redraws);
      assert.ok(redraws <= 1, `the chart settles: ${redraws} redraws in 2s`);
      assert.deepEqual(page.consoleErrors, []);
    } finally {
      await page.close();
    }
  });

  test('a redraw after a resize keeps keyboard focus on the same point', { timeout: 60000 }, async () => {
    const page = await browser.newPage({ width: 1280, height: 900 });
    try {
      await page.goto(`${mock.base}/admin/authorized?token=${makeJwt(2)}`);
      await page.waitForText('The Ned');
      await page.goto(`${mock.base}/admin/analytics?place=12`);
      await page.waitFor(() => document.querySelector('svg.chart'), { message: 'chart' });
      await page.evaluate(() => document.querySelectorAll('svg.chart g.pt')[2].focus());
      const before = await page.evaluate(() => document.querySelector('svg.chart').getAttribute('viewBox'));
      await page.setViewport(1100, 900);
      await page.waitFor((vb) => document.querySelector('svg.chart').getAttribute('viewBox') !== vb, { message: 'chart redrawn' }, before);
      const focused = await page.evaluate(() => [...document.querySelectorAll('svg.chart g.pt')].indexOf(document.activeElement));
      assert.equal(focused, 2, 'the same point keeps focus after the redraw');
    } finally {
      await page.close();
    }
  });

  test('desktop, short window (1280×460): the chart column is not sticky and has no scroll of its own; the page scrolls to its legend and statistics', { timeout: 60000 }, async () => {
    const page = await browser.newPage({ width: 1280, height: 460 });
    try {
      await page.goto(`${mock.base}/admin/authorized?token=${makeJwt(2)}`);
      await page.waitForText('The Ned');
      // A long question list makes the page much taller than the window.
      const questions = Array.from({ length: 30 }, (_, i) => ({
        id: 1000 + i, active: true, offering_id: 1, created_at: '2026-10-19T18:05:06.429Z',
        text: `Question ${i + 1}: which London hotels are best for this option?`, updated_at: '2026-10-19T18:05:06.429Z',
      }));
      await page.route(/\/api\/v2\/questions$/, () => ({ status: 200, body: questions }));
      await page.route(/\/api\/v2\/analytics_data\.json\?/, () => ({ status: 200, body: [
        { id: 9601, created_at: '2026-10-01T10:00:00.000Z', mentions_count: 1, min_position: 3 },
        { id: 9602, created_at: '2026-10-08T10:00:00.000Z', mentions_count: 0, min_position: null },
        { id: 9603, created_at: '2026-10-15T10:00:00.000Z', mentions_count: 1, min_position: 1 },
      ] }));
      await page.goto(`${mock.base}/admin/analytics?place=12`);
      await page.waitFor(() => document.querySelector('svg.chart'), { message: 'chart' });
      const r = await page.evaluate(async () => {
        const col = document.querySelector('.col-chart');
        const cs = getComputedStyle(col);
        const own = { position: cs.position, overflowY: cs.overflowY, scrollHeight: col.scrollHeight, clientHeight: col.clientHeight };
        // Scroll the page (not the column) until the key is at the bottom of the window.
        const hint = document.querySelector('.chart-key');
        window.scrollTo(0, Math.round(hint.getBoundingClientRect().bottom + scrollY - innerHeight + 8));
        await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
        const b = hint.getBoundingClientRect();
        return { ...own, top: Math.round(b.top), bottom: Math.round(b.bottom), viewport: innerHeight, scrolled: scrollY, colScrollTop: col.scrollTop };
      });
      assert.equal(r.position, 'static', 'sticky only at ≥960 wide and ≥820 high');
      assert.equal(r.overflowY, 'visible', 'no scroll box of its own');
      assert.ok(r.scrollHeight <= r.clientHeight + 1, `the column does not scroll (${r.scrollHeight} > ${r.clientHeight})`);
      assert.ok(r.scrolled > 0, 'the page scrolled');
      assert.equal(r.colScrollTop, 0);
      assert.ok(r.top >= 0 && r.bottom <= r.viewport, `the page brings the key into view: ${JSON.stringify(r)}`);
    } finally {
      await page.close();
    }
  });
});
