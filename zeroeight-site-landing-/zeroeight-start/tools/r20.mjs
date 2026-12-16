import { chromium } from 'playwright';
const out = process.argv[2];
const b = await chromium.launch({ channel: 'chrome' });
const errs = [];
for (const w of [390, 1440]) {
  const p = await b.newPage({ viewport: { width: w, height: 1100 } });
  p.on('pageerror', e => errs.push(w + ' ' + e.message));
  await p.goto('http://127.0.0.1:8840/start/?view=full', { waitUntil: 'load' });
  await p.locator('#ai-demo').scrollIntoViewIfNeeded(); await p.waitForTimeout(800);
  await p.click('#ai-demo .chat__all summary');
  await p.locator('[data-chat="langList"] button').nth(8).click(); await p.waitForTimeout(4500);
  await p.locator('#ai-demo .cdemo__panel').screenshot({ path: `${out}/r20-chat-${w}.png` });
  console.log(w, 'overflow', await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), 'q:', await p.textContent('[data-bind="chatQ"]'), '|', await p.textContent('[data-chat="region"]'), '|', await p.textContent('[data-chat="count"]'));
  await p.close();
}
console.log('errors', errs);
process.exit(0);
