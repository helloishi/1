// node r29borders.mjs [port] : visible elements with a full border (outline look), grouped by class
import { chromium } from 'playwright';
const port = process.argv[2] || 8843;
const b = await chromium.launch({ channel: 'chrome' });
const all = {};
for (const url of ['/start/?view=full', '/start/?view=short', '/start/surveys', '/start/staff-surveys', '/start/news']) {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.goto(`http://127.0.0.1:${port}${url}`, { waitUntil: 'load' }); await p.waitForTimeout(800);
  const r = await p.evaluate(() => {
    const out = {};
    for (const e of document.querySelectorAll('body *')) {
      if (e.closest('.hub')) continue;
      const cs = getComputedStyle(e);
      const w = ['Top', 'Right', 'Bottom', 'Left'].map(s => parseFloat(cs['border' + s + 'Width']) && cs['border' + s + 'Style'] !== 'none' ? 1 : 0);
      if (w.join('') !== '1111') continue;
      if (cs.borderTopColor === 'rgba(0, 0, 0, 0)' || cs.borderTopColor === 'transparent') continue;
      const k = (typeof e.className === 'string' && e.className ? e.className.trim().split(/\s+/).slice(0,2).join('.') : e.tagName) + ' [' + cs.borderTopStyle + ' ' + cs.borderTopWidth + ' ' + cs.borderTopColor + ']';
      out[k] = (out[k] || 0) + 1;
    }
    return out;
  });
  for (const [k, v] of Object.entries(r)) all[k] = (all[k] || '') + url.replace('/start/', '') + ':' + v + ' ';
  await p.close();
}
for (const [k, v] of Object.entries(all).sort()) console.log(k, '=>', v);
await b.close();
