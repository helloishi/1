# L-2d build spec — London Through AI Eyes (frontend)

2 Dec 2026 · build L-2d · project `/Users/hereiam/dev/AICONNECT/london/` · deployed later under `/ai-connect/london/`

Revision 1, 2 Dec 2026 (lead, before the build). Written from the owner's approval of 1 Dec 2026, 23:40 («Делаем: H28 торговые улицы, H38 доступность; мелочи: тестовый сервер на английский, в карте контракт 1.7.1, название Carnaby Street»), the two research steps of the same night (streets: GLA, FSA, Code-Point Open; access: NaPTAN, ORR, DfT, venue pages, pilot) and a read of the code as built at the end of L-2c (spec Revision 2, README of 30 Nov). Three things were measured for this document and are not in the research: the cause of the missing `Carnaby Street` name (§2.2, browser probes), the GLA boundaries' datum (§3.2: the research's polygons sit about 120 m off), and the counts on corrected polygons (§3.4). Nothing is built yet. One night, one builder.

**Revision 2, 2 Dec 2026 (as built, after two reviews).** Everything in §1 is built except the mock part as planned in §2.3 (built another way, below), with the night defaults of §7 taken. Section text below is the plan; where the build differs, this note wins.

- **Mock (A3), built differently from §2.3.** The switch is `ANSWERS_RU=1` (brings back the old Russian answers), not `MOCK_LANG`; English is the default. Instead of a `MOCK_LANG=ru` default in `tests/helpers/mock.js` (L2d-5), the AI check tests that check a Russian answer start their own mock with `ANSWERS_RU=1`, and the English default is checked in `tests/api/contract.test.js` (no separate `mock-english.test.js`): 10 files in `/Users/hereiam/dev/AICONNECT/` (`mock/server.js`, `tests/README.md`, `tests/api/contract.test.js`, `tests/api/facts-55-44.test.js`, and the e2e files `facts-55-44`, `follow-up`, `offers-suggest`, `popup-findings`, `summary`, `web-offerings-55-39`). Unit 478/478, contract 56/56, fuzz 31/31, api 153/153; e2e 647 tests, 635 passed in the full run before the test changes, the 6 adapted files then passed one by one (the full e2e suite was not run again). Request texts stay as the contract shows them (Q-6). The map needed nothing.
- **Geo.** `len` is written on 148 joined shared-use lines (§3.12 expected 294). The manifest's `townCentres` gains `registerFilesFrom` / `registerFilesTo` (2026-11-13 / 2026-12-01: the oldest and newest extract date of the copy's 33 files, read from its manifest by `lib/fsa-register.mjs`), because the FSA terms ask to say when the information was updated. The town-centre map credit adds "(Open Government Licence v3.0)"; `ATTRIBUTION.md` says the FSA hash is of the copy's `manifest.json`. Two geo runs on one cache: the second wrote nothing; the archive is unchanged (`london-14844c6d.pmtiles`).
- **§3.7 changed (review).** The hover tooltip sits above the pointer and follows it inside the centre, not at the label point: at z16 the West End's label point is often off screen (measured: the box at y −201 above the window at Trafalgar Square, x 2412 past the right edge on Oxford Street). Keyboard focus keeps the label point, which the focus list keeps in view (lead decision L2d-7).
- **§3.8 words changed (review).** Indicative line: `drawn by the local planning authority (usually the borough)` (Stratford's authority is LLDC, 6 centres the City of London Corporation); the row explanation and How we count likewise. Group `Shops selling food` (FSA "Retailers - other" includes chemists and newsagents that sell food). Source line: `Food Standards Agency register, files dated 13 November to 1 December 2026, our copy of 1 December 2026; …`.
- **§4 widened (review: the hard rule is "AI's access answers are never shown").** (1) The phrase list (`lib/accessQuestions.ts`) adds accessible loo, bathroom, restroom, venue, parking, seating, lift; lift access; disabled parking, disabled-friendly, disabled visitors; without (using) stairs or steps; relaxed performance or session; companion ticket; audio loop, assistive listening; Changing Places; Blue Badge bay, parking, holder (not plain `Blue Badge`: Blue Badge guides); mobility scooter; assistance dog. Checked: none of the 76 questions of each 28 Nov table matches; 10 of the access pack's 12 questions match (not Q04 quiet space, Q11 places to sit). (2) New `lib/accessText.ts`: in every other answer, a sentence or a Markdown table cell that names access is replaced by `[access detail removed]`, applied once in `api/mapAdapter.ts` to the answer text and to each place's quote, before any use (Q-9). (3) A landmark asked only about access is no longer `Not asked yet`: the map state reads the whole `/questions` list (`useAllQuestions`), and the drawer says `We have asked AI only about access at {landmark}, and we do not show those answers. Please check access with the venue.` (4) How we count: `… and in other answers we replace any sentence about access with “[access detail removed]”: … Please check access with the venue.`
- **Keyboard and layer code (§3.9, §6).** The centre buttons are their own component (`map/CentreFocusList.tsx`), not a second group in `FocusList.tsx`; the layer code is a lazy chunk (`TownCentresLayer`), so the main bundle carries only the layer ids and the credit.
- **§3.12 not met as written: two more start files.** Rolldown moved React's core out of the queries chunk into `client-*.js` (4.5 KB gzip) with `rolldown-runtime-*.js` (0.5 KB), because the lazy town-centre chunk uses React without the queries. Start JS 180.6 KB gzip in 8 files (L-2c 177.6 KB in 6), +2.9 KB against the 2 KB planned. Both files are modulepreloaded by `index.html`; no new data request on start; the first map stays within 2.5 s (below). App JS 216.0 KB gzip (budget 250).
- **Not reachable on the mock** (checked only with test-only edits or not at all): Seven Dials, Soho Square, Carnaby Street and Coal Drops Yard in the cards; `King's Cross/ St Pancras` and `Kings Cross` do not overlap on the corrected outlines (21 m apart), so the overlap is checked with `Covent Garden/ Strand` inside `West End`.
- **Checks (owner's rule of 2 Dec 2026: the main ~20 %, desktop Chrome at 1440, no phone, no other browsers), on the production build with the CSP.** Typecheck, lint, format, build clean; `eslint.config.js` unchanged; unit 50/50; geo 23/23. L-2d checks 84/84 (adds: tooltip inside the window above the pointer at Trafalgar Square and Oxford Street z16, and following it; the access-only drawer line and map state; `[access detail removed]` in a sentence and a table cell; the files' dates). G6 start, CSP, network and fallback 25/25; integration (Display) 83/83; U5 landmarks and drawer 65/65; U4 answer level 60/60 (first run 59/60: one `/llms` request in the first scenario, not seen in two reruns); L-2c features (Neighbourhood lines, service panel, How we count, tour) 64/64, adapted only for `Contract 1.7.1 · Build L-2d` and the rebuilt archive. First map, Fast 4G / 4× CPU, five interleaved runs, median basemap done: L-2d 2.36 s, L-2c 2.38 s. Screens: `london-releases/L-2d-screens/` (23 PNG and `manifest.json`).
- **Access pack** (`/Users/hereiam/dev/AICONNECT/docs/access-test-2026-12/`, internal) corrected after the review: Soho Theatre Q08 and Hackney Empire Q05 were not "page silent" (`venues.csv`, `pilot-marks.csv`, `pilot.md`: hearing loop page silent at 5 of 12 venues, 4 answers unresolved); `method.md` (extra-detail rule sees all of a venue's quotes; systems that are not a fixed loop; visible-text fingerprints; never get around a 403); the letters say who runs the project (a company that offers AI-visibility services to businesses, venues not approached for sales during the test) and no longer promise "disabled checkers" or say "nobody checks them"; `Коротко.md` likewise; Wigmore Hall's 403 is recorded.

**This document changes L-2c only where it says so.** `docs/L-2c-spec.md` (Revision 2), `docs/L-2-spec.md` and `docs/L-1-spec.md` stay binding for everything else. Where they differ, this one wins.

**Sources, in order of authority**

1. Backend contract **1.7.1**: `ai-connect/zeroeight-api-air-v1-contract-1.7.1-202611301500.txt` (cited `c171:LINE`).
2. TZ `ai-connect/London-Through-AI-Eyes-TZ.md` (`t:LINE`), with the owner's decisions after it.
3. The owner's approval of 1 Dec 2026 (above) and the hackathon of 1 Dec (`docs/hackathon-2026-12-01/`, H28, H38; both juries: "later", built tonight on the owner's word, in the smallest honest form).
4. The lead's decisions here, each reversible and listed in §7.

**Markers** as in L-2c: `PROPOSED L-2d` marks new words or style in `src/copy/en.ts` or next to the constant; `Q-N` is an owner question of L-2d (§7); `L2c §N` cites the L-2c spec.

---

## 0. Summary for the owner (по-русски)

1. **Мелочи.** Карта объявляет контракт 1.7.1 и сборку L-2d (в служебной панели). Для карты в 1.7.1 ничего не поменялось: добавились только таблицы фактов в схеме и PATCH вместо POST для отметки факта (это AI check). Мок (тестовый сервер) отвечает по-английски: все ответы ИИ, находки и подсказки. Прежний русский остаётся по переключателю `ANSWERS_RU=1` (как построено: Revision 2; тесты AI check, которые проверяют русский ответ, включают его сами).
2. **Carnaby Street на z16.** Нашёл настоящую причину. На z16 у Ganton Street впервые появляется своя подпись. Она ставится раньше подписи Carnaby Street, ровно на их перекрёстке, а единственное место для подписи Carnaby на z16 заканчивается на этом перекрёстке. Лечение: на z16 из двух пешеходных улиц первой ставится более длинная. Проверил в браузере на всех 31 пешеходной улице центра от z15 до z18. Меняется только одно: Carnaby Street теперь подписана на z16, а Ganton Street подписывается с z16,5, а не с z16 (на z15 её подписи и раньше не было). Больше ни одна подпись не пропала.
3. **H28 «торговые улицы» = слой «Town centres».** 234 границы центров и торговых улиц Лондона. Их рисуют районы для планирования, публикует GLA (лицензия OGL v3). По умолчанию слой выключен. Файл грузится только при включении, так что первая карта не замедлится. Нажмёшь на центр — откроется карточка: название, тип, боро и пометка, что граница ориентировочная. Ниже число заведений из реестра еды FSA (наша копия от 1 декабря): рестораны, кафе и еда навынос, пабы и бары, продуктовые магазины, отели. В конце — какие наши ориентиры в пределах 250 м. Если ориентиров рядом нет, так и пишем: «мы ещё не спрашивали ИИ об этом месте». Никаких названий заведений, оценок гигиены, рейтингов и сравнений центров.
4. **Важная поправка к ночному исследованию.** Границы GLA были пересчитаны без сдвига датума и легли примерно на 120 м восточнее и южнее, чем надо. Из-за этого неверны прежние цифры: «правило 50 м удваивает счёт» и «9 из 17 ориентиров внутри». На правильных границах 50 м добавляют в среднем около 6%, внутри центров 13 ориентиров из 17. Сборка пересчитает всё сама и запишет в лог.
5. **Сверка названий из ответов ИИ с реестром (сердце H28) сегодня не делается.** Чтобы назвать долю ошибок, нужна ручная проверка на выборке. К тому же сети (265 точек Pret) и разные написания дают ложные совпадения. Это работа после бэкенда (H33, H75).
6. **H38 доступность.** На карте ничего про доступность. Открытого, свежего и постанционного источника про «без ступеней» с лицензией OGL нет: NaPTAN пустой, данные DfT 2016 года, у TfL своя лицензия. Добавляем одну защиту: вопросы о доступности (step-free, wheelchair, hearing loop…) и ответы ИИ на них карта не показывает и пишет об этом в «How we count». Пакет для теста вместе с людьми с инвалидностью лежит в `docs/access-test-2026-12/` (внутренний).
7. **Вопросы к тебе (§7):** 8 вопросов, по каждому уже взято решение на ночь. Главные: название строки («Town centres»), показывать ли счёт FSA в карточке, устраивает ли размен Ganton → Carnaby на z16.

---

## 0.1 Ground rules (what L-2d adds)

L2c §0.1 applies unchanged: requests only to `/api/air/v1/*` and `/ai-connect/*`; nothing in the browser but the `air_jwt` cookie; the CSP; British English, no Oxford comma; no mock, demo or sample AI data on the map; one job per file; every string in `en.ts`; no lint rule weakened (`eslint.config.js` unchanged).

- **Map context, not AI data.** Town centres and the register counts are static open data baked by `scripts/geo`, served from `/ai-connect/london/geo/`, never mixed into AI counts, never presented as AI data. The card says where each number comes from and its date.
- **Nothing that sells or ranks.** No colour, size or order by count; no "top", "best", "busiest", "popular"; centres are never compared or sorted by a number; a count is a count of register rows, never "shops", "footfall" or "visitors".
- **Personal data stays home.** `london-data/fsa/` holds the register as the FSA publishes it (sole traders included). Only per-centre counts leave the build; no register name, address, rating or point is written to `public/`. FSA rating images and the FSA logo are never used.
- **Access.** No access mark and no AI access answer on the map (§4).
- **Lazy only.** No new request on start. `town-centres.geojson` is fetched on the first switch-on of its row, once per page.

---

## 1. Scope

| # | Item | Section | Effort |
|---|---|---|---|
| A1 | Contract 1.7.1 and build name L-2d | §2.1 | 0.2 h |
| A2 | `Carnaby Street` named at z16 | §2.2 | 2 h (incl. archive rebuild) |
| A3 | The mock answers in English (as built: `ANSWERS_RU=1` for the old Russian, Revision 2) | §2.3 | 2 h |
| B1 | `Town centres` layer: geo build (GLA boundaries + FSA counts) | §3.1–§3.4 | 3 h |
| B2 | `Town centres` on the map: Display row, style, hover, card, keyboard, phone, credits, How we count | §3.5–§3.12 | 4 h |
| B3 | `fsa:copy` npm script for the weekly register copy (H75) | §3.13 | 5 min |
| C1 | Access guard: access questions never shown | §4 | 1 h |
| D | Checks and screenshots | §5 | 2 h |

**Not in L-2d:** matching AI-named places to the register (H28 point 4; §3.14); any access mark (§4); the GLA High Street Boundaries file (§3.1); Code-Point Open filling of register rows without a position (adds a source and puts rows on a postcode centroid up to ~100 m away); the `labelsToHide.ts` rule of L2c §8 (still open).

**Cut order if the night runs short:** C1's service-panel count, then B2's keyboard group (the card still opens by click and tap), then A3's seeded `many` lists. A1, A2, B1 and the card itself are the release.

---

## 2. Small things (A)

### 2.1 Contract 1.7.1 and build L-2d (A1)

`diff` of 1.7.0 and 1.7.1 (version line aside): the schema gains `air_fact_checkings` and `air_facts` (c171:39-56) and the verdict route `POST /api/air/v1/fact_checkings/:id` is headed `PATCH` (c171:321). The map calls neither. **Every endpoint the map reads is unchanged**, so no code path changes.

- `src/config.ts:8` `CONTRACT_VERSION = '1.7.1'`.
- `vite.config.ts:27` default `LONDON_BUILD ?? 'L-2d'`; the comment in `src/vite-env.d.ts:5` says `'L-2d'`.
- Header comments that name the contract **in force** say 1.7.1: `src/api/contract.ts:1`, `src/api/endpoints.ts:1-2`, `src/api/mapAdapter.ts:1`, `src/map/style/layerGroups.ts:48`, `src/features/landmark/placesTab/ConcentrationLine.tsx:3`, `src/copy/en.ts:433`, `README.md:5`. Comments that describe what 1.6.0 lacked stay as written. `c:` refs keep citing the 1.6.0 text, as they say (1.7.1 inserted 18 schema lines at line 39, so its numbers are not the same).
- The service panel shows `Contract 1.7.1 · Build L-2d` with no other change.

### 2.2 `Carnaby Street` named at z16 (A2)

**The cause, measured** (Chrome, the dev build on the mock, 1440×900; probes in `scratchpad/l2d/carnaby/`):

- The archive's tiles stop at z15, so z16 draws z15's data at 2× (overzoom). The joined OS line for Carnaby Street (3 shared-use links, 256 m, Beak Street → Great Marlborough Street) carries one label anchor, at the same ground point at z15 and z16 (about 89 m from Beak Street). At z16 the label covers 82–156 px along the 343 px line; the Ganton Street crossing is at 154 px.
- At z15 Ganton Street (79 m shared) is too short for a name. **At z16 it gets one for the first time, centred on that crossing.** Both are in `road-labels-minor` with the same `symbol-sort-key` (0, shared), so the tile's feature order decides, and Ganton is placed first. Carnaby's only anchor collides and its name is dropped.
- Evidence: `text-allow-overlap: true` brings the name back at z16 (collision, not geometry); `line-center` and a larger `symbol-spacing` do not; at z16.5 the 11 px label is shorter on the ground (ends at 109 m, the crossing is at 115 m) and both names show.

**The fix: at z16, the longer shared street is placed first.**

1. **Geo build** (`scripts/geo/layers/streets.mjs`, pass 2, after `-dissolve`): each joined line with `shared` true gets `len`, its length in whole metres (sum of `distanceMetres` over its vertices, `lib/points.mjs`), written only when `shared` is true, as `shared` is. Nothing else in the roads layer changes. This rebuilds the archive (new `london-<sha8>.pmtiles`; all other layers byte-identical in content).
2. **Style** (`src/map/style/basemapTiled.ts`, `minorStreetLabels`): the sort key becomes
   `['step', ['zoom'], SHARED_FIRST, 16, LONGER_SHARED_FIRST, 17, SHARED_FIRST]`
   with `SHARED_FIRST = ['case', SHARED_STREET, 0, 1]` (today's key) and `LONGER_SHARED_FIRST = ['case', SHARED_STREET, ['-', ['coalesce', ['get', 'len'], 0]], 1]`. Layout is evaluated per tile at its integer zoom, so this applies to 16.0–16.99 only. A comment names the rule: *a shared-use name that already shows at z15 keeps its place when a shorter neighbour first fits at z16*. At z17+ the old order already names both, and the longer-first order would cost `Foubert's Place` its name at z17 (measured), so it is not used there.

**Measured with the rule applied in the browser** (sort key set at run time from the 31 streets' lengths; every label of every symbol layer in view compared before and after, at z15, 16, 16.25, 16.5, 16.75, 17, 18, centred on each of the 14 Soho, Mayfair, Covent Garden and Leicester Square shared streets; all 31 central streets at z14–z18 in the earlier, all-zoom run):

- gained: `Carnaby Street` at 16.0–16.25 (it was missing only there);
- lost: `Ganton Street` at 16.0–16.25, named again from 16.5 (it has no name at z15 either);
- nothing else gained or lost anywhere.

**Other short pedestrian streets with the same cause.** Of the 31 OS shared-use streets in the central 4×4 km, only Carnaby Street has a name at z15 and loses it at z16. Two more are crowded out at z16 (their names return with `text-allow-overlap`): `James Street` (Covent Garden; first named at z17) and `Argyll Street` (first named at z16.25). Neither has a name at z15, so neither breaks the "a name does not vanish when you zoom in" rule; both are left as they are (the rule above does not change them; measured). Eight further short ones (Exmouth Market, Gerrard Street, Macclesfield Street, Newport Place, St Martin's Street, Ludgate Square, Spafield Street, Whitcomb Street at some zooms) have no anchor at all at z16 (too short, or cut by a z15 tile edge, e.g. Gerrard Street at lon −0.13184) and are named from z17 or not at all: a different cause, not changed.

**Done when:** Carnaby Street named at z14, 15, 16, 16.5, 17, 18 on the dev and production builds; Ganton Street named at 16.5 and 17; the label survey (§5.3) shows no other difference from L-2c; README "Known gaps" loses the Carnaby line and gains one for Ganton Street at z16.0–16.4.

### 2.3 The mock answers in English (A3)

The owner's rule of 1 Dec: the live backend adds an English-language requirement to every LLM request itself; Russian answers in the contract samples and in our mock do not show the live server. The mock (`/Users/hereiam/dev/AICONNECT/mock/server.js`, shared with AI check) is "the test server".

- New switch `MOCK_LANG`: `en` (default) or `ru`. With `ru` every byte the mock writes is as today. Header comment and `tests/README.md` "Mock assumptions" list it.
- With `en`, every text the mock writes **as an assistant's answer or an analysis result** is English:
  - `chatText` (continue_chat) and `whyText` (why_because): the English branches always, also for a Cyrillic question or message;
  - `factText` (fact_knowledge answers): English for every assistant and every fact;
  - the second finding of `findingsFor` (`В ответе не сказано…`, line 809): an English sentence of the same meaning, a different wording from the first finding (`The description does not say that {place} has “{offering}”. Worth adding it.`);
  - the seeded summary (`SAMPLE_SUMMARY_TEXT`, c:887, the Sochi text): replaced by `summaryText(question, place, offering)` for that question, as every other summary already is;
  - suggested-offering and web-offering argumentation (lines 1223-1293): the English sentences; the `SUGGESTED=many` and `WEB_OFFERINGS=many` lists use their English halves for both halves;
  - fact 2's seeded title `Лучшие десерты в округе` → `Best desserts in the area`.
- Unchanged in both modes: **request texts** (`FACT_REQUEST`, `summaryRequest`, `SAMPLE_SUMMARY_REQUEST`): they are the backend's own prompts as the contract shows them, not answers (Q-6); user input the tests send; tag titles under `QUESTION_TAGS=many` (user data, a Cyrillic wrapping case).
- `tests/helpers/mock.js:46`: `env: { MOCK_LANG: 'ru', ...process.env, PORT: String(port), ...env }`, so the AI check suite (1336 tests, its Russian expectations) runs unchanged. One new test `tests/api/mock-english.test.js`: with the default `en`, a scripted pass over every GET and every answer-making POST finds no Cyrillic in any response body except the request texts above.
- London needs nothing: the map's mock data (`The Ned`, `Trafalgar Square`, `city`, the English analytics answers) is already English. The London suites re-run on `en` (§5).
- `ai-connect/` source is not touched.

---

## 3. Town centres (B, H28)

### 3.1 Source chosen

**GLA Town Centre Boundaries**, page https://data.london.gov.uk/dataset/town-centre-boundaries-e55z7, licence on the page "Open Government Licence v3" (read 1 Dec 2026). 234 named centres, all 33 boroughs, created 2019-08-30, modified 2025-12-23. The page: "The GIS files show the indicative boundaries … The boundaries are based on Ordnance Survey mapping … Contains OS data © Crown copyright and database rights 2019"; every row: "This data belongs to the Planning Authorities. The GLA has not designated these boundaries."

Not chosen: the **GLA High Street Boundaries** (OGL v3, 640 rows): it covers no part of the Central Activities Zone, so it has nothing for the West End, Soho, Carnaby, Seven Dials, Borough or Marylebone, and its names are long and untidy. Its sister "High Streets Spend Insights" is All Rights Reserved.

**FSA food hygiene register (FHRS)** for the 33 London authorities: https://ratings.food.gov.uk/terms-and-conditions, "Use of proprietary food hygiene ratings information and services is subject to the terms of the Open Government Licence (OGL)" (read 1 Dec 2026). Used only for counts. The same page asks users "to indicate the date when the information was updated": the card shows the copy's date.

### 3.2 The datum (a correction to the research)

The gpkg's CRS reads as `+proj=tmerc … +ellps=airy` **with no datum shift**. `mapshaper -proj wgs84` on it leaves the OSGB36 → WGS84 shift out: the polygons land about 110 m east and 60 m south of their place. The research's `tc.geojson`, its counts and its landmark distances were made that way. Measured on all 234 centres against the build's own OS A- and B-roads: median distance from a boundary vertex to the nearest road **41.3 m with `init=EPSG:27700`, 71.4 m without**; 33 % against 23 % of vertices within 30 m. The build reprojects with **`-proj crs=wgs84 init=EPSG:27700`** (mapshaper's EPSG:27700 carries the Helmert shift, a few metres from OS's own transformation; the register's own geocodes are median 12 m off) and checks it (§3.3 step 6).

### 3.3 Geo build (B1)

New downloads and copies, both pinned in `scripts/geo/config.mjs`:

- `CONTEXT_SOURCES.glaTownCentres`: title `Town Centre Boundaries`, publisher `Greater London Authority`, version `updated 23 Dec 2025`, page as §3.1, url `https://data.london.gov.uk/download/e55z7/84b3939e-c301-48e5-85e0-31699b1cb751/Town_Centres_Boundaries.gpkg`, cacheFile `GLA/Town_Centres_Boundaries.gpkg`, bytes `1_712_128`, sha256 `4076c2bc276b39354d7b81e7301cb29ff97a7a846fe1c94373a52f34f26f4fbe`, downloaded `2026-12-01`, credit `Contains GLA data. Contains OS data © Crown copyright and database rights 2019. Contains public sector information licensed under the Open Government Licence v3.0.`, mapCredit and mapCreditWhile as §3.10, usedFor `['town-centres.geojson']`, use `town centre outlines and names (Display: Town centres)`. Downloaded by the existing `fetchContextSource` into the cache, by size and sha256; a different file stops the build (then re-check the licence and the counts).
- `CONTEXT_SOURCES.fsaRegister`: title `Food Hygiene Rating Scheme open data, 33 London authorities (local copy)`, publisher `Food Standards Agency`, version `copy of 1 Dec 2026`, page `https://ratings.food.gov.uk/open-data`, `fetchedBy: 'town-centres'` (never downloaded by the build: the live files change daily, which would break "same inputs, same bytes"), `localCopy: { dir: '../london-data/fsa/2026-12-01', manifestSha256: '95999a6a3e148e0fb81b7b612e938576adc3f2100eb6f87e2bf873f52ba65040' }` (relative to `london/`), credit `Contains Food Standards Agency data licensed under the Open Government Licence v3.0.`, usedFor `['town-centres.geojson']`, use `counts of rated food businesses inside or within 50 m of each town centre (no names, ratings or points published)`.
- `TOWN_CENTRES` config: `simplifyMetres: 5`, `precision: 0.00001`, `nearMetres: 50`, `clusterRows: 20`, the kind words (`International`, `Metropolitan`, `Major`, `District` (also for `District Centre`), `Local Centre`, `CAZ retail cluster`, `Unclassified`; any other value stops the build), the six register types and their groups (below), the rated values `0`–`5` and `Exempt`.

New files:

- `scripts/geo/lib/fsa-register.mjs`: checks `manifest.json`'s sha256, then each listed `.xml.gz` against the manifest's `gzSha256`; exactly 33 authorities or it stops; gunzips and reads each `<EstablishmentDetail>` with plain regular expressions (as `lib/ods.mjs` does), returning only `{ type, rating, lon, lat }` (no name, no address, no id). It checks each file's row count against the manifest's `ItemCount`.
- `scripts/geo/lib/near-polygon.mjs` (+ `near-polygon.test.mjs`): `isInside(point, multipolygon)` (even-odd with holes) and `edgeDistanceMetres(point, multipolygon)` (local flat metres at the point's latitude, error far below 1 m at 50 m). Pure.
- `scripts/geo/layers/town-centres.mjs`, a step after `sights` in `build.mjs`:
  1. mapshaper: `-i <gpkg>` → `-proj crs=wgs84 init=EPSG:27700` → `-filter-fields sitename,borough,classification,hectares` → `-each` writing `labelLng = this.innerX, labelLat = this.innerY` (a point inside the shape, for the keyboard and the tooltip) → a full-detail GeoJSON in the work folder;
  2. counts on the **full-detail** polygons (never on the simplified ones): a register row counts when it has a position, its type is one of the six, its rating is `0`–`5` or `Exempt` (so `AwaitingInspection` and `AwaitingPublication` are out), and it lies inside the boundary or within `nearMetres` of its edge. Groups: `Restaurant/Cafe/Canteen` and `Takeaway/sandwich shop` → `eat`; `Pub/bar/nightclub` → `drink`; `Retailers - other` and `Retailers - supermarkets/hypermarkets` → `shop`; `Hotel/bed & breakfast/guest house` → `stay`. A row near two centres counts in both (overlapping boundaries, e.g. `King's Cross/ St Pancras` and `Kings Cross`);
  3. properties written: `id` (1–234, by `sitename` in code-point order, stable while the file is), `name`, `kind` (normalised), `borough`, `hectares`, `labelLng`, `labelLat`, `food` = `{ eat, drink, shop, stay }` (whole numbers; the total is their sum, computed in the app);
  4. mapshaper `-simplify interval=5 keep-shapes`, `precision=0.00001` → `public/geo/town-centres.geojson` (about 413 KB, about 104 KB gzipped: the research's size at the same settings);
  5. review list `scripts/geo/.cache/review/town-centres.txt` (local, not published): every register position holding more than `clusterRows` counted rows (a person checks for virtual offices; the known `WC2H 9JQ` cluster of 208 unrated rows is already out by the rating rule, and `W1A 1AB` Selfridges' 51 concessions are genuine and stay), centres with fewer than 24 counted rows, rows with a position per borough as a share (68 %–96 % in the copy);
  6. checks that stop the build: 234 features, 234 distinct names, 33 boroughs; every feature has a label point inside its own polygon; **the datum check**: median distance from boundary vertices to the archive's A/B road lines at most 50 m (41.3 m measured; a missing datum shift gives about 71 m);
  7. `manifest.json` gains `townCentres: { file: 'town-centres.geojson', features: 234, boundariesUpdated: '2025-12-23', registerCopy: '2026-12-01', nearMetres: 50 }`; `contextSourceEntries()` adds both sources to `manifest.json` `sources` and `ATTRIBUTION.md` with their full credits.
- Two runs on one cache publish nothing new (the existing check).

### 3.4 What the counts look like (measured tonight on corrected boundaries)

From the research's parsed copy (`rows.json`, the same 81,799 rows) and `init=EPSG:27700` polygons; 51,389 rows pass the rule. These numbers are for orientation only: **the build computes and logs its own, and no number here is typed into the app.**

- West End 2,714 (inside 2,493); Camden Town 401; Angel 265; Brixton 246; Kingston 242; Richmond 110; Marylebone High Street 105; Abbey Wood Village 16. 224 of 234 centres have at least 24; none has 0.
- The 50 m margin adds a median ×1.06 (quartiles ×1.03–×1.14) for centres with at least 10 inside. It is kept for geocodes placed on the road or the opposite frontage (25.7 % of rows sit on their postcode centroid). The research's ×1.92 came from the datum slip.
- Of the 17 production landmarks, 13 lie inside a centre (Seven Dials, Soho Square and Carnaby Street in the West End; Marylebone High Street; Portobello Road; Borough Market; Notting Hill Gate; Angel; Camden Market; Brixton Village; Clapham Junction; Greenwich Market in Greenwich West; Richmond). Shoreditch High Street Station is 45 m from Shoreditch, Coal Drops Yard 142 m from King's Cross/ St Pancras, Exmouth Market 360 m from Angel, Broadway Market 797 m from Hackney Central.

### 3.5 Display row (B2)

- Token `centres`, appended after `sights` in `LAYER_TOKENS` (`src/state/layers.ts`), so old links keep their order; in `OFF_BY_DEFAULT` (Q-2). URL `layers=…,centres`.
- `DISPLAY_ROWS`: `{ token: 'centres', group: 'baseMap', words: 'townCentres' }` after `sights`. Signed out too (map context).
- Label `Town centres` (PROPOSED L-2d, Q-1). Explanation (PROPOSED L-2d): `London's high streets and town centres: boundaries the boroughs draw for planning, published by the GLA. Indicative. Shown when you zoom in. Not from AI answers.` (No row states a zoom number today, so neither does this one.)
- Legend under the row (`DisplayLegend`, row `'centres'`): one item, a 20×12 swatch drawn with the layer's own fill and dotted outline, word `Town centre boundary (indicative)` (PROPOSED L-2d).

### 3.6 Style at each zoom

`src/map/style/townCentres.ts`, layers added late (`addLate`, as `useSights`), on both basemaps. New token `--town-centre: #8f7a55` (a warm khaki, PROPOSED L-2d, judged on screenshots; read into `MapTokens.townCentre`). No colour, width or opacity depends on any count.

| Zoom | Fill (`--town-centre`) | Outline |
|---|---|---|
| < 11 | not drawn | not drawn |
| 11–12 | opacity 0.10 | 0.5 px solid, opacity 0.6 |
| 13–15 | 0.07 | 1 px dotted (`line-dasharray [0.5, 2]`, round caps), opacity 0.9 |
| 16+ | 0.05 | 1.25 px dotted |
| hovered or keyboard-focused | 0.16 | as the zoom |
| selected (card open) | 0.12 | 2 px solid `--ink-2` |

- Order: the fill right above `buildings` (so blocks keep their look and roads draw over it); the outline right under the first label layer (area names). No names drawn on the map: names are in the tooltip and the card, so nothing new competes with street, station, area or landmark names.
- Hover state by `feature-state` on `promoteId: 'id'`; the selected outline is a filter on `id`.

### 3.7 Hover, click, tap

- **Hover** (mouse): after `TOOLTIP_DELAY_MS`, the existing tooltip look shows `{name} · {kind words}` (`West End · International centre`; `Barbican` alone for `Unclassified`), anchored at the pointer's polygon label point. A landmark under the pointer wins, then a Places to know pictogram, then a centre. Cursor `pointer` over centres while the row is on. A camera move ends it.
- **Click or tap** on a centre opens its card (§3.8) and selects its outline. A landmark plaque or ring under the click wins (it opens the drawer as today). A click on the map outside any centre closes the card; so do the card's `Close`, `Escape`, switching the row off, and opening the tour.
- **Overlaps:** of the centres under the click, the card shows the one with the smallest `hectares`; the others are listed as `Also here:` buttons that switch the card.
- No URL change (component memory, like About and the tour). The landmark drawer is not closed by the card; on a phone the card docks above it (§3.9).

### 3.8 The card

`src/features/townCentre/TownCentreCard.tsx` (+ `.module.css`, its own chunk loaded on first open), pure words in `townCentreLines.ts`, the near-landmark rule in `nearLandmarks.ts`. The quiet paper look of the tour card: `--surface`, `--radius-panel`, `--shadow-max`, 320 px wide in the map's top-left corner under the line above the map. All words PROPOSED L-2d:

1. Heading (`h2`, focus target): `{name}`.
2. `{kind words} · {borough}`. Kind words: `International centre`, `Metropolitan centre`, `Major centre`, `District centre`, `Local centre`, `Central Activities Zone retail cluster`; nothing for `Unclassified` (then just `{borough}`).
3. `Boundary is indicative: drawn by the borough for planning, published by the GLA ({boundariesUpdated as "December 2025"}).`
4. Food line, from `food` and `manifest.townCentres`:
   - total > 0: `Food businesses on the register, inside the boundary or within {nearMetres} m: {total}` then `Restaurants, cafés and takeaways {eat} · Pubs and bars {drink} · Food shops {shop} · Hotels and B&Bs {stay}`, a group with 0 written `none found`;
   - total 0: `No food business found on the register inside the boundary or within {nearMetres} m.` (never a bare 0);
   - under it, small: `Food Standards Agency register, our copy of {registerCopy as "1 December 2026"}; rated and exempt businesses only. Register addresses can sit a few metres from the shop front, so this is a count, not a census.`
   Numbers with `formatInt` (thousands comma). No percentage, no rating, no business name, no comparison.
5. Landmarks (signed in and `/points` loaded; nothing when signed out or before it loads; no new request): every landmark of the session's landmark list (`useLandmarks`, all of `/points`) that lies inside the boundary or within `TOWN_CENTRE_LANDMARK_METRES = 250` (PROPOSED L-2d, `src/config.ts`) of its edge, nearest first, each a button with the landmark's name (`· Not asked yet` added in the drawer's words when that is its state) that selects it (`selectLandmark`) and closes the card. Heading `Our landmarks within 250 m`. **None:** `None of our landmarks is within 250 m, so we have not asked AI about this centre yet.` (true because the client holds every point: questions on this map are asked from points). The distance is computed on the simplified polygon in the browser (a 5 m simplification cannot move a 250 m test materially).
6. `Also here: {other names}` when overlapping (§3.7).
7. `Not a ranking: centres are not compared, and register coverage differs by borough.` and the `How we count` link (opens the sheet at the new section).
8. `Close` button (top right, the drawer's close look).

### 3.9 Keyboard and phone

- **Keyboard:** `FocusList` gets a second group after the landmark buttons, while `centres` is on and the zoom is at least 13: one hidden button per centre whose label point is in view, in reading order of the label point, named `{name}, town centre`. Focus shows the hover fill and the tooltip; Enter opens the card and moves focus to its heading; `Escape` closes it and returns focus to that button (`useFocusFallback`). New `EscapeLayer` `'townCentre'`, after `'tour'` in priority (below the methodology sheet, Display, the service panel, About and the drawer's own overlays; ignored while typing like `'drawer'` and `'tour'`). The card is a labelled region (`section`, `aria-labelledby` its heading), not modal; opening it announces `{name} opened` through the live region.
- **Phone and narrow maps:** the same rule as the tour card (`TourSlot`): narrower than the corner can hold, the card docks at the bottom of the window above the drawer, full width, at most half the height, scrolling inside. The card and the tour card are never open together: opening one closes the other. Tap targets at least 44 px.

### 3.10 Credits while drawn

`src/map/creditLines.ts`: one more extra source, `townCentres`, drawn when `centres` is on and the zoom is at least 11, placed after `sights` and before `walks` in the third line. `copy.map.extraCredits.townCentres` (PROPOSED L-2d): `Contains GLA data, OS data © Crown copyright and database rights 2019, and FSA data`. The narrow map's `+ n sources` link counts it as one. Full credits in `ATTRIBUTION.md` (§3.3).

### 3.11 How we count

One new section in the methodology sheet (`copy.methodology`, PROPOSED L-2d), numbers from constants and the manifest, never typed:

> **Town centres.** The outlines are the boroughs' planning boundaries for town centres and high streets, published by the GLA ({boundariesUpdated}). They are indicative. The food count is every business on the Food Standards Agency register, in our copy of {registerCopy}, that is a restaurant, café, takeaway, pub, bar, food shop, supermarket, hotel or B&B, has a rating or is exempt, has a map position, and lies inside the boundary or within {nearMetres} m of it. Some businesses have no map position on the register, and how many differs by borough, so please do not compare centres. We never show business names or hygiene ratings. The landmarks listed are ours within {TOWN_CENTRE_LANDMARK_METRES} m.

### 3.12 Budgets

- Start: no new request; `town-centres.geojson` only on the first switch-on (checked in the request ledger). First map re-measured as in L2c Revision 2 (Fast 4G / 4× CPU, L-2c and L-2d interleaved, five runs, median): must stay within 2.5 s; expected unchanged, as the start files are the same except the rebuilt archive's roads layer (`len` on 294 features from z14, outside the start view).
- JS: the card chunk ≤ 6 KB gzip; the layer hook, row, legend and words in the main bundle ≤ 2 KB gzip; app total stays under 250 KB gzip (L-2c 205.7). The first-view-of-London check stays under 400 KB.
- Data: `town-centres.geojson` ≤ 450 KB raw, ≤ 115 KB gzip, else simplify at 10 m (70 KB gzip measured) and say so in the release notes.

### 3.13 Weekly register copy (H75)

The research wrote `scripts/fsa/copy-register.mjs` and made the first copy (`london-data/fsa/2026-12-01/`, 33 files, 81,799 rows, manifest sha256 above). L-2d adds the npm script `"fsa:copy": "node scripts/fsa/copy-register.mjs"` to `package.json` and one README paragraph: the owner runs it on Mondays; the map's counts change only when a release pins a newer copy in `CONTEXT_SOURCES.fsaRegister` (Q-5). The script never overwrites or deletes; `london-data/fsa/` stays local and is never published.

### 3.14 Not built: matching AI-named places to the register

Not built tonight, by the research's measurements: within 1 km of a landmark there are 221 to 3,102 register rows; names vary (`Dishoom LTD (K5)`, `Bancone-Russell Square`); substrings give false hits (`Hawksmoor primary School`, `Bao` inside 46 names); chains make a 1 km match near-certain (Pret A Manger 265 London rows); shops without food are not on the register, so "not matched" says nothing. An error rate needs a hand-labelled sample of at least 300 checked by two people, and the API gives no addresses for named places. It waits for H33 + H75 on the backend.

---

## 4. Access (C, H38)

**Nothing about access goes on the map.** No open, current, per-station step-free source was verified under OGL (research of 1-2 Dec): NaPTAN areas 910, 940 and 490 (schema 2.1) carry no accessibility element; DfT "Transport accessibility data" was last updated in 2016 and its ZIP is gone; the London Datastore's Underground table is TfL's (excluded) and from 2009; ORR's lift tables are by region; the National Rail Knowledgebase and Network Rail's accessibility set need an account, and their licence is not verified on the publisher's page. A stale mark would cause the harm H38 measures. The internal pack (method, neutral questions, venues, pilot, letters, `Коротко.md`) is in `/Users/hereiam/dev/AICONNECT/docs/access-test-2026-12/` and is not published.

**C1, the guard (makes the hard rule enforceable):** `src/lib/accessQuestions.ts` (+ unit test): a question whose text contains, case-insensitively, one of `step-free`, `step free`, `wheelchair`, `accessible toilet`, `accessible entrance`, `disabled access`, `disabled toilet`, `level access`, `hearing loop`, `induction loop`, `accessibility` is an access question. Plain `accessible`, `lift` and `ramp` are not on the list (`accessible by Tube`, `a lift to the roof bar`). Applied in one place, where a landmark's questions are built from `/questions` (`src/api/queries/questions.ts`), before every use (question picker, answers, places, tour, Where models disagree, Also named, the concentration line, the service panel's lists): access questions and their answers are never requested or drawn. The service panel adds `Access questions not shown: {n}` when n > 0 (PROPOSED L-2d). How we count gets one sentence (PROPOSED L-2d): `We do not show AI answers to questions about access, such as step-free entry or accessible toilets: a wrong answer can send someone to a door they cannot use.` Today the question tables of 28 Nov contain no such question (checked), so nothing visible changes.

---

## 5. Checks and screenshots (D)

### 5.1 Code

Typecheck, lint, format and build clean; `eslint.config.js` unchanged; unit tests (existing 34 + town-centre words, near-landmark rule, access guard); geo tests (existing 14 + `near-polygon.test.mjs`: inside, hole, multipolygon, 49/51 m from an edge, the type groups, the rated filter); AI check `npm test` at `/Users/hereiam/dev/AICONNECT` (1336, on `MOCK_LANG=ru` via the helper) plus `mock-english.test.js`.

### 5.2 Geo build

Two runs on one cache publish nothing new; the three stop-checks of §3.3 step 6; the log shows the per-centre counts (spot values near §3.4), the cluster list and the coverage per borough; `ATTRIBUTION.md` and `manifest.json` have both new sources; `town-centres.geojson` within its budget and contains no key other than §3.3 step 3 (a check greps for `name` values equal to any register `BusinessName`: none).

### 5.3 Browser (dev and the production build with the CSP)

The L-2c suites (`scratchpad/final/regress/`, or `~/.claude/projects/-Users-hereiam-dev-AICONNECT/3576c69f-9cc6-4bba-89a1-3625b07266ab/l2-backup` if the scratchpad is gone), adapted only for the new row and token, the version strings and the Carnaby check (now expected to pass), each adaptation commented. New checks:

- Carnaby Street named at z14, 15, 16, 16.5, 17, 18; Ganton Street at 16.5 and 17; the **label survey**: all 31 central shared streets × z14, 15, 15.5, 16, 16.25, 16.5, 17, 18, every symbol label in view compared with the L-2c build: the only differences are Carnaby gained and Ganton lost at 16.0–16.25 (probe scripts `probe3.mjs`, `probe6.mjs`, `probe7.mjs` in `scratchpad/l2d/carnaby/` are the starting point).
- `Contract 1.7.1 · Build L-2d` in the service panel.
- Town centres: row off on a fresh start; **no request for `town-centres.geojson` before the switch** and exactly one after; nothing drawn at z10, drawn at z11; tooltip `West End · International centre`; West End card (kind, borough, indicative line, food line with four groups, source line, Seven Dials, Soho Square and Carnaby Street as landmark buttons on production data; on the mock, which has no point there, the "None of our landmarks…" line); a button selects the landmark and closes the card; `King's Cross/ St Pancras` card shows `Also here: Kings Cross` and Coal Drops Yard (142 m) on production data; a centre with a 0 group writes `none found`; signed out: no landmark line; overlap pick by smallest hectares; Escape, Close, outside click and row-off close it; keyboard path (z13, Tab to the centre buttons, Enter, focus in the heading, Escape back); 390×844 and 320×640 docked, no horizontal scroll; tour and card exclusive; credit's third line shows the town-centre credit only while on and z ≥ 11; `layers=…,centres` round-trips and an L-2c link without it opens with the row off; How we count shows the section with the manifest's dates.
- Access guard: with the mock's question text changed in a test route to contain `step-free`, that question and its answers never appear and the service panel says `Access questions not shown: 1`.
- Budgets: the request ledger (no new start request); app JS gzip; first-map timing, five interleaved runs.
- Staging stand-in (Rack-like MIME, nosniff, CSP, HTTP Range, AI check beside it), as L-2c: all pass, `town-centres.geojson` served as `application/geo+json` or `application/json`.

### 5.4 Screenshots

`london-releases/L-2d-screens/` with `manifest.json`: Carnaby z15, z16, z16.5 (before and after); Ganton z16, z16.5; town centres at z11, z13, z15, z17 over the West End; the West End card (wide and 390 px docked); Abbey Wood Village card; King's Cross overlap card; keyboard focus on a centre; the Display row with its legend; the credit line with the layer on; the How we count section; the service panel with 1.7.1 / L-2d.

---

## 6. Copy and tokens delta

All PROPOSED L-2d in `src/copy/en.ts`, with the existing key-list comment at the top updated: `display.townCentres`, `display.explain.townCentres`, `display.legend.townCentres`, `map.extraCredits.townCentres`, `map.townCentreTitle(name, kind)`, the `townCentre.*` group (kind words, indicative line, food lines, `none found`, source line, landmarks heading and none line, `Also here`, not-a-ranking line, focus-button name, opened announcement), `methodology` town-centres and access sentences, `service.accessHidden(n)`. Token: `--town-centre` in `src/styles/tokens.css` and `MapTokens.townCentre`. Constant: `TOWN_CENTRE_LANDMARK_METRES` in `src/config.ts`; the zoom constants in `map/style/townCentres.ts`.

---

## 7. Owner questions (each with the night default taken)

| # | Decision | Night default (one place to change) |
|---|---|---|
| **Q-1** | Row name: `Town centres` (the source's name) or `High streets` (your word; the file is town centres, the high-street file has no central London) | `Town centres`, with "high streets" in the explanation (`copy.display.townCentres`) |
| **Q-2** | Row on or off by default | Off (`OFF_BY_DEFAULT` in `state/layers.ts`) |
| **Q-3** | Show the FSA food count in the card | Yes, with the date, the 50 m rule and "a count, not a census" (`townCentreLines.ts`; removing the food lines leaves the rest) |
| **Q-4** | The z16 trade: Carnaby Street named at z16, Ganton Street from z16.5 instead of z16 | Accepted (`minorStreetLabels` in `basemapTiled.ts`) |
| **Q-5** | Counts frozen at the 1 Dec copy, or rebuilt from each Monday copy | Frozen; a release pins a newer copy (`CONTEXT_SOURCES.fsaRegister`) |
| **Q-6** | The mock's request texts (the backend's prompts, Russian in the contract) | Kept as the contract shows them; only answers are English (`mock/server.js`) |
| **Q-7** | Landmark radius in the card | 250 m (`TOWN_CENTRE_LANDMARK_METRES`) |
| **Q-8** | H38's next step: open a Rail Data Marketplace account yourself so we can check Network Rail's accessibility set's licence, and/or contact Inclusion London with the pack | Nothing until you decide; no access on the map |
| **Q-9** | AI access claims inside other answers (review of 2 Dec): (a) replace each sentence or table cell that names access with `[access detail removed]`, or (b) keep the text and say beside each answer that it may mention access, which we do not check | (a), the stricter reading of the hard rule (`lib/accessText.ts`; How we count says so) |
| **Q-10** | The access pack's letters now say the project is run by a company that offers AI-visibility services to businesses, and that test venues are not approached for sales during the test | Kept in the drafts, with `[company]` for you to fill (`docs/access-test-2026-12/letter-draft-*.md`) |

---

## 8. Lead decisions (reversible, judged on screenshots)

- L2d-1 Town centres drawn from z11 with no names on the map; dotted outline from z13 to say "indicative" without words, distinct from the Thames Path dashes and borough lines.
- L2d-2 Counts on full-detail polygons, display on 5 m-simplified ones.
- L2d-3 Overlap shows the smallest centre first.
- L2d-4 The sort-key rule only at z16 (tile layout zoom), measured to change nothing elsewhere.
- L2d-5 `MOCK_LANG=ru` for the AI check suite instead of rewriting its expectations. As built: `ANSWERS_RU=1` set by the few tests that check a Russian answer (Revision 2).
- L2d-7 The hover tooltip above the pointer, the keyboard one above the label point (review of 2 Dec).
- L2d-8 Accept the two extra start files (React's core and the rolldown runtime) rather than force chunk groups: the measured first map did not change.
- L2d-6 The access guard by phrase list, not by single words, to avoid hiding `accessible by Tube` questions.

---

## 9. Risks

- **Indicative boundaries.** A boundary a few metres off moves a count; the card and How we count say so; nobody should compare centres (coverage 68 %–96 % by borough).
- **Frozen counts.** The card shows the copy date, as the FSA terms ask.
- **Clusters.** Virtual offices and big concession stores can inflate a count; the review list shows every position with more than 20 rows for a person to look at before release.
- **Datum.** If someone later "simplifies" the reprojection back to `-proj wgs84`, the datum check stops the build.
- **Archive rebuild.** The roads change (`len`) needs the OS cache (on disk, 3.2 GB) and the 2026-10 release; the new archive hash goes into the release notes; Range support on the server is unchanged (D-1).
- **Ganton Street** loses its z16.0–16.4 name; listed in Known gaps.
- **Personal data.** `london-data/fsa/` must never be copied into `public/`, a release zip or the Desktop; the build reads it and writes counts only.
- **Access guard false negatives.** A phrasing outside the list would still show; the list is in one file and How we count states the rule.

---

## 10. Files touched (for the builder)

Geo: `scripts/geo/config.mjs`, `scripts/geo/build.mjs`, `scripts/geo/layers/streets.mjs`, `scripts/geo/layers/town-centres.mjs` (new), `scripts/geo/lib/fsa-register.mjs` (new), `scripts/geo/lib/near-polygon.mjs` + test (new), `scripts/geo/README.md` (the two sources and the datum note), `public/geo/*` (rebuilt). App: `src/config.ts`, `vite.config.ts`, `src/vite-env.d.ts`, `src/state/layers.ts`, `src/copy/en.ts`, `src/styles/tokens.css`, `src/map/style/tokens.ts`, `src/map/style/basemapTiled.ts`, `src/map/style/townCentres.ts` (new), `src/map/useTownCentres.ts` (new), `src/map/townCentresFile.ts` (new), `src/map/creditLines.ts`, `src/map/FocusList.tsx`, `src/features/display/DisplayLegend.tsx`, `src/features/townCentre/*` (new), `src/hooks/useEscapeLayer.ts`, `src/lib/accessQuestions.ts` (new), `src/api/queries/questions.ts`, the service panel and methodology sheet components, the header comments of §2.1, `README.md` (L-2d section, Known gaps), `package.json` (`fsa:copy`). Mock and its tests: `mock/server.js`, `tests/helpers/mock.js`, `tests/api/mock-english.test.js` (new), `tests/README.md`. Not touched: `ai-connect/`, servers, git, the Desktop.
