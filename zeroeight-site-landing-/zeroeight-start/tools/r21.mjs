import { chromium } from 'playwright';
const out = process.argv[2];
const b = await chromium.launch({ channel: 'chrome' });
for (const w of [390, 1440]) {
  const p = await b.newPage({ viewport: { width: w, height: 1000 } });
  await p.goto('http://127.0.0.1:8840/start/surveys', { waitUntil: 'load' });
  await p.waitForTimeout(600);
  await p.screenshot({ path: `${out}/r21-top-${w}.png` });
  const bl = p.locator('#builder');
  await bl.scrollIntoViewIfNeeded();
  await p.click('#builder [data-act="next"]'); await p.waitForTimeout(400);
  await p.click('#builder [data-choose="ChatGPT, Claude or another AI"]'); await p.waitForTimeout(500);
  await p.locator('#builder [data-pick]').nth(0).click(); await p.click('#builder [data-act="next"]'); await p.waitForTimeout(500);
  await p.click('#builder [data-rate="5"]'); await p.waitForTimeout(500);
  await p.locator('#builder [data-pick]').nth(0).click(); await p.locator('#builder [data-pick]').nth(2).click();
  await bl.screenshot({ path: `${out}/r21-builder-${w}.png` });
  await p.click('#builder [data-act="next"]'); await p.waitForTimeout(400);
  await p.click('#builder [data-act="next"]'); await p.waitForTimeout(400);
  await p.locator('#builder [data-choose]').nth(1).click(); await p.waitForTimeout(500);
  await p.click('#builder [data-nps="10"]'); await p.waitForTimeout(800);
  await bl.screenshot({ path: `${out}/r21-end-${w}.png` });
  await p.locator('[data-svdash]').screenshot({ path: `${out}/r21-dash-${w}.png` });
  await p.goto('http://127.0.0.1:8840/start/', { waitUntil: 'load' });
  const hm = p.locator('.svhome'); await hm.scrollIntoViewIfNeeded(); await p.waitForTimeout(900);
  await hm.screenshot({ path: `${out}/r21-home-${w}.png` });
  await p.close();
}
process.exit(0);
