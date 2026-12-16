# Backend hackathon, 2 Dec 2026 — merged list K-1…K-105

Merged from nine teams: MONEY (16), MAP (15), FACTS (14), RELIABILITY (15), GROWTH (15), PLATFORM (16), SECURITY (15), PRESS_STATE (14), CONTRARIAN (14) = 134 team ideas -> 105 merged ideas. Every distinct idea is kept; duplicates are merged with their team ids listed. Team notes with full sources: team-*.md in this folder. Contract references `c171:NNN` = zeroeight-api-air-v1-contract-1.7.1. Nothing here decides the owner's pending §6 decisions; ideas that depend on them say so. All effort figures are estimates by analogy with team-backend-december.md, not the backend's own sizing. All money figures are estimates or proposals unless a dated source is given.

## 1. Owner's note tonight: "just say how many businesses are near"

All teams that touched it agree with the owner (PLATFORM-16, SECURITY-15, PRESS_STATE-1, CONTRARIAN-3 -> **K-1**):

- The map's "nearby" counts come from the FSA food hygiene register. Accommodation must register only if it serves or sells food (VisitBritain business advice and gov.uk/food-business-registration, page updated 25 Jun 2026, both read 2 Dec 2026). Hotels without food, aparthotels, serviced apartments and short lets are therefore missing or undercounted. The owner's doubt is right.
- Recount tonight of our copy (london-data/fsa/2026-12-01, 35 files, 81,799 rows): Hotel/B&B 969 rows (948 rated or exempt, 904 with a position) vs Restaurant/Cafe/Canteen 26,094 (24,405 rated or exempt, 23,947 positioned). Two teams quoted 948 and 969: both are right, one counts rated-or-exempt rows, the other all rows. The method line must say which (K-1 proposes rated-or-exempt).
- Real London hotel stock: **not verified** (a GLA 2015 figure of 2,070 seen only in a search snippet). No legal open short-let source found (not verified); booking-platform data is excluded by our rules.
- **Proposal:** say only "within 500 m: N places to eat (restaurants, cafés, takeaways), M pubs and bars, S food shops — FSA register, copy of <date>; a count, not a census". No hotel, B&B, apartment or Airbnb number anywhere.
- **Map (frontend, not backend):** drop the town-centre `stay` group — london/src/features/townCentre/townCentreLines.ts and london/src/copy/en.ts:469 ("Hotels and B&Bs") — in the next map build. Not changed tonight (london/src is out of scope for this workflow).
- **Backend** only if counts move to the server (AI check page, £29 report): K-1, 1–1.5 days, Dec week 2–3 or Jan week 1.

## 2. December fit (about 10.5 backend days, already planned)

The 1 Dec plan already fills weeks 1–2 with H65, H66, H67, H74, J4, J5, H70, H75 (6.6 of ~10.5 days per MONEY; 9.6 of 10.5 per PLATFORM's reading). Most ideas below re-express those items as contract shapes; genuinely new December work is small.

| Week | Already in plan, now with shapes | New, small, if a slot frees |
|---|---|---|
| 1 (2–4 Dec) | K-4 J5 isolation test; K-6 + K-7 provider fixes and status (H65); K-10 ledger + K-11 caps (H67); K-12 search audit (H74) | K-36 Stripe webhook (0.5, before the street on 5 Dec); K-5 error body (0.5); K-14 logs (0.5); K-17 map twice a week (0.5, owner's call); K-19 not-building paragraph (0.1) |
| 2 (7–11 Dec) | K-8 served_model + gpt-5 swap by Thu 10 Dec (H66); K-9 air_runs; K-22 neutral question + K-23 templates + K-24 visibility (J4/H70, needs §6.5) | K-20 place export for hand reports (0.5, replaces H68 for the first ten); K-13 retries; K-15 canary; K-16 watchdog; K-21 pulse (CSV) |
| 3 (14–18 Dec) | Branch rule of the plan: if ≥10 payments -> K-38 + K-39 (H68); else K-40 report links (H77) + K-76 namespace (H71) + K-78 snapshots (P-5) + K-75 codes | K-1 nearby counts (if wanted in December reports); K-41 place summary; K-43 auto-refund; K-105 parliament export (or 0 backend) |
| 21–23 Dec | H73 text for three places (K-52), K-49 consent ledger | — |

Contrarian minimum (CONTRARIAN): about 3.5 days gives money — K-6/K-7, K-8 one-day swap, K-4, K-20 — plus Payment Link without new code until ten payments.

## 3. Merged list

Tags: unlocks-money / unlocks-clients / unlocks-map / unlocks-press / honesty / security. Groups follow the 43-list logic: what must exist first.

### 0. Owner's note tonight: "just say how many businesses are near"

#### K-1 · Сколько заведений с едой рядом — без отелей, B&B и Airbnb (запрос владельца 02.12)

*Tags:* honesty, unlocks-clients, unlocks-money · *Merged from:* PLATFORM-16, SECURITY-15, PRESS_STATE-1, CONTRARIAN-3

- **What the backend builds:** Weekly job keeping a slim FSA register table for the 33 London authorities (fhrs_id, business_type, rated_or_exempt, lat, lng, postcode_district, la_code, file_date; no names, addresses or ratings) = slimmed H75. Radius count (PostGIS ST_DWithin or bbox+haversine) at fixed radii 250/400/500/800 m in groups eat (Restaurant/Cafe/Canteen, Takeaway), drink (Pub/bar/nightclub), shop (Retailers other, supermarkets). NO stay/hotel/B&B/apartment/short-let group. Place itself excluded. Place position from owner's FHRS id or owner-typed postcode via ONS Postcode Directory centroid, never Google.
- **Contract shape:** GET /api/air/v1/places/:id/nearby_counts?radius_m=500 and GET /api/air/v1/points/:id/nearby_counts?radius_m=500 -> {radius_m, centre:{source:'fsa_register'|'postcode_centroid'|'point'}, groups:{eat, drink, shop}, total, self_excluded:true, rule:'rated_or_exempt', register:{copy_date:'2026-12-01', files_dated_from, files_dated_to}, not_counted:'places to stay and short lets: listed only if they serve food', note:'A count, not a census; not a ranking.', licence:'Contains Food Standards Agency data licensed under the Open Government Licence v3.0.', method_version:'nearby-1.0'}; 422 {error:{code:'no_position'}}; PUT /places/:id/register_link {fhrs_id}
- **Unlocks:** Owner's plain line on AI check and in the £29 report: 'within 500 m: N places to eat, M pubs and bars; AI named 3'. Denominator for K-3. 43: 5, 6; H33, H75. Map side (NOT backend): drop the town-centre 'stay' group (london/src/features/townCentre/townCentreLines.ts, london/src/copy/en.ts:469) in the next map build.
- **Value:** Honesty: removes the hotel line the owner rightly doubts (the register lists accommodation only if it serves food). Clients/money: a checkable local number in the report, zero LLM cost.
- **Effort (backend days):** 1–1.5 (importer 0.5, radius count 0.5, routes+tests 0.25–0.5; analogy with L-2d §3.3 build step and H75). 0 if the report keeps taking the number from the frontend script.
- **Depends on:** H75 register copy (or the frontend copy of 1 Dec 2026); owner-typed postcode or FHRS id (K-39); owner's yes. Report use depends on owner decisions §6.
- **Risks:** Register positions off by metres (share on postcode centroid) and position coverage 68–96% by borough: never compare places or boroughs. FSA terms: never show or imply ratings; say when data was updated. Sole-trader names in rows: store none. Virtual-office clusters need a rule. Do not imply AI 'should' name all N.
- **Evidence:** Recount tonight (2 Dec 2026) of london-data/fsa/2026-12-01 (35 files, 81,799 rows): Restaurant/Cafe/Canteen 26,094 rows, 24,405 rated-or-exempt, 23,947 with position; Takeaway 9,390/8,566/8,724; Pub/bar 3,861/3,751/3,560; Retailers other 16,815/15,464/15,031; supermarkets 2,333/2,273/2,234; Hotel/B&B 969/948/904. The two teams' different figures (24,405 vs 26,094; 948 vs 969) are both right: rated-or-exempt vs all rows. Accommodation registers only if it serves food: visitbritain.org/business-advice/food-safety-and-hygiene and gov.uk/food-business-registration (updated 25 Jun 2026), read 2 Dec 2026. Real London hotel stock: not verified (GLA 2015 figure 2,070 from a search snippet only). Open short-let register: not verified; booking-platform data excluded by our rules.
- **When:** Map text: next L-build (frontend). Backend: Dec week 2–3 if wanted in December reports, else Jan week 1.

#### K-2 · Все виды бизнеса, а не только еда: ONS UK Business Counts по MSOA

*Tags:* honesty, unlocks-press · *Merged from:* PRESS_STATE-13

- **What the backend builds:** Yearly import of ONS UK Business Counts local units by MSOA for SIC 56.10, 56.30 (and only if the owner ever wants accommodation: 55.10, 55.20) with release date and rounding note; route per point's MSOA.
- **Contract shape:** GET /api/air/v1/points/:id/area_business_counts -> {msoa, release, rounded_to:5, classes:{'56.10':n,'56.30':n}, note:'VAT/PAYE-registered units only; most short lets not counted'}
- **Unlocks:** A non-food cross-check of K-1 if the owner ever asks for 'all businesses'.
- **Value:** Honesty; state trusts ONS numbers.
- **Effort (backend days):** 0.5
- **Depends on:** MSOA lookup for points (ONS, OGL).
- **Risks:** Rounded to 5, MSOA is not 'nearby', annual; misses short lets. Tonight's recommendation stands: no hotel number.
- **Evidence:** ONS UK business activity, size and location (search 2 Dec 2026); Nomis licence page not verified.
- **When:** Later, only on the owner's request

#### K-3 · «ИИ назвал K из N» по торговому центру и месяцу

*Tags:* unlocks-press, unlocks-map, honesty · *Merged from:* PRESS_STATE-2

- **What the backend builds:** air_town_centres from GLA Town Centre Boundaries (OGL); monthly job joining confirmed register matches of AI-named places (K-81 fsa_id) with centres: N food businesses (K-1 rule), K distinct named by AI, answers ok/failed from landmarks within 250 m, served models; static public file, names null.
- **Contract shape:** GET /api/air/v1/public/map/town_centres/:id/YYYY-MM.json -> {town_centre:{id,name,kind,borough_gss}, month, register_food_businesses, named_by_ai_distinct:{k,of_n}, answers:{ok,failed_excluded,questions,landmarks_within_250m}, served_models[], small_sample, names:null, note, method_version:'kofn-1.0'}
- **Unlocks:** 43: 5, 9, 13; H33, H35; GLA High Streets Data Service 'AI layer'.
- **Value:** State (BID/borough number), press ('AI named 9 of 110 places to eat').
- **Effort (backend days):** 1.5
- **Depends on:** K-1, K-81 (with measured error rate), K-76/K-78, K-7/K-9.
- **Risks:** Wrong matches move K: publish only with K-81's error rate; never 'ignores'; GLA boundaries indicative.
- **Evidence:** L-2d-spec §3.3–3.4 (GLA boundaries, Richmond 110, Brixton 246, measured 1 Dec 2026); HSDS prospectus (seen 30 Nov 2026).
- **When:** Jan week 3 – Feb

### A. Needs nothing first (foundations, December weeks 1–2)

#### K-4 · J5: изоляция компаний — правило в контракте и тест чужих id, включая публичные маршруты

*Tags:* security, unlocks-money · *Merged from:* SECURITY-1, MONEY-14, CONTRARIAN-13

- **What the backend builds:** One scoping layer resolving every id to air_places.company_id through the chain (nullable air_questions.air_offering_id, second path air_responses.air_offering_id, base_air_response_id chains); 'scope check before any LLM call or write'; CI request spec: two companies, every route with the other company's ids -> 404 (or 422 with body), never 200/401/403, no LLM call, no row written; extended to /public/reports/:token, /public/orders/:token/*, /public/teasers/:token; tokens random, never sequential; a new route without a scoping test fails the build. Orders live in a dedicated company with no air_points row.
- **Contract shape:** Contract 1.8.0 text: 'Every route returns only rows whose place belongs to the caller's company. Landmarks (air_points.air_place_id = null) are shared read-only. Foreign or unknown id -> 404 {error:{code:"not_found"}}; no LLM call, no write. 401 only for a missing or expired token.' Test matrix {route, id_kind, expected_status, llm_calls:0, rows_written:0}.
- **Unlocks:** Any paid account, H68/P-4, H77, partner links (43: 10, 31, 34); closes q:88, q:110, B-7.
- **Value:** Security/money: one leak with a paying client ends the product; costs half a day.
- **Effort (backend days):** 0.5 (plan's J5) + 0.5–1 if gaps are found
- **Depends on:** None. First.
- **Risks:** UK GDPR Art. 32; OWASP API1:2023 BOLA. The October leak is recorded, not reproduced: never state it as fact. A found hole is fixed before any money feature.
- **Evidence:** c171:95,127,141,151,153,571–580; context-contract §9; q:88 (open since 11 Nov 2026); jury-feasibility G.2 (1 Dec 2026); OWASP API Top 10 2023 (read 2 Dec 2026).
- **When:** Dec week 1 (in plan)

#### K-5 · Одно тело ошибки; «не твоё» = 404 и никогда не разлогинивает; OpenAPI

*Tags:* security, honesty · *Merged from:* SECURITY-2, PLATFORM-13 (errors, OpenAPI, ETag), RELIABILITY-2 (error body part), FACTS-12 (422 part)

- **What the backend builds:** Global rescue_from: 401 only for missing/invalid token; 404 foreign or unknown id; 422 validation with fields; 429 limits with Retry-After; 502/503 provider failure with a short code, never provider text; 403 only for role gates. OpenAPI 3.1 at /api/air/v1/openapi.json generated from code; ETag/Cache-Control on list reads.
- **Contract shape:** {"error":{"code":"not_found|invalid|rate_limited|provider_failed|forbidden_role|cap_reached","message":"short English","fields":{"title":["can't be blank"]},"request_id":"uuid","retry_after_s":60}}
- **Unlocks:** Honest error states in chat/why/summaries/facts; closes q:87, q:96 (part), q:108, q:138; base for every machine client (K-64).
- **Value:** Honesty: frontends can say why; security: does not reveal whether an id exists.
- **Effort (backend days):** 0.5 errors + 0.5 OpenAPI (estimate, ~8 controllers)
- **Depends on:** None; best with K-4.
- **Risks:** Never echo error_text from providers; both frontends sign out on 401/403 today.
- **Evidence:** c171:267–271; q:87, q:90, q:108 (11–14 Nov 2026), q:138 (1 Dec 2026); context-contract §10.
- **When:** Dec week 1 (errors); OpenAPI Dec week 3 or Jan

#### K-6 · Фиксы провайдеров: профиль запроса на каждую модель (H65, часть 1)

*Tags:* honesty, unlocks-money, unlocks-map · *Merged from:* RELIABILITY-1

- **What the backend builds:** air_llm_profiles {air_llm_id, max_output_tokens, effort, web_search, max_searches, user_location_json, timeout_s, valid_from} read by provider clients. Anthropic: send max_tokens (start 16,000; thinking counts inside it), explicit effort, no sampling params. OpenAI gpt-5 family/gpt-6.1-sol: max_output_tokens ≥25,000 or lower reasoning effort; status incomplete -> incomplete, not an answer; store reasoning_tokens. grok-4.7: read empty rows first. Step zero: error_text of answer 146976 and response_json of the 20 Nov empty row. Store provider stop/finish reason and model string.
- **Contract shape:** Internal profile row {air_llm_id:2, max_output_tokens:16000, effort:'medium', web_search:false, max_searches:2, user_location:{city:'London', country:'GB', timezone:'Europe/London'}, timeout_s:120, valid_from:'2026-12-03'}; frontends see results via K-7.
- **Unlocks:** Everything with fractions; H65; B-20; 'we ask ChatGPT and Claude' true again by 5 Dec.
- **Value:** Honesty and money: no paid report while 3 of 5 models are silent.
- **Effort (backend days):** 1.5 (one table, three client changes, reading 20 rows)
- **Depends on:** None. Pairs with K-10 (thinking tokens are billed).
- **Risks:** Longer answers cost more; reasoning-token hypothesis unverified (read rows first); never retry a 400 blindly.
- **Evidence:** london-data/2026-11-28/README.md ('max_tokens: Field required'); claude-api skill loaded 2 Dec 2026; OpenAI reasoning guide read 2 Dec 2026; team-backend-december §0.2–0.3.
- **When:** Dec week 1

#### K-7 · Статус и код ошибки у каждого ответа; неудачные не входят в знаменатели (H65, часть 2; P-1)

*Tags:* honesty, unlocks-map, unlocks-money · *Merged from:* RELIABILITY-2, CONTRARIAN-12, FACTS-4, MAP-4 (status part)

- **What the backend builds:** status + error_code on air_responses, air_fact_checkings, air_summaries; expose extracted, finish_reason; keep error_text internal. On fact checks also requested_model, served_model, web_search, asked_text, air_prompt_id/prompt_version, and pending_llm_ids on the fact. /analytics_data/:id for an unanalysed answer returns extracted:false, mentions:null (never []). All counts exclude non-ok answers and return excluded_n. Backfill: empty old rows -> failed, unknown_legacy.
- **Contract shape:** responses[] {id, air_question_id, air_llm_id, category, status:'ok|incomplete|failed|refused|skipped|pending', error_code:'provider_bad_request|provider_rate_limited|provider_overloaded|timeout|max_output_reached|refused|empty_text|model_not_found|cap_reached|batch_expired|extraction_failed'|null, finish_reason, extracted, response_text|null}; analytics {named_k, of_n, excluded_n}; fact_checkings[] {id, round, air_llm_id, status, error_code, requested_model, served_model, web_search, asked_text, asked_at, response:{…, air_prompt_id, prompt_version}|null}
- **Unlocks:** Map 'Claude: 6 of 24 failed and excluded'; facts page '1 answer did not come'; report denominators; B-3, B-15, B-20, q:95, q:126, q:127, q:138; 43: 22 (part), 10–15.
- **Value:** Honesty: precondition for selling any fraction.
- **Effort (backend days):** 1 + 0.5 for the facts half (inside H65's 2 days per CONTRARIAN-12)
- **Depends on:** K-6 fills the fields.
- **Risks:** Frontends must stop inferring failure from empty text; provider text stays out of JSON.
- **Evidence:** c171:145–148 vs c171:610–620; c171:363–373; q:127, q:138 open; london/README.md Known gaps (L-2a); team-backend-december §3 P-1.
- **When:** Dec week 1

#### K-8 · Какая модель ответила на самом деле; смена gpt-5 в один день (H66, №9, P-2)

*Tags:* honesty, unlocks-press, unlocks-map · *Merged from:* RELIABILITY-3, CONTRARIAN-6, MAP-1 (llm code part)

- **What the backend builds:** air_responses.requested_model, served_model (provider-returned string; null when absent, never copied), web_search, search_count. air_llms + code, label, retires_on, replaced_by_id, paused. air_llm_events {kind: added|paused|resumed|replaced|retired|profile_changed, at, note}. GET /llms lists every model with answers incl. inactive. Swap routine by Thu 10 Dec: new row for gpt-6.1-sol (never rename under old id). Two variants for the owner: overlap nights 7–10 Dec (RELIABILITY-3, +$0.53–1.89/night) or one-day switch without overlap (CONTRARIAN-6). Same for gpt-4o -> gpt-6-luna before 14 Jan 2027. Paid reports: exactly two models (CONTRARIAN-6).
- **Contract shape:** GET /llms item {id:5, code:'gpt-5', label:'ChatGPT (gpt-5)', provider:'openai', model:'gpt-5', active:false, paused:true, retires_on:'2026-12-11', replaced_by_id:6, events:[{kind:'replaced', at:'2026-12-10', note}]}; responses + requested_model, served_model, web_search, search_count
- **Unlocks:** 43: 22 (model change as a chart line); honest before/after for H2/H39/H41; map labels O-3, B-5; press story 'the night gpt-5 was switched off' (H66).
- **Value:** Honesty; 30-day products that survive December; press.
- **Effort (backend days):** 1 with overlap nights (plan's H66) or 0.5 without
- **Depends on:** K-6.
- **Risks:** gpt-4o alias date not verified (only snapshots named); a replacement is not an equivalent; overlap costs money and shows two series.
- **Evidence:** gpt-5/gpt-5-2025-08-07 off 11 Dec 2026, gpt-4o snapshots 14 Jan 2027 (verified 30 Nov 2026); OpenAI pricing read 2 Dec 2026; Anthropic deprecations page read 2 Dec 2026; c171:63–68, 512–526, 640.
- **When:** Dec week 2, done by Thu 10 Dec; gpt-4o half Jan weeks 1–2

#### K-9 · Прогоны как объекты: air_runs, вид прогона, air_run_id на каждом ответе (№3)

*Tags:* honesty, unlocks-map, unlocks-money · *Merged from:* MAP-4, MONEY-5 (schema in December, "run now" in January), RELIABILITY-4 (runs part)

- **What the backend builds:** air_runs {id, kind: nightly|test|stability|report|recheck|study|manual, run_date (Europe/London), air_order_id?, round, base_run_id?, requested_models, status: queued|running|done|failed|stopped_cap, started_at, finished_at, planned/done/failed/skipped calls, cost_usd, cap_usd, canary_json}; air_responses.air_run_id, retry_of (retries never overwrite). run_kind/run_date on responses and analytics points; the map counts only nightly; report runs never enter the map. GET /runs?from=&to=&kind= (role-gated). January (MONEY-5): POST /api/air/v1/public/orders/:token/run enqueues a report run (2 models × 12 questions × 2 repeats) with a mandatory per-run cap_usd (~$2), retry_of for failed rows, finished_at polled by the report page -> 202 {run_id, status:"queued"} | 409 already running | 402 unpaid.
- **Contract shape:** GET /responses?air_question_id=140&from=&to= -> [{id, air_run_id:312, run_kind:'nightly', run_date:'2026-12-14', …}]; GET /runs -> [{id, run_date, kind, planned_calls, done_calls, failed_calls, cost_usd, status}]
- **Unlocks:** №3 stop-factor, №9, B-3, B-15, B-20, P-1/P-2; test runs out of map fractions; report selects 'answers of my runs'; K-10 cost per run; K-44 rounds.
- **Value:** Honesty first: today a test or failed run lowers every fraction.
- **Effort (backend days):** Dec 0.5–1 beyond H65/H66; Jan +1.5 for "run now"
- **Depends on:** K-6, K-7; K-10 writes cost_usd.
- **Risks:** run_kind report must be stamped on paid runs; served_model null when absent.
- **Evidence:** c171:138–153, 606–665; TZ air_runs and №3 (18 Nov 2026); team-backend-december §3, §7; production empty rows 19–20 Nov 2026 (context-data §2.2).
- **When:** Dec week 2 with H66 (before the 11 Dec night)

#### K-10 · Леджер: стоимость каждого ответа, прогона и заказа; выручка в ops (H67)

*Tags:* unlocks-money, honesty · *Merged from:* RELIABILITY-4 (cost part), MONEY-12, CONTRARIAN-14 (counter part)

- **What the backend builds:** air_responses.usage_json {input, output, reasoning, cache_read, cache_write, searches, latency_ms} + cost_usd from dated air_prices {air_llm_id, valid_from, input/output/cached/batch prices, search_per_call_usd, source_url, seen_on}; sums on air_runs and air_orders; money block in ops summary: orders paid/delivered/refunded, revenue minor units, Stripe fee (optional), model cost, margin.
- **Contract shape:** response + usage {input_tokens:412, output_tokens:1388, reasoning_tokens:470, cache_read_tokens:0, searches:0}, cost_usd:0.0294, price_version; GET /ops/summary.orders {paid, delivered, refunded, revenue_minor, currency, stripe_fees_minor, model_cost_usd, margin_minor}
- **Unlocks:** Real cost instead of $2.44/$7.56-a-night estimates; £ margin per report; caps (K-11); 43: 37–39; H67.
- **Value:** Money: protects the ~£20 margin from a silent ×3 (search).
- **Effort (backend days):** 1 (+0.5 orders block once K-36 exists)
- **Depends on:** K-6 (usage captured).
- **Risks:** Provider usage fields differ (DeepSeek search in tokens; grok/deepseek search counts not verified); prices change -> dated table.
- **Evidence:** Prices read 2 Dec 2026 (Anthropic, OpenAI, xAI, DeepSeek pages); team-backend-december §4 (30 Nov 2026); stripe.com/gb/pricing (2 Dec 2026). All costs estimates until 100 real answers.
- **When:** Dec week 1

#### K-11 · Потолки, рубильник и лимиты на всех вызовах LLM (H67, часть 2)

*Tags:* unlocks-money, security · *Merged from:* RELIABILITY-5, SECURITY-5, CONTRARIAN-14 (cap order)

- **What the backend builds:** air_budgets {scope: global|company|run_kind|model, period: night|day|month|per_report, cap_usd|cap_calls, soft_pct, action}. Runner checks the ledger before each call; at cap remaining calls -> skipped/cap_reached, run stopped_cap; geo runs stop first, paid-report questions last. Rack::Attack throttles per user/company/IP on continue_chat, why_because, offerings, POST /summaries, POST /facts, public order/teaser routes; one running summary per question; air_llms.paused as kill switch. Starting values are proposals for the owner: $60/month global, $10/night, $6/report, 20 on-demand calls/company/day.
- **Contract shape:** 429 {error:{code:'cap_reached'|'rate_limited', retry_after_s:3600, scope:'company_month|user_minute|question_running'}} + Retry-After; GET /ops/summary.caps [{scope:'global', period:'month', cap_usd:60, spent_usd:23.4, pct:39, status:'ok'|'stopped'}]
- **Unlocks:** 43: 37, 38; fixed-price report without an open wallet; free teaser (K-45); public routes; q:103, B-8.
- **Value:** Money: a leaked token or script cannot spend the month.
- **Effort (backend days):** 0.5–1
- **Depends on:** K-10, K-5.
- **Risks:** Too-low limits block a live demo: start loose and log; a stopped run is partial (flag it); OWASP API4/API6.
- **Evidence:** c171:300–319; Хакатон §4 H67 ($60 proposal); team-backend-december §7; q:93, q:103.
- **When:** Dec weeks 1–2, sharing H67's day

#### K-12 · Поиск включён или нет: час на 20 строк, затем флаг на модели/вопросе и на каждом ответе (H74)

*Tags:* honesty, unlocks-money · *Merged from:* RELIABILITY-6, MAP-10 step 1, MONEY-8 step 1, CONTRARIAN-5

- **What the backend builds:** Rake task air:audit_responses LIMIT=20: per row model, search tool in request_json, citations in response_json (OpenAI url_citation, Anthropic web_search_result_location, xAI citations), finish reason, usage. Then the owner chooses: per-model web_search in K-6 profile, or per-question air_questions.web_search default false (CONTRARIAN-5: search only for paid-report questions, map from memory). Every response records web_search and search_count.
- **Contract shape:** question {…, web_search:false}; response {…, web_search:true|false|null, search_count:0}. Audit output (internal): response_id, model, search_tool_in_request, citations_in_response, finish_reason, tokens.
- **Unlocks:** 43: 16–18 only if citations exist; H8, H22, H74; honest landing wording ('from memory, dated' vs 'links to sources'); the cost decision for the whole plan.
- **Value:** Money (search ≈ ×3: $2.44 vs $7.56 a night, estimate) and legal attribution at once.
- **Effort (backend days):** 0.1 audit + 0.4–0.5 flag
- **Depends on:** None for the audit; K-6 for the flag.
- **Risks:** Search on -> citations required wherever outputs are shown (provider terms); user_location changes answers; OpenAI tool variants per model unclear.
- **Evidence:** c171:146 (response_json never in JSON), c171:1141 ('As of my last update'); Anthropic web search page, OpenAI pricing, xAI pricing read 2 Dec 2026; search on/off today not verified (H74 result unrecorded).
- **When:** Dec week 1 (audit), week 2 (flag)

#### K-13 · Повторы и идемпотентность: не перезаписывать и не платить дважды

*Tags:* unlocks-money, honesty · *Merged from:* RELIABILITY-9, PLATFORM-13 (idempotency), SECURITY-5 (Idempotency-Key)

- **What the backend builds:** One retry layer (SDK or app, not both): 429/500/529/network/timeout -> backoff with jitter, ≤3 attempts, per-provider concurrency; 400/401/403/404 -> no retry; refusal -> refused. Every attempt a new row (attempt, retry_of, is_final); charts count is_final only. Unique index (air_run_id, air_question_id, air_llm_id, attempt). Idempotency-Key header / client_request_id on every LLM-calling POST, scoped per company, 24 h. A pending summary for the same question is returned instead of a new one.
- **Contract shape:** POST /responses/:id/continue_chat {message, client_request_id} + Idempotency-Key -> same body and one LLM call on repeat; responses[] + attempt, retry_of, is_final
- **Unlocks:** q:93 (a 504 no longer means pay again), q:103; honest counts; batch custom ids (K-71).
- **Value:** Money and honesty.
- **Effort (backend days):** 1
- **Depends on:** K-7.
- **Risks:** Anthropic SDKs already retry twice by default: stacked layers multiply calls; both frontends send the key.
- **Evidence:** claude-api skill error-codes (2 Dec 2026); team-backend-december §7; q:93 open since 11 Nov 2026.
- **When:** Dec weeks 1–2

#### K-14 · Логи без персональных данных и секретов

*Tags:* security · *Merged from:* SECURITY-7

- **What the backend builds:** filter_parameters for token, code, air_jwt, authorization, email, password, response_text, request_text, facts_json, comment; strip token query from access logs; JSON logs with ids only; log retention N days; no answer texts in error trackers.
- **Contract shape:** No API change. Log line {ts, request_id, user_id, company_id, method, route_name, status, ms, llm_calls, error_code}; request_id in error body (K-5).
- **Unlocks:** Support by request id; DPIA claims (K-48).
- **Value:** Security/law: logs are the forgotten copy of personal data.
- **Effort (backend days):** 0.5
- **Depends on:** None
- **Risks:** UK GDPR minimisation and storage limitation.
- **Evidence:** c171:11 (token in URL), c171:145; ICO storage limitation guidance (read 2 Dec 2026).
- **When:** Dec week 1 (with H65)

#### K-15 · Канарейка перед прогоном: падать сразу, а не 170 раз

*Tags:* honesty · *Merged from:* RELIABILITY-15

- **What the backend builds:** Before each run, per active model: Models API lookup where available and one minimal real call with the production profile (production max_tokens). Failure -> model skipped for that run (model_not_found|provider_auth|provider_bad_request), others proceed, alert (K-16); results in air_runs.canary_json.
- **Contract shape:** air_runs.canary_json {"claude-opus-5-5":{ok:true, ms:2300}, "gpt-5":{ok:false, error_code:'model_not_found'}}; visible in GET /ops/runs/:id
- **Unlocks:** No more nights of nulls; retirement dates become actionable.
- **Value:** Honesty and state; under $0.02 a night (estimate).
- **Effort (backend days):** 0.5
- **Depends on:** K-6, K-7
- **Risks:** A passing canary does not guarantee the run; a tiny max_tokens on Opus 5.5 can end at max_tokens because thinking counts inside.
- **Evidence:** Anthropic deprecations page read 2 Dec 2026 (404 after retirement, 60 days' notice); claude-api skill; london-data/2026-11-28/README.md (the unnoticed 400).
- **When:** Dec week 2

#### K-16 · Сторож: одно утреннее сообщение, только когда что-то не так

*Tags:* honesty · *Merged from:* RELIABILITY-14

- **What the backend builds:** Job at 07:30 Europe/London writing air_alerts and sending one internal digest (team e-mail or chat webhook; no client data) when: nightly run not done; a model's failure share >25% with n≥8; month-to-date cost >80% of cap; a model retires within 14 days; a queue job older than 30 min; canary failed.
- **Contract shape:** GET /api/air/v1/ops/alerts -> [{kind:'model_failures', at, payload:{code:'grok-4.7', failed:5, of:34}, resolved_at:null}]
- **Unlocks:** Catches the next 'Claude silent for four nights' (28 Nov -> 2 Dec) on the first morning.
- **Value:** State, honesty.
- **Effort (backend days):** 0.5
- **Depends on:** K-10 (can run on the ledger alone)
- **Risks:** Alert fatigue; batch runs (K-71) finish later.
- **Evidence:** context-data §4.2 (Claude failing since 28 Nov; B-20 raised 30 Nov 2026).
- **When:** Dec week 2

#### K-17 · Вопросы карты дважды в неделю, а не каждую ночь

*Tags:* unlocks-money, unlocks-map · *Merged from:* CONTRARIAN-7

- **What the backend builds:** Schedule per question group: run_days ['mon','thu'] for geo questions; client and report questions stay nightly.
- **Contract shape:** Admin setting only; map reads created_at/run_date and says 'asked on Mondays and Thursdays'.
- **Unlocks:** Map within the TZ budget; money stays for paid reports.
- **Value:** Money: about $73 -> $21 a month from memory for 34 questions (recomputed from team-reliability §2, estimate).
- **Effort (backend days):** 0.5
- **Depends on:** None
- **Risks:** Fewer answers = more noise: always show n; affects what_changed windows (K-78).
- **Evidence:** team-reliability §2 (estimates, 2 Dec 2026); TZ map budget $30/$130 a month.
- **When:** Dec week 1 (owner's call)

#### K-18 · Пауза для гео-вопросов, которые никто не открывает

*Tags:* unlocks-money · *Merged from:* CONTRARIAN-8

- **What the backend builds:** Server-side last_viewed_at on a question (updated when a signed-in user reads its responses/analytics); weekly job sets active:false on geo questions not opened for 21 days, logged and reversible. Paid-client questions untouched.
- **Contract shape:** question {…, last_viewed_at, auto_paused_at|null}
- **Unlocks:** Spend follows attention (34 of 76 geo questions active).
- **Value:** Money, state.
- **Effort (backend days):** 0.5
- **Depends on:** None (server log only, nothing stored in the browser)
- **Risks:** Gaps in data: label 'paused: not opened for 21 days'; public map continuity may matter more than views (owner decides).
- **Evidence:** context-data §2.1 (34 of 76 active, 28 Nov 2026); saving size not verified.
- **When:** Dec week 3 or Jan

#### K-19 · Список «не строим сейчас» — абзац в журнале контракта 1.8.0

*Tags:* honesty · *Merged from:* CONTRARIAN-4

- **What the backend builds:** Nothing; one changelog paragraph listing what is deferred (see Kill list section).
- **Contract shape:** '1.8.0 · Deferred: public/map/*, ops/runs, partner role, mcp, outgoing webhooks, gemini, air_citations, quote_status, geocoding of air_recognizeds' (final list per owner).
- **Unlocks:** Closes ~20 open requests with an honest 'not now'; frontends stop waiting.
- **Value:** State: less correspondence.
- **Effort (backend days):** 0.1
- **Depends on:** Owner decision §6.3 (two offers only in December).
- **Risks:** None; reversible.
- **Evidence:** context-asked: 36 open questions, map requests №1–№18, B-1…B-20 (2 Dec 2026).
- **When:** Dec week 1

#### K-20 · JSON-выгрузка по месту для ручного отчёта (вместо H68 для первых десяти)

*Tags:* unlocks-money · *Merged from:* CONTRARIAN-1

- **What the backend builds:** GET /places/:id/export.json?from=&to= (own company, owner role): place, questions, all answers with status/served_model, place mentions, facts with marks. Read-only, no new tables.
- **Contract shape:** {place:{id,title}, period:{from,to}, questions:[{id,text,kind}], answers:[{id, air_question_id, served_model, status, created_at, response_text, named, position|null}], facts:[{id, fact, mark, checked_at}], generated_at}
- **Unlocks:** H69 hand report in ~10 minutes; 43: 31 without the order flow; later the same JSON feeds K-40.
- **Value:** Money in December for 0.5 day instead of 3 (H68).
- **Effort (backend days):** 0.5 (one serializer over existing joins)
- **Depends on:** K-7 status; K-4 covers the route.
- **Risks:** Contains answer texts: owner only, never public, no token links.
- **Evidence:** context-data §0 item 7 (2 Dec 2026); team-backend-december §2 (H68 = 3 d).
- **When:** Dec weeks 1–2

#### K-21 · Одна метрика: повторная оплата за 35 дней (GET /ops/pulse)

*Tags:* unlocks-money · *Merged from:* CONTRARIAN-2

- **What the backend builds:** Role-gated read: Stripe payments (payment id, amount, paid_at, hashed customer id) from a weekly CSV, later from the webhook (K-36), linked to places; repeat_paid_35d with n.
- **Contract shape:** GET /ops/pulse -> {as_of, first_payers, repeat_paid_35d, reports_delivered, reports_with_confirmed_wrong_fact, refunds, model_cost_gbp_month, cap_gbp, geo_runs_paused}
- **Unlocks:** The owner sees whether the product works; jury business: judge by those who move to a monthly plan.
- **Value:** State: stop building what nobody pays for twice.
- **Effort (backend days):** 0.5 with CSV, 1 with webhook
- **Depends on:** Role flag (K-57) or superadmin only; cost line from K-10.
- **Risks:** No personal data needed; customer id hashed. Counts, not percentages.
- **Evidence:** jury-business (1 Dec 2026); Stripe webhook rules (team-money §3, read 2 Dec 2026).
- **When:** Dec week 2 (CSV); webhook Jan

### B. Needs the neutral question J4 first (owner decision §6.5 pending)

#### K-22 · Вид вопроса/факта: нейтральный (J4) — правда владельца никогда не попадает в промпт

*Tags:* honesty, unlocks-money, unlocks-clients · *Merged from:* FACTS-1, MONEY-4 (kind part), CONTRARIAN-11, MAP-5 (kind enum)

- **What the backend builds:** One shared enum: air_questions.kind (client default | geo | report | neutral_fact) and air_facts.kind (echo for existing rows | neutral) with question_text (no answer inside), expected_value (stored, never sent), answer_type (time|phone|url|yes_no|text); optional air_places.area. Prompt type fact_neutral; responses category fact_neutral excluded from /analytics_data, map and public aggregates. request_text holds the exact text sent incl. the appended English requirement. Facts page 'AI knows' counts neutral checks only; existing rows relabelled 'how AI retells your words'.
- **Contract shape:** POST /api/air/v1/facts {fact:{air_place_id:3, kind:'neutral', title:'Friday closing time', question_text:'What time does {place} close on Fridays?', expected_value:'23:00', answer_type:'time'}} -> 201 {…}; POST /questions {text, air_offering_id, kind:'neutral_fact'|'report'|'geo'} -> {…, kind}; contract sentence: map and public routes return kind='geo' only.
- **Unlocks:** 43: 24–26; H2 (+H41, H58); 'wrong facts first' in the £29 report; jury A.1's 15 H-ideas (H2 H9 H13 H16 H21 H25 H31 H39 H41 H42 H44 H49 H57 H58 H59); q:137.
- **Value:** Honesty and money: the one change that turns an echo into 'AI said 22:00, you close at midnight' — what the report sells.
- **Effort (backend days):** 1 (plan's J4)
- **Depends on:** Owner decision §6.5; K-6 so Claude answers.
- **Risks:** A question with the name still primes the model (report says so); expected_value is the owner's word; allergens excluded; sole-trader phone is personal data.
- **Evidence:** c171:369–371, c171:438 (echo); q:130, q:137; design-facts-55-49/strategy.md ask 2 (1 Dec 2026); jury-feasibility A.1, G.1; Хакатон §4 J4, §6.5.
- **When:** Dec week 2 (7–11), the day the owner says yes

#### K-23 · Словарь шаблонов: 12 бизнес-вопросов (кафе/ресторан/отель) + 12 вопросов о доступности

*Tags:* unlocks-money, unlocks-clients, honesty · *Merged from:* FACTS-2, MONEY-4 (templates and rendering)

- **What the backend builds:** air_question_templates {code, category_code, kind, topic, answer_type, text_en with {place} {area} {postcode} {nearest_station}, has_name, position, active_from, active_to, active}. Report set per category: 8 without the name (area+type, landmark/station, occasion, visitor phrasing, seasonal) + 4 with the name (Friday closing, booking/phone, known for, what matters to guests); access set from docs/access-test-2026-12/questions.csv (topic access, internal only). After facts arrive, render into air_questions (kind report, air_order_id) so the existing nightly run answers. Text copied at creation. CSV load via Active Admin; owner reviews wording.
- **Contract shape:** GET /api/air/v1/fact_templates -> [{key:'closes_friday', topic:'hours', answer_type:'time', question_en:'What time does {place} close on Fridays?', category_codes:['cafe','restaurant'], has_name:true, active:true}]; air_questions + air_order_id, template_code; report JSON questions[] {id, kind, has_name, text}
- **Unlocks:** 43: 24–26; report's 12 questions; H13 branches; seasonal sets (K-35); access test (K-100).
- **Value:** Comparable counts across places and rounds; the owner need not invent neutral wording.
- **Effort (backend days):** 0.5 (plan's H70) + 0.5 rendering
- **Depends on:** K-22; K-39 for {place}/{postcode} (hand-entered meanwhile). Access rows wait for a DDPO partner.
- **Risks:** 12 questions × 2 repeats = 12 units, not 48: both denominators; 'we named the place in 4 of 12 questions'; access answers never published as information.
- **Evidence:** Хакатон §3 report content and §4 H70 (1 Dec 2026); docs/access-test-2026-12/ (1 Dec 2026); jury-feasibility C (28 Dec 2026 bank holiday).
- **When:** Dec week 2 with K-22

#### K-24 · Колонка видимости internal | map | public на вопросах и фактах, с тестом в CI

*Tags:* honesty, security, unlocks-map · *Merged from:* FACTS-9

- **What the backend builds:** visibility on air_questions and air_facts (default internal); one rule: nothing != map enters landmark aggregates, nightly snapshots, /public/*, ops city counts; nothing != public returns text without a JWT. CI test: a report place with 12 questions and 4 facts under a second company never appears in any map/public read.
- **Contract shape:** air_questions.visibility, air_facts.visibility ('internal'|'map'|'public', default 'internal'); rows in GET /questions and /facts carry it.
- **Unlocks:** Every public idea without fear that paid questions move London numbers; report 'separate company, no map point' enforceable.
- **Value:** Honesty and state: one-sentence counting rule.
- **Effort (backend days):** 0.3 (inside J4's day)
- **Depends on:** None; sibling of K-4.
- **Risks:** Default must be internal so a forgotten flag hides rather than publishes.
- **Evidence:** Хакатон §4 J4 (1 Dec 2026); context-data §6 step 4; jury-feasibility A.4 (client point in /points, c171:571–580).
- **When:** Dec week 2, inside K-22

#### K-25 · Гигиена фактов: фильтры, мягкое удаление, own/editable, comment:null

*Tags:* honesty · *Merged from:* FACTS-12

- **What the backend builds:** GET /fact_checkings?air_fact_id=&round=&status=&air_llm_id=; DELETE /facts/:id soft-deletes (deleted_at) and keeps checks and marks; own/editable on facts; comment:null clears; a mark never moves air_facts.updated_at; asked_text replaces the created_at heuristic.
- **Contract shape:** GET /fact_checkings?air_fact_id=7&status=received&air_llm_id=1; DELETE /facts/7 -> 204; GET /fact_checkings?air_fact_id=7&include_deleted=1 (owner); facts rows + own, editable, deleted_at
- **Unlocks:** 43: 19; every facts-page state; page cost as checks grow; closes q:125, 128, 129, 131 rests.
- **Value:** Honesty: page shows exactly what was asked and when; deleted fact does not erase paid proof.
- **Effort (backend days):** 0.5
- **Depends on:** None
- **Risks:** None legal.
- **Evidence:** q:125, q:128, q:129, q:131 (30 Nov 2026), q:138 (1 Dec 2026); c171:354–488.
- **When:** Dec weeks 1–2

#### K-26 · Спросить снова: круги, потолок, ничего не перезаписывается

*Tags:* unlocks-money, honesty · *Merged from:* FACTS-3 (and the rerun mechanics of MONEY-10)

- **What the backend builds:** POST /facts/:id/recheck creates a new round for all active models (or llm_ids); air_fact_checkings.round, asked_text, asked_at; cap per fact per 30 days (proposal 3) and per company per month (proposal 30) in superadmin; earlier rounds never deleted. GET /facts/:id + rounds, last_asked_at, rechecks_left.
- **Contract shape:** POST /api/air/v1/facts/7/recheck {llm_ids?} -> 202 {air_fact_id:7, round:2, check_ids:[…], rechecks_left:2} | 429 {error:{code:'recheck_limit', retry_after:'2026-12-20'}} | 404 foreign
- **Unlocks:** 43: 19, 20, 21, 23; H41; H58; q:136 and q:128 rest; base of K-44 and K-53.
- **Value:** Money: H2 sold as 'we ask again after 30 days'; clients: a reason to return.
- **Effort (backend days):** 1
- **Depends on:** K-22 (else re-measures an echo: label it); K-7 served_model per round; K-10 cap.
- **Risks:** Uncapped recheck = open wallet; before/after void across a model change (K-30).
- **Evidence:** q:136, q:128 (30 Nov 2026); strategy.md ask 3; team-backend-december §7; jury-feasibility C.
- **When:** Dec week 2 if H2 is a December offer, else Dec week 3/Jan

#### K-27 · Повторы и контрольный вопрос: вердикт, который не везение

*Tags:* honesty · *Merged from:* FACTS-8

- **What the backend builds:** air_facts.repeats (default 2, max 4), air_fact_checkings.repeat_index; each fact set includes one control template ('What kind of place is {place}?'); summary reports 'X of Y answers, on A of B rounds', never a percentage on a single answer; cap counts repeats.
- **Contract shape:** POST /facts {fact:{…, repeats:2}}; fact_checkings[] + repeat_index; GET /facts/7/summary -> control:{stated:'café', match:true}
- **Unlocks:** H41 refund rule (baseline ≥12 of 24 + control), H2; report wording 'named in X of Y answers, on A of B questions'.
- **Value:** Honesty: H41's 'at most 1 of 24' passes by luck 66% of the time at a 5% true rate (jury C).
- **Effort (backend days):** 0.5
- **Depends on:** K-22, K-23, K-26
- **Risks:** Doubles per-fact cost (still cents, estimate); control is about type, never quality.
- **Evidence:** jury-feasibility C (30 Nov–1 Dec 2026); Хакатон §3 unit-is-the-question note.
- **When:** Dec week 3 with K-26, or Jan

#### K-28 · Отметки владельца как размеченные данные: вердикт, названное значение, история, выгрузка

*Tags:* honesty, unlocks-money · *Merged from:* FACTS-5

- **What the backend builds:** PATCH /fact_checkings/:id takes status approved|rejected|not_stated, stated_value, comment (null clears); append-only air_fact_marks; check carries the latest; role-gated JSONL export with asked_text, response_text, kind, template_key, expected/stated value, status, served_model, round.
- **Contract shape:** PATCH /fact_checkings/41 {status:'rejected', stated_value:'22:00', comment} -> {id, status, stated_value, comment, marked_at, marked_by_user_id, marks_count:2}; GET /ops/fact_marks.jsonl?from=&to= (owner role)
- **Unlocks:** Eval set for K-29; report Correct/Wrong/Not stated column; H31 later.
- **Value:** Honesty: a mark with text, model, round is evidence; money: first 300 marks let K-29 cut report minutes.
- **Effort (backend days):** 1
- **Depends on:** K-22, K-7; K-57 for export.
- **Risks:** Export holds owner facts and answer texts: internal, retention rule (proposal 90 days after company deletion, owner+lawyer); not_stated never counted right or wrong; DeepSeek answers out of client datasets.
- **Evidence:** q:128, q:129, q:133 (30 Nov 2026); c171:321–323; access-test method.md marks table (1 Dec 2026).
- **When:** Dec week 3 if H68 not built, else Jan

#### K-29 · Вердикты по фактам: значение извлекает дешёвая модель, человек подтверждает

*Tags:* unlocks-money, honesty · *Merged from:* FACTS-6, MONEY-6

- **What the backend builds:** After each neutral/report answer, extraction on a Haiku-class model with strict JSON (output_config.format) reading response_text with answer_type and question (never expected_value): stated_value, quote with offsets, confidence. Backend compares per answer_type (same minute; phone digits; URL host; yes/no) -> verdict_auto match|mismatch|not_stated|unclear. Owner/founder confirms; report shows confirmed verdicts only ('ChatGPT said 22:00 on 9 Dec 2026'). For orders, a separate air_report_fact_results table keyed by order and fact_key. Cost to ledger.
- **Contract shape:** fact_checkings[] + extraction {stated_value:'22:00', stated_quote, quote_start:118, quote_end:146, confidence:0.92, verdict_auto:'mismatch', extractor_model, extractor_version}; report JSON facts:[{fact_key, owner_value, results:[{llm_label, served_model, date, stated_value, verdict, quote, confirmed}]}]; PATCH /report_fact_results/:id {confirmed_verdict}
- **Unlocks:** Report 'wrong facts first'; 43: 24, 26; H2 baseline; H58 (private); K-34 at scale.
- **Value:** Money: removes the longest manual step (~20 min per report); the number the owner repeats: 'wrong in 5 of 8 fact answers'.
- **Effort (backend days):** 1.5–2
- **Depends on:** K-22, K-7, K-28 (≥300 marks before unconfirmed verdicts shown), K-10; K-39 for order facts.
- **Risks:** Extractor errors: hand-measure the first 100; never publish a verdict (defamation); cost ≈ $0.00035/answer (estimate).
- **Evidence:** claude-api skill (Haiku 5.5 $0.10/$0.50 per MTok; max_tokens required; output_config.format), loaded 2 Dec 2026; Хакатон §3 minutes table (1 Dec 2026); team-backend-december §4.
- **When:** January

#### K-30 · Сводка «было → стало» по факту с флагом смены модели

*Tags:* honesty, unlocks-money · *Merged from:* FACTS-14

- **What the backend builds:** GET /facts/:id/summary: per round and model counts without texts (answers, failed, match, mismatch, not_stated; verdict_source owner|auto), served_models[], model_changed:true when the served model differs between compared rounds.
- **Contract shape:** {air_fact_id:7, kind:'neutral', expected_value:'23:00', rounds:2, repeats:2, by_round:[{round:1, asked_at, by_llm:[{air_llm_id:1, served_models:['gpt-5-2025-08-07'], answers:2, failed:0, match:0, mismatch:2, not_stated:0, verdict_source:'owner'}]}, …], model_changed:true}
- **Unlocks:** 43: 19, 22; H2 30-day repeat; H41; H58 text; facts page stops loading all texts.
- **Value:** Honesty: before/after across 11 Dec is void and the contract shows it.
- **Effort (backend days):** 0.5
- **Depends on:** K-26, K-7, K-28 or K-29; K-27 for repeats.
- **Risks:** Say when verdicts are auto; no percentages on part of a round.
- **Evidence:** jury-feasibility C; H66 text (1 Dec 2026); OpenAI dates verified 30 Nov 2026.
- **When:** Dec week 3 if K-26 ships in December, else Jan

#### K-31 · Факты с собственного сайта заведения: цитата и дата («сайт говорит»)

*Tags:* unlocks-money, honesty, unlocks-clients · *Merged from:* FACTS-13, PLATFORM-6

- **What the backend builds:** Second extraction on the existing web_offerings site reader, only the place's own website_url: schema.org JSON-LD first, then microdata, then a Haiku-class text pass. air_site_facts {key, value_json, source_url, source_kind, quote, quote_context (short window), fetched_at, confidence, status candidate|confirmed|rejected}; site_status read|not_read_yet|nothing_found|failed. Report table: owner said / site says / each assistant said. Reread capped 1/day/place.
- **Contract shape:** POST /places/:id/site_facts/scan -> {job_id, status:'queued'}; GET /places/:id/site_facts -> {site_status, fetched_at, facts:[{id, key, value, source_url, source_kind, quote, confidence, status}]}; PATCH /site_facts/:id {status:'confirmed'}; GET /facts/7 -> site_evidence {url, quote:'Fri 8am–11pm', read_at, status:'found'}
- **Unlocks:** Report item 2 (three dated sources); 43: 17, 18 honest form; q:106 states; input for K-33.
- **Value:** Clients: the most common fix is on their own site; money: fewer report minutes.
- **Effort (backend days):** 1–1.5
- **Depends on:** K-39, K-32 (safe reader), website_url (q:97), K-10.
- **Risks:** Only the client's own site, robots.txt respected, blocked = failed (never worked around); a quote found is not proof AI read it; contract samples say 'no internet access' while the owner says reading is on.
- **Evidence:** c171:181–193, 916–1008; q:98 answer (11 Nov 2026), owner 14 Nov 2026; schema.org LocalBusiness (read 2 Dec 2026).
- **When:** Dec weeks 2–3 only if it serves the December offers, else Jan

#### K-32 · Безопасное чтение сайтов: SSRF-защита, robots.txt, текст сайта как данные

*Tags:* security · *Merged from:* SECURITY-6

- **What the backend builds:** Guarded HTTP client for every user-typed URL: https only, refuse private/loopback/link-local/metadata IPs incl. after redirects, ≤3 redirects, size/time caps, no cookies, robots.txt honoured, fetch log; site text passed to the LLM as a delimited untrusted block.
- **Contract shape:** air_site_fetches {air_place_id, url, final_url, status: ok|blocked_private|robots_disallow|too_large|timeout|http_error, http_status, bytes, fetched_at}; web_offerings + fetch:{status, fetched_at}
- **Unlocks:** q:106 (four states told apart); 43: 17, 18; K-31.
- **Value:** Security and legality ('robots disallowed -> not read').
- **Effort (backend days):** 1
- **Depends on:** Where the site reader lives (q:98 'experimental').
- **Risks:** OWASP API7 SSRF, API10; site text may hold staff names (K-83).
- **Evidence:** q:97, q:98 (11 Nov 2026); c171:181–193, 926; OWASP API Top 10 2023 (read 2 Dec 2026).
- **When:** Dec week 2 if the reader is live for clients, else Jan

#### K-33 · Подтверждённые факты в машинном виде: JSON-LD, файл фактов, раздел llms.txt

*Tags:* unlocks-clients, unlocks-money · *Merged from:* FACTS-10, PLATFORM-8

- **What the backend builds:** Serializer from owner-confirmed facts (kind neutral, approved, explicit per-fact opt-in) to schema.org JSON-LD (subtype from category; openingHoursSpecification, telephone, url, dateModified), a paste-ready <script> block, an llms.txt section, optional hosted copy behind a revocable random token on a cookie-free path. Owner facts only; no AI texts, counts or badges.
- **Contract shape:** PATCH /facts/7 {fact:{published:true}}; GET /places/3/machine_facts -> {public_url, jsonld:{@context, @type:'CafeOrCoffeeShop', name, url, telephone, openingHoursSpecification:[…], dateModified}, llms_txt_section}; GET /public/facts/:token.json (no JWT, no cookies); DELETE -> 204
- **Unlocks:** 43: 41; H49, H25, H58; report's 'three paste-ready fixes' as one block.
- **Value:** Clients: one dated place to correct hours and phone.
- **Effort (backend days):** 1–1.5
- **Depends on:** K-39 or K-22+K-28; K-76 for the public path.
- **Risks:** We cannot promise any assistant reads it (provider pages read 2 Dec 2026 describe fetching, not structured-data use); sole-trader details need opt-in; allergens never.
- **Evidence:** schema.org OpeningHoursSpecification, Google LocalBusiness docs, llmstxt.org, OpenAI bots page, Anthropic crawler article (all read 2 Dec 2026).
- **When:** January (frontend-only paste block could come first)

#### K-34 · Филиалы сети: одни и те же нейтральные факты по N местам

*Tags:* unlocks-money, unlocks-clients · *Merged from:* FACTS-7

- **What the backend builds:** air_place_groups and air_places.air_place_group_id; POST /facts/bulk with one template and expected value per place; matrix read place × model × latest round without texts; per-item scoping, rejected items listed.
- **Contract shape:** POST /facts/bulk {template_key:'closes_friday', kind:'neutral', items:[{air_place_id:3, expected_value:'23:00'}, …]} -> 201 {created:[…], rejected:[{air_place_id:12, error:'not_owner'}]}; GET /fact_checkings?air_place_group_id=2&template_key=closes_friday&fields=summary
- **Unlocks:** 43: 26; H13 (+H21, H44); partner export later.
- **Value:** Money: the one buyer that is a department, not a sole trader.
- **Effort (backend days):** 1.5
- **Depends on:** K-22, K-23, K-26; K-29 for scale; K-4 (new foreign-id surface).
- **Risks:** Never rank branches; 320 answers ≈ $18 per 10 branches (estimate); per-company cap must allow a paid group.
- **Evidence:** H13 (1 Dec 2026); jury-feasibility E; jury-business §6.
- **When:** January, after one chain tested by hand

#### K-35 · Сезонные наборы без нового кода: окна активности у шаблонов и вопросов

*Tags:* unlocks-money · *Merged from:* MONEY-16, FACTS-11 (valid_from/valid_to part), H76

- **What the backend builds:** active_from/active_to on templates, air_questions and air_facts; the nightly run skips out-of-window items; products christmas_hours, valentines_check, easter_check are template sets + Stripe price ids; report says 'asked between {from} and {to}'.
- **Contract shape:** air_question_templates.active_from/active_to; air_questions + active_from, active_to; PATCH /facts/7 {fact:{valid_from:'2026-12-15', valid_to:'2027-01-04'}}
- **Unlocks:** 43: 23; H3, H18, H76.
- **Value:** Money: a new product in an afternoon each season.
- **Effort (backend days):** 0.5
- **Depends on:** K-23; owner decision §6.3 (two offers only in December) -> not before January.
- **Risks:** Holiday dates must be right (28 Dec 2026 substitute bank holiday in England, gov.uk seen 30 Nov 2026).
- **Evidence:** team-backend-december §2 (season windows 0.5); jury-feasibility C; Хакатон §6.3.
- **When:** January (for Valentine's 2027)

### C. Needs an order row / Stripe first (money chain)

#### K-36 · Мост от Payment Link: один вебхук Stripe и таблица заказов (H69 -> H68 шаг 0)

*Tags:* unlocks-money · *Merged from:* MONEY-1

- **What the backend builds:** POST /api/air/v1/public/stripe_events (CSRF-exempt, raw body, Stripe-Signature verified with 5-min tolerance, stripe_event_id idempotent, 200 before work) and air_orders. Founder makes the Payment Link in the Dashboard (completed_sessions limit 10, business name, terms checkbox, custom fields maps_link and website ≤255 chars, redirect with {CHECKOUT_SESSION_ID}). checkout.session.completed + paid -> insert order with a 43-char random token; charge.refunded -> refunded. Active Admin lists orders. Reports stay by hand.
- **Contract shape:** air_orders {id, token (43-char url-safe, unique), product (venue_report|recheck_30d|teaser), status (paid|facts_received|running|ready|delivered|refunded|expired), stripe_checkout_session_id (unique), stripe_payment_intent_id, stripe_event_ids, amount_total, currency, tax_amount, buyer_email, business_name, maps_url, website_url, google_place_id?, paid_at, refunded_at, delete_after, air_place_id?}; POST /public/stripe_events -> 200 {} | 400 bad signature (never 401/403)
- **Unlocks:** 'First ten' (Хакатон §3); H69; later 43: 31; every buyer has a token from day one.
- **Value:** Money from day one for 0.5 day; refunds visible.
- **Effort (backend days):** 0.5
- **Depends on:** Stripe live account, ToS/privacy URLs; owner decisions §6.1–2 for wording. No 1.7.1 change.
- **Risks:** Custom fields must hold no personal data (Stripe rule); keep raw body; retries for 3 days -> idempotent insert; refunds keep Stripe's fee. Variant: K-37 stores no e-mail.
- **Evidence:** stripe.com/gb/pricing (UK cards 1.5% + 20p), docs.stripe.com payment-links/customize, post-payment, webhooks, checkout/fulfillment — read 2 Dec 2026; Хакатон §3 (1 Dec 2026).
- **When:** Dec week 1, before the street on 5 Dec

#### K-37 · Контрарный вариант: Stripe — единственная запись о клиенте, бэкенд не хранит e-mail

*Tags:* honesty, security, unlocks-money · *Merged from:* CONTRARIAN-10

- **What the backend builds:** air_orders keeps only the Checkout Session id, place id, status, delete_after; contact, receipt and link e-mail live in Stripe; after 90 days a job deletes report answers of non-subscribers.
- **Contract shape:** air_orders {id, stripe_checkout_session_id, air_place_id, status, delete_after}
- **Unlocks:** First payments with the smallest UK GDPR surface; no marketing base to misuse under PECR.
- **Value:** Honesty and law; less to build than a consent ledger.
- **Effort (backend days):** 0.5
- **Depends on:** Payment Link live (founder). Conflicts with K-36's buyer_email and K-51's mails: owner/backend choose one.
- **Risks:** Nothing sensitive in Stripe metadata/custom fields; ICO fee still due (amount not verified).
- **Evidence:** Stripe Checkout fields and custom-field rule (team-money §3, read 2 Dec 2026).
- **When:** Dec week 2 (instead of K-36's e-mail column)

#### K-38 · Заказ до денег: Checkout Session, созданная сервером (H68 шаг 1)

*Tags:* unlocks-money · *Merged from:* MONEY-2

- **What the backend builds:** POST /public/orders creates the order then a Checkout Session (mode payment, price by product, client_reference_id=token, metadata, success_url to the facts page, terms consent required, automatic_tax only if VAT-registered); webhook moves it to paid; checkout.session.expired expires it; creation rate-limited; first-ten price as a discount.
- **Contract shape:** POST /api/air/v1/public/orders {product:'venue_report', category_code, maps_url, website_url?, email?, agreed_business:true} -> 201 {order_token, checkout_url, expires_at}; 422 {errors}; 429; GET /public/orders/:token -> {status, product, paid_at, facts_received_at, report_status:'none'|'preparing'|'ready'}
- **Unlocks:** 43: 31; H68; a new product is a price id; K-39 knows its order.
- **Value:** Removes 'which payment is which order'.
- **Effort (backend days):** 1
- **Depends on:** K-36; owner §6.1–3; owner's rule 'build H68 after 10 payments'.
- **Risks:** Abandoned checkouts expire (24 h); reg 37 consent if a consumer could buy; Stripe Tax only if registered.
- **Evidence:** docs.stripe.com checkout/sessions create and object, metadata limits (read 2 Dec 2026); legislation.gov.uk reg 37 (2 Dec 2026).
- **When:** Dec week 3 only if ≥10 payments, else January

#### K-39 · Факты владельца в фиксированных полях + форма после оплаты с датой удаления

*Tags:* unlocks-money, honesty · *Merged from:* MONEY-3, PLATFORM-9

- **What the backend builds:** air_place_facts {air_place_id, key, value_json, source owner|site|gbp, confirmed_by_user_id, confirmed_at, valid_from, valid_to, delete_after}; keys postcode, address_line, phone, email, booking_url, menu_url, opening_hours, special_hours[] (24–26, 28, 31 Dec, 1 Jan), claims[] ≤3 × 140 chars; validation (UK postcode, E.164, https). Public order form writes the same keys via token, creates the place under a dedicated 'orders' company, resolves Maps link via Text Search IDs-only and stores ONLY google_place_id; delete_after = facts_received_at + 90 days (proposal); nightly job blanks form data after it; PATCH until the first run.
- **Contract shape:** GET/PUT /api/air/v1/places/:id/structured_facts -> {facts:[{key:'opening_hours', value:{friday:[{opens:'08:00', closes:'00:00'}]}, source:'owner', confirmed_at}]}; POST /public/orders/:token/facts {place_name, postcode, phone?, booking_url?, hours:{…, exceptions:[…]}, claims:[…], agreed_business:true, marketing_consent:false} -> 200 {facts_received_at, delete_after}; 404 bad token; 409 once a run started
- **Unlocks:** Report sections 2 and 5; template placeholders (K-23); K-29, K-31, K-33, K-1; 43: 24–26; H13.
- **Value:** Money: every paid product compares AI against these; the deletion date is what the privacy notice promises.
- **Effort (backend days):** 1 (structured facts) + 1 (public form, Google IDs-only call, deletion job)
- **Depends on:** K-36 for the form; owner: 90-day line, privacy notice, processor list, ICO fee.
- **Risks:** Google terms: never store names/addresses/reviews or show Google facts; sole-trader phone/e-mail are personal data; two fact models must bridge (claims), not copy.
- **Evidence:** c171:49–55, 90–96 (no postcode/phone/hours today); Хакатон §3 'after payment' and FAQ (1 Dec 2026); team-backend-december §5 (Google terms, 30 Nov 2026).
- **When:** Structured facts Dec week 2 (inside J4/H68 budget) or Jan week 1; public form with K-38

#### K-40 · Отчёт в JSON по личной отзываемой ссылке + CSV (ядро H77; фронт рисует PDF)

*Tags:* unlocks-money, unlocks-clients · *Merged from:* MONEY-7, GROWTH-6

- **What the backend builds:** air_reports {id, order_id?, air_place_id, kind (venue_report|fact_fix|hotel_month|bid_session), payload_json, served_models, created_at} — hand-made December reports can be saved as payload so links exist before H68; air_report_links {token 128-bit/43-char, label, expires_at (default 90 d–12 months), revoked_at, views_count}. Public read returns preparing or ready JSON; unknown/expired/revoked all identical 404 (MONEY-7) or 410 (GROWTH-6) — pick one, never 401/403. CSV without answer text. Freeze the shape by Fri 4 Dec.
- **Contract shape:** GET /api/air/v1/public/reports/:token (no JWT, no cookie, 60 req/min/IP, Referrer-Policy no-referrer) -> {status:'preparing', eta_text} | {status:'ready', generated_at, place:{name, postcode, category_code}, period, runs:[…served_models], models, questions:[{id, kind, has_name, text, fact_key?}], answers:[{id, question_id, llm_id, run_id, status, named:bool|null, position, list_len?, response_markdown, sources|null, web_search}], summary:{answers_total, answers_failed, named_answers, named_questions, questions_total, by_model}, named_instead:[{title, answers, questions}] (alphabetical), facts:[…], site_check|null, notice:'AI answers can be wrong or out of date. Check before you rely on them.', not_checked:[…]}; GET …/:token.csv; POST /reports/:id/links {label, expires_in_days}; DELETE /report_links/:token
- **Unlocks:** 43: 31, 34; H68, H77, H5; PDF appendix; hotel monthly page (H39).
- **Value:** Money: the hand-over object partners pay for; clients forward a link instead of a 6-MB PDF; revoke when a venue changes hands.
- **Effort (backend days):** 1–1.5
- **Depends on:** K-4 before any link; K-7/K-8 for honest CSV; K-36 or a saved hand report; K-42 for sources.
- **Risks:** named null when unextracted; failed out of denominators; provider terms: searched answers need clickable citations; enumeration (identical errors, rate limit); markdown rendered safely (q:96).
- **Evidence:** team-backend-december §3 P-4 (30 Nov 2026); context-contract §5; jury-feasibility B, G.2; c171:1045–1142.
- **When:** Dec week 3 (14–18) if no ten payments (plan branch), else Jan week 1

#### K-41 · Сводка по месту за период: месяц отеля, строка-вердикт £29, график AI check одним вызовом

*Tags:* unlocks-money, unlocks-clients · *Merged from:* MONEY-11

- **What the backend builds:** GET /places/:id/summary?from=&to=&kinds= (JWT, company-scoped): per question × model answers, failed (excluded and named), named, first three; named_instead alphabetical with answer and question counts; runs and served models; caveats; 12 hotel templates in K-23.
- **Contract shape:** {place, period, runs, models:[{id, label, client_safe}], questions:[{id, kind, text, has_name, by_model:[{llm_id, answers, failed, named, first_three}]}], totals:{answers, failed, named_answers, named_questions, questions}, named_instead:[{recognized_id, title, answers, questions}], caveats:['3 Claude answers failed and are excluded', '12 questions × 2 models: not statistics']}; 404 foreign
- **Unlocks:** H39 hotels (£149 × 10 = £1,490/month, the only monthly figure written); report verdict line; AI check chart (one call instead of Q×M); later /points/:id/summary for landmarks.
- **Value:** Money (hotel pilot) and speed.
- **Effort (backend days):** 1.5
- **Depends on:** K-9/K-7 for honest denominators; K-23 hotel templates.
- **Risks:** 12 units: no percentages, no share of voice, no league table; the free HotelGEOChecker already says named/not named (paid value is the person + fixes).
- **Evidence:** c171:197, 275–278; competitors.md items 2, 3, 8 (Oct 2026); jury-business §2, §5 (30 Nov 2026).
- **When:** Dec week 3 if K-38/K-39 not pulled forward, else Jan

#### K-42 · Источники у каждого ответа — таблица цитат, или честный флаг «из памяти» (№14)

*Tags:* honesty, unlocks-money, unlocks-press · *Merged from:* MONEY-8 step 2, MAP-10 step 2

- **What the backend builds:** If K-12 finds citations: air_citations {air_response_id, url, domain, title, rank, start/end offset, kind provider_citation|url_in_text}, parser per provider, backfill; sources[] and web_search on responses, analytics and report JSON; public city.json domains_cited_30d (domains and counts only). If not: web_search=false and the site drops 'links to sources' until search is switched on through the cap.
- **Contract shape:** GET /analytics_data/146980 -> {id, web_search:true, sources:[{rank:1, url, domain:'example.org', title, kind:'provider_citation'}]}; city.json domains_cited_30d:[{domain, answers:41, of:1800}] (alphabetical)
- **Unlocks:** 43: 16–18; H8, H22, H74; the three fixes (which page); provider-terms compliance; map Links tab (E-1); precondition for public text (K-85).
- **Value:** Money: a dated URL the owner can fix beats a verdict; press: 'AI's London is written by these sites'.
- **Effort (backend days):** 1–1.5
- **Depends on:** K-12 result; K-11 cap if search is switched on.
- **Risks:** A cited page is not a proven cause ('cited', never 'because of'); Gemini grounding never stored/shown; page URLs public only with text.
- **Evidence:** c171:146, c171:1141, c171:926 vs owner 14 Nov 2026; TZ №14; team-backend-december §4.
- **When:** Dec week 3 or Jan week 2

#### K-43 · Автоматический возврат, если ошибок не нашли

*Tags:* unlocks-clients, honesty, unlocks-money · *Merged from:* CONTRARIAN-9

- **What the backend builds:** Report job computes wrong_facts_confirmed and place_named_any; if nothing wrong and the place is named, sets refund_due; founder confirms; refund via Stripe API. No 'write to us'.
- **Contract shape:** report {…, wrong_facts_confirmed:0, refund_due:true, refund_reason:'nothing wrong found'}
- **Unlocks:** Trust without reviews or case studies; makes 'we find what AI gets wrong' an honest promise.
- **Value:** Clients (conversion), honesty; each refund loses the Stripe fee (£0.64 on £29).
- **Effort (backend days):** 0.5 on top of K-20/K-21
- **Depends on:** K-22; owner decisions §6.1–6.2.
- **Risks:** Must be automatic (no dark pattern); reg 37 separately.
- **Evidence:** Stripe fees not returned on refund (team-money §3, read 2 Dec 2026); jury business note on payment trust (1 Dec 2026).
- **When:** Dec week 3

#### K-44 · Второй платёж кафе: починить факт и перепроверить через 30 дней (H2 + H41 + «день 30, £15»)

*Tags:* unlocks-money, unlocks-press · *Merged from:* MONEY-10

- **What the backend builds:** Second product on the same order: after a recheck_30d payment (£15 proposed) or inside the £49 fix pack, POST /orders/:token/rerun schedules round 2 (base_run_id = report run) with the same questions and models; report gains rounds[] and fact_changes[]; comparable:false with reason if served_model differs; a control fact asked in both rounds; counts, never percentages; refund recorded by webhook.
- **Contract shape:** POST /api/air/v1/public/orders/:token/rerun -> 202 {run_id, round:2, not_before}; 402 unpaid; 409 <21 days; report: rounds:[{round, run_id, date, served_models}], fact_changes:[{fact_key, before:{verdict, stated_value, answers}, after:{…}, comparable, reason?}], control_fact
- **Unlocks:** 43: 19, 20, 21, 22; H41; 'the second payment for a cafe nobody designed' (jury business §7).
- **Value:** The only recurring pound from a cafe before a subscription; before/after is also the press story.
- **Effort (backend days):** 1.5
- **Depends on:** K-9, K-29, K-40, K-26, K-27; K-8.
- **Risks:** Luck (jury C) -> baselines and both denominators; model change voids comparison; refund manual in Stripe.
- **Evidence:** Хакатон §3 'after the report' (1 Dec 2026); jury-feasibility C; docs.stripe.com/refunds (2 Dec 2026).
- **When:** January

#### K-45 · Бесплатный тизер: три нейтральных вопроса, в очередь, с потолком (решение §6.1)

*Tags:* unlocks-clients, unlocks-money · *Merged from:* MONEY-9

- **What the backend builds:** POST /public/teasers queues (no live LLM for anonymous visitors); nightly batch runs 3 fixed neutral templates × 2 models; link by e-mail; result shows named/not named per question with one quote (memory answers or with source link), 'three questions once is not statistics', the £29 link. Global cap (e.g. 20/day), one per e-mail per 30 days, 30-day deletion; marketing only with a separate checkbox.
- **Contract shape:** POST /api/air/v1/public/teasers {place_name, postcode, category_code, email, agreed_terms:true, marketing_consent:false} -> 202 {token, eta_text} | 429 {retry_after_date}; GET /public/teasers/:token -> {status, questions:[{text, by_model:[{label, named:true|false|null, quote?}]}], answers_total, answers_failed, notice, upgrade}
- **Unlocks:** Owner decision §6.1; H7, H11 (QR to a form instead of a live demo).
- **Value:** Stops the free check cannibalising the paid one (today 48 answers free); a capped lead list.
- **Effort (backend days):** 1
- **Depends on:** §6.1; K-23; K-51; K-11; K-71 optional.
- **Risks:** Abuse (caps); quotes from searched answers need links; a teaser is not a verdict.
- **Evidence:** Хакатон §3 and §6.1 (1 Dec 2026); team-backend-december §7 and §4; ICO B2B page (read 2 Dec 2026); claude-api skill (Batches −50%).
- **When:** January (December teaser stays by hand)

#### K-46 · Пакет для партнёра: одна оплата, N слотов-отчётов, CSV

*Tags:* unlocks-money, unlocks-clients · *Merged from:* MONEY-15

- **What the backend builds:** Checkout adjustable_quantity 1–10 -> air_orders.quantity and air_order_slots, each with own token, facts form and report link; buyer sees slot statuses; CSV per report.
- **Contract shape:** air_order_slots {id, air_order_id, n, token, status, air_place_id, facts_json, delete_after}; GET /public/orders/:token/slots -> [{n, token, status, place_name?}]; POST /public/orders/:token/slots/:n/facts; GET /public/reports/:slot_token
- **Unlocks:** 43: 34; H5, H77; the untested agency 10-pack guess (£190–290).
- **Value:** One invoice for ten venues is how agencies buy.
- **Effort (backend days):** 1.5
- **Depends on:** K-38, K-39, K-40.
- **Risks:** Demand unproven (jury business §3.5); deletion per slot (different data subjects).
- **Evidence:** docs.stripe.com payment-links/customize (2 Dec 2026); jury-business §7 (30 Nov 2026).
- **When:** January or later, after one agency asks

#### K-47 · Сроки хранения как код: delete_after и ночная чистка

*Tags:* security, honesty · *Merged from:* SECURITY-9

- **What the backend builds:** delete_after on rows with personal or client data + nightly delete/anonymise job; policy table; account deletion cascades. Proposed periods (owner+lawyer): order form +90 d; request_json/error_text 90 d; deleted company texts +30 d; public-request e-mail 12 months; logs 30 d; payment records per UK tax rules (not verified).
- **Contract shape:** air_retention_policies {table, column_or_row, period_days, basis, approved_on}; delete_after timestamptz; GET /ops/retention -> [{table, rows_due, last_run_at, deleted_last_run}]
- **Unlocks:** K-39 deletion promise; K-67; K-49; privacy notice.
- **Value:** Law/trust: 'we delete your facts after 90 days'.
- **Effort (backend days):** 1
- **Depends on:** Owner §6.1–3; lawyer/accountant.
- **Risks:** Landmark answers feed public fractions -> separate statistics basis; TZ lawyer question 7 open.
- **Evidence:** ICO storage limitation (read 2 Dec 2026); context-data §6 row 3; TZ №16.
- **When:** January; order part with K-38 if it ships in December

#### K-48 · Карта данных и маршрутизация провайдеров (DeepSeek — не для клиентских данных) для DPIA

*Tags:* security, honesty · *Merged from:* SECURITY-13, MONEY-11 (client_safe), SECURITY-10 (client_reports field)

- **What the backend builds:** Versioned data inventory (personal columns, provider each goes to, retention policy) + code rule failing closed: client facts and report questions never go to a model whose client_reports != allowed (DeepSeek out until the transfer question is answered; Gemini out); CI check that new columns are listed.
- **Contract shape:** air_llms + client_reports: allowed|excluded|unknown (= client_safe); GET /ops/data_map -> [{table, column, personal:true, category, sent_to:['openai','anthropic'], retention_policy_id}]; ProviderRouting.allowed?(llm, purpose: :client_report)
- **Unlocks:** DPIA screening, privacy notice and processor list; H68; K-41 client summaries.
- **Value:** Law: AI + data matching usually needs a DPIA.
- **Effort (backend days):** 0.5 (DPIA document itself is not backend work)
- **Depends on:** K-47.
- **Risks:** Inventory goes stale without the CI check.
- **Evidence:** ICO DPIA page (read 2 Dec 2026, under review after the DUA Act); jury-feasibility B (DeepSeek, 1 Dec 2026).
- **When:** Dec week 2 if paid reports run in December, else Jan

### D. Needs a consent ledger first (notifications and growth loops)

#### K-49 · Реестр согласий и отписка в один клик (основа всех писем)

*Tags:* security, unlocks-clients · *Merged from:* GROWTH-1, MONEY-13 (consent/unsubscribe fields), FACTS-11 (notification prefs)

- **What the backend builds:** air_subscriptions for every channel address and its consent; the send-permission rule in code; public unsubscribe path; List-Unsubscribe (+One-Click) headers; order form gains marketing_opt_out and consent_text_version so soft opt-in is lawful from the first £29.
- **Contract shape:** air_subscriptions {id, company_id, air_place_id, channel (email|whatsapp|sms|post), address, purpose (digest|fact_weekly|partner|transactional), subscriber_kind (corporate|individual|unknown→individual), consent_text_version, consent_at, consent_source, opt_out_offered_at_collection, opted_out_at, unsubscribe_token}; GET/POST/DELETE /api/air/v1/subscriptions; GET+POST /api/air/v1/public/unsubscribe/:token -> 200 (RFC 8058). Send allowed only when not opted out and (corporate, or consent, or soft opt-in: paid order + opt-out offered + similar purpose).
- **Unlocks:** K-51…K-54; 43: 32, 33; H73, H16; month two.
- **Value:** The one place that proves we may write to someone; without it every notification is a PECR risk.
- **Effort (backend days):** 1
- **Depends on:** An e-mail provider with bounce/complaint webhooks; K-37 variant decides whether e-mail is stored at all.
- **Risks:** Wrong subscriber_kind -> marketing to a sole trader without consent (default individual, K-50); street paper consent stored with exact text; ICO guidance under review after DUAA.
- **Evidence:** c171:7; ICO B2B and electronic-mail pages (read 2 Dec 2026); gov.uk DUAA commencement (updated 12 Oct 2026); PECR fine level after DUAA not verified.
- **When:** 21–23 Dec with H73 if the slot survives, else Jan week 1

#### K-50 · Проверка в Companies House: корпоративный или индивидуальный подписчик по PECR

*Tags:* security · *Merged from:* GROWTH-14

- **What the backend builds:** Lookup proxy to Companies House; owner confirms; store only company number and status; corporate only when active; default individual.
- **Contract shape:** GET /places/:id/company_candidates?q= -> [{company_number, title, status, address_snippet}] (not stored); PATCH /places/:id {place:{companies_house_number}}; air_places + companies_house_number, company_status, subscriber_kind_confirmed_at
- **Unlocks:** K-49, K-52, K-54; jury B's 'check Companies House before any e-mail'.
- **Value:** The difference between a lawful service and a PECR complaint.
- **Effort (backend days):** 0.5
- **Depends on:** K-49; API key (requirement not verified).
- **Risks:** Crown copyright: number and status only; rate 600 req/5 min.
- **Evidence:** ICO B2B page and Companies House rate-limit page (read 2 Dec 2026); jury-feasibility B.
- **When:** Jan week 1

#### K-51 · Транзакционные письма: факты получены, напоминание, отчёт готов, пора перепроверить

*Tags:* unlocks-money, unlocks-clients · *Merged from:* MONEY-13

- **What the backend builds:** air_notifications log and plain-text templates via the Rails mailer: facts received; reminder day 3; refund offer day 7; report ready (link); re-check due day 30 (marketing: consent or soft opt-in only). No AI text, no quotes, no pixels.
- **Contract shape:** air_notifications {id, air_order_id, kind (facts_received|facts_reminder_d3|facts_refund_offer_d7|report_ready|recheck_due_d30|digest_weekly), sent_at, to_email_hash, unsubscribe_token?}; unsubscribe via K-49
- **Unlocks:** 43: 32, 33 later; H73 plumbing; hand steps 'one reminder, then money back after 7 days'.
- **Value:** Fewer lost forms; a lawful list for month two.
- **Effort (backend days):** 1
- **Depends on:** K-36, K-40, K-49; sending domain with SPF/DKIM (not checked).
- **Risks:** PECR: sole traders are individual subscribers; refund offer = service message, 'come back' = marketing.
- **Evidence:** ICO B2B page (2 Dec 2026); Хакатон §3 failure table (1 Dec 2026).
- **When:** 21–23 Dec at the earliest; realistically January

#### K-52 · Письмо по понедельникам «что изменилось у вас» без LLM (H73)

*Tags:* unlocks-money, unlocks-clients, honesty · *Merged from:* GROWTH-2

- **What the backend builds:** Weekly job (Mon 07:00 London) per subscribed place from stored rows only: this vs last week named-in by served model, 'named instead' top three as counts, one templated fix, models note. Count only category question, status ok, nightly; confident_change=false when N<24 a side, served-model set differs or within binomial noise. No pixel, no per-person click tracking.
- **Contract shape:** air_digests {id, air_place_id, week_start, payload_json, status (computed|sent|skipped_no_consent|skipped_no_data|skipped_model_change), sent_at}; GET /digests?air_place_id=&limit=8; GET /public/digests/:token (90 d, numbers only); POST /digests/preview
- **Unlocks:** 43: 32; H73; reason for month two; competitors.md row 8.
- **Value:** Clients and money: 'they will not open the panel, they will read the letter'; 'no confident change' is the promise.
- **Effort (backend days):** 1.5 (text for three places by hand is in the plan's 1 d)
- **Depends on:** K-49; K-7/K-8; K-9 run_kind.
- **Risks:** Noise looks like growth (rules above); free-tier digest = marketing (consent).
- **Evidence:** Хакатон H73 and §3 (1 Dec 2026); team-backend-december §2; jury C; c171:609–665.
- **When:** Text for three places 21–23 Dec; job Jan week 2

#### K-53 · Расписание перепроверок «вы что-то поменяли — ИИ знает?» (J3)

*Tags:* unlocks-money, unlocks-clients · *Merged from:* GROWTH-9, FACTS-11 (schedule part)

- **What the backend builds:** air_recheck_schedules and a job re-asking a place's neutral questions at set moments (fact edited +7/+30 d; report day 30; referral reward; monthly; or recheck_every_days 30|90 on a fact) under the cap; every round kept; before/after into the digest only with the same served model.
- **Contract shape:** air_recheck_schedules {id, air_place_id, trigger (fact_edited|order_day_30|referral_reward|monthly), air_fact_id?, due_on, run_id?, status (planned|done|skipped_cap|failed)}; GET /recheck_schedules?air_place_id=; PATCH /facts/7 {fact:{recheck_every_days:30}}; digest + rechecks[]
- **Unlocks:** 43: 19, 20, 23; J3; £15 day-30 recheck; F-5.
- **Value:** Money (H2 refund rule needs a scheduled repeat); clients (the best reason to return).
- **Effort (backend days):** 1
- **Depends on:** K-26, K-22, K-11, K-8; K-52.
- **Risks:** Automatic re-asks multiply the bill (skipped_cap visible); model change hides comparison.
- **Evidence:** context-asked rows 128, 136, 137; strategy.md asks 2–3, 5 (1 Dec 2026); jury C.
- **When:** Jan weeks 3–4

#### K-54 · Отметка ответа в одно касание из письма; WhatsApp — в феврале

*Tags:* unlocks-clients, honesty · *Merged from:* GROWTH-8

- **What the backend builds:** Signed single-use links to mark a fact answer Correct/Wrong without sign-in, writing through the PATCH /fact_checkings path; weekly '2 answers are waiting' with quote and two links; message log with cost; later WhatsApp buttons via a provider webhook. Neutral-kind checks only, never echo or failed.
- **Contract shape:** air_verdict_tokens {id, air_fact_checking_id, token, expires_at, used_at}; air_message_log {…, cost_minor_units}; GET /public/verdicts/:token?status=approved|rejected -> 200 HTML | 410; POST /public/verdicts/:token {comment}; POST /public/whatsapp_events (signature)
- **Unlocks:** 43: 33; F-5; H16/H42; owner-marked dataset (K-28).
- **Value:** Cheapest retention message.
- **Effort (backend days):** 1 e-mail; +2 WhatsApp
- **Depends on:** K-49, K-22, K-26, K-7.
- **Risks:** WhatsApp as PECR 'electronic mail' is our reading; Meta opt-in must name the business; templates charged per delivered message (UK rates not read).
- **Evidence:** c171:321–323, 371, 438; strategy.md asks 2, 3, 5; Meta pricing and opt-in pages, ICO electronic-mail page (read 2 Dec 2026).
- **When:** E-mail Jan week 2; WhatsApp February at the earliest

#### K-55 · Коды-рекомендации между соседями по улице (мы соседу не пишем)

*Tags:* unlocks-clients · *Merged from:* GROWTH-5

- **What the backend builds:** Referral codes an owner hands next door; redemption at order or free request; non-cash reward (one free 30-day recheck), never money, never for a review; opt-in street count only from 3 places, no names; in December the code can ride a Payment Link custom field and be attributed by hand.
- **Contract shape:** air_referrals {id, referrer_air_place_id, code, kind, max_redemptions, redemptions_count, revoked_at}; air_referral_redemptions {…, reward_state, reward_kind}; POST/GET/DELETE /referrals; GET /public/referrals/:code -> {valid, offer:'free_check_3q'} | 404; POST /public/orders and /public/requests accept ref_code
- **Unlocks:** H11/H57 street, H58 card, J3; first ten from the street.
- **Value:** Clients at near-zero acquisition cost.
- **Effort (backend days):** 1
- **Depends on:** Owner §6.1–2; K-38 for automatic redemption.
- **Risks:** ICO: instigating a message makes us responsible -> backend never e-mails the neighbour; reward must not read as pay-for-review (J6).
- **Evidence:** ICO electronic-mail page on viral marketing (read 2 Dec 2026); J6, Хакатон §3 (1 Dec 2026).
- **When:** Jan week 2; paper version from 5 Dec needs no backend

#### K-56 · «Вас прислал ИИ?» — счёт гостей из опросов 08 в письмо

*Tags:* unlocks-money, honesty · *Merged from:* GROWTH-15, PLATFORM-15

- **What the backend builds:** The survey product adds 'How did you find us? -> an AI assistant' and 'Did it say anything wrong?'; aggregated per place and ISO week; cells under 5 withheld; signed internal POST (or shared core) into AI check; digest line with fixed wording.
- **Contract shape:** POST /api/air/v1/internal/guest_counts {signature, rows:[{air_place_id, week_start, answered, via_ai, said_wrong}]} -> 202; GET /places/:id/guest_signals?from&to -> {weeks:[{iso_week, respondents, via_ai, via_ai_wrong_fact} | {iso_week, respondents, withheld:true}], note:'Of guests who answered.'}
- **Unlocks:** H12/H15; 43: 32; reason for a second payment.
- **Value:** Money: the owner's first own guest number ('9 of 140 guests who answered').
- **Effort (backend days):** 0.5–1 (AI check side; 2 if surveys are a separate system — not verified)
- **Depends on:** Survey product change (owner's); K-52.
- **Risks:** Self-selected sample; small cells; free text is personal data.
- **Evidence:** Хакатон H12/H15 (1 Dec 2026); jury-business §3.15, §8.
- **When:** Jan week 3, after first payments

### E. Needs the role claim / platform layer first

#### K-57 · Роль и компания в токене, проверка на сервере, GET /me (P-7)

*Tags:* security, unlocks-clients · *Merged from:* SECURITY-3

- **What the backend builds:** air_jwt claims role (owner|client|partner|admin|marker|research), cid, aud:'air'; server-side gate for /ops/*, service panel, partner routes; GET /api/air/v1/me.
- **Contract shape:** JWT {jti, sub, scp:'user', aud:'air', role:'client', cid:24, iat, exp}; GET /me -> {id:4, company_id:24, role:'client'}; role-gated -> 403 forbidden_role (or 404 for ops, per RELIABILITY-13)
- **Unlocks:** B-18, P-7, service panel 'only us', K-59, K-60, K-98, K-102.
- **Value:** Clients (agency channel) with least privilege.
- **Effort (backend days):** 0.5 + 0.25 /me
- **Depends on:** K-4
- **Risks:** A role in a 7-day token cannot be withdrawn quickly (K-58); OWASP API5.
- **Evidence:** c171:11; B-18; team-backend-december §3 P-7; OWASP API Top 10 2023.
- **When:** Dec week 3 (plan slot) or Jan

#### K-58 · Токен не в URL, короче жизнь, отзыв

*Tags:* security · *Merged from:* SECURITY-4

- **What the backend builds:** Replace /ai-connect/authorized?token=<JWT> with a one-time ?code= (60 s) + POST /session/exchange setting air_jwt (HttpOnly, Secure, SameSite=Lax); shorter life with re-issue; jti denylist on sign-out or role change.
- **Contract shape:** POST /api/air/v1/session/exchange {code} -> 204 + Set-Cookie air_jwt; DELETE /api/air/v1/session -> 204
- **Unlocks:** B-9, B-10, q:89; safe partner links; real sign-out.
- **Value:** Trust: a token in a URL lands in history, logs and Referer (observation, not a measured incident).
- **Effort (backend days):** 1
- **Depends on:** Devise/JWT setup; frontend agreement (map reads the cookie today).
- **Risks:** HttpOnly changes the Bearer pattern -> CSRF rule; auth cookie is strictly necessary (PECR-exempt).
- **Evidence:** c171:7, 10–12, 21–25; ICO exceptions page (read 2 Dec 2026).
- **When:** January

#### K-59 · Роль партнёра/агентства с согласием конечного клиента

*Tags:* unlocks-money, unlocks-clients, security · *Merged from:* GROWTH-7, PLATFORM-12

- **What the backend builds:** air_partners {terms_version, terms_accepted_at} and air_partner_clients/links {consent_token, client_consent_at, consented_by_user_id, scopes, status, revoked_at}; invite at the client's request; client confirms (signed-in or consent page saying what is shared); either side revokes; partner CSV; every partner route 404s without active consent; cost cap on questions; terms forbid promising placement.
- **Contract shape:** GET /partner/clients; POST /partner/clients|invitations {client_email, requested_scopes} -> {status:'invited', invite_url, expires_at}; GET+POST /public/partner_consents/:token {accept:true}; DELETE /partner/links/:id; GET /partner/reports.csv
- **Unlocks:** 43: 34; H5, J2, H77; B-18.
- **Value:** Money: the buyer that already bills monthly; a partner multiplies founder hours.
- **Effort (backend days):** 1.5–2
- **Depends on:** K-57, K-49, K-40, K-4; owner-written partner terms.
- **Risks:** End-client e-mail is personal data; partner logo next to 'measured by 08' and the Anthropic notice.
- **Evidence:** team-backend-december §2–3 (partner view 2 d, P-7); Хакатон H5, J2 (1 Dec 2026); jury-business §7.
- **When:** Jan weeks 2–3

#### K-60 · GET /ops/summary и /ops/runs: картина ночи одним запросом (B-19, P-6)

*Tags:* honesty, unlocks-map · *Merged from:* RELIABILITY-13 (+ money block from MONEY-12)

- **What the backend builds:** Role-gated summary: runs, per-model counts by status and error_code, served models, cost period and month-to-date vs cap, upcoming retirements, last run, queue depth, orders/revenue (K-10); /ops/runs/:id per-response statuses without texts; cache 5 min.
- **Contract shape:** {period, runs:{planned, done, stopped_cap, failed}, by_model:[{air_llm_id, code, requested, ok, incomplete, failed_by_code, extracted, served_models, cost_usd, searches}], cost:{period_usd, month_to_date_usd, cap_usd, pct}, retirements:[{code:'gpt-5', retires_on:'2026-12-11', days_left, replaced_by}], last_run, queue:{pending_jobs, oldest_pending_s}, orders:{…}}
- **Unlocks:** Map service panel city-wide (B-19); 43: 37; owner's morning look; press line with real numbers.
- **Value:** State and honesty.
- **Effort (backend days):** 1 + 0.5 role claim
- **Depends on:** K-7, K-8, K-10, K-11, K-57.
- **Risks:** Without role claim it shows cost to clients; same is_final/run_kind rules as the map.
- **Evidence:** team-backend-december §3 P-6, P-7; L-2c §12 B-19; c171:11.
- **When:** Dec week 3

#### K-61 · Четыре синхронных LLM-POST становятся заданиями со статусом

*Tags:* honesty, unlocks-money · *Merged from:* RELIABILITY-10

- **What the backend builds:** continue_chat, why_because, existing_offering, weighted_offering return 202 {id, status:pending} and run in the queue like summaries; GET /responses/:id and /summaries/:id show status; job timeout 180 s -> failed/timeout; ?wait=1 keeps the sync path for one release.
- **Contract shape:** POST /responses/why_because {air_question_id, client_request_id} -> 202 {id:1201, status:'pending'}; GET /responses/1201 -> {id, status:'ok', response_text, error_code:null}
- **Unlocks:** q:93, q:95, q:103, q:105, q:116; report 'run now' reuses it; ends 30-min polling of the whole list (q:102).
- **Value:** Reliability; open-wallet rule.
- **Effort (backend days):** 1.5
- **Depends on:** K-7, K-13
- **Risks:** Both frontends change; stalled queue must be visible (K-16); GET /responses/:id company-scoped.
- **Evidence:** c171:300–319; backend answers 92, 93, 95 (11 Nov 2026).
- **When:** Dec week 3 or January

#### K-62 · Журнал событий и лента по курсору (вместо опроса списков)

*Tags:* honesty, unlocks-clients · *Merged from:* PLATFORM-1

- **What the backend builds:** Append-only air_events {company_id, type, subject_type, subject_id, payload_json (ids and statuses only), created_at}: response.*, summary.*, fact_check.*, web_offerings.*, run.completed, model.changed, report.ready; 90 days; company-scoped.
- **Contract shape:** GET /api/air/v1/events?after=<id>&types[]=… -> {events:[{id, type, subject_type, subject_id, payload, created_at}], next_after}
- **Unlocks:** Replaces four polling loops; 'what changed' in the service panel; base for K-63, MCP changes_since, H73.
- **Value:** Honesty (a failure is an event); speed and cost.
- **Effort (backend days):** 1
- **Depends on:** K-7; K-4 must cover /events.
- **Risks:** A row without company_id leaks; no provider text.
- **Evidence:** c171:317–319; backend answers 95, 98 (11 Nov 2026), 126 (30 Nov 2026).
- **When:** Dec week 3 slack if no H68, else Jan week 1

#### K-63 · Исходящие вебхуки по Standard Webhooks

*Tags:* unlocks-clients · *Merged from:* PLATFORM-2

- **What the backend builds:** air_webhook_endpoints/deliveries; HMAC-SHA256 signed POSTs, backoff ~3 days, 410 disables, 15–30 s timeout, HTTPS only, SSRF guard (K-32), secret shown once.
- **Contract shape:** POST /webhook_endpoints {url, event_types} -> {id, secret:'whsec_…', active}; GET; DELETE; POST /:id/test; headers webhook-id, webhook-timestamp, webhook-signature: v1,<base64>; body = a K-62 event
- **Unlocks:** Agencies and hotel groups (H5, J2, 43: 34); report.ready.
- **Value:** Clients.
- **Effort (backend days):** 1.5
- **Depends on:** K-62, K-7
- **Risks:** SSRF; secret storage; hammering dead endpoints.
- **Evidence:** Standard Webhooks spec 1.0.0 (read 2 Dec 2026).
- **When:** January

#### K-64 · API-ключи со scope (без права тратить деньги на LLM)

*Tags:* security, unlocks-clients · *Merged from:* PLATFORM-3

- **What the backend builds:** air_api_keys {company_id, user_id, name, prefix, key_digest, scopes[], last_used_at, expires_at, revoked_at} as Bearer next to the JWT; scopes read:places, read:analytics, read:responses, read:facts, write:facts; no scope spends LLM money; rate limit; audit; K-4 repeated with keys; browser never sees a key.
- **Contract shape:** POST /api_keys {name, scopes, expires_in_days} -> {id, prefix:'air_live_7f3k', key (once), scopes, expires_at}; GET; DELETE -> 204; 401 invalid_credentials, 403 insufficient_scope, 404 foreign
- **Unlocks:** K-65, K-67, K-59, K-96; H78.
- **Value:** Platform prerequisite for hotels and agencies.
- **Effort (backend days):** 1.5
- **Depends on:** K-4
- **Risks:** Scoping bugs reachable from scripts; keys hashed, never in URLs.
- **Evidence:** c171:11–19; MCP authorization spec 2025-06-18 and claude.ai connectors article (read 2 Dec 2026).
- **When:** Jan weeks 1–2

#### K-65 · MCP-сервер только на чтение: «спроси свой ИИ про свой AI check»

*Tags:* unlocks-clients, unlocks-press · *Merged from:* PLATFORM-4

- **What the backend builds:** Streamable HTTP MCP endpoint /api/air/v1/mcp (session header, protocol version, Origin check, 401 with WWW-Authenticate); phase 1 API key; tools list_places, visibility_summary, facts_status, named_instead, changes_since, plus search/fetch for ChatGPT; no LLM calls, no answer texts in phase 1.
- **Contract shape:** visibility_summary -> {period, answers, failed, analysed, named_in, per_model:[{model, served_model, named, of, failed}], note:'Not a ranking. AI answers can be wrong.', url}; fetch(id) -> {id, title, text, url, metadata:{sample_size}}
- **Unlocks:** H78, 43: 42; teams working inside their own tools.
- **Value:** Clients and month-2 retention; press; no new LLM cost.
- **Effort (backend days):** 1.5 + 0.5 search/fetch
- **Depends on:** K-64, K-4, K-7/K-8, K-22, K-75, K-62
- **Risks:** Café owners do not use MCP; prompt injection (numbers only); lawyer on one provider's outputs inside another's assistant; 'unverified connector' warning.
- **Evidence:** MCP spec 2025-06-18, OpenAI and Anthropic MCP docs, claude.ai connectors article (read 2 Dec 2026).
- **When:** January; ChatGPT part February

#### K-66 · OAuth 2.1 для MCP-клиентов

*Tags:* unlocks-clients, security · *Merged from:* PLATFORM-5

- **What the backend builds:** /.well-known/oauth-protected-resource and oauth-authorization-server, /oauth/authorize, /oauth/token with PKCE S256, resource indicators (RFC 8707), refresh rotation, exact redirect URIs, consent screen, DCR and CIMD.
- **Contract shape:** protected-resource -> {resource:'https://<host>/api/air/v1/mcp', authorization_servers, scopes_supported}; AS metadata -> {issuer, authorization_endpoint, token_endpoint, registration_endpoint, code_challenge_methods_supported:['S256']}
- **Unlocks:** ChatGPT connectors, per-member Claude connections, partner sign-in.
- **Value:** Clients (hotel teams).
- **Effort (backend days):** 2–3 (library coverage not verified)
- **Depends on:** K-64, K-65; lawyer.
- **Risks:** Open redirect, confused deputy, token theft, DCR abuse.
- **Evidence:** MCP authorization spec 2025-06-18; OpenAI MCP docs; claude.ai connectors article (read 2 Dec 2026).
- **When:** February

#### K-67 · Экспорт и удаление данных владельца (UK GDPR ст. 17, 20)

*Tags:* security, unlocks-clients · *Merged from:* PLATFORM-10

- **What the backend builds:** Export job -> ZIP of JSON+CSV per company-owned table, README and the Anthropic notice; signed 24-h download link; erasure route with e-mail confirmation and log; retention of export files 7 days.
- **Contract shape:** POST /exports {format:'json+csv', include:[…]} -> {id, status:'queued'}; GET /exports/:id -> {status:'ready', download_url, expires_at, bytes}; POST /erasure_requests -> {status:'confirmation_sent'}; POST /erasure_requests/:id/confirm {token}
- **Unlocks:** Art. 20, 17; trust line at payment; H77 CSV; handing data to an agency.
- **Value:** Clients (trust), compliance.
- **Effort (backend days):** 1 (the planned 0.5-day CSV export is half)
- **Depends on:** K-4; a file store (not verified); K-47.
- **Risks:** What counts as personal data needs the lawyer; leaked links (signed, short).
- **Evidence:** ICO right to data portability (read 2 Dec 2026); Хакатон §3 FAQ; team-backend-december §2.
- **When:** CSV in December slack; rest January

#### K-68 · Сверка с Google Business Profile по OAuth владельца (храним только вердикт)

*Tags:* unlocks-clients, unlocks-money · *Merged from:* PLATFORM-7

- **What the backend builds:** Owner connects own GBP; backend reads location fields, compares with K-39/K-31, stores only {field, verdict match|differs|missing, checked_at} + placeId; revoke deletes all; read-only.
- **Contract shape:** POST /places/:id/gbp/connect -> {authorize_url}; POST /places/:id/gbp/check -> {job_id}; GET /places/:id/gbp/verdicts -> {checked_at, google_place_id, verdicts:[{field, owner, verdict}]}; DELETE -> 204
- **Unlocks:** 'Your Google profile' column; H39; parity on consistency.
- **Value:** Clients (hotels), money (£149 pilot).
- **Effort (backend days):** 2 after Google approval (wait not ours to estimate)
- **Depends on:** Google approval (verified profile 60+ days; 0 QPM until approved); OAuth verification; K-39; lawyer.
- **Risks:** Refusal = no feature; ≤30 days storage, no aggregation, no edits; nothing from Google on the map.
- **Evidence:** Business Profile API policies and prerequisites (read 2 Dec 2026); Places terms (30 Nov 2026).
- **When:** Founder applies in December (0.1 d); build Jan–Feb

#### K-69 · Реестр интеграций со шлюзом по условиям (POS, бронирование: честное «нет»)

*Tags:* honesty, security · *Merged from:* PLATFORM-14

- **What the backend builds:** air_integrations {provider_code, terms_url, terms_version, terms_read_on, allowed, allowed_reason, data_kinds[], auth_kind} filled by us; connectors only via owner OAuth; Square first candidate (location facts only); booking platforms allowed:false.
- **Contract shape:** GET /integrations -> [{provider_code:'square', allowed:true, terms_read_on:'2026-12-02', data_kinds:['location_hours']}, {provider_code:'sevenrooms', allowed:false, allowed_reason:'Platform terms forbid automated access'}]
- **Unlocks:** Honest 'no' to booking platforms (H14, H17); a fourth fact source.
- **Value:** Legal clarity, honesty.
- **Effort (backend days):** 0.5 registry; 1–2 per connector
- **Depends on:** K-39; lawyer per terms.
- **Risks:** Breaching platform terms; POS transactions never pulled.
- **Evidence:** Square Developer Terms US (27 Oct 2026) and UK (1 Sep 2020), read 2 Dec 2026; jury-feasibility (30 Nov 2026).
- **When:** Later (Feb+)

#### K-70 · Групповой вид для BID с согласием участников

*Tags:* unlocks-money, unlocks-clients · *Merged from:* GROWTH-13

- **What the backend builds:** Groups (BID, landlord, borough programme) under a separate company with no air_points; CSV import of members; per-member share level and consent; closed question kind excluded from public counts; aggregate summary from 10 members; per-member rows only with share_level full; each member's own sheet.
- **Contract shape:** air_groups {kind, title, contact_email, agreement_version, agreement_at}; air_group_members {air_place_id, share_level none|headline|full, member_consent_at, consent_token}; POST /groups; POST /groups/:id/members.csv -> 202 {created, skipped, errors}; GET /groups/:id/summary -> {members_total, members_consented, answers_ok, named_any:{x,n}, by_question, instead (alphabetical, from 10), members:[…full only]}; GET /groups/:id/members/:id/sheet
- **Unlocks:** H6 (+H46, H20, H26); TZ scenario 5; 43: 38.
- **Value:** Money: £350–500 a session (jury proposal; no BID found that buys AI reports); 81 London BIDs (nla.london, 4 Sep 2026).
- **Effort (backend days):** 2.5
- **Depends on:** K-22, K-57, K-4, K-10, K-40.
- **Risks:** Sole-trader names under BID agreement + consent; share_level none by default; never rank neighbours; founder hours.
- **Evidence:** Хакатон H6, H20 (1 Dec 2026); TZ scenario 5; jury-feasibility D; nla.london (seen 30 Nov 2026); GLA 'over 70' (snippet only).
- **When:** February (build late January at the earliest, after one breakfast by hand)

#### K-71 · Ночной прогон через batch-API и вне пиковых часов (−30…−50 % счёта)

*Tags:* unlocks-money · *Merged from:* RELIABILITY-7

- **What the backend builds:** BatchRunner for nightly runs: custom_id 'r<run>-q<question>-m<llm>-a<attempt>'; Anthropic Message Batches (≤100k requests, results within 24 h, errored/canceled/expired not billed, web search allowed) and OpenAI Batch (/v1/responses JSONL, 24 h window); xAI batch after reading its mechanics; DeepSeek off-peak instead; air_runs statuses submitted|collecting; expired -> failed/batch_expired, retried next night.
- **Contract shape:** Internal; the map reads run_date and latest_run.finished_at and must not assume answers by 07:00. Custom id r412-q170-m2-a1.
- **Unlocks:** With search after the gpt-5 swap: $7.58 -> $5.38 a night ($227 -> $161 a month; twice a week $47); paid report $3.48 -> $2.22 (estimates); 50 landmarks within the TZ budget twice a week.
- **Value:** Money.
- **Effort (backend days):** 2
- **Depends on:** K-7, K-10, K-13, K-16.
- **Risks:** Up to 24 h latency; OpenAI web search inside Batch not verified; Anthropic throttles search in batches; results kept 29 days.
- **Evidence:** Anthropic batch and pricing pages, OpenAI batch guide, xAI and DeepSeek pricing (read 2 Dec 2026); cost arithmetic in team-reliability.md §2.
- **When:** January; Dec week 3 only if weeks 1–2 land early

#### K-72 · Кэш промптов там, где он реально есть (и честно — где его нет)

*Tags:* unlocks-money, honesty · *Merged from:* RELIABILITY-8

- **What the backend builds:** Do not claim caching on the nightly run (prompts ~300–400 tokens, below the minimum cacheable prefix; search results differ). Use it on extraction (fixed ≥1,024-token prefix shared by 170 calls), continue_chat chains (cache_control on the root answer) and why/summaries clicked twice within 5 minutes; stable parts first, no timestamps in system prompts; verify via cache_read tokens in usage_json.
- **Contract shape:** None new; usage.cache_read_tokens / cache_write_tokens in K-10.
- **Unlocks:** Cheaper extraction and chat; measured cache hit rate.
- **Value:** Money, small (~$0.015 a night on extraction at Haiku prices, estimate); big levers are K-12 and K-71.
- **Effort (backend days):** 0.5
- **Depends on:** K-10, K-73
- **Risks:** Silent invalidators turn every call into a 1.25× write; caches per workspace.
- **Evidence:** claude-api skill prompt-caching (512-token minimum on newest models; 0.05× reads on Opus 5.5), Anthropic/OpenAI/xAI pricing (read 2 Dec 2026); backend answer 92.
- **When:** Dec week 3 or January

#### K-73 · Дешёвая и версионированная выемка названных мест

*Tags:* honesty, unlocks-map · *Merged from:* RELIABILITY-11

- **What the backend builds:** Extraction on Haiku 5.5 with structured outputs ([{title, position, context}]), cached instruction prefix, max_tokens ~2,000; server check that each context is a substring of the answer; air_mentions.extractor_model, extractor_version, extracted_at; extraction_status/error_code; agreement test on 200 stored answers (switch only if named/not named agrees ≥95% and full list ≥90%); re-extraction job for extracted:false rows.
- **Contract shape:** GET /analytics_data/:id + extraction:{model:'claude-haiku-5-5', version:'2026-12-15', at}
- **Unlocks:** 'Not analysed' vs 'named nothing' with a reason; cheaper nights ($0.06 -> $0.03, estimate); versioned re-runs; later negatives (K-82) in the same schema.
- **Value:** Honesty; prerequisite for any public 'N places named'.
- **Effort (backend days):** 1
- **Depends on:** K-7, K-72
- **Risks:** A new extractor changes history -> dated line; never pass Google data; which model extracts today not verified.
- **Evidence:** claude-api skill (Haiku 5.5 prices, output_config.format), loaded 2 Dec 2026; c171:76–82, 148; docs/schema.md.
- **When:** Dec week 3 or January

#### K-74 · Дедупликация названных мест и уникальные индексы

*Tags:* honesty, unlocks-map · *Merged from:* RELIABILITY-12 (merge endpoint also appears in MAP-7)

- **What the backend builds:** air_recognizeds.normalized_title, canonical_id, aliases[]; unique indexes on air_matches (air_place_id, air_recognized_id) and air_mentions (air_response_id, air_recognized_id, position); job proposing merge candidates (same normalised title or trigram ≥0.9 within category) for human confirmation; merge log; counts by canonical_id; bump data_rev on merge.
- **Contract shape:** mentions[].recognized {id:31, canonical_id:12, title:'Dishoom LTD (K5)', aliases:['Dishoom', 'Dishoom Covent Garden']}
- **Unlocks:** Correct mentions_count (a duplicate match double-counts today); clean Places list; ground for K-81; 43: 1–9 preparation.
- **Value:** Honesty; needed before any public 'named N places'.
- **Effort (backend days):** 1
- **Depends on:** None; owner confirms merges.
- **Risks:** Over-merging chains (Pret 265 London register rows) -> propose only; no Google geocoding.
- **Evidence:** docs/schema.md §4 (no indexes); c171:70–82, 131–136; L-2d §3.14.
- **When:** Dec week 3 or January

### F. Needs public codes and the cookie-free namespace first (map, press, public)

#### K-75 · Одна миграция до любой публичной ссылки: коды, slug'и, видимость точек

*Tags:* unlocks-map, unlocks-press, security · *Merged from:* MAP-1

- **What the backend builds:** air_districts.gss_code (E09…) and kind; air_points.slug (unique, immutable once published, redirect history), hidden, derived visibility=public when place_id IS NULL and category famous/public_transport; air_llms.code/label (with K-8); air_point_categories.code.
- **Contract shape:** GET /districts -> [{id, title, kind:'borough', gss_code:'E09000033'}]; GET /points -> [{id, slug:'trafalgar-square', title, lat, lng, hidden:false, visibility:'public', air_district_id, point_category:{id, code:'famous'}}]; GET /point_categories -> [{id, code, title}]
- **Unlocks:** B-16, N18, O-44, E-7, B-13, B-11, O-3, №15 (client points never public); 43: 13; precondition for K-76/K-78/K-92/K-91.
- **Value:** Borough numbers join ONS/ORR data by GSS code; press links that never break; a client's business never leaks to the public map.
- **Effort (backend days):** 0.5
- **Depends on:** None. Before any public URL.
- **Risks:** Changed slugs break links; codes must match ONS May 2026; production holds 11 boroughs (unconfirmed).
- **Evidence:** c171:34–37, 63–68, 98–111, 555–590 (client point, company_id at 574); london/public/geo/boroughs.geojson (33 codes, 2 Dec 2026); london-data/2026-11-28/README.md; team-backend-december §3 P-8.
- **When:** Dec week 3 (any half-day)

#### K-76 · Публичный раздел без cookies — доказано тестом (H71)

*Tags:* unlocks-map, unlocks-press, security · *Merged from:* MAP-2, SECURITY-14

- **What the backend builds:** Read-only token-less /api/air/v1/public/* (or static files under /ai-connect/london/data/*): middleware strips Set-Cookie (visit_uuid, session), no Authorization, Cache-Control public, ETag/304, per-IP rate limit with hashed IP in counters only (24 h), nosniff, same-origin CORS; aggregates and names only (no answer text, no client points); spec asserting no Set-Cookie and public points = landmarks only.
- **Contract shape:** GET /api/air/v1/public/map/meta.json | anchors.json | anchors/{slug}.json | city.json | index/feed.json; headers Cache-Control: public, max-age=3600; ETag; no Set-Cookie; 304 on If-None-Match. Public point {slug, title, lat, lng, district_slug}.
- **Unlocks:** №6, №18, H71, 43: 10–14; every public artefact (K-78…K-96); Fog layer prelude.
- **Value:** Press and state: the only version a journalist opens; no tracking, no banner.
- **Effort (backend days):** 0.5 + 0.25 test
- **Depends on:** K-75; content from K-78.
- **Risks:** PECR: visit_uuid not strictly necessary; statistical exception does not allow tracking individuals; lawyer confirms (TZ decision 27).
- **Evidence:** c171:3–19; visit_uuid cookie on staging (24 Nov 2026, context-data §2.5); ICO exceptions page (read 2 Dec 2026); team-backend-december §2.
- **When:** Dec week 3 (Must in the plan)

#### K-77 · Фильтры списков и гео-вопросы через API (дешёвая скорость сейчас)

*Tags:* unlocks-map, unlocks-clients · *Merged from:* MAP-5 (filters and point params; kind enum is in K-22)

- **What the backend builds:** GET /questions?air_point_id=; /responses?air_question_id=&from=&to=&air_llm_id=&category=&fields=meta (no texts); /summaries?air_question_id=&latest=1; /fact_checkings?air_fact_id=; POST/PATCH /questions accept air_point_id and language (BCP 47, default en-GB), offering optional when point set; created_at desc; 422 on bad range; indexes.
- **Contract shape:** GET /responses?air_question_id=140&from=2026-11-15&to=2026-12-15&fields=meta; POST /questions {question:{text, air_point_id:2, language:'en-GB', kind:'geo', active:true}} -> 201 {id, air_point_id, language, kind, own:true, point}
- **Unlocks:** №4, №11, P-3, q:102, q:109, B-8 (2.38 s of 2.5 s start budget); 43: 21, 35; H63 (owner §6 pending); №2/B-1 language in part.
- **Value:** Cost: cheapest saving on reads in both frontends; clients add a landmark question without superadmin.
- **Effort (backend days):** 0.5 filters; 1 with params
- **Depends on:** None.
- **Risks:** Define from/to (inclusive London dates); filter report rows out for the map.
- **Evidence:** c171:295–298, 606–608; L-2e §1; P-3; q:102, q:109 open.
- **When:** Dec weeks 2–3 if a day is free, else Jan week 1

#### K-78 · Ночные статические агрегаты: числа и имена, никогда тексты (№3, P-5)

*Tags:* unlocks-map, unlocks-press, honesty · *Merged from:* MAP-3

- **What the backend builds:** Nightly job after extraction writing anchors.json, anchors/{slug}.json, city.json for public landmarks from nightly runs only; failed, unanalysed, test and (after K-82) negative answers excluded and counted; periods last run/7d/30d/all (London); every fraction with denominator; small_sample n<24; alphabetical lists; no percentages; server-side over all geo questions without exposing client rows.
- **Contract shape:** anchors.json {generated_at, data_rev, method_version, anchors:[{id, slug, title, lat, lng, borough_gss, questions_active, last_run:{date, answers, answers_ok, places_named}, p30:{answers, answers_ok, failed, unanalysed, places_named, answers_naming_any, small_sample}, by_llm}]}; anchors/{slug}.json {anchor, places:[{recognized_id, title, named_in, of, top3_in, by_llm, by_question, geo:null}], what_changed, excluded:{failed, unanalysed, test_runs, negative_mentions}}; city.json {…, by_borough:[{gss_code, landmarks, answers_ok_30d, distinct_places_30d}]}
- **Unlocks:** №3, P-5, 43: 10, 11, 15, E-3; 240-request read -> 2 cached files; Fog, 'Last night in AI's London'; K-87, K-92, K-93, K-95.
- **Value:** Speed, cost, honesty (exclusions printed), press, state.
- **Effort (backend days):** 2 (plan's size)
- **Depends on:** K-75, K-76, K-9/K-7; what_changed needs ~2 weeks of data.
- **Risks:** Counts read as ranking (alphabetical, 'Not a ranking'); named_in overstated until K-82; 11 Dec splits series; duplicates until K-74. Plan rule: cut snapshots, not the paid report.
- **Evidence:** L-2e §1; ideas-no-backend §4 (240 requests); TZ §12, §15 №3 (18 Nov 2026); team-backend-december §2–3; c171:146–148.
- **When:** Dec week 3 if H68 not needed, else Jan week 1

#### K-79 · meta.json: ревизия данных, модели, «начать отсюда», методика

*Tags:* unlocks-map, unlocks-press, honesty · *Merged from:* MAP-6

- **What the backend builds:** Small public file regenerated with K-78: data_rev (increments on every recount), latest_run, method_version, noise_rule, llms[] with served_models_seen and retirement, languages, start_here[] (≥24 answers, owner can pin), findings[] (approved only; empty now), counts, OGL attribution lines.
- **Contract shape:** GET /public/map/meta.json -> {data_rev:41, generated_at, latest_run:{date, kind}, method_version:'1.0', noise_rule, llms:[{code, label, active, retires_on, replaced_by, served_models_seen}], default_languages:['en'], languages, start_here:[{slug, places_named_30d}], findings:[], counts, attribution:['Contains OS data © Crown copyright and database right 2026', 'Source: Office for National Statistics licensed under the Open Government Licence v.3.0']}
- **Unlocks:** №17, B-17 (rev in Copy link/Cite), B-5, O-3, first screen.
- **Value:** A link carries the revision it was made with; one file answers how many, which models, since when.
- **Effort (backend days):** 0.5 (inside K-78)
- **Depends on:** K-75, K-78, K-8
- **Risks:** findings[] empty until owner approves phrases (TZ decision 9).
- **Evidence:** TZ §12, §15 №17; L-2-spec §10 B-17; c171:512–526.
- **When:** Dec week 3 with K-78, else Jan

#### K-80 · Сторож публичных чисел на сервере

*Tags:* honesty, unlocks-press · *Merged from:* PRESS_STATE-14

- **What the backend builds:** Validator before writing any public aggregate: small_sample when n<24 and strip percentages; reject rank/top fields, business names next to negative or not-found status, answer text, series crossing a model change; require method_version and dates; failures to ops.
- **Contract shape:** each public file + guard:{version:'g-1.0', passed, flags[]}; GET /ops/guard_failures
- **Unlocks:** Safe publication of 43: 10–15; team rules enforced by code.
- **Value:** Honesty; protects the press relationship.
- **Effort (backend days):** 0.5
- **Depends on:** K-78
- **Risks:** Over-blocking (flags explain); name-next-to-negative cannot be overridden.
- **Evidence:** team-state-media §2 (1 Dec 2026); jury-feasibility B, C.
- **When:** January, with the first public file

#### K-81 · Координаты названных мест только из открытых данных (FSA + OS Open Names), с измеренной ошибкой (№1)

*Tags:* unlocks-map, unlocks-press, honesty · *Merged from:* MAP-7

- **What the backend builds:** air_recognizeds + lat, lng, postcode, street_name, geo_precision, geo_source (fsa|os_open_names|manual|none), fsa_id, chain_status, register_rows_london, match_status, match_score, matched_at/by; air_mentions.branch_inferred. Weekly register copy (H75) + matcher: food rows within 1 km of the landmark, normalised name similarity; one clear winner -> candidate, several -> queue; OS Open Names street/postcode fallbacks. Publish only confirmed or above a threshold validated on ≥300 rows hand-labelled by two people. Admin queue, PATCH, merge, all logged. Never Google.
- **Contract shape:** GET /map/recognizeds/queue?status=candidate -> [{id, title, mentions, landmarks, candidates:[{fsa_id, business_type, postcode, lat, lng, distance_m, score}], chain_status_suggested}]; PATCH /map/recognizeds/77 {recognized:{fsa_id, match_status:'confirmed', chain_status}}; public places[].geo:{lat, lng, precision, source, chain_status, branch_inferred}
- **Unlocks:** №1 stop-factor, E-2, E-8, 43: 1–9, H28 H30 H33 H35 H46 H57; K-3, K-99.
- **Value:** Press and state: first map of where AI sends people, with an honest error rate.
- **Effort (backend days):** 3 backend + ~2 person-days labelling (ours)
- **Depends on:** K-75, K-78, H75, K-74.
- **Risks:** FSA OGL, never show ratings ('may constitute a criminal offence' for inaccurate use); sole-trader names -> store only matched rows by fsa_id; wrong match = wrong pin; chains near-certain within 1 km; 'not matched' says nothing; never 'does not exist'/'closed'.
- **Evidence:** c171:76–82, 131–136; L-2d §3.13–3.14; london-data/fsa/2026-12-01; FSA terms, OS Open Names and OS licence pages (read 2 Dec 2026); Google terms (30 Nov 2026).
- **When:** Jan weeks 1–3; nothing public before the error rate

#### K-82 · Упоминания, которым можно верить: негатив, смещения, длина списка (№12, B-14)

*Tags:* honesty, unlocks-map, unlocks-press · *Merged from:* MAP-8

- **What the backend builds:** Extraction writes per mention negative (+reason code), char_start/char_end offsets, list_len per answer, branch_inferred; public files exclude negatives from named_in/top3_in and count them; one-off backfill.
- **Contract shape:** GET /analytics_data/146980 -> {id, status:'ok', extracted:true, list_len:5, mentions:[{id, position:2, offset:{start:212, end:227}, negative:false, branch_inferred:false, context, recognized:{…}}]}
- **Unlocks:** №12 (negative half), B-14 ('2nd of 5'), E-5 exact Replay marks, honest K-78, K-95 mentions.csv.
- **Value:** Honesty: a place named as 'avoid' counts as a recommendation today.
- **Effort (backend days):** 1.5 + backfill run (cost estimate)
- **Depends on:** K-7, K-73
- **Risks:** Negative is a model judgement (publish rule; keep negatives private); freeze text at extraction.
- **Evidence:** c171:76–82, 1017–1039; L-2e §1, §10; TZ №12; README Known gaps (L-2a).
- **When:** Jan week 2

#### K-83 · Имена людей в ответах ИИ: пометить, не извлекать, не публиковать

*Tags:* security, honesty · *Merged from:* SECURITY-8

- **What the backend builds:** Pass in the extraction job flagging person names (staff, chefs, owners, reviewers); persons never become air_recognizeds; claim category person_name; public and CSV serializers withhold such text; admin queue.
- **Contract shape:** air_responses.contains_person_name, person_spans jsonb [{start, end}] (offsets, not names); public/CSV -> text:null, text_withheld:true; GET /ops/quotes?flag=person_name
- **Unlocks:** №12 (part), E-4, 43: 10, 15, 34; TZ lawyer question 4.
- **Value:** Honesty/law before any public text.
- **Effort (backend days):** 1–1.5
- **Depends on:** Extraction job (K-73), K-82; lawyer.
- **Risks:** UK GDPR; DPIA factors; false negatives; frequency in our answers not verified (test on 100).
- **Evidence:** TZ §18.11.1; jury-feasibility B (1 Dec 2026); ICO DPIA page (read 2 Dec 2026).
- **When:** January, before any public text

#### K-84 · Ворота публичного вывода: один сериализатор, условия провайдеров, метки

*Tags:* security, honesty, unlocks-press · *Merged from:* SECURITY-10

- **What the backend builds:** One PublicSerializer for all signed-out output: text only if quote_status=published AND model public_text=allowed AND (web_search -> citations present) AND AI label + model + date; otherwise numbers and names only. Per-model terms fields.
- **Contract shape:** air_llms + {public_text, client_reports (K-48), terms_url, terms_checked_on}; public answer {model_label, served_model, answered_on, ai_generated:true, text|null, text_withheld, citations:[{url,title}]|null, disclaimer_code:'ai_may_be_wrong'}
- **Unlocks:** 43: 10, 12, 15, 31; E-4; Anthropic D.3 notice; P-5 text later.
- **Value:** Press/law: public AI text without labels or citations breaches terms and invites defamation.
- **Effort (backend days):** 1
- **Depends on:** K-85, K-8, K-42; lawyer (decision 27).
- **Risks:** OpenAI sharing policy (attribute, label, human responsibility); Gemini grounding excluded; xAI terms not verified.
- **Evidence:** openai.com/policies/sharing-publication-policy (read 2 Dec 2026); jury-feasibility B; team-backend-december §5.
- **When:** January, before the map shows text

#### K-85 · Модерация цитат, журнал решений, жалоба скрывает сразу, право на ответ

*Tags:* honesty, unlocks-press, security · *Merged from:* MAP-9, SECURITY-11

- **What the backend builds:** air_responses.quote_status (published|pending_review|hidden_auto|hidden_manual|taken_down; default pending_review), claim_categories[]; air_moderation_events log; public files never return text unless published (hidden answers stay in numbers as text_hidden); admin queue and PATCH; public complaint/correction/right_of_reply via K-88 auto-hides at once (TZ allows 24 h) without ownership proof; pin removal needs proof; verified-owner reply stored and shown; replies never sell anything.
- **Contract shape:** PATCH /map/responses/146980 {response:{quote_status:'published', reason_code:'reviewed_ok'}} -> {id, quote_status, claim_categories, moderation_events}; public quotes:[{response_id, llm, run_date, text, sources}], text_hidden:3, owner_reply?; air_replies {air_place_id, text≤500, verified_owner_user_id, published_at}
- **Unlocks:** №12 stop-factor for public text, №15, №16, E-4, 43: 10, 15, 35; receipts idea in reviewed form.
- **Value:** Press (the quote is the proof), trust, legal safety.
- **Effort (backend days):** 2 + 0.5 replies
- **Depends on:** K-76, K-78, K-42, K-88, K-86; lawyer (TZ p.27).
- **Risks:** Defamation (s.5 defence for republishing AI output not verified -> hide first); provider terms; complaint e-mails are personal data (12 months).
- **Evidence:** TZ §15 №12, §18.11.1, §12; L-2e §10; jury-feasibility B; legislation.gov.uk DA 2013 s.5 (read 2 Dec 2026).
- **When:** Jan weeks 3–4, after the lawyer

#### K-86 · Журнал решений только на запись

*Tags:* honesty, security · *Merged from:* SECURITY-12

- **What the backend builds:** air_audit_events insert-only at DB level: quote decisions, takedowns, role changes, verdict changes, manual re-asks, retention deletions (counts), admin point edits, partner grants, merges.
- **Contract shape:** {id, at, actor_user_id|null, actor_role, action, object_type, object_id, before, after, reason}; GET /ops/audit?object_type=&object_id=
- **Unlocks:** TZ air_audit_events; q:128 visibility; proof for K-85; consent trail for K-59.
- **Value:** Who decided, when.
- **Effort (backend days):** 0.5–1
- **Depends on:** K-57
- **Risks:** The log follows retention; ids, not texts.
- **Evidence:** TZ table list l.192, §18.11.1.
- **When:** January

#### K-87 · Общегородские сигналы текста раз в ночь: слова, «gems», магниты

*Tags:* unlocks-press, unlocks-map · *Merged from:* MAP-11

- **What the backend builds:** air_signal_terms seeded with the map's 24 words and 9 gem phrases; nightly sections words[], gems[], magnets[] in city.json and per anchor, thresholds served in meta (term in ≥5 answers, slice ≥12 analysed); computed over response_text and mentions server-side.
- **Contract shape:** city.json words_30d:[{term:'cosy', answers:212, of:1800}], gems_30d:[…], magnets_30d:[{recognized_id, title, landmarks_named_at:4, of_landmarks:17, answers_named_in:61, of_answers:1800}], signal_rules:{word_min_answers:5, words_min_slice:12}
- **Unlocks:** E-3, 43: 15, 43: 2; 'more often than across London'; same-answer lines.
- **Value:** Press (words and sameness, not rankings); Magnets stops being a 1,200-request read.
- **Effort (backend days):** 1
- **Depends on:** K-78, K-9/K-7; K-81 optional.
- **Risks:** Magnets read as ranking (alphabetical, denominators); same 'near me' text inflates magnets; English exact-token only.
- **Evidence:** L-2e §4.2, §4.3, §4.13, §12 Q-1/Q-4/Q-6; input-43 ideas 2, 15.
- **When:** Jan week 2

#### K-88 · Публичные заявки («добавьте моё место», «спросите здесь», жалоба) и postcode -> ближайший ориентир

*Tags:* unlocks-clients, unlocks-map, honesty · *Merged from:* MAP-14, GROWTH-3

- **What the backend builds:** air_requests (TZ table) with cookie-free public POST, honeypot, in-memory rate limit (salted daily hash 24 h), no third-party captcha; kinds add_place|question_suggestion|notify_when_asked|correction|complaint|export|free_check|right_of_reply; owner routes with logged decisions; nightly demand per landmark; e-mail 12 months, notify address deleted after its one mail. GET /public/map/nearest?postcode= via self-hosted postcodes.io or Code-Point Open; postcode never logged; BT postcodes rejected.
- **Contract shape:** POST /api/air/v1/public/requests {request:{kind, name?, email?, place_title?, postcode?, website_url?, air_point_id?, response_id?, question_text?, src?, hp:''}} -> 201 {id, status:'received'} | 422 | 429; GET /requests?status=&kind= (owner); PATCH /requests/:id {status, decision_note}; GET /public/map/demand.json -> {points:[{air_point_id, requests_30d}]}; GET /public/map/nearest?postcode=SW1A%201AA -> {postcode_district:'SW1A', borough_gss, nearest:{slug, distance_m}, attribution:[OS, Royal Mail, ONS lines]} | 404
- **Unlocks:** №16, №18, 43: 35, 36 (part); H10; Fog 'Ask us to clear it'; K-85 intake.
- **Value:** Clients (warm leads), state, honesty ('not asked yet' becomes a queue).
- **Effort (backend days):** 1 requests + 1 postcode
- **Depends on:** K-76, K-75; K-57 for owner routes.
- **Risks:** Personal data in free text; hashed IP is still personal data (memory only); 'asked us to check', never 'popular'.
- **Evidence:** TZ §4, §12, §15 №16, №18 (18 Nov 2026); postcodes.io GitHub (MIT), ONS geography licences, OS open-data page, ICO exceptions page (read 2 Dec 2026).
- **When:** Dec week 3 alongside H71 if no ten payments; else Jan (postcode Jan week 3)

#### K-89 · События без cookies и воронка по src= (измерить петли роста, №18)

*Tags:* unlocks-clients, honesty · *Merged from:* GROWTH-4

- **What the backend builds:** air_events (public, distinct from K-62) from POST /public/events (sendBeacon), no IP, no cookie, random view_id in page memory; reserved src values (digest, embed, ref, card, press, bid); weekly roll-up; role-gated funnel; client_errors endpoint.
- **Contract shape:** POST /public/events {event, anchor?, place?, src?, view_id, build} -> 204; GET /ops/funnel?weeks=8 -> [{week_start, by_src:[{src, map_opens, requests, orders}]}]; POST /public/client_errors {message, build, url} -> 204
- **Unlocks:** Measurement of K-52, K-55, K-91, K-93; TZ §1 metrics (decision 31).
- **Value:** The owner's kill rules get numbers for online channels.
- **Effort (backend days):** 1
- **Depends on:** K-76, K-57
- **Risks:** Never joined to e-mails (statistical exception); opens are not people.
- **Evidence:** TZ §17, decision 31 (18 Nov 2026); ICO exceptions page (read 2 Dec 2026).
- **When:** Dec week 3 with H71 if free, else Jan week 1

#### K-90 · Голоса за станции: «поставьте мою станцию на карту» — очередь, не рейтинг

*Tags:* unlocks-map, unlocks-press · *Merged from:* GROWTH-10

- **What the backend builds:** Daily aggregate counters by NaPTAN code; published from 10 votes, alphabetical, 'A queue of requests. Not a ranking.'; never linked to sales (H63 advice); one vote per view_id per day, salted hash 24 h, cap 1,000/day per code.
- **Contract shape:** POST /public/votes {subject_kind:'station', subject_code, view_id} -> 204; GET /public/map/votes.json -> {min_published:10, subjects:[{subject_code, name, votes_30d}]}; GET /ops/queue
- **Unlocks:** 43: 36; 'Not asked yet'; Fog; demand-driven growth.
- **Value:** Press and community; state demand record. Money: none, by design.
- **Effort (backend days):** 1
- **Depends on:** K-76; public map launch; NaPTAN list (OGL).
- **Risks:** Cheap to game (publish from 10, cap, say so).
- **Evidence:** input-43 row 36; Хакатон H63 and jury advice (1 Dec 2026); NaPTAN (DfT, downloaded 30 Nov 2026).
- **When:** January, after the public map's first release

#### K-91 · Короткие ссылки, картинка ориентира и oEmbed для прессы

*Tags:* unlocks-press · *Merged from:* MAP-15, GROWTH-12

- **What the backend builds:** GET /ai-connect/london/f/:slug -> 302 to the map with anchor and rev; static og:image PNG/SVG per landmark nightly from public numbers (title, 'N places named in M answers', dates, models, 'not a ranking', CC BY 4.0, no business names); og tags and oEmbed discovery on the anchor page; oEmbed 1.0 endpoint returning one <a> + image; no cookies, no scripts, 1-h cache.
- **Contract shape:** GET /ai-connect/london/f/trafalgar-square -> 302 Location: /ai-connect/london/?anchor=trafalgar-square&rev=41; GET /api/air/v1/public/embed?url=…&format=json&maxwidth=600 -> {type:'rich', version:'1.0', title, provider_name:'08', html, width, height, cache_age:3600}; GET /public/cards/{slug}.svg|.png (1200×630)
- **Unlocks:** E-6, 43: 12, 13; TZ scenario 3 (journalist); share without a screenshot.
- **Value:** Press: every embed is a link back with the method.
- **Effort (backend days):** 0.5 links+og + 1 oEmbed/cards
- **Depends on:** K-75, K-78, K-79, K-76; TZ MVP rule 'no live embed, PNG instead' is the owner's to revisit.
- **Risks:** A lone number travels without context -> the card carries N, dates, models, 'not a ranking'.
- **Evidence:** oEmbed spec (read 2 Dec 2026); TZ lines 1030, 1393, 1916; L-2e §10 (E-6).
- **When:** January after K-78; og:image can ship with the first public release

#### K-92 · «AI London Index»: ежемесячная лента чисел для прессы (JSON Feed 1.1)

*Tags:* unlocks-press, unlocks-map · *Merged from:* MAP-12

- **What the backend builds:** Monthly job (first working day) writing index/YYYY-MM.json and feed.json from K-78/K-9/K-87: landmarks asked, answers ok/failed, distinct places, 'k of n' naming any place, model agreement, by-borough counts by GSS, chain vs independent (after K-81), served models with retirement notes, method_version, fixed notice; template sentences, never a model.
- **Contract shape:** GET /public/map/index/feed.json -> {version:'https://jsonfeed.org/version/1.1', title:'AI London Index', home_page_url, feed_url, items:[{id:'2026-12', title:'December 2026', date_published, content_text:'… gpt-5 was retired by its provider on 11 Dec; December is two series. AI answers can be wrong. Nothing here ranks businesses.', _zeroeight:{landmarks, answers_ok, failed, distinct_places, by_borough, served_models, method_version}}]}
- **Unlocks:** 43: 12, 13; H35, H37; K-95.
- **Value:** Press and state: a dated, repeatable monthly number.
- **Effort (backend days):** 1
- **Depends on:** K-75, K-76, K-78, K-9, K-79; owner approves templates.
- **Risks:** Journalists turn counts into rankings (no business names in content_text); small n; model changes split series.
- **Evidence:** JSON Feed 1.1 spec (read 2 Dec 2026); input-43 ideas 12–13; jury-feasibility C.
- **When:** January (first issue for December 2026, labelled small)

#### K-93 · Помесячные числа по районам для местных газет (33 района, 33 истории)

*Tags:* unlocks-press, unlocks-map · *Merged from:* GROWTH-11

- **What the backend builds:** Monthly static file per borough from K-78: counts with denominators, served models, failed excluded and counted, small_sample, 'not asked yet' for boroughs without a landmark, method URL, licence, top_places:null; index file.
- **Contract shape:** GET /public/map/boroughs/{gss_code}/{YYYY-MM}.json -> {borough:{gss_code, name}, month, licence, method_url, data_rev, landmarks_asked, questions, answers_ok, answers_failed_excluded, models, places_named_distinct, named_fraction_by_question:[{question_text, named_x, answers_n, small_sample}], top_places:null, note:'Not a ranking. API answers are not the consumer apps.'} | {status:'not_asked_yet'}; GET /public/map/boroughs/index.json
- **Unlocks:** 43: 12, 13, 14; E-7; team-state-media idea 9.
- **Value:** Press: one number per local desk monthly; state: L&P 'evidence base'.
- **Effort (backend days):** 1.5 on top of K-78
- **Depends on:** K-78, K-75 gss_code, K-7/K-8, K-9, K-82 or a stated caveat.
- **Risks:** Borough differences may be noise; 17 landmarks cover few boroughs ('pilot'); 'named' never 'recommended'.
- **Evidence:** input-43 rows 12–14; Хакатон H35 (1 Dec 2026); team-state-media §2, §4 (30 Nov 2026).
- **When:** Late January; first stories spring 2027 (two clean months after 11 Dec)

#### K-94 · Неизменяемые снимки для цитирования и журнал исправлений

*Tags:* unlocks-press, honesty · *Merged from:* PRESS_STATE-7 (its right-of-reply part is merged into K-85)

- **What the backend builds:** air_snapshots (immutable copies of public aggregates with sha256, method_version, stable URL); air_corrections (new linked snapshot, never edit); reply-request tracking with a 10-working-day deadline and a guard refusing named findings without a closed request.
- **Contract shape:** GET /public/snapshots/:id.json -> {id, sha256, created_at, supersedes, corrections[], data}; GET /public/corrections.json -> [{snapshot, field, old, new, reason, published_at}]
- **Unlocks:** 43: 12, 13, 14; makes K-92 and K-93 quotable; access test reply rule.
- **Value:** Press and state trust; visible honesty.
- **Effort (backend days):** 1.5
- **Depends on:** K-78 or K-93
- **Risks:** Reply contacts are personal data (delete 12 months after closure, proposal).
- **Evidence:** Full Fact AI benchmark methods (seen 30 Nov 2026); context-asked №3, №17.
- **When:** February

#### K-95 · Открытый файл чисел для исследователей (Data Package)

*Tags:* unlocks-press, honesty · *Merged from:* MAP-13

- **What the backend builds:** Monthly open/ai-london-YYYY-MM.zip with datapackage.json and CSVs without answer text: landmarks, questions, llms, runs, answers (status, served_model, web_search, extracted, list_len, counts), mentions, places (coords only for confirmed); licence proposal CC BY 4.0 (owner+lawyer); OGL source lines; SHA-256 per resource; README with method and 'AI can be wrong'.
- **Contract shape:** GET /public/map/open/ai-london-2026-12/datapackage.json -> {name, version:'1.0.0', created, licenses:[{name:'CC-BY-4.0'}], sources:[…ONS, FSA…], resources:[{name:'answers', path:'answers.csv', format:'csv', hash:'sha256:…', schema:{fields:[…]}}]}
- **Unlocks:** H72, 43: 14, 43, H31, H37; reproducibility of every K-92 number.
- **Value:** State and press ('open data'); anyone can recount our fractions.
- **Effort (backend days):** 1
- **Depends on:** K-75, K-78, K-9, K-82; K-81 for coordinates.
- **Risks:** No text or quotes (provider terms); AI-named titles can be trading names; licence not verified as right.
- **Evidence:** Data Package standard, ONS licences, OS open-data, FSA terms (read 2 Dec 2026).
- **When:** Jan–Feb, after K-92's first issue

#### K-96 · Публичный API с цифрами (ключи, только числа)

*Tags:* unlocks-press, unlocks-map · *Merged from:* PLATFORM-11

- **What the backend builds:** Cookie-free namespace with self-service keys: landmarks with slugs and GSS codes, period summary with denominators and failures, places as name + count alphabetically, models with lifecycle, data_rev; no texts; client points excluded.
- **Contract shape:** GET /api/air/v1/public/v1/landmarks (X-Api-Key); …/landmarks/:slug/summary?from&to -> {answers, failed, analysed, named_places, per_model, small_sample, data_rev, licence, note:'Counts, not a ranking.'}; …/landmarks/:slug/places; …/models -> [{code, active, retires_on:'2026-12-11', replaced_by:'gpt-6.1-sol'}]; ETag, 60 req/min
- **Unlocks:** 43: 12–14, H72, 43: 43, B-17; the map can read the same routes.
- **Value:** Press and public sector; honesty.
- **Effort (backend days):** 1.5 on top of K-78 (0.5 if static files exist)
- **Depends on:** K-78, K-76, K-75, K-82; lawyer.
- **Risks:** Read as a ranking; licence undecided; e-mails behind keys (UK GDPR).
- **Evidence:** TZ §15 №3/6/15/16; team-backend-december §3.
- **When:** Jan–Feb, after K-78

### G. Needs the studies layer first (research, state, non-profit)

#### K-97 · Исследования с заранее зафиксированной корзиной и закрытыми результатами

*Tags:* unlocks-press, honesty · *Merged from:* PRESS_STATE-6

- **What the backend builds:** air_studies {code, hypothesis, frozen question_ids, llm_ids, repeats, schedule, starts_on, ends_on, cap_usd, results_locked_until, method_version, preregistered_at, basket_sha256}; runs tagged kind study + study_id; excluded from client charts and the map; results 423 Locked until ends_on; creation refuses windows crossing a model's retires_on.
- **Contract shape:** POST /studies {study:{code, question_ids, llm_codes, repeats, schedule, starts_on, ends_on, cap_usd}} -> 201 {id, preregistered_at, basket_sha256}; GET /studies/:id/results -> 423 {error:'locked', until} then 200 counts
- **Unlocks:** 28-night, chain and 33-borough stories (43: 21, 23); K-100, K-101, K-104.
- **Value:** Press and research trust; per-study cost control.
- **Effort (backend days):** 2
- **Depends on:** K-7, K-9, K-10, K-11, K-8; K-22 for neutral studies.
- **Risks:** Costs are estimates ($0.04/answer with search); void across 11 Dec / 14 Jan.
- **Evidence:** team-state-media §4 (30 Nov 2026); jury-feasibility C.
- **When:** Jan weeks 1–2

#### K-98 · Отметки людей: два слепых проверяющих и согласие между ними

*Tags:* honesty · *Merged from:* PRESS_STATE-4 (FACTS-5 marks may share it)

- **What the backend builds:** air_marks {subject_type recognized|response|access_answer, subject_id, task_code, marker_id, mark, detail}, air_mark_finals {final_mark, decided_by, rule agree|adjudicated}; blind queue; agreement stats (Cohen's kappa); marker role.
- **Contract shape:** GET /marks/queue?task=access-v1&limit=20; POST /marks {mark:{subject_type, subject_id, task, mark, detail}}; GET /marks/agreement?task= -> {pairs, agree, cohen_kappa, open_disputes}
- **Unlocks:** K-99, K-100, K-104, K-81 labelling; 43: 25, 43.
- **Value:** Two people with printed agreement; research partners require it.
- **Effort (backend days):** 1.5
- **Depends on:** K-57
- **Risks:** Marker identity is personal data (ids only); disability-led markers paid.
- **Evidence:** docs/access-test-2026-12/pilot-marks.csv (69 of 72 agreed; AI-marked pilot, 2 Dec 2026).
- **When:** Jan week 2

#### K-99 · Сверка с реестром FSA в масштабе, с измеренной ошибкой

*Tags:* unlocks-press, honesty · *Merged from:* PRESS_STATE-3

- **What the backend builds:** register_status on recognised places (found|not_found|ambiguous|not_food|chain_branch_unknown); stratified sampler (≥300) into K-98; stats with found share + 95% CI and matcher precision/recall.
- **Contract shape:** GET /ops/register_check/summary?from=&to= -> {named_food_places_distinct, register_status:{…}, sample:{size, marked_by_two, agreement, matcher_precision, matcher_recall}, found_share:{k, n, ci95}, note:'Not found is not closed or invented', method_version}
- **Unlocks:** 43: 6, 7, 8; E-8; register story.
- **Value:** Press with a measured error rate; honesty.
- **Effort (backend days):** 1 on top of K-81 + ~2 person-days marking
- **Depends on:** K-81, K-98
- **Risks:** Sole-trader names (fsa_id only); never 'invented'.
- **Evidence:** L-2d §3.14 (1 Dec 2026); arXiv 2608.07069 (seen 30 Nov 2026).
- **When:** Jan week 3 – Feb

#### K-100 · Тест доступности: закрытый набор вопросов и доказательства со страницы места

*Tags:* unlocks-press, honesty · *Merged from:* PRESS_STATE-5 (FACTS-2 access set)

- **What the backend builds:** Question set access-v1 (12 neutral questions, internal); study subjects (venues, no map point, not client places); venue_evidence {url, read_at, quote or PAGE_SILENT, context_text}; results route; guard + test that access answers never reach public routes or exports without role.
- **Contract shape:** POST /studies/:id/evidence {evidence:{subject_id, question_code, url, read_at, quote, context_text, page_silent}}; GET /studies/:id/results?question_code=Q01 -> {clear_answers:{k,n}, matched_page:{k, of_clear}, page_silent_venues, disputed, by_model, public:false}
- **Unlocks:** 43: 25; H38; team-state-media idea 12.
- **Value:** Non-profit and press; finds real harm (pilot: confident 'yes' where a lift is broken).
- **Effort (backend days):** 1 on top of K-22/K-23/K-24, K-98, K-97
- **Depends on:** K-22 (owner §6.5), K-98, K-97; a disabled people's organisation partner.
- **Risks:** Wrong 'yes' is a safety issue; 10 working days reply for venues; sites forbidding copying excluded.
- **Evidence:** docs/access-test-2026-12/ (1–2 Dec 2026; pilot AI-marked, unpublishable).
- **When:** Jan–Feb, after a partner agrees

#### K-101 · «Куда ИИ отправляет гостей» по районам (база для туристического сбора)

*Tags:* unlocks-press, unlocks-map · *Merged from:* PRESS_STATE-8

- **What the backend builds:** Question kind citywide (no landmark, no coordinates) inside studies; borough resolution via K-81 plus an OGL-only attraction gazetteer; by-borough aggregate by GSS with unresolved visible.
- **Contract shape:** GET /studies/:id/results/by_borough -> {answers_ok, places_named, resolved, unresolved, boroughs:[{gss, name, mentions}], boroughs_with_zero, note:'Mentions, not visits. Not a ranking.'}
- **Unlocks:** team-state-media idea 4; 43: 9; later 43: 27–28.
- **Value:** State (Visitor Levy baseline), press.
- **Effort (backend days):** 1.5
- **Depends on:** K-97, K-81, K-75
- **Risks:** Mentions ≠ footfall; ~1,440 answers ≈ $58 (estimate).
- **Evidence:** team-state-media §5 (Levy Bill, Assembly baseline request; seen 30 Nov 2026).
- **When:** Feb–Mar

#### K-102 · Доступ к данным для университета по соглашению

*Tags:* unlocks-press, security · *Merged from:* PRESS_STATE-9

- **What the backend builds:** research role; air_research_grants {org, agreement_ref, scope, includes_text, expires_at, revoked_at}; export = K-95 package + answers_text.csv for studies only (never client questions); per-download access log; revocation.
- **Contract shape:** POST /research/exports {grant_id, study_ids} -> 202 {export_id}; GET /research/exports/:id -> {status, url, expires_at, sha256}; GET /ops/research/access_log?grant_id=
- **Unlocks:** 43: 43; H31, H37.
- **Value:** Research credibility, grants needing an academic partner.
- **Effort (backend days):** 1.5
- **Depends on:** K-95, K-97, K-57
- **Risks:** Provider terms on sharing outputs not verified (lawyer); no client data.
- **Evidence:** arXiv 2608.07069, 2607.06260; ODI, Full Fact calls (seen 30 Nov 2026).
- **When:** February or later

#### K-103 · Цифры для грантовых заявок

*Tags:* unlocks-money, unlocks-press · *Merged from:* PRESS_STATE-10

- **What the backend builds:** One role-gated route from existing tables: answers ok/failed by month and model, landmarks, boroughs covered, studies, snapshots, downloads, businesses checked (count), owner-marked facts (count), corrections.
- **Contract shape:** GET /ops/impact?from=&to= -> {answers:{ok, failed}, models, landmarks, boroughs_covered, studies, public_snapshots, downloads:{open_files, press_feed}, businesses_checked, owner_marked_facts, corrections, generated_at}
- **Unlocks:** Grant applications (Mayor's AI SME support, Geovation, Awards for All).
- **Value:** Money (grants), state.
- **Effort (backend days):** 0.5
- **Depends on:** K-10; K-89 for downloads (else null).
- **Risks:** No vanity metrics: failures and corrections printed.
- **Evidence:** team-state-media §5 funding rows (seen 30 Nov 2026); specific Innovate UK call not verified.
- **When:** January

#### K-104 · «Помощь рядом»: продуктовые банки, тёплые места, консультации

*Tags:* unlocks-press, honesty · *Merged from:* PRESS_STATE-11

- **What the backend builds:** Study with neutral help-service questions near landmarks; evidence from providers' own pages; harm_level flag forcing human review; public:false until charity review.
- **Contract shape:** As K-100 results: {answers_ok, addresses_given, address_matches_provider_page:{k, of}, public:false}
- **Unlocks:** team-state-media idea 10; non-profit partnerships.
- **Value:** Non-profit, press, public-interest grants.
- **Effort (backend days):** 0.5 once K-97/K-98/K-100 exist
- **Depends on:** K-97, K-98, K-100; charity partner.
- **Risks:** Wrong address harms people in need: no public text ever; ~600 answers ≈ $24 (estimate).
- **Evidence:** team-state-media §3 idea 10 (30 Nov 2026).
- **When:** March or later

#### K-105 · Снимок для письменных показаний в парламент (до 10.01.2027)

*Tags:* unlocks-press · *Merged from:* PRESS_STATE-12

- **What the backend builds:** Optional one-off CSV of the clean window after the model switch (12 Dec 2026 – 5 Jan 2027): per answer status, served model, landmark, question, named_any, distinct_places. Or 0 backend: we compute it from GET /questions, /responses, /analytics_data.
- **Contract shape:** GET /ops/export/answers.csv?from=2026-12-12&to=2027-01-05 -> answer_id,run_date,landmark,question_id,served_model,status,named_any,distinct_places
- **Unlocks:** Commons committee written evidence (deadline 23:00 10 Jan 2027, per team notes).
- **Value:** State (parliamentary record), press hook.
- **Effort (backend days):** 0.5 or 0
- **Depends on:** K-6/K-8 or say which models only; K-7.
- **Risks:** Small sample -> argue for research access and correction routes, not statistics; committee questions not verified (page 403).
- **Evidence:** team-state-media §1, §5 (inquiry HC 689 via Parliament API, seen 30 Nov 2026).
- **When:** Dec week 3 export -> submit by 8 Jan 2027; owner go/no-go

## 4. Kill list and "not now" (kept as its own section)

From CONTRARIAN (summary and K-19), the 1 Dec plan rules and the hard rules. Each is reversible unless marked as a hard rule.

**Not in December (CONTRARIAN, owner decision §6.3 pending):** public map snapshots (K-78) if the paid report needs the slot — plan rule "cut public snapshots, not the paid report"; MCP / OAuth / outgoing webhooks / API keys (K-62…K-66); partner role (K-59); Gemini; web search every night for map questions (K-12 variant: search only for paid-report questions); coordinates of named places (K-81); quote moderation and any public AI text (K-83…K-85); Monday e-mail automation (K-52 job); automatic free 3-question teaser (K-45; stays by hand); any count of accommodation.

**Not until a precondition holds:** any paid report, partner link or token link before K-4 passes; any public answer text before K-82, K-83, K-84, K-85, K-42 and the lawyer (TZ decision 27); any unconfirmed fact verdict before 300 owner marks (K-28/K-29); any public geo pin before K-81's measured error rate; any before/after across a model change (K-30 flags it); any digest "change" under 24 answers a side.

**Hard rules (never):** hotel, B&B, apartment or Airbnb counts (owner 2 Dec; no open source covers them); booking-platform data or scraping sites that forbid it (K-69 lists them as allowed:false); storing Google names, addresses or reviews, Google data on our map; live LLM calls for anonymous visitors (open wallet); DeepSeek for client data until the transfer question is answered, Gemini grounded results stored or shown (K-48); provider error text in JSON; ranking businesses, percentages without denominators, business names next to negative statements (K-80); cookies or visitor ids on public routes (K-76); e-mail pixels, e-mailing a referred neighbour (K-55), WhatsApp marketing; retries that overwrite a row (K-13); renaming a model under an old id (K-8); asking models for English (the backend already appends the requirement).

## 5. Index: team id -> merged id

- **MONEY:** MONEY-1 -> K-36; MONEY-2 -> K-38; MONEY-3 -> K-39; MONEY-4 -> K-22, K-23; MONEY-5 -> K-9; MONEY-6 -> K-29; MONEY-7 -> K-40; MONEY-8 -> K-12, K-42; MONEY-9 -> K-45; MONEY-10 -> K-44; MONEY-11 -> K-41, K-48; MONEY-12 -> K-10; MONEY-13 -> K-49, K-51; MONEY-14 -> K-4; MONEY-15 -> K-46; MONEY-16 -> K-35
- **MAP:** MAP-1 -> K-8, K-75; MAP-2 -> K-76; MAP-3 -> K-78; MAP-4 -> K-7, K-9; MAP-5 -> K-22, K-77; MAP-6 -> K-79; MAP-7 -> K-81; MAP-8 -> K-82; MAP-9 -> K-85; MAP-10 -> K-12, K-42; MAP-11 -> K-87; MAP-12 -> K-92; MAP-13 -> K-95; MAP-14 -> K-88; MAP-15 -> K-91
- **FACTS:** FACTS-1 -> K-22; FACTS-2 -> K-23, K-100; FACTS-3 -> K-26; FACTS-4 -> K-7; FACTS-5 -> K-28, K-98; FACTS-6 -> K-29; FACTS-7 -> K-34; FACTS-8 -> K-27; FACTS-9 -> K-24; FACTS-10 -> K-33; FACTS-11 -> K-35, K-49, K-53; FACTS-12 -> K-5, K-25; FACTS-13 -> K-31; FACTS-14 -> K-30
- **RELIABILITY:** RELIABILITY-1 -> K-6; RELIABILITY-2 -> K-5, K-7; RELIABILITY-3 -> K-8; RELIABILITY-4 -> K-9, K-10; RELIABILITY-5 -> K-11; RELIABILITY-6 -> K-12; RELIABILITY-7 -> K-71; RELIABILITY-8 -> K-72; RELIABILITY-9 -> K-13; RELIABILITY-10 -> K-61; RELIABILITY-11 -> K-73; RELIABILITY-12 -> K-74; RELIABILITY-13 -> K-60; RELIABILITY-14 -> K-16; RELIABILITY-15 -> K-15
- **GROWTH:** GROWTH-1 -> K-49; GROWTH-2 -> K-52; GROWTH-3 -> K-88; GROWTH-4 -> K-89; GROWTH-5 -> K-55; GROWTH-6 -> K-40; GROWTH-7 -> K-59; GROWTH-8 -> K-54; GROWTH-9 -> K-53; GROWTH-10 -> K-90; GROWTH-11 -> K-93; GROWTH-12 -> K-91; GROWTH-13 -> K-70; GROWTH-14 -> K-50; GROWTH-15 -> K-56
- **PLATFORM:** PLATFORM-1 -> K-62; PLATFORM-2 -> K-63; PLATFORM-3 -> K-64; PLATFORM-4 -> K-65; PLATFORM-5 -> K-66; PLATFORM-6 -> K-31; PLATFORM-7 -> K-68; PLATFORM-8 -> K-33; PLATFORM-9 -> K-39; PLATFORM-10 -> K-67; PLATFORM-11 -> K-96; PLATFORM-12 -> K-59; PLATFORM-13 -> K-5, K-13; PLATFORM-14 -> K-69; PLATFORM-15 -> K-56; PLATFORM-16 -> K-1
- **SECURITY:** SECURITY-1 -> K-4; SECURITY-2 -> K-5; SECURITY-3 -> K-57; SECURITY-4 -> K-58; SECURITY-5 -> K-11, K-13; SECURITY-6 -> K-32; SECURITY-7 -> K-14; SECURITY-8 -> K-83; SECURITY-9 -> K-47; SECURITY-10 -> K-48, K-84; SECURITY-11 -> K-85; SECURITY-12 -> K-86; SECURITY-13 -> K-48; SECURITY-14 -> K-76; SECURITY-15 -> K-1
- **PRESS_STATE:** PRESS_STATE-1 -> K-1; PRESS_STATE-2 -> K-3; PRESS_STATE-3 -> K-99; PRESS_STATE-4 -> K-98; PRESS_STATE-5 -> K-100; PRESS_STATE-6 -> K-97; PRESS_STATE-7 -> K-94; PRESS_STATE-8 -> K-101; PRESS_STATE-9 -> K-102; PRESS_STATE-10 -> K-103; PRESS_STATE-11 -> K-104; PRESS_STATE-12 -> K-105; PRESS_STATE-13 -> K-2; PRESS_STATE-14 -> K-80
- **CONTRARIAN:** CONTRARIAN-1 -> K-20; CONTRARIAN-2 -> K-21; CONTRARIAN-3 -> K-1; CONTRARIAN-4 -> K-19; CONTRARIAN-5 -> K-12; CONTRARIAN-6 -> K-8; CONTRARIAN-7 -> K-17; CONTRARIAN-8 -> K-18; CONTRARIAN-9 -> K-43; CONTRARIAN-10 -> K-37; CONTRARIAN-11 -> K-22; CONTRARIAN-12 -> K-7; CONTRARIAN-13 -> K-4; CONTRARIAN-14 -> K-10, K-11

## 6. Not verified (union of team lists, deduplicated)

- Whether web search is on in nightly runs and whether response_json holds citations (H74 not yet recorded).
- Cause of gpt-5 and grok-4.7 empty answers (reasoning-token hypothesis); grok default effort.
- The October cross-company leak (recorded in the hackathon doc, not reproduced).
- Real number of London hotels, B&Bs, serviced apartments and short lets; whether any open licensable short-let register exists.
- VAT registration status (Stripe Tax); ICO fee amounts (amounts page 404); UK record-keeping periods for payment rows.
- xAI terms (403), DeepSeek international-transfer position, Gemini grounding terms; provider terms on publishing benchmark counts and research sharing (lawyer).
- Whether the Defamation Act 2013 s.5 defence covers republishing AI output (lawyer question 1).
- OGL v3.0 text itself (403 twice; named as the licence by OS, FSA and ONS pages read 2 Dec 2026); Nomis and ONSPD field conditions; right licence for our own numbers (CC BY 4.0 is a proposal).
- Whether OpenAI web search runs inside its Batch API; xAI batch mechanics; gpt-4o alias date (only snapshots named).
- Which model extracts mentions today; real prompt token sizes; whether the backend uses SDK retries; provider rate-limit tiers; whether grok/deepseek return search counts.
- Whether any assistant parses JSON-LD or llms.txt of small venues.
- Meta UK WhatsApp rates; whether WhatsApp is PECR "electronic mail" (our reading); PECR fine level after the DUA Act; RFC 8058 not re-read; Companies House API key requirement.
- Whether production holds boroughs with usable GSS codes (11 reported); whether the backend has PostGIS; which file store exists; whether surveys share the Rails core.
- Google OAuth/GBP approval time; Square API fields and AI terms; OpenTable/ResDiary/Zonal terms.
- How often stored answers contain personal names; Haiku 5.5 extraction accuracy (needs a hand-labelled sample).
- OpenAI model dates (verified 30 Nov 2026, not re-checked 2 Dec); OpenAI/xAI/DeepSeek prices (read 30 Nov or 2 Dec per team); GBP/USD ~1.30 (30 Nov). Anthropic figures come from the claude-api skill loaded 2 Dec 2026.
- Demand: no paying AI-check client appears in any file read; every cost, margin and price (£29, £49, £15, £149, £390, agency packs) is an estimate or proposal until the ledger and sales exist.
- The illustrative numbers inside contract shapes are placeholders unless a source is cited.
