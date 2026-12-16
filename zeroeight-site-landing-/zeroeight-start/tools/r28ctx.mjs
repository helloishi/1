import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome' });
for (const w of [390, 1440]) {
  const p = await b.newPage({ viewport: { width: w, height: 1000 } });
  await p.goto('http://127.0.0.1:8842/start/?view=short', { waitUntil: 'load' });
  const s = p.locator('#in-short'); await s.scrollIntoViewIfNeeded(); await p.waitForTimeout(1500);
  await p.evaluate(() => document.querySelectorAll('[data-rise]').forEach(e => e.classList.add('is-in')));
  await p.waitForTimeout(800);
  const bb = await s.boundingBox();
  await p.screenshot({ path: `designer/shots/ctx-${w}.png`, fullPage: true, clip: { x: 0, y: bb.y, width: w, height: Math.min(bb.height, 2400) } });
  await p.close();
}
await b.close();
