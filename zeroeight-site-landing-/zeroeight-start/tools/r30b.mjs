import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage({ viewport: { width: 1440, height: 1000 } });
await p.goto('http://127.0.0.1:8840/start/surveys', { waitUntil: 'load' });
const ph = p.locator('#builder .svphone'); await ph.scrollIntoViewIfNeeded(); await p.waitForTimeout(800);
await ph.screenshot({ path: 'out/r30/builder-start.png' });
const biz = await p.locator('#builder [data-biz], #builder [data-case]').evaluateAll(n => n.map(e => e.dataset.biz || e.dataset.case));
console.log('biz buttons', biz);
for (const k of ['cafe','restaurant','hotel','salon']) {
  const btn = p.locator(`[data-set="key"][data-v="${k}"]`).first();
  if (await btn.count()) { await btn.click(); await p.waitForTimeout(500); }
  console.log(k, '|', (await p.locator('#builder .sv__new-menu').innerText().catch(()=>'none')).replace(/\n/g,' / '));
}
process.exit(0);
