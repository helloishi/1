#!/usr/bin/env python3
"""Generate collector/visit-sheet.html: a printable paper sheet for a venue visit.
Lists only the questions our own visit may record (visit_ok=y in data/mvp-form.txt). Run: python3 -I tools/make_visit_sheet.py"""
import html
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
reg = {}
for l in (ROOT / "data/registry.txt").read_text().splitlines():
    if l.strip() and not l.startswith("#"):
        g, k, t, label, s = l.split("|"); reg[k] = (g, t)
GL = dict(identity="Identity", location="Location", hours="Opening hours (door sign)", money="Money", menu="Menu", diet="Dietary", work="Working", atmosphere="Atmosphere", access="Access", events="Events", services="Services", sustain="Sustainability", house="House rules")
groups = {}
for l in (ROOT / "data/mvp-form.txt").read_text().splitlines():
    if not l.strip() or l.startswith("#"): continue
    k, tier, vis, q, h, opts = l.split("|")
    if vis != "y" or tier == "later": continue
    groups.setdefault(reg[k][0], []).append((k, tier, q, reg[k][1], opts.split(";") if opts else []))
def ans(t, opts):
    if t == "b": return "☐ yes &nbsp; ☐ partly &nbsp; ☐ no"
    if t == "e" and opts: return " &nbsp; ".join("☐ " + html.escape(o.replace("_", " ")) for o in opts)
    return '<span class="line"></span>'
body = []
for g, items in groups.items():
    body.append(f"<h2>{GL.get(g, g)}</h2><table>")
    for k, tier, q, t, opts in items:
        body.append(f'<tr><td class="q">{html.escape(q)}{" <b>*</b>" if tier == "must" else ""}</td><td>{ans(t, opts)}</td></tr>')
    body.append("</table>")
page = f'''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>iMPACS visit sheet</title>
<style>body{{font:12px/1.35 Inter,Arial,sans-serif;margin:16mm;color:#222}}h1{{font-size:18px;color:#113082;margin:0}}h2{{font-size:13px;margin:12px 0 3px;color:#113082;border-bottom:1px solid #113082}}
table{{width:100%;border-collapse:collapse}}td{{padding:4px 6px;border-bottom:1px solid #ddd;vertical-align:top}}td.q{{width:42%}}.line{{display:inline-block;width:92%;border-bottom:1px solid #888;height:1em}}
.top{{display:grid;grid-template-columns:1fr 1fr;gap:8px 16px;margin:10px 0}}.top div{{border-bottom:1px solid #888;padding:3px 0}}.note{{font-size:11px;color:#555}}@media print{{h2{{break-after:avoid}}tr{{break-inside:avoid}}}}</style></head><body>
<h1>iMPACS visit sheet</h1><p class="note">Record only what you can see. Never guess allergens, diets, payments, hire or policies: ask the venue. * = required for a publishable passport. Leave blank if unknown.</p>
<div class="top"><div>Venue:</div><div>Visited by:</div><div>Date and time:</div><div>Pipeline row / slug:</div></div>
{"".join(body)}
<h2>Photos / notes</h2><p class="note">Do not photograph people. Ask before photographing the interior. Note anything the venue asked us to correct.</p><p class="line" style="width:100%"></p><p class="line" style="width:100%"></p>
</body></html>'''
(ROOT / "collector").mkdir(exist_ok=True)
(ROOT / "collector/visit-sheet.html").write_text(page)
print("collector/visit-sheet.html:", sum(len(v) for v in groups.values()), "questions")
