# Jury: backend feasibility — merged list K-1…K-105

Written 2 Dec 2026 (night). Reader: the backend team and the owner. Voice: a senior Rails engineer who owns this backend. Score = "ready to start Monday 7 Dec" (0–10). Effort figures are my estimates, not the team's sizing; they come from reading the contract 1.7.1 (`c171:NNN`) and the 1 Dec plan (`team-backend-december.md`). Nothing here was run against the real backend.

## 0. Verdict in five lines

1. **The owner's note tonight is a frontend change, not backend work.** Drop the `stay` group on the map now (0 backend days). On AI check, K-1 cannot run yet: `air_places` has no position. There is no lat/lng, postcode or FHRS id column (c171:90–96). So the backend version waits for K-39 (postcode) and goes in January, unless the £29 report needs it earlier.
2. **About 8 ideas are ready on Monday.** They are mostly the 1 Dec plan written as shapes: K-4, K-6, K-7, K-8, K-10, K-12, K-14, K-19, K-20, plus K-36/K-37 (pick one). Those plus K-11 and K-17 make about 8.5 days. That is already more than the 7.5 days left from 7 to 18 Dec (10 working days × 0.75).
3. **December cannot hold anything else without a cut.** If the owner says yes to J4 (§6.5), K-22 + K-24 cost about 1.5 days. Then K-78 (public snapshots) leaves December, per the plan's own cut rule (team-backend-december §2).
4. **About 70 of the 105 ideas are January or later, or refused.** Their scores are low because they are not startable on Monday, not because they are bad.
5. **Four shape problems run through the list**: FK naming, missing pagination, unwrapped params, and `/ops/*` routes with no role to gate them. One real leak in the current contract is not in any idea: `/points` embeds a client place with its `company_id` (§1.5).

## 1. Cross-cutting problems (fix once, in 1.8.0)

### 1.1 Naming does not match 1.7.1
The contract always names foreign keys `air_<model>_id`: `air_place_id`, `air_question_id`, `air_llm_id`, `air_offering_id` (c171:39–190, 272–323). Several shapes use bare `llm_id` or `question_id`, or invent new forms:
- K-40, K-41: `question_id`, `llm_id`.
- K-30: `air_llm_id`. This one is correct.
- K-8: `replaced_by_id`.

**Rule:** FKs are `air_*_id`. Labels are `*_label`. Enums are lower_snake strings. So use `replaced_by_air_llm_id`, `air_run_id` (K-9 already does) and `air_order_id`.

### 1.2 Params wrapping
1.7.1 documents flat params (c171:272–323), while some samples in the ideas use the Rails root key (`{fact:{…}}`, `{question:{…}}`). Mixed in the merged list:
- Wrapped: K-22, K-25, K-33, K-77.
- Flat: K-1 `register_link {fhrs_id}`, K-26, K-38, K-39.

Strong params accept both if `wrap_parameters` is on, but the contract must say one. **Proposal:** document the wrapped form for every new write and keep flat working for the old routes.

### 1.3 No pagination anywhere
c171 has no `page`, `limit` or cursor on any list (grep of the contract, 2 Dec 2026). `/responses` grows by about 170 rows a night (34 questions × 5 models, team-backend-december §4). Only K-62 proposes a cursor. **Add one rule in 1.8.0:**
- Every new list takes `limit` (default 100, max 500) and `after` (an opaque cursor).
- It returns `{items, next_after}`.
- Old routes keep the bare array unless the request sends `limit`.

K-77 is the right place to add it first.

### 1.4 `/ops/*` and roles: the order is wrong in the list
K-10, K-16, K-21, K-28 (export), K-48, K-60, K-80, K-86, K-99 and K-103 add `GET /ops/...` routes. The token today has `scp:"user"` and `aud:null`, and no role (c171:15, decoded sample). So **K-57 (role claim, 0.75 day) must come before the first `/ops` route**. The merged list puts it in "Dec week 3 or Jan", after ideas that need it.

Interim: put the ops readouts in Active Admin, which the backend already uses (H70 loads CSV through it). Expose no JSON route until K-57 exists.

### 1.5 A leak the list does not name: `/points` embeds client places
The `/points` sample (c171:555–590) returns `air_place_id` and a nested `place` with `company_id: 24`, `title` and `notes` for every point. Landmarks are meant to be shared. Any point linked to a client's place shows that client's place to every company.

K-4 should add this to its test matrix, and K-75 should drop the nested `place` (or null it for foreign companies). Effort inside K-4.

### 1.6 Current behaviour changes that frontends must hear about
K-4 and K-5 turn today's "ordinary error, text `you is not question owner`" (q:90, 11 Nov 2026) into 404 `not_found`. That is right, but it is a breaking change for both frontends. Ship it in one 1.8.0 release with a dated note, not route by route.

### 1.7 The schema in the contract is not the real schema
Two examples:
- `website_url` is a param and appears in samples, but has no column (context-contract §10.2, c171:90–96, 293).
- Tags have no join table.

Every effort figure below that touches `air_places`, tags or `air_web_offerings` carries this uncertainty. The background job system (Sidekiq, GoodJob or Solid Queue) and PostGIS are **not verified**: no project file names them. Ideas that assume cron-like jobs (K-1, K-15, K-16, K-17, K-18, K-47, K-52, K-78) depend on what scheduler the nightly run already uses.

### 1.8 Week 1 is already happening
Today is Wed 2 Dec. "Dec week 1" items that are not already started will land in week 2. K-36 "before the street on 5 Dec" (Saturday) is not realistic on top of the plan's 4 days of Must in a 4-day week.

The Payment Link does not need the webhook. Stripe's dashboard is the record for the first payments, so the webhook can come Mon 7 Dec without losing a payment.

## 2. Real dependency order (what actually blocks what)

```
K-6 profiles ─► K-7 status ─► K-8 served_model ─► K-9 air_runs ─► K-13 retries (unique on run,question,llm,attempt)
      │              │                                 │
      └► K-10 ledger ┴► K-11 caps ─► (any run-now, K-26, K-45)   └► K-78 snapshots ─► K-79/K-80/K-87/K-91–K-96
K-4 scoping ─► K-20 export ─► (hand reports) ─► K-40 report links
K-57 role ─► every /ops route (K-10 block, K-16, K-21, K-60, K-28 export, K-48 data_map, K-86, K-103)
K-39 position/postcode ─► K-1 server counts ─► K-3
K-22 kind (owner §6.5) ─► K-24 ─► K-23 ─► K-26 ─► K-27/K-28 ─► K-29 (300 marks) ─► K-30, K-44, K-34
K-75 codes/slugs ─► K-76 public base ─► K-78
K-32 SSRF guard ─► K-31, K-63 (and any site reading already live — see K-32)
```

The merged list has these dependency errors:
- **K-13** lists only K-7, but its unique index needs K-9's `air_run_id`.
- **K-23** renders questions "with `air_order_id`", so it hides a dependency on orders (K-36/K-38). Without orders, attach the questions to the place.
- **K-15** must use the production `max_tokens` from K-6, or it passes while the real run fails.

## 3. What I would start Monday 7 Dec (in this order)

The days include the slips noted in §4.

| # | Idea | Days | Why first |
|---|---|---|---|
| 1 | K-6 provider profiles (read row 146976 `error_text` and the 20 Nov `response_json` first) | 1.5 | Nothing else is worth selling while models are silent. |
| 2 | K-7 status + error_code, minimal enum (`ok/incomplete/failed/pending`) | 1 | Every denominator. |
| 3 | K-4 scoping layer + CI matrix, including `/points` (§1.5) | 1 | One leak with a paying client ends the product. |
| 4 | K-8 served_model + gpt-5 swap by Thu 10 Dec | 1 | Hard date: 11 Dec. |
| 5 | K-10 ledger (usage + cost), no ops JSON yet | 1 | Real cost replaces the $2.44 / $7.56 estimates. |
| 6 | K-11 global and per-night cap + paused switch (Rack::Attack later) | 0.5 | Stops a silent ×3. |
| 7 | K-12 audit of 20 rows | 0.1 | Decides search, citations and cost. |
| 8 | K-36/K-37 webhook + `air_orders` (one shape, see §4) | 1 | Money record. |
| 9 | K-20 per-place JSON export | 0.5 | Hand reports for the first ten. |
| 10 | K-14 log filtering | 0.5 | Cheap, legal. |
| 11 | K-19 "not now" paragraph | 0.1 | Closes about 20 threads. |

**Total about 8.2 days against 7.5 available.** K-17 (0.5) only if the owner says yes. K-22 + K-24 (about 1.5) only if the owner says yes to §6.5, and then K-14 and K-20 slip to 21–23 Dec or K-78 leaves December.

## 4. Per-idea review

Score 0–10 = ready to start Monday as described. "Effort" says whether I agree with the merged figure.

### Group 0 — owner's note
- **K-1 (6)** — The owner is right and the honest version is the frontend one:
  - Drop `stay` in `townCentreLines.ts` and the line at `en.ts:469`: 0 backend days.
  - Server side, the importer (0.5) and the radius count (0.5) are honest without PostGIS. A bbox prefilter plus haversine on about 82k rows in plain Postgres is fine.
  - But `places/:id/nearby_counts` has no position to start from, since `air_places` has no lat/lng/postcode (c171:90–96). So it really depends on K-39.
  - `/points/:id/nearby_counts` is unnecessary: the map already counts from its own copy, and there is no `points/:id` route today (c171:231).
  - The shape is sound. Keep `rule`, `register.copy_date` and `self_excluded`.
  - Fix: one `method_version` and the text "rated or exempt" in the UI method line. Say whether `eat` includes Takeaway (the owner said "restaurants, cafes", so list Takeaway as its own number or say it is included).
- **K-2 (2)** — Refuse for now. MSOA ≠ "nearby" and figures are rounded to 5. It answers a question the owner did not ask, and it brings accommodation back through a side door.
- **K-3 (2)** — January at the earliest. It needs K-81 (3 days + about 2 person-days of labelling) and K-78. Its 1.5 days only holds after both.

### A — foundations
- **K-4 (8)** — Right and first.
  - Effort: 0.5 is the plan's figure. The chains really are long:
    - `air_responses.air_offering_id` is nullable.
    - `base_air_response_id` and the summaries lead to further rows.
    - The four LLM POSTs need checking before the call.
    - So it is 1 day with the `/points` fix (§1.5).
  - A spec that fails the build for any route without a scoping example is the most valuable line in the whole list.
  - Use 404 for both foreign and unknown ids.
- **K-5 (6)** — The error body and `rescue_from` take 0.5 day, honest. OpenAPI is 0.5 only if it is hand-written and allowed to drift. With rswag request specs for about 60 routes (c171:197–264) it is 1.5–2 days, so move it to January. `forbidden_role` needs K-57 first. Pick 404 or 410 once for public tokens; I say 404 everywhere.
- **K-6 (8)** — Correct and concrete. 1.5 days is honest. Store the provider stop reason. `max_searches` belongs here only after K-12.
- **K-7 (8)** — Right. The enum is too long for the first cut (11 error codes). Ship `ok|incomplete|failed|refused|pending` plus about 5 codes and add the rest when seen. `excluded_n` in analytics means changing the analytics serializer too (c171:1017–1042); count that in. The backfill of legacy empty rows to `failed/unknown_legacy` is good.
- **K-8 (8)** — Right. Use `replaced_by_air_llm_id`, not `replaced_by_id` (§1.1). Overlap nights are an owner's call. The one-day switch is 0.5 day. The gpt-4o half in January is fine.
- **K-9 (6)** — Sound model, but "0.5–1 beyond H65/H66" is optimistic. The nightly runner must create run rows, stamp every response and fill counters, and the map must filter on `run_kind`. That is 1.5 days. Start the enum with `nightly|manual|report`. Run-now in January is right, with a mandatory cap.
- **K-10 (7)** — 1 day is honest for 4 providers if the parsers only read documented usage fields. `air_prices` with `seen_on` is good. The orders and revenue block needs K-36 and an ops gate (K-57). Until then show it in Active Admin.
- **K-11 (6)** — Cost is only known after the call. Check the cap with a pre-call upper bound (`max_tokens` × output price) and settle after. Make that explicit. Effort: 1 day, not 0.5. Rack::Attack on the public routes can wait until those routes exist.
- **K-12 (8)** — The audit is truly about an hour. The flag is 0.5. Decide per model in K-6 rather than per question first; per-question adds a column nobody sets yet.
- **K-13 (5)** — Right ideas, but the unique key needs K-9 (missing dependency). The Idempotency-Key store (24 h, per company) plus the retry layer is 1.5 days, not 1. Warn about SDK default retries stacking with ours. Week 2–3.
- **K-14 (8)** — Honest 0.5. `filter_parameters` plus a token strip in the access log.
- **K-15 (6)** — Fine after K-6. Its cost is cents. It must use the production profile, or it is theatre.
- **K-16 (5)** — 0.5 for the rules, but no delivery channel is named (e-mail? chat?). That must be decided. The `/ops/alerts` JSON needs K-57; until then send an e-mail digest to the founder only.
- **K-17 (8)** — 0.5 if the scheduler can filter by weekday per question kind; likely less. Owner's call. The map copy must say "asked on Mondays and Thursdays".
- **K-18 (3)** — Refuse. It writes on every read to track `last_viewed_at`. It saves dollars a month. Gaps in a public series cost more than they save.
- **K-19 (9)** — Do it.
- **K-20 (8)** — The best money-per-day item in the list. Use `air_question_id` and `air_llm_id` with `llm_label`. Add `served_model` only after K-8. Owner-only, read-only, about 0.5 day.
- **K-21 (3)** — Not before K-36 and K-57. A weekly CSV import of Stripe payments is a founder spreadsheet, not a backend feature, until there are ten payments.

### B — neutral question (owner §6.5 pending)
- **K-22 (6)** — Sound. Ready the day the owner says yes. 1 day covers facts only. Adding `air_questions.kind` and excluding non-geo from map, analytics and public reads touches 3 serializers, so 1.5 days. `expected_value` must never be serialized into any prompt context; put a spec on it.
- **K-23 (5)** — Its effort is fine, but rendering "with `air_order_id`" depends on orders (K-36/K-38). Render per place until orders exist. Load the access set only after the DDPO partner agrees.
- **K-24 (7)** — 0.3 day inside K-22. The default must be `internal`.
- **K-25 (6)** — Filters are trivial. Soft delete changes every facts query (default scope or `discarded`), so 1 day, not 0.5.
- **K-26 (5)** — Fine after K-22/K-7/K-11. 1 day is honest. Week 3 at the earliest, only if H2 is a December offer.
- **K-27 (3)** — January. It doubles cost and needs K-26.
- **K-28 (4)** — The append-only marks table is good. The export needs K-57. January.
- **K-29 (2)** — It cannot start: it needs 300 owner marks that do not exist yet. January–February.
- **K-30 (3)** — January, after K-26–K-29.
- **K-31 (3)** — Where the site reader lives is still unanswered (q:98). Needs K-32. January.
- **K-32 (6)** — Under-ranked. `web_offerings` already reads client sites (owner note 14 Nov). If that reader is live without a private-IP and redirect guard, this is a security item for December, not January. 1 day is honest.
- **K-33 (3)** — January. Opt-in, no promises.
- **K-34 (2)** — January or later, after one chain is done by hand.
- **K-35 (4)** — 0.5 is honest. January, unless the owner wants Christmas sets (then week 3).

### C — money
- **K-36 (7)** — Right, but 0.5 is tight: raw-body signature check, idempotency on event id, model, Active Admin list. That is 1 day. Not "before 5 Dec", Mon 7 Dec is fine (§1.8). Its `buyer_email` and `business_name` conflict with K-37.
- **K-37 (6)** — The smaller UK GDPR surface is right. **Merge with K-36:** one `air_orders` table, contact data stays in Stripe, our table keeps ids and status. Owner decides.
- **K-38 (4)** — Conditional on ten payments. 1 day honest. Week 3 or January.
- **K-39 (4)** — **Refuse the second fact model** (`air_place_facts` next to `air_facts`). Two sources of truth for hours and phone will diverge. Either add `key`, `value_json` and `source` to `air_facts`, or make the structured table the only one and keep `air_facts` for free-text claims. A `postcode` column on `air_places` alone (0.25) unblocks K-1. The full idea is 2 days. January.
- **K-40 (5)** — Good object. 1–1.5 days underestimates the work: snapshot builder, links with revoke and expiry, CSV, markdown sanitising (q:96). Call it 2. Rename `question_id/llm_id/run_id` to `air_*` (§1.1). Freeze the shape on 4 Dec only if K-7/K-8 shapes are frozen too.
- **K-41 (4)** — 1.5 days is fine after K-9. January.
- **K-42 (3)** — Depends wholly on the K-12 result. If there are no citations, the idea is 0 days and only the wording changes.
- **K-43 (3)** — Refuse in December. With hand reports (K-20) there is no structured `wrong_facts_confirmed`, and a refund via API with "founder confirms" is just a manual refund in the Stripe dashboard.
- **K-44 (2)**, **K-45 (3)**, **K-46 (2)** — January or later. K-45 waits on §6.1.
- **K-47 (4)** — 1 day, needs lawyer numbers. The order part goes with K-38.
- **K-48 (6)** — The `client_reports` flag on `air_llms` plus fail-closed routing is 0.25 day and worth doing when paid reports start. The data map is document work. `/ops/data_map` needs K-57.
- **K-49 (3)**, **K-50 (2)**, **K-51 (3)**, **K-52 (3)**, **K-53 (2)**, **K-54 (2)**, **K-55 (2)**, **K-56 (2)** — January or later. Each needs an e-mail provider (not chosen), K-49, or a survey system whose link to this Rails app is not verified.

### D — security and platform
- **K-57 (6)** — 0.75 is honest with devise-jwt custom claims. **Pull it earlier**: it gates every `/ops` route (§1.4).
- **K-58 (3)** — An HttpOnly cookie means the browser cannot read `air_jwt` to send `Authorization: Bearer` (c171:13–19), so the backend must read the cookie and handle CSRF. That is a contract change across both frontends: 2 days, January.
- **K-59 (2)** — January. Needs K-57, K-49, K-40.
- **K-60 (5)** — 1.5 days is fine once K-7/K-8/K-10/K-57 exist. Week 3 is possible only if those land.
- **K-61 (3)** — Right in principle. 1.5 days plus both frontends change. January.
- **K-62 (3)**, **K-64 (2)**, **K-65 (2)**, **K-67 (3)** — January or later.
- **K-63 (1)** — Refuse for now. There are no consumers, and it opens an SSRF surface.
- **K-66 (1)** — Refuse until K-65 has users.
- **K-68 (1)** — Refuse. Google approval is uncertain, it brings storage limits, and it pulls Google data next to our product.
- **K-69 (2)** — Later.
- **K-70 (1)** — Refuse until there is a BID buyer.

### E — LLM cost and extraction
- **K-71 (4)** — 2 days is honest. It breaks the "answers by morning" assumption. January.
- **K-72 (2)** — Refuse. The merged list itself estimates the gain at about $0.015 a night.
- **K-73 (4)** — 1 day is too low with a 200-answer agreement test; call it 1.5–2. January.
- **K-74 (4)** — 1 day with merge proposals in Active Admin. January.

### F — public map
- **K-75 (7)** — 0.5 is honest. One migration before any public link. Include dropping the nested `place` from `/points` (§1.5).
- **K-76 (6)** — 0.75 is honest: a separate base controller with no session or Devise middleware, plus a spec asserting no `Set-Cookie`. A staging cookie was seen 24 Nov, so the spec matters.
- **K-77 (7)** — Cheap and the best place to introduce pagination (§1.3). Define `from/to` as London dates on `created_at`.
- **K-78 (5)** — 2 days is honest, after K-9/K-7/K-75/K-76. It is the first thing to cut from December (plan rule).
- **K-79 (4)** — January, after K-78.
- **K-80 (3)** — January.
- **K-81 (2)**, **K-82 (3)**, **K-83 (2)**, **K-84 (2)**, **K-85 (1)**, **K-86 (3)**, **K-87 (2)** — January–February, behind labelling and the lawyer.
- **K-88 (3)** — Refuse the self-hosted postcodes.io; it is an infrastructure project. Import an ONSPD centroid table instead and reuse it for K-1. With that change, about 1.5 days. January.
- **K-89 (3)** — January.
- **K-90 (1)** — Refuse: easy to game, low value.
- **K-91 (2)**, **K-92 (2)**, **K-93 (2)**, **K-94 (2)**, **K-95 (2)**, **K-96 (1)** — January–February, all behind K-78.

### G — research, press, state
- **K-97 (3)**, **K-98 (2)**, **K-99 (2)**, **K-100 (2)**, **K-103 (2)** — January–February.
- **K-101 (1)**, **K-102 (1)**, **K-104 (1)** — Refuse for now: they need partners and a lawyer first.
- **K-105 (5)** — Use the 0-backend variant: the existing GETs with `from/to` once K-77 exists. Do not add a new export route for this.

## 5. Refusals in one place

| Idea | Why refused (now) |
|---|---|
| K-2 | Answers a question the owner did not ask; MSOA ≠ nearby; brings accommodation back. |
| K-18 | Writes on reads; small saving; damages public continuity. |
| K-39 as written | Two fact models; extend one instead. |
| K-43 in December | No structured verdicts under hand reports; a manual refund is the same thing. |
| K-63, K-66, K-70, K-90 | No consumer yet; adds attack surface or gaming. |
| K-68 | Google approval and terms; Google data next to our product. |
| K-72 | Gain about $0.015 a night (the list's own estimate). |
| K-88 as written | Self-hosting postcodes.io; use an ONSPD table. |
| K-101, K-102, K-104 | Need partners and a lawyer first. |
| `/points/:id/nearby_counts` (K-1) | The map counts from its own copy already. |

## 6. Not verified

- The background job system, the scheduler and whether PostGIS is installed.
- What of the 1 Dec week-1 plan is already done on 2 Dec.
- The real schema versus c171, in particular `website_url` and tags.
- Whether `web_offerings` fetches pages server-side today, which decides how urgent K-32 is.
- Every effort figure above is my estimate by analogy to team-backend-december.md and the contract text. None was sized by the backend team.
