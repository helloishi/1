// fit.mjs — watch the phone through a whole cycle: does every answer fit above the input?
import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome' });
await Promise.all([390, 1440].map(async w => {
  const p = await b.newPage({ viewport: { width: w, height: 900 } });
  await p.goto('http://127.0.0.1:8840/start/', { waitUntil: 'load' });
  await p.locator('.ph').scrollIntoViewIfNeeded();
  const seen = {};
  for (let t = 0; t < 200; t++) {
    const s = await p.evaluate(() => { const c = document.querySelector('.ph__chat'), tag = c.querySelector('.ph__tag');
      return tag ? { lang: document.querySelector('[data-ph="lang"]').textContent, over: c.scrollHeight - c.clientHeight } : null; });
    if (s) seen[s.lang] = Math.max(seen[s.lang] ?? -999, s.over);
    await p.waitForTimeout(250);
  }
  console.log(w, Object.keys(seen).length, 'frames', JSON.stringify(seen));
}));
process.exit(0);
