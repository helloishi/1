# Strategy S1: what the backend must build so the frontend can sell (4 Dec 2026)

Strategist S1. Lens: a B2B SaaS for local businesses. I optimise for the **first paid reports in December–January** and for a cafe or hotel **staying into month two**. Sources are the four discovery files in this folder (archaeology, contract, walk, market), the December backend plan (`docs/hackathon-backend-2026-12-02/Список-для-бэкенда.md`, cited as `list:NNN`), the merged backend ideas (`merged.md:NNN`, ids K-N), both business juries, and the 1 Dec hackathon (`Хакатон-2026-12-01.md`, cited as `H1201:NNN`). I opened two walk screenshots myself: `discover-walk-shots/B03-hotel-who-else-named.png` and `B08-hotel-facts.png`. No live stand was opened and no web query was made. External numbers come from `discover-market.md` and keep that file's URL and read date. **I did not re-read them.** Day estimates come from `list` or `merged.md` where one exists. My own estimates are marked "S1 estimate", for the backend to size.

## Коротко для владельца (по-русски)

- **Паутину рисует фронт, но сначала бэкенду нужны координаты названных мест** (K-81, плюс склейка дублей K-74). Это S1-13. В декабре их не будет: «Пока не делаем» (list:90). Для продаж паутина — картинка для встречи и для прессы. Первую оплату она не держит.
- **Продаём одно обещание:** «Найдём, что ИИ говорит о вас неверно, и покажем, помогла ли правка» (H1201:28). Поэтому декабрь бэкенда идёт только на то, что делает отчёт за £29 правдивым и готовым к выдаче:
  - статус каждого ответа и признак «это вы» (S1-1);
  - какая модель ответила, и замена gpt-5 до 10.12 (S1-2);
  - нейтральный вопрос о факте (S1-3);
  - выгрузка по месту (S1-5).
- **Январь — удержание и воронка.**
  - Удержание: сводка месяца, журнал «Сделал» с «было → стало», источники, письмо по понедельникам.
  - Воронка: поиск своего заведения на карте и заявка.
  - Пресса: координаты и паутина.
- **Декабрь у бэкенда уже занят: около 9,85 дня из 10,5** (list:5). Добавить можно только мелочи: `is_place` (около 0,25 дня), `postcode` (0,25 дня) и правило «не трогать вопросы карты 4–18 декабря» (0 дней).

## The ideas (most important first)

### S1-1 Every number true: a status on each answer, and "this mention is you"
- **Backend builds.**
  - K-6 profile fix: Claude gets `max_tokens = 16000` and no `temperature` (list:7–13).
  - K-7 fields: `status` (ok / incomplete / failed / refused / pending), `error_code`, `finish_reason` and `extracted`. They go on `/responses` rows and on every `/analytics_data` point. Fact checkings get `answer_status` and `answer_error_code` (list:15–36).
  - New: `is_place: true|false` on each mention in `GET /analytics_data/:id`, computed from `air_matches` (c171:70–74). It uses the same definition of "named" the plan already writes (list:34).
- **Frontend builds.**
  - In both products, only answers with `status = ok` count in "named in k of n".
  - A grey line per assistant: "Claude did not answer on 6 nights (provider error); not counted". Failed points are drawn hollow, not in the `Not ranked` lane.
  - The Facts card says "Claude couldn't answer, we'll ask again" instead of "waiting for the answer" (screenshot B08).
  - The "Your business" row is exact.
  - The map splits failed, incomplete and refused answers.
- **Example.** "ChatGPT named you in 5 of 7 answers · Claude did not answer on 6 nights (provider error), so those nights are not counted."
- **Sales.** The £29 report and the street sheet print fractions. A hidden failure makes a fraction wrong and invites a refund. The 1 Dec plan says to stop claiming "we ask Claude" while Claude is silent (H1201:28).
- **Press.** No public number can go out without failures excluded and counted (K-78 `excluded{}` block, merged.md:1125–1140).
- **Site.** Both frontends stop guessing failures from empty text (`london/src/api/mapAdapter.ts:147–154`) and stop guessing "you" by title (`ai-connect/texts.js:1289–1302`).
- **Planned since.** The first AI check TZ (12 Oct) had a fourth grey line, "2 answers could not be collected" (`docs/tz-air-admin-mvp.md:149`). Question 5 to the backend dates from 1.1.0. The "own mention" flag is question 2 from 1.1.0 (`ai-connect/README.md:141`).
- **Backend days.** K-6 1.5 + K-7 1.5 (both already December items 1–2), plus `is_place` about 0.25 (S1 estimate).
- **Depends on.** Nothing.
- **Honesty and law.** `refused` only from the provider's own flag (list:33). `error_text` stays internal.
- **Evidence.**
  - Analytics points carry only `{id, created_at, mentions_count, min_position}` (c171:1016–1040).
  - `error_text` and `extracted` exist in the schema only (c171:147–148).
  - Claude has failed since 28 Nov (established fact).

### S1-2 Which model really answered, and the 10 December swap
- **Backend builds.**
  - K-8: `requested_model`, `served_model` and `web_search` on each response.
  - `/llms` gains `code`, `label`, `retires_on`, `replaced_by_air_llm_id` and `paused`.
  - The replacement model gets a new row. The old row is never renamed (list:45–50).
  - A zero-code rule: freeze the 17 landmarks' active questions and prompts from 4 to 18 Dec, so before and after are comparable (K-97 in spirit, merged.md:1393).
- **Frontend builds.**
  - A vertical line on the AI check chart: "10 Dec · ChatGPT now answers with a newer model". Answers before and after are counted apart.
  - Human labels on the chips instead of raw ids.
  - The map's What changed splits at the swap.
  - A notice in Facts.
- **Example.** A thin line on the chart: "10 Dec: ChatGPT model changed. Answers before and after are counted separately."
- **Sales.** A paying client's 30-day before/after survives the swap. The hotel's month two needs one clean series. The same happens again on 14 Jan (gpt-4o snapshots).
- **Press.** "The night ChatGPT's London changed" is a one-off story with a hard date (discover-market §5.2 item 1). It needs status counts first, because gpt-5 already gave empty answers (list:9). Otherwise the story moves to 14 Jan.
- **Site.** No silent mixing of models under one chip. The map header shows raw ids today (L-2e screenshot 02).
- **Planned since.** TZ request №9 (17 Nov, t:1229–1246) and L-1 questions B-4 and B-5.
- **Backend days.** 0.5–1 (list:45).
- **Depends on.** K-6.
- **Honesty and law.** `served_model` is null when the provider does not say; never copy it from the request. A replacement is not equivalent, so never join a series across the line.
- **Evidence.**
  - `/llms` returns only `{id, active, model, provider}` (c171:512–526).
  - `london/src/features/landmark/answerLevel/ExactRequest.tsx:1–3`.
  - gpt-5 goes on 11 Dec 2026 (established fact).

### S1-3 Neutral fact question: what AI says when we do not tell it
- **Backend builds.**
  - K-22: facts gain `kind` (echo or neutral), `question_text`, `expected_value` (never sent in the prompt) and `answer_type`.
  - A new response category, `fact_neutral`, kept out of analytics and the map.
  - Asked when the fact is created, then weekly, only to models with `client_reports = allowed` (list:71–80).
- **Frontend builds.**
  - The Facts page gets two blocks: "What AI repeats" (labelled as an echo) and "Asked without telling AI", with Correct, Wrong and Not stated.
  - The report gets a "Wrong facts first" section, with the ready fix text.
- **Example.** "Asked 'What time does the café close on Fridays?' without telling it, ChatGPT said 22:00 (9 Dec). You said midnight. Your mark: Wrong."
- **Sales.** This is the core of the £29 promise (H1201:28). The cafe owner on the jury: "Show me on my phone that ChatGPT says I close at 10 when I close at midnight" (`hackathon-backend-2026-12-02/jury-business.md:32`). The UK pain: BCC/VistaPrint found 47% of businesses that checked their AI results saw inaccuracies (TechRadar, 24 Nov 2026, URL in discover-market §4; not re-read by S1).
- **Press.** None. Client facts stay private.
- **Site.** Facts stops measuring an echo. Screenshot B08 shows the answer "Your fact: … I have nothing else".
- **Planned since.** The facts strategy of 1 Dec (`docs/design-facts-55-49/strategy.md:40`), questions 136–138, and "ИИ ошибся про вас" at the 14 Nov hackathon (`docs/hackathon-ideas-2026-11-14.md:37`).
- **Backend days.** 1.5 (list:71).
- **Depends on.** The owner says yes before 11 Dec. K-6 so Claude answers. K-48 flag.
- **Honesty and law.**
  - A question that contains the name still primes the model.
  - `expected_value` is the owner's word, not a verified fact.
  - Allergens are excluded.
  - A sole trader's phone number is personal data.
  - Verdicts come from the owner and are never published (K-22 risks, merged.md:333–345).
- **Evidence.** The question hands the fact to the model (c171:369–371). A model answers "only what you just wrote" (c171:438).

### S1-4 Where the business is: postcode and questions asked from its area
- **Backend builds.**
  - K-39 part 13a: `air_places.postcode` and `place[postcode]` (list:103).
  - A borough code derived from the postcode with ONSPD (OGL).
  - K-23 templates with `{place}`, `{area}` and `{nearest_station}` (merged.md:347–359).
  - The questions the backend writes for a client are filled with the area.
- **Frontend builds.**
  - A Postcode field on "What are we checking?".
  - Under each question: "Asked as: 'near Richmond station'".
  - An area line in the header.
  - It feeds S1-11, S1-12 and the nearby-count context (K-1).
- **Example.** "Your questions are asked the way a guest near Richmond station would ask: 'Where can I get specialty coffee near Richmond station?'"
- **Sales.** The walk's cafe owner reacted with "You know I'm in Richmond, right?" (discover-walk A-1). City-wide questions rarely name a local cafe, so the owner sees zeros on day one and leaves.
- **Press.** None directly.
- **Site.** Every answer becomes relevant to the place.
- **Planned since.** First prototypes. The first TZ (12 Oct) put the area on the place, as `air_location_id` (`docs/tz-air-admin-mvp.md:412`). Contract 1.0.0 had location, reason and segment on questions (c100:56, c100:93–96). They were removed in 1.1.0. The 14 Nov hackathon asked for the area on the business (`docs/hackathon-ideas-2026-11-14.md:36`).
- **Backend days.** 0.25 (13a) + 1 (K-23: 0.5 + 0.5 rendering).
- **Depends on.** Nothing for 13a. K-23 for the templates.
- **Honesty and law.**
  - The area is written into the question text; no faked GPS.
  - A sole trader working from home gives a home postcode, so treat it as personal data and delete it with the account.
- **Evidence.**
  - `air_places` holds title, notes, company and category only (c171:90–96).
  - Questions the backend wrote are read-only for the owner (`own: false`, c171:697).
  - Walk screenshots A01, A02 and A07.

### S1-5 This month for your business: an export now, one summary route next
- **Backend builds.**
  - December: K-20, `GET /places/:id/export.json?from&to` (list:52–55).
  - January: K-41, `GET /places/:id/summary?from&to` (merged.md:601–613). Per question × model it returns answers, failed, named and first three, plus `nights_named`, `first_seen` and `last_seen` (the persistence idea from discover-market M3). It also returns `named_instead` A–Z with answer counts, runs, served models and caveats.
- **Frontend builds.**
  - A "This month" page in AI check: a verdict line and an instant matrix (no queue of 2-at-a-time cell requests, `ai-connect/app.js:4342`).
  - "Named instead of you (A–Z, in k of n answers)".
  - A calendar strip: "named on 9 of 28 nights by ChatGPT".
  - Print.
  - In December, the founder makes the £29 hand report from the export in about 10 minutes.
- **Example.** "November: named in 11 of 48 answers to 12 questions (2 assistants; 3 failed answers not counted). Named instead of you, A–Z: …"
- **Sales.** December: the cheapest path to the £29 hand report (rated 8–10 by the 2 Dec business jury). January: the hotel's £149-a-month page (H39, H1201:21). It also answers the owner's 13 Oct request to see competitors (`docs/owner-messages.md:621–626`, `:971`).
- **Press.** None (private). The same shape later serves landmarks.
- **Site.** The Insights matrix and "Who else gets named" stop needing Q × M and N detail requests (discover-contract W-10).
- **Planned since.** First prototypes. The first TZ had "Who else gets named" across the run and "Named in 9 answers, was 6 last week" (`docs/tz-air-admin-mvp.md:413–414`).
- **Backend days.** 0.5 (K-20) + 1.5 (K-41).
- **Depends on.** S1-1, K-4 isolation, K-23 hotel templates (for K-41).
- **Honesty and law.**
  - 12 questions are 12 units: no percentages, no share of voice, no league table (merged.md:611).
  - `named_instead` is alphabetical (merged.md:605).
  - Our popup sorts rivals by count today (`ai-connect/texts.js:1391`; screenshot B03). The owner should decide whether to switch it to A–Z when this route lands.
  - The export holds answer texts: owner only, never shared by token.
- **Evidence.** `/analytics_data` needs place, question and model together (c171:275–278). Totals are summed from loaded cells only (`app.js:4693–4696`).

### S1-6 The report by private link, and the order record
- **Backend builds.**
  - K-40: `air_reports` and `air_report_links` (a 43-character token, expiry, revoke).
  - `GET /public/reports/:token`: JSON with no JWT and no cookie, plus a CSV without answer text. An unknown, expired or revoked link gives an identical 404 (list:116; merged.md:587–599).
  - K-37 lean order record: `stripe_checkout_session_id`, `air_place_id`, `status`, `delete_after`. E-mail stays in Stripe (merged.md:545–557).
- **Frontend builds.**
  - A report page drawn from the JSON, which prints to PDF.
  - "Share with your manager" with Revoke.
  - Preparing and ready states.
  - "Your reports" in AI check.
- **Example.** "Send this link to your GM: it shows the November report until 4 March, and you can switch it off any time."
- **Sales.** This is what the £29 buyer receives. A forwarded link reaches the second decision-maker in a hotel. Refunds are visible.
- **Press.** None.
- **Site.** The paid product lives on our site, not on the founder's laptop.
- **Planned since.** The 1 Dec hackathon (H68, H77). Not in the first prototypes.
- **Backend days.** 1–1.5 (merged.md) or 2 (list:116), + 0.5 (K-37).
- **Depends on.** K-4 before any link; S1-1, S1-2, S1-5; the founder's Stripe Payment Link.
- **Honesty and law.**
  - Answer text only behind an unguessable token, with `Referrer-Policy: no-referrer` and a rate limit.
  - The notice "AI answers can be wrong".
  - Answers made with web search need clickable citations (S1-8).
  - Retention through `delete_after` (UK GDPR).
- **Evidence.** The PDF is made in the browser, one answer at a time (`ai-connect/app.js:8465`, `:9038`).

### S1-7 Did my fix work? A change log, a re-ask, before and after
- **Backend builds.**
  - New table `air_place_changes {air_place_id, happened_on, kind (website, menu, listing, reviews, suggestion_accepted, other), note, created_by}`, with company-scoped GET, POST and DELETE.
  - `PATCH /suggested_offerings/:id {air_offering_id | dismissed_at}`. The field exists (c171:162).
  - K-26: `POST /facts/:id/recheck`, numbered rounds with a cap (merged.md:389–401).
  - K-30: `/facts/:id/summary` with `model_changed` (merged.md:445–457).
- **Frontend builds.**
  - An "I changed something" button on analytics, which puts a marker on the chart.
  - A strip under it: "before 2 of 9 · after 5 of 8 · same model · your note, not proof of cause".
  - Suggestion chips with "Add" and "Not us".
  - "Ask again (2 left this month)" in Facts, with round 1 next to round 2.
- **Example.** "3 Dec: you added 'flat white' to your menu page. Before: named in 2 of 9 answers. After: 5 of 8. Same model. This does not prove the cause."
- **Sales.** This is the reason to pay for month two. The hotel head pays for "before/after after a fix" (`hackathon-backend-2026-12-02/jury-business.md:39`). It carries the £15 recheck on day 30 (H1201:678). "Accepted N of M suggestions" becomes our proof point.
- **Press.** None.
- **Site.** AI check becomes a loop, not a one-off report.
- **Planned since.** First prototypes: "was 6 last week" (`docs/tz-air-admin-mvp.md:414`). The 14 Nov hackathon's I41: «Журнал правок: кнопка "Сделал"» (`docs/hackathon-ideas-2026-11-14.md:35`). The change log for questions is in none of K-1…K-105 (archaeology §7 #7; walk N1, N2).
- **Backend days.** Change log 0.5–1 + suggestion PATCH 0.25 (S1 estimates) + K-26 1 + K-30 0.5.
- **Depends on.** S1-1, S1-2 (compare within one served model only), S1-3 (otherwise a re-ask re-measures an echo), K-11 cap.
- **Honesty and law.**
  - Never claim a cause.
  - No before/after across a model change.
  - Under 24 answers a side, say "too few to call a change" (the K-52 rule, merged.md:757–769).
- **Evidence.** The frontend may store only the JWT (c171:7). The mock notes that no route links a suggestion (`mock/server.js:120`).

### S1-8 Which pages AI read: sources with a class
- **Backend builds.**
  - K-12: a one-hour check of 20 `response_json` rows (list:57).
  - K-42: `air_citations {air_response_id, url, domain, title, rank, kind}`, and `sources[]` and `web_search` on responses, analytics and export (merged.md:615–628).
  - New: `source_class` (own_site, google, ota, review_site, press, social, directory, other) from a versioned domain list. `own_site` comes from the place's `website_url` (discover-market M2, N4).
- **Frontend builds.**
  - "AI cited these pages (4 Dec)" in the answer popup.
  - "Where AI reads about you": counts, A–Z.
  - "Pages to fix first" in the report.
  - A Sources tab on the map.
  - In Why: "pages cited in answers that didn't name you".
- **Example.** "In 9 answers made with web search, ChatGPT cited Booking.com 6 times and your own site once."
- **Sales.** The hotel head pays £149 for "which page the AI read" (`jury-business.md:39`, 2 Dec). Direct versus OTA is what hotel tools sell (hoteltechreport, 3 Nov 2026, via discover-market §1). It gives the £29 report its fix list.
- **Press.** "Who writes AI's London" (`london/docs/ideas-hackathon-2026-11-21.md:104–109`, I4, 29/40).
- **Site.** It replaces "Links in these answers" (`london/src/features/landmark/wordsTab/AnswerLinks.tsx:1–3`), and lets us show searched answers within provider terms.
- **Planned since.** TZ (17 Nov): the `Sources` tab (t:1451) and `air_citations` (t:187). `docs/competitors.md:35` (Oct). The owner on 1 Dec.
- **Backend days.** 0.5 (K-12) + 1–1.5 (K-42) + about 0.5 for the class list (S1 estimate).
- **Depends on.** The K-12 result. If no citations are stored: `web_search = false` and an "answered from memory" label. The K-11 cap if search is switched on.
- **Honesty and law.**
  - Say "cited", never "because of".
  - Gemini grounding is never stored or shown.
  - Google pages: keep URL and domain only.
  - Provider terms require citations next to searched answers (`hackathon-backend-2026-12-02/team-reliability.md:214`, read 2 Dec; not re-read by S1).
- **Evidence.** `response_json` exists (c171:146), but `/responses` does not return it (c171:606–672).

### S1-9 Has our reader seen your website? A read status that leads to site-check
- **Backend builds.**
  - K-32: safe fetching with a log (no private IPs, robots.txt) (list:121).
  - Per place: `web_read_status` (not_read, fetched, blocked, failed, nothing_found), `fetched_at`, `http_status`, `robots_allowed`.
  - Per finding: `evidence_quote` and `page_url` (K-31).
  - `POST /places/:id/site_reads` returns 202, capped at one a month (walk N4).
- **Frontend builds.**
  - In "From your website": "Read 3 Dec · 6 claims, each with your own sentence", or "Your site refused our reader (403)" with a link to a site check.
  - "Read again (1 left this month)".
- **Example.** "We couldn't read your site on 3 Dec: it answered 403 to automated readers. AI assistants may hit the same wall → Site check."
- **Sales.** A bridge to site-check, a service we already deliver, and a proof line in the £29 report.
- **Press.** Low.
- **Site.** Today a row may come from the model's memory while the URL is shown as its source (`ai-connect/texts.js:2165–2174`). The empty state says "checked by hand" (`texts.js:767`).
- **Planned since.** Question 106 (after 55-39). Not in the first prototypes.
- **Backend days.** 1 (K-32) + about 1 for status and quotes (S1 estimate; K-31 says 1–1.5) + 0.25 for the trigger (S1 estimate).
- **Depends on.** The backend reading sites on the server (list:121); K-11 cap.
- **Honesty and law.**
  - Obey robots.txt and name the fetcher.
  - Say "our reader got 403", never "AI can't read your site".
- **Evidence.**
  - `air_web_offerings` has no read status (c171:181–193).
  - The sample findings say the model had no internet access (c171:926, c171:941).
  - Walk A-5, B09.

### S1-10 First answers on day one
- **Backend builds.**
  - When a place or question is created, queue one capped first round (`air_runs`, K-9).
  - Status per question: queued, asked or failed, with `expected_by`.
  - A per-company cap (K-11).
  - `GET /runs?air_place_id=`.
- **Frontend builds.**
  - "Collecting your first answers: 9 of 24 in", in place of "Asked tonight… tomorrow".
  - Status per question.
  - Answers that land during a street or meeting demo.
- **Example.** "Your first 24 answers are being collected: 9 in so far. They appear here as they arrive."
- **Sales.** Activation, and live demos at the 5 Dec street walk and at meetings (H1201:22). At an estimated $0.057 an answer, 12 questions × 2 models ≈ $1.37 per new business (S1 estimate).
- **Press.** None.
- **Site.** No empty first day.
- **Planned since.** First prototypes. The first TZ promised first results within 10 minutes (`docs/tz-air-admin-mvp.md:9`) and specced a run with a progress screen (mvp:130–142). The 14 Nov hackathon repeated it (`docs/hackathon-ideas-2026-11-14.md:38`).
- **Backend days.** K-9 1.5 + about 1 for the trigger (S1 estimate; list:101 "later POST …/run with cap_usd").
- **Depends on.** K-9, K-10, K-11, S1-1. The owner revisits the 29 Oct "no run now" decision (`ai-connect/texts.js:368–370`).
- **Honesty and law.**
  - Label it "first look, one round", not a trend.
  - Anonymous visitors never trigger live calls (K-45 queue).
- **Evidence.** `texts.js:371–372`; walk screenshot A08.

### S1-11 Anchor mini-grid: what AI says from 3–5 points around you
- **Backend builds.**
  - K-77: `POST` and `PATCH /questions` accept `air_point_id` (and `language`), with the offering optional when a point is set (merged.md:1111).
  - `variant_group_id` on questions.
  - A weekly job asks one template from 3–5 open landmarks near the place (stations, high street), with the anchor written into the text.
  - `GET /places/:id/anchor_grid?from&to` → `anchors[{air_point_id, title, lat, lng, ok_answers, named_in}]`.
- **Frontend builds.**
  - A small map in AI check: each anchor marked named or not, with k of n.
  - "See this landmark on London Through AI Eyes".
- **Example.** "Asked as a guest at Richmond station, ChatGPT named you in 3 of 6 answers. Asked at Kew Gardens station: 0 of 6."
- **Sales.** Geo-grids are what local SEO tools sell (Local Falcon charges per grid point; discover-market §1). Ours is honest, with no faked GPS. It ties AI check to the map, and hotels care where guests start.
- **Press.** Indirect: more anchors. Client runs never enter the public map (K-9).
- **Site.** The map's landmarks become useful to paying clients.
- **Planned since.** TZ request №11 (t:1229–1246) and question 109.
- **Backend days.** 1 (K-77) + about 1.5 for the job and route (S1 estimate).
- **Depends on.** S1-4, K-23, K-11. Weekly, not nightly: 5 anchors × 3 models × 4 weeks ≈ $3.42 a month per question (discover-market M5).
- **Honesty and law.** The anchor goes in the text, never GPS spoofing. Show n per anchor. Never rank the anchors.
- **Evidence.**
  - Questions already carry `air_point_id` (c171:130), and points have lat and lng (c171:103–111).
  - `POST /questions` takes no point (c171:295–298).

### S1-12 "Is this your business?": place search on the map, then a request
- **Backend builds.**
  - `GET /map/places/search?q=` over the nightly place index (K-78 `answer_places`), signed in first and later under `/public/map/`. It returns `[{recognized_id (canonical), title, landmarks:[{slug, named_in, of}], period}]` from nightly geo answers only, never client points.
  - K-88: `POST /public/requests` (kind `free_check`, `add_place` or `correction`, with `src`).
  - K-89: cookie-free events for the `src=search` funnel.
- **Frontend builds.**
  - A `PLACES AI NAMED` group in the map search.
  - A card: "Named near 1 of 17 landmarks we asked at: Trafalgar Square 7 of 16".
  - "Is this your business? Get your AI check", leading to the £29 page with `src=search`.
  - The TZ empty-state text, plus "Ask us to check here".
- **Example.** "Named near Trafalgar Square in 7 of 16 answers (Nov). Is this your business? See what AI says about it →"
- **Sales.** The map becomes a funnel. The TZ success metric is 10 or more free-check requests from the map (t:36). On the street, the founder looks the owner up on a phone.
- **Press.** A journalist can look up any venue they write about.
- **Site.** It fixes "No landmark or neighbourhood matches 'Corinthia'" (walk B12; `london/src/copy/en.ts:259`).
- **Planned since.** TZ scenario 2 (t:128–133) and the search group (t:1429). Cut in L-1 decision O-19 (`london/docs/L-1-spec.md:82`). Absent from K-1…K-105 (archaeology §7 #1).
- **Backend days.** Search about 1 (S1 estimate) on top of K-78 (2) + K-88 (1) + K-89 (1).
- **Depends on.** K-74, K-78. The public version also needs K-75, K-76 and K-80 (with K-78, about 3.75 days, list:122) and K-82, so that "named" excludes "warned against".
- **Honesty and law.**
  - "named", never "recommended".
  - `small_sample` under 24.
  - Results are never ordered by count.
  - A correction or removal route.
  - The empty state says absence says little.
- **Evidence.** Named places have only title, notes and category (c171:131–136). Walk B-7.

### S1-13 Where the named places are: coordinates, then the web, distances and rivals near you
- **Backend builds.**
  - K-74 dedupe.
  - K-81 on `air_recognizeds`: `lat`, `lng`, `postcode`, `street_name`, `geo_precision`, `geo_source` (fsa, os_open_names, manual, none), `fsa_id`, `chain_status`, `match_status`. On mentions: `branch_inferred`. A confirmation queue for people (merged.md:1167–1180).
  - My proposal: a landmark-first slice. Only places named twice or more at the 17 landmarks, confirmed by a person (`geo_source: manual` is allowed, t:707–715). City-wide matching comes after.
- **Frontend builds.**
  - On the map: `Lines to places` (the web), with thickness by named-in step (t:413).
  - Dots: ● for independent, ■ for chain.
  - "Half of the 23 places with an exact address are within 620 m" (t:417).
  - Replay orbits and Magnet threads.
  - In AI check: a Distance column in "Who else gets named", a "within 1 km of you" filter, and an exact `Map ↗` instead of a text search (`ai-connect/texts.js:1501`).
- **Example.** "From Trafalgar Square, 20 lines run to the places AI named: half end within 620 m, four go over 1.5 km."
- **Sales.** A rival map: "from your station AI sends guests to a place 300 m away". It is also the meeting demo picture. It does not block the first payment.
- **Press.** The image a newspaper prints. "How near is 'near'". Chains versus independents (the evidence conflicts, discover-market §3.5).
- **Site.** The map becomes a map. Today walk shot C03 shows 20 places in the table and an empty map.
- **Planned since.** Day one: TZ `Lines to places` (t:250, t:413, t:1442). The owner approved it on 18 Nov. The first prototype had «паутина из 594 точек» (t:1709). **This is the answer to the owner's question: yes, the web needs the backend (coordinates). The frontend draws it.**
- **Backend days.** 1 (K-74) + 3 (K-81) + about 2 person-days of our labelling.
- **Depends on.** The weekly FSA register copy (already exists, `london/docs/L-2d-spec.md:243–245`). K-75 and K-78 for the public version.
- **Honesty and law.**
  - FSA data is OGL; never show hygiene ratings as ours.
  - Never store Google names or addresses (place IDs only).
  - Publish only confirmed matches, with a measured error rate.
  - "Not matched" never means "doesn't exist".
- **Evidence.**
  - Named places have no coordinates (c171:131–136).
  - The `Display` rows wait for this data (`london/src/state/layers.ts:137`).
  - Cut in L-2e (`london/docs/L-2e-spec.md:391`).
  - Not in December (list:90).

### S1-14 The Monday letter: what changed for you
- **Backend builds.**
  - K-49: a consent register and one-click unsubscribe (merged.md:715–727).
  - K-52: a job every Monday at 07:00, from stored rows, with no LLM. `confident_change = false` when either side has under 24 answers or the model changed (merged.md:757–769).
  - `GET /public/digests/:token`, numbers only.
- **Frontend builds.**
  - The letter template.
  - "Since last week" in the app.
  - An e-mail preferences page.
- **Example.** "This week ChatGPT named you in 4 of 7 answers (last week 3 of 7): too few to call a change. One thing to fix: AI still says you close at 22:00."
- **Sales.** Retention: "They won't open the panel, they will read the letter" (`docs/hackathon-ideas-2026-11-14.md:33`). Four free Mondays are part of the path from £29 to a monthly plan (H1201:678).
- **Press.** None.
- **Site.** It brings owners back.
- **Planned since.** `docs/competitors.md:38` (Oct, weekly summary) and the 14 Nov hackathon's I1 (18.25).
- **Backend days.** 1 (K-49) + 1.5 (K-52).
- **Depends on.** S1-1, S1-2, K-9, S1-7, an e-mail provider. Only after 10 or more payers (the 2 Dec jury rated mail 0–2 for now).
- **Honesty and law.**
  - PECR: the soft opt-in covers only our own customers, for similar services, with an opt-out offered.
  - Sole traders are individual subscribers (ICO pages, via discover-market §8).
  - No tracking pixels.
  - No "growth" claimed on noise.

## Order to ask the backend

1. **Now, inside the December plan.** Make sure these hold and add only the small items.
   - K-6 and K-7 (S1-1), plus `is_place` (+0.25 d).
   - K-4 isolation.
   - K-8 by Thu 10 Dec (S1-2), plus the rule to freeze the map basket 4–18 Dec (0 d).
   - K-20 export (S1-5a).
   - K-22 the day the owner says yes (S1-3).
   - K-12 search check (S1-8 step 1).
   - K-39 13a `postcode` (+0.25 d, S1-4).
2. **Dec week 3, only if days are left.** K-40 + K-37, the report link and order record (S1-6), if the first payers need a link. Otherwise this starts January.
3. **January weeks 1–2: retention.**
   - K-41 summary (S1-5b).
   - Change log, suggestion PATCH, K-26 and K-30 (S1-7).
   - K-42 + `source_class` (S1-8).
   - K-9 + first round (S1-10).
   - K-23 templates (S1-4b).
   - K-32 + read status (S1-9).
4. **January weeks 2–4: funnel and press.**
   - The public section K-75/K-76/K-78/K-80 with place search and K-88/K-89 (S1-12).
   - K-74 + K-81, landmark-first, then the web (S1-13).
   - K-77 + anchor grid (S1-11).
   - K-49 + K-52 once there are 10 payers (S1-14).

## Do not build
- A single 0–100 score from one run. Repeat runs overlap only 20–33% (BrightLocal, 16 Sep 2026, via discover-market §3).
- "Prompt volumes". No public source of query volumes exists.
- Numeric sentiment. Use a negative flag that a person confirms (K-82).
- "Recommended" or "top pick" wording in public, percentages, share of voice, or league tables of businesses.
- "AI named 3 of 140 near you" as a score. It reads as pressure (2 Dec jury §2).
- Autonomous fixes to a client's site or listings.
- Live LLM calls for anonymous visitors (use the K-45 queue).
- Storing Google names, addresses or reviews (IDs only). Showing FSA hygiene ratings as ours.
- API, MCP, webhooks, partner roles, council or BID data products, and WhatsApp before ten strangers have paid. Nobody on the panel pays for API, MCP, webhooks or exports (`hackathon-backend-2026-12-02/jury-business.md:86`).
- Answer text or names on the public map before quote status and the negative flag exist (K-82, K-84, K-85).
- Language variants until the backend stops appending "give answer on english language" to every request (established fact).
