import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome' }), o = 'out/r32', B = 'http://127.0.0.1:8840/start/';
const errs = [];
for (const w of [1440, 390]) {
  const p = await b.newPage({ viewport: { width: w, height: 900 } });
  p.on('pageerror', e => errs.push(w + ' ' + e.message)); p.on('console', m => m.type() === 'error' && errs.push(w + ' console ' + m.text()));
  await p.goto(B + 'news?api=1', { waitUntil: 'load' }); await p.waitForTimeout(1200);
  await p.screenshot({ path: `${o}/list-${w}.png`, fullPage: true });
  const info = await p.evaluate(() => ({ big: document.querySelectorAll('.nc--big').length, grid: document.querySelectorAll('.nc-grid .nc').length, more: !!document.querySelector('.nc-more'), chips: [...document.querySelectorAll('.nc-chip')].map(c => c.textContent), unpub: /must not show/.test(document.body.innerText), sideways: document.documentElement.scrollWidth > innerWidth }));
  await p.click('.nc-more'); await p.waitForTimeout(300);
  info.afterMore = await p.locator('.nc-grid .nc').count(); info.focus = await p.evaluate(() => document.activeElement.className);
  await p.click('.nc-chip:has-text("Cases")'); await p.waitForTimeout(300);
  info.cases = await p.locator('.nc').count(); info.casesMeta = await p.locator('.nc__meta').allTextContents();
  console.log(w, JSON.stringify(info));
  await p.goto(B + 'news?api=1&id=2', { waitUntil: 'load' }); await p.waitForTimeout(1000);
  await p.screenshot({ path: `${o}/article-${w}.png`, fullPage: true });
  console.log(w, 'article', JSON.stringify(await p.evaluate(() => ({ title: document.title, meta: document.querySelector('.article__meta')?.textContent, more: document.querySelectorAll('.article__more .nc').length, listHidden: document.querySelector('.notes__list').hidden, filterHidden: document.querySelector('.notes__filter').hidden, sideways: document.documentElement.scrollWidth > innerWidth }))));
  await p.goto(B + 'news', { waitUntil: 'load' }); await p.waitForTimeout(800);
  await p.screenshot({ path: `${o}/demo-${w}.png`, fullPage: true });
  await p.goto(B + '?api=1', { waitUntil: 'load' }); await p.waitForTimeout(800);
  await p.locator('.view-switch__btn:visible').nth(1).click(); await p.waitForTimeout(600);
  const l = p.locator('#latest'); if (await l.isVisible()) { await l.scrollIntoViewIfNeeded(); await p.waitForTimeout(800); await l.screenshot({ path: `${o}/home-latest-${w}.png` }); } else console.log(w, 'latest hidden');
  await p.close();
}
console.log('errors', errs);
process.exit(0);
