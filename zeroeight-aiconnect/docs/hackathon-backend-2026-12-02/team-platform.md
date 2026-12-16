# Team PLATFORM — platform and integrations: what the backend could build

Written 2 Dec 2026 for the backend hackathon ("нужны идеи для бэкенда — сможем хакатон провести?"). Scope given to this team: an MCP server or API so a business can ask its own ChatGPT/Claude about its AI check data, webhooks, a public read-only API with keys, machine-readable facts for AI agents, Google Business Profile import (terms), website facts import (the backend already reads sites), POS/booking systems only if their terms allow, data export for the owner (UK GDPR portability).

Everything here is a proposal with a contract shape the backend can start from. Backend decisions are the backend's. `c171:NNN` = line of `ai-connect/zeroeight-api-air-v1-contract-1.7.1-202611301500.txt` (30 Nov 2026). `q.NN` = question in `docs/backend-questions-1.5.0.md`. `№N` = TZ §15 request. `B-N` = map-spec question. `P-N` = contract 1.8.0 proposal item (`team-backend-december.md` §3). `43:N` = idea in `input-43-ideas-after-backend.md`. `H-N`/`J-N` = hackathon 1 Dec 2026 ideas and jury points. External claims carry the date they were read; anything not seen is marked **not verified**.

## 0. The honest frame

1. **December is full.** The plan already counts 9.6 of 10.5 backend days (`Хакатон-2026-12-01.md` §4; `team-backend-december.md` §2). Owner decision §6 item 3 ("two offers only, no new features until ten payments") is pending. If it is "yes", every PLATFORM idea is January or later **except** the three that sit inside the paid-report path: PLATFORM-9 (structured owner facts), PLATFORM-6 (facts from the owner's own site) and PLATFORM-13 (error bodies and idempotency, which close five open questions). The rest is sequenced for January and February.
2. **Nothing external before scoping is proven.** API keys, MCP, partner links and exports all let a script reach the API. The automatic foreign-id test (J5, 0.5 day, week 1) comes first; every PLATFORM idea extends that test to its own credential (`context-contract.md` §9).
3. **No answer texts leave the signed-in owner's own view** until №12 (quote status, negatives) and №14 (sources) exist and the lawyer has answered. Public API and MCP phase 1 return numbers, names and the owner's own facts. Provider terms: OpenAI wants visible clickable citations when searched outputs are shown; Anthropic D.3 requires the "may be wrong, check independently" notice (jury-feasibility B, 30 Nov 2026).
4. **The browser rule stands** (c171:3–7: requests only to `/api/air/v1/*` and `/ai-connect/*`, nothing but `air_jwt` stored). API keys, MCP and webhooks are server-to-server surfaces; the browser never sees a key.
5. **Google:** Places/Maps content may not be stored except the place ID (checked 30 Nov 2026, `team-backend-december.md` §5). The Business Profile APIs are a different, owner-authorised surface with their own policies (read 2 Dec 2026, §Sources): only listings the caller owns or is authorised to manage, storage of API content at most 30 days, no aggregation, access only after Google approves the project. PLATFORM-7 is shaped around that.
6. **Owner's note of 2 Dec 2026 (evening): count businesses nearby, not hotels or short lets.** The owner doubts the hotel and Airbnb figures ("там точно больше отелей, хотелов и аппартаментов") and wants a plain line "how many businesses are nearby: restaurants, cafés and so on". This file follows it: no PLATFORM idea counts hotels, B&Bs, apartments or short lets, and PLATFORM-16 is the backend version of the plain count. Why the doubt is right in substance: the only open register we use, the FSA food hygiene register, lists premises that handle food, so a hotel without food service or a serviced apartment is not on it; in our copy of 1 Dec 2026 the whole of London has 948 rated or exempt `Hotel/bed & breakfast/guest house` rows against 24,405 `Restaurant/Cafe/Canteen` rows (counted tonight from `london-data/fsa/2026-12-01`, 33 authorities, 74,550 rated or exempt rows). An outside count of London's hotels was **not checked**, so "undercount" is the register's scope plus the owner's judgement, not a measured gap. Short-let numbers would need booking-platform data, which the hard rules exclude. For the map (our frontend, not the backend): the town-centre card's `Hotels and B&Bs {stay}` group (`london/src/copy/en.ts:469`, L-2d §3.8 item 4) should be dropped from the visible line and from the total in the next map build; noted here as a recommendation only, `london/src` is not touched tonight.
7. **Effort estimates** are backend days by analogy with the sizes already in `team-backend-december.md` §2 (Stripe webhook + job + link 3 days; role flag 0.5; CSV export 0.5; MCP server 1.5 in the January "Could" column) and a rule of thumb for Rails: one table + one controller + tests ≈ 0.5 day. They are estimates.

## 1. Dependency map (what must exist first)

```
J5 foreign-id test (week 1) ──┬──> PLATFORM-3 API keys ──┬──> PLATFORM-4 MCP (read-only) ──> PLATFORM-5 OAuth 2.1 (ChatGPT, "Sign in")
                              │                          ├──> PLATFORM-12 partner access
                              │                          └──> PLATFORM-10 export automation
P-1 status/error_code ────────┼──> PLATFORM-1 event log ──> PLATFORM-2 webhooks
                              │
PLATFORM-9 structured facts ──┼──> PLATFORM-6 site facts ──> PLATFORM-8 machine-readable facts
                              ├──> PLATFORM-7 GBP consistency check (after Google approval)
                              └──> PLATFORM-14 integration registry (later)
P-5 aggregates + №6 + №15 + P-8 slugs ──> PLATFORM-11 public numbers API
PLATFORM-13 API hygiene ──> everything above (error bodies, idempotency, OpenAPI)
08 surveys (core) ──> PLATFORM-15 guest signals
FSA register import (OGL) + owner's FHRS id or postcode (PLATFORM-9) ──> PLATFORM-16 nearby business counts
```

## 2. The ideas

### PLATFORM-1 — Event log and cursor feed (replaces four polling loops)

- **What the backend builds.** One append-only table `air_events {id, company_id, type, subject_type, subject_id, payload_json, created_at}` written on every state change the frontends today discover by polling: `response.created`, `response.failed`, `summary.ready`, `summary.failed`, `fact_check.received`, `fact_check.failed`, `web_offerings.ready`, `web_offerings.failed`, `run.completed`, `model.changed`, `report.ready`. Payload holds ids and statuses only, never texts. One read route for the browser (JWT, company-scoped). Retention 90 days.
- **Contract shape.** `GET /api/air/v1/events?after=<event_id>&types[]=summary.ready&types[]=fact_check.received` → `{ "events": [ {"id": 9123, "type": "fact_check.received", "subject_type": "fact_checking", "subject_id": 41, "payload": {"air_fact_id": 7, "status": "received", "air_llm_id": 2}, "created_at": "2026-12-02T01:12:03Z"} ], "next_after": 9123 }`. Empty list when nothing new. `types[]` optional.
- **Unlocks.** The AI check pages poll summaries every 2–3 min (answer 95, 11 Nov 2026), web offerings every 3–5 min (answer 98), fact checks "while the user is on the page" (answer 126, 30 Nov 2026) and a dropped follow-up every 2 min for 30 min (`context-contract.md` §11); one call replaces them. The map's service panel gets "what changed since". Prerequisite for PLATFORM-2 and the MCP tool `changes_since` (PLATFORM-4). The Monday message (H73, 43:32) reads the same log.
- **Value.** Honesty (a failed check becomes an event, not silence), cost and speed (fewer reads of lists that grow nightly: q.102, B-8).
- **Effort.** 1 day (table, model callbacks in the jobs, index route, tests).
- **Deps.** P-1 `status`/`error_code` on responses and checks, so `*.failed` events exist; J5.
- **Risks.** A row without `company_id` is a leak path: the J5 test must cover `/events`. Nightly runs add about 170 events (34 questions × 5 models, estimate `team-backend-december.md` §4), trivial. Keep payloads free of provider error text.
- **Evidence.** c171:317–319 (summaries are async, client polls the list); backend answers 95, 98 (11 Nov 2026), 126 (30 Nov 2026); `context-contract.md` §11 (2 Dec 2026).
- **When.** Dec week 3 slack if H68 is not built (no ten payments); otherwise Jan week 1.

### PLATFORM-2 — Webhooks (Standard Webhooks signing)

- **What the backend builds.** `air_webhook_endpoints {company_id, url, secret, event_types[], active, disabled_reason, created_by_user_id}` and `air_webhook_deliveries {endpoint_id, event_id, attempt, status_code, delivered_at, next_retry_at}`. Delivery job: POST the event row as JSON; success = 2xx; retries with exponential backoff and jitter over about three days; a `410 Gone` disables the endpoint; 15–30 s timeout. HTTPS only; resolve the host and refuse private address ranges (SSRF). Secret shown once, `whsec_` prefix.
- **Contract shape.** `POST /api/air/v1/webhook_endpoints {url, event_types: ["fact_check.received","report.ready"]}` → `{id, url, secret: "whsec_…", event_types, active: true}`; `GET /webhook_endpoints`; `DELETE /webhook_endpoints/:id`; `POST /webhook_endpoints/:id/test` → sends `{"type":"ping"}`. Request headers on delivery: `webhook-id: <event id>`, `webhook-timestamp: <unix seconds>`, `webhook-signature: v1,<base64 HMAC-SHA256 of "id.timestamp.body">`. Body = the event object of PLATFORM-1 (ids and statuses, no texts).
- **Unlocks.** Agencies and hotel groups pulling results into their own tools (H5, J2, 43:34); `report.ready` for the paid report (H68); our own future e-mail job and Slack-style notices without new code per channel.
- **Value.** Clients (agencies that must prove results monthly, jury-business §7), honesty (failures are delivered, not hidden).
- **Effort.** 1.5 days (tables, signing, delivery job with retries, SSRF guard, tests). Analogy: receiving a Stripe webhook is part of H68's 3 days; sending with retries is about half of that plus signing.
- **Deps.** PLATFORM-1; P-1 statuses.
- **Risks.** SSRF through owner-supplied URLs (guard above); secret storage (hash or encrypt at rest); hammering a dead endpoint (auto-disable). PECR is not engaged: machine-to-machine, no marketing content.
- **Evidence.** Standard Webhooks specification 1.0.0 (GitHub, read 2 Dec 2026): headers `webhook-id`, `webhook-timestamp`, `webhook-signature`; `v1` = HMAC-SHA256 over `msg_id.timestamp.payload`; retries with backoff and jitter; `webhook-id` as idempotency key; `410` disables; 15–30 s timeouts. H73 (`Хакатон-2026-12-01.md` Тема 7, 1 Dec 2026).
- **When.** Jan.

### PLATFORM-3 — API keys (personal access tokens) with scopes

- **What the backend builds.** `air_api_keys {company_id, user_id, name, prefix, key_digest, scopes[], last_used_at, expires_at, revoked_at}`. Key accepted as `Authorization: Bearer air_live_…` on `/api/air/v1/*` read routes and chosen write routes, via a second Warden/Devise strategy next to the JWT. Scopes: `read:places`, `read:analytics`, `read:responses`, `read:facts`, `write:facts`. No scope spends LLM money in phase 1 (no `continue_chat`, `why_because`, `summaries` by key). Per-key rate limit (PROPOSED 600 requests/hour) with `Retry-After`. Audit row per use. The browser never gets a key (c171:7 unchanged). The J5 test is run once more with keys: company A's key on company B's ids → 404.
- **Contract shape.** `POST /api/air/v1/api_keys {name: "Agency sync", scopes: ["read:analytics","read:facts"], expires_in_days: 90}` → `{id, name, prefix: "air_live_7f3k", key: "air_live_7f3k…", scopes, expires_at}` (the `key` appears once); `GET /api_keys` → list without `key`; `DELETE /api_keys/:id` → 204. Errors: 401 `invalid_credentials` for a bad or revoked key; 403 `insufficient_scope`; 404 for foreign ids (never 403).
- **Unlocks.** PLATFORM-4 (claude.ai custom connectors accept a fixed credential sent in request headers under "No sign in"), PLATFORM-12 partner access, PLATFORM-10 export automation, a researcher pulling their own data, H78.
- **Value.** Platform prerequisite; clients (hotel marketing teams, agencies).
- **Effort.** 1.5 days (strategy, hashing, scopes, rate limiting, audit, tests).
- **Deps.** J5 (0.5 day, week 1). P-7 role claim helps but is not required.
- **Risks.** Scoping bugs become reachable from scripts, hence J5 first. Keys in URLs are forbidden (the current JWT travels in a query string, c171:11; the MCP spec forbids tokens in query strings). Keys in logs: hash, show once.
- **Evidence.** c171:11–19 (JWT in URL, Bearer header); MCP authorization spec 2025-06-18 (read 2 Dec 2026): tokens MUST NOT be in the URI query string; claude.ai custom connectors article (read 2 Dec 2026): fixed credentials can be sent through request headers.
- **When.** Jan week 1–2.

### PLATFORM-4 — Read-only MCP server ("ask your own AI about your AI check")

- **What the backend builds.** A Streamable HTTP MCP endpoint at `POST|GET /api/air/v1/mcp`: single endpoint for both methods, `Mcp-Session-Id` issued on initialize, `MCP-Protocol-Version` header honoured, `Origin` validated, 401 with `WWW-Authenticate` when unauthenticated. Phase 1 auth: Bearer API key (PLATFORM-3). Tools, all read-only and company-scoped, no LLM calls: `list_places()`, `visibility_summary(place_id, days=30)`, `facts_status(place_id)`, `named_instead(place_id, days=30)`, `changes_since(place_id, since)` (from PLATFORM-1), plus ChatGPT's compatibility pair `search(query)` and `fetch(id)` whose results carry a `url` into the AI check page (ChatGPT creates citations only when `url` is non-empty). Phase 1 returns numbers, names and the owner's own facts and verdicts; **no model answer texts** until the lawyer answers the cross-provider display question (Q-2 style). A per-tool `include_texts` config can switch texts on later.
- **Contract shape.** `visibility_summary` → `{ "place": "…", "period": {"from":"2026-11-02","to":"2026-12-02"}, "answers": 96, "failed": 6, "analysed": 90, "named_in": 23, "questions": 12, "per_model": [{"model":"gpt-4o","served_model":"gpt-4o-2026-…","named":9,"of":24,"failed":0}], "note": "Not a ranking. AI answers can be wrong or out of date.", "url": "https://<host>/ai-connect/…" }`. `facts_status` → `[{ "fact":"Open until midnight on Fridays", "kind":"neutral", "checks":[{"model":"…","verdict":"wrong","stated":"22:00","date":"2026-12-01"}] }]` (verdicts only once J4 exists). `fetch(id)` → `{ "id":"place:3:summary:2026-W48", "title":"…", "text":"Named in 23 of 90 analysed answers …", "url":"…", "metadata":{"sample_size":90} }`.
- **Unlocks.** H78 (both juries: later), 43:42, idea 14 of `team-backend-december.md` §6; the hotel marketing head who lives in their own tools (jury-business §4); agencies (H5).
- **Value.** Clients and month-2 retention; press ("ask Claude how AI sees your café"); platform. No new LLM cost: tools read the database.
- **Effort.** 1.5 days (the January "Could" column already says "MCP server (1.5)") + 0.5 for the `search`/`fetch` shape.
- **Deps.** PLATFORM-3; J5; P-1 statuses and `served_model` (honest numbers); J4 so facts verdicts measure knowledge, not echo; B-13 slugs for stable URLs; PLATFORM-1 for `changes_since`.
- **Risks.** Café owners do not use MCP (jury: later; sell it to hotels and agencies first). Prompt injection: our data contains AI-written text, so phase 1 returns numbers. Provider terms on showing one vendor's outputs inside another's assistant: lawyer. claude.ai shows "Custom connectors aren't verified by Anthropic" warnings; adoption friction. Server must be reachable from Anthropic's cloud on port 443.
- **Evidence.** MCP spec 2025-06-18, Transports and Authorization pages (read 2 Dec 2026). claude.ai "Getting started with custom connectors using remote MCP" (read 2 Dec 2026): available on Free (one connector), Pro, Max, Ultra, Team and Enterprise; auth "Sign in now / Sign in when needed / No sign in"; own OAuth client needs redirect `https://claude.ai/api/mcp/auth_callback`; Team/Enterprise admins add connectors first. OpenAI MCP docs (read 2 Dec 2026): `search` and `fetch` tools for search connectors, OAuth recommended (CIMD preferred, DCR supported), SSE and Streamable HTTP examples; plan requirements not stated on that page. Anthropic Messages API MCP connector (read 2 Dec 2026): beta `mcp-client-2025-11-20` / `mcp-client-2026-09-15`, server must be publicly exposed over Streamable HTTP or SSE, `authorization_token` OAuth bearer, per-tool `configs`. H78 (`Хакатон` Тема 7, 1 Dec 2026).
- **When.** Jan (after PLATFORM-3); ChatGPT part in Feb with PLATFORM-5.

### PLATFORM-5 — OAuth 2.1 authorization server for MCP clients

- **What the backend builds.** The pieces the MCP spec requires of a protected server: `GET /.well-known/oauth-protected-resource` (`authorization_servers`), `GET /.well-known/oauth-authorization-server` (RFC 8414 metadata), `WWW-Authenticate` with `resource_metadata` on 401, `/oauth/authorize` and `/oauth/token` with PKCE S256 mandatory, the `resource` parameter (RFC 8707) validated as token audience, refresh-token rotation, short-lived access tokens, exact redirect-URI match, a consent screen listing the read-only scopes of PLATFORM-3, Dynamic Client Registration `POST /oauth/register` (rate-limited) and Client ID Metadata Documents for ChatGPT. Tokens map to company + user + scopes.
- **Contract shape.** `GET /.well-known/oauth-protected-resource` → `{"resource":"https://<host>/api/air/v1/mcp","authorization_servers":["https://<host>"],"scopes_supported":["read:analytics","read:facts","read:places"]}`. `GET /.well-known/oauth-authorization-server` → `{"issuer":"https://<host>","authorization_endpoint":"…/oauth/authorize","token_endpoint":"…/oauth/token","registration_endpoint":"…/oauth/register","code_challenge_methods_supported":["S256"],"grant_types_supported":["authorization_code","refresh_token"]}`.
- **Unlocks.** The "Sign in" path in claude.ai connectors (per-member connections on Team/Enterprise), ChatGPT connectors (OAuth recommended), later partner sign-in (PLATFORM-12).
- **Value.** Clients (hotel teams on Team plans), platform.
- **Effort.** 2–3 days. A Rails OAuth2 library (for example Doorkeeper) gives authorize/token/PKCE; protected-resource metadata, RFC 8707 audience checks and DCR are custom. **Not verified** against their Rails version.
- **Deps.** PLATFORM-3 and PLATFORM-4; Devise session for the consent screen; lawyer (API terms of use).
- **Risks.** Security surface: open redirects, confused deputy, token audience, token theft (the spec lists MUSTs for each); open DCR abuse → rate limit and CIMD; a test suite before exposure.
- **Evidence.** MCP authorization spec 2025-06-18 (read 2 Dec 2026): OAuth 2.1 draft 13, RFC 8414, RFC 7591 (SHOULD), RFC 9728 (MUST), RFC 8707 (MUST), PKCE (MUST), HTTPS, exact redirect URIs. OpenAI MCP docs (read 2 Dec 2026): CIMD preferred, DCR supported. claude.ai article (read 2 Dec 2026): three sign-in options, redirect URL.
- **When.** Feb.

### PLATFORM-6 — Facts from the owner's own website (structured, dated, confirmable)

- **What the backend builds.** A second extraction on the site-reading pipeline that already produces `air_web_offerings` (c171:181–193; the backend reads sites, owner 14 Nov 2026): `air_site_facts {air_place_id, key, value_json, source_url, source_kind: jsonld|microdata|text, fetched_at, confidence, status: candidate|confirmed|rejected}`. Order of extraction: schema.org JSON-LD (`LocalBusiness` → `openingHoursSpecification`, `specialOpeningHoursSpecification`, `telephone`, `address`, `url`), then microdata, then a Haiku-class text pass. Only the place's own `website_url` (c171:293), robots.txt respected, never third-party sites or booking platforms. Explicit states for "not read yet / nothing found / site failed" (q.106). Confirming a candidate writes a structured owner fact (PLATFORM-9) with `source: "site"`.
- **Contract shape.** `POST /api/air/v1/places/:id/site_facts/scan` → `{job_id, status: "queued"}`; `GET /places/:id/site_facts` → `{ "site_status": "read" | "not_read_yet" | "nothing_found" | "failed", "fetched_at": "…", "facts": [ {"id": 12, "key": "opening_hours", "value": {"friday": [{"opens":"08:00","closes":"22:00"}]}, "source_url": "https://…/contact", "source_kind": "jsonld", "confidence": 0.9, "status": "candidate"} ] }`; `PATCH /site_facts/:id {status: "confirmed"}`.
- **Unlocks.** The report's wrong-facts table (`Хакатон` §3 item 2: owner said / site says / each assistant said, dated) gets its "site" column from a job instead of 20 minutes of typing; the facts page can say "your site says 22:00, you typed midnight"; 43:17/18 for the own site; input to PLATFORM-8 and to the J4 neutral comparison.
- **Value.** Money (report minutes from 90 toward 30, `Хакатон` §3 table), honesty (three dated sources), clients (hotels: hours and booking link mismatches).
- **Effort.** 1–1.5 days (pipeline exists; new prompt, schema, table, states, tests). Model cost: a Haiku 5.5 pass over about 4,000 tokens of page text is on the order of $0.001 per page at $0.10 / $0.50 per MTok (estimate; prices from the `claude-api` skill loaded 2 Dec 2026).
- **Deps.** Answers to q.106 (site states); PLATFORM-9 fields; the `website_url` column (q.97: parameter and sample exist, no column in the dump).
- **Risks.** Sites that block bots → "failed", never worked around; JS-only sites (site-check already measures this); extraction mistakes → the owner confirms, nothing is auto-published; the `web_offerings` samples still say "no internet access" (c171:926, 10 Nov 2026) while the owner says reading is on (14 Nov 2026): confirm on production before promising.
- **Evidence.** c171:181–193, 916–1008; backend answer 98 (11 Nov 2026), q.106 open; owner 14 Nov 2026; schema.org `LocalBusiness` V30.1 (2026-09-16), read 2 Dec 2026; `Хакатон` §3 (1 Dec 2026).
- **When.** Dec week 2–3 if it serves the two December offers (§6 item 3 pending), otherwise Jan.

### PLATFORM-7 — Google Business Profile consistency check (owner-authorised, verdict only)

- **What the backend builds.** The owner connects their own Google account by OAuth (Business Profile scope). The backend reads the owner's location through the Business Information API (`accounts.locations`), compares `title`, `phoneNumbers`, `websiteUri`, `regularHours`, `specialHours`, `storefrontAddress`, `openInfo` with the owner's structured facts (PLATFORM-9) and site facts (PLATFORM-6), and stores **only** `{field, verdict: match|differs|missing, checked_at}` plus the allowed `metadata.placeId`. Google values are not stored (the policy allows at most 30 days and no aggregation; the simplest compliant shape is none). Revoke = delete the token and verdicts (the policy wants disassociation within seven business days). Read-only: no edits, no review replies.
- **Contract shape.** `POST /api/air/v1/places/:id/gbp/connect` → `{authorize_url}`; callback stores the refresh token encrypted; `POST /places/:id/gbp/check` → `{job_id}`; `GET /places/:id/gbp/verdicts` → `{ "checked_at": "…", "google_place_id": "ChIJ…", "verdicts": [ {"field":"regular_hours.friday","owner":"08:00–00:00","verdict":"differs"}, {"field":"phone","verdict":"match"} ] }` (the owner's value is ours to show; Google's value is not stored, so the report says "differs from your Google profile as of <date>"); `DELETE /places/:id/gbp` → 204.
- **Unlocks.** A fourth column in the report's wrong-facts table ("your Google profile") that today is impossible through Places; the "data consistency" line competitors offer (HotelGEOChecker, `docs/competitors.md`, Oct 2026); the hotel product H39 ("I pay for someone who fixes Booking, Google and the site", jury-business §4).
- **Value.** Clients (hotels), money (£149 pilot), honesty (three sources, each dated).
- **Effort.** 2 days of backend after approval, plus the approval wait (not ours to estimate).
- **Deps.** Google approval of the project: the applicant must manage a Business Profile verified and active for at least 60 days, linked to a website; quota is 0 QPM until approved, 300 QPM after (read 2 Dec 2026). Google OAuth consent-screen verification (duration **not verified**). PLATFORM-9. Lawyer: whether a stored verdict derived from API content is itself "Content".
- **Risks.** Approval refused → feature does not exist. Policy limits: no caching beyond 30 days, no aggregation, no automated edits, no replicating the GBP interface, no implying Google endorsement. Nothing from Google goes near our map (Maps terms, `team-backend-december.md` §7). Brand features displayed as Google provides them, if any.
- **Evidence.** Business Profile APIs policies (read 2 Dec 2026; no last-updated date on the page); prerequisites page (read 2 Dec 2026); Business Information API `accounts.locations` resource fields (read 2 Dec 2026; read-mask and permission details on another page, not read). Maps/Places terms checked 30 Nov 2026 (`team-backend-december.md` §5). `docs/competitors.md` (Oct 2026). jury-business §4 (30 Nov 2026).
- **When.** Apply for API access in December (founder, about 0.1 day); build Jan–Feb after approval.

### PLATFORM-8 — Machine-readable confirmed facts (JSON-LD and a facts file)

- **What the backend builds.** A serializer from confirmed structured facts (PLATFORM-9) to schema.org JSON-LD (`LocalBusiness`, `FoodEstablishment` for cafés and restaurants, `LodgingBusiness` for hotels) with `name`, `telephone`, `url`, `address`, `openingHoursSpecification[]`, `specialOpeningHoursSpecification[]`, `dateModified`; an opt-in hosted copy under a revocable token; an optional `llms.txt` section text for the owner's site. Every output carries "Last confirmed by the owner on <date>". Contains only the owner's own facts: no AI texts, no counts, no marks or badges.
- **Contract shape.** `GET /api/air/v1/places/:id/facts/export?format=jsonld` → `{"@context":"https://schema.org","@type":"FoodEstablishment","name":"…","telephone":"+44…","url":"https://…","address":{"@type":"PostalAddress","postalCode":"…","addressCountry":"GB"},"openingHoursSpecification":[{"@type":"OpeningHoursSpecification","dayOfWeek":"https://schema.org/Friday","opens":"08:00","closes":"00:00"}],"dateModified":"2026-12-02"}`; `POST /places/:id/facts/publish` → `{public_url: "https://<host>/api/air/v1/public/facts/<token>.json", revocable: true}`; `DELETE /places/:id/facts/publish` → 204.
- **Unlocks.** The report's "three fixes, text ready to paste" (`Хакатон` §3 item 5) becomes generated; H49 (+H25), 43:41; the window card text (H58) from the same source; a measurable before/after once re-asking exists (q.136).
- **Value.** Money (report minutes), clients (one place to correct), honesty (dated owner statements; we claim nothing about AI reading them).
- **Effort.** 1 day (serializer, token table, tests).
- **Deps.** PLATFORM-9; q.136 (re-ask) to measure any effect; B-13 slugs for stable public URLs.
- **Risks.** We cannot promise any model reads it (H49 risk). `llms.txt` is a proposal: the labs publish such files for their own developer docs, and the page does not claim their models read them (llmstxt.org v2.1, read 2 Dec 2026). A public facts file publishes a sole trader's business details → opt-in and a UK GDPR notice. Allergens excluded (H49). `Hotel` and `acceptsReservations` were not shown on the `LocalBusiness` page read: **not verified**.
- **Evidence.** schema.org `LocalBusiness` V30.1 (2026-09-16), read 2 Dec 2026 (properties `openingHoursSpecification`, `specialOpeningHoursSpecification`, `telephone`, `address`, `geo`, `url`; subtypes `FoodEstablishment`, `LodgingBusiness`); llmstxt.org (read 2 Dec 2026); `Хакатон` §3 item 5 and H49 (1 Dec 2026); `strategy.md` F-6.
- **When.** Jan.

### PLATFORM-9 — Structured owner facts (the shared data model under 6, 7, 8 and the paid report)

- **What the backend builds.** `air_place_facts {air_place_id, key, value_json, source: owner|site|gbp, confirmed_by_user_id, confirmed_at, valid_from, valid_to, delete_after}` with keys `postcode`, `address_line`, `phone`, `email`, `booking_url`, `menu_url`, `opening_hours` (schema-like day/opens/closes periods), `special_hours[]` (dated exceptions, bank holidays), `claims[]` (at most three short owner statements). Validation: UK postcode pattern, E.164 phone, `https://` links. Free-text `air_facts` (c171:49–55) stay as the home of "claims". `delete_after` carries the 90-day retention proposed for report orders (`Хакатон` §3 FAQ; owner's yes still needed). No Google data in any field.
- **Contract shape.** `GET /api/air/v1/places/:id/structured_facts` → `{ "facts": [ {"key":"opening_hours","value":{"monday":[{"opens":"08:00","closes":"22:00"}],"friday":[{"opens":"08:00","closes":"00:00"}]},"source":"owner","confirmed_at":"2026-12-02T10:00:00Z"}, {"key":"phone","value":"+44 20 …","source":"owner","confirmed_at":"…"} ] }`; `PUT /places/:id/structured_facts {facts: [...]}` → the saved list; 422 `{error:{code:"invalid", field:"phone"}}` on bad values.
- **Unlocks.** Report form step 3 and fact comparison step 7 (`context-data.md` §6); neutral questions generated from keys (J4: "When does {name} close on Fridays?" from `opening_hours`, never with the answer inside); 43:24–26; H13's branch table (branch, fact, quote); PLATFORM-6/7/8.
- **Value.** Money (every paid product compares AI against these), honesty (facts are the owner's and dated), clients.
- **Effort.** 1 day (migration, model, two routes, validation, tests). H68 step 3 would otherwise invent an ad-hoc `facts_json`; building this instead costs about the same.
- **Deps.** Owner decision §6 item 5 (neutral question) for the facts to be checked honestly; technically none.
- **Risks.** Two fact models (`air_facts` and this) → make `claims[]` the bridge, not a copy. Phone and e-mail of a sole trader are personal data → retention and export (PLATFORM-10). Hours semantics: 28 Dec 2026 is a substitute bank holiday in England (jury-feasibility C).
- **Evidence.** c171:49–55, 90–96 (no postcode, phone or hours on places); `context-contract.md` G22; `context-data.md` §6 steps 3 and 7 (2 Dec 2026); `Хакатон` §3 FAQ (1 Dec 2026).
- **When.** Dec week 2 (inside the J4/H68 budget) or Jan week 1.

### PLATFORM-10 — Owner data export and erasure (portability as a trust feature)

- **What the backend builds.** An export job and a deletion route. `POST /api/air/v1/exports` → job; result is a ZIP with one JSON and one CSV per table the company owns (places, offerings, questions, responses with their texts, summaries, facts, fact_checkings, structured facts, analytics points), a `README.txt` naming fields as in the contract, and the Anthropic D.3 notice; nothing from other companies, nothing from the map's landmarks. `POST /erasure_requests` deletes the company's places and all dependants after an e-mail confirmation and logs the deletion. A retention job removes report-order facts after `delete_after` and export files after 7 days. Download by signed URL, 24 hours.
- **Contract shape.** `POST /api/air/v1/exports {format: "json+csv", include: ["places","questions","responses","facts","fact_checkings","analytics"]}` → `{id, status: "queued"}`; `GET /exports/:id` → `{id, status: "ready", download_url: "https://…?sig=…", expires_at: "…", bytes: 1834211}`; `POST /erasure_requests` → `{id, status: "confirmation_sent"}`; `POST /erasure_requests/:id/confirm {token}` → `{status: "scheduled", runs_at: "…"}`.
- **Unlocks.** UK GDPR Article 20 portability where it applies (a sole trader's personal data, provided by them, processed by automated means, basis contract or consent) and Article 17 erasure; the trust line on the report page ("we delete your form after 90 days", `Хакатон` §3 FAQ); H77's CSV hand-over (the December slack already lists "CSV and print export (0.5)"); agency hand-over (H5); researchers with consent later.
- **Value.** Clients (trust at the moment of payment), state and legal (ICO), honesty.
- **Effort.** 1 day in total (the planned 0.5-day CSV export is half of it).
- **Deps.** J5; a file store for the ZIP (what the backend uses is **not verified**); P-1 statuses so the export is honest about failed answers.
- **Risks.** Data about a company is not personal data (ICO page, inference), but the owner's identity and a sole trader's business facts may be → lawyer. The ICO guidance is under review because of the Data (Use and Access) Act (read 2 Dec 2026). Download-link leakage → signed, short-lived. An owner forwarding AI texts is their act; the README carries the D.3 notice.
- **Evidence.** ICO, right to data portability (read 2 Dec 2026): consent or contract basis, automated means, data the individual provided, structured machine-readable format (CSV, XML, JSON), one month; `Хакатон` §3 FAQ (1 Dec 2026); `team-backend-december.md` §2 slack row; jury-feasibility B (ICO fee, retention, processor list).
- **When.** Dec slack (the CSV part), Jan (the rest).

### PLATFORM-11 — Public read-only numbers API with keys (researchers, press)

- **What the backend builds.** A cookie-free namespace of numbers and names, keyed and cached: landmarks with slugs and GSS codes, a period summary per landmark with sample sizes and failure counts, named places as name + count (alphabetical, never ordered by count), the model list with life-cycle fields, a changelog with `data_rev`. Keys issued by a self-service form (purpose + e-mail, kept 12 months per №16). No answer texts; client points filtered out (`place == null`, №15); `negative_mention` excluded once №12 exists, and until then every payload says "named includes negative mentions". Licence line in every response (owner decision: OGL-style or CC BY, not decided).
- **Contract shape.** `GET /api/air/v1/public/v1/landmarks` (header `X-Api-Key`) → `[{"slug":"trafalgar-square","title":"Trafalgar Square","borough_gss":"E09000033","first_checked_on":"2026-11-28","last_run_date":"2026-12-01"}]`; `GET /public/v1/landmarks/trafalgar-square/summary?from=2026-11-02&to=2026-12-02` → `{"answers":96,"failed":6,"analysed":90,"questions":2,"named_places":31,"per_model":[{"code":"gpt-4o","answers":24,"failed":0}],"small_sample":false,"within_noise":null,"data_rev":"2026-12-02a","licence":"…","note":"Counts, not a ranking."}`; `GET /public/v1/landmarks/:slug/places?from&to` → `[{"name":"…","category":"cafe","answers_naming_it":7,"of_answers":90}]`; `GET /public/v1/models` → `[{"code":"gpt-5","label":"GPT-5","provider":"openai","active":false,"retires_on":"2026-12-11","replaced_by":"gpt-6.1-sol"}]`. `ETag`, `Cache-Control: public, max-age=3600`, 60 requests/min per key, `Retry-After` on 429.
- **Unlocks.** 43:14 (open numbers for researchers, H72) as an API, 43:12/13 (monthly index and 33 borough stories: press pulls the numbers), 43:43 (a registry with a university), B-17 `data_rev`; the public map itself can read the same routes (№6).
- **Value.** Press and state ("open numbers"), honesty (denominators and failures in every payload).
- **Effort.** 1.5 days on top of P-5 aggregates (controllers, key issuance, caching); about 0.5 if P-5's static files exist and only keys are added.
- **Deps.** №3/P-5 aggregates (2 days, "Should" in week 3 or January); №6/H71 cookie-free namespace; №15 `hidden`/`is_client`; P-8 slugs and GSS codes before any public link; №12 for negatives; the lawyer before a public launch (TZ).
- **Risks.** Ranking perception → alphabetical, "Not a ranking", counts with denominators. Defamation → no texts, no "AI says X is closed". Licence undecided. Keys with e-mails → UK GDPR notice (№16: 12 months).
- **Evidence.** TZ §15 №3, №6, №15, №16 (18 Nov 2026); P-5, P-6, P-8 (`team-backend-december.md` §3, 30 Nov 2026); H72 (both juries, 1 Dec 2026); `london/README.md` "Known gaps (L-2a)" (negatives and test runs counted).
- **When.** Jan–Feb, after P-5.

### PLATFORM-12 — Partner (agency) access with per-client consent

- **What the backend builds.** `role: partner` in `air_jwt` (P-7) and `air_partner_links {partner_company_id, client_place_id, consent_token, consented_at, consented_by_user_id, scopes, revoked_at}`. Flow: the partner sends an invitation link; the client signs in and approves; the partner's JWT or API key may then read that place's analytics, facts and responses and request report tokens (H77) carrying the partner's name beside "measured by 08". Partners cannot create questions that join the nightly run except under a client place that exists, and within the cost cap (H67). Partner terms forbid promises about AI placement (H5 risk).
- **Contract shape.** `POST /api/air/v1/partner/invitations {client_email, requested_scopes: ["read:analytics","read:facts"]}` → `{id, invite_url, expires_at}`; client side `POST /partner/invitations/:token/accept {air_place_id}` → `{link_id, scopes, consented_at}`; `GET /partner/clients` → `[{link_id, place: {id, title}, scopes, consented_at}]`; `DELETE /partner/links/:id` (either side) → 204; 404 for any place not linked.
- **Unlocks.** H5 (3 reports for £87, 10 for £190 + VAT: team proposal, unverified by sales), J2 PR agencies, 43:34, H77; the jury's "10-client pack at £190–290" (jury-business §7).
- **Value.** Money (agency packs), clients (one channel instead of one-by-one).
- **Effort.** 1.5 days (links, consent flow, scope checks, tests), on top of H77 (1 day, planned) and P-7 (0.5).
- **Deps.** J5 proven; P-7; PLATFORM-3; H77 report tokens.
- **Risks.** Consent must come from the client's own sign-in, not the partner's word. The J5 test is extended to partner links. Over-promising by partners → contractual ban. PECR: partners e-mail their own clients; we do not.
- **Evidence.** `Хакатон` H5 and J2 (1 Dec 2026); jury-business §7 (30 Nov 2026); `team-backend-december.md` §2 January "partner view (2)" and §3 P-7.
- **When.** Jan (the partner view is already in the January "Could" column).

### PLATFORM-13 — API hygiene for machine clients (OpenAPI, one error body, idempotency, caching)

- **What the backend builds.** (a) `GET /api/air/v1/openapi.json` (OpenAPI 3.1) generated from routes and serializers (for example with rswag; **not verified** for their stack), so the contract becomes a file both teams can diff instead of a 1,142-line text. (b) One error body and one rule: `{ "error": { "code": "not_found" | "invalid" | "rate_limited" | "upstream_failed" | "invalid_credentials" | "insufficient_scope", "message": "…", "field": "phone"? } }`; foreign or missing id → 404; validation → 422; rate limit → 429 with `Retry-After`; provider failure → 502 `upstream_failed` with no provider text; 401 and 403 only for a missing, invalid or under-scoped credential, never for a foreign id (both frontends sign the user out on 401/403, q.108, q.138). (c) `Idempotency-Key` header on `continue_chat`, `why_because`, `existing_offering`, `weighted_offering`, `POST /summaries`, `POST /facts`: the key and result are stored 24 hours; a replay returns the stored result and makes no second LLM call. (d) `ETag` / `If-None-Match` on list reads (`/responses`, `/fact_checkings`, `/questions`) with `Cache-Control: private, max-age=60`; the `from=&to=` filters of P-3 documented in the same file. (e) `response_text` declared as GitHub-flavoured Markdown without HTML (q.96) in the schema.
- **Contract shape.** As above; example 404 body `{"error":{"code":"not_found","message":"No such question for this account"}}`; example replay: `POST /responses/88/continue_chat` with `Idempotency-Key: 7c1e…` twice → identical `{id, response_text}`, one LLM call.
- **Unlocks.** Closes q.87 (statuses), q.93 (duplicate protection), q.96 (Markdown), q.108 and q.138 (not 403), and lowers the cost of q.102/B-8 (ETag on growing lists). Every other PLATFORM idea rests on (b) and (c). Fewer rounds of written questions (36 open or open in part on 2 Dec 2026, `context-asked.md`).
- **Value.** Honesty (frontends can say why something failed), cost (no double LLM spend on retried follow-ups), speed.
- **Effort.** 1 day (error class + `rescue_from`, idempotency table with TTL, OpenAPI generation about half a day). P-3 filters are counted elsewhere.
- **Deps.** None; agree the code list with the frontends and freeze it with contract 1.8.0.
- **Risks.** 403 → 404 for foreign ids is a behaviour change, but safe: the frontends already treat 401/403 as sign-out and 404 as "not yours". Idempotency store growth → TTL. A hand-written OpenAPI file drifts → generate from code.
- **Evidence.** c171:267–271 ("standard" codes only); backend answers 87, 90 (11 Nov 2026), 108 ("не 2xx и не 403"); q.93 open since 11 Nov 2026; `context-contract.md` §10 inconsistencies 1–20 (2 Dec 2026).
- **When.** Dec week 3 if H68 is not built, otherwise Jan week 1; the error-body rule alone can ship with 1.8.0.

### PLATFORM-14 — Integration registry with a terms gate (POS and booking systems)

- **What the backend builds.** A small table that makes our legal position visible and keeps future connectors behind a gate: `air_integrations {provider_code, display_name, terms_url, terms_version, terms_read_on, allowed, allowed_reason, data_kinds[], auth_kind: oauth|none}`, seeded by us, read by `GET /api/air/v1/integrations`. Connectors are plugins behind the owner's OAuth, store copied content only with the owner's express consent, and delete it on revoke. First candidate: Square (UK Developer Terms, last updated 1 Sep 2020, read 2 Dec 2026: sellers log in via OAuth; no storing of seller content or building databases from it without the seller's express consent; scraping seller content without consent prohibited; law of England and Wales), whose location record could be a fourth source for hours, phone and website (Square's Locations field list **not verified**). Booking platforms: SevenRooms bars automated access (jury, 30 Nov 2026) → `allowed: false`; OpenTable, ResDiary, Zonal: terms not read → not offered until read. Booking tests stay human-only (H17).
- **Contract shape.** `GET /api/air/v1/integrations` → `[{"provider_code":"square","display_name":"Square","allowed":true,"terms_read_on":"2026-12-02","data_kinds":["location_hours","location_phone","location_website"],"auth_kind":"oauth"},{"provider_code":"sevenrooms","allowed":false,"allowed_reason":"Platform terms forbid automated access","terms_read_on":"2026-11-30"}]`. Connector routes, when any is built: `POST /places/:id/integrations/:provider/connect` → `{authorize_url}`; `GET /places/:id/integrations/:provider/facts` → candidate facts in the PLATFORM-6 shape with `source: "square"`; `DELETE …/connect` → 204 and deletion of copied content.
- **Unlocks.** Little in December: an honest "no" to booking-platform integration (H14 rejected by both juries), a fourth fact source for the few owners on a POS with hours in it, and a place to record each terms reading.
- **Value.** Legal clarity and honesty; small client value.
- **Effort.** 0.5 day for the registry; 1–2 days per connector later.
- **Deps.** PLATFORM-9; a lawyer's read of each terms page; Square's separate Generative AI Terms (the UK page links them; the US terms, last updated 27 Oct 2026, bar using Square content to train or enhance any AI system — whether an "AI check" counts is **not verified**).
- **Risks.** Any connector that breaches platform terms → bans and liability. POS data holds customer transactions → never pulled; location facts only. Most café owners will not connect a POS to check their hours.
- **Evidence.** Square Developer Terms, US (last updated 27 Oct 2026) and UK (1 Sep 2020), read 2 Dec 2026; jury-business 3.9 and jury-feasibility confirmed list "SevenRooms bans bots" (30 Nov 2026); `Хакатон` H14/H17 (1 Dec 2026).
- **When.** Later (Feb or after); registry rows only, connectors on demand.

### PLATFORM-15 — "Did an AI send you?" guest signal from zeroeight's own surveys

- **What the backend builds.** An internal integration between the 08 survey product and AI check. The survey gains the question "How did you find us? → an AI assistant" and, if yes, "Did it say anything wrong?" (free text, moderated, never stored with names). The backend aggregates per place and ISO week and withholds cells under five respondents. Link survey → place by `air_places.survey_id` (or by company). A weekly `guest_signals.weekly` event into PLATFORM-1 feeds the Monday message (H73).
- **Contract shape.** `GET /api/air/v1/places/:id/guest_signals?from=2026-11-02&to=2026-12-02` → `{ "weeks": [ {"iso_week":"2026-W48","respondents":140,"via_ai":9,"via_ai_wrong_fact":2}, {"iso_week":"2026-W47","respondents":4,"withheld":true} ], "note": "Of guests who answered. Not all guests answer." }`.
- **Unlocks.** H12 (+H15): the owner's first own number about AI-referred guests and the jury's reason for a second payment (jury-business §8, top 5); real guest words for the report's "what matters to guests" question later.
- **Value.** Money (month-2 retention), clients, honesty ("9 of 140 who answered", never "AI brought 9").
- **Effort.** 1 day if surveys and AI check share the Rails core (`companies`/`users` are core tables, `docs/schema.md`); 2 days if they live in separate databases (**not verified**).
- **Deps.** The surveys product already has the first question (`Хакатон` H12: "Есть: опросы и этот первый вопрос"); the owner's decision to add the second; a privacy notice on the survey.
- **Risks.** Self-selected sample (jury-business 3.15); small cells → withheld; free text may hold personal data → moderation, no names stored; no incentives for answers (H12).
- **Evidence.** `Хакатон` Тема 10, H12/H15 (1 Dec 2026); jury-business §8 (30 Nov 2026); `docs/schema.md` (core tables outside the dump).
- **When.** Jan, after the first paying clients.

### PLATFORM-16 — "How many businesses are nearby": plain counts from the FSA register (owner's request, 2 Dec 2026)

- **What the backend builds.** A weekly job `FsaRegisterImport` that downloads the 33 London authority files of the FSA Food Hygiene Rating Scheme open data (the same files the map already copies, `london-data/fsa/2026-12-01/manifest.json`) and keeps **only** `{fhrs_id, business_type, rated_or_exempt, lat, lon, authority_code, extract_date}` in `air_fsa_points` (no names, no addresses, no ratings shown). A place gets a position in one of two ways: the owner picks their own register entry by FHRS id (an id, like a Google place id), or the owner's postcode from PLATFORM-9 is matched to a register row with that postcode (the business itself). A read route counts register rows within a radius, grouped **only** into `eat` (Restaurant/Cafe/Canteen, Takeaway/sandwich shop), `drink` (Pub/bar/nightclub) and `shop` (Retailers - other, supermarkets). **No hotel, B&B, apartment or short-let group**, per the owner. The place itself is excluded from its own count.
- **Contract shape.** `PUT /api/air/v1/places/:id/register_link {fhrs_id: 1234567}` → `{fhrs_id, matched: true, position_source: "fsa_register"}`; `GET /api/air/v1/places/:id/nearby_counts?radius_m=500` (radius one of 250, 500, 1000) → `{ "radius_m": 500, "eat": 112, "drink": 19, "shop": 47, "total": 178, "self_excluded": true, "register_copy": "2026-12-01", "files_dated": {"from":"2026-11-13","to":"2026-12-01"}, "note": "Businesses on the Food Standards Agency register (rated or exempt) within 500 m. A count, not a census; not a ranking.", "licence": "Contains Food Standards Agency data licensed under the Open Government Licence v3.0." }` (numbers in the example are invented placeholders). `422 {error:{code:"no_position"}}` when the place has neither an FHRS id nor a matching postcode.
- **Unlocks.** The plain line the owner asked for on the AI check page and in the £29 report: "Within 500 m there are 112 restaurants, cafés and takeaways, 19 pubs and bars. AI named 3 places when asked about your area." This gives "named instead" (43 list, H-ideas on the report's competitor line) an honest denominator without us ranking anyone. Same numbers for the map's landmarks later if №1 coordinates land (the map currently counts in its own build).
- **Value.** Honesty (context instead of a hotel figure the owner does not trust), money (one more concrete line in the paid report, no LLM cost), press (borough stories can quote counts with their source).
- **Effort.** 1–1.5 days: the importer (33 XML files, about 82,000 rows, of which 74,550 are rated or exempt in the 1 Dec copy) 0.5; radius count with a bounding-box prefilter and haversine (or PostGIS if they have it, **not verified**) 0.5; link route, tests 0.25–0.5. Estimated by analogy with the map's own build step (L-2d §3.3), which does the same counting in one script.
- **Deps.** PLATFORM-9 postcode or the owner's FHRS id; nothing else. Independent of J4 and of the §6 decisions, except whether the line goes into the £29 report (§6 item on the report's content, pending).
- **Risks.** Register positions can sit metres off the shop front (25.7 % of rows sit on their postcode centroid, L-2d §3.4), so say "about" and use round radii; coverage differs by borough (68 %–96 % of rows have a position, L-2d §3.3), so **never compare places or areas**; virtual-office clusters (L-2d §3.3 step 5) need the same review rule; FSA terms ask to say when the data was updated (L-2d `foodSource`), hence `files_dated`. Showing ratings or names would turn it into a ranking → not in the payload.
- **Evidence.** FSA open data licence line and file list in `london-data/fsa/2026-12-01/manifest.json` (copy of 1 Dec 2026; licence: OGL v3.0, ratings.food.gov.uk terms); business-type counts computed tonight from that copy (24,405 Restaurant/Cafe/Canteen; 8,566 Takeaway/sandwich shop; 3,751 Pub/bar/nightclub; 15,464 Retailers - other; 2,273 supermarkets; 948 Hotel/B&B/guest house); L-2d spec §3.3–§3.4, §3.8 (1 Dec 2026). Owner's request, 2 Dec 2026.
- **When.** Dec week 3 if the owner wants the line in the December report; otherwise Jan week 1.

## 3. Phasing (if the owner's §6 decisions land as advised)

| Window | PLATFORM items | Backend days (est.) | Why then |
|---|---|---|---|
| Dec week 2 (7–11) | 9 (structured facts, inside J4/H68 budget) | 1 | The report form and the neutral questions need the fields anyway |
| Dec week 2–3 | 6 (site facts), only if it serves the two offers | 1–1.5 | Cuts report minutes; three dated sources |
| Dec week 3 slack (if no H68) | 13 (error bodies, idempotency, OpenAPI); 1 (event log); 10 (CSV half) | 1 + 1 + 0.5 | Closes five open questions; replaces polling |
| Dec week 3 (owner's 2 Dec note) | 16 (nearby business counts, no hotel group), if the line goes into the December report | 1–1.5 | Plain, sourced context; no LLM cost |
| Dec, founder | 7: apply for Business Profile API access | 0.1 | Approval wait is the long pole |
| Jan weeks 1–2 | 3 (API keys), 1 (if not done), 13 (if not done), 10 (full) | 1.5 + 1 + 1 + 0.5 | Prerequisites for everything external |
| Jan weeks 3–4 | 4 (MCP read-only), 2 (webhooks), 12 (partner), 8 (JSON-LD), 15 (guest signals) | 2 + 1.5 + 1.5 + 1 + 1 | Platform surface for hotels and agencies |
| Feb | 5 (OAuth 2.1), 11 (public numbers API, after P-5), 7 (GBP, after approval) | 2–3 + 1.5 + 2 | ChatGPT connector; press numbers; Google column |
| Later | 14 (integration registry, connectors on demand) | 0.5 + per connector | Low value until asked for |

Totals: about 3.5–4 days could touch December only if H68 is not built (plus 1–1.5 for PLATFORM-16 if the owner wants the nearby-count line in December); the January surface is about 11–12 days; February about 6–7 days.

## 4. Not verified (say so wherever these are used)

- Whether Rails OAuth2 libraries (for example Doorkeeper) cover RFC 9728 protected-resource metadata, RFC 8707 audience checks and DCR in their current versions; what file store the backend uses for exports; whether surveys and AI check share one database.
- ChatGPT plan requirements for custom MCP connectors (the OpenAI MCP page read 2 Dec 2026 names none); how long Google's OAuth consent-screen verification takes; Square's Locations API field list; whether an "AI check" counts as "enhancing an AI system" under Square's US terms (UK page links separate Generative AI Terms, not read).
- schema.org `Hotel` and `acceptsReservations` (not on the `LocalBusiness` page read); OpenTable, ResDiary, Zonal terms (not read).
- Whether a stored verdict derived from Business Profile API content counts as stored "Content" under Google's 30-day rule (lawyer).
- Whether a sole trader's business facts are personal data for Article 20 purposes (lawyer); the ICO guidance is under review (Data (Use and Access) Act).
- How many hotels, B&Bs and serviced apartments London really has (no outside count read); the FSA register's coverage of accommodation without food service (inferred from its scope, not measured); whether the backend has PostGIS.
- All effort figures (estimates by analogy); all model-cost figures (estimates until the ledger, H67).
- Whether the production site-reading pipeline really fetches pages today (owner 14 Nov 2026 says yes; contract samples of 10 Nov 2026 say "no internet access").

## Sources

**Web pages (URL, date read)**
- MCP specification 2025-06-18, Transports — https://modelcontextprotocol.io/specification/2025-06-18/basic/transports — 2 Dec 2026
- MCP specification 2025-06-18, Authorization — https://modelcontextprotocol.io/specification/2025-06-18/basic/authorization — 2 Dec 2026
- Anthropic, MCP connector (Messages API) — https://platform.claude.com/docs/en/agents-and-tools/mcp-connector — 2 Dec 2026
- Anthropic support, Getting started with custom connectors using remote MCP — https://support.claude.com/en/articles/11175166-getting-started-with-custom-connectors-using-remote-mcp — 2 Dec 2026
- OpenAI, Building MCP servers for ChatGPT — https://developers.openai.com/api/docs/mcp — 2 Dec 2026
- Google, Business Profile APIs policies — https://developers.google.com/my-business/content/policies — 2 Dec 2026 (no date on page)
- Google, Business Profile APIs prerequisites — https://developers.google.com/my-business/content/prereqs — 2 Dec 2026
- Google, Business Information API, accounts.locations — https://developers.google.com/my-business/reference/businessinformation/rest/v1/accounts.locations — 2 Dec 2026
- ICO, Right to data portability — https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/individual-rights/individual-rights/right-to-data-portability/ — 2 Dec 2026
- schema.org, LocalBusiness (V30.1, 2026-09-16) — https://schema.org/LocalBusiness — 2 Dec 2026
- llms.txt proposal (v2.1) — https://llmstxt.org/ — 2 Dec 2026
- Standard Webhooks, site and specification 1.0.0 — https://www.standardwebhooks.com/ and https://github.com/standard-webhooks/standard-webhooks/blob/main/spec/standard-webhooks.md — 2 Dec 2026
- Square Developer Terms, US (last updated 27 Oct 2026) — https://squareup.com/us/en/legal/general/developers — 2 Dec 2026
- Square Developer Terms, UK (last updated 1 Sep 2020) — https://squareup.com/gb/en/legal/general/developers — 2 Dec 2026
- `claude-api` skill (Anthropic model and API facts; prices cached 3 Nov 2026) — loaded 2 Dec 2026

**Project files (all under /Users/hereiam/dev/AICONNECT/)**
- `ai-connect/zeroeight-api-air-v1-contract-1.7.1-202611301500.txt` (30 Nov 2026)
- `docs/backend-questions-1.5.0.md` (answers of 11 Nov, 30 Nov 2026; open questions to 1 Dec 2026)
- `docs/hackathon-2026-12-01/Хакатон-2026-12-01.md` §3, §4, §5, §6, Темы 1, 4, 7, 9, 10, 11, 12, appendix H1–H78 (1 Dec 2026)
- `docs/hackathon-2026-12-01/team-backend-december.md` (30 Nov–1 Dec 2026); `jury-feasibility.md`, `jury-business.md` (30 Nov–1 Dec 2026)
- `docs/hackathon-backend-2026-12-02/input-43-ideas-after-backend.md`; `context-asked.md`, `context-contract.md`, `context-data.md` (2 Dec 2026)
- `ai-connect/London-Through-AI-Eyes-TZ.md` §15 (18 Nov 2026)
- `london/docs/L-2-spec.md` §10; `london/docs/L-2e-spec.md` §10, §12; `london/README.md` "Known gaps"
- `london-data/fsa/2026-12-01/manifest.json` and the 33 `FHRS5xx` files (FSA register copy of 1 Dec 2026; counts by business type computed 2 Dec 2026); `london/docs/L-2d-spec.md` §3.3–§3.11; `london/src/copy/en.ts:445–490` (read only)
- `docs/schema.md` (Oct 2026); `docs/competitors.md` (Oct 2026); `docs/design-facts-55-49/strategy.md` (1 Dec 2026)
