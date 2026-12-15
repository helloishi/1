#!/usr/bin/env python3
"""Sanity, provenance and honesty checks on the generated site: what a crawler that does NOT run JavaScript sees.
Usage: python3 -I tools/check.py [site_dir]      (default: ../site)
Also runs a built-in self-test: the auditors below must flag a deliberately broken fixture."""
import json, re, sys
from pathlib import Path
from urllib.parse import urlparse
try:
    import yaml
except ImportError:
    yaml = None

SITE = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent / "site"
DEMO = "Illustrative demo data"
ok = True
def fail(m):
    global ok; ok = False; print("FAIL", m)

LD_RE = re.compile(r'<script type="application/ld\+json">(.*?)</script>', re.S)

# ---------------------------------------------------------------- auditors (pure functions, also used by the self-test)
def audit_jsonld(slug, ld, api):
    """Every JSON-LD value must trace to a passport fact (rule: no fact -> no property)."""
    bad, F = [], {k: v["value"] for k, v in api["facts"].items()}
    nodes = {n.get("@type"): n for n in ld["@graph"]} if "@graph" in ld else {}
    place = nodes.get("CafeOrCoffeeShop")
    if not place: return [f"{slug}: no CafeOrCoffeeShop node"]
    if "petsAllowed" in place: bad.append(f"{slug}: petsAllowed is not a FoodEstablishment property")
    pay_src = [k for k in ("payment_methods", "cash_accepted", "contactless") if F.get(k) in ("yes", ) or (k == "payment_methods" and F.get(k))]
    for prop in ("paymentAccepted", "currenciesAccepted"):
        if prop in place and not pay_src: bad.append(f"{slug}: {prop} emitted without payment facts")
    for prop, key in (("telephone", "phone"),):
        if prop in place and not F.get(key): bad.append(f"{slug}: {prop} without fact {key}")
    if "sameAs" in place and not any(F.get(k) for k in ("website", "instagram", "google_business_url")): bad.append(f"{slug}: sameAs without facts")
    if "servesCuisine" in place: bad.append(f"{slug}: servesCuisine has no passport fact")
    if "priceRange" in place and place["priceRange"] != F.get("price_level"): bad.append(f"{slug}: priceRange differs from fact")
    if "hasMenu" in place and not F.get("menu_items"): bad.append(f"{slug}: hasMenu without menu_items")
    if "hasMenu" in place:
        n = sum(len(sec["hasMenuItem"]) for sec in place["hasMenu"]["hasMenuSection"])
        if n != len(F["menu_items"]): bad.append(f"{slug}: menu item count differs from passport")
    if DEMO not in place.get("description", ""): bad.append(f"{slug}: no demo marker in JSON-LD description")
    # tri-state: partial must never become a boolean; unknown must be skipped
    tri = {"Wi-Fi": "wifi", "Step-free entrance": "step_free", "Dogs allowed": "dogs_allowed", "Outdoor seating": "outdoor_seating",
           "Gluten-free options": "gluten_free_options", "Private hire": "private_hire"}
    feats = {a["name"]: a["value"] for a in place.get("amenityFeature", [])}
    for name, key in tri.items():
        v = F.get(key)
        if v is None and name in feats: bad.append(f"{slug}: {name} emitted although {key} is unknown")
        if v == "partial" and not (isinstance(feats.get(name), str) and feats[name].startswith("Partly")): bad.append(f"{slug}: {key}=partial collapsed to {feats.get(name)!r}")
        if v == "yes" and feats.get(name) is not True: bad.append(f"{slug}: {key}=yes emitted as {feats.get(name)!r}")
        if v == "no" and feats.get(name) is not False: bad.append(f"{slug}: {key}=no emitted as {feats.get(name)!r}")
    return bad

def audit_api(slug, api):
    bad = []
    if "owner_confirmed_by" in api["facts"]: bad.append(f"{slug}: owner_confirmed_by published in API")
    for k, f in api["facts"].items():
        if f["layer"] == "external" and not (f.get("source") or "").strip(): bad.append(f"{slug}: external fact {k} has no source")
        if f["layer"] == "visit" and k in ("sockets", "step_free", "wifi", "laptop_policy", "dogs_allowed"): bad.append(f"{slug}: factual field {k} is in the visit layer")
    for k in ("contactless", "cash_accepted", "takeaway"):
        if k in api["facts"] and api["facts"][k]["layer"] != "owner": bad.append(f"{slug}: {k} claimed without owner confirmation")
    if "last_visit" in api["facts"] and not api["facts"]["last_visit"]["value"]: bad.append(f"{slug}: empty last_visit")
    return bad

# ---------------------------------------------------------------- self-test: the auditors must catch a broken fixture
def selftest():
    api = {"facts": {"wifi": {"value": "partial", "layer": "owner"}, "price_level": {"value": "££", "layer": "owner"},
                     "name": {"value": "X", "layer": "owner"}, "owner_confirmed_by": {"value": "A", "layer": "owner"},
                     "step_free": {"value": "partial", "layer": "external"}}}
    ld = {"@graph": [{"@type": "CafeOrCoffeeShop", "description": "x", "paymentAccepted": "Cash", "petsAllowed": True, "priceRange": "££",
                      "amenityFeature": [{"name": "Wi-Fi", "value": False}]}]}
    probs = audit_jsonld("fixture", ld, api) + audit_api("fixture", api)
    need = ["paymentAccepted", "petsAllowed", "collapsed", "owner_confirmed_by", "demo marker", "no source"]
    miss = [n for n in need if not any(n in p for p in probs)]
    if miss: fail(f"self-test: auditors did not flag {miss}")

def hours_fixtures():
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    import build
    cases = {"closed": [], "08:00–12:00, 13:00-17:30": [("08:00", "12:00"), ("13:00", "17:30")], "18:00–02:00": [("18:00", "02:00")],
             "24h": [("00:00", "23:59")], "09:00 – 17:00": [("09:00", "17:00")], "nonsense": []}
    for v, want in cases.items():
        if build.parse_ranges(v) != want: fail(f"hours fixture {v!r}: got {build.parse_ranges(v)}")
    F = {f"hours_{d}": "closed" if d in ("sat", "sun") else "08:00–17:00" for d in build.DAYS}
    spec = build.ld_hours(F)
    if len(spec) != 1 or "Saturday" in spec[0]["dayOfWeek"]: fail("hours fixture: closed days must emit no spec")
    if build.ld_payment({}) or build.ld_payment({"contactless": "yes"}) != ["Contactless"]: fail("payment fixture")
    pj = build.place_jsonld(build.PLACES[0], {**build.PLACES[0]["F"], "website": "https://x.test"})["@graph"][1]
    if pj.get("sameAs") != ["https://x.test"] or "sameAs" in build.place_jsonld(build.PLACES[0])["@graph"][1]: fail("sameAs fixture")

selftest()
hours_fixtures()

# ---------------------------------------------------------------- site checks
pages = list(SITE.rglob("index.html"))
slugs = sorted(p.name for p in (SITE / "london/place").iterdir() if p.is_dir())
for pg in pages:
    h = pg.read_text()
    rel = pg.relative_to(SITE)
    if len(re.findall(r"<h1[ >]", h)) != 1: fail(f"{rel}: expected exactly one H1")
    if len(re.findall(r'<link rel="canonical"', h)) != 1: fail(f"{rel}: expected exactly one canonical")
    for m in LD_RE.finditer(h):
        try: json.loads(m.group(1))
        except Exception as e: fail(f"{pg}: bad JSON-LD {e}")
    for href in re.findall(r'href="(/[^"#?]*)"', h):
        t = SITE / href.lstrip("/")
        if not (t.exists() or (t / "index.html").exists()): fail(f"{rel} -> broken link {href}")
    if "Photo placeholder" in h: fail(f"{rel}: 'Photo placeholder' text remains")
    # chips: each must return something, and no two chips may return the same result
    cards = [(set(c[0].split()), c[1]) for c in re.findall(r'<li class="card"[^>]*data-tags="([^"]*)" data-area="([^"]*)"', h)]
    if cards:
        res = {}
        for kind, val in re.findall(r'<button type="button" class="chip" data-(tag|area)="([^"]*)"', h):
            r = frozenset(i for i, (t, a) in enumerate(cards) if (val in t if kind == "tag" else a == val.replace("&amp;", "&")))
            if not r: fail(f"{rel}: chip {val} returns no place")
            if r in res: fail(f"{rel}: chips {res[r]} and {val} return the same places")
            res.setdefault(r, val)
    if pg.parent.parent.name == "place":
        s = pg.parent.name
        for need in ["<h1", "Key facts", "<table", "application/ld+json", 'rel="canonical"', "rel=\"alternate\" type=\"text/markdown\"", "Confirmed by the venue", ]:
            if need not in h and not (need == "Confirmed by the venue" and ("From elsewhere" in h or "Our visit" in h)): fail(f"{s}: missing {need}")
        if "aggregateRating" in h or '"Review"' in h: fail(f"{s}: forbidden rating/review markup")
        if len(re.sub(r"<[^>]+>", " ", h)) < 2000: fail(f"{s}: too little text in HTML")
        md_f, api_f = SITE / "london/place" / f"{s}.md", SITE / "api/v1/places" / f"{s}.json"
        if not md_f.exists() or not api_f.exists(): fail(f"{s}: missing markdown twin or API json"); continue
        md, api = md_f.read_text(), json.loads(api_f.read_text())
        lds = [json.loads(m.group(1)) for m in LD_RE.finditer(h)]
        for bad in audit_api(s, api) + (audit_jsonld(s, lds[0], api) if lds else [f"{s}: no JSON-LD"]): fail(bad)
        # every fact shown in the HTML passport table is in the .md and in the API JSON
        for k in re.findall(r'<tr data-key="([^"]+)"', h):
            if k not in api["facts"]: fail(f"{s}: HTML fact {k} missing from API json")
            if f"(`{k}`)" not in md: fail(f"{s}: HTML fact {k} missing from markdown")
        if DEMO not in md.split("---", 2)[2]: fail(f"{s}: demo marker missing from markdown body")
        if "Photo placeholder" in md or "owner_confirmed_by" in md: fail(f"{s}: forbidden text in markdown")
        if re.search(r"\. \(", re.sub(r"<[^>]+>", " ", h.split('class="faq"')[1].split("</dl>")[0])): fail(f"{s}: FAQ has '. (' punctuation")
        if "min walk" in md and re.search(r"\(min\):.*min walk", md): fail(f"{s}: duplicated walk unit")
        fm = md.split("---", 2)[1]
        if yaml:
            try:
                meta = yaml.safe_load(fm)
                if not isinstance(meta.get("passport_completeness"), (int, float)): fail(f"{s}: passport_completeness is not a number")
                if meta.get("demo_data") is not True or "canonical" not in meta or "json" not in meta or not meta.get("alternate"): fail(f"{s}: front matter incomplete")
                if meta.get("last_visit") is not None and not hasattr(meta["last_visit"], "year"): fail(f"{s}: last_visit not a date or null")
            except Exception as e: fail(f"{s}: front matter is not valid YAML: {e}")
        else:
            if not re.search(r"^passport_completeness: \d+$", fm, re.M): fail(f"{s}: passport_completeness is not a number")
        ll = (SITE / "llms.txt").read_text()
for s in slugs:
    if not (SITE / "london/place" / f"{s}.md").exists(): fail(f"{s}: no markdown twin")
ll = (SITE / "llms.txt").read_text()
if DEMO not in ll: fail("llms.txt: demo marker missing")
if re.search(r"\]\([^)]*\.md\): [^\n]*, (owner|visit|external)\s*$", ll, re.M): fail("llms.txt: bare owner/visit/external status for a venue")
rob = (SITE / "robots.txt").read_text()
sm = (SITE / "sitemap.xml").read_text()
for u in re.findall(r"<loc>(.*?)</loc>", sm):
    p = urlparse(u).path
    if not ((SITE / p.lstrip("/")).exists() or (SITE / p.lstrip("/") / "index.html").exists()): fail(f"sitemap dead url {u}")
mods = re.findall(r"<loc>[^<]*/london/coffee/([a-z-]+)/</loc>\s*<lastmod>([^<]+)", sm)
if len({d for _, d in mods}) < 2: fail("sitemap: collection lastmod values are all identical")
print(f"checked {len(pages)} pages, {len(slugs)} places:", "ALL OK" if ok else "PROBLEMS")
sys.exit(0 if ok else 1)
