import { chromium } from 'playwright';
const out = process.argv[2];
const b = await chromium.launch({ channel: 'chrome' });
for (const w of [390, 1440]) {
  const p = await b.newPage({ viewport: { width: w, height: 1000 } });
  await p.goto('http://127.0.0.1:8840/start/surveys', { waitUntil: 'load' });
  const ph = p.locator('#builder .svphone');
  await ph.scrollIntoViewIfNeeded(); await p.waitForTimeout(700);
  const shots = [];
  const shot = async n => { await p.waitForTimeout(500); await ph.screenshot({ path: `${out}/r26-${n}-${w}.png` }); shots.push(n); };
  await shot('1start');
  await p.click('#builder [data-act="next"]'); await shot('2found');
  await p.locator('#builder [data-choose]').nth(0).click(); await shot('3rate');
  await p.click('#builder [data-rate="4"]'); await p.locator('#builder [data-pick]').nth(1).click(); await shot('4liked');
  await p.click('#builder [data-act="next"]'); await p.click('#builder [data-act="next"]'); await p.waitForTimeout(400);
  await p.locator('#builder [data-choose]').nth(2).click(); await p.waitForTimeout(500);
  await p.click('[data-set="links"][data-v="review"]'); await p.click('[data-set="links"][data-v="tripadvisor"]'); await p.click('[data-set="links"][data-v="facebook"]');
  await p.click('#builder [data-nps="8"]'); await shot('5end');
  await p.close();
}
process.exit(0);
