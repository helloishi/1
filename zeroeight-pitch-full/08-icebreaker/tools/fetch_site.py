#!/usr/bin/env python3
"""Read a venue's website the way 08 Icebreaker needs it.

Usage:  python3 fetch_site.py https://example.co.uk [--max-pages 6]
Prints JSON: url, pages (url, title, chars), text (up to 20,000 characters),
platforms found on the site (TripAdvisor, OpenTable, Deliveroo, Instagram ...),
emails, phones and notes.
"""
import argparse, json, re, sys, urllib.parse, urllib.robotparser

import requests
from bs4 import BeautifulSoup

UA = 'Mozilla/5.0 (compatible; research-assistant/1.0)'
TEXT_MAX = 20000
KEYS = ('about', 'story', 'menu', 'food', 'drink', 'event', 'private', 'hire', 'party', 'wedding', 'book', 'reserv',
        'contact', 'press', 'award', 'faq', 'gift', 'class', 'team', 'visit', 'find-us', 'location', 'catering', 'delivery')
PLATFORMS = {
    'TripAdvisor': ('tripadvisor.',), 'OpenTable': ('opentable.',), 'Resy': ('resy.com',), 'SevenRooms': ('sevenrooms.com',),
    'Deliveroo': ('deliveroo.',), 'Uber Eats': ('ubereats.com',), 'Just Eat': ('just-eat.',), 'Instagram': ('instagram.com',),
    'Facebook': ('facebook.com',), 'TikTok': ('tiktok.com',), 'Google Maps': ('google.com/maps', 'maps.app.goo.gl', 'goo.gl/maps', 'g.page'),
    'Treatwell': ('treatwell.',), 'Fresha': ('fresha.com',), 'Booksy': ('booksy.com',), 'Hitched': ('hitched.co.uk',),
    'Tagvenue': ('tagvenue.com',), 'Hire Space': ('hirespace.com',), 'Eventbrite': ('eventbrite.',), 'ClassPass': ('classpass.com',),
    'Time Out': ('timeout.com',), 'Michelin': ('guide.michelin.com',), 'SquareMeal': ('squaremeal.co.uk',), 'Hardens': ('hardens.com',),
    'LinkedIn': ('linkedin.com',), 'WhatsApp': ('wa.me', 'api.whatsapp.com'),
}

def allowed(url, cache):
    p = urllib.parse.urlsplit(url)
    root = f'{p.scheme}://{p.netloc}'
    if root not in cache:
        rp = urllib.robotparser.RobotFileParser(root + '/robots.txt')
        # RFC 9309 и правило «отказы не обходить»: 401/403 — сайт закрылся, не читаем;
        # 5xx или сеть — robots.txt недоступен, тоже не читаем; 404 и др. 4xx — правил нет
        try:
            r = requests.get(root + '/robots.txt', headers={'User-Agent': UA}, timeout=10)
            if r.ok:
                rp.parse(r.text.splitlines())
            elif r.status_code in (401, 403) or r.status_code >= 500:
                rp.disallow_all = True
            else:
                rp.parse([])
        except requests.RequestException:
            rp.disallow_all = True
        cache[root] = rp
    return cache[root].can_fetch(UA, url)

def get(url):
    r = requests.get(url, headers={'User-Agent': UA, 'Accept-Language': 'en-GB,en;q=0.9'}, timeout=15)
    r.raise_for_status()
    if 'html' not in r.headers.get('content-type', 'text/html'):
        raise ValueError('not an HTML page')
    return r.url, r.text[:2_000_000]

def page_text(soup):
    for t in soup(['script', 'style', 'noscript', 'svg', 'form', 'nav', 'iframe']):
        t.decompose()
    for t in soup.find_all(attrs={'id': re.compile('cookie', re.I)}) + soup.find_all(attrs={'class': re.compile('cookie', re.I)}):
        t.decompose()
    lines = [re.sub(r'\s+', ' ', l).strip() for l in soup.get_text('\n').splitlines()]
    return [l for l in lines if len(l) > 1]

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('url')
    ap.add_argument('--max-pages', type=int, default=6)
    a = ap.parse_args()
    start = a.url if re.match(r'https?://', a.url) else 'https://' + a.url
    host = urllib.parse.urlsplit(start).netloc.lower().removeprefix('www.')
    robots, seen, queue, pages, out_lines, platforms, emails, phones, notes = {}, set(), [start], [], [], {}, set(), set(), []
    used = set()
    while queue and len(pages) < a.max_pages:
        url = queue.pop(0)
        key = url.split('#')[0].rstrip('/')
        if key in seen:
            continue
        seen.add(key)
        if not allowed(url, robots):
            notes.append(f'robots.txt closes {url}')
            continue
        try:
            final, html = get(url)
        except Exception as e:
            notes.append(f'could not open {url}: {e}')
            continue
        soup = BeautifulSoup(html, 'html.parser')
        title = (soup.title.get_text(strip=True) if soup.title else '')[:120]
        for link in soup.find_all('a', href=True):
            href = urllib.parse.urljoin(final, link['href'].strip())
            low = href.lower()
            if low.startswith('mailto:'):
                emails.add(low[7:].split('?')[0])
                continue
            if low.startswith('tel:'):
                phones.add(re.sub(r'[^\d+]', '', low[4:]))
                continue
            for name, marks in PLATFORMS.items():
                if any(m in low for m in marks):
                    platforms.setdefault(name, href)
            p = urllib.parse.urlsplit(href)
            if p.netloc.lower().removeprefix('www.') == host and any(k in p.path.lower() for k in KEYS):
                queue.append(href)
        lines = [l for l in page_text(soup) if l not in used]
        used.update(lines)
        pages.append({'url': final, 'title': title, 'chars': sum(len(l) for l in lines)})
        out_lines.append(f'=== {title or final} ===')
        out_lines.extend(lines)
    text = '\n'.join(out_lines)[:TEXT_MAX]
    if pages and len(text) < 400:
        notes.append('very little text: the site may be built with JavaScript or be mostly images')
    print(json.dumps({'url': start, 'pages': pages, 'text': text, 'platforms': platforms,
                      'emails': sorted(emails), 'phones': sorted(phones), 'notes': notes}, ensure_ascii=False, indent=1))

if __name__ == '__main__':
    sys.exit(main())
