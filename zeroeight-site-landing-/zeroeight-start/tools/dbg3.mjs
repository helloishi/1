import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage({ viewport: { width: 1440, height: 1000 } });
await p.goto('http://127.0.0.1:8840/start/surveys', { waitUntil: 'load' });
await p.click('#builder [data-act="next"]'); await p.waitForTimeout(800);
console.log(await p.evaluate(() => { const b = document.querySelector('#builder .sv__bar'); if (!b) return 'no bar'; const s = b.firstElementChild; const cs = getComputedStyle(b); return JSON.stringify({ bar: b.getBoundingClientRect().height, display: cs.display, op: cs.opacity, w: s.style.width, sw: s.getBoundingClientRect().width }); }));
process.exit(0);
