#!/usr/bin/env node
// Real proof for a data mismatch: a screenshot of the venue's own website around a line of text (address, hours, menu).
// Usage: node site_shot.js <url> "<text on the page>" <out.png>
// Prints JSON {ok, path, bytes, found_text, url}. Public pages only; one page load; no logins.
const { chromium } = require('playwright');
const [url, text, out] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1100, height: 900 }, deviceScaleFactor: 2 });
  try {
    await pg.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 }); await pg.waitForTimeout(1500);
    for (const sel of ['button:has-text("Accept")', 'button:has-text("Agree")', 'button:has-text("OK")']) { const el = pg.locator(sel).first(); if (await el.isVisible().catch(() => false)) { await el.click().catch(() => {}); break; } }
    const loc = pg.getByText(text, { exact: false }).first();
    await loc.scrollIntoViewIfNeeded({ timeout: 10000 }); await pg.waitForTimeout(400);
    const bx = await loc.boundingBox();
    if (!bx) throw new Error('text not visible');
    const vw = pg.viewportSize();
    const clip = { x: Math.max(0, bx.x - 40), y: Math.max(0, bx.y - 60), width: Math.min(vw.width, Math.max(bx.width + 80, 320)), height: Math.min(260, bx.height + 120) };
    clip.width = Math.min(clip.width, vw.width - clip.x);
    await pg.screenshot({ path: out, clip });
    const found = (await loc.textContent() || '').trim().slice(0, 200);
    console.log(JSON.stringify({ ok: true, path: out, bytes: require('fs').statSync(out).size, found_text: found, url: pg.url() }));
  } catch (e) { console.log(JSON.stringify({ ok: false, error: String(e.message || e).slice(0, 200) })); }
  await b.close();
})();
