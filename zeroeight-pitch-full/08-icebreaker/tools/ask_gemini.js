#!/usr/bin/env node
// Ask Gemini (public page, signed out, one question at human pace) and save a REAL screenshot of the answer.
// Usage: node ask_gemini.js "<question>" <out.jpg>   → JSON {ok, answer, path}
// The screenshot then goes through tools/shot_doc.py into its own journal document (shots/<venue_id>_gem).
const { chromium } = require('playwright');
const [q, out] = process.argv.slice(2);
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 820, height: 1300 }, deviceScaleFactor: 1.5 });
  try {
    await p.goto('https://gemini.google.com/app', { waitUntil: 'domcontentloaded', timeout: 30000 }); await p.waitForTimeout(4000);
    for (const t of ['Reject all', 'No thanks', 'Stay signed out']) { const el = p.getByRole('button', { name: t }).first(); if (await el.isVisible().catch(() => false)) { await el.click().catch(() => {}); await p.waitForTimeout(1200); } }
    await p.locator('[contenteditable="true"]').first().click(); await p.keyboard.type(q, { delay: 20 }); await p.keyboard.press('Enter');
    let last = '', same = 0, ans = '';
    for (let i = 0; i < 40; i++) { await p.waitForTimeout(3000); ans = await p.locator('message-content, .model-response-text, model-response').last().innerText().catch(() => ''); if (ans && ans === last) { if (++same >= 2) break; } else same = 0; last = ans; }
    if (!ans || ans.length < 40) throw new Error('no answer');
    /* Gemini sometimes replies with its own error line; that is not an answer and must never become a screenshot. */
    if (/encountering an error|something went wrong|I can.t help|try again later|unable to (help|answer)/i.test(ans) && ans.length < 400) throw new Error('gemini error reply: ' + ans.slice(0, 80));
    await p.screenshot({ path: out, type: 'jpeg', quality: 78 });
    console.log(JSON.stringify({ ok: true, answer: ans.slice(0, 4000), path: out }));
  } catch (e) { console.log(JSON.stringify({ ok: false, error: String(e.message || e).slice(0, 200) })); }
  await b.close(); })();
