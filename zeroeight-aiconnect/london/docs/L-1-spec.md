# L-1 build spec — London Through AI Eyes (frontend)

18 Nov 2026 · build L-1 · project `/Users/hereiam/dev/AICONNECT/london/` · deployed later under `/ai-connect/london/`

Revision 2, 18 Nov 2026: checked line by line against the TZ, contract 1.6.0, AI check's shipped code and the built basemap in `public/geo/` (manifest of 22:53).

Revision 3, 18 Nov 2026 (lead, owner's decisions): **no demo mode and no mock data of any kind** — everything shown on the map comes from the contract's API (§8); strings the TZ lacks get a plain proposed wording instead of bracket keys (§9.3); O-7, O-14 and O-15 are closed (§11).

Revision 4, 19 Nov 2026 (lead, after the review and fix pass): the spec now describes the code as built: §2.4 keys, file paths (§5, §6.1, §9.2, §9.6), the Thames' outer shoreline offset (§6.3), `DISTRICT_LABEL_ROOM_PX` (§6.5), the full lint list (§9.4); plus three polish decisions: the soft map edge (§6.3), the Questions tab keeps its list in the empty states (§2.2, §3, §5.5.4) and the separator's room (§7.4); O-33 and O-34 added (§11).

This is the one document L-1 is built from. It says what to build, where it lives, which words to put on screen and which data feeds each part.

**Sources, in order of authority**

1. Backend contract 1.6.0: `ai-connect/zeroeight-api-air-v1-contract-1.6.0-202611172100.txt`, cited as `c:LINE`. It is the source of truth. The owner's rule, verbatim: «Контракт – источник правды… Никаких перемен и добавлений, замен на свое усмотрение… Это строго.»
2. TZ: `ai-connect/London-Through-AI-Eyes-TZ.md`, cited as `t:LINE`. Within the TZ, §18.11 overrides §18, which overrides §17, which overrides §1–16.
3. The owner's decisions of 18 Nov 2026 for this project (the task brief).

**Markers used below**

- `№N` is backend request N in TZ §15 (t:1229–1246).
- `B-N` is a new backend question raised by L-1 (§10).
- `O-N` is a decision the owner must take (§11).
- `needs owner` means the TZ gives no words or no rule for it. Such a string gets a short, plain proposed wording, marked `PROPOSED` in `src/copy/en.ts` and listed for the owner (§9.3, §2.4). Bracket keys never appear on screen.
- `L-2` and `L-3` are later builds.

---

## 0. Ground rules (binding for every file)

- **Contract first.** Every field we read must exist in contract 1.6.0, with exactly that name. Anything the TZ wants that the contract lacks is a backend request (№1–18 or `B-N`), never a frontend guess (t:156, t:1178).
- **Separate project.** Never modify `ai-connect/`, `mock/`, `tests/` or `releases/` (that is the separate product, AI check). Reading them is fine.
- **Requests.** The browser requests only `/api/air/v1/*` and `/ai-connect/*` (c:6, t:942). Our own static files sit under `/ai-connect/london/`. No CDN, no Google Fonts, no third-party tiles. The only other addresses are the two the contract itself prescribes, and both are user navigations, not API calls: the `Sign in` link to `/users/sign_in` (c:18-19) and the `Sign out` form posting to `/users/sign_out` (c:21-25).
- **Storage.** Nothing is stored in the browser except the JWT cookie `air_jwt` (c:7, t:943). AI check's `/ai-connect/authorized` page writes it (`ai-connect/auth.js:3-21`). London reads it. Its one write is clearing it when the user presses `Sign out`, exactly as AI check does (`ai-connect/app.js:128-139`; O-6). No localStorage, sessionStorage, IndexedDB, Cache Storage, own cookies or service worker. All filter, view and selection state lives in the URL (t:107, t:293, t:1094).
- **Cookie scope: do not "align" it with the TZ.** The TZ wants the cookie at `Path=/ai-connect/london-admin/; SameSite=Strict` (t:1392). AI check writes `Path=/ai-connect; Secure; SameSite=Lax` (`auth.js:4`, `auth.js:8`), and L-1 depends on exactly that: London at `/ai-connect/london/` can read a `/ai-connect` cookie, but not a `/ai-connect/london-admin/` one. Changing the path in AI check would silently sign London out. Any change goes through the owner and both products together.
- **CSP of the site:** `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'` (t:1392 plus the owner's brief). So:
  - no `style="…"` in markup and no CSS-in-JS;
  - no inline scripts in the production build;
  - no `blob:` workers;
  - no `data:` fonts (§9.5).
- **Local only.** Never call staging-ze.website or zeroeight.app. Development runs against the local mock (§9.5).
- **UI language** is British English (t:13). There is no Oxford comma (t:873).
- **Admin mode.** On 1.6.0 every endpoint needs the JWT (c:12-16, t:1221), so L-1 is what the TZ calls "MVP-0 admin mode": the same screen, used with a JWT (t:737, t:1350). Public launch is blocked by №1, №3, №12 and the lawyer (t:1049). That is why L-1 may show answer texts (t:1056).

---

## 1. Scope of L-1

### 1.1 In L-1 (live, on contract 1.6.0)

| # | Item | Data | Refs |
|---|---|---|---|
| 1 | Project scaffold: Vite, React 19, TypeScript strict, ESLint, Prettier, folder layout, copy file, tokens | — | §9 |
| 2 | API client that enforces the hard rules; reading `air_jwt` (cleared only by `Sign out`, §0); signed-out and session-expired states | all endpoints | c:4-25, `ai-connect/api.js:20-66` |
| 3 | URL state module. It parses and writes the **whole** TZ parameter table. L-1 acts on a subset and keeps the rest untouched | — | t:291-322 |
| 4 | Screen frame: desktop from 1280 px, plus a minimum for narrower widths | — | t:208, t:232 |
| 5 | Our own basemap, simple layers: boroughs, Thames, parks, main roads, rail | static GeoJSON from OGL data | t:332-342 |
| 6 | Landmarks from `GET /points`: plaques, groups, labels, hover, select, `Whole London`, the `Outside the map` list | `/points`, `/point_categories`, `/districts` | t:1199, t:1254 |
| 7 | Left panel: title block, `FILTERS` (search, period, `Up to`, neighbourhood, reset), `Outside the map`, footer line | as above | t:256-264, t:1715-1719 |
| 8 | Line above the map: period text, loading text, `· Reset filters` | — | t:1757-1761, t:280 |
| 9 | Landmark drawer, landmark level: header, meta line, `Asked on …`, failed-answers line, tabs `Places · Questions · Answers`, `What this map can't tell you` at the bottom | `/questions`, `/responses`, `/analytics_data/:id`, `/llms` | t:453-464, t:285, t:1383, t:1197-1216 |
| 10 | Drawer, answer level: the full answer, named places, `Exact request` | `/responses` row, `/analytics_data/:id` | t:499-505, t:1883 |
| 11 | Front-side summary for the selected landmark only (admin mode): answers, distinct places, and the definition of the answer set. The fraction columns `Named (of N)` and `In AI's first 3 (of N)` are built behind one switch whose default follows the owner's split (fractions are L-2) until O-8 is answered | loaded answers and mentions | t:1203, t:1384, O-8 |
| 12 | All states (§3) | — | t:276-287, t:1656-1661 |
| 14 | `Sign out` in the header, the contract's form verbatim | `POST /users/sign_out` (a form navigation) | c:21-25 |

### 1.2 Out of L-1

| Item | Why it is out | Refs |
|---|---|---|
| Place dots, `Lines to places`, `Walking distance` rings, `Where AI points` cells, camera `fitBounds` over places | Places have no coordinates on 1.6.0 (№1). L-2 builds them on mocks | t:1054, t:1220 |
| Plaque number, four landmark states, `Coverage`, `Show landmarks asked earlier` (`fill`) | Need aggregates (№3). L-2 on mocks | t:370-384, t:1055 |
| Phrase-line numbers (`3,000 answers ▾`), counter `Asked at 120 of 632 landmarks`, `Recently asked`, funnel | Need №3 and №17 | t:1757-1760 |
| `Start here`, `How it works`, `What we found`, permanent L1 labels (`label_l1`) | Need `map/meta` (№17). The TZ says these rows are absent on 1.6.0 | t:1062 |
| Legend, `Full legend ▾`, `How to read this map`, `Display` popover | Every legend entry needs №1, №3 or mocks. `Display` is in L-2 because the owner put it there; its `BASE MAP` toggles (`Streets · Tube & rail · Boroughs`) and `Landmarks` would already work on the L-1 basemap (t:251, t:306). Until then `layers=` is kept in the URL untouched | t:857-873, t:249-253 |
| Header `AI was asked in` and `Model` switches | The owner put "languages and models" in L-2. L-1 keeps a model filter inside the Answers tab, which writes the same `llm` parameter (O-24) | t:238-239, t:1201, t:1206 |
| Header `Map \| List`, `Compare ▾`, `How we count`, `Suggest a question`, `Request data`, `Share ▾` | L-3 (List, compare, forms, methodology, print). Forms also need №16 | t:236-242 |
| Category chips, `cat`, `Counts include all 6 questions…` | Questions have no category on 1.6.0 (c:104-111; templates via №5; `B-12`). L-2 on mocks | t:263, t:461 |
| `More filters` (questions, landmark types with lines, boroughs, place type) | Landmark type codes are missing (t:163, `B-11`), boroughs per landmark need `borough_code` (t:162), place type needs №1. L-2/L-3 | t:265-269 |
| `Near me` | P1, phone-first; it comes with the phone layout. L-3 | t:261, t:1908 |
| Postcode search | №18 | t:1063 |
| The line under search `Own a café, shop or salon? Search its name to see if AI mentions it.` | It promises a business search that 1.6.0 cannot give: places AI named arrive only per answer, after a landmark click, and `GET /places` lists client businesses, not places AI named (c:394-406). Comes back with №1/№3 (O-19) | t:261, t:1909 |
| Landmark summary phrase (`AI named 31 different places here: …`), median line, language-gap line, `Nearby:` | Need №1 (chain status, coordinates) and №3 (asked status of other landmarks) | t:457, t:1777-1778 |
| Tabs `Missing here` and `Sources` | `Missing here` needs №2 and №3; `Sources` needs №14. Hidden at L-1 (O-10) | t:462, t:465 |
| `Split by`, `Columns`, `Expand table`, `Copy table`, `Cite` | L-3 | t:461, t:1394 |
| `Typical list length` | Needs `list_len` (t:167). The mention count is only an approximation (`B-14`) | t:436 |
| Place drawer (`place=`), question drawer, neighbourhood, street and cell drawers, `Why AI named it`, `Ask AI to explain` | L-3. The explanation also needs №10 and the cache | t:469-524 |
| `Machine translation`, `Answered in English` | №13; `answer_language` is not in the contract | t:501-502 |
| Quote hiding (`Quote not shown…`) | №12. The renderer keeps the branch (§5.3) but 1.6.0 never reaches it | t:507-516 |
| Methodology page (and the methodology link from `What this map can't tell you`), print/PDF, PNG, `og:image`, short URLs `/a/` `/p/` | L-3. The block's own text is verbatim in the TZ and needs no data, so L-1 shows it inline at the bottom of the drawer (§2.2) | t:785-800, t:875-883, t:1383, t:1393 |
| The (i) hint that repeats the fraction definition | L-1 states the definition in full in a caption right above the Places table (§2.2) and ties the column headers to it with `aria-describedby`. The (i) popover comes with the other (i) hints | t:1384, t:1844 |
| Phone layout, bottom sheet, `List` view, the static no-WebGL SVG | L-3. L-1 shows the no-WebGL message only (§3) | t:885-893, t:1573 |
| Keys `J`/`K`, `T`, `/`, `?` | P3 (t:1918). L-3 | t:899 |
| `POST /public/events`, `client_errors` | №18 | t:1391 |
| Reading without a JWT | №6. Later this is an adapter change only | t:1057 |
| Full basemap (all streets from z14, buildings from z15, station names, rail styled by line type, `london.pmtiles`) | Owner: simple layers first, full map later | t:336-338, t:1564 |
| Neighbourhood outlines and the neighbourhood drawer | №5, №7 | t:1059 |
| `continue_chat` and `why_because` buttons in the answer card | Paid model calls, stage 3, decision 25. Not ours | t:1204, t:1025, t:2006 |
| `existing_offering`, `weighted_offering`, the `analytics_data` chart | They belong to AI check or the owner's admin | t:1205 |
| Admin (TZ §9) | The owner builds it separately | brief |

### 1.3 Deviations from the TZ, decided for L-1

| TZ says | L-1 does | Why |
|---|---|---|
| URL state through React Router (t:915, t:1328) | A small typed URL module over `URLSearchParams` and the history API | The app is one screen. The URL schema is unchanged, so React Router can be added later for extra pages without breaking links. The owner allowed stack improvements. |
| One `london.pmtiles` (t:928, t:1564) | One GeoJSON file per simple layer under `public/geo/` | The owner wants simple layers first. PMTiles comes with the full map; only `src/map/style/basemap*.ts` changes then. |
| Strings in `en-GB.json` with plural forms (t:1400) | One typed module `src/copy/en.ts` with plural helpers | Type-checked keys and templates. Same single file, same role. |
| Synthetic data through MSW (t:1587) | No synthetic, demo or mock data at all (§8) | Owner, 18 Nov 2026: everything on the map comes from the contract's API. (MSW would also register a service worker, which is forbidden, t:942, c:5.) Development uses the local AI check mock server through the dev proxy (§9.5); that is the API, not data inside the app. |
| Geo and fonts under `/ai-connect/geo/` and `/ai-connect/fonts/` (t:342, t:854) | Under the London base path: `/ai-connect/london/geo/` and `/ai-connect/london/fonts/` | The base path is one build setting (t:941), and AI check owns the `/ai-connect/` root. Pending O-11. |
| Basemap budget: one view 150–400 KB, z9–13 at most 5 MB (t:342, t:1564) | The GeoJSON layers needed at z9 total about 604 KB gzip (2.57 MB raw); `roads-b` (52 KB gzip) is added on the first zoom ≥ 12. All of z9–18 is 2.93 MB raw, so the 5 MB cap holds; the per-view target does not | MapLibre fetches a GeoJSON source when it is added, whatever the layers' `minzoom`, so simple GeoJSON layers cannot be split per view. The full map moves to `london.pmtiles` and meets the per-view target then. The 2.5 s target (t:1317) is measured on the first run (§9.7), not assumed. Figures from `public/geo/manifest.json` (`gzipBytes`). |
| Answers tab filters: model, language, question, check (t:464, t:1450) | Model and question chips in the tab; language once O-4 is decided; no separate check filter | The TZ URL table has no parameter for a check (t:295-320). `1 day` plus `Up to` in the left panel selects exactly one check, as the TZ's own admin link does (`period=1d&to={run_date}&anchor=`, t:1914). |
| Admin-mode summaries in a Web Worker (t:914, t:1297) | Computed on the main thread, in pure functions (§5.5) | One landmark's summary covers at most a few hundred answers. The functions have no DOM or React, so moving them into a same-origin module worker later is a wrapper, not a rewrite; such a worker file is CSP-safe (`script-src 'self'`), a `blob:` worker is not. Clustering already runs inside MapLibre's own worker. |

---

## 2. Screen

### 2.1 Desktop, from 1280 px (t:208, t:1632)

```text
┌──────────────────────────────────────────────────────────────────────────────────────────┐
│ Header 56: 08 zeroeight · London Through AI Eyes                 Sign in / Sign out │
├──────────────────────┬───────────────────────────────────────────────┬─────────────────────┤
│ Left panel 320       │ Line above the map 40: last 30 days (19 Oct–17 Nov 2026) · …     │
│ H1 · No ads line     ├───────────────────────────────────────────────┤ Drawer 400          │
│ FILTERS · Reset (n)  │ Map (rest of the width)                       │ (480 from 1440)     │
│ Search               │ boroughs · Thames · parks · roads · rail      │ closed on first     │
│ Period · Up to       │ landmark plaques and groups                   │ visit; slides over  │
│ Neighbourhood        │                                               │ the map on click    │
│ Outside the map (n)  │                       Whole London · + / −    │                     │
│ footer line          │                       scale · N · attribution │                     │
└──────────────────────┴───────────────────────────────────────────────┴─────────────────────┘
```

- **Sizes.** Header 56 px, left panel 320 px, line above the map 40 px. The drawer is 400 px, and 480 px from a 1440 px viewport (t:208).
- **No other rows.** There is no `Start here` row on 1.6.0 (t:1062), and no space is reserved for it.
- **The drawer is closed on the first visit** (t:232, t:1994). It slides in over the map, including over the right end of the line above the map. While it is open the map gets a right padding equal to the drawer width, so the selected landmark stays in view (t:232).
- **Light theme only:** `<meta name="color-scheme" content="only light">` and `:root{color-scheme:light}` (t:1399).
- **The page head:**
  - `<html lang="en-GB">`;
  - `<meta charset="utf-8">`;
  - `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">` (the narrow layouts depend on it; same as `ai-connect/index.html:5`);
  - `<meta name="referrer" content="no-referrer">`, so links inside AI answers never send the map URL to third-party sites (same as `ai-connect/index.html:6`);
  - `<link rel="icon" href="data:,">`, so the browser never requests `/favicon.ico` at the site root, outside `/ai-connect/` (same as `ai-connect/index.html:10-11`; CSP allows `img-src data:`). A real icon later goes under `/ai-connect/london/`;
  - `<title>London Through AI Eyes</title>`;
  - `meta description` and `og:description` = `What does AI recommend near London stations and landmarks? See who it names, how often and in which language.` (t:11, t:1718).

### 2.2 Region by region (what each holds at L-1)

**Header (56 px, radius 0, `--surface`)** (t:236, t:1772)

- **Left:**
  - `08 zeroeight`: a link to the zeroeight landing. Its href is one build setting, `LANDING_URL` (O-17).
  - `London Through AI Eyes`: a button that does the full reset. It pushes the base path with no parameters, so the result is whole London, default filters and the drawer closed (t:236, t:1885).
- **Right:**
  - When signed out, `Sign in`, a plain link to `/users/sign_in` (c:18-19).
  - When signed in, the contract's sign-out form, verbatim (c:21-25): `<form method="post" action="/users/sign_out">` with `<input type="hidden" name="_method" value="delete" autocomplete="off">` and `<button type="submit">Sign out</button>`. The button is styled as a text button.
    - As in AI check (`ai-connect/app.js:128-139`), an `authenticity_token` field is added only when the page has a real `csrf-token` meta. London's static `index.html` has none, so the form goes without it (`B-10`).
    - On submit, `auth/token.ts` clears `air_jwt` first (same attributes as `ai-connect/auth.js:23-25`), then the form submits natively. Whether London clears the cookie is the one part the owner decides (O-6); the form itself is not optional.
- **Not at L-1:** the slots for the L-2/L-3 header controls exist in the CSS grid, but no dead controls are rendered.

**Left panel (320 px, `--surface`, scrolls by itself)**

1. **Title block** (t:1715-1719):
   - H1, 22/28, weight 500: `Which places does AI recommend in London?`
   - Directly under it, 13/18 `--ink-2`, always visible: `No ads, no paid placements. Nobody can pay to appear here or to rank higher.` (t:1717, t:1983).
   - **Left out at L-1, with reasons:**
     - the subtitle `We asked ChatGPT and Claude … near 120 London stations and landmarks…`, because its numbers and models come from `map/meta` (№3, №17);
     - the line `Made by zeroeight · How we count →`, because the methodology page is L-3 and the landing href is O-17. It comes back in L-3.
   - **While a landmark is open:** H1 and subtitle collapse into one line, `London Through AI Eyes · About` (t:1719). The no-ads line stays visible under it. The collapse lives in component memory, not in the URL (t:1719).
   - **`About`** is a text button that opens the About sheet. In the TZ that sheet holds the text «Made by zeroeight, London. We help independent businesses get found by AI. Nobody can pay to appear on this map; our clients are asked the same questions as everyone else.» (t:1389) and later a way into `How to read this map` (t:1911, L-2/L-3). At L-1 the sheet holds only that text (`about.madeBy`). Its form is ours until the owner says otherwise (O-31): an inline disclosure under the collapsed line (`aria-expanded`), closed by the same button or `Esc`. It does not re-expand the H1 block.
2. **`FILTERS`** group label, 11/16 weight 500, uppercase via CSS, +0.06em, `--ink-3` (t:1480). The copy is `Filters`.
   - On the right, the text button `Reset ({n})` (t:260).
     - `n` counts the filter parameters that L-1 **applies** and that differ from their defaults: `period`, `to`, `llm`, `q`, `hood`. Reset removes exactly these from the URL with `replaceState`; view and selection stay.
     - **Kept parameters are neither counted nor removed**, `lang` included, and so are the later filters `cat`, `atype`, `lines`, `borough`, `street`, `ptype`, `fill` and `web`. L-1 does not show them, so a Reset that removed them would remove something the user cannot see. Each joins the list when the build that shows it lands (§9.6).
     - The button is hidden when `n = 0`. Hiding rather than disabling is ours (one constant); t:260 shows only `Reset (3)`.
3. **Search** (t:261, t:1429):
   - Input 14/20, placeholder and `aria-label` `Search a station or business`.
   - It matches **landmarks** (`/points` titles) and **neighbourhoods** (`/districts` titles) on the client: case-insensitive, diacritics-insensitive (`NFD`, combining marks removed), substring.
   - Results are one list, landmarks first, then neighbourhoods. Each row shows `{title}` with its type in grey on the right: a landmark's type is `point_category.title` as given, a neighbourhood's is `Neighbourhood`.
   - **No group headings at L-1:** the TZ groups `LANDMARKS WE ASKED AT · NOT ASKED YET · …` cannot be filled truthfully without the asked status (№3). See O-19.
   - **Choosing a result:**
     - a landmark selects it (`anchor`, push) and moves the camera (§6.5);
     - a neighbourhood sets `hood` (replace) and frames its landmarks (§6.5).
   - **On focus** nothing extra is shown: the TZ's last-asked list and `or type a postcode` need №3 and №18.
   - **No results:** the TZ text needs city totals (t:1660) → `No landmarks found.` (PROPOSED, needs owner).
4. **Period** (t:262, t:1524):
   - A joined segmented control `1 day` · `7 days` · `30 days`, default `30 days`. The selected segment is filled `--ink`.
   - Next to it, a text button `Up to: {date}` (for example `Up to: 17 Nov 2026`) that opens the native date picker (`input type="date"`, `max` = today in Europe/London).
   - The default `to` is today in Europe/London (O-5). The calendar with dots on check days needs run dates (№17) and is not in L-1.
   - **Not shown at L-1:** the line `Asked on 24 days · …` under the segments (city-wide, №3) and `Show landmarks asked earlier` (№3).
5. **Neighbourhood** (t:264, t:1059):
   - Group label `Neighbourhood`, then chips (13/16, weight 500, tick plus `aria-pressed`) from `GET /districts`, sorted by title (en-GB collation; O-27).
   - Six are visible; the rest sit behind the text button `+{n} more` (t:264).
   - Single choice: one `hood` at a time. Pressing the selected chip clears it.
   - On 1.6.0 this is a filter by `district` with no outlines (t:1059): plaques in other districts are hidden and the map frames the district's landmarks (§6.5).
6. **`Outside the map ({n})`**, shown only when `n > 0` (t:1254). It is a disclosure (collapsed by default) listing the landmarks that cannot be placed on the map (§5.5.1). Rows look like search rows; a click opens that landmark's drawer (`anchor`, push) without moving the camera. Placement: O-18.
7. **Footer**, 12/16 `--ink-3`, at the bottom of the panel, two lines in this order:
   - `Not affiliated with or endorsed by OpenAI, Anthropic, Google or DeepSeek.` (t:758);
   - `Made by zeroeight, London. We help independent businesses get found by AI. Nobody can pay to appear on this map; our clients are asked the same questions as everyone else.` (t:1389, "в подвале и в листе About"). Plain text: it carries no link, so neither O-17 nor the methodology page holds it back.

**Line above the map (40 px, `--bg`, `--rule` line underneath, 13/18 `--ink-2`)** (t:1757-1761)

- **Left, at L-1:**
  - the period part of the TZ phrase: `last 30 days (19 Oct–17 Nov 2026)` / `last 7 days (11–17 Nov 2026)` / `last 1 day (17 Nov 2026)`;
  - `· Reset filters` (a text button) when any filter differs from its default.
- The rest of the TZ phrase (`All questions · English · ChatGPT and Claude · web search on · … · 3,000 answers ▾`) needs №2, №3 and №9 and is not shown.
- **While the selected landmark's chain loads:** `Loading answers…`, and after 8 s `Still loading…` (t:280). While `/points` loads, nothing for 8 s, then `Still loading…` (O-28).
- **Right:** empty at L-1. The TZ counter needs №3.

**Map (the rest of the width)**

- Basemap and plaques (§6).
- Hover tooltip after 120 ms (t:1571).
- `aria-describedby` points at a visually hidden paragraph: `Pick a landmark on the map or search for a place to see who AI names there.` (t:1658).
- The error banner sits at the top of the map region (§3).

**Map controls**

- Bottom right: the text button `Whole London`, then two 32×32 icon buttons `+` and `−` (t:254, t:1523). Their `aria-label`s are needs owner; the interim values are MapLibre's own defaults, `Zoom in` and `Zoom out` (O-29). The buttons call `zoomIn`/`zoomOut` with event data that marks the move as the user's, so it writes `view` like a gesture (§6.5).
- Under them, MapLibre's scale bar (metric), a static `N`, and the attribution (§6.6).

**Drawer, landmark level (400/480 px, `--surface`, radius 8 on the left corners, shadow at most `0 1px 2px rgba(0,0,0,.08)`)** (t:453-464, t:1774-1780)

- **Header plus summary: no taller than 140 px above the tabs** (t:455).
  - The title, 20/26 weight 500: `title` exactly as the API sends it. Some titles are in Russian (c:532); they are shown as given, because names are the backend's to fix (№8, t:1236) and the front only shows the data it gets (t:2011: «данные — только из админки, фронт визуализирует»). A null title shows `Untitled landmark` (PROPOSED, needs owner, §5.2); the type is never put in its place.
  - On the right, the `×` icon button. Its `aria-label` is needs owner, interim `Close` (O-29).
  - **Meta line**, 12/16 `--ink-3`: `{type} · {neighbourhood} · {n answers} · last asked {date}`, shaped like `Theatre · Covent Garden · 36 answers · last asked 17 Nov 2026` (t:455).
    - `{type}` is `point_category.title` as given, for example `famous`, and `{neighbourhood}` is `district.title` as given, for example `city`. No capitalisation is added (O-21).
    - `{n answers}` = Y in §5.5.4.
    - `last asked {date}` = the newest Europe/London date over **all** loaded answers of this landmark.
    - The parts that are not known yet are left out while loading.
  - **`Asked on …` line**, 12/16 `--ink-3` (t:1357, t:1843): see §5.5.6.
- **Failed answers** (t:285, t:1507): when a model has failed answers in the current filters (§5.5.3), one line per model on `--notice-bg`, text `--ink`, verbatim shape `{model}: {k} of {n} answers failed and are excluded` (for example `Claude: 6 of 24 answers failed and are excluded`). The lines sit between the tab row and the tab panel, so they keep the 140 px header budget (t:455) and stay visible on every tab. `{model}` is the model label (§5.2, O-3).
- **Tabs**, 13/16 (t:459): `Places {n}` · `Questions {n}` · `Answers {n}`.
  - They follow the WAI-ARIA tabs pattern; if they do not fit, they scroll sideways.
  - The full name is the heading inside each tab: `Places AI named` (t:1410), `Questions`, `Answers`.
  - The URL `tab` decides which one is open (default `places`, O-8).
  - **Places tab:**
    - **Scope switch (O-8, answer before this tab is coded).** The owner's build plan lists fractions and the small-sample ladder under L-2; the TZ puts the front-computed "назван в X из N" into MVP-0 admin mode (t:1203). The fraction columns, their share bars and the small-sample style are therefore built behind one constant, `PLACES_FRACTIONS` in `src/config.ts`, whose default is `false` (the owner's split). Everything else in this tab is L-1 either way.
    - **Definition caption** (t:1384, t:1348), 12/16 `--ink-3`, right above the table: the denominator stated in full, in the shape of the TZ example «48 answers – ChatGPT and Claude, 6 questions in English, asked on 20 Oct, 3, 10 and 17 Nov 2026», built from what 1.6.0 has (§5.5.4): `{N answers} – {models}, {k questions}, asked on {dates}`.
      - `{N answers}` is N_places, the analysed answers of the slice (§5.5.4); normally it equals N.
      - `{models}` = the labels of the models present in those answers, joined `A, B and C` (no Oxford comma, t:873).
      - `{k questions}` = the number of distinct questions among those answers.
      - `{dates}` follows the `Asked on …` rule of §5.5.6 in lower case (18.5 rule 5 wins over the month-dropping shape of the t:1384 example).
      - The language part (`in English`) is left out until O-4.
      - The column headers carry `aria-describedby` → the caption. The (i) repeat is listed in §1.2.
    - **The table** (t:461): `#` · `Place`, plus, when `PLACES_FRACTIONS` is on, `Named (of {N})` · `In AI's first 3 (of {N})`. The denominator goes in the header and only the numerator in each cell (t:1619).
      - The `Distance` column needs №1 and is left out.
      - Numbers are right-aligned and use tabular figures. The header row is sticky. Rows are 32 px tall.
      - `#` is the row number in the current sort, not a rating (t:405).
    - A 40×4 px share bar (`--rule` background, `--ink` fill at k/N) sits in the `Named` column, with no percentages (t:1533). Fractions switch only.
    - **Sort:** click a column header to sort. The header gets `aria-sort` and the sort goes to the URL `sort` (§4.2). Default order: Named descending, then In AI's first 3 descending, then place title ascending as the final tie-break, because Distance is unavailable (t:1616). With the fractions switch off the same default order is used and only the `Place` header sorts.
    - **Totals row:** `{n places} · {N answers}` with N = N_places, for example `31 places · 48 answers` (t:1617).
    - **Row click expands the row** (t:461). It lists one item per answer in the slice that named the place, newest first. Each item is an `AIQuote` (§7.4) with the service line (§5.5.2), the mention's `context` as plain text (only the service line when `context` is null), and the text button `Read full answer` (t:476), which opens that answer at the answer level with `m` set to this mention.
    - **Small sample:** when N < 12, the numerators are drawn `--ink-3` with a dotted underline (t:1372, O-20). Fractions switch only.
    - **Loading:** static skeleton rows, with no shimmer (t:1373, t:1513).
    - **Answers with no analysis yet** (`/analytics_data/{id}.json` answers 404 for a counted answer, §5.7.1): they are left out of this tab's N, its counts and its caption, and a line on `--notice-bg` above the caption says so: `{k} of {n} answers aren't analysed yet and are left out here.` (PROPOSED, O-32, `B-15`). They stay in the Answers tab, without highlights. The table never waits on them.
  - **Questions tab** (t:463):
    - One row per geo question of this landmark: the text exactly as asked and its answer count (facet count, §5.5.4). The TZ also wants its language; it is left out until O-4, because on 1.6.0 tags mix a language-like title (`Ru`, c:487) with others (`long`, `short`, c:706, c:713), and which tags are languages is still to be agreed with the backend (t:1206; §5.5.2).
    - Order: by question `id`.
    - Each row is a toggle button (`aria-pressed`). Clicking adds or removes the question id in `q` and switches to the Answers tab (t:1883).
    - **In the empty states** (`Asked, but not in the period` and `Empty filter intersection`, §3) the tab keeps its list: the empty state's sentence and buttons sit above the rows, and each row keeps its facet count (0 when nothing is in the period). So `Questions {n}` always lists n questions.
    - `Suggest a question` at the bottom is L-3 (№16).
  - **Answers tab** (t:464):
    - At the top, 13/18 `--ink`, no icon: `AI answers can be wrong or out of date. Check opening hours, halal or vegan status and allergens with the venue before you go.` (t:1388).
    - **Filters** (t:464, t:1450 list model, language, question, check):
      - model: chips with a tick and `aria-pressed`, one per model that has answers in the slice when `llm` is ignored. It writes `llm` (§4.2);
      - question: chips with a tick and `aria-pressed`, one per geo question that has answers in the slice when `q` is ignored, labelled with the question text as asked (the chips wrap; long texts are never cut). It writes `q`, the same parameter as the Questions tab toggles (t:303);
      - language: appears once O-4 is resolved;
      - check: no separate control, `1 day` plus `Up to` selects one check (§1.3 deviation; t:1914).
    - The counter `Showing {x} of {y}` (t:464; §5.5.4).
    - **The feed**, newest first (`created_at` descending, then `id` descending), one item per answer:
      - the question text;
      - the service line (§5.5.2);
      - the full answer as an `AIQuote`, with safe Markdown (§5.7.3) and named places highlighted (§5.5.7);
      - the text button `Read full answer`, which opens the answer level.
    - The feed is virtualised (TanStack Virtual, t:917), without any `style` attribute (recipe in §9.3).
- **At the bottom of the landmark level, after the tab panel: `What this map can't tell you`** (t:1383, P1). A disclosure, closed by default, with the five lines of t:1621-1625 verbatim as a list:
  - `How many people ask these questions. We wrote the questions; we don't see real searches.`
  - `What you'd see in the ChatGPT or Claude app. We ask through the API, without your history or location.`
  - `Whether a place is good, open or as described. We record what AI said, not what is true.`
  - `A ranking. A number is a place's position in one answer, not a score.`
  - `Anything about areas we didn't ask near. Blank means not asked, not nothing there.`
  The TZ makes it a link (to the methodology page, L-3); until that page exists the text is shown in place. The disclosure form is ours (one component, `ui/Disclosure`).

**Drawer, answer level** (t:499-505, t:1883)

- **Header:**
  - the crumb `← {landmark title}` (t:1894), which goes up to the landmark level;
  - `×`.
  - `Back to map` placement is O-20b.
- **Content, in the TZ order:**
  1. The question text (13/18 weight 600 block heading), then the answer in full as an `AIQuote`, with highlights. The mention named by `m` gets the active highlight and is scrolled into view (t:1395).
  2. The service line (§5.5.2).
  3. **`Exact request`**, open by default (t:502, t:1883; 18.6 wins over t:1386). It holds three lines:
     - `Text sent to the model`, followed by `request_text` (c:416) as plain text;
     - `Asked: {date}` (Europe/London date of `created_at`);
     - `Answer ID {id}`.
     The system prompt and its version, `Model requested / served`, `Web search: on` and `Location sent: London, GB` have no data on 1.6.0 and are left out, not shown empty (`B-4`, №9).
  4. **`Places AI named`:** the mentions in ordinal order (§5.3). Each row shows the number in the list (`position`, or `–` when null) and `recognized.title`; under it, `context` as plain text. A row click highlights that place in the answer (and scrolls to it) and sets `m` (replace).
- `findings[]` from `analytics_data/:id` are **never** rendered (admin only, t:484, t:747). The raw type does not even carry them (§5.2).

### 2.3 Narrower widths (minimum for L-1; the phone layout is L-3)

- **1024–1279 px** (t:232):
  - the left panel collapses to a 56 px strip with one `search` icon button (the icon set allows search, chevron and close, t:1516; `aria-label` = `Search a station or business`);
  - the button opens the full panel as a 320 px overlay above the map; `×` or `Esc` closes it. When the overlay and the drawer are both open, `Esc` closes the overlay first; the next `Esc` goes up a drawer level (§4.4);
  - the drawer stays 400 px on the right.
- **Below 1024 px:** the same strip and overlay. The drawer is `min(400px, 100vw − 56px)` wide. The phone layout from 18.3 replaces this in L-3.
- **No horizontal page scroll at any width.** The line above the map truncates with an ellipsis, and the full text goes into its `title`.

### 2.4 Words used at L-1 (all live in `src/copy/en.ts`)

| Key | Text (verbatim) | Ref |
|---|---|---|
| `app.title` | `London Through AI Eyes` | t:236 |
| `app.brand` | `08 zeroeight` | t:236 |
| `app.metaDescription` | `What does AI recommend near London stations and landmarks? See who it names, how often and in which language.` | t:11 |
| `intro.h1` | `Which places does AI recommend in London?` | t:1715 |
| `intro.noAds` | `No ads, no paid placements. Nobody can pay to appear here or to rank higher.` | t:1717 |
| `intro.collapsedTitle` / `about` | `London Through AI Eyes` / `About`, joined by a `ui/Separator` | t:1719 |
| `footer.notAffiliated` | `Not affiliated with or endorsed by OpenAI, Anthropic, Google or DeepSeek.` | t:758 |
| `about.madeBy` (footer and About sheet) | `Made by zeroeight, London. We help independent businesses get found by AI. Nobody can pay to appear on this map; our clients are asked the same questions as everyone else.` | t:1389 |
| `auth.signIn` / `auth.signOut` | `Sign in` / `Sign out` | c:18-19, c:24 |
| `filters.label` | `Filters` (CSS uppercase) | t:260 |
| `filters.reset(n)` | `Reset ({n})` | t:260 |
| `filters.resetInline` | `Reset filters`; its dot is `copy.separator`, drawn by `ui/Separator` beside the button, so the button's label and accessible name are the action alone (`· Reset filters` on screen) | t:1761 |
| `search.placeholder` | `Search a station or business` | t:261 |
| `search.typeNeighbourhood` | `Neighbourhood` | t:1812 |
| `period.d1` / `d7` / `d30` | `1 day` / `7 days` / `30 days` | t:262 |
| `period.upTo(date)` | `Up to: {date}` | t:262 |
| `period.phrase` | `last {n} days ({range})`; for one day `last 1 day ({date})` | t:1759, t:282 |
| `hood.label` | `Neighbourhood` | t:1812 |
| `hood.more(n)` | `+{n} more` | t:264 |
| `outside.title(n)` | `Outside the map ({n})` | t:1254 |
| `state.loadingAnswers` | `Loading answers…` | t:280 |
| `state.stillLoading` | `Still loading…` | t:280 |
| `state.couldntLoad` / `state.retry` | `Couldn't load` · `Retry` | t:286 |
| `map.description` | `Pick a landmark on the map or search for a place to see who AI names there.` | t:1658 |
| `map.noWebgl` | `Interactive map isn't available on this device` | t:1573 |
| `map.wholeLondon` | `Whole London` | t:254 |
| `map.groupSuffix` | ` landmarks`: the words after a group's count, which MapLibre formats inside the layer, giving `{n} landmarks` (a group holds at least two, so only the plural) | t:381 |
| `map.attribution` | two sentences, shown one per line: `Contains OS data © Crown copyright and database right 2026.` / `Contains National Statistics data © Crown copyright and database right 2026.` | t:340, t:804 |
| `drawer.meta` | `{type} · {neighbourhood} · {n answers} · last asked {date}` | t:455 |
| `drawer.askedOnOne(date)` | `Asked on {date}` | t:1599 |
| `drawer.askedOnFew(list)` | `Asked on 20 Oct, 3 Nov and 17 Nov 2026` (shape) | t:1843 |
| `drawer.askedOnMany(n, date)` | `Asked on {n} days in this period, last on {date}` | t:1806 |
| `tabs.places` / `questions` / `answers` | `Places` / `Questions` / `Answers` (plus count) | t:459 |
| `places.heading` | `Places AI named` | t:1410 |
| `places.colNumber` / `colPlace` | `#` / `Place` | t:461 |
| `places.colNamed(N)` | `Named (of {N})` | t:461 |
| `places.colTop3(N)` | `In AI's first 3 (of {N})` | t:461 |
| `places.total` | `{n places} · {n answers}` | t:1617 |
| `places.definition(answers, models, questions, dates)` | `{n answers} – {models}, {n questions}, asked on {dates}` (the denominator part of the t:1384 example, language part left out until O-4). `dates` arrives as a ready string from `places.dates` | t:1384 |
| `places.dates` | the caption's dates in the two forms of `Asked on …` (§5.5.6): `listed(dates)` → `9 Nov 2026` / `3 Nov and 17 Nov 2026` / `20 Oct, 3 Nov and 17 Nov 2026`; `counted(n, date)` → `{n} days in this period, last on {date}` | t:1843, t:1806 |
| `drawer.failed(model, k, n)` | `{model}: {k} of {n} answers failed and are excluded` | t:285 |
| `cantTell.title` | `What this map can't tell you` | t:1383 |
| `cantTell.lines` | the five lines of t:1621-1625, verbatim (§2.2) | t:1621-1625 |
| `answers.warning` | `AI answers can be wrong or out of date. Check opening hours, halal or vegan status and allergens with the venue before you go.` | t:1388 |
| `answers.showing(x, y)` | `Showing {x} of {y}` | t:464 |
| `answer.readFull` | `Read full answer` | t:476 |
| `answer.exactRequest` | `Exact request` | t:502 |
| `answer.textSent` | `Text sent to the model` | t:502 |
| `answer.asked(date)` | `Asked: {date}` | t:502 |
| `answer.id(id)` | `Answer ID {id}` | t:502 |
| `answer.crumb(title)` | `← {title}` | t:1894 |
| `answer.backToMap` | `Back to map` | t:1895 |
| `empty.notAsked(title)` | `We haven't asked AI about {landmark} yet.` | t:467 |
| `empty.noAnswersInPeriod(n, date)` | `No answers in the last {n} days. Last asked {date}`; for one day `No answers in the last 1 day. Last asked {date}` | t:281 |
| `empty.show30` | `Show 30 days` | t:281 |
| `empty.intersection(parts, n)` | `No answers for {part} · {part} · last {n} days.` | t:282 |
| `empty.remove(part)` | `Remove {part}` | t:282 |
| `quote.hidden` | `Quote not shown. {model} named this place in an answer on {date}. We only republish answer text that meets our editorial policy. How we handle quotes →` (reserved for №12; not reachable on 1.6.0) | t:512 |
| `plural.answer` / `place` / `question` / `day` | `1 answer` / `{n} answers` · `1 place` / `{n} places` · `1 question` / `{n} questions` · `1 day` / `{n} days` | t:1400, t:1384, t:281-282 |

**Needs owner: proposed wording, marked `PROPOSED` in `en.ts` (never bracket keys on screen):**

- `search.noResults`: `No landmarks found.`;
- `models.unknown`: `Unknown model` (§5.2, O-3);
- `landmark.untitled`: `Untitled landmark`, for a point whose `title` is null (§5.2);
- `places.notAnalysed(k, n)`: `{k} of {n} answers aren't analysed yet and are left out here.` (§2.2, O-32);
- `answer.notFound`: `This answer isn't available.` (§3);
- `empty.questionCut`: the question part in an empty-intersection message, the question's own text cut to 40 characters, then `…`; several questions are `{n} questions` (`plural.question`) (§3);
- the signed-out texts (§3, O-6): AI check's approved strings;
- the a11y names `a11y.zoomIn` `Zoom in`, `a11y.zoomOut` `Zoom out`, `a11y.close` `Close` and `a11y.map` `Map` (the map canvas's name; MapLibre's own default) (O-29);
- ours, for screen readers only: `period.groupLabel` `Period` (the segmented control's name) and `period.upToInput` `Up to` (the date picker's name).

---

## 3. States

| State | When | What shows | Words | Ref |
|---|---|---|---|---|
| First visit, nothing selected | No `anchor` in the URL | Drawer closed; whole London; plaques | `map.description` as the screen-reader map description | t:232, t:1658 |
| Basemap loading | Startup | Background `--bg` at once; layers appear as their files arrive; no spinner | none | t:280 |
| Points loading | Signed in, `/points` pending | No text for 8 s, then `Still loading…` in the line above the map | `Still loading…` | t:280, O-28 |
| Chain loading | Landmark selected, any `/questions`, `/responses` or `/analytics_data` pending | Drawer header shows what `/points` gives (title, type, district); static skeleton rows in the Places table; the Questions and Answers lists fill as their data arrives | `Loading answers…`, after 8 s `Still loading…` | t:280, t:1373 |
| API error | Network failure (status 0), 5xx or other non-auth error, after one retry (§5.6) | Banner at the top of the map region; the map and drawer keep the last data. `Retry` refetches the failed queries only | `Couldn't load · Retry` (`Retry` is a secondary button) | t:286, t:1521 |
| Signed out | No `air_jwt` cookie (no request is sent) | Basemap visible, no plaques. A card over the map (`--surface`, radius 8) with a heading, a text and the link `Sign in` → `/users/sign_in`. The header also shows `Sign in` | Needs owner. Interim (AI check's approved strings, `ai-connect/texts.js:27-31`): `You are not signed in` / `Your access link is missing or has expired. Please sign in to get a new one.` / `Sign in` | c:18-19, O-6 |
| Session expired | Any 401, 403, 3xx or `opaqueredirect` from the API | Same card. London does **not** clear the cookie on a 401 (O-6); only `Sign out` clears it. In-memory data is discarded | Interim: `Your session has expired` / `Please sign in again to continue.` / `Sign in` | c:18-19, `api.js:47-64` |
| Return after sign-in | — | Not possible on 1.6.0: the token lands on AI check's `/ai-connect/authorized`, which opens AI check (`B-9`) | — | t:287 |
| Landmark not asked yet | Chain loaded; the landmark has 0 geo questions, or 0 counted answers in all time | Drawer shows only the header and this sentence; no tabs. `Nearest landmark we asked at` (needs №3) and `Ask us to check here` (needs №16) are left out | `We haven't asked AI about {landmark} yet.` | t:467 |
| Asked, but not in the period | Counted answers exist, none in the period window | `Places 0` and `Answers 0`, and their bodies show only the sentence, plus a `Show 30 days` button when period ≠ `30d`. `Questions {n}` keeps the number of geo questions and its body keeps the list, each row with 0 answers, under the sentence and its button (§2.2) | `No answers in the last {n} days. Last asked {date}` · `Show 30 days` | t:281, t:1661 |
| Empty filter intersection | Answers in the period, but `llm` and/or `q` remove all of them | In the Places and Answers bodies: the sentence, then buttons ordered by how many answers removing that filter brings back. The Questions tab shows the same sentence and buttons above its list, each row with its facet count (§5.5.4). `{part}` for a model = its label (§5.2); for questions = needs owner | `No answers for {part} · … · last {n} days.` · `Remove {part}` · `Show 30 days` | t:282, t:1897 |
| Answer not found | `answer` id not among the counted answers of the landmark | Landmark level opens; `answer` and `m` are dropped (replace) | `This answer isn't available.` (PROPOSED) | — |
| `answer` without `anchor` | Link has `answer` (and maybe `m`) but no `anchor`, like the TZ's own citation link `answer=10423&m=2` (t:1395) | No drawer opens, but `answer` and `m` stay in the URL untouched, so the link is not destroyed before the backend makes it resolvable (`B-6`). Selecting a landmark replaces them as usual (§4.2) | none | t:1395, O-20b |
| Points outside the map | Coordinates missing, unparseable or outside the pan bounds (§5.5.1) | Not on the map; listed under `Outside the map ({n})` in the left panel; their drawer works | `Outside the map` | t:1254 |
| Business point | `air_place_id` not null | Drawn like every other landmark. The embedded `place` is never read or shown | none | t:1187, t:748 |
| Unknown model | `air_llm_id` not in `/llms` (c:442) | The answer is shown and counted; its model label is `Unknown model` | `Unknown model` (PROPOSED) | t:1251, O-3 |
| Not counted rows | `category` ≠ `"question"` | Left out of every count and list (§5.5.3); they are AI check conversations, not answers | none | O-9 |
| Failed answers | A `"question"` row whose `response_text` is null or blank (§5.5.3) | Left out of every count and list; one line per model with failed answers in the current filters, between the tab row and the tab panel, on `--notice-bg` | `{model}: {k} of {n} answers failed and are excluded` | t:285, t:1507, O-25 |
| No analysis yet | `/analytics_data/{id}.json` answers 404 for a counted answer | The answer stays in the Answers tab without highlights and opens at the answer level with an empty `Places AI named` list. The Places tab leaves it out of N and says so above its caption (§2.2). No banner, no retry, never an endless skeleton | `{k} of {n} answers aren't analysed yet and are left out here.` (PROPOSED) | O-32, `B-15` |
| No WebGL | MapLibre cannot create a context | Map region shows the message on `--bg`; the left panel, search and drawer keep working | `Interactive map isn't available on this device` | t:1573 |
| WebGL context lost | Browser drops the context | MapLibre restores it itself, with no reload. Verify on the first run | none | t:1583 |
| Data updates | Drawer data arrives; error; loading text changes | Announced once through one `aria-live="polite"` region, using the same visible strings | as shown | t:900 |

---

## 4. URL schema

### 4.1 Path

- The app lives at the base path, `/ai-connect/london/`, served by `index.html`. The base path is one Vite setting, `base: '/ai-connect/london/'` (t:941).
- The TZ example uses `/ai-connect/london/map?…` (t:291). Whether the map sits at the root or at `/map` is O-12. L-1 serves the root only.

### 4.2 Parameters

Every TZ parameter (t:295-320) is parsed. L-1 acts on the ones marked **wired**; it keeps the others in the URL exactly as found (`kept`), so links from later builds survive.

| Param | L-1 | Values at L-1 | Default (not written) | History | Notes |
|---|---|---|---|---|---|
| `view` | wired | `lng,lat,zoom`; lng and lat with 5 decimals, zoom with 2 (`-0.13012,51.51034,15.00`) | whole London (`fitBounds` over the 33 boroughs) | replace, written 300 ms after `moveend` | t:320, t:1568. Not written until the user (or a selection) moves the camera; `Whole London` removes it |
| `anchor` | wired | point `id` (integer) | none | **push** | The TZ wants a slug (t:312); ids until slugs exist (O-2). Changing `anchor` clears `answer`, `m` and `q` |
| `tab` | wired | `places`, `questions`, `answers` | `places` (O-8) | replace | `notnamed` and `sources` are kept but the default tab is shown (tabs hidden, O-10) |
| `answer` | wired | response `id` | none | **push** | t:313. Acts only with `anchor`; without it, kept untouched (§3, t:1395) |
| `m` | wired | mention ordinal, 1-based (§5.3) | none | replace | t:313 says "номер упоминания"; ordinal, not mention id (O-23) |
| `q` | wired | comma list of question `id`s of the selected landmark | all | replace | t:303 |
| `llm` | wired | comma list of `air_llm` `id`s | all models | replace | The TZ wants codes like `chatgpt` (t:299); ids until codes exist (O-2). All chips selected = not written |
| `period` | wired | `1d`, `7d`, `30d` | `30d` | replace | t:300 |
| `to` | wired | `YYYY-MM-DD` (a Europe/London date) | today in Europe/London (O-5) | replace | t:300. `Copy link` will always write it (L-3, t:293) |
| `sort` | wired | `named.desc`, `named.asc`, `top3.desc`, `top3.asc`, `place.asc`, `place.desc` | `named.desc` | replace | t:314 gives only `named.desc`. The keys `named`, `top3`, `place` and the `.asc` direction are ours, one table in `urlSchema.ts` (code names stay internal, t:1405). `named.*` and `top3.*` act only with the fractions switch on (§2.2) |
| `hood` | wired, filter only | district `id` | none | replace at L-1 | Becomes push once the neighbourhood drawer exists (t:274). The TZ wants a slug (O-2) |
| `lang` | kept | comma list | `map/meta.default_languages` (№17) | replace | Applied once O-4 decides which tags are languages |
| `mode`, `fill`, `cat`, `atype`, `lines`, `borough`, `street`, `layers`, `hex`, `plaque`, `ring`, `top`, `ptype`, `color`, `dist`, `place`, `split`, `cols`, `cmp`, `web`, `rev`, `intro`, `legend` | kept | as found | — | — | L-2/L-3. `runs=` is never introduced (t:293) |
| anything not in the TZ table, for example `src=` (decision 31, t:29, t:943) or `utm_*` | kept | as found | — | — | Written back unchanged, after all TZ parameters, in the order they arrived. Never validated, never counted by Reset |

### 4.3 Writing rules

- **One module owns the URL:** `src/state/urlSchema.ts` (definitions) and `src/state/urlState.ts` (read, write, subscribe). Components never touch `location` or `history` directly.
- **Each definition** has: name, `parse(raw) → value | undefined`, `serialise(value) → string`, `isDefault(value)`, and `history: 'push' | 'replace'`.
- **Defaults are not written** (t:293, t:1393).
- **Validation runs in two steps:**
  1. **Syntax, at startup.** A value that cannot parse (for example `period=5d`, `anchor=abc`, `to=2026-13-40`) is treated as absent and dropped by the startup normalisation.
  2. **Data, only after the owning query succeeds.** Whether an `anchor` or `hood` id exists, whether `q` ids are geo questions of the selected landmark, whether `answer` is a counted answer of it, whether `m` is within its mentions, and whether an `llm` id is known can be checked only against loaded data. Each check runs once its query has succeeded, never while it loads or after it failed, so a slow or failed request never wipes a valid link. A value found invalid is then dropped with `replaceState`.
  - An `llm` id is valid when it is in `/llms` **or** is the `air_llm_id` of a loaded answer: `llm=3` is valid on the contract sample although `/llms` lacks id 3 (c:442 vs c:314-328).
  - Until a data check has run, the value is applied as given (for example the drawer opens on `anchor` and waits for `/points`).
- **Kept parameters** are written back unchanged, after the known ones; parameters outside the TZ table follow them (§4.2, last row).
- **Order:** known parameters follow the TZ table order (t:295-320), so equal views give equal URLs. Unknown parameters come last, in arrival order.
- **Lists** are deduplicated, sorted ascending (numerically for ids) and joined with literal commas. Each value is encoded with `encodeURIComponent` and `%2C` is turned back into `,`, because `URLSearchParams.toString()` would write `%2C` and the TZ links read `llm=chatgpt,claude` (t:291).
- **On startup** the URL is normalised once with `replaceState`.
- **History mode:** one update can touch several parameters. If any of them is a push parameter whose value changes, the update is a `pushState`; otherwise a `replaceState` (t:1893).
- **React reads the URL** through `useSyncExternalStore` over the module's subscribe function, which reacts to its own writes and to `popstate`.

### 4.4 History and navigation (t:274, t:1893-1895)

- **Push:** selecting a landmark, opening an answer, closing the drawer, going up a level, the full reset from the title.
- **Replace:** tabs, sorting, filters, `m`, pan and zoom.
- **`Esc`** (when focus is not in a text input) and the drawer's `←` go one level up with a push: answer → landmark → closed. L-1 has no place level. `×` closes everything: it removes `anchor`, `answer`, `m`, `q` and `tab`.
- **`Esc` precedence**, one key press closes one thing, top-most first: the narrow-width panel overlay (§2.3), then the About disclosure, then a drawer level.
- **Browser Back** returns the previous selection (t:274, t:1569). On `popstate` the UI follows the URL, and the camera uses the same cascade as the start view (§6.5):
  1. the entry has `view` → move there;
  2. else `anchor` → the landmark at zoom 15;
  3. else `hood` → the district framing;
  4. else whole London.
  - Moves are `flyTo`/`fitBounds` with animation, or `jumpTo` with reduced motion. A direct-link entry such as `?anchor=2`, whose start framing wrote no `view`, therefore reopens on its landmark, not on all of London.
  - The move this causes may rewrite `view` with `replaceState`, which is harmless.
- **`Back to map`** appears when a landmark drawer was opened by a direct link rather than in the app (an in-memory flag). It closes the drawer. Exact placement: O-20b.

### 4.5 What a shared link restores at L-1

- the camera (`view`, or else the framing for `anchor` or `hood`, else whole London; §6.5);
- the selected landmark and its tab;
- the open answer and the highlighted mention;
- the filters `period`, `llm`, `q` and `hood`, and `to` when it is in the URL;
- the Places sort;
- the kept and unknown parameters, untouched.


**Known limit until `Copy link` (L-3).** The default `to` (today in Europe/London, O-5) is not written to the address bar (t:293, t:1393), so a link copied from the address bar on 17 Nov without `to` opens the window ending 18 Nov when opened on 18 Nov. The TZ fixes exactly this with `Copy link`, which always writes `to` (t:293); L-1 has no `Copy link`. An explicit `Up to` date other than today is always written and restored. t:1094 is met in full in L-3.

---

## 5. Live data flow

### 5.1 Transport and auth: `src/api/client.ts`, `src/auth/token.ts`

This copies AI check's proven client (`ai-connect/api.js:20-66`), as GET only.

- **Base:** `API_BASE = '/api/air/v1'`. `apiGet(path, { signal })` accepts only a path starting with `/` that contains no `://` and no `..`, and prefixes the base. No other module calls `fetch` (lint-enforced, §9.4).
- **Token:** `readToken()` reads the `air_jwt` cookie (`ai-connect/auth.js:11-17`). If there is no token, the client throws `ApiError{kind:'auth', status:401}` **without** sending a request.
- **Request:**
  - headers: `Authorization: Bearer <JWT>`, `Accept: application/json` (c:14-16; the contract's `/api/ai-connect/v1` is a typo, t:1250);
  - options: `credentials: 'omit'`, `cache: 'no-store'`, `redirect: 'manual'`, `signal`.
- **Outcomes:**

| Result | Error |
|---|---|
| Fetch throws (network failure or abort) | `ApiError{kind:'network', status:0}`. An abort is re-thrown as an abort, so TanStack Query treats it as cancellation |
| `res.type === 'opaqueredirect'` or status 300–399 | `kind:'auth'`. Devise sends a refused token to `/users/sign_in` |
| Status 401 or 403 | `kind:'auth'` |
| Any other non-2xx | `kind:'http'`, with `status` and the parsed JSON body or `null` |
| 2xx | The parsed JSON. A body that does not parse → `kind:'http'` |

- **On `kind:'auth'`** the client notifies `src/auth/session.ts`, which switches the app to session expired. The client never writes or clears the cookie; only `Sign out` does, through `auth/token.ts` (§2.2).
- **Formats:** paths are used exactly as the contract lists them (c:179-232). `analytics_data/:id` is requested as `/analytics_data/{id}.json` (c:844; AI check does the same).

### 5.2 Endpoints

The raw types live in `src/api/contract.ts`, with the exact contract field names. Fields L-1 must never use are left out of the raw types on purpose: a point's `place` (client data, t:748), `findings[]` (admin only, t:484) and the `own` and `air_offering_id` fields of a question.

#### `GET /points` (c:199; schema c:85-93; sample c:357-392)

```ts
interface RawPoint {
  id: number;
  title: string | null;               // c:86, nullable
  lat: string | number | null;        // decimal sent as a string (c:371, c:523; t:1184)
  lng: string | number | null;
  air_point_category_id: number;      // c:87
  air_district_id: number;            // c:88
  air_place_id: number | null;        // c:89, business point when not null
  point_category?: RawNamedRow;       // embedded in the sample (c:383-388)
  district?: RawNamedRow;             // embedded in the sample (c:365-370)
}
interface RawNamedRow { id: number; title: string | null; created_at: string; updated_at: string } // c:34-37, c:80-83
```

- **Fetched** at startup when signed in. It is one call with no parameters (none are documented).
- **Adapter output:** `Landmark` (§5.3).
  - `typeTitle` = `point_category.title`, or the matching `/point_categories` row by id when the object is not embedded.
  - `districtTitle` likewise, from `/districts`.
  - `position` = parsed numbers, or `null` (§5.5.1).
  - `isBusinessPoint` = `air_place_id !== null`.
  - `state` = `'unknown'` at L-1 (§6.4, O-1).
  - A `null` title is passed on as `null` and never replaced by anything from the data. The UI shows `Untitled landmark` (PROPOSED, needs owner) wherever a name is required as text (drawer heading, search and `Outside the map` rows, focus-list `aria-label`, tooltip) and no label on the map. The type stays only in the meta line.

#### `GET /point_categories` (c:197; c:341-355) and `GET /districts` (c:184; c:304-312)

- `RawNamedRow[]`, fetched once at startup.
- Districts feed the Neighbourhood chips and the search.
- Point categories are lookups only. Their titles (`place`, `famous`) are shown as given.
- There are no codes (t:163, `B-11`), so every plaque uses the dot pictogram (§6.4).

#### `GET /llms` (c:186; schema c:45-50; sample c:314-328)

```ts
interface RawLlm { id: number; active: boolean; model: string | null; provider: string | null }
```

- Fetched once.
- **Adapter → `Model`:** `label` = `model` exactly as sent (for example `gpt-4o`).
  - Product names such as "ChatGPT" are not in the contract (`display_name` is a TZ wish, t:165). Whether to adopt AI check's mapping `{ openai: 'ChatGPT', anthropic: 'Claude', google: 'Gemini' }` (`ai-connect/texts.js:806-807`) is O-3.
  - An `air_llm_id` missing from `/llms` (c:442 vs c:314-328) becomes a `Model` with `label: null`, which the UI shows as `Unknown model` (PROPOSED).
- **Visibility** follows "has answers", not `active` (decision 32, t:2013).

#### `GET /tags` (c:230; c:700-716): not called at L-1

- Each question already embeds its tags with their titles (c:482-490), so the catalog adds nothing while no tag is shown (§5.5.2). It comes back with O-4/`B-1` if the language rule needs the catalog.

#### `GET /questions` (c:210; schema c:104-111; sample c:475-538)

```ts
interface RawTag {
  id: number;
  comments: string | null;            // c:159, nullable
  created_at: string;
  title: string;                      // c:158, not null
  updated_at: string;
}                                     // sample c:483-489, c:702-708
interface RawQuestion {
  id: number;
  text: string;                       // c:105, not null
  active: boolean;
  tags: RawTag[];                     // c:482-490
  air_point_id?: number | null;       // column nullable (c:111); key missing on non-geo sample rows (c:477-504)
  point?: RawPoint | null;            // present = geo question (c:539); may be null, like air_point_id
  created_at?: string;                // missing on the geo sample row (c:505-537)
}
```

- **Fetched** on the first landmark click (t:1200), then cached for the session.
- **Geo questions of landmark P** = rows with `air_point_id === P.id` (t:1200). Missing, `null` and other ids all mean "not P". The test is never "has a `point` key", and the nested `point` is not used for anything else.
- **`active` is not a visibility rule.** Inactive geo questions with answers are shown (O-9).
- **Adapter → `Question`:** `{ id, text, landmarkId, active, tagTitles, languageCodes }`. `tagTitles` is kept as data for the later language rule and is not shown; `languageCodes` stays `[]` until O-4.

#### `GET /responses?air_question_id={id}` (c:219; parameters c:408-410; schema c:120-135; sample c:411-467)

```ts
interface RawResponse {
  id: number;
  base_air_response_id: number | null;
  created_at: string;                 // ISO UTC
  request_text: string | null;        // c:125
  response_text: string | null;       // Markdown (c:417, c:428, c:439)
  air_question_id: number | null;
  air_llm_id: number;                 // c:124, not null
  category: string | null;            // c:121; values c:468-473
}
```

- **Fetched** for each geo question of the selected landmark, after `/questions` (t:1201). Exactly one parameter, `air_question_id`, is sent (c:410).
- **Counted rows** (§5.5.3): `category === "question"` and `response_text` not blank.
- **Rows arrive unsorted** (c:413-457); the front sorts them.
- **Adapter → `Answer`** (§5.3). `londonDate` = the Europe/London date of `created_at` (t:1189, t:1609).
- **In the schema but not in the JSON**, so not used: `air_prompt_id`, `error_text`, `request_json`, `response_json` (`B-3`, `B-4`) and `extracted` (c:130). Without `extracted` the front cannot tell an answer whose mentions are not extracted yet from one that named nothing (`B-15`; §5.7.1 for the 404 case).
- **Payload size grows every night.** The list has no `from`/`to` (that is №4), so each call returns all rows of the question for all time, with full texts, follow-up conversations included. The AI check mock notes this from the real data (`mock/server.js:33`, `RESPONSES_BIG=1`). L-1 filters on the front; the cost is bytes as well as calls (`B-8`).

#### `GET /analytics_data/{responseId}.json` (c:180, c:843-846; sample c:847-944)

```ts
interface RawAnalytics {
  id: number;
  mentions: RawMention[];             // c:858-909
}
interface RawMention {
  id: number;
  position: number | null;            // c:60; place in the AI's list
  context: string | null;             // c:61; the quote
  recognized: { id: number; air_category_id: number | null; title: string }; // c:863-867
}
```

- **Fetched** for every counted answer in the current slice of the selected landmark, and only after a landmark click (t:1202, t:1216, t:1223).
- **Called only for counted rows** (`category: "question"` with text). The local mock answers 404 for follow-ups, and those rows are not counted anyway.
- **A 404 for a counted answer** means "no analysis yet" at L-1 (the contract does not say what an unextracted answer returns; `B-15`). The adapter returns `{ kind: 'notAnalysed' }` instead of mentions; it is a state, not an error (§3, §5.7.1).
- **Not used:**
  - the endpoint's `question` object, because `air_point_id` and `point.id` disagree in the sample (c:914 vs c:917, t:1252) and the chain already knows its landmark;
  - its `response_text`, because the `/responses` row is the source;
  - `findings[]`, never.
- **Adapter → `Mention[]`** (§5.3).

#### Not called at L-1

- `GET /analytics_data` (index). It needs `air_place_id`, `air_question_id` and `air_llm_id` (c:243-246) and is one business's chart.
- `GET /places`. These are the client businesses (c:394-406), not "places AI named".
- Every POST (c:263-282). These are paid model calls or writes.

### 5.3 Internal types: `src/api/model.ts` (only the adapter builds them)

```ts
type Id = number;
type LandmarkState = 'unknown' | 'askedInPeriod' | 'askedEarlier' | 'notAsked'; // t:1746-1753; L-1 uses 'unknown'

interface Landmark {
  id: Id; title: string | null; typeTitle: string | null;
  districtId: Id; districtTitle: string | null;
  position: { lng: number; lat: number } | null;   // null = cannot be placed
  isBusinessPoint: boolean; state: LandmarkState;
}
interface District { id: Id; title: string | null }
interface Model { id: Id; label: string | null; provider: string | null; active: boolean }
interface Question { id: Id; text: string; landmarkId: Id | null; active: boolean; tagTitles: string[]; languageCodes: string[] }
type AnswerText = { kind: 'shown'; markdown: string } | { kind: 'hidden' };  // 'hidden' reserved for №12
interface Answer {
  id: Id; questionId: Id; modelId: Id;
  createdAt: string; londonDate: string;           // 'YYYY-MM-DD'
  requestText: string | null; text: AnswerText;
}
interface Mention {
  id: Id; ordinal: number;                          // 1-based: sorted by position (nulls last), then id
  position: number | null; quote: string | null;
  place: { id: Id; title: string; categoryId: Id | null };
}
type AnswerMentions =
  | { kind: 'mentions'; mentions: Mention[] }      // may be empty: "named nothing" or not extracted (B-15)
  | { kind: 'notAnalysed' };                       // /analytics_data/{id}.json answered 404
```

`src/api/mapAdapter.ts` is the **only** file that knows contract field names (t:1016, t:1260). It exports pure functions: `toLandmark`, `toDistrict`, `toModel`, `toQuestion`, `isCountedResponse`, `toAnswer` and `toMentions`. When the backend adds `/map/*` aggregates (№3) or public paths (№6), this file and `src/api/endpoints.ts` change; nothing else does.

### 5.4 The chain for the selected landmark (t:1199-1216)

```text
GET /points (startup) ──click P──► GET /questions (once) ──filter air_point_id === P.id──► Q geo questions
   ──► GET /responses?air_question_id=… × Q (parallel, capped) ──► counted answers of P (all time)
   ──► slice (period · to · llm · q) ──debounce 200 ms──► GET /analytics_data/{id}.json × N (capped, newest first)
   ──► Places table, highlights, answer level
```

- **Only for the selected landmark.** Nothing per answer is requested before a click (t:1216, t:1223).
- **Concurrency:**
  - at most `MAX_PARALLEL_REQUESTS = 4` API calls at once, through one shared queue (`src/lib/concurrency.ts`);
  - the queue honours `AbortSignal`: an aborted task that is still waiting is dropped, not sent.
- **Debounce:** slice changes wait 200 ms before new mention requests (t:1300).
- **Cancellation:**
  - every query passes TanStack's `signal` to the client;
  - when the landmark changes or the drawer closes, in-flight and queued requests for the old landmark are cancelled (t:1300).
- **Cost:** 1 + Q + N calls per landmark, for example 6 questions × 2 models × 4 checks ≈ 54, and each `/responses` call carries the question's full history with full texts, which grows every night (§5.2). The TZ's "≤ 1 s on a fresh click" target (t:1320) is at risk on 1.6.0. That is a known limit until №3 and №4 (`B-8`).
- **Progress:**
  - the Questions and Answers tabs fill as `/responses` arrive (texts first, highlights when mentions arrive);
  - the Places table waits until every mention request of the slice has **settled** (mentions or "no analysis yet"), because partial counts would mislead. A 404 settles; a network or 5xx failure does not (§5.7.1).

### 5.5 Front computations (admin mode only, t:1203; pure functions with no React)

#### 5.5.1 Landmarks that can be placed: `src/lib/coordinates.ts`, `src/map/frame.ts`

- `parseCoord(v)` (`lib/coordinates.ts`): accepts a finite number, or a string that parses to one. Anything else → `null`. There is no guessing: no swapped lat/lng and no rounding.
- `toPosition(lat, lng)` (`lib/coordinates.ts`): `null` when either coordinate is null. Otherwise `{ lng, lat }`.
- `placeLandmarks(landmarks, frame)` (`map/frame.ts`, memoised, so the map and the left panel share one result) splits them:
  - **On the map** = `position` inside **the frame**: Greater London plus 5 km (t:1539), `manifest.maxBounds` in `public/geo/manifest.json` (§6.2). This is the fixed geographic frame, not the viewport-dependent camera limit of §6.1.
  - **Everything else** (null position, or outside the frame, for example the contract sample at 42.78, 24.55) goes to `Outside the map` (t:1254).

#### 5.5.2 Dates and language: `src/lib/dates.ts`, `src/lib/language.ts`

- **`londonDate(iso)`** formats with `Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' })` into `YYYY-MM-DD`. Example: `2026-10-24T23:30:00Z` → `2026-10-25`. The time of day is never shown (t:67, decision 21).
- **`todayLondon()`** = `londonDate(now)`.
- **Calendar arithmetic** works on `YYYY-MM-DD` values through `Date.UTC` (no timestamps, so DST cannot shift a day). Windows are compared as strings.
- **Period window** = [`to` − (N−1) days … `to`], inclusive, N ∈ {1, 7, 30} (t:1842). For example, 30 days up to 17 Nov = 19 Oct–17 Nov.
- **`formatDate`** gives `17 Nov 2026`. It uses a fixed month table `Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec`, because the TZ writes `12 Sep 2026` (t:765, t:1423) and the platform's en-GB would give "Sept".
- **`formatRange`**, with an en dash and no spaces (t:1530):
  - same month → `3–17 Nov 2026`;
  - same year → `19 Oct–17 Nov 2026`;
  - different years → `28 Dec 2026–3 Jan 2027`.
- **Language of a question: not shown at L-1.** The TZ's interim rule is "язык — тег: EN, FR, DE…" (t:166, t:1192), but the tag names are still to be agreed with the backend (t:1206), and the contract's tags mix `Ru` (c:487) with `long` and `short` (c:706, c:713). Printing every tag title as a language would show "long" as a language. So no language appears in the Questions tab, the service lines, the definition caption or the `lang` attribute, and the `lang` filter is not applied, until `B-1`/O-4 says which tags are languages. `lib/language.ts` holds that one rule.
- **Service line of an answer** (t:1531, shape «ChatGPT · gpt-… · web search on · 3 Nov 2026 · French»; t:464): the parts in the TZ order, each left out while 1.6.0 has no data for it.
  - At L-1: `{model} · {date}`, for example `gpt-4o · 3 Nov 2026`.
  - Left out: the product name in front (`ChatGPT`; O-3, AI check's mapping or `display_name`, t:165), `web search on` (no contract field; №9, decision 19), the language (O-4).
  - `{model}` is the `/llms` `model` string; whether it is the requested or the served model is unknown on 1.6.0 (decision 20, №9). `{date}` is the Europe/London date (`formatDate`).

#### 5.5.3 Counted answers (`isCountedResponse`)

A `/responses` row counts when both hold:

- `category === "question"`. The other categories are AI check conversations, and their `request_text` is a user's message (c:446-473). See O-9.
- `response_text` is a string with non-whitespace content. A null text on 1.6.0 cannot mean hidden text, because there is no quote hiding yet (№12), so it is treated as a failed answer and left out, in line with the TZ rule that failed answers are excluded (t:285). See O-25 and `B-3`.

**Failed answers are said, not hidden** (t:285, t:1507). `failedByModel(P)`: over the `"question"` rows of P's geo questions inside the period window and filtered by `llm` and `q` (the same filters as the slice), per model, `k` = rows with null or blank text and `n` = all those rows, failed ones included. For every model with `k > 0` the drawer shows `{model}: {k} of {n} answers failed and are excluded` (§2.2). If O-25 decides that a null text is not a failure, these rows stop being called failed and the line goes.

**Test and stability runs are counted at L-1.** The TZ keeps stability runs out of public numbers (t:74, t:1607) and shows test runs labelled (t:1604). On 1.6.0 neither can be told apart (no `run_kind`, no `layer`; №3), so every counted row counts. Known limit until №3.

#### 5.5.4 Slice and counts: `src/features/landmark/model/slice.ts`, `model/summary.ts`

- **`all(P)`:** the counted answers of all geo questions of P.
- **`inPeriod(P)`:** `all(P)` with `londonDate` inside the period window.
- **`slice(P)`:** `inPeriod(P)` filtered by `llm` (when set) and `q` (when set). `lang` joins once O-4 is decided.
- **Y** = |`inPeriod(P)`|. It feeds the meta line `{n answers}` and the `y` of `Showing x of y`.
- **N** = |`slice(P)`|. It feeds the `Answers` tab count and the `x` of `Showing`.
- **`analysed(P)`** = the answers of `slice(P)` whose mentions loaded (not "no analysis yet", §5.2). **N_places** = |`analysed(P)`|. It feeds the Places tab: the denominators `Named (of N)` and `In AI's first 3 (of N)`, the totals row and the definition caption. Normally N_places = N; when they differ, the Places tab says why (§2.2, O-32).
- **Per place** (place = `recognized.id`, no merging of different ids, t:200), over `analysed(P)`:
  - `named(place)` = the number of answers with at least one mention of that place. Each answer counts once.
  - `top3(place)` = the number of answers where the place's smallest non-null `position` is ≤ 3 (t:435, c:60). Null positions count for `named` but never for `top3`.
- **`Places` tab count** = distinct `recognized.id` in `analysed(P)`. The totals row is `{distinct places} · {N_places answers}`.
- **Definition caption** (`definitionParts(P)`, t:1384): `N_places`; the labels of the models present in `analysed(P)` (ordered by model id); the number of distinct `questionId`s in `analysed(P)`; the distinct `londonDate`s in `analysed(P)`, formatted by the §5.5.6 rule. Rendered as `places.definition` (§2.4).
- **Facets:**
  - the Questions tab count per question = answers in the slice when `q` is ignored;
  - the Answers model chips = the models present in the slice when `llm` is ignored (t:1835 counts facets "с учётом других фильтров").
  - the Answers question chips = the geo questions present in the slice when `q` is ignored.
- **The `Questions` tab count** = the number of geo questions of P, all of them. It stays so in the empty states of §5.5.5, where the tab keeps its list under the empty state's sentence and buttons, each row with its facet count (below; 0 for every row when `inPeriod(P)` is empty).
- **Not shown at L-1:** "AI named 31 different places here: …" (t:457), because it needs chain status (№1). The fraction definition is shown, without its language part (above).

#### 5.5.5 Empty-state choices

- **Not asked yet:** `all(P)` is empty, or P has no geo questions.
- **No answers in the period:** `all(P)` is not empty and `inPeriod(P)` is. "Last asked" = the newest `londonDate` in `all(P)`.
- **Empty intersection:** `inPeriod(P)` is not empty and `slice(P)` is. The buttons are ordered by how many answers each removal returns (t:1897):
  - `Remove {model}`, for each model in `llm`;
  - `Remove {questions part}` (words needed, §3);
  - `Show 30 days` when period ≠ `30d`.

#### 5.5.6 `Asked on …` (t:1843, rule 5)

The distinct `londonDate`s in `inPeriod(P)`, ascending:

| How many dates | Text |
|---|---|
| 0 | none |
| 1 | `Asked on 9 Nov 2026` (t:1599) |
| 2–3 | `Asked on 3 Nov and 17 Nov 2026` / `Asked on 20 Oct, 3 Nov and 17 Nov 2026`. The year appears only after the last date, unless the years differ; then every date carries its year |
| more than 3 | `Asked on {n} days in this period, last on {date}` |

#### 5.5.7 Highlighting named places in answer text: `src/lib/highlight.ts`

- For each mention, find `recognized.title` in the rendered text nodes: case-insensitive, exact substring, every occurrence. A small rehype plugin wraps each match in `<mark data-ordinal>`.
- **Rules that keep the marks sound:**
  - **One text node at a time.** A name split across Markdown nodes (for example half in `**bold**`) is not matched.
  - **Longest title first.** Titles are tried from the longest to the shortest, and a range already marked is never marked again, so a title that is a substring of another (`Hyatt` inside `Hyatt Regency Sochi`) never produces nested or overlapping marks.
  - **Case folding must not move offsets.** Text and title are folded with `toLowerCase()`; if folding changes the length of the text node or the title (some characters fold to two code units), that node is matched case-sensitively instead.
- No fuzzy matching and no transliteration. Names spelled differently in the answer are not found (c:417 `**Отель "Hyatt Regency Sochi"**` vs c:439 `Hyatt Regency Сочи`; c:439 vs c:886); they still appear in the `Places AI named` list (O-26).
- Matching runs on text nodes after Markdown parsing, never on the Markdown source, so syntax cannot break.

#### 5.5.8 Small-sample rules: `src/lib/sampleRules.ts`

- Constants: `SMALL_SAMPLE = 12` and `COMPARE_MIN = 24` (t:71-73, t:1840).
- At L-1 there are no dots and no comparisons. The only effect is the Places-table style when N < 12 (t:1372), and only with `PLACES_FRACTIONS` on (O-8, O-20).
- The words `Small sample`, `n=`, `anchor` and `within noise` never appear on screen (t:1348).

### 5.6 Caching: `src/api/queryClient.ts`, `src/api/queries/`

- **TanStack Query, memory only. No persister** (t:916).
- **Defaults:**
  - `staleTime` 5 minutes, `gcTime` 30 minutes;
  - `refetchOnWindowFocus: false`, `refetchOnReconnect: false`;
  - `retry`: never for `auth` or `http` 4xx; once for `network` or 5xx.
- **Query keys:**

| Key | Endpoint |
|---|---|
| `['points']` | `/points` |
| `['pointCategories']` | `/point_categories` |
| `['districts']` | `/districts` |
| `['llms']` | `/llms` |
| `['questions']` | `/questions` |
| `['responses', questionId]` | `/responses?air_question_id=` |
| `['analytics', responseId]` | `/analytics_data/:id.json` |
| `['geoFrame']` | `geo/manifest.json`, our own static file (`map/useGeoFrame.ts`), fetched once |

- **Per-id queries** for responses and analytics (`useQueries`): a revisit reuses them, and `Retry` refetches only the failed ones.
- **On sign-out or session expiry** the API data is discarded (`removeQueries` with `isSessionData`, `api/queries/keys.ts`). The basemap manifest stays, so the map is never rebuilt.

### 5.7 Error handling and safe output

1. **Failure scope:**
   - a failed reference list (`/llms`, `/districts`, `/point_categories`) does not block the map; labels fall back to the placeholder or the embedded objects, and the banner shows;
   - a failed `/points` leaves the basemap and shows the banner;
   - a failed chain step keeps the drawer's last data and shows the banner. A Places table with any failed mention request (network, 5xx, or a 4xx other than 404) shows no counts (skeleton rows stay) until `Retry` succeeds;
   - **a 404 from `/analytics_data/{id}.json` is not a failure**: that answer is "no analysis yet" (§3). It is not retried, raises no banner and never holds the Places table in skeleton rows. Retrying it is pointless until the backend extracts it; a later revisit refetches it after `staleTime`.
2. **Auth errors** never show the banner; they switch to session expired (§3).
3. **AI text is untrusted** (t:1392). It is rendered with `react-markdown` plus `remark-gfm`; no HTML string is ever injected (`dangerouslySetInnerHTML` is lint-banned).
   - **Allowed elements:** `p, strong, em, ul, ol, li, h1–h6, table, thead, tbody, tr, th, td, blockquote, code, pre, a, br, hr`.
   - **Headings are demoted:** `h1`→`h4`, `h2`→`h5`, `h3`+→`h6`, so the drawer's outline stays intact.
   - **Never rendered:** raw HTML (`skipHtml`), images (an image would be an outside request and break CSP).
   - **Links:** `http` and `https` only, with `rel="nofollow noopener ugc noreferrer"`: the TZ's three values (t:1392) plus `noreferrer`, ours, matching the page's `no-referrer` policy (§2.1), so the map URL with its filters never reaches the linked site. Other schemes are rendered as text.
   - **Plain text:** `request_text` and `context` are text, not Markdown.
   - **Direction and language:** answer blocks carry `dir="auto"` and use logical CSS properties (t:581). `lang="…"` is added once O-4 gives languages.
4. **Quotes are never edited:** no cutting and no "[…]" (t:2021). Long answers scroll; they are never clipped mid-text.

### 5.8 Sample inconsistencies the front must survive (t:1250-1254, plus readers)

| Oddity | How L-1 handles it |
|---|---|
| Auth header path written as `/api/ai-connect/v1` (c:15) | Use `/api/air/v1` |
| `air_llm_id: 3` in `/responses`, not in `/llms` (c:442) | `Unknown model` label (PROPOSED) |
| Analytics `question.air_point_id: 1` vs `point.id: 2` (c:914, c:917) | Not used; the chain knows its landmark |
| `/points` sample at 42.78, 24.55 (c:371) | `Outside the map` |
| lat/lng as strings, nullable (c:90-91) | `parseCoord` |
| `air_point_id`, `point` and timestamps are missing keys on some rows (c:477-537), and `air_point_id` is a nullable column (c:111; the mock sends `null` in the analytics question, `mock/server.js:530-535`) | Types are optional **and** nullable; the geo test is `air_point_id === P.id` only |
| Point title in Russian; point title differs from its place title (c:532, c:389 vs c:379) | Shown as given; `place` is never read |
| `request_text` in another language than the question (c:416 vs c:492) | `Text sent to the model` shows `request_text` exactly as sent |
| `position` null (c:60, c:839) | Named yes, top-3 no; `–` in lists |
| Unsorted rows (c:413-457) | Sorted on the front |
| `"summary"` category outside the list (c:693) | Not counted (only `"question"` counts) |
| A `"question"` row carrying `air_offering_id` 7 (c:419) | Ignored |

---

## 6. Map

### 6.1 Map options: `src/map/createMap.ts`

- **Library:** MapLibre GL JS 6.19.0. Version 6 has no separate CSP build: its worker is its own ES module file, loaded from our origin through `setWorkerUrl` (`maplibre-gl/dist/maplibre-gl-worker.mjs?url`), so no `blob:` worker is created. It needs WebGL 2.
  - `import maplibregl from 'maplibre-gl/dist/maplibre-gl-csp'`;
  - `maplibregl.setWorkerUrl(workerUrl)`, with the worker imported as `maplibre-gl/dist/maplibre-gl-csp-worker.js?url`, so Vite emits it as a hashed file under our base;
  - stylesheet `maplibre-gl/dist/maplibre-gl.css`.
  This needs no CSP change: no `blob:` and no inline code (t:1392).
- **Zoom:** `minZoom: 9`, `maxZoom: 18` (t:1539).
- **Scroll limits (t:1539), viewport-aware.** The frame (`manifest.maxBounds`, Greater London plus 5 km) is **not** passed to MapLibre as it is.
  - Why: MapLibre's `maxBounds` keeps the whole viewport inside the bounds on both axes, so it zooms in until the bounds cover the viewport on both axes. At z9 the frame is about 720×579 px and London about 615×474 px; any map area wider than about 1.5:1 then cuts London north and south. A 1600×984 map area (a 1920×1080 viewport) is forced to z10.15, where London is 1,052 px tall. That breaks `Whole London` and the start view (t:254, t:1550).
  - What we do (`map/cameraLimits.ts`, `cameraLimits(frame, containerSize)`): grow the frame symmetrically, in Mercator units, east–west when the map area is wider than the frame (about 1.24:1) and north–south when it is taller, until its aspect ratio equals the map container's; pass that to `maxBounds`, and recompute it with `map.setMaxBounds` whenever the container resizes (MapLibre's `resize` event, which its own `ResizeObserver` on the container fires). The frame's 5 km margins (about 52 px at z9) are larger than the 24 px framing padding, so London always fits whole at the limit zoom; on the long axis the user can pan only as far past the frame as the screen shape needs.
  - `renderWorldCopies: false`.
  - With the drawer open on a narrow map area (for example 960 px wide minus a 400 px drawer, 560 px left for a city 615 px wide at z9), London cannot fit at any allowed zoom; `Whole London` then shows it at the lowest zoom the limits allow, and the part under the drawer is covered. That follows from the TZ's zoom floor (`minZoom` 9), not from the limits. On a 1920 px screen with the 480 px drawer it fits.
- **Symbol fade:** `fadeDuration: FADE_MS` (150, t:353, t:1548). MapLibre's default is 300 ms. Line and fill layers that start at a zoom (for example `roads-b` at z12) appear without a fade; check on the first run whether that reads as a flash.
- **North-up:** `dragRotate: false`, `pitchWithRotate: false`, `touchPitch: false`, `map.touchZoomRotate.disableRotation()`, `map.keyboard.disableRotation()` (t:1539).
- **Controls:**
  - `attributionControl: false`; our own attribution (§6.6);
  - zoom buttons are our own components (§2.2);
  - MapLibre's built-in keyboard handler stays on (`+`/`−`, arrows pan; t:1548; arrows pan, `J`/`K` come in L-3, t:1918).
- **Style:**
  - `glyphs: \`${BASE}fonts/{fontstack}/{range}.pbf\`` (t:854; files from `scripts/glyphs`, already built for `Noto Sans Regular`, `Noto Sans Medium` and `Noto Sans SemiBold`);
  - `transition: { duration: FADE_MS, delay: 0 }` for paint changes (t:353).
- **Colours:** paint colours are read at start-up from the CSS tokens with `getComputedStyle(document.documentElement)`, so `tokens.css` stays the one source of colour (`src/map/style/tokens.ts`).
- **Lifecycle:**
  - the map is created once in a React effect and removed in its cleanup; React 19 StrictMode mounts twice in dev, and that must work;
  - state reaches the map only through imperative calls (`setData`, `setFeatureState`, `setPaintProperty`, `setFilter`, `setMaxBounds`, camera methods). The map is never recreated for a state change (t:1299, t:1559).

### 6.2 Basemap files: the interface with `scripts/geo/`

The basemap build (`npm run geo:build`, `scripts/geo/README.md`) produces these files once from OGL data. It is a separate workstream: L-1 app code reads the files and never changes the scripts. **`public/geo/manifest.json` is the interface**: it lists every layer with its file, geometry, properties, feature count and size. The app reads file names from one place, `src/map/style/basemapSources.ts`, and the frame from the manifest. The table below is the build of 18 Nov 2026 (manifest written 22:53).

All files are GeoJSON FeatureCollections in WGS84, coordinates rounded to 5 decimals, polygons wound anticlockwise (RFC 7946), clipped to the frame.

| File (served at `/ai-connect/london/geo/…`) | Geometry, features | Properties | Gzip | Source and licence | Used at L-1 |
|---|---|---|---:|---|---|
| `manifest.json` | — | `maxBounds` = **the frame**: the 33 boroughs' bounding box plus 5 km, `[w, s, e, n]` = `[-0.58284, 51.24187, 0.40657, 51.7368]`; `londonBounds` = the 33 boroughs, `[-0.51031, 51.28679, 0.33404, 51.69188]`; `sources`; `layers` | — | derived | the frame for "can be placed" (§5.5.1) and the camera limits (§6.1); `londonBounds` for `Whole London` and the start view (§6.5) |
| `boroughs.geojson` | Polygon, 33 | `code` (GSS, `E09000001`…`E09000033`), `name` | 62 KB | ONS Local Authority Districts (May 2026) BFE, OGL (t:333) | `boroughs-line` |
| `borough-labels.geojson` | Point, 33 | `code`, `name` | 1 KB | derived (inner points) | `borough-labels` |
| `water.geojson` | Polygon, 322 | `kind`: `tidal` (the Thames and its creeks, 2 features) or `inland` (320: lakes, reservoirs, canals and docks of at least 2 ha) | 202 KB | OS OpenMap Local (TidalWater, SurfaceWater_Area), OGL (t:334) | `water-fill` (both kinds); the double shoreline only on `tidal` |
| `parks.geojson` | Polygon / MultiPolygon, 845 | `area_ha` (whole hectares, ≥ 2) | 127 KB | OS Open Greenspace, `Public Park Or Garden` sites, OGL (t:335 names OpenMap Local, which has no parks layer) | `parks-fill`. The site polygons include their lakes (the Serpentine lies inside Hyde Park), hence parks are drawn under water (§6.3) |
| `park-labels.geojson` | Point, 179 | `name`, `area_ha` (named parks ≥ 20 ha, inside and outside London) | 4 KB | derived from OS Open Greenspace | `park-labels`, filtered to the three parks the TZ names (§6.3) |
| `roads-main.geojson` | LineString / MultiLineString, 2,369 | `kind`: `motorway` (11) or `a` (2,358); `ref` (`"A4"` or `""`); `name` (`"Strand"` or `""`); `tunnel` (boolean; 23 tunnels such as Blackwall Tunnel and Limehouse Link) | 136 KB | OS Open Roads, OGL (t:336) | `roads-main`, `road-labels-main` |
| `roads-b.geojson` | LineString / MultiLineString, 1,193 | `kind`: `b`; `ref`; `name`; `tunnel` | 52 KB | OS Open Roads, OGL (t:336) | `roads-b`, `road-labels-b`; **the source is added on the first zoom ≥ 12** (below) |
| `rail.geojson` | MultiLineString, 2 | `kind`: `surface` or `tunnel` (Underground and other railway tunnels) | 72 KB | OS OpenMap Local (RailwayTrack, RailwayTunnel), OGL. **No OSM, no TfL** (owner's OGL-only rule; O-15) | `rail` (both kinds, one style) |
| `london-outline.geojson` | Polygon, 1 | `name` (`"Greater London"`) | 14 KB | derived from the boroughs | **not loaded at L-1.** `manifest.londonBounds` already gives the framing; the outline stays in the build for a later edge or mask |

- **Loading:**
  - At start the app fetches `manifest.json` and adds the sources of every layer it uses except `roads-b`. MapLibre fetches a GeoJSON source as soon as it is added, whatever the layers' `minzoom`, so deferring is done by adding the source late.
  - On the first `zoom ≥ 12`, `roads-b` is added once with `map.addSource` and its two layers with `map.addLayer(layer, beforeId)` at their slots in §6.3.
- **Budget** (figures from the manifest's `gzipBytes`; deviation recorded in §1.3):
  - at z9: about **604 KB gzip** (2.57 MB raw) for boroughs, borough labels, water, parks, park labels, main roads and rail; the largest part is water (202 KB);
  - from z12: plus 52 KB for `roads-b`;
  - all files: 2.93 MB raw, inside the TZ's 5 MB cap for z9–13 (t:342), but above its 150–400 KB per view (t:1564), which needs tiles (PMTiles, full map).
  - The first-map time (≤ 2.5 s, t:1317) is measured on the first run, not assumed: Chrome DevTools, network preset "Fast 4G", CPU 4× slowdown (the "average Android" of t:1317), cache disabled, production build served gzip-compressed (§9.5, §9.7). If it misses, the cheapest levers belong to the basemap workstream (for example a coarser inland-water simplification or dropping water bodies under 5 ha).
- **Caching:** the files are not hashed, so they are served with ETag revalidation, not long-lived caching (§9.5).

### 6.3 Basemap layers, bottom to top (t:332-342, t:1543)

The TZ order is background → boroughs → Thames → parks → streets → rail (t:332-337). One change, on purpose: **parks are drawn under water**, because the park polygons contain their lakes and would hide the Serpentine and Regent's Park lake otherwise. The Thames never overlaps a park, so nothing changes for it. One addition, ours: **the soft edge** (row 12) on top of the basemap, so the map fades into the paper where the geo files stop.

| # | Layer id | Type, source, filter | Zoom | Paint (tokens) |
|---|---|---|---|---|
| 1 | `background` | background | all | `--bg` |
| 2 | `boroughs-line` | line, `boroughs` | 9–18 | 0.5 px `--base-line`, no fill (t:333) |
| 3 | `parks-fill` | fill, `parks`; z9–11 only `area_ha >= 10` | 9–18 | `--park` (t:335). "Крупные парки" at the city level (t:335, t:1543): the 10 ha threshold for z9–11 is ours, one constant (`PARK_MIN_HA_CITY`); from z12 all parks in the file (≥ 2 ha) |
| 4 | `water-fill` | fill, `water` (both kinds) | 9–18 | `--water` (t:334). Inland water gets the fill only (O-15) |
| 5 | `water-shore` and `water-shore-outer` | line, `water`, `kind == 'tidal'` | 9–18 | The double shoreline of the Thames (t:334, t:827, t:1500): two 0.5 px `--water` lines, one on the edge and one with `line-offset` −2 px (`-SHORE_GAP_PX`), which puts it on the bank, clear of the fill: for polygons a negative `line-offset` draws outside the ring and a positive one inside it, whatever the winding (style spec, `paint_line.line-offset`). The 2 px gap is ours, one constant |
| 6 | `roads-main` | line, `roads-main` (`kind` `motorway` or `a`) | 9–18 | 0.5 px `--base-line` (t:336). Motorways are drawn as A-roads (the TZ names only A and B; O-15). Tunnels (`tunnel: true`) are drawn like other roads (O-15) |
| 7 | `roads-b` | line, `roads-b` (added on the first zoom ≥ 12) | 12–18 | 0.5 px `--base-line` (t:336). Tunnels as above |
| 8 | `rail` | line, `rail` (both `kind`s) | 9–18 | 0.75 px `--base-line` at 60% opacity, one style at every zoom and for tunnels too, since the TZ draws all lines the same at z9–11 (t:1554). Typed styles from z12 need line types the OS data does not carry (t:337, t:1554; O-15) |
| 9 | `borough-labels` | symbol, `borough-labels` | 9–11 (`maxzoom: 12`) | Noto Sans Medium 11, uppercase, letter-spacing 0.08 em, `--ink-3`, 1.5 px `--bg` halo, no blur (t:333, t:1486, t:1532) |
| 10 | `park-labels` | symbol, `park-labels`, filter `['in', ['get', 'name'], ['literal', ['Hyde Park', "Regent's Park", 'Richmond Park']]]` | 11–18 | Labels **only** on these three parks (t:335); the file's other 176 names are never shown. Noto Sans Regular 11, `--ink-3`, 1.5 px `--bg` halo. The TZ gives no label style or zoom; both are ours, one constant |
| 11 | `road-labels-main` and `road-labels-b` | symbol, `roads-main` / `roads-b`, `name != ''` | 14–18 | Noto Sans Regular 11, `--map-street-label` (`#8F877A`), `symbol-placement: line`, 1.5 px `--bg` halo (t:336, t:1485; its contrast is O-33). Empty names are `""`, not null |
| 12 | `edge-fade` | fill, `edge-fade`: GeoJSON built at run time from `manifest.maxBounds` (`src/map/style/edgeFade.ts`), no file | all | **Ours, one constant (not from the TZ).** The geo files stop at the frame, so a wide screen (a 1920×1080 whole-London view) saw their straight cuts against bare `--bg`. A `--bg` fill without antialiasing (the rings share edges): 24 nested rings over the outer 3 km just inside the frame (125 m each), their opacity falling in equal steps from 24/25 at the frame to 1/25 inwards, plus opacity 1 for everything outside the frame (the world with the frame as a hole). Fewer steps show as bands on the Thames estuary, which the frame cuts (checked at 4, 6, 12 and 24, whole London and z12.5). The band lies inside the frame's 5 km margin, so London itself is never under it. It covers every basemap layer, labels included, as one rule (no borough label reaches the band), and sits under every landmark layer, so plaques and anything interactive stay crisp. The geo data is not enlarged and the camera not capped (§6.1). The deferred `road-labels-b` is added right under it |
| 13+ | landmark layers | §6.4 | | |

- **Later builds add:** all streets from z14, buildings from z15 and station names (full basemap); neighbourhood outlines between the basemap and the plaques (№7); and the L-2 data layers in the TZ order: boroughs and water → rail → `Not asked yet` → cells → plaques → places (t:1743).
- **Label priority:** symbols from higher layers are placed first, so the order above gives the TZ priority: selected landmark → landmarks → streets → boroughs (t:1561).
- **Fonts:** every symbol layer sets `text-font` to one of the three Noto stacks. No italics (t:855).

### 6.4 Landmarks layer: `src/map/style/landmarks.ts`

**Sources**

- **`landmarks`:** GeoJSON with `promoteId: 'id'`, built from the landmarks that can be placed (§5.5.1) and filtered by `hood`.
  - Clustering: `cluster: true`, `clusterRadius: 28`, `clusterMaxZoom: 13`, so groups exist at z9–13 and never from z14 (t:381, t:1738).
  - Feature properties: `id`, `title`, `typeTitle`, `state`.
  - Updated with `setData` only when the landmark list or `hood` changes (t:1559). A selection never rebuilds it, so the selected landmark stays in this source.
- **`landmark-selected`:** GeoJSON holding the one selected landmark, or nothing. It stays visible even when its neighbours are grouped, and it **ignores `hood`**: a landmark opened from search while another district is filtered still shows its plaque.
- **No double drawing.** The selected id is hidden in the unclustered layers of `landmarks` (`landmark-plaques`, `landmark-focus`, `landmark-labels`) with `setFilter`, adding `['!=', ['get', 'id'], selectedId]` to their filters; a filter change is not a data reload (t:1559). At z9–13 a group's count can still include the selected landmark, which is then also drawn on its own above the group (t:1753). Taking it out of the clustered source would need `setData` on every selection, which t:1559 rules out; the camera moves to z15+ on selection (§6.5), where no groups exist.

**Icons** (`src/map/icons/`)

- One set of SVG shapes (`shapes.ts`) is rasterised once into map images (`registerIcons.ts`) with `map.addImage(name, image, { pixelRatio })`. The same shapes later feed the legend's inline SVG (t:1516).
- Rasterising goes through `data:image/svg+xml`, which CSP allows (`img-src data:`). There are no outside sprite files.

| Image | Look | Ref |
|---|---|---|
| `plaque` | 16×16, `--ink`, radius 3 | t:357 |
| `plaque-dot` | `plaque` plus a white dot pictogram inside a 10 px box (dot diameter 4 px, one constant). The type codes are missing, so every type uses the "прочее" dot (t:366; `B-11`) | t:357-366 |
| `plaque-selected` | 20×20 `--ink` radius 3, with a 2 px `--surface` ring and a 1 px `--ink` ring (26×26 overall) | t:1753 |
| `plaque-focus` | 2 px `--focus` outline with a 2 px offset | t:1509 |
| `group-frame` | 9-slice stretchable: `--surface` fill, 1.5 px `--ink` border, radius 3 | t:1738 |

**Layers, bottom to top**

| Layer | Filter | Look |
|---|---|---|
| `landmark-groups` | `has point_count` | `group-frame` with `icon-text-fit: both`; text `{n} landmarks` (from `point_count`), Noto Sans Medium 12, `--ink` (t:381) |
| `landmark-plaques` | `!has point_count` | `icon-image` stepped on zoom: `plaque` below 12, `plaque-dot` from 12 (t:357). `icon-allow-overlap: true`. When a selection exists, `icon-opacity` is 0.55, set with `setPaintProperty` (t:1753) |
| `landmark-focus` | `!has point_count` | `plaque-focus`; `icon-opacity` = `feature-state.focus ? 1 : 0` |
| `landmark-labels` | `!has point_count` | `minzoom: 12`. Text `title`, Noto Sans Medium 12, `--ink`, 1.5 px `--bg` halo, no blur (t:357, t:1532). `text-variable-anchor` [`left`, `right`, `top`, `bottom`] with a radial offset that clears the plaque, `text-optional: true` (the plaque stays when the label collides). At z9–11 labels show on hover only (t:1062); that is done with the tooltip (§6.5) |
| `landmark-selected-plaque` | source `landmark-selected` | `plaque-selected` |
| `landmark-selected-label` | source `landmark-selected` | Noto Sans SemiBold 14, `--ink`, 1.5 px `--bg` halo (t:1753) |

**States**

- At L-1 every landmark is drawn the same neutral way (`state: 'unknown'`). The TZ's four states need №3 (O-1).
- Business points look the same as the rest (t:1187).
- No numbers on plaques (№3).

### 6.5 Interactions: `src/map/interactions/`

- **Hover (`hover.ts`):**
  - The cursor becomes a pointer over plaques and groups.
  - After 120 ms a tooltip (a React element over the map) shows the landmark `title` (t:1571). Groups get no tooltip.
  - The tooltip is positioned through CSS custom properties set from code (`setCssVar(el, '--x', …)`), never with a `style` attribute (§9.3).
- **Select (`select.ts`):** a click on a plaque, a search result, an `Outside the map` row or a focus-list button sets `anchor` (push). The drawer opens and the camera moves.
  - A click on the empty map does nothing; only `×` or `Esc` closes the drawer (the TZ is silent).
- **Camera on selection (`camera.ts`):**
  - `flyTo` over 600 ms with easing; with `prefers-reduced-motion`, `jumpTo` (t:1548, t:901).
  - Target: the landmark, with `padding.right` = the drawer width, and zoom = `clamp(currentZoom, 15, 17)`. The TZ's `fitBounds` over places (t:353, t:1782) needs №1; see O-16.
- **Groups:** a click calls `getClusterExpansionZoom`, then `flyTo` to that zoom (t:381).
- **`Whole London`:**
  - `fitBounds(manifest.londonBounds)` with padding from the real overlays: 24 px on every side, plus the drawer width on the right while it is open (t:1770). Floored at `minZoom` 9 (§6.1);
  - it removes `view` from the URL;
  - it does not touch filters or the selection (t:254).
- **`hood` set:**
  - `fitBounds` over the district's placeable landmarks: padding 48 px on every side, plus `DISTRICT_LABEL_ROOM_PX = 120` on the right, plus the drawer width; `maxZoom: 15`, 600 ms, or `jumpTo` with reduced motion (`map/cameraConstants.ts`);
  - `DISTRICT_LABEL_ROOM_PX` is ours, one constant: a landmark label is placed to the right of its plaque first (§6.4) and MapLibre does not keep labels inside the view, so a label at the right edge would be cut. 120 px is about twelve characters of a 12 px label;
  - this is the TZ's neighbourhood framing (t:264) without the polygon, which needs №7.
- **Drawer open or close:** `easeTo({ padding: { right } })`, so the centre shifts left while the drawer covers the map (t:232). The drawer width is measured with a `ResizeObserver`.
- **Start view (t:1550):**
  1. `view` in the URL → `jumpTo` there.
  2. Otherwise `anchor` → `jumpTo` to the landmark at zoom 15, once its position is known.
  3. Otherwise `hood` → the district framing, with no animation.
  4. Otherwise whole London: `fitBounds(manifest.londonBounds)` with no animation, so there are no empty Green Belt margins.
  - **Padding first.** `getCenter()` is the centre of the padded area, so a `view` written while the drawer was open describes the visible part of the map. When the URL has `anchor` (the drawer will open), the start applies the drawer padding in the same call: `jumpTo({ center, zoom, padding: { right: drawerWidth } })`, never `jumpTo(view)` followed by a padding change.
  - Back and Forward use the same cascade (§4.4).
- **`view` writing:** 300 ms after a `moveend` that followed a user move, with `replaceState` (t:1568). The start-up framing writes nothing.
  - A user move is a gesture (the event has `originalEvent`) **or** a camera call made by our own controls, which pass event data: `map.zoomIn(undefined, { userMove: true })`, the same for `zoomOut`, selection moves and group clicks. `Whole London` and the start framing pass nothing, so they never write `view`.

### 6.6 Attribution, scale, N (t:340, t:804)

- **Bottom right, always visible:** `Contains OS data © Crown copyright and database right 2026. Contains National Statistics data © Crown copyright and database right 2026.`
  - 12/16 `--ink-3` (t:340 gives only the text and the position). The box behind it, `--surface` at 85% (`color-mix(in srgb, var(--surface) 85%, transparent)`) with radius 4, is ours, one constant, so the text stays readable over roads.
  - The TZ's extra line ("Powered by TfL Open Data" or "© OpenStreetMap contributors") is dropped, because only OS and ONS data is used (O-15).
- **Next to it:** MapLibre's `ScaleControl` (metric) and a static `N`. The map never rotates, so the `N` never turns.

### 6.7 CSP, worker and storage checks (before L-1 is called done)

- Production build with the CSP header from `vite preview` (§9.5): no CSP violations in the console.
- DevTools → Application: Local storage, Session storage, IndexedDB and Cache Storage are all empty after browsing, opening landmarks and zooming. The only cookie is `air_jwt` (t:1292).
- **MapLibre's Cache Storage, checked concretely:**
  1. After `npm install`, run `grep -c "caches.open" node_modules/maplibre-gl/dist/maplibre-gl-csp*.js`.
  2. If it is there, read the call site and confirm it applies only to tile requests, not to the GeoJSON (`ResourceType.Source`) and glyph requests L-1 makes.
  3. Either way, after zooming through z9–18 in the production preview, DevTools → Application → Cache Storage must be empty. If an entry appears, the release is blocked until the setting that turns it off is found and set in `createMap.ts`.
- DevTools → Network: every request goes to `/ai-connect/london/…` or `/api/air/v1/…`. The only exceptions are the user's own navigations the contract prescribes (`/users/sign_in`, the `/users/sign_out` form; c:18-25). No request for `/favicon.ico` (§2.1).
- MapLibre's CJK fallback uses local fonts (`localIdeographFontFamily` default), with no network.

### 6.8 Accessibility on the map (t:897-901)

- **The map is described by** `aria-describedby` → `map.description`.
- **Landmark focus list:**
  - A visually hidden list of buttons, one per unclustered landmark in the current viewport, sits in DOM order after the line above the map and before the map controls. Tab order: header → left panel → line above the map → landmarks → map controls → drawer (t:898).
  - It is rebuilt 300 ms after `moveend`, in reading order: latitude descending, then longitude ascending.
  - Each button has `aria-label` = the landmark title. The full TZ label (`Leicester Square · AI named 14 places …`, t:1744) needs №3.
  - Focus sets `feature-state.focus` (the ring layer) and shows the tooltip; `Enter` selects.
- **Drawer focus:** when the drawer opens, focus moves to its heading (`h2`, `tabIndex=-1`). When it closes, focus returns to what opened it.
- **Contrast:** at least WCAG AA. Colour never carries meaning alone (t:897).

---

## 7. Design tokens: direction A «Тихая бумажная схема» (t:827, t:1491-1533)

Direction A is what the owner chose for this project. The TZ notes that the single-style choice still waits for Kirill's "yes" (t:1340, t:1374); see O-14.

### 7.1 Colour tokens: `src/styles/tokens.css` (screen values; print values in L-3)

| Token | Hex | Role | Ref |
|---|---|---|---|
| `--bg` | `#F6F1E7` | Page and map background | t:1493. The TZ calls it cream (t:332) and says the exact value comes from the landing CSS, which has no `#F6F1E7`; its candidates there are `--cream #FCF6E6` and `--paper #FFFCF7` (`08:start/css/style.css:34-35`). O-13 |
| `--surface` | `#FFFDF8` | Drawer, panels, tables, halos | t:1494 |
| `--ink` | `#1A1A1A` | Text, primary buttons, selected segments, plaques | t:1495 |
| `--ink-2` | `#4A463F` | Secondary text | t:1496 |
| `--ink-3` | `#6B655B` | Service text; the lightest colour allowed for text | t:1497 |
| `--rule` | `#D9CFBC` | Table rules, panel borders | t:1498 |
| `--base-line` | `#CFC6B4` | Borough borders, roads, rail | t:1499 |
| `--water` | `#B4C7CD` | Thames, shoreline | t:1500 |
| `--park` | `#E6E4D2` | Large parks | t:1501 |
| `--independent` | `#1F5E8C` | (L-2) independent places | t:1502 |
| `--chain` | `#A86400` | (L-2) chains | t:1503 |
| `--unknown` | `#7A7468` | (L-2) `Not sure` places, `Not asked yet` landmarks | t:1504 |
| `--heat-1` … `--heat-5` | `#E6E1D6` `#CDC5B6` `#A9A08F` `#7F776A` `#544E45` | (L-2) cells | t:1505 |
| `--hatch` | `#8F877A` | (L-2) 1 px, 45°, 8 px step | t:1506 |
| `--notice-bg` | `#F2E6C8` | Notices (the failed-answers line); text `--ink` | t:1507 |
| `--quote-rule` | `#B9AE98` | 2 px line left of AI text | t:1508 |
| `--focus` | `#1A1A1A` | 2 px focus outline, 2 px offset | t:1509 |

**Fixed map colours** (the values are TZ, the token names are ours):

- `--map-street-label: #8F877A` (t:1485);
- (L-2) `--map-place-label: #3D3A34` (t:1483);
- (L-2) the neighbourhood colours `#8C7F73`, `#9C8F83`, `#7A6E64`, `#F3EFEA`, `#4A413A`, `#6B5F55` (t:390-393).

**Highlight of named places in answer text:** the TZ gives no style. L-1 uses a `--notice-bg` background on `<mark>`, plus a 1 px `--ink` outline on the active mention `m`. This is the closest existing token; design to confirm (O-30).

**Never:** purple or indigo; gradients; glass or blur; glow; sparkle icons; robots; "AI eye"; chat bubbles; model avatars; typing effects; shimmering skeletons; brand colours or logos of OpenAI, Anthropic, Google or DeepSeek; red/green for good/bad; blue on anything except independent places (t:1513-1515).

### 7.2 Fonts: `src/styles/fonts.css`

- **UI font, token `--font-ui`: the zeroeight font, Instrument Sans, with Inter behind it.** Decision 12 of 18.11 (t:1993) and t:853: the zeroeight font if its licence allows web self-hosting and it has tabular figures; Inter only otherwise. The zeroeight landing (`/Users/hereiam/dev/08:start/css/style.css:9-26`) uses Instrument Sans. Checked on 18 Nov 2026 against the landing's own files (`08:start/fonts/instrument-sans-latin.woff2`, `-latin-ext.woff2`):
  - licence SIL OFL 1.1 (the font's licence URL is `scripts.sil.org/OFL`), so self-hosting is allowed;
  - `tnum` is present (features `ccmp liga pnum tnum kern mark mkmk`); figures are lining by default, so `lining-nums` is harmless (t:1526);
  - FR and DE diacritics are all covered across the two subsets (t:582), `ẞ` and `Ÿ` included, as are `€ £ ’ – — … × −`;
  - weight axis 400–700, which covers the 400, 500 and 600 the type scale uses;
  - **no Cyrillic** and no Greek. Point titles can be Russian (c:532), so Inter covers those characters through the font stack: the browser falls back per character.
  - **Stack:** `--font-ui: 'Instrument Sans', 'Inter Variable', 'Helvetica Neue', Arial, sans-serif`.
  - **Files**, self-hosted under the base path by Vite: Instrument Sans from npm `@fontsource-variable/instrument-sans` (latin and latin-ext subsets; the same OFL font as the landing), and Inter from npm `@fontsource-variable/inter`. Each subset is its own `@font-face` with a `unicode-range`, so the browser downloads an Inter file only when a character in that range is on screen; in practice only Cyrillic or Greek text ever pulls one. If the Instrument Sans package is unavailable at install, copy the landing's two woff2 files with the OFL text into `src/styles/fonts/`. Pin exact versions.
  - Roboto is never used (t:855, t:1993).
- **Map labels:** Noto Sans Regular, Medium and SemiBold as PBF glyphs in `public/fonts/` (already built by `scripts/glyphs/build.mjs`, OFL licence copied alongside). No italics or small caps on the map (t:855).
- **Numbers everywhere:** `font-variant-numeric: tabular-nums lining-nums` (t:1526). The CSS `font` shorthand is not used, because it would reset this.

### 7.3 Type scale: `src/styles/type.module.css` (role classes; components use `composes:`)

| Role class | Size / line height | Weight | Colour, other | Ref |
|---|---|---|---|---|
| `h1` | 22/28 | 500 | `--ink` | t:1469 |
| `drawerTitle` | 20/26 | 500 | `--ink` | t:1470 |
| `drawerSummary` | 15/22 | 400, numbers 500 | `--ink` (L-2) | t:1471 |
| `blockHeading` | 13/18 | 600 | `--ink` | t:1472 |
| `text` (and AI quotes) | 14/21 | 400 | `--ink` | t:1473 |
| `control` | 13/16 | 500 | sentence case | t:1474 |
| `input` | 14/20 | 400 | `--ink` | t:1475 |
| `cell` | 13/18, row 32 px | 400 | tabular, right-aligned numbers | t:1476 |
| `columnHead` | 12/16 | 500 | `--ink-3` | t:1477 |
| `service` (meta lines, attribution) | 12/16 | 400 | `--ink-3` | t:1478 |
| `phrase` (line above the map) | 13/18 | 400 | `--ink-2` | t:1479 |
| `groupLabel` | 11/16 | 500 | uppercase, +0.06em, `--ink-3` | t:1480 |
| `noAds` and subtitle | 13/18 and 14/20 | 400 | `--ink-2` | t:1716-1717 |

Map label sizes are in §6.3 and §6.4. Nothing on screen is smaller than 11 px (t:1489).

### 7.4 Shape, spacing, controls

- **Radius tokens:** `--radius-panel: 8px` (drawer, popovers, legend, cards), `--radius-control: 4px`, and 0 for tables and the header (t:849, t:1524).
- **Shadow:** `--shadow-max: 0 1px 2px rgba(0,0,0,.08)` is the strongest allowed (t:1513).
- **Spacing:** the TZ gives no scale. Ours is a 4 px base: `--space-1` 4 … `--space-6` 24 px. Gutters are 16 px.
- **The middle dot between the parts of a line** (meta lines, service lines, the totals row, the phrase line, the empty-intersection sentence, `· Reset filters`, `London Through AI Eyes · About`; t:455, t:1531, t:1617, t:1757-1761, t:1719) is always drawn by `ui/Separator`, which gives it `--separator-room` (0.25 em, ours, one constant) on each side, on top of the spaces around it: in Instrument Sans the space alone makes `famous · city · 16 answers` read as one run. Strings that `en.ts` joins with ` · ` are drawn through `ui/SeparatedText`, which splits them at that same separator, so the words stay verbatim on screen and when copied; the dot is decoration, hidden from screen readers.
- **Layout tokens:** `--header-h: 56px`, `--panel-w: 320px`, `--strip-w: 56px`, `--phrase-h: 40px`, `--drawer-w: 400px` (480 px from 1440 px).
- **Buttons** (t:1519-1523):
  - primary: `--ink` fill, `--surface` text, 32 px tall, 12 px side padding, radius 4, at most one per surface;
  - secondary: 1 px `--ink` border, no fill (`Retry`, `Show 30 days`, `Remove …`);
  - text: `--ink`, underlined (`Reset (n)`, `· Reset filters`, `+{n} more`, `Read full answer`, `About`);
  - icon only: 32×32 with an `aria-label`, used only for `×` and `+`/`−`.
- **Controls** (t:1524):
  - single choice = joined segments, the selected one filled `--ink` (Period);
  - multiple choice = separate chips with a tick and `aria-pressed` (models, questions);
  - Neighbourhood chips use the chip look with single-choice behaviour;
  - never pill buttons (radius 999) or ALL-CAPS buttons.
- **Links:** `--ink`, 1 px underline with a 3 px offset (t:1515).
- **Icons:** one set, 16 px, 1.5 px stroke, square caps. Only close, chevron, search, info, external link, copy and print (t:1516). L-1 uses close, chevron and search.
- **`AIQuote`** (t:1531): a 2 px `--quote-rule` line on the left, 12 px start padding (logical property), text 14/21, and a service line above in 12/16 `--ink-3`.
- **Numbers** (t:1525-1530):
  - thousands with a comma (`Intl.NumberFormat('en-GB')` → `3,000`);
  - a non-breaking space before units;
  - minus is U+2212;
  - dates and ranges per §5.5.2;
  - no percentages anywhere (t:1839).

---

## 8. No demo mode, no mock data (owner, 18 Nov 2026)

The owner's decision, after the first draft of this spec: «давай только не будем брать замоканные данные. Пока только будем отдавать все по АПИ и принимать… Все что выносим на карту – все берем от контракта по API. Будем его улучшать.»

- The app contains **no demo source, no demo button, no synthetic or sample dataset and no fallback data**. Every landmark, question, answer, mention, model and district on screen comes from a contract 1.6.0 endpoint (§5.2).
- Where the contract has no data for something, the screen shows nothing for it (or the state from §3), and the gap is a backend request (№1–18, `B-N`). The contract is improved; the front never fills the gap.
- The **basemap** (boroughs, Thames, parks, roads, rail) is not data on the map: it is the map itself, our own drawing built once from OGL open data (§6.2), approved by the owner.
- **UI words** (buttons, headings, states) live in `src/copy/en.ts`. The owner will later connect the product name, themes and texts; keeping every string in that one file makes that a one-place change.
- **Development and checks** run against the local AI check mock server (`node ../mock/server.js`, never modified) through the dev proxy (§9.5). That is an API server on the developer's machine, not data inside the app; a production build talks only to `/api/air/v1`.

---

## 9. Architecture and conventions

### 9.1 Stack (pin exact versions at install: no `^` or `~`)

| Concern | Choice | Notes |
|---|---|---|
| Build | Vite (current major), `@vitejs/plugin-react` | `base: '/ai-connect/london/'` is the one base-path setting (t:941) |
| UI | React 19, TypeScript strict | No router (§1.3) |
| Data | `@tanstack/react-query` v5 | Memory cache only |
| Long lists | `@tanstack/react-virtual` | Answers feed (t:917) |
| Map | `maplibre-gl` 6.19.0, same-origin module worker through `setWorkerUrl` (no `blob:`) | Its own chunk through a dynamic `import()` of `MapView` (t:937) |
| Markdown | `react-markdown` + `remark-gfm` | Tables in answers (c:428) |
| Fonts | `@fontsource-variable/instrument-sans` (the zeroeight font) and `@fontsource-variable/inter` (Cyrillic and Greek behind it) | §7.2, decision 12 (t:1993) |
| Lint and format | ESLint flat config: `typescript-eslint` (strict, type-checked), `eslint-plugin-react-hooks`; Prettier | Rules in §9.4 |
| Tests | None now. Vitest and Playwright come after the first run (owner) | t:920 |

**Budgets:** app JS (without MapLibre) at most 250 KB gzip (t:937, t:1322); the first map of all London at most 2.5 s on 4G (t:1317), measured on the first run with the §6.2 profile; the basemap's per-view size is a recorded deviation (§1.3).

### 9.2 Folder layout

```text
london/
  index.html                 page head (§2.1), one <div id="root">, one module script
  vite.config.ts             base, proxy (dev), preview CSP headers, assetsInlineLimit: 0
  tsconfig.json              references tsconfig.app.json (src: strict, noUncheckedIndexedAccess,
                             verbatimModuleSyntax) and tsconfig.node.json (vite.config.ts)
  eslint.config.js, .prettierrc, .prettierignore
  package.json               scripts: dev, build, preview, typecheck, lint, format, format:check, geo:build,
                             glyphs:build, geo:preview
  public/
    geo/                     built by scripts/geo (§6.2), do not hand-edit
    fonts/                   Noto Sans PBF glyphs, built by scripts/glyphs
  scripts/                   geo/, glyphs/, lib/: the basemap and glyph builds (separate workstream)
  docs/L-1-spec.md           this file
  src/
    main.tsx                 global styles, the URL's startup normalisation, <App/> in StrictMode
    config.ts                BASE, API_BASE, LANDING_URL, PLACES_FRACTIONS, timings, limits (§9.3)
    app/                     App.tsx (providers), Layout.tsx (the screen grid), LeftPanel.tsx (strip and overlay),
                             LiveRegion.tsx, Header/, SignOutForm/ (with csrfToken.ts)
    api/
      client.ts              hard-rule fetch (§5.1)
      errors.ts              ApiError { kind: 'auth' | 'network' | 'http', status, body }
      contract.ts            raw 1.6.0 types, exact names (§5.2)
      model.ts               internal types (§5.3)
      mapAdapter.ts          raw → internal; the only file that knows contract names
      endpoints.ts           one typed function per 1.6.0 endpoint, over client.ts
      lookups.ts             titles by id for the adapter; a model for any air_llm_id, known or not
      order.ts               the one order of answers: newest first
      queryClient.ts         the TanStack Query client with the §5.6 defaults
      queries/               keys.ts (every cache key), reference.ts (/points, /point_categories, /districts,
                             /llms), chain.ts (/questions → /responses), mentions.ts (/analytics_data),
                             screenStates.ts (loading, banner), queryView.ts, session.ts; index.ts re-exports
    auth/                    token.ts (read air_jwt; clear it on Sign out, the only cookie write),
                             session.ts (signed in / signed out / expired), useSession.ts
    state/                   urlSchema.ts, urlState.ts, useUrlState.ts (§4), urlActions.ts (every URL change),
                             useOpenLandmark.ts (anchor while signed in), urlChanges.ts, period.ts,
                             useUrlDataChecks.ts
    map/
      MapView.tsx            lazy chunk; owns the MapLibre instance. MapScene.tsx: everything that needs a ready map
      createMap.ts           options, CSP worker (§6.1)
      frame.ts               manifest.json loading, "can be placed" (§5.5.1)
      cameraLimits.ts        the viewport-aware camera limits (§6.1)
      cameraConstants.ts     the camera's fixed numbers: zooms, paddings, DISTRICT_LABEL_ROOM_PX (§6.5)
      style/                 tokens.ts, basemapSources.ts, basemap.ts, edgeFade.ts, landmarks.ts
      icons/                 shapes.ts, registerIcons.ts
      interactions/          camera.ts, cameraTarget.ts, urlCamera.ts, viewSync.ts, hover.ts, select.ts, pick.ts,
                             focusRing.ts, moveEvents.ts
      use*.ts                the hooks that wire them: useMapInstance, useGeoFrame, useStartView,
                             useCameraFollowsUrl, useLandmarkLayers, useMapInteractions, …
      FocusList.tsx          a11y landmark buttons (§6.8)
      MapControls.tsx, Attribution.tsx, Tooltip.tsx, webgl.ts
    features/
      intro/                 TitleBlock, CollapsedTitle, AboutSheet, Footer
      filters/               FiltersHeader (Reset), Search (with SearchResults, ResultRow, combobox.ts,
                             searchMatch.ts, titledRows.ts, useSearchMatches.ts), Period, UpTo, Neighbourhood,
                             OutsideTheMap
      phrase/                PhraseLine, phraseText.ts, useLoadingText.ts
      landmark/              LandmarkDrawer, then one folder per part:
        state/               useLandmarkView, useDrawerUrlChecks, useAnswerNotFound, drawerActions
        model/               pure: slice, summary, emptyState, labels, placesOrder, drawerTabs
        landmarkLevel/       LandmarkLevel, DrawerHeader, Tabs, TabPanel, TabSection, Notice, FailedAnswers,
                             CantTell
        placesTab/           PlacesTab, PlacesTable, SortHeader, PlaceRow, PlaceQuotes, ShareBar
        questionsTab/        QuestionsTab
        answersTab/          AnswersTab, AnswerFilters, AnswerFeed (virtualised), AnswerCard, useListOffset
        answerLevel/         AnswerView, AnswerHeader, AnswerText, ExactRequest, NamedPlaces, useScrollToMark
        emptyStates/         EmptyTabBody, NoAnswersInPeriod, EmptyIntersection, EmptyMessage
        focus/               useFocusOnOpen, useFocusWhenLost, useRefocusAfterChange, useFocusInside
      states/                SignedOutCard, ErrorBanner, NoWebgl
    ui/                      Button, IconButton, Icon, Segmented, Chip, Disclosure, Separator, SeparatedText,
                             SkeletonRows, LoadingText, VisuallyHidden, AIQuote, Markdown (with MarkdownLink,
                             MarkdownTable)
    hooks/                   useAnnounce, useEscapeLayer, useStillLoading, useDebouncedValue, useElementWidth,
                             useMediaQuery
    lib/                     pure, no React: dates.ts, numbers.ts (formatInt, plural), language.ts,
                             coordinates.ts (reading lat/lng), ids.ts, collate.ts, highlight.ts, tableAlign.ts,
                             concurrency.ts, debounce.ts, memoLast.ts, emitter.ts, store.ts, announcer.ts,
                             cssVar.ts, cx.ts, sampleRules.ts
    styles/                  tokens.css, base.css, fonts.css, type.module.css, focus.module.css
    copy/en.ts               every UI string (§2.4)
```

### 9.3 Naming, comments, style rules

- **Files:**
  - components in PascalCase, each next to its own `.module.css` (`PlacesTab.tsx` + `PlacesTab.module.css`);
  - hooks as `useX.ts`;
  - pure modules in camelCase.
  - Named exports only, no default exports.
  - One component per file; one job per file.
- **Separation:**
  - markup in `.tsx`;
  - styles in `.module.css` (class names in camelCase) plus the global `tokens.css`, `base.css`, `fonts.css`;
  - logic in pure `.ts` modules (`slice.ts`, `summary.ts`, `dates.ts`, …), which have no React imports and can be unit-tested later without a DOM.
- **CSS:**
  - raw hex values only in `tokens.css`; components use `var(--…)`;
  - logical properties (`margin-inline-start`) for anything that touches AI text (t:581);
  - no `!important` except one documented override of MapLibre's stylesheet.
- **No `style` attributes or props.** A value that must come from code at run time (tooltip position, measured drawer width) is set as a CSS custom property through `lib/cssVar.ts`. CSP allows this (CSSOM); the rule keeps markup clean.
- **Recipe: the virtualised Answers feed without `style`.** TanStack Virtual's examples position rows with inline `style` (a spacer height and a per-row `transform`); we keep the library and move those two values into custom properties:
  - the spacer `div` gets a ref callback that calls `setCssVar(el, '--list-h', px(virtualizer.getTotalSize()))` whenever the total changes; its CSS is `block-size: var(--list-h)`;
  - each row gets a ref callback that does two things: `virtualizer.measureElement(el)` (rows have variable height because answers are Markdown; the row carries `data-index`) and `setCssVar(el, '--row-y', px(item.start))` (`px` is a one-line helper in `cssVar.ts`); its CSS is `position: absolute; inset-inline: 0; transform: translateY(var(--row-y))`;
  - nothing else; no JSX `style`, so the lint rule stays absolute.
- **Copy:**
  - every visible string and every `aria-label` comes from `src/copy/en.ts`; there are no literals in components;
  - templates are functions (`showing: (x: number, y: number) => …`);
  - plurals go through `plural(n, one, many)`;
  - a string the TZ does not give gets a short, plain proposed wording, marked with a `// PROPOSED (needs owner)` comment and listed in the `PROPOSED` block at the top of `en.ts`, which mirrors §2.4 and §11. Bracket keys never reach the screen.
- **Timings and constants** are named in `src/config.ts`:
  - `DEBOUNCE_MS = 200` (t:1300);
  - `VIEW_WRITE_MS = 300` (t:1568);
  - `TOOLTIP_DELAY_MS = 120` (t:1571);
  - `FLY_MS = 600` (t:1548);
  - `FADE_MS = 150` (t:353);
  - `STILL_LOADING_MS = 8000` (t:280);
  - `MAX_PARALLEL_REQUESTS = 4`;
  - `PLACES_FRACTIONS = false` (the owner's split until O-8, §2.2);
  - `PARK_MIN_HA_CITY = 10` (§6.3);
  - `SMALL_SAMPLE = 12` and `COMPARE_MIN = 24` (in `sampleRules.ts`).
- **Comments:**
  - every file starts with 1–3 lines: what it is, why it exists, and its TZ or contract refs (`// t:1254`, `// c:539`);
  - a rule taken from the TZ or contract carries its ref where it is implemented;
  - comments say why, not what;
  - no commented-out code;
  - code and comments in English, UI copy in British English.
- **Errors:** modules never throw strings. API failures are `ApiError`; UI states come from query status, not from ad-hoc flags.

### 9.4 Hard rules enforced by lint (`eslint.config.js`)

On top of `@eslint/js` recommended and `typescript-eslint` strict type-checked, for every file under `src/`:

- **Banned globals** (`no-restricted-globals`): `localStorage`, `sessionStorage`, `indexedDB`, `caches` (storage); `XMLHttpRequest`, `WebSocket`, `EventSource` (other ways to reach the network); `Worker`, `SharedWorker` (a worker of our own would need its own review, §1.3); `fetch` (only `src/api/client.ts`, file override).
- **Banned properties** (`no-restricted-properties`): `localStorage`, `sessionStorage`, `indexedDB`, `caches` and `fetch` on each of `window`, `globalThis` and `self` (`fetch` again allowed in `client.ts` only).
- **`no-restricted-syntax` selectors**, matched by member name whatever the object, so `navigator.serviceWorker` and `window.navigator.serviceWorker` are caught alike:
  - markup: the JSX attribute `style`; `setAttribute('style', …)`; the JSX attribute `dangerouslySetInnerHTML`; `.innerHTML` and `.outerHTML`; `insertAdjacentHTML`;
  - browser APIs: `.serviceWorker`, `.sendBeacon`, `.createObjectURL` (how `blob:` workers and images are made, which the CSP forbids), `new x.Worker` and `new x.SharedWorker`;
  - `.cookie`, reads included: only `src/auth/token.ts` may touch it (file override);
  - a dynamic `import()` of `contract.ts`;
  - `export default` (named exports only, §9.3).
- **Contract field names only in the adapter:** `no-restricted-imports` blocks `src/api/contract.ts` everywhere except `mapAdapter.ts` and `endpoints.ts`.
- **Hooks:** `eslint-plugin-react-hooks` recommended, with `rules-of-hooks` and `exhaustive-deps` as errors.
- **Style:** `curly: multi-line` (a body on its own line gets braces); a parameter that is not used must start with an underscore.
- **Not linted:** `dist`, `public`, `scripts`, `docs`, `node_modules`. `vite.config.ts` and `eslint.config.js` run with Node globals.
- **What lint cannot see** (computed property names such as `window['local' + 'Storage']`, code inside dependencies) is caught by the §6.7 DevTools checks, which stay mandatory.

### 9.5 Build and dev setup

- **Dev server (`vite`):**
  - base `/ai-connect/london/`;
  - proxy to the local AI check mock at `http://localhost:3000` (start it with `node ../mock/server.js`; never modify it) for `'/api/air/v1'`, `'/dev'`, `'/users'`, and the regex `'^/ai-connect/(?!london/)'` (AI check's `/ai-connect/authorized` page and its assets).
- **Signing in locally:**
  1. Open `http://localhost:5173/dev/login`.
  2. Choose **company 2**. Its data has the geo question at Trafalgar Square; company 1 sees no questions.
  3. You land on AI check's start screen. Open `http://localhost:5173/ai-connect/london/`.
  - The cookie is `Secure`: Chrome and Firefox accept it on `http://localhost`; Safari may not.
  - The mock's switches (`RESPONSES=error500|empty`, `POINTS=error500|empty`, `LATENCY`, `RESPONSES_BIG=1`) exercise the error, empty, slow and large states.
- **Build (`tsc -b && vite build`):**
  - `build.assetsInlineLimit: 0`, so fonts are never inlined as `data:` URIs (CSP has no `font-src data:`);
  - `build.target: 'es2022'`;
  - MapLibre ends up as a separate chunk through a dynamic import;
  - no source maps in production (a Vite setting).
- **Preview (`vite preview`)** sends the production CSP header exactly as in §0, plus `Referrer-Policy: no-referrer` (the same policy as the page's meta tag, §2.1). CSP problems must show up here, before deployment. The dev server cannot use the strict CSP, because React Fast Refresh injects an inline preamble.
- **Deployment notes for the server team** (nginx, later):
  - static files under `/ai-connect/london/`;
  - hashed assets with a long cache; `index.html`, `geo/*` and `fonts/*` with ETag revalidation;
  - the CSP header from §0 and `Referrer-Policy: no-referrer`;
  - `.geojson` served as `application/geo+json` and that type added to `gzip_types` (nginx's default list does not compress it); `.pbf` glyphs as `application/x-protobuf`. The §6.2 budget assumes gzip;
  - no fallback rewrite needed while there is one page (O-12).

### 9.6 Recipes

- **Add a filter:**
  1. Add its definition to `urlSchema.ts` (name, parse, serialise, default, `history: 'replace'`).
  2. If it changes counts, add it to `APPLIED_FILTERS` in `state/urlActions.ts` (`Reset (n)` counts and clears from that one list) and a named action there.
  3. Apply it in `features/landmark/model/slice.ts` (counts) and/or in the map source filter.
  4. Add the control under `features/filters/` with its words in `en.ts`.
  5. If it needs data, follow "add an endpoint".
- **Add a map layer:**
  1. Add a source (with `promoteId`) and its layers to a file under `map/style/`, at its slot in the TZ order (t:1743).
  2. Drive hover and selection only with `setFeatureState`, and data only with `setData`.
  3. Take colours from tokens through `style/tokens.ts`.
  4. Shared icons go in `icons/shapes.ts`.
  5. Mind the `edge-fade` slot (§6.3): basemap layers go under it (`EDGE_FADE` as `beforeId`), so they fade into the paper at the frame; data and interactive layers go above it.
- **Add an endpoint:**
  1. Confirm the path and every field in the contract (cite `c:LINE`).
  2. Add raw types to `contract.ts`, a function to `endpoints.ts`, and an adapter function in `mapAdapter.ts` returning internal types.
  3. Add a query key in `api/queries/keys.ts` and a hook in the matching `api/queries/` file, re-exported from its `index.ts`.
  4. If the contract lacks it, stop and add a backend question; never invent the shape.
- **Add a string:** add the key and text to `en.ts` with its `t:LINE`. If the TZ has no words, write a short plain proposal, mark it `PROPOSED (needs owner)` and add it to the block at the top of `en.ts` and to §2.4.

### 9.7 L-1 is done when (the first-run checklist; tests come later)

- [ ] **Signed out:** basemap shows, the signed-out card shows, and no API request was sent.
- [ ] **Sign out:** the header shows the contract's form when signed in; pressing it clears `air_jwt` and posts to `/users/sign_out` (O-6, `B-10`).
- [ ] **Signed in as company 2** on the mock:
  - plaques show, and groups merge and split at z13/z14;
  - `Whole London` frames the 33 boroughs;
  - `Whole London` shows all of London, north to south, at 1280×800 and at 1920×1080 (§6.1);
  - Trafalgar Square → the chain loads: Questions, Answers, Places, then the answer level with `Exact request` open;
  - The Ned → `We haven't asked AI about The Ned yet.`
- [ ] **Period:** `1 day`, `7 days`, `30 days` and `Up to` change the counts. `Show 30 days` and the empty-intersection buttons work.
- [ ] **URL:**
  - reload and a link opened in a fresh tab restore the same view (§4.5);
  - Back and Forward step through selections;
  - `Esc` goes up one level;
  - defaults never appear in the address bar.
- [ ] **Mock switches:** with `RESPONSES=error500`, `POINTS=error500` and `LATENCY=9000` you see `Couldn't load · Retry` and `Still loading…`.
- [ ] **§6.7 checks:** no CSP violations in `vite preview`, browser storage empty, requests only to allowed paths.
- [ ] **Narrow widths:** at 1024 and 900 px wide there is no horizontal scroll, and the panel overlay and drawer work.
- [ ] **Budgets:** app JS at most 250 KB gzip (`vite build` report); first map of all London timed with the §6.2 profile and the result written into §1.3; `roads-b` requested only after the first zoom ≥ 12.
- [ ] **Code:** `npm run lint` is clean and every UI string comes from `en.ts`.

---

## 10. Backend questions raised by L-1

These are not already among TZ §15 requests №1–18; related numbers are noted.

| # | Question | Why L-1 needs it | Refs |
|---|---|---|---|
| B-1 | Until №2 adds a `language` field: which tags denote languages, and with which titles or codes? How should a geo question with `tags: []` be treated? | `AI was asked in`, the `lang` filter, the language shown per answer and the `lang` attribute are all blocked on it | t:1206 ("согласовать с бэкендом"), c:487, c:700-716 |
| B-2 | Which `/responses` categories are answers for the map: only `"question"`? Do answers to inactive questions (`active: false`) count? | Counting rule (§5.5.3) | c:468-473, c:507 |
| B-3 | Please put `error_text` (or a failure flag) into the `/responses` JSON, and say what a null `response_text` means | To exclude failed answers honestly and show `Claude: 6 of 24 answers failed and are excluded` (t:285) | c:129, c:411-467 |
| B-4 | Please put `air_prompt_id` into the `/responses` JSON and add a read endpoint for prompts (text and version) | `Exact request` should show the system prompt and its version. The TZ says `air_prompt_id` "уже есть" (t:167), but the sample lacks it | c:122, t:502 |
| B-5 | Should `/llms` list every model that has answers, including inactive ones? The sample lacks id 3, which `/responses` uses | Model labels and the `Model` switch (decision 32) | c:314-328, c:442, t:1251 |
| B-6 | In `/analytics_data/:id`, which is right: `question.air_point_id` (1) or `question.point.id` (2)? | Needed for `answer=` links that arrive without `anchor`, and for `/p/` contexts later | c:914, c:917, t:1252 |
| B-7 | Are `/points` and `/questions` scoped to the signed-in user's company? The local mock scopes them. Will the map's admin mode see all geo questions? | A landmark could look not asked only because another account owns its questions | (mock `server.js:1256-1260, 1357-1360`) |
| B-8 | Does the 60 GET per minute per IP limit (t:1400) apply to JWT `/api/air/v1` calls? One landmark costs 1 + Q + N calls (Fulham Broadway over 30 days ≈ 1 + 6 + 96). And bytes: each `/responses?air_question_id=` returns the question's whole history with full texts and follow-ups, growing every night (the AI check mock models this, `mock/server.js:33`). Until №4 adds `from`/`to`, is there a size cap or paging? | Rate and payload of the chain until №3/№4 | t:1223, t:1870, №4 |
| B-9 | Can `/users/sign_in` carry a return address that survives `/ai-connect/authorized` and brings the user back to the same `/ai-connect/london/…` URL? | The TZ wants a return to the same URL (t:287). The front may store nothing (c:7) | c:11-19, t:287 |
| B-10 | London renders the contract's sign-out form (c:21-25) from a static page: no `authenticity_token` (no Rails `csrf-token` meta), and with `Referrer-Policy: no-referrer` the browser sends `Origin: null` on the POST. AI check sends it the same way. Does Devise accept it and end the session? If not, what must the static page send? | `Sign out` for the map actually signing out | c:21-25, `ai-connect/app.js:128-139` |
| B-11 | `code` on `air_point_categories` (station, square, museum, theatre, bridge, market, area, street, park): part of №5, or a separate item? When? | Pictograms per type (t:359-368); today every plaque shows the dot | t:163, t:1185 |
| B-12 | How will a question's category reach the read API (through `air_question_template_id` → template `category`, or a field on the question)? | Category chips, `cat`, `Counts include all 6 questions…` | t:166, t:185, №5 |
| B-13 | Slugs for points and districts, and codes for models, in the read API, or should ids stay the URL keys? Will old id links redirect? | URL values (`anchor`, `hood`, `llm`); links made in L-1 may go stale | t:162, t:164, t:299, t:322 |
| B-14 | What does `position: null` on a mention mean, and will `list_len` come with the answer? | Top-3 counting, the `2nd of 5 in this answer` wording, `Typical list length` | c:60, t:167, t:433-436 |
| B-15 | `air_responses.extracted` is in the schema (c:130) but not in the `/responses` JSON (c:411-467). Please add it. And what does `/analytics_data/{id}.json` return for an answer whose mentions are not extracted yet: 404, or `mentions: []`? | With `mentions: []` an unextracted answer counts as "named nothing" and lowers every `Named (of N)`; with 404 the front can only guess. L-1 treats 404 as "no analysis yet" (§3) and cannot detect the `[]` case at all | c:130, c:411-467, c:843-846 |

---

## 11. Open points for the owner

Each item says what L-1 does meanwhile. Every item can be changed in one place.

| # | Decision needed | L-1 meanwhile | One place to change |
|---|---|---|---|
| O-1 | **How plaques look on 1.6.0.** (A) Every `/points` item is the same neutral dark plaque. (B) Points with no geo question are drawn as `Not asked yet` dots, which needs `/questions` at startup | A | adapter `state` + `map/style/landmarks.ts` |
| O-2 | **URL keys before slugs and codes exist:** ids (`anchor=2`, `llm=1,2`, `hood=1`) or wait? Ids may break when slugs arrive (`B-13`) | ids | `urlSchema.ts` |
| O-3 | **Model labels:** the `model` string as sent (`gpt-4o`), or AI check's product names (`ChatGPT`, `Claude`, `Gemini`, `ai-connect/texts.js:806-807`)? Words for an unknown model? Show `web search on` without a contract field (decision 19)? | `model` as sent; `Unknown model` (PROPOSED); no `web search on` | `mapAdapter.toModel`, `en.ts` |
| O-4 | **Languages:** which tags are languages (`B-1`)? On 1.6.0 tags mix `Ru` with `long` and `short` | No language shown anywhere (Questions tab, service lines, the definition caption's `in English` part, the `lang` attribute); the `lang` filter and `AI was asked in` stay off | `lib/language.ts` |
| O-5 | **Default `Up to`:** the TZ wants "day of the last check" (needs `latest_run`, №17) | today in Europe/London | `urlSchema.ts` (`to` default) |
| O-6 | **Signed-in and signed-out experience:** words for the signed-out card (reuse AI check's?); on `Sign out`, should London clear `air_jwt` before the form posts, as AI check does? Should it also clear a dead `air_jwt` on a 401, as AI check does? Return to the same URL (`B-9`) | AI check's strings; the contract's `Sign out` form is shown and clears the cookie on submit (like AI check); a 401 does not clear it | `en.ts`, `auth/token.ts`, `auth/session.ts` |
| O-7 | ~~Demo mode~~ **Closed 18 Nov:** the owner wants no mock data at all; there is no demo (§8) | — | — |
| O-8 | **Answer before the Places tab is coded.** Fractions at L-1? The TZ puts the front-computed `Named (of N)` and `In AI's first 3 (of N)` into MVP-0 admin mode (t:1203); your build plan lists fractions and the small-sample ladder under L-2. Default tab = `Places`? | Your split: the tab lists who was named (`#`, `Place`, totals, definition caption, row quotes) without the two fraction columns, share bars or small-sample style; `PLACES_FRACTIONS = false`. Default tab `Places` | `config.ts` (`PLACES_FRACTIONS`) |
| O-9 | **Counted rows:** only `category: "question"`; inactive questions included (`B-2`) | as stated | `mapAdapter.isCountedResponse` |
| O-10 | **`Missing here` and `Sources` tabs on 1.6.0:** hide, or show them empty? | hidden | `Tabs` config |
| O-11 | **Static paths:** geo and fonts under `/ai-connect/london/` (one base setting) instead of the TZ's `/ai-connect/geo/` and `/ai-connect/fonts/` | under `/ai-connect/london/` | `vite.config.ts` base |
| O-12 | **Map URL:** `/ai-connect/london/` or `/ai-connect/london/map` (t:291)? | root | server config + `urlState.ts` |
| O-13 | **`--bg`:** the TZ's `#F6F1E7`, or a value from the landing, as t:1493 asks: `--cream #FCF6E6` (the TZ calls `--bg` cream, t:332) or `--paper #FFFCF7`? (The UI font is settled by decision 12: Instrument Sans passed the licence, `tnum` and FR/DE checks, §7.2; Inter covers Cyrillic.) | `#F6F1E7` | `tokens.css` |
| O-14 | ~~Direction A~~ **Closed 18 Nov:** the owner approved direction A «Тихая бумажная схема» | builds A | tokens |
| O-15 | **Base data under OS/ONS only:** rail without line types (no typed styles from z12, no line names); rail and road tunnels drawn like the rest; motorways drawn as A-roads; the double shoreline only on the tidal Thames (the docks are `inland` water in OS data and get the fill only); lakes, reservoirs and canals filled like the Thames; attribution without the TfL/OSM line. **Closed 18 Nov:** the owner chose OGL data only (OS/ONS). Rail line types stay one neutral style; typed lines would need TfL or OSM data, a separate owner decision later | as stated | `map/style/basemap.ts` |
| O-16 | **Camera on landmark click:** `flyTo` the landmark at a zoom clamped to 15–17. The TZ's `fitBounds` over places needs №1 | clamp 15–17 | `interactions/camera.ts` |
| O-17 | **hrefs** of `08 zeroeight` and `Made by zeroeight`, and the landing path for `Get a free AI check` later | `LANDING_URL` setting, empty → plain text | `config.ts` |
| O-18 | **Placement of `Outside the map`** (t:1254 gives none) | collapsed list at the bottom of the left panel | `features/filters/OutsideTheMap` |
| O-19 | **Search on 1.6.0:** one list with the type in grey instead of the TZ groups; placeholder `Search a station or business`, although business search is impossible; the line `Own a café, shop or salon? …` left out for the same reason (§1.2); words for no results | as stated, `No landmarks found.` (PROPOSED) | `features/filters/Search` |
| O-20 | **Places table when N < 12** (only if O-8 turns fractions on): use t:1372's `--ink-3` with a dotted underline? (The TZ says the place-card matrix has no small-sample style, t:1796.) | yes, behind `PLACES_FRACTIONS` | `PlacesTab.module.css` |
| O-20b | **`Back to map`:** shown only when the drawer was opened by a direct link? Does it close the drawer? And `answer=` without `anchor`, as in the TZ's own citation link `answer=10423&m=2` (t:1395): ignored but kept in the URL until `B-6` makes it resolvable? | yes, closes; kept, not dropped | `DrawerHeader`, `urlSchema.ts` |
| O-21 | **Raw type and district titles** in the meta line (`famous · city · …`): show as given, or capitalise? | as given (the front shows data as it comes, t:2011; names are the backend's, №8) | `DrawerHeader` |
| O-22 | **Month spelling:** `Sep` (TZ) rather than the platform's `Sept` (AI check) | `Sep` | `lib/dates.ts` |
| O-23 | **`m=` meaning:** the mention ordinal (1-based, by position) or the mention id? | ordinal | `mapAdapter.toMentions` |
| O-24 | **Header `Model` and `AI was asked in` switches:** L-2 (owner's plan), although the TZ puts them in MVP-0 on live data (t:1201, t:1206) | L-2; the Answers tab model filter writes `llm` meanwhile | `app/Header` |
| O-25 | **Answers with null or blank text:** treated as failed: left out of every count and announced with t:285's `{model}: {k} of {n} answers failed and are excluded` (they cannot be hidden text on 1.6.0; `B-3`) | as stated | `mapAdapter.isCountedResponse`, `FailedAnswers` |
| O-26 | **Highlighting:** exact title matches only; names spelled differently in the answer stay unhighlighted (they remain in the list) | exact only | `lib/highlight.ts` |
| O-27 | **Neighbourhood chips:** sorted by title, since answer counts need №3; `hood` replaces history while it only filters | as stated | `features/filters/Neighbourhood` |
| O-28 | **Loading words for `/points`** (no TZ words for landmarks loading): silent for 8 s, then `Still loading…` | as stated | `PhraseLine` |
| O-29 | **Accessibility names not in the TZ:** `Zoom in`, `Zoom out` (MapLibre's own defaults), `Close` | interim | `en.ts` |
| O-30 | **Highlight style** for named places in answer text (no TZ token): `--notice-bg` background, `--ink` outline for the active mention | as stated | `ui/Markdown` CSS |
| O-31 | **The About sheet** (t:1389, t:1719, t:1911): its form is not in the TZ. At L-1 it holds only the «Made by zeroeight, London. …» text | inline disclosure under the collapsed title line; no re-expansion of the H1 | `features/intro/AboutSheet` |
| O-32 | **Answers with no analysis yet** (analytics 404, `B-15`): words for the line above the Places table, and is "leave them out of the Places N and say so" the right rule? | left out of the Places N; `{k} of {n} answers aren't analysed yet and are left out here.` (PROPOSED); still listed in Answers | `features/landmark/model/summary.ts`, `en.ts` |
| O-33 | **Street-label colour:** the TZ's `#8F877A` (t:1485, `--map-street-label`) is 3.15:1 on `--bg`, below WCAG AA's 4.5:1 (§6.8 asks for at least AA). Keep the TZ colour, or darken it to about `#6F6859` (4.91:1)? Owner and design | the TZ colour | `tokens.css` (`--map-street-label`) |
| O-34 | **A way out of an empty 30-day period:** with `30 days` chosen and `Up to` set before the last check, `No answers in the last 30 days. …` has no button (`Show 30 days` appears only for a shorter period), so the drawer offers no way out; only `Reset filters` / `Reset (n)` brings answers back, and it also clears the other filters. Words for a button such as `Show up to today` (it would remove `to`)? | no button; `Reset filters` | `features/landmark/model/emptyState.ts`, `en.ts` |
