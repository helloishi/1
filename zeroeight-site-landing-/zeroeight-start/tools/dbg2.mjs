import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
p.on('pageerror', e => console.log('ERR', e.message));
await p.goto('http://127.0.0.1:8840/start/?view=full', { waitUntil: 'load' });
await p.click('[data-pilot-toggle]'); await p.waitForTimeout(500);
await p.click('.car__tab[data-slide="2"]'); await p.waitForTimeout(600);
for (const sel of ['#slide-2 [data-act="next"]', '#slide-2 [data-choose="Google"]', '#slide-2 [data-rate="2"]', '#slide-2 [data-pick="Long wait"]', '#slide-2 [data-act="next"]', 'FILL', '#slide-2 [data-act="next"]', '#slide-2 [data-choose="No, thanks"]', '#slide-2 [data-nps="3"]']) {
  if (sel === 'FILL') { await p.fill('#slide-2 [data-text]', 'Waited.').then(() => console.log('ok fill')).catch(e => console.log('FAIL fill', e.message.split('\n')[0])); continue; }
  try { await p.click(sel, { timeout: 3000 }); console.log('ok', sel); }
  catch (e) { console.log('FAIL', sel, e.message.split('\n').slice(0, 6).join(' | ')); console.log(await p.evaluate(s => { const n = document.querySelector(s); if (!n) return 'none'; const r = n.getBoundingClientRect(); return JSON.stringify({ r, vis: getComputedStyle(n).visibility, op: getComputedStyle(n).opacity, txt: n.textContent }); }, sel)); }
  await p.waitForTimeout(500);
}
await p.screenshot({ path: 'out/dbg-slide.png' });
process.exit(0);
