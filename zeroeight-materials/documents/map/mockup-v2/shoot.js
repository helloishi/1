const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const dir = __dirname;
  const only = process.argv.slice(2);
  const shots = [
    ['desktop-first-visit', 1440, 900], ['desktop-display', 1440, 900], ['desktop-landmark', 1440, 900], ['desktop-place-card', 1440, 900],
    ['desktop-neighbourhood', 1440, 900], ['phone-first-visit', 390, 844], ['phone-legend-display', 390, 844], ['desktop-header-widths', 1480, 330],
    ['desktop-first-visit', 1440, 1180, 'desktop-first-visit-tall'], ['desktop-landmark', 1440, 1560, 'desktop-landmark-tall'],
    ['desktop-place-card', 1440, 1520, 'desktop-place-card-tall'], ['desktop-neighbourhood', 1440, 1160, 'desktop-neighbourhood-tall'],
  ];
  for (const [name, w, h, out] of shots) {
    if (only.length && !only.includes(out || name)) continue;
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    const p = await ctx.newPage();
    p.on('console', m => console.log('  [console]', m.text()));
    p.on('pageerror', e => console.log('  [pageerror]', e.message));
    await p.addInitScript(() => { window.__dbg = true; }); await p.goto('file://' + path.join(dir, name + '.html'));
    await p.waitForFunction(() => window.__laid === true, null, { timeout: 15000 });
    await p.waitForTimeout(150);
    const rep = await p.evaluate(() => window.__layout);
    const chk = await p.evaluate(() => {
      const r = {};
      r.noto = document.fonts.check('600 12px "Noto Sans"');
      const dh = document.getElementById('dh'); if (dh) r.drawerHead = Math.round(dh.getBoundingClientRect().height);
      const tabs = document.getElementById('tabs'); if (tabs) r.tabsOverflow = tabs.scrollWidth - tabs.clientWidth;
      r.cut = [...document.querySelectorAll('.one')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent.trim().slice(0, 60) + ' (+' + (e.scrollWidth - e.clientWidth) + ')');
      r.hdr = [...document.querySelectorAll('.hdr')].map(e => e.scrollWidth - e.clientWidth);
      const lg = document.querySelector('[data-ovl="legend"] .legend'); if (lg) r.legendH = Math.round(lg.getBoundingClientRect().height);
      const fv = document.querySelector('.fv'); if (fv) r.introH = Math.round(fv.getBoundingClientRect().height);
      return r;
    });
    await p.screenshot({ path: path.join(dir, (out || name) + '.png') });
    const uniq = {}; (rep.overlay || []).forEach(o => { const k = o.replace(/ @.*/, ''); uniq[k] = (uniq[k] || 0) + 1; });
    console.log((out || name), 'labels kept', rep.kept, 'hidden', rep.hidden, '| must-labels hidden:', JSON.stringify(rep.hiddenNames), '| forced:', JSON.stringify(rep.forced), '| leader:', JSON.stringify(rep.leader || []), '| over line:', JSON.stringify(rep.overLine || []), '| data under overlays', JSON.stringify(uniq), '|', JSON.stringify(chk));
    await ctx.close();
  }
  await b.close();
})();
