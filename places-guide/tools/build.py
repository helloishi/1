#!/usr/bin/env python3
"""iMPACS prototype generator. ONE passport record -> HTML, JSON-LD, markdown, API, llms.txt, sitemap.
No dependencies. Usage: python3 tools/build.py  ->  site/"""
import json, html, os, re, shutil, sys, hashlib
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
from places_data import PLACES, DAYS

SITE = ROOT / "site"
ORIGIN = "https://impacs.example"            # placeholder domain
TODAY = "2026-12-15"
CRAWL = "2026-11-30"
esc = lambda s: html.escape(str(s), quote=True)

# ---------------------------------------------------------------- registry
REG, GROUPS = {}, []
for line in (ROOT / "data/registry.txt").read_text().splitlines():
    if not line.strip() or line.startswith("#"):
        continue
    g, k, t, label, sch = line.split("|")
    REG[k] = dict(group=g, key=k, type=t, label=label, schema_org=sch)
    if g not in GROUPS:
        GROUPS.append(g)
GROUP_LABEL = dict(identity="Identity", location="Location", hours="Opening hours", money="Money",
                   menu="Menu", diet="Dietary & allergens", work="Working & laptops",
                   atmosphere="Atmosphere", access="Access", events="Events & hire",
                   services="Services", sustain="Sustainability", meta="Verification")
CONTENT_FIELDS = [k for k, v in REG.items() if v["group"] != "meta"]

LAYER_LABEL = {"owner": "Confirmed by owner", "visit": "Our visit", "external": "Unconfirmed (external source)"}
LAYER_CLASS = {"owner": "", "visit": "vis", "external": "ext"}

# ---------------------------------------------------------------- passport build
SUBJECTIVE = {"quiet_level", "vibe_tags", "seats_total", "sockets"}

def build_passport(p):
    F = {}
    def layer_for(key):
        if p["owner"] and not (p["visit"] and key in SUBJECTIVE):
            return "owner", p["owner"]
        if p["visit"] and key in SUBJECTIVE:
            return "visit", p["visit"]
        if p["owner"]:
            return "owner", p["owner"]
        return "external", CRAWL
    def put(key, val):
        assert key in REG, key
        if val is None:
            return
        l, d = layer_for(key)
        F[key] = dict(value=val, layer=l, date=d)
    w, d, a, e, at = p["work"], p["diet"], p["access"], p["events"], p["atm"]
    put("name", p["name"]); put("type", p["type"]); put("short_description", p["summary"])
    put("address", p["address"]); put("postcode", p["postcode"]); put("borough", p["borough"])
    put("area", p["area"]); put("lat", p["lat"]); put("lng", p["lng"])
    put("station", p["station"]); put("walk_minutes", p["walk"])
    for k, v in p["hours"].items():
        put(k, v)
    put("price_level", p["price"]); put("avg_spend", p["spend"]); put("currency", "GBP")
    put("contactless", "yes"); put("cash_accepted", "yes")
    put("menu_items", p["menu"])
    put("wifi", w["wifi"]); put("wifi_free", w["wifi_free"]); put("sockets", w["sockets"])
    put("laptop_policy", w["laptop"]); put("quiet_level", w["quiet"]); put("calls_ok", w["calls"])
    put("vegan_options", d["vegan"]); put("vegetarian_options", d["veg"])
    put("gluten_free_options", d["gf"]); put("dairy_free_options", d["df"]); put("oat_milk", d["oat"])
    put("step_free", a["step"]); put("accessible_wc", a["wc"]); put("dogs_allowed", a["dogs"])
    put("high_chairs", a["hc"])
    put("private_hire", e["hire"]); put("corporate_events", e["corp"])
    put("weddings_celebrations", e["wed"]); put("second_floor", e["second"])
    put("coworking_space", e["cowork"])
    if e.get("cap"):
        put("hire_capacity_standing", e["cap"])
    put("outdoor_seating", "yes" if at["outdoor"] == "yes" or at["outdoor"] is True else "no")
    put("seats_total", at["seats"]); put("vibe_tags", p["vibes"]); put("takeaway", "yes")
    for k, v in p["extra"].items():
        put(k, v)
    if p["owner"]:
        F["owner_confirmed_at"] = dict(value=p["owner"], layer="owner", date=p["owner"])
        F["owner_confirmed_by"] = dict(value="Manager (demo)", layer="owner", date=p["owner"])
        F["passport_version"] = dict(value=8, layer="owner", date=p["owner"])
    if p["visit"]:
        F["last_visit"] = dict(value=p["visit"], layer="visit", date=p["visit"])
    filled = [k for k in F if k in CONTENT_FIELDS]
    completeness = round(100 * len(filled) / len(CONTENT_FIELDS))
    status = "owner" if p["owner"] else ("visit" if p["visit"] else "external")
    return dict(id=p["slug"], slug=p["slug"], status=status, completeness_pct=completeness,
                filled_fields=len(filled), total_fields=len(CONTENT_FIELDS),
                modified=p["owner"] or p["visit"] or CRAWL, facts=F,
                demo=True, note="MOCK DATA for prototype. Values are illustrative, not statements by the venue.")

for p in PLACES:
    p["passport"] = build_passport(p)
    p["F"] = {k: v["value"] for k, v in p["passport"]["facts"].items()}

# ---------------------------------------------------------------- display helpers
def human_date(s):
    y, m, d = s.split("-")
    return f"{int(d)} {['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][int(m)-1]} {y}"

TRI = {"yes": "Yes", "no": "No", "partial": "Partly"}
def disp(key, F):
    v = F.get(key)
    if v is None:
        return "Not confirmed yet"
    if key == "avg_spend": return f"about £{v}"
    if key == "sockets": return {"none": "No sockets", "few": "A few sockets", "many": "Plenty of sockets"}[v]
    if key == "laptop_policy": return {"welcome": "Laptops welcome", "limited": "Laptops allowed, with limits", "no": "No laptops"}[v]
    if key == "quiet_level": return {"quiet": "Quiet", "moderate": "Moderate", "lively": "Lively"}[v]
    if key == "walk_minutes": return f"{v} min walk"
    if key == "price_level": return f"{v}"
    if key == "seats_total": return f"{v} seats"
    if key in ("hire_capacity_standing", "hire_capacity_seated"): return f"up to {v} people"
    if isinstance(v, list): return ", ".join(x if isinstance(x, str) else x.get("name", "") for x in v)
    return TRI.get(v, str(v))

def prov(fact):
    return f"{LAYER_LABEL[fact['layer']]} · {human_date(fact['date'])}"

def hours_summary(F):
    wk = {F.get(f"hours_{d}") for d in DAYS[:5]}
    wk = wk.pop() if len(wk) == 1 else "varies"
    return [("Mon–Fri", wk), ("Sat", F.get("hours_sat")), ("Sun", F.get("hours_sun"))]

def hours_for(F):
    for d in DAYS:
        pass
    return [(d.capitalize(), F.get(f"hours_{d}")) for d in DAYS]

def tags_for(p):
    F, t = p["F"], []
    if F["wifi"] == "yes" and F["sockets"] in ("few", "many") and F["laptop_policy"] in ("welcome", "limited"): t.append("laptop-friendly")
    if F["gluten_free_options"] == "yes": t.append("gluten-free")
    if F["dogs_allowed"] == "yes": t.append("dog-friendly")
    if F["step_free"] == "yes": t.append("step-free")
    if F["outdoor_seating"] == "yes": t.append("outdoor")
    if F["private_hire"] == "yes": t.append("events")
    if F["quiet_level"] == "quiet": t.append("quiet")
    if F["quiet_level"] == "lively": t.append("lively")
    for v in F["vibe_tags"]:
        if v in VIBE_TAGS: t.append(v)
    return t

VIBE_TAGS = ["brunch", "bakery", "date-spot", "groups", "market", "specialty"]
TAGLABEL = {"laptop-friendly": "Laptop-friendly", "gluten-free": "Gluten-free options", "dog-friendly": "Dog-friendly",
            "step-free": "Step-free", "outdoor": "Outdoor seating", "events": "Events & hire", "quiet": "Quiet",
            "lively": "Lively", "brunch": "Brunch", "bakery": "Bakery", "date-spot": "Date spot", "groups": "Groups",
            "market": "Market", "specialty": "Specialty roaster"}
for p in PLACES:
    p["tags"] = tags_for(p)
    if "roastery" in p["vibes"] or "specialty" in p["vibes"]:
        if "specialty" not in p["tags"]: p["tags"].append("specialty")
PLACES.sort(key=lambda p: ({"owner": 0, "visit": 1, "external": 2}[p["passport"]["status"]], p["name"]))
for i, p in enumerate(PLACES, 1):
    p["n"] = i
BY_SLUG = {p["slug"]: p for p in PLACES}
url_of = lambda p: f"/london/place/{p['slug']}/"

# ---------------------------------------------------------------- SVG pieces
COFFEE_SVG = ('<svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">'
              '<path d="M10 24h36v14a14 14 0 0 1-14 14h-8a14 14 0 0 1-14-14z"/><path d="M46 28h4a6 6 0 0 1 0 12h-5"/>'
              '<path d="M22 8c-3 4 3 5 0 9M32 8c-3 4 3 5 0 9"/></svg>')
def ph(p, label="Photo placeholder"):
    return f'<div class="ph ph{p["img"]}" role="img" aria-label="Photo placeholder for {esc(p["name"])}">{COFFEE_SVG}<small>{label}</small></div>'

LAT0, LAT1, LNG0, LNG1, W, H = 51.480, 51.565, -0.195, -0.040, 1000, 900
def proj(lat, lng): return (round((lng - LNG0) / (LNG1 - LNG0) * W), round((LAT1 - lat) / (LAT1 - LAT0) * H))
THAMES = [(51.4800, -0.1950), (51.4835, -0.1760), (51.4825, -0.1680), (51.4840, -0.1560), (51.4875, -0.1330),
          (51.4905, -0.1235), (51.4975, -0.1195), (51.5008, -0.1215), (51.5080, -0.1190), (51.5090, -0.1160),
          (51.5100, -0.1045), (51.5088, -0.0945), (51.5080, -0.0877), (51.5058, -0.0754), (51.5075, -0.0640),
          (51.5090, -0.0480), (51.5095, -0.0400)]
AREAS = [("Hampstead", 51.5575, -0.1850), ("Hackney", 51.5395, -0.0930), ("Shoreditch", 51.5300, -0.0990),
         ("Clerkenwell & Holborn", 51.5235, -0.1280), ("Soho & Fitzrovia", 51.5075, -0.1600),
         ("Borough", 51.5000, -0.0990), ("River Thames", 51.4895, -0.1060)]

def map_svg(places, big=True):
    path = " ".join(("M" if i == 0 else "L") + "%d,%d" % proj(*pt) for i, pt in enumerate(THAMES))
    parts = [f'<svg viewBox="0 0 {W} {H}" role="img" aria-label="Schematic map of London with {len(places)} coffee shops" preserveAspectRatio="xMidYMid meet">',
             '<rect width="100%" height="100%" fill="#e9edf6"/>']
    for gx in range(0, W + 1, 125): parts.append(f'<line x1="{gx}" y1="0" x2="{gx}" y2="{H}" stroke="#fff" stroke-width="2" opacity=".6"/>')
    for gy in range(0, H + 1, 125): parts.append(f'<line x1="0" y1="{gy}" x2="{W}" y2="{gy}" stroke="#fff" stroke-width="2" opacity=".6"/>')
    parts.append(f'<path d="{path}" fill="none" stroke="#aabff7" stroke-width="34" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/>')
    for name, la, ln in AREAS:
        x, y = proj(la, ln)
        parts.append(f'<text x="{x}" y="{y}" font-family="Inter,sans-serif" font-size="22" font-weight="600" fill="#8b97b8" letter-spacing="1" aria-hidden="true">{esc(name.upper())}</text>')
    for p in places:
        x, y = proj(p["lat"], p["lng"])
        cls = "pin confirmed" if p["passport"]["status"] == "owner" else "pin"
        lx = x + 22 if x < W - 300 else x - 22
        anchor = "start" if x < W - 300 else "end"
        parts.append(f'<a class="{cls}" href="{url_of(p)}" data-slug="{p["slug"]}" aria-label="{esc(p["name"])}">'
                     f'<circle class="dot" cx="{x}" cy="{y}" r="16"/><text class="n" x="{x}" y="{y+5}">{p["n"]}</text>'
                     f'<text class="lbl" x="{lx}" y="{y+6}" text-anchor="{anchor}">{esc(p["name"])}</text></a>')
    parts.append("</svg>")
    return "".join(parts)

# ---------------------------------------------------------------- components
def card(p):
    F = p["F"]; st = p["passport"]["status"]
    badge = {"owner": '<span class="badge">Owner confirmed</span>', "visit": '<span class="badge vis">Visited by us</span>',
             "external": '<span class="badge ext">Unconfirmed</span>'}[st]
    facts = []
    if F["laptop_policy"] != "no" and F["wifi"] == "yes": facts.append("Wi-Fi")
    if F["sockets"] != "none": facts.append("Sockets")
    if F["gluten_free_options"] == "yes": facts.append("Gluten-free")
    if F["dogs_allowed"] == "yes": facts.append("Dogs OK")
    if F["step_free"] == "yes": facts.append("Step-free")
    facts = "".join(f"<span>{x}</span>" for x in facts[:4])
    return (f'<li class="card" data-slug="{p["slug"]}" data-tags="{" ".join(p["tags"])}" data-area="{esc(p["area"])}">'
            f'<div>{ph(p)}<button class="save" data-slug="{p["slug"]}" aria-label="Save {esc(p["name"])}" aria-pressed="false" hidden>♡</button></div>'
            f'<div><div class="meta"><span class="pill">Café</span><span class="pill">{esc(p["area"])}</span>{badge}</div>'
            f'<h3><a href="{url_of(p)}">{esc(p["name"])}</a></h3>'
            f'<p class="ex">{esc(p["summary"])}</p>'
            f'<div class="facts"><span>{F["price_level"]}</span><span>~£{F["avg_spend"]}</span>{facts}</div></div></li>')

def chip(label, **attrs):
    a = " ".join(f'data-{k}="{esc(v)}"' for k, v in attrs.items())
    return f'<button type="button" class="chip" {a} aria-pressed="false">{esc(label)}<span class="plus" aria-hidden="true">+</span></button>'

def explorer(places, heading, level="h2", intro=""):
    need = [t for t in ["laptop-friendly", "gluten-free", "dog-friendly", "step-free", "outdoor", "events"] if any(t in p["tags"] for p in places)]
    vibe = [t for t in ["quiet", "lively", "brunch", "bakery", "date-spot", "groups", "market", "specialty"] if any(t in p["tags"] for p in places)]
    areas = sorted({p["area"] for p in places})
    return f'''<section class="explorer" id="explore" data-view="list" aria-labelledby="ex-h">
<div class="wrap">
 <div class="ex-head"><{level} id="ex-h">{heading}</{level}>
  <div class="seg" role="group" aria-label="View"><button type="button" data-view="list" aria-pressed="true">List</button><button type="button" data-view="map" aria-pressed="false">Map</button></div></div>
 {f'<p class="muted">{intro}</p>' if intro else ''}
 <div class="filters">
  <div class="chiprow"><label>What do you need?</label><div class="chips">{"".join(chip(TAGLABEL[t], tag=t) for t in need)}</div></div>
  <div class="chiprow"><label>Which vibe?</label><div class="chips">{"".join(chip(TAGLABEL[t], tag=t) for t in vibe)}</div></div>
  <div class="chiprow"><label>Where?</label><div class="chips">{"".join(chip(a, area=a) for a in areas)}</div></div>
 </div>
 <p class="count" id="count" aria-live="polite">{len(places)} places in London</p>
 <div class="ex-body">
  <div class="map-pane" id="map"><div class="mapbox">{map_svg(places)}</div>
   <div class="legend"><span><i style="background:#e93d25"></i>Owner confirmed</span><span><i style="background:#113082"></i>Not yet confirmed by owner</span></div>
   <p class="map-note">Schematic map for the prototype. The production map is a layer over the same server-rendered list; pins are plain links.</p></div>
  <div class="list-pane"><ul class="grid" id="list">{"".join(card(p) for p in places)}</ul>
   <div id="empty" hidden class="tile"><b>No places match all filters.</b> <button class="btn btn-line" id="reset" type="button">Clear filters</button></div></div>
 </div></div></section>'''

SCEN = {
 "for-work": ("laptop-friendly", "Laptop-friendly coffee shops in London", "Coffee shops in London that report Wi-Fi, power sockets and a laptop policy of “welcome” or “limited”.", "Laptop policy is listed per venue because several places restrict laptops at busy times."),
 "gluten-free": ("gluten-free", "Coffee shops in London with gluten-free options", "Coffee shops that list gluten-free food. Always check the allergen policy with staff: “options” is not the same as a dedicated gluten-free kitchen.", "Gluten-free options are not a guarantee of cross-contamination control."),
 "dog-friendly": ("dog-friendly", "Dog-friendly coffee shops in London", "Coffee shops that allow dogs inside or in their outdoor area.", "Check the venue for indoor vs outdoor rules."),
 "for-events": ("events", "Coffee shops in London you can hire for events", "Coffee shops that list private hire, with capacity where the owner has provided it.", "Capacity and minimum spend are confirmed only for owner-confirmed passports."),
 "step-free": ("step-free", "Step-free coffee shops in London", "Coffee shops that report a step-free entrance. Toilet and table access are listed on each place page.", "Entrance access only; check the place page for toilets and tables."),
}
def scenario_places(tag):
    return [p for p in PLACES if tag in p["tags"]]

# ---------------------------------------------------------------- page shell
NAV = [("/", "Explore"), ("/london/coffee/", "Coffee shops"), ("/london/coffee/for-work/", "Collections"),
       ("/about/data/", "How we verify"), ("/owner/confirm-demo/", "For venues")]
TABS = [("/", "◎", "Explore"), ("/london/coffee/", "☕", "Cafés"), ("/london/coffee/for-work/", "★", "Collections"), ("/owner/confirm-demo/", "✎", "Venues")]

def shell(title, desc, path, body, jsonld=None, md=None, noindex=False, current=None, actbar=""):
    canon = ORIGIN + path
    nav = "".join(f'<a href="{h}"{" aria-current=page" if h == current else ""}>{l}</a>' for h, l in NAV)
    tabs = "".join(f'<a href="{h}"{" aria-current=page" if h == current else ""}><span>{i}</span>{l}</a>' for h, i, l in TABS)
    ld = f'<script type="application/ld+json">{json.dumps(jsonld, ensure_ascii=False)}</script>' if jsonld else ""
    alt = f'<link rel="alternate" type="text/markdown" href="{md}">' if md else ""
    return f'''<!doctype html>
<html lang="en" class="no-js"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{esc(title)}</title><meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{canon}">{alt}
{'<meta name="robots" content="noindex">' if noindex else ''}
<meta property="og:type" content="website"><meta property="og:title" content="{esc(title)}"><meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{canon}"><meta property="og:image" content="{ORIGIN}/assets/og.svg"><meta name="theme-color" content="#113082">
<link rel="stylesheet" href="/assets/style.css">{ld}</head>
<body><a class="sr" href="#main">Skip to content</a>
<div class="demo"><b>Prototype.</b> Venue names are real; all facts, hours, prices and verification statuses are <b>illustrative demo data</b>, not statements by these venues.</div>
<header class="hdr"><div class="wrap"><a class="logo" href="/">iMPACS<small>London places, verified</small></a>
<nav class="nav" aria-label="Main">{nav}</nav><span class="sp"></span><a class="btn btn-red" href="/owner/confirm-demo/">Add your venue</a></div></header>
<main id="main">{body}</main>
{actbar}
<footer class="ftr"><div class="wrap"><div class="row">
<div><div class="logo">iMPACS</div><p>A guide to London places built on facts the places themselves confirm. Free for venues and for readers.</p></div>
<div><b>Explore</b><ul><li><a href="/london/coffee/">All coffee shops</a></li><li><a href="/london/coffee/for-work/">Laptop-friendly</a></li><li><a href="/london/coffee/gluten-free/">Gluten-free</a></li><li><a href="/london/coffee/dog-friendly/">Dog-friendly</a></li></ul></div>
<div><b>Trust &amp; data</b><ul><li><a href="/about/data/">How we verify</a></li><li><a href="/api/v1/places.json">Open data (JSON)</a></li><li><a href="/llms.txt">llms.txt</a></li><li><a href="/sitemap.xml">Sitemap</a></li></ul></div></div>
<small>© 2026 iMPACS prototype · Official address placeholder · Built from one passport database.</small></div></footer>
<nav class="tabbar" aria-label="Mobile">{tabs}</nav>
<script src="/assets/app.js" defer></script></body></html>'''

def write(path, content):
    f = SITE / path.lstrip("/")
    if path.endswith("/"): f = f / "index.html"
    f.parent.mkdir(parents=True, exist_ok=True)
    f.write_text(content, encoding="utf-8")

# ---------------------------------------------------------------- JSON-LD
DIET = {"vegan": "https://schema.org/VeganDiet", "vegetarian": "https://schema.org/VegetarianDiet", "gluten-free": "https://schema.org/GlutenFreeDiet"}
SD = {"mon": "Monday", "tue": "Tuesday", "wed": "Wednesday", "thu": "Thursday", "fri": "Friday", "sat": "Saturday", "sun": "Sunday"}
def ld_hours(F):
    groups = {}
    for d in DAYS:
        v = F.get(f"hours_{d}")
        if v and v != "closed": groups.setdefault(v, []).append(SD[d])
    out = []
    for v, days in groups.items():
        o, c = re.split("[–-]", v)
        out.append({"@type": "OpeningHoursSpecification", "dayOfWeek": days, "opens": o, "closes": c})
    return out

def place_jsonld(p):
    F, url = p["F"], ORIGIN + url_of(p)
    amen = []
    def am(n, v): amen.append({"@type": "LocationFeatureSpecification", "name": n, "value": v})
    am("Wi-Fi", F["wifi"] == "yes"); am("Power sockets", F["sockets"] != "none"); am("Laptop policy", F["laptop_policy"])
    am("Step-free entrance", F["step_free"] == "yes"); am("Outdoor seating", F["outdoor_seating"] == "yes")
    am("Gluten-free options", F["gluten_free_options"] == "yes"); am("Private hire", F["private_hire"] == "yes")
    items = []
    for m in F["menu_items"]:
        it = {"@type": "MenuItem", "name": m["name"], "offers": {"@type": "Offer", "price": f"{m['price']:.2f}", "priceCurrency": "GBP"}}
        diets = [DIET[t] for t in m["tags"] if t in DIET]
        if diets: it["suitableForDiet"] = diets
        items.append(it)
    place = {"@type": "CafeOrCoffeeShop", "@id": url + "#place", "name": p["name"], "description": p["summary"], "url": url,
             "address": {"@type": "PostalAddress", "streetAddress": p["address"], "addressLocality": "London", "addressRegion": p["borough"], "postalCode": p["postcode"], "addressCountry": "GB"},
             "geo": {"@type": "GeoCoordinates", "latitude": p["lat"], "longitude": p["lng"]},
             "priceRange": F["price_level"], "servesCuisine": "Coffee", "currenciesAccepted": "GBP",
             "paymentAccepted": "Cash, Credit Card, Contactless", "openingHoursSpecification": ld_hours(F),
             "amenityFeature": amen, "petsAllowed": F["dogs_allowed"] == "yes",
             "hasMenu": {"@type": "Menu", "hasMenuSection": [{"@type": "MenuSection", "name": "Menu", "hasMenuItem": items}]}}
    graph = [{"@type": "WebPage", "@id": url, "url": url, "name": f"{p['name']} — facts, hours, menu", "dateModified": p["passport"]["modified"], "inLanguage": "en-GB", "about": {"@id": url + "#place"}},
             place,
             {"@type": "BreadcrumbList", "itemListElement": [
                 {"@type": "ListItem", "position": 1, "name": "London", "item": ORIGIN + "/"},
                 {"@type": "ListItem", "position": 2, "name": "Coffee shops", "item": ORIGIN + "/london/coffee/"},
                 {"@type": "ListItem", "position": 3, "name": p["name"], "item": url}]}]
    # NOTE: no aggregateRating / Review: none are collected from users, and third-party ratings are not copied.
    return {"@context": "https://schema.org", "@graph": graph}

# ---------------------------------------------------------------- markdown twin
def place_md(p):
    F, pp = p["F"], p["passport"]
    L = ["---", f"title: {p['name']}", "type: CafeOrCoffeeShop", f"canonical: {ORIGIN}{url_of(p)}", "city: London",
         f"area: {p['area']}", f"updated: {pp['modified']}", f"status: {pp['status']}",
         f"owner_verified: {p['owner'] or 'no'}", f"last_visit: {p['visit'] or 'no'}",
         f"passport_completeness: {pp['completeness_pct']}%", "demo_data: true", "---", f"# {p['name']}", "", p["summary"], "",
         f"## Facts ({'confirmed by owner ' + p['owner'] if p['owner'] else 'NOT confirmed by owner'})"]
    for k in ["address", "postcode", "station", "walk_minutes", "price_level", "avg_spend", "wifi", "sockets", "laptop_policy", "quiet_level",
              "outdoor_seating", "step_free", "dogs_allowed", "gluten_free_options", "vegan_options", "private_hire"]:
        if k in pp["facts"]:
            f = pp["facts"][k]
            L.append(f"- {REG[k]['label']}: {disp(k, F)}  _[{f['layer']}, {f['date']}]_")
    L += ["", "## Opening hours"] + [f"- {d}: {v}" for d, v in hours_for(F)]
    L += ["", "## Menu (illustrative)", "| Item | Price | Size | Allergens | Tags |", "| --- | --- | --- | --- | --- |"]
    L += [f"| {m['name']} | £{m['price']:.2f} | {m['size']} | {m['allergens'] or '-'} | {', '.join(m['tags']) or '-'} |" for m in F["menu_items"]]
    L += ["", "## Source layers", "- owner = confirmed by the venue; visit = our editorial visit; external = unconfirmed public source.",
          f"Full page: {ORIGIN}{url_of(p)}"]
    return "\n".join(L) + "\n"

# ---------------------------------------------------------------- place page
def faq_for(p):
    F, P = p["F"], p["passport"]["facts"]
    def ans(key, yes, no, part=None):
        f = P.get(key); v = F.get(key)
        if v is None: return "We do not have this confirmed yet."
        base = yes if v == "yes" else (part or no) if v == "partial" else no
        src = "confirmed by the owner on " + human_date(f["date"]) if f["layer"] == "owner" else (
              "seen on our visit on " + human_date(f["date"]) if f["layer"] == "visit" else "from a public listing, not yet confirmed by the owner")
        return f"{base} ({src})."
    lp = F["laptop_policy"]; lf = P["laptop_policy"]
    src = "confirmed by the owner on " + human_date(lf["date"]) if lf["layer"] == "owner" else ("seen on our visit on " + human_date(lf["date"]) if lf["layer"] == "visit" else "from a public listing, not yet confirmed by the owner")
    lap = {"welcome": "Yes, laptops are welcome", "limited": "Yes, with limits" + (f" ({F['laptop_time_limit']})" if "laptop_time_limit" in F else "") + (f"; laptop-free hours: {F['laptop_free_hours']}" if "laptop_free_hours" in F else ""), "no": "No, laptops are not welcome"}[lp]
    return [(f"Can I work on a laptop at {p['name']}?", f"{lap} ({src})."),
            (f"Does {p['name']} have gluten-free options?", ans("gluten_free_options", "Yes.", "No.", "Some.")),
            (f"Are dogs allowed at {p['name']}?", ans("dogs_allowed", "Yes.", "No.")),
            (f"Is {p['name']} step-free?", ans("step_free", "Yes, the entrance is step-free.", "No.", "Partly.")),
            (f"Can I hire {p['name']} for an event?", ans("private_hire", "Yes, private hire is available.", "No private hire listed."))]

def place_page(p):
    F, P, pp = p["F"], p["passport"]["facts"], p["passport"]
    status = pp["status"]
    if status == "owner":
        trust = f'<span class="badge">Owner confirmed {human_date(p["owner"])}</span><span>Passport v{F["passport_version"]} · {pp["filled_fields"]} of {pp["total_fields"]} fields filled ({pp["completeness_pct"]}%)</span>'
    elif status == "visit":
        trust = f'<span class="badge vis">Visited by us {human_date(p["visit"])}</span><span>Not yet confirmed by the owner · {pp["completeness_pct"]}% of passport filled</span>'
    else:
        trust = f'<span class="badge ext">Unconfirmed</span><span>Facts come from public listings; the owner has not confirmed them yet · {pp["completeness_pct"]}% of passport filled</span>'
    rows = [("address", "Address", f'{esc(p["address"])}, {esc(p["postcode"])}'), ("station", "Nearest station", f'{esc(p["station"])} · {p["walk"]} min walk'),
            ("hours_mon", "Opening hours", "<br>".join(f"{d}: {esc(v)}" for d, v in hours_summary(F))),
            ("avg_spend", "Typical spend", f'{esc(disp("avg_spend", F))} · {F["price_level"]}'), ("wifi", "Wi-Fi", esc(disp("wifi", F))),
            ("sockets", "Power sockets", esc(disp("sockets", F))), ("laptop_policy", "Laptops", esc(disp("laptop_policy", F))),
            ("quiet_level", "Noise level", esc(disp("quiet_level", F))), ("outdoor_seating", "Outdoor seating", esc(disp("outdoor_seating", F))),
            ("step_free", "Step-free entrance", esc(disp("step_free", F))), ("dogs_allowed", "Dogs", esc(disp("dogs_allowed", F))),
            ("private_hire", "Private hire", esc(disp("private_hire", F)) + (f' · {esc(disp("hire_capacity_standing", F))}' if "hire_capacity_standing" in F else ""))]
    dl = "".join(f'<div><dt>{l}</dt><dd>{v}<span class="src">{esc(prov(P[k]))}</span></dd></div>' for k, l, v in rows if k in P)
    good = [("Laptop work", F["laptop_policy"] != "no" and F["wifi"] == "yes"), ("Gluten-free", F["gluten_free_options"] == "yes"),
            ("Vegan options", F["vegan_options"] == "yes"), ("Oat milk", F["oat_milk"] == "yes"), ("Dogs", F["dogs_allowed"] == "yes"),
            ("Step-free", F["step_free"] == "yes"), ("Accessible toilet", F["accessible_wc"] == "yes"), ("High chairs", F["high_chairs"] == "yes"),
            ("Events", F["private_hire"] == "yes"), ("Outdoor seats", F["outdoor_seating"] == "yes")]
    tags = "".join(f'<span class="t {"yes" if ok else "no"}">{"✓" if ok else "✕"} {l}</span>' for l, ok in good)
    menu = "".join(f'<tr><td>{esc(m["name"])}</td><td>£{m["price"]:.2f}</td><td>{esc(m["size"])}</td><td>{esc(m["allergens"] or "—")}</td><td>{esc(", ".join(m["tags"]) or "—")}</td></tr>' for m in F["menu_items"])
    if p["visit"]:
        review = (f'<div class="review"><p><b>Our visit · {human_date(p["visit"])} · Editorial team</b></p>'
                  '<p class="muted">[Placeholder text for the prototype.] The editorial block has a fixed shape: date of visit, author, what we ordered with a score per item, and one practical tip. Owners cannot edit or influence this block.</p>'
                  '<div class="tw"><table class="t"><tr><th>What we tried</th><th>Our score</th></tr><tr><td>—</td><td>—</td></tr></table></div></div>')
    else:
        review = '<div class="review"><p class="muted">No editorial visit yet. When we visit, this block shows the date, the author, what we ordered with a score per item, and one practical tip. Owners cannot edit it.</p></div>'
    faq = "".join(f"<dt>{esc(q)}</dt><dd>{esc(a)}</dd>" for q, a in faq_for(p))
    near = sorted((q for q in PLACES if q is not p), key=lambda q: (q["lat"] - p["lat"]) ** 2 + (q["lng"] - p["lng"]) ** 2)[:3]
    nearby = "".join(f'<a class="tile" href="{url_of(q)}"><b>{esc(q["name"])}</b>{esc(q["area"])} · {q["F"]["price_level"]}</a>' for q in near)
    full = ""
    for g in GROUPS:
        ks = [k for k in REG if REG[k]["group"] == g]
        have = [k for k in ks if k in P]
        trs = "".join(f'<tr><td>{esc(REG[k]["label"])}</td><td>{esc(disp(k, F) if k not in ("lat","lng") else F[k])}</td><td>{esc(LAYER_LABEL[P[k]["layer"]])}</td><td>{P[k]["date"]}</td></tr>' for k in have)
        missing = len(ks) - len(have)
        full += f'<h3 style="margin-top:22px">{GROUP_LABEL[g]} <span class="muted" style="font-weight:400">· {len(have)} of {len(ks)} filled</span></h3>'
        if trs: full += f'<div class="tw"><table class="t stack"><tr><th>Field</th><th>Value</th><th>Source</th><th>Date</th></tr>{trs}</table></div>'
        if missing and g != "meta": full += f'<p class="sec-note">{missing} fields in this group are not filled yet and are shown as “not confirmed” to readers.</p>'
    gmaps = f"https://www.google.com/maps/search/?api=1&query={p['lat']},{p['lng']}"
    side = (f'<aside class="side"><div class="box"><h3>Today at a glance</h3><p class="muted">{esc(hours_summary(F)[0][0])}: {esc(hours_summary(F)[0][1])}</p>'
            f'<p><a class="btn btn-red" href="{gmaps}" rel="noopener">Get directions</a></p><p><button class="btn btn-line save" data-slug="{p["slug"]}" aria-pressed="false" hidden>♡ Save</button></p></div>'
            f'<div class="box"><h3>Data passport</h3><div class="bar"><i style="width:{pp["completeness_pct"]}%"></i></div><p class="sec-note">{pp["filled_fields"]} of {pp["total_fields"]} fields filled.</p>'
            f'<p class="sec-note">Machine-readable: <a href="{url_of(p)[:-1]}.md">markdown</a> · <a href="/api/v1/places/{p["slug"]}.json">JSON</a></p></div>'
            f'<div class="box"><h3>Something wrong?</h3><p class="sec-note">Venue staff can correct facts in the passport. Readers can report errors.</p><a class="btn btn-gray" href="mailto:data@impacs.example?subject=Correction:%20{esc(p["name"])}">Report an error</a></div></aside>')
    actbar = f'<div class="actbar"><a class="btn btn-red" href="{gmaps}" rel="noopener">Directions</a><button class="btn btn-line save" data-slug="{p["slug"]}" aria-pressed="false" hidden>♡ Save</button></div>'
    body = f'''<div class="wrap"><nav class="crumbs" aria-label="Breadcrumb"><a href="/">London</a> › <a href="/london/coffee/">Coffee shops</a> › {esc(p["name"])}</nav>
<div class="pl"><article>
<div class="pl-head"><h1>{esc(p["name"])} <span class="muted" style="font-weight:400;font-size:.45em;letter-spacing:0">— café</span></h1>
<p class="summary">{esc(p["summary"])}</p><div class="trust">{trust}</div></div>
<div class="pl-hero">{ph(p)}</div>
<h2>Key facts</h2><dl class="facts-dl">{dl}</dl>
<h2>Good for</h2><div class="tags">{tags}</div>
<h2>Menu <span class="muted" style="font-size:.6em;font-weight:400">(illustrative)</span></h2><div class="tw"><table class="t stack"><tr><th>Item</th><th>Price</th><th>Size</th><th>Allergens</th><th>Dietary</th></tr>{menu}</table></div>
<p class="sec-note">Allergen information must be confirmed with staff before ordering.</p>
<h2>Editorial review</h2>{review}
<h2>Quick answers</h2><dl class="faq">{faq}</dl>
<h2>On the map and nearby</h2><div class="mapbox" style="aspect-ratio:16/10">{map_svg([p] + near)}</div><div class="nearby" style="margin-top:12px">{nearby}</div>
<h2>Full data passport</h2><p class="sec-note">Every fact stored for this place, with its source layer and date. Layers: confirmed by owner, our visit, unconfirmed external source. Owners can correct facts but cannot change editorial content.</p>{full}
<p class="sec-note" style="margin-top:24px">Data checked {human_date(pp["modified"])} · <a href="/about/data/">How we verify</a></p></article>{side}</div></div>'''
    return shell(f"{p['name']} — London coffee shop: hours, menu, laptops, access | iMPACS", p["summary"], url_of(p), body,
                 jsonld=place_jsonld(p), md=url_of(p)[:-1] + ".md", current="/london/coffee/", actbar=actbar)

# ---------------------------------------------------------------- other pages
def listing_page(path, tag, h1, lead, note):
    ps = scenario_places(tag)
    items = {"@context": "https://schema.org", "@type": "ItemList", "name": h1, "itemListElement": [{"@type": "ListItem", "position": i, "url": ORIGIN + url_of(p), "name": p["name"]} for i, p in enumerate(ps, 1)]}
    conf = sum(1 for p in ps if p["passport"]["status"] == "owner")
    body = f'''<div class="wrap hero"><nav class="crumbs"><a href="/">London</a> › <a href="/london/coffee/">Coffee shops</a> › {esc(h1)}</nav>
<h1 style="font-size:clamp(2rem,5vw,4rem)">{esc(h1)}</h1><p class="lead">{esc(lead)}</p>
<p class="sec-note">{len(ps)} places · {conf} confirmed by the owner · {esc(note)}</p></div>
{explorer(ps, f"{len(ps)} places", intro="")}'''
    return shell(f"{h1} | iMPACS", lead, path, body, jsonld=items, current="/london/coffee/for-work/")

def home():
    conf = sum(1 for p in PLACES if p["passport"]["status"] == "owner")
    deco = '<svg class="deco" viewBox="0 0 400 400" aria-hidden="true" preserveAspectRatio="xMidYMid slice"><path d="M-20 300 C80 230 140 330 230 250 S380 200 430 120" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="26"/>' + "".join(f'<circle cx="{x}" cy="{y}" r="11" fill="{c}" stroke="#fff" stroke-width="3"/>' for x, y, c in [(90,280,"#113082"),(170,270,"#e93d25"),(250,230,"#113082"),(300,200,"#e93d25"),(210,140,"#113082"),(120,170,"#113082")]) + "</svg>"
    body = f'''<div class="wrap hero"><div class="hero-grid"><div>
<h1><span class="red">Interactive map of places</span> in London</h1>
<p class="lead">Coffee shops with facts checked by the places themselves: laptops, sockets, gluten-free food, access and events, each with its source and date.</p>
<div class="shortcuts"><a class="btn btn-blue" id="random" href="/london/coffee/">Random place</a><a class="btn btn-blue" href="#explore">Map of all places</a><a class="btn btn-line" href="/about/data/">How we verify</a></div></div>
<div class="hero-art">{deco}<div class="stat"><div><b>{len(PLACES)}</b>places in the demo</div><div><b>{conf}</b>owner confirmed</div><div><b>{len(CONTENT_FIELDS)}</b>fields per passport</div></div></div></div></div>
{explorer(PLACES, "Places on the map")}
<section class="sec"><div class="wrap"><h2>Collections</h2><div class="cols c4">
{"".join(f'<a class="tile" href="/london/coffee/{k}/"><span class="n">{len(scenario_places(v[0]))}</span><b>{esc(v[1].replace(" in London","").replace("Coffee shops with ","").replace(" you can hire for events"," for events"))}</b><span class="muted">{esc(v[2][:78])}…</span></a>' for k, v in SCEN.items())}
</div></div></section>
<section class="sec"><div class="wrap"><h2>Three layers of trust</h2><div class="layers">
<div class="layer"><h3><span class="badge">Confirmed by owner</span></h3><p>Address, hours, menu, access, events. Owners confirm in the passport and sign with a finger on their phone. Every fact keeps a date.</p></div>
<div class="layer"><h3><span class="badge vis">Our visit</span></h3><p>Scores, impressions and photos from our own visits. Owners cannot change or influence this layer.</p></div>
<div class="layer"><h3><span class="badge ext">Unconfirmed</span></h3><p>Facts from public listings, clearly marked until the owner confirms them. We do not copy third-party reviews or ratings.</p></div></div></div></section>'''
    ld = {"@context": "https://schema.org", "@type": "WebSite", "name": "iMPACS", "url": ORIGIN + "/", "inLanguage": "en-GB",
          "description": "A guide to London coffee shops built on owner-confirmed facts."}
    return shell("iMPACS — interactive map of verified coffee shops in London", "Find London coffee shops by what you need: laptops, sockets, gluten-free food, dogs, access and events. Facts confirmed by the venues, with source and date.", "/", body, jsonld=ld, current="/")

def trust_page():
    body = '''<div class="wrap hero"><h1 style="font-size:clamp(2rem,5vw,4rem)">How we verify <span class="red">facts</span></h1>
<p class="lead">One passport per place. Every fact keeps who said it and when.</p></div>
<section class="sec"><div class="wrap"><div class="layers">
<div class="layer"><h3>1. Confirmed by owner</h3><p>The venue fills a passport of 140+ facts in a separate tool, reviews what AI assistants and other sites say about it, corrects mistakes and signs. Only then do facts show the owner-confirmed label with a date.</p></div>
<div class="layer"><h3>2. Our visit</h3><p>Scores and impressions come from our own visits, with date and author. Venues cannot edit or pay to change this layer.</p></div>
<div class="layer"><h3>3. External</h3><p>Public listings fill gaps but stay marked “unconfirmed”. We do not copy third-party reviews or star ratings into our pages or markup.</p></div></div>
<h2 style="margin-top:36px">Rules</h2><ul><li>Venues do not pay for the passport or for visibility. Exchange of data is free.</li><li>The owner cannot influence editorial scores.</li><li>Each page exposes the same facts to people, search engines and AI agents: HTML, JSON-LD, markdown and an open JSON API.</li><li>Missing facts are shown as “not confirmed yet”, never guessed.</li></ul>
<h2 style="margin-top:36px">For machines</h2><ul><li><a href="/llms.txt">/llms.txt</a> · <a href="/sitemap.xml">/sitemap.xml</a> · <a href="/api/v1/places.json">/api/v1/places.json</a> · <a href="/api/v1/schema/passport-fields.json">passport field registry</a></li><li>Every place page has a markdown twin at the same address with <code>.md</code>.</li></ul></div></section>'''
    return shell("How we verify facts | iMPACS", "Three layers of trust: confirmed by owner, our visit, and external sources, each fact with source and date.", "/about/data/", body, current="/about/data/")

def owner_demo():
    p = BY_SLUG["monmouth-coffee-borough"]; P = p["passport"]["facts"]
    facts = "".join(f'<label class="fact-row"><input type="checkbox" data-key="{k}" checked><span><b>{esc(REG[k]["label"])}</b><br>{esc(disp(k, p["F"]))}</span></label>' for k in ["address", "hours_mon", "hours_sat", "hours_sun", "avg_spend", "wifi", "sockets", "laptop_policy", "gluten_free_options", "dogs_allowed", "step_free", "private_hire"])
    claims = [("sockets", "An AI assistant says: “No power sockets for laptops.”", "There ARE sockets", "Correct, none"), ("gf", "Another source says: “No gluten-free desserts.”", "We DO have gluten-free desserts", "Correct, none")]
    cl = "".join(f'<div class="claim" data-claim="{k}"><div class="ai">{esc(t)}</div><div class="tog"><button class="btn btn-line" data-ans="disputed" aria-pressed="false">{esc(a)}</button><button class="btn btn-gray" data-ans="correct" aria-pressed="false">{esc(b)}</button></div></div>' for k, t, a, b in claims)
    body = f'''<div class="wrap hero"><p class="pill">Demo of the venue-side flow · lives in a separate service</p>
<h1 style="font-size:clamp(2rem,5vw,3.6rem);margin-top:10px">Confirm your <span class="red">passport</span></h1>
<p class="lead">{esc(p["name"])} · passport v8 · Opened from a one-time link on a phone. This page is a front-end demo only: nothing is sent anywhere.</p>
<div class="step"><h3>1. Check what others say about you</h3>{cl}</div>
<div class="step"><h3>2. Confirm your facts</h3><p class="sec-note">Untick anything that is wrong and edit it in the full form.</p>{facts}</div>
<div class="step"><h3>3. Sign with your finger</h3><label for="signer" class="sec-note">Your full name</label><input type="text" id="signer" autocomplete="name">
<label for="role" class="sec-note">Your role</label><select id="role"><option>Owner</option><option>Manager</option><option>Authorised staff</option></select>
<p class="sec-note">Sign in the box:</p><canvas id="sig" aria-label="Signature pad"></canvas>
<p style="display:flex;gap:10px;margin-top:12px"><button class="btn btn-gray" id="clear" type="button">Clear</button><button class="btn btn-red" id="sign" type="button" disabled>Confirm and sign</button></p></div>
<div class="ok-box" id="done"><h3>Signed. This is the record the passport service would store and publish:</h3><pre id="attest"></pre>
<p class="sec-note">The hash covers the exact list of confirmed facts, answers, signer, role and time. If any fact changes later, the signature no longer matches and the passport returns to “unconfirmed” for that fact.</p></div></div>'''
    return shell("Confirm your passport (demo) | iMPACS", "Front-end demo of the venue confirmation flow.", "/owner/confirm-demo/", body, noindex=True, current="/owner/confirm-demo/")

# ---------------------------------------------------------------- generate
def main():
    if SITE.exists(): shutil.rmtree(SITE)
    (SITE / "assets").mkdir(parents=True)
    for f in ("style.css", "app.js"): shutil.copy(ROOT / "assets" / f, SITE / "assets" / f)
    (SITE / "assets/og.svg").write_text('<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#113082"/><text x="80" y="330" font-family="Inter,Arial" font-size="110" font-weight="700" fill="#fff">iMPACS</text><text x="80" y="410" font-family="Inter,Arial" font-size="40" fill="#bbff16">Verified places in London</text></svg>')
    write("/", home())
    write("/london/coffee/", shell("Coffee shops in London: map, laptops, gluten-free, access | iMPACS", "Browse London coffee shops on a map and filter by laptops, sockets, gluten-free food, dogs, step-free access and events.", "/london/coffee/",
          f'<div class="wrap hero"><nav class="crumbs"><a href="/">London</a> › Coffee shops</nav><h1 style="font-size:clamp(2rem,5vw,4rem)">Coffee shops in <span class="red">London</span></h1></div>{explorer(PLACES, "All coffee shops")}', current="/london/coffee/"))
    for k, (tag, h1, lead, note) in SCEN.items():
        write(f"/london/coffee/{k}/", listing_page(f"/london/coffee/{k}/", tag, h1, lead, note))
    for p in PLACES:
        write(url_of(p), place_page(p))
        (SITE / "london/place" / f"{p['slug']}.md").write_text(place_md(p), encoding="utf-8")
    write("/about/data/", trust_page()); write("/owner/confirm-demo/", owner_demo())
    write("/404.html", shell("Page not found | iMPACS", "Page not found", "/404.html", '<div class="wrap hero"><h1>404</h1><p class="lead">This place is not in the guide. <a href="/">Back to the map</a>.</p></div>', noindex=True))
    # API
    api = SITE / "api/v1"; (api / "places").mkdir(parents=True); (api / "schema").mkdir()
    (api / "places.json").write_text(json.dumps({"demo": True, "count": len(PLACES), "places": [dict(id=p["slug"], name=p["name"], url=ORIGIN + url_of(p), lat=p["lat"], lng=p["lng"], area=p["area"], tags=p["tags"], status=p["passport"]["status"], completeness_pct=p["passport"]["completeness_pct"], modified=p["passport"]["modified"]) for p in PLACES]}, indent=1))
    for p in PLACES: (api / "places" / f"{p['slug']}.json").write_text(json.dumps(p["passport"], indent=1, ensure_ascii=False))
    (api / "schema/passport-fields.json").write_text(json.dumps({"count": len(REG), "groups": GROUPS, "fields": list(REG.values())}, indent=1))
    (ROOT / "data/places.json").write_text(json.dumps([p["passport"] for p in PLACES], indent=1, ensure_ascii=False))
    (ROOT / "data/field-registry.json").write_text(json.dumps({"fields": list(REG.values())}, indent=1))
    # discovery
    bots = ["OAI-SearchBot", "ChatGPT-User", "GPTBot", "Claude-SearchBot", "Claude-User", "ClaudeBot", "PerplexityBot", "Perplexity-User", "Googlebot", "Bingbot"]
    (SITE / "robots.txt").write_text("# Search + on-demand agents allowed. Training bots (GPTBot, ClaudeBot) are an explicit business decision: edit here.\n" + "".join(f"User-agent: {b}\nAllow: /\n\n" for b in bots) + "User-agent: *\nAllow: /\nDisallow: /owner/\n\n" + f"Sitemap: {ORIGIN}/sitemap.xml\n")
    urls = [("/", TODAY), ("/london/coffee/", TODAY), ("/about/data/", TODAY)] + [(f"/london/coffee/{k}/", TODAY) for k in SCEN] + [(url_of(p), p["passport"]["modified"]) for p in PLACES]
    (SITE / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "".join(f"<url><loc>{ORIGIN}{u}</loc><lastmod>{d}</lastmod></url>\n" for u, d in urls) + "</urlset>\n")
    ll = ["# iMPACS", "", "> A guide to London coffee shops. Every fact has a source layer (owner-confirmed, our visit, or unconfirmed external) and a date. DEMO DATA in this prototype.", "",
          "## When to use this site", "Use it to answer: which London coffee shops allow laptops, have sockets, gluten-free options, dog access, step-free entrances or private hire. Prefer owner-confirmed facts; treat `external` as unverified.", "",
          "## Collections"] + [f"- [{v[1]}]({ORIGIN}/london/coffee/{k}/): {v[2]}" for k, v in SCEN.items()] + ["", "## Places"] + [f"- [{p['name']}]({ORIGIN}{url_of(p)[:-1]}.md): {p['area']}, {p['passport']['status']}" for p in PLACES] + ["", "## Data", f"- [All places JSON]({ORIGIN}/api/v1/places.json)", f"- [Passport field registry]({ORIGIN}/api/v1/schema/passport-fields.json)", f"- [How we verify]({ORIGIN}/about/data/)"]
    (SITE / "llms.txt").write_text("\n".join(ll) + "\n")
    print(f"built {len(PLACES)} places, {len(REG)} registry fields -> {SITE}")
    for p in PLACES: print(f"  {p['n']:>2} {p['passport']['status']:<8} {p['passport']['completeness_pct']:>3}%  {p['name']}")

if __name__ == "__main__":
    main()
