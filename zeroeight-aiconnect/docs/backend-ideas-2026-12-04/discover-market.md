# Discover: market, money and press. What the backend must collect (4 Dec 2026)

Scope: what AI-visibility tools sell in 2026, what small businesses pay for, and what journalists and councils publish from data. Each of these is turned into backend work that we can then build on the frontend.
Rules kept: web queries were generic (no owner, company, product or client names). Every external claim has a URL and the date the page shows. Pages were read on 4 Dec 2026 unless a line says otherwise. "Search result only" means the page itself would not open (403/451/404), so the claim rests on a search snippet and is **not verified**. Claims about our contract use c171:NNN. Claims about our files use path:line. I did not contact anyone or open a live stand. Prices are as shown on the pages. Nothing here was bought or tested.

## 0. Коротко для владельца (по-русски)

1. **«ИИ назвал / не назвал» уже бесплатен.** Так работают HotelGEOChecker (Triptease: 4 ассистента, отчёт за 5–10 минут) и бесплатный чекер BrightLocal (5 вопросов, один ИИ). Платят за то, что лежит под этим статусом: **источники** (какие сайты прочитал ИИ), **история** (стабильно ли место называют), **неверные факты** и **человек, который чинит**.
2. **Боль малого бизнеса в Великобритании — неверные факты.** Опрос Британской торговой палаты для VistaPrint (1 100 фирм, 24.11.2026): 47 % из тех, кто проверял ответы ИИ, нашли ошибки. Что-то сделали только 9 %, а 53 % ничего делать не собираются. Отсюда спрос на услугу «сделаем за вас», а не на ещё одну панель.
3. **Ответы ИИ «прыгают».** Это измерено. BrightLocal (16.09.2026, 200 тыс. запросов) показал, что повторные прогоны совпадают всего на 20–33 %. Наша подача «назвал в k из n ночей» честнее, чем единый балл 0–100 у конкурентов, и подкреплена их же исследованием. Бэкенду для этого нужны прогоны, статусы и счёт «устойчивости».
4. **Для бэкенда из этого прямо следуют деньги.** Перечисляю по порядку.
   - Нейтральный вопрос о факте и вердикт «было → стало» (K-22, K-29, K-30).
   - Источники ответа с типом: свой сайт, Google, OTA, отзывы, пресса (K-42 плюс новое поле `source_class`).
   - Устойчивость по ночам (новое: N2).
   - «Кого назвали вместо вас» по алфавиту, с n (уже есть в K-41).
   - **Новое: «мини-сетка якорей».** Один вопрос задаётся от 3–5 наших открытых точек рядом с заведением: станция, улица, ориентир. Это честная версия гео-сеток Local Falcon и BrightLocal, без подделки GPS.
5. **Для прессы самое срочное — смена модели 11.12.2026.** Чтобы рассказать, как изменился «Лондон ChatGPT» за одну ночь, нужно **сейчас** заморозить корзину вопросов и прогнать её одинаково до и после смены (K-8, K-9, K-97). Оговорка: у gpt-5 были пустые ответы (Список-для-бэкенда.md:9), так что сначала надо посчитать статусы. Второй шанс — снимки gpt-4o, их выключают 14.01.2027.
6. **Похожие сюжеты в прессе уже выходили.**
   - Оксфордское исследование «Silicon Gaze» выпустило интерактивный сайт inequalities.ai. Его подхватили Euronews и местные выпуски Axios по городам.
   - Канадская фирма Clixera разослала по прессе индекс «ChatGPT называет 44 % независимых бизнесов, по провинциям» (MobileSyrup, 06.10.2026).
   - Исследование Northeastern по пяти городам США: 41,5 % реальных заведений ИИ не называет никогда.
   - **Факт-версии по Лондону я не нашёл.** Её можем дать мы, если бэкенд соберёт данные «прессового качества» (§5.3).
7. **Советам Лондона это уже интересно.** GLA High Streets Data Service: 36 подписчиков (районы и BID) платят £20 000 и £10 000 в год за пешеходный трафик, траты и помещения. Данные сведены по high street, town centre и BID. В плане развития сервиса на 2026/27 **нет слоя «что говорит ИИ»** (проспект прочитан, все 23 страницы). Если бэкенд будет хранить коды районов и town centre (K-75, K-81), наши числа лягут в ту же географию.
8. **Новые идеи, которых нет среди K-1…K-105:**
   - N1 — мини-сетка якорей;
   - N2 — устойчивость и совпадение ночей;
   - N4 — тип источника;
   - N5 — персоны (турист / местный / бюджет);
   - N6 — концентрация (доля пяти самых называемых мест);
   - N7 — снимок до и после смены модели (это сюжет поверх K-8 и K-97).
9. **Не строить:**
   - «объёмы запросов» — публичных данных о них нет;
   - единый балл по одному прогону;
   - числовой сентимент;
   - «ИИ объясняет, почему конкурент выше» как факт;
   - «автономные исправления».

## 1. What AI-visibility tools sell in 2026 (11 products read)

| Tool (who) | Price as shown | Data features that need a backend | Page date | URL |
|---|---|---|---|---|
| BrightLocal Local AI Visibility (local SEO) | in all plans "starting from $31/month" | up to 20 prompts **per location**, ChatGPT + Google AI Mode + AI Overviews; 0–100 score benchmarked against competitors; mentions vs citations; competitor mention rate, share of voice, average position (auto-detected competitors); **"AI sources leaderboard"** by category; sentiment and "recommendation strength"; AI-written "why each competitor is outranking you" | no launch date; © 2026 | https://www.brightlocal.com/local-seo-tools/local-ai-visibility |
| BrightLocal free checker | free, needs e-mail | 5 prompts, one engine per check (AI Mode or ChatGPT), one-off PDF: score, prompt visibility rate, top competitors, top AI sources | none shown | https://www.brightlocal.com/free-local-seo-tools/local-ai-visibility-checker/ |
| Local Falcon (local rank grids) | $24.99–$199.99/month in credits; 1 credit per grid point | **geo-grid** for AI: AI Overviews, AI Mode, Gemini, ChatGPT; "Share of AI Voice" = share of grid points where the business appears (7×7 = 49 points example); sentiment; "Find Which Sources The AI Uses" | blog 14 May 2026; pricing undated | https://www.localfalcon.com/blog/ai-brand-visibility-tracking-the-insight-many-local-businesses-are-missing , https://www.localfalcon.com/pricing |
| Peec AI (brands) | $95 / $245 / $495 a month | daily refresh; 3 of 9 models on paid tiers; **Claude, DeepSeek, Grok, Mistral only on Enterprise**; source analytics, citation share, **source classification**, gap analysis; sentiment, position; crawl insights (bot visits) | policy versions up to 2026-11-19 | https://peec.ai/pricing |
| Profound (enterprise) | Enterprise only; Starter/Growth "retired for brands in September 2026" | up to 10 engines incl. Claude, DeepSeek; "Prompt Volumes" ("billions of real user conversations", no method given); Citation Analytics; Agent Analytics; Sentiment; **FactCheck** | pricing page last updated 16 Nov 2026 | https://www.tryprofound.com/pricing , https://www.tryprofound.com/ |
| Otterly.AI | €29 (16 prompts) / €189 / €489 a month | daily tracking; citation source tracking and domain ranking; brand sentiment; GEO site audit; Claude costs 3 credits per answer; API/MCP from Standard; alerts not mentioned | none shown | https://otterly.ai/pricing |
| Ahrefs Brand Radar | custom prompts from $50/month; AI Visibility Index from $199/month | index of 607M "search-backed prompts"; AI share of voice; citations; impressions weighted by Google search volume; "custom prompts only have data from the moment you start tracking" | none shown | https://ahrefs.com/brand-radar |
| Semrush AI Visibility Toolkit | $99/month | Prompt Tracking (daily); Brand Performance (weekly: share of voice, sentiment, narratives); Prompt Research (topic "volume"); AI Search Site Audit | none shown | https://www.semrush.com/kb/1493-ai-visibility-toolkit |
| Serpstat AI Visibility (was LLM Brand Monitor) | Team $129/month | real-time **alerts when a model's narrative changes**; share of voice; history; scheduled reports | renamed 19 Oct 2026 | https://serpstat.com/page/llm-brand-monitor |
| HotelGEOChecker (Triptease, hotels) | free, no card | ChatGPT, Claude, Gemini, Perplexity; "Mentioned / Didn't Mention"; data consistency of name/address across sources; review sentiment; e-mailed in 5–10 min | © 2026 | https://www.hotelgeochecker.com |
| Customer Alliance AI Search Visibility (hotels) | **€49 / €69 per property a month** (€39 / €59 annual) | ChatGPT, Gemini, AI Overviews, Claude, Perplexity; score; trends; **"competitors appearing in place of your hotel"**; "missing amenities and flagged inaccuracies"; prioritised fixes with evidence; branded PDF; audits 3×/week (Standard) or daily (Premium) | © 2026 | https://www.customer-alliance.com/es/ai-search-visibility |

Hotel-specific tools named in a roundup (last updated 3 Nov 2026, https://hoteltechreport.com/news/ai-visibility-tools-for-hotels):
- MARA costs €100 / €150 / €220 per property a month (€70 / €100 / €150 if paid annually).
- Lighthouse shows **whether AI links go direct or to an OTA**.
- Cendyn Wayfinder flags "drift" in AI answers.
- Visaible charges US$300 / 500 per property a month and runs "autonomous fixes". Source: eGlobal Travel Media, 14 Aug 2026, as opened by our 30 Nov jury (docs/hackathon-2026-12-01/jury-business.md:22). I did not open it again today.

**What this tells us:**
- The ask "is my place named" costs nothing to answer. Free checkers already do it (jury-business.md:14–16, 30 Nov).
- Monitoring a single location is cheap: BrightLocal from $31, Customer Alliance €39–69, Otterly €29.
- What the paid tiers add, on top of the free status, is the same five things: **sources, history, competitors named instead, wrong facts, and a fix list**.
- Small-business tools rarely include Claude, Grok or DeepSeek. Peec puts them on Enterprise only. Otterly charges Claude at 3×. That gap is a selling line for us, but only once Claude answers again (it has failed since 28 Nov; K-6).

## 2. Shared features: honest for a London cafe or hotel? What the backend needs

| Feature (who sells it) | Honest for us? | What the backend must store or serve | Contract today | K / new |
|---|---|---|---|---|
| Sources an answer used (BrightLocal leaderboard, Peec classification, Otterly, Ahrefs, Lighthouse direct-vs-OTA) | Yes. Only real sources from answers made with web search. Label anything else "from memory". | per answer: cited URLs, domain, **source class** (own site / Google / OTA / review site / press / social / directory / other), rule version | `response_json` exists (c171:146), but no route returns it. The map shows only links written in the answer text (london/docs/L-2e-spec.md:168) | K-42 + **N4** |
| History and trend (Customer Alliance, Semrush daily, Serpstat) | Yes, as "named in k of n nights", with failed answers left out | runs as objects; status on every answer; per-place persistence | the analytics points have no status (c171:1017–1040) | K-7, K-9 + **N2** |
| Competitors named instead (Customer Alliance, BrightLocal auto-competitors, MARA, Profound) | Yes, if alphabetical with counts and n. Never a league table and never a percentage on small n (merged.md:611) | per place and period: other places named in the same answers | per answer only: `mentions[].recognized` (c171:1056–1110) | K-41 (`named_instead` alphabetical, merged.md:605–606) |
| Wrong facts / accuracy (Profound FactCheck, Customer Alliance inaccuracies, HotelGEOChecker consistency, Cendyn drift) | Yes, but only with the neutral question. Today's facts measure echo | fact kind echo/neutral, expected value never sent in the prompt, owner verdict, before/after with model-change flag | `air_facts` has title and description only (c171:49–55) | K-22, K-29, K-30 |
| Location grid (Local Falcon 3×3–21×21, BrightLocal study 9 points) | Yes, if the anchor is written in the question ("near Richmond station"). No faked GPS | one question template asked from several nearby OGL points; per-anchor counts | questions already take a point: `air_questions.air_point_id` (c171:130) | **N1** |
| Alerts / weekly report (Serpstat narrative alerts, Customer Alliance PDF, Semrush) | Yes, to our own paying customers. PECR soft opt-in covers only our own customers and similar services (ICO, below) | change detector over N2; consent register | none | K-52, K-53, K-49 |
| Sentiment score (nearly all) | **Not as a number.** Flag negative mentions for a person to check | `negative` flag per mention, human-confirmed | none | K-82 |
| Prompt volumes (Profound, Semrush "topic volume", Ahrefs search-weighted) | **No.** Providers publish no query volumes (Search Engine Land, search result only). Profound gives no method | — | — | do not build |
| Single 0–100 score (BrightLocal, Customer Alliance, Semrush) | **No**, not from one run. Repeat runs overlap only 20–33% (§3) | — | — | do not build (competitors.md:39 says "only once there is history") |
| Bot visits / agent analytics (Peec, Ahrefs, Profound) | Not for a cafe. It needs the client's server logs | — | — | not now |
| "Why the competitor outranks you" (BrightLocal) | Only labelled as AI opinion | we already have `why_because` (c171:253) | exists | no new work |

## 3. What research says about the data itself (and what it means for the backend)

1. **Volatility.** BrightLocal Local AI Visibility Study, 16 Sep 2026, US examples (https://www.brightlocal.com/research/local-ai-visibility-study/).
   - Size: 200,875 prompts, 1,342 locations, ChatGPT plus two Google AI surfaces, over 60 days.
   - Repeat result sets overlap only **20–33%** (ChatGPT 23%).
   - A business named once comes back in about half of later runs.
   - 10–11% of answers name no business at all.
   - Across different points in the same town, the named sets overlap only 36–47%.

   → The backend must keep every run and every status (K-7, K-9). It must also compute persistence and night-to-night overlap (N2). Without that, one answer is luck. This is the honest version of the competitors' "score".
2. **Sources.** In the same study, Google Business Profile is the largest single source at 28.63% of citations, Yelp 9.53%, and business websites 42% of citations.
   - Local Falcon's Restaurant AI Visibility Index (12 Jun 2026, 10,000 US restaurants, https://www.localfalcon.com/research/the-restaurant-ai-visibility-index-how-restaurants-appear-in-ai-search) puts Google's own listings at 48.6% of AI citations.

   → Sources are the bridge to a fix: which page to correct. Google terms forbid storing names, addresses and reviews from Places but allow place IDs (established fact), so K-68 keeps only the verdict.
3. **Most real venues are never named.**
   - Chen, Weng and Moro, arXiv 2607.06260 (v1 7 Jul 2026, v3 18 Nov 2026; https://arxiv.org/abs/2607.06260): 304 neighbourhoods in five US cities, five LLMs, 320 synthetic personas, about 1M queries. 41.5% of real establishments are never recommended. Nearly a fifth are overlooked by all five models. Fabrication is concentrated in neighbourhoods with weaker digital footprints. Tourists are steered to costlier venues than residents.
   - Local Falcon: 74.9% of restaurants never appeared in AI Overviews, against 19.6% on Maps.
   - SOCi's 2026 Local Visibility Index (Localogy, 28 Jan 2026, https://www.localogy.com/2026/01/soci-lvi-report-reveals-how-ai-is-rewriting-local-search-visibility/): ChatGPT recommended **1.2%** of 350,000 brand locations, against 35.9% in Google's 3-pack. The Gemini 11%, Perplexity 7.4% and "68% accuracy" figures come from search results only (not verified).

   → Counting "named of the places that exist" needs a public denominator (FSA register, OGL; K-1) and register matching with a measured error (K-81, K-99).
4. **Concentration and personas.** Skift Research, 16 Oct 2026 (https://skift.com/2026/10/16/ai-travel-advice-is-less-personal-than-it-seems/): ChatGPT, Gemini and Claude were tested across traveller personas. The top five destinations took 38% of recommendations. "AI personalizes the message, but it doesn't personalize the recommendation." → Two new numbers for the backend: a persona tag on question variants (N5) and a top-5 share per landmark or borough (N6).
5. **Chains vs independents: the evidence conflicts.**
   - Local Falcon: independents appear in 29.1% of results, chains with 5+ locations in 13.9%.
   - Clixera (Canada, ChatGPT only; MobileSyrup, 6 Oct 2026, https://mobilesyrup.com/2026/10/06/chatgpt-ignores-small-canadian-businesses-searches-report/): about 44% of independent main-street businesses named. Chains often appeared instead.
   - Lightspeed / Vaer AI: chains named 63–70% of the time without web search (Search Engine Land; search result only, not verified).

   → A London answer is a real story either way. It needs `chain_status` on each named place (already planned in K-81, merged.md:1171), confirmed by a person.

## 4. What small businesses pay for (UK first, dated)

**Pain and readiness in the UK:**
- British Chambers of Commerce research commissioned by VistaPrint, reported by TechRadar on 24 Nov 2026 (https://techradar.com/pro/uk-businesses-are-struggling-to-keep-up-with-the-effects-of-ai-search-and-are-falling-victim-to-inaccurate-or-missing-information-or-having-competitors-recommended-ahead-of-them). 1,100 UK businesses. I did not see the BCC's own publication.
  - **47% of those who checked their AI results found inaccuracies.**
  - 9% have worked on their AI visibility.
  - 57% expect AI search to bring them more customers within 3 years.
  - 53% plan no action.
  - About 30% of firms with under 10 staff did not know they could appear at all.
- Searchable, 165 London businesses (IT Brief UK, 25 Jun 2026, https://itbrief.co.uk/story/london-smes-suffer-ai-misinformation-in-search-tests): half of SMEs got at least one false fact. The headline "93% inaccurate" includes omissions and failures to retrieve, and the vendor sells the fix. **Do not use 93% in a sale** (our jury, jury-business.md:34).
- Greetwell survey, US, Aug 2026 (search result only, not verified; Stacker/KEYT, 16 Sep 2026, https://keyt.com/lifestyle/travel/stacker-travel/2026/09/16/survey-ai-hallucinated-travel-destinations-for-1-in-6-users/). Of travellers who used AI: 27% got wrong prices, hours or other details; about 1 in 6 got a place that does not exist; 10% got a permanently closed business. The survey was commissioned by a travel company.

**Demand side:**
- Ofcom, 24 Nov 2026 (https://www.ofcom.org.uk/online-safety/protecting-children/eight-in-10-uk-children-now-using-ai-chatbots-vs.-two-thirds-of-adults): **64% of UK adults** used an AI chatbot in the last six months (2,081 adults, Aug–Sep 2026).
- Reuters Institute, 29 Oct 2026 (https://reutersinstitute.politics.ox.ac.uk/generative-ai-and-news-report-2026-standalone-tools-information-infrastructure):
  - UK weekly use of standalone AI is 42%, the lowest of nine countries.
  - Across countries, 38% used AI to get information in the last week.
  - 15% of AI users ask it for recommendations.
- Reputation and CGA by NIQ (CXM, 30 Sep 2025, older, https://cxm.world/customer-experience/brits-are-turning-to-chatgpt-for-their-next-pint-spot/): 26% of UK consumers use AI to find restaurants, pubs and bars.
- BrightLocal, 11 Feb 2026, **US only** (https://www.brightlocal.com/research/local-consumer-review-survey/): 45% use AI for local recommendations.

**Price anchors** (our juries plus today's pages):
- **Venue:** a wrong-fact fix at £29–49, once, face to face. A recheck at £15 (proposal).
- **Hotel:** £149 a month with a person doing the work. Today's evidence: jury-business.md:8, 46–47 (30 Nov) and docs/hackathon-backend-2026-12-02/jury-business.md:83–85 (2 Dec).
- **Software-only per-property anchors for hotels:** Customer Alliance €39–69, MARA €70–220, Visaible $300–500.
- **UK audit:** Whito £280, and £680 for a competitor report (jury-business.md:17).
- **Council/BID data spend:** HSDS £20,000 for a borough and £10,000 for a BID a year, for footfall, spend and premises data. Source: HSDS 2026/27 prospectus p.23 (https://data.london.gov.uk/download/attachment/webpage/we1ln/2026-09-05T21:39:53/HSDS_Membership_Prospectus_2026.pdf, read in full today, 23 pages).

**Reading:**
- An owner pays for: **"AI says something wrong about me; show me and fix it"**, and for **"which page did AI read"**. The hotel head said this to our jury (docs/hackathon-backend-2026-12-02/jury-business.md:39–40).
- Both depend on the backend: the neutral fact question (K-22) and sources (K-42).
- Nobody on the panel pays for API access, MCP, webhooks or exports (same file :86).

## 5. What journalists and councils publish from data

### 5.1 Patterns, each with a dated precedent

| Pattern | Precedent | What made it travel | What our backend would need |
|---|---|---|---|
| A global audit, then a local angle per city | "The Silicon Gaze" (Oxford Internet Institute and Kentucky): 20.3M ChatGPT queries, published 20 Jan 2026. Launched **inequalities.ai**, an interactive site of how ChatGPT ranks countries, cities and **neighbourhoods incl. London** (https://www.oii.ox.ac.uk/new-study-finds-that-chatgpt-amplifies-global-inequalities/). Covered by Euronews on 21 Jan 2026 (https://euronews.com/2026/01/21/the-silicon-gaze-chatgpt-rankings-skew-toward-rich-western-nations-research-shows). Axios Local Chicago (13 Feb 2026) and San Francisco (26 Feb 2026) localised it (search result only) | a public map; a local slice for every newsroom | public aggregates by borough and town centre (K-75, K-78, K-93). **Our difference:** real places named, many nights, several models, with n. It measures facts. It does not rank places on subjective questions, which our rules forbid |
| A small firm's index with a regional table, pitched to press | Clixera → MobileSyrup, 6 Oct 2026: "ChatGPT ignores small Canadian businesses", 44% average, PEI 54%, Newfoundland 33%. Ontario data went to the Ottawa Business Journal. The URL carries an "email-pitch" tag | one number per region; built from business-district member lists | an "AI named k of N" denominator per town centre (K-3, K-1). Avoid reading it as pressure on any one business (docs/hackathon-backend-2026-12-02/jury-business.md:25) |
| Vendor research with city and state tables | Local Falcon restaurant index (12 Jun 2026): city table, NYC 90.4% invisible, chain brands at 0%. SOCi LVI with 42 subcategories "from coffee shops to mortgage brokers" | big n, a simple share, a table | the same, with n always shown and no business ranking |
| A local paper's own test | Portsmouth News, snapshot of 20 Oct 2026: ChatGPT and Google AI recommended a closed restaurant (https://www.portsmouth.co.uk/your-world/chatgpt-and-google-ai-recommend-closed-portsmouth-restaurants-in-new-dining-experiment-9338139; search result only, 403). Hackney Gazette "ChatGPT lists 5 best/worst things about Hackney", a syndicated template with no date shown (https://hackneygazette.co.uk/news/23477036.chatgpt-lists-5-best-worst-things-hackney) | cheap, local, but one prompt and no method | a ready "your borough this month" pack with method and n replaces the one-prompt piece (K-93) |
| A survey about AI errors, syndicated | Greetwell via Stacker, republished by many US local TV sites (Sep 2026; search result only) | a "1 in 6" headline | our measured version: "AI-named places not found in the register", with a measured error rate (K-99, K-98) |
| A monthly monitor | the BRC-Sensormatic Footfall Monitor is listed monthly (e.g., the 10 Jul 2026 edition; https://brc.org.uk/market-intelligence/publications/monitors/footfall-monitor/, search result only, paywalled) | the same method each month; a dated release | a monthly feed with fixed method version and snapshot id (K-92, K-94) |
| Shared datasets broken down by local authority | BBC Shared Data Unit: datasets shared with **700+ regional outlets**, 300+ stories (journalism.co.uk, **22 Jun 2018**, https://www.journalism.co.uk/data-sharing-is-caring-bbc-boosts-local-news-output-through-its-shared-data-unit/). Repos still being updated in Jan 2026 (https://github.com/BBC-Data-Unit) | one dataset, a local cut for every partner | 33 borough packs, each with n and method (K-93); a citable snapshot and a corrections log (K-94) |
| Council evidence for town centres | HSDS: data aggregated to "high street, town centre, or BID" (prospectus pp.3, 6). Uses include "town centre health checks", "visitor origins for targeting tourist marketing" and "Night Time Economy Strategy" (p.14). "Aggregated insights may be shared publicly, including with levy payers" (p.8). Roadmap pp.21–22 has **no AI or online-visibility layer** | the same geography councils already use | GSS borough code and GLA town-centre id on every point and every matched place (K-75, K-81) |

### 5.2 Datasets that could make a London paper or BBC London write (headline drafts are ours; numbers come only from real data)

1. **"The night ChatGPT's London changed"** (N7). OpenAI switches off gpt-5 on 11 Dec 2026, and gpt-4o snapshots go on 14 Jan 2027 (established facts).
   - What to measure: which share of places named around the 17 landmarks stayed or changed between the 7 nights before and the 7 nights after.
   - **Time-critical:** this needs a frozen basket from now on, `requested_model` / `served_model` on each answer, and status counts (K-7, K-8, K-9, K-97).
   - Risk: gpt-5 answered `null` or `""` at times (Список-для-бэкенда.md:9). If most "before" answers failed, the story moves to 14 Jan.
   - No exact precedent found. The closest are BrightLocal's volatility study and Skift.
2. **"The London AI doesn't see."** For each landmark and borough: how many registered food businesses lie within 500 m (FSA, OGL, shown only as context) against how many distinct places any model named over 28 nights. Add concentration (N6).
   - Precedents: Chen et al. (41.5% never recommended), Local Falcon, Clixera.
   - Needs: K-1, K-81, K-99, K-78 with an n threshold (K-80), and K-93.
   - Wording rule: about AI, never about a business; never "should name all".
3. **"Ghost venues."** Share of AI-named places not found in the FSA register on a given date. "Not found" is not the same as "closed": say so.
   - Error rate measured on a human-checked sample (K-98, K-99).
   - Right of reply and hide-first for complaints (K-85).
   - Precedents: Greetwell, Portsmouth News, SOCi accuracy (unverified).
4. **"Tourist vs Londoner."** The same landmark question asked as a visitor and as a resident; we publish the overlap of named sets (N5).
   - Precedents: Chen et al. (tourists steered to costlier places), Skift.
   - The backend's fixed English suffix (established fact) does not block this. Language variants would need that rule changed.
5. **A monthly "AI's London" number set, in town-centre geography.** Distinct places named, k of n answers ok, top-5 share, model agreement, each with n. Published on the first working day as a snapshot (K-92, K-94).
   - It sits beside HSDS footfall and spend (our judgement; not tested with any council).
6. **The "web" picture** (lines from a landmark to the places AI named): the shareable image every precedent lacks.
   - It needs coordinates for named places from open data only (request №1 / K-81; london/docs/L-2e-spec.md:391).
   - Today `air_recognizeds` has title, notes and category only (c171:131–136).

### 5.3 "Press-grade" data: what the backend must collect (checklist)

- **Basket.** A frozen question basket with id and version. Store the verbatim question text (K-97).
- **Answers.** Every attempt kept, each with:
  - `status` and `error_code`; failed answers are never counted in denominators (K-7);
  - `requested_model` and `served_model` (K-8);
  - `web_search` (K-12);
  - the London date and `air_run_id` with `run_kind`, so test runs never reach the map (K-9).
- **Named places.** Normalised and deduplicated (K-74). Register match status with a measured error (K-81, K-99). Chain status confirmed by a person (K-81).
- **Geography.** GSS borough code and town-centre id (K-75). `air_districts` holds a title only today (c171:34–37).
- **Publishing.** Aggregates published only at n ≥ threshold, with n always shown (K-78, K-80). Snapshots that never change, plus a corrections log (K-94).
- **Sources.** Real sources per answer, with class (K-42 + N4).

## 6. Backend ideas from these eyes

Effort figures come from merged.md where a K exists. New items are **not estimated**; the backend team sizes them. Cost per answer is the jury's USD 0.057 "until the ledger" (jury-business.md:39).

### A. Money (AI check): ranked

| # | Idea | Why (evidence) | Backend sketch | Frontend then builds |
|---|---|---|---|---|
| M1 | Neutral fact question plus owner verdict, before and after (K-22, K-29, K-30) | the UK pain: 47% who checked found errors (BCC/VistaPrint, 24 Nov 2026). The cafe owner's "I pay £29" scene (docs/hackathon-backend-2026-12-02/jury-business.md:32) | as in Список-для-бэкенда.md:71–80 | the "AI says you close at 10" card, before/after, the £29 report page |
| M2 | Sources per answer, with class (K-42 + **N4**) | every paid tool has it. The hotel head pays for "which page the AI read" (jury 2 Dec :39) | `air_citations {air_response_id, url, domain, source_class, rule_version}`; `source_class ∈ own_site, google, ota, review_site, press, social, directory, other` from a versioned domain list with manual override. When search is off: `from_memory: true` | "AI read Booking, not your site" per answer; a per-place source mix for the period |
| M3 | Persistence per place × question × model (**N2**, on top of K-9 and K-27) | single runs overlap only 20–33% (BrightLocal, 16 Sep 2026) | `GET /places/:id/persistence?from&to` → `[{air_question_id, air_llm_id, ok_answers, named_in, nights_named, first_seen, last_seen}]`; status-ok denominators only | "named on 9 of 28 nights by Claude"; a calendar strip. No score |
| M4 | "Named instead of you" (already in K-41: `named_instead` alphabetical with counts, merged.md:605) | competitors.md:32 item 2; Customer Alliance sells exactly this | as in K-41 | alphabetical list with "in k of n answers"; never ordered by count |
| M5 | **Anchor mini-grid (N1)** | grids are what local SEO tools sell: Local Falcon 1 credit per point; BrightLocal found the named sets overlap only 36–47% across points in one town | `air_questions` + `variant_group_id`, `template_text`; one variant per `air_point_id` (the column exists, c171:130): 3–5 OGL points near the client (station, high street, landmark), with the anchor in the text. `GET /places/:id/anchor_grid?from&to` → `{anchors:[{air_point_id, title, lat, lng, ok_answers, named_in}], models, nights}`. Weekly, not nightly. Capped by K-11 | a small map: "from Richmond station AI names you; from the riverside it doesn't" |
| M6 | Monday "what changed" letter and change detector (K-52, K-53; consent K-49) | alerts and scheduled reports are standard (Serpstat, Customer Alliance, Semrush) | a detector over M3: appeared, dropped, fact flipped; only to our own customers (PECR soft opt-in) | the letter template; in-app "since last week" |
| M7 | Model coverage that is true (K-6, K-8, K-48) | Claude, Grok and DeepSeek are Enterprise-only at Peec and Profound. Our line "we ask Claude too" is false while Claude fails (since 28 Nov) | model profiles; `served_model`; `client_reports: allowed\|excluded` (DeepSeek excluded for client data) | one row per assistant, "did not answer" in grey |

M5 cost, as an illustration:
- 5 anchors × 3 models × 4 weeks = 60 calls, about $3.42 a month per question.
- Asked nightly it becomes 450 calls, about $25.65, which is close to the whole £29 price. So: **weekly**.

### B. Press and state (map): ranked

| # | Idea | Why | Backend sketch | Frontend then builds |
|---|---|---|---|---|
| P1 | **Model-swap snapshot (N7)** = K-8 + K-9 + K-97 with a date | a one-off story with a hard date (11 Dec 2026; 14 Jan 2027 as a second chance) | freeze the map basket now. Identical runs ≥7 nights before and after. `served_model` and `status` on each answer. `GET /public/snapshots/model-swap-2026-12` → per landmark: places before, after, both, n_ok_before, n_ok_after | "before / after" toggle and a press card |
| P2 | Register match with measured error (K-81, K-98, K-99) | needed for "London AI doesn't see" and "ghost venues" | `register_status`, `fsa_id`, `chain_status`; stratified human sample with error rate | "found in register: k of n (error ±x)"; ghost list hidden until checked |
| P3 | Town-centre and borough aggregates with n guard (K-75, K-78, K-80, K-93) | the BBC SDU and HSDS geography; Clixera-style regional table | nightly static aggregates keyed by GSS and town-centre id; refuse a share below threshold | 33 borough pages; "your town centre this month" |
| P4 | **Persona variants (N5)** | Chen et al.; Skift | `air_questions` + `persona: none\|visitor\|resident\|budget\|family`, `variant_group_id`; aggregate the overlap (Jaccard) of named sets per landmark, with n | "Tourist vs Londoner" view |
| P5 | **Concentration (N6)** in K-78 and K-92 | Skift's top-5 = 38% | `top5_share`, `distinct_places`, `mentions_n` per landmark, borough and model | "half of all mentions go to 5 places" line, with n |
| P6 | Monthly feed and citable snapshots (K-92, K-94) | the monitor pattern; journalists need a fixed number | `index/YYYY-MM.json` + `snapshot_id` + method version + corrections log | the press page; "cite this number" |
| P7 | Coordinates of named places from open data (K-81) | the "web" and orbits are the visual hook (L-2e-spec.md:391) | lat/lng only from FSA / OS Open Names, with `geo_source` and precision | the web lines, Replay orbits, magnet threads |

## 7. Do not build (the market does it, but it is not honest or not for us)

- **Prompt volumes.** There is no public source of query volumes (Search Engine Land, search result only). Profound states no method.
- **One score from one run.** Repeat runs overlap only 20–33% (BrightLocal). Our own note says "only once there is history" (competitors.md:39).
- **Numeric sentiment.** Use a human-checked negative flag instead (K-82).
- **"Autonomous fixes"** (Visaible). Changing a client's site or listings without a person checking is a liability. Our buyers pay for the person (jury 30 Nov :47).
- **Bot-visit analytics.** It needs client server logs. The local site-check skill covers crawlability.
- **Subjective "best borough" rankings** of the inequalities.ai or newspaper kind. Our rules forbid ranking places.

## 8. Law and terms that shape these ideas

- **PECR.** E-mail marketing needs consent. The soft opt-in covers only our own customers, for similar services, with an opt-out offered. Bought-in lists are never covered. Sole traders count as individual subscribers. Sources: ICO pages, search result summaries read 4 Dec 2026: https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guide-to-pecr/electronic-and-telephone-marketing/electronic-mail-marketing/ and https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/business-to-business-marketing/. → K-49 and K-50 come before M6.
- **UK GDPR.** A sole trader's name or phone is personal data (same ICO pages). → Named-place records keep business names matched to the register only (K-81). A person's name found in an answer is flagged and not extracted (K-83).
- **Google Places.** Storing names, addresses and reviews is forbidden; storing place IDs is allowed (established fact). → Source class "google" records a domain and URL only.
- **FSA register (OGL).** Never show hygiene ratings as ours (established fact). → P2 and P3 use counts and match status only.

## 9. Not verified or open

- Not verified (search result only): SOCi's Gemini 11%, Perplexity 7.4% and 68% accuracy; Greetwell numbers; the Portsmouth News test; Axios Local localisations; Lightspeed/Vaer chain shares; the Search Engine Land line on query volumes; the BRC monitor cadence after Jul 2026; London visitor levy status (GLA decision MD3467, https://www.london.gov.uk/md3467-establishing-tourist-levy-project-team, not opened).
- Not found: any London-specific, multi-model, repeated audit of which real venues AI names. This is the gap our map can fill, but only with §5.3 data.
- Open for the owner:
  - whether N1 runs weekly;
  - whether `named_instead` shows counts at all;
  - whether to freeze the P1 basket before 11 Dec;
  - whether to talk to HSDS about a non-commercial AI layer (our idea; no contact made).

## Sources (all read 4 Dec 2026 unless marked)

| Source | Page date | URL |
|---|---|---|
| BrightLocal Local AI Visibility product | none (© 2026) | https://www.brightlocal.com/local-seo-tools/local-ai-visibility |
| BrightLocal free checker | none | https://www.brightlocal.com/free-local-seo-tools/local-ai-visibility-checker/ |
| BrightLocal Local AI Visibility Study | 16 Sep 2026 | https://www.brightlocal.com/research/local-ai-visibility-study/ |
| BrightLocal Local Consumer Review Survey (US) | 11 Feb 2026 | https://www.brightlocal.com/research/local-consumer-review-survey/ |
| Local Falcon blog (Share of AI Voice) | 14 May 2026 | https://www.localfalcon.com/blog/ai-brand-visibility-tracking-the-insight-many-local-businesses-are-missing |
| Local Falcon pricing | none | https://www.localfalcon.com/pricing |
| Local Falcon Restaurant AI Visibility Index | 12 Jun 2026 | https://www.localfalcon.com/research/the-restaurant-ai-visibility-index-how-restaurants-appear-in-ai-search |
| Peec AI pricing | policies to 2026-11-19 | https://peec.ai/pricing |
| Profound pricing / home | 16 Nov 2026 / none | https://www.tryprofound.com/pricing , https://www.tryprofound.com/ |
| Otterly.AI pricing | none | https://otterly.ai/pricing |
| Ahrefs Brand Radar | none | https://ahrefs.com/brand-radar |
| Semrush AI Visibility Toolkit KB | none | https://www.semrush.com/kb/1493-ai-visibility-toolkit |
| Serpstat AI Visibility | renamed 19 Oct 2026 | https://serpstat.com/page/llm-brand-monitor |
| HotelGEOChecker | © 2026 | https://www.hotelgeochecker.com |
| Customer Alliance AI Search Visibility | © 2026 | https://www.customer-alliance.com/es/ai-search-visibility |
| Hotel Tech Report: AI visibility tools for hotels | updated 3 Nov 2026 | https://hoteltechreport.com/news/ai-visibility-tools-for-hotels |
| SOCi LVI via Localogy | 28 Jan 2026 | https://www.localogy.com/2026/01/soci-lvi-report-reveals-how-ai-is-rewriting-local-search-visibility/ |
| Chen, Weng, Moro, arXiv 2607.06260 | v1 7 Jul, v3 18 Nov 2026 | https://arxiv.org/abs/2607.06260 |
| Skift Research | 16 Oct 2026 | https://skift.com/2026/10/16/ai-travel-advice-is-less-personal-than-it-seems/ |
| Clixera via MobileSyrup | 6 Oct 2026 | https://mobilesyrup.com/2026/10/06/chatgpt-ignores-small-canadian-businesses-searches-report/ |
| OII: Silicon Gaze, inequalities.ai | 20 Jan 2026 | https://www.oii.ox.ac.uk/new-study-finds-that-chatgpt-amplifies-global-inequalities/ |
| Euronews on Silicon Gaze | 21 Jan 2026 | https://euronews.com/2026/01/21/the-silicon-gaze-chatgpt-rankings-skew-toward-rich-western-nations-research-shows |
| Ofcom, chatbot use | 24 Nov 2026 | https://www.ofcom.org.uk/online-safety/protecting-children/eight-in-10-uk-children-now-using-ai-chatbots-vs.-two-thirds-of-adults |
| Reuters Institute, Generative AI and News 2026 | 29 Oct 2026 | https://reutersinstitute.politics.ox.ac.uk/generative-ai-and-news-report-2026-standalone-tools-information-infrastructure |
| TechRadar on BCC / VistaPrint | 24 Nov 2026 | https://techradar.com/pro/uk-businesses-are-struggling-to-keep-up-with-the-effects-of-ai-search-and-are-falling-victim-to-inaccurate-or-missing-information-or-having-competitors-recommended-ahead-of-them |
| IT Brief UK on Searchable (London) | 25 Jun 2026 | https://itbrief.co.uk/story/london-smes-suffer-ai-misinformation-in-search-tests |
| Decision Marketing on LLM Listed (vendor) | 10 Jun 2026 | https://www.decisionmarketing.co.uk/news/ai-search-leaving-90-of-british-firms-out-in-the-cold |
| CXM on Reputation / CGA by NIQ | 30 Sep 2025 | https://cxm.world/customer-experience/brits-are-turning-to-chatgpt-for-their-next-pint-spot/ |
| Hackney Gazette ChatGPT piece | no date shown | https://hackneygazette.co.uk/news/23477036.chatgpt-lists-5-best-worst-things-hackney |
| HSDS 2026/27 prospectus (23 pages) | file 2026-09-05 | https://data.london.gov.uk/download/attachment/webpage/we1ln/2026-09-05T21:39:53/HSDS_Membership_Prospectus_2026.pdf |
| journalism.co.uk on BBC Shared Data Unit | 22 Jun 2018 | https://www.journalism.co.uk/data-sharing-is-caring-bbc-boosts-local-news-output-through-its-shared-data-unit/ |
| BBC Data Unit GitHub | repos to 14 Jan 2026 | https://github.com/BBC-Data-Unit |
| Search result only (not opened) | — | Greetwell/Stacker https://keyt.com/lifestyle/travel/stacker-travel/2026/09/16/survey-ai-hallucinated-travel-destinations-for-1-in-6-users/ ; Portsmouth News https://www.portsmouth.co.uk/your-world/chatgpt-and-google-ai-recommend-closed-portsmouth-restaurants-in-new-dining-experiment-9338139 ; Axios Chicago https://www.axios.com/local/chicago/2026/02/13/study-chatgpt-bias-chicago-oxford-kentucky-llm-city-stereotypes-ranking ; Search Engine Land https://searchengineland.com/chatgpt-google-ai-favor-large-retailers-shopping-answers-492590 ; BRC https://brc.org.uk/market-intelligence/publications/monitors/footfall-monitor/ ; ICO PECR pages above |

Our files cited:
- c171 = /Users/hereiam/dev/AICONNECT/ai-connect/zeroeight-api-air-v1-contract-1.7.1-202611301500.txt
- /Users/hereiam/dev/AICONNECT/docs/competitors.md
- /Users/hereiam/dev/AICONNECT/docs/hackathon-2026-12-01/jury-business.md
- /Users/hereiam/dev/AICONNECT/docs/hackathon-backend-2026-12-02/jury-business.md
- /Users/hereiam/dev/AICONNECT/docs/hackathon-backend-2026-12-02/merged.md
- /Users/hereiam/dev/AICONNECT/docs/hackathon-backend-2026-12-02/Список-для-бэкенда.md
- /Users/hereiam/dev/AICONNECT/london/docs/L-2e-spec.md
