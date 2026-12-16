// shoot.mjs <outDir> [base]: screenshots block by block (home short + full, surveys, staff, news) at 1440 and 390
import { chromium } from 'playwright';
import fs from 'fs';
const OUT = process.argv[2] || 'out/shoot';
const BASE = process.argv[3] || 'http://127.0.0.1:8840/start/';
fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: 'chrome' });

const HOME_SHORT = [['01-header-hero', '.header, .hero'], ['02-in-short', '#in-short']];
const HOME_FULL = [['03-how', '#how'], ['04-findings', '#findings-sec'], ['05-steps', '#steps'], ['06-prices', '#prices'],
  ['07-languages', '#ai-demo'], ['08-faq', '#faq'], ['09-pilot', '#pilot'], ['10-footer', '.footer']];

async function settle(p) {
  await p.addStyleTag({ content: '*,*::before,*::after{transition:none!important;animation-duration:0s!important;animation-delay:0s!important}[data-rise],[data-reveal-card]{opacity:1!important;transform:none!important}' });
  await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise(r => setTimeout(r, 30)); } scrollTo(0, 0); });
  await p.waitForTimeout(400);
}
async function blocks(p, list, tag) {
  for (const [name, sel] of list) {
    const els = p.locator(sel).filter({ visible: true });
    const n = await els.count();
    if (!n) { console.log('skip', name); continue; }
    if (n === 1) await els.first().screenshot({ path: `${OUT}/${tag}-${name}.png` });
    else { // several elements: one shot from the top of the first to the bottom of the last
      const boxes = []; for (let i = 0; i < n; i++) boxes.push(await els.nth(i).boundingBox());
      const y0 = Math.min(...boxes.map(x => x.y)), y1 = Math.max(...boxes.map(x => x.y + x.height));
      await p.screenshot({ path: `${OUT}/${tag}-${name}.png`, fullPage: true, clip: { x: 0, y: y0, width: p.viewportSize().width, height: y1 - y0 } });
    }
  }
}
for (const [w, h, tag] of [[1440, 900, 'd'], [390, 844, 'm']]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: tag === 'm' ? 2 : 1 });
  const p = await ctx.newPage();
  await p.goto(BASE + '?view=short'); await settle(p); await blocks(p, HOME_SHORT, tag);
  await p.goto(BASE + '?view=full'); await settle(p); await blocks(p, HOME_FULL, tag);
  for (const pg of ['surveys', 'staff-surveys', 'news']) {
    await p.goto(BASE + pg + '.html'); await settle(p);
    await p.screenshot({ path: `${OUT}/${tag}-page-${pg}.png`, fullPage: true });
  }
  await ctx.close();
}
await b.close();
console.log('shots in', OUT);
