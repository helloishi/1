// node r28.mjs <outDir> [port] [prefix] : hub screenshots at 390 / 1440 (+ frames), errors, horizontal scroll
import { chromium } from 'playwright';
const out = process.argv[2], port = process.argv[3] || 8842, pre = process.argv[4] || 'hub';
const b = await chromium.launch({ channel: 'chrome' });
for (const w of [320, 390, 760, 1024, 1440]) {
  const p = await b.newPage({ viewport: { width: w, height: 1000 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(`http://127.0.0.1:${port}/start/?view=short`, { waitUntil: 'load' });
  const hub = p.locator('.hub');
  await hub.scrollIntoViewIfNeeded(); await p.waitForTimeout(1400);
  await hub.screenshot({ path: `${out}/${pre}-${w}.png` });
  if (w === 390 || w === 1440) {
    for (const t of [1, 2]) { await p.waitForTimeout(900); await hub.screenshot({ path: `${out}/${pre}-${w}-f${t}.png` }); }
  }
  const sw = await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
  console.log(w, 'errors:', errs.length, errs.join(' | '), 'scrollW', sw.join('/'));
  await p.close();
}
// reduced motion
const p = await b.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
await p.goto(`http://127.0.0.1:${port}/start/?view=short`, { waitUntil: 'load' });
const hub = p.locator('.hub'); await hub.scrollIntoViewIfNeeded(); await p.waitForTimeout(1200);
await hub.screenshot({ path: `${out}/${pre}-1440-reduced.png` });
const pm = await b.newPage({ viewport: { width: 390, height: 900 }, reducedMotion: 'reduce' });
await pm.goto(`http://127.0.0.1:${port}/start/?view=short`, { waitUntil: 'load' });
const hm = pm.locator('.hub'); await hm.scrollIntoViewIfNeeded(); await pm.waitForTimeout(1200);
await hm.screenshot({ path: `${out}/${pre}-390-reduced.png` });
await b.close();
