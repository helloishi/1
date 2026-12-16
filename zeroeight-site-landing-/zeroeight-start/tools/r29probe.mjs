// node r29probe.mjs [port] : list visible elements with uppercase / letter-spacing / borders, per page
import { chromium } from 'playwright';
const port = process.argv[2] || 8843;
const b = await chromium.launch({ channel: 'chrome' });
const res = {};
for (const url of ['/start/?view=full', '/start/?view=short', '/start/surveys', '/start/staff-surveys', '/start/news']) {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.goto(`http://127.0.0.1:${port}${url}`, { waitUntil: 'load' }); await p.waitForTimeout(800);
  const r = await p.evaluate(() => {
    const out = [];
    for (const e of document.querySelectorAll('body *')) {
      if (e.closest('.hub')) continue;
      const cs = getComputedStyle(e);
      if (cs.textTransform !== 'uppercase') continue;
      const own = [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim();
      if (!own) continue;
      out.push((e.className && typeof e.className === 'string' ? e.className.split(' ')[0] : e.tagName) + ' :: ' + own.slice(0, 40));
    }
    return [...new Set(out)];
  });
  res[url] = r;
  await p.close();
}
for (const [u, r] of Object.entries(res)) { console.log('##', u); for (const x of r) if (/[a-z]/.test(x.split(' :: ')[1]) === false) console.log('  CAPS-IN-SOURCE', x); }
console.log('--- lowercase-in-source sample count:', Object.values(res).flat().filter(x => /[a-z]/.test(x.split(' :: ')[1])).length);
await b.close();
