# Context C — what data and runs exist today (2 Dec 2026)

Prepared for the backend hackathon of 2 Dec 2026. Read-only inventory: what the nightly runs produce, what is stored per answer and what is not, which models are alive and when they die, what the London open-data side already holds, and what a paid "report by Google Maps link" needs from the backend step by step. Nothing here is a proposal; the idea files build on it.

Line references `c171:NNN` are lines of `ai-connect/zeroeight-api-air-v1-contract-1.7.1-202611301500.txt` (the source of truth). Every number carries its source and date, or is marked **not verified**. Contract samples and the local mock (`mock/server.js`) are not the live server: where a fact comes only from them, it is said so.

## 0. Коротко (по-русски)

1. **Ночной прогон** = активные вопросы × активные модели → строки `air_responses` с `category: "question"`; затем извлечение названных мест (`air_recognizeds` / `air_mentions` / `air_matches`) и точки графика `analytics_data`. Расписания, стоимости и признака «прогон» в контракте нет (нет таблицы `air_runs`).
2. **В строке ответа хранится**: текст запроса и ответа, `request_json` / `response_json`, `error_text`, `extracted`, модель, вопрос, промпт (c171:138–153). **Фронту отдаётся** только id, тексты, дата, вопрос, оффер, модель, категория (c171:609–665). `response_json`, `error_text`, `extracted`, `air_prompt_id` в API нет.
3. **Не хранится вовсе** (по контракту): статус ответа (ok / failed), запрошенная и ответившая модель, флаг веб-поиска, источники как поля, дата и вид прогона, стоимость, язык, координаты и адреса названных мест, статус цитаты и негатив.
4. **Модели на проде** (стейджинг 24.11.2026): gpt-4o, claude-opus-5-5, deepseek-flash, grok-4.7, gpt-5. Claude не отвечает с 28.11 (`max_tokens: Field required`). gpt-5 отключают **11.12.2026**, снимки gpt-4o — **14.01.2027**. Gemini не подключён.
5. **Данные на проде** (28.11.2026): 17 точек, 11 районов-боро, 76 гео-вопросов (34 включены), 6 тегов-тем; ответы идут с 28.11, около 8 за ночь на точку (2 вопроса × 4 модели).
6. **Открытые данные карты** (всё OGL v3, своё, без Google/OSM/TfL): OS OpenMap Local / Open Roads / Open Greenspace 2026-10, границы боро ONS (май 2026), NaPTAN, ORR (таблицы 1410, 1595), ONS население mid-2025, DCMS музеи до сентября 2026, Natural England (Thames Path), Historic England, 234 торговых центра GLA (дек. 2025), перепись 2021 TS024 (языки), **копия реестра FSA от 01.12.2026** (33 файла, 81 799 строк).
7. **Отчёт по ссылке за £29**: сегодня возможен только руками (место + 12 вопросов через админку, 2 ночи, PDF по шаблону). Бэкенду не хватает: нейтрального вида вопроса (J4), статуса ответа и `served_model`, источников, запуска «сейчас» вместо ночи, заказа/оплаты/личной ссылки, учёта стоимости, удаления данных через 90 дней.

---

## 1. Sources read (all local, read 2 Dec 2026)

| File | What it gave |
|---|---|
| `ai-connect/zeroeight-api-air-v1-contract-1.7.1-202611301500.txt` (1,142 lines) | Schema, routes, params, samples |
| `docs/schema.md` (contract 1.2.0 check, 21 Oct 2026) | Table relations, join path place → match → recognized → mention |
| `docs/backend-questions-1.5.0.md` (to 1 Dec 2026) | Backend answers of 11 Nov, 30 Nov; open questions 93, 101–122 (parts), 128, 129, 131, 134, 136–138 |
| `docs/hackathon-2026-12-01/Хакатон-2026-12-01.md` §3, §4, §5, §6, appendix | Report by link plan, December plan, jury findings, pending decisions, H1–H78 |
| `docs/hackathon-2026-12-01/team-backend-december.md` | Capacity, prices (seen 30 Nov 2026), contract 1.8.0 proposal, Google/Stripe/legal shape |
| `docs/hackathon-2026-12-01/jury-feasibility.md`, `jury-business.md` | Facts that overturn "exists" claims; law and terms; statistics |
| `docs/hackathon-backend-2026-12-02/input-43-ideas-after-backend.md` | The 43 frontend ideas grouped by backend prerequisite |
| `london/docs/L-2-spec.md` §10, `L-1-spec.md` §10, `L-2c-spec.md` §12, `L-2e-spec.md` §1, §10, §12 | B-1…B-20, what the map cannot do on 1.7.1 |
| `ai-connect/London-Through-AI-Eyes-TZ.md` §15 | Requests №1–№18 to the backend |
| `london/README.md` (Scripts, L-2c, L-2d, L-2e, Known gaps) | What the map holds and which open data is pinned |
| `london/public/geo/manifest.json`, `ATTRIBUTION.md` (built 2 Dec 2026) | The exact open-data sources and versions |
| `london-data/2026-11-28/README.md`, `air_points_v2.csv`, `air_questions_v5_final.csv` | What was loaded to production on 28 Nov 2026 |
| `london-data/fsa/2026-12-01/manifest.json` | The FSA register copy |
| `docs/design-facts-55-49/strategy.md`, `docs/competitors.md` | Facts feature limits; competitor features |
| `mock/server.js` (header and `handleApi`, not edited) | Shapes only; every "mock" fact below is labelled |
| Project memory (`project_ai_check.md`, `project_london_ai_eyes.md`, `project_london_backlog.md`) | Dated observations of staging/production (24 Nov, 28 Nov 2026) |
| `claude-api` skill (loaded 2 Dec 2026) | Anthropic model and API facts quoted in §4 |

---

## 2. What the runs produce

### 2.1 Inputs the backend owns

**AI check side (per client company).** `air_places` (title, notes, `company_id`, `air_category_id`; c171:90–96; `website_url` is a param and a sample field, c171:293 and c171:601, but **no column in the schema dump**), `air_offerings` (title, place; c171:84–88), `air_questions` (text, active, offering, user, point; c171:122–129). The API can create places, offerings and questions (c171:233–249); `POST /questions` takes `text`, `air_offering_id` (required), `active` (c171:295–298) and **no `air_point_id`**, so a geo question cannot be created over the API (TZ №11; jury-feasibility A.5).

**Map side (owner's account).** `air_point_categories` (c171:98–101), `air_districts` (c171:34–37), `air_points` (title, category, district, optional place, `lat`/`lng` as decimal strings; c171:103–111), geo questions = `air_questions.air_point_id` set, the row carries a `point` object (c171:704–737: "если присутствует point — тип запроса был гео"). Points, districts, point categories, tags and llms are **read-only** in the API (c171:200–202, 218, 229–231, 262).

**Loaded to production on 28 Nov 2026** through Active Admin (`london-data/2026-11-28/README.md`): 2 point categories (`famous`, `public transport`), 11 districts = boroughs (ids 1–11), 17 points (ids 1–17; coordinates in `air_points_v2.csv`), 6 tags = question topics (Coffee, Restaurant, Pizza, Burger, Vegan, Desserts), 76 geo questions (ids 110–185; author `ai-connect@zeroeight.app`, offering empty, one point and one tag each; 53 "near me", 23 with the place name); **34 active** (Coffee and Restaurant at all 17 points), 42 off. Final texts: `air_questions_v5_final.csv`. The same README records that the first answers (question 170, Brixton Village) show gpt-4o, DeepSeek and Grok know the point: **the backend passes the point's coordinates with "near me" questions** (observed 28 Nov 2026).

**Prompts.** `air_prompts` (text, context, `air_category_id`, `air_llm_id`, `prompt_type`; c171:113–120): system prompts per category and per model, with a type. No route reads them (B-4). The backend always appends "strict important requirement: give answer on english language {text}" to every LLM request (owner, 1 Dec 2026; established fact, not re-asked).

### 2.2 The nightly run

- **Unit of work:** one answer row per active question × active model, `air_responses.category = "question"` (c171:666–671 lists `question`, `continue_chat`, `why_because`, `existing_offering`, `weighted_offering`; the facts flow uses `fact_knowledge`, c171:369, and summaries `summary`, c171:891). A question with `active: false` is "out of the nightly automatic updates" (owner decision of 5 Nov 2026, quoted in `mock/server.js` header; a paused question keeps its old answers).
- **Cadence:** "nightly" by the TZ and the project's practice; the contract says nothing about a schedule, and there is **no `air_runs` table**, no `run_date`, no `run_kind` (TZ №3; L-2 README "Known gaps (L-2a)": test and stability runs are counted like any other answer). For the on-demand summaries the backend said "автоматика раз в минуту запускается + может быть очередь" (answer 95, 11 Nov 2026).
- **Scale on production today** (`london/docs/L-2e-spec.md` §1, measured 2 Dec 2026): answers only since 28 Nov, **about 8 a night per landmark = 2 active questions × 4 models** (Claude fails, §4). Estimate in `team-backend-december.md` §4 (30 Nov 2026): 34 active questions × 5 models = **170 answers a night**; with all 76 questions on, × 2.24.
- **Web search on or off: not verified.** TZ decision 19 says on for all models; the 14 Nov hackathon said AI check answers from memory; the contract shows no flag; one contract sample begins "As of my last update" (c171:1141) and the `web_offerings` samples say the model had no internet access (c171:926, 10 Nov 2026) while the owner said on 14 Nov 2026 that the backend really reads sites. The one-hour check of 20 stored rows (H74) is still to be done.
- **Failures:** a failed answer is a row with `response_text` `null` or `""` (production rows seen on staging Network snapshots 24 Nov 2026: answer 146976, gpt-5, 19 Nov 20:04 UTC, `null`; a row of 20 Nov 00:02:42, `""`; `project_london_backlog.md`). `error_text` exists in the schema (c171:147) but is not in the API (B-3). The map treats an empty `category: "question"` row as failed and leaves it out of the fractions (L-2 README).

### 2.3 Extraction (analytics)

- **Named places:** `air_recognizeds` = `title`, `notes`, `air_category_id` only (c171:131–136). **No coordinates, address, postcode, place ID, chain status** (TZ №1; jury-feasibility A.2).
- **Mentions:** `air_mentions` = `air_recognized_id`, `position` (integer, may be `null`, B-14), `context` (the quote), `air_response_id` (c171:76–82). No character offset, no list length, no sentiment or `negative_mention` (TZ №12; L-2e §1).
- **Client match:** `air_matches` links a client's place to recognised records (c171:70–74), many-to-many; no index shown, so a duplicate match could double-count (`docs/schema.md` §4).
- **Flag:** `air_responses.extracted` (c171:148) says whether an answer was analysed; **not in the API**. `/analytics_data/:id` for an unanalysed answer returns either 404 or `mentions: []`, which the front cannot tell from "named nothing" (B-15; L-2 README). A Grok answer naming the business with `mentions: []` was reported on 13 Nov 2026 (`project_ai_check.md`).
- **Findings:** `air_findings` = free text per answer (c171:57–61), returned in `/analytics_data/:id` as `findings[]` (c171:1048–1055). The contract does not say who writes them; the L-2e spec treats them as admin-only; the mock generates them.
- **Suggestions from answers:** `air_suggested_offerings` (title, argumentation, place, prompt, response, base response; c171:155–165), read by `GET /suggested_offerings?air_place_id=` (required since 11 Nov 2026, answer 85).
- **Chart points:** `GET /analytics_data?air_place_id&air_question_id&air_llm_id` (all three required, c171:275–278) → `[{id, created_at, mentions_count, min_position}]` per answer (c171:1020–1039); `id` is a response id; `min_position` `null` = not named. Counts go Mention → Recognized → Match → Place (`docs/schema.md`). `GET /analytics_data/:id` → `findings[]`, `mentions[]` with `recognized{id, air_category_id, title}`, the full `question` object (with `point` when geo), `response_text` (c171:1045–1142). Chat, why, summary and web-scan answers never become chart points (answer 86, 11 Nov 2026).

### 2.4 On-demand flows (not nightly)

| Flow | Route | Stored as | Facts |
|---|---|---|---|
| Follow-up chat | `POST /responses/:id/continue_chat {message}` (c171:300–302) | `air_responses` `category: "continue_chat"`, `base_air_response_id` = the answer continued | Same assistant as the root answer; the whole chain goes to the model; reply is saved even if the connection drops (answer 92/93, 11 Nov 2026); timeouts and limits unknown (q.93 open) |
| "Why not me" | `POST /responses/why_because {air_question_id}` (c171:304–306) | `why_because` row | Prompt set by the product owner, "примерно «почему меня нет в выдаче»" (answer 94) |
| Summary | `POST /summaries {air_question_id}` → `{id}`, then poll `GET /summaries?air_question_id=` (c171:317–319) | `air_summaries` + a `summary` response (c171:874–896) | Async; absent until ready; a failed one never appears; `from`/`to` always `null` (answer 95; q.104 open) |
| Offer insights | `POST /responses/existing_offering {air_offering_id}`, `POST /responses/weighted_offering {air_offering_id, air_llm_id}` (c171:308–315) | `existing_offering` / `weighted_offering` rows, listed by `GET /responses?air_offering_id=` | Questions 114–117 open |
| Website reading | `GET /web_offerings?air_place_id=` (c171:916–1008) | `air_web_offerings` (title, argumentation, url, three `already_included_*` flags; c171:181–193) | Started by hand on the backend, no webhook, poll every 3–5 min (answer 98); flag meanings open (q.106) |
| Facts | `POST /facts {fact:{title, description, air_place_id}}`; `GET /fact_checkings`; `PATCH /fact_checkings/:id {status, comment}` (c171:280–283, 321–323) | `air_facts` (c171:49–55), `air_fact_checkings` one per fact × active model (c171:39–47), response `category: "fact_knowledge"` | Status `requested` → `received` → `approved` / `rejected` (answers 127, 30 Nov 2026; sample c171:374, 396). **The prompt contains the fact itself** ("Что тебе известно о моем факте?", c171:371): the feature measures echo, not knowledge; re-asking is manual only (answer 128); a neutral question kind (J4) is the fix (`design-facts-55-49/strategy.md`) |

### 2.5 Access and scoping facts

- Browser rules: requests only to `/api/air/v1/*` and `/ai-connect/*`; only the `air_jwt` cookie is stored (c171:3–7). Every endpoint needs the Bearer JWT (c171:14–16); there are **no public (signed-out) routes** in 1.7.1 (TZ №6).
- Company scoping: `/places`, `/offerings`, `/questions`, `/facts` return the caller's company's rows (answers 85, 125; owner 28 Nov 2026: geo questions are visible only to the author account). Whether `/points` and `/questions` are company-scoped for the map's admin mode is B-7 (open). Whether another company's ids are refused everywhere (J5; an October leak is recorded in the hackathon doc, **not verified by us**) is to be tested automatically before any paid account (jury-feasibility G.2).
- `own` on a question = the caller is its author; editing another's question returns a non-2xx, non-403 error "you is not question owner" (answer 90).
- The API server sets a `visit_uuid` cookie and a second HttpOnly cookie on API responses (staging Network snapshot, 24 Nov 2026; `project_london_ai_eyes.md`): relevant to a cookie-free public namespace (H71, TZ decision 31).
- No role or admin flag in the token or the contract (B-18); the map's service panel is shown to every signed-in account.

---

## 3. What is stored per answer, and what is exposed

### 3.1 `air_responses` column by column (c171:138–153)

| Column | In `GET /responses` row (c171:609–665)? | In `/analytics_data/:id` (c171:1045–1142)? | Note |
|---|---|---|---|
| `id` | yes | yes | |
| `category` | yes | no | `question`, `continue_chat`, `why_because`, `existing_offering`, `weighted_offering` (c171:666–671); `summary`, `fact_knowledge` in nested rows |
| `air_prompt_id` | **no** | no | B-4: no way to show which prompt version produced an answer |
| `air_question_id` | yes | via `question` | |
| `air_llm_id` | yes | no | The id, not the model string; `/llms` maps it (c171:512–526) |
| `request_text` | yes | no | The question text as sent (samples show the raw question; the English line the backend adds is not in the samples, owner 1 Dec 2026) |
| `response_text` | yes | yes | Markdown; `null` or `""` on failure |
| `request_json` | **no** | no | The provider request; may show web-search settings (H74) |
| `response_json` | **no** | no | The raw provider response; **may hold citations/URLs — nobody has checked** (H74; TZ №14) |
| `error_text` | **no** | no | B-3: failures are invisible to the front |
| `extracted` | **no** | no | B-15 |
| `created_at`, `updated_at` | `created_at` | `created_at` | The only date; no `run_date` in Europe/London (TZ №3) |
| `base_air_response_id` | yes | no | Chain root for follow-ups |
| `suggested` | **no** | no | Meaning not documented |
| `air_offering_id` | yes | no | Meaning on `question` rows open (q.118) |

### 3.2 Not stored at all, as far as the contract shows

| Missing | Who asked | Why it matters |
|---|---|---|
| Answer status (`ok` / `failed` / `incomplete` / `pending`) and a short `error_code` | B-3, B-15, B-20, q.127, 1.8.0 proposal | "Claude: 6 of 24 answers failed and are excluded" instead of "named nothing" |
| `requested_model` / `served_model` per answer | TZ №9 (decision 20), H66 | Before/after across 11 Dec and 14 Jan is void without it |
| `web_search` flag per answer | H74, TZ №9 | Decides sources, legal attribution and cost (×3) |
| Sources / citations (`air_citations`) | TZ №14, H74 | "Here is the page with the old phone number"; required when AI outputs with search are shown (jury-feasibility B) |
| `run_id`, `run_kind` (plan / test), `run_date` Europe/London | TZ №3 | Honest fractions; test runs excluded |
| Cost per answer, per run, per report; a cap | H67, B-19 | No surprise bill; per-report margin |
| `language` on questions and answers | TZ №2, B-1 | Today the language is a tag (`Ru` on an English question, c171:685, q.99) |
| `list_len`, char offset of a mention | B-14, L-2e §10 | "2nd of 5 in this answer"; exact Replay marks |
| `negative_mention`, `quote_status`, `claim_categories` | TZ №12 | Public quotes; `named` can be overstated |
| `lat`/`lng`/`postcode`/`geo_precision`/`chain_status` on `air_recognizeds` | TZ №1 | Places on the map, register matching, street cards (ideas 1–9 of the 43) |
| GSS code on districts, slugs on points, codes on models | B-16, B-13 | Stable public URLs; borough outlines by code |
| `role` claim in `air_jwt` | B-18 | Service panel only for us; partner links |
| Order, payment, report token, retention date | H68, 1.8.0 proposal | The paid report (§6) |
| `translated_text_en`, point names per language | TZ №13, №8 | Later |

### 3.3 Aggregates

None. Every count the map shows is computed in the browser from `/questions` (once a session), `/responses?air_question_id=` (whole history, full texts, no `from`/`to`, growing nightly; q.102, B-8, TZ №4) and `/analytics_data/{id}` per answer (L-2e §1). A city-wide view needs N+1 requests, which the TZ forbids on start (t:1216); TZ №3 asks for one "points + summary" call and one "answers with mentions" call.

---

## 4. Models: alive and dying

### 4.1 What `/llms` holds

- Contract sample (c171:512–526): `1 gpt-4o / openai`, `2 claude-opus-5-5 / anthropic`, both `active: true`. The `/responses` sample uses `air_llm_id: 3`, absent from the sample (c171:640; B-5).
- **Staging, 24 Nov 2026** (Network snapshot, `project_london_ai_eyes.md`; closes B-5): **5 models: 1 gpt-4o, 2 claude-opus-5-5, 3 deepseek-flash, 4 grok-4.7, 5 gpt-5.**
- Mock only: `gemini-2.5-pro / google`, `active: false` (`mock/server.js:329`). **Not on the live server.**
- `air_llms` = `provider`, `model`, `active` (c171:63–68). No `label`, `retires_on`, `replaced_by`, `code` (1.8.0 proposal; B-13).

### 4.2 State of each model today

| Model | State | Source and date |
|---|---|---|
| `gpt-4o` (OpenAI) | Answering. **Snapshots shut down 14 Jan 2027**, suggested replacement `gpt-6-luna`. The alias `gpt-4o` is not named in the table, "treat it as going too, not verified" | OpenAI deprecations page, seen 30 Nov 2026 (`team-backend-december.md` §0.1, §8) |
| `gpt-5` (OpenAI) | Empty answers on production (`null` / `""`, 19–20 Nov 2026 rows). **Shut down 11 Dec 2026** (`gpt-5`, `gpt-5-2025-08-07`), replacement `gpt-6.1-sol`. Likely cause of the empties: reasoning tokens use up `max_output_tokens`, OpenAI advises reserving 25,000 at first — a hypothesis until `response_json` is read | Staging snapshot 24 Nov 2026; OpenAI pages seen 30 Nov 2026 (`team-backend-december.md` §0.1, §0.3) |
| `claude-opus-5-5` (Anthropic) | **Failing on production since 28 Nov 2026**: "anthropic API error: invalid_request_error: max_tokens: Field required" (`london-data/2026-11-28/README.md`). `max_tokens` is required by the Messages API; thinking is always on and counts inside `max_tokens`, so a small value swaps the 400 for cut or empty answers (start at 16,000); non-default `temperature` / `top_p` / `top_k` also return 400 on this model | Established fact in the task; `claude-api` skill loaded 2 Dec 2026 (model id `claude-opus-5-5`, $4 / $20 per MTok, thinking cannot be disabled, effort default `medium`); retirement "not sooner than 22 Sep 2027" per `team-backend-december.md` §4 (seen 30 Nov 2026, not re-verified here) |
| `grok-4.7` (xAI) | Answering, with some empty rows ("grok-4.7: 4 of 6 answers failed" on staging, 24 Nov 2026); reasons at effort `high` by default, same suspicion as gpt-5, not verified. xAI terms page returned 403 to us: **not verified** | `project_london_backlog.md`; `team-backend-december.md` §0.3; jury-feasibility B |
| `deepseek-flash` (DeepSeek) | Answering. In-call search billed as tokens since 18 Nov 2026. Terms put personal-data duties on us; international transfer question open: **keep out of client reports until answered** | `team-backend-december.md` §4; jury-feasibility B |
| Gemini (Google) | **Not connected.** Grounded results may not be cached, resold or analysed; keep off the public map until the lawyer answers (L-2e Q-2) | jury-feasibility B; L-2e §12 |

### 4.3 Cost of what runs (estimates, `team-backend-december.md` §4, prices seen 30 Nov 2026)

- Per answer, sum of 5 models: **$0.0718 from memory, $0.2223 with search.** One night of 34 questions: $2.44 / $7.56; a month: $73 / $227. After migration to 4 models with search and batch, twice a week: about $34 a month. Extraction on Haiku 5.5: about $0.06 a night.
- Anthropic web search: $10 per 1,000 searches; OpenAI $10 per 1,000 (gpt-4o preview tool $25); xAI $5 per 1,000 (same source, seen 30 Nov 2026; not re-verified here).
- Replace all of this with real usage after the first 100 answers with a ledger (H67). "Cost per answer differs by team: USD 0.03, 0.04, 0.057 … use one (USD 0.057 until the ledger)" (jury-business 3.12).

---

## 5. The London open-data side: what the map already has

All of it is built at build time into `london/public/geo/` from OGL v3 sources, pinned by version and SHA-256 in `manifest.json` (built 2 Dec 2026) and credited in `ATTRIBUTION.md`. The browser never contacts the publishers. **No OpenStreetMap, Google, TfL or Wikidata data is used** (`ATTRIBUTION.md`). Official statistics are never joined to AI answers (L-2e README).

| Source (publisher) | Version / date | Used for | Status |
|---|---|---|---|
| Local Authority Districts (May 2026) Boundaries UK BFE (ONS) | May 2026 | 33 borough outlines, names to z12, Neighbourhood lines when a district title equals a borough name (B-16) | Built (L-1…L-2c) |
| OS OpenMap – Local, OS Open Roads, OS Open Greenspace (Ordnance Survey) | 2026-10 | The basemap: buildings, roads, parks, water, area names, shared-use streets (`Walks`), `Places to know` positions | Built; PMTiles archive `london-14844c6d.pmtiles` 32.65 MB (2 Dec 2026) |
| NaPTAN area 940 rail and light rail (DfT) | downloaded 30 Nov 2026 | Station marks by mode and tier | Built (L-2c) |
| ORR Estimates of station usage, Table 1410 and Table 1595 | Apr 2025 – Mar 2026, released 19 Nov 2026 | Station tier threshold; rail journeys per borough (Neighbourhood lines, Compare) | Built (L-2c, L-2e) |
| ONS population estimates mid-2025 (Nomis NM_2002_1) | released 29 Jul 2026 | Residents per borough | Built (L-2c) |
| DCMS visits to sponsored museums and galleries, Table 1a | to September 2026, updated 26 Nov 2026 | Museum visits per borough | Built (L-2c) |
| Natural England National Trails: Thames Path | updated 15 May 2026, downloaded 30 Nov 2026 | `Walks` layer (z12–14) | Built (L-2c) |
| Historic England NHLE `listed-building`, `park-and-garden` via GOV.UK Planning Data | bulk 29 Nov 2026 | `Places to know` (76 rows, DRAFT for the owner) | Built (L-2c) |
| GLA town centre boundaries | December 2025, 234 centres | `Town centres` row (off by default), card with kind, borough, indicative note | Built (L-2d) |
| **FSA food hygiene register, 33 London authorities** | copy `london-data/fsa/2026-12-01/`: 33 `FHRS5xx` files + `authorities.json`, **81,799 rows**, files last published 13 Nov – 1 Dec 2026 (per authority) | Count of food businesses inside or within 50 m of each town centre, four groups; nothing named, nothing ranked | Built (L-2d); `npm run fsa:copy` saves a dated copy on Mondays, never overwrites; the folder is **local only, never published** (rows may hold sole traders' names) |
| ONS Census 2021 TS024 "Main language (detailed)" v3 | updated 5 Apr 2023, downloaded 2 Dec 2026 | Languages of the borough, Compare two boroughs | Built (L-2e); `borough-languages.json` 5.2 KB |
| Royal Parks Regulations 1997 (legislation.gov.uk) | read 30 Nov 2026 | "Royal Park" reason in `Places to know` | Built (L-2c) |

**Also on disk, not on the map:** the production load of 28 Nov 2026 (`london-data/2026-11-28/`: points CSV, 76 question texts, `created-log.csv` for rollback); an internal access pilot (`docs/access-test-2026-12/`, 1–2 Dec 2026: questions, venues, marks, letters to organisations) — AI answers about access are **never shown** on the map (L-2d guards).

**What the open-data side cannot give (README "Known gaps", L-2e §10):**
- Coordinates or addresses of AI-named places: the API has none (№1); matching names to the FSA register was measured and **not built** (L-2d §3.14: 221–3,102 register rows within 1 km of a landmark; name variants such as `Dishoom LTD (K5)`; chains make a 1 km match near-certain, Pret A Manger 265 London rows; an error rate needs a hand-labelled sample of ≥ 300 checked by two people). It waits for the backend's coordinates (H33 + H75).
- Tube lines and night Tube (TfL licence not taken); tourists by borough (no current open data); footbridges and HMS Belfast (no OGL position); OS has no area names for Covent Garden, Chinatown, Bankside, Canary Wharf; ONS night-time economy data is from 2017; MSOA-level languages (boundary licence not checked).
- Which districts production holds (boroughs or editorial neighbourhoods) and their GSS codes: B-16, open.

---

## 6. The paid report by Google Maps link (£29, hackathon theme 4): what the backend must provide, step by step

Plan source: `Хакатон-2026-12-01.md` §3 (H69 + H1; the first ten by hand, then H68) and `team-backend-december.md` §3, §5. Depends on owner decisions still pending from 1 Dec (§6 there): free check cut to 3 questions, £29 "VAT included" (VAT registration status unknown), two offers only in December, removing the 15 % → 55 % pictures, the neutral English fact question, H63 / H27 / H48, the street on 5 Dec. **Not decided here.**

Report content as planned (§3): one-line verdict with fractions ("named in X of 32 answers, on A of 8 questions"), wrong facts first (owner's fact vs site vs each assistant, dated, with link), who AI names instead, site-check findings, three paste-ready fixes, appendix of all 48 answers with model, date and clickable sources, the Anthropic-required notice "AI answers can be wrong or out of date". **48 answers = 8 unnamed questions × 2 repeats × 2 assistants (32) + 4 named questions (hours; booking and phone; known for; what matters to guests) × 2 × 2 (16).**

| # | Step | Today | What the backend must build | Shape hint | Law / honesty |
|---|---|---|---|---|---|
| 1 | **Order and payment** | Stripe Payment Link, 0 backend (founder); limit 10 payments; custom fields ≤ 255 chars, no personal data in them (§3) | For H68: `POST /api/air/v1/public/orders {maps_url, name, postcode, air_category_id, email, website_url?, agreed_terms}` → `{checkout_url}`; `POST /api/air/v1/public/stripe_events` (webhook, signature check); `air_orders` table (status, token, paid_at, delete_after) | 1.8.0 proposal, `team-backend-december.md` §3 | Business checkbox + digital-content consent (reg 37); refunds by hand in Stripe; Stripe fee 1.5 % + 20p (seen 30 Nov 2026); no subscription billing in December |
| 2 | **Resolve the Maps link to a place** | By hand | Text Search IDs-only call (free), **store only the place ID**; never store Google names, addresses or reviews; never show Google facts; never put the place on our map from Google geocoding | `air_orders.google_place_id` | Google Maps terms 3.2.3 (modified 26 Aug 2026) and Places policies s.15 (24 Nov 2026), checked 30 Nov 2026 |
| 3 | **Owner's facts** (name, postcode, phone, hours incl. holiday hours, booking link, 3 facts) | Form after payment, typed by the buyer | Store with the order; these are the facts AI is checked against; `delete_after` = form date + 90 days (proposal, needs the owner's yes) | `air_orders.facts_json` or `air_facts` rows under the report place | Facts come from the owner, not Google; UK GDPR: privacy notice, processor list (OpenAI, Anthropic, Stripe), ICO fee check, deletion job |
| 4 | **Create the place and its questions** | Admin or API: `POST /places` (title, category, notes, `website_url`), `POST /offerings`, `POST /questions` × 12 (`text`, `air_offering_id`, `active`), in a separate company, **no `air_points` row** so it never reaches the map (§3 "Как делаем", 15 min by hand) | A `report` question kind, or a flag on the order's questions, **closed to the map and to any public file** (J4; Хакатон §4 "чтобы платные вопросы не попали в общие числа"); English templates (12 for cafés, 12 for restaurants, neutral, no answer inside) | `air_questions.kind = "report"` or `air_orders.question_ids[]` | Neutral wording: "When does X close on Fridays?", never "X closes at 22:00, right?" |
| 5 | **Run** | Nightly only: **2 nights** × 12 questions × 2 models (ChatGPT, Claude) = 48 (§3); Claude fails today (§4), so "ChatGPT only" with smaller denominators is the honest fallback | A **run-now job** per order (minutes, not nights) with `requested_model`, `served_model`, `web_search`, `status`, `error_code` on each row; keep a failed row and add a retry row (`retry_of`), never overwrite; a per-report cost ledger and cap | `air_runs {kind: "report", order_id, cost_usd, cap_usd}`; `air_responses.air_run_id` | Jury statistics: the unit is the question, not the answer; a 30-day product must run on a model that survives the window and store the served model; no DeepSeek for client data; Gemini out |
| 6 | **Extraction** | Exists: `air_mentions`, `air_recognizeds`, `air_matches`, `analytics_data` points (`mentions_count`, `min_position`) | Expose `extracted` and make the unanalysed case distinguishable (B-15); a "who is named instead" list = the mentions of the report's answers minus the client's matches (today the front assembles this) | `GET /analytics_data/:id` as is, plus `extracted` in `/responses` | Counts with sample sizes; no ranking of businesses |
| 7 | **Fact comparison** | Nothing: the facts feature is echo (§2.4); the neutral questions of step 4 give the raw answers; the table is written by a person with an AI draft (20 min, §3) | A per-fact extraction of the stated value from each neutral answer (hours, phone, booking link) with `Correct / Wrong / Not stated` and the quote; Haiku-class extraction ≈ $0.00035 per answer (estimate, 30 Nov 2026) | `air_fact_checks {order_id, fact_key, llm_id, response_id, stated_value, verdict, quote}` | The verdict is about the AI's statement vs the owner's fact, dated; "AI said X" only in the private report |
| 8 | **Sources** | Unknown whether `response_json` holds citations (H74: one hour, 20 rows) | If present: `air_citations {response_id, url, title, rank}` and a `sources[]` field; if absent: switch search on first (and pay ×3) or label answers "from memory" and drop "links to its sources" from the page | 1.8.0: `GET /responses` with `sources[]` | OpenAI: inline citations must be clickable and visible; Anthropic: citations included when outputs are shown; a page cited is not a proven cause (H74 risk) |
| 9 | **Site check** | `site-check` tool, run by us (5 min) | Nothing from the backend (not an API feature); optionally store the three findings with the order for the PDF | — | Only the client's own site is read |
| 10 | **Report page and file** | PDF from a template, email by hand (15 min) | `GET /api/air/v1/public/reports/:token` → report JSON or `{status: "preparing"}`; revocable token (H77); CSV export; the PDF is rendered by the front or a template, not by the LLM | 1.8.0 proposal | Notice "AI answers can be wrong or out of date. Check before you rely on them." (Anthropic D.3, jury-feasibility B); no scores, no ranks; fractions with denominators |
| 11 | **Money and limits** | None; the estimate is $2.74 + $0.32 ≈ £2.35 per report at 48 answers (with 50 % margin £3.53; §3) or $4.04 ≈ £3.10 at 96 answers with search (`team-backend-december.md` §0.5); margin about £20 at £29 incl. VAT | Ledger per order and per night; a monthly cap that stops runs; `GET /api/air/v1/ops/summary` (role-gated) with empty answers by model, unanalysed answers, cost this month (B-19) | 1.8.0 proposal | All numbers are estimates until 100 real answers |
| 12 | **Follow-up** | Day 30 re-check £15 and the Monday email are proposals (§3 "Что после отчёта") | "Ask again" on the same question set with the served model stored (q.136; "было → стало"); a weekly digest job that speaks only when sure (H73) | `POST /orders/:id/rerun`; `air_digests` | Before/after across a model change is void (gpt-5 on 11 Dec); PECR: sole traders need consent for marketing email, a transactional report email is fine |
| 13 | **Access safety before the first sale** | The October cross-company leak is recorded in the hackathon doc, **not verified by us** | An automatic foreign-id test on every endpoint (J5, 0.5 day in the December plan) | CI test, not a contract change | jury-feasibility G.2: "before any paid report or partner link" |

**What the hand-made version already proves without new code:** steps 1 (Payment Link), 2–3 (by hand), 4 (admin), 5 (two nights on the existing run, if Claude is fixed), 6 (`analytics_data`), 9, 10 (template). The backend work that unlocks selling honestly in December is steps 5 (status, served model, run-now), 4 (neutral kind closed to the map), 8 (the one-hour check first), 11 (ledger) and 13; H68 (steps 1, 10) only after 10 payments (Хакатон §4).

---

## 7. Open backend questions that bear on this inventory

- **Contract 1.5.x–1.7.x (docs/backend-questions-1.5.0.md):** 93 (timeouts of chat and why), 101 (follow-up count on chart points), 102 (size and filters of `/responses` and `/summaries`), 104 (`from`/`to` of summaries), 106–107 (web offerings flags, site states, deletion, punycode), 109–122 (geo: who creates geo questions, scope of `/points`, fields of ordinary vs geo rows, two offer buttons), 128 (manual re-ask location; `DELETE /facts` cascade; does a verdict move `updated_at`), 129 (how to clear a comment), 131 (superadmin facts editable?), 134 (is the fact sent with the question), 136 (ask again per fact), 137 (neutral question kind), 138 (failed status; 422 not 403 for foreign ids).
- **Map (L-1 §10, L-2 §10, L-2c §12):** B-1 (language tags), B-2 (which categories count), B-3 (`error_text` / failure flag), B-4 (`air_prompt_id` and a prompts read route), B-7 (scope of `/points` and `/questions`), B-8 (rate limit, paging), B-9 (return URL after sign-in), B-10 (sign-out from a static page), B-11 (point category codes), B-12 (question category), B-13 (slugs and model codes), B-14 (`position: null`, `list_len`), B-15 (`extracted`; 404 vs `[]`), B-16 (boroughs and GSS codes), B-17 (`data_rev`), B-18 (role flag), B-19 (ops summary), B-20 (Claude empties). D-1 (HTTP Range) and B-5 (`/llms` lists 5) were closed on 24 Nov 2026.
- **TZ §15 requests:** №1 coordinates, №2 language field, №3 aggregates with `run_date` / `run_kind`, №4 filters, №5 CRUD for points and templates, №6 public read without JWT (backend "ready", not in the contract), №7 neighbourhood polygons, №9 web search and served model, №11 `air_point_id` in `POST /questions`, №12 quote status and negatives, №14 sources, №16 requests table, №18 postcode lookup and cookie-free events.

## 8. Not verified (say so wherever these are used)

- Whether web search is on for the nightly runs, and whether `response_json` holds URLs (H74).
- The cause of gpt-5 and grok empty answers (reasoning tokens hypothesis).
- The `gpt-4o` alias's own shutdown date (only snapshots are named on OpenAI's page).
- xAI terms (403 to us); DeepSeek international-transfer position; Gemini grounding terms for our use (lawyer).
- The October cross-company data leak (recorded, not reproduced).
- Anthropic retirement date and web-search price quoted from `team-backend-december.md` (seen 30 Nov 2026), not re-checked today; the `claude-api` skill confirmed the model id, price per MTok and the `max_tokens` / thinking behaviour.
- VAT registration status of the company; Stripe fee refund on a refund.
- What `air_districts` holds on production (boroughs by the 28 Nov load; whether editorial neighbourhoods will join them is B-16).
- Every cost figure (estimates until the ledger exists).
