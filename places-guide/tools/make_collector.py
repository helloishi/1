#!/usr/bin/env python3
"""Generate collector/index.html: an offline, single-file form that records a venue passport as JSON.
Source of truth: data/registry.txt (fields) + data/mvp-form.txt (what to ask). Run: python3 -I tools/make_collector.py
The form sends nothing anywhere. It is an internal tool, not part of the public site (site/)."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
reg, groups = {}, []
for line in (ROOT / "data/registry.txt").read_text().splitlines():
    if line.strip() and not line.startswith("#"):
        g, k, t, label, sch = line.split("|")
        reg[k] = dict(group=g, key=k, type=t, label=label)
        if g not in groups:
            groups.append(g)
fields = []
for line in (ROOT / "data/mvp-form.txt").read_text().splitlines():
    if line.strip() and not line.startswith("#"):
        k, tier, vis, q, help_, opts = line.split("|")
        r = reg[k]
        fields.append(dict(key=k, group=r["group"], type=r["type"], tier=tier, visit_ok=(vis == "y"), q=q, help=help_,
                           options=[o for o in opts.split(";") if o]))
GL = dict(identity="Identity", location="Location", hours="Opening hours", money="Money", menu="Menu",
          diet="Dietary & allergens", work="Working & laptops", atmosphere="Atmosphere", access="Access",
          events="Events & hire", services="Services", sustain="Sustainability", house="House rules & promises")
spec = dict(groups=[g for g in groups if g in {f["group"] for f in fields}], group_label=GL, fields=fields)
page = (ROOT / "tools/collector_template.html").read_text().replace("__SPEC__", json.dumps(spec, ensure_ascii=False).replace("</", "<\\/"))
out = ROOT / "collector"
out.mkdir(exist_ok=True)
(out / "index.html").write_text(page)
print(f"collector/index.html: {len(fields)} fields in {len(spec['groups'])} groups")
