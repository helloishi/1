import { chromium } from 'playwright';
const out = process.argv[2];
const b = await chromium.launch({ channel: 'chrome' });
for (const w of [390, 1440]) {
  const p = await b.newPage({ viewport: { width: w, height: 1000 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8840/start/?view=short', { waitUntil: 'load' });
  for (const [sel, n] of [['.qs', 'qs'], ['.svhome', 'svhome']]) {
    const l = p.locator(sel); await l.scrollIntoViewIfNeeded(); await p.waitForTimeout(1200);
    const h = await l.evaluate(e => Math.round(e.getBoundingClientRect().height));
    await l.screenshot({ path: `${out}/r27h-${n}-${w}.png` }); console.log(w, n, 'height', h);
  }
  console.log(w, 'errors', errs.length, errs.join(' | '), 'scrollW', await p.evaluate(() => document.documentElement.scrollWidth));
  await p.close();
}
process.exit(0);
