# Strategy S3: the fewest backend primitives for the most frontend

4 Dec 2026. Strategist S3 (backend architect, "keep the backend small"). Built on the four discovery files in this folder plus a spot check of contract 1.7.1 (c171:68-82, 88-112, 120-150, 273-306, 1016-1040).

Keys: `c171:NNN` contract 1.7.1; `t:NNN` = `ai-connect/London-Through-AI-Eyes-TZ.md`; `mvp:NNN` = `docs/tz-air-admin-mvp.md`; K-N = `docs/hackathon-backend-2026-12-02/merged.md`; `Сп:NN` = `docs/hackathon-backend-2026-12-02/Список-для-бэкенда.md`; W-NN = `discover-contract.md`; A-/B-/C-/D-N = `discover-archaeology.md`; N1..N6 = `discover-walk.md`. Days marked "plan" are quoted from the backend plan; days marked "S3" are my estimate and must be re-sized by the backend team.

## Thesis

1. **The web (паутина) is drawn by the frontend, not the backend.** The backend only has to give each named place a coordinate. Today `air_recognizeds` is title, notes, category (c171:131-136). The web was in the plan from day one (t:250, t:413) and approved by the owner on 18 Nov; it is missing for that one reason (t:1220).
2. **Almost everything the data already holds is simply not serialized.** `error_text`, `extracted`, `response_json`, `air_prompt_id` (c171:140-148), `air_matches` (c171:70-74), `air_questions.air_point_id` (c171:130), `air_suggested_offerings.air_offering_id` (c171:162) exist in the schema and reach no JSON. The cheapest wins are serializer fields, not new systems.
3. **Twelve primitives, three kinds:** (a) stamp what already exists onto the JSON (S3-1, S3-2); (b) one nightly job that writes static aggregate files, which then feed the public map, search, magnets, the monthly index and borough pages at once (S3-4, S3-5); (c) one geo-identity record per named place (S3-3). Everything else is small tables with one POST and one GET.
4. **Honesty is a dependency, not decoration.** Until failed answers leave the denominators (S3-1), every fraction in both products and in any press line is disputable. So S3-1 is first, and it has a hard date: gpt-5 goes on 11 Dec 2026.

## The ideas

### S3-1. Truth stamp on every answer (status, served model, run, web search)
- **Backend builds.** Add to every response row (`/responses`), every `/analytics_data` point and every nested `fact_checkings[].response`: `status` (ok / incomplete / failed / refused / pending), `error_code`, `finish_reason`, `extracted`, `requested_model`, `served_model`, `web_search`, `run_date` (London day), `run_kind` (plan / test / stability). `/llms` gains `label`, `retires_on`, `replaced_by_air_llm_id` and lists every model that has answers. `/analytics_data/:id` returns `{extracted:false}` instead of a bare empty list. Also fix the Claude `max_tokens` call (K-6).
- **Frontend builds.** Failed answers out of every "k of n" in AI check and on the map; a health line per assistant; a vertical "model changed" line on the chart; check-day dots; tests left out of public numbers; honest "Exact request".
- **Example.** "Claude: no answers on 6 nights since 28 Nov (provider error); those nights are not counted. Named in 5 of 7 ChatGPT answers."
- **Sales.** The before/after promise survives 11 Dec; the owner stops reading a provider failure as "AI does not name me".
- **Press.** Every published fraction has a defensible denominator and a named model.
- **Site.** Removes the largest known error source in both products.
- **Planned since.** Yes: first TZ 12 Oct, statuses `mentioned / not_mentioned / no_answer` and the grey line "2 answers could not be collected" (mvp:149, 233, 290); backend question 5 since 1.1.0; TZ request №9, №3.
- **Days.** K-7 1.5 (plan, Сп:15) + K-8 0.5-1 (plan) + K-9 1.5 (plan) + K-12 0.5 (plan) = about 4-4.5.
- **Depends on.** Nothing. Deadline 11 Dec for `served_model`.
- **Honesty / legal.** Never count a failed, refused or unextracted answer as "not named". Whether `/analytics_data` returns points for failed calls today is not verified.
- **Evidence.** c171:145-148 (columns exist), c171:1016-1040 (points carry only id, created_at, mentions_count, min_position), c171:512-526 (`/llms`), W-01, W-02, W-04, W-06.

### S3-2. Mention enrichment: "this is you", negative, list length, offsets
- **Backend builds.** On each mention in `/analytics_data/:id`: `is_place` (from `air_matches`), `negative_mention`, `claim_categories[]`, `quote_status`, `start`/`end` character offsets; per answer `list_len`; per chart point `follow_ups_count`. A documented meaning of `position: null`.
- **Frontend builds.** Exact "Your business" highlight; correct "Who else gets named"; "2nd of 5"; exact Replay marks; negatives out of "named"; owner alert; follow-up marks on the chart (owner's request of 12 Nov); later, public quotes.
- **Example.** "AI warns guests about noise at your hotel in 2 of 9 answers" and, in the same popup, your row marked exactly even when AI wrote "The Ned London".
- **Sales.** AI check's core promise ("where am I in the answer") stops being a title guess.
- **Press.** `quote_status` + `negative_mention` are the gate for showing any answer text signed out (TZ stop factor №12).
- **Site.** One serializer feeds popup, rivals, Replay, quotes, report.
- **Planned since.** Yes: backend question 2 since 1.1.0 (`ai-connect/README.md:141`); №12 (t:1240); owner 12 Nov on follow-ups (`docs/owner-messages.md:1550`).
- **Days.** `is_place` + `follow_ups_count` + `list_len`: 0.5-1 (S3). Negative flag, claim categories, offsets (K-82) and moderation log (K-85): 2-3 (S3; plan gives none).
- **Depends on.** S3-1 for status. Negative flag needs an extraction step plus a human check before anything public.
- **Honesty / legal.** Negative is a flag confirmed by a person, never a sentiment score. Access and hygiene claims stay hidden until reviewed. Complaint leads to hide first (K-85).
- **Evidence.** c171:70-74, c171:76-82, `ai-connect/texts.js:1289-1302`, `london/README.md:818`, W-03, W-07, W-26, W-27.

### S3-3. One geo-identity record per named place (this is the web)
- **Backend builds.** On `air_recognizeds`: `canonical_id` (merge of spellings), `lat`, `lng`, `postcode`, `street_name`, `geo_precision`, `geo_source` (fsa / os_open_names / manual), `match_status`, `fsa_id`, `google_place_id` (id only), `chain_status`, `chain_uk_locations`, `gss_code`, `town_centre_id`. On mentions at a landmark: `distance_m`, `branch_inferred`. A small confirm queue; start by hand with the top places of the 17 landmarks (`geo_source: manual`, as in the TZ admin, t:707-715) so the web does not wait for the full matcher.
- **Frontend builds.** The web (`Lines to places`, thickness by "named in N of M"), place dots, `Where AI points` hexes, Distance column, "how near is near", Replay orbits, Magnet threads, street cards, chain vs independent, exact `Map ↗` in AI check, rival distance for owners, Reality Check against the FSA register.
- **Example.** Click Trafalgar Square: lines fan out to 20 places; "half of the places with an exact address are within 620 m; 4 are over 1.5 km away".
- **Sales.** "Rivals within 1 km of you"; exact map links; the path to "report by Google Maps link".
- **Press.** The printable picture; "AI's 'nearby' is 1.1 km"; independents vs chains; places AI names that are not in the register (with a measured error).
- **Site.** One record unlocks at least ten map features that are lists today.
- **Planned since.** Yes, day one: t:250, t:413, t:1076, t:1442; owner 18 Nov "места, сети и независимые, линии и кольца, гексагоны"; stop factor №1 (t:1229); cut in `london/docs/L-2e-spec.md:391`.
- **Days.** K-81 about 3 backend days + about 2 days of our labelling (merged.md:1175); K-74 merge about 1 (S3). Manual fast track for 17 landmarks: 1 (S3).
- **Depends on.** Nothing technical. In the backend plan it sits under "not now" for December (Сп:90); the ask is to pull the manual fast track forward.
- **Honesty / legal.** Open data only (FSA register OGL, OS Open Names). Google: store the place id only, never names, addresses, reviews. Never show hygiene ratings as ours. Publish only confirmed matches; dashed line for approximate or "nearest branch". "Not found in the register" is never "does not exist".
- **Evidence.** c171:131-136, c171:103-111 (points do have lat/lng), `london/src/state/layers.ts:137`, `london/src/copy/en.ts:1079`, screenshot `london-releases/L-2e-screens/02-drawer-places.png`, W-13, W-14, W-08, A-1..A-9.

### S3-4. One nightly job that writes aggregate files
- **Backend builds.** One job after the nightly run, writing static JSON keyed by `data_rev`: (1) `map/points` with per landmark `answers_ok`, `places_named`, `top[]`, `last_check`, `small_sample`, `within_noise`, `top5_share`; (2) `map/answer_places` = place index (place, landmarks that named it, k of n each); (3) city counts for words and "hidden gem"; (4) the same rolled up by borough (`gss_code`) and town centre; (5) `map/meta` (models, method version, `data_rev`, `findings[]`, `start_here`); (6) `ops/summary` for us. Plus `GET /map/places/search?q=` over file (2).
- **Frontend builds.** Numbers on plaques and four landmark states; city line "Asked at N landmarks"; Magnets on load; "more often than across London"; **search for your business**; AI rows in Compare two boroughs; 33 borough pages; monthly "AI's London" page; ops panel.
- **Example.** An owner types "Wolk Coffee": "Named near 2 of 17 landmarks we asked at: Richmond station 9 of 28 answers. Is this your business? Get a free AI check."
- **Sales.** Search is the direct funnel from map to AI check (TZ scenario 2), and it is in no backend list.
- **Press.** Monthly index, 33 local stories, town-centre numbers in the geography councils already use.
- **Site.** Removes up to 1,200 browser requests for Magnets; the map becomes instant.
- **Planned since.** Yes: №3 (t:1231), scenario 2 (t:128-133), search group `PLACES AI NAMED` (t:1429), MVP goal of 10+ check requests from the map (t:36). Search line removed in L-1 (`london/docs/L-1-spec.md:82`).
- **Days.** K-78 + K-79 inside the 3.75-day public block (plan, Сп:122); K-87 words/gems and borough roll-up 1-1.5 (S3); search 0.5 (S3).
- **Depends on.** S3-1 (ok-only denominators, `run_kind`). Works without S3-3; gains distance and hexes when S3-3 lands.
- **Honesty / legal.** Always n beside a fraction; refuse a share under the threshold (K-80); alphabetical, never a ranking; no client points in public files.
- **Evidence.** `london/src/features/magnets/magnetRead.ts:1-6`, `london/docs/L-2e-spec.md:267-281, 392`, `london/README.md:821-831`, W-11, W-12, B-1, B-3, B-4, walk B-7/N6.

### S3-5. Public read of those files, no cookies
- **Backend builds.** `GET /api/air/v1/public/map/*` serving the S3-4 files with no JWT and no `Set-Cookie`; stable `slug` on points and districts, `gss_code` on districts, `code` on point categories; fix `/points` scope so a client's point and `company_id` never leave its company (K-4); `return_to` on sign-in. Later: short links `/f/:slug`, og:image, immutable snapshots.
- **Frontend builds.** The signed-out map with numbers and names; stable press links; pictograms by landmark type; Copy link and Cite; "Sign in to read the answers" that returns to the same landmark.
- **Example.** A journalist opens the link on a phone and sees "AI named 20 places in 142 answers at Trafalgar Square" instead of "You are not signed in".
- **Sales.** Top of the funnel: without it no stranger ever sees the map.
- **Press.** Precondition for any publication.
- **Site.** The map becomes a public product.
- **Planned since.** Yes: "the site is public, read without JWT, decision 22" (t:23), №6 (t:1234).
- **Days.** 3.75 for K-75 + K-76 + K-78 + K-80 (plan, Сп:122); K-4 1 (plan); K-91 short links 1.5 (plan); K-94 snapshots not estimated.
- **Depends on.** S3-1, S3-4. Answer text and quotes only after S3-2 status and S3-8 sources.
- **Honesty / legal.** Numbers and place names only at first. Cookie-free proven by a test (PECR). The `/points` sample leaks a client place with `company_id` (c171:555-590): fix before opening.
- **Evidence.** c171:12-19, `london/src/copy/en.ts:692-693`, screenshot `london-releases/L-2e-screens/24-signed-out-night.png`, W-31, W-17, W-16, W-19.

### S3-6. Place overview for a period (one route for matrix, rivals, persistence)
- **Backend builds.** `GET /places/:id/overview?from&to` returning (a) cells per question x model: `answers_ok`, `failed`, `named`, `nights_named`, `best_position`, `first_seen`, `last_seen`; (b) `named_with[]`: other places in the same answers with "in k of n", alphabetical; (c) `?format=csv`. Add `from`, `to`, `air_llm_id`, `limit`, `after` to `/responses`.
- **Frontend builds.** Instant "Compare all questions"; "Named instead of you" across all questions; "named on 9 of 28 nights" calendar strip; the month verdict line; the printable monthly report; the body of a Monday email.
- **Example.** "November: named on 9 of 28 nights by ChatGPT for 'specialty coffee near Richmond station'; in the same answers AI named Kiss the Hippo (14 of 28)."
- **Sales.** The report is the thing we sell; persistence is the honest answer to competitors' 0-100 score.
- **Press.** None directly.
- **Site.** Replaces one request per cell and one per answer with one call.
- **Planned since.** Yes: "Who else gets named" and "Named in 9 answers, was 6 last week" in the first TZ (mvp:413-414); owner 13 Oct "график видимости и позиции и конкурентов" (`docs/owner-messages.md:621-626`).
- **Days.** K-41 1.5 (merged.md:601) + K-20 0.5 (plan) + filters K-77 0.5-1 (plan).
- **Depends on.** S3-1, S3-2 (`is_place`).
- **Honesty / legal.** No score, no share of voice, no percentage on small n, no ordering by count.
- **Evidence.** c171:273-278 (three mandatory params), `ai-connect/app.js:4693-4696, 5404-5417`, W-09, W-10, D-5, market M3/M4 (repeat runs overlap 20-33%, BrightLocal study page dated 16 Sep 2026, read 4 Dec 2026 by the market scout; not re-read by me).

### S3-7. Facts that measure knowledge: neutral question, rounds, status
- **Backend builds.** `air_facts.kind: echo | neutral`, `question_text`, `expected_value` (never sent to the model); `POST /facts/:id/recheck` creating a numbered `round` with `fact_version`; `answer_status` on checkings (from S3-1); `comment: null` clears a note; list filters `?air_place_id`, `?air_fact_id`.
- **Frontend builds.** Two columns "What AI repeats" / "What AI says when asked without telling it"; "Ask again" with a cap; before/after per round with the model named; "Claude could not answer, we will retry" instead of an endless wait.
- **Example.** "Asked without telling it, ChatGPT says you close at 22:00. Your fact: 23:00. Round 2 after your fix: 23:00."
- **Sales.** The paid "AI says something wrong about me, show me and fix it" product (jury price £29-49, `docs/hackathon-2026-12-01/jury-business.md`).
- **Press.** Aggregate only, later: "share of facts AI gets wrong when not prompted" with n.
- **Site.** Turns Facts from an echo test into the strongest feature, as the owner asked on 30 Nov.
- **Planned since.** Facts strategy 55-49 (`docs/design-facts-55-49/strategy.md:40-41`); backend questions 126-129, 136-138.
- **Days.** K-22 1.5 (plan, Сп:71, start if the owner says yes before 11 Dec); K-26 + K-25 about 1.5 (S3).
- **Depends on.** S3-1. Cost cap (K-11) before rechecks are open to owners.
- **Honesty / legal.** Until neutral exists we keep saying this is a repeat, not knowledge. The owner, not the model, gives the verdict. Neutral fact questions never enter the map.
- **Evidence.** c171:369-371, c171:438, `ai-connect/texts.js:2771-2784`, W-20, W-21, D-14.

### S3-8. Sources per answer, with a class
- **Backend builds.** First a one-hour check: do 20 rows of `response_json` hold citation URLs at all (K-12). Then `citations[] {url, host, title, rank, source_class}` on each response, `source_class` in own_site / google / ota / review_site / press / social / directory / other from a versioned host list; `from_memory: true` when search was off. A city roll-up `domains_cited` in the S3-4 job.
- **Frontend builds.** "AI cited these pages" in the answer popup; "pages AI cited in answers that did not name you"; Sources tab on the map; "which sites AI reads about this area".
- **Example.** "In 7 of 9 answers about you AI cited a booking site, never your own website."
- **Sales.** The hotel head pays for "which page did AI read"; it leads straight to site-check.
- **Press.** "Who writes AI's London".
- **Site.** Also a compliance item: provider terms tie showing web-search answers to showing their sources (hackathon 21 Nov jury note, `london/docs/ideas-hackathon-2026-11-21.md:21`; not re-verified by me today).
- **Planned since.** Yes: Sources tab and `air_citations` (t:1451, t:187), №14 (t:1242); owner 1 Dec "нужны источники в ответах".
- **Days.** K-12 0.5 (plan) + K-42 1-1.5 (merged.md:615) + class list 0.5 (S3).
- **Depends on.** S3-1 (`web_search`). If `response_json` has no citations, the provider call itself must change; then re-size.
- **Honesty / legal.** Only real citations; links typed in the text stay labelled as such. Gemini text excluded until the legal check; make that a per-model flag in `/llms` (K-48) instead of our name match.
- **Evidence.** c171:146, `london/src/features/landmark/wordsTab/AnswerLinks.tsx:1-3`, `london/src/copy/en.ts:944`, W-28, W-30, C-3, D-13.

### S3-9. One public inbox: requests and events
- **Backend builds.** `POST /public/requests {kind: free_check | ask_here | add_place | correct | complaint | vote_station, anchor, place, postcode, email?, src}` with retention and deletion on request; `GET /map/nearest?postcode=`; `POST /public/events` (cookie-free counters: open, landmark_click, search, lead_click). Signed-in twin: `POST /responses/:id/reports {reason_code, note}`.
- **Frontend builds.** "Is this your business? Get a free AI check"; "Ask us to check here"; "Put my station on the map"; "Correct or remove"; "Report this answer" instead of an email address; our own count of visitors and leads.
- **Example.** Under a place row: "Is this your business? Get a free AI check" and we see `src=map&anchor=richmond` in the inbox.
- **Sales.** The only path from press traffic to a lead; the TZ's MVP success number.
- **Press.** Right of reply and complaint handling make publication safe.
- **Site.** We finally know how many people open the map.
- **Planned since.** Yes: t:768-783, `air_requests` (t:191), №16/№18 (t:1244), metrics by events (t:29).
- **Days.** K-88 + K-89 about 2 (S3; plan gives none); reports 0.5 (S3).
- **Depends on.** S3-5 for the public side. Consent register (K-49) before any marketing email.
- **Honesty / legal.** UK GDPR: minimum fields, purpose text, retention period; a sole trader's contact is personal data. PECR: one reply to the request is fine, marketing needs consent or soft opt-in for our own customers. No cookies, no fingerprinting.
- **Evidence.** `london/docs/L-1-spec.md:77, 404`, `ai-connect/texts.js:609`, W-35, C-4, C-6, walk N3.

### S3-10. Owner actions log (one small table)
- **Backend builds.** `air_place_events {air_place_id, happened_on, kind: website | menu | listing | reviews | fact | suggestion_accepted | suggestion_dismissed | other, ref_id, note}` with `GET` and `POST`; `PATCH /suggested_offerings/:id` setting `air_offering_id` or `dismissed_at`; `POST /places/:id/site_reads` (capped) with `web_read_status`, `fetched_at`, `http_status`, `evidence_quote` on website findings.
- **Frontend builds.** Markers on the analytics chart; a before/after strip on the same served model; "Add / Not us" on suggestions; "Read again (1 left this month)" and "Your site refused our reader (403)".
- **Example.** "You: added 'flat white' to the menu page, 3 Dec. Named in 2 of 9 answers before, 5 of 8 after, same model. This does not prove the cause."
- **Sales.** "Did my fix work" is the reason to pay for month two; a blocked site sells site-check.
- **Press.** None.
- **Site.** The frontend may store nothing but the JWT (c171:7), so without this table the product has no memory of what the owner did.
- **Planned since.** Yes: "Named in 9 answers, was 6 last week" (mvp:414); hackathon 14 Nov "Сделал" button, I41 (`docs/hackathon-ideas-2026-11-14.md:35`). Not in K-1..K-105.
- **Days.** Table + routes 1; suggestion PATCH 0.25; site re-read with fetch log 1-1.5 (K-32 is 1 in the plan). All S3 except K-32.
- **Depends on.** S3-1 (`served_model` so before/after does not cross a model change).
- **Honesty / legal.** Always "your note, not a cause"; show n on both sides; no before/after across a model change without saying so. Site reader obeys robots.txt and is safe against internal addresses (K-32).
- **Evidence.** c171:7, c171:158-164, c171:181-193, `mock/server.js:120`, `ai-connect/texts.js:767`, W-22, D-6, walk N1, N2, N4.

### S3-11. Question as data: point, language, category, persona, variant group
- **Backend builds.** `air_places.postcode` (+ derived `gss_code`). On `air_questions`: accept `air_point_id` in POST/PATCH (column exists), plus `language`, `category`, `persona` (none / visitor / resident), `variant_group_id`, `template_text` with `{area}`, `{nearest_station}`. Append the English instruction only when `language = en`; store `answer_language`. Expose what location was actually sent to the model (`user_location`).
- **Frontend builds.** Postcode field on sign-up and "Asked as: near Richmond station"; anchor mini-grid (one question from 3-5 nearby open points, weekly); category chips on the map (coffee / hotels / dinner); "Tourist vs Londoner"; later the language switch and "only in French".
- **Example.** "From Richmond station AI names you in 6 of 12 answers; from the riverside in 0 of 12."
- **Sales.** The honest version of the geo-grids local SEO tools sell; the owner's own Richmond case.
- **Press.** Tourist vs local overlap; the language gap, which the TZ called the main research theme.
- **Site.** Like-with-like counts instead of "all k questions".
- **Planned since.** Yes: location, segment, reason on questions existed in contract 1.0.0 and were removed in 1.1.0 (`ai-connect/zeroeight-api-air-v1-contract-1.0.0-202610121500 (1).txt:56, 93-96`); languages EN/FR/DE from day one (t:87, t:537); №2, №11, B-12.
- **Days.** Postcode 0.25 (plan, K-39 13a); `air_point_id` + language + category in the question API 0.5-1 (plan, K-77); templates 1 (K-23); persona + variant group + grid read 1 (S3); language rule 0.25 (S3).
- **Depends on.** Cost cap K-11 before owners can add geo variants. S3-1 for denominators.
- **Honesty / legal.** The anchor is written in the question text, no faked GPS. Weekly, not nightly (cost). The language rule is the owner's decision; until it changes, no language feature is built. Persona wording published in the method.
- **Evidence.** c171:122-130, c171:295-298, c171:88-97, `docs/backend-questions-1.5.0.md:165` (q135), `london/src/copy/en.ts:558`, W-18, W-19, W-29, C-7, D-4, market N1/N5.

### S3-12. Frozen basket before the model switch (a job and a date, no new schema)
- **Backend builds.** Before 11 Dec 2026: freeze the map question set (id + version, verbatim text), run it identically for at least 7 nights before and 7 after the gpt-5 shutdown, with S3-1 stamps. Then one static file per landmark: places before, after, both, `n_ok_before`, `n_ok_after`. Repeat for 14 Jan 2027 (gpt-4o snapshots).
- **Frontend builds.** A before/after toggle on the landmark drawer and a press card; the "model changed" line in AI check uses the same data.
- **Example.** "At King's Cross, 11 of 19 places ChatGPT named before 11 Dec were still named after (n = 14 and 14 answers)."
- **Sales.** Tells every client why their chart moved on 11 Dec.
- **Press.** A one-off story with a date; no precedent found by the market scout.
- **Site.** Protects history from silent model mixing.
- **Planned since.** Partly: monthly stability runs and "Normal variation" (t:74-76); the swap story is new (market N7).
- **Days.** 0.5 on top of S3-1 (S3; K-97 not estimated in the plan).
- **Depends on.** S3-1 (`served_model`, `status`, `run_kind`). If most gpt-5 answers before the switch were empty (Сп:9), the story moves to 14 Jan.
- **Honesty / legal.** Show the failed counts; say what the normal night-to-night change is next to the swap change, or it is not a finding.
- **Evidence.** Established facts (11 Dec, 14 Jan); `london/README.md:819` (no `run_kind` today); W-04, W-06.

### S3-13. Who am I, and a link for someone who is not me
- **Backend builds.** `role` and company id in the JWT + `GET /me {user, company, role, places[]}`; a revocable report token `POST /places/:id/report_links` where unknown, revoked and expired all return 404; one error shape `{error:{code,message,request_id}}`, 404 for a foreign id, 401 only for a bad token.
- **Frontend builds.** Service panel visible only to us (owner's request of 24 and 30 Nov); account page; "Send this report to your manager" link over S3-6; later an agency view over several places.
- **Example.** The GM opens a link without an account and reads "November: named in 31 of 84 answers" with the method line.
- **Sales.** The report travels inside the client's company; agencies become possible (one deal, 15 businesses).
- **Press.** None.
- **Site.** No surprise sign-outs.
- **Planned since.** Service panel "только для нас": owner 24 and 30 Nov (`london/docs/L-2c-spec.md:116-117, 437`); agencies in hackathon 14 Nov (`docs/hackathon-ideas-2026-11-14.md:44-46`).
- **Days.** K-57 0.75 (plan) + K-40 2 (plan) + K-5 about 1 (S3).
- **Depends on.** S3-6 for the report content.
- **Honesty / legal.** A report link shows only that place's data and no other company's; revocable; no personal data in the URL.
- **Evidence.** c171:11 (`scp: "user"` only), `london/src/config.ts:20`, `ai-connect/api.js:12, 60`, W-32, W-34, W-36.

### S3-14. One job queue for "ask now"
- **Backend builds.** Make the four inline AI calls (`continue_chat`, `why_because`, `existing_offering`, `weighted_offering`) return `{id, status}` with `Idempotency-Key`; give summaries a `status` and real `from`/`to`/`answers_count`; use the same queue for a first round at sign-up (each new question asked once, under a cost cap) and for `why_because` by `air_response_id + air_recognized_id` with a cache.
- **Frontend builds.** "Your first answers are being collected, expected by 07:00" with a status per question; no lost or double-paid replies; "Why did AI name The Savoy here and not you?"; on the map `Why AI named it` read from the cache.
- **Example.** A new cafe owner sees real answers ten minutes after sign-up instead of "Asked tonight".
- **Sales.** First visit and live demo at a meeting; today a new client waits until morning.
- **Press.** `Why AI named it` was the map's main button in the TZ.
- **Site.** Removes four polling loops.
- **Planned since.** Yes: "first results in at most 10 minutes", `POST /places/:id/runs`, progress screen (mvp:9, 130-142); `Why AI named it` and `air_explanations` (t:43, t:188, №10).
- **Days.** K-61 + K-13 about 1.5 (S3); first round 1 (S3); why by place + cache 1 (S3). Needs K-10/K-11 spend ledger and cap first (plan, December).
- **Depends on.** Cost cap (K-11), S3-1.
- **Honesty / legal.** "Why" is always labelled AI's explanation, not a measurement (`ai-connect/texts.js:471`). The first round counts as a run of kind `first`, shown as such.
- **Evidence.** c171:300-319, `ai-connect/texts.js:368-372, 575`, `ai-connect/app.js:6405-6413, 7043`, W-23, W-24, W-25, D-1, walk N5.

## Order to ask the backend

1. **Before 11 Dec (this week):** S3-1 (status, served model, run kind; fix Claude), freeze the basket for S3-12, and the two free serializer fields from S3-2 (`is_place`, `follow_ups_count`). Also the `/points` scope fix from S3-5 (K-4), because it is a leak.
2. **December, money first:** S3-6 (place overview), S3-7 (neutral facts and rounds; needs the owner's yes before 11 Dec), S3-10 (owner actions log). Together they make "was -> now" and the monthly report.
3. **Pull forward from January:** the manual fast track of S3-3 for the top places of the 17 landmarks, so the web exists on the signed-in map in December; the full open-data matcher stays in January.
4. **January, the public map:** S3-4 (nightly files, including place search), then S3-5 (public read), then S3-9 (requests and events) in the same release, so the first public visitor already has a button to press.
5. **After that:** S3-8 (sources; the one-hour `response_json` check can be done now), S3-2 second half (negative, quote status) to open quotes, S3-11 (question as data), S3-13, S3-14.

Rough total, with all caveats above: about 30-35 backend days, of which about 6 unlock the first two steps.

## Do not build

- A single 0-100 score, share of voice, or numeric sentiment (one run is luck; our rule is fractions with n).
- Query volumes ("how many people ask this"): no public source exists; keep saying so on the map.
- Any ranking or league table of businesses, public or in the cabinet; `named_with` stays alphabetical.
- "Recommended" on the public map (the word is "named").
- Storing Google names, addresses or reviews; showing FSA hygiene ratings as ours.
- Hexes, lines or dots computed by guessing an address on the frontend.
- Language features while the fixed English instruction stays for all questions.
- Public quotes, Replay or gems before quote status and negative flag exist.
- Nightly anchor grids (cost near the whole price); weekly only.
- Autonomous fixes to a client's site or listings; accessibility findings without human review.
- WhatsApp, API/MCP/webhooks for clients, Gemini in client reports before the legal answer, a second city.
