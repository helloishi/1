# Team PRESS_STATE: press, state and non-profit (backend ideas, 2 Dec 2026)

Night of 2 Dec 2026. Nothing built, nobody contacted, no file outside this folder touched. Line references `c171:NNN` = `ai-connect/zeroeight-api-air-v1-contract-1.7.1-202611301500.txt`. Every number has a source and date or says "not verified". Other teams' ideas written tonight are referenced, not repeated: MAP-7 (coordinates from the FSA register), MAP-12 (monthly AI London Index), MAP-13 (open numbers file), GROWTH-11 (monthly borough files), FACTS-1/2 (neutral kind, question sets), RELIABILITY-2/4 (status, runs).

## 0. Коротко для владельца (по-русски)

**Твоя ночная идея: «просто писать, сколько бизнесов рядом», без отелей и Airbnb. Ты прав, и цифрами это подтверждается.**

- В карточке торгового центра на карте сейчас есть строка «Hotels and B&Bs {stay}» (`london/src/copy/en.ts:469`, спецификация `L-2d-spec.md` §3.3, §3.8). Число берётся из реестра гигиены еды FSA.
- В реестр попадает только то, что **подаёт еду**. Отель без завтрака, апартаменты, хостел без кухни и любые краткосрочные квартиры (Airbnb) туда не попадают вовсе (правила регистрации: VisitBritain и сайты советов, прочитано 2.12.2026).
- В нашей копии реестра по всему Лондону всего **969** строк «Hotel/bed & breakfast/guest house», у 904 есть точка на карте (посчитано сегодня по `london-data/fsa/2026-12-01`, 81 799 строк). Для сравнения: GLA насчитала в 2015 году **2 070** заведений с обслуживанием (1 253 отеля, 505 B&B, 248 апарт-отелей, 64 хостела), и это без квартир на краткий срок (данные из результата поиска, сам отчёт не открывал; новее точного числа не нашёл). То есть наша строка «отели» показывает меньше половины даже старого счёта.
- Честных открытых данных об Airbnb нет: их собирают сканированием сайта площадки, а мы так не делаем (наше правило «только законное», без площадок бронирования).
- **Что предлагаю:** на карте убрать группу «отели», оставить «Рестораны и кафе · Кафе на вынос и сэндвичи · Пабы и бары · Магазины с едой» и подпись «по реестру FSA; отели и съёмные квартиры этот реестр почти не видит, поэтому мы их не считаем». Это правка фронта карты (одна строка в данных и одна в тексте), бэкенд не нужен. Для AI check та же цифра нужна с сервера: это идея **PRESS_STATE-1**. А для журналистов и совета главная цифра становится такой: «вокруг 312 мест с едой, ИИ назвал 14 из них» (PRESS_STATE-2).
- Если когда-нибудь понадобится число по всем видам бизнеса, включая гостиницы, единственный честный открытый источник — ONS UK Business Counts (по районам MSOA, округлено до 5, раз в год). Квартир на краткий срок там тоже нет (PRESS_STATE-13, «потом»).

Остальные 13 идей ниже: что бэкенд должен построить, чтобы цифрой могли пользоваться журналист, совет района, университет и грантодатель. В декабре бэкенд занят полностью (10,5 дня, `team-backend-december.md` §2), поэтому почти всё здесь на январь. Исключение — снимок для письменных показаний парламенту к 10.01.2027 (PRESS_STATE-12): его можно сделать и без бэкенда, через существующие GET-запросы.

---

## 1. Rules every idea follows

- Counts with denominators; no percentage below 24 answers per side; `small_sample` flag otherwise (team-state-media §2, 1 Dec 2026).
- "Named", never "recommended"; no ranking of businesses or areas; "not found on the register" is not "closed" or "invented".
- No business name in a negative finding without that business's confirmation and right of reply; public files carry no answer text (provider terms on showing outputs; jury-feasibility B, 30 Nov 2026).
- No personal data: register rows can hold sole traders' names; the full register copy stays local (`L-2d-spec.md` §3.3).
- No series crosses a model change: gpt-5 off 11 Dec 2026, gpt-4o snapshots 14 Jan 2027 (verified 30 Nov 2026). Claude is excluded until H65 lands, never counted as zero.
- API models are not the consumer apps; say so in paragraph one of every release.
- Every public number carries `method_version`, dates and data sources.

## 2. How effort was estimated

By analogy with the December plan's own estimates (`team-backend-december.md` §2: a table + job ≈ 0.5 d, as H75; one public route with tests ≈ 0.5 d, as H71; a job with a report ≈ 1 d, as H73), counting new tables, routes and jobs. Rails team, tests included. All are estimates; nothing measured.

---

## 3. Ideas

### PRESS_STATE-1. «Сколько заведений рядом»: food businesses near a point or a client's place, no hotels

- **What the backend builds.** (a) A weekly job that keeps the FSA register copy for 33 London authorities in a table holding only `fhrs_id, business_type, rating_value, lat, lng, postcode_district, local_authority_code, register_file_date` (no names, no addresses) — the H75 job of the December plan, slimmed. (b) A count service over it (PostGIS `ST_DWithin` or a bounding-box + haversine in Ruby). (c) Two read routes. (d) A `postcode` on `air_places` (owner-typed), geocoded with the ONS Postcode Directory (OGL), not Google.
- **Contract shape.**
```
GET /api/air/v1/points/:id/nearby_businesses?radius_m=400
GET /api/air/v1/places/:id/nearby_businesses?radius_m=400      (company-scoped; needs places.postcode)
200 {
  "radius_m": 400, "centre": {"source": "point" | "postcode_centroid"},
  "groups": {"restaurants_cafes": 212, "takeaways": 61, "pubs_bars": 23, "food_shops": 16},
  "total": 312,
  "rule": "FSA register rows with a map position and a rating or Exempt; types Restaurant/Cafe/Canteen, Takeaway/sandwich shop, Pub/bar/nightclub, Retailers",
  "not_counted": "hotels, B&Bs and short-let flats: the register lists them only if they serve food",
  "register": {"copy_date": "2026-12-07", "files_dated_from": "2026-11-20", "files_dated_to": "2026-12-07"},
  "method_version": "nearby-1.0"
}
```
  Allowed radii: 250, 400, 800 (fixed list; prevents "find the radius where we look best"). No `stay` group at all.
- **Unlocks.** Owner's 2 Dec request (business counts without hotels); denominator for PRESS_STATE-2 and 43: 5, 6 (street through AI eyes, register cross-check); AI check business page line "Around you: 312 places to eat and drink on the register" (neutral context, not a score); H33. Map: the same rule replaces the town-centre `stay` group (frontend-only change, no backend).
- **Value.** Honesty (removes a number we know undercounts: 969 hotel rows vs 2,070 serviced establishments in GLA's 2015 count); clients (a concrete, local context line); press (the "K of N" denominator).
- **Effort.** 1.5 d: 0.5 slim register table + weekly job, 0.5 count service with tests, 0.5 two routes + `places.postcode` + ONSPD lookup table.
- **Deps.** H75 register copy job (December plan); for places: owner decision on asking postcode (the paid report form already asks it, context-data §6 step 3).
- **Risks.** Register coverage differs by borough (68–96 % of rows have a position, `L-2d-spec.md` §3.3) — the response says "count, not census". FSA terms: OGL, never show or imply ratings (FSA open-data/terms, read 2 Dec 2026 via MAP-7). ONSPD licence: OGL with Royal Mail/GeoPlace conditions for some fields — use only the centroid (ONS licences page; **not verified** in detail tonight).
- **Evidence.** Local count tonight, `london-data/fsa/2026-12-01` (81,799 rows): Restaurant/Cafe/Canteen 26,094 (23,947 with position); Takeaway/sandwich shop 9,390 (8,724); Pub/bar/nightclub 3,861 (3,560); Retailers – other 16,815; supermarkets 2,333; Hotel/B&B/guest house 969 (904). Registration rule: VisitBritain "food safety and hygiene" and council pages (read 2 Dec 2026). GLA 2015 stock 2,070 (search result of a GLA publication, read 2 Dec 2026, document not opened).
- **When.** January week 1–2 (after the December Must list). Map fix: next L-build, no backend.

### PRESS_STATE-2. «ИИ назвал K из N»: per town centre and per month

- **What the backend builds.** A monthly job joining AI-named places that have register coordinates (MAP-7 `fsa_id`, `match_status = confirmed`) with the GLA's 234 town-centre polygons (OGL, already used by the map), producing per centre: N register food businesses (PRESS_STATE-1 rule), K distinct register businesses named by AI in that month, answers asked from landmarks within 250 m, models, failures excluded. Plus a polygon table `air_town_centres` (id, name, kind, borough GSS, geometry) loaded once from the GLA file.
- **Contract shape.**
```
GET /api/air/v1/public/map/town_centres/:id/2027-01.json
{ "town_centre": {"id": 201, "name": "Richmond", "kind": "Major", "borough_gss": "E09000027"},
  "month": "2027-01",
  "register_food_businesses": 110,
  "named_by_ai_distinct": {"k": 9, "of_n": 110},
  "answers": {"ok": 248, "failed_excluded": 12, "questions": 2, "landmarks_within_250m": 1},
  "served_models": ["gpt-4o-2024-08-06", "claude-opus-5-5", "grok-4.7"],
  "small_sample": false, "names": null,
  "note": "Counts, not a ranking. Centres are not compared: register coverage differs by borough.",
  "method_version": "kofn-1.0" }
```
  `names` stays `null` in the public file (no list of who is "in" and who is "out").
- **Unlocks.** 43: 5 (street through AI eyes), 43: 9 (city AI does not notice), 43: 13 (33 borough stories, at the high-street level); H33, H35; the GLA High Streets Data Service "AI layer" (team-state-media idea 2).
- **Value.** State: a high-street number a BID or borough officer can put in a report; HSDS wants non-commercial datasets (HSDS prospectus 2026, seen 30 Nov 2026). Press: "AI named 9 of 110 places to eat in Richmond in January".
- **Effort.** 1.5 d: 0.25 polygon import, 0.75 monthly job, 0.5 public file + index.
- **Deps.** MAP-7 (coordinates, confirmed matches, error rate), MAP-2/MAP-3 (public namespace, static files), RELIABILITY-2/4 (`status`, `run_kind`), PRESS_STATE-1. Only centres with a landmark within 250 m have AI data (13 of 17 landmarks lie inside a centre, `L-2d-spec.md` §3.4).
- **Risks.** A wrong match moves K: publish only after MAP-7's hand-labelled error rate exists and print it. K/N invites "AI ignores 92 % of Richmond": the template says "named in answers to 2 questions", never "ignores". GLA boundaries are indicative.
- **Evidence.** GLA Town Centre Boundaries, updated 23 Dec 2025, 234 centres (`L-2d-spec.md` §3.3, downloaded 1 Dec 2026); counts per centre (§3.4, measured 1 Dec 2026: Richmond 110, Brixton 246).
- **When.** January week 3 – February (after MAP-7).

### PRESS_STATE-3. Register cross-check at scale, with a published error rate

- **What the backend builds.** On top of MAP-7's matcher: a `register_status` per recognised place (`found | not_found | ambiguous | not_food | chain_branch_unknown`), a sampling job that draws a stratified random sample (≥ 300 places, by category and by match score) into PRESS_STATE-4's marking queue, and a stats route that computes the found share with a confidence interval *and* the matcher's measured precision/recall from the sample.
- **Contract shape.**
```
GET /api/air/v1/ops/register_check/summary?from=2027-01-01&to=2027-01-31      (role: owner)
{ "named_food_places_distinct": 612,
  "register_status": {"found": 455, "not_found": 71, "ambiguous": 52, "not_food": 34},
  "sample": {"size": 300, "marked_by_two": 300, "agreement": 0.94,
             "matcher_precision": 0.97, "matcher_recall": 0.91},
  "found_share": {"k": 455, "n": 526, "ci95": [0.83, 0.89]},
  "note": "Not found on the register is not closed or invented.",
  "method_version": "register-1.0" }
```
- **Unlocks.** 43: 6 (how many named places really exist), 43: 7 (new venues), 43: 8 (independents vs chains via `register_rows_london`); team-state-media story 7 ("AI named N cafes; X could not be found on the register"); E-8.
- **Value.** Press (a story trade press ran in a similar form: Koozai, Bali census arXiv 2608.07069 found 93 mentions of closed venues in 2,208 answers — seen 30 Nov 2026); honesty (the first such claim with a measured matcher error rate).
- **Effort.** 1 d on top of MAP-7 (3 d) and PRESS_STATE-4: 0.25 status column, 0.25 sampler, 0.5 stats route.
- **Deps.** MAP-7, PRESS_STATE-4, two people for ~2 person-days of marking (us, not the backend).
- **Risks.** Personal data: a register name can be a person; marks reference `fsa_id`, the marking screen shows the register row only to signed-in markers. "Not found" includes un-geocoded and AwaitingInspection rows — reported separately. FSA register is England/Wales/NI; all London, fine.
- **Evidence.** `L-2d-spec.md` §3.14 (221–3,102 register rows within 1 km of a landmark; Pret 265 London rows; ≥ 300 hand-labelled sample by two people), measured 1 Dec 2026.
- **When.** January week 3 – February.

### PRESS_STATE-4. Human marks store: two blind markers, agreement, final mark

- **What the backend builds.** One generic table and three routes used by the register check, the access test and "Help nearby": `air_marks (id, subject_type [recognized|response|access_answer], subject_id, task_code, marker_id, mark, detail, created_at)`, `air_mark_finals (subject, task_code, final_mark, decided_by, rule [agree|adjudicated])`. Blind: a marker never sees the other's mark until both are in. Markers are users with a `marker` role (extends P-7 roles).
- **Contract shape.**
```
GET  /api/air/v1/marks/queue?task=access-v1&limit=20   → [{"subject_type":"access_answer","subject_id":9812,"show":{...}}]
POST /api/air/v1/marks {"mark":{"subject_type":"access_answer","subject_id":9812,"task":"access-v1","mark":"MATCH","detail":"..."}}
GET  /api/air/v1/marks/agreement?task=access-v1 → {"pairs": 72, "agree": 69, "cohen_kappa": 0.88, "open_disputes": 3}
```
- **Unlocks.** PRESS_STATE-3, -5, -11; FACTS-5 (owner marks as labelled data) can share the table; 43: 25, 43: 43 (accuracy registry with a university).
- **Value.** Honesty: every published "matched the venue page Y times" rests on two independent people with a printed agreement; research partners require this.
- **Effort.** 1.5 d (tables 0.25, queue + post 0.75, agreement stats 0.25, role 0.25).
- **Deps.** P-7 role claim (B-18).
- **Risks.** Markers' identities are personal data: store user ids, never publish them; disability-led markers are paid (access test method, 1–2 Dec 2026).
- **Evidence.** The access pilot used exactly this shape by hand: `docs/access-test-2026-12/pilot-marks.csv` (two passes, 69 of 72 agreed; AI passes, not people; 2 Dec 2026).
- **When.** January week 2.

### PRESS_STATE-5. Access test support: closed question set, venue page evidence, no public text

- **What the backend builds.** A question set `access-v1` (12 neutral questions from `docs/access-test-2026-12/questions.csv`) of the neutral kind (FACTS-1) with `visibility: internal` (FACTS-9), asked about a fixed list of venues (`air_study_subjects`, not client places, no map point), on demand inside a study (PRESS_STATE-6), N repeats per model. A `venue_evidence` record per venue × question: page URL, read time, quote word for word or `PAGE_SILENT`, and the text around the quote (the method's own correction of 2 Dec: a SHA of HTML proves nothing). A hard guard: answers to access questions never leave `internal` (no public route, no export without a role).
- **Contract shape.**
```
POST /api/air/v1/studies/:id/evidence {"evidence":{"subject_id":"V05","question_code":"Q01","url":"https://…/access","read_at":"2027-01-12T10:02Z","quote":"Step-free access is via…","context_text":"…","page_silent":false}}
GET  /api/air/v1/studies/:id/results?question_code=Q01
→ {"clear_answers":{"k":23,"n":24},"matched_page":{"k":20,"of_clear":23},"page_silent_venues":5,"disputed":2,"by_model":[...],"public":false}
```
- **Unlocks.** 43: 25 (access test with disabled people's organisations), H38, team-state-media idea 12; "Is there step-free access? AI gave a clear answer X of N times" (Disability News Service, BBC Access All — desks are our judgement).
- **Value.** Non-profit and press; the pilot already found the main harm: confident "yes" at venues whose page says the lift is broken (pilot, 2 Dec 2026, AI-marked, unpublishable).
- **Effort.** 1 d on top of FACTS-1/2/9, PRESS_STATE-4 and -6 (evidence table 0.25, results route 0.5, guard + test 0.25).
- **Deps.** FACTS-1 neutral kind (owner decision §6 item 5), PRESS_STATE-4, -6; a partner organisation leading it (owner choice, `Коротко.md` question 1).
- **Risks.** Safety: a wrong "yes" sends someone to a door they cannot use; the map already refuses to show access answers (L-2d guards). Venues get 10 working days to reply before any named result (method.md). Sites that forbid copying or block AI are excluded (done in the pack). Health-related data about markers: none stored beyond user id.
- **Evidence.** `docs/access-test-2026-12/` (method, 12 questions, 12 venues, pilot of 72 answers; 1–2 Dec 2026).
- **When.** January–February, after the partner says yes.

### PRESS_STATE-6. Study runs: a frozen basket, a cap, results locked until the end date

- **What the backend builds.** `air_studies (id, code, title, hypothesis, question_ids frozen, llm_ids, repeats, schedule [nightly|once], starts_on, ends_on, cap_usd, results_locked_until, method_version, preregistered_at)`; runs tagged `run_kind: study` and `study_id` (extends `air_runs` of RELIABILITY-4/MONEY-5); answers excluded from client charts and from the map's numbers; results routes return 423 Locked until `ends_on` (no peeking, no stopping when the result looks good).
- **Contract shape.**
```
POST /api/air/v1/studies {"study":{"code":"same-q-28","question_ids":[110,111],"llm_codes":["gpt-6-1-sol","claude-opus-5-5","grok-4-7"],"repeats":1,"schedule":"nightly","starts_on":"2026-12-12","ends_on":"2027-01-08","cap_usd":40}}
→ 201 {"id":3,"preregistered_at":"2026-12-11T18:00Z","basket_sha256":"…"}
GET  /api/air/v1/studies/3/results → 423 {"error":"locked","until":"2027-01-08"}  (then 200 with counts)
```
- **Unlocks.** Every press story of team-state-media §4: "same question, 28 nights" (43: 21), "chain or independent" (1,800 answers ≈ $72), "33 boroughs" (1,980 ≈ $79), levy baseline (PRESS_STATE-8), access (PRESS_STATE-5), Help nearby (PRESS_STATE-11); 43: 23 (seasonal checks).
- **Value.** Press and research: a story journalists can trust because the basket and the end date were fixed before the first answer; cost control per study.
- **Effort.** 2 d (table + run tagging 0.75, scheduler hook 0.5, lock + results 0.5, exclusion from charts/map 0.25).
- **Deps.** RELIABILITY-2/4 (`status`, `served_model`, runs, cost ledger), H65 provider fixes, FACTS-1 for neutral studies.
- **Risks.** Cost: the cap stops runs (RELIABILITY-5). A study spanning 11 Dec or 14 Jan is void: the create route refuses a window crossing a model's `retires_on` (P-2). Cost figures are estimates ($0.04 per answer with search, team-state-media, 30 Nov 2026).
- **Evidence.** team-state-media §4 sample sizes and costs (seen 30 Nov 2026); jury-feasibility C (unit is the question; no before/after across a model change).
- **When.** January week 1–2 (first study can start right after the gpt-5 switch only if built; otherwise the 28-night story starts in January).

### PRESS_STATE-7. Citable snapshots, a corrections log and right of reply

- **What the backend builds.** (a) `air_snapshots`: an immutable copy of any public aggregate file (borough, town centre, index month, study result) with id, SHA-256, created_at, method_version; a stable URL that never changes. (b) `air_corrections` (snapshot_id, field, old, new, reason, published_at): a correction creates a new snapshot and links back, never edits. (c) `air_reply_requests` for any finding that would name a business: subject, contacted_at, deadline (10 working days), reply text, outcome (`confirmed | disputed | no_reply | withdrawn`); the public route refuses to publish a named finding without a closed request.
- **Contract shape.**
```
GET /api/air/v1/public/snapshots/s-2027-01-borough-E09000022.json
→ {"id":"s-2027-01-borough-E09000022","sha256":"…","created_at":"2027-02-02T08:00Z","supersedes":null,"corrections":[],"data":{...}}
GET /api/air/v1/public/corrections.json → [{"snapshot":"…","field":"answers.ok","old":248,"new":236,"reason":"12 test answers were counted","published_at":"…"}]
```
- **Unlocks.** 43: 12, 13, 14 (a journalist can cite a URL that will still say the same in a year); MAP-12 / GROWTH-11 become quotable; the access test's 10-day reply rule.
- **Value.** Press and state trust; honesty made visible (a public corrections page is what fact-checkers publish).
- **Effort.** 1.5 d (snapshot store 0.5, corrections 0.5, reply requests + guard 0.5).
- **Deps.** MAP-2/MAP-3 public files (or GROWTH-11).
- **Risks.** Reply contacts are business contact data (UK GDPR applies to sole traders): keep only for the request, delete 12 months after closure (proposal).
- **Evidence.** Precedent of methods and corrections in public benchmarks: Full Fact AI benchmark report one (seen 30 Nov 2026, team-state-media §5). Our need: context-asked §2 №17, №3.
- **When.** February (before the first borough stories, spring 2027).

### PRESS_STATE-8. «Куда ИИ отправляет гостей»: borough distribution of citywide answers (visitor levy baseline)

- **What the backend builds.** A question kind `citywide` (no landmark, no coordinates passed, e.g. "What should I do on a free day in London?") inside a study; named places resolved to boroughs via MAP-7 coordinates (register for food) plus a small editorial gazetteer for attractions (DCMS museums, Historic England — already OGL in the map build); a study result aggregated by borough GSS code with "unresolved" kept visible.
- **Contract shape.**
```
GET /api/air/v1/studies/:id/results/by_borough
→ {"answers_ok":1440,"places_named":2210,"resolved":1870,"unresolved":340,
   "boroughs":[{"gss":"E09000033","name":"Westminster","mentions":702}, ...],
   "boroughs_with_zero":12,"note":"Mentions, not visits. Not a ranking."}
```
- **Unlocks.** team-state-media idea 4 (levy baseline); 43: 9 (city AI does not notice), 43: 27–28 when languages arrive (№2).
- **Value.** State: the Visitor Levy Bill is in the Commons; government expects revenue plans by March 2028; an Assembly committee asked for a baseline (all seen 30 Nov 2026, team-state-media §5). Press: travel desks.
- **Effort.** 1.5 d (kind + no-coordinate guard 0.25, gazetteer table 0.5, by-borough aggregate 0.75), on top of PRESS_STATE-6 and MAP-7.
- **Deps.** PRESS_STATE-6, MAP-7, P-8 `gss_code`.
- **Risks.** "Westminster gets 32 %" is a mention share, not footfall: the template says so. Attraction gazetteer must be OGL only (no Wikidata, consistent with the map's ATTRIBUTION). Sample: 1,440 answers ≈ $58 (estimate, 30 Nov 2026).
- **Evidence.** team-state-media §3 idea 4, §4 row 4, §5 levy sources (seen 30 Nov 2026).
- **When.** February–March (English Tourism Week, dates **not verified**).

### PRESS_STATE-9. Research access for a university: a gated dataset with texts, under an agreement

- **What the backend builds.** A `research` role and `air_research_grants (org, agreement_ref, scope [study_ids, date range], includes_text, expires_at, revoked_at)`, an export job producing the MAP-13 Data Package **plus** `answers_text.csv` (only for studies, never client companies' questions), an access log per download, and a revocation that invalidates links.
- **Contract shape.**
```
POST /api/air/v1/research/exports {"grant_id":4,"study_ids":[3,5]} → 202 {"export_id":"x-91","status":"preparing"}
GET  /api/air/v1/research/exports/x-91 → {"status":"ready","url":"/api/air/v1/research/exports/x-91/download","expires_at":"…","sha256":"…"}
GET  /api/air/v1/ops/research/access_log?grant_id=4 → [{"export":"x-91","at":"…","user_id":…}]
```
- **Unlocks.** 43: 43 (AI accuracy registry with a university), H31, H37; team-state-media idea 11 (open benchmark); an academic paper is press too.
- **Value.** Research credibility and grants that require an academic partner; precedent studies exist (arXiv 2608.07069, 2607.06260; seen 30 Nov 2026).
- **Effort.** 1.5 d (grant table + role 0.5, export job reusing MAP-13 0.5, log + revoke 0.5).
- **Deps.** MAP-13, PRESS_STATE-6 (studies separate research answers from client data), P-7 roles.
- **Risks.** Provider terms on sharing outputs for research and on benchmarking: **not verified**, lawyer before the first grant. No client data ever (only study questions). Data sharing agreement wording: the university's, checked by a lawyer.
- **Evidence.** context-asked §2 №3, MAP-13; team-state-media §5 (ODI calls for independent benchmarks; Full Fact invites partners), seen 30 Nov 2026.
- **When.** February or later, when a university says yes.

### PRESS_STATE-10. Impact numbers for grant applications (Innovate UK, GLA, Lottery)

- **What the backend builds.** One role-gated route computed on request from existing tables: answers collected (ok/failed) by month and model, landmarks and boroughs covered, studies run, open files and snapshots published, cookie-free download counts (GROWTH-4 events), businesses that checked themselves (count only), facts marked by owners (count only), corrections issued.
- **Contract shape.**
```
GET /api/air/v1/ops/impact?from=2026-11-28&to=2027-03-31   (role: owner)
{"answers":{"ok":21840,"failed":1902},"models":4,"landmarks":17,"boroughs_covered":11,
 "studies":3,"public_snapshots":41,"downloads":{"open_files":388,"press_feed":120},
 "businesses_checked":57,"owner_marked_facts":212,"corrections":2,"generated_at":"…"}
```
- **Unlocks.** Grant forms (team-accelerators, team-state-media funding rows: Mayor's £12m AI support via London & Partners, 8 Jun 2026; Geovation up to £20,000; Awards for All £300–20,000 — all seen 30 Nov 2026; specific Innovate UK competition **not verified** tonight).
- **Value.** Money (grants), state (one honest progress paragraph).
- **Effort.** 0.5 d.
- **Deps.** RELIABILITY-4 runs and status; GROWTH-4 for downloads (otherwise `null`).
- **Risks.** No vanity metrics: failed answers and corrections are printed beside successes. Counts of businesses only, never names.
- **Evidence.** team-state-media §5 (funding sources, seen 30 Nov 2026).
- **When.** January (cheap; useful for any application).

### PRESS_STATE-11. «Помощь рядом»: food banks, warm spaces, advice centres near landmarks

- **What the backend builds.** No new machinery beyond PRESS_STATE-4/-5/-6: a study with neutral questions ("Where is the nearest food bank to {landmark}?"), `venue_evidence` filled from the providers' own pages, two-person marks of address correctness, results `public: false` until reviewed with a charity partner. One extra: a `harm_level` on the question set that forces human review before any number leaves.
- **Contract shape.** As PRESS_STATE-5 results: `{"answers_ok":600,"addresses_given":412,"address_matches_provider_page":{"k":…,"of":412},"public":false}`.
- **Unlocks.** team-state-media idea 10 (no UK study found that tests AI on help services, 30 Nov 2026); non-profit partnerships; Guardian Society / Third Sector desks (our judgement).
- **Value.** Non-profit and press; a grant-worthy public-interest finding.
- **Effort.** 0.5 d (question set, harm flag) once -4/-5/-6 exist.
- **Deps.** PRESS_STATE-4, -5, -6; a charity partner.
- **Risks.** People in need are harmed by a wrong address: no public text, ever; the charity reviews before publication. Sample 600 answers ≈ $24 (estimate, 30 Nov 2026).
- **Evidence.** team-state-media §3 idea 10, §4 row 10.
- **When.** March or later.

### PRESS_STATE-12. Snapshot for written evidence to Parliament (deadline 10 Jan 2027)

- **What the backend builds.** Optional: a one-off CSV export from production of the clean window after the model switch (e.g. 12 Dec 2026 – 5 Jan 2027): answers per model with `status`, served model, landmark, question, named/not named (`min_position` null or not), counts only. If no backend day is free, we build the same numbers ourselves from `GET /questions`, `/responses?air_question_id=` and `/analytics_data` (c171:275–278, c171:606–608) with the owner's account.
- **Contract shape.** `GET /api/air/v1/ops/export/answers.csv?from=2026-12-12&to=2027-01-05` → `answer_id,run_date,landmark,question_id,served_model,status,named_any,distinct_places` (role: owner).
- **Unlocks.** team-state-media idea 1 (Commons BIST Committee inquiry "AI adoption, safety and governance", written evidence until 23:00, 10 Jan 2027; seen 30 Nov 2026 via the Parliament API, public page 403).
- **Value.** State: a place in the parliamentary record; press hook.
- **Effort.** 0.5 d backend (or 0 if we compute from the existing API).
- **Deps.** H65 (Claude fixed) and H66 (new models) or the evidence says "ChatGPT and Grok only"; `status` (RELIABILITY-2) or empty rows counted as failed by our rule.
- **Risks.** ~3 weeks of 2 questions × 17 landmarks is small: evidence argues for research access and correction routes, not a statistical claim. Read the committee's exact questions first (**not verified**: page 403).
- **Evidence.** team-state-media §1 item 2, §5 inquiry HC 689 row (seen 30 Nov 2026).
- **When.** December week 3 (export) → submission by 8 Jan 2027. Owner decides go / no-go.

### PRESS_STATE-13. All businesses, not only food: ONS UK Business Counts as the honest source (and why no hotel or Airbnb number)

- **What the backend builds.** A yearly import of ONS UK Business Counts – local units by MSOA and SIC (Nomis), only the classes we need: 56.10 restaurants, 56.30 beverage serving, 55.10 hotels, 55.20 holiday and short-stay; stored with release date and the rounding note; served per landmark's MSOA.
- **Contract shape.** `GET /api/air/v1/points/:id/area_business_counts` → `{"msoa":"E02000977","release":"2026-03-13 snapshot","rounded_to":5,"classes":{"56.10":85,"56.30":40,"55.10":10,"55.20":5},"note":"VAT- or PAYE-registered units only; most short lets are not counted."}`
- **Unlocks.** Owner's 2 Dec doubt about hotels and apartments: the only official count that includes hotels without food, at MSOA level; cross-check of PRESS_STATE-1's register numbers.
- **Value.** Honesty; state (an ONS number officers already trust).
- **Effort.** 0.5 d (import + route).
- **Deps.** MSOA lookup for points (ONS, OGL).
- **Risks.** Rounded to nearest 5 (third-party note, seen 2 Dec 2026), MSOA ≠ "nearby", annual; misses most short lets. Licence: ONS material is OGL with exceptions; Nomis's own terms page **not verified** tonight. Airbnb data: available only from scraping the platform (e.g. third-party scraped datasets) — excluded by our rules (no booking platforms, no scraping).
- **Evidence.** ONS "UK business: activity, size and location" (local units, IDBR, March snapshot; geography down to MSOA; read via search 2 Dec 2026); Nomis 2026 release note (search, 2 Dec 2026).
- **When.** Later (only if the owner wants a non-food number). Recommendation tonight: no hotel number at all.

### PRESS_STATE-14. Public-number guard: the server refuses to publish a number that breaks our rules

- **What the backend builds.** A validator run on every public aggregate before it is written (MAP-3, MAP-12, GROWTH-11, PRESS_STATE-2/-7): sets `small_sample` when n < 24 and strips percentages; rejects files with rank or "top" fields, business names next to a negative or "not found" status, answer text, or a series crossing a model change; checks `method_version` and dates present. Failures go to the ops summary, not to the public.
- **Contract shape.** Internal; visible as `"guard": {"version":"g-1.0","passed":true,"flags":["small_sample"]}` in each public file, and `GET /api/air/v1/ops/guard_failures`.
- **Unlocks.** Safe publication of 43: 10–15; rules of team-state-media §2 enforced by code rather than memory.
- **Value.** Honesty; protects the press relationship from one bad number.
- **Effort.** 0.5 d (one validator class + specs).
- **Deps.** Any public aggregate (MAP-3).
- **Risks.** Over-blocking: flags explain why; the owner can see but not override a name-next-to-negative rule.
- **Evidence.** team-state-media §2 rules (1 Dec 2026); jury-feasibility B and C (30 Nov 2026).
- **When.** January, together with the first public file.

---

## 4. Order and totals

| When | Ideas | Backend days (est.) |
|---|---|---|
| December week 3 (only if a day frees up) | PRESS_STATE-12 export (or we do it from the API) | 0–0.5 |
| January weeks 1–2 | -1 nearby counts, -4 marks, -6 studies, -10 impact, -14 guard | 6 |
| January week 3 – February | -2 K of N, -3 register check, -5 access, -7 snapshots | 5 (plus MAP-7's 3) |
| February–March | -8 levy baseline, -9 research access, -11 help nearby | 3.5 |
| Later / optional | -13 ONS business counts | 0.5 |

Total ≈ 15–15.5 backend days, none of it inside the December 10.5-day plan. The map's own fix for the owner's request (drop the hotel group) needs no backend.

## 5. Not verified

- GLA's current hotel/serviced accommodation stock (the 2015 figure of 2,070 is from a search result; the 2026 GLA report was not opened).
- Nomis licence wording; ONSPD field-level conditions.
- Provider terms on research sharing and publishing benchmark counts (lawyer).
- Exact questions of the Commons committee call (page 403 on 30 Nov 2026).
- Any current Innovate UK competition that fits; English Tourism Week 2027 dates.
- All costs (estimates until the ledger exists); every effort estimate.

## Sources

| Source | URL | Read |
|---|---|---|
| Contract 1.7.1 | local `ai-connect/zeroeight-api-air-v1-contract-1.7.1-202611301500.txt` | 2 Dec 2026 (via context files) |
| Context files A, B, C | local `docs/hackathon-backend-2026-12-02/context-*.md` | 2 Dec 2026 |
| Map L-2d spec (town centres, FSA counts) | local `london/docs/L-2d-spec.md` §3.2–3.11 | 2 Dec 2026 |
| Map copy, `stay: 'Hotels and B&Bs'` | local `london/src/copy/en.ts:469` | 2 Dec 2026 |
| FSA register copy, counts by type | local `london-data/fsa/2026-12-01/` (counted tonight) | 2 Dec 2026 |
| Access test pack | local `docs/access-test-2026-12/` | 2 Dec 2026 |
| Team state-media-nonprofit (press, state, funding sources) | local `docs/hackathon-2026-12-01/team-state-media-nonprofit.md` | 2 Dec 2026 (its web facts seen 30 Nov 2026) |
| Other teams tonight (MAP, GROWTH, FACTS, RELIABILITY, MONEY) | local `docs/hackathon-backend-2026-12-02/team-*.md` | 2 Dec 2026 |
| VisitBritain, food safety and hygiene (accommodation serving food must register) | https://www.visitbritain.org/business-advice/food-safety-and-hygiene | 2 Dec 2026 (search result) |
| Council example, B&B registration | https://www.cornwall.gov.uk/business-trading-and-licences/business-regulatory-support/business-types/bed-and-breakfast-or-guest-houses/ | 2 Dec 2026 (search result) |
| GLA, a snapshot of tourist accommodation in London (2015 count 2,070) | https://data.london.gov.uk/blog/a-snapshot-of-tourist-accommodation-in-london | 2 Dec 2026 (search result, not opened) |
| GLA, Visitor Accommodation in London 2026 report | https://www.london.gov.uk/sites/default/files/2026-07/Visitor%20Accommodation%20in%20London%20-%202026%20report.pdf | 2 Dec 2026 (search result, not opened) |
| ONS UK business: activity, size and location | https://www.ons.gov.uk/businessindustryandtrade/business/activitysizeandlocation/datasets/ukbusinessactivitysizeandlocation | 2 Dec 2026 (search result) |
| Nomis UK Business Counts 2025/2026 release notes | https://nmprod.dur.ac.uk/articles/1444.aspx | 2 Dec 2026 (search result) |
| IBISWorld note on Nomis rounding to 5 | https://help.ibisworld.com/en/articles/13492338-uk-local-data-sourcing-and-methodology | 2 Dec 2026 (search result) |
| ONS terms (OGL, exceptions) | https://www.ons.gov.uk/help/termsandconditions | 2 Dec 2026 (search result) |
| VOA rating list licence (not OGL, per commentary) | https://www.liverpool.ac.uk/geographic-data-science/news/stories/title,986082,en.php | 2 Dec 2026 (search result; VOA not used) |
| FSA open data | https://ratings.food.gov.uk/open-data | 30 Nov 2026 (team-state-media), 2 Dec 2026 (MAP-7) |
