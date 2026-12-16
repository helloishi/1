# Context B — Contract 1.7.1: what it has and what it lacks

Written 2 Dec 2026 for the backend hackathon. Source of truth: `/Users/hereiam/dev/AICONNECT/ai-connect/zeroeight-api-air-v1-contract-1.7.1-202611301500.txt` (1,142 lines; received the evening of 30 Nov 2026). `c171:NNN` = line NNN of that file. Other references: `q:NNN` = question number in `docs/backend-questions-1.5.0.md`; `№N` = TZ §15 request (`ai-connect/London-Through-AI-Eyes-TZ.md` c. lines 1229–1246, 18 Nov 2026); `B-N` = map-spec backend question (L-1 §10, L-2 §10, L-2c §12); `H-N`, `J-N` = hackathon 1 Dec 2026 ideas and jury points. Nothing here is a backend decision: it is what the text says, what it does not say, and what the frontends have had to assume.

---

## 0. The contract in ten lines

1. **One audience**: a signed-in business user with a Bearer JWT (c171:12–19). There is no public, token-less or role-gated path anywhere in the 53 routes (c171:196–264).
2. **One tenant key**: `air_places.company_id` (c171:95). Every other row reaches its company through a chain of foreign keys, two of which are nullable (`air_questions.air_offering_id` c171:127, `air_responses.air_question_id` c171:141). The contract never states how any route is scoped.
3. **One job pattern**: `POST /summaries` returns `{id}`, the LLM call runs asynchronously, the client polls the list (c171:317–319). Everything else that calls an LLM is synchronous over HTTP (`continue_chat`, `why_because`, `existing_offering`, `weighted_offering`, c171:300–315), with no documented timeout.
4. **Nightly answers are invisible as runs**: no `air_runs`, no `run_date`, no `run_kind`, no cost, no status. A response row in the API has 9 fields (c171:610–620); `error_text`, `extracted`, `request_json`, `response_json` exist in the schema (c171:145–148) and in no JSON.
5. **Named places are names**: `air_recognizeds` = `title`, `notes`, `air_category_id` (c171:131–136). No coordinates, address, postcode, place id or chain flag.
6. **Facts are an echo test**: one prompt kind, `fact_knowledge` (c171:369), the fact is handed to the model inside the question (c171:371; a model says so at c171:438). No neutral question kind, no re-ask route, no round number.
7. **Nothing about money**: no orders, payments, plans, quotas, report artefacts, tokens for a link, or prices.
8. **Lists are whole**: `GET /responses?air_question_id=` (c171:606–665), `GET /summaries?air_question_id=` (c171:874–896) and `GET /fact_checkings` (c171:354–488) return every row with full texts and no paging or date filter; the first grows every night.
9. **Dictionaries are thin**: `/llms` = `provider, model, active` (c171:512–526); `/districts` = `title` (c171:344–352); `/point_categories` = `title` (c171:539–553); no codes, slugs, GSS codes, labels, retirement dates.
10. **The sample JWT** (c171:11) decodes to `{jti, sub:"4", scp:"user", aud:null, iat, exp}`, HS256, 7-day life. No `role`, no `company_id`. The token travels in a URL query string (`/ai-connect/authorized?token=…`, c171:11).

---

## 1. Ground rules and authentication (c171:3–25)

| Rule | c171 | Note |
|---|---|---|
| The frontend lives under `/ai-connect/…` and may only look at requests starting there | 4–5 | |
| Browser requests only to `/api/air/v1/…` and `/ai-connect/…` | 6 | So a report page for a buyer, a public map or a Stripe return page must also live under one of these two prefixes |
| Nothing but the JWT is stored in the browser | 7 | Rules out client-side history, drafts, caches; every "remember" needs a backend field |
| Arrival: `/ai-connect/authorized?token=<JWT>`, store it in cookies, use for all requests | 10–12 | Cookie name `air_jwt` is the project's convention, not in the text. A token in a query string lands in browser history, proxy and server logs and `Referer` headers (observation from c171:11, not a measured incident) |
| Header `Authorization: Bearer <JWT>` on every request to `/api/ai-connect/v1/…` | 14–16 | **Path typo**: the allowed prefix is `/api/air/v1/` (c171:6). Carried since 1.1.0 (q:99) |
| No or invalid token → show link `/users/sign_in` | 18–19 | No return-URL parameter (B-9) |
| Sign out: `POST /users/sign_out` with `_method=delete` | 21–25 | No CSRF token in the form; whether Devise accepts it from a static page is B-10 |
| Status codes: "standard" 2xx/3xx/4xx/5xx | 267–271 | No error body shape, no 422 example, no code for "not owner" (q:108: backend says "не 2xx и не 403"); the frontends log the user out on 401 and 403 (q:138) |

JWT payload decoded from c171:11: `jti 8f1672c6-…`, `sub "4"`, `scp "user"`, `aud null`, `iat 1780413425` (2 Jun 2026 15:17 UTC), `exp 1781018225` (+7 days). What this means for ideas: a role (`owner / client / partner`, B-18) or a company claim does not exist today; the backend must add it (proposal 1.8.0 in `team-backend-december.md` §3) or expose it through an endpoint.

---

## 2. Schema: 20 tables (c171:27–193)

| Table | c171 | Key columns | What the API does with it |
|---|---|---|---|
| `air_categories` | 28–32 | title, code | `GET /categories`; business and recognised-place type (hotel, cafe) |
| `air_districts` | 34–37 | title | `GET /districts`, nested in points. **No GSS code, no polygon** (B-16, №7) |
| `air_fact_checkings` | 39–47 | air_fact_id, air_llm_id, air_response_id, status, comment, user_id | `GET /fact_checkings`, `PATCH`. `status` values are not enumerated in the text: `approved`/`rejected` (c171:322), `received` (c171:396), `requested` (backend answer q:127, 30 Nov) |
| `air_facts` | 49–55 | air_place_id, title, description, user_id | full CRUD. `user_id null` = made in the superadmin (q:131) |
| `air_findings` | 57–61 | air_response_id, text | nested in `/analytics_data/:id` (c171:1048–1055) |
| `air_llms` | 63–68 | provider, model, active | `GET /llms`. **No label, retires_on, replaced_by, served/requested distinction** |
| `air_matches` | 70–74 | air_place_id, air_recognized_id | invisible; links a client's place to recognised names; no uniqueness shown (duplicate → double count, `schema.md` §Text 4) |
| `air_mentions` | 76–82 | air_recognized_id, position, context, air_response_id | nested in `/analytics_data/:id`; `position` nullable (c171:1037; B-14) |
| `air_offerings` | 84–88 | title, air_place_id | full CRUD |
| `air_places` | 90–96 | title, notes, company_id, air_category_id | full CRUD. **No `website_url` column** although the param (c171:293) and samples (c171:579, 601) have it (q:97). No postcode, address, phone, hours, Google place id |
| `air_point_categories` | 98–101 | title | `GET /point_categories`; values `place`, `famous` (c171:544, 550). No `code` (B-11) |
| `air_points` | 103–111 | title, air_point_category_id, air_district_id, air_place_id, lat, lng | `GET /points`; lat/lng decimals come as strings (c171:569–570). No slug (B-13), no `hidden`/`is_client` (№15) |
| `air_prompts` | 113–120 | text, context, air_category_id, air_llm_id, prompt_type | **no read route** (B-4); `air_prompt_id` is in schema of responses (c171:140) but not in `/responses` JSON |
| `air_questions` | 122–129 | text, active, air_offering_id (nullable), user_id, air_point_id | full CRUD; `own` (c171:679) is computed, not a column (q:90); **no `language`, `kind`, `category`, `template`, season window** |
| `air_recognizeds` | 131–136 | title, notes, air_category_id | nested as `recognized` in mentions. **No lat/lng/postcode/address/place id/chain flag** (№1) |
| `air_responses` | 138–153 | category, air_prompt_id, air_question_id, air_llm_id, request_text, response_text, request_json, response_json, error_text, extracted, base_air_response_id, suggested, air_offering_id | `GET /responses` exposes 9 fields; **`error_text`, `extracted`, `request_json`, `response_json`, `air_prompt_id`, `suggested` never leave the database** (B-3, B-4, B-15, №14) |
| `air_suggested_offerings` | 155–165 | title, argumentation, air_place_id, air_prompt_id, air_response_id, air_base_response_id, air_offering_id, comments | `GET /suggested_offerings?air_place_id=` |
| `air_summaries` | 167–173 | air_question_id, air_response_id, from, to | `GET/POST /summaries`; `from`/`to` always null in samples (c171:881, 893; q:104) |
| `air_tags` | 175–179 | title, comments | `GET /tags`; **no join table to questions** though questions carry `tags[]` (c171:680–688; q:99) |
| `air_web_offerings` | 181–193 | title, argumentation, url, already_included_offering/_suggestion/_web, air_place_id, air_prompt_id, air_response_id, comments | `GET /web_offerings?air_place_id=` |

**Tables the contract does not have** (and the ideas need): orders, payments/stripe_events, reports (token, status, file), runs (`air_runs`: date, kind, cost), citations/sources, fact rounds, question templates, languages, roles/partners, public requests (№16), events/client errors (№18), price/cost ledger, Google place ids. `companies`/`users` are core zeroeight tables outside this dump (`schema.md`).

---

## 3. Every route, one line each (c171:196–264)

53 route lines. "Scope" = what the contract says about which company's rows come back: **it says nothing for any route**; the column records what the backend has said elsewhere, dated.

### analytics
| Route | c171 | Purpose | Params | Sample | Scope |
|---|---|---|---|---|---|
| `GET /analytics_data` | 197 | Chart points for one place × question × model: `{id (response id), created_at, mentions_count, min_position}` | `air_place_id`, `air_question_id`, `air_llm_id`, all required (275–278) | 1017–1039 | not stated; the mock 404s when the question's offering is not the place's (`mock/server.js:1879–1891`) |
| `GET /analytics_data/:id` | 198 | One response in full: `findings[]`, `mentions[]{position, context, recognized{id, air_category_id, title}}`, `question{…point}`, `response_text` | response id | 1041–1142 | not stated (the id is global) |

### dictionaries (read-only, presumably global)
| Route | c171 | Purpose | Sample |
|---|---|---|---|
| `GET /categories` | 200 | business/recognised types `{id, code, title}` | 326–342 |
| `GET /districts` | 202 | districts `{id, title}` | 344–352 |
| `GET /llms` | 218 | models `{id, active, model, provider}` | 512–526 |
| `GET /point_categories` | 229 | point types `{id, title}` | 539–553 |
| `GET /tags` | 262 | tags `{id, title, comments}` | 898–914 |

### fact_checkings
| Route | c171 | Purpose | Params | Sample |
|---|---|---|---|---|
| `GET /fact_checkings` | 204 | all checks with nested `response` (full text) | none documented (q:125) | 354–488 |
| `GET /fact_checkings/:id` | 205 | one check | | |
| `PATCH /fact_checkings/:id` | 206 | owner's verdict | `status` approved/rejected required, `comment` (321–323) | |
| `PUT /fact_checkings/:id` | 207 | same | | |

### facts
| Route | c171 | Purpose | Params | Sample |
|---|---|---|---|---|
| `GET /facts` | 209 | facts of the company (filter `?air_place_id=` per q:125 answer, not in text) | | 490–510 |
| `POST /facts` | 210 | create → backend asynchronously creates one check per active model (q:127) | `title` req., `description`, `air_place_id` req. (280–283); body key `fact` (q:124) | |
| `GET /facts/new` | 211 | Rails scaffold, no JSON meaning (q:132) | | |
| `GET /facts/:id/edit` | 212 | scaffold | | |
| `GET /facts/:id` | 213 | one fact | | |
| `PATCH /facts/:id` | 214 | edit; **does not re-ask** (q:128 answer, 30 Nov) | | |
| `PUT /facts/:id` | 215 | same | | |
| `DELETE /facts/:id` | 216 | delete; cascade to checks unknown (q:128) | | |

### offerings
| Route | c171 | Purpose | Params | Sample |
|---|---|---|---|---|
| `GET /offerings` | 220 | offerings `{id, air_place_id, title}` | | 528–537 |
| `POST /offerings` | 221 | create | `title`, `air_place_id` req. (285–287) | |
| `GET /offerings/new` | 222 | scaffold | | |
| `GET /offerings/:id/edit` | 223 | scaffold | | |
| `GET /offerings/:id` | 224 | one | | |
| `PATCH /offerings/:id` | 225 | edit | | |
| `PUT /offerings/:id` | 226 | edit | | |
| `DELETE /offerings/:id` | 227 | delete | | |

### points
| Route | c171 | Purpose | Sample |
|---|---|---|---|
| `GET /points` | 231 | landmarks and client points `{id, title, lat, lng, district{}, place{… company_id}, point_category{}}` | 555–590; `place.company_id: 24` at 574 |

### places
| Route | c171 | Purpose | Params | Sample |
|---|---|---|---|---|
| `GET /places` | 233 | the company's businesses | | 592–604 |
| `POST /places` | 234 | create | `title`, `air_category_id` req., `notes`, `website_url` (289–293) | |
| `GET /places/new` | 235 | scaffold | | |
| `GET /places/:id/edit` | 236 | scaffold | | |
| `GET /places/:id` | 237 | one | | |
| `PATCH /places/:id` | 238 | edit; `website_url` alone allowed (q:97 answer) | | |
| `PUT /places/:id` | 239 | edit | | |
| `DELETE /places/:id` | 240 | delete | | |

### questions
| Route | c171 | Purpose | Params | Sample |
|---|---|---|---|---|
| `GET /questions` | 242 | all questions visible to the user: `{id, text, active, air_offering_id, own, tags[], [air_point_id, point{}]}` | none documented | 673–737 |
| `POST /questions` | 243 | create | `text`, `air_offering_id` req., `active` (295–298); **no `air_point_id`** (№11, q:109) | |
| `GET /questions/new` | 244 | scaffold | | |
| `GET /questions/:id/edit` | 245 | scaffold | | |
| `GET /questions/:id` | 246 | one | | |
| `PATCH /questions/:id` | 247 | edit; only `own: true` (q:90) | | |
| `PUT /questions/:id` | 248 | same | | |
| `DELETE /questions/:id` | 249 | delete | | |

### responses
| Route | c171 | Purpose | Params | Returns |
|---|---|---|---|---|
| `GET /responses` | 251 | all answers of a question or of an offering's buttons | exactly one of `air_question_id` / `air_offering_id` (606–608) | rows 609–665; `category` ∈ question, continue_chat, why_because, existing_offering, weighted_offering (666–671) |
| `POST /responses/:id/continue_chat` | 252 | follow-up to a response, same model, whole chain sent (q:92 answer) | `message` req. (300–301) | `{id, response_text}` (302), synchronous |
| `POST /responses/why_because` | 253 | "why am I not named" on a question | `air_question_id` req. (304–305) | `{id, response_text}` (306), synchronous |
| `POST /responses/existing_offering` | 254 | how the collected answers perceive an offering (comment at 254) | `air_offering_id` req. (308–309) | `{id, response_text}` (310), synchronous |
| `POST /responses/weighted_offering` | 255 | how one model perceives the offering by its own weights (255) | `air_offering_id`, `air_llm_id` req. (312–314) | `{id, response_text}` (315), synchronous |

### suggested_offerings, summaries, web_offerings
| Route | c171 | Purpose | Params | Sample |
|---|---|---|---|---|
| `GET /suggested_offerings` | 257 | offerings the AI found in answers | `?air_place_id=` required (q:85 answer: "строго") | 740–872 |
| `GET /summaries` | 259 | summaries of a question with nested `response` | `?air_question_id=` (874) | 874–896 |
| `POST /summaries` | 260 | request a summary; async; poll the list by `id` | `air_question_id` req. (317–319) | `{id}` |
| `GET /web_offerings` | 264 | findings from the business's website | `?air_place_id=` (916) | 916–1008 |

---

## 4. What each response carries (field inventory)

| Object | Fields in the JSON | Missing that an idea needs |
|---|---|---|
| response row (`GET /responses`, c171:610–620) | id, base_air_response_id, created_at, request_text, response_text, air_question_id, air_offering_id, air_llm_id, category | status/error (B-3), extracted (B-15), requested vs served model (№9), web_search on/off (team-backend §3), run date/kind (№3), sources (№14), language (№2), prompt id/version (B-4), cost |
| analytics point (c171:1021–1026) | id, created_at, mentions_count, min_position | follow_ups_count (q:101), status, list_len (B-14), run_kind |
| analytics detail (c171:1045–1142) | id, created_at, findings[], mentions[]{id, context, position, recognized{id, air_category_id, title}}, question{…}, response_text | air_llm_id at top level, status, served model, sources, negative_mention / quote_status (№12), character offsets of mentions (L-2e §10), place coordinates (№1) |
| question (c171:675–692, 704–735) | id, active, air_offering_id, own, tags[], created_at, updated_at, text; geo adds air_point_id, point{} | language, kind/category/template (B-12), season window, created_at on geo rows (q:112) |
| point (c171:557–589) | id, air_district_id, air_place_id, air_point_category_id, lat, lng (strings), title, district{}, place{… company_id}, point_category{} | slug (B-13), hidden/is_client (№15), category code (B-11), names by language (№8), first/next check (№17) |
| place (c171:594–603) | id, air_category_id, company_id, created_at, notes, title, website_url, updated_at | postcode, address, phone, hours, Google place id (only the id may be stored, Google terms checked 30 Nov 2026) |
| llm (c171:514–525) | id, active, model, provider | label, code, retires_on, replaced_by (H66) |
| fact (c171:492–509) | id, air_place_id, title, description, user_id, created_at, updated_at | kind (echo / neutral), language, last_asked_at, round count |
| fact_checking (c171:356–377) | id, air_fact_id, air_llm_id, air_response_id, status, comment, user_id, response{id, air_llm_id, air_offering_id, air_question_id, base_air_response_id, category "fact_knowledge", created_at, request_text, response_text}, created_at, updated_at | round/version, failed status + error (q:138), served model, which models will be asked |
| summary (c171:876–895) | id, air_question_id, air_response_id, from, to, response{… category "summary"}, created_at, updated_at | status while pending (it is simply absent, q:95 answer), error |
| suggested_offering (c171:742–753) | id, air_base_response_id, air_offering_id, air_place_id, air_prompt_id, air_response_id, argumentation, comments, title | — |
| web_offering (c171:918–932) | id, air_place_id, air_prompt_id, air_response_id, already_included_offering/_suggestion/_web, argumentation, comments, title, url | read status of the site (not read / nothing found / failed), q:106 |
| tag (c171:900–906) | id, title, comments | meaning (language? length?), q:99 |

---

## 5. Missing for money (report by link, orders, payments)

What the 1 Dec plan sells (H69/H1 report £29, H2 fact fix £49, H39 hotels £149 — prices are the owner's pending decisions §6, not confirmed) needs, and the contract has none of it:

| Need | What 1.7.1 has | Gap |
|---|---|---|
| A buyer who is not signed in places an order | every route needs a Bearer JWT (c171:12–19) | no `POST /public/orders`, no anonymous path at all |
| Payment | nothing | no Stripe (or other) webhook route, no payment state, no price field; proposal `POST /api/air/v1/public/stripe_events` (team-backend §3, 30 Nov) |
| A report job on demand | the only async job is `POST /summaries` → `{id}` → poll the list (c171:317–319); nightly runs are backend-internal and not addressable | no "run these N questions for this place now" route, no job status, no cost cap per job |
| A report readable by link, revocable | nothing; PDF today is made in the browser from `/analytics_data` | no `GET /public/reports/:token`, no token table, no expiry, no `{status: "preparing"}` state |
| Facts to check AI against | `air_places` = title, notes, website_url (c171:90–96, 293); facts = free text (c171:49–55) | no structured owner-typed fields (postcode, hours, phone, 3 claims); Google data may not be stored except the place id (terms checked 30 Nov 2026) |
| Which model actually answered, for a before/after that survives 11 Dec (gpt-5 off) and 14 Jan (gpt-4o snapshots off; both verified 30 Nov 2026) | `air_llms.model` only (c171:65) | no `served_model` per response (№9) |
| A partner/agency role (H5, H77) | JWT has `scp: "user"` only (c171:11 decoded) | no role claim (B-18), no per-report sharing |
| Export | nothing server-side | no CSV/JSON export route (frontend builds its own) |
| Quota / spend ceiling per company or per report (H67) | nothing | no ledger, no cap |
| Email / notification (H73 Monday email) | nothing | no subscription or schedule fields; PECR consent must be stored somewhere the browser cannot (c171:7) |

Dependency chain the plan already states (team-backend §2): provider fixes → run ledger → report job; `served_model` → honest before/after.

---

## 6. Missing for the map (public, aggregates, coordinates, sources, run kind, served model)

| Need | What 1.7.1 has | Gap | Asked as |
|---|---|---|---|
| Public reading without cookies | every route requires the JWT; "бэкенд готов к чтению без JWT (решение 22)" is a TZ statement of 18 Nov 2026, **not in the contract** | no `/api/air/v1/public/map/…` paths; nothing says what a signed-out reader may see | №6, H71 |
| Aggregates per landmark and city-wide | the map walks `/points → /questions → /responses?air_question_id= → /analytics_data/:id` per answer (TZ §15 chain; N+1, t:1216) | no "point + summary for a period", no `answer_places` index, no `small_sample` flags | №3, B-19 |
| Coordinates of named places | `air_recognizeds` = title, notes, category (c171:131–136) | no lat/lng, postcode, street, precision, chain status, `branch_inferred` on mentions | №1 (stop factor); 43-ideas 1–9 |
| Sources the model cited | `response_json` is a column (c171:146) and no JSON field; sample answer opens "As of my last update" (c171:1141) | no `air_citations`, no `web_search` flag per response; nobody has looked whether `response_json` holds URLs (H74: one hour, 20 rows) | №14, B-4 |
| Run date and kind (plan / test / stability) | only `created_at` (c171:613) | no `air_runs`, `run_date` (Europe/London), `run_kind`; test runs count like nightly ones | №3 |
| Served model and migration line | `air_llms.model`, `active` (c171:63–68) | no `requested_model`/`served_model`, no `retires_on`/`replaced_by`; a model swap under the same id makes every chart dishonest | №9, H66 |
| Failed or unextracted answers | `error_text`, `extracted` in schema (c171:147–148) only; `/analytics_data/:id` for an unextracted answer: 404 or `mentions: []` unknown | `mentions: []` counts as "named nothing" and lowers every fraction | B-3, B-15, B-20 |
| Negative mentions and quote moderation | nothing | `negative_mention`, `quote_status`, `claim_categories[]` | №12 (stop factor) |
| Language of question/answer | `tags[]` with titles like "Ru", "long", "short" (c171:680–688, 898–914) | no `language` field | №2, B-1 |
| Question category/template | none (c171:122–129) | "coffee answers" cannot be grouped; `Counts include all k questions` instead | B-12, №5 |
| Districts as boroughs | `{id, title}` (c171:344–352) | no GSS code, no polygons, no `data_rev` | B-16, №7, B-17 |
| Point types, slugs, model codes | titles only (c171:539–553); ids as URL keys | one migration together before any public link exists | B-11, B-13 |
| Client points on the public map | `/points` returns client businesses with `place{company_id}` (c171:571–580) | no `hidden`/`is_client`; a public file must filter `place == null` or a client's account leaks onto a public map (jury A.4) | №15 |
| Geo questions from the admin | `POST /questions` has no `air_point_id` (c171:295–298) | questions at a landmark can be created only inside the backend | №11, q:109 |
| Scope of `/points` and `/questions` | not stated; the mock scopes both to the company (`mock/server.js:1540–1545, 1641–1645`) | a landmark asked by another account looks `Not asked yet` to everyone else | B-7 |
| Position semantics | `position: null` on a mention (c171:1037) | meaning, and `list_len` for "2nd of 5" | B-14 |
| Rate and payload | not stated | per-landmark cost 1 + Q + N calls; `/responses` returns full history | B-8, №4 |

---

## 7. Missing for facts (neutral question, re-ask, before/after)

What the text shows:
- One prompt kind, `category: "fact_knowledge"` (c171:369, 391, 413, 435, 457, 479). The request is `«Что тебе известно о моем факте? Что ты будешь говорить клиентам и отвечать на запросы?»` (c171:371) and the model has the fact: c171:438 `«Мне известно только то, что вы только что написали: «Wolk coffee» и факт «best seats»»`. Every sample answer repeats the owner's words. **This measures how a model retells a fact it was given, not what it knows** (established; strategy.md 1 Dec 2026; jury A.1). The English requirement the backend appends to every request (owner, 1 Dec 2026) is not visible in the samples (`request_text` is Russian, c171:371).
- Checks are created by the backend after `POST /facts`, asynchronously, one per active model, and appear one by one (c171:384, 406, 428, 450, 472: 17:10:22 → 17:11:17); `status` runs `requested → received → approved|rejected` (c171:396, 374; q:127 answer).
- `PATCH /facts/:id` does **not** re-ask (q:128 answer, 30 Nov 2026: «вручную есть возможность запуска»); the frontend tells old answers apart by `created_at < fact.updated_at`, a heuristic.

| Need | Gap | Asked as |
|---|---|---|
| Neutral question kind: "When does {place} close on Friday?" with the fact kept out of the prompt, stored apart from the echo kind, closed to the map's counts | no `kind` on facts or checks, no second prompt | J4, q:137, strategy §2 (owner decision §6.5 pending) |
| Re-ask on demand, keeping every round | no route; checks have no `round` or `fact_version` | q:136, strategy §3, H2 (30-day repeat) |
| Before/after that is honest across 11 Dec | no `served_model` on the nested response (c171:363–373) | №9; jury C ("void across a model change") |
| Failure state | `status` values not enumerated; nested `response` has no `error_text` (c171:363–373) | q:138, q:127 |
| Which models will be asked, and when | no list on the fact, no ETA ("не определено", q:126 answer) | q:126 |
| Filters | `GET /fact_checkings` has no documented params (q:125 answered only for `/facts`) | q:125 |
| Verdict mechanics | does the verdict move `fact.updated_at`; how to clear `comment` (`null` or `""`); does `DELETE /facts/:id` cascade | q:128, q:129 |
| Who may edit a superadmin fact (`user_id null`, c171:499) | no `own` on facts | q:131 |
| A reason to come back: schedule, "2 answers waiting" email | nothing | strategy §5, H73 |
| Structured facts for machines (43-ideas 41) | free text only | later |

---

## 8. Missing for ops (status, cost, role, runs)

| Need | What 1.7.1 has | Gap |
|---|---|---|
| Status and error of a response | schema has `error_text`, `extracted` (c171:147–148); JSON has neither; a null or empty `response_text` is the only signal | `status` (`ok / failed / incomplete / pending`) + short `error_code` per response (team-backend §3; B-3; q:127 production rows); never provider text to clients |
| Cost ledger and ceiling | nothing: no tokens, no cost, no run id | per-response tokens in/out, searches, cost; per-run total; per-company month; a hard cap that stops a run (H67; 43-ideas 37–39). Estimates only until measured: $2.44–7.56 a night for 34 questions × 5 models (team-backend §4, prices seen 30 Nov 2026) |
| Role claim | JWT `scp: "user"` only (c171:11) | `role: owner / client / partner` (B-18) so the map's service panel and a partner view can be gated server-side |
| Runs | invisible | `air_runs {id, run_date, run_kind, model set, cost, status}`; `last_check`, `first_checked_on`, `next_planned_on` for the map (№3, №17) |
| Models' life cycle | `active` only (c171:66) | `retires_on`, `replaced_by`, `label`, `code` (H66, B-5: list inactive models that still have answers — the sample `/llms` lacks id 3 used at c171:640) |
| Synchronous LLM calls | four POSTs return `{id, response_text}` inline (c171:302–315) | timeouts, idempotency, what is saved if the connection drops (q:93 still open since 11 Nov); the same job pattern as summaries would remove the open wallet |
| Job without status | a pending summary is simply absent from the list; a failed one never appears (q:95 answer) | a `status` on summaries and on any new job |
| Problem summary | nothing | `GET /ops/summary` (role-gated): empty answers by model and question, unanalysed answers, cost this month (B-19) |
| Error shape | "standard" codes (c171:267–271); the not-owner error is "не 2xx и не 403" with text `you is not question owner` (q:90, q:108) | documented 404/422 bodies; **never 401/403 for a foreign id** (both frontends sign the user out) |
| Web search on or off | not shown | per-response `web_search` boolean; it triples the bill and decides whether sources are legally needed (team-backend §4) |

---

## 9. Security: scoping (J5)

**What the contract says about scoping: nothing.** No sentence in c171:1–1142 says that a route returns only the caller's company's rows, or what happens on another company's id. What is known comes from backend answers, each dated:

- q:85 (11 Nov 2026): `GET /suggested_offerings` without `air_place_id` → 500 or 404; the param is "строгий".
- q:90 (11 Nov 2026): editing is allowed only on own questions; a foreign question returns an ordinary error, not 2xx and not 403, text `you is not question owner`.
- q:125 (30 Nov 2026): `GET /facts` returns everything by company by default; `?air_place_id=` filters.
- q:88 (asked 11 Nov 2026: are `/responses`, `continue_chat`, `why_because`, `/summaries`, `/web_offerings`, `/tags` limited to the user's company?) and q:89 (CSRF skipped and Bearer checked on the new POST controllers) — **no answer recorded**.
- B-7 (map): are `/points` and `/questions` company-scoped — open.
- "В октябре такая утечка была записана" (Хакатон §4, 1 Dec 2026; jury-business line 79). The jury notes "we did not verify it" (jury G.2). Treat as a dated claim, not a fact.

**How a company is reached from each table** (the chain that any scoping check must walk):

```
company_id ── air_places (c171:95)
               ├── air_offerings.air_place_id (86)
               │     └── air_questions.air_offering_id  ← NULLABLE (127)
               │           ├── air_responses.air_question_id ← NULLABLE (141)
               │           │     ├── air_mentions.air_response_id (80)
               │           │     ├── air_findings.air_response_id (58)
               │           │     └── air_responses.base_air_response_id (151) → chain of follow-ups
               │           └── air_summaries.air_question_id (168)
               ├── air_matches.air_place_id (71) → air_recognizeds (shared names)
               ├── air_facts.air_place_id (50) → air_fact_checkings.air_fact_id (40) → air_responses
               ├── air_points.air_place_id ← NULLABLE (107): landmarks belong to no company
               ├── air_suggested_offerings.air_place_id (158)
               └── air_web_offerings.air_place_id (188)
```

Two nullable links mean orphan rows: a question with `air_offering_id: null` and a response with `air_question_id: null` (an offering-button answer has `air_offering_id` instead, c171:153) belong to no company by the chain. `air_responses.air_offering_id` is a second path (c171:153) that must be checked too.

**Routes where a foreign id must return 404 (or 422), and what is at stake** — every one takes an id the caller can type:

| Route | Id the caller supplies | If unscoped |
|---|---|---|
| `GET /analytics_data?air_place_id&air_question_id&air_llm_id` (c171:197) | place + question of possibly different companies | another company's mention counts; the mock 404s on a mismatch, the contract is silent |
| `GET /analytics_data/:id` (198) | any response id | full answer text, mentions and the question of another company |
| `GET /responses?air_question_id=` / `?air_offering_id=` (251, 606–608) | question or offering | the whole answer history of another company |
| `POST /responses/:id/continue_chat` (252) | any response id | **spends money** on a foreign chain and writes into the other company's history |
| `POST /responses/why_because` (253) | question id | money + data |
| `POST /responses/existing_offering`, `weighted_offering` (254–255) | offering id | money + data |
| `GET/POST /summaries` (259–260) | question id | money (POST) + text (GET) |
| `GET /suggested_offerings`, `GET /web_offerings` (257, 264) | place id | another company's findings and website analysis |
| `GET /facts?air_place_id=`, `POST /facts {air_place_id}` (209–210, 283) | place id | POST creates a fact on a foreign place and **triggers one LLM call per active model** that the other company then sees |
| `PATCH /fact_checkings/:id` (206) | check id | a verdict written into another company's data |
| `POST /offerings {air_place_id}`, `POST /questions {air_offering_id}` (221, 243, 287, 297) | place / offering id | a question created under another company's offering joins their **nightly run**: recurring cost and a foreign row in their charts |
| `PATCH /questions/:id {air_offering_id}` (247) | offering id | moving a question across companies |
| `GET /points` (231) | — | returns client points with `place{company_id}` (c171:574): are other companies' points returned? (B-7) |
| `GET /questions` (242) | — | `own: false` rows exist (c171:697, 708): colleagues', admin's, or other companies' (B-7) |

**What the jury asked for before the first paid account (J5, jury G.2; team-backend plan week 1, 0.5 day):** an automatic foreign-id test in the backend's suite — two companies, every route above called with company B's ids under company A's token, expected 404 (or 422 with a body), never 200, never 401/403, and for the POSTs: no LLM call made and no row written. The test must include the two nullable chains (a question without an offering; a response reached by `air_offering_id` only) and `base_air_response_id` chains (a follow-up whose root belongs to another company).

Other security notes from the text: the JWT is 7-day, HS256, delivered in a URL (c171:11); no refresh; no revocation route; `scp: "user"` for everyone; `/users/sign_out` is a form POST without a CSRF token (c171:21–25; B-10); whether the new POST controllers skip CSRF and check Bearer like the rest is q:89, unanswered.

---

## 10. Inconsistencies in 1.7.1 (text vs text, text vs schema)

Carried from earlier versions unless marked new. None blocks the frontends today; each one costs a question or an assumption.

1. **Path prefix**: auth section says `/api/ai-connect/v1/…` (c171:15); routes and the allowed prefix say `/api/air/v1/…` (c171:6, 197–264). Since 1.1.0 (q:99).
2. **`website_url` has no column**: not in `air_places` (c171:90–96), but a param (c171:293) and in samples (c171:579, 601). Since 1.5.0 (q:97).
3. **Tags have no join table**: `air_tags` (c171:175–179) and `tags[]` inside questions (c171:680–688), no `air_questions_tags`. Tag 1 is "Ru" in the questions sample (c171:685) and "long" in `/tags` (c171:904). q:99.
4. **`category` list incomplete**: c171:666–671 lists five values; `summary` appears at c171:891 and `fact_knowledge` at c171:369 and five more places. B-2, q:120.
5. **`analytics_data/:id` sample**: `question.air_point_id: 1` but `point.id: 2` (c171:1112, 1115); question `id: 5` carries question 1's text (c171:1109, 1139). q:113, B-6.
6. **`/points` sample**: `"Wolk caffee"` (c171:587) vs `"Wolk coffee"` (c171:577); coordinates 42.78 / 24.55 (c171:569–570) are not London. q:122.
7. **Model id 3** answers at c171:640 (and 4, 5 in fact checks, c171:403, 425) while `/llms` lists only 1 and 2 (c171:512–526). B-5.
8. **Fact check 11**: `approved` 19 ms after the answer, `user_id 42` (c171:370, 374–376). Backend: "какой-то глюк" (q:133, 30 Nov 2026).
9. **`air_offering_id` on question answers**: row 88 has `7`, rows 89/90 `null` for the same question (c171:617, 628, 639); follow-up 97 has `57` (c171:661). q:118.
10. **Geo question row lacks `created_at`/`updated_at`** (c171:704–735) and is indented differently. q:112, q:122.
11. **`facts:` block is plural** (c171:280) where the others are singular (`offering:`, `place:`, `question:`, c171:285–295); answered: body key `fact` (q:124).
12. **`from`/`to` on summaries always null** (c171:170–171, 881, 893). q:104.
13. **Fact-check request text is Russian** (c171:371 and five repeats) although the backend appends an English requirement to every request (owner, 1 Dec 2026); the samples predate that or do not show it.
14. **`own` has no column** (c171:122–129 vs c171:679); it is derived from `user_id` (q:90 answer).
15. **`status` of fact checks is not enumerated**: `approved`/`rejected` in params (c171:322), `received` in the sample (c171:396), `requested` only in an answer (q:127).
16. **lat/lng are strings** (c171:569–570, 721–722) for `decimal` columns (c171:108–109).
17. **Scaffold routes** `GET …/new` and `GET …/:id/edit` for facts, offerings, places, questions (c171:211–212, 222–223, 235–236, 244–245) have no JSON purpose; q:132.
18. **`GET /responses` with neither or both params** (c171:608 says one is required): the result is not stated (q:119).
19. **`analytics_data` requires `air_llm_id`** (c171:278): no way to ask for all models in one call; a chart page makes Q × M requests.
20. **The schema still shows no indexes or uniqueness** (c171:27–193): a duplicate `air_matches` row double-counts mentions (`schema.md`).

---

## 11. Growth problems: lists fetched whole

| List | How it is read | Growth | Effect |
|---|---|---|---|
| `GET /responses?air_question_id=` (c171:606–665) | all answers of the question, full `request_text` and `response_text`, follow-ups included; no paging, no `from`/`to`, no `air_llm_id` filter, no fields selection | one row per model per night per question: 5 rows/night → ~150/month → ~1,800/year per question; sample rows are 349–7,146 characters, median 1,506 (measured on the contract samples, team-backend §4) | AI check reads it on every answer window, every "why", every "Check for the reply" and every 2 minutes for 30 minutes after a dropped follow-up (q:102); the map reads it per landmark × question on every click (B-8). A year of one question is on the order of 2–3 MB per call (1,800 × ~1.5 KB, estimate) |
| `GET /summaries?air_question_id=` (c171:874–896) | every summary with its full nested answer | one per request by the owner | the frontend wants only the newest ready one (q:102) |
| `GET /fact_checkings` (c171:354–488) | every check of the company with nested full answers; no `?air_fact_id=` documented | facts × active models × (rounds, once re-ask exists) | one page load reads every answer ever given about every fact |
| `GET /questions`, `GET /points`, `GET /facts`, `GET /suggested_offerings`, `GET /web_offerings` | whole lists | small today (76 questions, 17 landmarks); `/points` will grow to 50+ landmarks (№5) and every client business | fine for now; `/questions` without `?air_point_id=` makes the map filter client-side (№4) |
| `GET /analytics_data` | one call per (place, question, model) | Q × M calls per chart; 34 active questions × 5 models = 170 calls for a full chart page | no "all models" or "all questions" form |
| `GET /analytics_data/:id` | one call per answer to learn who was named | the map's N+1 (TZ t:1216): a landmark over 30 days ≈ 1 + 6 + 96 calls (B-8) | city-wide numbers are impossible without №3 |
| Nightly cost | invisible | 42 paused questions would multiply the bill by 76/34 = 2.24 (team-backend §4, estimate) | no ledger, no cap (H67) |

What the frontends asked for, in order of pain: `GET /responses?air_question_id=&from=&to=&air_llm_id=&category=` (№4, q:102, B-8); `GET /questions?air_point_id=` (№4); `GET /summaries/:id` or a list without texts (q:102); `GET /fact_checkings?air_fact_id=`; aggregates (№3). No caching headers (`ETag`, `Cache-Control`) are mentioned anywhere in the contract (not verified on the live server).

---

## 12. Gap index: one line per gap, who asked, where it would go

| # | Gap | Asked as | 1.8.0 proposal (team-backend §3, 30 Nov) | Unlocks (43-ideas / H) |
|---|---|---|---|---|
| G1 | status / error_code / extracted on responses | B-3, B-15, B-20, q:127 | `responses[].status, error_code, extracted` | honest fractions; H65 |
| G2 | requested_model / served_model / web_search | №9, H66 | `responses[].requested_model, served_model, web_search` | 22 (model line), before/after; H2, H39 |
| G3 | llm life cycle | B-5, H66 | `llms[].label, active, retires_on, replaced_by, code` | 22 |
| G4 | filters on lists | №4, q:102, B-8 | `GET /questions?air_point_id=`, `GET /responses?…&from=&to=` | every map click, 21 |
| G5 | public order → payment → report | H68, H69, jury A.5 | `POST /public/orders`, `POST /public/stripe_events`, `GET /public/reports/:token` | 31, 34; H1, H2 |
| G6 | cookie-free public map | №6, H71 | `GET /public/map/anchors.json`, `/anchors/:id.json` (numbers and names only) | 10, 11, 12, 13, 14 |
| G7 | aggregates, run date/kind | №3, B-19 | nightly static snapshots; `air_runs` | 10–15; H72 |
| G8 | coordinates of named places | №1 | fields on `air_recognizeds` (OGL food register as geocoder, jury G.6) | 1–9 |
| G9 | sources | №14, B-4, H74 | `air_citations`; first: read 20 `response_json` rows | 16, 17, 18 |
| G10 | neutral fact kind | J4, q:137 | a `kind` on facts, a second prompt, excluded from map counts | 24, 25, 26; H2 |
| G11 | re-ask with rounds | q:136, q:128 | `POST /facts/:id/recheck`, `round` on checks | 19, 20, 23 |
| G12 | fact failure status, models to be asked | q:138, q:126 | enumerated `status` incl. `failed`; `error_code` | facts page honesty |
| G13 | cost ledger and cap | H67 | per-response tokens/cost; `GET /ops/summary` | 37, 38, 39 |
| G14 | role claim | B-18 | `air_jwt` `role: owner / client / partner` | 34; service panel; H77 |
| G15 | foreign-id scoping proven | J5, q:88, q:89, B-7 | automatic test; 404/422 never 401/403 | any paid account |
| G16 | GSS code, slugs, point codes | B-16, B-13, B-11 | one migration before public links | 13 (33 boroughs) |
| G17 | hidden / is_client on points | №15, jury A.4 | fields on `air_points` | 10 (public map) |
| G18 | quote_status / negative_mention | №12 | moderation fields and log | public quotes, 11 |
| G19 | language on questions/answers | №2, B-1 | `language` field | 27, 28 |
| G20 | geo question over the API | №11, q:109 | `air_point_id` in POST/PATCH question | admin without the backend |
| G21 | async for the four synchronous LLM POSTs | q:93 | job pattern as summaries, with `status` | closes an open wallet |
| G22 | structured owner facts on places | team-backend §5 | postcode, hours, phone, claims; Google place id only | H1 report, 24–26 |
| G23 | season windows on questions | H76 | `active_from`/`active_to` | 23 |
| G24 | Monday email / notifications | H73, strategy §5 | consent + schedule fields (PECR) | 32, 33 |

---

## Sources

- Contract 1.7.1: `/Users/hereiam/dev/AICONNECT/ai-connect/zeroeight-api-air-v1-contract-1.7.1-202611301500.txt` (30 Nov 2026).
- Backend answers and open questions: `/Users/hereiam/dev/AICONNECT/docs/backend-questions-1.5.0.md` (11 Nov – 1 Dec 2026).
- TZ §15 requests №1–18: `/Users/hereiam/dev/AICONNECT/ai-connect/London-Through-AI-Eyes-TZ.md` (18 Nov 2026).
- Map backend questions B-1…B-20: `/Users/hereiam/dev/AICONNECT/london/docs/L-1-spec.md` §10, `L-2-spec.md` §10, `L-2c-spec.md` §12; `L-2e-spec.md` §10, §12 (2 Dec 2026); `/Users/hereiam/dev/AICONNECT/london/README.md` "Known gaps".
- December plan and 1.8.0 proposal: `/Users/hereiam/dev/AICONNECT/docs/hackathon-2026-12-01/team-backend-december.md` (30 Nov – 1 Dec 2026); jury: `jury-feasibility.md`, `jury-business.md`; owner decisions §6 and plan §4: `Хакатон-2026-12-01.md` (1 Dec 2026).
- Facts strategy: `/Users/hereiam/dev/AICONNECT/docs/design-facts-55-49/strategy.md` (1 Dec 2026).
- Schema check: `/Users/hereiam/dev/AICONNECT/docs/schema.md` (contract 1.2.0, Oct 2026).
- 43 frontend ideas: `/Users/hereiam/dev/AICONNECT/docs/hackathon-backend-2026-12-02/input-43-ideas-after-backend.md`.
- Mock shapes only: `/Users/hereiam/dev/AICONNECT/mock/server.js` lines 1518–1906 (not edited).
- Model dates (gpt-5 off 11 Dec 2026, gpt-4o snapshots 14 Jan 2027) and Google Places storage rule: verified 30 Nov 2026 per `team-backend-december.md` §0, §5, §8; not re-verified today.
- JWT claims: decoded locally from the sample at c171:11 (2 Dec 2026).
