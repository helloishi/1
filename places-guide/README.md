# iMPACS front-end prototype

Server-rendered London coffee-shop guide on mock data. One passport record → HTML, JSON-LD, markdown, JSON API, `llms.txt`, sitemap. **Venue names are real; every fact, price, menu and status is illustrative demo data** (stated on pages, in JSON-LD, markdown and `llms.txt`).

```bash
python3 tools/build.py          # writes site/ (no dependencies)
python3 tools/check.py          # links, JSON-LD provenance, markdown/API fidelity, honesty rules, self-test
cd site && python3 -m http.server 8765   # open http://localhost:8765/
ORIGIN=https://example.org python3 tools/build.py   # rewrite every absolute URL
BUILD_ENV=production ORIGIN=https://example.org python3 tools/build.py   # open robots.txt; fails on the placeholder origin
```

- `data/registry.txt` is the source of truth for fields (150 = 145 content + 5 verification fields, 14 groups). `data/field-registry.json` is generated from it. `data/passport.schema.json` is the record contract (external facts require `source`).
- `tools/places_data.py` → mock places (real names, illustrative facts); `tools/build.py` → generator; `tools/check.py` → checks
- **Data collection (MVP):** `data/mvp-form.txt` = what we ask (81 fields, 28 required), `python3 -I tools/make_collector.py` → `collector/index.html` (offline form, outputs a passport JSON), `python3 -I tools/validate_passport.py data/real/*.json [--require-publishable]`, records live in `data/real/`. See `docs/DATA-COLLECTION.md`.
- **Owner signing:** `signing/` (server, cli, page, tests), `tools/verify_attestation.py`; see `docs/SIGNING.md`.
- `assets/style.css` → design tokens from the old Figma file (Inter, #113082 blue, #E93D25 red, #2A2A2A, #F2F2F2, #BBFF16)
- `docs/ARCHITECTURE.md` → decisions with implemented / mocked / planned status, backend link, planned-not-built sections, open questions

Rules: no passport fact means no JSON-LD property; no ratings or third-party reviews; the prototype `robots.txt` disallows everything.
