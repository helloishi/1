import { chromium } from 'playwright';
const o = 'out/r30', b = await chromium.launch({ channel: 'chrome' });
for (const w of [1440, 390]) {
  const p = await b.newPage({ viewport: { width: w, height: 1000 } });
  await p.goto('http://127.0.0.1:8840/start/', { waitUntil: 'load' });
  await p.locator('.hub').scrollIntoViewIfNeeded(); await p.waitForTimeout(900);
  await p.locator('.hub').screenshot({ path: `${o}/hub-${w}.png` });
  await p.screenshot({ path: `${o}/home-top-${w}.png` });
  const cta = p.locator('.btn--filled.btn--inv:visible').first(); if (await cta.count()) { await cta.scrollIntoViewIfNeeded(); await p.waitForTimeout(400); await p.screenshot({ path: `${o}/check-${w}.png` }); }
  const sv = p.locator('.svhome:visible').first(); if (await sv.count()) { await sv.scrollIntoViewIfNeeded(); await p.waitForTimeout(600); await sv.screenshot({ path: `${o}/svhome-${w}.png` }); }
  await p.close();
}
const p = await b.newPage({ viewport: { width: 1440, height: 1000 } });
await p.goto('http://127.0.0.1:8840/start/surveys', { waitUntil: 'load' });
const ph = p.locator('#builder .svphone'); await ph.scrollIntoViewIfNeeded(); await p.waitForTimeout(800);
await p.click('[data-set="startBtns"][data-v="menu"]').catch(()=>{}); await p.waitForTimeout(500);
await ph.screenshot({ path: `${o}/builder-start.png` });
console.log(await p.locator('#builder .sv__new-menu').innerText().catch(()=>'no menu box'));
await p.screenshot({ path: `${o}/surveys-top.png` });
process.exit(0);
