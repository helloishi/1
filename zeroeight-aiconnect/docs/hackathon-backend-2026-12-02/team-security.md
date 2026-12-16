# Team SECURITY: security, law, data protection: backend ideas (2 Dec 2026)

Written for the backend hackathon on 2 Dec 2026. These are proposals: what the backend builds is the backend's decision. Every legal reason carries a source with the date we read it. Anything we did not read is marked **not verified**. The lawyer questions (TZ decision 27, still open) stay with the lawyer. Nothing here is legal advice.

`c171:NNN` = line of `ai-connect/zeroeight-api-air-v1-contract-1.7.1-202611301500.txt`. `q:NNN` = `docs/backend-questions-1.5.0.md`. `№N` = TZ §15. `B-N` = map spec questions. `43: N` = `input-43-ideas-after-backend.md`. `H/J` = hackathon 1 Dec 2026.

## 0. What we start from (established, dated)

- **The contract says nothing about scoping.** No line in c171:1–1142 says that a route returns only the caller's company's rows (context-contract §9). q:88 (are `/responses`, `continue_chat`, `why_because`, `/summaries`, `/web_offerings`, `/tags` company-scoped?) has had no answer since 11 Nov. q:89 (CSRF and Bearer on the new POSTs) has no answer either. B-7 (`/points`, `/questions`) is open too. An October cross-company leak is recorded in the hackathon document of 1 Dec. We have **not reproduced it**.
- **The JWT** (decoded from c171:11) is HS256 with a 7-day life. It carries `sub`, `scp:"user"` and `aud:null`, and has no `role` and no `company_id`. It arrives **in a URL query string** (`/ai-connect/authorized?token=…`). There is no refresh and no revocation.
- **Status codes:** only "standard" (c171:267–271). A foreign question gives "not 2xx and not 403" (q:90, 11 Nov). The frontends sign the user out on 401/403, so ownership errors must not use them (q:108, q:138).
- **`/points` returns a client's own point with `place.company_id`** (c171:571–580). Any public file must filter it out (jury-feasibility A.4, 1 Dec).
- **Columns that never leave the database today:** `error_text`, `request_json`, `response_json` (c171:145–148). These can hold provider error bodies and full prompts.
- **The API sets a `visit_uuid` cookie and a second HttpOnly cookie** on API responses (staging Network snapshot, 24 Nov 2026, context-data §2).
- **No public routes exist** in 1.7.1 (TZ №6). No public text is allowed before №12 (quote status) and №14 (sources) exist, plus a lawyer (TZ §18.11.1, decision 27).
- **The backend reads owners' websites** (owner, 14 Nov; `web_offerings`, q:98, q:106). That makes it a server that fetches URLs typed by users.
- **DeepSeek:** its terms put personal-data duties on us, and the international-transfer question is open, so it stays out of client reports (jury-feasibility B, 1 Dec). **Gemini** grounded results may not be cached, resold or analysed (same source). **xAI terms**: 403 to us, not verified.
- **Anthropic Commercial Terms D.3:** we must tell users that factual assertions in outputs should not be relied on without independent checking (jury-feasibility B, checked 1 Dec 2026).
- **December backend capacity is about 10.5 days and already fully planned** (team-backend-december §2). J5 (0.5 d) is in week 1. Anything else from this list that goes into December displaces something. The cut rule in that plan is "drop public snapshots, not the paid report".

## 1. Owner's note tonight: "just say how many businesses are near, restaurants, cafés and so on"

The owner doubts the hotel and Airbnb numbers. He is right to. Our "nearby" counts on the map come from the Food Standards Agency register (L-2d §159, `src/copy/en.ts:469` `stay: 'Hotels and B&Bs'`). Only businesses that sell or handle food have to register: "Anyone who sells, cooks, stores, handles, prepares, or distributes food must register" (gov.uk, page updated 25 Jun 2026, read 2 Dec 2026). So a hotel, aparthotel or serviced flat that serves no food is not on the register. The "Hotels and B&Bs" figure therefore undercounts places to stay by an amount nobody knows. No figure for short lets is legal and reliable for us: booking platforms are off limits (hard rule), and we did not find an open UK register of short lets (**not verified**).

**Proposal (honesty, fits the owner's words):** count only what the register really covers, which is restaurants, cafés and takeaways, pubs and bars, and food shops. Drop the "stay" group from every count, and say where the figure comes from. On the map this is a **frontend** change (drop `stay` from the town-centre facts line and the methodology sentence; L-2d §213, §235). The owner decides. On the backend it matters only if the backend ever serves area counts (the paid report "N businesses near you", 43: 5–6). See SECURITY-15.

## 2. Ideas

Effort is in backend days. Estimates are made by analogy with the backend's own December plan (J5 foreign-id test 0.5 d, role flag 0.5 d, H71 namespace 0.5 d, H67 ledger 1 d; team-backend-december §2), counting the routes and tables touched. They are not measured.

### SECURITY-1. J5: tenant isolation, written down and tested
- **Builds:** (a) A single scoping layer, for example a `Current.company` plus a policy per model, that resolves every id through the chain to `air_places.company_id` (context-contract §9 diagram). It covers the two nullable links (`air_questions.air_offering_id`, `air_responses.air_question_id`), the second path `air_responses.air_offering_id` and the `base_air_response_id` chains. (b) The rule "scope check before any LLM call or row write". (c) A request spec with two companies that calls all 53 routes (c171:196–264) with company B's ids under A's token. (d) One paragraph in contract 1.8.0, "Scoping", listing per route what a foreign id returns.
- **Shape:** contract text: `Every route returns only rows whose place belongs to the caller's company. Landmarks (air_points.air_place_id = null) are shared read-only. A foreign or unknown id returns 404 {error:{code:"not_found"}}; no LLM call, no write.` Test matrix columns: route, id kind, expected status, `llm_calls == 0`, `rows_written == 0`.
- **Unlocks:** the first paid account (Хакатон §3 item 3), H68/P-4, H77, 43: 31, 34, 10 (public map), B-7, q:88, q:110. MONEY-14 builds the same test for the public routes.
- **Value:** honesty and money. No paid report or partner link before this (jury-feasibility G.2, jury-business l.79). A foreign `POST /questions` would join another company's nightly run, which means recurring cost.
- **Effort:** 0.5 d for the test (as in the plan) plus 0.5–1 d if the test finds gaps (counted on 14 id-taking routes in context-contract §9).
- **Deps:** none. Do it first.
- **Risks:** UK GDPR Art. 32 (security of processing). A leak of answer texts and owners' facts is a personal-data breach whenever a sole trader is identifiable. OWASP API1:2023 "Broken Object Level Authorization" is the top API risk (read 2 Dec 2026).
- **Evidence:** c171:11, 95, 127, 141, 151, 153, 571–580; q:88, q:90, q:110 (11 Nov); jury-feasibility G.2 (1 Dec); OWASP API Top 10 2023 (read 2 Dec 2026). The October leak: not verified.
- **When:** Dec week 1 (already in the plan).

### SECURITY-2. One error body, and ownership errors that never sign the user out
- **Builds:** A single `rescue_from` mapping: 401 only for a missing or invalid token. 404 for a foreign or unknown id. 422 for validation, with field errors. 429 for limits. 503 for a provider failure, with a short `error_code` and never the provider's text. Closes q:87, q:108, q:138 (foreign fact → 422/404, not 403).
- **Shape:** `{ "error": { "code": "not_found|invalid|rate_limited|provider_failed|forbidden_role", "message": "short English text", "fields": {"title": ["can't be blank"]}, "request_id": "uuid" } }`. Use `forbidden_role` (403) only for role gates (SECURITY-3), never for ownership.
- **Unlocks:** honest error states in chat, why, summaries and facts (H68, 43: 31); the frontends stop logging people out on a foreign id.
- **Value:** honesty and state. It also stops leaking whether an id exists (404 for both foreign and unknown).
- **Effort:** 0.5 d (one concern, about 8 controllers).
- **Deps:** none; best together with SECURITY-1.
- **Risks:** none legal. Never echo `error_text` from providers to the browser: it can carry account details or a prompt.
- **Evidence:** c171:267–271; q:87, q:90, q:108 (11–14 Nov), q:138 (1 Dec).
- **When:** Dec week 1.

### SECURITY-3. Roles and company in the token, enforced on the server
- **Builds:** Claims `role` (`owner|client|partner|admin`) and `cid` (company id) in `air_jwt`, plus `aud: "air"`. A server-side gate on `/ops/*`, the map's service panel data and any partner route. The frontend only hides; the server refuses. Optionally `GET /api/air/v1/me` → `{user_id, company_id, role}` so the frontends never decode tokens.
- **Shape:** JWT `{jti, sub, scp:"user", aud:"air", role:"client", cid:24, iat, exp}`. `GET /me` → `{"id":4,"company_id":24,"role":"client"}`. Role-gated routes answer 403 `forbidden_role`.
- **Unlocks:** B-18, P-7, the service panel "only us" (L-2c Q-10), the partner role (43: 34; H77, GROWTH-7, PLATFORM-12), `/ops/summary` (B-19, P-6).
- **Value:** clients and state. Agencies are a sales channel, and their role needs least privilege.
- **Effort:** 0.5 d for claim and gate (plan figure) plus 0.25 d for `/me`.
- **Deps:** SECURITY-1.
- **Risks:** a role in a 7-day token cannot be withdrawn quickly; see SECURITY-4. A partner seeing an end client's data needs that client's consent (GROWTH-7).
- **Evidence:** c171:11 (decoded payload), B-18 (L-2c §12), team-backend-december §3 P-7; OWASP API5:2023 "Broken Function Level Authorization" (read 2 Dec 2026).
- **When:** Dec week 3 (plan slot "role flag 0.5"), or January.

### SECURITY-4. Token out of the URL, shorter life, revocation
- **Builds:** (a) Replace `/ai-connect/authorized?token=<JWT>` with a one-time code: `?code=<random, 60 s, single use>` and `POST /api/air/v1/session/exchange {code}`, which sets `air_jwt` as `HttpOnly; Secure; SameSite=Lax`. (b) Token life from 7 days down to 24 h with silent re-issue on activity (number for the backend to choose). (c) A `jti` denylist on sign-out and on role change. (d) Answer B-10: sign-out works from a static page.
- **Shape:** `POST /session/exchange {code}` → 204 plus Set-Cookie. `DELETE /session` → 204 and adds the `jti` to the denylist. Contract line 7 is unchanged: still only the `air_jwt` cookie in the browser.
- **Unlocks:** B-9, B-10, q:89; safe partner links; a sign-out that really signs out.
- **Value:** state and trust. A token in a URL lands in browser history, server and proxy logs and `Referer` headers. That is an observation from c171:11, not a measured incident.
- **Effort:** 1 d (exchange route, cookie flags, denylist table, Devise hook). Estimate.
- **Deps:** the Devise and JWT setup on the core (outside this contract); SECURITY-3 if roles change.
- **Risks:** PECR. The `air_jwt` cookie is "strictly necessary" for authentication, so it is exempt from consent (ICO exceptions page, read 2 Dec 2026). If the cookie becomes `HttpOnly`, the frontend can no longer read it, and the map's `src/auth/token.ts` reads `.cookie` today. That frontend change has to be agreed, and the Bearer header then becomes cookie auth plus a CSRF rule.
- **Evidence:** c171:7, 10–12, 21–25; B-9, B-10 (L-1 §10); ICO "What are the exceptions?" (read 2 Dec 2026).
- **When:** January (the December plan is full).

### SECURITY-5. Rate limits and spend guards on every call that pays a provider
- **Builds:** `Rack::Attack` (or equivalent) throttles per user and per company on the POSTs that call an LLM: `continue_chat`, `why_because`, `existing_offering`, `weighted_offering`, `POST /summaries`, `POST /facts`, later the public order and free-teaser routes. Plus one running summary per question (q:103), an `Idempotency-Key` header on paid POSTs (q:93 duplicates), a per-company monthly cap that shares H67's ledger, and a light per-IP limit on the future public routes (B-8: does 60 GET/min/IP apply to JWT calls?).
- **Shape:** `429 {error:{code:"rate_limited", retry_after_s:60, scope:"company_month|user_minute|question_running"}}` plus a `Retry-After` header. Request header `Idempotency-Key: <uuid>`, where the same key within 24 h returns the first result. Config (backend's numbers): `limits: {llm_post_per_user_minute, llm_post_per_company_day, summaries_running_per_question: 1}`.
- **Unlocks:** 43: 37, 38; H67; MONEY-9 (free teaser); public order routes (P-4); q:93, q:103, B-8.
- **Value:** money. One leaked token or one script must not spend the month's budget, and nights cost $2.44–7.56 at estimated prices (team-backend §4, 30 Nov, an estimate).
- **Effort:** 0.5–1 d (gem plus config plus idempotency table).
- **Deps:** H67 ledger for the company cap; SECURITY-2 for the 429 body.
- **Risks:** limits set too low block a real owner during a demo, so start loose and log. OWASP API4 and API6:2023 (unrestricted resource consumption, sensitive business flows), read 2 Dec 2026.
- **Evidence:** c171:300–319 (synchronous LLM routes, no timeout or limit), q:93, q:103 (14 Nov), B-8, OWASP API Top 10 2023.
- **When:** Dec week 1–2, with H67 (share the day).

### SECURITY-6. Safe website reading: SSRF guard and treating site text as data
- **Builds:** For every server-side fetch of a user-typed URL (`website_url` → `web_offerings`, PLATFORM-6 site facts, FACTS-13, the H68 order form `website_url`): https only (already, q:97); resolve DNS and refuse private, loopback, link-local and cloud-metadata ranges, also after redirects; at most 3 redirects; size and time caps; no cookies or auth sent; honour `robots.txt`; record a fetch log row. Site text goes to the LLM inside a clearly delimited data block with an instruction that it is untrusted content, and outputs are never used as instructions (prompt-injection hygiene).
- **Shape:** table `air_site_fetches {air_place_id, url, final_url, status (ok|blocked_private|robots_disallow|too_large|timeout|http_error), http_status, bytes, fetched_at}`. API (closes q:106): `web_offerings` list gains `fetch: {status, fetched_at}` so "not read yet / nothing found / site failed / robots disallowed" can be told apart.
- **Unlocks:** q:106, 43: 17, 18; H22, H74; PLATFORM-6, FACTS-13.
- **Value:** state and honesty. A fetcher that follows any URL can be pointed at internal services. "Robots disallowed → we did not read it" is the legal line (hard rule: no scraping of sites that forbid it).
- **Effort:** 1 d (a guarded HTTP client used by all fetchers, plus the table). Estimate.
- **Deps:** knowledge of where the backend's site reader lives (q:98: "experimental", started by hand).
- **Risks:** OWASP API7:2023 "Server Side Request Forgery" and API10 "Unsafe Consumption of APIs" (read 2 Dec 2026). Site text may contain staff names; see SECURITY-8.
- **Evidence:** q:97, q:98 (11 Nov), owner 14 Nov, q:106 (open), c171:181–193, 926; OWASP API Top 10 2023.
- **When:** Dec week 2 if the site reader is live for clients, otherwise January.

### SECURITY-7. Logging without personal data or secrets
- **Builds:** `filter_parameters` for `token`, `code`, `air_jwt`, `authorization`, `email`, `password`, `response_text`, `request_text`, `facts_json`, `comment`; strip the `token` query from access logs (until SECURITY-4); JSON logs with `request_id`, `user_id`, `company_id`, route and status only; provider errors kept in `error_text` with a short `error_code` exposed; logs kept for N days (backend chooses, for example 30); no answer texts in error trackers.
- **Shape:** no API change. Log line fields: `{ts, request_id, user_id, company_id, method, route_name, status, ms, llm_calls, error_code}`. `request_id` is returned in the error body (SECURITY-2) so a client can report it.
- **Unlocks:** safe support ("send us the request id"); a DPIA claim we can actually make (SECURITY-13).
- **Value:** state and law. Logs are often the forgotten copy of personal data.
- **Effort:** 0.5 d.
- **Deps:** none.
- **Risks:** UK GDPR data minimisation and storage limitation (ICO storage-limitation guidance, read 2 Dec 2026: "establish and document standard retention periods"; offline is not deletion).
- **Evidence:** c171:11 (token in URL), c171:145 (`error_text`); ICO storage limitation (read 2 Dec 2026).
- **When:** Dec week 1 (fits in the margin of H65, which already touches error handling).

### SECURITY-8. Personal names in AI answers: flag, never extract, never publish
- **Builds:** A pass at extraction time that flags person names in `response_text` (staff, chefs, owners, reviewers; a model or NER classifier, the backend's choice). Persons are never created as `air_recognizeds`. The flag `contains_person_name` and `claim_categories` += `person_name` (TZ №12) go on the response. Every public or export serializer redacts or withholds such text. The owner's private view keeps it, because it is their own business, and labels it.
- **Shape:** `air_responses.contains_person_name boolean`, `person_spans jsonb [{start, end}]` (offsets, not the names). Public and CSV serializers return `text: null, text_withheld: true` when true. Admin queue `GET /ops/quotes?flag=person_name` (role admin).
- **Unlocks:** №12 (part), E-4 public Replay and quotes, 43: 10, 15, 34 (CSV); TZ lawyer question 4 (lawful basis for names in AI answers).
- **Value:** honesty and law. AI answers about cafés routinely name chefs and owners (observed in samples? **not verified**, so test on 100 saved answers first).
- **Effort:** 1–1.5 d (classifier call in the existing extraction job plus 2 columns plus serializer rule). Estimate.
- **Deps:** extraction job (exists); TZ №12 fields; the lawyer for whether names may be shown at all.
- **Risks:** UK GDPR. A named individual in an answer we store and publish is personal data, and "invisible processing" plus "innovative technology" are two ICO DPIA factors (ICO "When do we need to do a DPIA?", read 2 Dec 2026: "a combination of two of these factors indicates the need for a DPIA"). A false negative leaks a name. Keep public text off until №12 and the lawyer.
- **Evidence:** TZ §18.11.1 (claim category "имя человека"), jury-feasibility B (FSA rows may hold a person's name, 1 Dec); ICO DPIA page (read 2 Dec 2026).
- **When:** January, before any public text.

### SECURITY-9. Retention schedule as code: delete dates and a nightly deletion job
- **Builds:** A `delete_after` column (or a policy table) on rows that hold personal or client data, plus a nightly job that deletes or anonymises them and writes counts to the ledger. Proposed starting periods, which need owner and lawyer approval: order facts `form date + 90 days` (team-backend proposal); orders and payments as long as UK tax rules need (**not verified**, accountant); `request_json` and `error_text` 90 days; answer texts of deleted companies 30 days after deletion; public requests (№16) e-mail 12 months (TZ); logs 30 days. Account deletion cascades through the chain in context-contract §9.
- **Shape:** `air_retention_policies {table, column_or_row, period_days, basis, approved_on}`. `GET /api/air/v1/ops/retention` (admin) → `[{table, rows_due, last_run_at, deleted_last_run}]`. Rows get `delete_after timestamptz`.
- **Unlocks:** H68 paid report (P-4 already lists `delete_after`), PLATFORM-10 export and erasure, GROWTH-1 consent ledger, the privacy notice (Хакатон-2026-12-01.md l.674 "Нужны проверки данных").
- **Value:** law and trust. "We delete your facts after 90 days" is a sentence a café owner understands.
- **Effort:** 1 d (column, job, policy table, ops route). Estimate.
- **Deps:** owner decisions on the report (§6 items 1–3); a lawyer or accountant for the money records.
- **Risks:** deleting answers the map counts would change public fractions, so landmark answers (no company) stay under a separate research and statistics basis. The ICO allows longer retention for statistical purposes with safeguards (storage-limitation page, read 2 Dec 2026). Lawyer question 7 (TZ) is open.
- **Evidence:** ICO storage limitation (read 2 Dec 2026); context-data §6 row 3 (90-day proposal); TZ №16 (12 months).
- **When:** January (the order part ships with H68 if H68 ships in December).

### SECURITY-10. A public-output gate: one serializer, provider terms per model, labels always on
- **Builds:** All signed-out output (H71 namespace, P-5 snapshots, share cards, the report link) goes through one `PublicSerializer` that returns answer text only when every condition holds: `quote_status = published` (TZ №12); the model's `public_text` term is `allowed`; when `web_search = true`, citations are present and returned; the answer is labelled "AI-generated" with model and date. Otherwise it returns numbers and place names only. Per-model terms fields on `air_llms`.
- **Shape:** `air_llms += {public_text: "allowed|excluded|unknown", client_reports: "allowed|excluded|unknown", terms_url, terms_checked_on}`. Seed values (to confirm): Gemini grounded → `excluded`; DeepSeek client_reports → `excluded`; xAI → `unknown`. Public answer object: `{model_label, served_model, answered_on, ai_generated: true, text|null, text_withheld: bool, citations: [{url, title}]|null, disclaimer_code: "ai_may_be_wrong"}`.
- **Unlocks:** 43: 10, 12, 15, 31; E-4; jury-feasibility B (Anthropic D.3 notice); P-5 stays "numbers and names, never text" until this exists.
- **Value:** press and law. A public map that shows AI text without labels or citations breaches provider terms and invites a defamation claim.
- **Effort:** 1 d (serializer, columns, seed, tests that public JSON never contains `response_text` when gated).
- **Deps:** TZ №12 `quote_status`; P-1 `web_search`, `served_model`; №14 citations; lawyer (decision 27).
- **Risks:** OpenAI Sharing & publication policy (updated 14 Nov 2022, read 2 Dec 2026): attribute to the company, label AI content "in a way no user could reasonably miss", a human takes responsibility. Anthropic D.3 notice (jury, 1 Dec). Gemini grounding terms (jury, 1 Dec). xAI terms not verified.
- **Evidence:** as listed; team-backend-december §5 "No public answer texts".
- **When:** January, before the public map shows any text.

### SECURITY-11. Right of reply and takedown: hide first, decide later, never sell
- **Builds:** `POST /api/air/v1/public/requests` with `kind: quote_complaint | correction | remove_pin | right_of_reply`. A complaint hides the quote at once (`quote_status = taken_down`, within 24 h as TZ requires; we propose instantly, automatically). The admin decides later. An owner's verified reply (owner proven via their AI check account) is stored and shown next to the numbers. The decision log goes to `air_audit_events` (SECURITY-12). Reply e-mails never offer paid services (TZ rule).
- **Shape:** request `{kind, air_point_id?, air_response_id?, place_name, message (≤1000), email, agreed_privacy: true}` → `{id, status:"received"}`. Table `air_requests {kind, status (received|hidden|resolved|rejected), email, delete_after, decided_by, decided_at, reason}`. `air_replies {air_place_id, text (≤500), verified_owner_user_id, published_at}`. The public answer object gains `owner_reply: {text, published_at}|null`.
- **Unlocks:** №12, №15, №16; 43: 10, 35; MAP-9 (same tables, legal angle here); GROWTH-3.
- **Value:** honesty and press. A fair process is what a journalist asks about first.
- **Effort:** 1.5 d (2 tables, public route with SECURITY-5 limits, auto-hide, admin list). Estimate.
- **Deps:** SECURITY-10, SECURITY-12, the H71 namespace, TZ №12.
- **Risks:** Defamation Act 2013 s.5 (read 2 Dec 2026). The website-operator defence covers statements "posted" by others. Whether republishing AI output counts as us posting it is lawyer question 1 (TZ), **not verified**, so do not rely on s.5; rely on hiding first. The e-mail is personal data and gets a deletion date (SECURITY-9).
- **Evidence:** TZ §18.11.1 (24 h hide, no ownership proof to hide a quote, proof to remove a pin); legislation.gov.uk DA 2013 s.5 (read 2 Dec 2026); jury-feasibility B (public negatives about named venues, 1 Dec).
- **When:** January, before the public map.

### SECURITY-12. Append-only audit log for decisions, roles and deletions
- **Builds:** `air_audit_events`, insert-only at database level (no UPDATE or DELETE grant for the app role). It records quote decisions, takedowns, role changes, fact verdict changes, manual re-asks, deletions by the retention job (counts only), admin edits to points, and partner access grants.
- **Shape:** `{id, at, actor_user_id|null ("system"), actor_role, action ("quote.hide"|"role.change"|"verdict.set"|"retention.delete"|…), object_type, object_id, before jsonb, after jsonb, reason}`. Personal data in `before`/`after` is kept to ids. `GET /api/air/v1/ops/audit?object_type=&object_id=` (admin).
- **Unlocks:** TZ table `air_audit_events`; q:128 (does a mark change `updated_at`, now visible in the log); SECURITY-11 proof of process; GROWTH-7 partner consent trail.
- **Value:** honesty and law. "Who decided and when" answers ICO, a journalist and a complaining venue.
- **Effort:** 0.5–1 d (table, a concern, about 8 call sites).
- **Deps:** SECURITY-3 for actor_role.
- **Risks:** the log itself must follow retention (SECURITY-9); keep ids, not texts.
- **Evidence:** TZ table list l.192 (`air_audit_events`), §18.11.1 (decision log).
- **When:** January (first bits with SECURITY-11).

### SECURITY-13. Data map and provider routing for the DPIA and privacy notice
- **Builds:** A small, versioned data inventory owned by the backend: which columns hold personal data (owner e-mail, owner-typed facts, sole-trader names, person names in answers, public-request e-mails, IP in logs), where each goes (OpenAI, Anthropic, xAI, DeepSeek, Google, Stripe), and the retention policy. A routing rule enforced in code: client facts and report questions are never sent to a model whose `client_reports != allowed` (SECURITY-10 field), so DeepSeek is out until the transfer question is answered.
- **Shape:** `GET /api/air/v1/ops/data_map` (admin) → `[{table, column, personal: true, category ("contact"|"business_fact"|"free_text"), sent_to: ["openai","anthropic"], retention_policy_id}]`. A run-time check fails closed: `ProviderRouting.allowed?(llm, purpose: :client_report)`.
- **Unlocks:** a DPIA screening the owner and lawyer can sign; the privacy notice and processor list (Хакатон-2026-12-01.md l.674); H68.
- **Value:** law. ICO: AI as "innovative technology" plus a second factor (data matching, invisible processing) usually means a DPIA (read 2 Dec 2026). We match AI answers to FSA register rows (43: 6) and process names we never collected from the people.
- **Effort:** 0.5 d (YAML inventory plus admin route plus routing check). The DPIA document itself is not backend work.
- **Deps:** SECURITY-10 fields; SECURITY-9 policies.
- **Risks:** the inventory goes stale, so add a CI check that every new column is listed. The ICO data-protection fee (jury, 1 Dec) is not backend work.
- **Evidence:** ICO "When do we need to do a DPIA?" (read 2 Dec 2026; the page says it is under review after the Data (Use and Access) Act); jury-feasibility B (DeepSeek, ICO fee, 1 Dec).
- **When:** Dec week 2 (0.5 d) if H68 ships in December, otherwise January.

### SECURITY-14. A cookie-free, data-minimal public namespace, proven by a test
- **Builds:** For the H71 / MAP-2 namespace `/api/air/v1/public/*`: the middleware strips `Set-Cookie` (no `visit_uuid`, no session); no IP stored beyond rate-limit counters (hashed, 24 h); `Cache-Control: public` on static aggregates; CORS same-origin; a request spec asserting that no public response carries `Set-Cookie`, and that `/points` in public mode returns landmarks only (`air_place_id = null`). If analytics is ever wanted: aggregate counts only, with a notice and a free opt-out, which is what the ICO statistical exception requires.
- **Shape:** headers on every public response: `Cache-Control: public, max-age=300`, no `Set-Cookie`. Public points: `[{slug, title, lat, lng, district_slug}]`, with no `place`, no `company_id`.
- **Unlocks:** №6, №18, H71, 43: 10–14; MAP-2, MAP-3, GROWTH-4.
- **Value:** press and law. A public map with no cookie banner, which is what the TZ promises (decision 31).
- **Effort:** +0.25 d on top of H71's 0.5 d (the middleware and the test).
- **Deps:** H71.
- **Risks:** PECR. `visit_uuid` is not "strictly necessary" for reading a map; the statistical exception needs "clear information" and "a simple means of objecting, free of charge" (ICO exceptions page, read 2 Dec 2026). Leaking a client point onto the public map (c171:574) is a client-trust breach.
- **Evidence:** context-data §2 (staging cookies, 24 Nov); c171:571–580; jury-feasibility A.4 (1 Dec); ICO exceptions page (read 2 Dec 2026).
- **When:** Dec week 3, with H71.

### SECURITY-15. Honest "businesses nearby" counts: what the register covers, nothing more
- **Builds:** If the backend serves area counts (paid report "near you", 43: 5–6, a street card, an FSA weekly copy H75), it counts only food businesses on the FSA register in groups it actually covers: `eat`, `drink`, `shop`. There is **no `stay` group**, because a place to stay that serves no food does not register, and short lets have no open source we may use (booking platforms are excluded). Each count carries its source and coverage. No business names or ratings in public output (as the map already does).
- **Shape:** `{ "nearby": { "radius_m": 250, "source": "FSA food hygiene register (OGL)", "copy_date": "2026-11-30", "counts": {"eat": 41, "drink": 12, "shop": 9}, "total": 62, "without_position_share_borough": 0.04, "excludes": ["places to stay", "businesses not selling food"] } }` (numbers illustrative only).
- **Unlocks:** the owner's note of 2 Dec; 43: 5, 6; H75; the paid report's "context" line, if any.
- **Value:** honesty. One undercounted line ("12 hotels" where there are clearly more) discredits every other number on the page.
- **Effort:** 0–0.5 d (only if the backend computes counts; the map does it in the frontend today, L-2d §159).
- **Deps:** H75 or the frontend's local FSA copy; owner's yes to dropping the stay group.
- **Risks:** FSA data is OGL (jury, 1 Dec); rows may hold a person's name (sole traders), so counts only. Do not compare boroughs (the share of rows without a position varies, L-2d §235).
- **Evidence:** gov.uk "Food business registration" (updated 25 Jun 2026, read 2 Dec 2026): "Anyone who sells, cooks, stores, handles, prepares, or distributes food must register…"; L-2d §159, §213; `london/src/copy/en.ts:469`. An open short-let register for London: not verified.
- **When:** whenever counts move to the backend; the frontend change can come first.

## 3. Order if the owner asks "what first"

1. December, inside the existing plan: SECURITY-1 (J5, 0.5 d), then SECURITY-2 and SECURITY-7 (0.5 d each). These two displace about 1 day elsewhere, or fit the margin of H65. SECURITY-5 shares H67's day. SECURITY-14 rides with H71.
2. Before the first paid report (H68): SECURITY-1 done; SECURITY-9 for the order rows and SECURITY-13 routing (no DeepSeek on client data).
3. Before any public text (January): SECURITY-8, 10, 11, 12, then the lawyer (TZ decision 27).
4. January hardening: SECURITY-3, 4, 6.

Depends on owner decisions (§6 of 1 Dec): free 3 questions (SECURITY-5 limits), £29 report (SECURITY-9, 13), two offers only (scope of H68). Nothing here decides them.

## 4. Not verified

- The October cross-company leak (recorded on 1 Dec, not reproduced).
- Whether answers in our database actually contain staff names, and how often (test on 100 saved answers).
- The xAI terms (403), DeepSeek's international-transfer position, and the Gemini grounding terms for our exact use (lawyer).
- Whether the Defamation Act 2013 s.5 defence can apply to republished AI output (lawyer question 1).
- UK record-keeping periods for order and payment rows (accountant).
- An open, licensable London register of short lets or hotels without food.
- How the core Devise/JWT is configured beyond the sample token (lifetime in production, revocation strategy).
- Whether the Data (Use and Access) Act 2025 changed the ICO cookie or DPIA guidance; both pages say they are under review.

## Sources

| URL | What | Date read |
|---|---|---|
| https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/accountability-and-governance/data-protection-impact-assessments-dpias/when-do-we-need-to-do-a-dpia/ | DPIA triggers; "a combination of two of these factors"; page under review | 2 Dec 2026 |
| https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guidance-on-the-use-of-storage-and-access-technologies/what-are-the-exceptions/ | PECR strictly-necessary and statistical exceptions (information plus free objection) | 2 Dec 2026 |
| https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/data-protection-principles/a-guide-to-the-data-protection-principles/storage-limitation/ | Retention periods, erase or anonymise, statistical exception | 2 Dec 2026 |
| https://www.legislation.gov.uk/ukpga/2013/26/section/5 | Defamation Act 2013 s.5 operators of websites | 2 Dec 2026 |
| https://openai.com/policies/sharing-publication-policy/ | Attribution and AI labelling of published outputs (updated 14 Nov 2022) | 2 Dec 2026 |
| https://api-security.owasp.org/editions/2023/en/0x11-t10 | OWASP API Security Top 10 2023 (API1, 4, 5, 6, 7, 10) | 2 Dec 2026 |
| https://www.gov.uk/food-business-registration | Who must register as a food business (updated 25 Jun 2026) | 2 Dec 2026 |
| https://www.anthropic.com/legal/commercial-terms | D.3 notice that outputs may be wrong (via jury-feasibility B) | 1 Dec 2026 (jury) |
| https://ratings.food.gov.uk/terms-and-conditions | FSA data under OGL (via jury-feasibility B) | 1 Dec 2026 (jury) |
| https://ico.org.uk/for-organisations/data-protection-fee/ | ICO fee (via jury-feasibility B) | 1 Dec 2026 (jury) |
| Local: contract 1.7.1, backend-questions-1.5.0.md, context-asked/contract/data.md, TZ §15 and §18.11.1, team-backend-december.md, jury-feasibility.md, L-2d-spec.md, london/src/copy/en.ts | Project facts | 2 Dec 2026 |
