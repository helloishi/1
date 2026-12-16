# Context A. What we have already asked the backend (inventory, 2 Dec 2026)

One list of every request to the backend that is still open, from all working papers, so that the hackathon ideas build on it instead of asking twice.

**Sources read (all under `/Users/hereiam/dev/AICONNECT/`):** `ai-connect/zeroeight-api-air-v1-contract-1.7.1-202611301500.txt` (c171:NNN = line in it), `docs/backend-questions-1.5.0.md` (questions 85–138 and the backend answers of 11 Nov and 30 Nov 2026), `ai-connect/London-Through-AI-Eyes-TZ.md` §15 (map requests №1–№18, t:1225–1246; №12 extended at t:2056), `london/docs/L-1-spec.md` §10 (B-1…B-15), `london/docs/L-2-spec.md` §10 (B-7, B-16, B-17, D-1), `london/docs/L-2c-spec.md` §12 (B-16, B-18…B-20, D-2), `london/docs/L-2e-spec.md` §10 and §12, `london/README.md` "Known gaps", `london/docs/ideas-no-backend-2026-12-02.md` (2 Dec notes), `docs/design-facts-55-49/strategy.md`, `docs/hackathon-2026-12-01/Хакатон-2026-12-01.md` §3, §4, §6, `team-backend-december.md` §2–§4, §7, `jury-feasibility.md`, `jury-business.md`, `docs/hackathon-backend-2026-12-02/input-43-ideas-after-backend.md` ("43:" = idea number there; "H" = hackathon idea H1–H78).

**Status words.** *open* = asked, no answer recorded. *open in part* = answered, but the quoted remainder is still unanswered. *answered* = closed by a backend answer (date given). *closed* = closed by a contract change or an owner fact. *withdrawn* = we withdrew it. *proposed* = written by us, no record that it was sent, no answer. Anything not seen in a file is marked "not verified".

**Count.** AI check questions 85–138: 36 open or open in part, 17 answered, 1 withdrawn. Map requests №1–№18: 18 open (all). Map spec questions B-1…B-20: 20 open; server questions D-1, D-2: open / not verified. L-2e cuts waiting on the backend: 8, two of them new and unnumbered. Contract 1.8.0 proposal: 8 items, proposed. December plan: 13 items, proposed, 7 owner decisions pending.

---

## 1. AI check contract questions (docs/backend-questions-1.5.0.md), open ones

| № | One line | From | Status (newest answer) | Unlocks |
|---|---|---|---|---|
| 87 (rest) | HTTP statuses of the POST calls: empty message (422?), foreign or missing id (404?), limit (429?), LLM failure (5xx or 200 with null text?) | backend-questions §Срочно | open in part. 11 Nov 2026: bodies are flat; "happy path first, any non-2xx shows the generic error text" (owner's wording of 11 Nov). Individual statuses never stated | Honest error states in chat, why, summaries; needed before a paid flow has errors (H68, 43: 31) |
| 88 | Are `/responses`, `continue_chat`, `why_because`, `/summaries`, `/web_offerings`, `/tags` scoped to the user's company; foreign id → 404 without an LLM call? | §Доступ и безопасность | open. Only "a foreign id gets an authorisation error (not 2xx)" from answer 87 (11 Nov). Jury 1 Dec: an October leak is spoken of in H39, "we did not verify it"; J5 asks for an automatic foreign-id test (0.5 d) | Prerequisite for the first payment (Хакатон §3 item 3), partner links (43: 34), the public map (B-7) |
| 89 | New POST controllers skip CSRF and check only the Bearer token? | §Доступ и безопасность | open: no written answer. The calls work on production since 55-39, so in practice yes; not verified in writing | Housekeeping only |
| 91 (rest) | `/responses`: order, pagination, filter by chain root or assistant | §Чат и «почему так» | open in part. Contract 1.5.1 (13 Nov) added `air_llm_id`, `air_question_id`, `category`. Order and paging: see 102 | See 102 |
| 93 | Time and timeouts of `continue_chat` / `why_because`; is the answer kept on a 504; duplicate protection; limits on length and count | §Чат | open in part. 11 Nov: kept if the backend received it; if the LLM call broke, send again; limits "to be found by experience". Listed as unanswered 14 Nov; nothing since | A hung "why" keeps the chat busy until reload; the async pattern for a report job (H68) |
| 96 | Is `response_text` GFM Markdown (tables, nested lists, no HTML)? Links or images ever? | §Сводки | open | Safe rendering in AI check and in any PDF report (43: 31) |
| 99 (rest) | Was there a 1.4.0; header still says `/api/ai-connect/v1/` (c171:15) | §Теги и мелочи | open in part. Tags answered 11 Nov (owner-defined, shown as a cloud filter). Typo still in 1.7.1 | Nothing blocked |
| 101 | `follow_ups_count` (or a flag) per point of `GET /analytics_data` | §после приёмки 55-39 (14 Nov) | open | Owner's request (message 134): mark answers that have follow-ups on the chart |
| 102 | Volume of `GET /responses?air_question_id=`: all texts, all time, no paging; same for `GET /summaries` | same | open. The 1.8.0 proposal adds `from=&to=` (team-backend-december §3) | Map load and cost (B-8, №4); 2 Dec "Slow" note: 240 requests per 30-day read (ideas-no-backend §4); 43: 21 |
| 103 | Second `POST /summaries` while the first is running: a second paid summary? | same | open | Cost control (H67) |
| 104 | Meaning of summary `from` / `to` (null at c171:881, c171:893) | same | open | Period wording for the owner and in reports |
| 105 | `continue_chat` on a `why_because` answer? | same | open | Follow-up field in the "why" window |
| 106 | `web_offerings`: meaning of `already_included_*`; tell "not read yet / nothing found / site failed" apart; delay after saving a site; old rows when the site changes; link a finding to the offering made from it | same; continues 98 | open. 98 answered 11 Nov: started by hand, poll every 3–5 min, experimental, "empty answer if no access". Owner 14 Nov: the backend does read sites. The 1.7.1 samples still say "no internet access" (c171:926) | "From your website" states; 43: 17, 18 (H74, H22) |
| 107 | Remove `website_url` (empty is refused); Cyrillic domain stored as is or punycode? | same | open | Small |
| 108 | HTTP status of "you is not question owner" (must not be 401 or 403: 401 signs the user out) | same; follows 90 | open. 90 (11 Nov): "not 2xx and not 403", status not named | Same rule asked for facts (138) |
| 109 | Can a geo question be created or edited over the API? `POST /questions` takes `text`, `air_offering_id`, `active` only (c171:295–298); does PATCH keep the point? | §Контракт 1.6.0 (17 Nov) | open (= map №11) | Owner asks a question "from a landmark"; H63; 43: 35 |
| 110 | Whose points does `GET /points` return: own company plus `famous`, or all? Parameters? | §1.6.0 | open (= B-7). Jury A.4: the sample returns a client's own point with `company_id` (c171:574) | "Not asked yet" correctness; any public file must filter to landmarks |
| 111 | What are `GET /districts` and `GET /point_categories` for? | §1.6.0 | open | Nothing; the map uses `/districts` for Neighbourhood (B-16) |
| 112 | Plain question: `air_point_id` / `point` null or absent? Geo question has no `created_at` / `updated_at` (c171:703–735) | §1.6.0 | open | Shape stability |
| 113 | `analytics_data/:id` sample: `air_point_id: 1` but `point.id: 2` (c171:1112–1115) | §1.6.0 | open (= B-6) | Answer links without an anchor |
| 114 | `existing_offering`: which assistant answers; what if the offer has no collected answers yet | §1.6.0 | open | Offer button wording |
| 115 | `weighted_offering`: is `air_llm_id` always the asked model; can an inactive model be asked | §1.6.0 | open | Same |
| 116 | Duration and error shape of the two offer buttons; is the answer kept if the connection dropped | §1.6.0 | open | Same; relates to 93 |
| 117 | `continue_chat` on an offer-button answer? (sample hints yes: row 97, c171:654–664, carries `air_offering_id: 57`) | §1.6.0 | open | Follow-up field in offer windows |
| 118 | Meaning of `air_offering_id` on `question` / `continue_chat` rows (c171:617, c171:661) | §1.6.0 | open | None |
| 119 | `GET /responses` with no parameter or with both | §1.6.0 | open in part. 1.7.1: "one of `air_question_id` or `air_offering_id` is mandatory" (c171:606–608); "both" unspecified | None |
| 120 | Does `GET /responses` still return summaries? Category list lacks `summary` (c171:666–672) while the summaries sample carries `category: "summary"` (c171:891) | §1.6.0 | open | Counting rule for the map (B-2) |
| 121 | Order of `GET /responses?air_offering_id=` | §1.6.0 | open | Small |
| 122 | Sample trivia: `Wolk caffee` vs `Wolk coffee` (c171:587 vs c171:577), coordinates 42.78 / 24.55 not London (c171:569–570), Russian point title (c171:730) | §1.6.0 | open in part: the "ДрВерсия" header is fixed in 1.7.1 (c171:1) | None |
| 128 (rest) | Where is the manual re-ask started (superadmin or an API address); does `DELETE /facts/:id` delete its checks; does a Correct/Wrong mark change the fact's `updated_at` | §1.7.0; "Осталось уточнить" (30 Nov) | open in part. 30 Nov: "not re-asked automatically; a manual run exists" → 55-47 labels old answers "answered before your last edit" | 136; correctness of that label; 43: 19 |
| 129 (rest) | How to clear an old comment: `"comment": null` or `""` | same | open in part. 30 Nov: "we only store what the owner said; further logic later" | Wrong → Correct flow |
| 131 (rest) | May the owner edit or delete a superadmin fact (`user_id: null`)? | same | open in part. 30 Nov: `null` = created in the superadmin | Permissions; the 422-not-403 rule (138) |
| 134 | Confirm: the fact text is sent to the model together with the question | §Новые вопросы по фактам (1 Dec); strategy.md ask 0 | open. "Almost certainly yes": sample reply "I only know what you just wrote" (c171:371 area) | Honest wording of the facts page; the reason for J4 |
| 135 | English answers | same | **withdrawn** 1 Dec 2026: the backend always adds "strict important requirement: give answer on english language {text}" | — |
| 136 | Re-ask one fact over the API, keeping every round of answers | same; strategy.md ask 3 | open | Before → after (43: 19, 20, 21); H2, H41, H58 |
| 137 | A neutral question kind without the fact inside ("When does X close on Friday?"), closed to the map | same; strategy.md ask 2; Хакатон H70 + J4; §6 decision 5 | open. Backend 30 Nov on 130: "a product feature, for now like this". Owner decision pending (§6 item 5) | The real fact check: 43: 24, 25, 26; jury A.1 lists 15 ideas resting on it (H2 H9 H13 H16 H21 H25 H31 H39 H41 H42 H44 H49 H57 H58 H59); the fact section of a paid report |
| 138 | A "failed" status for a check; which models will be asked; a foreign fact → 422, not 403 | same; strategy.md ask 4 | open. 30 Nov: `requested` until the answer, then `received`; failure not defined (127) | Honest "1 answer did not come" line; cousin of B-20 |

**Answered or closed (for completeness, not to re-ask):** 85 (11 Nov: `air_place_id` mandatory on `/suggested_offerings`), 86 (an internal type keeps chat, why and summary answers out of the chart points), 87 bodies (flat), 90 (`own` = the user's own questions; others get "you is not question owner"), 92 (same assistant, whole chain sent), 94 (prompt set by the product owner, roughly "why am I not in the answers"), 95 (a summary is absent until ready; failures never appear; poll every 2–3 min), 97 (`https://` required; PATCH with `website_url` alone is fine), 98 (manual start; poll 3–5 min; experimental), 99 tags (owner-defined), 100 (fixed in 1.6.0), 123 (PATCH, flat body), 124 (`fact` key, created fact returned), 125 (filter `air_place_id` exists, default all by company), 126 (how long: "not defined; poll while the user is on the page"), 127 (status `requested` until the answer), 130 (Russian prompt "a product feature"; superseded by the owner's fact of 1 Dec that the English requirement is always added), 132 (tables added in 1.7.1), 133 (`approved` only via API or superadmin; the sample was a glitch), 135 withdrawn.

---

## 2. Map requests №1–№18 (London-Through-AI-Eyes-TZ.md §15, t:1225–1246)

All eighteen are open on contract 1.7.1. Stop-factors for a public launch per the TZ: №1, №3, №12 (plus a lawyer). What each one touches in the 1.7.1 contract is quoted so nobody re-derives it.

| № | One line | Status on 1.7.1 | Unlocks |
|---|---|---|---|
| №1 | Coordinates of named places: `lat`, `lng`, `postcode`, `street_name`, `geo_precision`, `chain_status`, `chain_uk_locations` on `air_recognizeds`; `branch_inferred` on a mention | open. `air_recognizeds` = title, notes, category (c171:131–137). **Stop-factor.** Constraint: not from Google geocoding (Maps terms, team-backend-december §7); jury G.6 proposes the FSA register (OGL) as the geocoder | 43: 1–9 (places as points, magnets citywide, "how near is near", threads, street view, register match, new venues, independents vs chains, unnoticed districts); H28 H30 H33 H35 H46 H57; L-2e cuts (places on map, Replay orbits, magnet threads, gem chip, street cards) |
| №2 | `language` as a field on questions and responses; `map/meta` lists languages and `default_languages` | open. Language is a tag (`Ru`, c171:680–688) | 43: 27, 28; B-1 |
| №3 | Aggregates: "points + summary per period" (answers, places_named, top places, last_check), "answers of a point with mentions", `answer_places` index; `run_date` (Europe/London) and `run_kind` (plan / test) from `air_runs`; `negative_mention` excluded from "named"; `small_sample` / `within_noise` flags | open. No `air_runs` table, no aggregate route (c171:197–265). **Stop-factor** | 43: 10–15 (public map, plaque badge, monthly index, 33 borough stories, open numbers, citywide words); H72 H51 H12; removes the N+1 (B-8) and the per-click 240-request read; makes "Not asked yet" and plaque numbers real; L-2e citywide counters; B-19 |
| №4 | Filters: `/questions?air_point_id=`, `/responses?from=&to=&air_llm_id=` | open; in the 1.8.0 proposal | B-8, question 102; 43: 21 |
| №5 | CRUD for points, districts (polygons), point_categories, question_templates, languages, llms, plus CSV import | open: GET only (c171:202, 218, 229, 231). team-backend-december §7: not in December, the founder loads CSV through Active Admin | Admin; 43: 35, 36, 38 |
| №6 | Public read without JWT: `/api/air/v1/public/map/...` | open. TZ says the backend is ready (decision 22); not in the contract; 1.8.0 proposes the namespace; H71 asks it cookie-free | 43: 10; any public launch |
| №7 | Neighbourhood polygons `GET /map/neighbourhoods`; `neighbourhood_ids[]`, `outside_boundary` on places | open. `air_districts` = title (c171:34–37); see B-16 | 43: 9, 13; borough filter (O-44) |
| №8 | Point names per language (`air_point_names`) | open; sample title is Russian (c171:730) | 43: 27, 28; question 122 |
| №9 | `requested_model` and `served_model` per answer; web-search flag | open; 1.8.0 proposal; H66 | 43: 22 (model change as a line on the chart); honest before/after across 11 Dec 2026 (gpt-5 off) and 14 Jan 2027 (gpt-4o snapshots) |
| №10 | `why_because` by place (`air_response_id` + `air_recognized_id`), cached in `air_explanations` | open (`why_because` takes `air_question_id` only, c171:304–306) | "Why AI named it" block; later |
| №11 | `air_point_id` and `language` in POST/PATCH question; `air_offering_id` optional | open (c171:295–298) = question 109. P1 in the TZ | 43: 35; H63; neutral questions per landmark |
| №12 | Quotes and negatives: `claim_categories[]`, `quote_status` (published / pending_review / hidden_auto / hidden_manual / taken_down), `negative_mention`, decision log, `subjective_quotes`; the public API never returns hidden text | open. **Stop-factor** for any public text | 43: 10, 15; L-2e public Replay, quotes, gems, postcard names; `named` is overstated until negatives can be excluded (README L-2a) |
| №13 | `translated_text_en` | open. Less urgent since 1 Dec (English always required), still needed for non-English map questions | 43: 27, 28 |
| №14 | Sources of an answer (`air_citations`) | open. `response_json` is a column (c171:146), not an API field; whether it holds URLs is unknown; H74 (one hour on 20 rows) planned for 1–2 Dec, result not recorded | 43: 16, 17, 18; H8 H22 H74; provider terms require visible citations when searched outputs are shown (jury B); L-2e "Links" uses only URLs written in the text meanwhile |
| №15 | `hidden` and `is_client` on places | open | Owner takedown of a pin; client points off the public map (jury A.4) |
| №16 | `POST /public/requests` and `air_requests`; e-mail kept 12 months | open | 43: 35, 36; complaints (hide within 24 h) |
| №17 | `map/meta`: `start_here`, `findings[]`, `label_l1`, `latest_run`, `default_languages`; `first_checked_on`, `next_planned_on` on anchors | open; does not block launch | First screen of the public map |
| №18 | `GET /map/nearest?postcode=`; `POST /public/events`; `POST /public/client_errors`; analytics without cookies | open | 43: 10; H71 |

---

## 3. Map spec questions B-1…B-20 and server questions D-1, D-2

| № | One line | From | Status | Unlocks |
|---|---|---|---|---|
| B-1 | Which tags denote languages, with which codes; a geo question with `tags: []`? | L-1 §10 | open | `AI was asked in`, `lang` filter; 43: 27, 28 |
| B-2 | Which `/responses` categories count for the map; do inactive questions count? | L-1 §10 | open. Answer 86 (11 Nov) covers `analytics_data` only | Counting rule |
| B-3 | `error_text` or a failure flag in `/responses`; meaning of a null `response_text` | L-1 §10 | open; 1.8.0 `status` + `error_code` | "Claude: 6 of 24 answers failed and are excluded"; Service panel; honest fractions |
| B-4 | `air_prompt_id` in `/responses` and a read endpoint for prompts (text, version) | L-1 §10 | open | `Exact request` block |
| B-5 | Should `/llms` list every model that has answers, inactive ones too (sample lacks id 3: c171:512–526 vs c171:640) | L-1 §10 | open; 1.8.0 `label`, `active`, `retires_on`, `replaced_by` | Model labels; 43: 22 |
| B-6 | `analytics_data/:id`: `air_point_id` or `point.id`? | L-1 §10 | open (= 113) | Answer links |
| B-7 | Are `/points` and `/questions` company-scoped; does admin mode see all geo questions? | L-1 §10, re-raised L-2 §10 | open (= 110, 88) | "Not asked yet" correctness; whether client accounts can see the Service panel (Q-10) |
| B-8 | Does the 60 GET/min/IP limit apply to JWT calls; payload of `/responses` growing nightly; a size cap or paging? | L-1 §10 | open; 1.8.0 `from=&to=` | Map speed (2 Dec: 2.38 s of 2.5 s start budget) |
| B-9 | A return address on `/users/sign_in` that survives `/ai-connect/authorized` | L-1 §10 | open | Return to the same map URL after sign-in |
| B-10 | Sign-out from a static page (no `authenticity_token`, `Origin: null`): does Devise accept it? | L-1 §10 | open; not verified | Sign out really signing out |
| B-11 | `code` on `air_point_categories` (c171:98–101 has title only) | L-1 §10 | open | Pictograms per type by code, not by title |
| B-12 | How a question's category reaches the read API | L-1 §10 | open | Category chips; the "coffee answers" line (README L-2c gap) |
| B-13 | Slugs for points and districts, codes for models; will id links redirect? | L-1 §10 | open; 1.8.0 proposal | Stable public links, before any public link exists |
| B-14 | Meaning of `position: null` on a mention; will `list_len` come? | L-1 §10 | open | Top-3 counting; typical list length |
| B-15 | `extracted` in `/responses` JSON (schema c171:148); 404 vs `mentions: []` for an unextracted answer | L-1 §10 | open; 1.8.0 `extracted` | Fractions not undercounted; "named nothing" vs "not analysed" |
| B-16 | What `/districts` holds on production: editorial neighbourhoods or boroughs; if boroughs, add the GSS code `E09…` | L-2 §10, re-raised L-2c §12 | open. 2 Dec note (ideas-no-backend N18): production reportedly holds 11 boroughs from the owner's table; the map cannot confirm it without the code. 1.8.0 `gss_code` | Neighbourhood facts lines, borough outline, Compare per borough; 43: 13 |
| B-17 | `data_rev` for the URL's `rev`: with №3 or separately? | L-2 §10 | open | Copy link, Cite |
| B-18 | A role or admin flag in `air_jwt` or the contract | L-2c §12 | open; 1.8.0 `role: owner / client / partner` | Service panel "only us"; partner role (43: 34; H77) |
| B-19 | A summary endpoint of problems (empty answers per model and question, unanalysed answers) across all points | L-2c §12 | open; 1.8.0 `GET /ops/summary` | City-wide Service view without bulk loading |
| B-20 | Claude returns empty answers on production: known, fix planned? | L-2c §12 (owner's note 30 Nov) | open. Cause established: Messages API requires `max_tokens`; fix = H65, week 1 of the December plan | Everything that says "we ask ChatGPT and Claude"; otherwise "ChatGPT only" by 5 Dec (Хакатон §3 item 4) |
| D-1 (server) | HTTP Range for `/ai-connect/london/geo/*.pmtiles` (206, 416, no gzip, long cache); release zip about 33 MB larger | L-2 §10 | open / not verified (L-2a shipped 21 Nov) | Full basemap instead of the L-1 fallback |
| D-2 (server) | New archive keeps the hash scheme; keep the previous archive one release | L-2c §12 | open / not verified | Deploy |

---

## 4. L-2e §10: what the map cut because it waits for the backend (2 Dec 2026)

| # | Cut feature | Waits for | Unlocks |
|---|---|---|---|
| E-1 | Real cited sources, source types, citation lists | №14 (`response_json` / `air_citations`) | 43: 16–18 |
| E-2 | Places on the map, Replay "orbits", Magnet threads, Gem chip, street cards (I5) | №1 | 43: 1–9 |
| E-3 | City-wide counters for gems and words, "more often than across London", magnets without a browser read | №3 | 43: 10–15 |
| E-4 | Public (signed-out) Replay, quotes, gems, postcard names | №12 and №14 | 43: 10 |
| E-5 | Exact Replay marks for spelling variants | **new, unnumbered:** a character offset per mention in `/analytics_data/:id` | Replay accuracy |
| E-6 | Short share links `/f/…` and `og:image` | **new, unnumbered (server):** a redirect route and an image per landmark | Sharing, press (43: 12, 13) |
| E-7 | AI data per borough in Compare | B-16 and №3 | 43: 13 |
| E-8 | Matching AI-named places to the FSA register | H33 + H75 on the backend (L-2d §3.14): named places have no address; a hand-labelled sample of 300 is needed for an error rate | 43: 5, 6, 7, 8 |
| E-9 | Gemini in the text signals | lawyer (Q-2), not the backend | — |

---

## 5. Facts page asks (docs/design-facts-55-49/strategy.md "Что просить у бэкенда")

| # | One line | Status | Unlocks |
|---|---|---|---|
| F-0 | Is the fact sent with the question? | = question 134, open | Honest wording |
| F-1 | English question | **withdrawn** 1 Dec (= 135) | — |
| F-2 | Neutral question without the fact, as its own kind | = 137 / J4, open; owner decision §6 item 5 pending | 43: 24–26; the paid report |
| F-3 | "Ask again" per fact, every round kept | = 136, open | 43: 19–21 |
| F-4 | Clear statuses: failed; who will be asked; does a mark move `updated_at`; does DELETE remove checks; how to clear a comment; superadmin facts; 422 not 403 | = 138 + 128/129/131 remainders, open in part | Honest states |
| F-5 | A schedule and an e-mail "2 answers are waiting" | **new, not yet asked** | Reason to return monthly; 43: 32, 33; H73 |
| F-6 | Later: publishing marked facts on the owner's site (H49) | not asked | 43: 41 (facts for machines) |

---

## 6. Contract 1.8.0 proposal (team-backend-december.md §3), status: drafted 30 Nov–1 Dec, no record it was sent, no answer

| # | Proposed shape | Closes | Unlocks |
|---|---|---|---|
| P-1 | `responses[]` + `status` (`ok` / `failed` / `incomplete` / `pending`), `error_code` (short, no provider text), `extracted`, `requested_model`, `served_model`, `web_search` | B-3, B-15, B-20, №9, 127 on production rows, 138 | Honest fractions and before/after; 43: 22 |
| P-2 | `llms[]` + `label`, `active`, `retires_on`, `replaced_by` | B-5; H66 | Model change line; no silent swap |
| P-3 | `GET /questions?air_point_id=`; `GET /responses?air_question_id=&from=&to=` | №4, B-8, 102 | Map speed; 43: 21 |
| P-4 | `POST /api/air/v1/public/orders` {maps_url, name, postcode, air_category_id, email, website_url?, agreed_terms} → {checkout_url}; `POST /public/stripe_events`; `GET /public/reports/:token` → report JSON or `{status: "preparing"}` | H68 | 43: 31 (report by link); depends on owner decisions §6 items 1–3 |
| P-5 | `GET /public/map/anchors.json`, `/anchors/:id.json`: nightly static files, numbers and place names, no answer text | №3 (numbers only), №6 | 43: 10–15; H72 |
| P-6 | `GET /api/air/v1/ops/summary` (role-gated): empty answers by model and question, unanalysed answers, cost this month | B-19; H67 | Service view; 43: 37 |
| P-7 | `air_jwt` claim `role: owner / client / partner` | B-18 | Service panel; partner role; 43: 34 |
| P-8 | `/districts[].gss_code`, `/points[].slug`, `/llms[].code` in one migration, before any public link exists | B-16, B-13 | Stable links; borough features |

---

## 7. The December plan as proposed (Хакатон §4; team-backend-december §2), status: proposed, owner decisions §6 pending

| Item | What the backend builds | Days (est.) | When | Status / dependency |
|---|---|---|---|---|
| H65 | Provider fixes (Claude `max_tokens`; read the empty gpt-5 / grok rows) + a failure flag per answer | 2 | 1–4 Dec | proposed; = B-20, B-3, P-1 |
| H74 | One hour on 20 saved answers: are there sources, is search on? Plus the explicit question "is web search on?" (team-backend-december §4: triples the bill, decides whether №14 is legally needed) | 0.1 | 1–2 Dec | proposed; result not recorded |
| J5 | Automatic test that a foreign id returns no foreign data | 0.5 | week 1 | proposed; = 88, B-7 |
| H67 | Run ledger and a hard monthly cap (also for paid reports) | 1 | week 1 | proposed; 43: 37, 38 |
| H66 | New models before 10 Dec; `served_model`; model-change line | 1 | 7–11 Dec | proposed; = №9, P-1, P-2; gpt-5 off 11 Dec |
| H70 | English (UK) templates | 0.5 | week 2 | proposed; mostly moot after the 1 Dec fact; the neutral wording remains (J4) |
| J4 | Neutral question kind, closed to the map | 1 | week 2 | proposed; = 137; owner decision §6 item 5 |
| H75 | Weekly copy of the FSA register | 0.5 | week 2 | proposed; the frontend already has a local copy script (L-2d §3.13); backend part optional |
| H68 | Order + Stripe webhook + report job + private link | 3 | 14–18 Dec, if ten payments | proposed; = P-4; owner decisions §6 items 1–3 |
| H71 | Cookie-free public namespace | 0.5 | 14–18 Dec, otherwise | proposed; = №6, №18 |
| H77 | Revocable private report link + CSV | 1 | 14–18 Dec | proposed; 43: 34 |
| H73 | Monday e-mail for three places | 1 | 21–23 Dec | proposed; 43: 32; PECR consent rules apply |
| H72 | Open numbers file | — | January | proposed; = P-5, №3; 43: 14 |

Must + first two Should = 10.5 days, the whole capacity (team-backend-december §2). Rule for cuts: drop public snapshots, not the paid report.

---

## 8. What the inventory shows (clusters)

1. **Answer status and model identity** (B-3, B-15, B-20, №9, 127/138, P-1, P-2, H65, H66): the largest cluster; every honest fraction, the Service panel, before/after and "which model answered" rest on it. gpt-5 goes silent on 11 Dec 2026.
2. **Filters and volume** (№4, B-8, 102, P-3): one shape (`from=&to=`, `air_point_id=`) answers four open requests and the 2 Dec speed note.
3. **Scoping, roles, foreign ids** (88, B-7, 110, B-18, J5, P-7): no paid report, partner link or public map before this is confirmed in writing.
4. **Geo for named places** (№1, E-2, E-8): 9 of the 43 ideas and 6 H-ideas wait on it; the legal route is the FSA register, not Google.
5. **Aggregates and a public namespace** (№3, №6, B-19, P-5, P-6, H71, H72): 6 of the 43 ideas (public map, press, open numbers).
6. **Quotes, negatives, sources** (№12, №14, H74, E-1, E-4): stop-factors for any public text; 3 of the 43 ideas.
7. **Facts** (134, 136, 137, 138, F-5): the neutral question (J4) is the one change that turns an echo into a check; 3 of the 43 ideas plus 15 H-ideas.
8. **Money** (P-4, H67, H68, H73, H77): depends on the owner's decisions of 1 Dec (§6 items 1–3) before any backend day is spent.
9. **Admin and small shapes** (№5, №7, №8, №10, №15–№18, B-9…B-14, B-17, 101–122): not December; keep for the contract after 1.8.0.
