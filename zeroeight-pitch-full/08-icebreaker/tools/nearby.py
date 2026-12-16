#!/usr/bin/env python3
"""What is near a place, from OpenStreetMap (free, no key).

Usage:  python3 nearby.py "SW6 4LY" --type pizza
Prints JSON:
  hotels      hotels, guest houses and hostels within 1 km (count and names) -> statistics and the pitch
  attractions stations, stadiums, parks, theatres, museums, markets within 1 km (names) -> the pitch
  similar     places of the same type within 800 m (count only) -> statistics only, never in messages
Counts are what OpenStreetMap has mapped: say "about", with the source and date.
"""
import argparse, json, re, sys, time
import requests

UA = 'research-assistant/1.0'
SERVERS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter',
           'https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']
SIMILAR = {
    'pizza': '["cuisine"~"pizza"]', 'italian': '["cuisine"~"italian|pizza"]', 'coffee': '["amenity"="cafe"]',
    'cafe': '["amenity"="cafe"]', 'bakery': '["shop"~"bakery|pastry"]', 'restaurant': '["amenity"="restaurant"]',
    'streetfood': '["amenity"="fast_food"]', 'bar': '["amenity"~"bar|pub"]', 'salon': '["shop"~"hairdresser|beauty"]',
    'hotel': '["tourism"~"hotel|guest_house"]', 'grocery': '["shop"~"convenience|deli|greengrocer|supermarket|butcher"]',
    'shop': '["shop"]', 'studio': '["leisure"~"fitness_centre|dance"]', 'events': '["amenity"~"events_venue|conference_centre"]',
}

def geocode(postcode):
    r = requests.get('https://api.postcodes.io/postcodes/' + postcode.replace(' ', ''), timeout=15)
    r.raise_for_status()
    x = r.json()['result']
    return x['latitude'], x['longitude'], x.get('admin_ward'), x.get('admin_district')

def overpass(q):
    last = None
    for attempt in range(2):
        for url in SERVERS:
            try:
                r = requests.post(url, data={'data': q}, headers={'User-Agent': UA}, timeout=60)
                if r.ok and r.text.lstrip().startswith('{'):
                    return r.json()['elements'], url
                last = f'{url}: HTTP {r.status_code}'
            except requests.RequestException as e:
                last = f'{url}: {e.__class__.__name__}'
        time.sleep(5)
    raise RuntimeError('OpenStreetMap servers did not answer: ' + str(last))

def names(els, key):
    out = []
    for e in els:
        t = e.get('tags', {})
        if t.get('name'):
            out.append({'name': t['name'], 'kind': 'station' if (t.get('railway') == 'station' or t.get('station')) else (t.get('leisure') or t.get('tourism') or t.get('amenity') or '')})
    seen, uniq = set(), []
    for o in out:
        if o['name'] not in seen:
            seen.add(o['name']); uniq.append(o)
    return uniq

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('postcode')
    ap.add_argument('--type', default='restaurant')
    a = ap.parse_args()
    lat, lon, ward, district = geocode(a.postcode)
    p = f'{lat},{lon}'
    sim = SIMILAR.get(a.type, SIMILAR['restaurant'])
    q = f'''[out:json][timeout:50];
nwr["tourism"~"^(hotel|guest_house|hostel|apartment)$"](around:1000,{p});out tags;
out count;
(nwr["railway"="station"](around:1000,{p});nwr["station"="subway"](around:1000,{p});
 nwr["leisure"="stadium"](around:1000,{p});nwr["leisure"="park"]["name"](around:800,{p});
 nwr["amenity"~"^(theatre|cinema|arts_centre)$"](around:1000,{p});nwr["tourism"~"^(museum|attraction|gallery)$"](around:1000,{p});
 nwr["amenity"="marketplace"](around:1000,{p}););out tags;
nwr{sim}(around:800,{p});out count;'''
    els, server = overpass(q)
    counts = [e for e in els if e['type'] == 'count']
    tagged = [e for e in els if e['type'] != 'count']
    hotels_n = int(counts[0]['tags']['total']) if counts else 0
    hotel_els = tagged[:hotels_n] if hotels_n <= len(tagged) else tagged
    attr_els = tagged[len(hotel_els):]
    res = {'postcode': a.postcode, 'ward': ward, 'district': district, 'source': 'OpenStreetMap via ' + server.split('/')[2],
           'date': time.strftime('%Y-%m-%d'),
           'hotels': {'radius_m': 1000, 'count': hotels_n, 'names': [h['name'] for h in names(hotel_els, 'tourism')][:15]},
           'attractions': names(attr_els, 'leisure')[:20],
           'similar': {'type': a.type, 'radius_m': 800, 'count': int(counts[1]['tags']['total']) if len(counts) > 1 else None,
                       'note': 'statistics only, never in messages'}}
    # Weekday lunch crowd and neighbours' hours (statistics for the brief and the one-pager)
    q2 = f'''[out:json][timeout:50];
nwr["office"](around:500,{p});out count;
nwr["amenity"~"^(school|college|university)$"](around:800,{p});out tags;
nwr{sim}["opening_hours"](around:800,{p});out tags;'''
    try:
        els2, _ = overpass(q2)
        c2 = [e for e in els2 if e['type'] == 'count']
        t2 = [e for e in els2 if e['type'] != 'count']
        edu = [e for e in t2 if (e.get('tags') or {}).get('amenity') in ('school', 'college', 'university')]
        hrs = [e['tags']['opening_hours'] for e in t2 if (e.get('tags') or {}).get('opening_hours') and (e.get('tags') or {}).get('amenity') not in ('school', 'college', 'university')]
        def sunday(h): return '24/7' in h or (re.search(r'Su', h) and not re.search(r'Su[^;,]*off', h)) or re.search(r'Mo-Su', h)
        def late(h): return '24/7' in h or bool(re.search(r'-(2[2-3]|0[0-4]|24):\d\d', h))
        res['weekday'] = {'offices_500m': int(c2[0]['tags']['total']) if c2 else None,
                          'schools_colleges_800m': len(edu),
                          'universities': [e['tags'].get('name') for e in edu if e['tags'].get('amenity') == 'university' and e['tags'].get('name')][:5],
                          'how_to_use': 'many offices or colleges: a reason to talk about weekday lunches'}
        res['neighbours_hours'] = {'with_known_hours': len(hrs), 'open_sunday': sum(1 for h in hrs if sunday(h)), 'open_after_22': sum(1 for h in hrs if late(h)),
                                   'how_to_use': 'if few neighbours are open when this place is, that is a gap AI should know about (compare with the place hours)'}
    except Exception as e:
        res['weekday_error'] = str(e)[:200]
    print(json.dumps(res, ensure_ascii=False, indent=1))

if __name__ == '__main__':
    sys.exit(main())
