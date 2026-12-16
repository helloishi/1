// node r29shots.mjs <prefix> [port] [only] : full-page shots split in chunks for r29 design audit
import { chromium } from 'playwright';
const pre = process.argv[2] || 'before', port = process.argv[3] || 8843, only = process.argv[4] || '';
const out = new URL('./out/r29/', import.meta.url).pathname;
const pages = [
  ['home-short', '/start/?view=short', [390, 1440, 768]],
  ['home-full', '/start/?view=full', [390, 1440]],
  ['surveys', '/start/surveys', [390, 1440]],
  ['staff', '/start/staff-surveys', [390, 1440]],
  ['news', '/start/news', [390, 1440]],
];
const b = await chromium.launch({ channel: 'chrome' });
for (const [name, url, ws] of pages) {
  if (only && !name.startsWith(only)) continue;
  for (const w of ws) {
    const p = await b.newPage({ viewport: { width: w, height: w < 800 ? 844 : 900 } });
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(`http://127.0.0.1:${port}${url}`, { waitUntil: 'load' });
    await p.waitForTimeout(600);
    // scroll through to trigger observers
    const H = await p.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < H; y += 700) { await p.evaluate(v => scrollTo(0, v), y); await p.waitForTimeout(60); }
    await p.evaluate(() => { document.querySelectorAll('[data-rise]').forEach(e => e.classList.add('is-in')); scrollTo(0, 0); });
    await p.waitForTimeout(900);
    const h = await p.evaluate(() => document.documentElement.scrollHeight);
    const sw = await p.evaluate(() => document.documentElement.scrollWidth);
    const step = w < 800 ? 1600 : 1100; let i = 0;
    for (let y = 0; y < h; y += step) {
      await p.screenshot({ path: `${out}${pre}-${name}-${w}-${String(++i).padStart(2, '0')}.png`, fullPage: true, clip: { x: 0, y, width: w, height: Math.min(step, h - y) } });
    }
    console.log(name, w, 'h', h, 'chunks', i, 'scrollW', sw, 'errors', errs.length, errs.join('|'));
    await p.close();
  }
}
await b.close();
