Superseded by [contract-functions-1.2.0.md](contract-functions-1.2.0.md) (contract 1.2.0).

# Contract 1.1.0, function by function — deployed build 55555

Checked on 20 Oct 2026 against the files served by https://staging-ze.website/ai-connect/ (downloaded 11:03 UTC; byte-identical to `ai-connect/` in this repo and to `55555.zip`). Line numbers refer to those files. Dynamic evidence: the full suite (235 tests: unit, api, e2e, contract, fuzz) run with `FRONT_DIR` pointing at the downloaded files — 235 pass.

| # | Function (contract) | Status | Evidence |
|---|---|---|---|
| F01 | Frontend lives under `/ai-connect/` | MATCH | index.html: `/ai-connect/styles.css`, `/ai-connect/app.js`; routes app.js:14-20 |
| F02 | No interception of other requests | MATCH | no service worker / XHR / PerformanceObserver / beacon; only `fetch` in api.js:30 |
| F03 | Requests only to `/api/air/v1/` and `/ai-connect/` | MATCH | api.js:3; favicon `data:,`; sign-in/out URLs are the contract's own |
| F04 | Nothing stored but the JWT cookie | MATCH | auth.js:20,24 only `air_jwt`; no storage APIs anywhere |
| F05 | Arrival at `/ai-connect/authorized?token=` | MATCH | app.js:53,73 |
| F06 | JWT saved in cookie, used for all requests | MATCH | auth.js:20; api.js:18-25 reads it per request |
| F07 | `Authorization: Bearer <JWT>` on every API request | MATCH | api.js:25; no token → no request, sign-in screen |
| F08 | Link `/users/sign_in` when token missing/invalid | MATCH | app.js:187; 401/403/redirect → api.js:44-58 |
| F09 | Sign-out form exactly as given | MATCH | app.js:107-114: post, `/users/sign_out`, `_method=delete` autocomplete=off, "Sign out" |
| F10 | `GET /llms` | MATCH | app.js:524 |
| F11 | `GET /offerings` | MATCH | app.js:275 (no undocumented params; client-side filter by `air_place_id`) |
| F12 | `POST /offerings` | MATCH | app.js:330 |
| F13 | `PATCH /offerings/:id` | MATCH | app.js:339 (PATCH; PUT equally allowed) |
| F14 | `DELETE /offerings/:id` | MATCH | app.js:334 |
| F15 | `GET /places` | MATCH | app.js:196 |
| F16 | `POST /places` | MATCH | app.js:242 |
| F17 | `GET /places/:id` | MATCH | app.js:274; 404 there → "Hotel not found" (app.js:156) |
| F18 | `GET /questions` | MATCH | app.js:523; grouped by `air_offering_id` + `active` client-side |
| F19 | `GET /analytics_data.json` with 3 required params | MATCH | app.js:619 |
| F20 | `GET /analytics_data/:id.json` | MATCH | app.js:785, id = clicked point's id |
| F21 | Unneeded routes not called (new/edit/show, PUT, places PATCH/DELETE, questions/:id) | MATCH | no such calls in app.js |
| F22 | analytics_data only with all three params | MATCH | app.js: request skipped until offering, question and llm are selected |
| F23 | offering body: `title` + `air_place_id` | MATCH | app.js:330,339 |
| F24 | place body: `title`, `category: "hotel"`, `notes` | MATCH | app.js:242; blank title never sent |
| F25 | llms fields id/active/model/provider | MATCH | reads exactly these |
| F26 | offerings fields | MATCH | reads id/air_place_id/title |
| F27 | places fields | MATCH | reads id/title |
| F28 | questions fields | MATCH | reads id/active/air_offering_id/text |
| F29 | points: id/created_at/mentions_count/min_position (nullable) | MATCH | sample id 7 drawn as "named, no position" |
| F30 | show: mentions[] position/context/recognized | MATCH | popup list in position order |
| F31 | show: question.text | MATCH | popup heading from the response |
| F32 | show: response_text as text | MATCH | text nodes only; null → "The answer text is not available" |
| F33 | `/ai-connect/analytics`: switches + dynamic chart | MATCH | hotel select is the documented owner addition |
| F34 | Question set per llm × offering | MATCH (as far as the schema allows) | questions filtered per offering; no `air_llm_id` exists on questions — README question 3 |
| F35 | Exact analytics query on the selected buttons | MATCH | `air_place_id=&air_question_id=&air_llm_id=` |
| F36 | Points drawn as the chart | MATCH | SVG chart; empty → notice |
| F37 | Click on a point → `analytics_data/<id>.json` | MATCH | no detail request before a click |
| F38 | Extended data in a popup | MATCH | native `<dialog>`, `showModal`, closable |
| F39 | Standard status codes | MATCH | 2xx ok; 3xx never followed (= rejected token); 401/403 sign-in; 404 /places/:id not found; 422 message; else "Couldn't load this. Try again" |
| F40 | Schema facts (integer ids, nullable fields) | MATCH | integer-id guards app.js:66,171,282,331; null position → "–" |

Result: 40 MATCH, 0 deviations in the frontend.

What stops the product end to end is on the backend / deploy side (observed on staging, 19–20 Oct 2026): `POST /offerings` → 500 for valid bodies; `GET /analytics_data.json` → 500 for any params; `/questions` and `/analytics_data/:id` not scoped to the company; no SPA fallback for `/ai-connect/hotels/:id/offers` on reload; no CSP / Referrer-Policy headers on `/ai-connect/`.
