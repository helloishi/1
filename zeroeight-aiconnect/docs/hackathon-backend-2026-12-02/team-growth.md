# Team growth: growth loops and notifications (backend hackathon, 2 Dec 2026)

Scope given to this team: Monday email "what changed for you", WhatsApp/SMS weekly fact, partner/agency role and CSV, "add my place" and station votes, referral between neighbours on one street, BIDs bulk view, local newspapers' monthly numbers, press embed of a number with a link. Everything consent-based and UK-lawful.

What this file is: 15 ideas (GROWTH-1 … GROWTH-15) of what the **backend** should build so that each loop can exist, each with a draft contract shape the Rails team can start from. Nothing here is a backend decision; we propose, the backend decides. Nothing is invented: every number or outside claim carries a source with the date it was read, or is marked "not verified".

Inputs read (all under `/Users/hereiam/dev/AICONNECT/`): the three context files of tonight (`context-asked.md`, `context-contract.md`, `context-data.md`), the contract 1.7.1 (`c171:NNN` = line), `docs/backend-questions-1.5.0.md`, `docs/hackathon-2026-12-01/Хакатон-2026-12-01.md` (§3, §4, §5, §6, H1–H78), `team-backend-december.md`, `jury-feasibility.md`, `jury-business.md`, `team-local-money.md`, `team-state-media-nonprofit.md`, `team-winwin-big.md` and `team-map-bold.md` (grep only), `docs/hackathon-backend-2026-12-02/input-43-ideas-after-backend.md` ("43: N"), `london/docs/L-2e-spec.md` §10 and §12, `london/README.md` "Known gaps", `ai-connect/London-Through-AI-Eyes-TZ.md` §4 (`air_requests`), scenario 5 and §17 events, `docs/competitors.md`, `docs/design-facts-55-49/strategy.md`. Web pages read today are in §5.

---

## 0. Ten lines

1. **December is full.** The plan already consumes the 10.5 backend days (team-backend-december §2). The only growth items with December days are the ones already in it: H77 revocable link + CSV (1 d, 14–18 Dec if there are not ten payments), H71 cookie-free namespace (0.5 d), H73 Monday e-mail text for three places (1 d, 21–23 Dec), the role flag (0.5 d, Could). This file shapes those four and puts everything else in January and February.
2. **Consent must live on the server.** The browser stores nothing but `air_jwt` (c171:7), the contract has no subscription, consent, token or unsubscribe field (context-contract §5, G24). One consent ledger (GROWTH-1) is the foundation for e-mail, WhatsApp, SMS and the partner role.
3. **Who we may e-mail.** ICO (read 2 Dec 2026): sole traders and non-LLP partnerships are "individual subscribers": marketing e-mail/SMS only with consent or the soft opt-in (existing customer, similar service, opt-out offered at collection and in every message). Companies and LLPs are "corporate subscribers": the PECR e-mail rule does not apply, but identity and a valid opt-out address are required. "If you are unsure … treat the details as belonging to an individual subscriber." Fines for PECR breaches are now at UK GDPR level (law-firm summaries of the 5 Feb 2026 commencement, search results of 2 Dec 2026; not verified on legislation.gov.uk).
4. **WhatsApp is electronic mail in PECR terms** (our reading of the ICO's "any similar message that is stored electronically"; WhatsApp is not named on the page) and Meta requires an opt-in that names the business (Meta opt-in page, read 2 Dec 2026). Since 1 Oct 2026 Meta charges per delivered template message by category; the 1,000 free messages a month are **service** messages (replies inside a 24-hour window), not templates; the UK is a standalone market whose marketing rate went "Higher" on 1 Jul 2026 (Meta pricing page, read 2 Dec 2026). So: e-mail first, WhatsApp in January, SMS only if an owner asks.
5. **Referral: we never e-mail the neighbour.** ICO: an organisation that "instigates" a message is responsible for it; friend-detail schemes are advised against. The owner hands a card or sends the link; the backend only issues codes and attributes.
6. **The digest speaks only when it is sure.** The unit is the question, not the answer (jury C); fewer than 24 answers a side or a model change in the window → "no confident change this week". No LLM is needed for the digest: numbers plus one templated fix.
7. **Public files carry counts, never names of businesses, never "recommended"** (Хакатон §2 theme 3 rule; team-state-media §2). Borough numbers (GROWTH-11) and the press embed (GROWTH-12) depend on the aggregates (№3 / P-5) and on `gss_code` and slugs (P-8).
8. **No cookies on anything public.** The API server today sets a `visit_uuid` cookie and a second HttpOnly cookie on API responses (staging, 24 Nov 2026; context-data §2.5). The public namespace (H71) must set none: the PECR "statistical purposes" exception "does not allow you to monitor or track individual visitors" (ICO exceptions page, read 2 Dec 2026).
9. **Votes and requests are a queue, not a ranking.** Stations are transport infrastructure, not businesses; "add my place" counts per landmark feed the owner's CSV load (№5), never a paid place. The jury's advice on H63 (a queue by requests, unlinked from sales) is followed.
10. **Owner decisions pending (§6 of 1 Dec)** that these ideas lean on: free check = 3 questions (GROWTH-3, GROWTH-5), £29 incl. VAT and the first ten at £20 (GROWTH-5 reward wording), neutral English fact question J4 (GROWTH-8, GROWTH-9, GROWTH-13), H63 (GROWTH-10 explicitly does not link votes to sales). Nothing here decides them.

---

## 1. Rules every idea follows

| Rule | Where it comes from | What it means for the backend |
|---|---|---|
| Browser requests only to `/api/air/v1/*` and `/ai-connect/*`; nothing stored but `air_jwt` | c171:6–7 | Unsubscribe pages, verdict links, embeds and public requests all live under `/api/air/v1/public/*` or `/ai-connect/*`; every "remember" is a server field |
| Every route needs a Bearer JWT today; no public, role-gated or token-only path exists | c171:12–19, 196–264; context-contract §0 | A `public/` namespace (H71, №6) and a `role` claim (P-7, B-18) come first; a 7-day HS256 JWT with `scp: "user"` (c171:11 decoded) cannot gate a partner |
| Marketing e-mail/SMS to individual subscribers: consent or soft opt-in; corporate: identity + opt-out | ICO B2B and electronic-mail pages, read 2 Dec 2026 | `air_subscriptions.subscriber_kind` with default `individual`; `consent_text`, `consent_at`, `opted_out_at`; one-click unsubscribe |
| Instigating a message makes us responsible for it | ICO electronic-mail page, read 2 Dec 2026 | No "send to my neighbour" button; referral codes only |
| Storage/access on a device needs consent except five cases; analytics may not track individuals; embedded content must set nothing on load | ICO exceptions page, read 2 Dec 2026 | Public endpoints: `Set-Cookie` never; counts from server logs only; `view_id` lives in page memory (TZ §17, decision 31) |
| Owner-typed facts only; Google: place ID may be stored, names/addresses/reviews may not | team-backend-december §5 (terms checked 30 Nov 2026) | Street/neighbour features use the owner's own postcode and the FSA register (OGL), never Google |
| Counts with denominators; the question is the unit; no before/after across a model change | jury C; team-state-media §2 | Digest and borough files carry `served_model` sets and `small_sample` flags (needs P-1, P-2) |
| No pay for reviews; the first-ten discount is for being first | J6 | Referral reward = a free 30-day re-check, never cash, never tied to a testimonial |
| Keep the failed row, add a retry row; no silent model swap | team-backend-december §7 | Digest numbers use `status = ok` rows only (P-1) |

---

## 2. Ideas

Effort estimates are backend days, by analogy with the December plan's own sizing (team-backend-december §2: H73 Monday e-mail 1 d, H77 link + CSV 1 d, H71 namespace 0.5 d, role flag 0.5 d, partner view 2 d) and two rules of thumb: a Rails table with its scaffold routes, scoping and tests ≈ 0.5 d; a background job with one third-party integration ≈ 1 d. They are estimates, not commitments.

### GROWTH-1. Consent ledger and one-click unsubscribe (foundation)

- **What the backend builds.** One table for every channel address and its consent, and the unsubscribe path. `air_subscriptions {id, company_id, air_place_id, channel (email|whatsapp|sms|post), address, purpose (digest|fact_weekly|partner|transactional), subscriber_kind (corporate|individual|unknown), consent_text_version, consent_at, consent_source (order_form|street_paper|app|partner_link), opt_out_offered_at_collection (bool), opted_out_at, unsubscribe_token (random, 128-bit), created_at, updated_at}`. Rule in code: `unknown` is treated as `individual` (ICO). A send is allowed only when `opted_out_at IS NULL` and (`subscriber_kind = corporate` or `consent_at IS NOT NULL` or soft-opt-in conditions hold: a paid order exists for the place, `opt_out_offered_at_collection = true`, purpose is a similar service). Every outgoing message carries `List-Unsubscribe` and `List-Unsubscribe-Post` headers (RFC 8058 one-click; standard known, not re-read today) and a footer with the sender's identity and postal address.
- **Contract shape.**
  - `GET /api/air/v1/subscriptions?air_place_id=` → `[{id, channel, address_masked, purpose, subscriber_kind, consent_at, opted_out_at}]` (own company only).
  - `POST /api/air/v1/subscriptions {subscription: {air_place_id, channel, address, purpose, consent_text_version, consent_source, opt_out_offered_at_collection}}` → 201 the row; 422 on a missing consent for an individual subscriber.
  - `DELETE /api/air/v1/subscriptions/:id` → 204 (sets `opted_out_at`, keeps the row for the suppression list; ICO: keep a "do not contact" list).
  - `GET /api/air/v1/public/unsubscribe/:token` → 200, a plain HTML page "You will get no more e-mails about {place}" (idempotent); `POST /api/air/v1/public/unsubscribe/:token` with body `List-Unsubscribe=One-Click` → 200 (RFC 8058). No JWT, no cookie, rate-limited.
  - The order form of P-4 gains `marketing_opt_out (bool)` and `consent_text_version` so the soft opt-in is lawful from the first £29 (the Stripe Payment Link custom fields must not carry personal data: team-local-money §Payment, 30 Nov 2026; the post-payment form does).
- **Unlocks.** Every notification idea below (GROWTH-2, 8, 9, 15), the partner consent (GROWTH-7); 43: 32, 33; H73, H16.
- **Value.** State and honesty: the one place that proves we may write to someone; it is what turns "Monday e-mail" from a risk into a product. Money indirectly: the second month (Хакатон §3 "Что после отчёта").
- **Effort.** 1 d (one table, four routes, the public page, headers in the mailer; 0.5 d table + 0.5 d routes and tests).
- **Deps.** None in the contract. For e-mail delivery: a provider with bounce and complaint webhooks (not named here; the backend's choice).
- **Risks.** Legal: wrong `subscriber_kind` → marketing to a sole trader without consent (mitigated by the default and GROWTH-14). Honesty: a "consent" ticked in the street on paper must be stored with the text shown (`consent_text_version`). ICO guidance is "under review" after the Data (Use and Access) Act (banner on both ICO pages, read 2 Dec 2026): re-read when it changes.
- **Evidence.** c171:7 (nothing but the JWT in the browser); context-contract §5 row "Email / notification" and G24; ICO B2B page and electronic-mail page (read 2 Dec 2026); gov.uk DUAA commencement page (updated 12 Oct 2026): most of Part 5 in force 5 Feb 2026; PECR fine level at UK GDPR level: law-firm summaries only (search, 2 Dec 2026), not verified.
- **When.** 21–23 Dec together with H73 if that slot survives; otherwise January week 1. It is the first growth item in any order.

### GROWTH-2. Monday digest job: "what changed for you" (H73, 43: 32)

- **What the backend builds.** A weekly job (Monday 07:00 Europe/London) that computes, per place with an active subscription, a digest from stored rows only, no LLM call, and sends it by e-mail. `air_digests {id, air_place_id, week_start (date, Monday), payload_json, status (computed|sent|skipped_no_consent|skipped_no_data|skipped_model_change), sent_at, created_at}`. Payload: `this_week {answers_ok N, named_in X, questions Q, by_model [{served_model, answers, named}]}`, `last_week {…}`, `confident_change (bool)`, `change_line` (templated: "named in 5 of 24 answers, last week 4 of 24: no confident change"), `instead [{title, count}]` (top three from the week's mentions minus the client's matches, alphabetical when tied, label "not a ranking"), `one_fix {kind (web_offering|suggested_offering|rejected_fact|site_check), title, url}`, `models_note` (e.g. "gpt-5 was switched off on 11 Dec 2026; this week's numbers use gpt-6.1-sol" from `llms[].retires_on / replaced_by`). Rules: count only `category = question`, `status = ok`, `run_kind = plan` rows; `confident_change = false` when N < 24 a side, when the served-model set differs between the weeks, or when |X/N − X'/N'| is within the binomial noise at those sizes (one line in the methodology sheet). No open-tracking pixel, no click tracking per person (ICO: tracking individuals needs consent); clicks carry `src=digest` only (GROWTH-4).
- **Contract shape.**
  - `GET /api/air/v1/digests?air_place_id=&limit=8` → `[{id, week_start, status, payload}]` so the AI check page can show the same "This week" card (reuse: one source of truth for the e-mail and the screen).
  - `GET /api/air/v1/public/digests/:token` → the same payload for the e-mail's "see online" link; token per digest, expires after 90 days, numbers only, no answer text.
  - `POST /api/air/v1/digests/preview {air_place_id}` → the computed payload without sending (for the owner to read before the first real send; the 21–23 Dec "text for three places" can come from this).
- **Unlocks.** 43: 32; H73; the second payment ("панель не откроют, письмо прочтут", Хакатон theme 7); competitors' "results by email / weekly summary" (competitors.md row 8).
- **Value.** Clients and money: the reason for month two of the £79 plan (Хакатон §3). Honesty: a digest that says "no confident change" most weeks is the product promise, not a failure.
- **Effort.** 1.5 d (the plan's 1 d covers text for three places by hand; the job, the three routes and the e-mail template add 0.5 d).
- **Deps.** GROWTH-1 (consent); P-1 `status`, `served_model` on responses (H65/H66, week 1–2 of the plan); P-2 `retires_on / replaced_by` for the models note; `run_kind` (№3) or, until it exists, `category = question` only.
- **Risks.** Honesty: on small numbers noise looks like growth (Хакатон H73 risk); mitigated by the 24-a-side rule and the model-set rule. Legal: for a free-tier address the digest is marketing → consent at sign-up; for a paying client it is a service message about their plan, still with an unsubscribe. Cost: none beyond e-mail delivery.
- **Evidence.** Хакатон theme 7 H73 (+H16), 1 Dec 2026; team-backend-december §2 (H73 1 d, 21–23 Dec); jury C "the unit is the question"; competitors.md rows 6 and 8 (Oct 2026); c171:609–665 (what a response row carries today: no status, no served model).
- **When.** Text for three places 21–23 Dec (as planned); the job and routes January week 2, after P-1 is on production.

### GROWTH-3. Public requests: "add my place", "ask us to check here", "tell me when you ask here" (№16, H10, 43: 35)

- **What the backend builds.** The `air_requests` table the TZ already defines (TZ §4, 18 Nov 2026) plus a demand count per landmark. `air_requests {id, kind (add_place|question_suggestion|notify_when_asked|correction|export|free_check), name, email, phone, place_title, postcode, website_url, air_point_id, question_text, purpose, url_with_filters, src, status (new|in_progress|done|declined), closed_at, delete_after, created_at}`. Retention as the TZ decided: e-mail kept 12 months and deleted on request (decision 16); the `notify_when_asked` address is deleted right after the one e-mail it exists for. No IP stored; abuse control by a salted daily hash of IP + user agent held in memory (Redis or Rails cache) for 24 h only, plus a honeypot field; no third-party captcha (cookies).
- **Contract shape.**
  - `POST /api/air/v1/public/requests {request: {kind, name?, email?, place_title?, postcode?, website_url?, air_point_id?, question_text?, src?}}` → 201 `{id, status: "new"}`; 422 with a flat body on a missing field; 429 over the limit (10 a day per hash). No JWT, no `Set-Cookie`.
  - `GET /api/air/v1/requests?status=&kind=` (role owner, P-7) → the list; `PATCH /api/air/v1/requests/:id {request: {status}}`.
  - `GET /api/air/v1/public/map/demand.json` → `{generated_at, points: [{air_point_id, requests_30d}]}`, counts only, nightly; the map's "Not asked yet" chip can say "12 people asked us to check here".
- **Unlocks.** 43: 35 ("Моё место здесь?"), 43: 36 partly; H10 (door to the £29 report), H51 fog ("клик по туману ведёт к H10"); TZ `Suggest a question` (P1) and `Ask us to check here`; the first demand signal the TZ says we lack entirely (TZ line 1387).
- **Value.** Clients: every request is a warm lead who typed their own address; honesty: "not asked yet" becomes a queue people can join; state: a measured demand curve for the owner's CSV loading of new landmarks (№5: the founder loads CSV through Active Admin).
- **Effort.** 1 d (table + public POST with rate limit 0.5 d; owner routes and the nightly count 0.5 d).
- **Deps.** H71 cookie-free namespace (0.5 d in the plan) so the public POST sets no cookie; P-7 role for the owner routes (until then, any signed-in account of the owner's company).
- **Risks.** Legal: e-mail and name are personal data: privacy notice, retention job, ICO fee check (jury B). Honesty: a request count is not a vote on quality; the chip must say "asked us to check", never "popular". Abuse: a hashed IP is still personal data (ICO pseudonymisation guidance, 28 Mar 2025, via search 2 Dec 2026): keep it in memory for 24 h, never in the database.
- **Evidence.** TZ §4 `air_requests` row and §15 №16 (18 Nov 2026); context-asked §2 row №16; Хакатон theme 5 H10 (1 Dec 2026); ICO exceptions page (read 2 Dec 2026) for the no-cookie rule.
- **When.** 14–18 Dec alongside H71 if there are no ten payments by then (the plan's own branch); otherwise January week 1.

### GROWTH-4. Cookie-free events and `src=` funnel for the loops (№18)

- **What the backend builds.** `air_events {id, event, anchor (air_point_id)?, place_slug?, src, view_id, build, created_at}` written from `POST /api/air/v1/public/events` (sendBeacon), no IP, no cookie; `src` values reserved for the loops: `digest`, `embed`, `ref`, `card`, `press`, `bid`. A weekly roll-up `air_funnel_weeks {week_start, src, map_opens, requests, orders}` and a role-gated read. This is how we learn whether any loop works without tracking a person.
- **Contract shape.**
  - `POST /api/air/v1/public/events {event, anchor?, place?, src?, view_id, build}` → 204; events as the TZ lists them (`map_open`, `anchor_open`, `place_open`, `explain_click`, `suggest_open`, `free_check_click`, `request_submit`, `print`, `share`, `search_no_result`) plus `embed_view` (server-side from the embed endpoint's log, GROWTH-12) and `ref_redeem` (GROWTH-5).
  - `GET /api/air/v1/ops/funnel?weeks=8` (role owner) → `[{week_start, by_src: [{src, map_opens, requests, orders}]}]`.
  - `POST /api/air/v1/public/client_errors {message, build, url}` → 204 (TZ №18).
- **Unlocks.** The measurement of GROWTH-2, 5, 11, 12, 13; TZ §1 metrics (decision 31); 43: 10 (public map) needs it on day one.
- **Value.** State: the owner's kill rules ("4 of 40 conversations", Хакатон §3) get numbers for the online channels too; jury-business §7: "nobody says where 300 visits come from".
- **Effort.** 1 d (table, two public POSTs, roll-up job, one read).
- **Deps.** H71 (no cookies on the public namespace); P-7 for the read.
- **Risks.** Legal: `view_id` is random and lives only in page memory (TZ §17), so no device storage is used and the PECR cookie rule is not engaged; the statistical exception forbids tracking individuals, so no joins to e-mail addresses ever. Honesty: counts of opens are not people.
- **Evidence.** TZ §17 events table and decision 31 (lines 29, 813, 1391; 18 Nov 2026); TZ §15 №18; ICO exceptions page (read 2 Dec 2026).
- **When.** 14–18 Dec with H71 if the week is free; otherwise January week 1.

### GROWTH-5. Referral codes between neighbours on one street (no e-mail from us)

- **What the backend builds.** Codes an owner can hand to the next door, redeemed at order or at the free 3-question request; attribution and a non-cash reward. `air_referrals {id, referrer_air_place_id, code (8 chars, unambiguous alphabet), kind (card|link), max_redemptions (default 10), redemptions_count, created_at, revoked_at}`; `air_referral_redemptions {id, air_referral_id, order_id?, request_id?, redeemed_at, reward_state (pending|granted|void), reward_kind (recheck_30d)}`. Reward: when the neighbour's report is delivered, the referrer's place gets one free 30-day re-check (GROWTH-9 schedule), never money, never conditional on a review (J6). The street framing is opt-in: `air_places.share_on_street (bool)`; a street count "N places on {street} have checked" appears only when N ≥ 3 and every counted owner opted in; no names. Street comes from the owner-typed postcode and street name (P-4 form), not from Google.
- **Contract shape.**
  - `POST /api/air/v1/referrals {referral: {air_place_id, kind}}` → 201 `{id, code, url: "/ai-connect/r/{code}"}`; `GET /api/air/v1/referrals?air_place_id=` → `[{code, redemptions_count, rewards_granted}]`; `DELETE /api/air/v1/referrals/:id` → 204 (revoke).
  - `GET /api/air/v1/public/referrals/:code` → `{valid: true, offer: "free_check_3q"}` or 404 (no referrer data leaks).
  - `POST /api/air/v1/public/orders` (P-4) and `POST /api/air/v1/public/requests` (GROWTH-3) accept `ref_code` and write a redemption.
  - December without code: the Stripe Payment Link custom field (≤ 255 chars, no personal data) can carry the code and the founder attributes by hand.
- **Unlocks.** H11/H57 street walk of 5 Dec (a code on each printed sheet), H58 window card, J3 "moment of change" ("your neighbour just checked; you changed your hours?"), 43: 35 adjacent; the first ten (Хакатон §3: 5–9 of them "с улицы").
- **Value.** Clients at near-zero acquisition cost; the only channel in the plan that is not the founder's own hours after the first visit.
- **Effort.** 1 d (two tables, four routes, the hook in orders/requests).
- **Deps.** Owner decisions §6 items 1–2 (what the free offer and the price are); P-4 orders for automatic redemption (by hand before that).
- **Risks.** Legal: the backend never sends anything to the neighbour (ICO: instigation = responsibility; friend-detail schemes advised against); the owner shares by hand. Honesty: a reward must not read as "pay for a review"; the wording is the owner's (J6). Abuse: codes capped and revocable. Consumer law: the neighbour buys for a business (checkbox, team-local-money §Payment).
- **Evidence.** ICO electronic-mail page on viral marketing (read 2 Dec 2026); J6 and Хакатон §3 "Откуда первые десять" (1 Dec 2026); team-local-money §Payment on Stripe custom fields (30 Nov 2026).
- **When.** January week 2; the paper version from 5 Dec needs no backend.

### GROWTH-6. Revocable report links and CSV (H77, 43: 34)

- **What the backend builds.** A stored report artefact and tokenised links to it. `air_reports {id, order_id?, air_place_id, kind (venue_report|fact_fix|hotel_month|bid_session), payload_json, pdf_path?, served_models (json), created_at}`; `air_report_links {id, air_report_id, token (128-bit), label, created_by_user_id, expires_at, revoked_at, views_count, last_viewed_at}`. Hand-made December reports are stored as `payload_json` by the founder (admin), so the link exists before H68.
- **Contract shape.**
  - `POST /api/air/v1/reports/:id/links {link: {label, expires_in_days (default 90)}}` → 201 `{token, url: "/ai-connect/report/{token}", expires_at}`; `GET /api/air/v1/reports/:id/links`; `DELETE /api/air/v1/report_links/:token` → 204 (sets `revoked_at`).
  - `GET /api/air/v1/public/reports/:token` → report JSON, or `{status: "preparing"}`, or **410 Gone** when revoked or expired (never 401/403, which sign a user out). No `Set-Cookie`.
  - `GET /api/air/v1/public/reports/:token.csv` → rows `date, served_model, question_text, named (yes|no), position, answer_id, sources_count`; **no answer text** in the CSV (answer text with search results must be shown with clickable citations: OpenAI terms, jury B; the HTML view carries them when №14 exists).
- **Unlocks.** 43: 34 (agency link), 43: 31 (report by link), H5 partner pack, H77; the hotel pilot's monthly "before/after" sheet (H39) as a link instead of an attachment.
- **Value.** Money: the hand-over object partners pay for (H5: 3 for £87, 10 for £190 + VAT, proposals); clients: one link to forward to a web designer. Honesty: a revocation is the owner's right of withdrawal.
- **Effort.** 1 d (as the plan sizes H77).
- **Deps.** J5 foreign-id test before any link exists (jury G.2 "before any paid report or partner link"); P-1 `served_model` so the CSV is honest across 11 Dec; H68/P-4 for automatic reports (optional).
- **Risks.** Legal: a report names other businesses AI named ("who AI names instead"): private to the owner, low risk (jury B defamation note); the CSV must not become a public file. Security: tokens are bearer secrets: 128-bit random, HTTPS only, rate-limited, `Referrer-Policy: no-referrer` on the page.
- **Evidence.** team-backend-december §2 (H77, 1 d, 14–18 Dec) and §3 P-4 shape; jury-feasibility G.2 and B; q:108 / q:138 (never 401/403 for a foreign id).
- **When.** 14–18 Dec if there are no ten payments (the plan's branch); otherwise January week 1.

### GROWTH-7. Partner/agency role with end-client consent (P-7, H5, J2)

- **What the backend builds.** The `role` claim plus a partner-to-client link that exists only with the client's recorded consent. JWT gains `role: owner|client|partner` (P-7). `air_partners {id, company_id, title, terms_version, terms_accepted_at, logo_path?}`; `air_partner_clients {id, air_partner_id, air_place_id, consent_token, client_consent_at, client_email_hash, status (invited|active|ended), ended_at}`. The partner terms (owner-written) forbid promising placement ("попадёте в ChatGPT", H5 risk) and are versioned.
- **Contract shape.**
  - `GET /api/air/v1/partner/clients` (role partner) → `[{air_place_id, title, status, last_report_at}]`; only `status = active` rows return data.
  - `POST /api/air/v1/partner/clients {client: {air_place_id?, place: {title, air_category_id, website_url}, client_email}}` → 201 `{status: "invited"}`; the backend e-mails the end client **one transactional invitation** (not marketing: it is the client's own service request via their agency) with `/ai-connect/partner-consent/{token}`.
  - `GET /api/air/v1/public/partner_consents/:token` → the consent page data `{partner_title, place_title, what_is_shared}`; `POST /api/air/v1/public/partner_consents/:token {accept: true}` → `client_consent_at` set.
  - `GET /api/air/v1/partner/reports.csv` → one row per client report: `place, report_kind, date, named_x, named_n, questions, served_models, link` (links from GROWTH-6).
  - Scoping: every partner route returns 404 for a place without an active consent row (J5 test extended to partner ids).
- **Unlocks.** 43: 34; H5 (+H77); J2 (PR agencies); B-18 (the map's service panel "only us"); 43: 37 ops view gating.
- **Value.** Money: the one buyer type that already bills monthly and must show results (jury-business §7); the owner's time is the limit (jury G.4), a partner multiplies it.
- **Effort.** 2 d (the plan's January "partner view (2)": role claim 0.5, two tables and routes 1, consent flow 0.5).
- **Deps.** P-7 role claim; GROWTH-1 (consent storage), GROWTH-6 (links); J5 scoping test; owner-written partner terms.
- **Risks.** Legal: the end client's e-mail is personal data; the invitation must come at the client's request through the agency (a transactional message), and the consent page must say what is shared. Business: a partner promising placement; the terms and a `terms_version` on every report footer. Honesty: a partner's logo on a report must sit next to "measured by 08" and the Anthropic-required notice (jury G.3).
- **Evidence.** team-backend-december §2 (January partner view 2 d), §3 P-7; Хакатон theme 1 H5 and theme 5 J2 (1 Dec 2026); c171:11 decoded JWT (`scp: "user"`, no role); jury-business §7.
- **When.** January weeks 2–3; "в декабре никому ещё не предлагать платно" (H5).

### GROWTH-8. One-tap fact verdicts by e-mail, WhatsApp webhook in January (F-5, H16, 43: 33)

- **What the backend builds.** Signed single-use links so an owner can mark a fact answer Correct / Wrong without signing in, and the "2 answers are waiting" message that carries them; later the same verdict path behind WhatsApp buttons. `air_verdict_tokens {id, air_fact_checking_id, token, expires_at, used_at}`; `air_message_log {id, air_subscription_id, channel, template, provider_message_id, sent_at, delivered_at, cost_minor_units, currency}`. Weekly job: for each place with `fact_weekly` consent and ≥ 1 fact check in `received` status, send one message with the question, the model's statement (quote), and two links. Rule: send **only neutral-kind checks** (J4) once they exist; echo-kind checks are not worth an owner's tap (strategy.md: the echo measures retelling).
- **Contract shape.**
  - `GET /api/air/v1/public/verdicts/:token?status=approved|rejected` → 200 HTML "Thanks, marked as Wrong. Add a note?" (idempotent; the second click shows the stored verdict); writes through the same path as `PATCH /api/air/v1/fact_checkings/:id {status, comment}` (c171:321–323); 410 when expired or used.
  - `POST /api/air/v1/public/verdicts/:token {comment}` → 200 (optional note, ≤ 500 chars).
  - `GET /api/air/v1/fact_checkings?status=received&air_place_id=` (filter requested in q:125/q:138 terms) so the front can show the same "2 answers are waiting" line.
  - WhatsApp (January): `POST /api/air/v1/public/whatsapp_events` (provider signature check) mapping button payloads `verdict:{token}:approved|rejected` to the same write; outgoing templates registered as `utility` ("your requested check is ready") with the owner's opt-in text stored in `air_subscriptions.consent_text_version`.
- **Unlocks.** 43: 33 (fact in WhatsApp weekly), F-5 (strategy.md ask 5: "расписание и письмо «2 ответа ждут»"), H16/H42, H31 register later (owner-marked facts), the "reason to return monthly" the facts page lacks (strategy.md "Чего не обещаем").
- **Value.** Clients: the cheapest retention message there is: one tap. Honesty: the owner, not us, says whether AI is right; state: later the only dataset of that kind (H31, publish only from 50–100 businesses).
- **Effort.** E-mail version 1 d (token table, two public routes, weekly job, template). WhatsApp +2 d (BSP onboarding, template approval, webhook, message log) — January.
- **Deps.** GROWTH-1; J4 neutral kind (q:137; owner decision §6.5) for the content to be worth a tap; q:136 re-ask for a second round; q:138 enumerated statuses (`failed`) so we never send a failed check.
- **Risks.** Legal: WhatsApp is "electronic mail" in PECR terms (our reading) and Meta requires an opt-in naming the business; paper opt-ins from the street walk are allowed by Meta ("in person or on paper") if they name the business and the channel purpose. Cost: template messages are charged per delivered message by category; the 1,000 free a month are service messages, not templates (Meta pricing, read 2 Dec 2026); UK rates are in the rate card (not read). Honesty: never send an echo-kind check as "AI says"; never a failed check.
- **Evidence.** c171:39–47 (fact checkings), c171:321–323 (PATCH status/comment), c171:371 and c171:438 (the echo), strategy.md asks 2, 3, 5 (1 Dec 2026); Хакатон theme 7 H73 (+H16) "WhatsApp позже"; team-winwin-big idea 2 (30 Nov 2026) corrected on the free allowance; Meta pricing and opt-in pages (read 2 Dec 2026); ICO electronic-mail page (read 2 Dec 2026).
- **When.** E-mail version January week 2 (after J4 lands); WhatsApp February at the earliest.

### GROWTH-9. "You changed something, does AI know?" re-check schedule (J3 + q:136)

- **What the backend builds.** A schedule table and job that re-asks a place's neutral questions at set moments and feeds the result into the digest, so the product has a reason to be opened at the owner's moment of change. `air_recheck_schedules {id, air_place_id, trigger (fact_edited|order_day_30|referral_reward|monthly), air_fact_id?, due_on, run_id?, status (planned|done|skipped_cap|failed), created_at}`. Triggers: `PATCH /facts/:id` on a neutral-kind fact plans a re-ask at +7 and +30 days; a delivered report plans `order_day_30`; GROWTH-5 grants `referral_reward`. The job runs the re-ask (q:136: `POST /facts/:id/recheck` or the question-set rerun of P-4 §6 step 12) under the ledger cap (H67) and keeps every round (`round` on checks).
- **Contract shape.**
  - `GET /api/air/v1/recheck_schedules?air_place_id=` → `[{trigger, due_on, status, fact_id}]` for the facts page line "we will ask again on 9 Jan".
  - `POST /api/air/v1/facts/:id/recheck` (q:136) → 202 `{round}`; `GET /api/air/v1/fact_checkings?air_fact_id=&round=`.
  - Digest payload gains `rechecks [{fact_title, before: {stated_value, verdict}, after: {stated_value, verdict}, served_model}]`, shown only when `served_model` is the same before and after (jury C).
- **Unlocks.** 43: 19, 20 (было → стало; H2 £49 with a 30-day repeat), 43: 23 (seasonal, with H76 windows), J3 "sell at the moment of change", the £15 day-30 re-check (Хакатон §3 "Что после отчёта", proposal).
- **Value.** Money: H2's refund rule needs a scheduled repeat; clients: the single best reason to come back ("Пока нет повторного вопроса, повод один – у вас что-то изменилось", strategy.md).
- **Effort.** 1 d on top of q:136 (table, job, two routes); q:136 itself is in the facts cluster, not sized here.
- **Deps.** q:136 re-ask route with rounds; J4 neutral kind; H67 ledger and cap; P-1 `served_model`; GROWTH-2 for the digest line.
- **Risks.** Cost: automatic re-asks multiply the bill; every schedule runs under the monthly cap and `skipped_cap` is a visible status. Honesty: before/after across a model change is void (gpt-5 off 11 Dec 2026, gpt-4o snapshots 14 Jan 2027; verified 30 Nov 2026): the digest hides the comparison and says why.
- **Evidence.** context-asked §1 rows 128, 136, 137; strategy.md asks 2–3 and "Чего не обещаем" (1 Dec 2026); Хакатон theme 1 H2 and theme 5 J3; jury C; team-backend-december §0.1 (model dates).
- **When.** January weeks 3–4, after q:136 and J4.

### GROWTH-10. Station votes: "put my station on the map" as a public queue (43: 36)

- **What the backend builds.** Aggregate-only votes for public-transport stations by their NaPTAN code (the map already carries NaPTAN area 940 stations; context-data §5), feeding the owner's landmark queue, never a ranking of businesses and never linked to sales (jury on H63). `air_votes {id, subject_kind (station), subject_code (NaPTAN AtcoCode), day (date), count}` as a daily counter (no per-vote rows). Anti-gaming: one vote per `view_id` per day in memory, a salted daily hash of IP + user agent for 24 h in memory, hard cap 1,000 a day per code.
- **Contract shape.**
  - `POST /api/air/v1/public/votes {subject_kind: "station", subject_code, view_id}` → 204 (always 204, even when de-duplicated; nothing to learn from the response). No cookie.
  - `GET /api/air/v1/public/map/votes.json` → `{generated_at, min_published: 10, subjects: [{subject_code, name, votes_30d}]}` alphabetical, only codes with ≥ 10 votes, with the line "A queue of requests. Not a ranking." in the file.
  - Owner side: `GET /api/air/v1/ops/queue` (role owner) → votes and `air_requests` counts per station/landmark side by side, for the CSV load of new points (№5).
- **Unlocks.** 43: 36; the map's "Not asked yet" states; H51 fog; the TZ's "Рост" stage (100 more landmarks) chosen by demand instead of by guess.
- **Value.** Press and community: Londoners vote for their station; state: a demand record the owner can show a borough or BID. Money: none directly, and by design not linked (H63 advice).
- **Effort.** 1 d (counter table, two public routes, aggregation, rate limit).
- **Deps.** H71 cookie-free namespace; the public map launch (№3, №6, №12 stop-factors) so there is a page to vote on; the station list the map already has (NaPTAN, OGL).
- **Risks.** Honesty: a vote count is a request count, not a judgement of a place; stations are infrastructure, so no business is ranked. Abuse: cheap to game; publish from 10, cap per day, say so. Legal: no personal data stored (counters only); the in-memory hash is pseudonymised personal data for 24 h: documented in the privacy notice.
- **Evidence.** input-43 row 36 (2 Dec 2026); Хакатон theme 10 H63 and the jury's queue advice (1 Dec 2026); context-data §5 (NaPTAN area 940, DfT, downloaded 30 Nov 2026); TZ §15 №5 (CSV through Active Admin).
- **When.** January, after H71 and the public map's first release.

### GROWTH-11. Monthly borough numbers for local newspapers (43: 13, H35)

- **What the backend builds.** A monthly static file per borough with counts and denominators, from the nightly aggregates, numbers only. Written by the P-5 job on the 1st of each month to `GET /api/air/v1/public/map/boroughs/{gss_code}/{YYYY-MM}.json`: `{borough: {gss_code, name}, month, licence: "CC BY 4.0", method_url, data_rev, landmarks_asked: k, questions: Q, answers_ok: N, answers_failed_excluded: F, models: [served_model…], places_named_distinct: P, named_fraction_by_question: [{question_text, named_x, answers_n, small_sample}], top_places: null, note: "Counts of places AI named near k landmarks in this borough. Not a ranking. API answers are not the consumer apps."}`. Boroughs without a landmark return `{status: "not_asked_yet"}`. `top_places` stays `null` in the public file (no business names in a public negative or comparative frame, jury B).
- **Contract shape.** As above, plus an index `GET /api/air/v1/public/map/boroughs/index.json` → `[{gss_code, name, months: ["2026-12", …], status}]`. `Cache-Control: public, max-age=3600`, no cookies, ETag.
- **Unlocks.** 43: 13 ("33 района, 33 истории"), 43: 14 (open numbers, H72), 43: 12 (monthly index), E-7 (Compare per borough); team-state-media idea 9 and its outlet list (Southwark News, Hackney Citizen, Newham Recorder, Local Democracy Reporters, MyLondon).
- **Value.** Press: one number per local desk, monthly, with method; state: the "experience economy evidence base" London & Partners says it is building (L&P plan 2026–27, seen 30 Nov 2026); honesty: the first public numbers with denominators in a field where a vendor's "93%" (incl. incomplete answers) leads (Хакатон theme 3 rule).
- **Effort.** 1.5 d on top of P-5 (the borough roll-up, the index, the "not asked yet" states, the method line); P-5 itself is 2 d in the plan.
- **Deps.** №3 aggregates / P-5 snapshots; B-16 `gss_code` on `/districts` (P-8; production reportedly holds 11 boroughs, 2 Dec note, unconfirmed without the code); P-1 `status` and `served_model`; `run_kind` so test runs are excluded; №12 negatives excluded or the file says "named incl. negative mentions"; 24 answers a side before any comparison (team-state-media §2).
- **Risks.** Honesty: borough differences may be noise (H35 risk) and 17 landmarks cover few boroughs: the file says "pilot" and `small_sample`; "named", never "recommended". Legal: no business names; provider terms allow counts (lawyer check still listed in team-state-media §6). Cost: none beyond the nightly job.
- **Evidence.** input-43 rows 12–14 (2 Dec 2026); Хакатон theme 3 H35 and the 93% note (1 Dec 2026); team-state-media §4 table row 9 and §2 rules (30 Nov 2026); context-asked §2 rows №3, №6 and §3 B-16; team-backend-december §3 P-5, P-8.
- **When.** Late January for the file (after P-5); the first stories spring 2027 (team-state-media calendar) once two clean months exist after the 11 Dec model switch.

### GROWTH-12. Press embed: one number with a link (oEmbed JSON + SVG card + og:image) (43: 12, E-6)

- **What the backend builds.** A way for a journalist or a borough site to embed one honest number that links back, without cookies or scripts. `GET /api/air/v1/public/embed?url=&format=json` implementing oEmbed 1.0 (`type: "rich"`, `version: "1.0"`, `html` = one `<a>` with text and a static `<img>`, `width`, `height`, `title`, `provider_name`, `cache_age: 3600`); `GET /api/air/v1/public/cards/{anchor_slug}.svg` (and `.png` 1200×630 for `og:image`): "AI named 31 places in 48 answers near Leicester Square · ChatGPT, Claude, Grok, DeepSeek · asked 1–30 Nov 2026 · not a ranking · zeroeight, CC BY 4.0". Numbers from the P-5 anchor snapshot; text never from answers. The map's HTML for `/ai-connect/london/a/{slug}` gets `<link rel="alternate" type="application/json+oembed" href="…">` and the `og:*` tags (TZ 1393 share links, L-2e §10 E-6 "server").
- **Contract shape.**
  - Request: `GET /api/air/v1/public/embed?url=https://…/ai-connect/london/a/leicester-square&format=json&maxwidth=600` → 200 `{type: "rich", version: "1.0", title, provider_name: "08", provider_url, html, width, height, cache_age: 3600}`; 404 when the slug is unknown; 501 for `format=xml` if not supported.
  - `GET /api/air/v1/public/cards/{slug}.svg` → `image/svg+xml`, `Cache-Control: public, max-age=3600`, no `Set-Cookie`; counts of requests from server logs feed GROWTH-4 as `embed_view` (aggregate only).
- **Unlocks.** 43: 12 (monthly index for media), 43: 13, E-6 (short share links and `og:image`), TZ scenario 3 (journalist: "a number and a method to cite"); the map's `Share` without a screenshot.
- **Value.** Press: an embed is the unit of citation; every embed is a link back with the method; honesty: the card carries denominators, dates and models by design.
- **Effort.** 1.5 d (oEmbed route 0.5, SVG/PNG renderer 0.5, HTML tags and cache 0.5).
- **Deps.** P-5 anchor snapshots (numbers); B-13 slugs (P-8) before any public link exists; H71 cookie-free namespace; the TZ's MVP rule "no live embed, PNG instead" (TZ line 1030, 18.7) is an owner's call to revisit.
- **Risks.** Legal: the embed sets no storage, so PECR reg 6 is not engaged (ICO exceptions page: embedded content should set nothing on load); CC BY 4.0 on the card as the TZ already states for the PNG (line 1916). Honesty: a single number travels without context: the card itself carries "N answers", dates, model names and "not a ranking", and never a business name. Provider terms: numbers only, no answer text (team-backend-december §7).
- **Evidence.** oEmbed spec (read 2 Dec 2026): GET with `url`, `maxwidth`, `maxheight`, `format`; types `photo|video|link|rich`; `version` "1.0"; discovery by `<link type="application/json+oembed">`; TZ lines 1030, 1393, 1916 (18 Nov 2026); L-2e §10 (2 Dec 2026); ICO exceptions page (read 2 Dec 2026).
- **When.** Late January, after P-5 and P-8; the `og:image` part can ship with the first public release.

### GROWTH-13. BID bulk view with member consent (H6, H20, TZ scenario 5)

- **What the backend builds.** A group of places (a BID, a landlord's estate, a borough programme) with per-member consent and an aggregate-only read; member places are created under a separate company and never get an `air_points` row, so nothing reaches the map. `air_groups {id, kind (bid|landlord|borough|programme), title, contact_email, agreement_version, agreement_at, company_id}`; `air_group_members {id, air_group_id, air_place_id, share_level (none|headline|full), member_consent_at, consent_token, created_at}`. Questions for the group run as the closed kind (J4 `kind = "report"`, "пометка «закрытый тест»" H20), excluded from every public count.
- **Contract shape.**
  - `POST /api/air/v1/groups {group: {kind, title, contact_email}}` (role owner) → 201; `POST /api/air/v1/groups/:id/members.csv` (multipart; columns `business_name, postcode, website_url, category_code, member_email?`) → 202 `{created, skipped, errors[]}`; each member gets one transactional consent e-mail only if `member_email` was supplied by the BID with the member's knowledge (the BID warrants it in `agreement_version`), otherwise consent is collected on paper at the breakfast and entered by hand.
  - `GET /api/air/v1/groups/:id/summary` (role owner or partner of this group) → `{members_total, members_consented, members_checked, answers_ok: N, questions: Q, named_any: {x, n}, by_question: [{question_text, members_named, members_checked}], instead: [{title, count}] (alphabetical, "not a ranking", only when members_checked ≥ 10), served_models, period}`; per-member rows only where `share_level = full`: `members: [{title, named_x, answers_n}]`.
  - `GET /api/air/v1/groups/:id/members/:id/sheet` → the member's own one-page JSON (the "личный лист" of H6), readable by the member's own account only.
- **Unlocks.** H6 (+H46, H20, H26) BID breakfast and six-week follow-up; TZ scenario 5 ("BID смотрит свой район"); H28 later (streets layer); 43: 38 (more questions without fear, with the ledger).
- **Value.** Money: £350–500 a session, £900 for 12 places (jury proposals, 1 Dec 2026; no BID found that buys AI reports: Хакатон H20 risk); there are 81 BIDs in London (nla.london, 4 Sep 2026; the GLA page says "over 70", search 2 Dec 2026). State: BIDs and boroughs are the buyers the mayor's £12m programme talks to (seen 30 Nov 2026).
- **Effort.** 2.5 d (two tables and CSV import 1, aggregate and gating 1, consent flow 0.5).
- **Deps.** J4 closed question kind; P-7 role; J5 scoping; H67 ledger (a group of 40 places × 24 answers is a bill); GROWTH-6 for member sheets as links.
- **Risks.** Legal: a sole trader's business name can be personal data: the CSV is processed under the BID's agreement and the member's consent; `share_level = none` by default; no member's error is shown to the BID without consent (Хакатон H6 risk). Honesty: "who is named instead" inside a BID is a comparison between neighbours: alphabetical, counts, from 10 members, "not a ranking". Business: founder hours (40 × 1.5 h, H20) are the limit, not the backend.
- **Evidence.** Хакатон theme 5 H6 and theme 11 H20 (1 Dec 2026); TZ scenario 5 and the audience table row "BID или арендодатель" (18 Nov 2026); jury-feasibility D (H6 claim not supported: interest, not payment); nla.london 81 BIDs (4 Sep 2026, seen 30 Nov); GLA BIDs page "over 70" (search result, 2 Dec 2026).
- **When.** February (the hackathon's own read: "скорее февраль, чем январь"); build in late January at the earliest, after one breakfast has happened by hand.

### GROWTH-14. Companies House check for the PECR subscriber kind

- **What the backend builds.** A small lookup that lets the owner confirm whether a place is run by a company (corporate subscriber) or not, so the consent logic of GROWTH-1 is right by record and not by guess. `air_places` gains `companies_house_number`, `company_status`, `subscriber_kind_confirmed_at`. The backend calls the Companies House Public Data API (600 requests per five-minute window; apps that regularly exceed it may be banned; rate-limiting page read 2 Dec 2026; whether a key is needed and the licence terms were not stated on that page: not verified) and stores only the number and status after the owner confirms the match.
- **Contract shape.**
  - `GET /api/air/v1/places/:id/company_candidates?q=` → `[{company_number, title, status, address_snippet}]` (proxied, not stored).
  - `PATCH /api/air/v1/places/:id {place: {companies_house_number}}` → the row; the backend sets `subscriber_kind = corporate` on the place's subscriptions only when `company_status = active`; "no match" sets `individual`.
- **Unlocks.** GROWTH-1, 2, 8 (who may be e-mailed without consent: companies, with identity and opt-out); jury B's own advice ("check Companies House before any email").
- **Value.** State and honesty: the difference between a lawful service and a PECR complaint; cost of a mistake is now at UK GDPR fine level (law-firm summaries, not verified).
- **Effort.** 0.5 d.
- **Deps.** GROWTH-1. An API key from Companies House (free or not: not verified today).
- **Risks.** Legal: Crown copyright data; store only the number and status. Honesty: a pub can be a company while the person who signs up is a sole trader elsewhere: the owner confirms, the default stays `individual`.
- **Evidence.** ICO B2B page (read 2 Dec 2026): companies and LLPs corporate; sole traders and non-LLP partnerships individual; unsure → individual. Companies House rate-limiting page (read 2 Dec 2026). Jury-feasibility B (PECR line).
- **When.** January week 1, with GROWTH-1.

### GROWTH-15. Guest counter feed: "Did AI send you?" into the digest (H12, H15)

- **What the backend builds.** A signed internal feed from the survey product (zeroeight's own polls; the second question "Did AI say something wrong?" is a product change there, not here) into AI check, so the Monday digest can carry the owner's first own number. `air_guest_counts {id, air_place_id, week_start, answered: N, via_ai: k, said_wrong: m, source: "poll", created_at}`. Weekly import by webhook with a shared-secret signature; counts only, never a guest's text.
- **Contract shape.**
  - `POST /api/air/v1/internal/guest_counts {signature, rows: [{air_place_id, week_start, answered, via_ai, said_wrong}]}` → 202 (internal, IP-allow-listed).
  - `GET /api/air/v1/guest_counts?air_place_id=&weeks=8` → `[{week_start, answered, via_ai, said_wrong}]`; the digest payload gains `guests: {answered, via_ai}` with the fixed wording "9 of 140 guests who answered said AI sent them" (never "AI brought 9 guests": a self-chosen sample, jury-business §3.15).
- **Unlocks.** H12 (+H15) "the reason to pay month two" (jury-business top five); 43: 32 (the digest gets a number the owner cannot get elsewhere; GA4's AI channel undercounts, source [8] of the hackathon doc, seen 30 Nov 2026).
- **Value.** Money: the second payment for cafés (jury-business §7 "nobody wrote what month 2 contains for a cafe"); win-win: the owner gets their first own guest number.
- **Effort.** 0.5–1 d on the AI check side (table, internal POST, read, digest line); the survey side is separate work.
- **Deps.** The survey product's second question and export (owner's product); GROWTH-2.
- **Risks.** Honesty: guests who answer are a self-chosen sample; wording fixed. Legal: counts only cross the boundary; the survey product keeps its own consent. No reviews requested for an answer (H12 risk).
- **Evidence.** Хакатон theme 10 H12 (+H15) and theme 16 (1 Dec 2026); jury-business §3.15 and §8 (30 Nov 2026); input-43 row 32.
- **When.** January week 3, after GROWTH-2.

---

## 3. Sequence and capacity

| When | Items | Backend days | Note |
|---|---|---|---|
| 14–18 Dec (only in the plan's "no ten payments" branch) | GROWTH-6 (= H77), GROWTH-3 and GROWTH-4 riding on H71 | 1 + 1 + 1 (H71's 0.5 is in the plan) | If H68 is built instead, all three move to January |
| 21–23 Dec (slack) | GROWTH-1; GROWTH-2 text for three places by hand (= H73) | 1 + 1 (H73 is in the plan) | No deploys 23 Dec – 4 Jan |
| January week 1 | GROWTH-1 (if not done), GROWTH-14, GROWTH-3, GROWTH-4, GROWTH-6 (if not done) | up to 4.5 | After the gpt-4o change (by 14 Jan, H66) |
| January week 2 | GROWTH-2 job, GROWTH-5, GROWTH-8 e-mail version | 1.5 + 1 + 1 | GROWTH-8 needs J4 live |
| January weeks 3–4 | GROWTH-7, GROWTH-9, GROWTH-15, GROWTH-10 | 2 + 1 + 1 + 1 | GROWTH-10 needs the public map |
| Late January – February | GROWTH-11, GROWTH-12 (after P-5, P-8), GROWTH-13 (after one breakfast by hand), GROWTH-8 WhatsApp | 1.5 + 1.5 + 2.5 + 2 | The map's stop-factors №3, №6, №12 come first |

Total of the fifteen: about 20.5 backend days, of which about 3 can sit inside December's existing slots and the rest is January–February. The order inside a month can change; the dependency order cannot: GROWTH-1 before any send; P-1/P-2 before any digest number; P-5/P-8 before any public file or embed; J4 before any fact message; J5 before any link a third party can open.

What this team deliberately does **not** propose: cold e-mail or address scraping (team-backend-december §7), WhatsApp marketing templates before February, any public file with business names, a "send to my neighbour" button, a reward tied to a review, tracking pixels in e-mail, Google data in any street or neighbour feature, a vote that buys a place.

---

## 4. Not verified (say so wherever used)

- The level of PECR fines after the Data (Use and Access) Act 2025 (UK GDPR level, from law-firm summaries in search results of 2 Dec 2026); the gov.uk commencement page does not mention PECR; not checked on legislation.gov.uk.
- Whether WhatsApp falls under PECR's "electronic mail": our reading of the ICO page's "any similar message that is stored electronically"; WhatsApp is not named there.
- Meta's UK per-message rates (rate card not read); whether a utility template for a check the owner requested is classed as utility or marketing by Meta's reviewer.
- Companies House API: key requirement and licence (the rate-limiting page states 600 requests per five minutes only).
- RFC 8058 one-click unsubscribe: known standard, not re-read today.
- The number of London BIDs: 81 (nla.london, 4 Sep 2026, seen 30 Nov) vs "over 70" (GLA page, search snippet 2 Dec 2026); the GLA map page itself was not opened.
- Whether any BID or local newspaper will take the numbers: no contact was made (team-state-media §4: "no journalist was contacted").
- Whether production `air_districts` holds boroughs with usable codes (B-16 open; 2 Dec note says 11 boroughs by the owner's table).
- The October cross-company leak (recorded in the hackathon doc, not reproduced): J5 is a precondition for GROWTH-6, 7, 13.
- All effort figures: estimates by analogy, not the backend's own sizing.
- The regulator's name: the gov.uk commencement page (updated 12 Oct 2026) says regulations of 30 Sep 2026 abolish the ICO and transfer its functions to the Information Commission; the guidance pages read today are still at ico.org.uk. Use "ICO" as the pages do, note the change.

---

## 5. Sources

Web pages read on 2 Dec 2026 (generic queries; no company, owner or client names were sent):

- ICO, Business-to-business marketing: https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/business-to-business-marketing/ (individual vs corporate subscribers; soft opt-in; "treat the details as belonging to an individual subscriber"; banner: guidance under review after the Data (Use and Access) Act).
- ICO, Electronic mail marketing (Guide to PECR): https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guide-to-pecr/electronic-and-telephone-marketing/electronic-mail-marketing/ (SMS and social DMs included; soft opt-in conditions; instigation and "tell a friend"; identity and opt-out).
- ICO, Storage and access technologies: what are the exceptions: https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guidance-on-the-use-of-storage-and-access-technologies/what-are-the-exceptions/ (five exceptions; statistical purposes "does not allow you to monitor or track individual visitors"; embedded content should set nothing on load).
- gov.uk, Data (Use and Access) Act 2025: plans for commencement (updated 12 Oct 2026): https://www.gov.uk/guidance/data-use-and-access-act-2025-plans-for-commencement (most of Part 5 in force 5 Feb 2026; Information Commission from 30 Sep 2026).
- Law-firm summaries of the 5 Feb 2026 commencement (search results, 2 Dec 2026; PECR fines at UK GDPR level; not verified on legislation.gov.uk): https://www.hsfkramer.com/en_US/notes/data/2026-posts/uk-data-protection-and-privacy-reform-goes-live-what-you-need-to-know ; https://privacymatters.dlapiper.com/2026/02/uk-commencement-of-the-data-protection-provisions-in-the-data-use-and-access-act/ ; ICO statement Feb 2026: https://ico.org.uk/about-the-ico/media-centre/news-and-blogs/2026/02/statement-on-the-commencement-of-the-data-use-and-access-act-duaa
- ICO, pseudonymisation guidance (28 Mar 2025; via search 2 Dec 2026; hashed identifiers remain personal data): https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/data-sharing/anonymisation/pseudonymisation/ ; What is personal information: https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/personal-information-what-is-it/what-is-personal-information-a-guide/
- Meta, WhatsApp Business Platform pricing: https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing (1 Oct 2026 changes; per-delivered-message charges by category; 1,000 free service messages a month per number; "you can only send messages to WhatsApp users who have opted in"; UK marketing rate "Higher" from 1 Jul 2026).
- Meta, Get opt-in for WhatsApp: https://developers.facebook.com/documentation/business-messaging/whatsapp/getting-opt-in (opt-in must name the business and comply with law; methods incl. in person or on paper; separate opt-in per category recommended; policy update Nov 2024).
- Companies House, rate limiting: https://developer-specs.company-information.service.gov.uk/guides/rateLimiting (600 requests per five minutes; 429; ban for regular excess). Overview: https://developer.company-information.service.gov.uk/overview
- oEmbed specification: https://oembed.com/ (GET request parameters; `photo|video|link|rich`; `version` "1.0"; discovery link types).
- GLA, Business Improvement Districts map page ("over 70" BIDs; search snippet, page not opened): https://www.london.gov.uk/what-we-do/business-and-economy/supporting-business/map-londons-business-improvement-districts-bids ; London Datastore dataset: https://data.london.gov.uk/dataset/london-plan-business-improvement-districts-vqmx7
- RFC 8058, Signaling One-Click Functionality for List Email Headers (known standard, not re-read): https://www.rfc-editor.org/rfc/rfc8058

Seen 30 Nov – 1 Dec 2026 by the earlier teams and quoted from their files (not re-opened today): nla.london 81 BIDs (4 Sep 2026); Stripe Payment Links custom fields; Google Maps terms 3.2.3 and Places policies; OpenAI and Anthropic terms on citations and the D.3 notice; OpenAI deprecations (gpt-5 off 11 Dec 2026, gpt-4o snapshots 14 Jan 2027); Zonal/NIQ 39% London (8 Oct 2026); London & Partners plan 2026–27; GA4 AI channel undercount. See `Хакатон-2026-12-01.md` §7, `team-backend-december.md` §8, `team-state-media-nonprofit.md` §5.

Project files (all under `/Users/hereiam/dev/AICONNECT/`): `ai-connect/zeroeight-api-air-v1-contract-1.7.1-202611301500.txt` (30 Nov 2026); `docs/hackathon-backend-2026-12-02/context-asked.md`, `context-contract.md`, `context-data.md`, `input-43-ideas-after-backend.md` (2 Dec 2026); `docs/hackathon-2026-12-01/Хакатон-2026-12-01.md`, `team-backend-december.md`, `jury-feasibility.md`, `jury-business.md`, `team-local-money.md`, `team-state-media-nonprofit.md`, `team-winwin-big.md`, `team-map-bold.md` (30 Nov – 1 Dec 2026); `docs/backend-questions-1.5.0.md` (to 1 Dec 2026); `ai-connect/London-Through-AI-Eyes-TZ.md` §4, scenario 5, §15, §17 (18 Nov 2026); `london/docs/L-2e-spec.md` §10, §12 and `london/README.md` "Known gaps" (2 Dec 2026); `docs/competitors.md` (Oct 2026); `docs/design-facts-55-49/strategy.md` (1 Dec 2026).
