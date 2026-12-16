// fit.js: перелив каждой .page в print-режиме, по реальным границам детей. node fit.js file.html
const { chromium } = require('playwright');
(async () => {
  const proxy = process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined;
  const b = await chromium.launch({ proxy });
  const p = await b.newPage();
  await p.goto('file://' + require('path').resolve(process.argv[2]));
  await p.emulateMedia({ media: 'print' });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(800);
  // блоки с margin-top:auto прижаты к низу и прячут запас: на время замера убираем
  await p.addStyleTag({ content: '.page > .sigbox, .page > .offerwrap { margin-top: 0 !important }' });
  const sel = process.argv[3] || '.page';
  const r = await p.evaluate((sel) => [...document.querySelectorAll(sel)].map((el, i) => {
    const px = 96 / 25.4, pr = el.getBoundingClientRect();
    const pad = parseFloat(getComputedStyle(el).paddingBottom);
    let maxB = pr.top;
    el.querySelectorAll('*').forEach(c => { if (getComputedStyle(c).position === 'absolute' || c.classList.contains('in')) return; const cr = c.getBoundingClientRect(); if (cr.height > 0) maxB = Math.max(maxB, cr.bottom); });
    return { page: i + 1, content_mm: +((maxB - pr.top + pad) / px).toFixed(1), box_mm: +(pr.height / px).toFixed(1) };
  }), sel);
  let bad = false;
  for (const x of r) { const over = +(x.content_mm - x.box_mm).toFixed(1); if (over > 0) bad = true;
    console.log(`page ${x.page}: content ${x.content_mm}mm / box ${x.box_mm}mm  ${over > 0 ? 'OVER by ' + over + 'mm' : 'ok, spare ' + (-over) + 'mm'}`); }
  await b.close(); process.exit(bad ? 2 : 0);
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
