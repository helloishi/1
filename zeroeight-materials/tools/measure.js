const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path');
const src = process.argv[2];
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 794, height: 1123 } });
  for (const f of ['gbc-audit.html','ubereats.html','offer.html']) {
    await p.setContent('<!doctype html><html><head><meta charset="utf-8"></head><body>' + fs.readFileSync(path.join(src,f),'utf8') + '</body></html>', { waitUntil: 'networkidle' });
    await p.emulateMedia({ media: 'print' });
    const r = await p.evaluate(() => [...document.querySelectorAll('.sheet')].map(s => [s.id || 'sheet', Math.round(s.getBoundingClientRect().width), Math.round(s.scrollHeight)]));
    console.log(f, JSON.stringify(r));
  }
  await b.close();
})();
