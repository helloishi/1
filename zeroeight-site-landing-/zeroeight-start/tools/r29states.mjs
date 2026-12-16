// node r29states.mjs <prefix> [port] : viewport shots of states (sticky CTA, menus, modals, pilot slides)
import { chromium } from 'playwright';
const pre = process.argv[2] || 'before', port = process.argv[3] || 8843;
const out = new URL('./out/r29/', import.meta.url).pathname, base = `http://127.0.0.1:${port}/${process.argv[4] || 'start'}/`;
const b = await chromium.launch({ channel: 'chrome' });
const shot = async (w, url, name, fn) => {
  const p = await b.newPage({ viewport: { width: w, height: w < 800 ? 844 : 900 } });
  await p.goto(base + url, { waitUntil: 'load' }); await p.waitForTimeout(700);
  try { await fn(p); } catch (e) { console.log(name, 'ERR', e.message.split('\n')[0]); }
  await p.waitForTimeout(700);
  await p.screenshot({ path: `${out}${pre}-state-${name}-${w}.png` }); await p.close();
};
await shot(390, '?view=short', 'sticky', async p => { await p.evaluate(() => scrollTo(0, 1700)); await p.waitForTimeout(500); });
await shot(390, '?view=short', 'mnav', async p => { await p.click('.menu-btn'); });
await shot(1440, '?view=short', 'dropdown', async p => { await p.click('.nav__dd >> nth=0'); });
await shot(1440, '?view=full#privacy', 'privacy', async p => {});
await shot(390, '?view=full#privacy', 'privacy', async p => {});
await shot(1440, '?view=full', 'quick', async p => { await p.evaluate(() => document.querySelector('.btn--m.btn--outline[data-open="quick"]').click()); });
await shot(390, '?view=full', 'buy', async p => { await p.evaluate(() => document.querySelector('[data-buy="basic"]').click()); });
await shot(1440, '?view=full', 'steps', async p => { await p.evaluate(() => document.querySelector('[data-open="steps"]').click()); });
await shot(1440, '?view=full', 'pilot', async p => { await p.evaluate(() => document.querySelector('[data-pilot-toggle]').click()); await p.waitForTimeout(600); await p.evaluate(() => document.querySelector('#pilot').scrollIntoView()); await p.waitForTimeout(400); await p.evaluate(() => scrollBy(0, 60)); });
await shot(390, '?view=full', 'pilot', async p => { await p.evaluate(() => document.querySelector('[data-pilot-toggle]').click()); await p.waitForTimeout(600); await p.evaluate(() => document.querySelector('#pilot').scrollIntoView()); await p.waitForTimeout(400); await p.evaluate(() => scrollBy(0, 200)); });
await b.close();
