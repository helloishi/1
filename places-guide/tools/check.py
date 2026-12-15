#!/usr/bin/env python3
"""Sanity checks on the generated site: what a crawler that does NOT run JavaScript sees."""
import json, re, sys
from pathlib import Path
SITE = Path(__file__).resolve().parent.parent / "site"
ok = True
def fail(m):
    global ok; ok = False; print("FAIL", m)
pages = list(SITE.rglob("index.html"))
slugs = [p.parent.name for p in (SITE / "london/place").iterdir() if p.is_dir()]
for pg in pages:
    h = pg.read_text()
    for m in re.finditer(r'<script type="application/ld\+json">(.*?)</script>', h, re.S):
        try: json.loads(m.group(1))
        except Exception as e: fail(f"{pg}: bad JSON-LD {e}")
    for href in re.findall(r'href="(/[^"#?]*)"', h):
        t = SITE / href.lstrip("/")
        if not (t.exists() or (t / "index.html").exists()): fail(f"{pg.relative_to(SITE)} -> broken link {href}")
    if pg.parent.parent.name == "place":
        s = pg.parent.name
        for need in ["<h1", "Key facts", "<table", "application/ld+json", f'rel="canonical"', "rel=\"alternate\" type=\"text/markdown\"", "Owner confirmed", ]:
            if need not in h and not (need == "Owner confirmed" and ("Unconfirmed" in h or "Visited by us" in h)): fail(f"{s}: missing {need}")
        if "aggregateRating" in h or '"Review"' in h: fail(f"{s}: forbidden rating/review markup")
        if not (SITE / "london/place" / f"{s}.md").exists(): fail(f"{s}: no markdown twin")
        if len(re.sub(r"<[^>]+>", " ", h)) < 2000: fail(f"{s}: too little text in HTML")
for u in re.findall(r"<loc>(.*?)</loc>", (SITE / "sitemap.xml").read_text()):
    p = u.replace("https://impacs.example", "")
    if not ((SITE / p.lstrip("/")).exists() or (SITE / p.lstrip("/") / "index.html").exists()): fail(f"sitemap dead url {u}")
print(f"checked {len(pages)} pages, {len(slugs)} places:", "ALL OK" if ok else "PROBLEMS")
sys.exit(0 if ok else 1)
