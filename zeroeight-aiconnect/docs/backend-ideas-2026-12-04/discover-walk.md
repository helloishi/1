# Discover: product walk, four people, where they hit a wall

Written 4 Dec 2026. Question: when a real person clicks through AI check and the London map, where do they get stuck, bored or confused, or want a next step that needs data the backend does not give us? For each wall: what they wanted, what backend data would answer it, what screen we would then build, and which existing request already covers it.

**Keys.** `c171:NNN` is a line of `ai-connect/zeroeight-api-air-v1-contract-1.7.1-202611301500.txt`. `t:NNN` is a line of `ai-connect/London-Through-AI-Eyes-TZ.md`. `№N` is a TZ §15 backend request (t:1229–1246). `K-N` is an idea in `docs/hackathon-backend-2026-12-02/merged.md`, and `list:NNN` is a line of `docs/hackathon-backend-2026-12-02/Список-для-бэкенда.md`. `texts.js` and `app.js` are under `ai-connect/`, and `en.ts` is `london/src/copy/en.ts`. A shot named `A01…D02` is in `docs/backend-ideas-2026-12-04/discover-walk-shots/`. Album shots are given with their full folder.

**How I walked.**
- Started the local mock (`PORT=3317 node mock/server.js`; its header says contract 1.7.1, `mock/server.js:2`) and the map's dev server (`LONDON_API_PROXY=http://localhost:3317 npx vite --port 5317`, as in `london/README.md` "Run it locally").
- Drove both frontends in headless Chrome through the project's own driver `tests/e2e/cdp.js`, at 1440 × 900 desktop plus one 390 phone shot.
- Persona A used mock company 1, which starts empty. B, C and D used company 2, The Ned (`mock/server.js:1468–1469`). C also opened the map signed out.
- I also looked at the albums `releases/55-44-screens`, `releases/55-49-screens`, `releases/55-39-screens` (why), `london-releases/L-2c-screens`, `L-2d-screens` and `L-2e-screens`.
- No live stand was opened and nothing was logged into.

**Caveat.** All numbers on the shots are the mock's own seed or generated answers: The Ned, Trafalgar Square, "12 of 16". They show what the screens look like, not what real AI says. Two mock-only artefacts are noted where they appear: the mock writes "hotels" questions even for a cafe, and the mock invents an answer history for a business created a minute ago. I do not use either as evidence about the real backend.

---

## Persona A: a cafe owner who just signed up

**Path.** Sign-in link → "What are we checking?" form (A01, A02) → offers (A03, A05) → analytics (A04, A06) → "Create a question" with the words a customer would use (A07) → the new question (A08). Then the Facts reader (B08, the same reader for every business) and "Why am I not in AI answers?" (`releases/55-39-screens/31-why-reply-w1440.png`).

What they see: a clean three-step form (category, name, website) and a chart that explains itself. Where they stop:

| # | What they wanted | Where it shows | Backend data that would answer it | Screen we would build | Already requested? |
|---|---|---|---|---|---|
| A-1 | "You know I'm in Richmond, right?" The form asks only category, name and website (A01, A02). The owner typed "near Richmond station" into their own question (A07) because nothing else carries the area. | A place has no address, postcode or area: `air_places` holds title, notes, company and category (c171:90–96). Questions the owner did not write come back as `own: false` and are read-only in the editor (c171:697; owner's decision 76 in `tests/README.md`), so the owner cannot add the area to them either. Note: the mock words its own questions about "hotels in London" for this cafe (A06). That is a mock artefact, not a backend fact. | `air_places.postcode` plus a derived borough/area code. Question templates with `{area}` and `{nearest_station}`. A backend-made `air_points` row for each client place, so the map can draw it; points are GET-only, c171:229–231. | A "Postcode" field on the form. Under each question: "Asked as: near Richmond station". On the analytics header: "You on the map ↗". | K-39 13a (list:102–104), K-23 {area} templates (merged.md:347). The open question to the backend "do you create a point for every client place?" (list:124) |
| A-2 | "Show me something today." A new question says "Asked tonight… Answers will appear on the chart tomorrow" (A08; `texts.js:371–372`). A real new business sees this on every question on day one. | No route can ask now or queue a first round; questions only wait for the night. | A first round queued at sign-up, under a cap, with a status per question (queued / asked / failed) and an e-mail when it lands. | "Your first answers are being collected. Expected by 07:00. We'll e-mail you." Plus a per-question status in step 2. | Only in part. K-45 (merged.md:657) is the anonymous teaser, and K-26 (merged.md:389) is facts only. **A first round for a signed-up business is not named anywhere** (see "New from this walk", N5). K-51 covers the e-mails (merged.md:743). |
| A-3 | "Is it working? Why is Claude silent?" The Facts card says "Claude · waiting for the answer" (B08). In production Claude has failed with "max_tokens: Field required" since 28 Nov (a known fact), so the owner would wait for ever. The Claude chip in step 3 looks the same as ChatGPT's (A06). | `air_responses.error_text` exists (c171:147), but no response sample carries it (c171:610–640). The page cannot tell "failed" from "not asked yet" from "pending". | `status` (ok / incomplete / failed / refused / pending) and `error_code` on every answer and fact check. Failed answers stay out of denominators. | Under the chip: "Claude didn't answer on 6 nights (provider error). Those nights are not counted." On the Facts card: "Claude couldn't answer. We'll ask again." instead of "waiting". | K-7 (list:15–36, merged.md:121), K-6 fix (list:7). K-15/K-16 morning alert (merged.md:233–260) |
| A-4 | "OK, what do I do now?" "Why am I not in AI answers?" gives AI's own reasoning: "The answers lean on reviews and city guides…" with a source table that AI made up from memory (`releases/55-39-screens/31-why-reply-w1440.png`). Our own footer says "This is AI's explanation, not a measurement" (`texts.js:471`). | No sources reach us: `request_json` / `response_json` exist (c171:145–146) but are not in the samples. | Citations per answer (url, domain, rank, kind), or an honest "answered from memory" flag. | In the answer popup: "AI cited these pages" (dated). In Why: "Pages AI cited in answers that didn't name you". | K-42 (merged.md:615) after K-12 (merged.md:191). №14 (t:1242), №10 why by place (t:1238) |
| A-5 | "Has AI read my website?" "From your website · nothing yet" (A06). The empty text says "It's checked by hand for now, so it can take a while" (`texts.js:767`). The "Check again" button only re-reads our list, and nobody re-reads the site. | `air_web_offerings` has no fetch status or date of the read itself (c171:181–193). | A fetch log (status, robots, fetched_at) **and an owner trigger** "read my site again", capped. | "Read on 2 Dec · allowed by robots.txt · 3 pages" + "Read again (1 left this month)". | Fetch log: K-32 (merged.md:473). **No owner-started re-read is named** (N4) |
| A-6 | "Does AI actually know my fact?" Every fact answer starts "Your fact: … I have nothing else: no address, opening hours or prices" (B08; `releases/55-49-screens/13-all-marked-w1440.png`). That measures an echo of what we just told it, which is a known fact. | Fact checks send the fact in the prompt: the sample answer repeats it back (c171:371–372). | A neutral question that never contains the owner's fact (J4). | A "Asked without telling AI" column next to the echo answer. Only that column counts as "AI knows". | K-22 (list:71, merged.md:333) |
| A-7 | "I fixed it. Did it work?" After acting on Why, nothing on the chart marks the change. There is no before/after on "named in N of M". | No place to record what the owner changed or when. Rechecks exist only as ideas, and only for facts. | (1) An owner change log `{air_place_id, happened_on, kind, note}`. (2) Rechecks on the same served model. | A vertical marker on the analytics chart: "You: added 'flat white' to menu page · 3 Dec". Under it a strip: "named in 2 of 9 before · 5 of 8 after · same model gpt-4o · this does not prove the cause". | Rechecks: K-26, K-30 before→after for facts (merged.md:445), K-53 schedule (merged.md:771). **Markers for owner changes on the question chart are not named** (N1) |

---

## Persona B: a hotel marketing head (The Ned)

**Path.** Analytics (B01) → "Read the latest answer" popup (B02) → "Who else gets named" (B03) → "Compare all questions" (B04) → "How AI answers see this offer" / "How each AI sees this offer" (B05, B06) → "Summary of AI answers" (B07) → Facts (B08) → "From your website" (B09) → "Suggested from AI answers" (B10) → the map, searching a rival hotel (B12).

What works: the popup is rich (findings, places named with their quotes, full answer, follow-up chat). Compare gives honest fractions per question × model (B04). Where they stop:

| # | What they wanted | Where it shows | Backend data that would answer it | Screen we would build | Already requested? |
|---|---|---|---|---|---|
| B-1 | "Where are these rivals? Are they on my street?" Every rival in the popup and in "Who else gets named" has a "Map ↗" (B02, B03). That link is a Google Maps **text search by name** (`texts.js:1501–1516`). | Recognised places have only title, notes and category (c171:131–136): no coordinates, postcode or ID. | Coordinates from open data (FSA register + OS Open Names) with precision, source and match status. One record per real place (dedupe). | "Who else gets named": a distance column ("1.2 km") and a small map with you and the named rivals. A filter "within 1 km of you". | K-81 (merged.md:1167), K-74 dedupe (merged.md:1067). №1 (t:1229) |
| B-2 | "Across all my questions this month, who gets named instead of me?" Every reader is one question × one model: "From all 7 ChatGPT answers" (B03). The chart call needs `air_question_id` and `air_llm_id` (c171:275–278). | No per-place, per-period summary. | Per place and period: answers / failed / named per question × model, plus "named instead" with answer counts. | A monthly page: "Named instead of you (A–Z), with N of M". No percentages, no share of voice, no league table. | K-41 (merged.md:601) |
| B-3 | "Is this a trend or noise?" The chart reads "Usually 2nd · Best 1st" from 7 answers (B01). Nothing says whether 7 is enough or whether a jump is chance. | No runs and no noise flags. Answers carry only `created_at` (c171:610–640). | Runs as objects (one night = one unit) and `small_sample` / `within_noise` computed on the backend (n ≥ 24 rule). Repeats or a control question. | A grey "within noise" band. "7 answers on 7 nights: too few to call a trend". | K-9 (merged.md:149), №3 flags (t:1231), K-27 (merged.md:403) |
| B-4 | "What did AI read about us?" The popup shows the answer and quotes, but no sources (B02). | As A-4. | As A-4. | As A-4, plus "pages to fix first". | K-42 |
| B-5 | "Tell me if this answer is wrong, and fix it." The popup footer says "Something looks wrong in this answer? Tell us at hello@zeroeight.app" (B02; `texts.js:609`). | No route to report an answer. | `POST /responses/:id/reports {reason_code, note}` with a status the owner can see. Feeds moderation and labelled data. | A "Report this answer" button with reasons (wrong place, wrong fact, offensive, other) and "We're looking at it · reply within 5 working days". | Not named for AI check answers (N3). K-85 covers complaints about public quotes (merged.md:1223) |
| B-6 | "I added the suggestion. Why is it still a suggestion?" "Suggested from AI answers" (B10) has chips. Adding one to offers creates a new offer, but does not link it. | `air_suggested_offerings.air_offering_id` exists (c171:162), but there is no write route. The mock notes "POST /offerings never links a suggestion (no endpoint for it in the contract)" (`mock/server.js:120`). The page hides suggestions by title match. | Accept / dismiss a suggestion, which sets `air_offering_id` or `dismissed_at`. | A chip with "Add" and "Not us". The offer later reads "Added from AI's suggestion · 26 Oct". This also gives us a count of accepted suggestions, a sales proof point. | Not named (N2) |
| B-7 | "Am I on the public map? Where am I named?" Searching "Corinthia" on the map gives "No landmark or neighbourhood matches 'Corinthia'" (B12; `en.ts:259`), although Corinthia London is named 7 of 16 at Trafalgar Square on the same mock (C03). | The map can find a named place only by reading every landmark's answers in the browser: "at most 49 requests, one at a time" (`en.ts:1062`). | A place index per period (which landmarks named it, with N of M). Public names only after the quote and negativity gates. | Search a place → "Named near 3 of 17 landmarks we asked at" → open each one. | №3 `answer_places` (t:1231), K-78 (merged.md:1125). The search use is not spelled out (N6) |
| B-8 | "Send me what changed every Monday" / "a PDF for my GM." Only one answer at a time can be saved as PDF (B02). | No period export, no digest. | A place export for a period. A Monday digest without an LLM. | "Monthly report" link. A Monday e-mail with three lines of fractions. | K-20 (merged.md:303), K-40 (merged.md:587), K-52 (merged.md:757) |

Bored moment: the offer readers (B05, B06) and Summary (B07) are long AI essays. The Summary itself warns "Its numbers are the AI's own count and may differ from the chart" (B07). A counted summary (K-41) would let us put real fractions next to the essay.

---

## Persona C: a journalist who got a link

**Path.** A shared link `/ai-connect/london/?anchor=2`, signed out, on desktop (C01) and on a phone (C09) → then signed in (to see what the link would show): start (C02) → Trafalgar Square drawer (C03) → a place row (C04) → "What this map can't tell you" (C05) → Answers (C06) → Words (C07) → Share (C08). Album: postcard `london-releases/L-2e-screens/17-postcard.png`, What changed `04-what-changed-populated.png`, Magnets `11-magnets-done.png`.

| # | What they wanted | Where it shows | Backend data that would answer it | Screen we would build | Already requested? |
|---|---|---|---|---|---|
| C-1 | "Let me see it." The shared link shows "You are not signed in. Your access link is missing or has expired" over an empty map, on desktop and phone (C01, C09; `en.ts:692`). A journalist never gets past this. | Every endpoint needs a JWT. Public read is a TZ request (t:1221, t:1234). | A cookie-free public section that serves numbers only (nightly aggregates), with codes and slugs on points, and a meta file (data revision, models, method). | The same drawer, signed out, with fractions only: "AI named 20 places in 142 answers here". | №6 (t:1234), K-75/K-76/K-78/K-79 (merged.md:1083–1152), list:122 |
| C-2 | "How near is 'near'?" The Places table at Trafalgar Square lists The Ned first (C03). On the mock's own points The Ned is about 2.7 km away (straight line between `mock/server.js:1231` and `:1232`). The map around the landmark draws rings and no places (C03). | No coordinates for named places (c171:131–136). The Magnets panel says it outright: "'Near' means in answers to questions asked at that landmark; we don't know where the place is" (`en.ts:1079`). | Coordinates (as B-1), then the distance from the landmark for each mention. | **The web**: lines from the landmark to each named place, thickness by "named in N of M", the distance on hover. A line "within 1 km: 6 of 20 places named". See "The web" below. | №1 (t:1229), K-81. L-2e spec §10 lists it as cut (`london/docs/L-2e-spec.md:391`) |
| C-3 | "Can I quote these words?" Words: "Answers from gemini-2.5-pro not read here until a legal check" and "Only 11 answers – too few to count words" (C07; `en.ts:943`). Quotes and hidden gems are signed-in only. | No quote status or negativity flag (№12), and provider terms are not gated per output. | `quote_status`, `negative_mention`, a decision log, and one public serializer that applies provider terms. | Public quotes with model and date, and a "Report this quote" link. | №12 (t:1240), K-82, K-84, K-85 (merged.md:1181–1236) |
| C-4 | "Is this a story? Is it changing?" What changed shows two lists and says "Lists change from week to week, often by chance… Not a ranking" (`en.ts:1052`; album 04-what-changed-populated). | As B-3. Also nothing frozen to cite: numbers move with every night. | Runs (K-9) and noise flags. A monthly index feed. Immutable snapshots with a correction log. | "AI's London, November: …" with a "Cite this (snapshot 41)" link. | K-9, K-92 (merged.md:1321), K-94 (merged.md:1349) |
| C-5 | "Do these places even exist?" | No register match. | FSA register match with a measured error rate (never "doesn't exist"). | "18 of 20 named places matched to the FSA register (error rate x)". | K-99 (merged.md:1421), hackathon 21 Nov "Reality Check" I16 |
| C-6 | "Give me an embed or a short link." Share offers only "Postcard (PNG)…" and "Print / PDF…" (C08; `en.ts:1147–1148`). The postcard prints the whole long URL with layers and anchor (album 17-postcard). | Server-side short links, og:image and oEmbed are not built. | `/f/:slug` → 302, a nightly card image per landmark (numbers, no business names), oEmbed. | "Copy link", "Embed", and a card that looks right when pasted into a CMS or X. | K-91 (merged.md:1307). L-2e spec §10 (`L-2e-spec.md:395`) |
| C-7 | "Which sites does AI rely on for London?" Words → "Links in these answers: No links… The sources an assistant searched are not passed to this map yet" (C07; `en.ts:1031`). | As A-4. | City-wide `domains_cited_30d` (domains and counts only). | "AI's London is written by these sites" (alphabetical, counts). | K-42 |

Confusing moment: C05 "What this map can't tell you" is honest and good, but four of its five lines are things the backend could partly answer later (sources, distance, aggregates). The other one, "How many people ask these questions" (`en.ts:642`), we cannot answer, and we should keep saying so.

---

## Persona D: a council officer (economic development, Richmond)

**Path.** Map start → Neighbourhood "Richmond" (D01) → "Compare two boroughs" empty (D02-compare-boroughs) then Westminster vs Richmond (D02-compare-westminster-richmond). Album: borough facts `london-releases/L-2c-screens/60-facts-camden-1440.png`, town centre card `london-releases/L-2d-screens/card-west-end-1440.png`.

| # | What they wanted | Where it shows | Backend data that would answer it | Screen we would build | Already requested? |
|---|---|---|---|---|---|
| D-1 | "What does AI say about my borough?" The Neighbourhood box answers "No neighbourhoods found" for Richmond (D01; `en.ts:281`). The mock's `/districts` holds one row, "city" (`mock/server.js:335`). | We do not know whether staging districts are boroughs or hand-drawn areas, and they have no GSS code (B-16, `london/docs/L-2-spec.md:1321`). | Districts = 33 boroughs with GSS codes (polygons for any extra areas), plus monthly per-borough aggregates. | A borough panel: "AI was asked at 2 landmarks here; it named 31 distinct places in 96 answers (Nov)". | B-16, №7 (t:1235), K-75, K-93 (merged.md:1335), K-101 (merged.md:1449) |
| D-2 | "Put AI next to the official numbers." Compare shows four official rows and says "Official statistics, not AI answers" (D02; `en.ts:1134`). | Same as D-1. | Same aggregates per borough. | AI rows in Compare (answers, distinct places named, landmarks asked), each with its own source line and n. | K-93 |
| D-3 | "Of the 2,714 food businesses in the West End, how many does AI ever name?" The town centre card counts register rows and stops there (album card-west-end-1440). | No register match for named places. | Town centre × month: N register food businesses, K distinct named by AI, the answers behind it, and the error rate. | One line on the card: "AI named 23 of 2,714 (Nov 2026, 3 models, match error x%)". | K-3 (merged.md:63) needs K-1 and K-81 |
| D-4 | "Which parts of my borough does AI never mention?" | "Blank means not asked, not nothing there" (`en.ts:646`). With only the landmarks we ask at, blank areas are not findings. | Coverage per area (landmarks asked, nights), so "not asked" and "asked, nobody named" can be told apart. | A "Coverage" layer (planned at t:250) and the line "Asked here on 0 nights". | №3, K-17/K-18 cadence (merged.md:261–288) |
| D-5 | "Visitors don't all ask in English." The borough lines show census languages (album 21-borough-languages), yet every answer is in English. The backend adds "give answer on english language" to every request (a known fact). | No `language` on questions or answers (c171:122–129, t:1230). | A language field on questions and answers, and the English suffix made optional per question. | "Asked in French at King's Cross: …" next to the English column, with n for each. | №2 (t:1230), K-77 in part (merged.md:1111) |
| D-6 | "I need a file for my report or a grant bid." Print / PDF exists (album 19-print-sheet). | No dated open file. | A monthly Data Package without answer text, and grant figures. | "Download November numbers (CSV, OGL/CC BY)". | K-95 (merged.md:1363), K-103 (merged.md:1477) |

---

## The web ("паутина"): planned on day one, still blocked on one backend field

- **What was planned.** The TZ's layer list has `Lines to places`, switched on automatically when a landmark is chosen (t:250, t:326). The spec of the lines: from the chosen landmark to the places in its answers, 0.5 / 1 / 2 / 3 px by frequency, the hovered place 2 px, only the top places (t:413). It is on the MVP acceptance list (t:1076) and in decision 23 on the map's look (t:1154).
- **Why it isn't there.** "Places on the map: `air_recognizeds` has no coordinates, so there are no place points, no lines to places and no `Where AI points` cells" (t:1220). Request №1 calls this a stop-factor (t:1229). The MVP table marks it "waits for №1" (t:1054). L-2e cut "Places on the map, Replay 'orbits', Magnet threads" for the same reason (`london/docs/L-2e-spec.md:391`). The live screen shows the gap: C03 has 20 places in the table and an empty map inside the walk rings.
- **What the backend must give for us to draw it.**
  1. Coordinates per named place, with `geo_precision`, `geo_source` and `match_status`. Publish only confirmed matches (K-81).
  2. One record per real place (K-74).
  3. A per-landmark aggregate: top places with "named in N of M" (K-78 / №3).

  With those, the frontend draws the web, Replay orbits, Magnet threads (the Magnets list already exists, album 11-magnets-done) and distance lines. No front-end guessing.

---

## Walls ranked by how many people hit them

| Wall | Hit by | Backend item | Size (from the K list) |
|---|---|---|---|
| Named places have no position or ID | B-1, B-7, C-2, C-5, D-3 (and the web) | K-81 + K-74 (№1) | 3 backend days + ~2 days of our labelling (merged.md:1175) |
| Nothing works without signing in | C-1, C-3, C-6, D-1 | K-75/76/78/79 + K-84 (№6, №3) | ≈3.75 days for the public section (list:122) |
| No sources | A-4, B-4, C-7 | K-42 after K-12 | 1–1.5 days (merged.md:615) |
| "Failed" looks like "waiting" or "not named" | A-3, and every fraction | K-7 | 1.5 days (list:15) |
| No before/after | A-7, B-3 | K-26/K-30/K-53 + N1 | 1 + ? + 1 days |
| Only per question × model | B-2, D-1, D-2 | K-41, K-78, K-93 | 1.5 days for K-41 (merged.md:601) |
| Trend or noise | B-3, C-4 | K-9 + №3 flags + K-27 | 1.5 days for K-9 |
| Facts measure an echo | A-6 | K-22 | 1.5 days (list:71) |
| A place has no area | A-1 | K-39 13a + K-23 | 0.25 + 1 day |
| No short link or embed | C-6 | K-91 | 1.5 days |

---

## New from this walk (not found by grep in merged.md K-1…K-105 or `docs/hackathon-2026-12-01/`)

- **N1. Owner change log → markers on the analytics chart.** `air_place_changes {air_place_id, happened_on, kind (website|menu|listing|reviews|other), note, created_by}`, plus GET and POST. The front draws a marker and a before/after strip with n, on the same served model only, labelled "your note, not a cause". It makes K-26/K-53 rechecks readable for questions, not only facts. Sales: "did my fix work" is the reason to pay for month two.
- **N2. Accept or dismiss a suggestion.** Write `air_suggested_offerings.air_offering_id` (c171:162) and a `dismissed_at`, through `PATCH /suggested_offerings/:id`. Today the page hides chips by title match (`mock/server.js:120`). This also gives "accepted N of M suggestions", a proof point.
- **N3. "Report this answer" from the popup.** Replaces the e-mail line (`texts.js:609`) with `POST /responses/:id/reports {reason_code, note}` and a visible status. The reports become labelled data for extraction quality, and the right-of-reply log for the public map.
- **N4. Owner-started website re-read, capped.** `POST /places/:id/site_reads` → 202 + status, on top of K-32's fetch log. Today it is "checked by hand" (`texts.js:767`).
- **N5. First round at sign-up for a signed-up business.** Queue every new question once, under the cap, instead of "Asked tonight" (`texts.js:371–372`). Show its status and e-mail the result (with K-51). K-45 does this only for anonymous teasers.
- **N6. Search a named place on the map.** A place index for the period (№3 `answer_places`, t:1231), exposed for search. Public names only behind K-84/K-85. Today: "No landmark or neighbourhood matches" (B12).

None of N1–N6 needs an LLM call except N5, which needs the K-11 cap. None shows a ranking or a percentage.

---

## Screenshots

New, from this walk (`docs/backend-ideas-2026-12-04/discover-walk-shots/`, 31 PNG, 8.4 MB):

- **Persona A:** A01 start (form), A02 form filled, A03 offers empty, A04 analytics without offers, A05 offers added, A06 analytics (the mock invents history), A07 new question form, A08 "Asked tonight".
- **Persona B:** B01 analytics, B02 answer popup, B03 who else gets named, B04 compare all questions, B05 offer in answers, B06 offer per AI, B07 summary, B08 facts, B09 from your website, B10 suggested, B12 map search "Corinthia".
- **Persona C:** C01 signed-out link (desktop), C02 signed-in start, C03 Trafalgar Square places, C04 place row The Ned, C05 what this map can't tell you, C06 answers, C07 words, C08 share menu, C09 signed-out link (phone 390).
- **Persona D:** D01 neighbourhood "Richmond", D02-compare-boroughs (empty), D02-compare-westminster-richmond.

From the albums:
- `releases/55-39-screens/31-why-reply-w1440.png`
- `releases/55-49-screens/02-first-visit-w1440.png`, `13-all-marked-w1440.png`
- `london-releases/L-2c-screens/60-facts-camden-1440.png`, `80-service-panel-problems-1440.png`
- `london-releases/L-2d-screens/card-west-end-1440.png`
- `london-releases/L-2e-screens/02-drawer-places.png`, `04-what-changed-populated.png`, `11-magnets-done.png`, `17-postcard.png`, `24-signed-out-night.png`

**Not verified.**
- How the real backend words the questions it writes for a cafe (the mock's wording is its own).
- What staging `/districts` holds (B-16).
- Whether the real `/questions` and `/points` are scoped per company (B-7).
- Any number on these shots as a statement about real AI answers.
