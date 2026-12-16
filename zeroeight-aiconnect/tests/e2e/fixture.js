// Shared e2e setup: one Chrome per file, and per test a fresh mock server plus a page in a fresh
// browser context. Everything is torn down in t.after().
import { describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launchChrome, chromeFound, SKIP_REASON } from './cdp.js';
import { startMock, makeJwt } from '../helpers/mock.js';

export { makeJwt };
export const uniq = (p) => `${p} ${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
export const TEST_TIMEOUT = 60000;

if (!chromeFound()) console.log(`# e2e skipped: ${SKIP_REASON}`);

export function e2eSuite(name, body) {
  describe(name, { skip: chromeFound() ? false : SKIP_REASON }, () => {
    const state = { browser: null };
    before(async () => { state.browser = await launchChrome(); }, { timeout: 60000 });
    after(async () => { await state.browser?.close(); }, { timeout: 30000 });

    // fresh(t) → { mock, page, login(companyId) }
    async function fresh(t, { env = {}, viewport } = {}) {
      const mock = await startMock(env);
      t.after(() => mock.stop());
      const page = await state.browser.newPage(viewport);
      t.after(() => page.close());
      const login = async (companyIdOrToken) => {
        const token = typeof companyIdOrToken === 'number' ? makeJwt(companyIdOrToken) : companyIdOrToken;
        await page.goto(`${mock.base}/admin/authorized?token=${encodeURIComponent(token)}`);
        return token;
      };
      return { mock, page, login };
    }
    body(fresh);
  });
}

// Build 55-39 ("From your website", behind the release gate WEB_OFFERINGS of ai-connect/texts.js): a test that pins the
// page as it is without that block (the menu's items, the fold on a phone from 3 items, the header) runs with the gate
// off — the mock's WEB_OFFERINGS_FLAG=off serves texts.js with it set to false, whatever the file says — so it holds for
// either release value; e2e/web-offerings-55-39.test.js pins the page with the block. Use: webOff(fresh)(t, opts), or
// pass webOff(fresh) where a helper takes `fresh` (wolkPage).
// Build 55-44, step 2: the same tests pin the menu without "Facts about your business" too (behind its own gate FACTS;
// the mock's FACTS_FLAG=off), for the same reason; e2e/facts-55-44.test.js pins the page with it.
export const webOff = (fresh) => (t, opts = {}) => fresh(t, { ...opts, env: { WEB_OFFERINGS_FLAG: 'off', FACTS_FLAG: 'off', ...(opts.env || {}) } });
// Build 55-44, step 2: a page without the facts item only (e2e/web-offerings-55-39.test.js pins "From your website" as
// the menu's last business item, as it was built).
export const factsOff = (fresh) => (t, opts = {}) => fresh(t, { ...opts, env: { FACTS_FLAG: 'off', ...(opts.env || {}) } });

export function assertNoJsErrors(page) {
  assert.deepEqual(page.consoleErrors, [], 'no console.error / uncaught exceptions');
}

export async function airCookie(page) {
  return (await page.getCookies()).find((c) => c.name === 'air_jwt') || null;
}
