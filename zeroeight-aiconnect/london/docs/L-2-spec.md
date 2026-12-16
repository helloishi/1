# L-2a build spec — London Through AI Eyes (frontend)

19 Nov 2026 · build L-2a · project `/Users/hereiam/dev/AICONNECT/london/` · deployed later under `/ai-connect/london/`

Revision 1, 19 Nov 2026 (lead): written from the L-2a scope and decisions of 19 Nov 2026 and checked line by line against the code as built at the end of L-1 (README of 19 Nov, 12:12), contract 1.6.0 and the TZ. Every path below was read; a line number is the line as it stands before L-2a.

Revision 2, 20 Nov 2026: three reviews (fidelity, implementability, cartography and UX) applied, each finding checked first against the code, the L-1 build, contract 1.6.0 and the TZ. Changed: the pmtiles audit and the §12 checks use measured numbers (pmtiles keeps one `createObjectURL` in its never-called `leafletRasterLayer`; MapLibre already has three; pmtiles is 8.3 KB gzip) and a JS budget the build report can show; the `Question` picker is mounted once, above the tab body, so it never remounts; `Show {date} only` appears only on a non-empty `Asked on …` line (O-48 now open); option B works over every known model; the `llm` check reads the cache inside the check; `modelChoice.ts` moves to `state/`; rings get their data on `ready`, labels along the ring and corrected sizes; tiled street labels put A-roads before minor streets; tiled boroughs at full detail; `Display` sits in the map's control row, with defined switch, chip, closing and Escape rules; the combobox's Enter, auto-activation and `Whole London` rules fixed; the not-asked focus ring, focus order, hit area and dimming; nearest landmarks leave out business points; owner and lead attributions corrected (O-1, O-8, O-19, O-20, O-27 are the lead's); every style the TZ does not give is marked PROPOSED (O-54); several done-checks made runnable on the mock; file ownership fixed (G4/G5, D2/D3, U1). Decisions of 19 Nov that the reviews question are kept and listed for the lead in §11.

Revision 3, 20 Nov 2026 (lead, before the build): the §11 rows R-1 to R-14 and O-53, O-55 are resolved as follows, and **where a resolution below differs from a section's text, the resolution wins** (the closing docs step brings the sections in line):
- **Accepted as the review proposed:** R-1 (`RINGS_MIN_ZOOM = 13`), R-2 (count only landmarks drawn with a label; containment only when the shorter name has two or more words), R-4 (archive header timeout 2 s), R-5 (fetch `/questions` beside `/points`, draw landmarks when both settle, at most 1.5 s after `/points`), R-6 (tunnels from z12 at surface weight and opacity with a `[3, 2]` dash), R-7 (fallback: B-road labels under A-road labels), R-8 (`No landmarks yet` only when the district has no `/points` row; `None on the map` when it has rows but none placed), R-9 (`{title} · No landmarks yet` / `None on the map` in the line above the map), R-10 (`{lead}` = `Pick a landmark to see who AI names there`), R-11 (the review's Display explanations), R-13 (O-53 agreed: hidden in those two cases unless `q` is set), R-14 (`pbf` 5.1.2 pinned).
- **R-12:** O-8, O-20 (fractions and the small-sample style on) are **the owner's** decisions of 19 Nov («давай … сделаем вторую часть L2, вместе с тем что ты сказал», answering the lead's list that named them); O-27 is superseded by the owner's dropdown decision of 19 Nov.
- **R-3 kept as decided:** station names are text only, no symbol (a mark would compete with the future `Not asked yet` dots and place dots); the owner judges it on staging.
- **O-55 accepted for the tiled renderer:** `roads-main` 0.5 px at z13 → 1 px at z15 → 1.5 px at z17; `roads-b` 0.5 → 0.75 → 1 px; minor and small streets 0.5 px. The fallback keeps L-1's weights.

Revision 4, 21 Nov 2026 (as built; the closing docs step D4): the section text now agrees with Revision 3 and with the build as made, so **the sections are again the reference**; text marked "as built" records where the build departs from the plan and why. Changed, in short:
- **Revision 3 carried into the sections:** rings from z13 (§1.3, §2.9, §8, §12); the 2 s header timeout (§3.7, §8, §12); `/questions` beside `/points` with the 1.5 s wait (§1.3, §1.4, §2.10, §8); the R-2 hide rule (§3.10); R-6 tunnels (§1.3, §3.9); R-7 fallback label order (§1.5, §3.7, §3.9, O-52); the R-8/R-9 words in one helper, `features/filters/emptyDistrict.ts` (§2.5.2, §2.6, §5, §8); the R-10 lead (§2.6, §5); the R-11 explanations plus `display.explain.railSimple` for the fallback, whose map has no station names (§2.8, §5); R-12 attributions, R-13 and R-14 (§1.5, §2.2, §11); O-55 weights (§3.9).
- **Water names (a step D5 added by the lead):** the size rule could not make them "few and quiet" (OS marks most brooks "Large" and gives six Regent's Canal points the name "Grand Union Canal" too), so each label now carries a first zoom set at build time: main rivers and canals from z12, the rest from z14, a name never twice on one 1600×984 screen, one name per spot, and variable anchors so a colliding label moves beside its point (§3.5, §3.9 row 15, §3.11). The known trade-off: about one view in three can miss a river (§3.11).
- **Choices of the builders, kept:** the Places headers wrap in a fixed 6.5em box (a cell width does not hold in auto table layout, §2.1); the combobox calls `onChoose` for every choice and re-selects its text (§2.5.1); the narrow panel overlay also closes on a dropdown choice that leaves the URL unchanged (an explicit `onChoice`) and when focus leaves it (§1.4, §2.5.2); the header `Model` switch reads the drawer's chain one render late, so on a direct link it never jumps the start-up lists in the request queue, and shows only with a non-empty facet (§2.4); `Add {model}` way-outs under option B, and no way-out that brings 0 (§2.4, PROPOSED); a new stacking layer `--z-map-controls` (2; drawer 3, panel overlay 4) so the signed-out card never covers the Display popover, the popover's height measured from its own row and kept at its tallest while open (§1.4, §2.8, §6); the selected plaque's own focus ring, `landmark-selected-focus` (§1.4, §3.9); the header line announced only when it changes, the loading text bridged over short gaps (§2.3, §2.6); the glyph build writes nothing unless all three merged ranges check out (§3.12); the geo build stages, checks, then publishes (§3.2).
- **With Landmarks off,** the station hide rule counts only the selected landmark, so a station that is the selection is never named twice (the lead's decision of 21 Nov; §2.8, §3.10).
- **Measured, not estimated:** the archive (32.6 MB, 8,990 tiles, leaf directories), the label files, every budget of §3.13, the release growth (about 33 MB, §3.15, D-1), and the first-map timing in §1.3.
- **§11** now lists what is still open: the owner's PROPOSED words and styles, O-3, O-33, O-34/O-48, O-44, O-46, O-49, O-51, O-52, O-54, and the items found after the build (map-3 and others); O-50, O-53 and O-55 moved to "taken by the lead".

L-2a is "everything L-2 can do on contract 1.6.0". The owner, verbatim: «сделаем все что мы можем сделать в рамках существующего контракта», «не торопясь, грамотно и цельно». L-2b (place dots, lines to places, cells, plaque numbers, language) waits for the new contract (№1, №2, №3); the owner works on that contract after L-2a.

This is the one document L-2a is built from. **`docs/L-1-spec.md` stays binding for everything this document does not change.** Where the two differ, this one wins, and §1.4 lists every such place. It quotes every word and rule it needs, so implementers need not reopen the TZ.

**Sources, in order of authority**

1. Backend contract 1.6.0: `ai-connect/zeroeight-api-air-v1-contract-1.6.0-202611172100.txt`, cited as `c:LINE`. It is the source of truth: «Контракт – источник правды… Никаких перемен и добавлений, замен на свое усмотрение… Это строго.»
2. TZ: `ai-connect/London-Through-AI-Eyes-TZ.md`, cited as `t:LINE`. Within the TZ, §18.11 overrides §18, which overrides §17, which overrides §1–16.
3. The owner's decisions: 18 Nov 2026 (the L-1 brief, no mock data of any kind) and 19 Nov 2026 (the L-2a scope, including the Neighbourhood dropdown, fractions and the small-sample style: Revision 3 R-12, §11).
4. The lead's L-2a decisions of 19 Nov 2026. Each is reversible and listed in §11 as "taken by the lead".
5. `docs/L-1-spec.md`, cited as `L1 §N`, for everything this document leaves as it is.

The working papers behind this document (requirements, the basemap probe, a five-persona critique) disagreed in places; item 4 decided, and §1.5 lists each conflict with its resolution.

**Markers used below**

- `№N` is backend request N in TZ §15 (t:1229–1246).
- `B-N` is a backend question (L1 §10). L-2a re-raises B-7 and adds B-16 and B-17 (§10).
- `D-N` is a question for the server team (D-1, §10).
- `O-N` is an owner decision (L1 §11). L-2a closes some, uses O-35 to O-46 as the L-2 requirements numbered them (most now taken by the lead, O-44 and O-46 still open), and adds O-47 to O-55 (§11).
- `PROPOSED` marks words or a style the TZ does not give: a short, plain proposal, marked `PROPOSED (needs owner)` in `src/copy/en.ts` (words) or next to its constant (styles), and listed in §5, §6 and §11. Bracket keys never reach the screen.
- `[G1]`, `[U3]`, `[D2]` name the step of §9 that builds a thing.
- `L-2b` and `L-3` are later builds.

---

## 0. Ground rules

L1 §0 applies unchanged: contract first; a separate project (never modify `ai-connect/`, `mock/`, `tests/` or `releases/`); requests only to `/api/air/v1/*` and `/ai-connect/*`; nothing stored in the browser except the `air_jwt` cookie, which London reads and clears only on `Sign out`; the cookie scope left alone; the CSP; local only (never call staging-ze.website or zeroeight.app); British English with no Oxford comma; admin mode. L1 §8 applies unchanged: no demo, mock, sample or fallback data. L1 §9.3–§9.4 apply unchanged: one job per file, components next to their `.module.css`, no `style` attribute, every string in `src/copy/en.ts`, contract field names only in `api/mapAdapter.ts` and `api/endpoints.ts`, URL changes only through `state/urlActions.ts` and `features/landmark/state/drawerActions.ts`, and no lint rule is weakened.

What L-2a adds or changes:

### 0.1 One new runtime library, `pmtiles` 4.5.0, audited

`pmtiles` reads the basemap archive in the browser (§3.7). Its source was read in full on 19 Nov 2026 (the basemap probe):

- **Storage:** no `caches`, `indexedDB`, `localStorage` or `sessionStorage`. Its header and directory caches are in-memory `Map`s.
- **CSP:** no `eval`, no `new Function`, no workers.
- **Blob URLs:** `Blob` and `createObjectURL` appear only in `leafletRasterLayer`, which London never calls. **It is not tree-shaken:** pmtiles' ESM build defines it through a top-level `Object.defineProperty` helper call, which a bundler cannot treat as pure, and its `package.json` has no `sideEffects` field. Measured on 19–20 Nov 2026: a Vite 8.3.8 build of `{ PMTiles, Protocol, TileType }` keeps exactly one `createObjectURL` and one `GridLayer`, both inside `leafletRasterLayer`, and no `new Worker`, `eval(`, `new Function` or storage API. It cannot run: it needs a global Leaflet `L` and an explicit call, and the CSP's `img-src 'self' data:` would block a `blob:` image anyway.
- **Decompression:** `DecompressionStream('gzip')`, falling back to `fflate`'s synchronous `decompressSync`. fflate's blob-worker code sits only in its async API, which pmtiles does not use.
- **Requests:** `fetch(url, { headers: { range }, cache, credentials })` to the archive's own URL, which is ours (`/ai-connect/london/geo/…`), so `connect-src 'self'` suffices. On Chrome for Windows it sets `cache: 'no-store'` (a workaround for a Chrome bug), so tiles are not HTTP-cached there.

The lint bans on `fetch` and storage apply to `src/` and cannot see inside dependencies (L1 §9.4, last item). So the audit is re-checked on the built output before L-2a is called done (§12), against the L-1 build of 19 Nov 12:12 as the baseline. MapLibre itself already contains some of the strings; its paths were not reached in L-1, whose CSP check found no violation:

| Chunk | `createObjectURL` | `GridLayer` | `Worker(` | `eval(` | `caches.`, `indexedDB`, `localStorage`, `sessionStorage`, `serviceWorker`, `new Function` |
|---|---|---|---|---|---|
| `MapView-*.js` (MapLibre and the map code), L-1 | 3 (MapLibre's blob worker and image paths) | 0 | 2 (MapLibre) | 0 | 0 |
| `MapView-*.js`, L-2a with pmtiles | **4** (+1 in `leafletRasterLayer`) | **1** (in `leafletRasterLayer`) | 2 | 0 | 0 |
| `maplibre-gl-worker-*.js` | 1 | 0 | 0 | 1 (MapLibre) | 0 |
| `index-*.js` and every other chunk | 0 | 0 | 0 | 0 | 0 |

Any other count fails the check. The L1 §6.7 DevTools checks must also pass. `pmtiles` is, after MapLibre, the second library that requests our static files itself; both request only `/ai-connect/london/…`.

### 0.2 HTTP Range is now required for the archive

The archive is one file read by byte ranges. The server must answer `Range: bytes=…` with `206 Partial Content` and a `Content-Range` header, and must not gzip the file (its tiles are gzipped inside). If it answers `200` with the whole body, the pmtiles client aborts and throws; London then draws the L-1 map unchanged (§3.7), with one `console.warn` and no banner. Vite's dev server and `vite preview` serve `public/` through sirv, which answers Range with 206 and 416. Two local artefacts are not server faults: `vite preview` gzips the 206 answers for `.pmtiles` when the client asks for gzip (sirv sends an empty `Content-Type` for the unknown extension, and Vite's compression middleware treats that as text), so `curl --compressed` and Node's `fetch` get `Content-Encoding: gzip` and no `Content-Length`; Chrome sends `Accept-Encoding: identity` with Range requests (checked 20 Nov 2026), so the browser gets a plain 206 with its length, and pmtiles would accept a 206 without a length anyway (it checks the length only on a 200). And a missing file gets Vite's SPA fallback, `index.html` with status 200, because `fetch` sends `Accept: */*` (§3.16). Staging is the server team's question D-1 (§10); the owner runs the curl check of §3.15 (London never contacts staging).

### 0.3 Requests and static files

The request allowlist does not change. New static files, all under `/ai-connect/london/geo/` or `/ai-connect/london/fonts/`: `london-<sha8>.pmtiles`, `stations.geojson`, `water-labels.geojson`, the three rebuilt glyph ranges `Noto Sans {Regular,Medium,SemiBold}/8704-8959.pbf` and `fonts/OFL-NotoSansMath.txt`. In tiled mode the L-1 geometry GeoJSON files are not requested at all; only the label files are.

### 0.4 Storage

Unchanged: TanStack Query memory only, no persister; no browser storage of any kind; the archive's header and directories live in pmtiles' in-memory caches for the page's life. The Display popover's open state and the dropdowns' typed text live in component memory, like About (L1 O-31); everything else lives in the URL.

### 0.5 Build-time downloads

The basemap build reuses the OS and ONS cache of L-1 and downloads nothing new from OS: OpenMap Local, Open Greenspace and Open Roads are already cached for the four grid squares (`GEO_CACHE`, §3.2). The glyph build downloads one more OFL font, Noto Sans Math, from the Noto project's official GitHub release, checked by MD5 (§3.12). Both are build-time only; the browser never contacts them.

### 0.6 "Not asked yet" is a computation over contract data

Drawing landmarks with no geo question as `Not asked yet` (§2.10) and listing the nearest landmarks with questions use only `/points` (c:85-93) and `/questions` (c:104-111, c:539). Nothing is invented; a landmark that has questions is never called "asked" (a question without answers is possible). If `/questions` is scoped to the signed-in company, a landmark can look not asked only because another account owns its questions: B-7 (§10).

### 0.7 Chunks

`src/map/frame.ts`, `src/map/useGeoFrame.ts`, `src/map/useLandmarkPlacement.ts` and `src/map/style/basemapSources.ts` are imported by the left panel and the drawer, which load in the main chunk. They must never import `maplibre-gl` or `pmtiles`, or MapLibre leaves its own chunk (t:937). `src/map/archive.ts`, which imports both, is imported only by files of the map chunk.

### 0.8 Two tracks, one working tree

L-2a is built by two tracks in parallel in one tree, then one closing track (§9). Each step owns a list of files; nobody edits a file another running step owns. A check that fails in a file the other track owns is not yours to fix: wait for that step to settle and run the check again. While both tracks run:

- type-check with `npx tsc -p tsconfig.app.json --noEmit --incremental false` (and the same for `tsconfig.node.json`), not `npm run typecheck`: `tsc -b` writes `node_modules/.tmp/*.tsbuildinfo`, which both tracks would write at once. `npm run lint` is read-only;
- build into your own folder (`npx vite build --outDir <scratchpad>/dist-g` or `dist-u`), so the two tracks never overwrite each other's `dist/`;
- while G3 runs `geo:build`, Track U does not judge map checks: the build replaces files in `public/geo/` that U's dev server reads (each file is written under a temporary name and renamed into place, §3.2, so a reader never sees half a file).

---

## 1. Scope of L-2a

### 1.1 In L-2a (live, on contract 1.6.0)

| # | Item | Data | Section | Step |
|---|---|---|---|---|
| 1 | Fractions on: `PLACES_FRACTIONS = true`, the Places header layout fix, the mixed-question note | loaded answers and mentions | §2.1 | U3 |
| 2 | One `Question` dropdown at the top of the Places and Answers tabs; it replaces the Answers question chips | `/questions`, `/responses` | §2.2 | U3 |
| 3 | `Show {date} only` at the end of the `Asked on …` line | `/responses` `created_at` | §2.3 | U3 |
| 4 | The header `Model` switch (option B), the Answers model chips on the same rule, the `llm` check widened (F6), and one note under Period | `/llms`, `/responses` | §2.4 | U1 (note), U4 |
| 5 | The Neighbourhood dropdown, a generic filter combobox in `src/ui/`, landmark counts per row | `/districts`, `/points` | §2.5 | U1 |
| 6 | The line above the map: lead, neighbourhood, models, period, loading, `Reset filters` | `/districts`, `/llms` | §2.6 | U2 |
| 7 | Search words: placeholder and no-results text | — | §2.7 | U1 |
| 8 | The `Display` popover: five rows on 1.6.0; `layers` and `ring` wired | URL only | §2.8 | D2 |
| 9 | Walking-distance rings, and the `≈` glyph in the map fonts | `/points` lat/lng | §2.9 | D3 (rings), G2 (glyph) |
| 10 | `Not asked yet` on the map, the not-asked drawer's nearest landmarks with questions, search order | `/points`, `/questions` | §2.10 | U5 |
| 11 | The full basemap: one PMTiles archive (all streets, buildings, full-detail water, parks, boroughs and rail), station names with a hide rule, water names, the L-1 map as fallback | static OGL files | §3 | G1–G6 |

### 1.2 Out of L-2a

Everything L1 §1.2 lists as out stays out, except the items now in §1.1 (the full basemap, `Display`, the header `Model` switch, `Walking distance`, fractions, the four-state rule's `Not asked yet` part). The owner's list of what L-2a leaves for later, each with what it waits for:

| Item | What it needs | Refs |
|---|---|---|
| `Split by: Model` in the Places tab | No backend request: room. A 400 px drawer cannot hold a total plus per-model columns; it comes with `Expand table` (L-3) | t:461, t:1370 |
| `Copy link`, `Copy table`, `Cite` | `Copy link` can be built now but is L-3 by the owner's list; the TZ form also wants `rev` (B-17), language codes (№2, O-4) and model codes (B-13, O-2). `Cite` also needs a method version and public mode (№6) | t:293, t:1393-1394 |
| Keys `/`, `J`, `K` | L-3 (P3) | t:899, t:1918 |
| `Near me` | L-3 with the phone layout; its icon is outside the TZ set | t:261, t:1516 |
| Phone layout, print, `Map \| List` | L-3 | t:885-893, t:875-883, t:237 |
| Borough filter (`More filters → Boroughs`) by point-in-polygon on our ONS layer | B-16 first: if `/districts` already holds the 33 boroughs, a `borough` filter would duplicate `hood`; `borough_code` on points is the TZ's own request | t:162, t:268, t:305 |
| Legend | Its entries need №1, №3 or the asked status; only the ring entry (t:868) would be true now | t:857-873 |
| Place category column (`Hotel`, `Cafe`) | `GET /categories` exists (c:182) and mentions carry `recognized.air_category_id` (c:865), but the TZ shows place type with №1 (place card, L-3); the backend should first confirm that recognised categories are reliable | t:471, c:286-302 |
| `Nearby:` line in every drawer | The TZ form lists landmarks "where we asked" within 2 km, which needs the asked status (№3) | t:457, t:1778, t:1845 |
| `Missing here` | №2 and №3 | t:462 |
| `Compare` | №3 (`run_kind`, noise from stability runs) and 24 answers per side | t:240, t:1840 |
| OS district names (`NamedPlace` populated places: Soho, Mayfair…) | Would clash with the editorial neighbourhoods of №7, and OS lacks Covent Garden and Chinatown | t:349, t:391, t:2072 |
| `Plaque number`, `Places per landmark`, `Colour dots by`, `Distance from` and the toggles `Places AI named`, `Where AI points`, `Lines to places`, `Coverage`, `Neighbourhood outlines` | №1, №3, №7 (hidden in `Display`, §2.8) | t:250-252 |

### 1.3 Deviations from the TZ, decided for L-2a

| TZ says | L-2a does | Why |
|---|---|---|
| Neighbourhood: 6 chips with the most answers, the rest in `+24 more` (t:264, t:1435, t:1995 decision 14, t:2089) | A dropdown with type-to-filter: `Whole London`, then every titled district A–Z with its count of landmarks on the map (§2.5) | The owner, 19 Nov 2026 (Revision 3 R-12; it supersedes O-27). "Most answers" needs №3; the count of placed landmarks is the honest signal 1.6.0 can give |
| Answers filters: model, language, question, check (t:464, t:1450), as chips | Model chips stay (option B, §2.4); the question chips are replaced by the `Question` dropdown shared with Places (§2.2) | Lead (O-47). A wall of full-sentence chips was the drawer's most cluttered element, and Places needed a question control once fractions were on. Several questions at once stay possible through the Questions tab |
| `/questions` is fetched on the first landmark click (t:1200) | Fetched once at start-up beside `/points`, under the same cache key the drawer uses; the landmarks are first drawn when both have settled, at most 1.5 s after `/points` (§2.10, Revision 3 R-5) | To draw `Not asked yet` before any click (t:1358), without plaques turning into dots a moment later. Still one call per session |
| `Not asked yet` = not asked in any check (t:376, t:1752) | `Not asked yet` = the landmark has no geo question; every other landmark stays the neutral L-1 plaque and is never called "asked" | The asked status needs №3. A landmark with no question was certainly never asked (B-7 caveat, §0.6) |
| `Nearest landmark we asked at`, three nearest with distance (t:467, t:1659) | `Nearest landmarks with questions:` the three nearest landmarks that have a geo question, straight-line distance (§2.10) | "We asked at" overclaims without each landmark's answers (№3). Words PROPOSED |
| `Model`: segments (t:239) | Chips with a tick, multiple choice (t:1431, t:1524) | §17 wins over §5 |
| `Model` "visible from day one" (t:239, t:80, decision 32) | Shown only while a drawer is open with its chain loaded and at least two models listed, or `llm` set (§2.4) | On 1.6.0 it filters only the drawer; with the drawer closed it would be a dead control (L1 §2.2). "From day one" is about no 30-day quarantine, which holds |
| Search placeholder `Search a station or business` (t:261); no-results text with city totals (t:1660) | `Search a station or landmark`; `No landmark or neighbourhood matches “{query}”.` (§2.7) | Business search is impossible on 1.6.0 (L1 §1.2, O-19); the TZ text needs №3. Both PROPOSED |
| `Display`: every toggle shown, each with a sample and a line (t:249-253, t:1363, t:1767) | Five rows: `Walking distance`, `Landmarks`, `Streets`, `Tube & rail`, `Boroughs`; the rest hidden, their URL tokens kept (§2.8) | No dead controls (L1 §2.2, §8). The TZ's own fallback for missing data is absence (t:1051-1063) |
| Rings at L3, z16–18 (t:351, t:1546) | Rings from z13 (`RINGS_MIN_ZOOM`, Revision 3 R-1) | Rings must show when a landmark is selected (t:230, t:1076), and the camera lands at z15–17 (t:353; `map/cameraConstants.ts:14`), where the default rings are mostly off-screen; at z13–14 they fit the map (§2.9) |
| Ring words `≈3 / 6 / 12 / 25 min walk` (t:414) | `≈ 3 min`, `≈ 6 min`, `≈ 12 min`, `≈ 25 min` | The short form is §17 (t:1443) and the legend line (t:868); the numbers are t:414's, kept verbatim although 12.5 rounds to 12 and 2.5 to 3 |
| One `london.pmtiles` built with tippecanoe and served from `/ai-connect/geo/` (t:342, t:928, t:1288-1289, t:1564) | `london-<sha8>.pmtiles` built in pure Node (geojson-vt, vt-pbf, our writer), served from `/ai-connect/london/geo/`, with the L-1 GeoJSON map as fallback (§3) | tippecanoe cannot be installed here (`scripts/geo/README.md`, "Gaps and decisions" 2); the base path is one setting (O-11); the content hash in the name defeats stale caches |
| Rail from z12 by line type: Underground solid, Overground double, Elizabeth line 2 px, DLR dashed, National Rail with ticks; names on hover (t:337, t:1554) | z9–11 one neutral style, as L-1; from z12 tunnels dashed `[3, 2]` at the surface weight and opacity (Revision 3 R-6), surface track unchanged; no line names (§3.9) | OGL data has no line identity (O-15 closed: OS/ONS only). Tunnel or surface is the only honest split |
| Base layers: no water names (t:332-340) | River and canal names from OS NamedPlace `Hydrography`: the main rivers and canals from z12, every other name from z14, a name never twice on one screen (§3.11) | Lead (O-45). Orientation along the Thames and canals; they cannot be mistaken for places or neighbourhoods |
| Label priority by `symbol-sort-key` only (t:1561) | Plus a hide rule: a station label disappears next to a landmark (§3.10) | A station that is also a `/points` landmark would otherwise be named twice, possibly once in Russian (c:532) |

**Measured: the first map of all London (§12, last item; 21 Nov 2026).** The L1 §6.2 profile: Chrome's "Fast 4G" preset (165 ms latency, 8.1 Mbit/s down) on the page and its workers, CPU 4× slower, cache off, the production build served gzip-compressed with the site's CSP (a production-like server: gzip on text, JSON, GeoJSON and glyphs, never on `.pmtiles`, single-range 206), signed in as company 2 on the mock, a 1440×900 window, three runs per case in a fresh browser context; the median, with the range. Times are the page's own clock from the navigation start: "map complete" is MapLibre's first `idle` (every basemap tile and label file loaded and drawn, the landmarks drawn); "landmarks" is when the first landmark is on the map. Headless Chrome, drawing with the Mac's GPU (ANGLE Metal, Apple M2); the same runs on the CPU renderer (SwiftShader), an upper bound, in brackets.

| Case | Renderer | Archive warning | Landmarks drawn | Basemap requests done | Map complete | Basemap bytes | Budget (t:1317) |
|---|---|---|---|---|---|---|---|
| Archive served (206) | tiled | — | 1.86 s | 2.30 s | **2.34 s** (2.34–2.38) [2.67 s] | 205 KB | within 2.5 s |
| Archive missing (404) | fallback | 1.37 s | 1.81 s | 2.56 s | **2.69 s** (2.64–2.69) [2.72 s] | 612 KB | 0.19 s over: the L-1 map's 604 KB, plus the 404 |
| Archive header held 4.5 s (the 2 s timeout, Revision 3 R-4) | fallback | 3.21 s | 3.66 s | 4.40 s | **4.54 s** (4.54–4.56) [4.67 s] | 612 KB | over: the 2 s wait plus the fallback |
| The §12 custom profile: every request 2.1 s latency | fallback | 9.00 s | 11.37 s | 15.63 s | **15.69 s** (15.67–15.70) [15.87 s] | 629 KB | over by design: each of about seven sequential steps (page, script, manifest, archive header, label and GeoJSON files) waits 2.1 s |

So the tiled renderer meets the 2.5 s budget on the profile; the fallback map, the L-1 map, still misses it by about 0.2 s, as L-1's 604 KB first view already suggested (L1 §1.3). In the header-timeout case no banner shows, exactly one `console.warn` is written, and the map is whole about 1.3 s after the warning.

### 1.4 Changes to the L-1 spec

| L-1 spec | L-2a | Where |
|---|---|---|
| §1.3: one GeoJSON file per simple layer; the per-view budget missed (604 KB at z9) | One archive for all geometry, 205 KB for the first view on a gzip server (measured); the GeoJSON files stay as fallback | §3 |
| §2.2 header: "no dead controls are rendered" in the switch slots | The `Model` switch renders in the `switches` slot under the rule of §2.4 | §2.4 |
| §2.2 left panel item 3: placeholder `Search a station or business`, `No landmarks found.` | New words | §2.7 |
| §2.2 left panel item 4 | One note under the Period row | §2.4 |
| §2.2 left panel item 5: chips, six visible, `+{n} more` | The dropdown | §2.5 |
| §2.2 line above the map: the period part and the loading text | Lead, neighbourhood, models, period, loading | §2.6 |
| §2.2 drawer header | `Show {date} only` after `Asked on …` | §2.3 |
| §2.2 Places tab: `PLACES_FRACTIONS = false` | `true`; header layout fix; the mixed-question note; the `Question` dropdown above | §2.1, §2.2 |
| §2.2 Answers tab: model chips (option A) and question chips | Model chips on option B; the question chips replaced by the dropdown | §2.2, §2.4 |
| §2.2 not-asked drawer: the sentence alone | Plus the nearest landmarks with questions | §2.10 |
| §4.2: `layers` and `ring` kept | Wired | §4 |
| §5.2: `/questions` on the first click | At start-up, beside `/points` (Revision 3 R-5) | §2.10 |
| §5.2: `/llms` with the first drawer | Also when `llm` is set, for the line above the map (`useModels(llm.length > 0)`); still at most once per session | §2.6 |
| §6.2–§6.3: the basemap files and layers | The archive, the layer table of §3.9 | §3 |
| §6.4: one neutral plaque for all (O-1 option A) | Option B: `Not asked yet` dots and rings in their own source. The selected plaque gets its own focus ring: layer `landmark-selected-focus` on `landmark-selected`, between the selected plaque and its label, icon `plaque-selected-focus` (34 px: the 2 px `--focus` ring with a 2 px gap around the 26 px plaque, t:1509), opacity by the feature state `focus`; in no Display group | §2.10 |
| §6.8: the focus list holds the single plaques in view | Plaques first, then the not-asked rings in view from z14; the canvas's own focus ring is drawn inside it (`outline-offset: -2px`) | §2.10 |
| §2.3: the narrow-width overlay closes with `×`, `Esc` or a choice of landmark or neighbourhood | Also on any choice in the Neighbourhood dropdown, one that leaves the URL unchanged included, and whenever focus leaves the overlay (focus stays where it went; a click on the map, the drawer or a map button counts) | §2.5.2 |
| The stacking tokens of `tokens.css` (L-1 README, "Styles"): `--z-map-overlay` 1 (banner, controls, tooltip, messages), `--z-drawer` 2, `--z-panel-overlay` 3 | `--z-map-overlay` 1 (banner, tooltip, centred messages), `--z-map-controls` 2 (the control corner with `Display`), `--z-drawer` 3, `--z-panel-overlay` 4 | §2.8, §6 |
| §9.2: folder layout | New files listed per step | §9 |
| §11 O-1, O-8, O-19, O-20, O-24, O-27 | Closed or superseded | §11 |

### 1.5 Conflicts between the working papers, and how they were resolved

| Conflict | Resolution |
|---|---|
| The critique put rings on the "later" list (without place dots they only repeat the scale bar); the scope puts them in | In (item 9); the explanation line says what they are (§2.8) |
| The critique removed the Answers model chips once the header switch ships; the scope keeps them | Kept, on the same rule and the same action as the header (§2.4) |
| The critique's dropdown read `Question: All 6 questions ▾` and its note `Pick one to compare like with like.` | The TZ's `All questions` (t:1759) and `Pick a question to compare like with like.` (§2.1, §2.2) |
| The critique's line above the map showed `Camden · 14 landmarks`; the scope shows the title only | Title only (§2.6) |
| The requirements said "no joining by name or distance" for station labels; the critique hid them within 150 m and kept a station tick; the basemap probe proposed 120 m, or 600 m with a matching name, and no symbol | The basemap probe's rule, with no symbol, ignoring business points (§3.10) |
| The requirements kept the GeoJSON layers for z9–13 and added three tile layers; the basemap probe moved all geometry into the archive | All geometry in the archive (§3) |
| The basemap probe's label files were "used by both renderers"; the scope keeps the fallback "unchanged" | The fallback is the L-1 map: no buildings, no station or water names (§3.7); its one change is that B-road labels sit under A-road labels (Revision 3 R-7) |
| The scope says rail tunnels from z12 are "dashed lighter as L-1 does"; L-1 draws tunnels exactly like surface track at every zoom (`map/style/basemap.ts:153-162`, L1 §6.3 row 8) | z9–11 one style; from z12 the tiled renderer draws tunnels dashed `[3, 2]` at the surface weight and opacity (Revision 3 R-6: at 30 % the central Tube network nearly vanished); the fallback stays L-1 (§3.9, O-50) |
| The basemap probe's build check caps a tile at 64 KB, but the same probe estimates the z9 tile over central London at about 77 KB | The cap is 128 KB (§3.6) |
| The scope asks to "first check whether the Noto Sans source has U+2248" | Checked while writing this spec: the three `NotoSans-*.ttf` of release v2.015 in the cache have no U+2248 (their cmap has U+2212); `8704-8959.pbf` holds only U+2212. So the glyph is merged from Noto Sans Math (§3.12) |
| The requirements' `rail` explanation `Railway lines, without operator colours.` while station names now belong to `Tube & rail` | Superseded by Revision 3 R-11: two rail lines, `Rail and Tube lines, with station names when you zoom in.` on the tiled map and `Rail and Tube lines.` on the fallback, which has no station names (§2.8) |
| The lead's scope puts one `Question` control "at the top of the Places and Answers tabs"; a landmark with one geo question, or with no answers in the period, would get a control that changes nothing (L1 §2.2: no dead controls) | Revision 2: hidden in those two cases unless `q` is set, shown in every other (the table, the skeleton, the empty intersection). A deviation from the scope's wording, agreed by the lead (Revision 3 R-13, O-53) |
| The basemap probe kept the tile boroughs at L-1's 15 m; the lead's scope says "water/parks/boroughs in tiles at full detail" | Revision 2: the lead's scope. Tile boroughs at ONS BFE's full resolution (§3.3); the fallback `boroughs.geojson` stays 15 m |
| §7 pins `pbf` 5.1.2 directly, which the lead's list of pins (`pmtiles`, `@maplibre/geojson-vt`, `@maplibre/vt-pbf`) does not name | Kept: the glyph merge imports `pbf` itself, and importing a package only present as another's dependency is fragile. It is build-only and already in the tree at that version. Confirmed by the lead (Revision 3 R-14) |

---

## 2. The UI items

### 2.1 Fractions on (item 1) [U3]

**Behaviour**

- `PLACES_FRACTIONS` becomes `true` (O-8 closed by the owner, Revision 3 R-12, §11). The Places table then shows `#` · `Place` · `Named (of {N})` · `In AI's first 3 (of {N})`, the 40×4 share bar in `Named`, and the small-sample style; everything else in L1 §2.2 "Places tab" is unchanged. `Distance` still needs №1.
- **Small sample** (t:1372, O-20 closed): when N_places < 12, the numerators are `--ink-3` with a dotted underline. 12–23 changes nothing on screen (Compare is not built). The words `Small sample`, `n=` and `within noise` never appear (t:1348).
- **Sort:** `named.*` and `top3.*` now take effect (`model/placesOrder.ts:37-39`). The default order is unchanged: Named descending, then In AI's first 3 descending, then the place title (t:1616).
- **Header layout (F4).** At 400 px, `In AI's first 3 (of 48)` must wrap to two lines. `.place` takes `inline-size: 100%` (`placesTab/PlaceRow.module.css:28-31`), so without a width the numeric headers would shrink to one word per line.
  - The `(of {N})` part never splits: the header text is built from two spans, `{name}` and `<span class="nowrap">(of {N})</span>`, from two copy parts (`places.colNamed` / `places.colTop3` give the name and `places.ofTotal(n)` the bracket); the accessible name stays the whole TZ string.
  - The header's words wrap in a box of fixed width, `.countLabel` (`inline-size: 6.5em`), and the sort button keeps `6.5em + 16px` (the text plus the active-sort chevron and its gap, 12 px + 4 px) whether the chevron shows or not, so sorting never re-wraps it. As built: a width on the header cell itself does not hold in auto table layout next to the 100 % Place column (measured 73 px and 39 px), and one width serves both columns (`In AI's first 3` measures 5.5em). Checked in the browser at 400 px: `Named` / `(of 48)` and `In AI's first 3` / `(of 48)` on two lines, never three. The numeric cells take `padding-block: 0` (the browser's 1 px cell padding made two lines 34.5 px).
  - Rows stay 32 px: in table layout `block-size: var(--control-h)` on a cell (`PlacesTable.module.css:15`) already acts as a minimum, and two 16 px lines fit it exactly. It stays `block-size` (`min-block-size` on table cells is undefined in CSS).
- **Mixed-question note** (t:461, t:1844 rule 6; the 18.1 complaint that a fraction "mixes coffee with bars", t:1695): when `q` is empty and the analysed answers cover more than one question, one line above the caption: `Counts include all {k} questions. Pick a question to compare like with like.` with k = `definition.questions` (`model/summary.ts:97-105`): the number of distinct questions among the analysed answers in the current filters. k can be smaller than the number of rows in the `Question` dropdown above, which lists every geo question of the landmark, including those with no answer in the period; the README and the release notes say so (both counts are true, they count different things). The TZ's first sentence is verbatim; its second sentence says "a category", which 1.6.0 lacks (B-12), so ours points at the `Question` dropdown right above (§2.2). With `q` set (one question or several) the note is not shown.
- **Honesty gaps the fractions make visible** (state them in the release notes; nothing to build): an unextracted answer returned as `mentions: []` counts as "named nothing" (B-15; the 404 case is already left out and said, O-32); `negative_mention` cannot be excluded (№12), so `named` can be overstated (t:409); test and stability runs are counted (no `run_kind`, №3; L1 §5.5.3).

**Words**

| Key | Text | Ref |
|---|---|---|
| `places.allQuestions(k)` | `Counts include all {k} questions. Pick a question to compare like with like.` | t:461 first sentence; second PROPOSED (O-42) |
| `places.colNamed`, `places.colTop3`, `places.ofTotal(n)` | `Named`, `In AI's first 3`, `(of {N})`: L-1's `Named (of {N})` and `In AI's first 3 (of {N})` split in two, drawn with a space between, same words | t:461 |

**Data and computation.** Unchanged from L1 §5.5.4: N_places = |analysed(P)| (`summarisePlaces`, `model/summary.ts:60-75`), `named` per `recognized.id` (c:863-866), `top3` = smallest non-null `position` ≤ 3 (c:60; `model/summary.ts:132-134`). Fed by `useLandmarkView` (`state/useLandmarkView.ts:75-80`) from `/responses` (c:219) and `/analytics_data/{id}.json` (c:843-846). No new request.

**URL.** `sort` (replace, not in Reset), unchanged codec; its count values now act.

**Accessibility.** The note gets an id; every header's `aria-describedby` becomes `"{noteId} {captionId}"` while the note shows, so the column words, the note and the definition are read together. The small-sample style carries no words; the caption already states N (`8 answers – …`).

**Files**

| File | Change |
|---|---|
| `src/config.ts:44-48` | `PLACES_FRACTIONS = true`; the comment says O-8 and O-20 are closed (the owner, 19 Nov 2026, Revision 3 R-12) |
| `src/features/landmark/placesTab/PlacesTab.tsx:37-58` | Render the note above the caption when `urlState.q` is empty and `definition.questions > 1`; pass `describedBy` (note id plus caption id) to the table. New prop: `q: readonly Id[]` (the `Question` picker is not passed in, §2.2) |
| `src/features/landmark/placesTab/PlacesTab.module.css` | `.note` composes `service` (12/16 `--ink-3`), like `.caption` |
| `src/features/landmark/placesTab/PlacesTable.tsx:21, 30, 41, 44, 49, 52` | Prop `captionId` renamed `describedBy` (a space-separated id list); passed to every header as today; the numeric headers get the two-span text above |
| `src/features/landmark/placesTab/SortHeader.module.css:9-11` | `.numeric` (button width, `padding-block: 0`), `.countLabel` (the 6.5em box) and `.nowrap`, applied by `PlacesTable.tsx` |
| `src/features/landmark/landmarkLevel/TabPanel.tsx:45` | Pass `q` to `PlacesTab` |
| `src/lib/sampleRules.ts:1-2`, `src/features/landmark/model/placesOrder.ts:1-3` | Header comments: fractions are on (O-8 closed) |
| `src/copy/en.ts` (places block, `:191-211`) | `places.allQuestions`; `colNamed`, `colTop3` and `ofTotal` split as above |

**Done-checks**

- [ ] Trafalgar Square on the mock (company 2) at 1280 and 1440 px: four columns; `In AI's first 3 (of N)` on two lines, never one word per line; `(of N)` never split, sorted or not; no header past two lines; rows stay 32 px; the totals row spans four columns.
- [ ] After `Show {date} only` (one day, fewer than 12 answers on the mock): numerators `--ink-3`, dotted.
- [ ] Clicking `Named` and `In AI's first 3` sorts and writes `sort` (replace); a reload keeps it.
- [ ] With `q` empty and more than one question among the analysed answers, the note shows above the caption; with `q` set it does not. (The mock's Trafalgar Square has one geo question, so the note shows only on staging-like data.)
- [ ] The note's k is the number of questions among the analysed answers, which may be fewer than the dropdown's rows; the README and the release notes say so.

### 2.2 The `Question` dropdown in the drawer (item 2) [U3]

**Behaviour**

- One control, `Question`, at the top of the Places and Answers tabs, in the same place in both: the first child of the tab panel, above the tab's heading and its body. `TabPanel` renders it once, outside `PlacesTab`, `AnswersTab` and the empty-state section, so it keeps its element and its focus when the body below changes (table, skeleton rows, empty intersection) and does not jump between the two tabs. It is the generic filter combobox of §2.5.1.
- **Shown when** the chain is complete and the landmark is asked (not `We haven't asked AI about … yet.`, which has no tabs), and either `q` is set, or the landmark has at least two geo questions and the tab body is not `No answers in the last {n} days…`. So: shown above the table, above the skeleton rows while mentions load, and above the empty-intersection sentence in both tabs, where choosing another question is a way out. A landmark with one geo question and no `q` gets no control (it would change nothing), nor does an empty period with no `q`. These two hidden cases depart from the scope's wording (§1.5); the lead agreed (Revision 3 R-13, O-53). As built, R-13 is read literally: with `q` set the control shows in the empty-period state too, so `q` can always be cleared there.
- **Options**, in this order:
  1. `All questions` (t:1759; the TZ's own name for this state, t:461), no count;
  2. every geo question of the landmark, ordered by `id` like the Questions tab, its text exactly as asked (wrapped, never cut; `dir="auto"`), with its answer count in grey on the right: `{n answers}`. A question with 0 answers in the current filters is drawn `--ink-3` but stays selectable (choosing it gives the empty intersection, whose buttons lead out).
- **The field's value** (closed): `All questions` when `q` is empty; the question's text when `q` holds one id (one line in the field, cut by its width; when it is cut, the whole text shows wrapped under the field, §2.5.1, and no `title` is used); `{n} questions` when `q` holds two or more ids (set from the Questions tab). The tick marks `All questions` when `q` is empty, the chosen question when `q` holds one id, and no row when it holds several.
- **Choosing** a question sets `q=[id]`; `All questions` clears `q`. Both replace history and stay on the current tab. Choosing the row already chosen just closes the list.
- **Type-to-filter** on the question texts (§2.5.1). With nothing matching: `No questions found.` (PROPOSED).
- **The Answers question chips are removed** (`answersTab/AnswerFilters.tsx:41-54`). The Questions tab rows keep their t:1883 behaviour: each toggles its id in `q` (several at once) and opens Answers (`toggleQuestionAndShowAnswers`, `state/drawerActions.ts:20-23`). This departs from t:464 (O-47, §1.3).

**Words**

| Key | Text | Ref |
|---|---|---|
| `questions.label` | `Question` | PROPOSED (the visible label and the listbox's name) |
| `questions.all` | `All questions` | t:1759, t:461 |
| `questions.several(n)` | `{n} questions` (through `plural.question`) | t:1384 |
| `questions.noMatches` | `No questions found.` | PROPOSED, mirrors `hood.noMatches` |
| the count | `plural.answer(n)`: `1 answer` / `{n} answers` | t:451 («число ответов словами (`48 answers`, а не `n=`)»); `copy/en.ts:46` cites t:1400 by mistake and is corrected |

**Data and computation.** Questions: `view.geoQuestions` (`/questions`, `text` c:105, filtered by `air_point_id` c:111, t:1200). Counts: `countByQuestion(view.answers.inPeriod, view.filters.llm)` (`model/slice.ts:62-70`), the same facet as the Questions tab ("с учётом других фильтров", t:1835): `created_at` (c:415) gives the period, `air_llm_id` (c:124, c:420) the model filter. A pure module builds the options from these. Narrowing never adds requests: the slice's mentions are cached per answer.

**URL.** `q` (comma list of question ids, replace, in Reset), unchanged codec. New action `chooseQuestion(id | undefined)` in `drawerActions.ts` (only the drawer makes it). Changing `anchor` still clears `q` (`state/urlState.ts:50`).

**Accessibility.** The APG editable combobox of §2.5.1. The visible label `Question` is a `<span>` in the `groupLabel` role style (not a heading, so the tab's `h3` outline stays), referenced by the input's `aria-labelledby`. The count is part of each option's text, so it is read with the question.

**Files**

| File | Change |
|---|---|
| `src/features/landmark/questionPicker/QuestionPicker.tsx` + `.module.css` | New. Takes the view's `geoQuestions`, `answers.inPeriod`, `filters` and `urlState.q`; renders `ui/FilterCombobox` (§2.5.1); calls `chooseQuestion` |
| `src/features/landmark/questionPicker/questionOptions.ts` | New, pure: options, the field's value and the ticked row from questions, counts and `q` |
| `src/features/landmark/landmarkLevel/TabPanel.tsx:27-41, 44-45, 57-67` | For `places` and `answers` returns `<>{picker}{body}</>`, where `picker` is `<QuestionPicker …/>` or `null` (hidden) and `body` is what it returns today (the empty-state section, `PlacesTab` or `AnswersTab`). The picker's element type and position never change, so React keeps it mounted when `body` swaps. `PlacesTab` and `AnswersTab` get no picker prop |
| `src/features/landmark/answersTab/AnswersTab.tsx:46-60` | Stops passing `questionTexts` to `AnswerFilters` (the feed keeps using it) |
| `src/features/landmark/answersTab/useListOffset.ts:13-22` | Also observes the tab panel (`list.offsetParent?.firstElementChild`, which holds the picker), so a change in the picker's height (its wrapped full text, §2.5.1) re-measures the feed's offset; callbacks while the feed itself grows set the same value and render nothing |
| `src/features/landmark/answersTab/AnswerFilters.tsx:12-16, 22-56` | Remove the question chips, the `questionTexts` prop and `toggleQuestion`; what remains is the model row (§2.4) |
| `src/features/landmark/answersTab/AnswerFilters.module.css` | One row only |
| `src/features/landmark/state/drawerActions.ts:15-18` | Remove `toggleQuestion`; add `chooseQuestion(questionId: Id \| undefined): void` → `updateUrl({ q: questionId === undefined ? null : [questionId] })` |
| `src/copy/en.ts` (questions block, `:213-215`) | `questions.label`, `.all`, `.several`, `.noMatches`; the `plural` comment's ref (`:46`) t:1400 → t:451 |

**Done-checks**

- [ ] Mock, `?anchor=2&q=2` (the mock's one geo question, `mock/server.js:143-147`): the dropdown shows the question as its value; `All questions` clears `q` and the tab stays; with `q` empty and one geo question, the dropdown is hidden, so focus goes to the tab panel (focus staying in the field through a choice is checked with a second geo question added in the browser by the check harness only).
- [ ] Mock, `?anchor=2&q=2&period=1d&to=<a day with gpt-4o answers only, read from the Answers tab>&llm=2`: the empty intersection, its sentence and `Remove …` buttons, with the dropdown above them in both tabs; switching between Places and Answers leaves the dropdown in the same place.
- [ ] Keyboard per §2.5.1; Escape inside the field never closes the drawer.
- [ ] Staging (the owner; the mock has one geo question and `POST /questions` never makes one): Questions tab, pick two rows, then Places: the field reads `2 questions`, no row ticked; choosing one row narrows to it.

### 2.3 `Show {date} only` (item 3) [U3]

**Behaviour**

- A text button at the end of the `Asked on …` line in the drawer header, after a `ui/Separator`: `Asked on 20 Oct, 3 Nov and 17 Nov 2026 · Show 17 Nov 2026 only`.
- It sets `period=1d` and `to` = the newest Europe/London answer date of this landmark over all time (`lastAskedDate(answers.all)`, `model/summary.ts:115-117`). That is exactly the TZ's admin link `period=1d&to={run_date}&anchor=` (t:1914): one check is all questions at one landmark on one day (t:1843 rule 5).
- **Shown when** the chain is complete, the landmark is not `notAsked`, the `Asked on …` text is not empty (the period has answers), and that view is not already on (period is `1d` and the resolved `to` equals that date).
- **When the period has no answers** (`No answers in the last 30 days. Last asked 9 Nov 2026`), the `Asked on …` line is empty and the button is not shown. A way out of that state (the button alone in the header, or a secondary button beside `Show 30 days` in the tab body) goes past the scope's wording and is not built: open as O-48 (L1 O-34).
- Period and `Up to` are global filters, so other landmarks then show their own 1-day state; `Reset filters` undoes it.

**Words**

| Key | Text | Ref |
|---|---|---|
| `drawer.showOneDay(date)` | `Show {date} only`, for example `Show 17 Nov 2026 only` | PROPOSED |

The date is `formatDate` (`lib/dates.ts`, `17 Nov 2026`).

**Data.** `created_at` (c:415) of the counted `/responses` rows (c:219), already loaded by the chain. No request.

**URL.** `period` and `to`, replace, both in Reset. New action `showOneDay(date: LondonDate)` in `drawerActions.ts` → `updateUrl({ period: '1d', to: date })`; a `to` equal to today is not written (`state/urlSchema.ts:209-212`).

**Accessibility.** A text button whose name is its words. It hides itself after the click; `useRefocusAfterChange` (`landmarkLevel/LandmarkLevel.tsx:45`) puts focus on the tab panel, and the header's new meta is announced once. As built, the header line goes through `hooks/useAnnounceNew.ts`, which speaks a text only when it differs from the last one it spoke (each mount starts afresh), so a filter change that leaves the line as it was says nothing.

**Files**

| File | Change |
|---|---|
| `src/features/landmark/model/labels.ts:39-80` | `LandmarkHeaderText` gains `oneDay: LondonDate \| undefined` by the rule above (reads `urlState.period`, `filters.window.to`, `answers.all`); `landmarkHeaderText` takes `urlState` and `filters` in its `Pick` |
| `src/features/landmark/landmarkLevel/DrawerHeader.tsx:14-26, 56` | New prop `oneDay`; the `Asked on` paragraph renders the text, then a `Separator` and the button when `oneDay` is set (never without the text) |
| `src/features/landmark/landmarkLevel/DrawerHeader.module.css` | The button in the meta line's size (12/16) but `--ink` and underlined, like every text button (t:1521) |
| `src/features/landmark/landmarkLevel/LandmarkLevel.tsx:52-61` | Pass `oneDay` |
| `src/features/landmark/state/drawerActions.ts` | `showOneDay(date)` |
| `src/copy/en.ts` (drawer block, `:171-182`) | `drawer.showOneDay` |

**Done-checks**

- [ ] Trafalgar Square, 30 days: the button names the newest answer date; a click writes `period=1d&to=…` (only `period=1d` when that date is today, as often on the mock: `urlSchema.ts:211`) and the counts become that day's; the button disappears.
- [ ] `Up to` more than 40 days back (before the mock's first answer), 30 days: `No answers in the last 30 days…`, and no button in the header.
- [ ] At 400 px, a two-line title, the `Asked on {n} days in this period, last on {date}` form and the button together keep the header within 140 px (t:455). As built: 135 px when the drawer is opened by a click; 155 px on a direct link, where `Back to map` adds a row (an owner item, §11).
- [ ] The Ned: no button (not asked).

### 2.4 The `Model` switch in the header (item 4) [U1 note, U4]

**Behaviour**

- **Where:** the header's `switches` slot, after the title (`app/Header/Header.module.css:7-8`; `app/Header/Header.tsx:24-28`). A label `Model` 13/16 `--ink-2`, then chips with a tick (`ui/Chip`). No counts on the chips: the TZ counts only language chips (t:238).
- **Which chips (the facet):** the models with answers in the open landmark's period with `q` applied and `llm` ignored, sorted by id: `modelFacet(inPeriod, q)` (`model/slice.ts:73-76`). Not `GET /llms` as the list: decision 32 shows models that have answers (t:80, t:2013), and `/llms` lacks id 3, which has answers (c:442 vs c:314-328). An id in `llm` with no answers here gets no chip: under option B `llm` usually names most models, and chips for models absent from this landmark would be noise. Such an id stays visible and clearable in the line above the map (§2.6) and through `Reset filters`.
- **Labels:** `modelLabel` (`model/labels.ts:27-30`): the `model` string as sent, or `Unknown model` (O-3).
- **How chips read and click, option B (O-35):** the URL means the same as before: `llm` absent = all models, a list = those models. A chip is ticked when `llm` is absent or holds its id.
  - The choice is made over **every known model**, not only this landmark's: `universe` = the `/llms` ids ∪ the model ids seen in this session's `/responses` cache (`seenModelIds`, below) ∪ the facet.
  - Clicking a ticked chip x removes that model: `llm` becomes (`llm` absent ? `universe` : `llm`) minus x. So unticking gpt-4o at landmark A leaves every other model ticked at landmark B too; with a list of A's models only, B's other models would silently drop out.
  - Clicking an unticked chip adds it. When the result covers `universe`, `llm` is cleared (not written), which also delivers L1 §4.2's "all chips selected = not written".
  - The last ticked chip of the facet cannot be unticked (`aria-disabled`, below), so a landmark never loses its last model by a click (`nextLlm` never returns an empty list). If a link leaves no chip of the facet ticked, the drawer shows the empty intersection, whose way-out buttons, or ticking a chip, lead out.
  - **The empty intersection's model way-outs under option B (as built).** A `Remove {model}` that would bring back 0 answers is left out (as the TZ's example at t:282). When `llm` holds two or more ids (every untick writes such a list), each facet model that `llm` leaves out gets an `Add {model}` button (PROPOSED), its count taken on `llm` plus that model; it runs `toggleModelChip(id, universe)`, so the header, the Answers chips and the button always agree. With a single id in `llm`, `Remove {model}` behaves as at L-1. A `Remove {questions}` that brings 0 is still shown in a rare joint case (only model way-outs are dropped at 0).
  - What remains: an id first seen after `llm` was written is outside that list, so it reads unticked until ticked. `/llms` normally lists every model, so this is rare (c:442 is the known case).
- **The Answers-tab model chips stay** (t:464) and use the same rule, the same pure module and the same action, so header and tab always agree.
- **Visibility (O-36):** the header switch renders only while a drawer is open (`useOpenLandmark`) at the landmark level (`urlState.answer` absent: the answer level shows one answer by id whatever `llm` says, `LandmarkDrawer.tsx:33`, so a chip there would change nothing on screen), its chain is complete, and the facet has at least two models, or `llm` is set and the facet is not empty (`showsModelChips`; with no answers in the period a `Model` label with no chips would be a dead control). Otherwise the slot is empty. The Answers model row follows the same rule. As built, the header reads the open landmark one render after the drawer (`useDeferredValue` in `useModelFacet`): read in the same render, its chain query was created first and on a direct link `/questions` and `/llms` jumped ahead of `/points`, `/point_categories` and `/districts` in the four-request queue. A chip that holds focus stays rendered until focus leaves the row (ticking the last missing model clears `llm`, which could hide the switch under the focus). With the drawer closed and `llm` set, the filter stays visible and clearable through the line above the map (§2.6) and `Reset filters`.
- **What it filters:** only the drawer, exactly what `llm` already drives: Places counts and fractions, Questions counts, the Answers feed and `Showing x of y`, the failed-answers lines, the empty states. The meta line's `{n answers}` stays Y, unfiltered by model (L1 §5.5.4). The map has no per-model data on 1.6.0 (№3).
- **The note under Period** [U1]: one line, 12/16 `--ink-3`, right under the Period row of the left panel: `Applies to the answers of the landmark you open.` It is rendered once. On 1.6.0 neither Period nor Model changes the map: plaques carry no numbers until №3. The header switch reuses the same words as its accessible description, without showing them a second time.
- **The `llm` check, widened (F6).** Today an `llm` id is dropped when `/llms` lacks it and no row of *this* landmark carries it (`state/useDrawerUrlChecks.ts:58-68`). Once the header sets `llm=3` (the contract's unknown model, c:442), opening another landmark would silently remove it. New rule: an id is valid when `/llms` lists it or any `['responses', *]` query in the session cache carries it (answers or failed rows). The check still runs only after `/llms` succeeded and the open landmark's chain is complete, and it reads the cache at that moment (`queryClient.getQueriesData`), with no subscription: cache changes elsewhere can only add valid ids, and the open landmark's rows are in the cache when it runs. Accepted limit: `['responses', id]` entries are dropped 30 minutes after their last use (`gcTime`, `api/queryClient.ts:14`), so an id seen only at a landmark not opened for 30 minutes, and absent from `/llms`, is then dropped.

**Words**

| Key | Text | Ref |
|---|---|---|
| `models.label` | `Model` | t:239, t:1431, t:1772 |
| `empty.addModel(model)` | `Add {model}` (the empty intersection's way out, above) | PROPOSED |
| `filters.appliesNote` | `Applies to the answers of the landmark you open.` | PROPOSED [U1] |

**Data.** `/llms` (c:186; sample c:314-328) through `useModels` (`api/queries/reference.ts:38-49`), already loaded with the drawer. The facet from the open landmark's chain through `useLandmarkChain` (`api/queries/chain.ts:27-63`), the shared cache, so the header makes no request of its own.

**URL.** `llm`: unchanged codec, replace, in Reset, not cleared by a new `anchor` (it carries over). The toggle moves from `features/landmark/state/drawerActions.ts:10-13` to `state/urlActions.ts`, because two areas now make it (README, "URL state").

**Accessibility.** The chips sit in a `role="group"` named by a visible `Model` label (`aria-labelledby`), in the header and in the Answers tab alike (`ModelChips` carries the label). The header group's `aria-describedby` points at a `VisuallyHidden` span inside the switch holding `filters.appliesNote`; no `title` tooltip (it is not keyboard-reachable). The last ticked chip gets `aria-disabled="true"`, not the native `disabled`: it stays in the tab order and is read as "pressed, unavailable", its click does nothing, and it keeps the full pressed look (no opacity) with `cursor: default`. At narrow widths the slot scrolls sideways inside the header (`overflow-x: auto`); the page never does. Because `overflow-x: auto` also clips vertically, the slot gets `padding: var(--space-1)` and `scroll-padding-inline: var(--space-1)`, so the chips' 2 px focus outline with its 2 px offset is not cut. No scroll hint is drawn: at 1024 px and wider the chips fit.

**Files**

| File | Change |
|---|---|
| `src/state/modelChoice.ts` | New, pure: `isPressed(id, llm)`, `isLastPressed(id, llm, facet)`, `nextLlm(id, llm, universe): Id[] \| null` (null = clear). In `state/`, not `features/`, because `state/urlActions.ts` uses it and `state/` never imports from `features/` (README, "URL state") |
| `src/features/models/ModelChips.tsx` + `.module.css` | New: the `Model` label and the chip row (group, chips, labels, the `aria-disabled` last chip), used by the header and the Answers tab |
| `src/features/models/ModelSwitch.tsx` + `.module.css` | New: `ModelChips` and the hidden description; renders nothing unless visible by the rule above |
| `src/features/models/useModelFacet.ts` | New: open landmark → chain → `inWindow(answers, resolvePeriod(url))` → `modelFacet(inPeriod, q)`; `universe` = `/llms` ids ∪ `seenModelIds(queryClient)` ∪ facet; returns `{ facet, universe, visible }` (as built also `ready`, `llm`, `models`), and exports `useModelUniverse(models, facet)` for the Answers row and the empty intersection. Calls `useModels(openLandmark !== undefined)` (§2.6), so the header never fetches `/llms` with the drawer closed |
| `src/features/models/modelLabel.ts` | Moved here from `features/landmark/model/labels.ts:27-30` in U2 (the line above the map needs it first); `labels.ts` imports it |
| `src/app/Header/Header.tsx:24-28` | Render `<ModelSwitch />` between the title button and the account. As built, the slot's `onFocus` scrolls a chip into view (`inline: 'nearest'`) when it gets keyboard focus (`:focus-visible`): Chrome does not scroll a chip that is 32 px or more in view, which cut its outline. A click scrolls nothing |
| `src/app/Header/Header.module.css` | `.switches { grid-area: switches; min-inline-size: 0; overflow-x: auto; padding: var(--space-1); scroll-padding-inline: var(--space-1); }`. The `Model` label's style (the `control` role, 13/16 weight 500, `--ink-2`) is in `ModelChips.module.css`, since the label belongs to `ModelChips` in both places |
| `src/state/urlActions.ts` | New `toggleModelChip(modelId, universe)` → `updateUrl({ llm: nextLlm(…) })` |
| `src/features/landmark/state/drawerActions.ts:10-13` | Remove `toggleModel`; `applyWayOut(wayOut, universe)` runs `toggleModelChip` for `Add {model}` |
| `src/features/landmark/model/emptyState.ts`, `model/labels.ts`, `emptyStates/EmptyIntersection.tsx` | As built: the `addModel` way-out and the 0-answer rule above (`wayOutLabel`); `EmptyIntersection` gets the universe from `useModelUniverse` |
| `src/features/landmark/answersTab/AnswerFilters.tsx` | The model row becomes `ModelChips` with the same facet and universe; hidden unless the facet has two models or `llm` is set |
| `src/api/queries/seenModels.ts` | New: `seenModelIds(client: QueryClient): Set<Id>`: every model id in the cached `['responses', *]` queries (answers and failed rows), read once with `client.getQueriesData({ queryKey: queryKeys.allResponses })`. A plain function, no hook and no subscription |
| `src/api/queries/keys.ts:18-27` | `queryKeys.allResponses = [ROOT.responses]`, the prefix for `getQueriesData` |
| `src/api/queries/index.ts:3-8` | Export `seenModelIds` |
| `src/features/landmark/state/useDrawerUrlChecks.ts:58-68` | `known` = `/llms` ids ∪ `seenModelIds(queryClient)`, read inside the effect (`useQueryClient()`) |
| `src/features/filters/AppliesNote.tsx` + `.module.css` [U1] | New: the note, `service` type, with an id |
| `src/app/LeftPanel.tsx:80-84` [U1] | Render `<AppliesNote />` right after the Period row, before `Neighbourhood`; pass its id to `Period` and `UpTo` |
| `src/features/filters/Period.tsx`, `UpTo.tsx`, `src/ui/Segmented.tsx` [U1] | `aria-describedby` = the note's id on the Period segment group and the `Up to` input (a new optional `describedBy` prop on `Segmented`), so the note is read with the controls it is about |
| `src/copy/en.ts` (`:288-290`, filters block `:108-114`) | `models.label`; `filters.appliesNote` [U1] |

**Done-checks**

- [ ] Drawer closed: the header slot is empty. Trafalgar Square open with two or more models in its facet: the switch shows, every chip ticked; unticking one writes `llm` with every other known model in it; the last ticked chip stays focusable and does nothing; ticking all clears `llm`. (If the mock answers Trafalgar Square with one model only, open `?anchor=2&llm=1`: the switch shows with that chip ticked and unavailable.)
- [ ] Header and Answers chips stay in sync after every click; both carry the `Model` label.
- [ ] At the answer level the header slot is empty.
- [ ] `llm=3` survives opening another landmark (F6): not reproducible on the mock, whose `/llms` lists id 3 (`mock/server.js:230-234`), so L-1's rule passes there too; staging (the owner), where `/llms` lacks id 3 (c:442).
- [ ] The failed-answers lines and `Remove {model}` (one id in `llm`) still work; a link with two ids in `llm` that leaves no answer offers `Add {model}` for the facet's other models, never a way-out that brings 0; the line above the map names the models (§2.6).
- [ ] At 1024 px the header never scrolls the page; a focused chip's outline is not cut.

### 2.5 The Neighbourhood dropdown and the generic filter combobox (item 5) [U1]

#### 2.5.1 The generic filter combobox (`src/ui/FilterCombobox.tsx`)

One component for every "choose one from a list, with type-to-filter" filter: Neighbourhood here, `Question` in the drawer (§2.2), and later `More filters → Boroughs` ("Список 33 боро с поиском", t:268).

**Props (ids are strings, so any list fits):** `labelId` (the visible label's id), `listLabel` (the listbox's name), `value` (the field's text when closed), `options: { id, label, detail?, muted? }[]` in display order, `chosenId` (the ticked row, or none), `allOptionId` (the "everything" row, listed while typing only when its own label matches), `noMatches` (the words when nothing matches) and `onChoose(id)`. As built, the combobox calls `onChoose` for every choice, the ticked row included, and the caller decides what it means (Neighbourhood: `Whole London` always clears, the district already chosen does nothing; `Question`: the row already chosen does nothing).

**Closed.** A select-looking text field: 14/20 type, `--ink-3` border, `--radius-control`, `--input-h`, the `chevron` icon at its end (t:1516), showing `value`. When `value` is wider than the field (`scrollWidth > clientWidth`, measured again on resize), the whole value also shows wrapped right under the field, 12/16 `--ink-3` (`service`), `dir="auto"`, referenced by the input's `aria-describedby`; no `title` is used (keyboard and touch users cannot reach it, and screen readers ignore it). Long question texts (§2.2) are the usual case.

**Open.** An inline list right under the field, like the search list (`features/filters/SearchResults.module.css:5-11`): about eight rows visible, then it scrolls inside. Inline, so nothing floats or is clipped by the panel's own scroll. Each row: the label 14/20 (wraps, never cut), `detail` 12/16 `--ink-3` at the end, `muted` rows with the label in `--ink-3` too (the lightest text colour allowed, L1 §7.1). The chosen row carries the chip tick, now a shared class (`src/ui/tick.module.css`, taken from `ui/Chip.module.css:23-36`).

**Type-to-filter.** Case- and diacritics-insensitive substring match on `label`, with the search's fold, moved to `src/lib/fold.ts` (from `features/filters/searchMatch.ts:19-22`). While text is typed, the "everything" row is listed only when its own label matches (`whole`, `london`, `all`), and it is made active only when it is the only match. With no match the list hides (`aria-expanded="false"`), `noMatches` shows under the field and is announced once (`useAnnounce`).

**Keyboard** (a second pure function next to the search's; `features/filters/combobox.ts` stays as it is). APG list autocomplete with automatic selection: while the query is not empty, the first match is active, shown by the 2 px outline and `aria-activedescendant`, so what Enter will choose is always visible and announced.

| Key | Closed | Open |
|---|---|---|
| Typing | Opens and filters; the first match active | Filters; the first match active (the "everything" row only when it is the only match) |
| `ArrowDown` | Opens; the chosen row active (or the first) | Next option, wrapping |
| `ArrowUp` | Opens; the chosen row active (or the last) | Previous option, wrapping |
| `Alt+ArrowDown` | Opens without moving; no option active | — |
| `Enter` | Nothing (no form) | Chooses the active option. With no active option (opened by a click or `Alt+ArrowDown`, nothing typed) it only closes the list: it never picks the first row, which is `Whole London` or `All questions` |
| `Escape` | If the typed text differs from `value`, restores it (`preventDefault`); otherwise does nothing, so the key reaches the Escape layers | Closes and restores `value` (`preventDefault`) |
| `Tab` or blur | — | Closes and restores `value`; never chooses |
| Click on the field | Opens; no option active | Closes when the query is empty; with a query, keeps the list open (the click is placing the caret) |

On focus the field's text is selected, so typing replaces it; as built, the first character typed replaces the shown value even when a click left the caret inside it, and the text is selected again after a choice, after Escape and after a click that focused the field. The typed text (`query: string | null`) is kept apart from `value`. Rows choose on `click` and call `preventDefault` on `mousedown`, so focus stays in the field (as `features/filters/SearchResults.tsx:44-47`). The drawer's Escape layer already ignores Escape while focus is in a text input (`hooks/useEscapeLayer.ts:10-11, 25`). After a choice the list closes, the field shows the new value and focus stays in it. One exception: below 1280 px a choice in the left panel closes the panel overlay and focus goes to the strip's button (`app/LeftPanel.tsx:47-55`, §2.5.2).

**Accessibility: APG "Editable combobox with list autocomplete"**, the pattern Search uses:

| Element | Markup |
|---|---|
| Input | `role="combobox"`, `aria-labelledby={labelId}`, `aria-autocomplete="list"`, `aria-expanded` (`false` while `noMatches` shows), `aria-controls`, `aria-activedescendant`, `aria-describedby` (the wrapped full value, when shown), `autocomplete="off"`, `spellcheck={false}` |
| List | `role="listbox"`, `aria-label={listLabel}` |
| Options | `role="option"`; `aria-selected` = the active option (APG, as Search). The tick is decorative (`aria-hidden`); the field's value tells assistive technology the current choice |
| Active option | 2 px `--focus` outline, as `SearchResults.module.css:23-26`; kept scrolled into view |

#### 2.5.2 The Neighbourhood dropdown

**Behaviour**

- Same place as the chips: `app/LeftPanel.tsx:84`, after the Period row (and after the note of §2.4). The group label `Neighbourhood` stays an `h3` (`features/filters/Neighbourhood.tsx:44-46`), the field's `aria-labelledby`.
- Rendered once `/districts` has at least one titled row, as L-1 (`Neighbourhood.tsx:26`). It works for any number of rows: the mock has one (`city`, `mock/server.js:239`); the owner's staging screenshot shows the 33 boroughs (B-16).
- **The field shows** `Whole London` when `hood` is absent; otherwise the district title as given (O-21); `Untitled neighbourhood` (PROPOSED) if a link names a district whose title is null.
- **Options:** `Whole London` first, then every titled district in en-GB title order (`features/filters/titledRows.ts`).
- **Counts per row (O-38b):** each district row shows, in grey on the right, how many landmarks of that district are on the map: `1 landmark` / `{n} landmarks` (t:381's words for groups; the singular is ours). **What it counts:** every landmark of the district that can be placed, plaques and `Not asked yet` dots alike; landmarks listed under `Outside the map` (no position, or beyond `maxBounds`: `map/frame.ts:19-54`, c:90-91 nullable) are not counted. The map's groups use the same words for a different set, plaques only (§2.10); the README and the release notes state both definitions. A district with none placed is `muted` and stays selectable; it reads `No landmarks yet` (PROPOSED) when it has no `/points` row at all, and `None on the map` (PROPOSED) when it has rows but none can be placed (Revision 3 R-8). One pure helper, `features/filters/emptyDistrict.ts` (`emptyDistrictWords(onMap, outside)`), gives these words to the row and to the line above the map (R-9, §2.6). Choosing such a district today hides every plaque and the camera does not move (`map/interactions/cameraTarget.ts:62-70` returns no target); the words warn about that honestly. `Whole London` has no count. While `/points` or the manifest loads, rows show no count, never `No landmarks yet`.
- **Choosing:**

| Choice | What happens |
|---|---|
| A district | `chooseNeighbourhood(id)` sets `hood` (replace). The map frames its landmarks as today (`map/interactions/urlCamera.ts:48-51`) |
| The district already chosen | Just closes the list |
| `Whole London` | Always `clearNeighbourhood()` → `updateUrl({ hood: null, view: null })`, even when `hood` is already absent (the "already chosen" rule does not apply to it), so a moved camera comes back. With no landmark open, the URL no longer describes a camera, so the map flies to whole London with no new camera code (`urlCamera.ts:53-55`, F7). The same words as the map's `Whole London` button (t:254), and with no landmark open the same camera result; unlike that button, which «фильтры и выбор не трогает» (t:254), this row also clears the neighbourhood filter (O-38). With a landmark open, the camera stays on it |

- Pressing a chosen chip to clear it (L-1) is gone; clearing is `Whole London`.
- **Unchanged:** `hood` itself (replace; push only once the neighbourhood drawer exists, t:274), its data check (`state/useUrlDataChecks.ts:19-22`), `Reset (n)` (`hood` stays in `APPLIED_FILTERS`, `state/urlActions.ts:21`; after a reset the field reads `Whole London`), and Search still sets `hood` (t:261), which the field follows.
- **Narrow widths** (L1 §2.3): any dropdown choice closes the panel overlay so the map shows the result. `choiceIn` (`state/urlChanges.ts:10`) counts a cleared `hood` too: `current.hood !== previous.hood` instead of `current.hood !== undefined && …` (Search still closes the overlay through the URL). A choice can leave the URL as it was (`Whole London` with `hood` absent, or only `view` set; the district already chosen), which the URL cannot see, so as built `Neighbourhood` also calls an explicit `onChoice` after every choice and `LeftPanel` closes the overlay there. Focus then goes to the strip's button, not back to the field (§2.5.1). As built, focus leaving the overlay also closes it (focus stays where it went: a Tab past its end, or a click that focuses the map canvas, the drawer or a map button); so the Escape priority `display` > `panelOverlay` can no longer be reached (the code keeps it). Two other `hood` changes close an open overlay too, both harmless and accepted: `Reset (n)` inside it, and the data check dropping an unknown `hood` (`useUrlDataChecks.ts:19-22`) if the overlay was opened before `/districts` arrived. Telling user changes from automatic ones would need an origin tag on every `updateUrl`, which this edge does not justify.

**Words**

| Key | Text | Ref |
|---|---|---|
| `hood.label` | `Neighbourhood` | t:1812 (exists) |
| `hood.wholeLondon` | `Whole London`, the same constant as `map.wholeLondon` | t:254 |
| `hood.landmarkCount(n)` | `1 landmark` / `{n} landmarks`, through a new `plural.landmark` | t:381 (plural); singular PROPOSED |
| `hood.noLandmarks` | `No landmarks yet` (no `/points` row) | PROPOSED |
| `hood.noneOnMap` | `None on the map` (rows, none placed; Revision 3 R-8) | PROPOSED |
| `hood.noMatches` | `No neighbourhoods found.` | PROPOSED, mirrors `search.noResults` |
| `hood.untitled` | `Untitled neighbourhood` | PROPOSED |
| `hood.more` | removed | was t:264 |

**Data and computation.** `GET /districts` (c:184; sample c:304-312) through `useDistricts()` (`api/queries/reference.ts:12-23`), unchanged. Counts: `/points` `air_district_id` (c:88, sample c:361) of the landmarks that can be placed, from `useLandmarkPlacement()` (`map/useLandmarkPlacement.ts`; `map/frame.ts:34-47`), so the number equals what the map then shows. A pure `districtCounts(onMap): Map<Id, number>` counts every placed landmark (business points and not-asked ones included, as the map draws them), ignoring `hood`.

**URL.** `hood` (district id, replace, in Reset); `Whole London` also removes `view`.

**Files**

| File | Change |
|---|---|
| `src/ui/FilterCombobox.tsx` + `.module.css` | New (§2.5.1): the field, state, keys, announcements |
| `src/ui/FilterComboboxList.tsx` + `.module.css` | New: the listbox and its rows (label, detail, tick, muted) |
| `src/ui/tick.module.css` | New: `.tick` and `.tickShown`, moved from `ui/Chip.module.css:23-36` |
| `src/ui/Chip.module.css:23-36` | `.tick` composes the shared class |
| `src/lib/filterCombobox.ts` | New, pure: `selectComboboxAction({ key, altKey }, state)` (Alt+ArrowDown needs the modifier), `filterOptions(options, query)` (the "everything" row follows the same matching rule as every row, so it needs no id), `autoActiveIndex(matches, query, allOptionId)`, and `optionId` (moved from `features/filters/combobox.ts:41-44`) |
| `src/features/filters/combobox.ts:41-44` | `optionId` re-exported from `lib/filterCombobox.ts`, so `Search.tsx` and `SearchResults.tsx` stay untouched |
| `src/lib/fold.ts` | New: `foldForSearch` (NFD, combining marks removed, en-GB lower case) |
| `src/features/filters/searchMatch.ts:19-22` | Import `foldForSearch` from `lib/fold.ts` |
| `src/features/filters/Neighbourhood.tsx` (all 68 lines) + `Neighbourhood.module.css` | Rewritten: the `h3` label and `FilterCombobox` over the options below; a required `onChoice` prop, called after every choice |
| `src/features/filters/emptyDistrict.ts` | New, pure: the R-8/R-9 words, shared with `features/phrase/phraseText.ts` |
| `src/app/LeftPanel.tsx` | Passes `onChoice` (closes the overlay and focuses the strip button when the overlay shows); closes the overlay when focus leaves it |
| `src/features/filters/neighbourhoodOptions.ts` | New, pure: options (`Whole London`, then districts with their count words), value, ticked row (`Whole London` never counts as "already chosen", above) |
| `src/features/filters/districtCounts.ts` | New, pure |
| `src/state/urlActions.ts:74-82` | `toggleNeighbourhood` → `chooseNeighbourhood(id)` and `clearNeighbourhood()`; `selectNeighbourhood` (search) stays |
| `src/state/urlChanges.ts:7-12` | The cleared-`hood` rule above; header comment updated |
| `src/copy/en.ts:133-136` | The `hood` keys above; `plural.landmark` |

**Done-checks**

- [ ] Keyboard per §2.5.1, including Escape in the field never closing the drawer, `Alt+ArrowDown`, and Tab restoring the value. `Alt+ArrowDown` then `Enter` (and a click then `Enter`) never changes the URL; typing `cit` makes `city` active at once and `Enter` chooses it; typing `london` lists `Whole London`.
- [ ] Mock: rows `Whole London` and `city` with `2 landmarks`; choosing `city` writes `hood=1` and frames both landmarks; `Whole London` removes `hood` and `view` and flies to whole London, also after a pan with no `hood` set; with a landmark open the camera stays.
- [ ] The README and the release notes state what the row counts count (placed landmarks, not-asked included, `Outside the map` excluded) and that the map's groups count plaques only.
- [ ] `Reset (n)` empties the field to `Whole London`; search → a neighbourhood sets the field; a reload restores it.
- [ ] At 1024 px a choice in the overlay closes it, `Whole London` included.

### 2.6 The line above the map (item 6) [U2]

**Behaviour.** The left part, in this order (O-37), each part present only under its condition, joined by the middle dot (`ui/SeparatedText`), then `· Reset filters` as today:

```text
{lead} · {neighbourhood} · {models} · {period} · {loading}   · Reset filters
```

| Part | Shown when | Text |
|---|---|---|
| `{lead}` | signed in and no landmark open; [D2] adds: and the `landmarks` token is on (with landmarks hidden it would ask for something invisible) | `Pick a landmark to see who AI names there` (Revision 3 R-10: t:1658's own words, shortened) |
| `{neighbourhood}` | `hood` set and `/districts` has its title | the title as given (O-21), for example `city`; left out while loading or when the title is null. When the map shows none of that district's landmarks, the R-8 words follow: `{title} · No landmarks yet` or `{title} · None on the map` (Revision 3 R-9; `features/filters/emptyDistrict.ts`, shared with the dropdown's rows) |
| `{models}` | `llm` set and `/llms` loaded | the labels joined `A and B` / `A, B and C` (no Oxford comma, t:873); `Unknown model` for an id `/llms` lacks |
| `{period}` | always | `last 30 days (19 Oct–17 Nov 2026)` (L-1) |
| `{loading}` | as L-1, but `Loading answers…` only while a landmark is open (§2.10) | `Loading answers…` / `Still loading…` |

- The TZ phrase always names models ("ChatGPT and Claude", t:1759), but on 1.6.0 "all models" cannot be named honestly city-wide (№3, №17), so the part shows only when filtered. The TZ phrase has no neighbourhood part (t:1759, nor the print line t:879); first reads as the map's scope.
- **Layout.** `{lead}` to `{period}` form the paragraph that gives way with an ellipsis; `{loading}` is drawn after it as its own `flex: none` span (with its separator), before `· Reset filters`, so the only visible loading signal is never the part that is cut (at 1280 px with a drawer open, a line with a neighbourhood and two models is about 600 px against about 430 px free). The order on screen stays O-37's.
- The full string, `{loading}` included, is still the paragraph's `title`, for the ellipsis at narrow widths (L1 §2.3).
- **Announcements.** Only the loading texts are announced (`features/phrase/useLoadingText.ts:17`; as built, the spoken text is carried over gaps shorter than 400 ms by `hooks/useBridgedText.ts`, so `Loading answers…`, which drops out between the drawer's requests, is said once per opening; the visible text still drops out for about 230 ms, as at L-1); the lead is not, so it is never said twice next to the canvas's own hidden description (`map.description`, t:1658).

**Words**

| Key | Text | Ref |
|---|---|---|
| `phrase.lead` | `Pick a landmark to see who AI names there` | t:1658, shortened (Revision 3 R-10) |
| `phrase.neighbourhoodEmpty(title, why)` | `{title} · No landmarks yet` / `{title} · None on the map` (the words are `hood.noLandmarks` / `hood.noneOnMap`) | Revision 3 R-9 |
| `phrase.models(labels)` | `A and B`, through the existing private `joinAnd` (`copy/en.ts:40-44`) | t:873 |

`phrase.line` (`copy/en.ts:143-146`) is unchanged.

**Data.** `/districts` titles (c:309) via `useDistricts`; `/llms` labels (c:319, c:325) via `useModels` and `modelLabel`. L-1 fetches `/llms` only with the first drawer (L1 §5.2), so `useModels` gains an `enabled` argument (default `true`, so the drawer's calls are unchanged): the line passes `llm.length > 0`, and `/llms` is fetched at most once per session, as before.

**URL.** Reads `hood`, `llm`, `period`, `to`; writes nothing new.

**Files**

| File | Change |
|---|---|
| `src/features/phrase/phraseText.ts:35-40` | `phraseText({ lead, neighbourhood, models, period, loading })`, each optional part `string \| null`, joined in the order above; returns the truncating text and the loading text apart, plus the full string for `title`. The part builders are exported; `leadPart({ signedIn, landmarkOpen, landmarksShown })` holds the lead's rule |
| `src/features/phrase/PhraseLine.tsx:16-20` | Gathers the parts: `useSession`, `useOpenLandmark`, `useDistricts`, `useModels(llm.length > 0)`, `useUrlState`; renders `{loading}` in its own span. [D2] adds the `landmarks` condition of the lead |
| `src/features/phrase/PhraseLine.module.css` | `.loading { flex: none; white-space: nowrap; }` |
| `src/api/queries/reference.ts:38-49` | `useModels(enabled = true)`: the query is enabled when signed in and `enabled` |
| `src/features/models/modelLabel.ts` | New: `modelLabel` moved from `features/landmark/model/labels.ts:27-30` |
| `src/features/landmark/model/labels.ts:27-30` | Imports and re-uses `modelLabel` from its new home |
| `src/copy/en.ts:143-146` | `phrase.lead`, `phrase.models`, `phrase.neighbourhoodEmpty` |

**Done-checks**

- [ ] Signed in, nothing open: `Pick a landmark to see who AI names there · last 30 days (…)`. Open a landmark: the lead goes.
- [ ] `hood=1` → `… · city · last 30 days …`; `llm=1,2` → `gpt-4o and claude-opus-5-5`; `Reset filters` removes both parts.
- [ ] At 1024 px the line ends with an ellipsis and its `title` holds the whole text; with `hood=1&llm=1,2` and a landmark loading (`LATENCY=9000`), `Loading answers…` stays whole.
- [ ] [D2] `Landmarks` off, nothing open: no lead.

### 2.7 Search words (item 7) [U1]

**Behaviour.** Matching, order and choosing stay as L-1 (L1 §2.2 item 3), with the not-asked order of §2.10.

- Placeholder and `aria-label`: `Search a station or landmark` (PROPOSED). The narrow-width strip's search button uses the same words (`a11y.openPanel`, `copy/en.ts:300`).
- With nothing found: `No landmark or neighbourhood matches “{query}”.` (PROPOSED), with the trimmed query inside typographic quotes; it wraps (`overflow-wrap: anywhere`).
- The no-results text is announced once the typing pauses for `TYPING_ANNOUNCE_MS = 500` (new in `src/config.ts`), through the existing `useDebouncedValue`; otherwise every keystroke of a query that matches nothing would be announced.
- This closes O-19 (lead, reversible; §11): both strings depart from t:261 and t:1660 until №1/№3 make a business search possible.

**Words**

| Key | Text | Ref |
|---|---|---|
| `search.placeholder` (the `SEARCH_LABEL` constant, `copy/en.ts:56`) | `Search a station or landmark` | PROPOSED; was t:261 |
| `search.noResults(query)` | `No landmark or neighbourhood matches “{query}”.` | PROPOSED; was `No landmarks found.` |

**Files**

| File | Change |
|---|---|
| `src/copy/en.ts:56, 116-120` | The two strings; `noResults` becomes a function |
| `src/features/filters/Search.tsx:34, 114` | Visible text with the query; announcement from the debounced text |
| `src/features/filters/Search.module.css:42-45` | `.nothingFound` gains `overflow-wrap: anywhere` |
| `src/config.ts` | `TYPING_ANNOUNCE_MS = 500` |

**Done-checks**

- [ ] Placeholder and the strip button's name read `Search a station or landmark`.
- [ ] Typing `zzz`: the text shows with the query; a screen reader hears it once, after the pause.

### 2.8 The `Display` popover (item 8) [D2]

**Behaviour**

- **The button** `Display` (t:249; drawn `Display ▾` at t:225): a 32 px text button with the `chevron` icon, in the same `--surface` box with `--shadow-max` as `Whole London` (`map/MapControls.module.css:23-30`). Position: on the row of the map controls, at its start, as t:225 draws it (`Display ▾ (слои)       Whole London · + / −`), with the credit line below; so it sits bottom-left, the legend's corner (t:859; no legend on 1.6.0). `MapControls` renders `<DisplayControl />` as the first child of its `.buttons` row with `margin-inline-end: auto`; the row stretches across `.corner` (`align-self: stretch`), takes `pointer-events: none` and gives `auto` back to each control, so the gap between `Display` and `Whole London` still drags the map. As built, `.corner` spans the visible map's height with its content at the bottom, and the `.buttons` row (`position: relative`) fills the room above the credit, so the popover can open upwards inside it; the corner sits on its own stacking layer, `--z-map-controls` (2), above the centred messages such as the signed-out card (`--z-map-overlay`, 1), which covered part of an open popover at 900×700; the drawer moves to 3 and the panel overlay to 4, their order unchanged. The scale bar's slot keeps its widest size (`min-inline-size: 100px`, matching `maxWidth` in `useScaleBar.ts`), so the credit wraps the same way at every zoom (at 1024 and 1280 px with a drawer open it is two lines). A separate bottom-left box would sit on the credit, which wraps from the right across the whole bottom edge (`MapControls.module.css:5-15, 36-43`; at 1024–1440 px with a drawer open the map is 560–640 px wide and the credit about 470 px). Tab order: after the focus list, before `Whole London` (t:898).
- **The popover:** `--surface`, `--radius-panel`, `--shadow-max`, `--popover-w` (280 px, PROPOSED, O-54). It is the button's next sibling in the DOM, so Tab goes from the button into it, and CSS positions it upwards from the row; as built `max-block-size: calc(100% - var(--control-h) - var(--space-2))` of the `.buttons` row (the map region cannot be referenced from inside the absolutely positioned corner; the effect is the same: it stops at the corner's 12 px margin under the map top and scrolls), `overflow-y: auto`. While open it keeps the tallest height it has had (`useKeepTallest`, through `--panel-min-h`), so the ring chips hiding never move the rows above them from under the pointer; the height resets on close (if it opens with the rings off, turning them on still grows it upwards). The chevron turns up while it is open (PROPOSED, O-54). Its open state lives in component memory.
- **Rows on 1.6.0, in the TZ order (t:250-251, t:1767):**

| Group | Row | URL token | What it does |
|---|---|---|---|
| `On the map` | `Walking distance`, with chips `200 m · 500 m · 1 km · 2 km` | `rings`, plus `ring` | Rings around the selected landmark (§2.9) |
| `On the map` | `Landmarks` | `landmarks` (`anchors` is a synonym, t:306) | The landmark layers, the not-asked layers included; the selected landmark always stays (a selection is state) |
| `Base map` | `Streets` | `streets` | Every street layer and street label |
| `Base map` | `Tube & rail` | `rail` | The rail layers and the station names |
| `Base map` | `Boroughs` | `boroughs` | Borough borders and borough labels |

- **Rows that need data are hidden, not greyed:** `Places AI named`, `Where AI points`, `Lines to places` (№1), `Coverage` (№3), `Neighbourhood outlines` (№7), and the settings `Plaque number`, `Places per landmark`, `Colour dots by`, `Distance from`. Their URL tokens and parameters stay exactly as found (§4).
- **Buildings and water names have no toggle** (the TZ lists none); buildings are always on. Station names belong to `Tube & rail`.
- **Signed out:** only the `Base map` group renders; with no landmarks drawn, `Landmarks` and the rings would act on nothing.
- **Each row** (t:253, t:1363: a mini sample and one line of explanation): a switch with the label, an inline-SVG mini sample (`aria-hidden`, 24×16), and the explanation, 12/16 `--ink-3`. The samples are drawn with 1 px `--ink-3` strokes, so they read on `--surface` (in `--base-line` they would be about 1.6:1 at that size): a dashed circle for rings; for landmarks an `--ink` 8 px rounded square beside a 6 px not-asked ring; two crossing lines for streets; a line with a dashed part for rail; a polygon outline for boroughs (PROPOSED, design, O-54).
- **The switch** (`ui/Switch`, PROPOSED, O-54): the TZ's "галочка" (t:1363) in its control shape (radius 4 px, no pill, t:1524): a 16×16 box with a 1 px `--ink-3` border and `--radius-control`; on, an `--ink` border with the shared tick (`ui/tick.module.css`, drawn with `currentColor` borders, so it survives forced colours); off, empty. The whole 32 px row is the hit area.
- **Never zero layers.** The switch whose turning off would leave no token on (counting the hidden tokens as found, §4) gets `aria-disabled="true"` and does nothing: with a link such as `layers=rings`, turning `Walking distance` off would give an empty value, which the codec rejects, so a reload would turn every layer on.
- **`Walking distance` chips:** four `Chip`s with a tick (multiple choice, t:1524) in a `role="group"` named `Walking distance`. They are shown only while the switch is on (hidden, not greyed: no dead controls, L1 §2.2). The last ticked chip gets `aria-disabled="true"`, as the model chips (§2.4), so `ring` is never empty.
- **Closing:** `Esc` and the button again close it and return focus to the button. A pointerdown outside, or focus moving outside (Tab out of the panel, or a click elsewhere), closes it without moving focus. "Outside" means outside both the button and the panel (`relatedTarget` for focus, `event.composedPath()` for pointers), so a click on `Display` while open closes it once and does not reopen it. A focus change with no `relatedTarget` (switching windows, a click on plain text inside the panel) does not close it; the pointerdown rule decides clicks. Opening moves focus to the first switch.
- **What a toggle does on the map:** `map.setLayoutProperty(id, 'visibility', 'visible' | 'none')` for every layer of its token (§3.8 `layerGroups.ts`), applied on every URL change and again on every `style.load` and after runtime layers are added. A layer missing from the active renderer is skipped. Hidden layers return no rendered features, so hover, clicks and the focus list follow by themselves (`map/interactions/pick.ts`); with `Landmarks` off the focus list holds only the selected landmark, and the station hide rule counts only the selected landmark (still never a business point; with no selection it hides nothing), so a station that is the selected landmark is not named twice (the lead's decision of 21 Nov, §3.10). As built, the landmark, ring and `roads-b` layers carry their visibility in their layout when they are added (`layerGroups.withVisibility`), so no frame shows them before the visibility is applied.

**Words**

| Key | Text | Ref |
|---|---|---|
| `display.button` | `Display` | t:249 |
| `display.onTheMap` / `display.baseMap` | `On the map` / `Base map` (CSS uppercases them, like `Filters`) | t:250-251 |
| `display.walkingDistance` | `Walking distance` | t:250, t:1443 |
| `display.landmarks` | `Landmarks` | t:250 |
| `display.streets` | `Streets` | t:251 |
| `display.rail` | `Tube & rail` | t:251 |
| `display.boroughs` | `Boroughs` | t:251 |
| `display.radius` | `200 m` / `500 m` / `1 km` / `2 km`, with a non-breaking space (a record keyed by radius) | t:250, t:1528 |
| `display.ringLabel` | `≈ 3 min` / `≈ 6 min` / `≈ 12 min` / `≈ 25 min`, non-breaking spaces | t:414 numbers; t:1443, t:868 form |
| `display.explain.walkingDistance` | `Rings around the landmark you open, when zoomed in. Straight line, 80 m a minute.` (a non-breaking space in `80 m`, t:1528) | PROPOSED, Revision 3 R-11; the rule is t:414 |
| `display.explain.landmarks` | `The stations and places we ask AI about, and those not asked yet.` | PROPOSED, R-11 |
| `display.explain.streets` | `Roads, with names when you zoom in.` | PROPOSED, R-11 |
| `display.explain.rail` | `Rail and Tube lines, with station names when you zoom in.` (the tiled renderer) | PROPOSED, R-11 |
| `display.explain.railSimple` | `Rail and Tube lines.` (the fallback renderer, which has no station names; `MapControls` gets the renderer as its required `choice` prop) | PROPOSED, R-11 |
| `display.explain.boroughs` | `Borough borders, with names when zoomed out.` | PROPOSED, R-11 |

**Data.** None from the API: the URL, the session (`useSession`) and the map.

**URL.** `layers` and `ring` become wired (§4): replace; not in Reset (they change only the view: the popover holds «со всем, что меняет только вид», t:249; `Reset (n)` resets filters, t:260); the title's full reset clears them (`resetUrl`). New actions in a "display (replace)" section of `state/urlActions.ts`: `setLayerShown(token, shown)` and `setRingRadii(radii)`.

**Accessibility.** APG Disclosure: the button has `aria-expanded` and `aria-controls`; the panel is `role="group"` with `aria-labelledby` = the button. Each group label is a `<span>` (`groupLabel` style) naming its `role="group"`. Each row is a `<button role="switch" aria-checked>` with its label as name and `aria-describedby` → its explanation. A disabled switch or chip uses `aria-disabled="true"` and stays focusable. A new Escape layer `display` (`hooks/useEscapeLayer.ts:5-8`), with the highest priority, `display 4 > panelOverlay 3 > about 2 > drawer 1`: the popover is open only while focus or the pointer is in it, so one Escape there closes the popover, never the panel overlay or a drawer level behind it.

**Files**

| File | Change |
|---|---|
| `src/state/layers.ts` [D1] | New, pure: the TZ token list in order (t:306), the synonym, the default set, the radius list, the token ↔ label keys |
| `src/state/urlSchema.ts:79-100, 188-239` [D1] | `UrlState`, `WIRED` and `DEFAULT_URL_STATE` gain `layers` and `ring`; the `tokenSet` builder (codecs in §4); `KEPT_PARAMS` follows by itself (`:224`) |
| `src/state/urlActions.ts` [D1] | `setLayerShown` (never removes the last on-token), `setRingRadii` |
| `src/ui/Switch.tsx` + `.module.css` [D2] | New: `role="switch"`, `aria-checked`, `aria-disabled`, the 32 px row and the box-and-tick look above |
| `src/features/display/DisplayControl.tsx` + `.module.css` [D2] | New: button, popover (the button's next sibling), focus moves, the closing rules above, the escape layer, the signed-out rule |
| `src/features/display/DisplayToggle.tsx` + `.module.css` [D2] | New: one row (switch, sample, explanation; the chips for `Walking distance`, shown only while it is on) |
| `src/features/display/DisplaySample.tsx` + `.module.css` [D2] | New: the five inline SVG samples |
| `src/features/display/DisplaySection.tsx`, `RingChips.tsx` (+ `.module.css`), `displayRows.ts`, `useCloseOutside.ts`, `useKeepTallest.ts` [D2, as built] | One job per file: a group with its label; the radius chips; which rows show and each row's line (`explanationOf(row, stationNames)`); the closing rules; the kept height |
| `src/hooks/useEscapeLayer.ts:5-8` [D2] | `display` layer and the new priorities |
| `src/map/MapControls.tsx` + `MapControls.module.css` [D2] | `<DisplayControl />` first in `.buttons`; `.buttons` stretches with `pointer-events: none`, each control `auto`; the header comment (no longer only the bottom-right corner); the required `choice` prop (passed by `MapScene`) picks the rail line's words |
| `src/features/phrase/PhraseLine.tsx` [D2] | The lead only while the `landmarks` token is on (§2.6) |
| `src/map/MapScene.tsx` [D3] | Call `useLayerVisibility(map)` |
| `src/map/useLayerVisibility.ts` [D3] | New: applies `BASEMAP_GROUPS` plus the `landmarks` and `rings` groups on every URL change and every `style.load` |
| `src/map/style/layerGroups.ts` [D3] | Add the `landmarks` and `rings` groups and `visibilityFor(layerId, layersOn)` |
| `src/map/createMap.ts` [D3] | The style's layers get `layout.visibility` from `visibilityFor(id, getUrlState().layers)` before the style is handed to MapLibre, so hidden layers never show in the first frames (`MapScene` mounts only after `style.load`, `useMapInstance.ts:33-35`); `roads-b` and `road-labels-b` (`:80-98`) are added with the current visibility too, so Streets off never shows B-roads after the first zoom to 12 |
| `src/map/useLandmarkLayers.ts:57-77` [D3] | `addAll` adds each layer with its visibility already in its layout |
| `src/styles/tokens.css` [D2] | `--popover-w: 280px` (PROPOSED); `--z-map-controls: 2`, `--z-drawer` 3, `--z-panel-overlay` 4 |
| `src/copy/en.ts` [D2] | The `display` block |

**Done-checks**

D2 (the URL and the popover only; the map does not react yet):

- [ ] Toggles and chips write `layers` and `ring`; the URL round-trips them; a link with `layers=…,hoods,…` or `coverage` keeps those tokens after any toggle; defaults never appear.
- [ ] With `layers=rings`, `Walking distance` is unavailable (focusable, does nothing); the last ticked ring chip likewise; the ring chips are hidden while `Walking distance` is off.
- [ ] `Esc` and the button close it and return focus to the button; an outside click and Tab out of the popover close it without moving focus; a click on `Display` while open closes it; one `Esc` with a drawer open closes only the popover (the narrow panel overlay closes as soon as focus leaves it for `Display`, §2.5.2).
- [ ] At 1024, 1280 and 1440 px with a drawer open, `Display`, `Whole London` and the credit never overlap.
- [ ] Signed out: only `Base map`.

D3 (the map side):

- [ ] Every toggle hides its layers in both renderers, `roads-b` too when it is added after Streets was turned off (fallback renderer, zoom to 12 with Streets off).
- [ ] A reload with `layers` set shows the hidden layers at no moment.

### 2.9 Walking-distance rings (item 9) [D3; glyph G2]

**Behaviour**

- **Drawn when** all hold: `anchor` is set and that landmark is on the map (one under `Outside the map` gets none); the `rings` token is on; the user is signed in. As built, the `rings` token acts only through the layers' visibility (§2.8); the ring data is empty only when there is no selection on the map or nobody is signed in.
- **Radii** from `ring` (default `500,1000`, t:309). The words are the TZ's numbers, never computed (t:414):

| Radius | Chip | Ring label |
|---|---|---|
| 200 | `200 m` | `≈ 3 min` |
| 500 | `500 m` | `≈ 6 min` |
| 1000 | `1 km` | `≈ 12 min` |
| 2000 | `2 km` | `≈ 25 min` |

- **Geometry:** one closed `LineString` of 128 vertices per radius around the landmark's `/points` position, by the spherical destination formula with R = 6,371,008.8 m (about 0.5 % accurate, enough for `≈`). Straight lines, as the TZ prefers to walking routes (t:418).
- **Labels along the ring:** the label is placed on the ring line itself (`symbol-placement: 'line'`, `symbol-spacing` 320 px, `text-keep-upright: true`, `text-max-angle` 30), so any visible arc carries its words. A single label point at the top would be off-screen whenever the top of the ring is, which at these zooms is usual (next item).
- **Zoom:** `RINGS_MIN_ZOOM = 13` (Revision 3 R-1; decision 9 had z15). Below z13 nothing is drawn. Sizes with MapLibre's 512 px tiles at 51.5° N (1.49 m per px at z15, 0.74 at z16, 0.37 at z17): at z15 the 500 m ring is about 672 px across and the 1 km ring about 1,345 px; at z16 twice that, at z17 four times. With a drawer open at 1280×800 the visible map is about 560×704 px, and a selection keeps the zoom at z15–17 (`cameraConstants.ts:14`). So right after a selection the default rings show as arcs at z15 and not at all at z16–17 (unless an arc crosses the view: checked, the 500 m arc through the view's centre is drawn and labelled at z15–17); at z13–14 they fit (z13: 84 / 168 / 336 / 672 px across for 200 m / 500 m / 1 km / 2 km), which is why R-1 starts them there.
- **Style (PROPOSED, O-39; the owner has not seen it):** line 1 px `--ink-3`, opacity 0.5, dash `[3, 3]`; labels Noto Sans Regular 11, `--ink-3`, the 1.5 px `--bg` halo, along the line as above. Never blue (t:1515).
- **The `≈` glyph (F2) must be in the map fonts first:** the label `≈ 6 min` is drawn by MapLibre from our glyph PBFs, which lack U+2248 today. The glyph build merges it (§3.12, G2). HTML text in L-2a contains no `≈` (the UI fonts' subsets stop at U+2215, so it would fall back to a system font); keep it that way.
- **Honest and modest:** only the landmark's API coordinates and the stated rule (80 m a minute, in a straight line); no request, no backend dependency. Place dots from №1 will sit on top later with nothing to change.

**Data.** `/points` `lat`, `lng` (c:90-91; decimals as strings, c:371) of the selected landmark, from `useLandmarkPlacement`.

**Source and layers.** Source `rings` (the TZ's name, t:1558), GeoJSON with `promoteId: 'key'`; one `LineString` feature per radius, with `key` (`ring-500`), `radius` and `label` (the words, from `copy.display.ringLabel`). Layers `rings-line` (line) and `rings-labels` (symbol along the line), both on all features and `minzoom` 13 (`RINGS_MIN_ZOOM`), placed directly above `edge-fade` and under the first landmark layer (`landmark-not-asked-dot`, §2.10), so landmark labels win every collision (t:1561). The source and layers are added in `addAll` with the landmark layers, on the first icon load and on every `style.load`. The data is set by an effect inside `useLandmarkLayers` that depends on `ready`, like the plaques' (`useLandmarkLayers.ts:41-47`), so a page opened with `anchor` gets its rings as soon as the source exists: a separate hook's first `setData` would run before `addAll` and do nothing (`map.getSource(...)?.setData`), and nothing would run it again. Updated when the selection, its position or `ring` changes (an empty collection when not drawn). `useLandmarkStyle` also returns a style generation that grows on every `style.load` re-add, and every data effect of `useLandmarkLayers` (plaques, selection, not-asked, rings) depends on it, so a style rebuilt after a lost WebGL context gets all its data back at once (at L-1 the plaques too stayed empty until the next change). As built, the ring data is keyed on the selection's longitude and latitude numbers, so a late `/questions`, which rebuilds the landmark objects, does not set it again. Rings take no part in label collision, so station and street names can draw over a ring (accepted); landmark labels win over ring labels by the layer order.

**URL.** `ring` (§4), and the `rings` token of `layers`.

**Files**

| File | Change |
|---|---|
| `src/lib/geoCircle.ts` [D3] | New, pure: `circle(center, radiusM, steps)`, using `EARTH_RADIUS_M` from `lib/geoDistance.ts` [G1] |
| `src/map/style/rings.ts` [D3] | New: source, two layers, `RINGS_MIN_ZOOM`, `ringFeatures(position, radii)` |
| `src/map/useLandmarkLayers.ts:24-90` [D3] | `addAll` adds the ring source and layers before the landmark layers; a ring data effect on `ready` and the style generation, beside the plaques' (above) |

**Done-checks**

- [ ] Trafalgar Square selected: at z15 dashed rings for `500 m` and `1 km`, each visible arc labelled `≈ 6 min` / `≈ 12 min`, the `≈` drawn (not a box or a gap) in both renderers; with the drawer open at 1280×800, the visible part of the 500 m ring carries its label.
- [ ] A reload of `?anchor=2&view=-0.12792,51.50792,15.5`: rings drawn without any click.
- [ ] Ticking `200 m` and `2 km` adds rings; unticking down to one leaves its chip unavailable; `Walking distance` off removes them; z12 shows none (Revision 3 R-1).
- [ ] A landmark under `Outside the map`: no rings.

### 2.10 `Not asked yet` on the map, and the nearest landmarks with questions (item 10) [U5]

**Behaviour**

- **When:** `/questions` (c:210) is fetched once at start-up, beside `/points` (Revision 3 R-5), under the same cache key the drawer uses (`queryKeys.questions`, `api/queries/keys.ts:23`), so the drawer reuses it and no second request is made (O-43, option B of L1 O-1). The map first draws the landmarks when both have settled, or 1.5 s after `/points` arrived, whichever comes first (`QUESTIONS_WAIT_MS` in `useLandmarkLayers`, counted from `/points`' `dataUpdatedAt`; measured 1,565–1,605 ms with a late `/questions`), so plaques do not turn into dots a moment later and no group number drops. The selected landmark is drawn at once: its look never depends on `/questions`.
- **Which landmarks:** a landmark with no geo question (no question with `air_point_id === landmark.id`, c:111, c:509, c:539) gets state `notAsked`. Every other landmark stays `unknown`: the neutral L-1 plaque, never claimed "asked".
- **The look** (t:376, t:1752; t:1504 gives the 1.5 px outline):
  - z9–11: a 3 px dot, `--base-line`, not clickable, no tooltip ("без клика");
  - from z12: a 6 px ring outlined 1.5 px `--unknown`, clickable;
  - no permanent label (the TZ gives none; quiet by design, O-51); the tooltip after 120 ms reads `{title} · Not asked yet`;
  - while a landmark is selected, the dots and rings dim to 55 % like the other plaques (`DIMMED_OPACITY`, `useLandmarkLayers.ts:96-100`; t:1753);
  - a plaque always wins over a not-asked dot when they overlap ("плашка всегда выигрывает", t:382, t:1740).
- **Layers:** their own unclustered source under the groups and plaques ("не спрошенные → … → плашки", t:1743). Groups `{n} landmarks` count plaques only, since not-asked landmarks are not in the clustered source; the Neighbourhood dropdown's `{n} landmarks` counts both (§2.5.2), and the README and the release notes state both definitions. `hood` filters both sources. A selected not-asked landmark is drawn by `landmark-selected` like any other (the selected look is one, t:1753) and filtered out of the not-asked layers, as the plaques are today.
- **Keyboard:** the rings join the focus list from z14, after the plaques in view (one hidden button each, named `{title} · Not asked yet`); Enter selects. At z12–13 they stay click-only, like the grouped plaques, so a central view does not put dozens of not-asked stops before `Display` and the zoom buttons (t:898); Search is the full keyboard path. Focus shows the TZ's focus ring, 2 px `--focus` with a 2 px gap (t:1509), as on plaques (L1 §6.4): a layer `landmark-not-asked-focus` right above the ring layer (circle, radius 5 so that it starts 2 px outside the 6 px ring, stroke 2 px `--focus`, fill opacity 0, `circle-stroke-opacity` 1 with feature state `focus`, else 0).
- **Search:** landmarks with questions first, then not-asked landmarks (each group by title), then neighbourhoods. A not-asked row shows `Not asked yet` in grey where the type would be. Until `/questions` has loaded the order is L-1's.
- **Loading text fix:** `/questions` counts as a chain query (`api/queries/keys.ts:30-33`), so loaded at startup it would show `Loading answers…` with no landmark open. `Loading answers…` now shows only while a landmark is open.
- **Fallback:** while `/questions` loads, or if it fails, every landmark stays a neutral plaque. A failure shows the existing `Couldn't load · Retry` banner (the query has an observer).
- **The not-asked drawer** (`We haven't asked AI about {landmark} yet.`, t:467) gains one line under the sentence, when the landmark is on the map and at least one other placed landmark has a geo question: `Nearest landmarks with questions:` then up to three of them, nearest first, each a text button `{title} {distance}`, separated by `ui/Separator`, in the shape of t:1778 (`Nearby: Covent Garden 350 m · Piccadilly Circus 400 m`). A click selects that landmark (`anchor`, push) and the camera flies there.
  - Candidates: placed landmarks other than this one with at least one geo question and `air_place_id` null (c:89); ordered by straight-line distance, then title. No radius (t:1659's example is 2.8 km away). Business points are left out: a client's café named in another landmark's drawer would read as the product pointing visitors to a client (t:1187, decision 25), and the station hide rule leaves them out for the same reason (§3.10).
  - Distance (t:1832): up to 1 km in steps of 10 m (`350 m`); from 1 km in steps of 0.1 km (`2.7 km`); the unit is chosen on the distance rounded to 10 m, so 995 m reads `1.0 km`, and kilometres are rounded from the raw distance (so 1,049 m reads `1.0 km`, not `1.1`); a non-breaking space before the unit (t:1528).
  - The TZ's `Nearest landmark we asked at` and its `Show {landmark}` / `Ask us to check here` buttons need №3 and №16; ours names what 1.6.0 knows (O-43).
  - The B-7 caveat (§0.6) is written into the README and the release notes.

**Words**

| Key | Text | Ref |
|---|---|---|
| `map.notAsked` | `Not asked yet` | t:376, t:1752, t:1807 |
| `map.notAskedTitle(title)` | `{title} · Not asked yet` (tooltip and focus-list name) | words t:376; the join is PROPOSED (O-51) |
| `search` grey type for not-asked rows | `map.notAsked` | t:261 group `NOT ASKED YET` |
| `empty.nearestLabel` | `Nearest landmarks with questions:` | PROPOSED; t:467, t:1809 `Nearest landmark we asked at` needs №3 |
| `empty.nearestItem(title, distance)` | `{title} {distance}` | t:1778's join |
| `distance.metres(n)` / `distance.kilometres(x)` | `{n} m` / `{x} km`, non-breaking space | t:1528, t:1832 |

**Data and computation**

- `/points` (c:199; schema c:85-93) and `/questions` (c:210; `air_point_id` c:111; sample c:505-537; "point present = geo" c:539).
- The state is set in the adapter: `mapAdapter.toLandmarks` (`api/mapAdapter.ts:63-75`) gains a fourth input, the adapted questions (`undefined` while loading or failed → every state `unknown`). When the backend's asked status arrives (№3), this one function changes (L1 O-1's "one place").
- Distances: `distanceMetres(a, b)` (haversine, R = 6,371,008.8 m) in `src/lib/geoDistance.ts` [G1], over `/points` lat/lng (c:90-91).
- The map and the drawer agree in one direction only. The drawer calls a landmark not asked when it has no geo question **or** no counted answer in all time (`model/emptyState.ts:47-48`); the map knows only the first. So a landmark with questions but no counted answer is a neutral plaque on the map, opens `We haven't asked AI about … yet.`, and can appear in another drawer's `Nearest landmarks with questions:`. The map cannot know more without `/responses` per landmark, the N+1 the TZ rules out (t:1216, t:1223); №3 closes the gap. Accepted, and stated in the release notes' honesty gaps.

**URL.** `anchor` (push) from the nearest buttons and the ring clicks; nothing new.

**Accessibility.** The not-asked dots below z12 are not focusable (not clickable, by the TZ). The nearest buttons are ordinary text buttons; their names include the distance.

**Files**

| File | Change |
|---|---|
| `src/api/queries/questions.ts` | New: `questionsQueryOptions` (`queryKeys.questions`, `queryFn` via `getQuestions` and `toQuestion`, `ONCE_PER_SESSION`) and `useQuestions(enabled: boolean): QueryView<Question[]>`, an observer of that one key, enabled when signed in and `enabled`. A disabled observer still reads what the cache holds |
| `src/api/queries/chain.ts:30-36` | Build its `/questions` observer from `questionsQueryOptions` (still enabled only with a landmark) |
| `src/api/queries/reference.ts:56-75` | `useLandmarks()` calls `useQuestions(true)` and passes `questions.data` to `toLandmarks`, so `/questions` starts beside `/points` (Revision 3 R-5) |
| `src/api/queries/index.ts` | Export `useQuestions` |
| `src/api/mapAdapter.ts:63-75` | `toLandmarks(points, categories, districts, questions)`, memoised on four inputs; `toLandmark` sets `state` |
| `src/api/model.ts:10-11` | The comment: `notAsked` is now produced (no geo question); the other two states still need №3 |
| `src/features/phrase/useLoadingText.ts:8-15` | `chainLoading` = `useChainLoading()` and a landmark is open (`useOpenLandmark()`) |
| `src/map/style/landmarks.ts:19-36, 85-98, 114-209` | `NOT_ASKED_SOURCE = 'landmarks-not-asked'` (GeoJSON, `promoteId: 'id'`, no clustering); `LANDMARK_LAYER.notAskedDot` (`landmark-not-asked-dot`: circle, `maxzoom` 12, radius 1.5, `--base-line`), `LANDMARK_LAYER.notAskedRing` (`landmark-not-asked-ring`: circle, `minzoom` 12, radius 1.5, fill opacity 0, stroke 1.5 px `--unknown`) and `LANDMARK_LAYER.notAskedFocus` (`landmark-not-asked-focus`, above), first in `landmarkLayers()`; `FIRST_LANDMARK_LAYER` exported for §2.9 |
| `src/map/useLandmarkLayers.ts:24-101` | Split the placed, `hood`-filtered landmarks into plaques (state ≠ `notAsked`) and not-asked; `setData` both sources; the selection filter and the 55 % dimming cover the not-asked layers too; the style generation of §2.9 |
| `src/map/interactions/pick.ts:10-15, 24-41, 66-79` | `PickedLandmark.notAsked`; the ring layer joins the single layers; `pickAt` queries plaques and groups at the point first, then the ring layer in a box `NOT_ASKED_HIT_PX = 12` px on each side of the pointer, a 24 px target like the TZ's hit zone for places (t:1518), tested on the ring's centre (MapLibre's box query also returns rings that only touch the box, which would widen it to 30 px); `PickedLandmark.selected` (from the feature's source) sends the focus ring to the selected source; `landmarksInView` lists the plaques first, then the not-asked rings, the rings only from z14 |
| `src/map/interactions/focusRing.ts:20-33` | Feature state on `NOT_ASKED_SOURCE` for a not-asked landmark (and on `SELECTED_SOURCE` for the selected plaque, §1.4); it remembers the source of the focused id, so `clear()` removes the state where it was set (L-1 assumed `LANDMARK_SOURCE`). As built, state is set or removed only while `map.getSource()` returns that source, and when the landmarks in view change, a focused landmark that is gone is cleared and one whose entry changed (look, name, position, selection) is focused again on its new source |
| `src/map/useLandmarksInView.ts` | As built: `sameLandmark` compares `notAsked`, the title, the position and `selected`, not only ids, so a landmark that changes state (a late `/questions`, a Retry) gets a fresh focus-list entry |
| `src/map/Tooltip.tsx:18` | `copy.map.notAskedTitle(title)` for a not-asked landmark |
| `src/map/FocusList.tsx:28` | The same words as the button's name |
| `src/features/filters/searchMatch.ts:8-11, 28-39` | Landmark results gain `notAsked`; the index orders landmarks with questions first |
| `src/features/filters/SearchResults.tsx:52-55` | The grey type reads `Not asked yet` for a not-asked landmark |
| `src/features/landmark/model/nearest.ts` | New, pure: `nearestWithQuestions(landmarkId, onMap, questions, 3)`; its inputs come from `useLandmarkPlacement()` and `useQuestions(true)` (the chain has fetched `/questions` already) |
| `src/lib/numbers.ts` | `roundDistance(metres): { unit: 'm' \| 'km'; value: string }` by the t:1832 rule |
| `src/features/landmark/landmarkLevel/NearestWithQuestions.tsx` + `.module.css` | New: the label and the buttons |
| `src/features/landmark/landmarkLevel/LandmarkLevel.tsx:63-69` | Render it under the not-asked sentence |
| `src/copy/en.ts` | The keys above |

U5 uses `lib/geoDistance.ts` and the `unknown` map token, both made by G1 (§9).

**Done-checks**

- [ ] Mock, company 2: The Ned (no geo question) is a 3 px dot at z9–11 and a 6 px ring from z12; Trafalgar Square stays a plaque; no group ever counts The Ned (on the mock no group forms at all: the two points are about 28 px apart at z9). With Trafalgar Square selected, The Ned's ring is dimmed.
- [ ] Keyboard at z14: Tab reaches Trafalgar Square's plaque, then The Ned's ring, which shows a 2 px ring with a 2 px gap; at z12–13 The Ned is not in the focus list.
- [ ] The Ned's ring: tooltip `The Ned · Not asked yet`; click opens `We haven't asked AI about The Ned yet.` and `Nearest landmarks with questions: Trafalgar Square 2.7 km` (the mock points are about 2.7 km apart, `mock/server.js:985-986`); the button flies there.
- [ ] Nothing open: no `Loading answers…` while `/questions` loads (mock `LATENCY=9000`).
- [ ] `RESPONSES=error500` changes nothing here; a failing `/questions` (no mock switch: check by blocking the URL in DevTools) leaves every plaque neutral and shows the banner.
- [ ] Search `e` (both titles contain it; `the` matches only The Ned): L-1 lists The Ned first (title order), L-2a lists Trafalgar Square first and The Ned second with `Not asked yet` in grey.

---

## 3. The full basemap (item 11) [G1–G6]

### 3.1 What it is, and what stays out

- **It is the map, not data.** Streets, buildings, rail, water, parks and boroughs are OS and ONS reference geography under the OGL, built once into a static file (t:342, t:928, t:1288, t:1564). The contract has no endpoint for them, and they hold no landmark, place, neighbourhood, street entity or count. API data stays in separate GeoJSON sources drawn above (t:1290 item 3, t:1558).
- **Products, all already credited:** OS Open Roads (all streets), OS OpenMap Local (`Building`, `RailwayStation`, `RailwayTrack`, `RailwayTunnel`, `TidalWater`, `SurfaceWater_Area`, `NamedPlace` Hydrography), OS Open Greenspace (parks), ONS Local Authority Districts (boroughs). No OSM, TfL or Google; no TfL colours or roundels (t:337).
- **Left out on purpose:**
  - `NamedPlace` populated places (Soho, Mayfair…): they would pre-empt the editorial neighbourhoods (№7, t:349, t:391) and OS lacks Covent Garden and Chinatown;
  - `ImportantBuilding` and `FunctionalSite` names (schools, hospitals, museums): POI-like labels that would compete with landmarks and with places AI named (№1);
  - OpenMap Local `Road` (a cartographic duplicate of Open Roads, dual carriageways drawn twice);
  - woodland, foreshore, tidal boundaries, streams, roundabouts, road tunnels as areas: not in the TZ; the map stays quiet;
  - rail line identity and names (not in OGL data; O-15 closed).
- **Two renderers, one look.** The tiled renderer reads the archive; the fallback is the L-1 GeoJSON map, unchanged. Both use the same layer ids for what they share, so the Display toggles work through one map of ids (§3.8).

### 3.2 The build pipeline (`scripts/geo/`)

Pure Node and WebAssembly, as L-1 (`scripts/geo/README.md:17-18`): mapshaper for selection, reprojection, clipping, joining and simplification; `@maplibre/geojson-vt` and `@maplibre/vt-pbf` to cut Mapbox Vector Tiles; our own PMTiles v3 writer (about 110 lines, proven in the probe: 7,914 tiles written and read back byte-identical by the official client).

```sh
GEO_CACHE=/private/tmp/claude-501/-Users-hereiam-dev-AICONNECT/3576c69f-9cc6-4bba-89a1-3625b07266ab/scratchpad/geo-cache npm run geo:build
```

The cache holds the 2026-10 OS releases and the ONS boroughs already; nothing is downloaded again. Building extracts add about 0.6–1 GB to the cache and work files about 0.3 GB. **The disk is about 96 % full (8.7 GB free)**: keep the cache and work files outside the project, delete nothing the owner keeps, and check free space before G3. As built: the cache is 3.2 GB (the `Building` extracts alone 1 GB); a reboot on 20 Nov emptied it and the next build downloaded the same OGL files again (287 s), with byte-identical outputs; later runs take 125–159 s at 1.8–2.4 GB peak memory.

| Step | What | Files |
|---|---|---|
| 1 | Settings: products (`OS_PRODUCTS.openMapLocal.layers` += `Building`, `RailwayStation`, `NamedPlace`), the zoom plan, filters, simplification, archive name and budgets; `OUTPUTS` += `stations`, `water-labels` | `scripts/geo/config.mjs:19-29, 67-86` and new sections `STREETS`, `BUILDINGS`, `STATIONS`, `WATER_LABELS`, `TILES`, `ARCHIVE` |
| 2 | All streets: per grid square select, reproject, clip, keep fields; then join by (kind, name, tunnel, band) and Douglas–Peucker 1 m | `scripts/geo/layers/streets.mjs` (new). `layers/roads.mjs` stays unchanged: it builds the fallback files |
| 3 | Buildings, written per z10 block (12 blocks) so tiling memory stays low. As built (mapshaper needed 1.7 GB just to read one square's file): each square's `.shp` records are streamed byte for byte into one small Shapefile per z10 block a building comes within 100 m of; then per block mapshaper reprojects from the square's own `.prj`, clips and simplifies (Visvalingam 1.5 m). Duplicates on square edges are dropped by keeping the copy whose box centre lies in its square | `scripts/geo/layers/buildings.mjs`, `lib/shapefile.mjs` (new) |
| 4 | Stations: merge same-name points within 400 m (at their mean position), set `interchange`, write `public/geo/stations.geojson` | `scripts/geo/layers/stations.mjs` (new) |
| 5 | Water names: `NamedPlace` `Hydrography` in the frame; where OS gives one spot two names, the name with fewer points keeps it; same-name points within 1 km merged; each label gets its first zoom, `minzoom` (§3.11); write `public/geo/water-labels.geojson` | `scripts/geo/layers/water-labels.mjs`, `lib/points.mjs`, `lib/label-zooms.mjs` (new) |
| 6 | Full-detail copies of water, parks, rail and boroughs for the tiles; the public GeoJSON outputs stay byte-identical to L-1 | `scripts/geo/layers/water.mjs`, `parks.mjs`, `rail.mjs`, `boroughs.mjs` (one extra work output each) |
| 7 | Tile cutting: per source-layer and zoom band, geojson-vt, then vt-pbf, then gzip | `scripts/geo/lib/tiles.mjs` (new) |
| 8 | The archive writer | `scripts/geo/lib/pmtiles.mjs` (new) |
| 9 | Check: read back every tile with the official client, header against the frame, per-zoom sizes against the budgets; fail the build on any breach | `scripts/geo/lib/check-archive.mjs` (new) |
| 10 | Manifest (`archive`, `stations`, `water-labels`), `ATTRIBUTION.md` (§3.14), the build's steps, the README | `scripts/geo/lib/manifest.mjs`, `lib/attribution.mjs`, `build.mjs:57-84`, `README.md` |

Same inputs, same bytes: inputs sorted, no timestamps, a fixed gzip level and an mtime of 0, tile ids and directories in order. Peak memory in the probe was 1.5–1.9 GB. Every file under `public/geo/` is written under a temporary name in the same folder and renamed into place, so the dev server of the other track never reads half a file (§0.8). As built, everything is first written to a staging folder in the cache (`<cache>/work/public`); only after every check has passed is each changed file copied into `public/geo/` as `<file>.part` and renamed (the archive first, the manifest last); unchanged files keep their bytes and modification time, and a failed build changes nothing there (`lib/publish.mjs`).

### 3.3 Selection per source-layer

Each feature gets a build-time `band` (the first zoom at which it appears); it is not written into the tiles. Each source-layer is cut once per band from the features whose band is at or below it, and each zoom takes its tiles from its own band.

| Source-layer | OS source and fields → our properties | Bands | Simplification |
|---|---|---|---|
| `roads` | Open Roads `RoadLink`. `function` → `kind`: Motorway → `motorway`, A Road → `a`, B Road → `b`, Minor Road → `minor`, Local Road → `local`, Local Access Road → `access`, Restricted Local Access Road → `restricted`, Secondary Access Road → `secondary`. `name1` → `name` (written only when non-empty). `structure` = Road In Tunnel → `tunnel: true` (written only when true) | z9 motorway and a; z12 b; z14 minor, local, and every `formOfWay` = Slip Road whatever its kind ("all streets", t:336); z15 access, restricted, secondary ("small streets", t:1546) | joined by (kind, name, tunnel, band); DP 1 m on the z15 input; geojson-vt tolerance 3 of 4096 at z9–14 |
| `buildings` | OpenMap Local `Building`; no properties (OS gives only `ID` and FEATCODE 15014) | z15 only; MapLibre overzooms to z18 | Visvalingam 1.5 m; the whole frame (O-45) |
| `rail` | `RailwayTrack` Multi Track and Single Track (Narrow Gauge dropped, as L-1) → `kind: surface`, `tracks: multi \| single`; `RailwayTunnel` → `kind: tunnel` | z9 | joined per (kind, tracks); DP 1 m |
| `water` | `TidalWater` + `SurfaceWater_Area`, gaps closed 20 m as L-1, `kind: tidal \| inland`; bodies of 0.5 ha and up | z9 | Visvalingam 2 m tidal, 3 m inland; coarser below z15 by tolerance |
| `parks` | Greenspace `Public Park Or Garden`, `area_ha` to one decimal | z9 ≥ 10 ha; z12 ≥ 2 ha; z14 ≥ 0.1 ha (small squares and gardens) | 2 m |
| `boroughs` | ONS BFE, `code` (GSS) | z9 | Full resolution (BFE is ONS's full-resolution file, `scripts/geo/config.mjs:48`), shared edges kept; nothing beyond geojson-vt's tolerance at z9–14, and a Douglas–Peucker of at most 1 m on the z15 input only if the §3.6 size checks need it (the lead's "full detail"; at z15–18 L-1's 15 m would be 10–40 px off the OS streets and buildings). The fallback `boroughs.geojson` stays 15 m (L-1, `config.mjs:102-104`) |

### 3.4 The archive

- **File:** `public/geo/london-<sha8>.pmtiles`, served at `/ai-connect/london/geo/london-<sha8>.pmtiles`. `<sha8>` = the first 8 hex digits of the file's SHA-256, so a new build is a new name and nothing stale is read from a cache (Rack sends no ETag on 206 answers). The build removes older `london-*.pmtiles` from `public/geo/`; keeping the previous archive on the server for one release is a deployment choice (§3.15). As built: `london-ed14ad82.pmtiles`, 32.60 MB, 8,990 tiles. They do not fit the 16,257-byte root directory, so the writer uses leaf directories (three leaves of up to 4,096 entries, a 47-byte root); each view pays one leaf fetch of about 6–8 KB, included in the sizes of §3.13.
- **Format:** PMTiles v3. Header 127 bytes; root directory in the first 16,384 bytes when it fits (at most 16,257 bytes), else leaf directories (tested in the probe with 28,417 tiles); tile ids from the official client's `zxyToTileId`; identical tiles stored once (SHA-256) with run lengths; `clustered: true`; internal and tile compression gzip; tile type MVT; `minZoom` 9, `maxZoom` 15; bounds = `manifest.maxBounds` (the frame); centre at the middle of `londonBounds`, zoom 10.
- **Tiles:** MVT version 2, extent 4096, buffer 64, one MVT layer per source-layer of §3.3.
- **Metadata (JSON):** `name` (`London Through AI Eyes basemap`), `attribution` (the credit line of §3.14, verbatim), `vector_layers` (id, minzoom, maxzoom, fields per source-layer), `generator` (the two libraries and their versions).
- **`manifest.json` gains:**

```json
"archive": {
  "file": "london-<sha8>.pmtiles",
  "bytes": 0,
  "sha256": "…",
  "minzoom": 9,
  "maxzoom": 15,
  "bounds": [-0.58284, 51.24187, 0.40657, 51.7368],
  "layers": { "roads": { "minzoom": 9, "maxzoom": 15, "properties": ["kind", "name", "tunnel"] } },
  "zoomBytes": { "9": 0, "10": 0 }
}
```

  (`layers` lists all six source-layers; `zoomBytes` all of z9–15.) `layers` gains `stations` and `water-labels` with the usual file, geometry, properties, features, bytes and gzipBytes. A malformed or missing `archive` entry is not a manifest failure: the app draws the fallback.

### 3.5 The label files (GeoJSON, tiled renderer only)

| File | Content | Properties | Size |
|---|---|---|---|
| `stations.geojson` | OS `RailwayStation` in the frame; two points with the same name within 400 m merged (Elephant and Castle, Bond Street, City Thameslink, Tottenham Court Road; Bethnal Green, 600 m apart, stays two) | numeric feature `id` (stable: by name, then coordinates); `name` = `DISTNAME` as given (no "Station"; sometimes with the line, "Edgware Road Bakerloo Line"); `interchange` = true when the OS class names two modes ("Railway Station And London Underground Station") or a merged pair had different classes, written on every feature as a boolean (`true` or `false`) | As built: 727 OS points → 723 stations, 76 of them interchanges (King's Cross and King's Cross St Pancras stay separate), 12.9 KB gzip |
| `water-labels.geojson` | OS `NamedPlace` with `CLASSIFICA` = Hydrography in the frame (River Thames, Grand Union Canal, River Lea, Regent's Canal, River Wandle…); where OS gives one spot two names, the name with the fewest points keeps it (8 of 806 points: six Regent's Canal points OS also names "Grand Union Canal", one River Lea point at Tottenham Hale, one River Wey point); same-name points closer than 1 km merged, keeping the lowest OS id | `name` = `DISTNAME`; `size` = `small` \| `medium` \| `large` from `FONTHEIGHT`; `minzoom`, the label's first zoom (§3.11) | As built: 756 labels, 513 names, 11.6 KB gzip |

`borough-labels.geojson` and `park-labels.geojson` stay as they are and are used by both renderers.

### 3.6 The build check (`check-archive.mjs`)

The build fails unless all of these hold:

- every written tile reads back through the official `pmtiles` client (a Node file `Source`) and equals, after decompression, what was written; an absent tile returns `undefined`;
- the header: spec version 3, tile type MVT, zooms 9–15, bounds equal to `manifest.maxBounds` within 1e-6°;
- z9–13 together ≤ 5 MB (t:342, t:1564);
- the start view (the z9 tiles covering `londonBounds`; whole London at a 1600×984 map is z9.6) ≤ 400 KB (t:1564);
- the views Trafalgar Square z15 and Seven Kings z15 (the densest buildings), each at 1600×984, ≤ 400 KB;
- the largest tile ≤ 128 KB (§1.5);
- the whole archive ≤ 60 MB (a sanity cap; the TZ guessed 60–90 MB, the probe estimated 40–45 MB; as built 32.60 MB).

It prints bytes per zoom and per source-layer, and the largest tile per zoom. As built, it is stricter: it also checks §3.13's Trafalgar Square z12 and z14 views, every view counts the header, metadata, leaf directories and start files, budgets are decimal (1 KB = 1,000 B), and the gzip OS byte is fixed (255) so the bytes do not depend on the platform.

### 3.7 Opening the archive at run time, and the fallback

`src/map/archive.ts` (new; map chunk only, §0.7) exports `openBasemap(frame): Promise<BasemapChoice>`, where `BasemapChoice` is `{ kind: 'tiled'; sourceUrl: string }` or `{ kind: 'simple' }`. It runs once per page (a module-level promise, so React StrictMode's double mount is safe):

1. No valid `frame.archive` → `simple`.
2. Register the protocol once: `const protocol = new Protocol()` and `addProtocol('pmtiles', protocol.tile)` (MapLibre 6.19 exports `addProtocol`).
3. ``url = new URL(`${BASE}geo/${file}`, location.href).href``; `const archive = new PMTiles(url)`; `protocol.add(archive)`, so the header is fetched once and shared with MapLibre.
4. `await archive.getHeader()`, raced against `ARCHIVE_HEADER_TIMEOUT_MS = 2000` (Revision 3 R-4: 4 s alone exceeded the 2.5 s first-map budget, with a blank map, before the fallback even started).
5. Check: `specVersion === 3`, `tileType === TileType.Mvt`, `minZoom === 9`, `maxZoom === 15`, bounds within 1e-6° of `frame.maxBounds`.
6. Pass → `{ kind: 'tiled', sourceUrl: 'pmtiles://' + url }`. Any failure (404, no Range, timeout, wrong header; as built, a missing `archive` entry too) → one `console.warn('basemap archive unavailable (…); drawing the simple layers')` and `simple`. No banner: the map is whole either way.

`src/map/useBasemapChoice.ts` (new) turns the promise into state. `useMapInstance` creates the map only once both the frame and the choice are known; until then the map region shows `--bg`, as at L-1 start-up. `createMap(container, frame, choice, options)` builds the tiled style or the simple style; the deferred `roads-b` (L1 §6.2) exists only in the simple style.

The simple style is the L-1 style: same layers, sources and look (`map/style/basemap.ts:60-83` at L-1), with two changes: B-road labels sit under the A-road labels (Revision 3 R-7), and the name filter is the shared `['all', ['has', 'name'], ['!=', ['get', 'name'], '']]`, which behaves as L-1's (every fallback road carries a string name). It has no buildings, no extra streets, no station or water names. Its first view costs 604 KB as at L-1 (L1 §1.3).

### 3.8 Shared layer factories, ids and groups

| File | Role |
|---|---|
| `src/map/style/basemap.ts` | Keeps its path and becomes the shared module: fonts (`FONT_REGULAR`, newly exported; `FONT_MEDIUM`, `FONT_SEMIBOLD`), `labelHalo`, the layer-id constants (`BASEMAP_LAYER`), every basemap constant of §3.9, and one factory per layer that takes where its features come from (a GeoJSON source id, or `base` plus a source-layer and a filter). **Interface for Track U:** `FONT_MEDIUM`, `FONT_SEMIBOLD` and `labelHalo` keep today's names and signatures (`style/landmarks.ts:16` imports them) |
| `src/map/style/basemapSimple.ts` | New: today's `basemapStyle` and the `roads-b` deferral (`ROADS_B`, `ROADS_B_BEFORE`, `roadsBSource`, `roadsBLine`, `roadsBLabels`), moved from `basemap.ts:22-33, 48-95` |
| `src/map/style/basemapTiled.ts` | New: the tiled style: source `base` = `{ type: 'vector', url: sourceUrl }`, the GeoJSON label sources, `stations` with an empty collection (filled at run time, §3.10), the layers of §3.9 |
| `src/map/style/stations.ts` | New, made by G4 (so `basemapTiled.ts` can import it): the two station-label layers and their base filters. G5 adds the hide rule at run time without touching it |
| `src/map/style/basemapSources.ts:7-16, 21, 29` | `BASEMAP_FILES` += `stations`, `water-labels`; `STATIONS_FILE = 'geo/stations.geojson'` (for `getStaticJson`); `archiveUrl(file)`. Stays free of MapLibre and pmtiles imports (§0.7) |
| `src/map/style/layerGroups.ts` | New: `BASEMAP_GROUPS: Record<'streets' \| 'rail' \| 'boroughs', readonly string[]>` (below). D3 adds `LAYER_GROUPS` (with `rings` and `landmarks`), `TOGGLED_LAYERS`, `visibilityFor(layerId, layersOn)` and `withVisibility(layer, layersOn)` |
| `src/map/style/edgeFade.ts` | Unchanged; `edge-fade` stays the top of the basemap in both styles |

```ts
export const BASEMAP_GROUPS = {
  streets: ['roads-small', 'roads-minor', 'roads-main', 'roads-b',
            'road-labels-minor', 'road-labels-b', 'road-labels-main'],
  rail: ['rail', 'rail-tunnel', 'station-labels-other', 'station-labels-interchange'],
  boroughs: ['boroughs-line', 'borough-labels'],
} as const;
```

Buildings, parks, water and water names belong to no group: they have no toggle.

### 3.9 The layers, bottom to top

"Both" means the same id in both renderers; "tiled" means the tiled renderer only. Colours come from `tokens.css` through `map/style/tokens.ts`. Every symbol layer uses one of the three Noto stacks; no italics (t:855). Line widths, opacities, sizes and fades not from the TZ are ours, one constant each in `basemap.ts`, each marked `PROPOSED (needs owner)` next to its constant and listed under O-54 (the TZ's map typography table, t:1476-1486, has no station or water row).

| # | Layer id | In | Type, source, filter | Zoom | Paint (tokens) |
|---|---|---|---|---|---|
| 1 | `background` | both | background | all | `--bg` |
| 2 | `boroughs-line` | both | line; simple `boroughs`, tiled `base/boroughs` | 9–18 | 0.5 px `--base-line`, no fill (t:333) |
| 3 | `parks-fill` | both | fill; simple `parks`, tiled `base/parks`; z9–11 only `area_ha >= 10` (`PARK_MIN_HA_CITY`) | 9–18 | `--park` (t:335). Tiles carry ≥ 2 ha from z12 and ≥ 0.1 ha from z14 |
| 4 | `water-fill` | both | fill; simple `water`, tiled `base/water` | 9–18 | `--water` (t:334) |
| 5 | `water-shore`, `water-shore-outer` | both | line; `kind == 'tidal'` | 9–18 | two 0.5 px `--water` lines, the outer one at `line-offset` −2 px (L1 §6.3) |
| 6 | `buildings` | tiled | fill; `base/buildings` | 15–18 | `--building` (PROPOSED, §6); `fill-opacity` 0 at z15 → 1 at z15.5 (PROPOSED, O-54; "очень светлые блоки", t:338; t:1548 asks only that objects appear by zoom with a 150 ms opacity transition, which the style's `transition` already gives) |
| 7 | `roads-small` | tiled | line; `base/roads`, `kind` in `access`, `restricted`, `secondary` | 15–18 | 0.5 px `--base-line`, opacity 0.5 (the value PROPOSED, O-54; "small streets", faint from z15: O-45) |
| 8 | `roads-minor` | tiled | line; `base/roads`, `kind` in `minor`, `local` | 14–18 | 0.5 px `--base-line` (t:336 "все улицы с z14") |
| 9 | `roads-main` | both | line; simple `roads-main`, tiled `base/roads` `kind` in `motorway`, `a` | 9–18 | `--base-line`; simple 0.5 px (t:336); tiled 0.5 px up to z13, then 1 px at z15 and 1.5 px at z17, linear between (O-55, accepted in Revision 3; PROPOSED); tunnels like other roads (O-15) |
| 10 | `roads-b` | both | line; simple `roads-b` (source added on the first zoom ≥ 12), tiled `base/roads` `kind == 'b'` | 12–18 | `--base-line`; simple 0.5 px; tiled 0.5 px up to z13, 0.75 px at z15, 1 px at z17 (O-55; PROPOSED) |
| 11 | `rail` | both | line; simple `rail`, all kinds, all zooms (L-1); tiled `base/rail`: every kind below z12, `kind == 'surface'` from z12 | 9–18 | 0.75 px `--base-line`, 60 % (t:1554) |
| 12 | `rail-tunnel` | tiled | line; `base/rail` `kind == 'tunnel'` | 12–18 | the surface paint (0.75 px `--base-line`, 60 %) with dash `[3, 2]` (Revision 3 R-6; PROPOSED, O-50) |
| 13 | `borough-labels` | both | symbol; `borough-labels.geojson` | 9–11 | as L1 §6.3 row 9 |
| 14 | `park-labels` | both | symbol; `park-labels.geojson`, the three parks of t:335 | 11–18 | as L1 §6.3 row 10 |
| 15 | `water-labels` | tiled | symbol; `water-labels.geojson`; each label from its own first zoom, `['>=', ['zoom'], ['get', 'minzoom']]` (§3.11) | 12–18 | Noto Sans Regular 11 (size PROPOSED, O-54), `--map-water-label` (PROPOSED, §6), 1.5 px `--bg` halo, upright and horizontal; `text-max-width` 8 em; `text-variable-anchor` center, bottom, top, left, right with `text-radial-offset` 0.6 em and `text-justify: auto`, so a label that collides moves beside its point (all PROPOSED, O-54; §3.11) |
| 16 | `road-labels-minor` | tiled | symbol along the line on `minor` and `local`; `name` present and not `''` | 14–18 | Noto Sans Regular 11, `--map-street-label` (t:1485; O-33), halo |
| 17 | `road-labels-b` | both | the same on B-roads. Tiled: here, between minor and main. Simple: added with `roads-b` on the first zoom ≥ 12, now right under `road-labels-main` (Revision 3 R-7; L-1 put it above, under `edge-fade`) | 14–18 | as row 16 |
| 18 | `road-labels-main` | both | the same on `motorway` and `a` | 14–18 | as row 16 |
| 19 | `station-labels-other` | tiled | symbol; source `stations`, `['!=', ['get', 'interchange'], true]`, minus the hidden ids (§3.10) | 14–18 | Noto Sans Regular 11, `--ink-3`, halo, `text-padding` 4 px (PROPOSED, O-54); text only, no symbol |
| 20 | `station-labels-interchange` | tiled | the same, `['==', ['get', 'interchange'], true]` («названия узловых станций», t:349; "все станции" from z14, t:350, t:1545) | 12–18 | as row 19 |
| 21 | `edge-fade` | both | fill; built at run time from `manifest.maxBounds` | all | as L1 §6.3 row 12 |
| 22+ | `rings-line`, `rings-labels` (§2.9, from z13); `landmark-not-asked-dot`, `landmark-not-asked-ring`, `landmark-not-asked-focus` (§2.10); the landmark layers (L1 §6.4), with `landmark-selected-focus` between the selected plaque and its label (§1.4) | — | — | — | — |

- **Label priority.** MapLibre places higher layers first, so the order gives: selected landmark → landmarks → stations → streets (A-roads, then B-roads, then minor and local) → water → parks → boroughs, which keeps the TZ's chain (t:1561; water names are ours, placed under streets). In the tiled style `Strand` and `Charing Cross Road` win a collision over `Craven Street` (t:336's example names); with minor labels on top, side streets would win. The fallback now puts B-road labels under A-road labels too (`ROADS_B_BEFORE.labels = 'road-labels-main'`, Revision 3 R-7); at L-1 they sat above, so B-roads won collisions. Plaques have `icon-allow-overlap` without `icon-ignore-placement`, so they still block lower labels.
- **Rail.** z9–11 one style for track and tunnel (t:1554, O-15). From z12 the tiled renderer draws tunnels with the surface track's weight and opacity and a `[3, 2]` dash (Revision 3 R-6: the planned 30 % was about 1.1:1 on `--bg`, so where nearly every Tube line is in tunnel, central London, the network almost disappeared); surface track stays the L-1 line; `tracks` is carried but not styled (O-15). The fallback stays L-1 at every zoom.
- **`interchange`** is written as a boolean on every station; the filters above also treat a missing value as "not an interchange".
- **Label filter for names:** `['all', ['has', 'name'], ['!=', ['get', 'name'], '']]`, which works on the fallback's `""` and on the tiles' absent key.
- **No station symbol** (the lead's decision: "text only, no symbol"). A dot or ring would look like a `Not asked yet` landmark (§2.10) or a plaque (t:357). The review notes that bare `--ink-3` names such as "Angel", "Bank" or "Brixton" can read as area names, which §3.1 keeps off the map, and look like park labels; the lead kept text only (Revision 3 R-3), and the owner judges it on staging.

### 3.10 The station-label hide rule

A station that is also a `/points` landmark would be named twice: the plaque's label (the backend's title, possibly in Russian, c:532) and the OS label. Layer order alone cannot stop it, because labels a few metres apart may both fit.

- **Rule** (pure, `src/map/stationsToHide.ts`, `stationsToHide(stations, landmarks): number[]`): a station label is hidden when
  - a landmark that counts (below) lies within `STATION_SAME_SPOT_M = 120` m (both mark the same spot; the plaque wins); or
  - a landmark that counts within `STATION_SAME_NAME_M = 600` m has a matching name.
- **Names match** when, after normalising, they are equal or one contains the other as consecutive whole words, the shorter having at least two words (Revision 3 R-2: no "Temple" near "Temple Church", no "St Paul's" near "St Paul's Cathedral"). Normalising: NFD and combining marks removed, lower case, `&` → `and`, `st.` → `st`, apostrophes removed and other punctuation turned into a word break, the words `station`, `underground`, `rail`, `railway` and `tube` dropped, spaces collapsed. Example: a landmark "King's Cross St Pancras" hides both OS points, "King's Cross St Pancras" (equal) and "King's Cross" (contained, about 190 m away). A Russian title can only act through the distance rule. Charing Cross, about 200–250 m from Trafalgar Square, stays.
- **Which landmarks (Revision 3 R-2):** only the landmarks drawn with a label (`labelledLandmarks`): placed, `air_place_id` null (c:89), not `Not asked yet` (they have no permanent label, O-51, so a station that is a not-asked landmark keeps its OS name), inside `hood`, plus the selected landmark, which is labelled whatever its state or neighbourhood. Recomputed when `/questions`, `hood` or the landmarks change. Business points never count, the selection included, or a client's café would erase a station name. With Display's `Landmarks` off, only the selected landmark counts (with no selection nothing is hidden), so a station that is the selected landmark is not named twice (the lead's decision of 21 Nov 2026; the selection always stays on the map, §2.8).
- **Known consequence, for the owner (§11, map-3):** at z12–13 a landmark inside a map group still counts, so an interchange name next to it is hidden although the landmark shows only as a group. Options: accept it; apply only the 120 m rule below z14 on the interchange layer; or count only ungrouped landmarks at z12–13 (a per-zoom check through the clustered source). Each is one change in `useStationLabels` or `stationsToHide`.
- **Apply:** `useStationLabels(map, choice)` (new, `src/map/useStationLabels.ts`; tiled only): loads `stations.geojson` once through `api/client.getStaticJson` (a module-level promise; on failure one `console.warn` and no station labels), `setData` on the `stations` source, then `setFilter` on both station layers: their base filter plus `['!', ['in', ['id'], ['literal', hiddenIds]]]`. Recomputed when the counted landmarks change; `setData` again on every `style.load` (the style's own data is the empty collection). 723 stations × 632 landmarks take about 5 ms.
- **Graceful growth:** as the backend adds stations as landmarks, their OS labels go by themselves. No guessing of line identity or NaPTAN codes from OS (`station_lines[]` and `external_key` are the backend's, t:162).

### 3.11 Water names

- From OS `NamedPlace` `Hydrography` (River Thames ×16 points along the river, Grand Union Canal, River Lea, Regent's Canal, the Wandle…), merged per name within 1 km (§3.5).
- **Few and quiet (as built; the size rule of Revision 2 is replaced, because OS `FONTHEIGHT` marks most brooks "Large" and six Regent's Canal points also carry the name "Grand Union Canal", which showed it six or seven times in the central z12 view):** each label carries its own first zoom, `minzoom`, written by the build (`scripts/geo/lib/label-zooms.mjs`):
  - from z12 the main rivers and canals: size `large` and a name containing the word River, Canal or Navigation (41 names);
  - from z14 every other name (brooks, ditches, lakes, reservoirs, docks, the medium side channels such as the Bow Back Rivers);
  - a name is never shown twice on one 1600×984 screen (the reference view of §3.6): zoom by zoom, a name's next label joins only when it is a whole screen width or height away from every label of that name already shown, taken from the middle of the map outwards (labels per first zoom: z12 55, z13 19, z14 551, z15 70, z16 53, z17 8);
  - where OS gives one spot two names, the name with the fewest points keeps it (§3.5).
  The style draws a label from its `minzoom` (`['>=', ['zoom'], ['get', 'minzoom']]`), with variable anchors (center, bottom, top, left, right; 0.6 em offset), so a label that collides with a station name moves beside its point instead of leaving the river unnamed. Collision thins the rest. Upright and horizontal: no italics on the map (t:855), and OS's `ORIENTATIO` is not used. The rule and its values are PROPOSED (O-54).
- **What it cannot do** (a known trade-off): a name appears only where OS has a point, so a view can miss a river whose nearest label lies off screen; a main river with a point in view is labelled in 73 % / 62 % / 73 % / 86 % of random screens at z12 / z13 / z14 / z15 before collision. Around Southall at z13 no water name is drawn (the Grand Union shows from z14); at Paddington it still collides at z12 and shows from z13; near Trafalgar Square at z14 the Thames is named by OS's "King's Reach". A smaller screen size would name rivers in more views but let a name repeat on a large screen: the owner's call.
- **Colour:** `--map-water-label`, a dark, low-saturation grey with a hint of the water tone (PROPOSED `#5A6A6F`, about 5.0:1 on `--bg`). Not blue: blue belongs to independent places only (t:1515). It is darker than the street labels (`#8F877A`, 3.15:1, O-33), so rivers outrank streets; the two are decided together (O-49, O-33).

### 3.12 The `≈` glyph in the map fonts (`scripts/glyphs/`) [G2]

- **Finding:** Noto Sans v2.015 (`NotoSans-Regular.ttf`, `-Medium.ttf`, `-SemiBold.ttf`, the files the glyph build uses, `scripts/glyphs/build.mjs:28-34`) has no U+2248; its cmap has U+2212. The build renders every range the font covers, so `public/fonts/*/8704-8959.pbf` holds only U+2212.
- **Fix:** merge U+2248 from **Noto Sans Math Regular** (OFL 1.1, the Noto project) into range `8704-8959` of all three stacks:
  1. Download the official release from the Noto project's `notofonts/math` repository on GitHub; record its version, URL and MD5 in a `NOTO_SANS_MATH` constant shaped exactly like `NOTO_SANS` (`build.mjs:28-34`); never guess them. Extract `NotoSansMath-Regular.ttf` and its `OFL.txt`.
  2. Fail the build if that font's cmap lacks U+2248.
  3. `generateRange(mathFont, 8704)`; decode it and each stack's `8704-8959.pbf` with `pbf` (the glyphs protobuf: `fontstack { name, range, glyphs[] }`, `glyph { id, bitmap, width, height, left, top, advance }`); add glyph 8776 from the Math range to the stack's glyph list if absent, sorted by id; keep the stack's `name` (`Noto Sans Regular`…) and range; encode.
  4. Decode the merged ranges again and assert ids 0x2212 and 0x2248 are present in all three. As built, all three stacks are rendered, merged and checked in memory first, and only then is anything written (each file as `<file>.part`, renamed): any failure writes nothing. The Math font is fetched and checked for U+2248 before any range is rendered. The merge refuses any input that does not re-encode to exactly its own bytes and any unknown field.
  5. Copy the Math licence to `public/fonts/OFL-NotoSansMath.txt` (the existing `OFL.txt` stays Noto Sans's).
- Medium and SemiBold receive the Regular-weight shape of `≈`; the rings use Regular (§2.9). Every other range file stays byte-identical. As built: Noto Sans Math v3.000 (the `notofonts/math` release of 5 Jun 2024, MD5 `faf9fc88f507f0801222bd9ebe79d765`); the three ranges grow from 213–215 to 502–504 bytes, glyph ids `[8722, 8776]`. Noto Sans Math centres `≈` on its maths axis, so it sits about 0.9 px lower than Noto Sans's own operators at 11 px (an owner item; raising the merged glyph's `top` by 2 would level it, `scripts/glyphs/README.md`).
- **Files:** `scripts/glyphs/build.mjs`, `scripts/glyphs/merge-glyph.mjs` (new), `scripts/glyphs/README.md`, `public/fonts/Noto Sans {Regular,Medium,SemiBold}/8704-8959.pbf`, `public/fonts/OFL-NotoSansMath.txt` (new).

### 3.13 Budgets

| What | Budget | Estimate (probe, whole frame) | Measured, as built (gzip, decimal KB; build check of 20–21 Nov 2026) |
|---|---|---|---|
| z9 / z10 / z11 / z12 / z13 | — | ≈ 0.15 / 0.2 / 0.3 / 0.45 / 0.65 MB | 145.1 / 206.3 / 305.6 / 547.1 / 851.4 KB (4 / 12 / 41 / 120 / 450 tiles) |
| z9–13 together | ≤ 5 MB (t:342, t:1564) | ≈ 1.75 MB | 2.06 MB |
| z14 | — | ≈ 4 MB (all streets, small parks) | 4.09 MB (1,700 tiles) |
| z15 | — | ≈ 36–38 MB (buildings 27–29, roads 7.4, the rest about 2) | 26.43 MB (6,663 tiles); by source-layer over the whole archive: buildings 20.0, roads 8.9, water 1.6, parks 0.9, boroughs 0.6, rail 0.5 MB |
| Whole archive | ≤ 60 MB (sanity) | ≈ 40–45 MB | 32.60 MB, 8,990 tiles |
| First view, whole London (4 tiles at z9 plus header, root directory and label files) | ≤ 400 KB (t:1564) | ≈ 170–200 KB (L-1: 604 KB) | 200.0 KB by the build check (with one leaf directory); 205.2 KB on the wire on a production-like gzip server, at 1600×984 and at 1440×900 (the dev server does not compress: about 417 KB there) |
| Trafalgar Square z12 / z14 / z15 | ≤ 400 KB | ≈ 100 / 100 / 110 KB | 170.3 / 142.5 / 135.1 KB, each counted as a page opened at that view |
| Seven Kings z15, densest buildings | ≤ 400 KB | ≈ 155 KB | 187.0 KB |
| Largest tile | ≤ 128 KB | z9 ≈ 77 KB; z14 ≈ 12 KB; z15 ≈ 17–20 KB | z9 82.6 KB (9/255/170); z14 9.6 KB; z15 15.3 KB |
| Tile boroughs at full resolution | within the per-view and per-tile checks of §3.6 | measured by G3 and printed with the other source-layers (L-1's 15 m lines: ≈ 0.3 MB) | 0.6 MB over the archive, within every check (no extra simplification needed) |
| App JS without MapLibre | ≤ 250 KB gzip (t:937); read as in §12 | + about 8.3 KB gzip for `pmtiles` including fflate's `decompressSync` (measured, Vite 8.3.8) | 180,738 B: `index` 167,052 B + (`MapView` 307,650 − 293,964 B) (§12) |
| First map of all London | ≤ 2.5 s on "Fast 4G" with 4× CPU slowdown (t:1317; L1 §6.2) | measured on the first run, written into §1.3 | see §1.3, "Measured" |

Simplification tolerance is not a useful lever (tolerance 6 instead of 3 saves 3–12 % at z9–14 and nothing at z15); keep extent 4096 and tolerance 3.

### 3.14 Attribution and licences

- The credit line stays exactly (t:340, t:804): `Contains OS data © Crown copyright and database right 2026.` / `Contains National Statistics data © Crown copyright and database right 2026.` Every new element comes from an OS product already credited. The archive's metadata `attribution` carries the same string; MapLibre's own attribution control stays off.
- `public/geo/ATTRIBUTION.md`, written by `scripts/geo/lib/attribution.mjs` (G3):
  - the new outputs join the `usedFor` lists, which now take full file names (today `${name}.geojson`, `attribution.mjs:31`), so the archive is listed as `london-<sha8>.pmtiles`; the existing entries print as before;
  - the "Map label font" section (`attribution.mjs:54-57`) also names Noto Sans Math (© The Noto Project Authors, SIL OFL 1.1, `../fonts/OFL-NotoSansMath.txt`), the source of U+2248 in the glyph files (§3.12).
- Code licences are not map credits: `pmtiles` (BSD-3-Clause) and `fflate` (MIT) ship in the map chunk; `@maplibre/geojson-vt` (ISC), `@maplibre/vt-pbf` (MIT) and `pbf` (BSD-3-Clause) run at build time only. They are named in the README's Versions table, as L-1 names MapLibre's.

### 3.15 Deployment notes for the server team

- `.pmtiles` served as `application/octet-stream`, with single-range support (206, `Content-Range`, 416 when unsatisfiable) and **no gzip** on it.
- The name is hashed: a long cache is safe. Keep the previous archive for one release, so a tab left open across a deploy gets no 404s.
- `.geojson` as `application/geo+json` in `gzip_types`, `.pbf` as `application/x-protobuf`, as at L-1.
- The release zip grows by about 33 MB (the archive as built, 32.6 MB; the probe estimated 40–45 MB) (D-1).
- The owner's staging check (London never contacts staging):

```sh
curl -s -D - -o /dev/null -H "Range: bytes=0-16383" https://<staging>/ai-connect/london/geo/london-<sha8>.pmtiles
```

  Expected: `206`, `Content-Range: bytes 0-16383/<size>`, `Content-Length: 16384`, no `Content-Encoding`. A `200` means no Range: the app falls back to the L-1 map. The plan B for that case (the same archive split into 32 or 64 KB chunk files, read whole; measured overfetch 1.3–2.7×, all views still within 400 KB) is not built in L-2a.

### 3.16 Checks for the basemap

- [ ] `npm run geo:build` (with `GEO_CACHE`) passes its check, prints the sizes, and a second run writes byte-identical files; the L-1 GeoJSON files are unchanged.
- [ ] `npm run glyphs:build` writes the three merged ranges; all other ranges are byte-identical.
- [ ] `npm run dev` with the mock, DevTools → Network: the `london-*.pmtiles` requests answer 206; the first view of all London is ≤ 400 KB; no `boroughs.geojson`, `water.geojson`, `parks.geojson`, `roads-*.geojson` or `rail.geojson` is requested in tiled mode; the label files are.
- [ ] Fallback: rename the archive locally → Vite answers with its `index.html` and status 200 (its SPA fallback, `fetch` sends `Accept: */*`), or a server answers 404; either way one `console.warn` and the exact L-1 map, `roads-b` deferred as before; no banner.
- [ ] Visual pass at z9, z12, z14, z15 and z17 in both renderers: buildings fade in at z15; small streets faint from z15; tunnels dashed from z12 (tiled); station and water names quiet; no area names; borough borders follow the OS streets at z15–17 (tiled).
- [ ] Tiled, z14 near Trafalgar Square: `Strand` and `Charing Cross Road` are labelled before side streets such as `Craven Street`.
- [ ] Station labels lose to landmark labels; at a real station landmark (staging, the owner) the OS label is hidden.
- [ ] The credit line is unchanged; `ATTRIBUTION.md` names Noto Sans Math and lists the archive by its file name.

---

## 4. URL schema delta

Every L1 §4 rule stays: one module owns the URL, defaults are never written, two-step validation, TZ order, literal commas, push only when `anchor` or `answer` changes.

| Param | L-1 | L-2a | Values | Default (not written) | History | `Reset (n)` |
|---|---|---|---|---|---|---|
| `layers` | kept | **wired** [D1] | A comma list of the tokens that are **on**, from t:306 in its order: `places, hex, rays, rings, landmarks, coverage, streets, hoods, rail, boroughs`. `anchors` is parsed as `landmarks` and written back as `landmarks`. An unknown token, an empty item (`streets,,rail`, a trailing comma) or an empty value makes the whole value invalid → dropped (L1 §4.3 step 1, as `idListCodec`) | every token except `coverage` (t:306 "coverage выкл."; zoom rules still apply on top) | replace | no; the title's full reset clears it |
| `ring` | kept | **wired** [D1] | A comma list from `200, 500, 1000, 2000` (the exact text only: `0500` and `5e2` are unknown), deduplicated, sorted numerically; empty, an empty item or unknown → invalid → dropped | `500,1000` (t:309) | replace | no; the full reset clears it |
| `llm` | wired | wired; also written by the header switch through `toggleModelChip` (§2.4); validation widened (F6) | unchanged | all models | replace | yes |
| `q` | wired | wired; also written by the `Question` dropdown (`chooseQuestion`, one id or none); the Answers chips are gone | unchanged | all | replace | yes |
| `hood` | wired | wired; `chooseNeighbourhood` / `clearNeighbourhood` (the latter also removes `view`) | unchanged | none | replace | yes |
| `period`, `to` | wired | wired; also written together by `Show {date} only` | unchanged | `30d`; today | replace | yes |
| `sort` | wired | wired; `named.*` and `top3.*` now act | unchanged | `named.desc` | replace | no |
| `anchor` | wired | wired; also set by a not-asked ring and the nearest buttons | unchanged | none | push | no |
| `hex`, `plaque`, `top`, `color`, `dist`, `fill`, `cat`, `atype`, `lines`, `borough`, `street`, `ptype`, `mode`, `lang`, `place`, `split`, `cols`, `cmp`, `web`, `rev`, `intro`, `legend` | kept | kept, unchanged | as found | — | — | no |

**Codec notes [D1].**

- `layers`: the value type is the set of on-tokens; write the default as nothing; write any other set in full, in TZ order. Example: Streets off gives `layers=places,hex,rays,rings,landmarks,hoods,rail,boroughs`. Tokens L-2a does not show (`places`, `hex`, `rays`, `coverage`, `hoods`) stay exactly as parsed through every toggle, so links of later builds survive. An all-off set **can** arise from a valid link: with `layers=rings` (or `layers=streets`) every hidden token is off, and turning the one shown token off would give an empty value; `assign` would then parse `''` as invalid and fall back to the default (`state/urlState.ts:147-154`), turning every layer on. So `setLayerShown` never removes the last on-token, and the Display switch that would do it is unavailable (§2.8).
- `ring`: the value type is the sorted radius list; `setRingRadii` never writes an empty list (the last ticked chip is unavailable).
- `isDefault` compares the canonical serialised forms; `assign` keeps them canonical (`state/urlState.ts:147-154`). The existing `list()` builder (`urlSchema.ts:188-195`, `isDefault: length === 0`) cannot express a non-empty default, so both get a new builder (`tokenSet(codec, defaultValue)`) whose `isDefault` compares serialised forms, over a new `fixedListCodec` (deduplicates, writes in the vocabulary's order, rejects the whole value on any unknown or empty item). The vocabulary, the default sets, the pure toggle and guard helpers and the five Display rows live in `state/layers.ts`.
- `UrlState` (`urlSchema.ts:79-100`), `WIRED` (`:199-216`) and `DEFAULT_URL_STATE` (`:226-239`) all gain `layers` and `ring`.
- `KEPT_PARAMS` (`state/urlSchema.ts:224`) loses both by itself.

**What a shared link restores** (L1 §4.5) now also includes the Display state (`layers`, `ring`).

---

## 5. Copy keys delta (`src/copy/en.ts`)

New PROPOSED strings also go into the `PROPOSED` block at the top of the file (`copy/en.ts:5-21`).

| Key | Status | Text | Ref | Step |
|---|---|---|---|---|
| `search.placeholder` (`SEARCH_LABEL`, also `a11y.openPanel`) | changed | `Search a station or landmark` | PROPOSED; was t:261 | U1 |
| `search.noResults(query)` | changed (now a function) | `No landmark or neighbourhood matches “{query}”.` | PROPOSED; was `No landmarks found.` | U1 |
| `hood.more(n)` | removed | was `+{n} more` | t:264 | U1 |
| `hood.wholeLondon` | new | `Whole London` (the constant shared with `map.wholeLondon`) | t:254 | U1 |
| `hood.landmarkCount(n)` | new | `1 landmark` / `{n} landmarks` | t:381; singular PROPOSED | U1 |
| `hood.noLandmarks` | new | `No landmarks yet` (no `/points` row) | PROPOSED | U1 |
| `hood.noneOnMap` | new | `None on the map` (rows, none placed) | PROPOSED, Revision 3 R-8 | U1 |
| `hood.noMatches` | new | `No neighbourhoods found.` | PROPOSED | U1 |
| `hood.untitled` | new | `Untitled neighbourhood` | PROPOSED | U1 |
| `plural.landmark(n)` | new | `1 landmark` / `{n} landmarks` | t:381 (plural); singular PROPOSED | U1 |
| `filters.appliesNote` | new | `Applies to the answers of the landmark you open.` | PROPOSED | U1 |
| `phrase.lead` | new | `Pick a landmark to see who AI names there` | t:1658, shortened (Revision 3 R-10) | U2 |
| `phrase.models(labels)` | new | `A and B` (no Oxford comma) | t:873 | U2 |
| `phrase.neighbourhoodEmpty(title, why)` | new | `{title} · No landmarks yet` / `{title} · None on the map` | Revision 3 R-9 | U2 |
| `places.allQuestions(k)` | new | `Counts include all {k} questions. Pick a question to compare like with like.` | t:461 first sentence; second PROPOSED | U3 |
| `places.colNamed`, `places.colTop3`, `places.ofTotal(n)` | changed (split) | `Named`, `In AI's first 3`, `(of {N})` | t:461 (same words) | U3 |
| `plural` comment | fixed | its ref t:1400 → t:451 | t:451 | U3 |
| `questions.label` | new | `Question` | PROPOSED | U3 |
| `questions.all` | new | `All questions` | t:1759, t:461 | U3 |
| `questions.several(n)` | new | `{n} questions` | t:1384 | U3 |
| `questions.noMatches` | new | `No questions found.` | PROPOSED | U3 |
| `drawer.showOneDay(date)` | new | `Show {date} only` | PROPOSED | U3 |
| `models.label` | new | `Model` | t:239, t:1431 | U4 |
| `empty.addModel(model)` | new | `Add {model}` | PROPOSED (the empty intersection under option B, §2.4) | fixer |
| `map.notAsked` | new | `Not asked yet` | t:376, t:1752 | U5 |
| `map.notAskedTitle(title)` | new | `{title} · Not asked yet` | t:376; the join PROPOSED (O-51) | U5 |
| `empty.nearestLabel` | new | `Nearest landmarks with questions:` | PROPOSED; t:467 needs №3 | U5 |
| `empty.nearestItem(title, distance)` | new | `{title} {distance}` | t:1778 | U5 |
| `distance.metres(n)` / `distance.kilometres(x)` | new | `{n} m` / `{x} km`, non-breaking space | t:1528, t:1832 | U5 |
| `display.*` | new | the table of §2.8 (the explanations are Revision 3 R-11's, with `explain.railSimple` for the fallback) | t:249-253, t:414, t:1443; explanations PROPOSED | D1 (the whole block) |

---

## 6. Tokens delta

| Token | Value | Role | Ref | Step |
|---|---|---|---|---|
| `--building` | `#ECE5D8` (PROPOSED, O-49) | Building blocks from z15: very light, just off `--bg` | t:338 "очень светлые блоки" | G1 |
| `--map-water-label` | `#5A6A6F` (PROPOSED, O-49; about 5.0:1 on `--bg`) | Water names | ours (§3.11) | G1 |
| `--popover-w` | `280px` (PROPOSED, O-54) | The Display popover's width | ours | D2 |
| `--z-map-controls` | `2` (new); `--z-drawer` 2 → 3, `--z-panel-overlay` 3 → 4 | The map's control corner above the centred messages (`--z-map-overlay` 1), so the signed-out card never covers an open popover; the drawer and the panel overlay keep their order | ours (§2.8) | D2 |

`src/map/style/tokens.ts:4-14, 23-33`: `MapTokens` gains `building` (`--building`), `waterLabel` (`--map-water-label`) and `unknown` (`--unknown`, already in `tokens.css:27`, for §2.10) [G1]. The ring and not-asked styles use existing tokens (`--ink-3`, `--base-line`, `--unknown`, `--focus`). Raw hex stays only in `tokens.css`.

---

## 7. Dependencies

Pinned exactly (no `^` or `~`): `npm install --save-exact pmtiles@4.5.0` and `npm install --save-dev --save-exact @maplibre/geojson-vt@6.3.0 @maplibre/vt-pbf@4.3.3 pbf@5.1.2` [G1].

| Package | Version | Where | Licence | Notes |
|---|---|---|---|---|
| `pmtiles` | 4.5.0 (10 Aug 2026) | `dependencies`, map chunk | BSD-3-Clause | Audited (§0.1; its never-called `leafletRasterLayer` stays in the bundle). Depends on `fflate` `^0.8.2` (MIT); `fflate` 0.8.3 is already in the tree. About 8.3 KB gzip with fflate's `decompressSync` (measured) |
| `@maplibre/geojson-vt` | 6.3.0 (16 Oct 2026) | `devDependencies`, build only | ISC | Not 6.3.3 (published 17 Nov 2026, two days before this spec). MapLibre 6.19 declares `^6.3.1` and keeps its own nested copy; its dist bundles one anyway |
| `@maplibre/vt-pbf` | 4.3.3 (25 Oct 2026) | `devDependencies`, build only | MIT | Already in the tree as MapLibre's dependency; pinned as a direct one. Brings `pbf` and `@mapbox/point-geometry` 1.1.0 (ISC) |
| `pbf` | 5.1.2 | `devDependencies`, build only | BSD-3-Clause | Imported directly by the glyph merge (§3.12); already in the tree at this version. Not in the lead's first list of pins; confirmed by the lead (Revision 3 R-14) |
| Noto Sans Math Regular (font, not npm) | the release recorded in `scripts/glyphs/build.mjs` | build input | SIL OFL 1.1 | One glyph merged into our PBFs; licence copied to `public/fonts/OFL-NotoSansMath.txt` |

No other package is added. Tests stay out (owner): checks are lint, types, the build and the browser.

---

## 8. States delta

L1 §3 stays; these rows are new or changed.

| State | When | What shows | Words |
|---|---|---|---|
| Archive opening | Start-up, after the manifest | `--bg` until the header check settles (at most 2 s, Revision 3 R-4), then the map; no spinner | none |
| Archive unavailable | 404, no Range, timeout or a wrong header | The L-1 map; one `console.warn`; no banner | none |
| Station file failed | `stations.geojson` fails | No station labels; one `console.warn` | none |
| `/questions` loading at start-up | Signed in, fetched beside `/points` (R-5) | No landmark drawn (only a selection) until both settle or 1.5 s after `/points`; then, if still loading, every landmark a neutral plaque; nothing in the line above the map | none |
| `/questions` failed | After its retry | Neutral plaques; the existing banner | `Couldn't load · Retry` |
| Not asked yet, on the map | A landmark with no geo question | Dot z9–11, ring from z12 (§2.10) | `{title} · Not asked yet` (tooltip, focus list) |
| Not asked yet, drawer | as L-1 | The sentence, then the nearest landmarks with questions when known | `We haven't asked AI about {landmark} yet.` · `Nearest landmarks with questions: …` |
| Model switch hidden | Drawer closed, the answer level, chain loading, one model and no `llm`, or no model at all in the period | Empty header slot; the Answers model row hidden by the same rule (except the answer-level part: Answers is not shown there) | none |
| Question dropdown hidden | Chain loading; not asked; and, unless `q` is set, one geo question or no answers in the period (§1.5, O-53, Revision 3 R-13) | No control | none |
| Last layer or ring on | The only on-token of `layers`, or the only radius of `ring` | Its switch or chip unavailable (`aria-disabled`), still focusable | none |
| A dropdown matches nothing | Typed text | The list hides; the words show and are announced once | `No neighbourhoods found.` / `No questions found.` |
| Search finds nothing | Typed text | The words with the query; announced after the typing pause | `No landmark or neighbourhood matches “{query}”.` |
| District with no placed landmark | `/points` and the manifest loaded | Row muted with its words, repeated after its title in the line above the map when chosen; choosing it hides every plaque, camera stays (Revision 3 R-8, R-9) | `No landmarks yet` (no `/points` row) / `None on the map` (rows, none placed) |
| Rings below z13 | `anchor` set, `rings` on | Nothing drawn until z13 (Revision 3 R-1) | none |
| `Display`, signed out | No session | Only `Base map` | — |

---

## 9. Order of work: two parallel tracks, then a closing track

### 9.1 Shape

```text
G1 (alone, first) ──► Track G: G2 → G3 → G4 → G5 → G6 ─┐
                  └─► Track U: U1 → U2 → U3 → U4 → U5 ─┴──► Track D: D1 → D2 → D3 → D4
```

- **G1 runs first and alone** (about 30 minutes): it installs packages, which would disturb the other track's dev server and checks, and makes the two small shared files U5 needs. Then Track G and Track U run in parallel in the same tree.
- **Track D starts only when G6 and U5 are both done.** It may then edit any file, because nothing else runs.
- **As built (Revision 4):** the lead added a step D5 (water names, §3.11) beside D2 and D3; then an integration step joined the track's work and fixed the narrow-overlay rule; a review in six areas (rules, UI, map, accessibility, visual, code quality), each finding verified, led to a fix step (17 findings fixed, one lead decision); D4 ran last.
- One dev server per agent (`npm run dev -- --port 5174` for the second); one mock (`node ../mock/server.js`) on port 3000 for both.

### 9.2 Steps and file ownership

A step owns its files exclusively while it runs. "New" files do not exist yet.

**G1 — groundwork**

- `package.json`, `package-lock.json` (and `npm install`): the pins of §7.
- `src/lib/geoDistance.ts` (new): `EARTH_RADIUS_M = 6_371_008.8`, `distanceMetres(a: LngLat, b: LngLat): number`. Frozen API after G1.
- `src/styles/tokens.css`: `--building`, `--map-water-label` (beside `--map-street-label`, `:21-22`).
- `src/map/style/tokens.ts`: `building`, `waterLabel`, `unknown`.
- Done when: `npm run typecheck` and `npm run lint` pass (G1 runs alone, so `tsc -b` is safe here); `npm ls pmtiles @maplibre/geojson-vt @maplibre/vt-pbf pbf` shows the exact pins.

**G2 — glyphs**: `scripts/glyphs/**`, `public/fonts/**` (§3.12).

**G3 — geo build**: `scripts/geo/**` (including `lib/attribution.mjs`, §3.14), `scripts/lib/**` if a shared helper is needed, `public/geo/**` (§3.2–§3.6), each public file written to a temporary name and renamed.

**G4 — runtime opening and styles**: `src/map/frame.ts` (`GeoFrame` gains an optional parsed `archive`; names and the "no MapLibre" rule kept), `src/map/archive.ts` (new), `src/map/useBasemapChoice.ts` (new), `src/map/useMapInstance.ts:20-46`, `src/map/MapView.tsx:17-32` (passes the choice to `MapScene`), `src/map/MapScene.tsx:17-24` (accepts the `choice` prop), `src/map/createMap.ts`, `src/map/style/basemap.ts`, `src/map/style/basemapSimple.ts` (new), `src/map/style/basemapTiled.ts` (new), `src/map/style/stations.ts` (new: the two station layers and their base filters, which `basemapTiled.ts` imports), `src/map/style/basemapSources.ts`, `src/map/style/layerGroups.ts` (new) (§3.7–§3.9).

**G5 — station labels**: `src/map/stationsToHide.ts` (new; its name normaliser is its own helper in that file, not `src/lib/fold.ts`, which U1 creates in parallel), `src/map/useStationLabels.ts` (new), `src/map/MapScene.tsx` (one hook call) (§3.10).

**G6 — basemap checks**: the checks of §3.16 and §12's CSP, storage and network items for the archive; `scripts/geo/README.md` and `scripts/glyphs/README.md` final. No source files.

**U1 — combobox, Neighbourhood, counts, search words, the Period note**: `src/ui/FilterCombobox.tsx` + `.module.css`, `src/ui/FilterComboboxList.tsx` + `.module.css`, `src/ui/tick.module.css` (all new), `src/ui/Chip.module.css`, `src/lib/filterCombobox.ts` (new), `src/lib/fold.ts` (new), `src/features/filters/combobox.ts`, `searchMatch.ts`, `Neighbourhood.tsx` + `.module.css`, `neighbourhoodOptions.ts` (new), `districtCounts.ts` (new), `Search.tsx`, `Search.module.css`, `AppliesNote.tsx` + `.module.css` (new), `Period.tsx`, `UpTo.tsx`, `src/ui/Segmented.tsx`, `src/app/LeftPanel.tsx`, `src/state/urlActions.ts`, `src/state/urlChanges.ts`, `src/config.ts`, `src/copy/en.ts`.

**U2 — the line above the map**: `src/features/phrase/phraseText.ts`, `PhraseLine.tsx` + `.module.css`, `src/features/models/modelLabel.ts` (new), `src/features/landmark/model/labels.ts`, `src/api/queries/reference.ts` (`useModels(enabled)`), `src/copy/en.ts`.

**U3 — fractions, the `Question` dropdown, `Show {date} only`**: `src/config.ts`, `src/features/landmark/placesTab/PlacesTab.tsx` + `.module.css`, `PlacesTable.tsx`, `SortHeader.module.css`, `src/features/landmark/questionPicker/QuestionPicker.tsx` + `.module.css`, `questionOptions.ts` (new), `src/features/landmark/landmarkLevel/TabPanel.tsx`, `DrawerHeader.tsx` + `.module.css`, `LandmarkLevel.tsx`, `src/features/landmark/answersTab/AnswersTab.tsx`, `AnswerFilters.tsx` + `.module.css`, `useListOffset.ts`, `src/features/landmark/state/drawerActions.ts`, `src/features/landmark/model/labels.ts`, `src/lib/sampleRules.ts`, `src/features/landmark/model/placesOrder.ts`, `src/copy/en.ts`.

**U4 — the header `Model` switch and F6**: `src/state/modelChoice.ts`, `src/features/models/ModelChips.tsx` + `.module.css`, `ModelSwitch.tsx` + `.module.css`, `useModelFacet.ts` (all new), `src/app/Header/Header.tsx` + `.module.css`, `src/state/urlActions.ts`, `src/features/landmark/state/drawerActions.ts`, `src/features/landmark/answersTab/AnswerFilters.tsx`, `src/features/landmark/state/useDrawerUrlChecks.ts`, `src/api/queries/seenModels.ts` (new), `src/api/queries/keys.ts`, `src/api/queries/index.ts`, `src/copy/en.ts`.

**U5 — `Not asked yet` and the nearest landmarks**: `src/api/queries/questions.ts` (new), `chain.ts`, `reference.ts`, `index.ts`, `src/api/mapAdapter.ts`, `src/api/model.ts`, `src/features/phrase/useLoadingText.ts`, `src/map/style/landmarks.ts`, `src/map/useLandmarkLayers.ts`, `src/map/interactions/pick.ts`, `src/map/interactions/focusRing.ts`, `src/map/Tooltip.tsx`, `src/map/FocusList.tsx`, `src/features/filters/searchMatch.ts`, `SearchResults.tsx`, `src/features/landmark/model/nearest.ts` (new), `src/lib/numbers.ts`, `src/features/landmark/landmarkLevel/NearestWithQuestions.tsx` + `.module.css` (new), `LandmarkLevel.tsx`, `src/copy/en.ts`. Imports (read-only) `src/lib/geoDistance.ts` and `MapTokens.unknown` from G1.

**D1 — URL**: `src/state/layers.ts` (new), `src/state/urlSchema.ts`, `src/state/urlActions.ts` (§4).

**D2 — the Display popover**: `src/ui/Switch.tsx` + `.module.css`, `src/features/display/**` (all new), `src/hooks/useEscapeLayer.ts`, `src/map/MapControls.tsx` + `.module.css`, `src/features/phrase/PhraseLine.tsx` (the lead's `landmarks` condition), `src/styles/tokens.css`, `src/copy/en.ts` (§2.8). D2 writes the URL only; its checks are the D2 list of §2.8.

**D3 — visibility and rings**: `src/map/style/layerGroups.ts`, `src/map/useLayerVisibility.ts` (new), `src/map/createMap.ts`, `src/map/useLandmarkLayers.ts`, `src/map/useStationLabels.ts`, `src/lib/geoCircle.ts` (new), `src/map/style/rings.ts` (new), `src/map/MapScene.tsx` (the `useLayerVisibility` call), and, given by the lead, `src/map/useLandmarksInView.ts` (§2.10) (§2.8 D3 list, §2.9).

**D5 — water names (added by the lead)**: `scripts/geo/**` (the water-label rule, `lib/label-zooms.mjs` new), `public/geo/water-labels.geojson` and `manifest.json` through the build, `src/map/style/basemapTiled.ts` (the water-label layer; the integration step folded the rule into the `waterLabels` factory of `basemap.ts`) (§3.5, §3.9, §3.11).

**D4 — docs and the whole-build checks**: `README.md` (architecture, scripts, versions, a "Known gaps (L-2a)" section with the honesty gaps of §2.1 and §2.10, the B-7 caveat and the count definitions of §2.1, §2.5.2 and §2.10, deployment), the L-2a entry with the same gaps in `/Users/hereiam/dev/AICONNECT/london-releases/История сборок.txt` (the release notes; `releases/` stays untouched), and §12.

### 9.3 Files both tracks need, and who waits

| File | Owner while G and U run | The other track |
|---|---|---|
| `src/copy/en.ts` | U | G adds no words. D adds the `display` block after U5 |
| `src/config.ts` | U | G keeps its constants in its own files (`ARCHIVE_HEADER_TIMEOUT_MS` in `archive.ts`, the station radii in `stationsToHide.ts`, layer constants in `basemap.ts`); D keeps `RINGS_MIN_ZOOM` in `style/rings.ts` |
| `src/state/urlActions.ts` | U (U1, U4) | D1 adds the display actions after U5 |
| `src/state/urlSchema.ts` | nobody | D1 only |
| `src/map/MapScene.tsx` | G (G4 the prop, G5 the hook) | U never edits it (U5 works inside `useLandmarkLayers`); D3 after G6 |
| `src/features/phrase/PhraseLine.tsx` | U2 | D2 after U5 |
| `src/map/createMap.ts` | G4 | D3 after G6 |
| `src/map/style/landmarks.ts`, `src/map/useLandmarkLayers.ts` | U5 | G never edits them; G4 must keep `basemap.ts`'s `FONT_MEDIUM`, `FONT_SEMIBOLD` and `labelHalo` exports unchanged. D3 after U5 |
| `src/map/style/layerGroups.ts`, `src/map/useStationLabels.ts` | G | D3 after G6 |
| `src/styles/tokens.css`, `src/map/style/tokens.ts` | G1, then frozen | U5 reads `unknown`; D2 adds `--popover-w` |
| `src/lib/geoDistance.ts` | G1, then frozen | U5 and D3 import it |
| `src/map/frame.ts`, `useGeoFrame.ts`, `useLandmarkPlacement.ts` | G4 (`frame.ts` only) | U1 and U5 read `useLandmarkPlacement`; its names and output stay |
| `src/api/**` | U | G loads its static files through the existing `api/client.getStaticJson`, unchanged |
| `package.json`, `package-lock.json` | G1 | nobody else adds packages |
| `README.md` | nobody | D4 |
| `docs/L-1-spec.md`, `docs/L-2-spec.md` | nobody | read only; a needed change is raised with the lead |

**Interfaces between the tracks**

- G → D: `BASEMAP_GROUPS` and the layer ids (§3.8), `FONT_REGULAR`, the `≈` glyph in all three stacks, `useStationLabels` ready for the `landmarks` input.
- G → U5: `distanceMetres`, `EARTH_RADIUS_M`, `MapTokens.unknown`.
- U5 → D: `FIRST_LANDMARK_LAYER` (`landmark-not-asked-dot`) and the not-asked layer ids for the `landmarks` group.
- U → D: the `display.*` copy namespace is left free for D2.

### 9.4 Each step is done when

- the type check (the read-only command of §0.8 while both tracks run, `npm run typecheck` otherwise), `npm run lint` and `npm run format:check` pass on the tree (§0.8 for failures in the other track's files);
- the step's done-checks in §2 or §3 pass in Chrome against the mock (company 2), with `vite build --outDir <own folder>` for anything that needs a production build; a check marked "staging (owner)" is handed to the owner;
- every new string is in `en.ts` (PROPOSED ones in its top block), every new file starts with its one-to-three-line header with refs, and no file in neither running step's list changed (the folder is not under git: list what changed with `find src scripts public -newer <a marker file touched at the step's start>`, which also lists the other track's files, and compare it with both lists).

---

## 10. Backend and server questions raised by L-2a

These are not already among TZ §15 requests №1–18; related numbers are noted. B-1 to B-15 stay open as in L1 §10.

| # | Question | Why L-2a needs it | Refs |
|---|---|---|---|
| B-7 (re-raised) | Are `/points` and `/questions` scoped to the signed-in user's company? The local mock scopes them. Will the map's admin mode see every geo question? | `Not asked yet` on the map and the nearest landmarks with questions now rest on "has a geo question" (§2.10). If `/questions` is company-scoped, a landmark asked by another account looks not asked to everyone else | `mock/server.js:1357-1360`; c:210, c:499, c:510 (`own: false` rows) |
| B-16 | What does `air_districts` hold on staging and production: about 30 hand-drawn editorial neighbourhoods, as the TZ expects, or the 33 London boroughs, as the owner's staging screenshot shows? If boroughs: please add the GSS code (`E09…`) to `/districts`, and say where the neighbourhoods will live (№7) | The dropdown's label `Neighbourhood` and its meaning; whether a later `borough` filter duplicates `hood`; with a GSS code the map could outline and frame the chosen borough from our own ONS layer, by code, not by name | t:156, t:164, t:183, t:268, t:305, t:388; c:304-312; `mock/server.js:239` |
| B-17 | Will `data_rev` (for the URL's `rev`) come with №3, or separately? | `Copy link` and `Cite` (t:293, t:1394, t:1614), which L-2a leaves out; raised now so the backend can plan it | t:317, t:1614 |
| D-1 (server team) | Does the static server answer HTTP Range for `/ai-connect/london/geo/*.pmtiles` (206 with `Content-Range`; 416 when unsatisfiable; no gzip on that type; long cache for the hashed name; the previous archive kept one release)? Is a release zip larger by about 33 MB acceptable (the archive as built)? | Without Range the app falls back to the L-1 map (§3.7); the release carries the archive (§3.15) | t:342, t:928, t:1564 |

---

## 11. Owner decisions

Each item says what L-2a does meanwhile; every item can be changed in one place. O-2, O-4 to O-7, O-9 to O-18, O-20b, O-21 to O-23, O-25, O-26 and O-28 to O-32 stay as in L1 §11; O-3, O-33 and O-34 are restated below because L-2a touches them.

**Taken by the lead (19 Nov 2026), reversible**

Revision 2 moved O-1, O-8, O-19, O-20 and O-27 here from "Closed by the owner". Revision 3 (R-12) settled it: O-8 and O-20 are **the owner's** decisions of 19 Nov («давай … сделаем вторую часть L2, вместе с тем что ты сказал», answering the lead's list that named them), and O-27 is superseded by the owner's dropdown decision of 19 Nov; they stay in this table for their "one place to change". Revision 3 also took O-53 and O-55 (moved here from "Open").

| # | Decision | L-2a does | One place to change |
|---|---|---|---|
| O-1 | Plaques on 1.6.0 | Option B: landmarks with no geo question drawn as `Not asked yet` (§2.10, with O-43's caveat) | `api/mapAdapter.toLandmarks` |
| O-8 | Fractions (the owner's, R-12) | On; default tab `Places` (§2.1) | `config.ts` (`PLACES_FRACTIONS`) |
| O-19 | Search on 1.6.0 | One list with the type in grey; the new placeholder and no-results words, PROPOSED (§2.7) | `features/filters/Search`, `copy/en.ts` |
| O-20 | The t:1372 small-sample style (the owner's, R-12) | On (§2.1) | `lib/sampleRules.ts` |
| O-27 | Neighbourhood chips | Superseded by the owner's dropdown decision (R-12): the dropdown replaces them (§2.5) | `features/filters/Neighbourhood` |
| O-24 | Header `Model` switch: L-2 | Built (§2.4) | `features/models/ModelSwitch` |
| O-35 | How Model chips read and click (header and Answers together) | Option B: all ticked = all; never zero; ticking all clears `llm`; computed over every known model (`/llms` ∪ the session's answers ∪ the facet), so unticking a model at one landmark leaves every other model ticked at the next; chips show only this landmark's models | `state/modelChoice.ts` |
| O-36 | Header switch visibility on 1.6.0 | Only with an open drawer at the landmark level whose chain is loaded and at least two models in the facet, or `llm` set and the facet not empty | `features/models/useModelFacet.ts` |
| O-37 | The line above the map: its parts and their order | `{lead} · {neighbourhood} · {models} · {period} · {loading}` | `features/phrase/phraseText.ts` |
| O-38 | The dropdown's `Whole London` also frames whole London when no landmark is open | Yes: it always clears `hood` and `view`, even with `hood` already absent | `state/urlActions.ts` (`clearNeighbourhood`) |
| O-38b | Landmark counts in the dropdown rows | Yes, with `No landmarks yet` (no `/points` row) or `None on the map` (none placed) for none (Revision 3 R-8; PROPOSED words) | `features/filters/neighbourhoodOptions.ts` |
| O-39 | Rings: minimum zoom, label form, style | z13 (Revision 3 R-1; decision 9 had z15); `≈ 6 min`, placed along the ring every 320 px; 1 px `--ink-3` dashed `[3, 3]` at 50 % (PROPOSED, the owner has not seen it) | `map/style/rings.ts` |
| O-40 | The `≈` glyph | Merged into the glyph PBFs from Noto Sans Math (OFL) | `scripts/glyphs/` |
| O-41 | The Display explanation lines | The review's wording (Revision 3 R-11), PROPOSED, with a separate rail line for the fallback (`railSimple`) (§2.8) | `copy/en.ts` (`display.explain`) |
| O-42 | The mixed-question note above the Places table | `Counts include all {k} questions. Pick a question to compare like with like.` | `copy/en.ts`, `PlacesTab` |
| O-43 | `Not asked yet` and the nearest landmarks through the "has a geo question" stand-in | Built, with the B-7 caveat in the README and the release notes | `api/mapAdapter.toLandmarks`, `model/nearest.ts` |
| O-45 | Full basemap | PMTiles plus the L-1 fallback; buildings over the whole frame; small streets faint from z15; buildings always on; station names under `Tube & rail`; water names yes; OS district names no | `scripts/geo/config.mjs`, `map/style/basemap*.ts` |
| O-47 | The `Question` dropdown replaces the Answers question chips (deviation from t:464) | Built; several questions at once stay possible through the Questions tab | `features/landmark/questionPicker/`, `AnswerFilters` |
| — | Pin `pbf` 5.1.2 as a direct devDependency for the glyph merge (§1.5, §7) | Pinned; confirmed by the lead (Revision 3 R-14) | `package.json` |
| O-50 | Rail tunnels from z12 | Dashed `[3, 2]` at the surface weight and opacity in the tiled renderer (Revision 3 R-6); tracks not styled; the fallback one style. The look is PROPOSED: the owner judges it on staging | `map/style/basemap.ts` |
| O-53 | `Question` dropdown hidden for a landmark with one geo question and in the no-answers state (a deviation from the scope's "at the top of the Places and Answers tabs", §1.5) | Agreed (Revision 3 R-13): hidden in those two cases unless `q` is set | `questionPicker/questionOptions.ts` |
| O-55 | Street weights by zoom (tiled renderer) | Accepted (Revision 3): `roads-main` 0.5 px at z13 → 1 px at z15 → 1.5 px at z17, `roads-b` 0.5 → 0.75 → 1 px, minor and small streets 0.5 px; the fallback keeps L-1's weights. PROPOSED (t:336 fixes only the A-road weight at z9) | `map/style/basemap.ts` |

**Open**

| # | Decision needed | L-2a meanwhile | One place to change |
|---|---|---|---|
| O-3 | **Model labels**, now prominent in the header: the `model` string as sent (`gpt-4o`, `claude-opus-5-5`) or product names? Two ids missing from `/llms` would both read `Unknown model`: use `Unknown model ({id})`? | `model` as sent; `Unknown model` | `features/models/modelLabel.ts`, `copy/en.ts` |
| O-33 | **Street-label colour** `#8F877A` is 3.15:1 on `--bg` (below AA). The new street layers inherit it | the TZ colour | `tokens.css` |
| O-34 | A way out of an empty 30-day period | not built (`Show {date} only` shows only when the period has answers; O-48); `Show up to today` not built | `model/emptyState.ts` |
| O-44 | Borough filter by point-in-polygon on our ONS layer | not built; after B-16 | — |
| O-46 | `Copy link` (always writing `to`), `Link copied`, `Copy table` | not built (L-3 by the owner's list) | — |
| O-48 | **A way out of an empty period by its last day** (L1 O-34): `Show {date} only` alone in the header when the period has no answers, or a secondary button beside `Show 30 days` in the tab body. Past the scope's wording (decision 3) | not built | `model/labels.ts`, `DrawerHeader` or `emptyStates/NoAnswersInPeriod` |
| O-49 | **`--building` and `--map-water-label` values** (design). The water label (5.0:1) is darker than the street labels (3.15:1, O-33), so rivers outrank streets: decide the two together | `#ECE5D8` and `#5A6A6F` (PROPOSED) | `tokens.css` |
| O-51 | **The not-asked look's details:** no permanent label; tooltip and focus name `{title} · Not asked yet` (the join PROPOSED); a 24 px hit box (`NOT_ASKED_HIT_PX = 12` each side); the focus ring; dimmed to 55 % beside a selection; in the focus list from z14, after the plaques | as stated | `map/style/landmarks.ts`, `map/interactions/pick.ts`, `copy/en.ts` |
| O-52 | **The fallback renderer** has no buildings, extra streets, station or water names: it is the L-1 map, except that B-road labels now sit under A-road labels (Revision 3 R-7) | as stated | `map/style/basemapSimple.ts` |
| O-54 | **Map and control styles the TZ does not give** (each marked PROPOSED next to its constant): station labels Noto Sans Regular 11, `--ink-3`, `text-padding` 4 px; water labels 11 px, `text-max-width` 8 em, the first-zoom rule (main rivers and canals from z12, the rest from z14, a name never twice on one 1600×984 screen) and the variable anchors with a 0.6 em offset (§3.11); `roads-small` at 50 %; buildings fading in from z15 to z15.5; ring labels along the line every 320 px; `--popover-w` 280 px (the four ring chips need about 269 px of the 232 px free, so `2 km` wraps alone); the Display samples in 1 px `--ink-3`; the `Switch` as a 16 px box with the tick; the `Display` chevron turning up while open; the `Add {model}` button's place among the way-outs | as stated | `map/style/basemap.ts`, `map/style/stations.ts`, `map/style/rings.ts`, `scripts/geo/config.mjs` (`WATER_LABELS`), `tokens.css`, `ui/Switch`, `features/display/DisplaySample`, `DisplayControl.module.css` |

**PROPOSED strings to approve (all in §5 and in the block at the top of `src/copy/en.ts`):** `Search a station or landmark`; `No landmark or neighbourhood matches “{query}”.`; `1 landmark` (singular); `No landmarks yet`; `None on the map`; `No neighbourhoods found.`; `Untitled neighbourhood`; `Applies to the answers of the landmark you open.`; the second sentence of the mixed-question note; `Question`; `No questions found.`; `Show {date} only`; `Nearest landmarks with questions:`; the join of `{title} · Not asked yet`; `Add {model}`; the six Display explanations of R-11 (five rows, the rail row in two forms). `Pick a landmark to see who AI names there` is t:1658's own wording, shortened (R-10), and no longer a proposal.

**Raised by the Revision 2 review, for the lead.** Each questions a decision of 19 Nov (or the scope's wording). None breaks a hard rule; each change is one place. **All fourteen were resolved by the lead in Revision 3** (top of this document): R-3 kept as decided, R-12 settled the attributions, every other row taken as the review proposed. The table stays as the record of the findings.

| # | Decision as taken | What the review found (checked) | Option | One place |
|---|---|---|---|---|
| R-1 | Rings from z15 (`RINGS_MIN_ZOOM`, decision 9) | The default rings are drawn only where they do not fit: at z15 the 1 km ring is about 1,345 px across and the 500 m ring about 672 px, against a 560×704 px map at 1280×800 with a drawer; at z16–17, where a selection may land, they are off-screen; at z13–14, where they fit, they are not drawn (§2.9) | `RINGS_MIN_ZOOM = 13` | `map/style/rings.ts` |
| R-2 | The station hide rule counts every placeable landmark (decision 11) | A not-asked landmark has no label, so a station that is one loses its name; with `hood` set, labels stay hidden outside the neighbourhood; single-word names hide near unrelated landmarks (Temple / Temple Church, 600 m rule) (§3.10) | Count only landmarks drawn with a label (placed, `air_place_id` null, not `notAsked`, inside `hood`, plus the selection), recomputed when `/questions`, `hood` or `landmarks` change; containment only when the shorter name has two or more words | `map/stationsToHide.ts`, `map/useStationLabels.ts` |
| R-3 | Station names as text only, no symbol (decision 11) | Bare `--ink-3` names read as area names and look like park labels (§3.9) | A short bar mark, neither dot nor square (PROPOSED); or interchange names from z14 | `map/style/stations.ts` |
| R-4 | Archive header timeout 4 s (decision 11) | Alone it exceeds the 2.5 s first-map budget (t:1317), with a blank map, before the 604 KB fallback even starts | 2 s; §12 times a timeout run either way | `map/archive.ts` |
| R-5 | `/questions` after `/points`; plaques neutral while it loads (decision 10) | For one round trip every landmark is a plaque and the groups count all; then most turn into dots and the group numbers drop | Fetch `/questions` beside `/points` (still once, same key) and draw the landmarks when both settle, at most 1.5 s after `/points` | `api/queries/reference.ts`, `map/useLandmarkLayers.ts` |
| R-6 | Rail tunnels "dashed lighter" from z12 (decision 11) | At 30 % about 1.1:1 on `--bg`: the central Tube network nearly vanishes (O-50) | Surface weight and opacity with a `[3, 2]` dash | `map/style/basemap.ts` |
| R-7 | The fallback is the L-1 map unchanged (decision 11) | It keeps L-1's B-road labels above A-road labels, so B-roads win label collisions (`basemap.ts:33`) | `ROADS_B_BEFORE.labels = 'road-labels-main'` (the fallback then differs from L-1 by that order) | `map/style/basemapSimple.ts` |
| R-8 | `No landmarks yet` for a district with no placed landmark (decision 5) | False when the district's landmarks are all under `Outside the map` (null or out-of-frame positions, c:90-91) | `No landmarks yet` only when the district has no `/points` row; `None on the map` (PROPOSED) when it has some but none placed | `features/filters/neighbourhoodOptions.ts`, `copy/en.ts` |
| R-9 | The line above the map names the neighbourhood by title only (decision 6, §1.5) | Choosing a district with no placed landmark empties the map with no words there | `{title} · No landmarks yet`, reusing `hood.noLandmarks` | `features/phrase/phraseText.ts` |
| R-10 | `{lead}` = `Pick a landmark to see what AI answered` (decision 6) | A second wording of the TZ's own instruction (`map.description`, t:1658) | `Pick a landmark to see who AI names there`, drawn from t:1658 (one PROPOSED string fewer) | `copy/en.ts` |
| R-11 | Display explanations as in the requirements (decision 8, O-41) | `Walking distance` does not say it needs an open landmark and zooming in; "without operator colours" explains a lack; "city view" is jargon | `Rings around the landmark you open, when zoomed in. Straight line, 80 m a minute.` · `The stations and places we ask AI about, and those not asked yet.` · `Roads, with names when you zoom in.` · rail: tiled `Rail and Tube lines, with station names when you zoom in.`, fallback `Rail and Tube lines.` · `Borough borders, with names when zoomed out.` (all PROPOSED) | `copy/en.ts` (`display.explain`) |
| R-12 | O-8, O-20, O-27 as the lead's (above) | The requirements say the owner decided them on 19 Nov | Move them back to the owner with the owner's words | this table |
| R-13 | O-53 (above) | The scope says the control is at the top of both tabs; hiding it is a deviation | Agree, or show it whenever the chain is complete and the landmark is asked | `questionPicker/questionOptions.ts` |
| R-14 | `pbf` 5.1.2 pinned (above) | Not in the lead's list of pins | Confirm, or have the merge use a hand-written decoder | `package.json` |


**Open after the build (21 Nov 2026), for the owner.** Found by the builders, the six-way review of L-2a and §12; none breaks a hard rule, and L-2a ships as described until the owner decides. Each is one place.

| # | What | L-2a meanwhile | One place |
|---|---|---|---|
| map-3 | At z12–13 a landmark inside a map group still counts for the station hide rule (R-2), so an interchange name next to it is hidden while the landmark shows only as a group | Options: (a) accept it as a known consequence of R-2; (b) on the interchange layer apply only the 120 m same-spot rule below z14 and the full rule from z14, where no groups exist; (c) at z12–13 count only landmarks that are not in a group (a per-zoom check through the clustered source, `getClusterLeaves`; more code). Built as (a) until chosen | `map/useStationLabels.ts` or `map/stationsToHide.ts` |
| — | The empty intersection's sentence still names the models `llm` keeps (`No answers for claude… · gemini…`) beside the new `Add {model}` buttons (§2.4) | as stated; its wording is the owner's | `features/landmark/model/labels.ts` |
| — | After a `q` or `llm` change nothing is announced (only the repeat of the drawer header's line was stopped, §2.3); announcing the empty-intersection sentence or the caption would be new behaviour | nothing announced | `features/landmark/landmarkLevel/LandmarkLevel.tsx` |
| — | The merged `≈` sits about 0.9 px low at 11 px (Noto Sans Math's axis, §3.12) | as merged | `scripts/glyphs/merge-glyph.mjs` (raise `top` by 2) |
| — | The drawer header reaches 155 px on a direct link with a two-line title (`Back to map` adds a row; t:455 says 140; 135 px when opened by a click) | as stated | `landmarkLevel/DrawerHeader` |
| — | Place names wrap more in a 400 px drawer with four columns (the Place column is about 151 px) | as stated | `placesTab/` |
| — | Chrome reads the uppercase group labels as "NEIGHBOURHOOD" and "QUESTION" (as L-1's group labels) | as stated | `copy/en.ts` / the label style |
| — | At z17 the OS street named "Trafalgar Square" is labelled beside the landmark (street names are outside the hide rule) | as stated | `map/stationsToHide.ts` would need a street rule |
| — | The open Display popover can briefly cover the error banner (it closes on any click outside) | as stated | `features/display/` |
| — | At 1024 and 1280 px with a drawer open the credit is always two lines (the scale slot keeps its widest size) | as stated | `map/MapControls.module.css` |

---

## 12. Done-checks for the whole build

Run by D4, on the final tree, with the mock (`node ../mock/server.js`) and company 2.

**Code**

- [ ] `npm run typecheck`, `npm run lint`, `npm run format:check` and `npm run build` pass; no lint rule was relaxed (`eslint.config.js` is unchanged since L-1).
- [ ] App JS ≤ 250 KB gzip, read from the build report as the L-1 README does: MapLibre has no chunk of its own (it sits inside `MapView-*.js` with the map code; `vite.config.ts` has no `manualChunks`), so the check is `index-*.js` (L-1: 161,663 B) plus the growth of `MapView-*.js` over L-1's 293,964 B (expected: about 8.3 KB for `pmtiles` plus the new map code) ≤ 250 KB.
- [ ] Every visible string and `aria-label` comes from `en.ts`; the `PROPOSED` block lists every new proposal of §5.
- [ ] Contract names only in `api/mapAdapter.ts` and `api/endpoints.ts`; URL changes only through `state/urlActions.ts` and `drawerActions.ts`; no `style` attribute anywhere.
- [ ] `ai-connect/`, `mock/`, `tests/` and `releases/` are untouched.

**CSP, storage, network** (`npm run preview`, DevTools)

- [ ] No CSP violations through: start, zoom z9–18, a landmark with rings, the Display popover, the dropdowns, the not-asked drawer.
- [ ] Application: Local Storage, Session Storage, IndexedDB, Cache Storage and Service Workers empty; the only cookie is `air_jwt`.
- [ ] Network: only `/api/air/v1/*` and `/ai-connect/london/*` (plus the contract's own sign-in and sign-out navigations). `london-*.pmtiles` answers 206; no geometry GeoJSON in tiled mode; the first view ≤ 400 KB; `/questions` once per session, beside `/points` (Revision 3 R-5).
- [ ] `grep -o … | wc -l` for `createObjectURL`, `GridLayer`, `Worker(`, `eval(`, `caches.`, `indexedDB`, `localStorage`, `sessionStorage`, `serviceWorker` and `new Function` on every `dist/assets/*.js` gives exactly the L-2a counts of the §0.1 table (MapLibre's own, plus one `createObjectURL` and one `GridLayer` in pmtiles' never-called `leafletRasterLayer`); any other count fails.
- [ ] Fallback: with the archive renamed, the L-1 map with no banner; `roads-b` requested only after the first zoom ≥ 12.

**Per item, locally**

- [ ] §2.1: four columns at 1280 and 1440 px, `(of N)` never split; small-sample style after `Show {date} only`; sorts write `sort`.
- [ ] §2.2: the dropdown with `?anchor=2&q=2`, staying put and focused through a choice and above the empty intersection; `All questions`; no question chips in Answers. (`{n} questions` after two Questions-tab picks: staging, the owner.)
- [ ] §2.3: `Show {date} only` writes `period=1d&to=…` (or only `period=1d` when that day is today) and hides; not shown in an empty period; the header within 140 px at 400 px.
- [ ] §2.4: the header switch only with an open, loaded drawer at the landmark level; option B over every known model; header and Answers in sync; the note under Period once. (`llm=3` surviving another landmark: staging, the owner.)
- [ ] §2.5: the dropdown's keyboard, `Alt+ArrowDown` then `Enter` changing nothing; counts (and the R-8 words); `Whole London` clears `hood` and `view`; `Reset (n)`; the narrow overlay closes on any choice, one that leaves the URL unchanged included, and when focus leaves it.
- [ ] §2.6: the lead only with nothing open and `Landmarks` on; `city ·` and the model labels when set; `{title} · No landmarks yet` / `None on the map` for a district the map shows none of (R-9); `Loading answers…` never cut.
- [ ] §2.7: the new placeholder; the no-results text with the query, announced once.
- [ ] §2.8: every toggle in both renderers; hidden tokens preserved; no all-off set; the closing rules and Escape order; no overlap with the credit at 1024–1440 px; signed out shows `Base map` only.
- [ ] §2.9: rings with a drawn `≈` at z13–z15, labelled along the visible arc; drawn after a reload with `anchor`; none below z13 (Revision 3 R-1); chips; none for a landmark outside the map.
- [ ] §2.10: The Ned as a dot and a ring, dimmed beside a selection, in the focus list from z14; its tooltip and drawer with `Trafalgar Square 2.7 km`; no `Loading answers…` with nothing open; search order with `e`.
- [ ] The README's "Known gaps (L-2a)" and the L-2a entry of `london-releases/История сборок.txt` carry the honesty gaps (§2.1, §2.10), the B-7 caveat and the count definitions (§2.1, §2.5.2, §2.10).
- [ ] §3: the checks of §3.16.

**L-1 regressions** (L1 §9.7, still binding)

- [ ] Signed out: basemap, the signed-out card, no API request. `Sign out` clears `air_jwt` and posts the contract's form.
- [ ] Plaques and groups at z13/z14; `Whole London` at 1280×800 and 1920×1080; the soft edge at 2560×1080; Trafalgar Square's chain to the answer level; The Ned's not-asked drawer.
- [ ] Reload, a fresh tab, Back/Forward and Escape restore and step as before; defaults never appear in the address bar.
- [ ] Mock switches `POINTS=error500`, `RESPONSES=error500`, `LATENCY=9000`: `Couldn't load · Retry` and `Still loading…`.
- [ ] 1024 and 900 px: no horizontal scroll; the panel overlay, the drawer, the header switch and the Display popover work.
- [ ] The first map of all London timed with the L1 §6.2 profile in both renderers, plus one run where the archive header times out (a custom DevTools throttling profile with more than 2 s of latency, Revision 3 R-4): the time to the fallback map is recorded too; the results written into §1.3 of this spec.
