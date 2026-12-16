import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome' });
for (const [w, url, sel, n] of [[1440, '?view=short', '.hub', 'hub-1440'], [390, '?view=short', '.hub', 'hub-390'], [1440, 'surveys', '.svhero', 'surveys-1440'], [390, 'staff-surveys', 'main', 'staff-390']]) {
  const p = await b.newPage({ viewport: { width: w, height: 1000 } });
  await p.goto('http://127.0.0.1:8840/start/' + url, { waitUntil: 'load' });
  const l = p.locator(sel).first(); await l.scrollIntoViewIfNeeded(); await p.waitForTimeout(1500);
  await p.screenshot({ path: `out/r29/final-${n}.png` }); await p.close();
}
process.exit(0);
