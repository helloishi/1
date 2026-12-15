# iMPACS front-end prototype

Server-rendered London coffee-shop guide on mock data. One passport record → HTML, JSON-LD, markdown, JSON API, `llms.txt`, sitemap.

```bash
python3 tools/build.py          # writes site/ (no dependencies)
python3 tools/check.py          # links, JSON-LD, markdown twins, no rating markup
cd site && python3 -m http.server 8765   # open http://localhost:8765/
```

- `data/registry.txt` → field registry (142 fields, 13 groups); `data/passport.schema.json` → record contract
- `tools/places_data.py` → mock places (real names, illustrative facts); `tools/build.py` → generator
- `assets/style.css` → design tokens from the old Figma file (Inter, #113082 blue, #E93D25 red, #2A2A2A, #F2F2F2, #BBFF16)
- `docs/ARCHITECTURE.md` → decisions, backend link, signature flow, open questions

All facts, hours, prices and statuses are demo data, not statements by the venues.
