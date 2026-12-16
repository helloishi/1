#!/usr/bin/env python3
"""Pack a real screenshot into a small journal document for the app (08 Icebreaker).

A journal document cannot be larger than 262,144 bytes, so screenshots never go inside research/<venue_id>.
They live in their own documents: shots/<venue_id>_gem (Gemini answer) and shots/<venue_id>_site (their website).
This tool shrinks the picture until the whole document is safely under the limit and writes the JSON to send with
ArtifactData `set` (file_path). Write the shots/ document FIRST, then the flag in research/<venue_id>.

Usage:  python3 -I shot_doc.py <image> <venue_id> gem|site --out <file.json> [--q "<question as asked>"] [--at 2026-12-04]
Prints JSON {ok, doc_id, bytes, width, quality, out}.
"""
import argparse, base64, datetime, io, json, sys
from PIL import Image

LIMIT = 200_000  # bytes of base64; the hard limit for the whole document is 262,144

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('image'); ap.add_argument('venue_id'); ap.add_argument('kind', choices=['gem', 'site'])
    ap.add_argument('--out', required=True); ap.add_argument('--q', default=''); ap.add_argument('--at', default=datetime.date.today().isoformat())
    a = ap.parse_args()
    im = Image.open(a.image).convert('RGB')
    best = None
    for width in (1100, 1000, 900, 800, 700, 600):
        w = min(width, im.size[0]); r = im.resize((w, round(im.size[1] * w / im.size[0])), Image.LANCZOS)
        for q in (80, 72, 64):
            buf = io.BytesIO(); r.save(buf, 'JPEG', quality=q, optimize=True)
            b64 = base64.b64encode(buf.getvalue()).decode()
            if len(b64) <= LIMIT:
                best = (b64, w, q); break
        if best:
            break
    if not best:
        print(json.dumps({'ok': False, 'error': 'picture too large even at 600 px: crop it to the question and the answer'})); return 1
    doc = {'data': 'data:image/jpeg;base64,' + best[0], 'at': a.at, 'who': 'Gemini' if a.kind == 'gem' else 'Website', 'q': a.q, 'venue_id': a.venue_id}
    with open(a.out, 'w', encoding='utf-8') as f:
        json.dump(doc, f)
    print(json.dumps({'ok': True, 'doc_id': f'{a.venue_id}_{a.kind}', 'bytes': len(json.dumps(doc)), 'width': best[1], 'quality': best[2], 'out': a.out}))

if __name__ == '__main__':
    sys.exit(main())
