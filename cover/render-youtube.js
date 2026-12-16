const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 });
  p.on('console', m => console.log('console:', m.text()));
  p.on('pageerror', e => console.log('pageerror:', e.message));
  await p.goto('file:///home/user/1/cover/youtube.html');
  await p.waitForSelector('body[data-ready="1"]');
  await p.waitForTimeout(600);
  await p.screenshot({ path: '/home/user/1/cover/blue-40-minutes-1992-youtube.png' });
  await b.close();
})();
