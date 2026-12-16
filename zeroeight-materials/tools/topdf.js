const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path');
const [src, out] = process.argv.slice(2);
const mmpx = 96 / 25.4;
const items = [
  ['gbc-audit.html','1-Gourmet-Burger-Club-audit.pdf', 11],
  ['ubereats.html','2-Gourmet-Burger-Club-Uber-Eats.pdf', 10],
  ['offer.html','3-zeroeight-offer.pdf', 12],
  ['geo-press.html','4-Big-players-and-AI-search.pdf', 9],
  ['what-changes.html','0-Gourmet-Burger-Club-what-changes.pdf', 12],
  ['gbc-proposal.html','Gourmet-Burger-Club-proposal.pdf', 14],
  ['nagare.html','Nagare-Spitalfields-visitors-and-locals.pdf', 13],
  ['competitor-ideas.html','1-Competitors-ideas-and-local.pdf', 11],
  ['competitor-words.html','2-Competitors-words-and-phrases.pdf', 11],
  ['landing-fixes.html','3-Landing-fixes.pdf', 12],
];
(async () => {
  const b = await chromium.launch();
  for (const [f, o, m] of items) {
    const w = Math.floor((210 - 2*m) * mmpx), h = Math.floor((297 - 2*m) * mmpx) - 6;
    const p = await b.newPage({ viewport: { width: w, height: h } });
    const html = '<!doctype html><html lang="en"><head><meta charset="utf-8"></head><body>' + fs.readFileSync(path.join(src, f), 'utf8') + '</body></html>';
    await p.setContent(html, { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready);
    await p.emulateMedia({ media: 'print' });
    const zooms = await p.evaluate((avail) => {
      const res = [];
      for (const s of document.querySelectorAll('.sheet')) {
        let z = 1;
        for (let i = 0; i < 6; i++) {
          const hh = s.getBoundingClientRect().height;
          if (hh <= avail) break;
          z = z * (avail / hh) * 0.995;
          s.style.zoom = z;
        }
        res.push(Math.round(z * 100));
      }
      return res;
    }, h);
    await p.pdf({ path: path.join(out, o), format: 'A4', printBackground: true, preferCSSPageSize: true });
    console.log(o, 'zoom%', zooms.join(','));
    await p.close();
  }
  await b.close();
})();
