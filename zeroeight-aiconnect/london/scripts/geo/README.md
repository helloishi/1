# Basemap build

Our own London basemap for the MapLibre map, built once from open data.
No Google, no OpenStreetMap, no third-party tiles: the site serves these
files itself, and the browser never calls anyone else (TZ §2 "Своя карта").

```sh
npm run geo:build                                   # cache in scripts/geo/.cache
GEO_CACHE=/somewhere/else npm run geo:build         # cache outside the project
npm run geo:preview -- out.png                      # PNG of the GeoJSON layers, whole frame
npm run geo:preview -- out.png -0.16,51.49,-0.07,51.53   # PNG of a detail view
```

A first run downloads about 1.3 GB. Later runs reuse the cache and take
about 2.5 minutes (measured on 20 Nov 2026 on this machine, three runs:
139–159 s, peak memory 1.9–2.2 GB). The same inputs always produce
byte-identical files: the third run published nothing. The
cache needs about 3.2 GB: downloads 1.2 GB, extracted layers 2.0 GB
(OpenMap Local `Building` alone is 1 GB over the four grid squares). During
a run the work files take about 0.3 GB more; the build deletes them at the
end. Node 24, no native tools: everything is JavaScript or WebAssembly from
npm.

Three stages live here. **L-1** built the simple GeoJSON layers; they are
the app's fallback map. **L-2** (L-2 spec §3) adds the full basemap: one
PMTiles archive with all streets, buildings, full-detail water, parks, rail
and boroughs, plus two label files. **L-2c** (L-2c spec §2, §3, §5) adds
station modes and tiers, OS area names, bridge decks, the OS name-capitals
fix and the Neighbourhood facts (`borough-facts.json`), from four more OGL
publishers (DfT NaPTAN, ORR, ONS Nomis, DCMS), each file pinned by size and
SHA-256; pass B adds the walks layer (the Thames Path from Natural England and
OS shared-use streets) and Places to know (`sights.geojson` from
`sights/sights.csv`, positions from Historic England and OS).

```sh
npm run geo:test                                    # unit tests of the pure helpers (node:test)
```

## Output: `public/geo/`

Served under the app's base path, e.g. `/admin/london/geo/water.geojson`.

Everything is written first to a staging folder in the cache
(`<cache>/work/public`). Only when every check has passed is each file
copied into `public/geo/` under a temporary name (`<file>.part`) in the same
folder and renamed, so a running dev server never reads half a file and a
failed build changes nothing there. Files whose bytes did not change are
left alone (same bytes, same modification time). Archives of earlier builds
(`london-*.pmtiles`) are deleted.

### The GeoJSON files

FeatureCollections in WGS84 (EPSG:4326), coordinates rounded to 5 decimals
(about 1 m), polygons wound anticlockwise (RFC 7946), everything clipped to
the frame.

| File | Geometry | Features | Properties | Raw | Gzip |
| --- | --- | ---: | --- | ---: | ---: |
| `boroughs.geojson` | Polygon | 33 | `code` (GSS, `E09000001`…`E09000033`), `name` | 221 KB | 62 KB |
| `borough-labels.geojson` | Point | 33 | `code`, `name` | 5 KB | 1 KB |
| `london-outline.geojson` | Polygon | 1 | `name` ("Greater London"); the collection has a `bbox` | 46 KB | 14 KB |
| `water.geojson` | Polygon | 322 | `kind`: `tidal` (the Thames and its creeks) or `inland` | 764 KB | 202 KB |
| `parks.geojson` | Polygon | 845 | `area_ha` (whole hectares, ≥ 2) | 532 KB | 127 KB |
| `park-labels.geojson` | Point | 179 | `name`, `area_ha` (named parks ≥ 20 ha, largest first) | 24 KB | 4 KB |
| `roads-main.geojson` | LineString, MultiLineString | 2 369 | `kind`: `motorway` or `a`; `ref` ("A4" or ""); `name` ("Strand" or ""); `tunnel` (boolean) | 764 KB | 136 KB |
| `roads-b.geojson` | LineString, MultiLineString | 1 193 | `kind`: `b`; `ref`; `name`; `tunnel` | 310 KB | 52 KB |
| `rail.geojson` | MultiLineString | 2 | `kind`: `surface` or `tunnel` | 260 KB | 72 KB |
| `stations.geojson` (L-2, L-2c) | Point | 723 | feature `id` (1, 2, 3… by name, then position); `name`, `display`, `modes`, `symbol`, `tier`; `complex`, `complexLead` on 7 | 141 KB | 16 KB |
| `water-labels.geojson` (L-2) | Point | 756 | `name`; `size`: `small`, `medium` or `large`; `minzoom` (12–17) | 113 KB | 12 KB |
| `area-labels.geojson` (L-2c) | Point | 1 299 | `name`; `minzoom` (12–14) | 169 KB | 19 KB |
| `walks.geojson` (L-2c) | LineString | 5 | `kind` (`thames-path`), `name` (`Thames Path`) | 60 KB | 16 KB |
| `sights.geojson` (L-2c) | Point | 76 | feature `id` (the row's place in `sights.csv`); `name`, `kind` (`museum`, `theatre`, `bridge`, `park`, `market`), `tier` (`A`, `B`) | 12 KB | 2 KB |
| **total** | | | | **3.42 MB** | **735 KB** |

- `stations.geojson`: OS `RailwayStation` points in the frame. Two points
  with the same name within 400 m become one, at their mean position
  (Bond Street, City Thameslink, Elephant and Castle, Tottenham Court Road;
  Bethnal Green, 600 m apart, stays two). L-2c (spec §2.2; `layers/stations.mjs`,
  `lib/station-tiers.mjs`, every list in `config.mjs` `STATIONS`):
  - `name`: OS `DISTNAME` as given (the hide rule compares it with landmark
    titles). `display`: the name shown: capitals fixed (`lib/os-names.mjs`),
    a Tube-line suffix stripped ("Edgware Road Bakerloo Line" → "Edgware
    Road"), "London " dropped from the terminal "London Marylebone"; 3 names
    change.
  - `modes`: comma-joined, fixed order: `rail`, `underground`, `dlr`,
    `tram` (`lrt` when NaPTAN could not split light rail: none now). From the
    OS class (6 values); OS "Light Rapid Transit" is split into DLR or tram by
    the nearest DfT NaPTAN station within 250 m (79 of 79 split). Counts:
    rail 451, underground 269, dlr 41, tram 38.
  - `symbol`: what the map draws: `rail` 378, `tube` 204, `lrt` (DLR) 33,
    `tram` 32, `multi` (two or more modes) 76.
  - `tier`: 1 = the 13 London terminals (13); 2 = two or more modes, or at
    least 10 million rail entries and exits a year in ORR Table 1410
    (2025-26; no Tube), or at least 4 active Tube platforms in NaPTAN (a
    measure of size, not of passengers) (96); 3 = the rest (614). ORR rows
    join OS stations by name (ORR 1410 has no positions), with two aliases
    in `config.mjs`; the build stops if a London station at the threshold
    finds no OS station or a terminal is not found exactly once.
  - `complex` (the group's one label at z12–13) on the members of King's
    Cross St Pancras (3), Bank / Monument (2) and Waterloo (2);
    `complexLead: true` on the member that carries it.
  - No ORR or NaPTAN number is written into the file.
  - The build writes every tier-1 and tier-2 station with its reason, every
    renamed station and every NaPTAN join to `<cache>/review/stations.txt`.
- `water-labels.geojson`: OS `NamedPlace` points of class Hydrography in the
  frame (River Thames, Grand Union Canal, River Lea, Regent's Canal…), "few
  and quiet" (decision 11). Nothing is invented: every label is an OS point
  with its OS name.
  - *One name per spot.* Where OS gives one spot two names (the Regent's
    Canal is also "Grand Union Canal" at six of its points), the name with
    the fewest points keeps it, so the Regent's Canal is not labelled
    "Grand Union Canal": 8 of 806 points (six Grand Union Canal points go
    to the Regent's Canal, one River Lea point at Tottenham Hale to the
    River Lee Navigation, one River Wey point to Broadmead Cut).
  - *Merge.* Points with the same name within 1 km become one, keeping the
    lowest OS id: 756 labels, 513 names (none lost). `size` is OS
    `FONTHEIGHT`, a cartographic font size rather than importance: 307
    large, 271 medium, 178 small, and many brooks are "Large".
  - *First zoom* (`minzoom`, `lib/label-zooms.mjs`, numbers in `config.mjs`
    `WATER_LABELS`). The main rivers and canals (`size` large and a name
    with the word River, Canal or Navigation: 41 names) from z12; every
    other name (brooks, ditches, lakes, reservoirs, docks, the small side
    channels) from z14. And a name is never drawn twice on one 1600×984
    screen: zoom by zoom, a name's next label joins only once it lies a
    whole screen width or height from each label of that name already
    drawn, taking labels from the middle of the map outwards. Labels per
    first zoom: z12 55, z13 19, z14 551, z15 70, z16 53, z17 8.
  - Written by first zoom, rivers and canals first, then from the middle
    outwards, so MapLibre places them in that order. The tiled style draws
    a label from its `minzoom` and lets it move just above, below or beside
    its point when it collides there (`style/basemap.ts`, `waterLabels` and
    its `WATER_LABEL_*` constants). OS
    `ORIENTATIO` is not used (names stay upright, t:855).

- `area-labels.geojson` (L-2c spec §2.1): OS `NamedPlace` points of class
  Populated Place with OS font height Medium (Soho, Mayfair, Bloomsbury,
  Brixton, Peckham…: 1 302 points); Small (farms, cottages, hamlets) and Large
  (towns outside London; LONDON, CITY OF LONDON, CITY OF WESTMINSTER in
  capitals) are left out (`config.mjs` `AREA_LABELS`). Same name within 1 km
  → one label; each label's `minzoom` by the water-label rule (from z12, never
  twice on one 1600×984 screen); the map draws them at z12–14, so the one
  label that would first show at z15 is left out. OS has no point for some
  names people use: Covent Garden, Chinatown, Bankside, Canary Wharf, Isle of
  Dogs, Barbican. Not a start file: the app loads it on the first zoom ≥ 12.

- `walks.geojson` (L-2c spec §2.3, `layers/walks.mjs`): the Thames Path
  National Trail as Natural England publishes it (generalised: 3 000 vertices,
  135 km in the frame, 5 pieces), clipped to the frame. The fallback map's
  copy only: the tiled map reads the archive's `walks` source-layer. The
  build measures how far the path lies from the OS edge of the tidal Thames
  (`<cache>/review/walks.txt`): of the vertices along the river (≤ 150 m from
  it), 77 % are within 30 m (median 9 m; 86 % in the centre, Vauxhall to Tower
  Bridge), below the 90 % the spec asks for z15, so the map should draw the
  line to z14 (config `WALKS`). Not a start file: fetched only when Walks is
  on and the zoom is ≥ 12.

- `sights.geojson` (L-2c spec §2.4, `layers/sights.mjs`): Places to know, one
  point per row of `scripts/geo/sights/sights.csv` (76 rows, **DRAFT for owner
  review**: 23 museums, 23 theatres and concert halls, 14 Thames bridges, 11
  parks, 5 markets; tier A 66, tier B 10). Each position comes from the
  source the row cites: `nhle:<list entry>` (Historic England listed
  building, its register point from GOV.UK Planning Data; `nhle:<a>+<b>`, a
  bridge listed per bank, midway between the two), `nhle-park:<entry>`
  (registered park or garden), `oml-ib:<OS name>` (a point inside the largest
  OS ImportantBuilding outline of that name, class Museum or Art Gallery), or
  `hand` (6 rows with their own lon, lat placed on OS data as their note
  says). The build stops if a cited entry or OS name is missing, if a
  register name differs from the row's `register_name` (a wrong number), if
  a grade differs from the row's reason, or if a point is outside the frame;
  `<cache>/review/sights.txt` lists every row with its position and source.
  Historic England is asked only for the cited entries, one query per
  register, pinned in `config.mjs` like the other context sources: a changed
  CSV stops the build at the pin and prints the new size and SHA-256 to record.
  Not a start file: the app loads it on the first switch-on.

- `town-centres.geojson` (L-2d spec §3, `layers/town-centres.mjs`): the GLA
  Town Centre Boundaries, 234 named centres in 33 boroughs ("indicative
  boundaries", drawn by the boroughs for planning), with per centre `id`
  (1–234 by name, code-point order), `name`, `kind` (the GLA classification,
  `District Centre` read as `District`), `borough`, `hectares`, `labelLng`,
  `labelLat` (a point inside the outline) and `food`: `{ eat, drink, shop,
  stay }`, the rows of the FSA register inside the outline or within 50 m of
  its edge that are of six types (restaurant, café or canteen and takeaway →
  eat; pub, bar or nightclub → drink; retailers and supermarkets → shop;
  hotel, B&B or guest house → stay), rated 0–5 or Exempt, with a position. A
  row near two centres counts in both. Counted on the full-detail outlines;
  the published ones are simplified 5 m (436 KB, 113 KB gzipped). No register
  name, address, rating or position is written anywhere. **Datum:** the
  GeoPackage's CRS is Transverse Mercator on Airy with no datum shift, so a
  plain `-proj wgs84` puts every outline about 120 m east-south-east of its
  place; the build reprojects with `-proj crs=wgs84 init=EPSG:27700` (OSGB36
  with its Helmert shift) and checks it: the median distance from the 82,175
  boundary vertices to the nearest OS A- or B-road (`roads-main`,
  `roads-b`) must be at most 50 m (41.6 m measured; about 71 m without the
  shift). The other stop-checks: 234 centres, 234 names, 33 boroughs, every
  label point inside its own outline. `<cache>/review/town-centres.txt` lists
  register positions with more than 20 counted rows (17 on the 1 Dec copy,
  for a person to check: virtual offices, concession stores), centres under
  24 rows (10), rows with a position per authority, and every centre's
  counts. The register is the local copy made by `npm run fsa:copy`
  (`../london-data/fsa/<date>/`, never published), pinned by the SHA-256 of
  its `manifest.json`, which pins every file in it; the build checks every
  file's SHA-256 and row count. Not a start file: the app loads it on the
  first switch-on of Town centres.

Also written:

- `borough-facts.json` (L-2c spec §3) — per London borough, keyed by GSS code
  (33 rows): `name`; `residents` (ONS mid-2025, Nomis NM_2002_1, all ages) and
  `residentsPeriod`; `railJourneys` (ORR Table 1595, Apr 2025 – Mar 2026:
  journeys with either end at a station in the borough, a journey inside it
  counted once, ORR's few negative adjustment rows included; National Rail,
  Elizabeth line, Overground; no Tube; trips, not people), `railPeriod`,
  `railDays` (365, for the per-day average); and for 9 boroughs `museums`:
  `{ visits, month }`, the DCMS-sponsored museums placed in the borough by the
  list in `config.mjs` `BOROUGH_FACTS.dcmsMuseums` (September 2026; visits,
  not people). Numbers as the sources give them; the app rounds. The build
  stops if a borough lacks residents or rail, or a listed museum is missing,
  and writes every number with its rounded form to
  `<cache>/review/borough-facts.txt`. Not a start file: the app loads it on
  the first district choice.
- `borough-languages.json` (L-2e spec §4.6) — per London borough, keyed by
  GSS code (33 rows), from ONS Census 2021 TS024 "Main language (detailed)",
  version 3 (updated 5 Apr 2023; Open Government Licence v3.0 on the ONS
  page, read 2 Dec 2026), pinned by size and SHA-256 like the other context
  sources (`CONTEXT_SOURCES.onsCensusMainLanguage`): `base` (residents aged 3
  and over: the sum of the 94 language categories; "Does not apply", the
  under-3s, left out), `english`, `top` (up to 5 other main languages with at
  least 100 residents, `[name, count]`, the name after ONS's group prefix)
  and `rest` (every other language together). Categories that gather several
  languages ("Any other …", "Other language", "All other Chinese") are never
  named (`BOROUGH_LANGUAGES.aggregateCodes`, each with its reason). Counts as
  ONS publishes them. The build stops if a borough lacks a category or has one
  twice; `<cache>/review/borough-languages.txt` lists every row. About 5 KB.
  Not a start file: the app loads it with the first borough's Neighbourhood
  lines or Compare two boroughs.
- `manifest.json` — `builtAt` (L-2c: the newest download date recorded in
  `config.mjs`, a fixed input, never the clock), `osRelease` (L-2c),
  `townCentres` (L-2d: `file`, `features`, `boundariesUpdated`,
  `registerCopy`, `registerFilesFrom`, `registerFilesTo` (the oldest and
  newest extract date of the copy's 33 files), `nearMetres`, for the card
  and How we count),
  `dataFiles` (L-2c: `borough-facts.json` with its size; L-2e:
  `borough-languages.json`),
  `maxBounds` (the frame, for MapLibre `maxBounds`),
  `londonBounds` (the 33 boroughs, for the `Whole London` `fitBounds`),
  the sources with their releases, per GeoJSON layer its file, geometry,
  properties, feature count and size, and `archive` (below). Bounds are
  `[west, south, east, north]`.
- `ATTRIBUTION.md` — the credit line for the map and the full licence
  details of every source, generated from the releases actually used, with
  the files each source is used for (the archive by its file name), and the
  label fonts (Noto Sans; Noto Sans Math for `≈`).

### The archive: `london-<sha8>.pmtiles` (L-2)

`<sha8>` is the first 8 hex digits of the file's SHA-256: a new build is a
new name, so no cache serves a stale archive. `manifest.json` names it:

```json
"archive": {
  "file": "london-2d16fe9d.pmtiles", "bytes": 32600665, "sha256": "…",
  "minzoom": 9, "maxzoom": 15, "bounds": [-0.58284, 51.24187, 0.40657, 51.7368],
  "layers": { "roads": { "minzoom": 9, "maxzoom": 15, "properties": ["kind", "name", "tunnel"] }, "…": {} },
  "zoomBytes": { "9": 145070, "…": 0, "15": 26429940 }
}
```

- PMTiles v3: a 127-byte header, the root directory in the first 16 KiB
  when it fits (else leaf directories, as now: 8 990 entries need three
  leaves of 4 096), JSON metadata, tile data. Tiles in tile-id order
  (`clustered`), identical tiles stored once, directories and tiles gzip.
  Tile ids come from the official client's `zxyToTileId`. Header bounds =
  the frame; centre = the middle of `londonBounds` at zoom 10.
- Tiles: Mapbox Vector Tiles version 2, extent 4096, buffer 64, zooms 9–15
  (MapLibre overzooms z15 to z18). Every tile holds its source-layers in the
  order below.
- Metadata: `name` ("London Through AI Eyes basemap"), `attribution` (the
  credit line, verbatim), `vector_layers` (id, minzoom, maxzoom, fields),
  `generator` (`@maplibre/geojson-vt` and `@maplibre/vt-pbf` with their
  installed versions).
- A property is written only when it has a value: no `""` names, no
  `tunnel: false`, no `tracks` on tunnels.

| Source-layer | From | Properties | In the tiles from | Detail |
| --- | --- | --- | --- | --- |
| `roads` | OS Open Roads `RoadLink`, all streets | `kind` (`function`: `motorway`, `a`, `b`, `minor`, `local`, `access`, `restricted`, `secondary`), `name` (`name1`), `tunnel: true` (`structure` = Road In Tunnel), `shared: true` (L-2c: `formOfWay` = Shared Use Carriageway), `len` (L-2d: on shared lines only, the joined line's length in whole metres; the app's z16 label order reads it) | z9 motorway, a · z12 b · z14 minor, local, every slip road and (L-2c) every shared-use link · z15 access, restricted, secondary | joined per (kind, name, tunnel, shared, band), Douglas–Peucker 1 m |
| `buildings` | OS OpenMap Local `Building`, the whole frame | none | z15 | Visvalingam 1.5 m |
| `rail` | OS OpenMap Local `RailwayTrack` (Multi, Single; narrow gauge dropped) and `RailwayTunnel` | `kind` (`surface`, `tunnel`), `tracks` (`multi`, `single`; surface only) | z9 | joined per (kind, tracks), Douglas–Peucker 1 m |
| `water` | OS OpenMap Local `TidalWater` + `SurfaceWater_Area`, gaps closed as L-1 | `kind` (`tidal`, `inland`) | z9; bodies ≥ 0.5 ha | Visvalingam 2 m tidal, 3 m inland |
| `parks` | OS Open Greenspace `Public Park Or Garden` | `area_ha` (one decimal) | z9 ≥ 10 ha · z12 ≥ 2 ha · z14 ≥ 0.1 ha | 2 m |
| `boroughs` | ONS BFE | `code` (GSS) | z9 | full resolution, not simplified |
| `bridges` (L-2c) | the `roads` (not in tunnels; motorway to local) and surface `rail` tile sources, clipped to the tidal water with its bridge gaps closed | `kind` (`road`, `rail`) | z13 | pieces ≥ 25 m and straight (ends ≥ 0.8 of the length apart); roads named "Tunnel(s)" left out (OS gives "The Silvertown Tunnels" no tunnel flag): 48 decks, 23 road and 25 rail, Richmond to the Queen Elizabeth II Bridge, with the creeks; footbridges have no OS link |
| `walks` (L-2c) | Natural England National Trails, the Thames Path | `kind` (`thames-path`), `name` (`Thames Path`) | z12 | as published (generalised by Natural England) |

Below z15 geojson-vt simplifies every layer further (tolerance 3 of 4096,
about 0.4 px). Each feature carries a build-time `band`, the first zoom at
which it is in the tiles; each source-layer is cut once per band from its
features of that band and below, and each zoom takes its tiles from its own
band. The band is not written into the tiles.

#### Sizes and budgets (measured, 20 Nov 2026)

| Zoom | Tiles | Bytes (gzip) | Largest tile |
| --- | ---: | ---: | ---: |
| 9 | 4 | 145 KB | 82.6 KB |
| 10 | 12 | 206 KB | 64.6 KB |
| 11 | 41 | 306 KB | 27.3 KB |
| 12 | 120 | 547 KB | 15.7 KB |
| 13 | 450 | 851 KB | 7.5 KB |
| 14 | 1 700 | 4.09 MB | 9.6 KB |
| 15 | 6 663 | 26.43 MB | 15.3 KB |
| **all** | **8 990** | **32.60 MB** (the file) | |

By source-layer (each tile's gzip size split by its layers' raw sizes):
buildings 20.0 MB, roads 8.9 MB, water 1.6 MB, parks 0.9 MB, boroughs
0.6 MB, rail 0.5 MB.

The check fails the build unless: z9–13 together ≤ 5 MB (2.06 MB); the
largest tile ≤ 128 KB (82.6 KB, z9 over central London); the archive
≤ 60 MB (32.6 MB); and each view at a 1600×984 map ≤ 400 KB, counting what
a page opened at it fetches: the first 16 KiB (header and root directory),
the metadata, the leaf directories and tiles it needs, and the small files
the tiled map loads at start (`manifest.json` and the four label files,
gzip):

| View | Tiles | Total |
| --- | ---: | ---: |
| Start: whole London (the z9 tiles over `londonBounds`) | 4 | 204 KB |
| Trafalgar Square z12 | 10 | 175 KB |
| Trafalgar Square z14 | 12 | 148 KB |
| Trafalgar Square z15 | 12 | 140 KB |
| Seven Kings z15 (densest buildings) | 15 | 192 KB |

L-2c (30 Nov 2026, `london-2d16fe9d.pmtiles`, 32 600 665 B): the start view
grew by 4.1 KB (the larger `stations.geojson`, +3.5 KB gzip, and the
manifest, +0.7 KB); `bridges` adds 5.1 KB to the archive (z13 1.5 KB); every
other number of the tables above is unchanged within 0.1 KB. Two runs of the
L-2c build on the same cache gave byte-identical files (the second published
nothing); a run takes about 170 s with the cache, peak memory 1.9 GB.

L-2c pass B (30 Nov 2026, `london-c7deb094.pmtiles`, 32 650 151 B, +49.5 KB):
`walks` adds 39.9 KB (z12 4.1 KB, z13 7.4 KB) and the shared-use links about
10 KB to `roads`; z9–13 together 2.07 MB; the largest tile is unchanged
(82.6 KB); the start view is 204.5 KB (the manifest +0.3 KB lists the two new
files). `walks.geojson` and `sights.geojson` are not start files. Two runs on
the same cache gave byte-identical files.

Budgets are decimal (1 KB = 1000 B), as the build prints them.

Measured in Chrome on 21 Nov 2026 (the production build on a server set up
as under [Serving it](#serving-it), cache off): the first view of all London
transfers 205.2 KB including HTTP headers (204.5 KB on 20 Nov, before the
water names got `minzoom`), at a 1600×984 map and at 1440×900 alike: the
archive 172.2 KB in six ranges (the first 16 KiB, one leaf directory, the
four z9 tiles), the manifest and label files 33.1 KB gzip. L-1's GeoJSON
map needs 612 KB for the same view.

## How the app draws it (`src/map/`)

The app opens the archive itself and falls back to the GeoJSON files when it
cannot (L-2 spec §3.7):

- `map/archive.ts` builds `/admin/london/geo/<archive.file>` from the
  manifest, registers pmtiles' `Protocol` with MapLibre once (URLs
  `pmtiles://…`) and reads the header, waiting at most 2 s: spec version 3,
  MVT, zooms 9–15, bounds equal to `maxBounds` within 1e-6°. If it passes,
  the map uses the tiled style with the archive as its source `base`.
  Anything else (no `archive` entry, a 404, a server without Range, a body
  that is not an archive, the timeout, another header) gives one
  `console.warn('basemap archive unavailable (…); drawing the simple layers')`
  and the L-1 style. There is no banner: the map is complete either way.
- The header and directories stay in pmtiles' in-memory caches for the life
  of the page. Nothing is stored in the browser.
- **Tiled** (`style/basemapTiled.ts`): every geometry layer from the
  archive, and labels from the label files. No GeoJSON geometry file is
  requested.
- **Simple** (`style/basemapSimple.ts`): the L-1 style from the GeoJSON
  files, with `roads-b` added on the first zoom ≥ 12. Its labels now sit
  under the A-road labels (Revision 3 R-7).
- Shared layer ids, constants and one factory per layer are in
  `style/basemap.ts`. The layers each Display toggle switches are in
  `style/layerGroups.ts`.
- `stations.geojson` is loaded by the app (`map/useStationLabels.ts`), not by
  MapLibre. A station's name is hidden next to a landmark drawn with a
  label: within 120 m, or within 600 m with a matching name. Business points
  never count (L-2 spec §3.10, Revision 3 R-2).

The tiled layers, bottom to top (colours and the reasons are in L-2 spec
§3.9):

| Layer | From | Zoom | Drawn as |
| --- | --- | --- | --- |
| `boroughs-line` | `boroughs` | 9+ | 0.5 px line, no fill |
| `parks-fill` | `parks` | 9+ | fill; z9–11 only `area_ha >= 10` |
| `water-fill`, `water-shore`, `water-shore-outer` | `water` | 9+ | fill; the double shoreline on `kind == 'tidal'` |
| `buildings` | `buildings` | 15+ | fill, fading in over z15–15.5 |
| `roads-small` | `roads`: access, restricted, secondary | 15+ | 0.5 px at 50 % |
| `roads-minor` | `roads`: minor, local | 14+ | 0.5 px |
| `roads-main` | `roads`: motorway, a | 9+ | 0.5 px to z13, 1 px at z15, 1.5 px at z17 |
| `roads-b` | `roads`: b | 12+ | 0.5 px to z13, 0.75 px at z15, 1 px at z17 |
| `rail` | `rail` | 9+ | every kind to z11, surface track from z12 |
| `rail-tunnel` | `rail`: `kind == 'tunnel'` | 12+ | the surface line, dashed `[3, 2]` |
| `borough-labels` | `borough-labels.geojson` | 9–11 | as L-1 |
| `park-labels` | `park-labels.geojson` | 11+ | the three parks the TZ names |
| `water-labels` | `water-labels.geojson` | 12+ | each from its `minzoom`: rivers and canals from z12, other names from z14, never twice on one screen |
| `road-labels-minor`, `road-labels-b`, `road-labels-main` | `roads` | 14+ | along the line; A-road names placed first |
| `station-labels-other`, `station-labels-interchange` | `stations.geojson` | 14+, 12+ | text only |
| `edge-fade` | built at run time | all | the soft edge, as L-1 |

Draw **parks under water**: OS park polygons include their lakes (the
Serpentine lies inside Hyde Park), so parks above water would hide them.

## Serving it

L-2 spec §3.15 and §0.2; the server team's question is D-1.

- Serve `.pmtiles` as `application/octet-stream`, with single-range support:
  206 with `Content-Range` and `Content-Length`, and 416 when the range
  cannot be satisfied. Do **not** gzip it: its tiles are gzip inside. Serve
  `.geojson` as `application/geo+json` and add it to `gzip_types`; serve
  `.pbf` as `application/x-protobuf` (both as at L-1).
- The hashed name allows a long cache. Keep the previous archive for one
  release, so a tab left open across a deploy gets no 404s.
- The release grows by about 33 MB (the archive).
- Without Range the app draws the simple map. pmtiles refuses a 200 longer
  than the range it asked for and aborts the download at once. Measured on
  20 Nov 2026: with a server answering 200 and the whole 32.6 MB file, the
  request was aborted, with one `console.warn` and the L-1 map.
- The owner's staging check (the app never contacts staging):

  ```sh
  curl -s -D - -o /dev/null -H "Range: bytes=0-16383" https://<staging>/admin/london/geo/london-<sha8>.pmtiles
  ```

  Expected: `206`, `Content-Range: bytes 0-16383/<size>`,
  `Content-Length: 16384`, no `Content-Encoding`.
- Locally, Vite's dev server and `vite preview` answer Range with 206 and
  416. `vite preview` gzips a 206 for `.pmtiles` only when the client asks
  for gzip:
  - Chrome sends `Accept-Encoding: identity` with Range requests (checked
    on 20 Nov 2026), so the browser gets a plain 206 with its length;
  - `curl --compressed` and Node's `fetch` get `Content-Encoding: gzip` and
    no length.
- A missing archive gets Vite's SPA fallback (`index.html` with status 200),
  which the app treats like a 404.

## Sources and licences

All Open Government Licence v3.0. Credit line on the map (TZ §6, layer 9):

> Contains OS data © Crown copyright and database right 2026. Contains
> National Statistics data © Crown copyright and database right 2026.

| Layer | Source | Release | Why this one |
| --- | --- | --- | --- |
| boroughs, outline | ONS Open Geography Portal, *Local Authority Districts (May 2026) Boundaries UK BFE*, codes `E09*` | May 2026 | The newest vintage with a feature service. BFE (full resolution, extent of the realm) has boroughs meeting mid-Thames, so the outline is one clean shape; the generalised BGC/BFC files cut the tidal Thames out and split London in two. We simplify it ourselves (the archive keeps it at full resolution). |
| water, rail, buildings, stations, water names | OS OpenMap - Local, Shapefile, grid squares SP, SU, TL, TQ | 2026-10 | The OS product with water areas, tidal water, railway tracks and tunnels (TZ decision 28), buildings, station points and named places. |
| parks | OS Open Greenspace, Shapefile, SP, SU, TL, TQ | 2026-10 | OpenMap Local has no parks layer. Greenspace has typed sites (`Public Park Or Garden`) with names. |
| roads, all streets | OS Open Roads, Shapefile (one GB archive) | 2026-10 | Named in the TZ for streets (decision 28): road class and function, number, name, form of way, tunnels. |
| stations: DLR or tram; Tube platform count (L-2c) | DfT NaPTAN access nodes, area 940, CSV | downloaded 30 Nov 2026 | The only OGL list that tells DLR from tram and counts platforms. Credit `Contains DfT NaPTAN data` while the stations are drawn. |
| stations: ≥ 10 million entries and exits (L-2c) | ORR Estimates of station usage 2025-26, Table 1410, CSV | Apr 2025 – Mar 2026, released 19 Nov 2026 | The official rail count (OGL v3, read in the 2025-26 release PDF on 30 Nov 2026). Credit `Contains ORR data` while the stations are drawn. |
| borough facts: rail journeys (L-2c) | ORR Table 1595, passenger journeys between local authorities, CSV | Apr 2025 – Mar 2026 | Keyed by GSS code: no station-to-borough table of ours needed. |
| borough facts: residents (L-2c) | ONS mid-year estimates, Nomis `NM_2002_1`, CSV | mid-2025, released 29 Jul 2026 | The newest official estimate per borough. |
| borough facts: museum visits (L-2c) | DCMS Monthly and Quarterly Visits to DCMS-sponsored Museums and Galleries, Table 1a, ODS | to September 2026 | The only monthly visit figure in open data (visits, not people). |
| walks: Thames Path (L-2c) | Natural England, National Trails (England), ArcGIS feature service (data.gov.uk `national-trails-england3`), GeoJSON query for the Thames Path | service updated 15 May 2026; downloaded 30 Nov 2026 | The only open geometry of a London walking route (Walk London routes have none). Credit `© Natural England copyright` while Walks is drawn. |
| walks: shared-use streets (L-2c) | OS Open Roads `formOfWay` (already cached) | 2026-10 | 294 links in the frame, 53 in the central 4×4 km (Carnaby Street, Neal Street, James Street, Leicester Square all there). Not "pedestrian only": OS's value covers pedestrianised and shared-space streets. |
| town centres (L-2d) | GLA Town Centre Boundaries, GeoPackage (data.london.gov.uk `town-centre-boundaries-e55z7`) | updated 23 Dec 2025; downloaded 1 Dec 2026 | 234 named centres in all 33 boroughs, the Central Activities Zone included (the GLA High Street Boundaries cover no part of it). Licence on the dataset page: Open Government Licence v3 (read 1 and 2 Dec 2026). Credit `Contains GLA data, OS data © Crown copyright and database rights 2019, and FSA data` while Town centres is drawn. |
| town centres: food counts (L-2d) | Food Standards Agency, Food Hygiene Rating Scheme open data, the 33 London authorities' XML files, our dated local copy (`npm run fsa:copy`) | copy of 1 Dec 2026 | Counts only. Terms (ratings.food.gov.uk/terms-and-conditions, read 1 and 2 Dec 2026): use "is subject to the terms of the Open Government Licence (OGL)"; rating images and the FSA logo are not covered and never used. The copy's date is shown, as the terms ask. |
| Places to know (L-2c) | Historic England listed buildings and registered parks and gardens via GOV.UK Planning Data (`listed-building`, `park-and-garden`), queried by the cited list entries; OS OpenMap Local `ImportantBuilding` | obtained 30 Nov 2026; OS 2026-10 | Register points and grades for every listed row; OS outlines for the museums. Credit `© Historic England 2026` while Places to know is drawn; "obtained on" date in `ATTRIBUTION.md`. "Royal Park" rows checked against Schedule 1 of SI 1997/1639 (legislation.gov.uk, OGL). |

Product pages: see `ATTRIBUTION.md`. Downloads come from the OS Downloads API
(`https://api.os.uk/downloads/v1`, no key) and the ONS ArcGIS feature
service. OS archives are checked against the MD5 the API publishes. L-2
downloads nothing new: its layers are in the archives L-1 already cached.
L-2c downloads eight small files (NaPTAN 0.6 MB, ORR 1410 0.4 MB, ORR 1595
8.8 MB, Nomis 1 KB, DCMS 0.3 MB, Natural England 0.3 MB, Historic England
8 KB and 2 KB) once into `<cache>/downloads/`; each must
match the size and SHA-256 in `config.mjs` `CONTEXT_SOURCES`, else the build
stops (`scripts/lib/download.mjs`), because a changed file is a different
input. L-2d adds the GLA GeoPackage (1.7 MB), pinned the same way, and reads
the FSA register from its local copy (never downloaded by the build: the live
files change daily). The OS release stayed 2026-10: on 30 Nov 2026 a fresh cache rebuilt
`london-ed14ad82.pmtiles` and every other file of L-2a byte for byte before
any L-2c change (303 s, peak memory 2.06 GB).

Left out on purpose (L-2 spec §3.1): `FunctionalSite` names and every
`ImportantBuilding` except the museum and gallery outlines Places to know
cites (L-2c); OpenMap Local `Road` (a cartographic duplicate of Open Roads);
woodland, foreshore, streams. OS `NamedPlace` populated places were left out
at L-2; L-2c adds them as area names (spec §2.1, Q-5), never as our
neighbourhoods.

**OS name capitals (L-2c spec §2.6, `lib/os-names.mjs`).** OS writes roman
numerals in title case ("William Iv Street") and Mc names without the inner
capital ("Mcleod Road"). One generic rule each, at build time only: whole
words Ii, Iii, Iv, Vi, Vii, Viii, Ix, Xi, Xii → capitals (V and X alone left);
"Mc" + lower-case letter at a word start → "Mc" + capital ("Mac" never
touched). Applied to every street name (archive and fallback roads), station
display names and area names: 37 street names now carry a capital numeral
or Mc capital (`<cache>/review/street-names.txt`); no name has a capitalised
mid-name Of/And/The/Upon.

## How it works

`build.mjs` runs the steps in order; each layer has its own file in
`layers/`, and every number lives in `config.mjs`.

1. **Frame.** Fetch the 33 boroughs from ONS. Their bounding box plus 5 km on
   every side is the frame (TZ §17: "Greater London плюс 5 км"). Reproject
   the frame to British National Grid to find the 100 km squares it touches:
   SP, SU, TL, TQ (the west and north margins reach past TQ).
2. **Download and extract.** Only those squares, only the layers we use
   (`lib/os-sources.mjs`, `../lib/unzip.mjs`). Features that cross a square's
   edge appear whole in both squares' files; `-uniq` on the OS id removes
   the copies.
3. **GeoJSON layers (L-1, unchanged)**, with mapshaper (pure JS): reproject
   OSGB36 → WGS84 from each file's `.prj` (7-parameter Helmert, accurate to
   a few metres; enough for this scale), clip to the frame, filter, merge,
   simplify, round.
   - *boroughs*: simplify 15 m keeping shared edges identical; label points
     with `-points inner`; outline by dissolving.
   - *water*: TidalWater + SurfaceWater_Area. Pieces of each kind are merged,
     then gaps up to 40 m are closed (grow 20 m, shrink 20 m): OS cuts the
     river and canals at every bridge and lock, and without this the Thames
     is a chain of pieces and canals fall apart into ponds below the size
     limit. Bodies under 2 ha are dropped. Simplified per kind: the Thames 6 m,
     inland water 15 m.
   - *parks*: `Public Park Or Garden` sites ≥ 2 ha, simplified 15 m.
     Parks ≥ 20 ha with a name also get a label point.
   - *roads*: motorways, A and B roads, without slip roads. Pass 1 per square
     (the full files are too big for memory together); pass 2 joins the short
     links into long lines with the same `kind`, `ref`, `name`, `tunnel`;
     pass 3 simplifies (Douglas–Peucker, 10 m) and splits main / B.
   - *rail*: RailwayTrack (multi and single track; narrow-gauge heritage
     lines dropped) + RailwayTunnel, joined per kind, simplified 10 m.
   - Lines are simplified in a fresh pipeline after joining: inside one
     pipeline mapshaper keeps the end of every original piece as a fixed
     point, and almost nothing could be removed.
4. **Label files** (`layers/stations.mjs`, `layers/water-labels.mjs`,
   `layers/area-labels.mjs` (L-2c), with
   `lib/os-points.mjs` and `lib/points.mjs`): the points in the frame, then
   same-name points merged within 400 m / 1 km, taking points in OS id
   order (great-circle distance, as `src/lib/geoDistance.ts`). Water names
   first keep one name per spot, and after merging get their first zoom
   (`lib/label-zooms.mjs`, in Web Mercator pixels as MapLibre draws them).
   L-2c: the station modes and tiers read the NaPTAN and ORR files
   (`lib/station-tiers.mjs`, `lib/csv.mjs`); Places to know reads
   `sights/sights.csv`, Historic England (`lib/planning-data.mjs`) and the OS
   ImportantBuilding outlines (`layers/sights.mjs`).
5. **Check** (`lib/check.mjs`): every GeoJSON file is a FeatureCollection
   with features, only the declared geometry types and properties
   (`config.OUTPUTS`), the required properties on every feature, unique
   positive ids where asked, and all coordinates inside the frame. Sizes are
   printed raw and gzipped. L-2c: then `borough-facts.json`
   (`layers/borough-facts.mjs`, with `lib/ods.mjs` for the DCMS table);
   L-2e: `borough-languages.json` (`layers/borough-languages.mjs`, the pure
   part in `lib/borough-languages.mjs`, unit-tested).
6. **Tile sources**, full detail, as work files (`<cache>/work/tile-sources`):
   - *roads* (`layers/streets.mjs`): every RoadLink per square with its
     kind, name, tunnel, shared (L-2c) and band (an unknown OS `function`
     stops the build); joined per (kind, name, tunnel, shared, band);
     Douglas–Peucker 1 m. L-2c: the shared-use links are counted in the
     central 4×4 km first, and fewer than 20 stop the build
     (`<cache>/review/shared-streets.txt`). L-2d: each joined shared line gets
     `len`, its length in whole metres (148 lines from the 294 links).
   - *water, parks, rail, boroughs*: one extra pipeline in each L-1 layer
     file, sharing the selection steps, so the L-1 files stay byte-identical.
   - *bridges* (L-2c, `layers/bridges.mjs`): from the roads, rail and water
     tile sources just written (see the source-layer table).
   - *walks* (L-2c, `layers/walks.mjs`): the Thames Path, then its distance
     to the tidal water's edge (review list `walks.txt`).
   - *buildings* (`layers/buildings.mjs`): mapshaper needs about 1.7 GB just
     to read the TQ file (1.8 million buildings), so each square's `.shp` is
     streamed (`lib/shapefile.mjs`) and every record is copied, byte for
     byte, into a small Shapefile for each z10 block it comes within 100 m
     of (12 blocks). A building on a square edge is in both squares' files,
     byte for byte; only the copy whose box centre lies inside its square is
     kept. Then per block mapshaper reprojects from the square's own `.prj`,
     clips to the frame, simplifies 1.5 m and writes GeoJSON.
7. **Tiles and archive.** `lib/tiles.mjs`: per source-layer and band a
   geojson-vt index (tiles made on demand); each tile of the frame is
   encoded by vt-pbf, one source-layer at a time (a part of buildings only
   within its block), so only one part is in memory at once. A tile is its
   layers' MVT messages joined in the configured order (protobuf messages
   joined end to end are one message; checked byte for byte against
   encoding all layers at once), then gzipped (`lib/gzip.mjs`: level 9, no
   time, the OS byte set to "unknown", so the bytes do not depend on the
   platform). `lib/pmtiles.mjs`, our writer of about 150 lines of code (no
   maintained JavaScript writer exists), writes the archive to the staging
   folder, named after its hash. Metadata and the manifest entry come from
   `lib/archive-metadata.mjs`.
8. **Manifest and attribution** to the staging folder.
9. **Archive check** (`lib/check-archive.mjs`): every tile read back through
   the official `pmtiles` 4.5.0 client from a local file source and
   compared, after decompression, with what was written; absent tiles read
   as absent; the header (spec version 3, MVT, gzip, clustered, zooms 9–15,
   bounds = the frame within 1e-6°) and metadata read back as written;
   every tile's layers are MVT version 2, extent 4096, in order, non-empty
   (`lib/mvt-layers.mjs`); then the budgets above. It prints bytes per zoom
   and per source-layer, the largest tile per zoom and the views.
10. **Publish** (`lib/publish.mjs`) as described under Output, then delete
    the staging folder, the tile sources and the building blocks.

Downloaded archives are untrusted data: they stay in the cache, nothing in
them is ever run, and files are extracted under their bare names only.

## Gaps and decisions for the owner

1. **Rail lines have no identity.** OS OpenMap Local has railway tracks and
   tunnel alignments — the deep Underground lines are there, in tunnels —
   but not which line a track belongs to. So the TZ's per-line styles from
   z12 (Underground solid, Overground double, Elizabeth line 2 px, DLR
   dashed, National Rail with ticks) and line names on hover cannot be
   built from OGL data. The TZ names TfL Open Data or OpenStreetMap for
   this; both are outside the OGL-only rule. The archive carries `kind`
   (surface or tunnel) and `tracks` (multi or single); O-15 closed.
2. **The archive is built with our own tools**, not tippecanoe (a native
   tool we cannot install here): geojson-vt + vt-pbf + our PMTiles writer.
   It needs HTTP Range on the server (L-2 spec §3.15, D-1).
3. **Bridges are not gaps in the river.** Closing the gaps makes the water
   continuous; bridges appear on the map as landmarks from the API instead.
4. **Small water left out**: ponds under 0.5 ha (2 ha in the GeoJSON) and
   streams that OS maps only as lines (SurfaceWater_Line).
5. **Neighbourhood outlines** are not part of this build: per TZ 18.11.2 they
   are ~30 hand-drawn polygons from the backend.
6. **Water names: few and quiet (decided 20 Nov 2026 in L-2a).** The
   visual pass of 20 Nov showed "Grand Union Canal" six or seven times in
   the central z12 view: OS names the Regent's Canal "Grand Union Canal"
   too, at six of its points, and `FONTHEIGHT` marks many brooks "Large",
   so neither the 1 km merge nor collision thinned them. Now every label
   has its own first zoom (`minzoom`, see `water-labels.geojson` above):
   the main rivers and canals from z12, every other name from z14, and a
   name never twice on one 1600×984 screen; where OS gives a spot two
   names, the more local one keeps it. The rule is ours (PROPOSED, O-54).
   What it cannot do: a name appears only where OS has a point, so a view
   can miss a river whose nearest label lies off screen (around Southall
   at z13 the Grand Union Canal has no label until z14; near Trafalgar
   Square at z14 the Thames is named by OS's "King's Reach", not "River
   Thames"); a smaller `screenPixels` names rivers in more views but lets
   a name repeat on a large screen; and a label that still collides after moving beside its point
   is not drawn (the Grand Union Canal at Paddington, next to the station
   name, at z12; it shows from z13).

## Files

```
scripts/geo/
  build.mjs             the steps, in order
  config.mjs            sources, frame, filters, simplification, outputs, tiles, archive, budgets
  preview.mjs           PNG preview of the published GeoJSON layers (mapshaper SVG → resvg)
  layers/               one file per output layer (L-1 files also build their tile source)
    streets.mjs         all streets for the archive
    buildings.mjs       buildings for the archive, per z10 block
    stations.mjs        stations.geojson
    water-labels.mjs    water-labels.geojson
    area-labels.mjs     area-labels.geojson (L-2c)
    borough-facts.mjs   borough-facts.json (L-2c)
    borough-languages.mjs  borough-languages.json, Census 2021 TS024 (L-2e)
    bridges.mjs         the archive's bridge decks (L-2c)
    walks.mjs           walks.geojson and the archive's Thames Path (L-2c)
    sights.mjs          sights.geojson from sights/sights.csv (L-2c)
    town-centres.mjs    town-centres.geojson: GLA boundaries, FSA counts, datum check (L-2d)
  sights/sights.csv     Places to know, one row per pictogram (L-2c, DRAFT for owner review)
  lib/
    ons-boroughs.mjs    ONS feature service query
    os-downloads.mjs    OS Downloads API
    os-sources.mjs      download + extract the layers of one OS product
    os-grid.mjs         100 km grid square names and boxes
    os-points.mjs       OS point layers in the frame
    points.mjs          great-circle distance, same-name merging, one name per spot
    label-zooms.mjs     each water name's first zoom: never twice on one screen
    shapefile.mjs       stream a large .shp, copy records into a small one
    frame.mjs           frame = London + margin; frame in BNG
    mapshaper.mjs       run mapshaper pipelines; GeoJSON output options
    geojson.mjs         bbox, vertex counting, rounding, FeatureCollection text
    check.mjs           GeoJSON output checks and size table
    tile-grid.mjs       Web Mercator tile ranges, blocks and views
    tiles.mjs           cut the tile sources into gzip MVT tiles
    gzip.mjs            deterministic gzip
    pmtiles.mjs         the PMTiles v3 writer
    archive-metadata.mjs  the archive's metadata and manifest entry
    mvt-layers.mjs      read a tile's layers (for the check)
    check-archive.mjs   read back every tile, header, budgets, views
    manifest.mjs        manifest.json
    attribution.mjs     ATTRIBUTION.md and the credit line
    publish.mjs         staging folder → public/geo, old archives removed
    os-names.mjs        OS name capitals fix (L-2c) + os-names.test.mjs
    station-tiers.mjs   station modes, display names, tiers (L-2c) + station-tiers.test.mjs
    context-sources.mjs the pinned L-2c downloads; builtAt
    csv.mjs, ods.mjs    readers for the ORR, Nomis, NaPTAN and DCMS tables (L-2c)
    review.mjs          review lists in <cache>/review/ (L-2c)
    planning-data.mjs   Historic England via GOV.UK Planning Data: query address, strict reader (L-2c)
    fsa-register.mjs    the local FSA register copy: checksums, row counts, type/rating/position only (L-2d)
                        + fsa-register.test.mjs
    near-polygon.mjs    inside a (multi)polygon, distance to its edge (L-2d) + near-polygon.test.mjs
scripts/lib/            shared by geo and glyph builds: cache dir, download, unzip, log
```
