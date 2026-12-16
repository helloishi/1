#!/usr/bin/env python3
"""Public UK checks for one place: Companies House (Ltd or not) and the FSA food hygiene rating.

Usage:  python3 uk_checks.py "Place name" --postcode "SW6 4LY"
Prints JSON with companies (name, number, status, address, date) and hygiene (name, rating, date, address).
Both sources are public. Companies House: is it a company (Ltd, LLP) or maybe a sole trader (no match)?
That matters for cold messages under PECR. The FSA rating is a fact to know, never something to mention if low.
"""
import argparse, json, re, sys

import requests
from bs4 import BeautifulSoup

UA = 'Mozilla/5.0 (compatible; research-assistant/1.0)'

def companies(name, postcode):
    url = 'https://find-and-update.company-information.service.gov.uk/search/companies'
    r = requests.get(url, params={'q': name}, headers={'User-Agent': UA}, timeout=15)
    r.raise_for_status()
    soup = BeautifulSoup(r.text, 'html.parser')
    out = []
    for li in soup.select('ul#results li.type-company')[:10]:
        a = li.find('a')
        meta = li.find('p', class_='meta')
        addr = li.find_all('p')[-1].get_text(' ', strip=True) if li.find_all('p') else ''
        number = re.search(r'\b([A-Z0-9]{8})\b', meta.get_text(' ', strip=True) if meta else '')
        out.append({'name': a.get_text(' ', strip=True) if a else '', 'number': number.group(1) if number else '',
                    'meta': meta.get_text(' ', strip=True) if meta else '', 'address': addr,
                    'url': 'https://find-and-update.company-information.service.gov.uk' + a['href'] if a else ''})
    pc = (postcode or '').upper().split()[0] if postcode else ''
    for c in out:
        c['same_area'] = bool(pc) and pc in c['address'].upper()
    return out

def hygiene(name, postcode):
    r = requests.get('https://api.ratings.food.gov.uk/Establishments',
                     params={'name': name, 'address': postcode or '', 'pageSize': 10},
                     headers={'x-api-version': '2', 'Accept': 'application/json', 'User-Agent': UA}, timeout=15)
    r.raise_for_status()
    out = []
    for e in r.json().get('establishments', [])[:10]:
        out.append({'name': e.get('BusinessName'), 'type': e.get('BusinessType'), 'rating': e.get('RatingValue'),
                    'date': (e.get('RatingDate') or '')[:10],
                    'address': ', '.join(x for x in [e.get('AddressLine1'), e.get('AddressLine2'), e.get('AddressLine3'), e.get('PostCode')] if x)})
    return out

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('name')
    ap.add_argument('--postcode', default='')
    a = ap.parse_args()
    res = {'name': a.name, 'postcode': a.postcode}
    for key, fn in (('companies', companies), ('hygiene', hygiene)):
        try:
            res[key] = fn(a.name, a.postcode)
        except Exception as e:
            res[key + '_error'] = str(e)
    print(json.dumps(res, ensure_ascii=False, indent=1))

if __name__ == '__main__':
    sys.exit(main())
