import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto('http://127.0.0.1:8840/start/surveys', { waitUntil: 'load' });
await p.waitForTimeout(500);
console.log(await p.evaluate(() => [...document.body.innerText.matchAll(/.{0,30}\p{Extended_Pictographic}.{0,10}/gu)].map(m => m[0])));
process.exit(0);
