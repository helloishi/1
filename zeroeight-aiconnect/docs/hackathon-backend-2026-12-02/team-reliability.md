# Team RELIABILITY — reliability and cost of the LLM pipeline (backend hackathon, 2 Dec 2026)

Written 2 Dec 2026 for the backend hackathon ("нужны идеи для бэкенда"). Scope given to this team: provider fixes (Claude `max_tokens`, reasoning budgets for the gpt-5 family and grok), a status and error code per answer, model migration with a visible line, a run ledger and hard caps, batch APIs and prompt caching where providers allow, a cheaper extraction model, retries and idempotency, dedupe of named places, an ops summary endpoint, and the cost per night for 17 landmarks × models × questions with and without web search.

Everything here is a proposal with a contract shape the backend can start from. Backend decisions are the backend's. Nothing was edited outside this folder. Every number carries a source and a date or is marked **not verified**. `c171:NNN` = line of `ai-connect/zeroeight-api-air-v1-contract-1.7.1-202611301500.txt`; `q:NNN` = question in `docs/backend-questions-1.5.0.md`; `№N` = TZ §15 request; `B-N` = map spec question; `H-N`/`J-N` = 1 Dec hackathon ideas and jury points; `P-N` = contract 1.8.0 proposal item (`team-backend-december.md` §3); `43: N` = frontend idea in `input-43-ideas-after-backend.md`.

## 0. The short version

1. **Three of five models are unreliable tonight.** Claude has failed on production since 28 Nov (`max_tokens: Field required`); gpt-5 and grok-4.7 return empty rows (`null` / `""`), likely because reasoning tokens eat the output ceiling (hypothesis until `response_json` is read). The contract hides all of it: `error_text` and `extracted` are columns (c171:147–148) and never JSON fields (c171:610–620). A failed answer counts as "named nothing" on the map and in AI check.
2. **gpt-5 is switched off on 11 Dec 2026, gpt-4o snapshots on 14 Jan 2027** (established 30 Nov 2026). Nothing in the contract records which model actually answered (№9), so any before/after across those dates is void (jury C).
3. **Nobody knows what a night costs.** The estimate is $2.44 a night from memory and $7.56 with web search for today's 34 active questions × 5 models (reproduced below with today's prices; the arithmetic matches `team-backend-december.md` §4 to the cent). There is no ledger, no cap, no `web_search` flag (H67, H74).
4. **The cheapest reliability wins are also the honesty wins**: a `status` + `error_code` per answer, `requested_model` / `served_model`, a run ledger with cost, caps, and a canary that fails fast. Together about 6–7 backend days, which is what the December plan already reserves for H65 + H66 + H67 + H74 (4.6 days) plus retries/idempotency, a canary and a watchdog (about 2.4 days).
5. **Batch APIs cut the model bill by about 30–50 %** (Anthropic −50 %, OpenAI −50 %, xAI −20 %; DeepSeek has off-peak hours instead): with search, $7.58 → $5.38 a night after the gpt-5 migration. Prompt caching helps little on the nightly run (prompts are below the 512-token cacheable minimum) and a lot on extraction and chat chains. Both are January work unless weeks 1–2 land early.

## 1. What is true today (facts with sources)

| Fact | Source, date |
|---|---|
| `air_responses` stores `request_json`, `response_json`, `error_text`, `extracted`, `air_prompt_id`, `suggested`; `GET /responses` exposes 9 fields and none of these | c171:138–153 vs c171:609–665 (contract of 30 Nov 2026) |
| Four LLM POSTs are synchronous and return `{id, response_text}`; only `POST /summaries` is a job (`{id}` + poll) | c171:300–319 |
| Models on production: gpt-4o, claude-opus-5-5, deepseek-flash, grok-4.7, gpt-5 | staging snapshot 24 Nov 2026 (`context-data.md` §4.1) |
| Claude fails since 28 Nov: `anthropic API error: invalid_request_error: max_tokens: Field required` | `london-data/2026-11-28/README.md` |
| gpt-5 empty answers on production (`null` 19 Nov 20:04 UTC; `""` 20 Nov 00:02 UTC); grok-4.7 "4 of 6 failed" on staging 24 Nov | `context-data.md` §2.2, §4.2 |
| gpt-5 and gpt-5-2025-08-07 shut down 11 Dec 2026 (replacement gpt-6.1-sol); gpt-4o snapshots 14 Jan 2027 (gpt-6-luna) | verified 30 Nov 2026 (established fact; not re-derived) |
| The backend appends "strict important requirement: give answer on english language {text}" to every LLM request | owner, 1 Dec 2026 (established) |
| Claude Messages API requires `max_tokens`; on Opus 5.5 thinking is always on and counts inside `max_tokens`; `temperature`/`top_p`/`top_k` return 400; effort default is `medium` | `claude-api` skill loaded 2 Dec 2026 |
| OpenAI reasoning models: reasoning tokens count against `max_output_tokens`; reserve at least 25,000 at first; on the limit `status: incomplete`, `incomplete_details.reason: max_output_tokens`, possibly before any visible text; `usage.output_tokens_details.reasoning_tokens` reports the count | OpenAI reasoning guide, read 2 Dec 2026 |
| Anthropic Message Batches: 50 % off input and output (stacks with cache prices), ≤ 100,000 requests or 256 MB per batch, results when all done or after 24 h, expired/errored/canceled items not billed, results kept 29 days, web search allowed and priced the same, `max_tokens ≥ 1` per item | Anthropic batch page and pricing page, read 2 Dec 2026 |
| OpenAI Batch: 50 % off, `24h` window only, `/v1/responses` supported, ≤ 50,000 requests / 200 MB per file, output and error files, `batch_expired` code; whether built-in web search runs in batch is **not stated** | OpenAI batch guide, read 2 Dec 2026 |
| xAI: grok-4.7 $2 / $6 per MTok (< 200k prompt), cached input $0.50, web search $5 per 1k calls, Batch API 20 % off | docs.grok.com pricing, read 2 Dec 2026 (no date on page) |
| DeepSeek: deepseek-flash $0.30 / $1.20 peak, $0.15 / $0.60 off-peak; peak = 01:00–04:00 and 06:00–10:00 UTC Mon–Fri; since 18 Nov 2026 in-call search is billed as tokens | api-docs.deepseek.com pricing, read 2 Dec 2026 |
| Anthropic: Opus 5.5 $4 / $20, cache read $0.20, 5-min write $5, 1-h write $8; Sonnet 5.5 $2 / $10; Haiku 5.5 $0.10 / $0.50 (≤ 100k prompt); web search $10 per 1k searches, failed searches not billed; batch Opus 5.5 $2 / $10, Haiku 5.5 $0.05 / $0.25; Opus 5.5 retirement not sooner than 22 Sep 2027; ≥ 60 days' notice; a retired model returns 404 `not_found_error` | Anthropic pricing, web search, deprecations pages, read 2 Dec 2026 |
| OpenAI prices: gpt-4o $2.50 / $10 (cached $1.25); gpt-5 $1.25 / $10; gpt-6.1-sol $2 / $10 (cached $0.10); gpt-6-luna $0.10 / $0.50; batch = half; web search $10 per 1k calls (content tokens billed), preview tool for non-reasoning models $25 per 1k with free content tokens | OpenAI pricing page, read 2 Dec 2026 (no date on page) |
| No indexes or uniqueness in the schema dump; a duplicate `air_matches` row double-counts mentions | `docs/schema.md` §Text 4; c171:27–193 |
| The frontends sign the user out on 401 and 403; a foreign id must never return those | q:108, q:138 |

## 2. Cost per night (estimates; replace with the ledger after 100 real answers)

Assumptions carried unchanged from `team-backend-december.md` §4 (30 Nov 2026) so the numbers are comparable: prompt 300 tokens (Claude 390, newer tokenizer about +30 %), visible answer 700 (Claude 900), hidden reasoning tokens gpt-5 1,500 / grok 1,000 / Opus 500 / sol and luna 800 / deepseek 300; with search +10,000 input tokens and 2 searches (gpt-4o: 1 preview call, content tokens free). Prices as read 2 Dec 2026 (section 1). Script: `cost.py` in the session scratchpad; the per-answer and per-night figures for set A equal the 30 Nov table ($0.0718 / $0.2223 per answer, $2.44 / $7.56 a night).

Per answer, USD (memory / with search; batch price in brackets):

| Model | Memory | Search | Batch memory | Batch search |
|---|---|---|---|---|
| gpt-4o | 0.0077 | 0.0328 | 0.0039 | 0.0289 |
| gpt-5 | 0.0224 | 0.0549 | 0.0112 | 0.0374 |
| gpt-6.1-sol | 0.0156 | 0.0556 | 0.0078 | 0.0378 |
| gpt-6-luna | 0.0008 | 0.0218 | 0.0004 | 0.0209 |
| claude-opus-5-5 | 0.0296 | 0.0896 | 0.0148 | 0.0548 |
| claude-sonnet-5-5 | 0.0148 | 0.0548 | 0.0074 | 0.0374 |
| grok-4.7 | 0.0108 | 0.0408 | 0.0086 | 0.0346 |
| deepseek-flash peak / off-peak | 0.0013 / 0.0006 | 0.0043 / 0.0021 | — | — |

Per night and per month (17 landmarks; "34 q" = the 34 active questions = 2 per landmark; "76 q" = all geo questions; "100 q" = 50 landmarks × 2, the TZ growth case):

| Model set | Questions | Memory / night | Memory / month | Search / night | Search / month | Batch + search / night | Batch + search, twice a week / month |
|---|---|---|---|---|---|---|---|
| A today (gpt-4o, Opus 5.5, deepseek peak, grok-4.7, gpt-5) | 34 | $2.44 | $73 | $7.56 | $227 | $5.37 | $47 |
| A | 76 | $5.45 | $164 | $16.89 | $507 | $12.00 | $104 |
| A | 100 | $7.18 | $215 | $22.23 | $667 | $15.79 | $137 |
| B after 11 Dec (gpt-5 → gpt-6.1-sol) | 34 | $2.21 | $66 | $7.58 | $227 | $5.38 | $47 |
| B | 76 | $4.94 | $148 | $16.95 | $508 | $12.03 | $105 |
| C after 14 Jan (gpt-4o → gpt-6-luna) | 34 | $1.97 | $59 | $7.21 | $216 | $5.11 | $44 |
| C | 100 | $5.80 | $174 | $21.20 | $636 | $15.03 | $131 |
| D four models, no DeepSeek for client data (luna, Opus 5.5, grok-4.7, sol) | 34 | $1.93 | $58 | $7.06 | $212 | $5.04 | $44 |

Other lines: extraction on Haiku 5.5 (1,500 in + 400 out) $0.00035 per answer = $0.06 a night for 170 answers, $0.03 in batch. One paid report of 12 questions × 2 repeats: 2 models (sol + Opus 5.5) $1.08 memory / $3.48 search / $2.22 search in batch; 4 models (set D) $1.36 / $4.99 / $3.55. Overlap nights 7–10 Dec running gpt-5 and gpt-6.1-sol side by side add about $0.53 (memory) to $1.89 (search) a night. GBP at about 1.30 $/£ (30 Nov 2026 mid-market, not re-verified).

Reading: **web search is the single biggest cost lever (×3)**, then batch (×0.5–0.7), then the model mix; the TZ map budget ($30 Start / $130 Growth a month) is met only from memory, or with search in batch twice a week. Whether search is on today is **not verified** (H74).

## 3. Ideas RELIABILITY-1 … RELIABILITY-15

Each idea: what the backend builds, a draft contract shape, what it unlocks, value, effort (backend days; how estimated), dependencies, risks, evidence, when.

### RELIABILITY-1 · Провайдерские фиксы: профиль запроса на каждую модель (H65, часть 1)

**What the backend builds.** A per-model request profile instead of one shared request: `air_llm_profiles {air_llm_id, max_output_tokens, effort, web_search, max_searches, user_location_json, timeout_s, valid_from}`, read by the provider clients. Anthropic: send `max_tokens` (start 16,000; thinking is adaptive and counts inside it), set `output_config.effort` explicitly (default `medium` on Opus 5.5), never send `temperature` / `top_p` / `top_k` (400). OpenAI gpt-5 family and gpt-6.1-sol: `max_output_tokens` ≥ 25,000 at first (OpenAI's own advice) or a lower `reasoning.effort`; treat `status: incomplete` with `incomplete_details.reason: max_output_tokens` as `incomplete`, not as an answer; store `usage.output_tokens_details.reasoning_tokens`. grok-4.7: read the empty rows' `response_json` first, then the same output ceiling and effort; default effort "high" is **not verified**. Step zero: open `error_text` of answer 146976 and `response_json` of the 20 Nov `""` row (team-backend §0.3). Every client stores the provider's `stop_reason` / `finish_reason` / `status` and the provider's `model` string on the row (used by RELIABILITY-3).

**Contract shape.** Internal config; what the frontends see arrives through RELIABILITY-2. Profile row example:
```json
{"air_llm_id": 2, "max_output_tokens": 16000, "effort": "medium", "web_search": false,
 "max_searches": 2, "user_location": {"city": "London", "country": "GB", "timezone": "Europe/London"},
 "timeout_s": 120, "valid_from": "2026-12-03"}
```

**Unlocks.** Every other idea; H65 (jury score 10); B-20; the 5 Dec street test ("we ask ChatGPT and Claude" becomes true again, Хакатон §3 item 4); 43: every fraction.

**Value.** Honesty and money: no paid report while 3 of 5 models are silent (jury-business §8 "Backend enabling: H65, H66, H67, H70 only").

**Effort.** 1.5 days: one table, three client changes, reading 20 failed rows. The December plan gives H65 2 days including the failure flag (RELIABILITY-2 takes the other 0.5).

**Deps.** None. Pairs with RELIABILITY-4: a larger `max_tokens` is a ceiling, but thinking tokens are billed.

**Risks.** Longer answers cost more (watch the ledger); if the gpt-5 hypothesis is wrong, the fix is elsewhere (read the rows first); Opus 5.5 at effort `medium` may answer differently from the old attempts (there are none: Claude never answered on production); never retry a 400 blindly.

**Evidence.** c171:138–153; `london-data/2026-11-28/README.md` error text; `claude-api` skill 2 Dec 2026; OpenAI reasoning guide read 2 Dec 2026; `team-backend-december.md` §0.2–0.3 (30 Nov 2026).

**When.** Dec week 1 (1–4 Dec).

### RELIABILITY-2 · Статус и код ошибки у каждого ответа; «не разобран» ≠ «никого не назвал» (H65, часть 2; B-3, B-15, B-20; q:127, q:138; P-1)

**What the backend builds.** Columns `status` and `error_code` on `air_responses` (and `status` + `error_code` on `air_fact_checkings` and `air_summaries`), filled by the clients and the extractor; `extracted` and `finish_reason` exposed; `error_text` stays internal (provider text may contain prompt fragments). Enumerations written into the contract: `status ∈ pending | ok | incomplete | failed | refused | skipped`; `error_code ∈ provider_bad_request | provider_auth | provider_rate_limited | provider_overloaded | provider_server_error | timeout | max_output_reached | refused | empty_text | model_not_found | cap_reached | batch_expired | extraction_failed`. `GET /analytics_data/:id` for an unanalysed answer returns `extracted: false, mentions: null` (never `[]`); `GET /analytics_data` points carry `status` and `extracted`. A documented error body for every non-2xx: `{"error": {"code": "not_found" | "not_owner" | "validation" | "cap_reached", "message": "..."}}`, with 404 or 422 for a foreign id and never 401/403 (both frontends sign the user out).

**Contract shape.**
```json
{"id": 90, "air_question_id": 5, "air_llm_id": 2, "category": "question", "created_at": "...",
 "status": "incomplete", "error_code": "max_output_reached", "finish_reason": "max_tokens",
 "extracted": false, "response_text": null, "request_text": "..."}
```
Fact check: `{"id": 11, "status": "failed", "error_code": "provider_bad_request", "response": null}`; summary: `{"id": 3, "status": "pending"}` appears in the list while pending (today it is simply absent, q:95).

**Unlocks.** Map: "Claude: 6 of 24 answers failed and are excluded" instead of lower fractions (L-2a Known gaps); Service panel; AI check: "1 answer did not come" on the facts page (strategy §"Что не обещаем"); the report's denominators; 43: 22 (part), 10–15 (honest counts).

**Value.** Honesty first; a prerequisite for taking money for fractions.

**Effort.** 1 day: one migration, three serializers, two enumerations in the contract, the analytics rule. Estimated from the number of touched serializers.

**Deps.** RELIABILITY-1 fills the fields.

**Risks.** Old rows need a backfill rule (`response_text` null or empty → `failed` with `error_code: unknown_legacy`); the frontends must stop inferring failure from empty text once `status` exists; keep provider text out of the JSON.

**Evidence.** c171:145–148 vs c171:610–620; q:127 and q:138 open; L-2 README "Known gaps (L-2a)"; `team-backend-december.md` §3 P-1.

**When.** Dec week 1.

### RELIABILITY-3 · Какая модель ответила на самом деле, и черта «модель сменилась» (H66, №9, B-5, P-2)

**What the backend builds.** `air_responses.requested_model`, `served_model` (the `model` string the provider returns: OpenAI returns the snapshot id, Anthropic the model id), `web_search` boolean and `search_count` (from usage: Anthropic `server_tool_use.web_search_requests`, OpenAI `web_search_call` items). `air_llms` gains `code` (stable slug for URLs, B-13), `label`, `retires_on`, `replaced_by_id`, `paused`; `active` stays. New `air_llm_events {air_llm_id, kind: added | paused | resumed | replaced | retired | profile_changed, at, note}`; `GET /llms` lists every model that has answers (inactive too) with `events[]`. Migration routine, by Thu 10 Dec: add `gpt-6.1-sol` as a new row (never rename under the old id), run both for the overlap nights 7–10 Dec if the ledger allows (+$0.53 to +$1.89 a night), pause `gpt-5` on 10 Dec, write the `replaced` event. Repeat for `gpt-4o` → `gpt-6-luna` before 14 Jan 2027.

**Contract shape.**
```json
{"id": 5, "code": "gpt-5", "label": "ChatGPT (gpt-5)", "provider": "openai", "model": "gpt-5",
 "active": false, "paused": true, "retires_on": "2026-12-11", "replaced_by_id": 6,
 "events": [{"kind": "added", "at": "2026-11-10"}, {"kind": "replaced", "at": "2026-12-10", "note": "OpenAI retires gpt-5 on 11 Dec 2026"}]}
```
On responses: `"requested_model": "gpt-5", "served_model": "gpt-5-2025-08-07", "web_search": true, "search_count": 2`.

**Unlocks.** 43: 22 (model change as a line on the chart); honest before/after for H2 / H39 / H41 (jury C: void across a model change otherwise); map labels O-3; the press story "the night gpt-5 was switched off" (H66, theme 3); RELIABILITY-13 ops.

**Value.** Honesty and 30-day products that survive December; press.

**Effort.** 1 day (the plan's H66 estimate): one migration, one events table, the swap routine.

**Deps.** RELIABILITY-1 (provider `model` string captured).

**Risks.** The `gpt-4o` alias's own date is **not verified** (only snapshots are named); a replacement model is OpenAI's suggestion, not an equivalent; running two models in overlap costs money and both appear on charts (label the overlap).

**Evidence.** Model dates established 30 Nov 2026; OpenAI pricing read 2 Dec 2026 (gpt-6.1-sol $2 / $10, gpt-6-luna $0.10 / $0.50); Anthropic deprecations read 2 Dec 2026 (Opus 5.5 not sooner than 22 Sep 2027, 60 days' notice, 404 after retirement); c171:63–68, 512–526, 640 (model id 3 absent from `/llms`).

**When.** Dec week 2, done by Thu 10 Dec; the gpt-4o half in January week 1–2.

### RELIABILITY-4 · Журнал прогонов и стоимость каждого ответа (H67, часть 1; №3 частично)

**What the backend builds.** `air_runs {id, kind: nightly | test | stability | report | recheck | manual, run_date (Europe/London date), started_at, finished_at, status: running | done | stopped_cap | failed, planned_calls, done_calls, failed_calls, skipped_calls, cost_usd, cap_usd, model_set_json, canary_json}`; `air_responses.air_run_id`; `air_responses.usage_json` `{input_tokens, output_tokens, reasoning_tokens, cache_read_tokens, cache_write_tokens, searches}` copied from the provider's usage object; `air_responses.cost_usd` computed from `air_prices {air_llm_id, valid_from, input_per_mtok, output_per_mtok, cached_input_per_mtok, batch_input_per_mtok, batch_output_per_mtok, search_per_call_usd, source_url, seen_on}` (seeded with the section 1 prices, dated 2 Dec 2026). `run_id`, `run_kind`, `run_date` appear on responses and analytics points; the map counts only `run_kind = nightly`. `GET /runs?from=&to=&kind=` (role-gated, see RELIABILITY-13).

**Contract shape.**
```json
{"id": 412, "kind": "nightly", "run_date": "2026-12-03", "started_at": "2026-12-03T00:02:11Z",
 "finished_at": "2026-12-03T00:41:07Z", "status": "done", "planned_calls": 170, "done_calls": 164,
 "failed_calls": 6, "skipped_calls": 0, "cost_usd": 2.31, "cap_usd": 10.00}
```
On a response: `"air_run_id": 412, "run_kind": "nightly", "run_date": "2026-12-03", "usage": {"input_tokens": 412, "output_tokens": 1388, "reasoning_tokens": 470, "cache_read_tokens": 0, "searches": 0}, "cost_usd": 0.0294`.

**Unlocks.** Real cost instead of the $2.44 / $7.56 estimate; the £ margin per report (step 11 of the report plan); RELIABILITY-5 caps; RELIABILITY-13 ops; №3 `run_date` / `run_kind` for the map (test runs excluded, L-2a Known gaps); 43: 37–39; H72 later.

**Value.** No surprise bill; the owner can switch on the 42 paused questions knowing the price (team-backend §7).

**Effort.** 1 day (the plan's H67 line is 1 day for ledger and cap together; I split 1 + 0.5): two tables, one price seed, one serializer.

**Deps.** RELIABILITY-1 (usage captured per client).

**Risks.** Provider usage fields differ (DeepSeek search is tokens only; gpt-4o preview search has free content tokens); prices change, so `air_prices` is dated; batch results need batch prices (RELIABILITY-7).

**Evidence.** Prices read 2 Dec 2026 (section 1); DeepSeek billing change of 18 Nov 2026; no runs table in c171:27–193; TZ №3.

**When.** Dec week 1.

### RELIABILITY-5 · Потолки и рубильник: прогон сам останавливается (H67, часть 2)

**What the backend builds.** `air_budgets {scope: global | company | run_kind | model, period: night | day | month | per_report, cap_usd or cap_calls, soft_pct: 80, action: stop | pause_model | skip}`. The runner checks the ledger before every call; at the cap the remaining calls are written as `status: skipped, error_code: cap_reached` and the run ends `stopped_cap`. On-demand POSTs (`continue_chat`, `why_because`, `existing_offering`, `weighted_offering`, `POST /summaries`, `POST /facts`) get a per-company daily call cap; over it → `429 {"error": {"code": "cap_reached", "retry_after": 3600}}` (429 is safe: the frontends sign out only on 401/403). `air_llms.paused` is a kill switch without a deploy. Starting values (proposals, the owner's call): global $60 a month until the ledger shows real cost (Хакатон §4 H67), night $10, per report $6 (1.5 × the $4.04 estimate), per company 20 on-demand calls a day.

**Contract shape.** The 429 body above; `GET /ops/summary.caps: [{"scope": "global", "period": "month", "cap_usd": 60, "spent_usd": 23.4, "pct": 39}]`.

**Unlocks.** 43: 37, 38 ("more questions and landmarks without fear"); selling a fixed-price report without an open wallet; the "no live ask-AI button" rule becomes enforceable.

**Value.** Money protection; the TZ budget ($30 / $130 a month) becomes a setting, not a hope.

**Effort.** 0.5 day.

**Deps.** RELIABILITY-4.

**Risks.** A run stopped mid-way makes that night partial: mark it `stopped_cap`, and the map should flag or exclude it (`small_sample`); a client hitting the daily cap must see an honest "limit reached today", not an error; caps per company need the company id on every job (the two nullable chains, `context-contract.md` §9).

**Evidence.** Хакатон §4 (H67, $60 proposal); `team-backend-december.md` §7; section 2 numbers.

**When.** Dec week 1 (slips to week 2 if week 1 is full).

### RELIABILITY-6 · Поиск включён или нет: час на 20 строк, решение по моделям, флаг на каждом ответе (H74, №9)

**What the backend builds.** A repeatable rake task `air:audit_responses LIMIT=20` that prints per stored row: model, whether `request_json` carried a search tool, whether `response_json` holds citations (OpenAI `annotations[].url_citation`, Anthropic `web_search_result_location`, xAI `citations`), finish reason, usage. Then a per-model decision in `air_llm_profiles.web_search` (RELIABILITY-1) with `max_searches: 2` and London as `user_location`; from then on every response row carries `web_search` and `search_count` (RELIABILITY-3). The decision table: search **on** = ×3 cost ($7.56 vs $2.44 a night for set A) and citations become legally necessary wherever outputs are shown (№14 must follow before any public text); search **off** = answers labelled "from memory" and no "links to its sources" on the site (Хакатон §3 "Тонкости").

**Contract shape.** No new route; on responses: `"web_search": false, "search_count": 0`. Audit output (internal): `response_id, model, search_tool_in_request, citations_in_response, finish_reason, input_tokens, output_tokens`.

**Unlocks.** The report's "Here is the page with the old phone number" (43: 17) only if citations exist; H8, H22, H74; the honest wording on the landing; the cost decision for the whole December plan.

**Value.** Money (×3) and legal (attribution) at once.

**Effort.** 0.1 day for the audit (the plan's figure) + 0.4 day for the profile flag and recording.

**Deps.** None for the audit; RELIABILITY-1 for the flag.

**Risks.** `user_location` changes answers (the backend already passes point coordinates for "near me" questions, observed 28 Nov 2026); OpenAI's $25 preview tool applies to non-reasoning models (page does not map models to tool variants: confirm per model); Anthropic throttles web search in batches (RELIABILITY-7).

**Evidence.** Anthropic web search page read 2 Dec 2026 ($10 per 1k; `max_uses`; `user_location`; "citations must be included" when outputs are shown; failed searches not billed; allowed in batches); OpenAI pricing read 2 Dec 2026; xAI $5 per 1k read 2 Dec 2026; DeepSeek tokens since 18 Nov 2026; c171:1141 "As of my last update"; `context-data.md` §2.2 (search on/off not verified).

**When.** Dec week 1 (audit), week 2 (flag).

### RELIABILITY-7 · Ночной прогон через batch-API и вне пиковых часов (−30…−50 % счёта)

**What the backend builds.** A `BatchRunner` for `run_kind = nightly`: build one request per (question, model) with `custom_id = "r<run_id>-q<question_id>-m<llm_id>-a<attempt>"` (Anthropic allows `^[a-zA-Z0-9_-]{1,64}$`), submit to Anthropic `POST /v1/messages/batches` (≤ 100,000 requests or 256 MB; results when all done or after 24 h; poll `processing_status` until `ended`; stream `results_url`; `succeeded | errored | canceled | expired`, the last three not billed) and to OpenAI Batch (`/v1/responses` lines in a JSONL file, one model per file, ≤ 50,000 requests / 200 MB, `24h` window, output and error files, `batch_expired`). xAI batch (20 % off) once its mechanics are read (**not verified**). DeepSeek has no batch on its pricing page: keep its calls off-peak, i.e. not in 01:00–04:00 or 06:00–10:00 UTC Mon–Fri (the observed 00:02 UTC start is off-peak; a run crossing 01:00 UTC pays peak; weekends are all off-peak). `air_runs.status` gains `submitted | collecting`; `run_date` is the London date of submission; `expired` items become `status: failed, error_code: batch_expired` and are retried synchronously the next night (RELIABILITY-9). Use the 1-hour cache TTL inside batches where a prefix is shared (the batch page's own advice).

**Contract shape.** Internal; the map reads `run_date`, `run_kind`, `latest_run.finished_at` (RELIABILITY-4/13) and must not assume answers exist at 07:00.

**Unlocks.** Set B with search: $7.58 → $5.38 a night ($227 → $161 a month); twice a week $47 a month (within the TZ Growth budget); all 76 questions with search $508 → $361 a month; 50 landmarks $669 → $475. Memory only: $2.21 → $1.22 a night. Paid report in batch: $3.48 → $2.22 (2 models with search).

**Value.** Money; the only way the public map scales to 50 landmarks with search inside $130 a month (twice a week).

**Effort.** 2 days: two provider batch clients, a poller, a result collector keyed by `custom_id`, tests. Estimated from the number of new moving parts, not from the plan.

**Deps.** RELIABILITY-2 (status), RELIABILITY-4 (batch prices in `air_prices`), RELIABILITY-9 (attempts and idempotent collection).

**Risks.** Up to 24 h latency: "nightly" becomes "same day", and some items expire (not billed, but missing until retried); cache hits inside a batch are best-effort; Anthropic throttles web search in batches per organisation; OpenAI web search inside Batch is **not verified**; a stuck batch needs the watchdog (RELIABILITY-14); the 29-day results retention means results must be collected promptly.

**Evidence.** Anthropic batch page and pricing page read 2 Dec 2026; OpenAI batch guide read 2 Dec 2026; xAI pricing read 2 Dec 2026; DeepSeek pricing read 2 Dec 2026; section 2 arithmetic.

**When.** January (after the ledger shows real cost); Dec week 3 only if weeks 1–2 land early.

### RELIABILITY-8 · Кэш промптов там, где он реально есть (и честно — где его нет)

**What the backend builds.** First the honest part: the nightly question prompts are about 300–400 tokens, below the 512-token minimum cacheable prefix on Opus 5.5 / Sonnet 5.5 / Haiku 5.5, and search results differ per request, so **prompt caching saves nothing on the nightly run as it is**; do not claim it. Where it pays: (a) extraction (RELIABILITY-11): a fixed instruction + few-shot + schema of ≥ 1,024 tokens shared by 170 calls within minutes → one cache write, 169 reads at $0.20 / MTok (Opus 5.5) or $0.01 / MTok (Haiku 5.5); (b) `continue_chat`: the whole chain is resent to the same model (answer 92) → `cache_control` on the last block of the root answer, reads at 0.05× on Opus 5.5; (c) `why_because`, summaries, offer buttons: the collected answers (thousands of tokens) as one cached document block when the owner clicks twice within 5 minutes, `ttl: "1h"` in batches. OpenAI caches automatically for prefixes ≥ 1,024 tokens (cached input $0.10 / MTok on gpt-6.1-sol, $1.25 on gpt-4o); xAI cached input $0.50 / MTok. Rule for prompt assembly: stable parts first (system, fixed instructions), volatile last (the question, dates); never a timestamp in the system prompt. Verify with `usage.cache_read_input_tokens` stored in `usage_json` (RELIABILITY-4).

**Contract shape.** None; `usage.cache_read_tokens` and `cache_write_tokens` appear in RELIABILITY-4's `usage`.

**Unlocks.** Cheaper extraction and chat; a measured cache hit rate in the ops summary.

**Value.** Money, but small in absolute terms on the nightly run: the extraction saving is about $0.015 a night at Haiku prices; the big levers are RELIABILITY-6 and RELIABILITY-7.

**Effort.** 0.5 day (prompt ordering, two breakpoints, a usage check).

**Deps.** RELIABILITY-4 (to see the cache fields), RELIABILITY-11 (the shared prefix).

**Risks.** Silent invalidators (timestamps, per-request ids, varying tool lists) make every call a 1.25× write with no reads — a pure surcharge; caches are per workspace; thinking and effort settings are part of the cached prefix.

**Evidence.** `claude-api` skill `shared/prompt-caching.md` (512-token minimum on the newest models; 1.25× / 2× writes; 0.05× reads on Opus 5.5 and Sonnet 5.5); Anthropic pricing page read 2 Dec 2026; OpenAI pricing read 2 Dec 2026 (cached input column); backend answer 92 (11 Nov 2026).

**When.** Dec week 3 or January, together with RELIABILITY-11.

### RELIABILITY-9 · Повторы, попытки, идемпотентность: не перезаписывать и не платить дважды (q:93, q:103; team-backend §7)

**What the backend builds.** One retry layer (switch off SDK auto-retries or the app's, not both): 429 (honour `retry-after`), 500, 529 `overloaded_error`, network errors and timeouts → exponential backoff with jitter, at most 3 attempts, a per-provider concurrency limit (for example 4 in flight); 400 / 401 / 403 / 404 → no retry, `status: failed` with the code; a `refusal` stop reason → `status: refused`, no retry. Every attempt is a **new** `air_responses` row with `retry_of` and `attempt`; charts count only `is_final = true` (team-backend §7: "No retry that overwrites a row"). Unique index `(air_run_id, air_question_id, air_llm_id, attempt)`. For the on-demand POSTs and `POST /summaries` / `POST /facts`: accept `client_request_id` (a UUID the frontend makes per click), unique per company for 24 h; a repeat returns the existing row with 200 and no second LLM call. `POST /summaries` while one is pending for the same question returns the pending one (q:103).

**Contract shape.**
```
POST /api/air/v1/responses/:id/continue_chat {message, client_request_id}
→ 200 {id, response_text, status}        (same id on a duplicate client_request_id)
responses[]: + attempt: 1, retry_of: null, is_final: true
```

**Unlocks.** q:93 (a 504 no longer means "send again and pay again"), q:103; honest counts (a retry is not a second answer); RELIABILITY-7's `custom_id` scheme; the report job's "keep the failed row, add a retry row" rule (report plan step 5).

**Value.** Money and honesty; fewer hung chats.

**Effort.** 1 day.

**Deps.** RELIABILITY-2.

**Risks.** Anthropic SDKs already retry 429/5xx twice by default (`max_retries = 2`): stacked layers multiply calls; the frontends must send `client_request_id` (a small change in both); the idempotency key must be scoped to the company, never global.

**Evidence.** `claude-api` skill `shared/error-codes.md` (retryable codes, `retry-after`, SDK default retries); `team-backend-december.md` §7; q:93 open since 11 Nov 2026; backend answer 93 ("if the LLM call broke, send again").

**When.** Dec week 1–2.

### RELIABILITY-10 · Четыре синхронных LLM-POST становятся заданиями со статусом (q:93, q:95, q:103, q:105, q:116)

**What the backend builds.** `POST /responses/:id/continue_chat`, `/responses/why_because`, `/responses/existing_offering`, `/responses/weighted_offering` return `202 {id, status: "pending"}` and run in the queue like summaries ("automation once a minute plus a queue", answer 95); `GET /responses/:id` → `{id, status, response_text, error_code, created_at}`; `GET /summaries/:id` likewise; pending rows appear in lists with `status: pending`; a job-level timeout of 180 s ends in `status: failed, error_code: timeout`. Keep the synchronous behaviour behind `?wait=1` for one release while both frontends switch to polling.

**Contract shape.**
```
POST /api/air/v1/responses/why_because {air_question_id, client_request_id} → 202 {id: 1201, status: "pending"}
GET  /api/air/v1/responses/1201 → {id: 1201, status: "ok", response_text: "...", error_code: null}
GET  /api/air/v1/summaries/77   → {id: 77, status: "failed", error_code: "timeout", response: null}
```

**Unlocks.** Closes q:93 / q:95 / q:103 / q:105 / q:116 in one shape; the report "run-now" job (report plan step 5) reuses the same machinery; no more 30-minute client-side polling of the whole `/responses` list after a dropped follow-up (q:102).

**Value.** Reliability and the open-wallet rule; the report job.

**Effort.** 1.5 days (four endpoints → jobs, one show route per resource, serializer, polling semantics).

**Deps.** RELIABILITY-2, RELIABILITY-9.

**Risks.** Both frontends change (AI check polls today only for summaries); a stalled queue must be visible (RELIABILITY-14); `GET /responses/:id` must be company-scoped like everything else (J5).

**Evidence.** c171:300–319; backend answers 92, 93, 95 (11 Nov 2026); q:102 polling pattern.

**When.** Dec week 3 or January (does not block money).

### RELIABILITY-11 · Дешёвая и версионированная выемка названных мест (B-15, B-20)

**What the backend builds.** Run the "which places are named" extraction on Claude Haiku 5.5 ($0.10 / $0.50 per MTok; $0.05 / $0.25 in batch) with structured outputs (`output_config.format` with a JSON schema `[{title, position, context}]`), a fixed ≥ 1,024-token instruction prefix (cached, RELIABILITY-8) and `max_tokens` about 2,000; validate server-side that each `context` is a substring of the answer (no invented places). Store `air_mentions.extractor_model`, `extractor_version`, `extracted_at`; `air_responses.extraction_status ∈ ok | failed | skipped` and `extraction_error_code`. Agreement test before switching: 200 stored answers through the current extractor and the new one; switch only if "client's place named / not named" agrees ≥ 95 % and the full place list ≥ 90 %; keep the sample and the numbers in the repo. A re-extraction job for `extracted: false` rows (the Grok answer with `mentions: []` of 13 Nov 2026). Which model extracts today is **not verified**.

**Contract shape.** `GET /analytics_data/:id` adds `"extraction": {"model": "claude-haiku-5-5", "version": "2026-12-15", "at": "..."}`; `extractor_version` becomes a dated note on the chart like the model line.

**Unlocks.** "not analysed" vs "named nothing" with a reason; cheaper nights ($0.06 → $0.03 for 170 answers); a versioned extraction that can be re-run when the prompt changes; later `negative_mention` (№12) lands in the same schema (not now).

**Value.** Honesty and a little money; a prerequisite for any public "N places named" figure.

**Effort.** 1 day (prompt, schema, test harness, migration).

**Deps.** RELIABILITY-2, RELIABILITY-8.

**Risks.** A new extractor changes historical counts → version on every analytics row and a dated line; Haiku 5.5 has no server-side refusal fallback; structured outputs cannot be combined with citations (not needed here); never pass Google data into extraction.

**Evidence.** `claude-api` skill 2 Dec 2026 (Haiku 5.5 prices and structured outputs); Anthropic pricing page read 2 Dec 2026; c171:76–82, 148; `project_ai_check.md` (13 Nov 2026 case); `docs/schema.md`.

**When.** Dec week 3 or January.

### RELIABILITY-12 · Дедупликация названных мест и уникальные индексы (schema.md §4; L-2d §3.14)

**What the backend builds.** `air_recognizeds.normalized_title` (Unicode NFKC, lower case, punctuation and legal suffixes Ltd / Limited / LLC and a leading "the" stripped, whitespace collapsed), `canonical_id` (self-reference after a merge), `aliases[]`; unique index on `air_matches (air_place_id, air_recognized_id)`; unique index on `air_mentions (air_response_id, air_recognized_id, position)`; a job that **proposes** merge candidates (same `normalized_title`, or trigram similarity ≥ 0.9 within the same `air_category_id`) for a human to confirm in Active Admin; `air_recognized_merges {from_id, to_id, at, by}` log; counting uses `canonical_id`.

**Contract shape.** `mentions[].recognized: {"id": 31, "canonical_id": 12, "title": "Dishoom LTD (K5)", "aliases": ["Dishoom", "Dishoom Covent Garden"]}`; `analytics_data` counts distinct canonical ids per answer.

**Unlocks.** Correct `mentions_count` (today a duplicate match double-counts); the map's Places list without five spellings of one restaurant; the ground for №1 coordinates (one canonical record gets one position, not five); 43: 1–9 preparation.

**Value.** Honesty; fewer rows; needed before any public "named N places".

**Effort.** 1 day.

**Deps.** None; the owner confirms merges.

**Risks.** Over-merging chains (Pret A Manger has 265 London register rows; "Dishoom" has several branches) → propose only, merge within category, keep the log; a merge changes history → bump `data_rev` (B-17); no Google geocoding for dedupe (terms).

**Evidence.** `docs/schema.md` §Text 4; c171:70–82, 131–136; L-2d §3.14 name variants (`context-data.md` §5).

**When.** Dec week 3 or January.

### RELIABILITY-13 · `GET /ops/summary` и `GET /ops/runs`: картина ночи одним запросом (B-19, P-6, P-7)

**What the backend builds.** `GET /api/air/v1/ops/summary?from=&to=` (role-gated by a `role` claim in `air_jwt`, P-7; others get 404, never 401/403) returning runs, per-model counts by `status` and `error_code`, `served_models` seen, cost for the period and month-to-date against the cap, upcoming retirements with days left, the last run, the queue depth; `GET /ops/runs`, `GET /ops/runs/:id` (per-response statuses without texts). Cache 5 minutes.

**Contract shape.**
```json
{"period": {"from": "2026-12-01", "to": "2026-12-07"},
 "runs": {"planned": 7, "done": 6, "stopped_cap": 0, "failed": 1},
 "by_model": [{"air_llm_id": 2, "code": "claude-opus-5-5", "requested": 238, "ok": 231, "incomplete": 2,
               "failed_by_code": {"provider_overloaded": 5}, "empty_text": 0, "extracted": 229,
               "served_models": ["claude-opus-5-5"], "cost_usd": 7.02, "searches": 0}],
 "cost": {"period_usd": 15.9, "month_to_date_usd": 15.9, "cap_usd": 60, "pct": 27},
 "retirements": [{"code": "gpt-5", "retires_on": "2026-12-11", "days_left": 4, "replaced_by": "gpt-6.1-sol"}],
 "last_run": {"run_date": "2026-12-07", "finished_at": "2026-12-07T00:39:10Z", "status": "done"},
 "queue": {"pending_jobs": 0, "oldest_pending_s": 0}}
```

**Unlocks.** The map's Service panel city-wide without bulk reads (B-19); 43: 37; the owner's morning look; a press line with real numbers ("170 answers a night, 3 % failed").

**Value.** State and honesty.

**Effort.** 1 day for the endpoint (0.5 if RELIABILITY-4's tables are indexed), plus 0.5 for the role claim (the plan's "Could", week 3).

**Deps.** RELIABILITY-2, 3, 4, 5; P-7 role.

**Risks.** Without the role claim it shows cost to clients; keep answer texts out; the counts must use the same `is_final` and `run_kind` rules as the map.

**Evidence.** `team-backend-december.md` §3 P-6, P-7; L-2c §12 B-19; c171:11 (JWT has no role).

**When.** Dec week 3.

### RELIABILITY-14 · Сторож: одно утреннее сообщение, и только когда что-то не так

**What the backend builds.** A job at 07:30 Europe/London that writes `air_alerts {kind, at, payload, resolved_at}` and sends one internal message (team e-mail or a chat webhook of the backend's choice; no client data, so no PECR question) when: the nightly run is not `done`; a model's failure share > 25 % with n ≥ 8; month-to-date cost > 80 % of the cap; a model retires within 14 days; the queue has a job older than 30 minutes; the canary (RELIABILITY-15) failed. One digest, not one message per event. `GET /ops/alerts` lists them.

**Contract shape.** `GET /api/air/v1/ops/alerts → [{"kind": "model_failures", "at": "...", "payload": {"code": "grok-4.7", "failed": 5, "of": 34}, "resolved_at": null}]`.

**Unlocks.** Catching the next "Claude silent for four nights" (28 Nov → 2 Dec, noticed through the map build) on the first morning; the 11 Dec switch does not pass unnoticed.

**Value.** State; honesty (fewer nights of invisible zeros).

**Effort.** 0.5 day.

**Deps.** RELIABILITY-4 (it can run on the ledger alone).

**Risks.** Alert fatigue if thresholds are too tight; with batch (RELIABILITY-7) results arrive later, so the "not done by 07:30" rule must know the run kind.

**Evidence.** `context-data.md` §4.2 (Claude failing since 28 Nov, raised as B-20 on 30 Nov); `project_london_backlog.md`.

**When.** Dec week 2.

### RELIABILITY-15 · Канарейка перед прогоном: падать сразу, а не 170 раз (H66 поддержка)

**What the backend builds.** Before each run: for every active model, `GET /v1/models/{id}` where the provider has it (Anthropic returns 404 `not_found_error` for a retired or unavailable model and reports `max_tokens` and `capabilities`; OpenAI lists models too) and one minimal real call with the production profile (RELIABILITY-1), checking `status` and the stop reason. On failure the model is skipped for that run with `error_code: model_not_found | provider_auth | provider_bad_request`, the other models proceed, and an alert is raised (RELIABILITY-14). Results go to `air_runs.canary_json`. A 400 such as `max_tokens: Field required` is then caught at 00:01, not discovered four days later.

**Contract shape.** `air_runs.canary_json: {"claude-opus-5-5": {"ok": true, "ms": 2300}, "gpt-5": {"ok": false, "error_code": "model_not_found"}}`; visible in `GET /ops/runs/:id`.

**Unlocks.** No more nights of nulls; the retirement dates become actionable (Anthropic gives at least 60 days' notice; a retired model answers 404).

**Value.** Honesty and state; the cost is about five small calls a night (under $0.02).

**Effort.** 0.5 day.

**Deps.** RELIABILITY-1, RELIABILITY-2.

**Risks.** A canary passing does not guarantee the run (rate limits mid-run → RELIABILITY-9); Models API shapes differ per provider; on Opus 5.5 a tiny `max_tokens` can end in `stop_reason: max_tokens` because thinking counts inside it — give the canary the production `max_tokens`.

**Evidence.** Anthropic deprecations page read 2 Dec 2026; `claude-api` skill (Models API fields `max_tokens`, `capabilities`; 404 for unknown or unavailable models).

**When.** Dec week 2.

## 4. Calendar against the 10.5 days

| Week | RELIABILITY items | Days | The plan's own items in the same slot |
|---|---|---|---|
| 1 (1–4 Dec) | R-1 1.5 · R-2 1 · R-4 1 · R-6 audit 0.1 · (R-5 0.5) | 3.6–4.1 | H65 2 · H74 0.1 · J5 0.5 · H67 1 = 3.6 (R-1/2/4/5/6 are H65 + H67 + H74 made concrete) |
| 2 (7–11 Dec) | R-3 1 (by Thu 10) · R-9 1 · R-6 flag 0.4 · R-15 0.5 · R-14 0.5 | 3.4 | H66 1 · H70 0.5 · J4 1 · H75 0.5 = 3 (R-9/14/15 are the extra 2.4 days; the owner chooses against J4/H70/H75 or H68) |
| 3 (14–18 Dec) | R-13 1 (+0.5 role) · R-8 0.5 | 2 | H68 3 if ten payments, otherwise H71 0.5 · H77 1 · H73 1 |
| January | R-7 2 · R-10 1.5 · R-11 1 · R-12 1 | 5.5 | gpt-4o → gpt-6-luna before 14 Jan (R-3 second half); H72 |

The honest reading: RELIABILITY-1 to 6 are the December plan's week 1 and part of week 2 written as contract shapes; RELIABILITY-9, 14, 15 are about 2.4 days the plan does not have and compete with J4 / H70 / H75 or with H68; everything from RELIABILITY-7 on is January unless money arrives early.

## 5. Not verified (say so wherever these are used)

- Whether web search is on for the nightly runs, and whether `response_json` holds citations (H74 still to be done).
- The cause of the gpt-5 and grok-4.7 empty rows (reasoning-token hypothesis); grok-4.7's default effort.
- Whether OpenAI's built-in web search runs inside its Batch API (the batch guide does not say); xAI's batch mechanics (only "20 % off" read); DeepSeek has no batch on its pricing page.
- The `gpt-4o` alias's own shutdown date (only snapshots are named).
- Which model performs extraction today, and the real token sizes of the backend's prompts (the 300 / 700 / thinking-token assumptions are the 30 Nov estimates; the 512-token caching minimum argument rests on them).
- Whether the backend calls providers through SDKs (with their own retries) or raw HTTP.
- Provider rate-limit tiers of the backend's accounts.
- GBP/USD rate (about 1.30 on 30 Nov 2026).
- Every cost figure in section 2 until the ledger (RELIABILITY-4) has 100 real answers.

## 6. Sources

Read 2 Dec 2026 unless stated. Queries were generic (no company, owner, product or client names).

- Anthropic pricing: https://platform.claude.com/docs/en/about-claude/pricing (models, cache multipliers, batch table, web search $10 per 1k, failed searches not billed)
- Anthropic Message Batches: https://platform.claude.com/docs/en/build-with-claude/batch-processing (100,000 requests / 256 MB, 24 h, 29-day results, result types, server tools supported, `max_tokens ≥ 1`, 1-hour cache advice)
- Anthropic web search tool: https://platform.claude.com/docs/en/agents-and-tools/tool-use/web-search-tool (`max_uses`, `user_location`, citations note, error codes, batches allowed and throttled)
- Anthropic model deprecations: https://platform.claude.com/docs/en/about-claude/model-deprecations (Opus 5.5 not sooner than 22 Sep 2027; 60 days' notice; 404 after retirement)
- `claude-api` skill, loaded 2 Dec 2026 (model table cached 2026-11-03; `shared/prompt-caching.md`, `shared/error-codes.md`, `shared/cost-optimization.md` §2.5)
- OpenAI Batch API guide: https://developers.openai.com/api/docs/guides/batch (50 %, `24h`, endpoints, limits, error file, `batch_expired`)
- OpenAI pricing: https://developers.openai.com/api/docs/pricing (gpt-4o, gpt-5, gpt-6.1-sol, gpt-6-luna, gpt-5.6-luna; batch; web search tool prices; "Priority renamed Fast mode 30 Jul 2026")
- OpenAI reasoning guide: https://developers.openai.com/api/docs/guides/reasoning (25,000-token reserve; `incomplete`; `reasoning_tokens` in usage; `reasoning.effort`)
- OpenAI deprecations (gpt-5 11 Dec 2026; gpt-4o snapshots 14 Jan 2027): verified 30 Nov 2026 per `team-backend-december.md` §0.1 and §8; not re-derived today.
- xAI pricing: https://docs.grok.com/docs/pricing (grok-4.7 $2 / $6, cached $0.50, web search $5 per 1k, batch 20 % off; no date on page)
- DeepSeek pricing: https://api-docs.deepseek.com/quick_start/pricing (deepseek-flash peak / off-peak, hours in UTC, search billed as tokens since 18 Nov 2026)
- Local: `ai-connect/zeroeight-api-air-v1-contract-1.7.1-202611301500.txt` (30 Nov 2026); `docs/backend-questions-1.5.0.md` (to 1 Dec 2026); `docs/hackathon-2026-12-01/Хакатон-2026-12-01.md` §4, §6, theme 9; `docs/hackathon-2026-12-01/team-backend-december.md`, `jury-feasibility.md`, `jury-business.md`; `docs/hackathon-backend-2026-12-02/context-asked.md`, `context-contract.md`, `context-data.md`, `input-43-ideas-after-backend.md`; `london/docs/L-2-spec.md` §10, `L-2e-spec.md` §10, §12; `london/README.md` Known gaps; `docs/schema.md`; `docs/design-facts-55-49/strategy.md`.
- Cost script: `cost.py` in the session scratchpad (`/private/tmp/claude-501/-Users-hereiam-dev-AICONNECT/3576c69f-9cc6-4bba-89a1-3625b07266ab/scratchpad/cost.py`); it reproduces `team-backend-december.md` §4 for set A.
