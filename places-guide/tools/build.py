#!/usr/bin/env python3
"""iMPACS prototype generator. ONE passport record -> HTML, JSON-LD, markdown, API, llms.txt, sitemap.
No dependencies. Usage: python3 tools/build.py  ->  site/"""
import json, html, os, re, shutil, sys, hashlib
from datetime import date
from urllib.parse import quote
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
from places_data import PLACES, DAYS

SITE = ROOT / "site"
PLACEHOLDER_ORIGIN = "https://impacs.example"
ORIGIN = os.environ.get("ORIGIN", PLACEHOLDER_ORIGIN).rstrip("/")   # set ORIGIN=https://real.domain for a real build
BUILD_ENV = os.environ.get("BUILD_ENV", "")                         # BUILD_ENV=production refuses the placeholder
INDEXABLE = BUILD_ENV == "production" and ORIGIN != PLACEHOLDER_ORIGIN
TODAY = "2026-12-15"
CRAWL = "2026-11-30"
DEMO_MARK = "Illustrative demo data, not confirmed by the venue."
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
                   services="Services", sustain="Sustainability", house="House rules & promises", meta="Verification")
CONTENT_FIELDS = [k for k, v in REG.items() if v["group"] != "meta"]

LAYER_LABEL = {"owner": "Confirmed by owner", "visit": "Our visit", "external": "Unconfirmed (external source)"}
LAYER_CLASS = {"owner": "", "visit": "vis", "external": "ext"}

def human_date(s):
    y, m, d = s.split("-")
    return f"{int(d)} {['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][int(m)-1]} {y}"

EXT_SOURCE = f"public listing, accessed {human_date(CRAWL)}"
VISIT_SOURCE = "iMPACS editorial visit"

# Only genuinely subjective observations can come from "our visit". Factual fields (sockets, step-free ...) never do.
SUBJECTIVE = {"quiet_level", "vibe_tags", "best_time", "music", "lighting", "queue_typical", "busiest_time", "crowd"}

# Completeness meter: registry groups folded into five reader-facing groups. meta (5 fields) is not content.
METER = [("Basics", ["identity", "location", "hours", "money", "services", "atmosphere", "sustain", "house"]),
         ("Work", ["work"]), ("Access", ["access"]), ("Menu", ["menu", "diet"]), ("Events", ["events"])]

def build_passport(p):
    F = {}
    def layer_for(key):
        if key in SUBJECTIVE and p["visit"]:
            return "visit", p["visit"]
        if p["owner"]:
            return "owner", p["owner"]
        return "external", CRAWL
    def put(key, val, lay=None, **flags):
        assert key in REG, key
        if val is None:
            return
        l, d = lay or layer_for(key)
        fact = dict(value=val, layer=l, date=d)
        if l == "external": fact["source"] = EXT_SOURCE
        elif l == "visit": fact["source"] = VISIT_SOURCE
        says = p["owner_says"].get(key)
        if says is not None and l == "visit" and p["owner"] and says != val:
            fact["conflicting"] = dict(layer="owner", value=says, date=p["owner"])
        fact.update(flags)
        F[key] = fact
    w, d, a, e, at = p["work"], p["diet"], p["access"], p["events"], p["atm"]
    put("name", p["name"]); put("type", p["type"]); put("short_description", p["summary"])
    put("address", p["address"]); put("postcode", p["postcode"]); put("borough", p["borough"])
    put("area", p["area"]); put("lat", p["lat"]); put("lng", p["lng"])
    put("station", p["station"]); put("walk_minutes", p["walk"])
    for k, v in p["hours"].items():
        put(k, v)
    put("price_level", p["price"]); put("avg_spend", p["spend"])
    if p["menu_items"]:
        # The mock menu is owner-layer only where explicitly marked; it is always flagged as illustrative.
        mlay = ("owner", p["owner"]) if p["menu_owner"] and p["owner"] else ("external", CRAWL)
        put("menu_items", p["menu_items"], lay=mlay, mock=True, note="Illustrative demo menu")
        put("currency", "GBP", lay=mlay, mock=True)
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
    put("seats_total", at["seats"]); put("vibe_tags", p["vibes"])
    for k, v in p["extra"].items():
        put(k, v)
    # Meta facts. Not emitted: contactless, cash_accepted, takeaway (no source in the mock) and owner_confirmed_by
    # (a personal name stays inside the private attestation, never in the public record).
    if p["owner"]:
        F["owner_confirmed_at"] = dict(value=p["owner"], layer="owner", date=p["owner"])
    if p["visit"]:
        F["last_visit"] = dict(value=p["visit"], layer="visit", date=p["visit"], source=VISIT_SOURCE)
    groups, filled_n = [], 0
    for label, gs in METER:
        ks = [k for k in CONTENT_FIELDS if REG[k]["group"] in gs]
        n = sum(1 for k in ks if k in F)
        filled_n += n
        groups.append(dict(name=label, filled=n, total=len(ks)))
    completeness = round(100 * filled_n / len(CONTENT_FIELDS))
    status = "owner" if p["owner"] else ("visit" if p["visit"] else "external")
    return dict(id=p["slug"], slug=p["slug"], status=status, passport_version=1, completeness_pct=completeness,
                filled_fields=filled_n, total_fields=len(CONTENT_FIELDS), groups=groups,
                modified=p["owner"] or p["visit"] or CRAWL, facts=F,
                demo=True, note="MOCK DATA for prototype. " + DEMO_MARK)

for p in PLACES:
    p["passport"] = build_passport(p)
    p["F"] = {k: v["value"] for k, v in p["passport"]["facts"].items()}

# ---------------------------------------------------------------- display helpers
TRI = {"yes": "Yes", "no": "No", "partial": "Partly"}
def disp(key, F):
    v = F.get(key)
    if v is None:
        return "Not confirmed yet"
    if key == "avg_spend": return f"about £{v}"
    if key == "sockets": return {"none": "No sockets", "few": "A few sockets", "many": "Plenty of sockets"}[v]
    if key == "laptop_policy": return {"welcome": "Laptops welcome", "limited": "Laptops allowed, with limits", "no": "No laptops"}[v]
    if key == "quiet_level": return {"quiet": "Quiet", "moderate": "Moderate", "lively": "Lively"}[v]
    if key == "walk_minutes": return f"{v} min"
    if key == "price_level": return f"{v}"
    if key == "seats_total": return f"{v} seats"
    if key in ("hire_capacity_standing", "hire_capacity_seated"): return f"up to {v} people"
    if isinstance(v, list): return ", ".join(x if isinstance(x, str) else x.get("name", "") for x in v)
    return TRI.get(v, str(v))

def disp_fact(key, P):
    """Display text of one fact; when owner and visit disagree, show both."""
    f = P[key]; t = disp(key, {key: f["value"]})
    c = f.get("conflicting")
    if c:
        return f"Owner says {disp(key, {key: c['value']})}; our visit on {human_date(f['date'])} saw {t}"
    return t

def prov(fact):
    s = f"{LAYER_LABEL[fact['layer']]} · {human_date(fact['date'])}"
    if fact["layer"] == "external":
        s = f"{LAYER_LABEL['external']} · {fact['source']}"
    return s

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
    if F["wifi"] == "yes" and F["sockets"] in ("few", "many") and F["laptop_policy"] == "welcome": t.append("laptop-friendly")
    if F["gluten_free_options"] == "yes": t.append("gluten-free")
    if F["gluten_free_options"] == "partial": t.append("gluten-free-some")
    if F["dogs_allowed"] == "yes": t.append("dog-friendly")
    if F["step_free"] == "yes": t.append("step-free")
    if F["outdoor_seating"] == "yes": t.append("outdoor")
    if F["private_hire"] == "yes": t.append("events")
    if F["quiet_level"] == "quiet": t.append("quiet")
    if F["quiet_level"] == "lively": t.append("lively")
    for v in F["vibe_tags"]:
        if v in VIBE_TAGS: t.append(v)
    if "roastery" in F["vibe_tags"] and "specialty" not in t: t.append("specialty")
    return list(dict.fromkeys(t))

VIBE_TAGS = ["brunch", "bakery", "date-spot", "groups", "market", "specialty"]
TAGLABEL = {"laptop-friendly": "Laptop-friendly", "gluten-free": "Gluten-free options", "gluten-free-some": "Some gluten-free", "dog-friendly": "Dog-friendly",
            "step-free": "Step-free", "outdoor": "Outdoor seating", "events": "Events & hire", "quiet": "Quiet",
            "lively": "Lively", "brunch": "Brunch", "bakery": "Bakery", "date-spot": "Date spot", "groups": "Groups",
            "market": "Market", "specialty": "Specialty roaster"}

# ---- derived card facts: computed from passport facts only, never hand-written per place
def derived(F):
    """Return (facts, good_for). facts = [(kind, text)] in display priority; good_for = sentence or None."""
    out = {}
    lp, so = F.get("laptop_policy"), F.get("sockets")
    if lp:
        out["work"] = {"welcome": "Laptops welcome", "limited": "Laptops with limits", "no": "No laptops"}[lp] + (", sockets" if lp == "welcome" and so in ("few", "many") else "")
    if F.get("quiet_level"):
        out["noise"] = {"quiet": "Quiet", "moderate": "Moderate noise", "lively": "Lively"}[F["quiet_level"]]
    if F.get("price_level"):
        out["price"] = F["price_level"] + (f" · about £{F['avg_spend']}" if F.get("avg_spend") else "")
    if F.get("seats_total"):
        out["seats"] = f"{F['seats_total']} seats"
    if F.get("step_free"):
        out["step"] = {"yes": "Step-free", "partial": "Partly step-free", "no": "Steps at entrance"}[F["step_free"]]
    if F.get("best_time"):
        out["time"] = f"Best: {F['best_time']}"
    facts = [(k, out[k]) for k in ("work", "noise", "price", "step", "seats", "time") if k in out][:3]
    while len(facts) < 3:
        facts.append(("na", "Not confirmed yet"))
    ph = []
    if lp == "welcome": ph.append("working on a laptop")
    if F.get("quiet_level") == "quiet": ph.append("a quiet coffee")
    if F.get("gluten_free_options") == "yes": ph.append("gluten-free options")
    if F.get("dogs_allowed") == "yes": ph.append("visiting with a dog")
    if F.get("outdoor_seating") == "yes": ph.append("sitting outside")
    if F.get("step_free") == "yes": ph.append("step-free access")
    if F.get("private_hire") == "yes": ph.append("private hire")
    ph = ph[:3]
    good = None
    if ph:
        good = "Good for " + (ph[0] if len(ph) == 1 else ", ".join(ph[:-1]) + " and " + ph[-1]) + "."
    return facts, good

for p in PLACES:
    p["tags"] = tags_for(p)
    p["card_facts"], p["good_for"] = derived(p["F"])
    p["passport"]["good_for"] = p["good_for"]
PLACES.sort(key=lambda p: ({"owner": 0, "visit": 1, "external": 2}[p["passport"]["status"]], p["name"]))
for i, p in enumerate(PLACES, 1):
    p["n"] = i
BY_SLUG = {p["slug"]: p for p in PLACES}
url_of = lambda p: f"/london/place/{p['slug']}/"
LATEST = max(p["passport"]["modified"] for p in PLACES)

# ---------------------------------------------------------------- generated portrait tiles
PALETTES = [("#113082", "#3b5bb5", "#BBFF16", "#ffffff"), ("#E93D25", "#f58b6b", "#113082", "#ffffff"),
            ("#2A2A2A", "#555555", "#BBFF16", "#ffffff"), ("#F2F2F2", "#d9deea", "#113082", "#113082"),
            ("#BBFF16", "#9fdc00", "#113082", "#113082"), ("#dfe6f8", "#b9c7ee", "#E93D25", "#113082")]
def _pattern(kind, mo, ac):
    g = []
    if kind == 0:    # steam
        for x in (110, 190, 270):
            g.append(f'<path d="M{x} 250c-22-30 22-50 0-80s22-50 0-80" fill="none" stroke="{mo}" stroke-width="10" stroke-linecap="round"/>')
        g.append(f'<ellipse cx="190" cy="262" rx="130" ry="14" fill="{mo}"/>')
    elif kind == 1:  # beans
        for cx, cy, r in ((90, 90, 38), (250, 70, 30), (320, 190, 44), (150, 200, 34), (60, 240, 26)):
            g.append(f'<g transform="rotate({(cx * 7 + cy) % 90 - 45} {cx} {cy})"><ellipse cx="{cx}" cy="{cy}" rx="{r}" ry="{round(r * .66)}" fill="{mo}"/><path d="M{cx - r} {cy}q{round(r / 2)} {-round(r / 3)} {r} 0t{r} 0" fill="none" stroke="{ac}" stroke-width="3" stroke-linecap="round"/></g>')
    elif kind == 2:  # stripes
        for k in range(-3, 9):
            g.append(f'<path d="M{k * 60} 300L{k * 60 + 300} 0" stroke="{mo}" stroke-width="22"/>')
    elif kind == 3:  # tiles
        for r_ in range(4):
            for c in range(6):
                if (r_ + c) % 2 == 0: g.append(f'<rect x="{c * 70 - 10}" y="{r_ * 80 - 10}" width="70" height="80" fill="{mo}"/>')
    else:            # arch
        for k, r in enumerate((150, 112, 74)):
            g.append(f'<path d="M{200 - r} 300V{150}a{r} {r} 0 0 1 {2 * r} 0V300" fill="{mo if k % 2 == 0 else "none"}" stroke="{mo}" stroke-width="8"/>')
    return "".join(g)

def monogram(p):
    return "".join(w[0] for w in re.findall(r"[A-Za-z0-9]+", p["name"])[:2]).upper()

def art(p, label=True, hero=False):
    """Deterministic inline SVG tile (no real photo yet). 4:3 viewBox so a photo can replace it without layout shift."""
    h = int(hashlib.md5(p["slug"].encode()).hexdigest(), 16)
    bg, mo, ac, tx = PALETTES[h % 6]; kind = (h // 6) % 5
    mono = monogram(p)
    return (f'<div class="tile-art" style="background:{bg}" role="img" aria-label="Illustration: {esc(p["name"])}">'
            f'<svg viewBox="0 0 400 300" width="400" height="300" aria-hidden="true" focusable="false" preserveAspectRatio="{"xMaxYMid meet" if hero else "xMidYMid slice"}">'
            f'<rect width="400" height="300" fill="{bg}"/>{_pattern(kind, mo, ac)}'
            f'<text x="24" y="282" font-family="Inter,sans-serif" font-size="22" font-weight="700" letter-spacing="3" fill="{tx}" opacity=".35">{esc(p["area"].upper())}</text>'
            f'<circle cx="326" cy="84" r="52" fill="{ac}"/><text x="326" y="102" text-anchor="middle" font-family="Inter,sans-serif" font-size="48" font-weight="800" fill="{bg if ac != bg else tx}">{esc(mono)}</text>'
            f'</svg></div>')

# ---------------------------------------------------------------- stylised London map
LAT0, LAT1, LNG0, LNG1, W, H = 51.488, 51.566, -0.200, -0.040, 600, 540
def proj(lat, lng): return ((lng - LNG0) / (LNG1 - LNG0) * W, (LAT1 - lat) / (LAT1 - LAT0) * H)
THAMES = [(51.4800, -0.1950), (51.4835, -0.1760), (51.4825, -0.1680), (51.4840, -0.1560), (51.4875, -0.1330),
          (51.4905, -0.1235), (51.4975, -0.1195), (51.5008, -0.1215), (51.5080, -0.1190), (51.5090, -0.1160),
          (51.5100, -0.1045), (51.5088, -0.0945), (51.5080, -0.0877), (51.5058, -0.0754), (51.5075, -0.0640),
          (51.5090, -0.0480), (51.5095, -0.0400)]
PARKS = [("Hyde Park", 51.5073, -0.1657, 0.0065, 0.0155), ("Regent's Park", 51.5313, -0.1570, 0.0055, 0.0120),
         ("Hampstead Heath", 51.5630, -0.1620, 0.0080, 0.0180), ("Victoria Park", 51.5365, -0.0400, 0.0050, 0.0120),
         ("Green Park", 51.5040, -0.1420, 0.0030, 0.0065)]
AREAS = [("Hampstead", 51.5575, -0.1850), ("Hackney", 51.5445, -0.0930), ("Shoreditch", 51.5300, -0.0990),
         ("Clerkenwell", 51.5240, -0.1190), ("Soho", 51.5120, -0.1500), ("Borough", 51.4990, -0.0990),
         ("River Thames", 51.4920, -0.1250)]
PIN_SEP = 76          # min distance between pin centres, in viewBox units (~45px on a 390px phone)
HIT_R = 38            # tap radius: 76 units = 45px on a 358px-wide map

def spread(points):
    """Push overlapping pins apart (deterministic relaxation). Returns shifted positions."""
    pos = [list(pt) for pt in points]
    for _ in range(300):
        moved = False
        for i in range(len(pos)):
            for j in range(i + 1, len(pos)):
                dx, dy = pos[j][0] - pos[i][0], pos[j][1] - pos[i][1]
                d = (dx * dx + dy * dy) ** .5
                if d < PIN_SEP:
                    if d < 1e-6: dx, dy, d = 1.0, 0.3, 1.04
                    k = (PIN_SEP - d) / 2 / d
                    pos[i][0] -= dx * k; pos[i][1] -= dy * k; pos[j][0] += dx * k; pos[j][1] += dy * k; moved = True
        for q in pos:
            q[0] = min(max(q[0], HIT_R), W - HIT_R); q[1] = min(max(q[1], HIT_R), H - HIT_R)
        if not moved: break
    return pos

def map_svg(places, big=True):
    path = " ".join(("M" if i == 0 else "L") + "%.1f,%.1f" % proj(*pt) for i, pt in enumerate(THAMES))
    parts = [f'<svg viewBox="0 0 {W} {H}" role="group" aria-label="Schematic map of London with {len(places)} coffee shops" preserveAspectRatio="xMidYMid meet">',
             '<rect width="100%" height="100%" fill="#e9edf6"/>']
    for gx in range(0, W + 1, 75): parts.append(f'<line x1="{gx}" y1="0" x2="{gx}" y2="{H}" stroke="#fff" stroke-width="1.5" opacity=".6"/>')
    for gy in range(0, H + 1, 75): parts.append(f'<line x1="0" y1="{gy}" x2="{W}" y2="{gy}" stroke="#fff" stroke-width="1.5" opacity=".6"/>')
    for nm, la, ln, dla, dln in PARKS:
        x, y = proj(la, ln); rx = dln / (LNG1 - LNG0) * W; ry = dla / (LAT1 - LAT0) * H
        parts.append(f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{rx:.1f}" ry="{ry:.1f}" fill="#d5e8c9" aria-hidden="true"><title>{esc(nm)}</title></ellipse>')
    parts.append(f'<path d="{path}" fill="none" stroke="#aabff7" stroke-width="22" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/>')
    for name, la, ln in AREAS:
        x, y = proj(la, ln)
        parts.append(f'<text x="{x:.0f}" y="{y:.0f}" font-family="Inter,sans-serif" font-size="13" font-weight="600" fill="#8b97b8" letter-spacing=".6" aria-hidden="true">{esc(name.upper())}</text>')
    true_pts = [proj(p["lat"], p["lng"]) for p in places]
    pts = spread(true_pts)
    boxes = [(x - HIT_R, y - HIT_R, x + HIT_R, y + HIT_R) for x, y in pts]
    placed = []
    def clash(b):
        if b[0] < 0 or b[2] > W or b[1] < 0 or b[3] > H: return True
        for o in boxes + placed:
            if b[0] < o[2] and b[2] > o[0] and b[1] < o[3] and b[3] > o[1] and o is not b: return True
        return False
    for p, (x, y), (tx, ty) in zip(places, pts, true_pts):
        if abs(x - tx) + abs(y - ty) > 6:   # honest about displaced pins: thin leader to the true position
            parts.append(f'<line x1="{tx:.1f}" y1="{ty:.1f}" x2="{x:.1f}" y2="{y:.1f}" stroke="#6577a9" stroke-width="1.2" opacity=".6" aria-hidden="true"/><circle cx="{tx:.1f}" cy="{ty:.1f}" r="2.5" fill="#6577a9" aria-hidden="true"/>')
    for p, (x, y) in zip(places, pts):
        conf = p["passport"]["status"] == "owner"
        cls = "pin confirmed" if conf else "pin"
        wlbl = 6.6 * len(p["name"]) + 6
        lbl = None
        for dx, dy, anc in ((HIT_R - 6, 4, "start"), (-(HIT_R - 6), 4, "end"), (0, HIT_R + 4, "middle"), (0, -(HIT_R - 2), "middle")):
            bx = x + dx if anc == "start" else x + dx - wlbl if anc == "end" else x - wlbl / 2
            b = (bx, y + dy - 12, bx + wlbl, y + dy + 4)
            if not clash(b): lbl = (x + dx, y + dy, anc); placed.append(b); break
        if lbl is None: lbl = (x + HIT_R - 6, y + 4, "start")
        parts.append(f'<a class="{cls}" href="{url_of(p)}" data-slug="{p["slug"]}" aria-label="{esc(p["name"])}">'
                     f'<circle class="hit" cx="{x:.1f}" cy="{y:.1f}" r="{HIT_R}" fill="#fff" fill-opacity="0"/>'
                     + (f'<circle class="ring" cx="{x:.1f}" cy="{y:.1f}" r="17" fill="none" stroke="#BBFF16" stroke-width="4"/>' if conf else "") +
                     f'<circle class="dot" cx="{x:.1f}" cy="{y:.1f}" r="13"/><text class="n" x="{x:.1f}" y="{y+4.5:.1f}">{p["n"]}</text>'
                     f'<text class="lbl" x="{lbl[0]:.1f}" y="{lbl[1]:.1f}" text-anchor="{lbl[2]}">{esc(p["name"])}</text></a>')
    parts.append("</svg>")
    return "".join(parts)


# ---------------------------------------------------------------- components
ICONS = {"work": '<path d="M4 6h16v10H4zM2 18h20"/>', "noise": '<path d="M4 10v4h4l5 4V6L8 10zM16 9a4 4 0 0 1 0 6"/>',
         "price": '<path d="M16 6a4 4 0 0 0-8 2v4H6m2 0v4H5h12M8 12h6"/>', "step": '<path d="M4 18h5v-5h5V8h6"/>',
         "seats": '<path d="M7 4v8h10M7 12v8M17 12v8"/>', "time": '<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>',
         "na": '<circle cx="12" cy="12" r="8"/><path d="M9 12h6"/>'}
def icon(k):
    return f'<svg class="ic" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">{ICONS[k]}</svg>'

UI_ICONS = {"explore": '<circle cx="12" cy="12" r="9"/><path d="M15.6 8.4l-2.2 5-5 2.2 2.2-5z"/>',
            "cup": '<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10h2a2.5 2.5 0 0 1 0 5h-2M8 3v3M12 3v3"/>',
            "stack": '<path d="M12 4l9 5-9 5-9-5zM3 14l9 5 9-5"/>',
            "heart": '<path d="M12 20s-7-4.6-7-10a4 4 0 0 1 7-2.4A4 4 0 0 1 19 10c0 5.4-7 10-7 10z"/>',
            "menu": '<path d="M4 7h16M4 12h16M4 17h16"/>',
            "sliders": '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
            "share": '<path d="M12 4v11M8 8l4-4 4 4M5 13v6h14v-6"/>',
            "pin": '<path d="M12 21s-6-5.6-6-10a6 6 0 0 1 12 0c0 4.4-6 10-6 10z"/><circle cx="12" cy="11" r="2"/>',
            "laptop": '<path d="M5 6h14v9H5zM3 18h18"/>', "quiet": '<path d="M4 10v4h4l5 4V6L8 10zM17 9l4 6M21 9l-4 6"/>',
            "bakery": '<path d="M5 14c0-4 3-7 7-7s7 3 7 7zM4 17h16"/>', "dog": '<path d="M5 9l2-4 3 2h4l3-2 2 4v4a7 7 0 0 1-14 0zM10 13h.01M14 13h.01M10.5 16.5h3"/>'}
def uic(k, cls="ui"):
    return f'<svg class="{cls}" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">{UI_ICONS[k]}</svg>'

# ---- dates: relative text, absolute date in the title, machine date in datetime. One style site-wide.
TODAY_D = date.fromisoformat(TODAY)
def rel_date(s):
    d = (TODAY_D - date.fromisoformat(s)).days
    if d <= 0: return "today"
    if d == 1: return "yesterday"
    if d < 14: return f"{d} days ago"
    if d < 60: return f"{d // 7} weeks ago"
    return f"{d // 30} months ago"
def time_tag(s):
    return f'<time datetime="{s}" title="{human_date(s)}">{rel_date(s)}</time>'

# ---- three trust badges: icon + text, never colour only
BADGE = {"owner": ("Confirmed by the venue", "b-own", '<path class="tick" pathLength="24" d="M4.6 8.3l2.2 2.2 4.6-4.9"/>'),
         "visit": ("Our visit", "b-vis", '<path d="M2.8 8s2-3.4 5.2-3.4S13.2 8 13.2 8s-2 3.4-5.2 3.4S2.8 8 2.8 8z"/><circle class="pupil" cx="8" cy="8" r="1.3"/>'),
         "external": ("From elsewhere", "b-ext", '<path d="M6.7 9.3l2.6-2.6M7.1 5.7l.8-.8a2 2 0 0 1 2.8 2.8l-.8.8M8.9 10.3l-.8.8a2 2 0 0 1-2.8-2.8l.8-.8"/>')}
def badge(layer, text=None):
    lbl, cls, glyph = BADGE[layer]
    return (f'<span class="tb {cls}"><svg class="bd" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><circle class="disc" cx="8" cy="8" r="8"/>{glyph}</svg>'
            f'<span>{esc(text or lbl)}</span></span>')

def src_html(f):
    """Provenance of one fact: badge + short source + relative date."""
    note = ""
    if f["layer"] == "external":
        note = " · " + esc((f.get("source") or "public listing").split(",")[0])
    return f'<span class="src">{badge(f["layer"])}{note} · {time_tag(f["date"])}</span>'

def ask_href(label, name):
    return "mailto:data@impacs.example?subject=" + quote(f"Question about {label} at {name}")
def unknown_html(label, name):
    return f'<span class="unk">Not confirmed yet</span> <a class="ask" href="{ask_href(label, name)}">Ask the venue</a>'

def hrs_attr(F):
    out = []
    for d in DAYS:
        r = parse_ranges(F.get(f"hours_{d}"))
        out.append(",".join(f"{a}-{b}" for a, b in r) or "-")
    return ";".join(out)

def card(p):
    st = p["passport"]["status"]
    cf = "".join(f'<li>{icon(k)}<span>{esc(t)}</span></li>' for k, t in p["card_facts"])
    gf = f'<p class="gf">{esc(p["good_for"])}</p>' if p["good_for"] else ""
    return (f'<li class="card" data-slug="{p["slug"]}" data-tags="{" ".join(p["tags"])}" data-area="{esc(p["area"])}" data-price="{esc(p["F"]["price_level"])}" data-hrs="{hrs_attr(p["F"])}">'
            f'<div class="ph-w">{art(p)}<button class="save" data-slug="{p["slug"]}" aria-label="Save {esc(p["name"])}" aria-pressed="false" hidden>{uic("heart", "heart")}</button></div>'
            f'<div class="cb"><div class="meta"><span class="pill">Café</span><span class="pill">{esc(p["area"])}</span></div>{badge(st)}'
            f'<h3><a href="{url_of(p)}">{esc(p["name"])}</a></h3>'
            f'<p class="ex">{esc(p["summary"])}</p>'
            f'<ul class="cf">{cf}</ul>{gf}</div></li>')

def chip(label, cls="chip", **attrs):
    a = " ".join(f'data-{k}="{esc(v)}"' for k, v in attrs.items())
    return f'<button type="button" class="{cls}" {a} aria-pressed="false">{esc(label)}<span class="plus" aria-hidden="true">+</span></button>'

AREA_GROUPS = [("Central", ["Soho", "Fitzrovia", "Bloomsbury", "Holborn", "Clerkenwell"]), ("East", ["Shoreditch", "Broadway Market"]),
               ("North", ["Hampstead"]), ("South", ["Borough"])]

def explorer(places, heading, level="h2", intro=""):
    """Filter chips. A chip is rendered only if it narrows the list and returns a result set no other chip already returns.
    Mobile: Filters pill (native <details> sheet) + 5 quick chips. Desktop: the same sheet content is shown inline.
    No JS: filters are hidden and the collections are plain links."""
    all_s = frozenset(p["slug"] for p in places)
    seen = {all_s}
    def usable(match):
        r = frozenset(p["slug"] for p in places if match(p))
        if not r or r in seen: return False
        seen.add(r); return True
    need = [t for t in ["laptop-friendly", "gluten-free", "gluten-free-some", "dog-friendly", "step-free", "outdoor", "events"] if usable(lambda p, t=t: t in p["tags"])]
    vibe = [t for t in ["quiet", "lively", "brunch", "bakery", "date-spot", "groups", "market", "specialty"] if usable(lambda p, t=t: t in p["tags"])]
    present = {p["area"] for p in places}
    glist = [(g, [a for a in areas if a in present and usable(lambda p, a=a: p["area"] == a)]) for g, areas in AREA_GROUPS]
    known = {a for _, al in AREA_GROUPS for a in al}
    glist.append(("Other", [a for a in sorted(present - known) if usable(lambda p, a=a: p["area"] == a)]))
    where = "".join(f'<div class="chipgroup" role="group" aria-label="{g}"><span class="cg-l">{g}</span>{"".join(chip(a, area=a) for a in al)}</div>' for g, al in glist if al)
    prices = sorted({p["F"]["price_level"] for p in places}, key=len)
    price = "".join(chip(pr, price=pr) for pr in prices) if len(prices) > 1 else ""
    sec = lambda title, inner: f'<section class="fp-sec"><h3 class="fp-t">{title}</h3><div class="fp-c">{inner}</div></section>'
    secs = ""
    if need: secs += sec("What do you need?", "".join(chip(TAGLABEL[t], tag=t) for t in need))
    if vibe: secs += sec("Which vibe?", "".join(chip(TAGLABEL[t], tag=t) for t in vibe))
    if where: secs += sec("Where?", where)
    if price: secs += sec("Price", price)
    avail = set(need) | set(vibe)
    quick = [(l, t) for l, t in (("Laptop", "laptop-friendly"), ("Quiet", "quiet"), ("Step-free", "step-free"), ("Dogs", "dog-friendly")) if t in avail]
    qchips = "".join(chip(l, cls="chip qchip", tag=t) for l, t in quick) + f'<button type="button" class="chip qchip" data-open="1" aria-pressed="false">Open now<span class="plus" aria-hidden="true">+</span></button>'
    colls = "".join(f'<a class="chip" href="/london/coffee/{k}/">{esc(COLL[k][0])}</a>' for k in SCEN)
    n = len(places)
    return f'''<section class="explorer" id="explore" data-view="list" aria-labelledby="ex-h">
<div class="wrap">
 <div class="ex-head"><{level} id="ex-h">{heading}</{level}>
  <div class="seg only-js" role="group" aria-label="View"><button type="button" data-view="list" aria-pressed="true">List</button><button type="button" data-view="map" aria-pressed="false">Map</button></div></div>
 {f'<p class="muted">{intro}</p>' if intro else ''}
 <nav class="nojs-colls only-nojs" aria-label="Collections"><b>Browse by need:</b> {colls}</nav>
 <div class="filters only-js">
  <div class="qrow">
   <details class="fdet" id="fdet"><summary class="chip fpill">{uic("sliders", "ic")}<span>Filters</span><span class="nb" id="fnb" hidden>0</span></summary>
    <div class="fpanel" role="group" aria-label="Filters">
     <div class="fp-h"><b>Filters</b><button type="button" class="fp-x" aria-label="Close filters">×</button></div>
     <div class="fp-body">{secs}</div>
     <div class="fp-f"><button type="button" class="btn btn-gray" data-clear>Clear all</button><button type="button" class="btn btn-red" id="showbtn">Show {n} places</button></div>
    </div></details>
   <div class="chips qchips">{qchips}</div>
  </div>
 </div>
 <div class="activebar only-js" id="activebar" hidden><button type="button" class="btn btn-gray" data-clear>Clear all (<span id="nact">0</span>)</button><span class="al" id="actlist"></span></div>
 <p class="count" id="count" aria-live="polite">{n} places in London</p>
 <div class="ex-body">
  <div class="map-pane" id="map"><div class="mapbox">{map_svg(places)}</div>
   <div class="legend"><span><i class="lg-own"></i>Lime ring: confirmed by the venue</span><span><i style="background:#113082"></i>Not yet confirmed</span><span><i style="background:#c72a14"></i>Selected</span><span><i style="background:#6577a9;width:5px;height:5px"></i>True spot, when a pin is nudged apart</span></div>
   <p class="map-note">Schematic map for the prototype. Pins in crowded areas are nudged apart so each one can be tapped; the place page shows the exact address. Pins are plain links and work without JavaScript.</p></div>
  <div class="list-pane"><ul class="grid" id="list">{"".join(card(p) for p in places)}</ul>
   <div id="empty" hidden class="empty"><h3>Nothing matches all of that yet</h3><p>Remove one filter to see places again:</p><div class="chips-wrap" id="emptychips"></div><button class="btn btn-gray" type="button" data-clear>Clear all filters</button></div></div>
 </div></div></section>'''

SCEN = {
 "for-work": ("laptop-friendly", "Laptop-friendly coffee shops in London", "Coffee shops in London that report Wi-Fi, power sockets and a laptop policy of “welcome”. Places that allow laptops only with limits are not listed here.", "Venues with limited laptop use are excluded; check each place page for time limits."),
 "gluten-free": ("gluten-free", "Coffee shops in London with gluten-free options", "Coffee shops that list gluten-free food. Always check the allergen policy with staff: “options” is not the same as a dedicated gluten-free kitchen.", "Gluten-free options are not a guarantee of cross-contamination control."),
 "dog-friendly": ("dog-friendly", "Dog-friendly coffee shops in London", "Coffee shops that allow dogs inside or in their outdoor area.", "Check the venue for indoor vs outdoor rules."),
 "for-events": ("events", "Coffee shops in London you can hire for events", "Coffee shops that list private hire, with capacity where the owner has provided it.", "Capacity and minimum spend are confirmed only for owner-confirmed passports."),
 "step-free": ("step-free", "Step-free coffee shops in London", "Coffee shops that report a step-free entrance. Toilet and table access are listed on each place page.", "Entrance access only; check the place page for toilets and tables."),
 "quiet": ("quiet", "Quiet coffee shops in London", "Coffee shops that report a quiet noise level, handy for a catch-up or some reading.", "Noise level is a typical-day report, not a measurement; lunchtime is usually louder."),
 "bakeries": ("bakery", "Coffee shops in London with a bakery counter", "Cafés that list a bakery or pastry counter in their passport, for a pastry run with your coffee.", "Check the place page to see what is baked on site."),
}
# Inclusion rule printed on each collection page. Each is exactly what tags_for() applies.
RULES = {"for-work": "Wi-Fi: yes, power sockets: a few or many, and laptop policy: welcome. All three must be on the passport.",
         "gluten-free": "Gluten-free options reported as yes. Places that report only some options are listed separately below and are not counted.",
         "dog-friendly": "Dogs allowed reported as yes.",
         "for-events": "Private hire reported as yes.",
         "step-free": "Step-free entrance reported as yes. Partly step-free entrances are not counted.",
         "quiet": "Noise level reported as quiet.",
         "bakeries": "The passport lists a bakery or pastry counter."}
# short name, one editorial line, glyph for "Right for me now"
COLL = {"for-work": ("Laptop-friendly", "Wi-Fi, sockets and room to work.", "laptop"), "gluten-free": ("Gluten-free", "Food you can eat, with the rule spelled out.", "bakery"),
        "dog-friendly": ("Dog-friendly", "Bring the dog; check indoor and outdoor rules.", "dog"), "for-events": ("For events", "Private hire and capacity, where confirmed.", "stack"),
        "step-free": ("Step-free", "Level entrances, checked by the venue.", "explore"), "quiet": ("Quiet", "A calm table for a catch-up.", "quiet"),
        "bakeries": ("Bakery counter", "Pastry run, plus a decent flat white.", "bakery")}
def scenario_places(tag):
    return [p for p in PLACES if tag in p["tags"]]
def collection_lastmod(tag):
    return max(p["passport"]["modified"] for p in scenario_places(tag))

def coll_card(k, i):
    tag = SCEN[k][0]; ps = scenario_places(tag); n = len(ps)
    avs = "".join(f'<span class="av">{esc(monogram(p))}</span>' for p in ps[:3])
    return (f'<a class="cc cc{i % 6}" href="/london/coffee/{k}/"><span class="cc-n">{n}<small>{"place" if n == 1 else "places"}</small></span>'
            f'<b>{esc(COLL[k][0])}</b><span class="cc-l">{esc(COLL[k][1])}</span>'
            f'<span class="cc-f"><span class="avs" aria-hidden="true">{avs}</span><span>Updated {time_tag(collection_lastmod(tag))}</span></span></a>')

# ---------------------------------------------------------------- page shell
NAV = [("/", "Explore"), ("/london/coffee/", "Coffee shops"), ("/london/coffee/for-work/", "Collections"), ("/saved/", "Saved"), ("/about/data/", "How we verify")]
TABS = [("/", "explore", "Explore"), ("/london/coffee/", "cup", "Cafés"), ("/london/coffee/for-work/", "stack", "Collections"), ("/saved/", "heart", "Saved")]
MENU = NAV + [("/owner/confirm-demo/", "Add your venue")]

def shell(title, desc, path, body, jsonld=None, md=None, noindex=False, current=None, actbar="", minimal=False, tabs=True, bodycls=""):
    canon = ORIGIN + path
    cur = lambda h: " aria-current=page" if h == current else ""
    nav = "".join(f'<a href="{h}"{cur(h)}>{l}</a>' for h, l in NAV)
    badge_n = '<i class="sn" data-saved-count hidden>0</i>'
    tabh = "".join(f'<a href="{h}"{cur(h)}>{uic(i)}<span>{l}{badge_n if i == "heart" else ""}</span></a>' for h, i, l in TABS)
    menu = "".join(f'<a href="{h}"{cur(h)}>{l}</a>' for h, l in MENU)
    ld = f'<script type="application/ld+json">{json.dumps(jsonld, ensure_ascii=False)}</script>' if jsonld else ""
    alt = f'<link rel="alternate" type="text/markdown" href="{md}">' if md else ""
    if minimal:
        hdr = '<header class="hdr"><div class="wrap"><a class="logo" href="/">iMPACS</a><span class="sp"></span><span class="pill">Venue demo</span></div></header>'
        tabbar = ""
    else:
        hdr = (f'<header class="hdr"><div class="wrap"><a class="logo" href="/">iMPACS<small>London places, verified</small></a>'
               f'<nav class="nav" aria-label="Main">{nav}</nav><span class="sp"></span>'
               f'<a class="hdr-verify" href="/about/data/"{cur("/about/data/")}>How we verify</a>'
               f'<a class="btn btn-red hdr-add" href="/owner/confirm-demo/">Add your venue</a>'
               f'<details class="menu"><summary aria-label="Menu">{uic("menu")}<span>Menu</span></summary><nav class="menu-p" aria-label="Menu">{menu}</nav></details></div></header>')
        tabbar = f'<nav class="tabbar" aria-label="Mobile">{tabh}</nav>' if tabs else ""
    bc = ("no-tabs " if not (tabs and not minimal) else "") + bodycls
    return f'''<!doctype html>
<html lang="en" class="no-js"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{esc(title)}</title><meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{canon}">{alt}
{'<meta name="robots" content="noindex">' if noindex else ''}
<meta property="og:type" content="website"><meta property="og:title" content="{esc(title)}"><meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{canon}"><meta property="og:image" content="{ORIGIN}/assets/og.svg"><meta name="theme-color" content="#113082">
<script>document.documentElement.className="js"</script>
<link rel="stylesheet" href="/assets/style.css">{ld}</head>
<body class="{bc.strip()}"><a class="sr" href="#main">Skip to content</a>
<div class="demo"><span class="d-s"><b>Prototype</b> with illustrative data. <a href="/about/data/#demo">Details</a></span><span class="d-l"><b>Prototype.</b> Venue names are real; all facts, hours, prices and verification statuses are <b>illustrative demo data</b>, not statements by these venues. <a href="/about/data/#demo">Details</a></span></div>
{hdr}
<main id="main">{body}</main>
{actbar}
<footer class="ftr"><div class="wrap"><div class="row">
<div><div class="logo">iMPACS</div><p>A guide to London places built on facts the places themselves confirm. Free for venues and for readers.</p><a class="btn btn-lime" href="/owner/confirm-demo/">Add your venue</a></div>
<div><b>Explore</b><ul><li><a href="/london/coffee/">All coffee shops</a></li><li><a href="/london/coffee/for-work/">Laptop-friendly</a></li><li><a href="/london/coffee/gluten-free/">Gluten-free</a></li><li><a href="/london/coffee/dog-friendly/">Dog-friendly</a></li><li><a href="/saved/">Saved places</a></li></ul></div>
<div><b>Trust &amp; data</b><ul><li><a href="/about/data/">How we verify</a></li><li><a href="/api/v1/places.json">Open data (JSON)</a></li><li><a href="/llms.txt">llms.txt</a></li><li><a href="/sitemap.xml">Sitemap</a></li></ul></div></div>
<small>© 2026 iMPACS prototype · Official address placeholder · Built from one passport database.</small></div></footer>
{tabbar}
<script src="/assets/app.js" defer></script></body></html>'''

def write(path, content):
    f = SITE / path.lstrip("/")
    if path.endswith("/"): f = f / "index.html"
    f.parent.mkdir(parents=True, exist_ok=True)
    f.write_text(content, encoding="utf-8")


# ---------------------------------------------------------------- JSON-LD
# Rule: no passport fact -> no property. Every value below comes from a fact (or is structural: @type, country, language).
DIET = {"vegan": "https://schema.org/VeganDiet", "vegetarian": "https://schema.org/VegetarianDiet", "gluten-free": "https://schema.org/GlutenFreeDiet"}
SD = {"mon": "Monday", "tue": "Tuesday", "wed": "Wednesday", "thu": "Thursday", "fri": "Friday", "sat": "Saturday", "sun": "Sunday"}
DASHES = "–—−-"
def parse_ranges(v):
    """'08:00–12:00, 13:00-17:00' -> [('08:00','12:00'),('13:00','17:00')]. 'closed'/unparseable -> []. 24h -> 00:00-23:59."""
    if not isinstance(v, str): return []
    t = v.strip().lower()
    if t in ("24h", "24 h", "24 hours", "open 24 hours", "24/7"): return [("00:00", "23:59")]
    out = []
    for part in re.split(r"\s*(?:,|;|/|&|\band\b)\s*", t):
        m = re.fullmatch(r"(\d{1,2})[:.](\d{2})\s*[" + DASHES + r"]\s*(\d{1,2})[:.](\d{2})", part.strip())
        if not m: continue
        h1, m1, h2, m2 = (int(x) for x in m.groups())
        if h2 == 24 and m2 == 0: h2, m2 = 23, 59       # overnight/24h end -> schema.org 23:59
        if h1 > 23 or h2 > 23 or m1 > 59 or m2 > 59: continue
        out.append((f"{h1:02d}:{m1:02d}", f"{h2:02d}:{m2:02d}"))   # closes < opens means it closes after midnight
    return out

def ld_hours(F):
    groups = {}
    for d in DAYS:
        for rg in parse_ranges(F.get(f"hours_{d}")):
            groups.setdefault(rg, []).append(SD[d])
    return [{"@type": "OpeningHoursSpecification", "dayOfWeek": days, "opens": o, "closes": c} for (o, c), days in groups.items()]

def tri(v, note=None):
    """yes -> True, no -> False, partial -> 'Partly[: note]'. Unknown -> None (feature skipped, never collapsed to False)."""
    if v == "yes": return True
    if v == "no": return False
    if v == "partial": return "Partly" + (f": {note}" if note else "")
    return None

def ld_payment(F):
    methods = [m for m in (F.get("payment_methods") or []) if isinstance(m, str)]
    if F.get("cash_accepted") == "yes": methods.append("Cash")
    if F.get("contactless") == "yes": methods.append("Contactless")
    return list(dict.fromkeys(methods))

def ld_amenities(F):
    sockets = {"none": False, "many": True, "few": "Partly: a few sockets"}.get(F.get("sockets"))
    lp = {"welcome": "Laptops welcome", "limited": "Laptops allowed, with limits", "no": "No laptops"}.get(F.get("laptop_policy"))
    items = [("Wi-Fi", tri(F.get("wifi"))), ("Power sockets", sockets), ("Laptop policy", lp),
             ("Step-free entrance", tri(F.get("step_free"), F.get("entrance_description"))), ("Dogs allowed", tri(F.get("dogs_allowed"))),
             ("Outdoor seating", tri(F.get("outdoor_seating"))), ("Gluten-free options", tri(F.get("gluten_free_options"))),
             ("Private hire", tri(F.get("private_hire")))]
    return [{"@type": "LocationFeatureSpecification", "name": n, "value": v} for n, v in items if v is not None]

def ld_description(p):
    return " ".join(x for x in (p["F"].get("short_description"), p["good_for"], DEMO_MARK) if x)

def place_jsonld(p, F=None):
    F = F if F is not None else p["F"]; url = ORIGIN + url_of(p)
    place = {"@type": "CafeOrCoffeeShop", "@id": url + "#place", "name": F["name"], "description": ld_description(p), "url": url,
             "address": {"@type": "PostalAddress", "streetAddress": F["address"], "addressLocality": "London", "addressRegion": F["borough"], "postalCode": F["postcode"], "addressCountry": "GB"},
             "geo": {"@type": "GeoCoordinates", "latitude": F["lat"], "longitude": F["lng"]},
             "hasMap": f"https://www.google.com/maps/search/?api=1&query={F['lat']},{F['lng']}"}
    if F.get("price_level"): place["priceRange"] = F["price_level"]
    hrs = ld_hours(F)
    if hrs: place["openingHoursSpecification"] = hrs
    pay = ld_payment(F)
    if pay:
        place["paymentAccepted"] = ", ".join(pay)
        if F.get("currency"): place["currenciesAccepted"] = F["currency"]
    if F.get("phone"): place["telephone"] = F["phone"]
    same = [F[k] for k in ("website", "instagram", "google_business_url") if F.get(k)]
    if same: place["sameAs"] = same
    am = ld_amenities(F)
    if am: place["amenityFeature"] = am
    if F.get("menu_items") and F.get("currency"):
        items = []
        for m in F["menu_items"]:
            it = {"@type": "MenuItem", "name": m["name"], "offers": {"@type": "Offer", "price": f"{m['price']:.2f}", "priceCurrency": F["currency"]}}
            diets = [DIET[t] for t in m["tags"] if t in DIET]
            if diets: it["suitableForDiet"] = diets
            items.append(it)
        place["hasMenu"] = {"@type": "Menu", "description": "Illustrative demo menu", "hasMenuSection": [{"@type": "MenuSection", "name": "Menu", "hasMenuItem": items}]}
    graph = [{"@type": "WebPage", "@id": url, "url": url, "name": f"{p['name']} — facts, hours, menu", "dateModified": p["passport"]["modified"], "inLanguage": "en-GB",
              "isPartOf": {"@id": ORIGIN + "/#website"}, "about": {"@id": url + "#place"}},
             place,
             {"@type": "BreadcrumbList", "itemListElement": [
                 {"@type": "ListItem", "position": 1, "name": "London", "item": ORIGIN + "/"},
                 {"@type": "ListItem", "position": 2, "name": "Coffee shops", "item": ORIGIN + "/london/coffee/"},
                 {"@type": "ListItem", "position": 3, "name": p["name"], "item": url}]}]
    # NOTE: no aggregateRating / Review (none collected, third-party ratings never copied) and no image (no real photos yet).
    return {"@context": "https://schema.org", "@graph": graph}

# ---------------------------------------------------------------- markdown twin
def yv(v):
    return "null" if v is None else json.dumps(v, ensure_ascii=False) if isinstance(v, str) else json.dumps(v)

def fact_line(k, P, F):
    f = P[k]
    meta = f"{f['layer']}, {f['date']}" + (f", source: {f['source']}" if f.get("source") else "")
    val = f"{lat_lng_val(k, F)}" if k in ("lat", "lng") else disp_fact(k, P)
    note = f" ({f['note']})" if f.get("note") else ""
    return f"- {md_label(k)} (`{k}`): {val}{note} _[{meta}]_"
lat_lng_val = lambda k, F: F[k]
def md_label(k): return REG[k]["label"]

def place_md(p):
    F, pp, P = p["F"], p["passport"], p["passport"]["facts"]
    url = ORIGIN + url_of(p)
    fm = ["---", f"title: {yv(p['name'])}", "type: CafeOrCoffeeShop", f"canonical: {yv(url)}", f"json: {yv(ORIGIN + '/api/v1/places/' + p['slug'] + '.json')}",
          "alternate:", "  - type: text/html", f"    href: {yv(url)}", "  - type: application/json", f"    href: {yv(ORIGIN + '/api/v1/places/' + p['slug'] + '.json')}",
          "city: London", f"area: {yv(p['area'])}", f"borough: {yv(p['borough'])}", f"updated: {pp['modified']}", f"status: {pp['status']}",
          f"owner_verified: {p['owner'] or 'null'}", f"last_visit: {p['visit'] or 'null'}",
          f"passport_completeness: {pp['completeness_pct']}", f"passport_fields_filled: {pp['filled_fields']}", f"passport_fields_total: {pp['total_fields']}",
          "demo_data: true", "---"]
    L = fm + [f"# {p['name']}", "", p["summary"], ""] + ([p["good_for"], ""] if p["good_for"] else []) + [f"> {DEMO_MARK}", "",
         f"Facts: {'confirmed by owner ' + p['owner'] if p['owner'] else 'NOT confirmed by owner'}. {pp['filled_fields']} of {pp['total_fields']} content fields filled."]
    for g in GROUPS:
        ks = [k for k in REG if REG[k]["group"] == g and k in P]
        if not ks: continue
        L += ["", f"## {GROUP_LABEL[g]}"]
        for k in ks:
            if k == "menu_items":
                f = P[k]; src = f"{f['layer']}, {f['date']}" + (f", source: {f['source']}" if f.get("source") else "")
                L += [f"- {md_label(k)} (`{k}`): Illustrative demo menu _[{src}]_", "", "| Item | Price | Size | Allergens | Tags |", "| --- | --- | --- | --- | --- |"]
                L += [f"| {m['name']} | £{m['price']:.2f} | {m['size']} | {m['allergens'] or '-'} | {', '.join(m['tags']) or '-'} |" for m in F["menu_items"]] + [""]
            else:
                L.append(fact_line(k, P, F))
    L += ["", "## Source layers", "- owner = confirmed by the venue; visit = our editorial visit; external = unconfirmed public source (with source note).",
          f"Full page: {url}"]
    return "\n".join(L) + "\n"


# ---------------------------------------------------------------- place page
def faq_for(p):
    F, P = p["F"], p["passport"]["facts"]
    def srcnote(f):
        return ("confirmed by the venue " + time_tag(f["date"]) if f["layer"] == "owner" else
                "seen on our visit " + time_tag(f["date"]) if f["layer"] == "visit" else "from a public listing, not yet confirmed by the venue")
    def ans(key, yes, no, part=None):
        f = P.get(key); v = F.get(key)
        if v is None: return "We do not have this confirmed yet."
        base = yes if v == "yes" else (part or no) if v == "partial" else no
        return f"{esc(base.rstrip('.'))} ({srcnote(f)})."
    lp = F["laptop_policy"]; lf = P["laptop_policy"]
    lap = {"welcome": "Yes, laptops are welcome", "limited": "Yes, with limits" + (f" ({F['laptop_time_limit']})" if "laptop_time_limit" in F else "") + (f"; laptop-free hours: {F['laptop_free_hours']}" if "laptop_free_hours" in F else ""), "no": "No, laptops are not welcome"}[lp]
    return [(f"Can I work on a laptop at {p['name']}?", f"{esc(lap)} ({srcnote(lf)})."),
            (f"Does {p['name']} have gluten-free options?", ans("gluten_free_options", "Yes", "No", "Some gluten-free options")),
            (f"Are dogs allowed at {p['name']}?", ans("dogs_allowed", "Yes", "No")),
            (f"Is {p['name']} step-free?", ans("step_free", "Yes, the entrance is step-free", "No", "Partly step-free")),
            (f"Can I hire {p['name']} for an event?", ans("private_hire", "Yes, private hire is available", "No private hire listed"))]

def meter(pp):
    rows = "".join(f'<li><span class="m-l">{g["name"]}</span><div class="bar"><i style="width:{round(100 * g["filled"] / g["total"])}%"></i></div><span class="m-n">{g["filled"]} of {g["total"]}</span></li>' for g in pp["groups"])
    return f'<ul class="meter">{rows}</ul>'



TICK = '<svg class="gi" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3.5 8.4l2.9 2.9 6.1-6.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
HALF = '<svg class="gi" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 2a6 6 0 0 0 0 12z" fill="currentColor"/></svg>'

# (label, fact key, label when partial)
GOOD = [("Laptop work", "laptop_policy", "Laptop work with limits"), ("Gluten-free", "gluten_free_options", "Some gluten-free"),
        ("Vegan options", "vegan_options", "Some vegan options"), ("Oat milk", "oat_milk", "Some oat milk"), ("Dogs", "dogs_allowed", "Dogs, in some areas"),
        ("Step-free", "step_free", "Partly step-free"), ("Accessible toilet", "accessible_wc", "Partly accessible toilet"), ("High chairs", "high_chairs", "Some high chairs"),
        ("Events", "private_hire", "Events, with limits"), ("Outdoor seats", "outdoor_seating", "Some outdoor seats")]

def good_states(F):
    """[(label, state, text)] with state yes | part | no | unk. Unknown is never 'no'."""
    out = []
    for label, key, ptxt in GOOD:
        v = F.get(key)
        if key == "laptop_policy":
            s = "unk" if v is None else "yes" if v == "welcome" and F.get("wifi") == "yes" else "part" if v in ("welcome", "limited") else "no"
        else:
            s = "unk" if v is None else "yes" if v == "yes" else "part" if v == "partial" else "no"
        out.append((label, s, ptxt if s == "part" else label))
    return out

def good_strip(F, limit=6):
    gs = [(s, t) for _, s, t in good_states(F) if s in ("yes", "part")][:limit]
    return "".join(f'<li class="t {"yes" if s == "yes" else "part"}">{TICK if s == "yes" else HALF}{esc(t)}</li>' for s, t in gs)

def good_full(F, name):
    gs = good_states(F)
    chips = "".join(f'<li class="t {"yes" if s == "yes" else "part"}">{TICK if s == "yes" else HALF}{esc(t)}</li>' for _, s, t in gs if s in ("yes", "part"))
    no = [l for l, s, _ in gs if s == "no"]; unk = [l for l, s, _ in gs if s == "unk"]
    h = f'<ul class="tags">{chips}</ul>' if chips else ""
    if no: h += f'<p class="notnow"><b>Not here:</b> {esc(", ".join(no))}</p>'
    if unk: h += f'<p class="notnow unkline"><span class="unk">Not confirmed yet</span> {esc(", ".join(unk))} <a class="ask" href="{ask_href(", ".join(unk), name)}">Ask the venue</a></p>'
    return h

def fact_block(rows, P, name):
    """<dl> of facts. When every fact in the block shares one source layer and date, say it once above the list."""
    have = [k for k, _, _ in rows if k in P]
    sigs = {(P[k]["layer"], P[k]["date"], P[k].get("source")) for k in have}
    uniform = len(have) > 1 and len(sigs) == 1
    note = f'<p class="grp-note">All of these: {src_html(P[have[0]])}</p>' if uniform else ""
    items = []
    for k, l, v in rows:
        if k in P:
            items.append(f'<div><dt>{l}</dt><dd>{v}{"" if uniform else src_html(P[k])}</dd></div>')
        else:
            items.append(f'<div><dt>{l}</dt><dd>{unknown_html(l, name)}</dd></div>')
    return note + f'<dl class="facts-dl">{"".join(items)}</dl>'

def group_note(ks, P):
    sigs = {(P[k]["layer"], P[k]["date"], P[k].get("source")) for k in ks}
    return P[ks[0]] if len(ks) > 1 and len(sigs) == 1 else None

def place_page(p):
    F, P, pp = p["F"], p["passport"]["facts"], p["passport"]
    status = pp["status"]
    count = f'{pp["filled_fields"]} of {pp["total_fields"]} content fields filled'
    if status == "owner":
        trust = f'{badge("owner")}<span>Confirmed {time_tag(p["owner"])}</span><span>{count}</span>'
    elif status == "visit":
        trust = f'{badge("visit")}<span>Visited {time_tag(p["visit"])}; not yet confirmed by the venue</span><span>{count}</span>'
    else:
        trust = f'{badge("external")}<span>Not yet confirmed by the venue</span><span>{count}</span>'
    name = p["name"]
    dd = lambda k: esc(disp_fact(k, P)) if k in P else ""
    r_over = [("address", "Address", f'{esc(p["address"])}, {esc(p["postcode"])}'), ("area", "Neighbourhood", esc(p["area"])), ("borough", "Borough", esc(p["borough"])),
              ("station", "Nearest station", f'{esc(p["station"])} · {p["walk"]} min walk'),
              ("avg_spend", "Typical spend", f'{esc(disp("avg_spend", F))} · {esc(F.get("price_level", ""))}'),
              ("private_hire", "Private hire", esc(disp("private_hire", F)) + (f' · {esc(disp("hire_capacity_standing", F))}' if "hire_capacity_standing" in F else ""))]
    r_work = [("wifi", "Wi-Fi", esc(disp("wifi", F))), ("sockets", "Power sockets", dd("sockets")), ("laptop_policy", "Laptops", esc(disp("laptop_policy", F))),
              ("quiet_level", "Noise level", dd("quiet_level"))]
    if "laptop_free_hours" in F: r_work.append(("laptop_free_hours", "Laptop-free hours", esc(F["laptop_free_hours"])))
    r_acc = [("step_free", "Step-free entrance", esc(disp("step_free", F))), ("accessible_wc", "Accessible toilet", esc(disp("accessible_wc", F))), ("dogs_allowed", "Dogs", esc(disp("dogs_allowed", F))),
             ("outdoor_seating", "Outdoor seating", esc(disp("outdoor_seating", F))), ("vegan_options", "Vegan options", esc(disp("vegan_options", F))),
             ("gluten_free_options", "Gluten-free options", esc(disp("gluten_free_options", F)))]
    legend = (f'<p class="legend-line">{badge("owner")}{badge("visit")}{badge("external")}<a href="/about/data/">How we verify</a></p>')
    hours_rows = "".join(f'<tr><th scope="row">{d}</th><td>{esc(v) if v else "—"}</td></tr>' for d, v in hours_for(F))
    hours_src = P["hours_mon"] if "hours_mon" in P else None
    hours = (f'<div class="tw"><table class="t hrs"><tbody>{hours_rows}</tbody></table></div>' + (f'<p class="grp-note">{src_html(hours_src)}</p>' if hours_src else ""))
    if F.get("menu_items"):
        menu_rows = "".join(f'<tr><td>{esc(m["name"])}</td><td>£{m["price"]:.2f}</td><td>{esc(m["size"])}</td><td>{esc(m["allergens"] or "—")}</td><td>{esc(", ".join(m["tags"]) or "—")}</td></tr>' for m in F["menu_items"])
        mf = P["menu_items"]
        menu = (f'<h2>Menu <span class="pill pill-demo">Illustrative demo menu</span></h2><p class="sec-note">{src_html(mf)} Items and prices are made up for the prototype.</p>'
                f'<div class="tw"><table class="t stack"><tr><th>Item</th><th>Price</th><th>Size</th><th>Allergens</th><th>Dietary</th></tr>{menu_rows}</table></div>'
                '<p class="sec-note">Allergen information must be confirmed with staff before ordering.</p>')
    else:
        menu = f'<h2>Menu</h2><p class="sec-note"><span class="unk">Not confirmed yet</span> When the venue publishes it, items and prices appear here with their source and date. <a class="ask" href="{ask_href("the menu", name)}">Ask the venue</a></p>'
    if p["visit"]:
        review = (f'<div class="review"><p><b>Our visit · {time_tag(p["visit"])} · Editorial team</b></p>'
                  '<p class="muted">[Placeholder text for the prototype.] The editorial block has a fixed shape: date of visit, author, what we ordered with a score per item, and one practical tip. Owners cannot edit or influence this block.</p>'
                  '<div class="tw"><table class="t"><tr><th>What we tried</th><th>Our score</th></tr><tr><td>—</td><td>—</td></tr></table></div></div>')
    else:
        review = '<div class="review"><p class="muted">No editorial visit yet. When we visit, this block shows the date, the author, what we ordered with a score per item, and one practical tip. Owners cannot edit it.</p></div>'
    faq = "".join(f"<dt>{esc(q)}</dt><dd>{a}</dd>" for q, a in faq_for(p))
    near = sorted((q for q in PLACES if q is not p), key=lambda q: (q["lat"] - p["lat"]) ** 2 + (q["lng"] - p["lng"]) ** 2)[:3]
    nearby = "".join(f'<a class="tile" href="{url_of(q)}"><b>{esc(q["name"])}</b>{esc(q["area"])} · {q["F"]["price_level"]}</a>' for q in near)
    full = ""
    for g in GROUPS:
        ks = [k for k in REG if REG[k]["group"] == g]
        have = [k for k in ks if k in P]
        if not have and g == "meta": continue
        uni = group_note(have, P)
        def row(k):
            x = P[k]
            cells = f'<td>{esc(REG[k]["label"])}</td><td>{esc(disp_fact(k, P) if k not in ("lat", "lng") else F[k])}{" <span class=note>(illustrative)</span>" if x.get("mock") else ""}</td>'
            if not uni: cells += f'<td>{src_html(x)}</td>'
            return f'<tr data-key="{k}">{cells}<td>{time_tag(x["date"])}</td></tr>'
        trs = "".join(row(k) for k in have)
        head = "<tr><th>Field</th><th>Value</th>" + ("" if uni else "<th>Source</th>") + "<th>Date</th></tr>"
        missing = len(ks) - len(have)
        inner = (f'<p class="grp-note">All {len(have)} facts here: {src_html(uni)}</p>' if uni else "")
        if trs: inner += f'<div class="tw"><table class="t stack">{head}{trs}</table></div>'
        if missing and g != "meta": inner += f'<p class="sec-note">{missing} fields in this group are not filled yet and show as <span class="unk">Not confirmed yet</span> to readers.</p>'
        full += f'<details class="pg" open><summary>{GROUP_LABEL[g]} <span class="muted">· {len(have)} of {len(ks)} filled</span></summary>{inner}</details>'
    gmaps = f"https://www.google.com/maps/search/?api=1&query={p['lat']},{p['lng']}"
    side = (f'<aside class="side"><div class="box"><h3>Today at a glance</h3><p class="muted">{esc(hours_summary(F)[0][0])}: {esc(hours_summary(F)[0][1])}</p>'
            f'<p><a class="btn btn-red" href="{gmaps}" rel="noopener">Get directions</a></p><p><button class="btn btn-line save" data-slug="{p["slug"]}" aria-pressed="false" hidden><span class="sl">Save</span></button></p></div>'
            f'<div class="box"><h3>Data passport</h3>{meter(pp)}<p class="sec-note">{pp["filled_fields"]} of {pp["total_fields"]} content fields filled. The registry lists {len(REG)} fields: {len(CONTENT_FIELDS)} content fields plus {len(REG) - len(CONTENT_FIELDS)} verification fields.</p>'
            f'<p class="twin">Machine-readable: <a class="btn btn-gray" href="{url_of(p)[:-1]}.md">Markdown</a> <a class="btn btn-gray" href="/api/v1/places/{p["slug"]}.json">JSON</a></p></div>'
            f'<div class="box"><h3>Something wrong?</h3><p class="sec-note">Venue staff can correct facts in the passport. Readers can report errors.</p><a class="btn btn-gray" href="mailto:data@impacs.example?subject=Correction:%20{esc(p["name"])}">Report an error</a></div></aside>')
    url = ORIGIN + url_of(p)
    actbar = (f'<div class="actbar"><a class="btn btn-red" href="{gmaps}" rel="noopener">{uic("pin", "ic")}Directions</a>'
              f'<button class="btn btn-line save" data-slug="{p["slug"]}" aria-pressed="false" hidden>{uic("heart", "heart")}<span class="sl">Save</span></button>'
              f'<button class="btn btn-line share only-js" type="button" data-title="{esc(p["name"])}" data-url="{esc(url)}">{uic("share", "ic")}<span>Share</span></button></div>')
    hrs_print = "".join(f"<li><b>{d}</b> {esc(v) if v else '—'}</li>" for d, v in hours_for(F))
    gf_print = esc(p["good_for"] or "")
    printcard = (f'<section class="print-card" aria-hidden="true"><p class="pc-name">{esc(name)}</p><p>{esc(p["address"])}, {esc(p["postcode"])}</p><p class="pc-h">Opening hours</p><ul>{hrs_print}</ul>'
                 f'<p class="pc-h">Good for</p><p>{gf_print or "Not confirmed yet."}</p><p class="pc-url">{esc(url)}</p><p class="pc-demo">{DEMO_MARK}</p></section>')
    strip = good_strip(F)
    body = f"""<div class="wrap"><nav class="crumbs" aria-label="Breadcrumb"><a href="/">London</a><span aria-hidden="true">›</span><a href="/london/coffee/">Coffee shops</a><span aria-hidden="true">›</span><span aria-current="page">{esc(name)}</span></nav>
<div class="pl"><article>
<div class="pl-head"><h1>{esc(name)} <span class="muted kind">café</span></h1>
<p class="summary">{esc(p["summary"])}</p><div class="trust">{trust}</div>
{f'<ul class="gstrip" aria-label="Good for">{strip}</ul>' if strip else ''}</div>
<div class="pl-hero">{art(p, hero=True)}</div>
<nav class="anchors" aria-label="On this page"><a href="#overview">Overview</a><a href="#work">Work</a><a href="#access">Access</a><a href="#menu">Menu</a><a href="#hours">Hours</a><a href="#verify">Verify</a></nav>
<section id="overview"><h2>Key facts</h2>{legend}{fact_block(r_over, P, name)}
<h2 class="h2s">Good for</h2>{f'<p class="good-for">{esc(p["good_for"])}</p>' if p["good_for"] else ''}{good_full(F, name)}</section>
<section id="work"><h2>Working here</h2>{fact_block(r_work, P, name)}</section>
<section id="access"><h2>Access, diet and outdoors</h2>{fact_block(r_acc, P, name)}</section>
<section id="menu">{menu}</section>
<section id="hours"><h2>Opening hours</h2>{hours}</section>
<section id="verify"><h2>Quick answers</h2><dl class="faq">{faq}</dl>
<h2>Editorial review</h2>{review}
<h2>On the map and nearby</h2><div class="mapbox mini">{map_svg([p] + near)}</div><div class="nearby">{nearby}</div>
<details class="passport"><summary><h2>Full data passport <span class="muted">· {pp["filled_fields"]} of {pp["total_fields"]} filled</span></h2></summary>
<p class="sec-note">Every fact stored for this place, with its source layer and date. Layers: confirmed by the venue, our visit, from elsewhere (unconfirmed). Owners can correct facts but cannot change editorial content. All values are illustrative demo data.</p>{full}</details>
<p class="sec-note foot-note">Data checked {time_tag(pp["modified"])} · <a href="/about/data/">How we verify</a></p></section></article>{side}</div></div>{printcard}"""
    return shell(f"{p['name']} — London coffee shop: hours, menu, laptops, access | iMPACS", ld_description(p), url_of(p), body,
                 jsonld=place_jsonld(p), md=url_of(p)[:-1] + ".md", current="/london/coffee/", actbar=actbar, tabs=False, bodycls="place-pg")


# ---------------------------------------------------------------- other pages
def listing_page(path, tag, h1, lead, note, key=None):
    ps = scenario_places(tag)
    items = {"@context": "https://schema.org", "@type": "ItemList", "name": h1, "description": f"{lead} {DEMO_MARK}", "itemListElement": [{"@type": "ListItem", "position": i, "url": ORIGIN + url_of(p), "name": p["name"]} for i, p in enumerate(ps, 1)]}
    conf = sum(1 for p in ps if p["passport"]["status"] == "owner")
    rule = f'<p class="rule"><b>Inclusion rule.</b> {esc(RULES[key])}</p>' if key else ""
    some = ""
    if tag == "gluten-free":
        sp = scenario_places("gluten-free-some")
        if sp: some = f'<p class="rule rule-part"><b>Some options, not counted above:</b> ' + ", ".join(f'<a href="{url_of(q)}">{esc(q["name"])}</a>' for q in sp) + ". These venues report only some gluten-free items.</p>"
    body = f'''<div class="wrap hero page-h"><nav class="crumbs" aria-label="Breadcrumb"><a href="/">London</a><span aria-hidden="true">›</span><a href="/london/coffee/">Coffee shops</a><span aria-hidden="true">›</span><span aria-current="page">{esc(COLL[key][0]) if key else esc(h1)}</span></nav>
<h1 class="h1m">{esc(h1)}</h1><p class="lead">{esc(lead)}</p>
{rule}{some}<p class="sec-note">{len(ps)} {"place" if len(ps) == 1 else "places"} · {conf} confirmed by the venue · {esc(note)}</p></div>
{explorer(ps, f"{len(ps)} places", intro="")}'''
    return shell(f"{h1} | iMPACS", lead, path, body, jsonld=items, current="/london/coffee/for-work/")

TICK_KEYS = ["step_free", "sockets", "laptop_policy", "dogs_allowed", "gluten_free_options", "private_hire", "wifi", "outdoor_seating"]
def recent_confirmed(n=8):
    items = []
    for p in PLACES:
        P = p["passport"]["facts"]
        for k in TICK_KEYS:
            f = P.get(k)
            if f and f["layer"] == "owner": items.append((f["date"], p["name"], p, k))
    items.sort(key=lambda x: (x[0], x[1]), reverse=True)
    seen, out = set(), []
    for d, _, p, k in items:
        if p["slug"] in seen: continue
        seen.add(p["slug"]); out.append((d, p, k))
    return out[:n]

DICE = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="8.5" cy="8.5" r="1.4" fill="currentColor"/><circle cx="15.5" cy="8.5" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="8.5" cy="15.5" r="1.4" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.4" fill="currentColor"/></svg>'

def home():
    conf = sum(1 for p in PLACES if p["passport"]["status"] == "owner")
    last_conf = max(p["owner"] for p in PLACES if p["owner"])
    potd = PLACES[int(hashlib.md5(TODAY.encode()).hexdigest(), 16) % len(PLACES)]
    now = [("for-work", "Work for two hours"), ("quiet", "Quiet catch-up"), ("bakeries", "Pastry run"), ("dog-friendly", "With a dog")]
    tiles = "".join(f'<a class="now now{i}" href="/london/coffee/{k}/">{uic(COLL[k][2], "nw-i")}<b>{t}</b><span>{len(scenario_places(SCEN[k][0]))} places</span></a>' for i, (k, t) in enumerate(now))
    rc = recent_confirmed()
    ticks = "".join(f'<li><a href="{url_of(p)}"><b>{esc(p["name"].split(",")[0])}</b> {esc(REG[k]["label"].lower())}: {esc(disp(k, p["F"]).lower())} <span class="tk-d">confirmed {time_tag(d)}</span></a></li>' for d, p, k in rc)
    body = f'''<div class="wrap hero"><div class="hero-grid"><div class="hero-copy">
<h1>Coffee in London, <span class="red">checked by the people who pour it</span></h1>
<p class="lead">Seats, sockets and quiet corners, confirmed by the venues themselves. Latest confirmation {time_tag(last_conf)}.</p>
<div class="shortcuts"><a class="btn btn-red btn-lg" href="#explore">Find a place</a><a class="btn btn-line btn-lg" id="random" href="{url_of(potd)}" data-potd="{esc(potd["name"])}"><span class="dice" aria-hidden="true">{DICE}</span>Surprise me</a></div>
<p class="caption">{len(PLACES)} places · {conf} confirmed by the venue · {len(CONTENT_FIELDS)} content fields per passport · <a href="/about/data/">How we verify</a></p></div>
<div class="hero-map"><div class="mapbox">{map_svg(PLACES)}</div><p class="hm-cap"><span><i class="lg-own"></i>Lime ring: confirmed by the venue</span><a href="/london/coffee/#map">Open the full map</a></p></div></div></div>
<section class="sec now-sec" aria-labelledby="now-h"><div class="wrap"><h2 id="now-h">Right for me now</h2><div class="nows">{tiles}</div></div></section>
<section class="ticker" aria-labelledby="tk-h"><div class="wrap"><h2 id="tk-h" class="tk-h">Recently confirmed by venues</h2><div class="tk-view"><ul class="tk-track">{ticks}</ul></div></div></section>
{explorer(PLACES, "Places on the map")}
<section class="sec"><div class="wrap"><h2>Collections</h2><div class="cols ccs">
{"".join(coll_card(k, i) for i, k in enumerate(SCEN))}
</div></div></section>
<section class="sec"><div class="wrap"><h2>Three kinds of source</h2><div class="layers">
<div class="layer"><h3>{badge("owner")}</h3><p>Address, hours, menu, access, events. Owners confirm in the passport and sign with a finger on their phone. Every fact keeps a date.</p></div>
<div class="layer"><h3>{badge("visit")}</h3><p>Scores, impressions and photos from our own visits. Owners cannot change or influence this layer.</p></div>
<div class="layer"><h3>{badge("external")}</h3><p>Facts from public listings, clearly marked until the owner confirms them. We do not copy third-party reviews or ratings.</p></div></div></div></section>'''
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "WebSite", "@id": ORIGIN + "/#website", "name": "iMPACS", "url": ORIGIN + "/", "inLanguage": "en-GB",
         "description": "A guide to London coffee shops built on owner-confirmed facts. " + DEMO_MARK, "publisher": {"@id": ORIGIN + "/#org"}},
        {"@type": "Organization", "@id": ORIGIN + "/#org", "name": "iMPACS", "url": ORIGIN + "/"}]}
    return shell("iMPACS — verified coffee shops in London", "Find London coffee shops by what you need: laptops, sockets, gluten-free food, dogs, access and events. Facts confirmed by the venues, with source and date.", "/", body, jsonld=ld, current="/")

def trust_page():
    body = f'''<div class="wrap hero page-h"><h1 class="h1m">How we verify <span class="red">facts</span></h1>
<p class="lead">One passport per place. Every fact keeps who said it and when.</p>
<p class="legend-line">{badge("owner")}{badge("visit")}{badge("external")}<span class="unk">Not confirmed yet</span></p></div>
<section class="sec"><div class="wrap"><div class="layers">
<div class="layer"><h3>1. {badge("owner")}</h3><p>The venue fills a passport of up to {len(CONTENT_FIELDS)} content facts (plus {len(REG) - len(CONTENT_FIELDS)} verification fields, {len(REG)} in the registry) in a separate tool, reviews what AI assistants and other sites say about it, corrects mistakes and signs. Only then do facts show the lime tick with a date.</p></div>
<div class="layer"><h3>2. {badge("visit")}</h3><p>Scores and impressions come from our own visits, with date and author. Venues cannot edit or pay to change this layer.</p></div>
<div class="layer"><h3>3. {badge("external")}</h3><p>Public listings fill gaps but stay marked as unconfirmed. We do not copy third-party reviews or star ratings into our pages or markup.</p></div></div>
<h2 class="h2s">Rules</h2><ul class="rules"><li>Venues do not pay for the passport or for visibility. Exchange of data is free.</li><li>The owner cannot influence editorial scores.</li><li>Each page exposes the same facts to people, search engines and AI agents: HTML, JSON-LD, markdown and an open JSON API.</li><li>Missing facts are shown as <span class="unk">Not confirmed yet</span>, never guessed and never shown as “No”. “Some” and “Partly” are shown as such, not rounded up or down.</li></ul>
<h2 class="h2s" id="demo">About this demo</h2><p>Venue names and addresses are real; every fact, hour, price, menu and verification status is <b>illustrative demo data</b> and is not confirmed by the venues. Each page carries this note in its text, its JSON-LD and its markdown twin.</p>
<h2 class="h2s">For machines</h2><ul class="rules"><li><a href="/llms.txt">/llms.txt</a> · <a href="/sitemap.xml">/sitemap.xml</a> · <a href="/api/v1/places.json">/api/v1/places.json</a> · <a href="/api/v1/schema/passport-fields.json">passport field registry</a></li><li>Every place page has a markdown twin at the same address with <code>.md</code>.</li></ul></div></section>'''
    return shell("How we verify facts | iMPACS", "Three kinds of source: confirmed by the venue, our visit, and from elsewhere, each fact with source and date.", "/about/data/", body, current="/about/data/")

def owner_demo():
    p = BY_SLUG["monmouth-coffee-borough"]
    keys = ["address", "hours_mon", "hours_sat", "hours_sun", "avg_spend", "wifi", "sockets", "laptop_policy", "gluten_free_options", "dogs_allowed", "step_free", "private_hire"]
    facts = "".join(f'<label class="fact-row"><input type="checkbox" data-key="{k}" checked><span><b>{esc(REG[k]["label"])}</b><br>{esc(disp(k, p["F"]))}</span></label>' for k in keys)
    claims = [("sockets", "An AI assistant says: “No power sockets for laptops.”", "Yes, we have sockets", "No, that is right"),
              ("gf", "Another source says: “No gluten-free desserts.”", "Yes, we have gluten-free desserts", "No, that is right")]
    cl = "".join(f'<div class="claim" data-claim="{k}"><p class="ai">{esc(t)}</p><div class="tog"><button type="button" class="btn btn-line big" data-ans="disputed" aria-pressed="false">{esc(a)}</button><button type="button" class="btn btn-gray big" data-ans="correct" aria-pressed="false">{esc(b)}</button></div></div>' for k, t, a, b in claims)
    body = f'''<nav class="steps3" aria-label="Steps"><ol><li><a href="#s-check" data-step="s-check"><b>1</b><span>Check</span></a></li><li><a href="#s-confirm" data-step="s-confirm"><b>2</b><span>Confirm</span></a></li><li><a href="#s-sign" data-step="s-sign"><b>3</b><span>Sign</span></a></li></ol></nav>
<div class="wrap hero owner-pg"><p class="pill">Demo of the venue-side flow, in a separate service</p>
<h1 class="h1m">Confirm your <span class="red">passport</span></h1>
<p class="lead">{esc(p["name"])} · demo passport. Opened from a one-time link on a phone. This page is a front-end demo only: nothing is sent anywhere.</p>
<p class="demo-note"><b>Demo, not a legal signature.</b> The record below is generated in your browser for illustration.</p>
<p class="only-nojs notice">This demo needs JavaScript to answer and sign. The questions are listed so you can see the flow.</p>
<section class="step" id="s-check"><h2 class="h3s">1. Check what others say about you</h2>{cl}</section>
<section class="step" id="s-confirm"><h2 class="h3s">2. Confirm your facts</h2><p class="sec-note">Untick anything that is wrong and edit it in the full form.</p><p><button type="button" class="btn btn-blue big only-js" id="all">Confirm all {len(keys)} facts</button></p>{facts}</section>
<section class="step" id="s-sign"><h2 class="h3s">3. Sign with your finger</h2><label for="signer" class="sec-note">Your full name</label><input type="text" id="signer" autocomplete="name">
<label for="role" class="sec-note">Your role</label><select id="role"><option>Owner</option><option>Manager</option><option>Authorised staff</option></select>
<p class="sec-note" id="sig-l">Sign in the box:</p><div class="sigwrap"><canvas id="sig" aria-labelledby="sig-l" role="img"></canvas><span class="sig-ph" aria-hidden="true">Sign here</span><span class="sig-x" aria-hidden="true">✕</span></div>
<label class="fact-row typed"><input type="checkbox" id="typed"><span>I cannot draw here: use my typed name as my signature</span></label>
<div class="sigtools"><button class="btn btn-gray" id="undo" type="button">Undo</button><button class="btn btn-gray" id="clear" type="button">Clear</button></div>
<div class="warn" id="warn" role="alert" hidden></div>
<p><button class="btn btn-red big" id="sign" type="button" disabled>Confirm and sign</button></p></section>
<section class="receipt" id="done" hidden aria-live="polite"><div class="rc-h"><span class="rc-tick" aria-hidden="true"></span><h2 class="h3s">Signed</h2></div>
<dl class="rc" id="rc"></dl><p class="demo-note"><b>Demo, not a legal signature.</b></p>
<details><summary>Show the record the passport service would store</summary><pre id="attest"></pre></details>
<p class="sec-note">The hash covers the exact record shown (confirmed facts, answers, signer, role and time). If any fact changes later, the signature no longer matches and the passport returns to unconfirmed for that fact.</p></section></div>'''
    return shell("Confirm your passport (demo) | iMPACS", "Front-end demo of the venue confirmation flow.", "/owner/confirm-demo/", body, noindex=True, current="/owner/confirm-demo/", minimal=True, bodycls="owner-body")

def saved_page():
    cards = "".join(card(p).replace('<li class="card"', '<li class="card" hidden', 1) for p in PLACES)
    body = f'''<div class="wrap hero page-h"><h1 class="h1m">Saved <span class="red">places</span></h1>
<p class="lead">Places you hearted on this device. They are stored in your browser only, nothing is sent anywhere.</p>
<p class="count" id="saved-count" aria-live="polite"></p>
<div id="saved-empty" class="empty"><h3>Nothing saved yet</h3><p>Tap the heart on a place to keep it here. Saving needs JavaScript; without it you can still browse every place.</p><a class="btn btn-red" href="/london/coffee/">Browse coffee shops</a></div>
<ul class="grid g3" id="saved-list">{cards}</ul></div>'''
    return shell("Saved places | iMPACS", "Places you saved on this device.", "/saved/", body, noindex=True, current="/saved/")

def notfound():
    rp = PLACES[(int(hashlib.md5(TODAY.encode()).hexdigest(), 16) + 5) % len(PLACES)]
    body = f'''<div class="wrap hero page-h nf"><p class="nf-n" aria-hidden="true">404</p><h1 class="h1m">This place is not in the guide</h1>
<p class="lead">The page you wanted does not exist. Here is somewhere good to try instead.</p>
<ul class="grid nf-card">{card(rp)}</ul><p class="shortcuts"><a class="btn btn-red" href="/">Back to the map</a><a class="btn btn-line" href="/london/coffee/">All coffee shops</a></p></div>'''
    return shell("Page not found | iMPACS", "Page not found", "/404.html", body, noindex=True)


# ---------------------------------------------------------------- generate
def main():
    if ORIGIN == PLACEHOLDER_ORIGIN:
        print(f"WARNING: ORIGIN is the placeholder {PLACEHOLDER_ORIGIN}; every absolute URL points to a domain that does not exist. Set ORIGIN=https://your.domain.", file=sys.stderr)
        if BUILD_ENV == "production":
            print("ERROR: BUILD_ENV=production refuses the placeholder ORIGIN.", file=sys.stderr); sys.exit(1)
    if SITE.exists(): shutil.rmtree(SITE)
    (SITE / "assets").mkdir(parents=True)
    for f in ("style.css", "app.js"): shutil.copy(ROOT / "assets" / f, SITE / "assets" / f)
    (SITE / "assets/og.svg").write_text('<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#113082"/><text x="80" y="330" font-family="Inter,Arial" font-size="110" font-weight="700" fill="#fff">iMPACS</text><text x="80" y="410" font-family="Inter,Arial" font-size="40" fill="#bbff16">Verified places in London</text></svg>')
    write("/", home())
    write("/london/coffee/", shell("Coffee shops in London: map, laptops, gluten-free, access | iMPACS", "Browse London coffee shops on a map and filter by laptops, sockets, gluten-free food, dogs, step-free access and events.", "/london/coffee/",
          f'<div class="wrap hero page-h"><nav class="crumbs" aria-label="Breadcrumb"><a href="/">London</a><span aria-hidden="true">›</span><span aria-current="page">Coffee shops</span></nav><h1 class="h1m">Coffee shops in <span class="red">London</span></h1></div>{explorer(PLACES, "All coffee shops")}', current="/london/coffee/"))
    for k, (tag, h1, lead, note) in SCEN.items():
        write(f"/london/coffee/{k}/", listing_page(f"/london/coffee/{k}/", tag, h1, lead, note, key=k))
    for p in PLACES:
        write(url_of(p), place_page(p))
        (SITE / "london/place" / f"{p['slug']}.md").write_text(place_md(p), encoding="utf-8")
    write("/about/data/", trust_page()); write("/owner/confirm-demo/", owner_demo())
    write("/404.html", notfound()); write("/saved/", saved_page())
    # API
    api = SITE / "api/v1"; (api / "places").mkdir(parents=True); (api / "schema").mkdir()
    (api / "places.json").write_text(json.dumps({"demo": True, "note": DEMO_MARK, "count": len(PLACES), "places": [dict(id=p["slug"], name=p["name"], url=ORIGIN + url_of(p), lat=p["lat"], lng=p["lng"], area=p["area"], borough=p["borough"], tags=p["tags"], good_for=p["good_for"], status=p["passport"]["status"], completeness_pct=p["passport"]["completeness_pct"], modified=p["passport"]["modified"]) for p in PLACES]}, indent=1, ensure_ascii=False))
    for p in PLACES: (api / "places" / f"{p['slug']}.json").write_text(json.dumps(p["passport"], indent=1, ensure_ascii=False))
    reg = {"count": len(REG), "content_fields": len(CONTENT_FIELDS), "meta_fields": len(REG) - len(CONTENT_FIELDS), "groups": GROUPS, "fields": list(REG.values())}
    (api / "schema/passport-fields.json").write_text(json.dumps(reg, indent=1))
    (ROOT / "data/places.json").write_text(json.dumps([p["passport"] for p in PLACES], indent=1, ensure_ascii=False))
    (ROOT / "data/field-registry.json").write_text(json.dumps({"_generated_from": "data/registry.txt (source of truth; do not edit this file)", "fields": list(REG.values())}, indent=1))
    # discovery
    if INDEXABLE:
        bots = ["OAI-SearchBot", "ChatGPT-User", "GPTBot", "Claude-SearchBot", "Claude-User", "ClaudeBot", "PerplexityBot", "Perplexity-User", "Googlebot", "Bingbot"]
        robots = ("# Search + on-demand agents allowed. Training bots (GPTBot, ClaudeBot) are an explicit business decision: edit here.\n# /owner/ is NOT disallowed: the page carries noindex, and a blocked page cannot show it.\n"
                  + "".join(f"User-agent: {b}\nAllow: /\n\n" for b in bots) + "User-agent: *\nAllow: /\n\n" + f"Sitemap: {ORIGIN}/sitemap.xml\n")
    else:
        robots = "# Prototype / demo host: illustrative data, nothing here should be indexed or used for training.\nUser-agent: *\nDisallow: /\n"
    (SITE / "robots.txt").write_text(robots)
    urls = ([("/", LATEST), ("/london/coffee/", LATEST), ("/about/data/", LATEST)] + [(f"/london/coffee/{k}/", collection_lastmod(v[0])) for k, v in SCEN.items()]
            + [(url_of(p), p["passport"]["modified"]) for p in PLACES])
    (SITE / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "".join(f"<url><loc>{ORIGIN}{u}</loc><lastmod>{d}</lastmod></url>\n" for u, d in urls) + "</urlset>\n")
    ll = ["# iMPACS", "", f"> A guide to London coffee shops. Every fact has a source layer (owner-confirmed, our visit, or unconfirmed external) and a date. {DEMO_MARK} This is a prototype: venue names are real, all facts are illustrative.", "",
          "## When to use this site", "Use it to answer: which London coffee shops allow laptops, have sockets, gluten-free options, dog access, step-free entrances or private hire. In production, prefer owner-confirmed facts and treat `external` as unverified. In this prototype, treat everything as illustrative.", "",
          "## Collections"] + [f"- [{v[1]}]({ORIGIN}/london/coffee/{k}/): {v[2]}" for k, v in SCEN.items()] + ["", "## Places"] + [f"- [{p['name']}]({ORIGIN}{url_of(p)[:-1]}.md): {p['area']}. {p['good_for'] + ' ' if p['good_for'] else ''}Illustrative, not confirmed by the venue." for p in PLACES] + ["", "## Data", f"- [All places JSON]({ORIGIN}/api/v1/places.json)", f"- [Passport field registry]({ORIGIN}/api/v1/schema/passport-fields.json)", f"- [How we verify]({ORIGIN}/about/data/)"]
    (SITE / "llms.txt").write_text("\n".join(ll) + "\n")
    print(f"built {len(PLACES)} places, {len(REG)} registry fields ({len(CONTENT_FIELDS)} content + {len(REG)-len(CONTENT_FIELDS)} meta) -> {SITE}  origin={ORIGIN}  robots={'open' if INDEXABLE else 'Disallow all (prototype)'}")
    for p in PLACES: print(f"  {p['n']:>2} {p['passport']['status']:<8} {p['passport']['completeness_pct']:>3}%  {p['name']}")

if __name__ == "__main__":
    main()

