import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome' });
for (const w of [390, 1440]) {
  const p = await b.newPage({ viewport: { width: w, height: 1000 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8840/start/staff-surveys', { waitUntil: 'load' }); await p.waitForTimeout(700);
  await p.screenshot({ path: `out/r27/r27e-staff-${w}.png`, fullPage: true });
  console.log(w, 'errors', errs.length, 'scrollW', await p.evaluate(() => document.documentElement.scrollWidth), 'h', await p.evaluate(() => document.body.scrollHeight));
  await p.close();
}
process.exit(0);
