# Team CONTRARIAN — the YC cut: what the backend should NOT build (2 Dec 2026)

Lens: the smallest backend that makes money in December, a kill list, the traps inside the other lenses, one metric, three ideas nobody else proposes. Line refs `c171:NNN` = `ai-connect/zeroeight-api-air-v1-contract-1.7.1-202611301500.txt`. Numbers carry a source; anything else is marked **not verified**. Nothing here decides the owner's pending §6 items; ideas that depend on them say so.

## 0. Коротко (по-русски)

1. **Денег в декабре не даёт ни одна новая таблица.** Деньги даёт то, что модели отвечают (H65, 2 дня), и человек с 10 листами на улице. Всё остальное — после десяти оплат.
2. **Минимальный бэкенд для денег = 3,5 дня:** фиксы провайдеров + статус ответа (2), переход с gpt-5 без «ночей перекрытия» (0,5), тест чужого id (0,5), один JSON-выгрузка по месту для ручного отчёта (0,5). Stripe Payment Link — без вебхука, сверка руками в кабинете Stripe до 10 оплат.
3. **Идея владельца на ночь (принята и усилена):** писать «сколько бизнесов рядом: рестораны, кафе, пабы», а гостиницы и Airbnb **не считать вовсе**. Причина подтверждена: реестр FSA содержит жильё только если оно подаёт еду; апартаменты и Airbnb без еды в реестр не попадают. Значит наша строка «Hotels and B&Bs N» на карте занижает — это то самое неточное число. → CONTRARIAN-3.
4. **Одна метрика:** доля заплативших, кто заплатил второй раз в течение 35 дней. Не ответы, не карта, не посетители.
5. **Kill list:** публичные снапшоты карты, MCP/OAuth/вебхуки/API-ключи, роль партнёра, Gemini, веб-поиск каждую ночь, координаты названных мест, модерация цитат, письмо по понедельникам, бесплатные 3 вопроса автоматом — всё до января или после 10 оплат.
6. **Три идеи, которых не будет у других:** (а) автоматический возврат денег, если ошибок не нашли; (б) ставить на паузу вопросы, которые никто не открывает; (в) Stripe как единственная «CRM» — бэкенд не хранит e-mail вовсе.

## 1. Ground truth this lens relies on (not re-derived)

- Capacity: about 10.5 backend days in December; freeze 23 Dec – 4 Jan (`team-backend-december.md` §1).
- Claude answers fail since 28 Nov (`max_tokens` required); gpt-5 off 11 Dec 2026; gpt-4o snapshots 14 Jan 2027 (context-data §0; verified 30 Nov 2026).
- Web search multiplies cost about ×3: $2.44 vs $7.56 a night for 34 questions × 5 models (team-reliability §2, estimate, prices read 2 Dec 2026). Whether search is on is **not verified** (H74 not done).
- One paid report costs $1.08–$4.99 in model calls depending on models and search (team-reliability §2, estimate). Stripe UK standard card 1.5 % + 20p, fee not returned on refund (stripe.com/gb/pricing, read 2 Dec 2026 by team-money).
- Zero paying clients recorded; "no reviews, no case" (jury-business, 1 Dec 2026).
- The map loads 17 landmarks, about 8 answers a night per landmark since 28 Nov (L-2e §1, 2 Dec 2026).

## 2. The smallest backend that makes money in December

A paid report today can be made by hand: place + 12 questions through Active Admin, two nights, PDF from a template (context-data §0 item 7). What blocks money is not the order flow; it is that (a) one of the two headline models is silent, (b) one dies on 11 Dec, (c) nobody has confirmed a foreign id cannot read another company's data (q:88, J5). So:

| Step | Days | Why it is on the money path |
|---|---|---|
| H65 provider fixes + `status`/`error_code` per answer | 2 | "We ask ChatGPT and Claude" is false while Claude is empty |
| gpt-5 → replacement, `served_model`, no overlap nights | 0.5 | A report sold on 12 Dec with a dead model is a refund |
| J5 foreign-id test (incl. any new route) | 0.5 | First payment = first stranger's data in the DB |
| CONTRARIAN-1 place export JSON for the hand-made report | 0.5 | Turns 2 hours of copy-paste into 10 minutes; replaces 3-day H68 for the first ten |
| **Total** | **3.5** | Leaves ~7 days for J4 (neutral question) and slack |

The 3-day order + webhook + job + link (H68/P-4) is the right build **after** ten people have paid through a plain Payment Link. Building it first optimises a funnel with no traffic.

## 3. Kill list (do not build in December) and why

| Item (lens) | Why not now | Revisit when |
|---|---|---|
| Public snapshots / aggregates for a public map (MAP-3, P-5, H72) | No buyer; stop-factors №1, №3, №12 plus a lawyer still open (context-asked §2) | After 10 payments and a lawyer's note |
| MCP server, OAuth 2.1, webhooks, API keys, event feed (PLATFORM-1…5) | Zero clients to integrate; each adds an auth surface before J5 is green | A paying client asks in writing |
| Partner/agency role (GROWTH-7, PLATFORM-12, P-7) | No agency has agreed; consent chains are legal work | First signed agency |
| Monday digest e-mail (H73, GROWTH-2) | PECR: sole traders are individual subscribers, consent or soft opt-in only (ICO B2B page, read 2 Dec 2026 by team-money); nothing to digest for 3 accounts | 20 active accounts |
| Gemini on any surface | Lawyer question Q-2 open (L-2e E-9); terms on showing grounded outputs not cleared | Lawyer answer |
| Web search on every nightly run | ×3 cost; showing searched outputs brings citation-display duties we cannot meet without №14 (jury B, 1 Dec) | Only on paid-report questions (CONTRARIAN-5) |
| Coordinates of named places / geocoding (№1, MAP-7) | 9 map ideas wait on it but none sells; matching AI names to the FSA register needs a hand-labelled 300-row sample for an error rate (L-2e E-8) | January, if the map earns press |
| Quote moderation, takedown log (№12, MAP-9) | Only needed for public text; we publish none in December | With the public map |
| Free 3 questions as an automatic public form (MONEY-9) | Abuse and cost surface before a cap exists; owner decision §6.1 pending. The founder can run free checks by hand on the street (§6.7) | After H67 cap + decision |
| Short links, og:image (E-6, MAP-15) | Press asset for a product with no press plan | With the public map |
| "Run now" on demand | Two nights is acceptable for a £29 report sold face to face | When ≥ 5 orders a week |
| Accommodation counts (hotels, B&Bs, Airbnb) anywhere | Register undercounts them by design (CONTRARIAN-3) | Never from FSA; only with a source that actually covers short lets |

## 4. Traps inside the other lenses' usual ideas

1. **"Nightly for everything"** (MAP, RELIABILITY): the map budget in the TZ is $30–$130 a month; with search nightly is $227 for 34 questions (team-reliability §2, estimate). Twice a week from memory is enough for a map nobody pays for.
2. **"Coordinates/matching will make the map real"**: it makes it *look* real. Without an error rate, every pin is an unmeasured claim — a honesty trap.
3. **"Consent ledger + digest"**: building PECR machinery before there are 20 people to e-mail is cost without revenue.
4. **"JSON-LD facts for machines"** (FACTS-10, PLATFORM-8): no dated evidence that assistants read a small venue's JSON-LD in their answers; **not verified**. Do not promise it to a payer.
5. **"Monthly AI London Index for press"** (MAP-12, GROWTH-11): sample sizes of ~8 answers a night per landmark make most month-on-month changes noise; publishing them invites a correction, not coverage.
6. **"Partner pack / BID bulk view"**: B2B2B sales cycles do not close in 3 weeks of December.
7. **Accommodation numbers from the FSA register** (already shipped on the map town-centre card, `london/src/copy/en.ts:469`, "Hotels and B&Bs"): the register lists accommodation only when it serves or supplies food (VisitBritain business advice, read 2 Dec 2026), so serviced apartments, aparthotels without breakfast and short lets are absent. The owner's doubt is correct.

## 5. The one metric

**`repeat_paid_35d` = payers who paid a second time within 35 days of the first payment ÷ all first-time payers**, with both counts shown (fraction with sample size, never a bare percent). Rationale: jury-business (1 Dec) judges the £29 report "a test and a door"; the business is the monthly plan. Answers, map views and sign-ups are vanity until someone pays twice. Source of truth is Stripe; the backend only joins (CONTRARIAN-2).

## 6. The ideas (CONTRARIAN-1 … CONTRARIAN-14)

Effort method: analogy with sizes already estimated in `team-backend-december.md` §2 (e.g. a role flag 0.5 d, a cookie-free namespace 0.5 d, run ledger 1 d), rounded up to 0.5 d; nothing below has been sized by the backend team.

### CONTRARIAN-1 — Place export JSON for the hand-made report (replaces H68 for the first ten)
- **Builds:** `GET /api/air/v1/places/:id/export.json?from=&to=` (company-scoped, owner role) bundling the place, its questions, every answer row with `status`, `served_model`, `created_at`, mentions of the place, and facts with marks. Read-only, no new table.
- **Shape:** `{place:{id,title}, period:{from,to}, questions:[{id,text,kind}], answers:[{id,air_question_id,served_model,status,created_at,response_text,named:true|false,position|null}], facts:[{id,fact,mark,checked_at}], generated_at}`
- **Unlocks:** H69 report by hand in 10 minutes; 43: 31 without the order flow; later the same JSON is what H68's job renders.
- **Value:** money in December with 0.5 d instead of 3 d.
- **Effort:** 0.5 d (one serializer over existing joins; schema.md join path place → match → recognized → mention).
- **Deps:** H65 `status`; J5 test must cover this route.
- **Risks:** contains answer text: never public, token-less, owner only.
- **Evidence:** context-data §0 item 7 (hand-made report path, 2 Dec 2026); team-backend-december §2 (H68 = 3 d).
- **When:** Dec week 1–2.

### CONTRARIAN-2 — One metric endpoint: `GET /ops/pulse`
- **Builds:** role-gated read joining Stripe payments (stored as `stripe_payment_id`, `amount`, `paid_at`, `customer_ref` hash only) with places. Payments enter via a 30-line webhook or a weekly CSV import from the Stripe dashboard.
- **Shape:** `{as_of, first_payers:12, repeat_paid_35d:3, reports_delivered:11, reports_with_confirmed_wrong_fact:7, refunds:1, model_cost_gbp_month: 14.20}`
- **Unlocks:** the owner knows whether the product works; jury-business "judge by who goes monthly".
- **Value:** state (decision quality); stops building features with no repeat.
- **Effort:** 0.5 d with CSV import; 1 d with webhook (Stripe webhook rules: verify signature, idempotent, docs.stripe.com/webhooks read 2 Dec 2026 by team-money).
- **Deps:** role flag (P-7) or superadmin only; H67 ledger for the cost line (optional).
- **Risks:** no personal data needed; keep the Stripe customer id hashed.
- **Evidence:** jury-business 1 Dec 2026; Stripe facts table team-money §3.
- **When:** Dec week 2 (CSV), webhook in January.

### CONTRARIAN-3 — "Businesses nearby" = food businesses only; no hotel/Airbnb counts (owner's idea)
- **Builds:** from the weekly FSA copy (H75), a nightly computed field on points and on places: counts of register entries within R m grouped as restaurants/cafés/takeaways, pubs/bars, food shops. **Accommodation group dropped.** No names, no ratings stored on our side beyond the register's own open fields.
- **Shape:** `points[].nearby` and `places/:id/export.json → nearby`: `{radius_m:500, total:63, eat:41, drink:14, shop:8, register:"FSA", register_copy:"2026-12-01", note:"rated and exempt only; count, not census"}`
- **Unlocks:** report line "In 500 m there are 63 cafés, restaurants, pubs and food shops on the register; AI named 5 places in its answers" (two numbers side by side, no matching, no ranking); map town-centre card without the misleading "Hotels and B&Bs" figure (frontend change: drop the `stay` group in `london/src/features/townCentre/townCentreLines.ts` and `en.ts:469` — not a backend task, noted for the map team).
- **Value:** honesty (removes an undercount the owner already doubts); clients (a concrete, checkable local number on the £29 sheet).
- **Effort:** 0.5 d backend (point-in-radius over ~82 k rows on a weekly import; the frontend already computes the same locally, L-2d §3.13); 0 d if the report keeps using the frontend script.
- **Deps:** H75 weekly FSA copy (or the frontend's copy of 1 Dec 2026, 81,799 rows).
- **Risks:** register coverage differs by borough and address points can sit metres off the shop (L-2d §3.8 wording); say "on the register". Never imply AI "should" name them all. For hotels clients (H39) do not show any accommodation count: no open source we hold covers short lets.
- **Evidence:** VisitBritain business advice "Registration with the local authority is required for accommodation businesses that serve or supply food or drink" (read 2 Dec 2026) → accommodation without food is outside the register; Cornwall Council B&B guidance (read 2 Dec 2026, search result); current card wording L-2d §3.8. Exact share of London accommodation missing from the register: **not verified**.
- **When:** Dec week 2 (with H75) — frontend wording change can go in the next map build regardless.

### CONTRARIAN-4 — Kill list as a contract note (backend writes "not in 1.8.0")
- **Builds:** nothing; one paragraph in the 1.8.0 changelog listing deferred items (§3) so the frontend stops waiting and stops asking.
- **Shape:** `1.8.0 · Deferred: public/map/*, ops/runs, partner role, mcp, webhooks-out, gemini, air_citations, quote_status, geocoding of air_recognizeds.`
- **Unlocks:** closes the loop on ~20 open asks (context-asked §2–§3) with an honest "not now".
- **Value:** state; saves days of back-and-forth.
- **Effort:** 0.1 d.
- **Deps:** owner decision §6.3 (two offers only).
- **Risks:** none; reversible.
- **Evidence:** context-asked counts: 36 open questions, 18 map requests, 20 B-questions (2 Dec 2026).
- **When:** Dec week 1.

### CONTRARIAN-5 — Web search per question, off by default
- **Builds:** `air_questions.web_search boolean default false`; nightly run passes the flag; answer row stores what was actually used.
- **Shape:** question `{..., web_search:false}`; response `{..., web_search:true|false}`
- **Unlocks:** search only for paid-report questions; map runs from memory within the TZ budget.
- **Value:** cost (×3 lever, team-reliability §2); legal (no citation duty on unsearched map answers).
- **Effort:** 0.5 d.
- **Deps:** H74 one-hour check (is search on today?).
- **Risks:** "from memory" answers must be labelled as such on any surface.
- **Evidence:** team-reliability §2 cost table (estimate, 2 Dec 2026); team-backend-december §4.
- **When:** Dec week 1.

### CONTRARIAN-6 — Switch models on one date, no overlap nights; two models for reports
- **Builds:** switch gpt-5 → replacement on Thu 10 Dec in one migration; `llms[].retires_on`, `replaced_by`; a single `model_changed_on` marker. Paid reports use exactly two models (OpenAI's current + Claude) until a payer asks for more.
- **Shape:** `llms[]: {id, code, label, active, retires_on, replaced_by}`
- **Unlocks:** honest before/after line (43: 22); simpler report.
- **Value:** cost; honesty (a dated line beats a blended overlap).
- **Effort:** 0.5 d (vs 1 d for H66 with overlap nights).
- **Deps:** H65.
- **Risks:** one night gap if the switch fails; canary first (RELIABILITY-15).
- **Evidence:** gpt-5 off 11 Dec 2026, gpt-4o snapshots 14 Jan 2027 (verified 30 Nov 2026); overlap adds $0.53–$1.89 a night (team-reliability §2, estimate).
- **When:** Dec week 2 (by 10 Dec).

### CONTRARIAN-7 — Map runs twice a week, not nightly
- **Builds:** run schedule config per question group: `run_days: ["mon","thu"]` for geo questions; client questions stay nightly.
- **Shape:** admin-only setting; answers keep `created_at`; map says "asked on Mondays and Thursdays".
- **Unlocks:** map stays alive inside budget; frees money for paid reports.
- **Value:** cost (~$73 → ~$21 a month from memory for 34 questions, estimate scaled from team-reliability §2).
- **Effort:** 0.5 d.
- **Deps:** none.
- **Risks:** fewer samples → wider noise; fractions must show n.
- **Evidence:** team-reliability §2 (estimate, 2 Dec 2026); TZ budget $30 / $130.
- **When:** Dec week 1.

### CONTRARIAN-8 — Pause questions nobody looks at (unique)
- **Builds:** server-side `last_viewed_at` on questions (updated when `/responses?air_question_id=` or analytics is read by a signed-in user); a weekly job sets `active:false` on geo questions not viewed for 21 days, logged, reversible.
- **Shape:** question `{..., last_viewed_at, auto_paused_at|null}`
- **Unlocks:** cost tracks attention; the 42 inactive + 34 active geo questions self-prune.
- **Value:** cost; state.
- **Effort:** 0.5 d.
- **Deps:** none (server log only; nothing stored in the browser — contract rule).
- **Risks:** a paused question shows a gap; label "paused: not viewed for 21 days". Not for paid clients' questions.
- **Evidence:** 34 active of 76 geo questions (context-data §2.1, 28 Nov 2026). Effect size **not verified**.
- **When:** Dec week 3 or January.

### CONTRARIAN-9 — Automatic refund if no error found (unique)
- **Builds:** report job (hand or H68) computes `wrong_facts_confirmed` and `place_named_any`; if the report finds nothing wrong, the place is named correctly by all models, the backend flags `refund_due` and (with webhook) calls Stripe refund; founder confirms.
- **Shape:** `report: {..., wrong_facts_confirmed:0, refund_due:true, refund_reason:"nothing wrong found"}`
- **Unlocks:** trust for a brand with "no reviews, no case"; makes "we find what AI gets wrong" an honest promise.
- **Value:** clients (conversion), honesty; costs the £0.64 Stripe fee per refund plus model cost.
- **Effort:** 0.5 d on top of CONTRARIAN-1/2.
- **Deps:** neutral question J4 (otherwise "wrong" measures echo); owner decision §6.1–2.
- **Risks:** Consumer Contracts Regs reg 37 handled anyway; refund must be automatic not "ask us" (no dark pattern).
- **Evidence:** Stripe refund fee rule (team-money §3, read 2 Dec 2026); jury-business payment-trust note.
- **When:** Dec week 3 (after first five reports).

### CONTRARIAN-10 — Stripe as the only customer record; backend stores no e-mail (unique)
- **Builds:** orders keep `stripe_checkout_session_id` and `place_id` only; contact, receipts and the report link e-mail stay in Stripe (receipt + custom message). 90-day deletion job for report answers of non-subscribers.
- **Shape:** `air_orders: {id, stripe_checkout_session_id, air_place_id, status, delete_after}`
- **Unlocks:** first payments with minimal UK GDPR surface; no PECR marketing list exists to misuse.
- **Value:** honesty/legal; less to build than consent ledgers.
- **Effort:** 0.5 d.
- **Deps:** Payment Link live (founder).
- **Risks:** Stripe says not to put sensitive data in metadata/custom fields (team-money §3) — we put none. ICO fee still applies (amount **not verified**).
- **Evidence:** Stripe Checkout fields and custom-field guidance (read 2 Dec 2026 by team-money).
- **When:** Dec week 2.

### CONTRARIAN-11 — Neutral question kind (J4), and nothing else on facts in December
- **Builds:** `air_questions.kind = "neutral"` (fact not in the prompt), excluded from the map and from `/points`; facts page counts only neutral checks as "AI knows".
- **Shape:** `POST /questions {text, air_offering_id, kind:"neutral"}`; response `{..., kind}`
- **Unlocks:** 43: 24–26; 15 H-ideas (jury A.1); the only honest "AI got it wrong" line in a paid report.
- **Value:** honesty; it is what the money is for.
- **Effort:** 1 d (team-backend-december §2).
- **Deps:** owner decision §6.5.
- **Risks:** without it, every "wrong fact" claim is about echo; do not sell before it.
- **Evidence:** strategy.md (design-facts-55-49); q:137 open (context-asked §1).
- **When:** Dec week 2.

### CONTRARIAN-12 — Answer status that refuses to count failures
- **Builds:** P-1 subset only: `status` (`ok|failed|incomplete`), `error_code`, `extracted`; every count endpoint excludes non-ok rows and returns `excluded_n`.
- **Shape:** `responses[]: {..., status, error_code|null, extracted}`; analytics: `{named_k, of_n, excluded_n}`
- **Unlocks:** honest fractions everywhere; B-3, B-15, B-20.
- **Value:** honesty; prerequisite for any sold number.
- **Effort:** inside H65's 2 d.
- **Deps:** none.
- **Risks:** none.
- **Evidence:** context-asked §8 cluster 1.
- **When:** Dec week 1.

### CONTRARIAN-13 — Foreign-id test as a release gate, not a ticket
- **Builds:** J5 automated test across every company-scoped route, run in CI; any new route (export, pulse, orders) fails the build without a scope test.
- **Shape:** test matrix `{route, as_company_A, id_of_company_B} → expect non-2xx, no LLM call`
- **Unlocks:** first payment; q:88, B-7, 110.
- **Value:** legal/trust (UK GDPR security principle).
- **Effort:** 0.5 d (team-backend-december §2).
- **Deps:** none.
- **Risks:** an October leak is mentioned in H39 but **not verified** (context-asked §1).
- **Evidence:** context-asked §1 q:88.
- **When:** Dec week 1.

### CONTRARIAN-14 — Hard monthly spend cap with a kill switch, nothing fancier
- **Builds:** one counter: estimated cost per answer (tokens × price table) summed per month; when over cap, nightly geo runs stop first, paid-report runs last. No dashboards.
- **Shape:** `GET /ops/pulse → model_cost_gbp_month, cap_gbp, geo_runs_paused:true|false`
- **Unlocks:** H67 core; safety for search-on report questions.
- **Value:** cost.
- **Effort:** 0.5 d (H67 = 1 d incl. ledger UI; this is the counter only).
- **Deps:** CONTRARIAN-12 (token counts read from responses).
- **Risks:** estimate drift; reconcile with provider invoices monthly.
- **Evidence:** team-reliability §2.
- **When:** Dec week 1.

## 7. December plan through this lens

Week 1 (3.6 d): CONTRARIAN-12 inside H65 (2), -13 (0.5), -5 (0.5), -7 (0.5), -4 (0.1). Week 2 (3.5 d): -6 (0.5), -11 J4 (1), -1 (0.5), -3 (0.5), -10 (0.5), -2 CSV (0.5). Week 3 (1.5 d): -9 (0.5), -14 (0.5), -8 (0.5). Total ≈ 8.6 d; ~2 d slack, which is the point.

## 8. Not verified

- Whether web search is on today (H74 pending).
- Share of London accommodation absent from the FSA register (only the rule is sourced).
- The October data leak mentioned in H39.
- Effect of auto-pausing questions on cost.
- That assistants read JSON-LD of small venues.
- ICO fee tier amounts.
- Backend's own estimates: all effort figures are ours, by analogy.

## Sources

| Source | Date read |
|---|---|
| https://www.visitbritain.org/business-advice/food-safety-and-hygiene ("Registration with the local authority is required for accommodation businesses that serve or supply food or drink") | 2 Dec 2026 |
| https://www.cornwall.gov.uk/business-trading-and-licences/business-regulatory-support/business-types/bed-and-breakfast-or-guest-houses/ (search result: B&Bs providing food register) | 2 Dec 2026 |
| Local: `docs/hackathon-backend-2026-12-02/context-asked.md`, `context-data.md`, `team-money.md` §3–4 (Stripe, ICO, PECR facts read 2 Dec 2026), `team-reliability.md` §2 | 2 Dec 2026 |
| Local: `docs/hackathon-2026-12-01/team-backend-december.md` §1–4, `Хакатон-2026-12-01.md` §6, `jury-business.md` | 2 Dec 2026 |
| Local: `london/docs/L-2d-spec.md` §3.8, `london/src/copy/en.ts:469`, `london/src/features/townCentre/townCentreLines.ts:10` | 2 Dec 2026 |
