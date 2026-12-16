#!/usr/bin/env python3
"""One cheap research pass for «собери» (08 Icebreaker, rules v2.1).

Runs the site reader, the UK checks and the nearby scan, then prints a SHORT summary (about 25 lines) for the agent
and writes the full result (site text included) to a JSON file that goes straight into the app's journal
(ArtifactData update with file_path). The agent never has to read 20,000 characters of a website.

Usage:
  python3 research_pack.py --name "Cinder" --url https://example.co.uk --postcode "NW3 5BJ" --type restaurant \
      --out /tmp/research_cinder.json [--google-address "66 Belsize Lane"] [--google-hours "Sat 12:00-23:00"] \
      [--no-nearby] [--no-uk]
"""
import argparse, json, re, subprocess, sys, os

HERE = os.path.dirname(os.path.abspath(__file__))
PC = re.compile(r'\b([A-Z]{1,2}\d[A-Z\d]?)\s*(\d[A-Z]{2})\b')
DAY = r'(?:mon|tue|wed|thu|fri|sat|sun)[a-z]*'
HOURS = re.compile(rf'(?i)\b{DAY}\b[^\n]{{0,40}}?\b\d{{1,2}}(?::|\.)?\d{{0,2}}\s*(?:am|pm)?\s*(?:-|–|to)\s*\d{{1,2}}(?::|\.)?\d{{0,2}}\s*(?:am|pm)?')
PRICE = re.compile(r'£\s?\d+(?:\.\d{2})?')
STREET = re.compile(r'(?i)\b\d{1,4}[a-z]?[ \t]+[A-Z][\w\'’.-]*(?:[ \t]+[A-Z][\w\'’.-]*){0,3}[ \t]+(?:road|rd|street|st|lane|ln|avenue|ave|place|pl|grove|square|sq|park|parade|row|hill|terrace|walk|way|high street|broadway|market|gardens|mews|yard)\b')

def run(args, timeout=90):
    try:
        out = subprocess.run([sys.executable, '-I'] + args, capture_output=True, text=True, timeout=timeout, cwd=HERE)
        return json.loads(out.stdout) if out.stdout.strip().startswith('{') else {'error': (out.stderr or out.stdout)[-300:]}
    except Exception as e:
        return {'error': str(e)[:300]}

def norm(s):
    return re.sub(r'[^a-z0-9]+', ' ', str(s or '').lower()).strip()

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--name', required=True)
    ap.add_argument('--url', default='')
    ap.add_argument('--postcode', default='')
    ap.add_argument('--type', default='restaurant')
    ap.add_argument('--out', required=True)
    ap.add_argument('--google-address', default='')
    ap.add_argument('--google-hours', default='')
    ap.add_argument('--no-nearby', action='store_true')
    ap.add_argument('--no-uk', action='store_true')
    a = ap.parse_args()

    import time
    # done_at: приложение по нему узнаёт, что пришёл новый результат (мс, как Date.now())
    res = {'status': 'done', 'done_at': int(time.time() * 1000), 'facts': [], 'platforms': [], 'notes_ru': '', 'site_text': ''}
    lines = []
    site = run([os.path.join(HERE, 'fetch_site.py'), a.url, '--max-pages', '6']) if a.url else {}
    text = site.get('text', '') if isinstance(site, dict) else ''
    res['site_text'] = text
    postcodes = sorted({' '.join(m) for m in PC.findall(text)})
    streets = [x for x in sorted({m.group(0).strip() for m in STREET.finditer(text)}) if not re.search(r'(?i)\bmin\b|walk|from', x)][:5]
    hours = []
    TR = re.compile(r'\d{1,2}[:.]\d{2}\s*(?:am|pm)?\s*(?:-|–|to)\s*\d{1,2}[:.]\d{2}|\d{1,2}\s*(?:am|pm)\s*(?:-|–|to)\s*\d{1,2}\s*(?:am|pm)', re.I)
    for ln in text.split('\n'):
        if TR.search(ln) and len(ln) <= 120:
            h = re.sub(r'\s+', ' ', ln).strip()
            if h not in hours:
                hours.append(h)
    prices = len(PRICE.findall(text))
    plats = (site.get('platforms') or {}) if isinstance(site, dict) else {}
    res['platforms'] = [{'name': k, 'found': True, 'url': v} for k, v in plats.items()]
    site_failed = bool(a.url) and (not isinstance(site, dict) or site.get('error') or not text.strip())
    if site_failed:
        # сайт не прочитан (robots, 403, сеть): это не «на сайте нет часов» — фактов «not found» не пишем
        err = (site.get('error') if isinstance(site, dict) else '') or 'empty page'
        res['site_error'] = str(err)[:200]
        lines.append('site: NOT READ (' + str(err)[:80] + '): no website facts, ask Kirill for a screenshot')
    elif a.url:
        lines.append(f"site: {len(site.get('pages', []) if isinstance(site, dict) else [])} pages, {len(text)} chars"
                     + (f" | {'; '.join(site.get('notes', [])[:2])}" if isinstance(site, dict) and site.get('notes') else ''))
        lines.append('address on site: ' + ('; '.join(streets) or '-') + ' | postcodes: ' + (', '.join(postcodes) or '-'))
        lines.append('hours on site: ' + (' / '.join(hours[:6]) or 'none found as text'))
        lines.append(f'menu as text: {"yes" if prices >= 5 else "no"} ({prices} prices) | phones: ' + ', '.join((site.get('phones') or [])[:3]))
        lines.append('platforms linked: ' + (', '.join(plats) or 'none'))
        res['facts'] += [f'Address on the website: {"; ".join(streets) or "not found"}', f'Opening hours on the website: {" / ".join(hours[:6]) or "not found as text"}',
                         f'Menu as text on the website: {"yes" if prices >= 5 else "no"}']
    else:
        lines.append('site: none given')
        res['facts'].append('No website given')

    # Mismatches with what Google shows (from Kirill's screenshot or a search snippet)
    mism = []
    if a.google_address and streets:
        g = norm(a.google_address)
        if not any(norm(s) in g or g in norm(s) for s in streets):
            num = (re.match(r'\s*(\d+)', a.google_address) or [None, None])[1]
            same = [s for s in streets if num and s.startswith(num)] or streets
            mism.append(f'ADDRESS: Google "{a.google_address}" vs website "{same[0]}" (check: a street can also be an area)')
    if a.google_hours and hours:
        if norm(a.google_hours) not in ' '.join(norm(h) for h in hours):
            mism.append(f'HOURS: Google "{a.google_hours}" vs website "{hours[0]}" (compare day by day before using)')
    if a.google_hours and not hours and a.url and not site_failed:
        mism.append('HOURS: Google has hours, the website has none as text (gap: AI reads text)')
    lines.append('mismatches: ' + (' || '.join(mism) or 'none found automatically'))
    res['mismatches'] = mism

    if not a.no_uk:
        uk = run([os.path.join(HERE, 'uk_checks.py'), a.name, '--postcode', a.postcode], timeout=60)
        res['uk'] = uk
        lines.append('uk: ' + json.dumps(uk, ensure_ascii=False)[:220])
    if not a.no_nearby and a.postcode:
        nb = run([os.path.join(HERE, 'nearby.py'), a.postcode, '--type', a.type], timeout=120)
        res['nearby'] = nb
        if 'error' in nb:
            lines.append('nearby: unavailable (' + nb['error'][:80] + ')')
        else:
            h = (nb.get('hotels') or {}).get('count'); w = nb.get('weekday') or {}
            lines.append(f"nearby: hotels 1km {h} | offices 500m {w.get('offices_500m')} | schools 800m {w.get('schools_colleges_800m')}"
                         f" | attractions: {', '.join(x.get('name', '') for x in (nb.get('attractions') or [])[:4])}")
    with open(a.out, 'w', encoding='utf-8') as f:
        json.dump(res, f, ensure_ascii=False, indent=1)
    print('\n'.join(lines))
    print(f'full result: {a.out} ({os.path.getsize(a.out)} bytes)')

if __name__ == '__main__':
    sys.exit(main())
