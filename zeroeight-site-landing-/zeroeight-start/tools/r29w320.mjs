import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome' });
for (const [n, u] of [['home', '/start/?view=short'], ['surveys', '/start/surveys'], ['staff', '/start/staff-surveys']]) {
  const p = await b.newPage({ viewport: { width: 320, height: 700 } });
  await p.goto('http://127.0.0.1:8843' + u, { waitUntil: 'load' }); await p.waitForTimeout(800);
  await p.screenshot({ path: new URL(`./out/r29/after-w320-${n}.png`, import.meta.url).pathname });
  console.log(n, await p.evaluate(() => document.documentElement.scrollWidth));
  await p.close();
}
await b.close();
