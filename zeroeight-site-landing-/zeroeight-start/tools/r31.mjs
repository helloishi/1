import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome' });
for (const w of [1440, 390]) {
  const p = await b.newPage({ viewport: { width: w, height: 1000 } });
  await p.goto('http://127.0.0.1:8840/start/#prices', { waitUntil: 'load' }); await p.waitForTimeout(1200);
  const s = p.locator('#prices'); await s.scrollIntoViewIfNeeded(); await p.waitForTimeout(1500);
  await s.screenshot({ path: `out/r31/prices-${w}.png` });
  await p.close();
}
process.exit(0);
