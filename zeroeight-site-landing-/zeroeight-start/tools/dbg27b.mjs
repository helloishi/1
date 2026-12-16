import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage({ viewport: { width: 1440, height: 1000 } });
await p.goto('http://127.0.0.1:8840/start/surveys', { waitUntil: 'load' });
await p.click('#builder [data-act="next"]'); await p.waitForTimeout(700);
console.log(await p.evaluate(() => {
  const out = [];
  let n = document.querySelector('#builder .sv__back');
  while (n && !n.classList.contains('svphone__screen')) { const cs = getComputedStyle(n); const r = n.getBoundingClientRect(); out.push([n.className, 'm=' + cs.margin, 'p=' + cs.padding, 'x=' + Math.round(r.left), 'w=' + Math.round(r.width), 'bg=' + cs.backgroundColor, 'pos=' + cs.position]); n = n.parentElement; }
  return out.map(x => x.join(' ')).join('\n');
}));
process.exit(0);
