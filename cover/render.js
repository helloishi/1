const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 800 }, deviceScaleFactor: 2 });
  await p.goto('file:///home/user/1/cover/cover.html');
  await p.waitForTimeout(500);
  await p.screenshot({ path: '/home/user/1/cover/blue-40-minutes-1992.png' });
  await b.close();
})();
