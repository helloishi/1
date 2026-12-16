# Team FACTS — facts and truth: what the backend should build (2 Dec 2026)

Written for the backend hackathon of 2 Dec 2026. Fourteen ideas, FACTS-1 … FACTS-14, each with a draft contract shape the backend can start from. Nothing here is a backend decision; we propose, the backend decides. `c171:NNN` = line NNN of `ai-connect/zeroeight-api-air-v1-contract-1.7.1-202611301500.txt`. `q:NNN` = question in `docs/backend-questions-1.5.0.md`. `43:N` = idea N in `input-43-ideas-after-backend.md`. `H-N`, `J-N` = hackathon 1 Dec 2026. Every number carries a source and a date or is marked **not verified**.

## 0. Коротко (по-русски)

1. **Сегодня факты меряют эхо.** Запрос к модели содержит сам факт (c171:371), модель его пересказывает (c171:438: «Мне известно только то, что вы только что написали»). Отметка Correct / Wrong говорит о пересказе, а не о знании ИИ. Это установленный факт (strategy.md 1 дек., jury A.1), не пересматриваем.
2. **Одно изменение превращает эхо в проверку:** нейтральный вид факта (J4, q:137): владелец пишет правду (`expected_value`), модель получает только вопрос без ответа («When does X close on Friday?»), правда никогда не уходит в промпт. Закрыт для карты. Ждёт решения владельца (§6 п. 5 от 1 дек.).
3. **Чтобы отметка что-то значила, проверка должна хранить:** точный отправленный текст, версию промпта, запрошенную и ответившую модель, статус (включая «не удалось»), круг повтора, значение, которое назвал ИИ, отметку владельца с датой и автором. Сегодня из этого есть только статус без перечисления значений и текст ответа.
4. **Повтор по запросу с потолком** (q:136) даёт «было → стало», но честно только если `served_model` записан: gpt-5 выключают 11.12.2026, снимки gpt-4o — 14.01.2027.
5. **Статистика:** единица — вопрос, не ответ; один ответ — не доказательство; нужны повторы (k = 2) и контрольный вопрос; «было → стало» через смену модели — пустое.
6. **В декабре влезает** около 2 дней работы бэкенда по фактам (J4 = 1 день, H70 = 0,5 дня, статусы внутри H65), остальное — январь. План декабря уже занят на 9,6 из 10,5 дней (Хакатон §4).
7. **Деньги:** починка факта £49 (H2, цена — предложение команды, не решение), отчёт £29 (§6 п. 2, не решено), тест филиалов £390 (H13, догадка). Платить будут за нейтральную проверку, а не за эхо.

---

## 1. Ground facts (do not re-derive)

| Fact | Source, date |
|---|---|
| One prompt kind, `category: "fact_knowledge"`; the request text is Russian and contains the owner's fact; every sample answer repeats the fact | c171:369, c171:371, c171:438; 1.7.1 received 30 Nov 2026 |
| The backend always appends "strict important requirement: give answer on english language {text}" to every LLM request | owner, 1 Dec 2026 (q:135 withdrawn) |
| Checks are created asynchronously after `POST /facts`, one per active model, 10–25 s apart; `status` runs `requested → received → approved / rejected`; no `failed` | c171:384–480 timestamps; q:127 answer 30 Nov 2026; q:138 open |
| `PATCH /facts/:id` does not re-ask; a manual run exists somewhere ("вручную есть возможность запуска") | q:128 answer 30 Nov 2026 |
| `approved` is set only via API or superadmin; sample check 11 (`approved` 19 ms after the answer, `user_id 42`) was "a glitch" | q:133 answer 30 Nov 2026 |
| `GET /facts` filters by `?air_place_id=`, default all by company; `GET /fact_checkings` has no documented params | q:125 answer 30 Nov 2026 |
| `user_id: null` on a fact = created in the superadmin; whether the owner may edit it is open | q:131, 30 Nov 2026 |
| Tables: `air_facts` (air_place_id, title, description, user_id) and `air_fact_checkings` (air_fact_id, air_llm_id, air_response_id, status, comment, user_id) | c171:39–55 |
| The nested `response` of a check has no `error_text`, `served_model`, `web_search`, `air_prompt_id` | c171:363–373 vs schema c171:138–153 |
| gpt-5 shut down 11 Dec 2026; gpt-4o snapshots 14 Jan 2027 | verified 30 Nov 2026 (team-backend-december §0) |
| Claude fails on production since 28 Nov 2026 (`max_tokens` required); fix is H65, week 1 | established; claude-api skill 2 Dec 2026 |
| Google Places: only the place ID may be stored | checked 30 Nov 2026 (team-backend-december §5) |
| The 12-question access set and 4-mark method (Correct / Wrong / Not stated / Page silent) exist as a draft, DDPO-led, not sent | `docs/access-test-2026-12/questions.csv`, `method.md`, 1–2 Dec 2026 |
| December capacity ≈ 10.5 days, 9.6 already planned; J4 = 1 day and H70 = 0.5 day are the facts share | Хакатон §4, team-backend-december §1–2, 1 Dec 2026 |
| Owner decisions pending from 1 Dec: free 3 questions, £29 VAT included, two offers only, remove 15 %→55 % charts, **neutral English fact question (§6.5)**, H63/H27/H48, street on 5 Dec | Хакатон §6, 1 Dec 2026 |

**How effort is estimated.** Where the December plan already carries a figure, that figure is used (J4 = 1 day, H70 = 0.5 day, H73 = 1 day, H65 = 2 days). New work is counted as: a migration with one or two columns 0.25 day; a new route with company scoping and its foreign-id test 0.5 day; a background job 1 day; an LLM-calling step with a cost cap 1 day. These are our estimates in backend days, not the backend's.

---

## 2. The ideas

### FACTS-1. Neutral fact kind (J4): the owner's truth never enters the prompt

**What the backend builds.** A second kind of fact. Columns on `air_facts`: `kind` (`echo` for every existing row, `neutral` for new ones), `question_text` (the neutral English question, no answer inside), `expected_value` (the owner's truth, stored, **never sent to any model**), `answer_type` (`time | phone | url | yes_no | text`). A second prompt type `fact_neutral` in `air_prompts` whose user turn is `question_text` with the place name and area, nothing else. Responses get `category: "fact_neutral"`. These responses are excluded from `/analytics_data`, from any map or public aggregate and from `/responses?air_question_id=` (they have no question anyway) by the same internal rule that keeps chat and summaries out of chart points (q:86 answer, 11 Nov 2026). The existing echo kind stays as "how AI retells your words".

**Contract shape (draft).**
```
POST /api/air/v1/facts
{ "fact": { "air_place_id": 3, "kind": "neutral",
            "title": "Friday closing time",
            "question_text": "What time does {place} close on Fridays?",
            "expected_value": "23:00", "answer_type": "time" } }
→ 201 { id, air_place_id, kind, title, question_text, expected_value, answer_type,
        user_id, created_at, updated_at }

GET /api/air/v1/fact_checkings?air_fact_id=7
→ [ { id, air_fact_id, kind: "neutral", air_llm_id, status, comment, user_id,
      response: { id, category: "fact_neutral", request_text: "<exact text sent>", response_text, created_at, ... } } ]
```
`{place}` is replaced by the backend from `air_places.title` plus the area the owner typed (postcode district or neighbourhood, a new optional `air_places.area` string), never from Google. `request_text` must hold the text actually sent, including the appended English requirement (the 1.7.1 samples show Russian text without it, c171:371, so today the page cannot show the real question).

**Unlocks.** 43:24 (the real fact check), 43:25, 43:26; H2 (+H41, H58) £49 fix; the "wrong facts first" table of the £29 report (Хакатон §3 item 2); jury A.1 lists 15 H-ideas resting on it (H2 H9 H13 H16 H21 H25 H31 H39 H41 H42 H44 H49 H57 H58 H59). FACTS-2…FACTS-8, FACTS-13, FACTS-14 all depend on it.

**Value.** Money: it is the thing the £49 fix and the fact section of the £29 report sell; without it we would be charging for an echo. Honesty: the only change that lets us say "AI said 22:00, you close at midnight". Clients: the moment-of-pain sale (changed hours, moved site; jury-business §7).

**Effort.** 1 day (the plan's J4 figure, Хакатон §4): one migration (4 columns), one prompt type, the exclusion rule, a scoping test. Templates are FACTS-2.

**Deps.** Owner decision §6.5 (pending since 1 Dec). H65 so that Claude answers. Nothing else.

**Risks.** Honesty: a new question changes results, so the date and `kind` must be on every row; the owner's `expected_value` is the owner's word, not verified by us (the report says so). Legal: the owner's phone or name on a sole-trader business is personal data under UK GDPR (jury-feasibility B): privacy notice, retention, processor list (OpenAI, Anthropic). Allergen and diet facts only with the owner's written yes (H2 risk). Cost: 1 fact × 4 models ≈ $0.07 from memory (team-backend §4 per-answer sum, estimate seen 30 Nov 2026); rechecks need the cap of FACTS-3.

**Evidence.** c171:369–371, c171:438 (echo); q:137 open; q:130 answer "продуктовая фича, пока так" (30 Nov 2026); strategy.md ask 2 (1 Dec 2026); jury-feasibility A.1 and G.1 (30 Nov–1 Dec 2026); Хакатон §4 row J4, §6 item 5.

**When.** Week 2 (7–11 Dec), as planned; starts the day the owner says yes.

---

### FACTS-2. Question sets: 12 business templates and the 12 access questions, as a dictionary

**What the backend builds.** A read-only dictionary `air_fact_templates` (key, `question_en`, `answer_type`, `topic`, `air_category_ids[]`, `active`). Two sets: (a) business facts for cafés, restaurants and hotels: closing time by weekday, holiday hours (incl. 28 Dec 2026 substitute bank holiday, jury C), phone, booking link or method, address line, dogs, card payments, step-free entrance, "what is {place} known for", "what matters to guests"; (b) the 12 access questions of `docs/access-test-2026-12/questions.csv` (step-free entrance, accessible toilet, lift, quiet time, hearing loop, assistance dogs, Changing Places, Blue Badge parking, wheelchair loan, relaxed sessions, seating, companion ticket) with `topic: "access"`. Templates are chosen by the owner, the backend fills `{place}`. The owner may still type a free question (FACTS-1) but the template key makes answers comparable across places (FACTS-7).

**Contract shape (draft).**
```
GET /api/air/v1/fact_templates
→ [ { "key": "closes_friday", "topic": "hours", "answer_type": "time",
      "question_en": "What time does {place} close on Fridays?", "air_category_ids": [1,2], "active": true },
    { "key": "access_step_free", "topic": "access", "answer_type": "yes_no",
      "question_en": "Is there step-free access into {place}?", "air_category_ids": [1,2], "active": true } ]

POST /api/air/v1/facts
{ "fact": { "air_place_id": 3, "kind": "neutral", "template_key": "closes_friday", "expected_value": "23:00" } }
```
`air_facts.template_key` nullable; `question_text` is copied from the template at creation so a later template edit does not rewrite history.

**Unlocks.** 43:24, 43:25 (access test with DDPOs), 43:26; the report's four named questions (hours; booking and phone; known for; what matters to guests, Хакатон §3); H13 branches; H3/H18/H76 seasonal hours as templates with a date window (FACTS-11).

**Value.** Clients: the owner does not have to invent a neutral question (strategy.md: "на ясный факт ИИ чаще просто повторит слова"; the design teaches precise facts, templates do it for them). State and press: the access set is what a DDPO-led test publishes as counts (method.md §"what the test is not"). Honesty: identical wording across places and rounds is what makes counts comparable.

**Effort.** 0.5 day (the plan's H70 figure for the English templates, Хакатон §4): one table, one route, a seed of 24 rows.

**Deps.** FACTS-1. The access set waits for a DDPO to agree before anything is published (method.md); the dictionary can exist earlier.

**Risks.** Honesty: a template answer about a venue's access is never published as information (method.md: "a wrong answer repeated is still a wrong answer"); answers with `topic: access` stay inside the owner's account or the DDPO-led test. Legal: allergens and diets are not in the set on purpose. Provider terms: none new.

**Evidence.** `questions.csv` (1 Dec 2026); `method.md` v0.1 (1 Dec 2026); Хакатон §3 "48 answers" composition and §4 row H70; jury C on 28 Dec 2026.

**When.** Week 2 together with FACTS-1 (business set); access set rows in January after the DDPO letter is answered.

---

### FACTS-3. Re-ask on demand: rounds, a cap, nothing deleted

**What the backend builds.** `POST /facts/:id/recheck` creates a new round of checks for every active model (or `llm_ids[]` if given). `air_fact_checkings.round` (1 for the first ask), `asked_text` (the exact text sent that round), `asked_at`. A cap: `recheck_limit` per fact per 30 days (proposal: 3) and per company per month (proposal: 30), configurable in the superadmin; over the cap → `429 {error: "recheck_limit", retry_after: "2026-12-20"}`. Rows of earlier rounds are never deleted or overwritten (team-backend §7: "no retry that overwrites a row"). `GET /fact_checkings?air_fact_id=&round=` and `GET /facts/:id` with `rounds: n`, `last_asked_at`, `rechecks_left`.

**Contract shape (draft).**
```
POST /api/air/v1/facts/7/recheck        body optional: { "llm_ids": [1,2] }
→ 202 { "air_fact_id": 7, "round": 2, "check_ids": [41,42,43,44], "rechecks_left": 2 }
→ 429 { "error": "recheck_limit", "retry_after": "2026-12-20" }
→ 404 for a foreign fact (never 401/403: both frontends sign the user out on those)

GET /api/air/v1/fact_checkings?air_fact_id=7&round=2
→ [ { id, air_fact_id, round: 2, air_llm_id, asked_text, asked_at, status, comment, user_id, response: {...} } ]
```

**Unlocks.** 43:19 (было → стало), 43:20 (H2 £49 with the 30-day repeat), 43:21 (one question, 28 nights, for facts), 43:23 (seasonal rechecks); H41 refund rule; H58 window card ("An AI assistant said we close at 5", owner's own words, with a dated record behind a QR); closes q:136 and the open rest of q:128 ("where is the manual re-ask started").

**Value.** Money: H2 is sold as "we ask again after 30 days" (Хакатон theme 1); the day-30 recheck at £15 (Хакатон §3 "Что после отчёта", a team proposal). Clients: a reason to return (strategy.md "Чего не обещаем": today the only reason to return is "something changed"). Honesty: every round kept means the owner can see the whole history, not a replaced row.

**Effort.** 1 day: one route with scoping test (0.5), a migration (0.25), the cap and its superadmin setting (0.25). The job itself exists (the first ask already runs asynchronously, q:127).

**Deps.** FACTS-1 (a recheck of an echo fact only re-measures the echo; allow it but label `kind`). FACTS-4 for `served_model` on each round, or the before/after is void across 11 Dec 2026. H67 ledger for the money side of the cap.

**Risks.** Cost: an uncapped recheck button is an open wallet (team-backend §7); the cap is the control. Honesty: "before → after" is void if the model changed between rounds (jury C), see FACTS-14. Legal: none new.

**Evidence.** q:136, q:128 (30 Nov 2026); strategy.md ask 3; team-backend §7 "No retry that overwrites a row" (1 Dec 2026); jury-feasibility C.

**When.** Week 2 if the owner picks H2 as a December offer; otherwise week 3 (14–18 Dec) or January.

---

### FACTS-4. What a check records: status with `failed`, served model, exact text, prompt version

**What the backend builds.** On `air_fact_checkings`: `status` enumerated `requested | received | failed | approved | rejected | not_stated` (the last three are owner marks, FACTS-5), `error_code` (short, no provider text: `provider_error | timeout | empty | refused`), `requested_model`, `served_model`, `web_search` (boolean), `air_prompt_id` + `prompt_version` on the nested response, `pending_llm_ids` on the fact (which models will still answer). This is the facts half of P-1 (team-backend §3) and closes q:126 ("which models will be asked"), q:127 (production rows), q:138 ("failed").

**Contract shape (draft).**
```
GET /api/air/v1/facts/7
→ { id, kind, title, question_text, expected_value, answer_type, rounds: 2, last_asked_at,
    pending_llm_ids: [2], rechecks_left: 2, ... }

GET /api/air/v1/fact_checkings?air_fact_id=7
→ [ { id, round: 2, air_llm_id: 2, status: "failed", error_code: "provider_error",
      requested_model: "claude-opus-5-5", served_model: null, web_search: false, asked_text: "...", asked_at: "...",
      response: null },
    { id, round: 2, air_llm_id: 1, status: "received", error_code: null,
      requested_model: "gpt-4o", served_model: "gpt-4o-2026-05-13", web_search: true,
      response: { id, category: "fact_neutral", air_prompt_id: 12, prompt_version: 3, response_text: "...", created_at } } ]
```

**Unlocks.** The honest lines "1 answer did not come" and "Claude: failed, not 'named nothing'" (strategy.md §Где разошлись item 5; 43:22 model-change line); before/after across 11 Dec 2026 and 14 Jan 2027; "See the question we asked" showing the real text; the Service panel's facts row (B-19).

**Value.** Honesty first: today a Claude failure looks like silence (q:127: "no answer yet" forever). Money: a paid fact report must say which model answered; a 30-day product sold in December must run on a model that survives the window (jury C). Press: a model-change line is a story in itself (H66).

**Effort.** 0.5 day on top of H65/P-1 (the response-level fields are already planned for `responses[]`; this adds them to the nested fact response and enumerates the check status). Counted as one migration plus serializer changes.

**Deps.** H65 (provider fixes, week 1). None on owner decisions.

**Risks.** Honesty: `served_model` must be what the provider reports back, not what we asked (a silent swap under an old label "makes every chart dishonest", team-backend §7). Provider terms: error text from providers is never shown to clients (short codes only). Cost: none.

**Evidence.** c171:363–373 (nested response fields today); q:126, q:127, q:138 (30 Nov–1 Dec 2026); team-backend §3 P-1 (1 Dec 2026); OpenAI shutdown dates verified 30 Nov 2026; claude-api skill 2 Dec 2026 (`max_tokens` required, thinking inside it).

**When.** Week 1 remainder (3–4 Dec) with H65, or the first days of week 2.

---

### FACTS-5. Owner marks as labelled data: verdict, the value AI stated, history, export

**What the backend builds.** Extend the mark so that it means something: `PATCH /fact_checkings/:id` takes `status` ∈ `approved | rejected | not_stated` (adds "AI did not state it", the third mark of the access method), `stated_value` (what the AI said, typed by the owner or pre-filled by FACTS-6), `comment`; `"comment": null` clears it (q:129 rest). Marks are append-only in `air_fact_marks {air_fact_checking_id, status, stated_value, comment, user_id, created_at}`; the check carries the latest. A mark never moves `air_facts.updated_at` (q:128 rest; the frontend's "answered before your last edit" heuristic depends on it). A role-gated export `GET /api/air/v1/ops/fact_marks.jsonl?from=&to=` with `asked_text, response_text, kind, template_key, answer_type, expected_value, stated_value, status, served_model, round` per line: the training and evaluation set for the extractor of FACTS-6, and for our own error-rate statements.

**Contract shape (draft).**
```
PATCH /api/air/v1/fact_checkings/41
{ "status": "rejected", "stated_value": "22:00", "comment": "We close at 23:00 on Fridays" }
→ 200 { id, status: "rejected", stated_value: "22:00", comment, marked_at, marked_by_user_id, marks_count: 2 }
→ 422 { "error": "not_owner" }   (foreign check; never 401/403)

GET /api/air/v1/ops/fact_marks.jsonl?from=2026-12-01&to=2026-12-31      (role: owner only, FACTS-9 / P-7)
{"check_id":41,"kind":"neutral","template_key":"closes_friday","answer_type":"time","expected_value":"23:00",
 "stated_value":"22:00","status":"rejected","served_model":"gpt-4o-2026-05-13","round":2,"asked_text":"...","response_text":"..."}
```

**Unlocks.** FACTS-6 (the extractor cannot be evaluated without human marks); 43:24; the "Correct / Wrong / Not stated" column of the report table (Хакатон §3 item 2); H31 later (an accuracy registry with a university needs exactly this dataset, counts only, no venue names).

**Value.** Honesty: a mark with the asked text, the model, the round and the stated value is evidence; a bare `approved` is not (sample check 11 was "a glitch", q:133). Money: the first 300 marks are the eval set that lets FACTS-6 cut the 20 minutes of hand-made fact tables per report (Хакатон §3 "Таблица фактов, 20 минут"). State: a published method with marks two people can repeat (method.md §"published in full").

**Effort.** 1 day: one table and migration (0.25), PATCH changes with validation (0.25), the role-gated export route (0.5). The `role` claim (P-7) is a dependency, else the export is superadmin-only.

**Deps.** FACTS-1, FACTS-4. P-7 role claim for the export (or keep it in the superadmin until then).

**Risks.** Legal: the export holds owner-typed facts (a sole trader's phone is personal data) and answer texts: keep it internal, role-gated, with a retention rule (proposal: marks and texts of a deleted company go after 90 days, to be confirmed by the owner and a lawyer). Honesty: `not_stated` must be counted separately, never as right or wrong (method.md). Provider terms: answer texts stay private; DeepSeek answers are excluded from any client-facing dataset until the transfer question is answered (jury-feasibility B).

**Evidence.** q:129, q:128, q:133 (30 Nov 2026); c171:321–323 (PATCH params today); `method.md` marks table (1 Dec 2026); jury-feasibility B, G.3.

**When.** Week 3 (14–18 Dec) if H68 is not built; otherwise January.

---

### FACTS-6. Automatic extraction of the stated value, owner confirms

**What the backend builds.** After each `fact_neutral` answer arrives, a cheap extraction step reads `response_text` with `answer_type` and `question_text` (never `expected_value`, so the extractor cannot be led) and writes `air_fact_extractions {air_fact_checking_id, stated_value, stated_quote, quote_start, quote_end, confidence, extractor_model, extractor_version}`. The backend then sets `verdict_auto` = `match | mismatch | not_stated` by comparing `stated_value` with `expected_value` by `answer_type` rules (time within the same minute; phone digits only; URL host; yes/no). The owner's mark (FACTS-5) stays the verdict of record; `verdict_auto` pre-fills the buttons. Each extraction logs tokens and cost to the ledger (H67).

**Contract shape (draft).**
```
GET /api/air/v1/fact_checkings?air_fact_id=7
→ [ { id, ..., extraction: { stated_value: "22:00", stated_quote: "closes at 10 pm on Fridays",
        quote_start: 118, quote_end: 146, confidence: 0.92, verdict_auto: "mismatch",
        extractor_model: "<model id>", extractor_version: 1 } } ]
```
Extraction prompt returns strict JSON (`stated_value`, `quote`, `found: true|false`); a `found: false` is `not_stated`, never a guess.

**Unlocks.** 43:24, 43:26 (branches at scale: 40 facts × 4 models by hand is 160 reads); report step 7 (Хакатон §3: the fact table today is "ты, черновик от ИИ, 20 минут"); FACTS-7 and FACTS-14 counts.

**Value.** Money: the margin of the £29 report is the founder's 90 minutes (jury-business §5); extraction removes the longest manual step. Honesty: the quote with offsets is shown next to the verdict, so the owner judges the sentence, not a score.

**Effort.** 2 days: the extraction job with cost cap (1), comparison rules per `answer_type` (0.5), fields and serializer (0.5). Needs ≥ 300 owner marks (FACTS-5) as the evaluation set before `verdict_auto` is shown to clients; until then internal only.

**Deps.** FACTS-1, FACTS-4, FACTS-5, H67 ledger.

**Risks.** Cost: small if a Haiku-class model is used: Anthropic's `claude-haiku-5-5` is $0.10 in / $0.50 out per MTok for prompts up to 100K tokens (claude-api skill, loaded 2 Dec 2026), i.e. about $0.00035 per answer at 1,500 in + 400 out (team-backend §4 estimate, 30 Nov 2026); the provider is the backend's choice; DeepSeek is out for client data (jury-feasibility B). Honesty: an extractor can be wrong; the owner's mark is the verdict, `verdict_auto` is a pre-fill and the error rate against the marks is published to the owner. Provider terms: extraction is our own processing of outputs we own (OpenAI: customer owns Output; Anthropic D.3 notice still applies to anything shown).

**Evidence.** Хакатон §3 table of minutes (1 Dec 2026); team-backend §4 extraction line; claude-api skill model table (2 Dec 2026); `method.md` marking rules.

**When.** January (after FACTS-5 has produced marks). Not December.

---

### FACTS-7. Chain branches: the same neutral facts across N places of one company

**What the backend builds.** A group of places and a bulk fact create. `air_place_groups {company_id, title}` and `air_places.air_place_group_id` (nullable); `POST /facts/bulk` with one `template_key` and a map of `expected_value` per place (from the chain's own table, typed or CSV-pasted by the client); `GET /fact_checkings?air_place_group_id=&template_key=` returns the matrix (place × model × latest round) without answer texts (`fields=summary`), texts on demand per check.

**Contract shape (draft).**
```
POST /api/air/v1/facts/bulk
{ "template_key": "closes_friday", "kind": "neutral",
  "items": [ { "air_place_id": 3, "expected_value": "23:00" }, { "air_place_id": 9, "expected_value": "22:30" } ] }
→ 201 { "created": [ { air_fact_id: 7, air_place_id: 3 }, { air_fact_id: 8, air_place_id: 9 } ],
        "rejected": [ { air_place_id: 12, error: "not_owner" } ] }

GET /api/air/v1/fact_checkings?air_place_group_id=2&template_key=closes_friday&fields=summary
→ [ { air_place_id: 3, air_fact_id: 7, air_llm_id: 1, round: 1, status: "rejected", stated_value: "22:00", expected_value: "23:00", served_model: "..." }, ... ]
```

**Unlocks.** 43:26 (branch check); H13 (+H21, H44) "10 branches, 4 neutral facts, one table branch × fact × quote, then a repeat", £390 + VAT (team's guess of what one person can approve); 43:34 partner export later.

**Value.** Money: H13 is the one idea where a company department, not a sole trader, pays; the jury scored it "go with changes" twice. Clients: a wrong address or "closed" visible across all places at once. Honesty: 16 answers per branch only count facts, nothing more (H13 risk, as written).

**Effort.** 1.5 days: group table and column (0.25), bulk route with per-item scoping (0.5), summary list without texts (0.5), tests (0.25).

**Deps.** FACTS-1, FACTS-2, FACTS-3; FACTS-6 for scale (otherwise 160 hand reads per 10 branches); J5 scoping test (a bulk route is a new foreign-id surface).

**Risks.** Legal: a chain's table of branch facts is business data; still a privacy notice and retention. Honesty: never a ranking of branches; show counts per branch with the sample size. Cost: 10 branches × 4 facts × 4 models × 2 repeats = 320 answers ≈ $18 (H13's own estimate, $0.057 per answer, 30 Nov 2026); the per-company cap (FACTS-3) must allow a paid group.

**Evidence.** H13 text (Хакатон theme 11, 1 Dec 2026); jury-feasibility E merge H13+H21+H44; jury-business §6 "One chain test".

**When.** January, after one chain is tested by hand ("5 филиалов одной сети по открытым данным, для себя", H13 first step).

---

### FACTS-8. Repeats and a control question: a verdict that is not luck

**What the backend builds.** Each round asks every neutral question `k` times per model (`air_facts.repeats`, default 2, max 4; `air_fact_checkings.repeat_index`), and each fact set includes one `control` template the owner expects AI to get right (`template_key: control_place_type`: "What kind of place is {place}?"), so that "every answer wrong" can be told from "AI does not know this place at all". The summary (FACTS-14) reports "stated correctly in X of Y answers, on A of B rounds" and never a percentage on a single answer.

**Contract shape (draft).**
```
POST /api/air/v1/facts  { "fact": { ..., "repeats": 2 } }
GET  /api/air/v1/fact_checkings?air_fact_id=7&round=1
→ [ { id, round: 1, repeat_index: 1, air_llm_id: 1, ... }, { id, round: 1, repeat_index: 2, air_llm_id: 1, ... }, ... ]
GET  /api/air/v1/facts/7/summary  → see FACTS-14 (includes control: { stated: "café", match: true })
```

**Unlocks.** H41 ("no fix, no money": needs a baseline ≥ 12 of 24 and a control fact, jury C); H2's refund line; the "named in X of Y answers, on A of B questions" wording of the report (jury C, Хакатон §3).

**Value.** Honesty: jury C showed H41's success rule "at most 1 of 24" passes by luck in 66 % of cases when the true error rate is 5 %; repeats and a control are the cheapest fix. Money: a refund rule we can defend.

**Effort.** 0.5 day on top of FACTS-3 (a loop and one column; the control template is a seed row).

**Deps.** FACTS-1, FACTS-2, FACTS-3; the cap of FACTS-3 counts repeats.

**Risks.** Cost: doubles the per-fact bill (4 models × 2 = 8 answers ≈ $0.14 from memory, estimate); still cents. Honesty: the control is about the place type, never a quality claim ("best desserts" facts are not checkable, strategy.md §Где разошлись item 4).

**Evidence.** jury-feasibility C (30 Nov–1 Dec 2026); Хакатон §3 "48, а не 40" and the unit-is-the-question note.

**When.** Week 3 with FACTS-3, or January.

---

### FACTS-9. Visibility guard: `internal | map | public` on questions and facts, with a CI test

**What the backend builds.** One column `visibility` on `air_questions` and `air_facts` (`internal` for client and report questions and all facts, `map` for the owner's geo questions, `public` only when №6/№12 exist). One rule in one place: nothing with `visibility != map` enters `/analytics_data` aggregates for landmarks, the nightly public snapshots (P-5), `GET /public/...` (H71) or `/ops/summary` city counts; nothing with `visibility != public` ever returns answer text without a JWT. A CI test creates a report place with 12 questions and 4 facts under a second company and asserts none of its rows appear in any map or public read. The plan already asks for this in words ("чтобы платные вопросы не попали в общие числа", Хакатон §4 row J4; `air_places` without an `air_points` row, context-data §6 step 4); this makes it a column and a test instead of a convention.

**Contract shape (draft).**
```
air_questions.visibility  string, default "internal"   ('internal' | 'map' | 'public')
air_facts.visibility      string, default "internal"
GET /api/air/v1/questions   → rows carry "visibility"
GET /api/air/v1/facts       → rows carry "visibility"
```
No new route; the frontends only read the field.

**Unlocks.** Every public idea (43:10–15, H72) without the fear that a client's paid questions move the London numbers; the £29 report's "separate company, no point on the map" rule becomes enforceable; J5's foreign-id test gets a sibling.

**Value.** Honesty and state: the map's fractions stay about London landmarks only; a BID or a journalist can be told the counting rule in one sentence. Money: lets the report run on the same backend without a parallel setup.

**Effort.** 0.3 day: two columns with defaults (0.25), the rule in the serializers and the aggregate job, one CI test. Smallest idea in the list; it belongs inside J4's day.

**Deps.** None. Pairs with J5 (week 1).

**Risks.** Honesty: the default must be `internal` so that a forgotten flag hides rather than publishes. Legal: a client's fact text never leaves the company scope (UK GDPR, defamation: "public = counts, no names", jury-feasibility B).

**Evidence.** Хакатон §4 row J4 (1 Dec 2026); context-data §6 step 4; jury-feasibility A.4 (a client point in `/points`, c171:571–580).

**When.** Week 2, inside FACTS-1's day.

---

### FACTS-10. Machine-readable confirmed facts: a JSON-LD endpoint and a paste-ready snippet

**What the backend builds.** For facts the owner has marked and chosen to publish (`air_facts.published: true`, `published_at`, explicit opt-in per fact), a token-addressed public file `GET /api/air/v1/public/facts/:place_token.json` in schema.org JSON-LD: the place as `LocalBusiness` (or its subtype from `air_categories`), `openingHoursSpecification` from `answer_type: time` facts, `telephone`, `url`, `dateModified`, and `additionalProperty` for free-text facts; plus a paste-ready HTML `<script type="application/ld+json">` block and an `llms.txt` section ("## Facts confirmed by the owner, dated") the owner adds to their own site. The backend serves the file; the owner's site is the place where AI crawlers actually look. No Google data in it (only owner-typed values). The place token is random, not the id.

**Contract shape (draft).**
```
PATCH /api/air/v1/facts/7   { "fact": { "published": true } }         (only kind: neutral and status approved marks)
GET   /api/air/v1/places/3/machine_facts
→ { "public_url": "/api/air/v1/public/facts/8f1672c6.json",
    "jsonld": { "@context": "https://schema.org", "@type": "CafeOrCoffeeShop", "name": "...", "url": "...",
                "telephone": "...", "openingHoursSpecification": [ { "@type": "OpeningHoursSpecification",
                "dayOfWeek": "Friday", "opens": "08:00", "closes": "23:00" } ], "dateModified": "2026-12-02" },
    "llms_txt_section": "## Facts confirmed by the owner (2 Dec 2026)\n- Closes 23:00 on Fridays\n- ..." }
GET   /api/air/v1/public/facts/8f1672c6.json   (no JWT, no cookies set, Cache-Control public, max-age 1 day)
```

**Unlocks.** 43:41 (facts for machines); H49 (+H25) "one place to fix"; H78 later (an agent reading our feed); the "three paste-ready fixes" of the report (Хакатон §3 item 5) become one block the owner pastes.

**Value.** Clients: one place to correct hours and phone, dated. Press and state: a small-business "facts the owner stands behind" format is a story and a standard anyone can adopt. Honesty: we can say "this is what the owner confirmed on this date", nothing about what AI will do with it.

**Effort.** 1.5 days: `published` fields (0.25), JSON-LD builder per `answer_type` (0.5), public route without cookies and with a token (0.5, needs H71's cookie-free namespace or its own exception), tests (0.25).

**Deps.** FACTS-1, FACTS-5 (only marked facts), H71 cookie-free namespace (or a documented exception for this one path). Owner opt-in per place and per fact.

**Risks.** Honesty: **we cannot promise that any assistant reads it.** schema.org defines `OpeningHoursSpecification` (`dayOfWeek`, `opens`, `closes`, `validFrom`, `validThrough`) on `Place` (read 2 Dec 2026); Google documents `openingHoursSpecification`, `telephone`, `url` as recommended LocalBusiness properties for Google Search (read 2 Dec 2026), which says nothing about ChatGPT or Claude; llmstxt.org reports thousands of sites and that OpenAI, Anthropic and Gemini publish `llms.txt` for their own docs, but makes no claim that their agents consume such files (read 2 Dec 2026). OpenAI's and Anthropic's crawler pages describe fetching pages for user questions and search (OAI-SearchBot "is used to surface websites in search results in ChatGPT's search features"; Claude-User "fetches pages when a Claude user asks a question"), not structured-data parsing (both read 2 Dec 2026). So the page says "readable by machines, dated"; H49's own first step applies: 3 places, 30 days, look at the logs for bots. Legal: publishing is the owner's choice per fact; a phone number on a sole trader's listing is personal data they publish about themselves; allergens never (H49 risk). Provider terms: none (our own data).

**Evidence.** https://schema.org/OpeningHoursSpecification (2 Dec 2026); https://developers.google.com/search/docs/appearance/structured-data/local-business (2 Dec 2026); https://llmstxt.org/ v2.1 (2 Dec 2026); https://developers.openai.com/api/docs/bots (2 Dec 2026); https://support.claude.com/en/articles/8896518 (2 Dec 2026); H49 text (1 Dec 2026).

**When.** January (jury: "later" twice). The paste-ready JSON-LD block alone could be a frontend-only first step from the owner's typed facts, without the backend; the endpoint and `published` flag are the backend part.

---

### FACTS-11. Schedule and "answers are waiting": a reason to come back

**What the backend builds.** `air_facts.recheck_every_days` (null | 30 | 90), `next_recheck_on`, `valid_from` / `valid_to` for seasonal facts (Christmas hours, 14 Feb, summer: H3/H18/H76); a nightly job that runs due rechecks within the cap (FACTS-3) and the ledger (H67); `air_notification_prefs {company_id, email, consent_at, consent_text, kind: "account" | "marketing", unsubscribed_at}`; one e-mail "2 answers are waiting for your mark" per week at most, only when something arrived or changed, with an unsubscribe link (signed token). The weekly digest of H73 can ride the same table.

**Contract shape (draft).**
```
PATCH /api/air/v1/facts/7   { "fact": { "recheck_every_days": 30, "valid_from": "2026-12-15", "valid_to": "2027-01-04" } }
GET   /api/air/v1/notification_prefs   → { email, consent_at, kind, unsubscribed_at }
PATCH /api/air/v1/notification_prefs   { "email": "...", "kind": "account", "consent": true }
```
E-mail content: counts and a link; no answer text in the mail.

**Unlocks.** F-5 (strategy.md ask 5); 43:32 (Monday e-mail), 43:33 (one fact a week, later); 43:23 (seasonal checks); H73 (+H16) "one message to the owner on Monday"; H3/H18/H76 holiday hours.

**Value.** Money: the second month (jury-business §7: "Nobody wrote what month 2 contains for a cafe"; Хакатон §3: 4 free Mondays after the report, then the £79 plan, a proposal). Clients: "the panel they will not open, the letter they will read" (H73).

**Effort.** 1 day for the schedule and prefs (one job 0.5, two migrations 0.25, one route 0.25) plus H73's own 1 day for the digest text.

**Deps.** FACTS-3 (recheck), H67 (cap), FACTS-4 (status, so "waiting" is true).

**Risks.** Legal (PECR): an e-mail about the owner's own account activity is a service message; anything that sells is marketing and needs consent for sole traders and most partnerships (ICO pages checked 30 Nov 2026, jury-feasibility B); consent text and time stored, unsubscribe in every mail; no WhatsApp marketing. Honesty: "no sure change: say so" (H73); on small numbers noise looks like growth. Cost: the schedule multiplies rechecks; the cap rules.

**Evidence.** strategy.md ask 5 (1 Dec 2026); H73 and H76 texts; jury-feasibility B PECR lines; team-backend §7 "No cold email automation".

**When.** Slack days 21–23 Dec for the fields (the plan puts H73 there); the job in January.

---

### FACTS-12. Hygiene that makes a mark trustworthy: filters, soft delete, `own`, 422

**What the backend builds.** The small shapes behind the open rests of q:125, 128, 129, 131, 138: `GET /fact_checkings?air_fact_id=&round=&status=&air_llm_id=` (today the page reads every answer ever given about every fact, c171:354–488, no params documented); `DELETE /facts/:id` soft-deletes (`deleted_at`) and keeps checks and marks (a deleted fact's history is still evidence for the owner's own report); `own` on facts (`user_id` equals the caller, or `user_id null` with an explicit `editable: true|false` for superadmin facts); foreign fact or check → `404` or `422 {error}` and never `401/403`; `"comment": null` clears; a mark never touches `air_facts.updated_at`; `asked_text` on the check (FACTS-4) so the frontend can drop its `created_at < fact.updated_at` heuristic.

**Contract shape (draft).**
```
GET    /api/air/v1/fact_checkings?air_fact_id=7&status=received&air_llm_id=1
DELETE /api/air/v1/facts/7   → 204; GET /facts/7 → 404; GET /fact_checkings?air_fact_id=7&include_deleted=1 (owner only)
GET    /api/air/v1/facts     → rows carry "own": true|false, "editable": true|false, "deleted_at": null
PATCH  /api/air/v1/fact_checkings/41  { "comment": null }  → comment cleared
```

**Unlocks.** 43:19 ("answered before your last edit" becomes a fact, not a guess); every facts-page state; cost of the page (one fact's checks instead of all).

**Value.** Honesty: the page shows exactly what was asked and when. Clients: a deleted fact does not erase the proof they paid for. Cost: fewer bytes per page load as checks grow (facts × models × rounds).

**Effort.** 0.5 day: filters (0.25), soft delete and `own` (0.25). No new tables.

**Deps.** None.

**Risks.** None legal; the 401/403 rule matters because both frontends sign out on those (q:108, q:138).

**Evidence.** q:125, q:128, q:129, q:131 (30 Nov 2026), q:138 (1 Dec 2026); c171:354–488; mock `server.js` header lines 207–235 (the mock's current guesses, not the live server).

**When.** Week 1 remainder or week 2; fits beside FACTS-1.

---

### FACTS-13. Site evidence for a fact: the owner's own page, quoted and dated

**What the backend builds.** When the owner adds a neutral fact, the backend reads the owner's own `website_url` (already done for `web_offerings`, q:98 answer 11 Nov 2026; owner 14 Nov 2026: the backend does read sites), finds the sentence that supports or contradicts `expected_value`, and stores `air_fact_evidence {air_fact_id, url, quote, quote_context, read_at, status: found | not_found | site_unreadable}`. The report's table then has three columns from the backend: owner said / site says / each assistant said. Only the client's own site, robots.txt respected, nothing from third parties or booking platforms.

**Contract shape (draft).**
```
GET /api/air/v1/facts/7
→ { ..., "site_evidence": { "url": "https://example.test/visit", "quote": "Fri 8am–11pm",
        "quote_context": "…Opening hours: Mon–Thu 8am–10pm, Fri 8am–11pm…", "read_at": "2026-12-02T10:12:00Z", "status": "found" } }
POST /api/air/v1/facts/7/reread_site   → 202  (cap: 1 per day per place)
```

**Unlocks.** Report item 2 (Хакатон §3: "что сказал хозяин, что на его сайте, что сказал каждый помощник, дата, ссылка"); 43:17 ("here is the page with the old phone") in its honest form: our own evidence is the client's page, not a guessed source; site-check findings get a home (context-data §6 step 9 "optionally store the three findings").

**Value.** Clients: the most common fix is on their own site, and the quote shows it. Honesty: when the site itself is wrong, the owner sees it before blaming the AI (method.md: "The page itself can be out of date"). Money: cuts the report's hand work.

**Effort.** 1 day: reuse the site reader (0.25), an extraction step with a cap (0.5), table and serializer (0.25).

**Deps.** FACTS-1; the existing site reader; H67 ledger for the extraction cost.

**Risks.** Legal: only the client's own site; `quote_context` holds a short window, not the page (the access method stores text around each quote because a page hash changes on every load, `Коротко.md` 2 Dec 2026). Honesty: a quote found is not proof the AI read it (H74 risk). Cost: one read per fact plus one per `reread_site`, capped.

**Evidence.** q:98 answer (11 Nov 2026) and owner 14 Nov 2026 (context-asked.md §1 row 106); Хакатон §3 item 2; `docs/access-test-2026-12/Коротко.md` on fingerprints (2 Dec 2026).

**When.** January.

---

### FACTS-14. Before/after summary per fact, with a model-change flag

**What the backend builds.** `GET /facts/:id/summary`: per model and per round, counts without texts: `answers`, `failed`, `match`, `mismatch`, `not_stated` (from owner marks when present, else `verdict_auto` labelled as such), `served_models[]`, and `model_changed: true` when the served model differs between the rounds compared, so the frontend can print "before → after cannot be compared: the model changed on 11 Dec" instead of a false improvement. A `k_repeats` and `rounds` field so every fraction carries its denominator.

**Contract shape (draft).**
```
GET /api/air/v1/facts/7/summary
→ { "air_fact_id": 7, "kind": "neutral", "expected_value": "23:00", "rounds": 2, "repeats": 2,
    "by_round": [
      { "round": 1, "asked_at": "2026-12-08", "by_llm": [
          { "air_llm_id": 1, "served_models": ["gpt-5-2025-08-07"], "answers": 2, "failed": 0, "match": 0, "mismatch": 2, "not_stated": 0, "verdict_source": "owner" } ] },
      { "round": 2, "asked_at": "2027-01-08", "by_llm": [
          { "air_llm_id": 1, "served_models": ["gpt-6.1-sol"], "answers": 2, "failed": 0, "match": 2, "mismatch": 0, "not_stated": 0, "verdict_source": "auto" } ] } ],
    "model_changed": true }
```

**Unlocks.** 43:19 (было → стало), 43:22 (model change as a line), H2's "через 30 дней спрашиваем снова", H41 refund rule, H58 window card text; keeps the facts page from loading every answer text to draw one line.

**Value.** Honesty: jury C: "Before/after across a model change is void (gpt-5 on 11 Dec)"; this makes the void visible by contract. Money: the £49 refund rule can be checked by the owner on the page. Cost: one small call instead of all texts.

**Effort.** 0.5 day: one read route over existing rows, scoping test.

**Deps.** FACTS-3, FACTS-4, FACTS-5 (marks) or FACTS-6 (auto verdicts); FACTS-8 for `repeats`.

**Risks.** Honesty: with `verdict_source: "auto"` the summary must say so; never percentages on fewer than the full round. None legal.

**Evidence.** jury-feasibility C (30 Nov–1 Dec 2026); H66 text; OpenAI shutdown dates verified 30 Nov 2026.

**When.** Week 3 if FACTS-3 ships in December; otherwise January.

---

## 3. What fits December, honestly

The plan already books 9.6 of 10.5 days (Хакатон §4). The facts share in it is J4 (1 day, week 2) and H70 (0.5 day, week 2), plus the status fields inside H65 (week 1). So without displacing anything:

| December | Idea | Days | Note |
|---|---|---|---|
| Week 1 (3–4 Dec) | FACTS-4 (inside H65) | 0.5 | status incl. `failed`, `served_model`, `asked_text` on checks |
| Week 2 (7–11 Dec) | FACTS-1 + FACTS-9 (= J4) | 1 + 0.3 | waits for owner decision §6.5 |
| Week 2 | FACTS-2 business set (= H70) | 0.5 | access rows in January |
| Week 2 or 3 | FACTS-12 | 0.5 | from the 0.9 unplanned day |
| Week 3, only if H2 is a December offer | FACTS-3 (+FACTS-8, FACTS-14) | 1 + 0.5 + 0.5 | displaces H77 or H73 unless H68 is not built |
| Slack 21–23 Dec | FACTS-11 fields | 1 | the plan's H73 slot |
| January | FACTS-5, FACTS-6, FACTS-7, FACTS-10, FACTS-13, FACTS-11 job | 1 + 2 + 1.5 + 1.5 + 1 + 0.5 | in this order: marks before the extractor, extractor before branches |

Total of the fourteen: about 12.3 backend days; December holds about 2.8–4.8 of them depending on the H2 decision.

**Order of dependence.** FACTS-4 → FACTS-1 (+FACTS-9, FACTS-2) → FACTS-12 → FACTS-3 (+FACTS-8) → FACTS-5 → FACTS-14 → FACTS-6 → FACTS-7, FACTS-13, FACTS-10, FACTS-11.

## 4. What these ideas do not promise

- That any assistant "knows", "remembers" or "will tell customers" the owner's fact: a neutral question measures what the model states when asked, on that date, with that model (strategy.md "Чего не обещаем").
- That a fix on the owner's site changes AI answers; we measure before and after and say when the model changed (FACTS-14).
- That machine-readable facts are read by any assistant (FACTS-10 risks).
- Percentages or scores from a single answer; counts with denominators only (jury C).
- Anything public about a named venue's wrong answers: counts without names, private reports to the owner only (jury-feasibility B, defamation).

## 5. Not verified (say so wherever used)

- Whether web search is on in the nightly runs and whether `response_json` holds URLs (H74 pending).
- Any price or margin: £49 (H2), £29 (owner decision §6.2), £390 (H13 guess), $0.057 per answer (jury-business 3.12) are proposals and estimates, not sales.
- The cause of gpt-5 and grok empty answers (reasoning-token hypothesis).
- Whether OpenAI's or Anthropic's assistants parse schema.org or `llms.txt` (their pages describe fetching and search indexing, not structured-data use).
- The October cross-company leak (recorded in the hackathon doc, not reproduced by us).
- Anthropic and OpenAI web-search prices quoted from team-backend-december.md (seen 30 Nov 2026), not re-checked today; Haiku 5.5 and Opus 5.5 prices and the `max_tokens` behaviour were confirmed via the claude-api skill on 2 Dec 2026.
- VAT registration status; Stripe refund fees.
- xAI terms (403), DeepSeek transfer position, Gemini grounding terms (lawyer).

## Sources

**Local files (read 2 Dec 2026, all under `/Users/hereiam/dev/AICONNECT/`):**
- `ai-connect/zeroeight-api-air-v1-contract-1.7.1-202611301500.txt` (30 Nov 2026): c171:39–55, 204–216, 280–283, 321–323, 354–510.
- `docs/backend-questions-1.5.0.md` (to 1 Dec 2026): questions 123–138, answers of 30 Nov 2026.
- `docs/design-facts-55-49/strategy.md` (1 Dec 2026).
- `docs/hackathon-2026-12-01/Хакатон-2026-12-01.md` (1 Dec 2026): §3, §4, §5, §6, H2, H13, H41, H42, H49, H58, H70, H73, H78.
- `docs/hackathon-2026-12-01/team-backend-december.md`, `jury-feasibility.md`, `jury-business.md` (30 Nov–1 Dec 2026).
- `docs/hackathon-backend-2026-12-02/context-asked.md`, `context-contract.md`, `context-data.md`, `input-43-ideas-after-backend.md` (2 Dec 2026).
- `docs/access-test-2026-12/questions.csv`, `method.md`, `Коротко.md`, `pilot.md` (1–2 Dec 2026).
- `london/docs/L-2-spec.md` §10, `london/docs/L-2e-spec.md` §10, §12; `london/README.md` "Known gaps" (2 Dec 2026).
- `docs/schema.md` (Oct 2026), `docs/competitors.md` (Oct 2026).
- `mock/server.js` header lines 207–245 (shapes only, not edited).
- `claude-api` skill, loaded 2 Dec 2026: model ids and prices (`claude-haiku-5-5` $0.10 / $0.50 per MTok up to 100K-token prompts; `claude-opus-5-5` $4 / $20), `max_tokens` required, thinking cannot be disabled on Opus 5.5.

**Web (generic queries, no company or owner names), read 2 Dec 2026:**
- https://schema.org/OpeningHoursSpecification — properties `dayOfWeek`, `opens`, `closes`, `validFrom`, `validThrough`; used by `Place.openingHoursSpecification` and `specialOpeningHoursSpecification`.
- https://developers.google.com/search/docs/appearance/structured-data/local-business — `openingHoursSpecification`, `telephone`, `url` recommended; `address` required; examples in JSON-LD; for Google Search only.
- https://llmstxt.org/ — v2.1 of the proposal (first published 3 Sep 2024 by Jeremy Howard); "thousands of sites publish an llms.txt file"; labs publish them for their own docs; no claim that agents consume them.
- https://developers.openai.com/api/docs/bots — OAI-SearchBot "is used to surface websites in search results in ChatGPT's search features"; ChatGPT-User fetches on user request; GPTBot for training; robots.txt per crawler.
- https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler — ClaudeBot (training), Claude-User (fetch on a user's question), Claude-SearchBot (search index); robots.txt control.
- Web search "schema.org LocalBusiness openingHoursSpecification structured data AI assistants read JSON-LD 2026" (2 Dec 2026): only vendor claims (Semrush) about AI reading structured data; treated as not verified.
