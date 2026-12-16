# Team MAP — public map and city data: what the backend should build

Written 2 Dec 2026 for the backend hackathon ("нужны идеи для бэкенда — сможем хакатон провести?"). Read-only work; nothing outside this folder was touched. The frontend side (`london/`) is as built on 2 Dec 2026 (L-2e); contract 1.7.1 is the source of truth (`c171:NNN` = line in `ai-connect/zeroeight-api-air-v1-contract-1.7.1-202611301500.txt`). Nothing here is a backend decision: we propose shapes the backend can start from, and it decides.

Conventions: `43: N` = idea N in `input-43-ideas-after-backend.md`; `H-N` = hackathon idea of 1 Dec; `№N` = TZ §15 request (`ai-connect/London-Through-AI-Eyes-TZ.md`); `B-N`, `E-N`, `P-N`, `G-N` = numbers in `context-asked.md` / `context-contract.md`. Every external number carries a source and the date it was read, or is marked **not verified**.

## 0. Коротко (по-русски)

1. Карта сегодня честна, но слепа: считает всё в браузере (до 240 запросов на один 30-дневный срез), не видит статус ответа и вид прогона, не знает координат названных мест, не может выйти в публичный режим и не умеет исключать негатив. Пятнадцать идей ниже закрывают это по порядку стоимости и законности.
2. **Декабрь (помещается в неделю 3 плана, если H68 не нужен):** одна миграция кодов и slug'ов (0.5 д), публичный адрес без cookies (0.5 д), ночные статические числа без текстов (2 д) с `meta.json` (0.5 д), плюс поля `air_run_id / run_kind / served_model / status` вместе с H65–H66 (+1 д) и час на `response_json` (H74, 0.1 д). Правило плана сохраняем: если неделя 1 сползла, режем снимки, не платный отчёт.
3. **Январь:** координаты названных мест только из открытых источников (реестр FSA + OS Open Names, OGL; Google нельзя), негатив/смещения в упоминаниях, модерация цитат с журналом, источники, общегородские счётчики слов и магнитов, ежемесячный «AI London Index» (JSON Feed), открытый файл чисел (Data Package), postcode → ближайший ориентир, заявки, короткие ссылки.
4. Ни одна идея не ранжирует заведения: везде дроби со знаменателем, `small_sample` при n < 24, алфавитный порядок, тексты ответов публично не отдаются до №12 и №14.
5. Что проверено сегодня в сети: OS OpenData под OGL с формулой атрибуции; OS Open Names (улицы, почтовые индексы, бесплатно, обновление раз в квартал); реестр FSA под OGL, файлы обновляются ежедневно, у строк есть широта/долгота (локальная копия 01.12: ~77 % строк первого файла с координатами, по боро 68–96 %); лицензии ONS (OGL + формулы OS/Royal Mail); позиция ICO: агрегированная статистика без согласия возможна, но без идентификатора посетителя; postcodes.io — MIT, данные ONSPD/OS Open Names; JSON Feed 1.1; Data Package. Текст самой OGL v3 сегодня не открылся (403) — помечено.

## 1. Where the map stands (facts, with sources)

- **What the browser does per landmark**: `/questions` once a session; `/responses?air_question_id=` per geo question (whole history, no `from/to`); `/analytics_data/{id}` per answer (`london/docs/L-2e-spec.md` §1, 2 Dec 2026). A 30-day read is about 240 requests (`ideas-no-backend-2026-12-02.md` §4). City-wide numbers are impossible without an aggregate (TZ t:1216 forbids N+1 on start).
- **Production data** (28 Nov 2026, `london-data/2026-11-28/README.md`): 17 points, 11 districts = boroughs, 76 geo questions (34 active), 6 topic tags; about 8 answers a night per landmark (2 questions × 4 models; Claude fails since 28 Nov on `max_tokens`, an established fact).
- **What the contract lacks for the map** (context-contract §6): no public path (every route needs the JWT, c171:12–19); no aggregates; `air_recognizeds` = title, notes, category (c171:131–136), no coordinates; `response_json`, `error_text`, `extracted` are columns (c171:146–148) and not API fields; no `air_runs`, `run_kind`, `served_model`; `/districts` = `{id, title}` (c171:344–352), `/points` has no slug and returns a client's own point with `place.company_id` (c171:571–580); `/llms` = `provider, model, active` (c171:512–526); `POST /questions` has no `air_point_id` (c171:295–298); no `negative_mention`, `quote_status`, citations, language.
- **Cookies on the API**: the API server sets a `visit_uuid` cookie and a second HttpOnly cookie on API responses (staging snapshot 24 Nov 2026, `context-data.md` §2.5). A public namespace must not.
- **Open data already pinned by the map** (`london/public/geo/manifest.json`, built 2 Dec 2026): ONS Local Authority Districts May 2026 (33 boroughs with codes `E09000001`…`E09000033` in `boroughs.geojson`), OS OpenMap Local / Open Roads / Open Greenspace 2026-10, NaPTAN, ORR, ONS mid-2025 population, DCMS, Natural England, Historic England, GLA town centres, Census 2021 TS024, and a local, unpublished copy of the FSA register (`london-data/fsa/2026-12-01/`, 33 files, 81,799 rows).
- **Backend capacity**: about 10.5 working days in December, weeks 1–2 taken by provider fixes, ledger, model migration and the paid report; week 3 holds "cookie-free public namespace (0.5)", "numbers-only public snapshots (2)", "FSA weekly copy (0.5)" as Must/Should (`team-backend-december.md` §2, 1 Dec 2026). Rule for cuts: drop public snapshots, not the paid report.

## 2. How the effort estimates were made

By analogy with the unit sizes the backend team itself accepted in the 1 Dec plan (`team-backend-december.md` §2: cookie-free namespace 0.5 d, numbers-only snapshots 2 d, FSA weekly copy 0.5 d, role flag 0.5 d, Monday email 1 d) and a rule of thumb for Rails work: **0.5 d** per additive migration plus serializer change with a test; **1 d** per new read endpoint with params, scoping and tests; **1.5–2 d** per nightly job with a backfill over existing rows. Estimates are backend days; our own work (hand-labelling, copy, lawyer questions) is listed separately. All are estimates until the backend sizes them.

## 3. The ideas (MAP-1 … MAP-15)

Order: the cheap December items first, then January in dependency order.

---

### MAP-1. One migration before any public link: codes, slugs, visibility

**What the backend builds.** One additive migration and serializer change: `air_districts.gss_code` (string, `E09…`, nullable for editorial neighbourhoods) and `air_districts.kind` (`borough | neighbourhood`); `air_points.slug` (ASCII, lowercase, hyphen, unique, immutable once published), `air_points.hidden` (boolean, owner takedown), `air_points.visibility` derived as `public` when `place_id IS NULL AND hidden = false AND point_category.code IN (famous, public_transport)`; `air_llms.code` (`chatgpt`, `claude`, `deepseek`, `grok`) and `air_llms.label`; `air_point_categories.code`. Id-based links keep working (the public files carry both `id` and `slug`).

**Contract shape (draft).**
```json
GET /api/air/v1/districts
[{"id": 1, "title": "Westminster", "kind": "borough", "gss_code": "E09000033"}]

GET /api/air/v1/points
[{"id": 2, "slug": "trafalgar-square", "title": "Trafalgar Square", "lat": "51.507923", "lng": "-0.12792",
  "hidden": false, "visibility": "public", "air_district_id": 1, "point_category": {"id": 2, "code": "famous", "title": "famous"}}]

GET /api/air/v1/llms
[{"id": 1, "code": "chatgpt", "label": "ChatGPT", "provider": "openai", "model": "gpt-4o", "active": true,
  "retires_on": "2027-01-14", "replaced_by": "gpt-6-luna"}]
```

**Unlocks.** B-16 (borough outline and Neighbourhood facts by code, not by title), N18 (`3 landmarks` under a borough name), O-44 borough filter, E-7 (AI data per borough in Compare), B-13 stable share links, B-11 pictograms by code, O-3 model labels, №15 (`hidden`, client points off any public file; jury A.4), 43: 13 (33 boroughs, 33 stories) and every public link that MAP-2/3/12/15 would otherwise mint on ids.

**Value.** Honesty and state: borough numbers can be joined to ONS and ORR open data by code (the map already holds the 33 codes); press links that never break; a client's business can never leak onto the public map.

**Effort.** 0.5 d (one migration, four serializers, a slug backfill for 17 points, a uniqueness test).

**Deps.** None. Must land **before** MAP-2/MAP-3 publish any URL.

**Risks.** Slugs changed later break links: make them immutable and keep an `air_point_slugs` history or a redirect. Title-based matching today (`&` = `and`) stays as the fallback until codes exist. The codes must match the ONS May 2026 release the map pins (a borough merger would change codes; none known).

**Evidence.** c171:34–37 (`air_districts`), c171:103–111 (`air_points`), c171:63–68 (`air_llms`), c171:98–101 (`air_point_categories`), c171:555–590 (`/points` sample with `place.company_id: 24` at 574); `london/public/geo/boroughs.geojson` (33 features with `code`, ONS LAD May 2026, built 2 Dec 2026); production holds 11 boroughs (`london-data/2026-11-28/README.md`); 1.8.0 proposal P-8 (`team-backend-december.md` §3, 1 Dec 2026).

**When.** December week 3 (any half-day of slack; it blocks nothing else and unblocks four frontend items).

---

### MAP-2. Cookie-free public namespace

**What the backend builds.** Read-only, token-less paths under `/api/air/v1/public/map/*` (or static files under `/ai-connect/london/data/*` written by the nightly job: the backend chooses; both are within the browser rule c171:6). Rules: **no `Set-Cookie` at all** (the `visit_uuid` and HttpOnly cookies the API sets today must not be set on these paths), no `Authorization` required, `Cache-Control: public, max-age=3600`, `ETag` + `If-None-Match` → 304, `Content-Type: application/json; charset=utf-8`, a per-IP rate limit (the TZ's 60 GET/min/IP), `X-Content-Type-Options: nosniff`. Only aggregates and place names: no answer text, no `findings` text, no client points (MAP-1 `visibility`). Server logs with the IP truncated (last octet zeroed) and no per-visitor id.

**Contract shape (draft).**
```
GET /api/air/v1/public/map/meta.json           (MAP-6)
GET /api/air/v1/public/map/anchors.json        (MAP-3)
GET /api/air/v1/public/map/anchors/{slug}.json (MAP-3)
GET /api/air/v1/public/map/city.json           (MAP-3, MAP-11)
GET /api/air/v1/public/map/index/feed.json     (MAP-12)
Response headers: Cache-Control: public, max-age=3600; ETag: "<sha256-12>"; no Set-Cookie
```

**Unlocks.** №6, H71, 43: 10 (public map for everyone, no sign-in), every public artefact below (MAP-3, 6, 11, 12, 13, 14, 15); the Fog layer as a public "prelude" (`team-map-bold.md` #1).

**Value.** Press and state: a map anyone can open is the only version a journalist or a borough officer will look at. Honesty: no tracking, no consent banner, nothing stored in the browser but the URL.

**Effort.** 0.5 d (the plan's own size: a controller namespace that skips the session middleware and the cookie, cache headers, a smoke test that asserts no `Set-Cookie`).

**Deps.** MAP-1 (nothing public on ids). Content comes from MAP-3; until then the namespace can serve `meta.json` alone.

**Risks.** PECR/ICO: the ICO page on storage-and-access exceptions (read 2 Dec 2026) says the statistical-purposes exception "does not allow you to monitor or track individual visitors", so any visitor id (cookie or fingerprint) would need consent; aggregate first-party counts with clear information and a "simple and free" way to object are described as within the exception. Keep public analytics to aggregate server-log counts and say so in How we count; the lawyer confirms before launch (TZ decision 27). Provider terms: no answer text on public paths until MAP-9 and MAP-10 (jury B, 30 Nov 2026).

**Evidence.** c171:3–7 (browser rules), c171:12–19 (JWT on every route); `visit_uuid` cookie on API responses (staging snapshot 24 Nov 2026, `context-data.md` §2.5); TZ §12 "Публичный режим" (18 Nov 2026: "бэкенд готов", not in the contract); ICO exceptions page, read 2 Dec 2026 (URL in Sources); `team-backend-december.md` §2 (0.5 d).

**When.** December week 3 (Must in the plan).

---

### MAP-3. Nightly static aggregates: numbers and names, never text

**What the backend builds.** A nightly job (after extraction) that writes three kinds of file for public landmarks only (MAP-1 `visibility = public`), from **plan** runs only (MAP-4 `run_kind`), excluding failed (`status != ok`) and unanalysed (`extracted = false`) answers from every denominator and saying how many were excluded; mentions with `negative = true` (MAP-8) excluded from `named_in` once that field exists. Periods: last run, 7 days, 30 days, all time (Europe/London dates). Every fraction carries its denominator; `small_sample: true` when n < 24; place lists **alphabetical**, never by count; no percentages. The job runs server-side over all geo questions regardless of company, which answers B-7 for the public map without exposing any client row.

**Contract shape (draft).**
```json
GET /public/map/anchors.json
{"generated_at": "2026-12-16T03:10:00Z", "data_rev": 41, "method_version": "1.0", "period_days": 30,
 "anchors": [
  {"id": 2, "slug": "trafalgar-square", "title": "Trafalgar Square", "lat": 51.507923, "lng": -0.12792,
   "borough_gss": "E09000033", "questions_active": 2, "first_checked_on": "2026-11-28",
   "last_run": {"date": "2026-12-15", "answers": 8, "answers_ok": 7, "places_named": 11},
   "p30": {"answers": 120, "answers_ok": 104, "failed": 12, "unanalysed": 4, "places_named": 38,
           "answers_naming_any": 96, "small_sample": false},
   "by_llm": {"chatgpt": {"answers_ok": 28, "answers_naming_any": 27}, "grok": {"answers_ok": 26, "answers_naming_any": 22}}}
 ]}

GET /public/map/anchors/trafalgar-square.json
{"anchor": {...as above...},
 "places": [
  {"recognized_id": 77, "slug": null, "title": "Monmouth Coffee", "named_in": 19, "of": 104, "top3_in": 15,
   "by_llm": {"chatgpt": {"named_in": 11, "of": 28}, "grok": {"named_in": 8, "of": 26}},
   "by_question": [{"air_question_id": 140, "named_in": 12, "of": 52}],
   "geo": null}
 ],
 "what_changed": {"last_7": {"answers_ok": 24, "places_named": 14}, "previous_7": {"answers_ok": 26, "places_named": 13},
                  "new_this_week": ["Café X"], "not_named_this_week": ["Café Y"], "small_sample": true},
 "excluded": {"failed": 12, "unanalysed": 4, "test_runs": 0, "negative_mentions": 0}}

GET /public/map/city.json
{"generated_at": "...", "landmarks": 17, "landmarks_asked": 17, "answers_ok_30d": 1800, "failed_30d": 190,
 "distinct_places_30d": 410, "places_named_at_2plus_landmarks": 23, "by_llm": {...}, "by_borough": [{"gss_code": "E09000033", "landmarks": 5, "answers_ok_30d": 600, "distinct_places_30d": 150}]}
```

**Unlocks.** №3 (stop-factor), P-5, 43: 10, 11 (plaque badge), 15, E-3; `Not asked yet` becomes real (README L-2a); the 240-request read drops to 2 files; B-19 in part (`excluded` counts city-wide); the Fog (`team-map-bold.md` #1) and "Last night in AI's London" (#3) get their nightly file; MAP-11 and MAP-12 read these files, not the database.

**Value.** Speed and cost (public map opens on two cached files), honesty (failed and test answers out of every fraction; the excluded counts are printed), press (city numbers exist for the first time), state (by-borough counts by GSS code).

**Effort.** 2 d (the plan's own size: one job, three serializers, Europe/London bucketing, a test that a client point and a failed row never appear).

**Deps.** MAP-1 (slugs, visibility, codes), MAP-2 (where the files live), MAP-4 (`run_kind`, `status`, `extracted` in the API; without them the job can still run, marking `excluded.test_runs: null` and saying so). `what_changed` needs 2 weeks of data (about 12 Dec on production, L-2e §1).

**Risks.** Any count reads as a ranking: alphabetical lists, no colour or size by count, `Not a ranking` in How we count (the frontend keeps its rules). `named_in` is overstated until MAP-8 negatives exist: the file says `negative_mentions: null` until then. Model change on 11 Dec 2026 (gpt-5 off, verified 30 Nov 2026) makes `by_llm` a split series: `meta.llms[].served_models_seen` (MAP-6) names it. Duplicate recognized titles (`Monmouth` / `Monmouth Coffee Company`, README L-2c) stay separate until a merge tool exists (MAP-7 queue).

**Evidence.** L-2e §1 (request chain), `ideas-no-backend` §4 (240 requests), TZ §15 №3 and §12 draft shapes (18 Nov 2026), `team-backend-december.md` §2–§3 (P-5, 2 d), README "Known gaps (L-2a)" (what fractions cannot exclude), c171:146–148 (`response_json`, `error_text`, `extracted` columns).

**When.** December week 3 **if H68 is not needed** (the plan's rule); otherwise January week 1.

---

### MAP-4. Runs, run kind, status and served model on every answer

**What the backend builds.** Table `air_runs {id, run_date (date, Europe/London), run_kind: plan | test | report, started_at, finished_at, answers_planned, answers_done, answers_failed, cost_usd (from H67), status}`; `air_responses.air_run_id`; and the per-answer fields already proposed in 1.8.0 exposed in `GET /responses` and `GET /analytics_data[/:id]`: `status (ok | failed | incomplete | pending)`, `error_code` (short, no provider text), `extracted`, `requested_model`, `served_model`, `web_search`. Retries never overwrite: a new row with `retry_of`. `GET /runs?from=&to=&kind=` (JWT) for the service panel.

**Contract shape (draft).**
```json
GET /api/air/v1/responses?air_question_id=140&from=2026-12-01&to=2026-12-15
[{"id": 146976, "air_run_id": 312, "run_kind": "plan", "run_date": "2026-12-14", "created_at": "2026-12-14T00:02:42Z",
  "air_llm_id": 5, "requested_model": "gpt-5", "served_model": "gpt-5-2025-08-07", "web_search": false,
  "status": "failed", "error_code": "incomplete_max_output_tokens", "extracted": false, "retry_of": null,
  "response_text": null, "category": "question"}]

GET /api/air/v1/runs?from=2026-12-01&to=2026-12-15
[{"id": 312, "run_date": "2026-12-14", "run_kind": "plan", "answers_planned": 136, "answers_done": 128, "answers_failed": 8, "cost_usd": 2.31, "status": "done"}]
```

**Unlocks.** №3 (run date and kind), №9, P-1, P-2, B-3, B-15, B-20 on production rows, 43: 22 (model change as a line on the chart), honest before/after across 11 Dec 2026 and 14 Jan 2027, the service panel's `6 of 24 answers failed and are excluded`, MAP-3's exclusions, MAP-13's `answers.csv`.

**Value.** Honesty first: today a test run or a failed answer counts like any other and lowers every fraction; every chart that compares weeks across 11 Dec is void without `served_model` (jury C, 30 Nov 2026). Money indirectly: the ledger (H67) hangs off `air_runs`.

**Effort.** +1 d beyond H65/H66 as planned (the status flag is in H65, `served_model` in H66; `air_runs`, `run_kind`, `air_run_id` and the two serializers are the extra day).

**Deps.** H65 (provider fixes) first; H67 (ledger) writes `cost_usd` into the same table.

**Risks.** `run_kind: report` must be stamped on paid-report runs so they never enter the map (Хакатон §4 "чтобы платные вопросы не попали в общие числа"). `served_model` comes from the provider response; where a provider does not return it, store `null`, never copy `requested_model` into it.

**Evidence.** c171:138–153 (columns), c171:606–665 (9 fields exposed), TZ §4 `air_runs` (t:186) and §15 №3, №9; `team-backend-december.md` §0.1, §3, §7 ("No retry that overwrites a row"); production empty rows 19–20 Nov 2026 (`context-data.md` §2.2); gpt-5 off 11 Dec 2026 and gpt-4o snapshots 14 Jan 2027 (verified 30 Nov 2026, not re-verified today).

**When.** December week 2, with H66 (before 10 Dec, so the 11 Dec night is stamped).

---

### MAP-5. Filters and geo questions over the API (cheap speed now)

**What the backend builds.** `GET /questions?air_point_id=`; `GET /responses?air_question_id=&from=&to=&air_llm_id=&category=&fields=meta` (`fields=meta` omits `request_text`/`response_text`); `GET /summaries?air_question_id=&latest=1`; `GET /fact_checkings?air_fact_id=`. `POST/PATCH /questions` accept `air_point_id` and optional `language` (BCP 47, default `en-GB`), with `air_offering_id` optional when `air_point_id` is set; `kind: geo | client | report | neutral_fact` on questions (the last two closed to the map, J4). Default order `created_at desc`; 422 with a body for a bad range.

**Contract shape (draft).**
```
GET /api/air/v1/questions?air_point_id=2            → geo questions of one landmark
GET /api/air/v1/responses?air_question_id=140&from=2026-11-15&to=2026-12-15&fields=meta
POST /api/air/v1/questions {"question": {"text": "Where can I get a good coffee near me?", "air_point_id": 2, "language": "en-GB", "kind": "geo", "active": true}}
→ 201 {"id": 186, "air_point_id": 2, "language": "en-GB", "kind": "geo", "own": true, "point": {...}}
```

**Unlocks.** №4, №11, P-3, q:102, q:109, B-8 (the 2 Dec speed note: 2.38 s of a 2.5 s start budget), 43: 21 (one question, 28 nights), 43: 35 (owner asks "from a landmark"), the "08:08 question of the day" (`team-map-bold.md` #3), H63 (pending owner decision §6.6), №2/B-1 language in part (43: 27, 28 later).

**Value.** Cost: the growing `/responses` list is read on every click in both frontends; a date filter is the cheapest saving the backend can make. Clients: an owner can add a question at a landmark without the superadmin.

**Effort.** 1 d (four query params with index use, two param additions, a `kind` enum, tests).

**Deps.** None; `kind` should agree with J4's design (the neutral fact question) so one enum serves both.

**Risks.** `from`/`to` must be inclusive dates in Europe/London or explicit timestamps; say which. `kind: report` rows must be filtered out of `/questions` for the map (or the map filters by `kind`).

**Evidence.** c171:295–298 (`POST /questions` params), c171:606–608 (`/responses` params), L-2e §1 (chain), `ideas-no-backend` §4 ("Slow"), 1.8.0 P-3, q:102 and q:109 open (`backend-questions-1.5.0.md`).

**When.** December week 2–3 if a day is free; otherwise January week 1. The filters alone (0.5 d) are worth doing in December.

---

### MAP-6. `meta.json`: data revision, models, start-here, methodology

**What the backend builds.** One small public file regenerated with MAP-3: `data_rev` (increments on every recount: merge, hide, retype, re-extraction), `latest_run`, `method_version`, `llms[]` with `code, label, active, retires_on, replaced_by, served_models_seen[]`, `default_languages`, `languages[] {code, answers_30d}`, `start_here[]` (rule from TZ 18.3: plan runs, ≥24 answers, pinned by the owner in the admin), `findings[]` (approved only; empty today), `counts`, `attribution` (the OGL lines for any third-party-derived field), `generated_at`.

**Contract shape (draft).**
```json
GET /public/map/meta.json
{"data_rev": 41, "generated_at": "2026-12-16T03:10:00Z", "latest_run": {"date": "2026-12-15", "kind": "plan"},
 "method_version": "1.0", "noise_rule": "min_n 24 per group",
 "llms": [{"code": "chatgpt", "label": "ChatGPT", "active": true, "retires_on": "2027-01-14", "replaced_by": "gpt-6-luna", "served_models_seen": ["gpt-4o-2024-11-20"]}],
 "default_languages": ["en"], "languages": [{"code": "en", "answers_30d": 1800}],
 "start_here": [{"slug": "trafalgar-square", "places_named_30d": 38}],
 "findings": [], "counts": {"landmarks": 17, "landmarks_asked": 17, "questions_active": 34, "answers_ok_30d": 1800},
 "attribution": ["Contains OS data © Crown copyright and database right 2026", "Source: Office for National Statistics licensed under the Open Government Licence v.3.0"]}
```

**Unlocks.** №17, B-17 (`rev` in Copy link and Cite: "Numbers may have changed since this link was made"), B-5 and O-3 (model labels; inactive models that still have answers), the first screen (`Start here`, `What we found`), MAP-12's model notes.

**Value.** Honesty (a link carries the revision it was made with), press (one file answers "how many, which models, since when").

**Effort.** 0.5 d, inside MAP-3's job.

**Deps.** MAP-1 (codes), MAP-3, MAP-4 (`served_model`).

**Risks.** `findings[]` must stay empty until the owner approves phrases in the admin (TZ decision 9); the file is public, so no draft text.

**Evidence.** TZ §12 `map/meta` and §15 №17, B-17 (`L-2-spec.md` §10), 1.8.0 P-2, c171:512–526 (`/llms` lacks id 3 used at c171:640).

**When.** December week 3 with MAP-3; January otherwise.

---

### MAP-7. Coordinates for named places from open data only (FSA register + OS Open Names)

**What the backend builds.** Fields on `air_recognizeds`: `lat`, `lng`, `postcode`, `street_name`, `geo_precision (address | street | postcode_district | none)`, `geo_source (fsa | os_open_names | manual | none)`, `fsa_id` (FHRSID), `chain_status (chain | small_group | independent | unknown)`, `register_rows_london` (count of register rows with the same normalised name), `match_status (none | candidate | confirmed | rejected)`, `match_score`, `matched_at`, `matched_by`. On `air_mentions`: `branch_inferred` (the name is a chain; the pin is the nearest branch to the landmark). A weekly job (H75: the register copy, 33 London authorities, free, no key) and a matcher: for each unmatched recognized name, candidates = register rows with a food `BusinessType` within 1 km of **the landmark whose question produced the mention** (the landmark's coordinates are known; "near me" questions carry them, observed 28 Nov 2026), normalised-name similarity (strip `Ltd`, `Limited`, `(K5)`, punctuation; token set), one clear winner → `candidate`; several → the owner's queue. Street-only fallback: when the answer text names a street and OS Open Names has that road within 1 km → `geo_precision: street`, the road's centroid. Postcode-district fallback from OS Open Names → `postcode_district`. Publication rule: the public files carry `geo` **only** for `confirmed` rows, or for `candidate` rows above a threshold validated on a hand-labelled sample of ≥300 checked by two people (the measured error rate goes into How we count). Admin: `GET /api/air/v1/map/recognizeds/queue`, `PATCH /api/air/v1/map/recognizeds/:id`, `POST /api/air/v1/map/recognizeds/:id/merge` (duplicates), each write logged.

**Contract shape (draft).**
```json
GET /api/air/v1/map/recognizeds/queue?status=candidate
[{"id": 77, "title": "Monmouth Coffee", "mentions": 19, "landmarks": ["trafalgar-square", "seven-dials"],
  "candidates": [{"fsa_id": 123456, "business_name": "Monmouth Coffee Company", "business_type": "Restaurant/Cafe/Canteen",
                  "postcode": "WC2H 9EU", "lat": 51.5141, "lng": -0.1268, "distance_m": 540, "score": 0.91}],
  "register_rows_london": 3, "chain_status_suggested": "small_group"}]

PATCH /api/air/v1/map/recognizeds/77 {"recognized": {"fsa_id": 123456, "match_status": "confirmed", "chain_status": "small_group"}}
→ 200 {"id": 77, "lat": 51.5141, "lng": -0.1268, "postcode": "WC2H 9EU", "geo_precision": "address", "geo_source": "fsa", "match_status": "confirmed", ...}

In public anchors/{slug}.json places[]: "geo": {"lat": 51.5141, "lng": -0.1268, "precision": "address", "source": "fsa", "chain_status": "small_group", "branch_inferred": false}
```

**Unlocks.** №1 (stop-factor), E-2, E-8, 43: 1–9 (places as points, magnets citywide, how near is "near", threads, street view, register match, new venues, independents vs chains, unnoticed districts), H28 H30 H33 H35 H46 H57, TZ decision 23 (`chain_status`), decision 15 (`branch_inferred`).

**Value.** Press and state (the first map of where AI actually sends people, with an honest error rate), the map's core promise, and the paid side later (a named-instead list with addresses in reports). Honesty: "recommended but not on the register" becomes measurable (H33), labelled as a register fact, not "does not exist".

**Effort.** 3 d backend (0.5 migration, 1.5 matcher + weekly copy job, 1 queue endpoints + log) **plus** our side: a 300-row hand-labelled sample by two people (about 2 person-days, not backend) before anything is published.

**Deps.** MAP-1 (public visibility), MAP-3 (where `geo` is published), H75 (register copy; the frontend already has a copy script, `L-2d-spec.md` §3.13). Not Google: Maps terms forbid use with a non-Google map and storing names/addresses (checked 30 Nov 2026; only a place ID may be stored).

**Risks.** Legal: the FSA data is under the OGL ("Use of proprietary food hygiene ratings information and services is subject to the terms of the Open Government Licence", read 2 Dec 2026); we never show ratings (the same page: using an inaccurate rating "may constitute a criminal offence"), only name and position. OS Open Names is OGL, free, quarterly; attribution "Contains OS data © Crown copyright and database right (year)" (OS open-data page, read 2 Dec 2026). Personal data: a register `BusinessName` can be a sole trader's own name; store only rows that match an AI-named place, keep `fsa_id` as the key, and keep the full register copy local (never published). Honesty: a wrong match puts a wrong pin on a public map; chains make a 1 km match near-certain (Pret A Manger 265 London rows) and false substrings are common (`Bao` inside 46 names; `Hawksmoor primary School`), so nothing is published before the error rate is measured; "not matched" says nothing (shops without food are not on the register; register coverage of positions is 68–96 % per authority). Defamation: no public line ever says a place "does not exist" or "is closed"; the register match is a fact about the register.

**Evidence.** c171:131–136 (`air_recognizeds`), c171:76–82 (`air_mentions`); `london/docs/L-2d-spec.md` §3.13–3.14 (221–3,102 rows within 1 km; Pret 265 rows; name variants; ≥300 sample); `london-data/fsa/2026-12-01/` (33 files, 81,799 rows; `Geocode/Longitude/Latitude`, `BusinessType`, `PostCode`, `FHRSID` fields seen in `FHRS501en-GB.xml`, 2 Dec 2026; 160 of the first 208 rows carry a geocode); FSA terms (read 2 Dec 2026), FSA open-data page (daily files, free, no registration; read 2 Dec 2026); OS Open Names product and overview pages (place names, roads, postcodes; free; three-monthly; read 2 Dec 2026); OS open-data page (OGL, attribution wording; read 2 Dec 2026); `team-backend-december.md` §5, §7 (Google terms, 30 Nov 2026); jury-feasibility A.2, G.6 (30 Nov 2026).

**When.** January weeks 1–3 (matcher first, queue second); the hand-labelled sample in parallel on our side. Nothing public before the error rate exists.

---

### MAP-8. Mentions that can be trusted: negatives, offsets, list length

**What the backend builds.** Extraction writes, per mention: `negative` (boolean: "avoid", "closed", "overrated", "not recommended" patterns, as the extraction model classifies, with `negative_reason_code`), `char_start`/`char_end` (offsets into `response_text`), `list_len` (how many places the answer lists), `branch_inferred` (MAP-7). `GET /analytics_data/:id` and the public files exclude `negative = true` from `named_in` and `top3_in`, and count them in `excluded.negative_mentions`. A one-off backfill re-extracts existing rows with the new schema (cost: the extraction model's per-answer estimate in `team-backend-december.md` §4, seen 30 Nov 2026, not re-verified).

**Contract shape (draft).**
```json
GET /api/air/v1/analytics_data/146980
{"id": 146980, "status": "ok", "extracted": true, "list_len": 5,
 "mentions": [{"id": 9001, "position": 2, "offset": {"start": 212, "end": 227}, "negative": false,
               "branch_inferred": false, "context": "…", "recognized": {"id": 77, "title": "Monmouth Coffee", "air_category_id": 2}}]}
```

**Unlocks.** №12 (the `negative_mention` half), B-14 (`list_len`, "2nd of 5"), E-5 (exact Replay marks for spelling variants), README L-2a ("`named` can be overstated"), MAP-3's honest `named_in`, MAP-13's `mentions.csv`.

**Value.** Honesty: a place named as "avoid" today counts as a recommendation. Press: "2nd of 5" is the sentence journalists understand.

**Effort.** 1.5 d (schema + extraction prompt/schema change + serializer) plus the backfill run.

**Deps.** MAP-4 (`extracted` and `status` in the API so the frontend can tell "not analysed" from "named nothing").

**Risks.** Negative classification is itself a model judgement; publish the rule in How we count and keep the negative mentions private (never a public line "AI said X is bad"). Offsets break if `response_text` is ever normalised after extraction: freeze the text at extraction.

**Evidence.** c171:76–82 (`position` nullable), c171:1017–1039 (`min_position: null`), L-2e §1 and §10 (offset, negative not in the contract), TZ §15 №12, README "Known gaps (L-2a)".

**When.** January week 2.

---

### MAP-9. Quote moderation, decision log and complaints (before any public text)

**What the backend builds.** `air_responses.quote_status (published | pending_review | hidden_auto | hidden_manual | taken_down)`, default `pending_review`; `claim_categories[]` (e.g. `closed`, `price`, `quality_opinion`, `legal_status`) filled by extraction; `air_moderation_events {response_id, from_status, to_status, reason_code, note, decided_by, decided_at}`; settings `subjective_quotes: hide | show_with_label`. Public files and public endpoints **never return `response_text` or `context` unless `quote_status = published`** (the field is absent, not empty); hidden answers stay in the numbers (`text_hidden: n`). Admin: `GET /api/air/v1/map/quotes/queue`, `PATCH /api/air/v1/map/responses/:id {quote_status, reason_code}`. Public intake `POST /api/air/v1/public/requests {kind: complaint, response_id, text, email?}` (MAP-14) sets `hidden_auto` within 24 h without any ownership proof (TZ 18.11.1); removal of a pin needs proof.

**Contract shape (draft).**
```json
PATCH /api/air/v1/map/responses/146980 {"response": {"quote_status": "published", "reason_code": "reviewed_ok"}}
→ 200 {"id": 146980, "quote_status": "published", "claim_categories": ["quality_opinion"], "moderation_events": [{"to_status": "published", "decided_by": 4, "decided_at": "2027-01-12T10:00:00Z"}]}

Public anchors/{slug}.json → "quotes": [{"response_id": 146980, "llm": "chatgpt", "run_date": "2026-12-15", "text": "…", "sources": [...]}]   // only published; "text_hidden": 3
```

**Unlocks.** №12 (stop-factor for public text), E-4 (public Replay, quotes, gems, postcard names), 43: 10 with text, 43: 15, `team-map-bold.md` #10 (receipts) in a reviewed form.

**Value.** Press (a quote is the proof, `competitors.md`), trust, and legal safety: a complaint hides first, a log shows who decided.

**Effort.** 2 d (fields, log table, two admin endpoints, the public-text guard with a test that a hidden row never serialises text, the 24 h auto-hide).

**Deps.** MAP-2, MAP-3, MAP-10 (sources must travel with any published text; provider terms), MAP-14 (intake), the lawyer's answers to TZ p.27 questions (publisher status, repetition rule, honest opinion, 24 h sufficiency).

**Risks.** Defamation (any public negative line about a named venue repeats a statement; jury B); provider terms (OpenAI: inline citations clickable and visible; Anthropic: notice that outputs can be wrong; jury B, 30 Nov 2026); personal data in complaints (email kept 12 months, TZ decision 16, deletion on request). Default to `pending_review`, so a bug publishes nothing.

**Evidence.** TZ §15 №12 and t:2050–2062 (18.11.1 extension), TZ §12 admin routes, L-2e §10 (E-4), jury-feasibility B (30 Nov 2026).

**When.** January weeks 3–4, after the lawyer.

---

### MAP-10. Sources per answer: one hour first, then citations

**What the backend builds.** Step 1 (H74, 0.1 d, this week): read 20 stored `response_json` rows per provider and answer in writing: is web search on; do the payloads carry citation structures; which fields. Step 2: `air_citations {id, air_response_id, url, domain, title, rank, kind: provider_citation | url_in_text, created_at}`; `responses[].web_search` (MAP-4) and `responses[].sources[]`; a backfill over stored rows; public `city.json.domains_cited[] {domain, answers, of}` (domains and counts only; no URLs to specific pages and no text until MAP-9).

**Contract shape (draft).**
```json
GET /api/air/v1/analytics_data/146980
{"id": 146980, "web_search": true,
 "sources": [{"rank": 1, "url": "https://example.org/menu", "domain": "example.org", "title": "Menu", "kind": "provider_citation"}]}

GET /public/map/city.json → "domains_cited_30d": [{"domain": "example.org", "answers": 41, "of": 1800}]  // alphabetical
```

**Unlocks.** №14, B-4 in part, E-1, 43: 16 (which sites AI cites citywide), 17 ("here is the page with the old phone number", private report), 18 (whose site AI reads instead of yours), H8 H22 H74; the legal precondition for MAP-9 (citations shown with searched text).

**Value.** Money (the paid report's "which page AI read"), press ("AI's London is written by these 12 sites"), honesty (an answer "from memory" is labelled so).

**Effort.** 0.1 d + 1.5 d (table, parser per provider, serializer, backfill).

**Deps.** Step 1 decides everything: if there are no citations because search is off, the choice is the owner's (switch search on, about ×3 the bill per `team-backend-december.md` §4 estimate seen 30 Nov 2026, or label answers "from memory" and drop "sources" from the site).

**Risks.** A cited page is not a proven cause of a statement (H74 risk; say "cited", never "because of"). Provider terms require visible, clickable citations whenever searched text is shown (jury B). Domain counts are safe; page URLs public only with the text they belong to (MAP-9).

**Evidence.** c171:146 (`response_json` column, no API field), c171:1141 ("As of my last update"), c171:926 (web_offerings samples "no internet access", 10 Nov 2026) vs the owner's 14 Nov 2026 statement that sites are read; TZ №14; `team-backend-december.md` §4 (search on/off unknown; triples the bill), H74 in the plan (result not recorded).

**When.** Step 1 December week 1 (already in the plan); step 2 January week 2 ("sources backfill (1)" sits in the plan's slack).

---

### MAP-11. City-wide text signals computed once a night (words, gems, magnets)

**What the backend builds.** A config table `air_signal_terms {kind: word | gem_phrase, term, active}` seeded with the map's published lists (24 words, 9 gem phrases; L-2e Q-1, published in How we count), and a nightly section in `city.json` and per anchor: `words[] {term, answers_containing, of}` (alphabetical; published only when a term appears in ≥5 different answers and the slice has ≥12 analysed answers: the frontend's thresholds, served from `meta.json` so both sides use one rule), `gems[] {term, answers, of}`, `magnets[] {recognized_id, title, landmarks_named_at, of_landmarks, answers_named_in, of_answers, geo?}` (a place named at k of 17 landmarks). Computed server-side over `response_text` and `air_mentions`, so the browser never reads 1,200 answers (L-2e Q-6 cap).

**Contract shape (draft).**
```json
GET /public/map/city.json → 
"words_30d": [{"term": "cosy", "answers": 212, "of": 1800}, {"term": "quiet", "answers": 97, "of": 1800}],
"gems_30d": [{"term": "hidden gem", "answers": 31, "of": 1800}],
"magnets_30d": [{"recognized_id": 77, "title": "Monmouth Coffee", "landmarks_named_at": 4, "of_landmarks": 17, "answers_named_in": 61, "of_answers": 1800}],
"signal_rules": {"word_min_answers": 5, "words_min_slice": 12}
```

**Unlocks.** E-3, 43: 15 (London in AI's words citywide), 43: 2 (magnets citywide), "more often than across London" comparisons in the drawer, `team-map-bold.md` #2 (same-answer lines between landmarks: `shared_places` per landmark pair can be a fourth list).

**Value.** Press (the best headlines are words and sameness, not rankings: "AI calls 212 of 1,800 answers 'cosy'"), speed (the Magnets panel stops being a 1,200-request read).

**Effort.** 1 d (SQL over text with the term table, two serializer sections, a test on the thresholds).

**Deps.** MAP-3 (the job and files), MAP-4 (exclude failed/test), MAP-7 for `geo` on magnets (optional).

**Risks.** Magnets read as a ranking of businesses: alphabetical, denominators, `Not a ranking`; the same "near me" text at 12 landmarks makes magnets partly an effect of the question (L-2e §13), so the file carries `questions_distinct`. Word matching is exact-token and English-only; say so.

**Evidence.** L-2e §4.2, §4.3, §4.13, §12 Q-1, Q-4, Q-6, §13; `input-43` 2, 15; TZ §15 №3.

**When.** January week 2, after MAP-3.

---

### MAP-12. "AI London Index": a monthly numbers-only feed for press

**What the backend builds.** A monthly job (first working day of the month, Europe/London) that writes `index/2026-12.json` and a JSON Feed 1.1 `index/feed.json` (`application/feed+json`) from MAP-3/4/11 data: landmarks asked; answers ok/failed; distinct places named; share of answers naming at least one place (as `k of n`); model agreement (places named by ≥2 models, of all places); words (alphabetical, top by count only inside the private admin); by-borough counts by GSS code (MAP-1); chain vs independent (after MAP-7); `served_models` per month with retirement notes; `method_version`; a fixed notice that AI answers can be wrong and that nothing here ranks businesses. Sentences are generated from templates with the numbers inserted, never by a model. One `_zeroeight` extension object carries the raw numbers for reuse.

**Contract shape (draft).**
```json
GET /public/map/index/feed.json   (Content-Type: application/feed+json)
{"version": "https://jsonfeed.org/version/1.1", "title": "AI London Index", "home_page_url": "…/ai-connect/london/", "feed_url": "…/index/feed.json",
 "items": [{"id": "2026-12", "url": "…/ai-connect/london/?month=2026-12", "title": "December 2026",
            "date_published": "2027-01-04T08:08:00Z",
            "content_text": "In December 2026 we asked 4 AI models 2 questions a night at 17 London landmarks: 3,560 answers, of which 3,210 came back (350 failed). They named 612 different places; 23 places were named at 2 or more landmarks. gpt-5 was retired by its provider on 11 Dec; December is therefore two series. AI answers can be wrong. Nothing here ranks businesses.",
            "_zeroeight": {"landmarks": 17, "answers_ok": 3210, "failed": 350, "distinct_places": 612, "by_borough": [{"gss_code": "E09000033", "answers_ok": 900}], "served_models": [...], "method_version": "1.0"}}]}
```

**Unlocks.** 43: 12 (monthly index for media), 43: 13 (33 boroughs, 33 stories: `by_borough` is the per-paper number), H35, H37 (an open monthly test of London answers), MAP-13 (the same numbers as a dataset).

**Value.** Press and state: a dated, repeatable monthly number is what a local paper or a borough officer can quote; it costs nothing per month once MAP-3 exists. It is also the product's proof of honesty (failed answers printed).

**Effort.** 1 d (a monthly job over existing files, two templates, the feed).

**Deps.** MAP-1, MAP-2, MAP-3, MAP-4, MAP-6; MAP-7 for chain/independent; the owner approves the sentence templates.

**Risks.** Journalists turn counts into rankings: the feed names no business in `content_text` (names live only in the per-anchor files, alphabetical); negative statements never appear. Small n in the first months (December on production is 4 models × 2 questions × 17 landmarks): print `small_sample` where n < 24 per group. Model changes split series (11 Dec 2026; 14 Jan 2027): the item says so.

**Evidence.** JSON Feed 1.1 spec (required `version`, `title`, `items[]`, item `id` and `content_text`/`content_html`, MIME `application/feed+json`, `_` extensions; read 2 Dec 2026); `input-43` 12–13; jury-feasibility C (the unit is the question; before/after across a model change is void; 30 Nov 2026).

**When.** January: first issue for December 2026 in early January (small, labelled), monthly after.

---

### MAP-13. Open numbers file for researchers (Data Package)

**What the backend builds.** A monthly `open/ai-london-YYYY-MM.zip` with `datapackage.json` and CSV resources, no answer text: `landmarks.csv` (slug, title, lat, lng, borough_gss, first_checked_on); `questions.csv` (id, landmark_slug, text, language, kind, active_from, active_to); `llms.csv` (code, label, provider, model, active, retires_on); `runs.csv` (run_id, run_date, run_kind, answers_planned, answers_done, failed); `answers.csv` (answer_id, run_id, run_date, landmark_slug, question_id, llm_code, served_model, web_search, status, error_code, extracted, list_len, n_places_named, n_negative); `mentions.csv` (answer_id, recognized_id, position, negative); `places.csv` (recognized_id, title, chain_status, geo_precision, lat, lng for `confirmed` only, borough_gss, fsa_id). `datapackage.json` carries `name`, `version` (semver), `created` (RFC 3339), `licenses` (proposal: CC BY 4.0 for our own numbers; the owner and lawyer decide), `sources` with the OGL attribution lines for ONS/OS/FSA-derived columns, SHA-256 per resource, and a `README` with the method version and the Anthropic-required notice (jury B).

**Contract shape (draft).**
```json
GET /public/map/open/ai-london-2026-12/datapackage.json
{"name": "ai-london-2026-12", "version": "1.0.0", "created": "2027-01-04T08:08:00Z",
 "licenses": [{"name": "CC-BY-4.0", "title": "Creative Commons Attribution 4.0"}],
 "sources": [{"title": "Office for National Statistics, Local Authority Districts (May 2026) Boundaries", "path": "https://geoportal.statistics.gov.uk/"},
             {"title": "Food Standards Agency, Food Hygiene Rating Scheme open data (OGL)", "path": "https://ratings.food.gov.uk/open-data"}],
 "resources": [{"name": "answers", "path": "answers.csv", "format": "csv", "mediatype": "text/csv", "hash": "sha256:…",
                "schema": {"fields": [{"name": "answer_id", "type": "integer"}, {"name": "run_date", "type": "date"}, {"name": "status", "type": "string", "constraints": {"enum": ["ok", "failed", "incomplete"]}}]}}]}
```

**Unlocks.** H72, 43: 14 (open numbers of London), 43: 43 (an accuracy registry with a university), H31, H37; reproducibility of every number in MAP-12.

**Value.** State and press ("open data" is the word a borough or a university responds to); honesty (anyone can recount our fractions); it costs one day and then nothing.

**Effort.** 1 d (CSV export from the MAP-3/4 tables, the descriptor, hashes, a zip).

**Deps.** MAP-1, MAP-3, MAP-4, MAP-8 (negatives); MAP-7 for coordinates (otherwise `places.csv` has no `lat/lng`).

**Risks.** Provider terms on publishing outputs: no text, no per-answer quotes; counts and ids only (jury B says numbers and names are the safe form). Personal data: an AI-named "place" title can be a person's trading name; the file holds what AI said, not register rows; the lawyer confirms the licence and the retention of `places.csv`. Licence of our own numbers: OGL is the public-sector licence; a company's own data is better released under CC BY 4.0 (proposal, not verified as the right choice).

**Evidence.** Data Package standard (`datapackage.json` at the top level, `resources` required, `name`/`licenses`/`id`/`$schema` recommended, `sources`, `version` semver, `created` RFC 3339; read 2 Dec 2026); ONS geography licences page (attribution wording; read 2 Dec 2026); OS open-data page (OGL, attribution; read 2 Dec 2026); FSA terms (OGL; read 2 Dec 2026).

**When.** January–February, after MAP-12's first issue.

---

### MAP-14. Postcode → nearest landmark, and public requests (no cookies, no storage of the postcode)

**What the backend builds.** `GET /api/air/v1/public/map/nearest?postcode=` resolving the postcode through a self-hosted postcodes.io (MIT; data: ONS Postcode Directory and OS Open Names, both OGL with attribution) or Code-Point Open loaded into Postgres (OGL; Royal Mail attribution line), returning the nearest **asked** landmark and its distance; the postcode is not logged. `POST /api/air/v1/public/requests {kind: question_suggestion | add_point | correction | complaint | export, air_point_id?, response_id?, text, email?, notify: bool}` with a honeypot field and a per-IP limit; `air_requests` with `email` kept 12 months and deleted on request; admin `GET /api/air/v1/map/requests`, `PATCH /api/air/v1/map/requests/:id {status, decision_note}` (who, when → log).

**Contract shape (draft).**
```json
GET /api/air/v1/public/map/nearest?postcode=SW1A%201AA
→ 200 {"postcode_district": "SW1A", "borough_gss": "E09000033", "nearest": {"slug": "trafalgar-square", "distance_m": 780}, "attribution": ["Contains OS data © Crown copyright and database right 2026", "Contains Royal Mail data © Royal Mail copyright and database right 2026", "Source: Office for National Statistics licensed under the Open Government Licence v.3.0"]}
→ 404 {"error": "unknown_postcode"}

POST /api/air/v1/public/requests {"request": {"kind": "question_suggestion", "air_point_id": 2, "text": "Ask about late-night food here", "email": null, "notify": false, "hp": ""}}
→ 201 {"id": 91, "status": "received"}   // 429 on the limit, 422 with a body on a bad kind
```

**Unlocks.** №16, №18, 43: 35 ("My place here?"), 43: 36 ("Put my station on the map"), the Fog's "Ask us to clear it" (`team-map-bold.md` #1), H10, MAP-9's complaint intake.

**Value.** Clients (a request form is the free check's doorway without a sign-in), state (a borough can ask for its station), honesty (corrections have an address).

**Effort.** 1 d (postcodes.io container or a Code-Point load, one GET, one POST with limits, one table, two admin routes).

**Deps.** MAP-1 (slugs), MAP-2 (namespace). PECR: an email given for `notify` is used for that notice only; no marketing without consent (ICO B2B page seen 30 Nov 2026; sole traders count as individuals).

**Risks.** Spam and abuse (honeypot, limit, no file uploads); personal data in free text (retention 12 months, deletion; privacy notice); the postcode itself can be personal data when combined, so it is resolved and discarded, never stored or logged. Northern Ireland postcodes (BT) have a separate licence for commercial use (ONS licences page, read 2 Dec 2026): out of scope for London, but reject `BT` rather than resolve it.

**Evidence.** TZ §15 №16, №18 and §12 (postcodes.io through the backend); postcodes.io GitHub page (MIT; ONSPD, OS Open Names; Docker self-hosting; read 2 Dec 2026); ONS geography licences page (postcode products: OS, Royal Mail and ONS attribution; read 2 Dec 2026); OS open-data page (Code-Point Open needs the Royal Mail line; read 2 Dec 2026); ICO exceptions page (read 2 Dec 2026).

**When.** January week 3.

---

### MAP-15. Short share links and a picture per landmark (server team)

**What the backend or server team builds.** `GET /ai-connect/london/f/:slug` → 302 to the full map URL with the landmark open (and `rev` from `meta.json`), plus a static `og:image` per landmark regenerated nightly from the public numbers (a plain PNG with the title, `named places: 38 in 104 answers`, the date, no business names) and `og:title`/`og:description` meta on the redirect page so a shared link previews honestly. No cookies, cache 1 h.

**Contract shape (draft).**
```
GET /ai-connect/london/f/trafalgar-square
→ 302 Location: /ai-connect/london/?anchor=trafalgar-square&rev=41
HTML head on the interstitial (for crawlers): <meta property="og:title" content="Trafalgar Square · London Through AI Eyes">
<meta property="og:description" content="38 places named in 104 AI answers, 30 days to 15 Dec 2026. AI can be wrong. Not a ranking.">
<meta property="og:image" content="/ai-connect/london/og/trafalgar-square.png">
```

**Unlocks.** E-6 (cut from L-2e: short links and og:image), 43: 12, 13 (sharing to press and local papers), the postcard and print features' "link back".

**Value.** Press: a shareable link with a truthful preview is how a story travels; cost is nearly zero.

**Effort.** 0.5 d (a redirect route, a nightly PNG template, cache headers).

**Deps.** MAP-1 (slugs), MAP-3 (numbers), MAP-6 (`rev`).

**Risks.** The preview must never show a business name or a rank; the image carries counts and the disclaimer only. Keep the interstitial free of scripts and cookies.

**Evidence.** L-2e §10 ("Short share links `/f/…` and og:image (server)"), E-6 in `context-asked.md` §4.

**When.** January, any half-day after MAP-3.

## 4. Timeline against the December capacity

| When | MAP items | Backend days | Fits? |
|---|---|---|---|
| Dec week 1 (1–4) | MAP-10 step 1 (H74, read 20 `response_json` rows) | 0.1 | Already in the plan |
| Dec week 2 (7–11) | MAP-4 (`air_runs`, `run_kind`, `air_run_id`, serializers) with H66; MAP-5 filters (`from/to`, `air_point_id`) if a half-day is free | 1 (+0.5) | Within H65/H66's week if the provider fixes land on time |
| Dec week 3 (14–18) | MAP-1 (0.5), MAP-2 (0.5), MAP-3 (2) + MAP-6 (0.5) | 3.5 | Only if H68 is not needed (the plan's rule: cut snapshots, not the report). If H68 runs, do MAP-1 and MAP-2 (1 d) and move MAP-3/6 to January |
| Slack (21–23) | nothing new; fixes | — | Freeze 23 Dec – 4 Jan |
| January w1–2 | MAP-3/6 if moved; MAP-5 rest; MAP-7 (3 d, with our 300-row sample); MAP-8 (1.5); MAP-10 step 2 (1.5); MAP-11 (1) | 7–9.5 | January is open |
| January w3–4 | MAP-12 (1), MAP-14 (1), MAP-9 (2, after the lawyer), MAP-15 (0.5) | 4.5 | |
| February | MAP-13 (1) | 1 | |

December total asked by this team: 4.6 d at most, 2.1 d if H68 runs. The paid report keeps priority; the map's public launch stays blocked on №1 (MAP-7), №3 (MAP-3), №12 (MAP-9) and the lawyer, as the TZ says.

## 5. Dependencies (one line each)

MAP-1 → MAP-2 → MAP-3 (+MAP-6) → MAP-11 → MAP-12 → MAP-13. MAP-4 feeds MAP-3's exclusions and MAP-13. MAP-7 needs MAP-1, MAP-3 and H75. MAP-8 needs MAP-4. MAP-10 step 1 decides MAP-10 step 2 and is a precondition of MAP-9's public text. MAP-9 needs MAP-10, MAP-14 and the lawyer. MAP-14 and MAP-15 need MAP-1 and MAP-2. MAP-5 stands alone.

## 6. Hard rules, checked against each idea

- **No ranking of businesses**: every list alphabetical; every count with `of`; `small_sample` under 24; no percentages; no colour, size or order by count in any public file (MAP-3, 11, 12, 13, 15).
- **No answer text in public** until MAP-9 (moderation with log) and MAP-10 (citations) exist; numbers and names only (MAP-2, 3, 11, 12, 13).
- **No personal data**: no visitor id or cookie on public paths (MAP-2); postcodes resolved and discarded (MAP-14); request emails 12 months and deletable (MAP-14); the full FSA register stays local; only matched rows are stored by `fsa_id` (MAP-7).
- **Open data under OGL only, with attribution**: ONS (boroughs), OS Open Names / Code-Point Open, FSA register; never Google geocoding on our map; no OSM, TfL or Wikidata (the map's standing rule, `ATTRIBUTION.md`).
- **Provider terms**: text shown only with visible citations and the "AI can be wrong" notice (jury B); Gemini stays out of text signals until the lawyer answers (L-2e Q-2); no model swap under an old label (MAP-4 `served_model`).
- **Contract rule**: every path proposed is under `/api/air/v1/*` or `/ai-connect/*`; nothing new is stored in the browser.
- **Owner decisions pending (1 Dec §6)** that these ideas touch: §6.3 (two offers only in December: the reason MAP-3 may slip to January), §6.5 (neutral fact question: shares the `kind` enum with MAP-5), §6.6 (H63: MAP-5's geo-question route would carry it, not decided here).

## 7. Not verified (say so wherever used)

- The text of the Open Government Licence v3.0 itself (two National Archives URLs returned 403 on 2 Dec 2026); the OGL is named as the licence by the OS open-data page, the FSA terms page and the ONS licences page, all read today.
- Whether OS Open Names' own page states the OGL (its product and overview pages say "open data", "free to use for everyone", updated every three months, but carry no licence text; the OS open-data page covers OS OpenData as a whole).
- The FSA API establishment field list from the live API (the help page needs an `x-api-version` header and lists no fields); fields were read from the local XML copy of 1 Dec 2026 instead.
- Whether web search is on in the nightly runs and whether `response_json` holds citations (H74 not yet done).
- The right licence for our own published numbers (CC BY 4.0 is a proposal for the owner and lawyer).
- Whether a Rails API controller in this app can be made cookie-free without touching the rest of the session middleware (an implementation detail for the backend).
- The gpt-5 (11 Dec 2026) and gpt-4o snapshot (14 Jan 2027) dates, Google Maps/Places terms, provider citation rules and the extraction cost: verified 30 Nov 2026 by the earlier teams, not re-verified today.
- The share of FSA rows with a geocode: 160 of the first 208 rows of one authority file (2 Dec 2026) and 68–96 % per authority from the L-2d build; not a full count.
- All effort figures: estimates by analogy, until the backend sizes them.

## 8. Sources

Local (all under `/Users/hereiam/dev/AICONNECT/`, read 2 Dec 2026):
- `ai-connect/zeroeight-api-air-v1-contract-1.7.1-202611301500.txt` (30 Nov 2026) — c171 line references.
- `docs/hackathon-backend-2026-12-02/context-asked.md`, `context-contract.md`, `context-data.md`, `input-43-ideas-after-backend.md` (2 Dec 2026).
- `docs/backend-questions-1.5.0.md` (to 1 Dec 2026); `docs/schema.md`; `docs/competitors.md`; `docs/design-facts-55-49/strategy.md`.
- `docs/hackathon-2026-12-01/Хакатон-2026-12-01.md` §4–§6, appendix; `team-backend-december.md`; `team-map-bold.md`; `jury-feasibility.md`; `jury-business.md` (30 Nov – 1 Dec 2026).
- `ai-connect/London-Through-AI-Eyes-TZ.md` §4, §12, §15 (18 Nov 2026).
- `london/docs/L-2-spec.md` §10; `L-2d-spec.md` §3.13–3.14; `L-2e-spec.md` §1, §10, §12, §13; `london/docs/ideas-no-backend-2026-12-02.md`; `london/README.md` "Known gaps".
- `london/public/geo/manifest.json`, `boroughs.geojson` (built 2 Dec 2026; 33 codes E09000001–E09000033).
- `london-data/2026-11-28/README.md` (production load); `london-data/fsa/2026-12-01/manifest.json` and `FHRS501en-GB.xml.gz` (register copy, fields and geocode).

Web (read 2 Dec 2026 unless stated):
- OS Open Names product page — https://www.ordnancesurvey.co.uk/products/os-open-names (place names, roads, postcodes; free; updated every three months).
- OS Open Names overview — https://docs.os.uk/os-downloads/products/addresses-and-names-portfolio/os-open-names/os-open-names-overview.md (settlements, road names and numbers, postcodes; location context fields; 1 m resolution).
- Code-Point Open — https://www.ordnancesurvey.co.uk/products/code-point-open (every GB postcode unit, about 1.7 million; free; quarterly; CSV/GeoPackage).
- OS Open USRN — https://www.ordnancesurvey.co.uk/products/os-open-usrn (street geometry with USRN; free; monthly).
- OS Places API — https://www.ordnancesurvey.co.uk/products/os-places-api (Public Sector and Premium plans only; not used here).
- OS OpenData licence and attribution — https://www.ordnancesurvey.co.uk/opendata ("OS OpenData is licensed under the Open Government Licence"; "Contains OS data © Crown copyright and database right (year)"; Code-Point Open adds "Contains Royal Mail data © Royal Mail copyright and Database right [year]").
- ONS geography licences — https://www.ons.gov.uk/methodology/geography/licences (OGL v3; attribution lines for boundaries, lookups and postcode products; BT postcodes need a separate licence).
- ONS Open Geography Portal — https://geoportal.statistics.gov.uk/ (home page only; the May 2026 LAD boundaries are pinned locally).
- FSA terms and conditions — https://ratings.food.gov.uk/terms-and-conditions (OGL; rating-image rules; inaccurate rating "may constitute a criminal offence").
- FSA open data — https://ratings.food.gov.uk/open-data (daily XML/CSV; free; no registration; longitude/latitude may be missing for private addresses).
- FSA API help — https://api.ratings.food.gov.uk/help (`x-api-version` header required; free; no keys "at this time").
- postcodes.io — https://github.com/ideal-postcodes/postcodes.io (MIT; ONS Postcode Directory, OS Open Names, Scottish Postcode Directory; Docker self-hosting). The `/about` page returned 404.
- ICO, storage and access technologies: exceptions — https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guidance-on-the-use-of-storage-and-access-technologies/what-are-the-exceptions/ (statistical-purposes exception for aggregate analytics; "does not allow you to monitor or track individual visitors"; clear information and a "simple and free" means to object).
- JSON Feed 1.1 — https://www.jsonfeed.org/version/1.1/ (required fields; `application/feed+json`; `_` extensions).
- Data Package standard — https://datapackage.org/standard/data-package/ (`datapackage.json`; `resources` required; `name`, `licenses`, `id`, `$schema` recommended; `sources`, `version`, `created`).
- Open Government Licence v3 — https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/ (403 on 2 Dec 2026; not read).
- Seen 30 Nov 2026 by earlier teams, not re-read today: OpenAI deprecations and web-search citation rules, Anthropic commercial terms, Google Maps Platform terms 3.2.3 and Places policies, Stripe, ICO B2B marketing (URLs in `team-backend-december.md` §8 and `jury-feasibility.md`).
