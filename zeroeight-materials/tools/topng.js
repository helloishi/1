const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path');
const [file, outDir, prefix] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 900, height: 1200 }, deviceScaleFactor: 2 });
  await p.setContent('<!doctype html><html lang="en"><head><meta charset="utf-8"></head><body>' + fs.readFileSync(file, 'utf8') + '</body></html>', { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  const sheets = await p.$$('.sheet');
  for (let i = 0; i < sheets.length; i++) {
    const o = path.join(outDir, prefix + '-' + (i + 1) + '.png');
    await sheets[i].screenshot({ path: o });
    console.log(o);
  }
  await b.close();
})();
