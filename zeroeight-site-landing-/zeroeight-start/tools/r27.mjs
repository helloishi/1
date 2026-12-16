import { chromium } from 'playwright';
const out = process.argv[2];
const b = await chromium.launch({ channel: 'chrome' });
for (const w of [390, 1440]) {
  const p = await b.newPage({ viewport: { width: w, height: 1000 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8840/start/surveys', { waitUntil: 'load' });
  await p.waitForTimeout(600);
  await p.screenshot({ path: `${out}/r27-hero-${w}.png` });
  const ph = p.locator('#builder .svphone');
  await ph.scrollIntoViewIfNeeded(); await p.waitForTimeout(600);
  await ph.screenshot({ path: `${out}/r27-start-${w}.png` });
  await p.click('#builder [data-act="next"]'); await p.waitForTimeout(600);
  await ph.screenshot({ path: `${out}/r27-found-${w}.png` });
  await p.locator('#builder [data-choose]').nth(0).click(); await p.waitForTimeout(500);
  await ph.screenshot({ path: `${out}/r27-rate-${w}.png` });
  const db = p.locator('[data-svdash]'); await db.scrollIntoViewIfNeeded(); await p.waitForTimeout(500);
  await db.screenshot({ path: `${out}/r27-dash-${w}.png` });
  console.log(w, 'errors:', errs.length, errs.join(' | '));
  await p.close();
}
const p = await b.newPage({ viewport: { width: 1440, height: 1000 } });
await p.goto('http://127.0.0.1:8840/start/?view=full', { waitUntil: 'load' });
const lang = p.locator('[data-chat="langList"]'); await lang.scrollIntoViewIfNeeded(); await p.waitForTimeout(800);
await lang.screenshot({ path: `${out}/r27-langs.png` });
const car = p.locator('.gal--survey'); 
console.log('region:', await p.textContent('[data-chat="region"]'));
process.exit(0);
