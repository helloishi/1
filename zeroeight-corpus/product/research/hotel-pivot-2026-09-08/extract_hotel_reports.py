"""Extract the four supplied brochure layouts in column reading order.

Region boundaries are specific to these PDFs; this is not a general PDF parser.
Every source character must be assigned to exactly one region.
"""
from collections import Counter
from pathlib import Path
import hashlib
import json
import logging
import unicodedata
import pdfplumber

logging.getLogger('pdfminer').setLevel(logging.ERROR)
ROOT = Path(__file__).resolve().parents[2] / 'test-cases' / 'hotels'


def top(page, pattern):
    matches = page.search(pattern)
    if not matches:
        raise ValueError(f'Missing layout anchor: {pattern}')
    return matches[0]['top']


def bands(page, page_number):
    width, height = page.width, page.height
    full = [0, width]
    four = [0, 167.6, 298.1, 428.6, width]
    if page_number == 1:
        first_start = top(page, r'\b01\b') - 2
        first_end = top(page, r'\bII\b') - 2
        third_start = top(page, 'OUTSIDE YOUR DOOR') - 2
        dividers = sorted([r for r in page.rects
                           if r['width'] < 2 and r['height'] > 30
                           and r['top'] < third_start < r['bottom']],
                          key=lambda r: r['x0'])
        assert len(dividers) == 2, dividers
        three = [0] + [(r['x0'] + r['x1']) / 2 for r in dividers] + [width]
        third_end = max(r['bottom'] for r in dividers) + 2
        return [(0, first_start, full), (first_start, first_end, four),
                (first_end, third_start, full), (third_start, third_end, three),
                (third_end, height, full)]
    if page.search('Short rounds'):
        return [(0, 155, full), (155, 372, [0, 170, 298, 425, width]),
                (372, 398, full), (398, 531, [0, 212, 382, width]),
                (531, 590, full), (590, 669, four), (669, height, full)]
    return [(0, 164, full), (164, 380, [0, 170, 298, 425, width]),
            (380, 535, [0, 212, 382, width]), (535, height, full)]


def nonspace(text):
    return Counter(c for c in unicodedata.normalize('NFKC', text) if not c.isspace())


def extract(page, page_number):
    pieces, assigned = [], []
    for y0, y1, columns in bands(page, page_number):
        for x0, x1 in zip(columns, columns[1:]):
            def contains(obj):
                if obj['object_type'] != 'char':
                    return False
                return (x0 <= (obj['x0'] + obj['x1']) / 2 < x1
                        and y0 <= (obj['top'] + obj['bottom']) / 2 < y1)
            region = page.filter(contains)
            assigned.extend(id(char) for char in region.chars)
            text = region.extract_text(x_tolerance=3) or ''
            if text.strip():
                pieces.append(text.strip())
    assert len(assigned) == len(page.chars) == len(set(assigned)), 'Character coverage'
    text = '\n\n'.join(pieces)
    source = page.extract_text(x_tolerance=3) or ''
    assert nonspace(source) == nonspace(text), 'Extraction changed non-whitespace characters'
    return text


manifest = []
for path in sorted(ROOT.glob('*.pdf')):
    with pdfplumber.open(path) as document:
        assert len(document.pages) == 2, path.name
        pages = [extract(page, n) for n, page in enumerate(document.pages, 1)]
    preface = (f'# {path.stem}\n\n'
               f'> Текст извлечён из [{path.name}]({path.name}) 2026-09-08 с помощью '
               'pdfplumber. Колонки прочитаны по отдельности, слева направо внутри '
               'каждого смыслового ряда. Проверено сохранение всех не-пробельных '
               'символов извлекаемого текста. Текст не переводился и не редактировался '
               'по смыслу; опечатки оригинала сохранены. QR-коды и графика не преобразованы. '
               'Выводы источника не проверены преобразованием.\n\n')
    body = '\n\n'.join(f'## Страница {n}\n\n{text}' for n, text in enumerate(pages, 1))
    path.with_suffix('.md').write_text(preface + body + '\n')
    manifest.append(dict(file=path.name, pages=len(pages),
                         characters_by_page=[len(text) for text in pages],
                         sha256=hashlib.sha256(path.read_bytes()).hexdigest(),
                         extractor='pdfplumber x_tolerance=3; layout-specific column regions',
                         checked='Every source character assigned once; non-whitespace character multiset preserved on each page.'))
(ROOT / 'extraction-manifest.json').write_text(json.dumps(manifest, indent=2) + '\n')
print(f'Converted {len(manifest)} PDFs; checked all 8 pages for text preservation.')
