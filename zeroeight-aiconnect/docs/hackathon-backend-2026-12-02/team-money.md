# Team MONEY — first money: what the backend should build

Written 2 Dec 2026 for the backend hackathon ("нужны идеи для бэкенда — сможем хакатон провести?"). Scope of this team: the paid report by Google Maps link (£29), orders, payment (Stripe Payment Links / Checkout / webhooks), the report job, the private revocable link, the data a PDF needs, the free 3-question teaser, the second payment for a cafe (fix a fact, re-check in 30 days), the hotels pilot.

Everything here is a proposal with a contract shape the backend can start from. Backend decisions are the backend's. Nothing is decided for the owner: ideas that rest on the seven pending decisions of 1 Dec (Хакатон §6) say so.

Notation: `c171:NNN` = line of `ai-connect/zeroeight-api-air-v1-contract-1.7.1-202611301500.txt`; `q:NNN` = `docs/backend-questions-1.5.0.md`; `H-N`, `J-N` = hackathon 1 Dec ideas and jury points; `43:N` = `input-43-ideas-after-backend.md`; `P-N` = contract 1.8.0 proposal items (`team-backend-december.md` §3). Dates on every external fact; "not verified" where I could not open the source today.

---

## 0. Ten lines for the owner (по-русски)

1. Контракт 1.7.1 не знает про деньги: нет заказов, оплаты, токена ссылки, задания «посчитай сейчас», стоимости (context-contract §5). Каждая платная идея начинается с одной таблицы `air_orders` и одного вебхука Stripe.
2. Stripe проверено сегодня: карта UK 1.5 % + 20p (премиум 2.8 % + 20p), комиссия при возврате **не возвращается**, вебхук подписывается заголовком `Stripe-Signature` (допуск 5 минут), повторы 3 дня, в Payment Link можно ограничить число оплат и редиректить на нашу страницу с `{CHECKOUT_SESSION_ID}`, кастомные поля до 255 знаков и **не для личных данных**, не больше 3 полей.
3. Самый дешёвый старт (MONEY-1, 0.5 дня): Payment Link из Dashboard + один вебхук, который пишет строку заказа. Десять первых продаж руками, но каждая уже в базе с токеном.
4. Полная автоматика (MONEY-2…7) честно стоит около 5.5 дней, а не 3 как в декабрьском плане: заказ 1, форма фактов 1, вид вопроса «отчёт» 0.5 сверх J4, прогоны 0.5 (+1.5 в январе за «посчитать сейчас»), отчёт по ссылке 1, вердикты по фактам 1.5. Декабрьский вариант: ответы берёт обычный ночной прогон (2 ночи), «сейчас» — январь.
5. Что нельзя продавать честно без бэкенда: «ссылки на источники» (сначала H74, час на 20 строк), «ChatGPT и Claude» (пока Claude молчит, H65), «ИИ ошибается в фактах» (пока вопрос содержит сам факт, J4 / MONEY-4).
6. Деньги на модели в отчёте: $1.3–4 (оценка 30 ноября), на £29 с VAT остаётся около £20 до твоего времени; реальную цифру даст только леджер (MONEY-12). Все числа — оценки.
7. Второй платёж для кафе (MONEY-10, £15 перепроверка / £49 починка) невозможен в декабре по статистике: смена модели 11 декабря (gpt-5) делает «было → стало» пустым; январь.
8. Отели (H39) не требуют новой оплаты в бэкенде, им нужна сводка за период по месту (MONEY-11): «названы в X из N ответов на A из B вопросов», кого называют вместо — одной ручкой вместо Q×M запросов.
9. Закон: факты только от владельца, из Google — только place ID; письма частным предпринимателям только транзакционные или по согласию (ICO, прочитано сегодня); удаление формы через 90 дней — твоё решение; взнос ICO платят и ИП, если нет исключения (размер тарифа сегодня не открылся — не проверено).
10. В декабре влезает (после H65/H74/J5/H67/H66/J4, ≈6.6 дня): MONEY-1, MONEY-14, MONEY-5 (декабрьская часть), MONEY-4 (дельта), MONEY-8, MONEY-7 ≈ 3.6 дня. MONEY-2/3 — только при 10 оплатах (твоё правило), тогда MONEY-7/8 уезжают в январь.

---

## 1. What the contract has and lacks for money (short; full table in `context-contract.md` §5)

- Every route needs the Bearer JWT (c171:12–19); browser may call only `/api/air/v1/*` and `/ai-connect/*` (c171:6); nothing but the JWT is stored in the browser (c171:7). So a buyer who is not signed in has **no path at all** today, and a report page, a thanks page after Stripe and a facts form must live under those two prefixes.
- The only async job is `POST /summaries` → `{id}` → poll the list (c171:317–319). Nightly runs are not addressable; there is no `air_runs`, no cost, no status per answer (`error_text`, `extracted` exist in the schema c171:147–148 and in no JSON).
- `air_places` = title, notes, company_id, category (c171:90–96); `website_url` is a param (c171:293) without a column. No postcode, phone, hours, booking link. `air_facts` = free text (c171:49–55), and the fact is handed to the model inside the question (c171:371, 438): an echo, not a check.
- `POST /questions` takes `text`, `air_offering_id` (required), `active` (c171:295–298): a report's questions can be created only under an offering of a place of a company — fine for a dedicated "orders" company, but nothing marks them as paid/report questions, so they would count on the map unless filtered (J4; Хакатон §4 "чтобы платные вопросы не попали в общие числа").
- Scoping is stated nowhere in c171:1–1142; q:88 (are `/responses`, `continue_chat`, `why_because`, `/summaries` company-scoped) is unanswered since 11 Nov 2026; an October cross-company leak is recorded in the hackathon doc and **not verified** (jury G.2).

## 2. The plan this builds on (facts already established, not re-derived)

- Хакатон §3: first ten reports by hand (Payment Link, 0 backend; form; place + 12 questions in the admin in a separate company without a point; 2 nights × 12 × 2 models = 48 answers; fact table by hand with an AI draft; PDF from a template). Kill rule: 40 conversations by 18 Dec; ≥ 4 paid → continue, after 10 → build H68; < 2 → stop selling the report alone.
- December capacity ≈ 10.5 backend days (`team-backend-december.md` §1). Weeks 1–2 as planned take H65 2 + H74 0.1 + J5 0.5 + H67 1 + H66 1 + H70 0.5 + J4 1 + H75 0.5 = **6.6 days**, leaving ≈ 3.9 for anything from this list. Freeze 23 Dec – 4 Jan.
- Report content planned (§3): verdict line with fractions "named in X of 32 answers, on A of 8 questions"; wrong facts first; who AI names instead; site-check; three fixes; appendix of all 48 answers with model, date, clickable sources; the Anthropic-required notice "AI answers can be wrong or out of date."
- Pending owner decisions (§6, 1 Dec): 1 free = 3 questions; 2 £29 VAT included, first ten £20; 3 two offers only in December (H69 cafés/restaurants, H39 hotels); 4 remove the 15 % → 55 % charts; 5 neutral English fact question; 6 H63/H27/H48; 7 street on 5 Dec. Ideas below name which one they wait on.
- Established facts: the backend always appends the English requirement to every LLM request; facts today measure echo; gpt-5 off 11 Dec 2026, gpt-4o snapshots off 14 Jan 2027 (verified 30 Nov); Google Places: store only the place ID; Claude Messages API requires `max_tokens`.

## 3. Payment facts verified today (2 Dec 2026)

| Fact | What the page says | Source |
|---|---|---|
| UK card fees | Standard UK cards 1.5 % + 20p; premium UK cards 2.8 % + 20p; EEA 2.5 % + 20p; international 3.15 % + 20p (+2 % if conversion). Payment Links and Checkout included at no extra charge. Stripe Tax Basic: 0.5 % per transaction (no-code) or £0.40 (API) where registered to collect tax | stripe.com/gb/pricing, read 2 Dec 2026 |
| Refunds | "there are no fees for issuing refunds" (card) **but** "The payment processing, Connect and currency conversion fees from the original transaction are not returned." Refund reaches the customer in about 5–10 business days | stripe.com/gb/pricing; docs.stripe.com/refunds, read 2 Dec 2026 |
| Payment Link limits | `restrictions[completed_sessions][limit]` deactivates the link after N completed sessions; custom message for a deactivated link | docs.stripe.com/payment-links/customize, 2 Dec 2026 |
| Custom fields | Text "up to 255 characters"; "Don't use custom fields to collect personal, protected, or sensitive data"; fields are included in the `checkout.session.completed` webhook; Checkout Sessions support "Up to 3 fields" | same page; docs.stripe.com/api/checkout/sessions/object, 2 Dec 2026 |
| Terms checkbox, business name | `consent_collection[terms_of_service]=required` shows a checkbox linking to the ToS URL in Public details; `name_collection[business][enabled]=true` collects a business name into `collected_information.business_name` | docs.stripe.com/payment-links/customize, 2 Dec 2026 |
| After payment | `after_completion[type]=redirect` with `{CHECKOUT_SESSION_ID}` in the URL; Checkout waits up to 10 s for the `checkout.session.completed` webhook response before redirecting | docs.stripe.com/payment-links/post-payment; docs.stripe.com/checkout/fulfillment, 2 Dec 2026 |
| Fulfilment rules | Webhooks are required ("you can't rely on triggering fulfillment only from your checkout landing page"); fulfil once per session (idempotent, may be called concurrently); check `payment_status` (`paid` / `unpaid` / `no_payment_required`); also handle `checkout.session.async_payment_succeeded` for delayed methods | docs.stripe.com/checkout/fulfillment, 2 Dec 2026 |
| Webhook security | Verify `Stripe-Signature` (HMAC-SHA256 `v1`, raw body); default tolerance 5 minutes; retries for up to three days in live mode with exponential back-off; events may arrive out of order and more than once → log event ids; return 2xx quickly; Rails: exempt the webhook route from CSRF | docs.stripe.com/webhooks, 2 Dec 2026 |
| Checkout Session fields | `client_reference_id` ≤ 200 chars; `metadata` up to 50 keys, 40-char keys, 500-char values, "Don't store any sensitive information"; `expires_at` 30 min – 24 h (default 24 h); `customer_email` prefill; `success_url` with `{CHECKOUT_SESSION_ID}`; Stripe asks to "protect your application's Session-creation endpoint with access controls and limits on repeated creation" | docs.stripe.com/api/checkout/sessions/create; /api/metadata, 2 Dec 2026 |
| VAT registration threshold | "You must register if your total taxable turnover for the last 12 months goes over £90,000." | gov.uk/vat-registration/when-to-register, 2 Dec 2026 |
| Digital content, cancellation | Reg 37: the trader must not start supplying digital content in the cancellation period unless the consumer gave express consent and acknowledged losing the right to cancel; otherwise the consumer pays nothing for it | legislation.gov.uk/uksi/2013/3134/regulation/37, 2 Dec 2026 (page quoted in part) |
| PECR, sole traders | Sole traders and certain partnerships are "individual subscribers": email marketing only with consent or the soft opt-in (details obtained during a sale, similar services, opt-out offered at collection and in every message); corporate subscribers: no PECR consent needed, identity and opt-out required; if unsure, treat as individual | ico.org.uk B2B marketing page, 2 Dec 2026 |
| ICO fee | "organisations (including sole traders) that use personal information need to pay a data protection fee, unless they are exempt." Tier amounts: the fee-amount page returned 404 to me → **not verified today** | ico.org.uk/for-organisations/data-protection-fee/, 2 Dec 2026 |
| Anthropic prices used for extraction | Claude Haiku 5.5 `claude-haiku-5-5` $0.10 in / $0.50 out per MTok (prompts ≤ 100K); Claude Opus 5.5 `claude-opus-5-5` $4 / $20; Message Batches at 50 % | `claude-api` skill, loaded 2 Dec 2026 (price table cached 2026-11-03) |

Not re-verified today (seen 30 Nov 2026 per `team-backend-december.md` §8, `team-local-money.md` §4): Google Maps terms 3.2.3 and Places policies (store only the place ID; Text Search IDs-only free), OpenAI/xAI/DeepSeek prices and search prices, OpenAI citation display rule, Anthropic D.3 notice rule, Gemini grounding terms.

## 4. Unit economics (estimates; replace with MONEY-12 ledger numbers)

- Model cost per report: £0.98 from memory to £3.10 with search at 96 answers (`team-backend-december.md` §4, prices seen 30 Nov); the §3 plan assumes 48 answers → $3.06 ≈ £2.35, with 50 % reserve £3.53.
- Stripe: £29 × 1.5 % + 20p = £0.64 (verified today). On a refund the £0.64 is not returned (verified today).
- If VAT-registered and £29 includes VAT: £24.17 − 0.64 − 3.53 ≈ **£20.00**; if not registered: ≈ **£24.83** (Хакатон §3). VAT status: owner decision §6.2; the site quotes "+ VAT" today.
- Haiku 5.5 extraction of a fact verdict: ~1,500 in + 400 out ≈ $0.00035 per answer → ~$0.017 per 48-answer report (estimate from skill prices today).
- Refund assumption 15 % → £4.35 a report (team-local-money §1, assumption).
- Jury business §5: the report is a test and a door, not an income; judge it by who goes monthly (£79 Check plan / £149 hotels).

---

## 5. The ideas (MONEY-1 … MONEY-16)

Effort rule used throughout (the only calibration point is the team's own 3-day estimate for H68, `team-backend-december.md` §2): a Rails resource (migration + model + controller + serializer + request spec) ≈ 0.5 day; a background job with retries ≈ 0.5 day; one Stripe integration piece built from the Stripe docs sample ≈ 0.5 day; ±50 % on every figure.

### MONEY-1 — Payment Link bridge: one webhook, one table, zero flows (H69 → H68 step 0)

**What the backend builds.** `POST /api/air/v1/public/stripe_events` (CSRF-exempt, raw body, `Stripe-Signature` verified, 5-min tolerance, `stripe_event_id` unique → idempotent, returns 200 before any work) and the table `air_orders`. The founder makes the Payment Link in the Dashboard: £29 (or £20 first ten) · limit 10 completed sessions · business-name collection · terms checkbox · custom text fields `maps_link` and `website` (≤ 255, no personal data) · after payment → redirect to `/ai-connect/report/thanks?session_id={CHECKOUT_SESSION_ID}`. On `checkout.session.completed` with `payment_status = paid` the handler inserts the order; on `charge.refunded` it sets `refunded`. Active Admin lists orders. Nothing else is automated: the ten reports stay by hand (§3 plan), but every sale is a row with a token from day one, and MONEY-3/7 later attach to that row.

**Contract shape.**
```
table air_orders
  id, token (string, 43 chars url-safe random, unique), product (venue_report | recheck_30d | teaser),
  status (paid | facts_received | running | ready | delivered | refunded | expired),
  stripe_checkout_session_id (unique), stripe_payment_intent_id, stripe_event_ids (jsonb),
  amount_total (integer, minor units), currency, tax_amount, buyer_email, business_name,
  maps_url, website_url, google_place_id (nullable), paid_at, refunded_at, delete_after,
  air_place_id (nullable), created_at, updated_at

POST /api/air/v1/public/stripe_events      (no JWT; Stripe-Signature; body raw JSON)
  → 200 {} always after verification; 400 on bad signature; never 401/403.
```
**Unlocks.** Хакатон §3 "первые десять"; 43:31 later; H69; the J1 list (every buyer's email in one place with a lawful basis: the sale).
**Value.** Money from day 1 with 0.5 backend day; the founder stops copying Stripe emails into a sheet; refunds are visible.
**Effort.** 0.5 day (one migration, one controller from the Stripe Rails sample, one request spec with a signed fixture).
**Deps.** Stripe account in live mode; ToS and privacy URLs set in Stripe Public details; owner decisions §6.1–2 (price wording). No contract 1.7.1 change.
**Risks.** Custom fields must hold no personal data (Stripe rule): the maps link and site URL are business pointers; the email comes from `customer_details.email`. Keep the raw body (Rails middleware must not parse it first). If the webhook 5xx's, Stripe retries 3 days: make the insert idempotent on `stripe_checkout_session_id`.
**Evidence.** Stripe pricing, Payment Links customize, post-payment, webhooks, fulfillment pages read 2 Dec 2026 (§3 above). Хакатон §3 "Как делаем".
**When.** Dec week 1 (Wed 2 – Fri 4), before the street on 5 Dec.

### MONEY-2 — Server-created Checkout Session: the order exists before the money (H68 step 1)

**What the backend builds.** `POST /api/air/v1/public/orders` creates the order row first (status `created`), then a Checkout Session (`mode=payment`, `line_items[price]` by product, `client_reference_id = token`, `metadata{order_token, product}`, `success_url=/ai-connect/report/{token}/facts?session_id={CHECKOUT_SESSION_ID}`, `cancel_url`, `consent_collection[terms_of_service]=required`, `customer_email` if given, `automatic_tax` only if VAT-registered) and returns the Checkout URL. The webhook of MONEY-1 moves the order to `paid`. `GET /public/orders/:token` tells the thanks/facts page where the order stands. Session-creation endpoint rate-limited (Stripe asks for it). Replaces the Dashboard link once the ten by hand are done, and lets a first-ten price be a `discounts[]` entry instead of a second link.

**Contract shape.**
```
POST /api/air/v1/public/orders
  {product: "venue_report", category_code: "cafe"|"restaurant"|"hotel",
   maps_url, website_url?, email?, agreed_business: true}
  → 201 {order_token, checkout_url, expires_at}
  → 422 {errors: {maps_url: ["must be a Google Maps link"], agreed_business: ["required"]}}
  → 429 after N creations per IP per hour
GET  /api/air/v1/public/orders/:token
  → 200 {status, product, paid_at, facts_received_at, report_status: "none"|"preparing"|"ready"}
  (no email, no Stripe ids in the response)
```
**Unlocks.** 43:31 (report by link automatically); H68; promo pricing without Dashboard work; MONEY-3 (the facts page knows its order).
**Value.** Removes the hand step "which payment is which order"; makes the £20 → £29 switch and a hotel product one price id each.
**Effort.** 1 day (resource 0.5, Stripe session + tests 0.5).
**Deps.** MONEY-1 (webhook, table); owner decisions §6.1–3; the owner's rule "build H68 after 10 payments" (Хакатон §3).
**Risks.** An unpaid order row per abandoned checkout: expire with the session (24 h default) via `checkout.session.expired`. Digital content: tick-box consent text per reg 37 if a consumer could ever buy (the venue checkbox "I am buying for my business" keeps it B2B; refund for everyone anyway, Хакатон §3). Stripe Tax fees (0.5 % / £0.40) only matter if registered.
**Evidence.** Checkout Sessions create/object pages, fulfillment page, metadata limits (2 Dec 2026); reg 37 read 2 Dec 2026.
**When.** Dec week 3 (14–18) only if ≥ 10 payments by then; otherwise January.

### MONEY-3 — Facts form after payment, stored as owner-typed facts with a deletion date

**What the backend builds.** `POST /public/orders/:token/facts` accepts the owner's facts (the only facts AI is checked against: name, postcode, phone, booking link, weekly hours, holiday exceptions incl. 24–26 Dec, 28 Dec substitute bank holiday, 31 Dec, 1 Jan, three claims ≤ 140 chars each), a business checkbox and an optional marketing-consent checkbox (default off). Server side: creates the `air_places` row under the dedicated "orders" company (title + postcode in notes; `website_url`), stores facts on the order (`facts_json`) and, when MONEY-4 exists, as `air_facts` rows of kind `neutral`; resolves the Maps link to a `google_place_id` (Text Search IDs-only) and stores **only the ID**; sets `delete_after = facts_received_at + 90 days` (the 90 days are a proposal awaiting the owner's yes); a nightly job blanks `facts_json`, `buyer_email`, `maps_url`, `website_url` after `delete_after` and keeps the counts. PATCH allowed until the first run starts; the form is one shot after that.

**Contract shape.**
```
POST /api/air/v1/public/orders/:token/facts
  {place_name, postcode, phone?, booking_url?,
   hours: {mon: {open, close}|"closed", ..., sun: {...},
           exceptions: [{date: "2026-12-25", open?, close?, closed?: true}]},
   claims: [string ≤140, string ≤140, string ≤140],
   agreed_business: true, marketing_consent: false}
  → 200 {facts_received_at, delete_after}
  → 404 for a wrong or revoked token (never 401/403); 409 once a run has started
```
**Unlocks.** Хакатон §3 report sections 2 and 5 (wrong facts first; three fixes need the true values); MONEY-4 (neutral questions need `{place}`, `{postcode}`); MONEY-6; 43:24.
**Value.** The fact table stops being retyped from an email; the deletion date is what the privacy notice promises ("delete your form after 90 days", Хакатон §3 FAQ).
**Effort.** 1 day (resource 0.5; Google IDs-only call 0.25; deletion job 0.25).
**Deps.** MONEY-1 (order row). Owner: the 90-day retention line; the privacy notice and processor list (OpenAI, Anthropic, Stripe) must exist on the site; ICO fee check.
**Risks.** Google terms: never store Google names/addresses/reviews, never show Google facts, never put the place on our map (team-backend §5, seen 30 Nov). UK GDPR: a buyer's phone and email are personal data of a sole trader → privacy notice, retention, deletion. Postcode validation must not reject unusual but valid codes (keep a soft check).
**Evidence.** Хакатон §3 "After payment" text; team-backend §5 legal shape; jury B (UK GDPR basics); Google Places rule established (30 Nov).
**When.** Dec week 3 with MONEY-2 if ≥ 10 payments; else January (hand form meanwhile).

### MONEY-4 — Question kind `report`, neutral English templates, closed to the map (J4 for money)

**What the backend builds.** A `kind` on `air_questions` (`client` = today's default, `geo`, `report`, `neutral_fact`) and a small table of question templates per business category and kind, with placeholders `{place}`, `{area}`, `{postcode}`, `{nearest_station}`. After the facts arrive, an internal step renders 12 templates (8 without the name: 2 area + type, 2 landmark/station, 2 occasion, 1 phrased as a visitor would, 1 seasonal; 4 with the name: closing time on Friday, booking and phone, what it is known for, what matters to guests) into `air_questions` rows (kind `report`, `air_order_id`, active) under the order's place and offering, so the **existing nightly run** answers them. Every map read, public file and city-wide count filters `kind = 'geo'`; AI check charts filter by company as today. The fact text is never inside a `report` question (that is the J4 rule: "When does {place} close on Fridays?", never "{place} closes at 22:00, right?"). Templates are data, loaded by CSV through Active Admin: 12 cafe + 12 restaurant now, 12 hotel for MONEY-11.

**Contract shape.**
```
air_questions + kind (string, default "client"), air_order_id (nullable), template_code (nullable)
table air_question_templates
  code, category_code, kind, text_en (with {place} {area} {postcode} {nearest_station}),
  has_name (bool), position, active_from (date, nullable), active_to (date, nullable)
GET /api/air/v1/questions           → each row gains "kind"
GET /api/air/v1/public/reports/:token → questions[]{id, kind, has_name, text}
Rule (contract text): routes that feed the map and any public file return kind = "geo" only.
```
**Unlocks.** 43:24–26 (real fact check), 43:31; H1/H69 report section "wrong facts first"; the 15 H-ideas jury A.1 lists as resting on a neutral question (H2 H9 H13 H16 H21 H25 H31 H39 H41 H42 H44 H49 H57 H58 H59); keeps paid questions out of the map's fractions (Хакатон §4).
**Value.** The only change that turns "AI retold your fact" into "AI said 22:00, you close at midnight", which is the sentence the cafe owner pays £29 for (jury business §4).
**Effort.** 1 day in total; **0.5 day beyond J4** already planned (J4 = the kind + the neutral prompt; this adds templates + rendering).
**Deps.** Owner decision §6.5 (neutral English question). J4 in the December plan (week 2). MONEY-3 for `{place}`/`{postcode}` (hand-entered meanwhile).
**Risks.** Honesty: a question with the name still primes the model; say in the report "we named the place in 4 of 12 questions". Statistics: 12 questions × 2 repeats are 12 units, not 48 (jury C): fractions must carry both denominators. Templates are the owner's product wording: review before loading.
**Evidence.** c171:295–298 (no kind today); c171:371/438 (echo); `design-facts-55-49/strategy.md` ask 2; Хакатон §3 "Что в отчёте" and §4 J4 line.
**When.** Dec week 2 (7–11), together with J4.

### MONEY-5 — Runs as objects: `air_runs` now, "run now" in January

**What the backend builds.** December part: an `air_runs` row per nightly run (and per manual/test run) and `air_run_id` on every `air_responses` row, plus the P-1 fields already proposed (`status`, `error_code`, `requested_model`, `served_model`, `web_search`). A report then selects "the answers of my two runs" instead of guessing by `created_at`, test runs stop counting as nightly ones (№3), and a failed answer is a row, not a hole. January part: `POST /orders/:token/run` enqueues a report run that calls 2 models × 12 questions × 2 repeats within minutes, with a per-run `cap_usd` that stops it, `retry_of` for a failed row (never overwrite, `team-backend-december.md` §7), and a `finished_at` the report page polls. Turns "2 nights" into "about an hour", which the hand process cannot.

**Contract shape.**
```
table air_runs
  id, kind (nightly | report | recheck | test), air_order_id (nullable), round (int, default 1),
  base_run_id (nullable), requested_models (jsonb [llm ids]), status (queued | running | done | failed | capped),
  started_at, finished_at, answers_count, failed_count, cost_usd (decimal), cap_usd (decimal, nullable)
air_responses + air_run_id, status (ok | failed | incomplete | pending), error_code (short, no provider text),
  requested_model, served_model, web_search (bool, nullable = unknown for old rows), retry_of (nullable)
POST /api/air/v1/public/orders/:token/run     (January; internal trigger after facts, or admin)
  → 202 {run_id, status: "queued"}; 409 if a run is already queued/running; 402 if the order is not paid
GET  /api/air/v1/responses?air_question_id=&from=&to=   (P-3) unchanged otherwise, rows gain the fields above
```
**Unlocks.** MONEY-7 (which answers belong to the report), MONEY-10 (rounds), MONEY-12 (cost per run); №3 `run_kind`, B-3, B-15, B-20, №9; 43:22 (model line); every honest denominator ("Claude: 6 of 24 answers failed and are excluded").
**Value.** Delivery in hours instead of two nights is the difference between "I'll email you Thursday" and a report while the owner remembers the conversation; `served_model` is what makes any before/after sellable across 11 Dec and 14 Jan.
**Effort.** Dec 0.5 day (migration + write `air_run_id` in the nightly job); Jan 1.5 days (job, cap, retry, polling).
**Deps.** H65 (Claude `max_tokens`, gpt-5/grok empties) and H66 (model migration, `served_model`) in weeks 1–2; H67 ledger for `cost_usd`.
**Risks.** Synchronous LLM calls in a job: per-call timeouts and the 504 question (q:93 open since 11 Nov). Cost: an unbounded "run now" is an open wallet → `cap_usd` mandatory, default about $2 per report run (2 × estimate). No DeepSeek in client runs until the transfer question is answered; Gemini out (jury B).
**Evidence.** context-data §2.2 (no `air_runs`); c171:138–153 (columns that never leave the DB); `team-backend-december.md` §3 P-1, §7 "No retry that overwrites a row"; jury C.
**When.** Dec week 2 (schema part, with H66); January (run now).

### MONEY-6 — Fact verdicts per answer: Correct / Wrong / Not stated, drafted by a model, confirmed by a person

**What the backend builds.** For each `report` question that carries a fact key (closing time Friday, phone, booking link, the three claims) and each answer of the order's runs, an extraction step (Claude Haiku 5.5, strict JSON output) pulls the value the model stated and the sentence it stated it in, and writes a row with a draft verdict against the owner's fact (MONEY-3). The report shows verdicts only after a person confirms them (`confirmed_at`), and words them as "ChatGPT said 22:00 on 9 Dec 2026", never as a judgement of the business. A separate table from `air_fact_checkings` (which is the echo feature) so the two are never mixed.

**Contract shape.**
```
table air_report_fact_results
  id, air_order_id, fact_key (hours_fri | phone | booking_url | claim_1 | claim_2 | claim_3),
  air_response_id, air_llm_id, stated_value (text, nullable), quote (text, nullable),
  verdict (correct | wrong | not_stated | unclear), extracted_by (model id string), extracted_at,
  confirmed_verdict (nullable), confirmed_by_user_id (nullable), confirmed_at (nullable)
GET /api/air/v1/public/reports/:token → facts: [{fact_key, owner_value, results: [{llm_label, served_model,
  date, stated_value, verdict, quote, confirmed: bool}]}]
PATCH /api/air/v1/report_fact_results/:id {confirmed_verdict}   (JWT, owner role)
```
**Unlocks.** Report section 2 "wrong facts first" (Хакатон §3); 43:24; H2 (the £49 fix needs a baseline count of wrong answers); H58 window cards (private form only).
**Value.** Cuts the 20-minute hand step to a check; gives the one number the owner repeats to a neighbour: "wrong in 5 of 8 fact answers".
**Effort.** 1.5 days (prompt + strict schema 0.5, job 0.5, confirm route + report field 0.5).
**Deps.** MONEY-3 (owner facts), MONEY-4 (neutral questions), MONEY-5 (which answers). Anthropic: `max_tokens` required; use `output_config.format` for the JSON (claude-api skill, 2 Dec 2026).
**Risks.** Extraction errors: measure on the first 100 answers by hand before any verdict is shown unconfirmed (jury statistics; L-2d's rule of a hand-labelled sample). Cost is small (~$0.00035 per answer, estimate). Never publish a verdict: private report only (defamation note, jury B).
**Evidence.** Хакатон §3 report content; `team-local-money.md` §1 fact table; claude-api skill price table (2 Dec 2026).
**When.** January (after the first ten hand-made tables show which fact keys matter).

### MONEY-7 — Report JSON by a private, revocable link (H77 core; the shape the frontend renders to PDF)

**What the backend builds.** `GET /api/air/v1/public/reports/:token` returns the report data for one order, or `{status: "preparing"}` while the runs are not finished. The token is the order token (43 chars random); the order carries `report_expires_at` (12 months) and `report_revoked_at`; a JWT route revokes. Unknown, expired and revoked tokens all answer 404 with the same body, so a link cannot be probed. The JSON holds answer texts (private to the buyer), model labels with `served_model`, fractions with both denominators, the "named instead" list in alphabetical order with counts (never ranked), the facts block (MONEY-6), optional stored site-check findings, and the fixed notice. No email, no Stripe ids. The frontend renders the page and the PDF; no LLM writes the report. Also `GET …/reports/:token.csv` (H77) for agencies. Freeze the JSON shape by Fri 4 Dec as the plan asks, even if the route ships later.

**Contract shape.**
```
GET /api/air/v1/public/reports/:token          (no JWT; 60 req/min/IP)
  → 200 {status: "preparing", ordered_at, eta_text: "within 2 working days"}
  → 200 {status: "ready", generated_at, place: {name, postcode, category_code},
         period: {from, to}, runs: [{id, kind, round, date, requested_models: [...], served_models: [...]}],
         models: [{id, label, provider}],
         questions: [{id, kind: "report", has_name, text, fact_key?}],
         answers: [{id, question_id, llm_id, run_id, created_at, status, named, position, list_len?,
                    response_markdown, sources: [{url, title}] | null, web_search: bool|null}],
         summary: {answers_total, answers_failed, named_answers, named_questions, questions_total,
                   first_three_answers, by_model: [{llm_id, answers, failed, named, first_three}]},
         named_instead: [{title, answers, questions}]   (alphabetical; "Not a ranking"),
         facts: [...MONEY-6...], site_check: {...} | null,
         notice: "AI answers can be wrong or out of date. Check before you rely on them.",
         not_checked: ["..."]}
  → 404 {} for unknown, expired or revoked tokens (identical body)
GET  /api/air/v1/public/reports/:token.csv      → one row per answer, same fields, no email
POST /api/air/v1/orders/:id/revoke              (JWT, owner role) → 200 {report_revoked_at}
```
**Unlocks.** 43:31, 43:34 (agency link + CSV); H68, H77; the PDF "all 48 answers word for word with model, date and sources" (Хакатон §3 item 6); the hotel monthly page (same JSON for a `pilot` run).
**Value.** A link the owner forwards instead of a 6-MB PDF; a revoke when a venue changes hands; the agency can show "before" on a phone (jury business §7 payment trust: first clients allowed a named quote).
**Effort.** 1 day (serializer over existing `/analytics_data/:id` joins 0.5, token/expiry/revoke 0.25, CSV 0.25).
**Deps.** MONEY-1 (order + token), MONEY-5 schema (run ids; otherwise select by question ids of the order), MONEY-4 (kind). Sources only after MONEY-8.
**Risks.** Honesty: `named` for an unextracted answer must be `null`, not false (B-15); failed answers out of denominators and counted in `answers_failed`. Provider terms: when `web_search` is true, sources must be shown as clickable links (OpenAI; Anthropic "citations included when outputs are shown", jury B, seen 30 Nov). Rate limit and identical 404s against enumeration. Markdown from models rendered safely (q:96 open: GFM only?).
**Evidence.** `team-backend-december.md` §3 P-4; context-contract §5; Хакатон §3 report content; jury B (Anthropic D.3 notice).
**When.** Dec week 3 if the week-3 slot is not taken by MONEY-2/3; otherwise January first.

### MONEY-8 — Sources per answer, or an honest "from memory" flag (H74 → №14)

**What the backend builds.** Step 1 (0.1 day, this week): open 20 stored `response_json` rows across the five models and write down whether they hold citations (OpenAI `url_citation` annotations / web-search tool calls; Anthropic `citations` / `web_search_tool_result`) and whether search was requested in `request_json`. Step 2a, if citations exist: table `air_citations` back-filled from `response_json`, `sources[]` and `web_search` on every response row and in the report JSON. Step 2b, if not: `web_search = false` on those rows, and the product page drops "links to its sources" and says "from memory, dated" until search is switched on (which triples the bill: `team-backend-december.md` §4).

**Contract shape.**
```
table air_citations
  id, air_response_id, url, title (nullable), rank (int), start_offset (nullable), end_offset (nullable), created_at
GET /api/air/v1/responses?... → rows gain web_search (bool|null) and sources: [{url, title, rank}]
GET /api/air/v1/analytics_data/:id → + sources[]
Report JSON (MONEY-7): answers[].sources, answers[].web_search
```
**Unlocks.** 43:16–18 ("here is the page with the old phone number", "whose site AI reads instead of yours"); H8, H22, H74; the three fixes (which page to fix); provider-terms compliance for the appendix; the map's "Links" tab honestly (E-1).
**Value.** The fix that pays: a dated URL the owner can open and correct is worth more than a verdict; without it the £29 page may not promise sources.
**Effort.** 0.1 + 1 day.
**Deps.** Access to production `response_json` (backend only). Nothing else.
**Risks.** A cited page is not a proven cause (H74 risk). Gemini grounded results must never be stored or shown (terms, jury B). If search is off on nightly runs, switching it on changes cost ×3 and must go through the ledger cap (MONEY-12) first.
**Evidence.** c171:146 (`response_json` column, never in JSON); c171:1141 "As of my last update" sample; TZ №14; context-data §2.2 "Web search on or off: not verified".
**When.** Step 1 Dec week 1 (planned H74, result still unrecorded); step 2 Dec week 3 or January.

### MONEY-9 — Free teaser: three neutral questions, queued not live, capped (owner decision §6.1)

**What the backend builds.** `POST /public/teasers` takes a business name, postcode, category and an email, and **queues** it (no live LLM call for anonymous visitors: "open wallet", `team-backend-december.md` §7). A nightly batch (Message Batches at −50 %) runs 3 fixed neutral template questions × 2 models = 6 answers per teaser, then emails a link; `GET /public/teasers/:token` returns named / not named per question with one quote each, the line "three questions once is not statistics", and the £29 link. Global cap (for example 20 teasers a day → at most ≈ $7.40 a day with search, ≈ $2.20 from memory, estimates from 30 Nov per-answer sums) and one teaser per email per 30 days. The email is used for the transactional "your check is ready" message; marketing only with a separate checkbox (PECR, sole traders).

**Contract shape.**
```
POST /api/air/v1/public/teasers
  {place_name, postcode, category_code, email, agreed_terms: true, marketing_consent: false}
  → 202 {token, eta_text: "by tomorrow morning"}; 429 when the daily cap is reached ({retry_after_date})
GET  /api/air/v1/public/teasers/:token
  → 200 {status: "queued"|"ready", questions: [{text, by_model: [{label, named: true|false|null, quote?}]}],
         answers_total, answers_failed, notice, upgrade: {product: "venue_report", price_text}}
table air_teasers: id, token, place_name, postcode, category_code, email, status, air_run_id, created_at, delete_after (30 days)
```
**Unlocks.** Owner decision §6.1 ("free = three questions, full for £29"); H7 clinics, H11 street (a QR to a teaser form instead of a live demo); the J1 list grows lawfully.
**Value.** The free check stops cannibalising the paid one (today 48 answers free, team-local-money §0.1); the queue turns a cost centre into a capped lead list.
**Effort.** 1 day (resource 0.5, batch job + email 0.5), after MONEY-4 templates exist.
**Deps.** Owner decision §6.1; MONEY-4 (neutral templates); MONEY-13 for the email; MONEY-12 cap.
**Risks.** Abuse of the free form (caps, one per email); showing one quote of a search-grounded answer needs its source link (provider terms) → show quotes only for memory answers or with the link. A teaser result is not a verdict about the business (private link, 30-day deletion).
**Evidence.** Хакатон §3 "помехи" item 1 and §6.1; `team-backend-december.md` §7 (no live ask for anonymous visitors), §4 per-answer costs (seen 30 Nov); ICO B2B page (2 Dec 2026).
**When.** January (December's teaser stays the hand process).

### MONEY-10 — Second payment for a cafe: fix the fact, re-check in 30 days (H2 + H41 + "day 30 £15")

**What the backend builds.** A second product on the same order: after a Checkout payment for `recheck_30d` (£15 proposed, Хакатон §3 "Что после отчёта") or inside the £49 fix pack, `POST /orders/:token/rerun` schedules a `recheck` run (round 2, `base_run_id` = the report run) with the **same** question set and the same requested models. The report JSON gains `rounds[]` and `fact_changes[]` (verdict and stated value before → after per fact key). Rule from the statistics jury: if `served_model` differs between rounds the pair is `comparable: false` with the reason (gpt-5 off 11 Dec 2026; gpt-4o snapshots 14 Jan 2027), and a control fact (one the owner did not change) is asked in both rounds. Counts, never percentages.

**Contract shape.**
```
POST /api/air/v1/public/orders/:token/rerun     (after payment webhook for product recheck_30d, or admin)
  → 202 {run_id, round: 2, not_before: "2027-01-09"}; 402 if not paid; 409 if < 21 days since round 1
Report JSON: rounds: [{round, run_id, date, served_models}],
  fact_changes: [{fact_key, before: {verdict, stated_value, answers}, after: {...}, comparable: bool, reason?}],
  control_fact: {fact_key, before, after}
```
**Unlocks.** 43:19, 43:20 (H2 £49 fix with 30-day repeat), 43:21 (one question, 28 nights), 43:22 (model line); H41 ("no fix, no money"; refund by hand in Stripe); the "second payment for a cafe" the jury said nobody designed (jury business §7).
**Value.** The only recurring pound from a cafe before any subscription; the before/after is also the press story and the sales proof (first 3 clients allowed a named quote).
**Effort.** 1.5 days (second product in Checkout 0.25, rerun job on MONEY-5 0.5, diff + report fields 0.75).
**Deps.** MONEY-5 (runs, `served_model`), MONEY-6 (verdicts), MONEY-7; H66 (models that survive the window).
**Risks.** Jury C: H41's "at most 1 of 24 wrong" passes by luck 66 % of the time if the true rate is 5 %: show baselines (≥ 12 of 24 wrong before) and both denominators; a model change voids the comparison. Refund promise ("no fix, no money") is a Stripe Dashboard action, the webhook records it.
**Evidence.** Хакатон §3 "Что после отчёта"; jury C (binomial arithmetic); `team-backend-december.md` §0.1 model dates (verified 30 Nov).
**When.** January (30 days after the first December reports; and after 11 Dec the model set is stable).

### MONEY-11 — Per-place period summary: one call for the hotel pilot month, the £29 verdict line and the AI check chart

**What the backend builds.** `GET /places/:id/summary?from=&to=` (JWT, company-scoped) aggregates the place's answers in a period: per question × model, how many answers, how many failed (excluded from denominators and named as excluded), how many named the place, how many in the first three; the "named instead" list with counts and the number of questions each other name appeared in (alphabetical, no ranking); the runs covered and the models served. Hotels (H39, £149 on the site) get their monthly page from it; the £29 report takes its verdict line from it; AI check's chart page stops making Q × M `/analytics_data` calls (c171:275–278 require all three ids). Hotel question templates (12, MONEY-4 table) cover "where to stay near X", "boutique hotel in Y", breakfast/parking/booking facts. `air_llms.client_safe` keeps DeepSeek out of client summaries until the transfer question is answered.

**Contract shape.**
```
GET /api/air/v1/places/:id/summary?from=2026-12-01&to=2026-12-31&kinds=client,report
  → 200 {place: {id, title}, period: {from, to}, runs: [...], models: [{id, label, client_safe}],
         questions: [{id, kind, text, has_name, by_model: [{llm_id, answers, failed, named, first_three}]}],
         totals: {answers, failed, named_answers, named_questions, questions},
         named_instead: [{recognized_id, title, answers, questions}],
         caveats: ["3 Claude answers failed and are excluded", "12 questions × 2 models: not statistics"]}
  → 404 for a foreign place id (never 401/403)
air_llms + client_safe (bool)
```
**Unlocks.** H39 (ten hotels by hand: the monthly mail is one call), H8/H22 later; AI check performance (one call instead of 170); 43:11 later for landmarks (`/points/:id/summary` is the same code with kind `geo`, №3 "points + summary per period").
**Value.** £149 a month × 10 hotels = £1,490 a month (jury business §5) is the only monthly number anyone wrote; it needs a person plus this one page, not a new product.
**Effort.** 1.5 days (query + serializer 1, hotel templates + `client_safe` 0.5).
**Deps.** `air_run_id`/status fields from MONEY-5 for honest denominators (works without, with `created_at` and empty-text heuristics); MONEY-4 templates for hotels.
**Risks.** A single hotel's 12 questions are 12 units: no percentages, no "share of voice". `named_instead` must never become a league table (no sort by count in the UI; the API sorts alphabetically). The free HotelGEOChecker already says "named / not named" (jury business §2): the paid thing is the person and the fixes, not this number.
**Evidence.** c171:197, 275–278 (`/analytics_data` per place × question × model); `docs/competitors.md` items 2, 3, 8; jury business §2, §5; TZ №3.
**When.** Dec week 3 if MONEY-2/3 are not pulled forward; else January first.

### MONEY-12 — Ledger per answer, per run, per order; revenue and refunds in the ops summary (H67 for money)

**What the backend builds.** Each response row records its usage (`usage_json`: input, output, cache read, searches, latency, `cost_usd` computed from a price table per `served_model` with a `price_version`); `air_runs.cost_usd` and `air_orders.cost_usd` are sums; a hard monthly cap in configuration stops new runs and alerts; `GET /ops/summary` (role-gated, P-6) adds the money block: orders paid, delivered, refunded, revenue in minor units, Stripe fees estimate, model cost, margin. The first 100 real answers replace every estimate in this document (jury business §3.12: "use one cost per answer until the ledger").

**Contract shape.**
```
air_responses + usage_json {input_tokens, output_tokens, cache_read_tokens, searches, latency_ms, cost_usd, price_version}
air_runs.cost_usd; air_orders.cost_usd; air_orders.stripe_fee_minor (from balance_transaction, nullable)
GET /api/air/v1/ops/summary    (JWT role owner)
  → {month, runs: {count, cost_usd, by_model: [...]}, failures: {...B-19...},
     orders: {paid, delivered, refunded, revenue_minor, currency, stripe_fees_minor, model_cost_usd, margin_minor},
     caps: {monthly_cap_usd, spent_usd, status: "ok"|"stopped"}}
```
**Unlocks.** 43:37–39 (caps, more questions without fear, hundreds of street runs); H67; MONEY-5 `cap_usd`; the investor's question ("show invoices", jury business §4) answered with a table.
**Value.** Protects the £20 margin from a silent ×3 (search) or ×2.24 (42 paused questions on); gives the real cost per report in week 1 of sales.
**Effort.** 1 day in total, **0.5 day beyond H67** already planned (the orders/revenue block and `stripe_fee_minor`).
**Deps.** H67 (week 1); provider responses carry usage already (all five providers return token counts; search counts per provider, not verified for grok/deepseek).
**Risks.** Price table drift: keep `price_version` per row; model swap on 11 Dec changes prices. Stripe fee per payment comes from the balance transaction (expand `payment_intent.latest_charge.balance_transaction`), not from the session: optional.
**Evidence.** `team-backend-december.md` §4 (prices seen 30 Nov) and §2 H67; jury business §3.12 and §4.
**When.** Dec week 1 with H67 (the orders block when MONEY-1 exists).

### MONEY-13 — Transactional emails with a PECR-clean split (receipt of facts, reminder, report ready, re-check due)

**What the backend builds.** A small `air_notifications` log and five plain-text templates sent by the existing Rails mailer: facts received; reminder on day 3 if no form; refund offer on day 7 if still no form (Хакатон §3 "что может пойти не так"); report ready (with the MONEY-7 link); re-check due on day 30 (MONEY-10). The first four are service messages about the purchase. The fifth is marketing to a possible sole trader: send only with `marketing_consent` or under the soft opt-in (details obtained during the sale, similar service, opt-out offered at collection and in every message), with a one-click unsubscribe. Never WhatsApp marketing (jury B). H73's Monday digest later uses the same plumbing.

**Contract shape.**
```
table air_notifications: id, air_order_id, kind (facts_received | facts_reminder_d3 | facts_refund_offer_d7 |
  report_ready | recheck_due_d30 | digest_weekly), sent_at, to_email_hash, unsubscribe_token (nullable)
POST /api/air/v1/public/unsubscribe/:token → 200 {unsubscribed_at}  (sets air_orders.marketing_consent=false)
air_orders + marketing_consent (bool), marketing_consent_at, unsubscribed_at
```
**Unlocks.** 43:32 (Monday email), 43:33 later; H73; the hand steps "one reminder, then money back after 7 days".
**Value.** Fewer forms lost (the owner's first failure mode), a lawful list for month two.
**Effort.** 1 day (templates 0.25, scheduler 0.5, unsubscribe 0.25).
**Deps.** MONEY-1 (order, email), MONEY-7 (link). A sending domain with SPF/DKIM (not checked).
**Risks.** PECR: sole traders and some partnerships are individual subscribers (ICO, 2 Dec 2026); if unsure treat as individual. A refund-offer email is a service message, a "come back" email is marketing. Keep the body free of AI text (no quotes of answers in email, no sources problem).
**Evidence.** ICO B2B marketing page (read 2 Dec 2026); Хакатон §3 failure table; jury B PECR line.
**When.** Dec week 3 slack (21–23) at the earliest; realistically January.

### MONEY-14 — Before the first paid account: foreign-id test suite incl. the public routes, and order isolation (J5 for money)

**What the backend builds.** The automatic test the jury asked for (G.2), extended to the money routes: two companies, every route in context-contract §9 called with company B's ids under company A's token → 404 (or 422 with a body), never 200, never 401/403, no LLM call, no row written; plus `/public/reports/:token`, `/public/orders/:token/facts`, `/public/teasers/:token` with a token of another order → 404; tokens random (never sequential ids). Orders live in a dedicated "orders" company with one place per order; no `air_points` row is ever created for an order (nothing reaches the map, jury A.4); `GET /questions` for the orders company is never read by the map. The two nullable chains (question without offering; response reached only by `air_offering_id`) and `base_air_response_id` chains are in the matrix.

**Contract shape.** No new route. A contract sentence: "A foreign id returns 404 (or 422 with `{errors}`); 401 is reserved for a missing or expired token" — both frontends sign the user out on 401/403 (q:108, q:138). CI test file in the backend suite; a one-line result in the contract changelog.
**Unlocks.** Any paid account (Хакатон §3 item 3; jury G.2 "before any paid report or partner link"); 43:34 (partner links); B-7; closes q:88 in writing.
**Value.** One leak with a paying client ends the product; the cost is half a day.
**Effort.** 0.5 day (planned as J5).
**Deps.** None.
**Risks.** The October leak is recorded, not reproduced (do not state it as fact to anyone). If the test finds a hole, fixing it comes before any money feature.
**Evidence.** context-contract §9 (route-by-route table); jury-feasibility G.2; `Хакатон` §4 J5 line; q:88 unanswered since 11 Nov 2026.
**When.** Dec week 1 (1–4 Dec), as planned.

### MONEY-15 — Partner pack: one payment, N report slots, CSV, later a partner role (H5 + H77)

**What the backend builds.** Checkout with `adjustable_quantity` 1–10 on the report price (Stripe supports it on Payment Links and Sessions) → `air_orders.quantity` and one `air_order_slots` row per unit, each with its own token, facts form and report link; `GET /public/orders/:token/slots` shows the buyer (a web designer, accountant or PR agency) each slot's status; CSV per report (MONEY-7). A `partner` role in the JWT (P-7, B-18) comes later and only if partners sign in at all.

**Contract shape.**
```
table air_order_slots: id, air_order_id, n, token (unique), status, air_place_id, facts_json, delete_after
GET  /api/air/v1/public/orders/:token/slots → [{n, token, status, place_name?}]
POST /api/air/v1/public/orders/:token/slots/:n/facts   (same body as MONEY-3)
GET  /api/air/v1/public/reports/:slot_token            (same as MONEY-7)
```
**Unlocks.** 43:34; H5, H77; the jury's untested guess that PR agencies buy 10-packs at £190–290 (opinion, not demand).
**Value.** One invoice for ten venues is how agencies buy; it reuses every piece above and adds none of its own risk.
**Effort.** 1.5 days (slots 0.75, quantity handling 0.25, listing + tests 0.5).
**Deps.** MONEY-2, MONEY-3, MONEY-7.
**Risks.** Demand unproven (jury business §3.5: cited price pages did not support the agency numbers). Each slot's facts are a different data subject: deletion per slot.
**Evidence.** Stripe Payment Links customize page (adjustable quantity, 2 Dec 2026); jury business §7 (PR agencies); `team-backend-december.md` §3 P-7.
**When.** January or later, after one agency asks.

### MONEY-16 — Seasonal skins without new code paths: question windows on templates (H3 + H76)

**What the backend builds.** `active_from` / `active_to` on question templates and on `air_questions` (H76), so "Christmas hours check" (24–26 Dec, 28 Dec substitute bank holiday, 31 Dec, 1 Jan), "Valentine's", "Easter" are template sets with a window, sold through the same order flow with a different `product` code and price; the nightly run skips questions outside their window; the report says "asked between {from} and {to}".

**Contract shape.**
```
air_question_templates.active_from, active_to; air_questions.active_from, active_to (dates, nullable)
GET /api/air/v1/questions → + active_from, active_to
Products: christmas_hours (Dec), valentines_check (Feb), easter_check (Apr) → price ids in Stripe, nothing else new
```
**Unlocks.** 43:23 (seasonal checks); H3, H18, H76; the owner's "moment of pain" sale (menu change, new hours; jury business §7).
**Value.** A new product in an afternoon, each December/February/April, with zero new tables.
**Effort.** 0.5 day.
**Deps.** MONEY-4 (templates). Owner decision §6.3 (two offers only in December) means not before January.
**Risks.** None beyond the report's own; holiday dates must be right (28 Dec 2026 is a substitute bank holiday in England, gov.uk seen 30 Nov).
**Evidence.** `team-backend-december.md` §2 "season windows (0.5)"; jury C Christmas note; Хакатон §6.3.
**When.** January (for Valentine's 2027), windows loaded in December only as data if J4/MONEY-4 ship.

---

## 6. Fit into December and the order of building

| Week | Already planned (days) | From this list (days) | Running total |
|---|---|---|---|
| 1–4 Dec | H65 2 · H74 0.1 · J5 0.5 · H67 1 = 3.6 | MONEY-1 0.5 · MONEY-14 (= J5) · MONEY-12 delta 0.5 · MONEY-8 step 1 (= H74) | 4.6 |
| 7–11 Dec | H66 1 · H70 0.5 · J4 1 · H75 0.5 = 3.0 | MONEY-4 delta 0.5 · MONEY-5 schema 0.5 | 8.6 |
| 14–18 Dec | — | **if ≥ 10 payments:** MONEY-2 1 + MONEY-3 1 (= the owner's H68 rule) **else:** MONEY-7 1 + MONEY-8 step 2 1 | 10.6 |
| 21–23 Dec | fixes only | MONEY-13 if quiet | — |
| January | gpt-4o replacement by 14 Jan | MONEY-5 run-now 1.5 · MONEY-6 1.5 · MONEY-10 1.5 · MONEY-11 1.5 · MONEY-9 1 · MONEY-15 1.5 · MONEY-16 0.5 · the branch of week 3 not taken | — |

Honest arithmetic: the plan's "H68 = 3 days" is MONEY-2 + MONEY-3 + MONEY-7 with the nightly run doing the answering (3 days); the hour-scale "run now" (MONEY-5 Jan part) and the verdicts (MONEY-6) are the extra 3 days nobody counted. Rule for cuts (team-backend §2): drop public snapshots, not the paid report; in this list, drop MONEY-9 and MONEY-15 first, MONEY-13 second.

Dependency chain: H65 (models answer) → H67/MONEY-12 (ledger) → MONEY-5 (runs) → MONEY-7 (report JSON) → MONEY-6/10 (verdicts, rounds). MONEY-1 and MONEY-14 depend on nothing. MONEY-4 depends on the owner's decision §6.5. MONEY-2/3/9 depend on §6.1–3.

## 7. What this list does not propose, and why

- No subscription billing, plans, proration in December (`team-backend-december.md` §7; cafe owner: "no subscription before February", jury business §4).
- No live "ask AI" for anonymous visitors (open wallet); the teaser is queued and capped.
- No Google data beyond the place ID; no scraping of booking platforms (SevenRooms bans bots, jury business §3.9); no cold email automation (PECR).
- No scores, ranks or percentages anywhere in report JSON: counts with both denominators, alphabetical lists, "Not a ranking".
- No public answer texts (№12, №14 not built): the report link is private; the map gets numbers only.
- No DeepSeek in client reports, no Gemini anywhere, until the lawyer answers (jury B).
- No AI-written report prose: the PDF is rendered from JSON by the frontend.

## 8. Not verified (say so wherever used)

- Whether `response_json` holds citations and whether web search is on for the nightly runs (H74 not yet recorded).
- The cause of gpt-5 and grok empty answers (reasoning-token hypothesis).
- The October cross-company leak (recorded 1 Dec, not reproduced).
- The company's VAT registration status; whether Stripe Tax is needed.
- ICO data-protection fee tier amounts (fee page read, amounts page 404 on 2 Dec 2026).
- xAI terms (403 to us), DeepSeek international-transfer position, Gemini grounding terms for our use.
- Google Text Search IDs-only being free and the Maps terms text: seen 30 Nov 2026, not re-opened today.
- OpenAI, xAI, DeepSeek prices and search prices: seen 30 Nov 2026, not re-opened today.
- Every cost and margin figure (estimates until MONEY-12 has 100 real answers); the Haiku extraction accuracy (needs a hand-labelled sample).
- Demand: no paying AI-check client appears in any file read; the 40-conversation kill rule is the test.
- Whether search counts are returned in usage by grok and deepseek.

## Sources

Project files (all under `/Users/hereiam/dev/AICONNECT/`, read 2 Dec 2026): `ai-connect/zeroeight-api-air-v1-contract-1.7.1-202611301500.txt` (lines 3–25, 49–55, 90–96, 138–153, 266–323 quoted); `docs/backend-questions-1.5.0.md` via `docs/hackathon-backend-2026-12-02/context-asked.md`; `docs/hackathon-backend-2026-12-02/context-contract.md`, `context-data.md`, `input-43-ideas-after-backend.md`; `docs/hackathon-2026-12-01/Хакатон-2026-12-01.md` §3, §4, §6, appendix; `docs/hackathon-2026-12-01/team-backend-december.md`; `team-local-money.md`; `jury-business.md`; `jury-feasibility.md`; `docs/design-facts-55-49/strategy.md`; `docs/competitors.md`; `london/docs/L-2e-spec.md` (headers and §10/§12 via context-asked); `london/README.md` "Known gaps" (via context-asked). `mock/server.js` not opened (shapes already in context-contract).

Web pages read 2 Dec 2026 (queries generic; no names, products or clients in any URL):
- https://stripe.com/gb/pricing — UK card fees, refund fee rule, Payment Links/Checkout included, Stripe Tax fees
- https://docs.stripe.com/payment-links/customize — payment limit, custom fields (255 chars, no personal data), terms checkbox, name collection, adjustable quantity
- https://docs.stripe.com/payment-links/post-payment — `after_completion` redirect with `{CHECKOUT_SESSION_ID}`, receipts, refund timing
- https://docs.stripe.com/checkout/fulfillment.md?ui=full-page — webhooks required, idempotent fulfilment, `payment_status`, landing page with session id, 10-second wait
- https://docs.stripe.com/webhooks — `Stripe-Signature`, 5-minute tolerance, 3-day retries, out-of-order delivery, CSRF exemption in Rails
- https://docs.stripe.com/refunds — "Stripe's processing fees from the original transaction aren't returned", 5–10 business days
- https://docs.stripe.com/api/checkout/sessions/create — `client_reference_id` 200 chars, `expires_at` 30 min–24 h, `custom_fields` up to 3, protect the creation endpoint
- https://docs.stripe.com/api/checkout/sessions/object — `payment_status` enum, `status` enum, `customer_details`
- https://docs.stripe.com/api/metadata — 50 keys, 40-char keys, 500-char values, no sensitive data
- https://www.gov.uk/vat-registration/when-to-register — £90,000 threshold
- https://www.legislation.gov.uk/uksi/2013/3134/regulation/37 — digital content in the cancellation period (quoted in part)
- https://ico.org.uk/for-organisations/data-protection-fee/ — who pays (incl. sole traders); amounts page https://ico.org.uk/for-organisations/data-protection-fee/how-much-will-i-need-to-pay/ returned 404
- https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/business-to-business-marketing/ — sole traders as individual subscribers, soft opt-in, corporate subscribers
- `claude-api` skill (loaded 2 Dec 2026; price table cached 2026-11-03): Claude Haiku 5.5 $0.10/$0.50, Claude Opus 5.5 $4/$20, Batches 50 %, `max_tokens` required, `output_config.format` for structured JSON

Sources seen 30 Nov 2026 by earlier teams and not re-opened today: listed in `team-backend-december.md` §8 and `team-local-money.md` §4 (Google Maps terms and Places policies, OpenAI/Anthropic/xAI/DeepSeek/Gemini prices and terms, OpenAI deprecations, ICO exceptions, FSA terms, bank holidays).
