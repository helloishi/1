const { chromium } = require('playwright');
const path = require('path');
const out = process.argv[2] || 'chart.png';
const scale = Number(process.argv[3] || 2);
(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: scale });
  await pg.goto('file://' + path.join(__dirname, 'chart.html'));
  await pg.evaluate(() => document.fonts.ready);
  await pg.locator('svg').screenshot({ path: path.join(__dirname, out) });
  await b.close();
  console.log('rendered', out);
})();
