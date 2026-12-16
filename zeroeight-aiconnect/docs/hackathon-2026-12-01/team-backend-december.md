# Team backend-december: what the backend can do in December 2026

Written in the night of 30 Nov to 1 Dec 2026. Sizes are estimates in backend days. Prices were seen on 30 Nov 2026 unless another date is given. Sources are in section 8.

## 0. The five things to know

1. **OpenAI switches off `gpt-5` on 11 December 2026** (notice 11 Jun 2026; the row names `gpt-5` and `gpt-5-2025-08-07`). `gpt-4o` snapshots go on **14 January 2027**. Both models are in our `/llms` list (project memory, 24 Nov: gpt-4o, claude-opus-5-5, deepseek-flash, grok-4.7, gpt-5). If nothing is done, one of five models goes silent in eleven days and the second in six weeks. The alias `gpt-4o` is not named in the table, only its snapshots; treat it as going too, not verified.
2. **Claude: `max_tokens` is required by the Messages API.** That is the production error. Opus 5.5 always thinks and thinking counts inside `max_tokens`, so a small value (for example 1024) swaps the 400 for cut or empty answers. Start at 16,000. `temperature`, `top_p`, `top_k` at non-default values also give a 400 on this model.
3. **Empty gpt-5 answers have a documented likely cause:** reasoning tokens use up `max_output_tokens` and the response is `incomplete` before any visible text. OpenAI says to reserve at least 25,000 tokens at first. This is a hypothesis for our rows until `response_json` is read (answer 146976 is `null`, so read `error_text` there; the 20 Nov row is `""`, so read `response_json`). grok-4.7 reasons at effort `high` by default; same suspicion, not verified.
4. **Running all five models every night with web search does not fit the map budget.** Estimate: about $7.56 a night, $227 a month, against the TZ limits of $30 (Start) and $130 (Growth). Without search about $2.44 a night, $73 a month.
5. **One paid report costs us about $4 (about £3.10)** with web search, 96 answers. At £29 including VAT the estimated margin is about £20. The model cost is not the obstacle; the missing piece is order + payment + job + link.

## 1. Capacity

- England bank holidays: 25 Dec, 28 Dec (substitute), 1 Jan.
- Build window 1–18 Dec = 14 working days. Support and interruptions take about a quarter, so plan about **10.5 days** of work. 21–23 Dec = slack and fixes only. Freeze from Wed 23 Dec to Mon 4 Jan: nightly runs on, no deploys.

## 2. The plan

| When | Must | Should | Could |
|---|---|---|---|
| **Week 1: Tue 1 – Fri 4 Dec** "every model answers, we know what it costs" | Provider fixes + failure flag (2) · model migration and `served_model` (1) · run ledger and hard cap (1) · concierge Payment Link live (founder, 0 backend) | — | — |
| **Week 2: Mon 7 – Fri 11 Dec** "first money" | overlap nights 4–10 Dec, switch by Thu 10 Dec · UK English prompts (0.5) · order + Stripe webhook + report job + private link (3) | — | season windows on questions (0.5) |
| **Week 3: Mon 14 – Fri 18 Dec** "something public and something that returns" | cookie-free public namespace (0.5) | numbers-only public snapshots (2) · FSA weekly copy (0.5) | role flag (0.5) |
| **Slack: Mon 21 – Wed 23 Dec** | fixes only | Monday email (1) · CSV and print export (0.5) | sources backfill (1) |
| **January, first** | gpt-4o gone by 14 Jan | sources backfill, quote moderation (№12) | partner view (2), MCP server (1.5), ask-near-me demand (1) |

Must = 8 days. Must + the first two Should = 10.5 days, exactly the capacity. Everything else is honest overflow.

Rule for cuts: if week 1 slips, drop the public snapshots, not the paid report; the paid report can be run by hand (founder sends the link) as long as the models answer.

### Dependencies
Provider fixes → run ledger → report job. Cookie-free namespace → public snapshots. `served_model` → honest before/after. The frontend waits on nothing for weeks 1–2 except the report JSON shape (freeze it Fri 4 Dec).

## 3. Contract proposal for the frontend (call it 1.8.0)

- `responses[]`: add `status` (`ok` / `failed` / `incomplete` / `pending`), `error_code` (short, no provider text), `extracted`, `requested_model`, `served_model`, `web_search`. Closes B-3, B-15, B-20, №9 and question 127 (production rows).
- `llms[]`: add `label`, `active`, `retires_on`, `replaced_by`.
- `GET /questions?air_point_id=` and `GET /responses?air_question_id=&from=&to=` (№4, B-8, question 102): the list grows every night; every L-2 click pays for it.
- `POST /api/air/v1/public/orders` {maps_url, name, postcode, air_category_id, email, website_url?, agreed_terms} → {checkout_url}. `POST /api/air/v1/public/stripe_events` (webhook). `GET /api/air/v1/public/reports/:token` → report JSON or `{status:"preparing"}`.
- `GET /api/air/v1/public/map/anchors.json`, `/anchors/:id.json`: nightly static files, numbers and place names, no answer text.
- `GET /api/air/v1/ops/summary` (role-gated): empty answers by model and question, unanalysed answers, cost this month (B-19).
- `air_jwt` claim `role: owner | client | partner` (B-18).
- `/districts[].gss_code` (B-16), `/points[].slug`, `/llms[].code` (B-13): one migration together, before any public link exists.

## 4. Model prices and the arithmetic

USD per 1M tokens, standard tier:

| Model | Input | Output | Web search | Notes |
|---|---|---|---|---|
| claude-opus-5-5 | 4.00 | 20.00 | $10 / 1k searches | batch −50% tokens; search allowed in batch at full price; retirement not sooner than 22 Sep 2027 |
| claude-sonnet-5-5 | 2.00 | 10.00 | $10 / 1k | half the Opus price |
| claude-haiku-5-5 | 0.10 | 0.50 | $10 / 1k | prompts up to 100k tokens; good for extraction |
| gpt-5 | 1.25 | 10.00 | $10 / 1k | off on 11 Dec 2026 |
| gpt-4o | 2.50 | 10.00 | $25 / 1k (preview tool, non-reasoning; content tokens free) | snapshots off on 14 Jan 2027 |
| gpt-5.6-luna | 0.20 | 1.20 | $10 / 1k | default for free ChatGPT users since Aug 2026 |
| gpt-6-luna | 0.10 | 0.50 | $10 / 1k | OpenAI's suggested replacement for gpt-4o |
| gpt-6.1-sol | 2.00 | 10.00 | $10 / 1k | OpenAI's suggested replacement for gpt-5 |
| grok-4.7 | 2.00 | 6.00 | $5 / 1k | batch −20% tokens |
| deepseek-flash | 0.30 peak / 0.15 off-peak | 1.20 / 0.60 | in-call search billed as tokens since 18 Nov 2026 | peak = 01:00–04:00 and 06:00–10:00 UTC, Mon–Fri |
| Gemini 3.6 / 3.8 Flash | 0.75 (1.50 from 1 Jan 2027) | 3.75 (7.50) | 5,000 free a month, then $14 / 1k queries | not connected; keep off the public map until the lawyer answers |

**Assumptions (estimates, replace with real usage after 100 answers):** prompt 300 tokens (Claude 390, new tokenizer +30%); visible answer 700 tokens (Claude 900). The contract samples are 349–7,146 characters, median 1,506. Thinking: gpt-5 1,500, grok 1,000, Opus 500, luna 800, deepseek 300. With search: +10,000 input tokens and 2 searches (gpt-4o: 1 preview call).

Per answer:

| | gpt-4o | Opus 5.5 | deepseek (peak) | grok-4.7 | gpt-5 | sum of 5 |
|---|---|---|---|---|---|---|
| From memory | $0.0077 | $0.0296 | $0.0013 | $0.0108 | $0.0224 | **$0.0718** |
| With search | $0.0328 | $0.0896 | $0.0043 | $0.0408 | $0.0549 | **$0.2223** |

Worked cell, Opus with search: 10,390 × $4/1M = $0.0416; 1,400 × $20/1M = $0.0280; 2 searches × $0.01 = $0.02; total $0.0896.

**One nightly run** = 34 active questions × 5 models = 170 answers.
- From memory: 34 × $0.0718 = **$2.44**; × 30 = $73.
- With search: 34 × $0.2223 = **$7.56**; × 30 = $227.
- After migration, 4 models (luna, Opus, grok, deepseek) with search: 34 × $0.1585 = $5.39; × 30 = $162. Twice a week (8.7 runs): **$47**.
- The same with batch (OpenAI and Anthropic −50% tokens, grok −20%, deepseek off-peak): $3.86 a run; twice a week **$34 a month**; nightly $116. Not verified whether OpenAI's web search works in its Batch API.
- Extraction on Haiku 5.5: 1,500 in + 400 out = $0.00035 × 170 = $0.06 a night.

If all 76 questions are switched on, multiply by 76/34 = 2.24.

**Is search on?** TZ decision 19 says on for all models; the 14 Nov hackathon said AI check answers from memory. The contract does not show it. Ask the backend; the answer triples the bill and decides whether sources (№14) are legally needed.

**One paid report:** 12 questions × 2 repeats × 4 models = 96 answers.
- With search: 24 × $0.1585 = $3.80; extraction 96 × $0.00035 = $0.03; write-up on Opus 5.5 (30k in, 4k out) = $0.20. Total **$4.04 = £3.10** at $1.304 per £ (30 Nov, mid-market).
- From memory: 24 × $0.0435 = $1.04 + $0.24 = **$1.28 = £0.98**.
- £29 charged including VAT: ex VAT £24.17; Stripe UK card 1.5% + 20p = £0.64; model cost £3.10; left **about £20.40** before anyone's time. £20 incl. VAT leaves about £13. If not VAT-registered: £29 leaves about £25.30. Registration status not checked; the site quotes prices "+ VAT".

## 5. Report by link: the legal shape

Google's terms (opened tonight): no copying and saving business names, addresses or reviews; no content created from Maps content; no using Maps content to test or validate AI models; no use with or near a non-Google map; no listings or directory service. A place ID may be stored for good.

So the product cannot be "we read your Google profile and grade AI against it". It can be:
1. The buyer pastes the link. We use it as the buyer's own pointer. Resolve to a place ID (Text Search IDs-only is free) and store only the ID.
2. The buyer types or confirms name, postcode, type, hours, site, 3 things they are known for. **These are the facts we check AI against.** They come from the owner.
3. Extra honest sources: the business's own site (site-check) and the FSA register (free, no key, updated daily; licence wording not found tonight).
4. If a Google fact is ever shown, fetch it live, attribute it, keep it away from our own map. Simplest: never show it.

Consumer law: the buyer may be a sole trader (a business buyer), but a checkbox "I buy for my business" plus the digital-content consent (start now, right to cancel ends) costs nothing. Get it checked by the lawyer.

## 6. Ideas (14)

Full text is in the structured result; short list: 1 All five models answer again · 2 The night gpt-5 was switched off · 3 Every night has a price tag and a ceiling · 4 Report by link: order, pay, private page · 5 The £0-backend pilot · 6 British English end to end · 7 Cookie-free public namespace · 8 Numbers-only public London · 9 Monday email that only speaks when it is sure · 10 Who AI reads: sources backfill · 11 Save London's food register every week · 12 Seasonal question windows · 13 Hand-over pack: private link, CSV, partner role · 14 Ask your own AI: a read-only MCP server (bold).

## 7. What NOT to do in December

- **No Gemini on the public map** and no new provider at all before the four we have answer reliably. (The 14 Nov list wants Gemini and Copilot: right, but January.)
- **No public answer texts.** №12 (quote moderation) and №14 (sources) are not built. Anthropic: citations must be included when outputs are shown directly to users. OpenAI: inline citations must be clickable and visible. Numbers and names only.
- **No admin CRUD for 50 landmarks (№5)** — the founder loads CSV through Active Admin.
- **No switching on the 42 paused questions** until the run ledger shows the real price.
- **No subscription billing, plans, proration.** One price, one payment, refunds by hand in Stripe.
- **No live "ask AI" button for anonymous visitors.** It is an open wallet.
- **No silent model swap.** A new model under an old label makes every chart dishonest.
- **No retry that overwrites a row.** Keep the failed row, add a new one with `retry_of`.
- **No deploys 23 Dec – 4 Jan.**
- **No address scraping or cold email automation.** PECR treats sole traders and some partnerships as individuals.
- **No places on the map from Google geocoding** (terms: no use with a non-Google map).

## 8. Sources (seen 30 Nov 2026)

- OpenAI deprecations: https://developers.openai.com/api/docs/deprecations (raw page text checked)
- OpenAI prices: https://developers.openai.com/api/docs/pricing · reasoning: https://developers.openai.com/api/docs/guides/reasoning · web search citations: https://developers.openai.com/api/docs/guides/tools-web-search · batch: https://developers.openai.com/api/docs/guides/batch
- Anthropic prices: https://platform.claude.com/docs/en/about-claude/pricing · Messages API: https://platform.claude.com/docs/en/api/messages/create · web search: https://platform.claude.com/docs/en/agents-and-tools/tool-use/web-search-tool · retirements: https://platform.claude.com/docs/en/about-claude/model-deprecations
- xAI: https://docs.grok.com/docs/pricing · https://docs.grok.com/docs/models · https://docs.grok.com/docs/models/grok-4.7
- DeepSeek: https://api-docs.deepseek.com/quick_start/pricing
- Gemini: https://aistudio.google.com/docs/pricing
- ChatGPT free default: https://thenextweb.com/news/chatgpt-free-unlimited-text-chats-gpt-5-6-luna-default (6 Aug 2026)
- Stripe UK fees: https://stripe.com/gb/pricing · Payment Links custom fields: https://docs.stripe.com/payment-links/customize · webhooks: https://docs.stripe.com/webhooks
- Google Maps terms: https://cloud.google.com/maps-platform/terms (raw text checked, 3.2.3) · Places policies: https://developers.google.com/maps/documentation/places/web-service/policies · Places prices: https://developers.google.com/maps/billing-and-pricing/pricing
- ICO exceptions: https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guidance-on-the-use-of-storage-and-access-technologies/what-are-the-exceptions/ · B2B marketing: https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/business-to-business-marketing/
- FSA API: https://api.ratings.food.gov.uk/help · open data: https://ratings.food.gov.uk/open-data/
- Digital content cancellation: https://www.legislation.gov.uk/uksi/2013/3134/regulation/37 (search result)
- Bank holidays: https://www.gov.uk/bank-holidays · VAT threshold: https://www.gov.uk/vat-registration/when-to-register · rate: https://www.keycurrency.co.uk/convert-gbp-to-usd/
- One-off audit prices elsewhere (search result, USD): https://apify.com/nativefoundation-inc/daci-actor ($15 a run) · https://metricusapp.com/pricing/ ($499, per the search result) · https://www.pixelmojo.io/answers/how-much-does-an-ai-visibility-audit-cost

## 9. Project sources read

- /Users/hereiam/dev/AICONNECT/ai-connect/zeroeight-api-air-v1-contract-1.7.1-202611301500.txt
- /Users/hereiam/dev/AICONNECT/docs/backend-questions-1.5.0.md
- /Users/hereiam/dev/AICONNECT/ai-connect/London-Through-AI-Eyes-TZ.md (§12, §15, budget)
- /Users/hereiam/dev/AICONNECT/london/docs/L-1-spec.md §10, L-2-spec.md §10, L-2c-spec.md §12
- /Users/hereiam/dev/AICONNECT/london/docs/ideas-hackathon-2026-11-21.md, docs/hackathon-ideas-2026-11-14.md, docs/competitors.md
- /Users/hereiam/dev/AICONNECT/london-data/2026-11-28/README.md
