# L-2c build spec — London Through AI Eyes (frontend)

30 Nov 2026 · build L-2c · project `/Users/hereiam/dev/AICONNECT/london/` · deployed later under `/ai-connect/london/`

Revision 1, 30 Nov 2026 (lead, before the build): written from the owner's request of 30 Nov 2026, five research lenses of the same day (stations, walking routes, landmark pictograms, neighbourhood facts, code scout) and a read of the code as built at the end of L-2a (README of 21 Nov, release `london_2026-11-21_04-17`). Every path below was read or reported by the code scout; a line number is the line as it stands before L-2c. Nothing is built yet. Every licence named as "verified" was checked on the publisher's own page on 30 Nov 2026 by the lens that found it; the rest are marked "not verified".

Revision 1a, 30 Nov 2026 (critic pass, before the build). Re-verified on publishers' pages on 30 Nov 2026: GOV.UK Planning Data `listed-building` and `park-and-garden` (OGL v3, the HE credit text with "obtained on [date]"); Natural England `national-trails-england3` (OGL, updated 15 May 2026); the ORR 2025-26 station usage release (19 Nov 2026; Table 1595 is in it; OGL v3 statement read in the 2024-25 release PDF, the 2025-26 PDF itself not opened). Not found on the release page: ORR Table 6329 (§2.2 now says so). Changed in this pass: Gemini kept out of the model comparison per the jury rule (§4.4, Q-12); "busy" removed from station wording and the NaPTAN platform rule made visible instead of hidden (§2.2, §4.7); `No current open data on tourists by borough` (older GLA borough estimates exist, §1.2, §3); shared-use streets no longer called "pedestrian streets" (§2.3); Q-10's default no longer ships the panel to every account unasked; the tour button no longer needs data before a click (§4.3); placeholder numbers out of §3; methodology claims the frontend cannot vouch for marked for the owner (§4.7); lazy chunks and lazy icons for the first-map budget (§5.3); total effort (§1.1); Covent Garden made explicit (§2.4); offices and business districts in §0; smaller fixes listed in the critic's report.

**Revision 2, 30 Nov 2026 (as built, the night of 30 Nov; the owner's words: «делаем что можем, вопросы потом»).** Everything in §1.1 is built, both parts (L-2c.1 and L-2c.2) in one release, with the night defaults of §7 taken where an owner answer was missing; every one of the 14 questions stays open, and each default is one place to change (named in its §7 row). Section text above is the plan; where the build differs, this note and the "Night default taken" / "Fix pass" notes in §7 win.

- **Data (geo build, OS release 2026-10, `builtAt` 2026-11-30).** Archive `london-c7deb094.pmtiles` (32,650,151 B; was `london-ed14ad82`, rebuilt byte for byte first to prove the cache). 723 stations (T1 13, T2 96, T3 614; NaPTAN splits DLR and tram; complexes King's Cross St Pancras, Bank / Monument, Waterloo), 1,299 OS area names (font height Medium only), 48 bridge decks, the Thames Path (Natural England, 135 km in the frame) and 294 OS Shared Use Carriageway links (53 in the central 4×4 km), `sights.csv` with 76 rows marked "DRAFT for owner review", `borough-facts.json` for all 33 boroughs (ONS mid-2025, ORR 2025-26 Table 1595, DCMS September 2026). Every new download is pinned by size and SHA-256 in `scripts/geo/config.mjs`; two runs on one cache publish nothing new.
- **Departures from the plan above**, each also in the pass notes of §7: ORR 1410 joined by name, not TLC and position (no Table 6329); area names Medium height only (OS has no point for Bankside, Canary Wharf, Covent Garden, Chinatown); HMS Belfast and the Millennium Bridge left out (no OGL position); Somerset House flagged `OWNER REVIEW` in its row; the Thames Path drawn z12–14 only (77 % of its riverside vertices within 30 m of the OS edge); bars 1 px taller and diamonds 9–11 px; the legend splits DLR and Tram and adds "More than one kind of train"; T1 marks always drawn, names optional; T2 names under the A-road names at z14 only, back above the street names from z15 (final check: at z15 Oxford Circus, Tottenham Court Road and Leicester Square had lost their names to `Oxford Street` and `Charing Cross Road`); the tour card docks at the bottom of the window on narrow maps; the methodology sheet's Escape priority is above everything (a modal); no bulk loading in the service panel (Q-11 (c)).
- **Not built:** §8's hiding of an OS street name equal to a landmark's within 120 m (`labelsToHide.ts`); the halo's own on/off timing (the whole L-2c start view costs +0.04 s, under the 50 ms the halo was allowed); `Check all questions` (Q-11).
- **Measured (final stage).** App JS 205.7 KB gzip by the L-2 §12 reading (L-2a 180.7; budget 250; the allowance of +25 KB is used in full), of which 177.8 KB is parsed before the first map (`index` and its static chunks; L-2a 167.1); the new panels load on first use. First view of all London 204.5 KB by the build's check, 209.5 KB on a gzip server (L-2a 205.2 on the same server; budget 400). First map on the Fast 4G / 4× CPU profile, L-2a and L-2c builds interleaved on one machine, five runs each, median: basemap requests done 2.33 s → 2.37 s, map idle 2.86 s → 2.90 s, so about +0.04 s; on L-2a's own measure (2.34 s) that is about 2.38 s, within 2.5 s. Staging stand-in (Rack-like MIME table, nosniff, CSP, HTTP Range, AI check 55-44 beside it): 58 of 58. The L-2a regression suites, adapted only where L-2c changed what they expect (the new Display rows and URL tokens, renamed station layers, the ring words, the yellow lines replaced by the caption clause, the new layer stack; each adaptation commented in its script): 713 of 713 on the dev server (13 suites) and 439 of 439 on the production build with the CSP (9 suites). L-2c feature checks 64 of 64 and fix checks 52 of 53 on the production build (the one failure: Carnaby Street unnamed at z16, a known gap). Code: typecheck, lint, format and build clean, unit tests 34 of 34, geo tests 14 of 14, `eslint.config.js` unchanged.
- **Screens:** `london-releases/L-2c-screens/` (54 PNG and `manifest.json`; the three ring variants side by side for Q-14).

L-2c is "make the map itself richer and finish what we can on today's data". The owner, 30 Nov 2026 (shortened): show boroughs or districts clearly; show the main rail and Tube stations; show people's main walking routes somehow; bridges, museums, gardens and parks, Covent Garden and the theatres as pictograms on request; for each Neighbourhood, two or three lines on residents and visitors; plus the items agreed earlier (rings, service panel, tour, Agreement Lens, Also named, concentration, methodology, basemap fixes); «если ты посчитаешь что нужно визуально сделать карту лучше … на твое усмотрение».

This is the one document L-2c is built from. **`docs/L-2-spec.md` (L-2a, Revision 4) and `docs/L-1-spec.md` stay binding for everything this document does not change.** Where they differ, this one wins, and §1.3 lists every such place.

**Sources, in order of authority**

1. Backend contract 1.7.0: `ai-connect/zeroeight-api-air-v1-contract-1.7.0-202611231000.txt`, cited as `c7:LINE`. It differs from 1.6.0 only by `/facts` and `/fact_checkings` (182 diff lines, all in those two resources and the version line), so every endpoint the map reads is unchanged. **No new contract in L-2c.**
2. TZ: `ai-connect/London-Through-AI-Eyes-TZ.md`, cited as `t:LINE`; §18.11 overrides §18, which overrides §17, which overrides §1–16; the owner's decisions of 18 Nov at the end override all.
3. The owner's request of 30 Nov 2026 (above) and earlier owner decisions (L-2 spec §11).
4. The lead's L-2c decisions in this document, each reversible and listed in §8.
5. `docs/L-2-spec.md` (cited `L2 §N`) and `docs/L-1-spec.md` (`L1 §N`).
6. The hackathon report `docs/ideas-hackathon-2026-11-21.md` (cited `H §N`): its jury rules are binding wherever L-2c builds one of its ideas (I1, I2, I19, I31).

**Markers used below** (as in L-2)

- `PROPOSED` marks words or a style no earlier document gives: marked `PROPOSED (needs owner)` in `src/copy/en.ts` or next to its constant, and listed in §6.
- `Q-N` is an owner question of L-2c (§7). Only real decisions are asked: licences beyond the OS/ONS pair and choices between honest options. Styles are shown on screenshots instead (§8).
- `B-N` is a backend question (§12); `O-N`, `R-N`, `map-3` are L-2 items.
- `[P1]`…`[P6]` name the phase of §9 that builds a thing.
- Effort: **S** ≤ 1 day, **M** 1–3 days, **L** more than 3 days, for one builder, checks included.

---

## 0. Summary for the owner (по-русски)

1. **Что появится на карте.** Чётче видны боро (граница плотнее, названия крупнее и дольше при приближении), названия районов OS (Soho, Mayfair) на z12–14. Станции получают значки по виду транспорта (ж/д, метро, DLR и трамвай), крупнее — 13 лондонских вокзалов и большие пересадочные узлы. Мосты через Темзу прорисованы, у парков больше названий.
2. **Пешие маршруты.** Честно можно показать только два слоя: официальную тропу Thames Path (Natural England) и улицы, которые OS помечает как Shared Use Carriageway (в основном пешеходные или общие для людей и машин; сколько таких улиц в центре, покажет сборка, и если мало, остаётся только Thames Path). Подпись: «Где можно пройти, а не сколько людей ходит». Данных о том, где люди ходят на самом деле, в открытом доступе нет: счётчики пешеходов закрыты или платные.
3. **«Places to know».** Тумблер (по умолчанию выключен): пиктограммы музеев, театров (Ковент-Гарден, Вест-Энд, South Bank), мостов, Royal Parks и рынков. Источники: Historic England и OS, плюс короткий открытый список у нас в репозитории (около 70 строк, у каждой ссылка на реестр).
4. **Район (Neighbourhood).** Под выбранным районом 2–3 строки: «Здесь живёт около {N} человек (ONS, mid-2025)» и «Поездки по ж/д на станции района и с них: около {M} млн в год, примерно {D} в день в среднем (ORR, 2025–26; метро не входит)». Это поездки, а не люди и не туристы. Для Camden исследование дало порядок 216 700 жителей и около 202 млн поездок в год; это пример формы, на экране будут только числа из файлов ONS и ORR, которые сборка проверит. Строки появятся, только если район из выпадающего списка совпадает по названию с боро (Q-8); что лежит в списке районов на проде, пока не знаем (вопрос бэкенду B-16).
5. **Невозможно честно:** число туристов по районам за день, неделю или месяц. Свежих открытых данных нет: у GLA есть только старые оценки по боро (поездки туристов 2004–07, «дневное население» с туристами 2014, траты туристов около 2007–09), а дневной трафик есть только у BT/O2/Mastercard, и только для советов районов. Так и пишем: «No current open data on tourists by borough». Линии метро разными стилями тоже нельзя без данных TfL (у них своя лицензия). Офисы и бизнес-центры: открытого набора OGL мы не нашли, поэтому в L-2c их нет; ориентиром служат названия районов OS (City, Canary Wharf).
6. **На нынешних данных:** кольца пешей доступности в своём цвете на каждый радиус с подписью «6 min walk» (3 варианта цветов на выбор, в сборке вариант 1), служебная панель рядом с Sign out вместо жёлтых строк, экскурсия «Take a 2-minute tour», «Where models disagree», «Also named», строка о том, насколько ответы сходятся, страница «How we count», исправление названий улиц OS («William IV Street»).
7. **Лицензии.** Всё по OGL v3. Сейчас у нас подписаны OS и ONS; новые OGL-издатели — Natural England, Historic England, ORR, DfT (NaPTAN), DCMS — каждый добавляет строку подписи (Q-1). TfL, Wikidata, OpenStreetMap и данные с лицензией CC BY не используем.
8. **Риски.** Мало данных на проде (17 ориентиров, 76 вопросов, Claude не отвечает): многие сравнения покажут «Not enough answers yet», и это честно. Бюджет первой карты почти выбран (2,34 из 2,5 с): новые слои грузятся только при приближении или по тумблеру. Кэша OS на диске нет, его надо скачать заново (около 1,3 ГБ).
9. **Объём.** Около 27 рабочих дней на одного сборщика вместе с проверками: L-2c.1 около 15, L-2c.2 около 12 (§1.1). Это больше любой прошлой сборки, поэтому делить на две части стоит.
10. **Нужны ваши решения:** 14 вопросов в §7. Два из них меняют то, что вы уже видели: Gemini по правилу жюри не входит в сравнение моделей, пока нет ответа юриста (Q-12); служебную панель увидит любой вошедший аккаунт, в том числе клиенты AI check, если такие входят на карту (Q-10). Первую часть (L-2c.1: кольца, панель, тур, сравнения, методика, исправления подложки, боро, значки станций) можно начинать после Q-3, Q-10, Q-11 и Q-13. Вторая часть (L-2c.2: районы OS, пешие маршруты, «Places to know», строки о районе) ждёт Q-1 и Q-5–Q-9.

---

## 0.1 Ground rules (what L-2c adds or changes)

L2 §0 applies unchanged: contract first; a separate project; requests only to `/api/air/v1/*` and `/ai-connect/*`; nothing stored in the browser except the `air_jwt` cookie; the CSP; British English, no Oxford comma; L1 §8 (no demo, mock, sample or fallback AI data); L1 §9.3–§9.4 (one job per file, every string in `en.ts`, contract field names only in `api/mapAdapter.ts` and `api/endpoints.ts`, URL changes only through `state/urlActions.ts` and `drawerActions.ts`, no lint rule weakened).

- **Contract version.** The app declares 1.7.0: a new constant `CONTRACT_VERSION = '1.7.0'` in `src/config.ts` (none exists today), shown in the service panel (§4.2); header comments that say 1.6.0 are updated where they describe the contract in force. No 1.7.0 endpoint is called (`/facts` and `/fact_checkings` are AI check's, not the map's).
- **AI data vs map context.** AI data (points, questions, answers, mentions) comes only from the contract. Everything new on the base map and every Neighbourhood fact (§3) is **map context**: static open data baked at build time by `scripts/geo`, served from `/ai-connect/london/geo/`, never mixed into AI counts and never presented as AI data.
- **Build-time downloads, new.** All at build time only, each checked by size and SHA-256 recorded in `scripts/geo/config.mjs`, cached under `GEO_CACHE`; the browser never contacts them:
  - Natural England National Trails (Thames Path), data.gov.uk dataset `national-trails-england3` [Q-1];
  - Historic England listed buildings and registered parks and gardens, via GOV.UK Planning Data (`listed-building`, `park-and-garden`), by cited list entry number only [Q-1];
  - ORR Estimates of station usage 2025-26, Tables 1410 and 1595 (CSV; both listed on the release page, 30 Nov 2026). Table 6329, named by the stations lens for station positions, is **not** on that page: P0 confirms where it lives or takes positions from 1410 / OS instead [Q-1];
  - DfT NaPTAN access nodes, area 940 (CSV) [Q-1];
  - ONS mid-year estimates mid-2025 by local authority (Nomis `NM_2002_1`) — ONS is already credited;
  - DCMS museums and galleries monthly visits (ODS) [Q-1, Q-9];
  - one more layer, `ImportantBuilding`, from the OS OpenMap Local zips the build already downloads.
- **OS cache.** The ~1.3 GB OS cache of L-1/L-2a is not on disk and `GEO_CACHE` is set nowhere. P1 re-downloads it (the build's own downloader and checksums, `scripts/geo/README.md`); the OS release must stay **2026-10** so the existing archive and the new one differ only by L-2c's changes. If OS has published a newer release, the build pins 2026-10 if still downloadable, else records the new release in `ATTRIBUTION.md` and the release notes.
- **Requests and storage.** Unchanged allowlist. New static files under `/ai-connect/london/geo/`: `london-<sha8>.pmtiles` (new hash), `stations.geojson` (rebuilt), `area-labels.geojson`, `sights.geojson`, `walks.geojson` (fallback only, see §2.3), `borough-facts.json`; `manifest.json` gains `builtAt`. New UI state (tour step, open panel, open methodology sheet) lives in component memory, like About (L1 O-31); the two new layer toggles live in the URL (§6.1).
- **Credits.** The two existing lines stay exactly. Extra source lines appear only while the layer that uses them is drawn (§5.4), so the credit stays short.
- **Honesty rules (H §2, TZ 18.5), binding on every new line:** fractions, never percentages; comparisons only from 24 answers per side (`COMPARE_MIN`, `src/lib/sampleRules.ts:9`), otherwise `Not enough answers yet`; never "best", "top", "pick", "popular", "busy", "footfall" or "visitors" for a proxy; source and period on every context number; no hand-typed numbers in tour or methodology text; **no rule that changes what the map draws stays hidden**: every threshold that makes a mark bigger or smaller is named in `How we count` (§4.7).
- **Jury rule on Gemini (H §2 I19), binding:** Gemini is not put in any model comparison (Agreement Lens, the tour's agreement stop) until the owner reports the lawyer's answer (Q-12). Its answers still count wherever they count today.

---

## 1. Scope of L-2c

### 1.1 In L-2c

| # | Item | Data | Section | Effort | Blocked by |
|---|---|---|---|---|---|
| A1 | Boroughs clearer; OS area names at z12–14 | ONS LAD (have), OS NamedPlace (have) | §2.1 | M | area names: Q-5 |
| A2 | Station symbols by mode and tier | OS CLASSIFICATION (have), terminals list, ORR, NaPTAN | §2.2 | M | Q-3; ORR/NaPTAN: Q-1, Q-4 |
| A3 | `Walks`: Thames Path and shared-use streets | Natural England (new), OS Open Roads (have) | §2.3 | M | Q-1, Q-6 |
| A4 | `Places to know`: museums, theatres, bridges, parks, markets; bridge decks drawn | Historic England (new), OS ImportantBuilding (have), curated CSV | §2.4 | L | Q-1, Q-7 |
| A5 | Visual refresh: palette, type, density | tokens | §2.5 | S | — |
| A6 | Basemap fixes: OS name capitals, L-2 §11 style items | OS names (have) | §2.6 | S | — |
| B | Neighbourhood facts, 2–3 lines | ONS, ORR 1595, DCMS | §3 | M | Q-1, Q-8, Q-9 |
| C1 | Rings: colour per radius, `6 min walk`, larger words; 3 palettes | `/points` | §4.1 | S | — (palette choice Q-14 after screenshots) |
| C2 | Service panel next to `Sign out`; the yellow lines leave the drawer | query cache, loaded chains, `/llms`, `/points` | §4.2 | M | Q-10, Q-11 |
| C3 | Guided Tour `Take a 2-minute tour` | loaded chains | §4.3 | M | Q-13 (stops) |
| C4 | `Where models disagree` (Agreement Lens) | loaded chain, mentions | §4.4 | M | Q-12 |
| C5 | `Also named` in a place row | loaded chain, mentions | §4.5 | S | — |
| C6 | Concentration line | loaded chain, mentions | §4.6 | S | — |
| C7 | `How we count` sheet | text | §4.7 | S | — |

Recommended split, if the owner wants something on staging sooner: **L-2c.1** = C1–C7, A5, A6, A1 (boroughs part) and A2 (after Q-3, with the terminals list only); **L-2c.2** = A1 area names, A2 with ORR/NaPTAN, A3, A4, B, once Q-1 and Q-5–Q-9 are answered. One geo rebuild serves each part.

**Total effort (lead's estimate, one builder, checks included):** about 27 working days. L-2c.1 ≈ 15 (C1 1, C2 3, C3 2, C4 2, C5 1, C6 0.5, C7 0.5, A5 1, A6 0.5, A1 boroughs 1, A2 terminals-only 2, P0 cache 0.5, P6 checks 1); L-2c.2 ≈ 12 (A1 area names 1, A2 ORR/NaPTAN 1, A3 2, A4 4.5, B 2, P6 checks 1.5). This is the largest release so far; the split is the recommendation, not an option. If time runs short, cut in this order: A4 Tier B, the DCMS line (B), `Check analysis too` (C2), A3's shared streets.

### 1.2 Out of L-2c (needs the contract, the backend or a licence decision)

| Item | What it needs | Refs |
|---|---|---|
| Tube, Overground, Elizabeth line, DLR lines drawn in different styles; line names | Line identity: TfL route data under the TfL licence (Q-2) or OSM (forbidden). OS track has only Multi/Single Track | t:337, t:1554; O-15 |
| Busy Tube-only stations ranked by real counts (Oxford Circus, Bank) | TfL Annual Counts (TfL licence, Q-2); L-2c only uses the NaPTAN platform count for T2 size, stated as such in `How we count`, never as a count of people | — |
| Tourists or visitors per borough per day, week or month | No current open data found. Older GLA borough series exist and were rejected as too old to sit beside 2025 figures: "Tourism Trips, Borough" (2004–07), "Daytime Population, Borough" (tourists as a component, discontinued after 2014, London Datastore login, licence not verified), "Tourism Spend Estimates" (about 2007–09, £ only). Daily data is commercial BT/O2/Mastercard, borough members only | H §1 |
| Where people actually walk ("footfall", "main routes") | No open street-level footfall (BID counters and the GLA High Streets Data Service are closed; Spend Insights is All Rights Reserved) | H §1 |
| Walk London routes (Jubilee Walkway, Capital Ring, LOOP, Jubilee Greenway, Green Chain) | No open geometry: TfL PDFs only; OSM excluded (Q-2) | — |
| Editorial neighbourhood outlines (`Neighbourhood outlines`, `hoods` row) | №7 (polygons drawn in the admin, t:§18.11.2) | t:388-393 |
| Neighbourhood facts for a district that is not a borough | B-16 (GSS code or polygon on `/districts`) | L2 §10 |
| Place dots, lines to places, `How near is near`, `Where AI points` cells | №1, №3 | L2 §1.2 |
| "Coffee answers" by category in the concentration line | Question category in the contract (1.7.0 has none) | H §2 I2 |
| Merging duplicate places (Monmouth / Monmouth Coffee Company) | Backend place merging | H §2 I1 |
| Service panel "visible only to us" enforced | A role or admin flag in `air_jwt` or the contract (B-18) | — |
| A city-wide problem count without a click | A backend summary endpoint (B-19); per-landmark loading is the TZ rule (t:1216) | t:1216 |
| Answer Replay, Map \| List, phone layout, print/PNG, Copy link, Legend | L-3 by the owner's list | L2 §1.2 |
| Business districts / office clusters | No OGL dataset checked; the Central Activities Zone boundary's licence is not verified. Area names (Canary Wharf, City) cover orientation | — |
| Census 2021 workday population | Lockdown census (City ×10 vs ×48 in 2011); the hackathon jury ruled it out | H §2 I23 |

### 1.3 Deviations from the TZ and earlier specs, decided for L-2c

| Earlier text says | L-2c does | Why |
|---|---|---|
| Station names text only, no symbol (L2 Revision 3 R-3, §3.9) | Neutral bar and diamond symbols by mode, three tiers (§2.2) | The owner asks for stations on the map (30 Nov); Q-3 confirms the reversal. Bars and diamonds avoid every shape already taken: plaque squares (t:357), not-asked circles, L-2b place marks (circle, square, empty circle) |
| OS district names no (L2 O-45, §1.2) | OS `Populated Place` names at z12–14 in the TZ's neighbourhood label style, no outlines (§2.1) | The owner asks for districts; Q-5. They are OS names, never presented as our neighbourhoods |
| Borough border 0.5 px `--base-line`, labels z9–11 only (t:333, L2 §3.9 rows 2, 13) | 1 px darker border with a soft inner halo to z12, labels to z13 (§2.1) | "Show boroughs clearly" (owner) |
| Only three named parks (t:335; `basemap.ts:61` `NAMED_PARKS`) | Park names by area rank and zoom (§2.5) | Orientation; the 179 names are already built |
| Ring words `≈ 3 / 6 / 12 / 25 min`, one colour (L2 §2.9, O-39) | `3 min walk` … `25 min walk`, one colour and dash per radius, 12 px Medium (§4.1) | The owner's words of 30 Nov, without `≈`; the straight-line rule stays in the Display line |
| Failed answers as yellow lines in the drawer (t:285, t:1507; L1 O-25) | One neutral clause in the caption; the detail in the service panel (§4.2) | The owner, 30 Nov: panel "instead of the yellow lines". The count still shows where the numbers are, so nothing is hidden |
| Layer tokens = the TZ list (t:306) | Two tokens more: `walks`, `sights` (§6.1) | New layers need a URL state like the others; the TZ list predates them |
| `How we count` is a separate page with 12 sections (t:787-800) | A sheet in the SPA, short text, 5 sections (§4.7) | The owner: «пока просто кратко описать сам процесс». No second HTML entry |
| Per-landmark loading only (t:1216) | An explicit admin `Check all questions` button in the service panel (§4.2) | Q-11; never automatic |
| Walking routes "not in the MVP" (t:418) | A context layer of the Thames Path and shared-use streets; no routing from landmark to place (§2.3) | Q-6 confirms; rings stay straight-line |

---

## 2. The map itself (A)

### 2.1 Boroughs and area names (A1) [P1, P2] · M

**What the user sees**

- Borough borders read as a structure at city zoom: z9–12 a 1 px line in `--borough-line` (new, PROPOSED `#b8ad98`, 2.0:1 on `--bg`; today's `--base-line` is 1.5:1, so the line alone is only a small step: the halo does most of the work. The screenshots also show `#a39782`, 2.55:1, as the stronger option, §8) with a soft inner halo (`line-width` 6, `line-blur` 4, `line-offset` 3, `--borough-line` at 12 %; the TZ's neighbourhood-halo technique, t:390, at half its strength); z13 → 0.75 px; z14+ 0.5 px `--base-line` as today. No fill (t:333: fill would fight the future `Where AI points` cells).
- Borough names: uppercase, Noto Sans Medium, letter-spacing 0.08 em (t:1486), `--ink-3`; 11 px at z9, 12 px at z10–11, 11 px at opacity 0.6 at z12, gone from z13 (today gone from z12, `CITY_LEVEL_END_ZOOM`, `basemap.ts:57`). A new constant `BOROUGH_LABELS_END_ZOOM = 13`; `CITY_LEVEL_END_ZOOM` keeps its other uses.
- **Area names (Q-5):** OS OpenMap Local `NamedPlace`, classification `Populated Place` (Soho, Mayfair, Bloomsbury, Holborn, Bankside, Canary Wharf…), drawn in the TZ's neighbourhood label style without outlines (t:391-392): uppercase Noto Sans Medium, letter-spacing 0.12 em, `--hood-label` with a 1.5 px `--hood-label-halo`; z12 11 px at 0.7, z13 13 px at 0.9, z14 12 px at 0.5, gone from z15 (t:§18.11.2 table). `text-optional`, the lowest `symbol-sort-key` of all labels, under station and street labels; deduplicated per name within 1 km like water names (L2 §3.5); a name never shown twice on one 1600×984 screen (the water-label rule, `scripts/geo/lib/label-zooms.mjs`).
- **Selected borough (only if Q-8 = name match):** when the Neighbourhood dropdown's choice matches a borough, its outline is drawn 2 px `--hood-selected` with a 6 % `--hood-hover` fill (t:392's selected style) to z17. No outline otherwise.

**Data and licence.** ONS LAD boundaries and OS NamedPlace: already downloaded and credited. No attribution change. OS lacks some names people use (Covent Garden, Chinatown, L2 §1.2); L-2c adds **no** hand-written area names (Covent Garden is marked by `Places to know`, §2.4).

**Honesty.** Display explanation (PROPOSED): `display.explain.boroughs` = `Borough borders and names, with area names from Ordnance Survey when you zoom in.` Area names are never called neighbourhoods and are not the `/districts` list.

**Where in code**

| File | Change |
|---|---|
| `scripts/geo/layers/area-labels.mjs` (new) | Read `NamedPlace` (layer already in `config.mjs:110-114`), keep `Populated Place`, merge per name within 1 km, write `area-labels.geojson` (`name`, `minzoom`) |
| `scripts/geo/config.mjs` | `OUTPUTS['area-labels']`; **not** in `ARCHIVE.startFiles` (`:325`): loaded on the first zoom ≥ 12 like `roads-b` (`basemapSimple.ts:30-41` pattern) |
| `src/map/style/basemap.ts:175-178, 308-323` | Border widths by zoom, halo layer `boroughs-halo`, `BOROUGH_LABELS_END_ZOOM`, label sizes |
| `src/map/style/areaLabels.ts` (new) | Source and layer `area-labels` |
| `src/map/style/basemapTiled.ts:80-101` | Order: `boroughs-halo` under `boroughs-line`; `area-labels` under `water-labels` |
| `src/map/style/layerGroups.ts` | `boroughs-halo`, `area-labels` join the `boroughs` group |
| `src/styles/tokens.css`, `src/map/style/tokens.ts` | `--borough-line` and its `MapTokens` field |

**Done-checks.** At z10 the 33 boroughs read without zooming in at 1440×900; at z12 borough names fade and area names start; at z15 no area names; no area name overlaps a plaque label (they lose every collision); signed out the same.

### 2.2 Stations by mode and importance (A2) [P1, P2] · M

**What the user sees**

- A small neutral symbol beside each station name. **No TfL colours, no roundel, no National Rail double arrow, no Johnston-like type** (TfL brand terms; O-15). Shapes (all `--ink-2`, with a 1 px `--surface` halo so they sit cleanly on track):
  - National Rail, Overground and Elizabeth line (`Railway Station`): a **filled bar**;
  - Underground: an **outlined bar** (1.25 px stroke, `--surface` inside);
  - DLR and tram (`Light Rapid Transit Station`): an **outlined diamond**; with NaPTAN (Q-1) a **filled diamond** for tram;
  - two or more modes: a filled bar over an outlined bar (a short stack).
- Three tiers (PROPOSED sizes; +2 px from z16):

| Tier | Which stations | Symbol | Label | Symbol from | Label from |
|---|---|---|---|---|---|
| T1 | The 13 London terminals (Q-4): Cannon Street, Charing Cross, Euston, Fenchurch Street, King's Cross, Liverpool Street, London Bridge, Marylebone, Moorgate, Paddington, St Pancras International, Victoria, Waterloo | bar 12×5 px | Noto Sans SemiBold 12, `--ink-2` | z11 | z12 |
| T2 | Two or more modes; or ≥ 10 million rail entries and exits a year (ORR 2025-26, 34 stations in London); or ≥ 4 Tube platforms in NaPTAN (41 stations; a fact about the station's size, **not** a count of people, and named as such in `How we count`) | bar 10×4 px | Medium 11, `--ink-2` | z12 | z12 |
| T3 | Every other station | bar 8×3 px | Regular 11, `--ink-3` (today's style) | z13 | z14 |

- One symbol layer with icon and text per tier: `text-optional: true` (a colliding label drops, the symbol stays), `symbol-sort-key` by tier, `icon-allow-overlap: false`.
- **Complexes:** one label at z12–13 for King's Cross / St Pancras / King's Cross St Pancras, Bank / Monument, Waterloo / Waterloo East (an editorial table of three rows in `config.mjs`); every point labelled from z15.
- **Names:** OS line suffixes stripped for display (`Edgware Road Bakerloo Line` → `Edgware Road`); the T1 prefix `London ` dropped where OS uses it (`London Marylebone` → `Marylebone`), never inside a name (`London Bridge`, `London Fields` stay). The build prints every changed name for review.
- **Hide rule (L2 §3.10)** now hides symbol and label together. map-3 resolved as option (b) (§8): at z12–13 the interchange tiers use only the 120 m same-spot rule.
- **Rail track** unchanged: one neutral style, tunnels dashed from z12 (L2 R-6). Lines by mode are out (§1.2).
- **Display:** the `Tube & rail` row gains a three-item legend drawn with the same icons (`■ Rail · □ Tube · ◇ DLR & tram` as bar/bar/diamond, PROPOSED words `Rail`, `Tube`, `DLR & tram`) and the line `display.explain.rail` = `Rail and Tube lines and stations. Bigger marks: London terminals, stations with more than one kind of train, and large stations (see How we count).` (PROPOSED). Never "busy": the T2 rules mix a real rail count that leaves out the Tube with a platform count that is not a count of people.

**Data and licence**

| Source | Licence | Gives | Attribution change |
|---|---|---|---|
| OS OpenMap Local `RailwayStation.CLASSIFICA` (already read, `stations.mjs:26-29`, then dropped) | OGL v3, credited | mode of all 723 stations (6 values, verified code list) | none |
| Terminals list in `config.mjs` | facts (editorial list, documented in `How we count`) | T1 | none |
| ORR Estimates of station usage 2025-26, Table 1410 (released 19 Nov 2026; Table 6329 not found on the release page, see §0.1) | OGL v3 (the statement is in ORR's station usage release PDFs; read in the 2024-25 PDF on 30 Nov 2026, the 2025-26 PDF to be read in P0) | T2 rail threshold; joined by TLC and position (≤ 250 m) | `Contains ORR data © Crown copyright 2026.` while `rail` is on [Q-1] |
| DfT NaPTAN, area 940 (`9400ZZLU`, `ZZDL`, `ZZCR`, `ZZAL`) | OGL v3 (verified) | DLR vs tram split; Tube platform count for T2 (stated in `How we count`) | `Contains DfT NaPTAN data.` while `rail` is on [Q-1] |

Without Q-1, T2 = "two or more modes" only and DLR and tram share one diamond. **No ORR or NaPTAN number is ever shown on the map in L-2c.**

**Where in code**

| File | Change |
|---|---|
| `scripts/geo/layers/stations.mjs:36-41, 50-57` | Keep `modes` (`rail`, `underground`, `dlr`, `tram`, `lrt` when unsplit), write `tier` (1–3) and `display` (the cleaned name) instead of only `interchange`; ORR and NaPTAN joins in `scripts/geo/lib/station-tiers.mjs` (new); the build fails if any T1 name is not found |
| `scripts/geo/config.mjs:55-60` (`OUTPUTS.stations`) | Properties `name`, `display`, `modes`, `tier`; `interchange` dropped; `STATIONS.terminals`, `STATIONS.complexes`, `STATIONS.orrMinEntriesExits = 10_000_000` |
| `src/map/style/stations.ts:16-72` | Three tier layers (`station-t1`, `station-t2`, `station-t3`) with icon and text; `StationProperties` (`:31-34`) updated |
| `src/map/icons/shapes.ts:5-11`, `registerIcons.ts` | New `IconName`s: `station-rail-{1,2,3}`, `station-tube-{1,2,3}`, `station-lrt-{1,2,3}`, `station-tram-{1,2,3}`, `station-multi-{1,2,3}`: SVG data URLs, CSP-safe as today |
| `src/map/useStationLabels.ts:22-40`, `src/map/stationsToHide.ts:10-14` | Filter all three tier layers; map-3 option (b) |
| `src/map/style/layerGroups.ts` | The three layers in the `rail` group |
| `src/features/display/DisplaySample.tsx`, `displayRows.ts`, `src/copy/en.ts` | Legend items and line |

`stations.geojson` stays in `startFiles`; growth about 15 KB raw, under 4 KB gzip (check in §10).

**Done-checks.** Liverpool Street, Waterloo and Paddington show T1 bars from z11 and names from z12; Oxford Circus (Tube only) shows T2 only if NaPTAN is in, else T3; Clapham Junction T2 via ORR; one label for King's Cross St Pancras at z12–13, three from z15; `Edgware Road` twice (two real stations), no line suffix anywhere; a landmark station hides both symbol and label; no circle or square among station symbols.

### 2.3 Walks (A3) [P1, P2] · M

**What the user sees** (Q-6)

- A Display row `Walks` (PROPOSED) in `Base map`, **on by default**, signed out too.
- **Thames Path (National Trail):** a soft dashed line, 1.5 px `--walk` (new, PROPOSED `#8a7a5c`, a warm ink, 3.7:1 on `--bg`), dash `[4, 3]`, from z12; the words `Thames Path` along the line from z13 (Noto Sans Regular 11, `--ink-3`, halo, `symbol-spacing` 400 px).
- **Shared-use streets:** OS Open Roads links with `formOfWay = 'Shared Use Carriageway'`: a 4 px warm casing in `--walk` at 25 % under the street line, from z14. OS pages word the value two ways (re-checked 30 Nov 2026): "altered for use principally by pedestrians, but may also provide some access for certain types of vehicles" (Open Roads) and "little or no physical separation between vehicles and pedestrians" (OS NGD). So it covers both pedestrianised streets and shared-space streets such as Exhibition Road, and some fully car-free streets may be missing from Open Roads altogether. The words must not promise "pedestrian only".
- Explanation (PROPOSED): `The Thames Path National Trail and streets Ordnance Survey marks as shared with, or mainly for, people on foot. Where you can walk, not how many people do.` Legend items: `Thames Path (National Trail)` · `Shared-use street`.
- Never "main", "busiest", "popular" or "footfall".

**Data and licence**

| Source | Licence | Gives | Attribution |
|---|---|---|---|
| Natural England, National Trails (England), FeatureServer item `6a67e9afbcb646549be437fbff12d6ed`, data.gov.uk `national-trails-england3` (updated 15 May 2026; Thames Path feature dated 2014-07-09) | OGL v3 (verified in the item's `licenseInfo`) | Thames Path: 5 polylines in the frame, 8,244 vertices over 344 km (generalised) | `© Natural England copyright. Contains Ordnance Survey data © Crown copyright and database right 2026.` while `walks` is on [Q-1] |
| OS Open Roads `RoadLink.formOfWay` (already cached) | OGL v3, credited | `shared: true` on links | none |

**Build checks.** Count shared-use links inside the central frame (Carnaby Street, Neal Street, James Street, Leicester Square are the spot checks). **If fewer than about 20 links fall in the central 4×4 km, drop the pedestrian-street half** and say so in the explanation (`The Thames Path National Trail.`). Check at z15 that the Thames Path follows both banks where it should and lies within 30 m of the OS river edge; if it strays further, draw it only to z14.

**Where in code**

| File | Change |
|---|---|
| `scripts/geo/layers/walks.mjs` (new) | Download (cached, checksummed), filter `Name = 'Thames Path'`, clip to the frame, write tile source `walks` (z12–15) and the fallback `walks.geojson` |
| `scripts/geo/layers/roads.mjs:86`, `streets.mjs:75` | Write `shared: true` like `tunnel` |
| `scripts/geo/config.mjs` | `TILES.layers.walks`; the `roads` schema gains `shared`; `ATTRIBUTION` entry for Natural England |
| `src/map/style/walks.ts` (new) | `walks-line`, `walks-labels`, `streets-shared` (under `roads-minor`) |
| `src/map/style/layerGroups.ts`, `src/state/layers.ts` | Token `walks`, group, Display row |

Fallback renderer: `walks.geojson` is fetched only when the token is on and the zoom is ≥ 12; no shared streets there (O-52 stays).

### 2.4 Places to know (A4) [P1, P2] · L

**What the user sees** (Q-7)

- A Display row `Places to know` (PROPOSED) in `Base map`, **off by default** («по запросу», the owner), visible signed out. When on, a chip row like `RingChips`: `Museums · Theatres · Bridges · Parks · Markets` (PROPOSED), all ticked; the last ticked chip unavailable (the ring-chip rule).
- **Pictograms:** five own line glyphs, 14 px, 1.25 px stroke in `--ink-3`, a 1.5 px `--bg` halo, **no container** (so never a plaque, never a circle or square place mark):
  - `sight-museum`: a pediment over three columns;
  - `sight-theatre`: a proscenium arch with a curtain swag (concert halls go here: Royal Albert Hall, Southbank Centre, Barbican, Wigmore Hall — the chip reads `Theatres`, its tooltip type `Theatre or concert hall`);
  - `sight-bridge`: an arch under a deck line;
  - `sight-park`: a round crown on a stem (a tree; no royal insignia);
  - `sight-market`: a scalloped awning over a counter.
- **Covent Garden, explicitly (the owner's example):** Tier A includes the Royal Opera House (theatre), the Covent Garden market building (market), Theatre Royal Drury Lane and the London Transport Museum (museum); each row's listing grade or reason is checked at curation, not assumed here. Done-check: at z15 over Covent Garden with `Places to know` on, these four marks and their names show, and the words `Covent Garden` are visible on the map through the market's name.
- **Tiers:** Tier A (~45 rows: DCMS-sponsored museums, Grade I/II* theatres plus the National Theatre and the Globe, the 12 central Thames bridges from Chelsea to Tower, the Royal Parks and Kew, 3–5 markets) icon from z12, label from z14; Tier B (other OS-named museums and galleries in the centre, other listed theatres, outer bridges) from z15.
- Labels Noto Sans Regular 11, `--ink-3`, halo; `text-optional`; below plaques, station and street labels.
- **Not clickable**, no drawer, not in the focus list. Hover or long-press shows a tooltip `{name} · {type}` (PROPOSED, types `Museum`, `Theatre or concert hall`, `Bridge`, `Park or garden`, `Market`).
- **No double naming:** a pictogram is hidden when an AI landmark from `/points` with the same normalised name (the L2 §3.10 normaliser) lies within 200 m (British Museum, Tower Bridge, Borough Market…). The AI plaque wins.
- Explanation (PROPOSED): `Museums, theatres, bridges, parks and markets from public registers (Historic England, Ordnance Survey) and a short list we keep in the open. Not from AI answers.`
- **Bridge decks, always drawn (with `Streets`):** where an OS road or rail link crosses the tidal Thames (the build already cuts the water at every bridge, `config.mjs` `WATER`), a 1 px `--base-line` casing either side of the deck from z13, so bridges read as bridges. Footbridges without an OS link (Millennium, Golden Jubilee) are drawn only by their pictogram.

**Data and licence**

| Source | Licence | Used for | Attribution |
|---|---|---|---|
| Historic England NHLE `listed-building`, via GOV.UK Planning Data (382,389 records; bulk updated 29 Nov 2026) | OGL v3 (verified on the Planning Data page; the HE terms page returned 403) | theatres, historic bridges, market buildings: point, grade, list entry | `© Historic England 2026. Contains Ordnance Survey data © Crown copyright and database right 2026.` while `sights` is on; "obtained on {date}" in `ATTRIBUTION.md` [Q-1] |
| Historic England `park-and-garden` | OGL v3 (verified) | Grade I/II* gardens, Royal Parks tag on our OS Greenspace parks | as above |
| OS OpenMap Local `ImportantBuilding` (`Museum`, `Art Gallery`) | OGL v3, credited | museum and gallery positions (polygon centroids on the building) | none |
| DCMS sponsored-museum list (from the monthly visits ODS) | OGL v3 (verified) | the inclusion reason "DCMS-sponsored"; no visit numbers on pictograms | `Contains DCMS data.` in `ATTRIBUTION.md` only (nothing DCMS drawn) [Q-1] |
| `scripts/geo/sights/sights.csv` (new, in the repo) | ours | names, kind, tier, the cited source id, a checkable inclusion reason | — |

`sights.csv` columns: `id, kind, display_name, register_name, source, reason, tier, checked_on, note`. `source` is `nhle:<list entry>`, `nhle-park:<entry>`, `oml-ib:<OS DISTNAME>`, `greenspace:<name>`, `crossing:<id>` or `hand`. `reason` is external and checkable (`Royal Park` against the schedule of The Royal Parks and Other Open Spaces Regulations 1997 on legislation.gov.uk, OGL, to be confirmed at curation; The Royal Parks' own website is not OGL and is not used): `DCMS-sponsored`, `Listed Grade I`, `Listed Grade II*`, `Royal Park`, `Registered park Grade I/II*`, `Thames crossing`, `Operating theatre (listed)`. Never "best", "main" or a count. The build resolves every position from its cited source and **fails** if an id disappears. Only `hand` rows carry coordinates (expected 5–8: Shakespeare's Globe, Bridge Theatre, @sohoplace, London Bridge, Millennium Bridge, Golden Jubilee Bridges), each placed on the OS building outline or water gap with a `note`. Display names are current public names (Young V&A, Museum of the Home, Tate Modern, His Majesty's Theatre). The tooltip stays `{name} · {type}`; `register_name` (OS `Tate Gallery of Modern Art`, for example) is kept in the file and listed in `ATTRIBUTION.md`, which `How we count` links to. Check before the build: whether the London Museum at Smithfield is open by the build date.

**Where in code**

| File | Change |
|---|---|
| `scripts/geo/layers/sights.mjs` (new), `scripts/geo/sights/sights.csv` (new), `scripts/geo/lib/planning-data.mjs` (new) | Fetch by list entry (cached), resolve, check, write `sights.geojson` (deferred file, not in the archive: about 80 points, under 10 KB) |
| `scripts/geo/layers/bridges.mjs` (new) | Road and rail links ∩ tidal-water gaps → tile source `bridges` (z13–15) |
| `scripts/geo/config.mjs:110-114` | Add `ImportantBuilding` to the OpenMap Local layers |
| `src/map/style/sights.ts` (new), `src/map/style/bridges.ts` (new) | Layers `sights` (one symbol layer, `icon-image` by `kind`, filter by ticked kinds), `bridge-casing` |
| `src/map/icons/shapes.ts` | The five `sight-*` glyphs |
| `src/map/useSights.ts` (new) | Fetch `sights.geojson` on the first switch-on (`api/client.getStaticJson`), apply the same-name rule against labelled landmarks, set the kind filter |
| `src/features/display/SightChips.tsx` (new) | The chip row |
| `src/state/layers.ts`, `urlSchema.ts` | Token `sights` (default off) and the parameter `sight` (§6.1) |

**Effort note.** Pipeline and icons about 1.5 days; name curation and current-name checks about 2 days. The CSV is reviewed by the owner before the build publishes it (PROPOSED list, §8).

### 2.5 Visual refresh (A5) [P2] · S

The lead's free hand («на твое усмотрение»), within direction A (quiet paper map): colour stays for AI data; the base gets more structure through weight, tone and type, not hue. All values PROPOSED, judged on screenshots (§8); contrast measured on `--bg #f6f1e7`.

| Change | From → to | Reason |
|---|---|---|
| `--park` | `#e6e4d2` → `#e2e4cc` | ΔE00 to `--bg` 5.1 → 7.8: parks read as parks at z9–12 without a strong green |
| `--map-park-label` (new) | `--ink-3` → `#5a6650` (4.7:1 on the new park, 5.4:1 on `--bg`) | Park names stop looking like station or area names (L2 R-3 review) |
| `--map-street-label` (O-33) | `#8f877a` (3.15:1) → `#736b5f` (4.67:1, AA) | Closes O-33; still lighter than water names (`#5a6a6f`, 5.0:1), so rivers keep outranking streets (O-49) |
| `--borough-line` (new) | — → `#b8ad98` (2.0:1) | §2.1 |
| `--walk` (new) | — → `#8a7a5c` | §2.3 |
| Ring tokens (new) | — → §4.1 variant 1 | §4.1 |
| Park labels | 3 names → by area: z11 ≥ 150 ha, z12 ≥ 40 ha, z13 ≥ 20 ha (all 179 in `park-labels.geojson`) plus Green Park and St James's Park by name (Registered Grade II* / I, under the 20 ha cut) | Orientation in the centre, where the landmarks are |
| Park label size | 11 px Regular → 11 px Medium at z11–12, Regular from z13 | Large parks anchor the city view |
| Landmark plaque label | 12 px (`landmarks.ts:70-92`), unchanged | Plaques must stay the strongest thing on the map |
| Station T1 labels | SemiBold 12 (§2.2) | A hierarchy the map lacks today: everything is Regular 11 |
| Label families | Noto Sans Regular, Medium, SemiBold only (no italics, t:855) | The glyph files already exist; no new font |
| Density at z12–13 | adds T1/T2 station marks, area names, park names | z12–13 is the emptiest band today (borough names gone, streets not yet named) |
| Density at z14+ | unchanged except shared-use streets and Tier A pictograms when switched on | Streets and buildings already fill it |

Not proposed: a dark theme (TZ: none), hue per borough (fights data colours), a coloured water body (blue is reserved for independent places, t:1515).

### 2.6 Basemap small fixes (A6) [P1, P2] · S

- **OS name capitals.** OS Open Roads `name1` writes roman numerals in title case (`Charles Ii Street`, `William Iv Street`, confirmed in `roads-b.geojson`) and `Mc` names without the inner capital (`Mcleod Road`). A pure normaliser `scripts/geo/lib/os-names.mjs` (new):
  - whole-word tokens `Ii, Iii, Iv, Vi, Vii, Viii, Ix, Xi, Xii` → upper case (`II`…`XII`); `V` and `X` alone are left as they are;
  - `Mc` + lower-case letter at a word start → `Mc` + capital (`McLeod`); `Mac` is never touched (Macclesfield);
  - applied in both `mapshaper -each` steps (`streets.mjs:75`, `roads.mjs:86`) and to station and area names;
  - the build prints every changed name and every name with a mid-name capital `Of`, `And`, `The`, `Upon` for review (not changed automatically).
  Never fixed at run time.
- **L-2 §11 style items:** the lead's proposed resolutions are in §8; each is one constant.

---

## 3. Neighbourhood facts (B) [P1, P5] · M

**What the user sees** (Q-8, Q-9), under the Neighbourhood dropdown in the left panel, only when the chosen district matches a London borough:

```
About {residents} people live here (ONS estimate, mid-2025).
Rail journeys to or from its stations: about {millionsYear} million a year,
roughly {perDay} a day on average (ORR, Apr 2025 – Mar 2026; Tube not included).
Visits to national museums here: {visits} in {month} (DCMS).      ← only where such museums exist (Q-9)
No current open data on tourists by borough.
```

(Placeholders only, so no example number can leak into code or copy. For scale, the research lens found about 216,700 residents and about 202 million rail journeys a year for Camden; the build recomputes both from the files and prints them for review. Every number on screen comes from `borough-facts.json`; none is typed by hand.)

- Words (PROPOSED): `facts.residents(n, period)`, `facts.rail(millionsYear, perDay, period)`, `facts.museums(n, month)`, `facts.noTourists`. 12/16 `--ink-3`; a `How we count` link after the last line (§4.7).
- Rounding: residents to the nearest 100 with `About`; rail journeys to the nearest million a year and the nearest 1,000 a day, with `about` and `on average`; museum visits to the nearest 1,000.
- No line at all for a district that does not match (the mock's `city`), for `Whole London`, or while the file has not loaded. A load failure writes one `console.warn` and shows nothing.

**Data and licence**

| Line | Source | Licence | Period | Notes |
|---|---|---|---|---|
| Residents | ONS mid-year estimates (Nomis `NM_2002_1`, geography E09, all ages, persons) | OGL v3, ONS already credited | mid-2025, released 29 Jul 2026 | checked: City of London 15,631, Westminster 212,367, Camden 216,658 |
| Rail journeys | ORR Table 1595, passenger journeys between local authorities, keyed by GSS code | OGL v3 (verified, release PDF) | Apr 2025–Mar 2026, released 19 Nov 2026 | sum of flows with either end in the borough, a flow inside one borough counted once; National Rail, Elizabeth line, Overground; no Tube; trips, not people; residents leaving included |
| Museum visits (Q-9) | DCMS monthly visits, each sponsored museum assigned to a borough by a hand list in `config.mjs` | OGL v3 (verified) | latest month (Sep 2026 at writing) | only DCMS-sponsored sites; not visitors to the borough. Some sponsors report a group total across several sites; such a row is assigned only if all its sites are in one borough, otherwise it is left out and the build lists it. A visit is a visit, not a person (one person can count many times) |

Attribution: the source is named in each line; `ATTRIBUTION.md` gains ORR and DCMS entries [Q-1]. No on-map credit change (the lines carry their own sources).

**Linking a district to a borough (Q-8).** `/districts` carries only `id` and `title` (c7: `air_districts`; B-16 open). Until B-16 adds the GSS code, the app matches the title to the 33 ONS LAD names: exact after trimming, case-insensitive, `&` ↔ `and`; no aliases and no fuzzy match (so the mock's `city` matches nothing). The match runs in a pure `src/features/filters/boroughOfDistrict.ts` (new); when B-16 lands, only that file changes.

**Not shown, by design:** tourists or visitors per borough (no current open data); Census 2021 workday population (lockdown; jury rule); the GLA 2004–07 tourism trips, the GLA 2014 daytime population and the GLA tourism spend estimates (too old, §1.2); any "busy" or "footfall" word.

**Where in code**

| File | Change |
|---|---|
| `scripts/geo/layers/borough-facts.mjs` (new) | Fetch ONS, ORR 1595, DCMS (cached, checksummed); write `borough-facts.json` keyed by E09 code: `{ name, residents, residentsPeriod, railJourneys, railPeriod, museums?: { visits, month } }`; fail if any of the 33 codes lacks residents or rail |
| `src/api/queries/boroughFacts.ts` (new) | `getStaticJson` of the file on the first choice of a district (TanStack memory cache, no persister) |
| `src/features/filters/NeighbourhoodFacts.tsx` + `.module.css` (new), `Neighbourhood.tsx` | The lines under the dropdown |
| `src/features/filters/boroughOfDistrict.ts` (new) | The match |
| `src/copy/en.ts` | The `facts` block |

**Done-checks.** Camden, Westminster, City of London show their lines with sources; the mock's `city` shows none; `Whole London` none; with the file renamed, no lines and one warning; no line says visitors, tourists (except `No current open data on tourists by borough.`), busy or footfall.

---

## 4. Features on today's data (C)

All of C uses only what the contract already gives and what the session has loaded. Thresholds from `src/lib/sampleRules.ts` (`SMALL_SAMPLE = 12`, `COMPARE_MIN = 24`). The shared groundwork: `summarisePlaces` (`src/features/landmark/model/summary.ts:60-75`) returns its `analysed` list (answers with mentions) as a new field, so C4–C6 are pure functions over it in `src/features/landmark/model/agreement.ts` (new), each with a small unit test (pure functions only; no heavy UI tests before the first result).

### 4.1 Walking-distance rings, more visible (C1) [P2] · S

**What the user sees**

- Each radius in its own colour and dash; words along the ring in the same colour: `3 min walk`, `6 min walk`, `12 min walk`, `25 min walk` (the owner's form, 30 Nov; t:414's numbers; non-breaking spaces). No `≈` (the glyph stays in the map fonts).
- Line 1.5 px at opacity 0.9 (was 1 px at 0.5); words at full opacity (the 4.9:1 contrast holds only there: the 2 km colour at 0.9 is 4.1:1), Noto Sans **Medium 12** (was Regular 11), 1.5 px `--bg` halo, along the line every 320 px as before; `RINGS_MIN_ZOOM` 13 unchanged.
- Dash per radius, so colour is never the only cue: 200 m `[1, 2]` (dotted), 500 m `[3, 2]`, 1 km `[6, 3]`, 2 km `[10, 4]` (in line widths).
- The Display ring chips show a 12 px swatch of each ring's line (colour and dash) before the label (`DisplaySample` reuse).
- Explanation unchanged: `Rings around the landmark you open, when zoomed in. Straight line, 80 m a minute.`

**Three palettes (PROPOSED; the build ships variant 1).** All four colours of every variant: ≥ 4.9:1 on `--bg` (text AA at 12 px), ≥ 4.3:1 on parks; ΔE00 ≥ 23 from `--independent #1f5e8c`, ≥ 24 from `--chain #a86400`, ≥ 35 from `--water` and ≥ 44 from the new `--park` (all measured against the §2.5 values). Colour-blind check: the smallest ΔE00 between any two rings of a variant, after simulating deuteranopia, protanopia and tritanopia (Machado 2009, full severity). Computed for this spec; the script is to be kept as `scripts/screens/ring-palettes.mjs` so the numbers can be re-run.

| Variant | 200 m | 500 m (default) | 1 km (default) | 2 km | Smallest pair ΔE00 normal / deut / prot / trit | Character |
|---|---|---|---|---|---|---|
| **1 "Garden"** (ships) | pine `#2d5343` | plum `#60285b` | olive `#5b5d19` | heather `#7f5995` | 16 / 15 / 16 / 15 | Four distinct hues; the default pair (plum vs olive) is the most distinct pair: 51 / 36 / 42 / 21 |
| **2 "Wine and moss"** | wine `#6f1f3f` | moss `#3d5212` | violet `#6f4b85` | rose `#a34d5f` | 16 / 15 / 16 / 15 | Warmer; default pair moss vs violet 53 / 38 / 42 / 27 |
| **3 "Aubergine ladder"** | `#4b2147` | `#5e3359` | `#72456d` | `#875981` | 6 / 6 / 6 / 6 | One hue, darkest inside, lightest outside; the quietest. Lightness only, so it reads the same to every colour vision, but ΔE00 6 between neighbours is near the limit of what a 1.5 px line shows: in practice the dash and the words tell the rings apart, not the colour |

None is blue or orange-brown; none is green enough to read as a park at 1.5 px (olive and pine are dark, L* 32–38, against park L* 90).

**How variants are shown without shipping them.** `tokens.css` holds variant 1 as `--ring-200`, `--ring-500`, `--ring-1000`, `--ring-2000`, with the other two in a comment block beside them. The screenshot script (`scripts/screens/`, P6) loads the page with an injected stylesheet that overrides those four tokens before the map reads them (`map/style/tokens.ts:4-43` reads CSS at start-up). No URL parameter, no runtime switch (`ring` and `layers` are TZ parameters). Choosing variant 2 or 3 later is a four-line change in `tokens.css` (Q-14).

**Where in code**

| File | Change |
|---|---|
| `src/styles/tokens.css`, `src/map/style/tokens.ts` | Four ring tokens, `MapTokens.ring200…ring2000` |
| `src/map/style/rings.ts:36-43, 83-114` | Constants (1.5 px, 0.9, Medium 12); `line-color`, `text-color` as `['match', ['get', 'radius'], 200, t.ring200, …]`; dash per radius: one line layer per radius (`rings-line-200` …) unless MapLibre 6's style spec accepts a data expression for `line-dasharray` (check the installed `@maplibre/maplibre-gl-style-spec` first; one layer if it does) |
| `src/map/style/basemap.ts` | Export `FONT_MEDIUM` if not exported |
| `src/copy/en.ts:242-247` | `display.ringLabel` → `3 min walk` … `25 min walk` |
| `src/features/display/RingChips.tsx:29-46`, `DisplaySample.tsx` | Swatches |
| `src/map/useLandmarkLayers.ts:145-166` | Adds the per-radius layers in the same place |

**Done-checks.** Trafalgar Square at z14 with all four radii: four colours, four dashes, each arc labelled in its colour; the default pair at z15 with the drawer open at 1280×800; the three variant screenshots at 1440×900 with all four rings (§10).

### 4.2 Service panel (C2) [P4] · M

**What the user sees**

- A text button `Service` (PROPOSED) in the header's account slot, before `Sign out`, **only when signed in** (Q-10). When the panel has problems, the button reads `Service · {n}` with `n` the number of problem rows (no colour, no badge dot).
- A popover panel under the button, `--service-w` 360 px (PROPOSED; `--popover-w` stays the Display popover's width), `--surface`, `--radius-panel`, `--shadow-max`, scrolling inside at most the viewport height minus the header; APG Disclosure like `Display` (L2 §2.8), Escape layer `servicePanel` with the same priority as `display`.
- Sections, top to bottom (all words PROPOSED):
  1. **About** (two lines): `London Through AI Eyes shows which places AI assistants name when asked questions near London landmarks.` / `Admin view: this panel is visible to signed-in accounts only.`
  2. **Build:** `Contract {CONTRACT_VERSION} · Build {APP_BUILD} · {app build date and time}`; `Base map built {manifest.builtAt} · OS release {release}` (or `Simple base map` in the fallback renderer).
  3. **Data:** `Points and questions loaded at {time}` (the `dataUpdatedAt` of `/points`, `/questions`, `/llms`, `api/queries/reference.ts`); `{n} landmarks · {m} questions · {k} models`; `Newest answer seen: {date}` over every `/responses` in the cache; and the coverage sentence: `Checked: {a} of {b} questions` (`From landmarks opened in this session.` or `All questions checked at {time}.`).
  4. **Problems** (each row only when non-empty; each a fraction, never a percentage):
     - **Empty answers by model:** per model, `{model}: {k} of {n} answers empty`, then one line per question `{question cut to 40} · {dates}`. "Empty" = a `question` row whose text is null or blank, exactly today's `FailedAnswer` (`src/api/model.ts:86-91`, `slice.ts:84-98`); **still never counted** in any number on the map. This is where "Claude answers nothing on production" shows at once.
     - **Not analysed:** `{k} answers have no extracted places yet` (the `/analytics_data` 404 state, `api/queries/mentions.ts`), for chains whose mentions were loaded.
     - **Models not in /llms:** ids seen in answers (`api/queries/seenModels.ts`) minus `/llms`.
     - **Landmarks without a title:** `{n}` with their ids (`Landmark.title` null, `model.ts:17-31`).
     - **Landmarks off the map:** `{n}` with titles (position null or outside the frame; the `Outside the map` list).
     - **Failed requests:** each query in error (`queryClient.getQueryCache().findAll({ status: 'error' })`, `api/queryClient.ts`): `{endpoint} · {status} · {time}`, newest first, at most 20, with `Retry all`.
  5. **Actions (Q-11):** `Check all questions ({m} requests)` loads `/responses` for every question not yet in the cache, through the existing request queue (`MAX_PARALLEL_REQUESTS = 4`, `config.ts:45`), with a progress line `{done} of {m}` and `Stop`. `Check analysis too ({r} requests)` appears after it and loads `/analytics_data` for every answer not yet loaded. Neither ever runs by itself.
- **The yellow lines leave the drawer.** `FailedAnswers.tsx` (`LandmarkLevel.tsx:82-85`) is removed. So the drawer still says what it leaves out, the Places caption and the Answers header gain one neutral clause in `--ink-3`: `· {k} empty answers left out` (PROPOSED), counted over the current filters as today; the detail lives in the panel. `--notice-bg` stays for other notices.

**Data.** Only the TanStack cache, the loaded chains, `/points`, `/questions`, `/llms`, `manifest.json`. App build stamp: Vite `define` of `__APP_BUILD__` (release name, e.g. `L-2c`) and `__APP_BUILT_AT__` (ISO time) in `vite.config.ts`; map build time: `scripts/geo/lib/manifest.mjs` writes `builtAt`. **Determinism (L2 §3.2, "Same inputs, same bytes"):** a clock time in `manifest.json` would change the manifest on every run, so `builtAt` is the newest download date recorded in `config.mjs` (a fixed input), not the wall clock; the panel also shows the archive's `<sha8>`, which identifies the map build exactly. P0's byte-for-byte check runs before `builtAt` is added.

**Honesty.** "Visible only to us" cannot be enforced on 1.7.0: `air_jwt` has no role (`src/auth/token.ts`) and the contract none (B-18). The panel adds little a signed-in account cannot already see in the drawers, but it gathers problems into one readable list (build info, failed requests, empty answers per model), which is exactly why it must not reach client accounts unasked. A build-time switch `VITE_SERVICE_PANEL` (`on` / `off`, read once in `src/config.ts`) decides whether `ServiceButton` renders; with `off` the yellow lines stay as in L-2a. Until Q-10 is answered the release zip is built with `off` and the staging check build with `on`. The About line says who sees it.

**Where in code**

| File | Change |
|---|---|
| `src/config.ts` | `CONTRACT_VERSION`, `APP_BUILD` (from the define), `SERVICE_PANEL_ENABLED` (from `VITE_SERVICE_PANEL`, Q-10) |
| `vite.config.ts`, `src/vite-env.d.ts` | The two defines |
| `scripts/geo/lib/manifest.mjs` | `builtAt`, `osRelease` |
| `src/app/Header/Header.tsx:34-42` | `<ServiceButton />` before `<SignOutForm />` under `signedIn` |
| `src/features/service/ServiceButton.tsx`, `ServicePanel.tsx`, `ServiceSection.tsx` + `.module.css` (new) | Button, panel, sections |
| `src/features/service/model/problems.ts` (new, pure) | Builds every problem row from cache snapshots; unit-tested |
| `src/features/service/useServiceSnapshot.ts` (new) | Subscribes to the query cache (`queryCache.subscribe`), throttled to once a second |
| `src/features/service/useCheckAll.ts` (new) | The two explicit bulk loads, cancellable |
| `src/features/landmark/landmarkLevel/FailedAnswers.tsx`, `LandmarkLevel.tsx:82-85` | Removed; caption clause in `placesTab/PlacesTab.tsx:49-58` and the Answers header |
| `src/hooks/useEscapeLayer.ts:5-8` | `servicePanel` layer |
| `src/copy/en.ts` | `service` block |

**Done-checks.** Signed out: no button. On the mock with `RESPONSES=error500`: `Service · 1`, the failed request listed with `Retry all`. A mock answer with empty text: listed under its model with question and date, absent from every count, the caption clause present. `Check all questions` runs at most four requests at a time and can be stopped. Escape order: panel first. No yellow line anywhere.

### 4.3 Guided Tour (C3) [P3] · M

**What the user sees**

- A text button `Take a 2-minute tour` (PROPOSED words from H §2 I31) in the line above the map, after the lead, while nothing is open and the user is signed in. Shown when at least 3 of the tour's landmark ids are on the map in `/points` (no answers are loaded to decide this: per-landmark loading, t:1216, stays the rule until the user clicks).
- A small card (`--surface`, `--radius-panel`, 320 px, bottom-left above `Display`) with `Stop {i} of {n}`, one sentence, `Back · Next · Exit` (PROPOSED). Each stop opens a real landmark (the normal `openLandmark` path, `state/urlActions.ts`), so the drawer, URL, Back button and Escape work as usual; Exit closes the card and leaves the map where it is.
- Each sentence is a **template filled with live numbers** from the stop's loaded chain, never typed by hand. Templates (PROPOSED):
  - `At {landmark}, AI named {places} places in {answers} answers.`
  - `{place} was named in {named} of {answers} answers here.` (the place with the largest `named`; never "top" or "most popular")
  - `{agreement line from §4.4}` when both sides have ≥ 24 answers
  - `{concentration line from §4.6}` when ≥ 24 answers
  - closing stop: `Pick any landmark to see who AI names there.` (t:1658's wording)
- **Skip rule:** while the card shows stop *i*, stop *i+1*'s chain is prefetched; a stop with fewer than `COMPARE_MIN` analysed answers in the default period is skipped, as is one whose landmark is not on the map. Chains load only after the click, one stop ahead. If fewer than three stops can be filled, the card says `Not enough answers yet for a tour.` (PROPOSED) with `Exit`, and the button hides for the rest of the session. The agreement stop follows §4.4's model rules (no Gemini until Q-12).

**Data.** The stop list is a small file `src/features/tour/tours.ts`: 4–6 landmark ids **for production** chosen by the owner (Q-13), each with the template keys it uses. Ids differ between the mock and production, so on the mock only matching ids appear and the tour hides if fewer than three remain (the mock is for building, the tour is judged on staging). Tour state lives in component memory, not the URL (urlSchema is the TZ list).

**Where in code.** `src/features/tour/` (new): `TourButton.tsx`, `TourCard.tsx` + `.module.css`, `tours.ts`, `tourText.ts` (pure templates, unit-tested), `useTour.ts` (step, prefetch, skip). `src/features/phrase/PhraseLine.tsx` hosts the button. Copy in `copy.tour`.

**Done-checks.** With the owner's ids on staging: every number in the card equals the drawer's; a stop with < 24 answers is skipped; Back/Next/Exit and the browser Back button agree; Escape closes the drawer first, then the card.

### 4.4 Where models disagree (C4) [P3] · M

**What the user sees** (Q-12), in the landmark drawer's `Places` tab, a section under the table:

- Heading `Where models disagree` (PROPOSED; the owner's words), then two model pickers (`FilterCombobox`, `src/ui/`) defaulting to the two models with the most analysed answers here, and three groups: `Only {model A}` · `Both` · `Only {model B}` (the owner's `Only ChatGPT · Both · Only Claude`, generalised to any two models of `/llms`). **Gemini is not offered** in the pickers nor counted in the `every model` line until Q-12 (b′) is answered (jury rule, H §2 I19: «Gemini без юриста в сравнение не включаем»); the list of excluded model ids is one constant, `COMPARE_EXCLUDED_MODELS`, in `src/lib/sampleRules.ts`. While Claude fails on production the default pair is simply the two models with the most answers; if fewer than two eligible models have ≥ 24 answers, only the counts line shows.
- Each group lists places (at most 8, then `+{n} more`) with their fractions per side: `Dishoom · 9 of 31 · 0 of 28`. A place is in `Both` when each model named it in at least one answer; `Only A` when A named it and B never did.
- One line above the groups: `How often the models agree here: {s} of the {t} places named by either were named by both.` (PROPOSED; H §2 I19's "How often", not "how much to trust").
- One line below: `Named by each of the {j} models with at least 24 answers here: {n} places.` (PROPOSED) over the eligible models with ≥ 24 answers; hidden when fewer than three such models exist (with two it repeats `Both`).
- **Threshold:** each picked model needs ≥ 24 analysed answers in the current period and question; otherwise the section shows only `Not enough answers yet` with the counts (`{model A}: {a} answers · {model B}: {b}`).
- **Filters:** the section follows `period` and `q`, and **ignores `llm`** (it compares models by design); a note `The Model choice above doesn't apply here.` (PROPOSED) shows only while `llm` is set.
- Layout: stacked groups in a 400 px drawer; three columns from a 480 px drawer (1440 px viewport, `tokens.css`).
- Honesty: agreement is not correctness (both can name a closed place); no "trust" wording; Gemini out of the comparison until the lawyer's answer (above). The drawer is the signed-in view, not a separate admin view, so the jury rule applies here as written.

**Where in code.** `model/agreement.ts`: `agreementBetween(analysed, modelA, modelB)`, `namedByAll(analysed, models)`; `src/features/landmark/placesTab/AgreementLens.tsx` + `.module.css` (new) under the table in `PlacesTab.tsx`; picker state in component memory (no URL parameter in the TZ list for it).

**Done-checks.** On the mock with two models: groups add up (`|Only A| + |Both| + |Only B|` = places named by either); with < 24 answers on one side only the counts line; `llm` set → the note; the two pickers never offer the same model.

### 4.5 Also named (C5) [P3] · S

**What the user sees**, in an expanded place row (`placesTab/PlaceRow.tsx:70-72`, above `PlaceQuotes`):

- `Also named in these answers:` up to 5 places with `{n} of {m}`, where *m* = analysed answers here that named this place and *n* = those of them that also named the other place (H §2 I1).
- `In answers here that didn't name {place}, AI most often named:` up to 5 places with `{n} of {m'}`, *m'* = analysed answers here that did not name it. **Never the word "instead"** (H §2 I1: we do not measure replacement).
- Each block only from 24 answers on its side (*m* or *m'* ≥ 24), else `Not enough answers yet`. Same period, question and model filters as the table. Duplicate places are not merged (a known gap, README).
- No lines between places on the map, ever.

**Where in code.** `model/agreement.ts`: `alsoNamed(analysed, placeId)`, `namedWithout(analysed, placeId)`; `placesTab/AlsoNamed.tsx` (new). Copy `places.alsoNamed`, `places.namedWithout(place)`.

### 4.6 Concentration line (C6) [P3] · S

**What the user sees**, one line above the Places caption (`PlacesTab.tsx:49-58`), only from 24 analysed answers:

- `3 places were named in {k} of {N} answers here.` (PROPOSED; H §2 I2's form). *k* = analysed answers that name at least one of the three places with the largest `named` (ties broken by `top3`, then title, as the table sorts); *N* = analysed answers.
- With one question picked (`q` with one id), `answers here` becomes `answers to “{question cut to 40}”` (`empty.questionCut`, `en.ts:388`), because 1.7.0 has no category for "coffee answers".
- Fewer than 3 places named in all: the line is not shown.

**Where in code.** `model/agreement.ts`: `concentration(analysed, rows)`; `placesTab/ConcentrationLine.tsx` (new).

### 4.7 How we count (C7) [P5] · S

**What the user sees.** A link `How we count` (t:787's name) in the header (before `Service`/`Sign in`), in the drawer footer beside `What this map can't tell you`, and after the Neighbourhood facts. It opens a sheet like `About` (`src/features/intro/AboutSheet.tsx`): same size, focus trap, Escape, open state in memory. Visible signed out.

**Text (PROPOSED, the owner's process in short; British English):**

1. **How we ask.** We pick places in London we call landmarks: stations, squares and sights. For each one we write questions a person standing there might ask, such as where to get a coffee nearby. We ask several AI assistants the same questions{, more than once over time — only if the owner confirms the backend asks repeatedly}.
2. **What we count.** From the text of each answer we extract the places it names. Then we count in how many of the answers here a place was named. We show counts as fractions, `9 of 31`, and compare only when there are at least 24 answers on each side.
3. **What the numbers don't mean.** This is not a ranking or a recommendation. AI can be wrong and can name places that have closed. A small number of answers can change a lot from week to week. {Nobody can pay to appear on this map. — H §2 I33's line; a business commitment, shown only if the owner confirms it} Answers that came back empty are left out, and we say how many.
4. **The map itself.** The base map is drawn from open data: Ordnance Survey and the Office for National Statistics, with {Historic England, Natural England, ORR, DfT and DCMS where those layers are on} — the full list with licences and dates is in our attribution file. Station marks: London terminals, stations served by more than one kind of train, stations with at least 10 million rail entries and exits a year (ORR, which does not count the Tube) and stations with four or more Tube platforms (NaPTAN; a measure of size, not of passengers) are drawn larger. Places to know come from public registers and a short list we keep in the open; they are not from AI answers.
5. **Neighbourhood lines.** Residents are ONS estimates. Rail journeys count trips, not people, include residents travelling out and leave out the Tube. We found no current open data on tourists by borough.

Section 4 and 5 sentences appear only for sources actually in the build (a build-time flag per source). The two `{…}` parts are owner items: the builder ships them only after the owner's yes, and drops them otherwise (the owner's own description, «берём и спрашиваем … разными моделями, дальше извлечение текста и публикация», says neither). Words beyond the owner's description are PROPOSED and listed in §6.2. A link `Attribution and licences` opens `/ai-connect/london/geo/ATTRIBUTION.md` in a new tab (a static file of ours).

**Where in code.** `src/features/methodology/MethodologySheet.tsx` + `.module.css` (new), copy `methodology.*`, header link in `Header.tsx`, drawer link in the drawer footer component, `useEscapeLayer` `methodology` at the `about` priority.

---

## 5. Geo pipeline delta

### 5.1 Outputs

| Output | Kind | Where served | Start file? | Zooms |
|---|---|---|---|---|
| `london-<sha8>.pmtiles` | archive; source-layers + `walks` (z12–15), `bridges` (z13–15); `roads` gains `shared` | archive | header only, as today | 9–15 |
| `stations.geojson` | label file; `display`, `modes`, `tier` | `/geo/` | yes (as today) | 11–18 |
| `area-labels.geojson` | label file | `/geo/` | no: first zoom ≥ 12 | 12–14 |
| `sights.geojson` | label file | `/geo/` | no: first switch-on | 12–18 |
| `walks.geojson` | fallback only | `/geo/` | no | 12–18 |
| `borough-facts.json` | data file, 33 rows | `/geo/` | no: first district choice | — |
| `manifest.json` | + `builtAt`, `osRelease` | `/geo/` | yes | — |

### 5.2 Order in `scripts/geo/build.mjs:103-131`

Download (OS re-download first, then the new sources) → name normaliser in the road, station and area steps → step 3 GeoJSON fallback (+ `walks.geojson`) → step 4 label files (+ `area-labels`, `sights`, rebuilt `stations`) → step 5 `borough-facts.json` → step 6 tile sources (+ `walks`, `bridges`, `shared`) → step 7 cut tiles and write PMTiles → checks → publish (stage, check, rename; L2 §3.2).

### 5.3 Budgets (L2 §3.13, unchanged limits)

| What | Budget | L-2a measured | L-2c allowance |
|---|---|---|---|
| First view, whole London | ≤ 400 KB | 205 KB | + ≤ 10 KB (stations growth, icons) |
| First map of all London (Fast 4G, 4× CPU) | ≤ 2.5 s | 2.34 s | must stay ≤ 2.5 s; nothing new loads before z11 |
| z9–13 together | ≤ 5 MB | 2.06 MB | + ≤ 0.2 MB (borough halo is style only; `walks` from z12) |
| Largest tile | ≤ 128 KB | 82.6 KB | unchanged |
| Whole archive | ≤ 60 MB | 32.6 MB | + ≤ 1 MB (`shared` flag, walks, bridges) |
| App JS without MapLibre | ≤ 250 KB gzip | 180.7 KB | + ≤ 25 KB (panel, tour, lens, sheet, icons) |

`check-archive.mjs` (L2 §3.6) gains the new source-layers in its per-view and per-tile sums.

**Keeping the first map inside 2.5 s (critic).** 0.16 s of headroom is less than run-to-run noise on a 4× CPU profile, so the budget is protected by construction, not by hoping:

- **Lazy chunks.** `ServicePanel`, `TourCard`, `MethodologySheet`, `AgreementLens`/`AlsoNamed` and `SightChips` are loaded with `React.lazy` on first open, so the +25 KB of new app JS is not parsed before the first map. Only the `Service` and tour buttons and the header link are in the start bundle.
- **Lazy icons.** The five `sight-*` glyphs are registered on the first switch-on of `Places to know`; station icons are registered through MapLibre's `styleimagemissing` the first time a tier layer needs them (T1 from z11), so the start view (z9–10) rasterises no new SVG.
- **No new start-time layer that paints at z9–10** except the borough halo. The halo's `line-blur` is measured on its own (one run with and without) in P6; if it costs more than 50 ms, it starts at z10.
- **`shared` is written only when true** (no `shared: false` on every road), so the roads layer grows only on the few shared-use links.
- **Stop rule:** if the P6 median exceeds 2.5 s, the build drops the halo first, then defers `stations.geojson` growth (T3 properties into a second file), before any other change.

### 5.4 Attribution

- `public/geo/ATTRIBUTION.md`, written by `scripts/geo/lib/attribution.mjs`: one section per publisher with product, release or download date, licence and the exact credit; Historic England with "obtained on {date}" and each `sights.csv` row's register name listed.
- **The on-map credit** keeps its two lines exactly and adds, only while the layer is drawn, a third line built from the active sources (PROPOSED order): `© Historic England 2026` (sights on) · `© Natural England copyright` (walks on) · `Contains ORR data and DfT NaPTAN data` (rail on, if Q-1 adds them). Rendered by `src/map/MapControls.tsx`'s credit from a pure `src/map/creditLines.ts` (new). If the line wraps beyond two lines at 1024 px with the drawer open, the extra sources collapse into `+ {n} sources` linking to `How we count` §4.

---

## 6. URL, copy and tokens delta

### 6.1 URL

| Parameter | Change | Default | Written |
|---|---|---|---|
| `layers` | tokens `walks` and `sights` appended to `LAYER_TOKENS` (after the TZ list, so old links keep their order) | `walks` on, `sights` off (`DEFAULT_LAYERS` excludes `coverage` and `sights`) | as today: only when different from the default |
| `sight` (new) | kinds `museum,theatre,bridge,park,market` | all | only when not all |

Everything else unchanged. Tour step, panel and sheet state are memory only.

### 6.2 Copy keys (all PROPOSED unless noted)

`display.walks`, `display.sights`, `display.explain.walks`, `display.explain.sights`, `display.explain.boroughs` (new text), `display.explain.rail` (new text), `display.legend.{rail,tube,lrt,thamesPath,sharedStreet}`, `display.sightKind.*`, `display.ringLabel` (the owner's form), `map.sightTitle(name, type)`, `facts.*`, `service.*`, `tour.*`, `places.agreement.*`, `places.alsoNamed`, `places.namedWithout(place)`, `places.concentration(k, N, scope)`, `places.emptyLeftOut(k)`, `methodology.*`, `header.howWeCount` (`How we count`, t:787), `credit.*`. Each goes into the PROPOSED block at the top of `src/copy/en.ts`.

### 6.3 Tokens

New: `--borough-line #b8ad98`, `--walk #8a7a5c`, `--map-park-label #5a6650`, `--ring-200 #2d5343`, `--ring-500 #60285b`, `--ring-1000 #5b5d19`, `--ring-2000 #7f5995`. Changed: `--park #e2e4cc`, `--map-street-label #736b5f`. Size: `--service-w 360px`. Each new map colour also gets its `MapTokens` field (`src/map/style/tokens.ts`).

---

## 7. Owner questions

Only real decisions. Each says what L-2c does until answered.

| # | Decision | Options | Recommendation | Until answered |
|---|---|---|---|---|
| **Q-1** | **OGL publishers beyond OS and ONS.** Natural England (Thames Path), Historic England (theatres, bridges, gardens), ORR (station tiers, rail-journey line), DfT NaPTAN (DLR vs tram, Tube platform count for station size), DCMS (museum list, museum-visits line). All OGL v3, verified; each adds a credit, shown only while its layer is on (§5.4) | (a) all five; (b) some; (c) OS/ONS only | (a). Same licence family as today; without Historic England there are no theatre or bridge names, without ORR no real rail count for station size and no rail-journey line | Build only what OS/ONS allow: modes and terminals for stations, shared-use streets without the Thames Path, museums only (OS), residents line only **Night default taken (30 Nov, geo pass A):** (a); DfT NaPTAN, ORR (Tables 1410, 1595) and DCMS are in the geo build, pinned by SHA-256, credited in `ATTRIBUTION.md`; `mapCredit` lines for ORR and NaPTAN are in `config.mjs` `CONTEXT_SOURCES` (one place). **Geo pass B:** Natural England (Thames Path) and Historic England (listed buildings, parks and gardens, via Planning Data) added the same way, with `mapCredit` `© Natural England copyright` (while Walks is drawn) and `© Historic England 2026` (while Places to know is drawn); "obtained on 30 November 2026" in `ATTRIBUTION.md`. |
| **Q-2** | **TfL Open Data** (line routes for per-mode line styles, Tube annual counts, perhaps Walk London routes on request). TfL terms (OGL v2 with TfL amendments, "Powered by TfL Open Data", no roundel or line colours); terms page not verified | (a) not in L-2c; (b) check the licence now for a later release | (a), and (b) as a separate task: it is the only way to draw lines by mode honestly | Neutral lines; Tube not in any count **Night default taken (30 Nov, final stage):** (a); no TfL data anywhere in the build (no line routes, no Tube counts, no Walk London routes); rail and Tube lines stay neutral, and the Tube is in no count (the facts line says `Tube not included`). |
| **Q-3** | **Station symbols** reverse L2 R-3 ("text only") | (a) bars and diamonds by mode, three tiers (§2.2); (b) text only, tiers by type size | (a): you asked to see stations; the shapes avoid every shape already taken | Text only, tiers by type size **Night default taken (30 Nov, map look):** (a); bars and diamonds drawn at run time (`src/map/icons/stationShapes.ts`, one place), bars 1 px taller than proposed (12×6, 10×5, 8×4) and diamonds 11/10/9 px so outlines stay open on a 1× screen; legend splits `DLR` and `Tram`. |
| **Q-4** | **Which stations are "London terminals"** (largest mark) | (a) the 13 classic termini; (b) the National Rail "London Terminals" fare group (a ticketing group, not an ORR list; it adds stations such as Vauxhall, Old Street, City Thameslink, Waterloo East and Blackfriars; the exact list is checked at build) | (a); the extra stations still get the T2 mark through ORR's 10 million rule | (a) **Night default taken (30 Nov, geo pass A):** (a), `config.mjs` `STATIONS.terminals` (one place). |
| **Q-5** | **OS area names** (Soho, Mayfair…) at z12–14, reversing L2 O-45. OS lacks Covent Garden and Chinatown | (a) OS names only, in the neighbourhood label style, no outlines; (b) none until our own neighbourhoods (№7) | (a); Covent Garden is marked by `Places to know`. No hand-added names | None **Night default taken (30 Nov, geo pass A):** (a), OS Populated Place names of font height Medium only, `config.mjs` `AREA_LABELS` (one place); OS has no point for Bankside, Canary Wharf, Covent Garden, Chinatown. |
| **Q-6** | **Walks layer**: Thames Path + shared-use streets as context, not routing (TZ "walking routes not in the MVP" meant routing) | (a) as §2.3, on by default; (b) same, off by default; (c) Thames Path only | (a); wording `Where you can walk, not how many people do.` | Not built **Night default taken (30 Nov, geo pass B, data side):** (a). Shared-use streets kept: 53 OS links in the central 4×4 km (≥ 20 needed; Carnaby, Neal, James Street and Leicester Square all present), flag `shared` in the archive's roads from z14 (`config.mjs` `STREETS.shared`); Thames Path in the archive (`walks`, z12–15) and `walks.geojson`. The build's river check: 77 % of the path's riverside vertices within 30 m of the OS edge (86 % in the centre), so the style should draw it to z14 only (`config.mjs` `WALKS`). **Map look:** Walks on by default; the Thames Path drawn z12–14 only (`src/map/style/walks.ts`), shared-use streets as a soft casing from z14 (archive map only). |
| **Q-7** | **Places to know**: the curated list rule (public registers + ~70 rows in the repo, 5–8 hand-placed rows), categories `Museums · Theatres (with concert halls) · Bridges · Parks · Markets`, no commercial attractions (Madame Tussauds), default off, hidden where an AI landmark has the same name | (a) as §2.4; (b) Historic England-listed theatres only, no hand rows (no Globe, Bridge Theatre, Millennium Bridge); (c) also use a non-OGL list (SOLT, The Royal Parks site) as a checklist of names only | (a) | Not built; bridge decks still drawn **Night default taken (30 Nov, geo pass B):** (a). `scripts/geo/sights/sights.csv` drafted with 76 rows, header line "DRAFT for owner review" (23 museums, 23 theatres and concert halls, 14 bridges, 11 parks, 5 markets; Covent Garden: Royal Opera House, Covent Garden Market, Theatre Royal Drury Lane, London Transport Museum); 6 hand rows placed on OS data; HMS Belfast and the Millennium Bridge left out (no OGL position); `sights.geojson` built. The list is the one place to change. **Fix pass (30 Nov):** Somerset House is flagged `OWNER REVIEW` in its row (an arts centre: the museum kind rests on OS ImportantBuilding's "Art Gallery" class, no source says museum); dropping it needs a fresh Historic England query, and Planning Data answered 504 that night. `ATTRIBUTION.md` now gives each hand row's note and position itself instead of pointing to the CSV, which is not published. |
| **Q-8** | **District → borough** for the facts lines and the selected-borough outline: `/districts` has only id and title (B-16) | (a) exact title match with the 33 ONS names now, nothing on mismatch; (b) wait for the GSS code from the backend | (a); one file changes when B-16 lands | No facts lines **Night default taken (30 Nov, map look):** (a) for the selected-borough outline, `src/features/filters/boroughOfDistrict.ts` (exact name, `&` = `and`, case-insensitive). **Features:** the same file, now generic, also matches the Neighbourhood facts lines to `borough-facts.json` by name (`src/features/filters/NeighbourhoodFacts.tsx`); nothing on mismatch (the mock's `city`). |
| **Q-9** | **What the Neighbourhood lines say.** Residents (ONS) + rail journeys (ORR; trips, not people; no Tube) + `No current open data on tourists by borough.` Open: show the per-day average? Add DCMS national-museum visits for last month where such museums exist (the only real monthly figure)? | (a) residents + rail per year with the per-day average + DCMS line; (b) residents + rail per year only; (c) residents only | (a) | Residents only, if Q-8 allows **Night default taken (30 Nov, geo pass A, data side):** (a); `borough-facts.json` carries residents, rail journeys with `railDays` for the per-day average, and `museums` for the 9 boroughs with listed DCMS museums (`config.mjs` `BOROUGH_FACTS`). **Fix pass (30 Nov):** V&A East Storehouse (Here East, E20 3AX: Hackney in the ONS Postcode Directory) placed in Hackney, so Hackney reads 54,740 visits in September 2026, not 21,340; every DCMS row not placed is now listed in `BOROUGH_FACTS.dcmsLeftOut` with its reason, and the build stops on any other. **Features:** (a) on screen: residents, rail a year with the per-day average, the DCMS line where it applies and `No current open data on tourists by borough.` (`src/features/filters/factLines.ts`, one place). |
| **Q-10** | **Who sees the service panel.** You asked for "visible only to us"; no role flag exists (B-18), and `/points` may be company-scoped (B-7), i.e. other AI check accounts may sign in to the map | (a) every signed-in account now, ask the backend for a role flag in the next contract; (b) not shipped until the flag exists; (c) shipped only in builds made for our own staging check (a build-time switch, off in the release zip) | (a) only if the accounts that sign in to the map are ours today; otherwise (c). The panel adds little that the drawers don't show, but gathers it into one place: a client would read `Claude: 30 of 30 answers empty` as an outage report | C2 is built; the release zip ships it switched off (the yellow lines stay) until you answer **Night default taken (30 Nov, features):** shipped **on** for signed-in accounts (the owner asked for it), behind `VITE_SERVICE_PANEL` (default on; `off` restores L-2a's yellow lines), read once in `src/config.ts` `SERVICE_PANEL_ENABLED`; the yellow lines leave the drawer (L2c-2). Question stays open: build the release zip with `VITE_SERVICE_PANEL=off` if client accounts can sign in. |
| **Q-11** | **Bulk loading from the panel** (outside the TZ's per-landmark rule t:1216): `Check all questions` = 76 `/responses` calls today; `Check analysis too` = one `/analytics_data` call per answer (hundreds) | (a) both buttons, explicit only; (b) questions only; (c) neither: problems only for landmarks opened in the session | (a); never automatic, cancellable, four at a time; above 200 requests the button asks once more with the count | (c) **Night default taken (30 Nov, features):** (c): no bulk buttons; the panel lists problems only from what the session has loaded, and says so (`From landmarks opened in this session.`). |
| **Q-12** | **Agreement Lens with several models**, and **Gemini** in it | Layout: (a) two pickers, default the two models with most answers, plus one "named by each model" line; (b) "named by one / some / all models" without pickers. Gemini: (a′) keep it out until the lawyer answers (jury rule H §2 I19); (b′) include it now, owner's decision recorded | (a) and (a′): closest to your `Only ChatGPT · Both · Only Claude`, and the jury rule stands until you lift it | (a) and (a′) **Night default taken (30 Nov, features):** (a) + (a′); the exclusion is `COMPARE_EXCLUDED_MODELS = ['gemini', 'google']` in `src/lib/sampleRules.ts`, matched as a whole word in the model's label or provider from /llms (ids differ between environments); empty the list to lift it. **Fix pass (30 Nov):** nothing is compared until /llms has loaded, and nothing if it failed (`src/features/models/modelComparison.ts`), so an unknown id can no longer let Gemini in while /llms loads; the tour's agreement stop waits for /llms and is skipped if it fails. |
| **Q-13** | **Tour stops**: which 4–6 production landmarks, and the skip threshold | Stops: your pick from the 17; threshold (a) 24 answers (`COMPARE_MIN`), (b) 12 | Pick stops with the most answers today; threshold (a) | Tour hidden (no stops) **Night default taken (30 Nov, features):** stops chosen by production title in `src/features/tour/tours.ts` (one place): Seven Dials (summary), Borough Market (place named most), Camden Market (two models compared), Brixton Village (concentration), Greenwich Market (place named most), Richmond Station (summary); a title not in /points is left out. A plain stop needs ≥ 1 analysed answer, a comparison stop `COMPARE_MIN` (24) per side, else it is skipped; fewer than 3 fillable stops → `Not enough answers yet for a tour.` The numbers use the drawer's own filters (period, `llm`), so they equal the drawer's. |
| **Q-14** | **Ring palette**, after the screenshots | Variant 1 "Garden", 2 "Wine and moss", 3 "Aubergine ladder" (§4.1). Note: variant 3 is shades of one colour, so it meets "each radius its own colour" only loosely; it is the quietest and the most "paper map" | 1 | 1 **Night default taken (30 Nov, map look):** variant 1 in `src/styles/tokens.css` (`--ring-*`, variants 2 and 3 in the comment beside them). |

---

## 8. Lead decisions and style proposals (judged on screenshots, not asked)

Each is one place to change. The L-2 §11 open items are resolved here as proposals; the owner sees them on the L-2c screenshots and can reverse any.

| # | Item | L-2c proposes | One place |
|---|---|---|---|
| L2c-1 | Ring words | The owner's `6 min walk` form without `≈` (§4.1) | `copy/en.ts` |
| L2c-2 | Yellow failed lines | Removed; a neutral caption clause stays (§4.2) | `PlacesTab`, Answers header |
| L2c-3 | Layer tokens beyond the TZ list | `walks`, `sights`, plus `sight` (§6.1) | `state/layers.ts` |
| L2c-4 | Area names | Under the `Boroughs` row, not `hoods` (the `hoods` token stays for №7) | `layerGroups.ts` |
| L2c-5 | Station display names | Strip line suffixes; drop `London ` only for T1 names that start with it | `scripts/geo/layers/stations.mjs` |
| O-33 | Street-label colour | `#736b5f` (4.67:1 on `--bg`; 4.05:1 on the new `--park`, so street names inside parks get the label halo) | `tokens.css` |
| — | Borough line strength | `#b8ad98` (2.0:1) with the halo; the screenshots also show `#a39782` (2.55:1) without changing the halo, the owner picks by eye | `tokens.css` |
| O-49 | Building and water-label colours | Keep `#ece5d8` and `#5a6a6f`; with O-33 the water names stay darker than streets | `tokens.css` |
| O-50 | Rail tunnels | Keep the dashed `[3, 2]` | `basemap.ts` |
| O-51 | Not-asked look | Keep as built | `landmarks.ts` |
| O-52 | Fallback renderer | Keep the L-1 map; it gains boroughs' new widths and the ring style only | `basemapSimple.ts` |
| O-54 | Unspecified styles | Keep as built, except: station labels by tier (§2.2); park labels (§2.5); `--popover-w` 280 → 296 px so the four ring chips (now with swatches) fit on one line | `stations.ts`, `basemap.ts`, `tokens.css` |
| map-3 | Grouped landmark hides an interchange name at z12–13 | Option (b): only the 120 m rule below z14 for T1/T2 | `useStationLabels.ts` |
| — | `≈` 0.9 px low | Raise the merged glyph's `top` by 2 (`scripts/glyphs/merge-glyph.mjs`); still used if `≈` returns anywhere | `merge-glyph.mjs` |
| — | OS street `Trafalgar Square` at z17 beside the landmark | Extend the hide rule to street labels with the landmark's exact normalised name within 120 m | `stationsToHide.ts` (renamed `labelsToHide.ts`) |
| — | Credit two lines at 1024/1280 with the drawer | Accepted; the extra-source line collapses as in §5.4 | `MapControls.module.css` |
| — | Places-to-know CSV | The lead drafts the ~70 rows; the owner reviews the list file before the build publishes it | `scripts/geo/sights/sights.csv` |

---

## 9. Build plan

Phases run in order; within a phase, steps that own different files may run in parallel (the L2 §0.8 rules: own build folders, `tsc -p … --noEmit --incremental false`, no judging map checks while `geo:build` runs). Before any phase: `caffeinate -i -t` for the expected hours (owner rule), and a marker file for the changed-file list (the folder is not under git).

| Phase | Steps | Files (owner) | Done when |
|---|---|---|---|
| **P0** prerequisites | Owner answers (at least Q-3, Q-10, Q-11, Q-13 for L-2c.1); re-download the OS 2026-10 cache into `GEO_CACHE` (the L-2a cache was 3.2 GB with work files and the disk was about 96 % full on 20 Nov: check free space first, cache outside the project); read the ORR 2025-26 release PDF's licence line and table list; record checksums of every new source | `scripts/geo/config.mjs` | `npm run geo:build` on an unchanged tree reproduces `london-ed14ad82.pmtiles` byte for byte (proves the cache) |
| **P1** geo pipeline | Name normaliser (A6); stations modes, tiers, complexes (A2); boroughs output unchanged, area labels (A1); `shared` flag and Thames Path (A3); bridges and sights (A4); borough facts (B); manifest `builtAt`; attribution | `scripts/geo/**` | build passes all checks; budgets of §5.3; the build's review lists (changed names, station tiers, shared-link count, sights resolution) saved to `scratchpad` and read by the lead |
| **P2** styles and layers | tokens (§6.3); rings (C1); borough restyle; station tier layers and icons; area labels; park labels; walks; bridge casing; sights layer and chips; credit lines; Display rows, legends, explanations | `src/styles/tokens.css`, `src/map/**`, `src/features/display/**`, `src/state/layers.ts`, `urlSchema.ts` | every layer in both renderers (where it exists), every toggle hides its layers, defaults never in the URL |
| **P3** UI features on AI data | `summarisePlaces` returns `analysed`; `agreement.ts` (+ unit tests); Agreement Lens; Also named; concentration; Tour | `src/features/landmark/**`, `src/features/tour/**`, `src/features/phrase/PhraseLine.tsx` | the per-item done-checks of §4.3–§4.6 on the mock |
| **P4** service panel | config and defines; problems model (+ unit tests); panel; Check all; removal of the yellow lines | `src/features/service/**`, `src/app/Header/**`, `vite.config.ts`, `src/config.ts` | §4.2 done-checks |
| **P5** methodology and facts | `How we count` sheet and links; Neighbourhood facts lines | `src/features/methodology/**`, `src/features/filters/**` | §3 and §4.7 done-checks |
| **P6** checks, screens, docs | §10 in full; ring-variant screenshots; README "Known gaps (L-2c)"; `london-releases/История сборок.txt` entry (Russian, what changed and why); zips `london_YYYY-MM-DD_HH-MM.zip` and `london-dist_…zip` in `london-releases/` with copies on the desktop (owner rules); this spec's Revision 2 "as built" | docs, `london-releases/` | everything in §10 ticked |

---

## 10. Verification plan

Run on the final tree, with the mock (`node ../mock/server.js`, company 2) for development and on the production build (`npm run build` + `npm run preview` with the site's CSP). Never against staging or production servers; the owner checks staging.

**Code**

- [ ] `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm run build` pass; `eslint.config.js` unchanged.
- [ ] Unit tests for the pure modules: `agreement.ts`, `problems.ts`, `tourText.ts`, `boroughOfDistrict.ts`, `creditLines.ts`, `os-names.mjs`, `station-tiers.mjs`.
- [ ] App JS ≤ 250 KB gzip, read as in L2 §12 (`index-*.js` plus the growth of `MapView-*.js`).
- [ ] Every visible string and `aria-label` in `en.ts`, new proposals in its PROPOSED block; contract names only in `api/mapAdapter.ts` and `api/endpoints.ts`; no `style` attribute.
- [ ] `ai-connect/`, `mock/`, `tests/`, `releases/` untouched.

**CSP, storage, network** (production build, DevTools)

- [ ] No CSP violations through: start, z9–18, rings, Display with every row, Places to know on, the service panel with `Check all`, the tour, the methodology sheet.
- [ ] Storage empty except the `air_jwt` cookie; no new cookie.
- [ ] Network: only `/api/air/v1/*` and `/ai-connect/london/*`; `area-labels.geojson` only after the first zoom ≥ 12; `sights.geojson` only after switching it on; `borough-facts.json` only after a district choice; `/responses` for unopened landmarks only after `Check all questions`.
- [ ] The §0.1 string counts of L2 §12 (MapLibre's own plus pmtiles' one `createObjectURL` and one `GridLayer`) unchanged.

**Performance**

- [ ] First map of all London with the L1 §6.2 profile (Fast 4G, 4× CPU, cache off, gzip server, 1440×900, three runs, median): ≤ 2.5 s tiled; the fallback and header-timeout runs recorded as in L2 §1.3.
- [ ] First view ≤ 400 KB; `check-archive.mjs` within every budget of §5.3.

**Screens** (production build with CSP; saved to `london-releases/L-2c-screens/`)

| View | 1440×900 | 1024×768 | 390×844 |
|---|---|---|---|
| Whole London z10 (boroughs; no station marks yet, T1 starts at z11) and z11 (T1 marks) | ✓ | ✓ | ✓ |
| Central z12 and z13 (area names, T1/T2 stations, parks) | ✓ | ✓ | — |
| Covent Garden z15 with Places to know on | ✓ | ✓ | ✓ |
| South Bank z14 with Walks (Thames Path, shared-use streets, bridge decks) | ✓ | ✓ | — |
| Trafalgar Square z14, four rings, **variant 1, 2, 3** | ✓ ×3 | ✓ (variant 1) | — |
| Drawer: Places with concentration line, Agreement Lens, an expanded row with Also named | ✓ | ✓ | ✓ |
| Service panel with problems (mock switches) | ✓ | ✓ | ✓ |
| Tour card on stop 2 | ✓ | ✓ | ✓ |
| How we count sheet | ✓ | — | ✓ |
| Neighbourhood facts: the mock's only district `city` matches no borough, so the screens show the empty state; the lines themselves are judged on staging by the owner (no fixture data is added) | ✓ | — | ✓ |
| Display popover with legends and chips | ✓ | ✓ | ✓ |

390 px: the phone layout is L-3, so only the new pieces are judged there: the panel, tour card, sheet, facts lines and popover must fit without horizontal scroll.

**L-1 and L-2a regressions** (L1 §9.7, L2 §12): signed out, Sign out, groups at z13/z14, Whole London at 1280/1920/2560, Trafalgar Square's chain, The Ned's not-asked drawer, reload, Back/Forward, Escape order, `POINTS=error500`, `RESPONSES=error500`, `LATENCY=9000`, 1024 and 900 px, the fallback with the archive renamed.

---

## 11. Risks

| Risk | Effect | Mitigation |
|---|---|---|
| **Sparse production data** (17 landmarks, 76 questions, 5 models; Claude failing) | The Agreement Lens, Also named, the concentration line and most tour stops show `Not enough answers yet` or hide | Honest by design; the service panel makes the Claude failure visible; the owner picks tour stops with the most answers (Q-13) |
| **First-map budget** (2.34 of 2.5 s) | A new start-time file or icon set pushes it over | Nothing new loads before z11 except the slightly larger `stations.geojson` and small icons; area labels, sights, walks and facts are deferred; measured in P6 |
| **OS cache missing** (~1.3 GB) and possible newer OS release | P0 takes longer; a new release changes the whole archive | Pin 2026-10; prove the cache by rebuilding the L-2a archive byte for byte first |
| **District ↔ borough unknown** (B-16) | Facts lines and the selected-borough outline may never show on production if `/districts` holds editorial neighbourhoods | Q-8 (a) shows nothing on mismatch; the backend question stays open |
| **Curation errors in `sights.csv`** (renamed or closed venues, wrong building) | A wrong name on the map | Cite register ids, fail the build on missing ids, owner review of the list before publishing, `checked_on` per row |
| **Clutter vs "quiet paper map"** | Stations, area names, parks, walks and pictograms crowd z12–14 | Tiers, `text-optional`, lowest sort keys for context labels, pictograms off by default, screenshots judged before release |
| **Shared-use streets may be few in OS** | The pedestrian half of Walks shows almost nothing | Build count with a cut-off (§2.3); fall back to the Thames Path only |
| **Expectation gap** (owner hoped for footfall, tourist counts, metro-style lines) | Disappointment | §0 says plainly what does not exist openly; TfL as a separate licence task (Q-2) |
| **Credit line length** | Wraps over the map at 1024 px | Layer-dependent extra line, collapses to `+ {n} sources` (§5.4) |
| **Bulk loading** (`Check all`) | Load on the API | Explicit, four at a time, cancellable, a second confirmation above 200 requests (Q-11) |
| **Service panel seen by client accounts** (no role flag, B-18; company-scoped accounts, B-7) | Clients read problem lists as outage reports | `VITE_SERVICE_PANEL=off` in the release zip until Q-10 (§4.2) |
| **Gemini in comparisons** (jury rule, H §2 I19) | A legal question shipped by default | Excluded by one constant until Q-12 (b′) |
| **ORR source details** (Table 6329 not on the 2025-26 release page; the 2025-26 PDF's licence line not yet read) | A wrong table name or an unread licence in the build | P0 reads the 2025-26 PDF and fixes the table list before any download is checksummed |
| **1.7.0 fact responses** (`category: "fact_knowledge"`, `air_question_id: null`) | Could appear in a chain if `/responses` ever returned them | `mapAdapter` keeps only rows with a question id of the landmark (check in P3) |
| **Station tier joins** (ORR TLC and NaPTAN by distance) | A station gets the wrong tier | Build prints every T1/T2 with its reason; T1 fails the build when missing; distances ≤ 250 m |

---

## 12. Backend and server questions raised by L-2c

| # | Question | Why | Refs |
|---|---|---|---|
| B-16 (re-raised) | What does `/districts` hold on production: the 33 boroughs or editorial neighbourhoods? If boroughs, please add the GSS code (`E09…`) | Neighbourhood facts and the selected-borough outline by code, not by name (Q-8) | L2 §10 |
| B-18 | Can `air_jwt` or a contract endpoint carry a role or admin flag? | "Service panel visible only to us" (Q-10) | `src/auth/token.ts` |
| B-19 | A summary endpoint for problems (empty answers per model and question, unanalysed answers) across all points? | The panel's city-wide view without bulk loading (Q-11) | t:1216 |
| B-20 | Claude returns empty answers on production: known, and is a fix planned? The map leaves them out and lists them in the panel | Owner's note of 30 Nov | — |
| D-2 (server team) | The release zip grows by about 1 MB more (new archive keeps the hash scheme; keep the previous archive one release as before) | Deploy | L2 §3.15 |
