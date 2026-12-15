# MOCK DATA. Real venue names/addresses are used for realism; every other value
# (hours, prices, amenities, statuses) is ILLUSTRATIVE and not a statement by the venue.
# Layers: owner = confirmed by owner; visit = our visit; external = unconfirmed outside source.

Y, N, P = "yes", "no", "partial"
DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]

def hours(wk, sat, sun):
    return {f"hours_{d}": (wk if d in DAYS[:5] else sat if d == "sat" else sun) for d in DAYS}

# status: owner date / visit date / none (external only)
P_ = []
def add(slug, name, area, borough, address, postcode, lat, lng, station, walk, vtype,
        summary, price, spend, hrs, work, diet, access, events, atm, vibes, menu,
        owner=None, visit=None, extra=None, img=0, menu_owner=False, owner_says=None):
    P_.append(dict(slug=slug, name=name, area=area, borough=borough, address=address,
        postcode=postcode, lat=lat, lng=lng, station=station, walk=walk, type=vtype,
        summary=summary, price=price, spend=spend, hours=hrs, work=work, diet=diet,
        access=access, events=events, atm=atm, vibes=vibes, menu=menu,
        owner=owner, visit=visit, extra=extra or {}, img=img,
        menu_owner=menu_owner, owner_says=owner_says or {}))

M = lambda *rows: [dict(name=a, price=b, size=c, allergens=d, tags=e) for a, b, c, d, e in rows]
# Illustrative menu variants. Prices follow price_level (£ < ££ < £££). Places with menu=None have no menu in the mock.
MENUS = {
 "budget": M(("Espresso", 2.2, "double", "", ["vegan"]), ("Flat white", 2.9, "8 oz", "milk", []),
             ("Filter coffee", 2.6, "12 oz", "", ["vegan", "gluten-free"]),
             ("Cheese toastie", 4.2, "1 pc", "gluten, milk", ["vegetarian"]),
             ("Cinnamon bun", 2.8, "1 pc", "gluten, milk, egg", ["vegetarian"])),
 "bar": M(("Espresso", 3.0, "double", "", ["vegan"]), ("Flat white", 3.8, "8 oz", "milk", []),
          ("Filter coffee", 3.5, "12 oz", "", ["vegan", "gluten-free"]),
          ("Almond croissant", 4.2, "1 pc", "gluten, nuts, milk, egg", ["vegetarian"])),
 "bakery": M(("Filter coffee", 3.4, "12 oz", "", ["vegan", "gluten-free"]), ("Flat white", 3.9, "8 oz", "milk", []),
             ("Cinnamon bun", 4.0, "1 pc", "gluten, milk, egg", ["vegetarian"]),
             ("Rye sandwich", 7.5, "1 pc", "gluten, milk", ["vegetarian"]),
             ("Seasonal fruit cake slice", 3.6, "1 slice", "nuts, egg, milk", ["vegetarian", "gluten-free"])),
 "brunch": M(("Flat white", 4.4, "8 oz", "milk", []), ("Oat flat white", 4.9, "8 oz", "", ["vegan"]),
             ("Filter coffee", 4.0, "12 oz", "", ["vegan", "gluten-free"]),
             ("Avocado on sourdough", 12.5, "1 plate", "gluten", ["vegan"]),
             ("Eggs on sourdough", 11.5, "1 plate", "gluten, egg", ["vegetarian"]),
             ("Banana bread", 5.2, "1 slice", "gluten, egg, nuts", ["vegetarian", "gluten-free"])),
}

add("monmouth-coffee-borough", "Monmouth Coffee, Borough", "Borough", "Southwark",
    "2 Park Street", "SE1 9AB", 51.5054, -0.0911, "London Bridge", 4, "CafeOrCoffeeShop",
    "Roastery café beside Borough Market: filter and espresso, takeaway focus, no laptops.",
    "££", 6, hours("07:30–18:00", "08:00–18:00", "closed"),
    dict(wifi=N, wifi_free=N, sockets="none", laptop="no", quiet="lively", calls=N),
    dict(vegan=Y, veg=Y, gf=N, df=Y, oat=Y), dict(step=P, wc=N, dogs=N, hc=N),
    dict(hire=N, corp=N, wed=N, second=N, cowork=N), dict(outdoor=N, seats=12),
    ["takeaway", "beans-to-go", "market"], "bar", owner="2026-12-03", visit="2026-11-20", img=1,
    owner_says=dict(quiet_level="moderate"))
add("prufrock-coffee", "Prufrock Coffee", "Holborn", "Camden",
    "23–25 Leather Lane", "EC1N 7TE", 51.5199, -0.1086, "Farringdon", 6, "CafeOrCoffeeShop",
    "Specialty café on Leather Lane with long bar seating and a coffee-training space.",
    "££", 7, hours("08:00–17:00", "09:00–17:00", "09:00–16:00"),
    dict(wifi=Y, wifi_free=Y, sockets="few", laptop="limited", quiet="moderate", calls=N),
    dict(vegan=Y, veg=Y, gf=Y, df=Y, oat=Y), dict(step=Y, wc=N, dogs=N, hc=N),
    dict(hire=Y, corp=Y, wed=N, second=Y, cowork=N, cap=40), dict(outdoor=N, seats=45),
    ["specialty", "training-space", "bar-seating"], "bar", owner="2026-12-05", img=2, menu_owner=True,
    extra=dict(laptop_free_hours="Weekdays 12:00–14:00"))
add("workshop-coffee-clerkenwell", "Workshop Coffee, Clerkenwell", "Clerkenwell", "Islington",
    "27 Clerkenwell Road", "EC1M 5RN", 51.5223, -0.1028, "Farringdon", 5, "CafeOrCoffeeShop",
    "Bright roastery café with communal tables, filter flights and a weekday lunch counter.",
    "££", 9, hours("07:30–17:00", "09:00–17:00", "09:00–16:00"),
    dict(wifi=Y, wifi_free=Y, sockets="many", laptop="welcome", quiet="moderate", calls=P),
    dict(vegan=Y, veg=Y, gf=Y, df=Y, oat=Y), dict(step=Y, wc=Y, dogs=N, hc=Y),
    dict(hire=Y, corp=Y, wed=N, second=N, cowork=N, cap=30), dict(outdoor=N, seats=60),
    ["communal-table", "lunch", "filter-flights"], "bar", owner="2026-12-08", visit="2026-12-01", img=3, menu_owner=True)
add("kaffeine-fitzrovia", "Kaffeine", "Fitzrovia", "Westminster",
    "66 Great Titchfield Street", "W1W 7QJ", 51.5195, -0.1403, "Oxford Circus", 4, "CafeOrCoffeeShop",
    "Compact Fitzrovia café known for careful espresso and open sandwiches; busy at lunch.",
    "££", 8, hours("07:30–17:00", "08:30–17:00", "09:00–17:00"),
    dict(wifi=N, wifi_free=N, sockets="none", laptop="no", quiet="lively", calls=N),
    dict(vegan=Y, veg=Y, gf=P, df=Y, oat=Y), dict(step=Y, wc=N, dogs=Y, hc=N),
    dict(hire=N, corp=N, wed=N, second=N, cowork=N), dict(outdoor=Y, seats=24),
    ["espresso", "sandwiches", "bench-seating"], None, img=4)
add("origin-coffee-shoreditch", "Origin Coffee, Shoreditch", "Shoreditch", "Hackney",
    "65 Charlotte Road", "EC2A 3PE", 51.5247, -0.0803, "Old Street", 7, "CafeOrCoffeeShop",
    "Roastery café with large tables, brunch menu and a weekday laptop crowd.",
    "££", 11, hours("08:00–17:00", "09:00–17:00", "09:00–17:00"),
    dict(wifi=Y, wifi_free=Y, sockets="many", laptop="welcome", quiet="moderate", calls=P),
    dict(vegan=Y, veg=Y, gf=Y, df=Y, oat=Y), dict(step=Y, wc=Y, dogs=Y, hc=Y),
    dict(hire=Y, corp=Y, wed=N, second=Y, cowork=N, cap=60), dict(outdoor=Y, seats=70),
    ["brunch", "large-tables", "roastery"], "bar", owner="2026-12-10", img=5, menu_owner=True)
add("ozone-coffee-roasters", "Ozone Coffee Roasters", "Shoreditch", "Hackney",
    "11 Leonard Street", "EC2A 4AQ", 51.5260, -0.0833, "Old Street", 5, "CafeOrCoffeeShop",
    "Roastery with a full kitchen near Old Street; roomy seating and all-day menu.",
    "£££", 14, hours("08:00–22:00", "09:00–22:00", "09:00–18:00"),
    dict(wifi=Y, wifi_free=Y, sockets="many", laptop="limited", quiet="moderate", calls=P),
    dict(vegan=Y, veg=Y, gf=Y, df=Y, oat=Y), dict(step=Y, wc=Y, dogs=N, hc=Y),
    dict(hire=Y, corp=Y, wed=Y, second=Y, cowork=N, cap=120), dict(outdoor=N, seats=110),
    ["all-day-menu", "evening", "groups"], "brunch", visit="2026-11-28", img=6,
    extra=dict(laptop_time_limit="3 hours at busy times"))
add("allpress-espresso-shoreditch", "Allpress Espresso, Shoreditch", "Shoreditch", "Tower Hamlets",
    "58 Redchurch Street", "E2 7DP", 51.5246, -0.0766, "Shoreditch High Street", 4, "CafeOrCoffeeShop",
    "Roastery café on Redchurch Street with a small courtyard and a lively weekend queue.",
    "££", 7, hours("08:00–17:00", "09:00–17:00", "09:00–17:00"),
    dict(wifi=N, wifi_free=N, sockets="none", laptop="no", quiet="lively", calls=N),
    dict(vegan=Y, veg=Y, gf=N, df=Y, oat=Y), dict(step=P, wc=N, dogs=Y, hc=N),
    dict(hire=N, corp=N, wed=N, second=N, cowork=N), dict(outdoor=Y, seats=34),
    ["courtyard", "roastery", "weekend-queue"], None, img=7)
add("climpson-and-sons", "Climpson & Sons", "Broadway Market", "Hackney",
    "67 Broadway Market", "E8 4PH", 51.5365, -0.0617, "London Fields", 8, "CafeOrCoffeeShop",
    "Broadway Market institution: roastery bar, weekend market energy, dogs welcome.",
    "££", 8, hours("08:00–17:00", "08:00–17:00", "08:00–17:00"),
    dict(wifi=N, wifi_free=N, sockets="none", laptop="no", quiet="lively", calls=N),
    dict(vegan=Y, veg=Y, gf=P, df=Y, oat=Y), dict(step=Y, wc=N, dogs=Y, hc=Y),
    dict(hire=N, corp=N, wed=N, second=N, cowork=N), dict(outdoor=Y, seats=40),
    ["market", "roastery", "weekend"], "bar", owner="2026-12-09", visit="2026-12-06", img=8,
    owner_says=dict(quiet_level="moderate"))
add("store-street-espresso", "Store Street Espresso", "Bloomsbury", "Camden",
    "40 Store Street", "WC1E 7DB", 51.5206, -0.1318, "Goodge Street", 3, "CafeOrCoffeeShop",
    "Bloomsbury café near the university: toasties, quick espresso and steady student footfall.",
    "£", 6, hours("07:30–17:30", "09:00–17:00", "closed"),
    dict(wifi=Y, wifi_free=Y, sockets="few", laptop="limited", quiet="moderate", calls=N),
    dict(vegan=Y, veg=Y, gf=P, df=Y, oat=Y), dict(step=Y, wc=N, dogs=N, hc=N),
    dict(hire=N, corp=N, wed=N, second=N, cowork=N), dict(outdoor=N, seats=30),
    ["students", "toasties", "quick-stop"], "budget", img=9)
add("flat-white-soho", "Flat White", "Soho", "Westminster",
    "17 Berwick Street", "W1F 0PT", 51.5137, -0.1357, "Tottenham Court Road", 6, "CafeOrCoffeeShop",
    "Soho pioneer of the flat white: small room, strong espresso, mostly standing and takeaway.",
    "££", 5, hours("08:00–18:00", "09:00–18:00", "09:00–18:00"),
    dict(wifi=N, wifi_free=N, sockets="none", laptop="no", quiet="lively", calls=N),
    dict(vegan=Y, veg=Y, gf=N, df=Y, oat=Y), dict(step=Y, wc=N, dogs=N, hc=N),
    dict(hire=N, corp=N, wed=N, second=N, cowork=N), dict(outdoor=N, seats=16),
    ["espresso", "takeaway", "soho"], None, visit="2026-11-15", img=10)
add("the-attendant-fitzrovia", "The Attendant", "Fitzrovia", "Westminster",
    "27A Foley Street", "W1W 6DY", 51.5190, -0.1397, "Oxford Circus", 5, "CafeOrCoffeeShop",
    "Coffee shop in a converted Victorian public toilet; counter seating and a short food menu.",
    "££", 9, hours("08:00–16:30", "09:00–16:30", "09:00–16:30"),
    dict(wifi=N, wifi_free=N, sockets="none", laptop="no", quiet="moderate", calls=N),
    dict(vegan=Y, veg=Y, gf=P, df=Y, oat=Y), dict(step=N, wc=N, dogs=N, hc=N),
    dict(hire=Y, corp=N, wed=N, second=N, cowork=N, cap=20), dict(outdoor=N, seats=22),
    ["quirky-space", "counter-seating", "date-spot"], "bar", owner="2026-12-11", img=11)
add("lantana-fitzrovia", "Lantana Café, Fitzrovia", "Fitzrovia", "Camden",
    "13 Charlotte Place", "W1T 1SN", 51.5187, -0.1356, "Goodge Street", 3, "CafeOrCoffeeShop",
    "Australian-style café on a pedestrian lane: all-day brunch, good for small groups.",
    "£££", 15, hours("08:00–17:00", "09:00–17:00", "09:00–17:00"),
    dict(wifi=Y, wifi_free=Y, sockets="few", laptop="limited", quiet="moderate", calls=N),
    dict(vegan=Y, veg=Y, gf=Y, df=Y, oat=Y), dict(step=Y, wc=Y, dogs=N, hc=Y),
    dict(hire=Y, corp=Y, wed=N, second=N, cowork=N, cap=50), dict(outdoor=Y, seats=50),
    ["brunch", "groups", "pedestrian-lane"], "brunch", img=12)
add("fleet-river-bakery", "Fleet River Bakery", "Holborn", "Camden",
    "71 Lincoln's Inn Fields", "WC2A 3JF", 51.5160, -0.1170, "Holborn", 5, "CafeOrCoffeeShop",
    "Bakery-café beside Lincoln's Inn Fields: pastries, sandwiches and a quiet corner room.",
    "££", 9, hours("07:30–16:30", "closed", "closed"),
    dict(wifi=Y, wifi_free=Y, sockets="few", laptop="welcome", quiet="quiet", calls=N),
    dict(vegan=Y, veg=Y, gf=Y, df=Y, oat=Y), dict(step=Y, wc=Y, dogs=N, hc=Y),
    dict(hire=N, corp=N, wed=N, second=Y, cowork=N), dict(outdoor=Y, seats=48),
    ["bakery", "quiet-corner", "park-view"], "bakery", owner="2026-12-12", visit="2026-12-02", img=13, menu_owner=True)
add("ginger-and-white-hampstead", "Ginger & White, Hampstead", "Hampstead", "Camden",
    "4A–5A Perrins Court", "NW3 1QS", 51.5560, -0.1780, "Hampstead", 3, "CafeOrCoffeeShop",
    "Hampstead courtyard café: pastries, brunch plates and a calm weekday morning crowd.",
    "£££", 13, hours("08:00–17:00", "08:00–17:30", "08:30–17:30"),
    dict(wifi=Y, wifi_free=Y, sockets="few", laptop="limited", quiet="quiet", calls=N),
    dict(vegan=Y, veg=Y, gf=Y, df=Y, oat=Y), dict(step=Y, wc=Y, dogs=Y, hc=Y),
    dict(hire=N, corp=N, wed=N, second=N, cowork=N), dict(outdoor=Y, seats=44),
    ["courtyard", "weekday-calm", "brunch"], "brunch", img=14)
add("nordic-bakery-golden-square", "Nordic Bakery, Golden Square", "Soho", "Westminster",
    "14A Golden Square", "W1F 9JG", 51.5115, -0.1366, "Piccadilly Circus", 4, "CafeOrCoffeeShop",
    "Scandinavian bakery-café by a Soho square: cinnamon buns, rye sandwiches and filter coffee.",
    "££", 8, hours("08:00–18:00", "09:00–18:00", "10:00–17:00"),
    dict(wifi=N, wifi_free=N, sockets="none", laptop="no", quiet="moderate", calls=N),
    dict(vegan=Y, veg=Y, gf=P, df=Y, oat=Y), dict(step=Y, wc=N, dogs=N, hc=N),
    dict(hire=N, corp=N, wed=N, second=N, cowork=N), dict(outdoor=Y, seats=36),
    ["bakery", "nordic", "square-view"], "bakery", visit="2026-11-12", img=15)

# Menu tags must agree with the dietary facts: no gluten-free tag where the venue lists no gluten-free options.
for _p in P_:
    if _p["menu"] is None:
        _p["menu_items"] = None
    else:
        _gf_no = _p["diet"]["gf"] == N
        _p["menu_items"] = [dict(i, tags=[t for t in i["tags"] if not (_gf_no and t == "gluten-free")]) for i in MENUS[_p["menu"]]]

# ---------------------------------------------------------------------------
# Deterministic mock "passport fill" so completeness differs by verification level:
# owner-confirmed places get many extra facts, visited places a few observations, external-only none.
# Values are picked from a hash of slug+key (reproducible, NOT real statements about the venues).
import hashlib
def _h(slug, key, n): return int(hashlib.md5(f"{slug}:{key}".encode()).hexdigest(), 16) % n
def _pick(slug, key, opts): return opts[_h(slug, key, len(opts))]

def _shift(t, minutes):
    h, m = map(int, t.split(":")); tot = h * 60 + m - minutes
    return f"{tot // 60:02d}:{tot % 60:02d}"

def gen_extras(p):
    """Return (factual_extras, subjective_extras) for one place."""
    s, w, d, a, e, at, vib = p["slug"], p["work"], p["diet"], p["access"], p["events"], p["atm"], p["vibes"]
    yn = lambda cond: Y if cond else N
    x = {}
    x["entrance_description"] = {Y: "Level entrance from the street", P: "One small step at the door", N: "Steps at the entrance"}[a["step"]]
    x["floor"] = "Ground floor"
    x["hours_bank_holidays"] = _pick(s, "bh", ["Same hours as Sunday", "Closed on 25 and 26 December"])
    mon = p["hours"]["hours_mon"]
    if mon != "closed":
        opens, close = mon.replace("-", "–").split("–")
        x["kitchen_closes"] = _shift(close, 60)
        x["last_orders"] = _shift(close, 15)
        if opens <= "09:00":
            x["breakfast_until"] = _pick(s, "bf", ["10:30", "11:00", "11:30"])
    x["filter_coffee"] = Y; x["decaf"] = Y; x["soy_milk"] = Y; x["nut_free_options"] = P
    x["bakery_in_house"] = yn("bakery" in vib or _h(s, "bk", 2))
    x["breakfast_menu"] = yn("brunch" in vib or _h(s, "bm", 2)); x["lunch_menu"] = yn("brunch" in vib or "lunch" in vib or _h(s, "lm", 2))
    x["alcohol"] = yn("evening" in vib); x["kids_menu"] = yn(a["hc"] == Y and _h(s, "km", 2))
    x["beans_retail"] = yn("beans-to-go" in vib or "roastery" in vib or "specialty" in vib)
    x["allergen_policy"] = "Ask staff about allergens before ordering."
    x["calories_shown"] = N
    if w["sockets"] == "many": x["sockets_count"] = _pick(s, "sc", [12, 18, 24])
    elif w["sockets"] == "few": x["sockets_count"] = _pick(s, "sc", [4, 6, 8])
    x["communal_table"] = yn("communal-table" in vib or "large-tables" in vib)
    x["desk_seating"] = yn(w["laptop"] == "welcome")
    x["meeting_friendly"] = Y if e["hire"] == Y else (P if w["quiet"] != "lively" else N)
    if at["outdoor"] == Y:
        x["outdoor_seats"] = _pick(s, "os", [8, 12, 16]); x["heated_outdoor"] = yn(_h(s, "ho", 2))
    x["lift"] = N; x["baby_changing"] = a["wc"]; x["hearing_loop"] = N; x["large_print_menu"] = N
    x["pram_friendly"] = a["step"]; x["wheelchair_table_space"] = a["wc"]
    x["birthday_parties"] = e["hire"]; x["catering_offered"] = e["corp"]
    x["delivery"] = yn(_h(s, "dl", 3) == 0); x["table_service"] = yn(at["seats"] >= 40 and _h(s, "ts", 2))
    x["reservations"] = "no"; x["walk_ins"] = Y; x["group_bookings"] = Y if e["corp"] == Y else P
    x["gift_cards"] = yn(_h(s, "gc", 2)); x["click_and_collect"] = yn(_h(s, "cc", 2))
    x["reusable_cup_discount"] = "Discount when you bring your own cup"
    x["compostable_packaging"] = Y; x["tea_selection"] = "Loose-leaf and bagged tea"
    subj = dict(
        music=_pick(s, "mu", ["Low background music", "Upbeat playlist", "No music"]),
        lighting=_pick(s, "li", ["Bright and daylight-led", "Warm and low"]),
        queue_typical=_pick(s, "qt", ["Short, under 5 minutes", "Can reach 10 minutes at peak"]),
        busiest_time=_pick(s, "bt", ["Weekday lunchtime", "Saturday late morning"]),
        crowd=_pick(s, "cr", ["Locals and office workers", "Mixed locals and visitors"]),
        best_time=_pick(s, "be", ["Weekday mornings", "Mid-afternoon", "Before 10:00"]))
    return x, subj

for _p in P_:
    _f, _s = gen_extras(_p)
    if _p["owner"]:
        _p["extra"].update(_f)
    if _p["owner"] or _p["visit"]:
        _p["extra"].update(_s)

PLACES = P_
