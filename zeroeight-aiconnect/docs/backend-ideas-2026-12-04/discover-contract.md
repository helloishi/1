# Discover: contract 1.7.1 and the frontend walls

Written 4 Dec 2026. Question: where do our two frontends show less than they could, or show an honest empty state, because API contract 1.7.1 lacks a field, a route or an aggregate? For each wall: where it sits in the code, what the user sees today, the smallest backend addition that removes it, and what we could then build on the frontend.

**Keys.** `c171:NNN` is a line of `ai-connect/zeroeight-api-air-v1-contract-1.7.1-202611301500.txt` (read in full, 1,142 lines). `app.js`, `texts.js` and `api.js` sit under `ai-connect/`, and `src/…` paths under `london/`. `№N` is a TZ §15 request (`ai-connect/London-Through-AI-Eyes-TZ.md:1229-1246`). `B-N` is a map-spec backend question (`london/docs/L-1-spec.md:1388-1406`, `L-2-spec.md:1314-1323`, `L-2c-spec.md:737-740`). `q:N` is a question in `docs/backend-questions-1.5.0.md`. `K-N` is an idea from the backend hackathon (`docs/hackathon-backend-2026-12-02/merged.md`, with the December plan in `Список-для-бэкенда.md`). Day estimates are quoted from that plan; "not estimated" means the plan gives none.

**Method.**
- Read the contract from top to bottom.
- Grepped `app.js` (9,710 lines), `texts.js` (3,292 lines) and `london/src` (477 files) for "backend", "needs №", "B-", "waits", "honest" and "not in the contract", then read the code around each hit.
- Looked at these screenshots: `london-releases/L-1-screens/15-answer-level-exact-request.png`, `L-2e-screens/02-drawer-places.png`, `11-magnets-done.png`, `24-signed-out-night.png`, `releases/55-42-screens/aicheck-analytics-1280.png` and `releases/55-49-screens/07-to-check-w1440.png`.
- No live stand was opened. The local mock was not started for this pass, because the code paths and screenshots were enough. Anything not checked against the real backend is marked **not verified**.

The full table-by-table inventory of 1.7.1 is already in `docs/hackathon-backend-2026-12-02/context-contract.md` and is not repeated here. This file is the bridge from that inventory to the screens.

---

## 1. The short list: the walls worth the most

| # | Wall (what the user cannot get today) | Smallest backend addition | What we build next | Why it matters | Size (from the plan) |
|---|---|---|---|---|---|
| W-01 | A failed answer can look like "not named". Counts include failures | `status`, `error_code`, `finish_reason` on every response row, analytics point and nested fact response | Failures left out of every fraction and said by name. An honest "Claude not answering since 28 Nov" line | Truth of every number we sell or publish | K-7, 1.5 d |
| W-04 | No record of which model really answered. On 11 Dec gpt-5 goes, and the chart will mix models silently | `requested_model`, `served_model` per response; `/llms` + `label`, `retires_on`, `replaced_by_air_llm_id` | A model-change line on charts, before/after per model, a migration notice | Deadline 11 Dec 2026 (gpt-5), then 14 Jan 2027 (gpt-4o snapshots) | K-8, 0.5–1 d |
| W-03 | The page guesses which mention is "your business" | `is_place` (or `air_place_ids[]`) on each mention in `/analytics_data/:id`, taken from `air_matches` | Exact "you" highlight, the right row in "Who else gets named", quotes about you | AI check's core promise | not estimated (one serializer field) |
| W-20/21 | Facts measure echo; a failed check waits forever; there is no re-ask | `kind: neutral` facts (J4); `answer_status`; `POST /facts/:id/recheck` making a numbered round | "What AI says when asked neutrally", before/after per round | The paid "fix a fact" product | K-22 1.5 d; K-26, K-25 not estimated |
| W-10 | The Insights matrix and rivals need one request per question × model and one per answer | `GET /places/:id/overview?from&to` (cells k/n per question × model) and `…/named_with` (rival rows) | An instant matrix, a monthly verdict line, a weekly email, a printable report | Sales: the report is the product | K-41 not estimated; K-20 0.5 d |
| W-36 | No export, no report link, no order | `GET /places/:id/export?from&to`; a revocable report token; a Stripe webhook | "Send this report to your manager", CSV, payment | Money | K-20 0.5 d; K-40 2 d; K-36+37 1 d |
| W-13 | Named places have no coordinates: no web of lines, no hexes, no Distance column, and Maps links are guessed | `lat`, `lng`, `postcode`, `geo_precision`, `google_place_id` (the id only), `chain_status` on `air_recognizeds` | The web (`Lines to places`), `Where AI points`, Distance, Replay orbits, correct Maps links | The picture the press would print | K-81 not estimated |
| W-11/12 | No per-landmark summary: plaques without numbers, city counts read in the browser | `GET /map/points?from&to&llm` with per-point summary; `GET /map/answer_places` | Plaque numbers, four landmark states, city counters, instant magnets | Public map and press | K-78 not estimated |
| W-31 | A signed-out visitor sees "You are not signed in" over an empty map | `/api/air/v1/public/map/*`: numbers only, no answer text until W-27 | The public map | Media; the top of the sales funnel | K-75+76+78+80, 3.75 d |
| W-27 | No quote status, no negative flag | `quote_status`, `negative_mention`, `claim_categories[]` on mentions | Public quotes, signed-out Replay and gems, an owner alert "AI warns about X" | The gate for public text and press | K-82, K-85 not estimated |
| W-28 | Sources are not passed; only links typed in the text are shown | `citations[] {url, host, title}` per response (from `response_json`), plus a `web_search` flag | A Sources tab; "which sites AI reads about your area" | Press and owner advice | K-42, K-12 0.5 d |
| W-35 | No way to leave a request ("Is this your business?", "Ask here") | `POST /public/requests` with retention | Leads from the map into AI check | Sales from media traffic | K-88 not estimated |
| W-22 | "From your website" cannot say whether the site was read | `read_status`, `fetched_at`, `http_status`, `evidence_quote` per finding | "Read on 3 Dec: 6 claims, each with the sentence from your page", and "your site blocked our reader", which leads to site-check | Truth, plus a site-check upsell | K-31 not estimated; K-32 1 d |

---

## 2. The walls in detail

### A. Numbers that can be wrong today

#### W-01 No answer status: a failed answer can read as "not named"
- **Where.** AI check gets chart points with only `{id, created_at, mentions_count, min_position}` (c171:1021-1026). One rule decides "named" (`texts.js:990`, `texts.js:997-1000`), and every point counts in "named in k of n" (the matrix: `app.js:4693-4696`, `app.js:4888-4895`; the agreement line: `app.js:3551-3560`). The answer popup on such a point says `The full answer isn't available` (`texts.js:298`, `app.js:8402`) while the chart still counts it. London can only treat a null or blank `response_text` as failed (`src/api/mapAdapter.ts:147-154`); an answer cut off at the token limit still counts as a full answer.
- **Today.** In AI check, if `/analytics_data` returns a point for a failed call, that point shows as `Not named` and lowers "ChatGPT named The Ned in 5 of its 7 answers" (screenshot 55-42). Whether it does is **not verified**: the contract is silent (c171:1016-1040). London says `{model}: {k} of {n} answers failed and are excluded` (`src/copy/en.ts:507-508`) or `· {k} empty answers left out` (`src/copy/en.ts:553-554`), but it cannot tell failed, refused and truncated apart. Claude has failed with "max_tokens: Field required" since 28 Nov.
- **Backend.** On `/responses` rows, `/analytics_data` points and the nested `fact_checkings[].response`: `status` (ok / incomplete / failed / refused / pending), `error_code`, `finish_reason`. The `extracted` column already exists (c171:148). Exact values are in K-7 (`Список-для-бэкенда.md` item 2). Also B-3.
- **Frontend then.** Only `status = ok` in denominators, in both products. "Claude: 6 of 24 failed and are excluded" in AI check as well. A per-model health strip ("Claude: no answers since 28 Nov"). Truncated answers marked as such.
- **Value.** Every fraction we sell, print or publish depends on it.

#### W-02 "Not analysed yet" is not the same as "named nothing"
- **Where.** `src/api/model.ts:113` ("May be empty: named nothing, or not extracted yet (B-15)"), `src/api/queries/mentions.ts:1-3`, `src/features/landmark/model/summary.ts:47`, `src/features/service/model/problems.ts:24`.
- **Today.** London treats a 404 from `/analytics_data/:id` as "no analysis yet" and says `{k} of {n} answers aren't analysed yet and are left out here.` (`src/copy/en.ts:545-546`). A `mentions: []` reply for an answer not yet extracted cannot be told apart from "named nothing", so it lowers `Named (of N)`. AI check's chart points carry no flag at all.
- **Backend.** `extracted` on response rows and analytics points (the column is c171:148). For a response not yet extracted, `/analytics_data/:id` returns `{extracted: false, mentions: []}`, never a bare `[]`. B-15, part of K-7.
- **Frontend then.** Exact denominators, and an "analysed k of n" line only when needed.

#### W-03 Which mention is the owner's business: guessed today
- **Where.** `oursOf()` in `texts.js:1289-1302`: the mention at `min_position`, and on a tie the one whose title equals the place title. When the point is unranked, only a title match counts. Rivals are grouped by `recognized.id`, or else by the normalised title (`texts.js:1321-1328`). The popup tags the guessed row `your hotel` (`app.js:8397`).
- **Today.** If AI writes "The Ned London" while the place is "The Ned", and the point has no position, the row is not marked as yours. Your quotes may then sit under a "rival" row in "Who else gets named". The backend knows the answer: `air_matches` links `air_place_id` to `air_recognized_id` (c171:70-74), and that link is presumably how `mentions_count` and `min_position` are computed (**not verified**). No route exposes it.
- **Backend.** On each mention in `/analytics_data/:id`: `is_place: true|false` for the place asked about (or `air_place_ids: []`). One serializer field over an existing table. The hackathon also asks for unique indexes on `air_matches` (K-74).
- **Frontend then.** Exact highlighting in the answer, a correct "you" row, "what AI says about you" quotes, and the printed report.

#### W-04 Which model really answered: model swaps are invisible
- **Where.** `src/features/landmark/answerLevel/ExactRequest.tsx:1-3` ("Model requested / served … have no data on 1.6.0 … B-4, №9"). AI check step 3 shows `/llms` `model` ("ChatGPT · gpt-4o", screenshot 55-42). `/llms` is `{id, active, model, provider}` only (c171:512-526). The sample has no id 3, which responses use (c171:640; B-5).
- **Today.** When gpt-5 is turned off on 11 Dec 2026, and gpt-4o snapshots on 14 Jan 2027, the backend may change the model behind an id, or add a new id. Either way the chart line under "ChatGPT" will mix models without saying so. The header chips on the map show raw ids (`claude-opus-5-5`, screenshot L-2e 02).
- **Backend.** `requested_model` (a copy at request time) and `served_model` (what the provider returned) per response. `/llms` + `code`, `label`, `retires_on`, `replaced_by_air_llm_id`, and every model that has answers, active or not. №9, K-8.
- **Frontend then.** A vertical line "model changed" on the AI check chart and in the map's What changed. "Answers before / after the switch". Human labels. A notice "gpt-5 retired on 11 Dec; its answers stay in history".
- **Value.** The before/after promise survives the deadline. Without it the January story is unreliable.

#### W-05 "Exact request" is not the exact request
- **Where.** `ExactRequest.tsx:1-3`. Screenshot L-1 15 shows the label `Text sent to the model` above the bare question.
- **Today.** The backend always appends "give answer on english language" to every LLM request. Whether `request_text` stores that suffix is **not verified**: the samples do not show it (c171:614, c171:371). The system prompt is not shown either; `air_prompt_id` is in the schema (c171:140) but in no JSON, and there is no prompts route. So the method line we show the press is incomplete.
- **Backend.** `air_prompt_id` on response rows + `GET /prompts/:id` (`text`, `version`, `prompt_type`), or one `request_full` string with exactly what went to the provider. Plus `web_search: true|false`. B-4, K-12.
- **Frontend then.** A complete, citable "Exact request": the system prompt and version, the language instruction, web search on/off. This is the methodology journalists ask for.

#### W-06 No run date, no run kind, no schedule
- **Where.** The map takes the check date from `created_at`, converted to the Europe/London day (`src/api/mapAdapter.ts:166-168`; TZ §15 dictionary). Test and stability runs count like nightly ones (`london/docs/L-1-spec.md:741`). The calendar with dots on check days is not built (`src/features/filters/UpTo.tsx:3`). AI check promises `AI assistants will be asked this question tonight. Answers will appear on the chart tomorrow.` (`texts.js:368-372`) without knowing the schedule.
- **Today.** If the night fails for one model (Claude since 28 Nov), the "tomorrow" promise is wrong for that model and the page cannot know. A test run by the backend team shows up in public numbers.
- **Backend.** `air_runs {id, run_date (London), run_kind plan|test|stability, status}`; `air_run_id`, `run_kind` on responses; `GET /runs?from&to`; `last_check`, `first_checked_on`, `next_planned_on` per point or question. №3, №17, K-9 (1.5 d), K-79.
- **Frontend then.** Check-day dots on `Up to`, a true "next check tonight", tests left out, and "Asked on 24 days" city-wide.

#### W-07 What `position: null` means, and how long the list was
- **Where.** `src/api/model.ts:105` ("null counts for named but never for first 3"). AI check's `Not ranked` lane (`texts.js:991-995`; the bottom band in screenshot 55-42). `Typical list length` was cut (`london/docs/L-1-spec.md:86`).
- **Today.** "named 3rd", but never "3rd of 5". A place named in prose after a list is grouped with places named once in a sentence.
- **Backend.** A documented meaning of `position: null`, plus `list_len` per analysed answer. B-14, K-82.
- **Frontend then.** "2nd of 5 in this answer", `Typical list length`, and a fairer "In AI's first 3".

#### W-08 The same place under many spellings
- **Where.** Map caption: `Same names are not merged. Not a ranking.` (`src/copy/en.ts:1079`; screenshot L-2e 11). AI check falls back to the normalised title when there is no id (`texts.js:1321-1328`).
- **Today.** "Swissôtel Kamelia" and "Swissôtel Resort Sochi Kamelia" can be two rows (the contract's own summary notes the spellings, c171:887). Counts split, and the leader may change.
- **Backend.** A canonical id on `air_recognizeds` (a merge table or `canonical_id`, optionally the Google place id, which may be stored), plus unique indexes. K-74, part of №1.
- **Frontend then.** One row per real place, "also written as …", and honest totals in Magnets and in "Who else gets named".

### B. Lists fetched whole and no aggregates

#### W-09 `/responses` returns the whole history with full texts
- **Where.** `src/api/endpoints.ts:44` ("exactly that one parameter … All rows, all time (B-8)"). AI check reads the list on popup open, on "why", on "Check for the reply" and every 2 minutes after a lost follow-up (q:102). Contract: exactly one of `air_question_id` / `air_offering_id` (c171:606-608).
- **Today.** Each landmark click costs 1 + Q + N requests (Fulham Broadway over 30 days ≈ 1 + 6 + 96, B-8), and the bytes grow every night. The TZ target of ≤ 1 s on a fresh click is at risk (`L-1-spec.md:700`).
- **Backend.** `?from=&to=` (London dates), `&air_llm_id=`, `&category=`, `&limit=&after=`. The same for `/summaries` and `/fact_checkings`. Plus `/questions?air_point_id=`. №4, K-77 (0.5–1 d).
- **Frontend then.** Fast drawers, a period read on the server, no growth problem.

#### W-10 AI check Insights: one request per question × model, and one per answer for rivals
- **Where.** `/analytics_data` needs place + question + model, all three (c171:275-278). The matrix queues every cell, two at a time (`app.js:4342`, `app.js:4839`), and totals come only "from the loaded cells" (`app.js:4693-4696`). "Who else gets named" reads `/analytics_data/:id` for every answer, one at a time (`app.js:5404-5417`). Period filtering happens in the browser (`texts.js:1098`).
- **Today.** "Compare all questions" fills cell by cell with Cancel and "stopped" states. Rival rows wait for N detail reads. There are no server-side numbers to put into an email or a report.
- **Backend.** `GET /places/:id/overview?from&to` → `[{air_question_id, air_llm_id, answers_ok, named, best_position, usual_position, last_answer_at}]`. `GET /places/:id/named_with?from&to&air_llm_id` → `[{recognized_id, title, named, best, by_llm}]`. Both use the W-01 status and the W-03 match. K-41, K-20.
- **Frontend then.** An instant matrix, a "this month" verdict line, "your weakest question", a weekly email body, a printable report that needs no browser loop.
- **Value.** Turns the dashboard into something we can sell by link and by email.

#### W-11 The map has no per-landmark summary
- **Where.** `src/api/model.ts:10-14` ("the two asked states need №3"). `src/map/style/landmarks.ts:100`. `src/features/phrase/PhraseLine.tsx:4` ("No landmark counter (№3)"). `src/features/phrase/phraseText.ts:3`. `src/features/filters/Period.tsx:2` ("Asked on 24 days … needs №3"). `src/features/filters/AppliesNote.tsx:1-2` ("plaques carry no numbers until №3"). `src/map/FocusList.tsx:3`. `src/features/filters/searchMatch.ts:3` (no "asked / not asked" groups). `src/features/filters/Search.tsx:3` ("Nothing shows on focus (№3, №18)").
- **Today.** Every plaque looks the same. The line above the map has no counter ("Asked at 120 of 632 landmarks"). The note under Period says it applies only to "the landmark you open". Search shows no groups (screenshots L-2e 02, 11).
- **Backend.** `GET /map/points?from&to&llm&lang` → per point `{answers_ok, places_named, top3[], last_check, small_sample, within_noise}`; `GET /map/answer_places` (answer → point → recognized ids); `GET /map/meta` (models, default languages, `data_rev`). Nightly static files are enough. №3, №17, K-78, K-79.
- **Frontend then.** Plaque numbers, the four TZ states, city counters, "Recently asked", search groups, and `Where AI points` once W-13 exists.

#### W-12 City-wide reads are done in the browser
- **Where.** Magnets: `src/features/magnets/magnetRead.ts:1-6`, capped at 48 answers per landmark and 1,200 requests (`src/config.ts`, Q-6). The service panel cannot count problems city-wide without loading every landmark (`L-2c-spec.md:117`, B-19).
- **Today.** `Read 1 landmark` → "Reads up to 48 recent answers at 1 landmark … at most 49 requests, one at a time. Kept only until you leave the page." (screenshot L-2e 02). The result is lost on reload.
- **Backend.** Nightly city aggregates: magnets (place → landmarks naming it, k of n per landmark), words and gems counts (K-87), and `GET /ops/summary` (empty answers by model and question, unanalysed answers), behind a role (W-32). B-19, K-60, K-87.
- **Frontend then.** Magnets on load, "more often than across London", and a one-glance problems panel for us.

### C. Places, geography and the web

#### W-13 Named places have no coordinates
- **Where.** `air_recognizeds` = `title`, `notes`, `air_category_id` (c171:131-136). The TZ says what this blocks (`London-Through-AI-Eyes-TZ.md:1218-1223`). The L-1 cut list: place dots, `Lines to places`, rings to places, `Where AI points`, `fitBounds` (`L-1-spec.md:71`). No Distance column (`src/features/landmark/model/placesOrder.ts:2`). `Display` rows wait (`src/state/layers.ts:134-138`, `src/map/style/layerGroups.ts:51`). L-2e defers places on the map, Replay "orbits", Magnet threads, gem chips and street cards (`L-2e-spec.md:391`). In AI check, Maps links are built from the AI's own words (`texts.js:1501` and the rules at `texts.js:1521-1540`); a bare title once opened a different place of the same name (`texts.js:1521`).
- **Today.** The map shows `"Near" means in answers to questions asked at that landmark; we don't know where the place is.` (`src/copy/en.ts:1079`; screenshot L-2e 11). The "web" from the first prototypes, lines from a landmark to the places AI named (TZ `Lines to places`, `London-Through-AI-Eyes-TZ.md:411-413`; "AI Magnets … красивая паутина", `london/docs/ideas-hackathon-2026-11-21.md:11`), was never built for this reason.
- **Backend.** On `air_recognizeds`: `lat`, `lng`, `postcode`, `geo_precision`, `google_place_id` (Google terms allow storing the id only, not names, addresses or reviews), `chain_status`, `chain_uk_locations`. On mentions: `branch_inferred`. Where it comes from is the backend's choice; K-81 proposes open data only (FSA register under OGL, OS Open Names). №1, a launch stop factor.
- **Frontend then.** The web (`Lines to places`, the thickness by frequency the TZ fixes), `Where AI points` hexes (`London-Through-AI-Eyes-TZ.md:420-426`), the Distance column, walking rings that mean something, Replay orbits, Magnet threads on the map, `fitBounds` over places, correct Maps links in AI check, the "Reality check" against the FSA register.
- **Value.** This is the image a newspaper prints. Without coordinates every map feature about places is a list.

#### W-14 Chain or independent
- **Where.** Part of №1 (`London-Through-AI-Eyes-TZ.md:1229`). The TZ Places table has a `Type` column (Independent / Chain / Not sure) that was not built (`London-Through-AI-Eyes-TZ.md:461`).
- **Today.** The map cannot say whether AI favours chains.
- **Backend.** `chain_status` (chain 5+ UK sites, small_group 2–4, independent, unknown) + `chain_uk_locations`.
- **Frontend then.** The `Type` column, a filter, the "independents vs chains" line per landmark. A media story, and the "help independents" positioning on the sidebar ("We help independent businesses get found by AI").

#### W-15 Districts are only a title
- **Where.** `src/features/filters/boroughOfDistrict.ts:1-4` (matched to ONS names by exact title; "When B-16 adds the GSS code, only this file changes"). `src/map/interactions/cameraTarget.ts:14` ("the outline needs №7"). `/districts` sample = `{id, title: "city"}` (c171:344-352). AI check does not call `/districts` because there is nothing to use it for (`app.js:524-526`, q:111).
- **Today.** Borough facts and the selected-borough outline appear only if the title happens to equal an ONS name. `Compare two boroughs` has no AI data (`L-2e-spec.md:405`).
- **Backend.** `gss_code` on `/districts` now; polygons and `neighbourhood_ids[]` on places later. B-16, №7.
- **Frontend then.** Borough pages, Compare with AI rows, "33 boroughs, 33 stories" for local papers (K-93).

#### W-16 Landmark types have no codes
- **Where.** `src/map/icons/shapes.ts:34` ("type codes are missing … every type uses [the dot] (B-11)"). `/point_categories` = `{id, title}` with values `place` and `famous` (c171:539-553).
- **Today.** Every plaque gets the same dot.
- **Backend.** `code` on point categories (station, square, museum, theatre, bridge, market, area, street, park). B-11, K-75.
- **Frontend then.** Pictograms, "More filters" by type, type-level stories ("what AI names near stations").

#### W-17 Ids instead of slugs; no data revision
- **Where.** `src/state/urlSchema.ts:3` ("Ids stand in for slugs and codes until the backend has them (O-2, B-13)"). `Copy link` and `Cite` were left out for want of `data_rev` (`L-2-spec.md` B-17; `L-2e-spec.md:406`).
- **Today.** Links carry numeric ids that may change, and there is nothing to cite a number against.
- **Backend.** `slug` on points and districts, `code` on llms (B-13), `data_rev` on aggregates (B-17), immutable snapshots (K-94). One migration before any public link (K-75).
- **Frontend then.** Stable press links, `Cite`, short links and og:image (K-91).

#### W-18 No question category or template
- **Where.** `src/copy/en.ts:558` ("contract 1.7.1 has no question category"). The map caption: "Many landmarks share the same question text." (`src/copy/en.ts:1079`). Questions = `text`, `active`, `air_offering_id`, `own`, `tags`, point (c171:673-737).
- **Today.** No category chips, so counts mix coffee questions with hotel questions. `Counts include all k questions` is the honest fallback.
- **Backend.** `category` or `air_question_template_id` on questions. B-12, K-23.
- **Frontend then.** Like-with-like chips (coffee / hotels / dinner), comparisons by category across landmarks, seasonal sets.

#### W-19 Geo questions only inside the backend; scope of `/points`
- **Where.** `POST /questions` takes `text`, `air_offering_id`, `active` (c171:295-298), with no `air_point_id` (№11, q:109). `/points` returns a client's own point with `place.company_id` (c171:571-580). AI check keeps only points whose `air_place_id` is the business on screen (`app.js:520-526`). London never reads the embedded place (`src/api/model.ts:28`). Whether `/points` and `/questions` are company-scoped is open (B-7, q:110).
- **Today.** An owner cannot ask "from my nearest station" in AI check. A landmark asked by another account may look `Not asked yet`. Another company's point may be returned (a dated concern, **not verified**).
- **Backend.** `air_point_id` (and `language`) in POST/PATCH question, with `air_offering_id` optional for geo questions (№11, K-77). A visibility rule for points: landmarks for everyone, a client's point for its company only, never `company_id` or `notes` (K-4, 1 d).
- **Frontend then.** "Ask from a landmark" in AI check (a sales feature: "see what AI says to people at King's Cross"), and a true `Not asked yet`.

### D. AI check: facts, website, summaries, AI buttons

#### W-20 Facts measure echo, not knowledge
- **Where.** The only kind is `fact_knowledge`, and the question hands the fact to the model (c171:369-371). A model says so: "Мне известно только то, что вы только что написали" (c171:438). Screenshot 55-49 07: "Your fact: … I have nothing else."
- **Today.** "Correct" mostly means "repeated what you typed". The neutral question J4 is the agreed fix.
- **Backend.** `facts.kind: echo|neutral`, `question_text`, `expected_value` (never sent in the prompt); a response `category: fact_neutral`; neutral questions kept out of the map. K-22 (1.5 d), J4.
- **Frontend then.** Two clear blocks, "What AI repeats" and "What AI says when asked neutrally". The owner judges the neutral answer, which is the real product for the paid fix.

#### W-21 Facts: a failed check never ends, no re-ask, a note cannot be cleared
- **Where.** A failed check stays `requested` for good (backend answer 127, `texts.js:2771-2774`). After a day the page says "no answer yet" (`texts.js:2784`, `texts.js:2820-2830`). An edit does not re-ask (answer 128); the page marks answers "about the earlier wording" by comparing times (`texts.js:2766-2770`). The page polls every 15 s for 5 minutes, then once a minute (`app.js:2101-2108`). An old "Wrong" note cannot be cleared (answer 129, `app.js:3006`).
- **Today.** "No answer yet" forever for Claude. Owners cannot ask again after fixing their site. A note can survive a later "Correct" on the server.
- **Backend.** `answer_status` and `answer_error_code` on checkings (K-7); `POST /facts/:id/recheck` → a new round with `round` and `fact_version`, nothing overwritten (K-26); `comment: null` clears; `own`/`editable` on facts (K-25); `?air_place_id=` and `?air_fact_id=` on the lists (q:125).
- **Frontend then.** "Claude could not answer (provider error), we will retry", "Ask again" with a cap, before/after per round, and a reliable "2 answers to check" in the menu and in email.

#### W-22 "From your website" cannot say whether the site was read
- **Where.** In the sample, every finding's argumentation says the model had no internet access and the data must be checked (c171:926, c171:941, …). The page cannot tell "not read yet", "nothing found" and "site did not open" apart (q:106). The three `already_included_*` flags are not read because their meaning is unknown (`texts.js:2126`). The page polls every 5 minutes for an hour (`app.js:1580-1583`).
- **Today.** A row under "From your website" may come from the model's memory, not from the page. The source line shows the URL anyway (`texts.js:2165-2174`).
- **Backend.** Per place: `web_read_status` (not_read / fetched / blocked / failed / nothing_found), `fetched_at`, `http_status`. Per finding: `evidence_quote` (the sentence from the fetched page) and `page_url`. A documented meaning of the flags. Safe fetching (K-32, 1 d), site facts with quote and date (K-31).
- **Frontend then.** "Read 3 Dec, 6 claims, each with your own sentence". "Your site refused our reader (403)" leads to site-check, which is a paid service we already have.

#### W-23 Summaries: no status, no period
- **Where.** `POST /summaries` returns `{id}` and the client polls the list (c171:317-319). A summary not ready is absent, and a failed one never appears (answer 95, `texts.js:2604-2606`). `from` and `to` are null (c171:881, c171:893; q:104). The page gives up after 30 minutes (`app.js:7043`).
- **Today.** "Not ready yet" with no reason. The summary does not say which answers it covers.
- **Backend.** `status` (pending / ok / failed) on summaries; real `from`, `to`, `answers_count`, `air_llm_ids`; `GET /summaries/:id`.
- **Frontend then.** "Summary of 42 answers, 3 Nov–2 Dec, ChatGPT and Claude", an honest failure with Retry, and a summary attached to the report.

#### W-24 Four synchronous AI calls can lose a paid reply
- **Where.** `continue_chat`, `why_because`, `existing_offering` and `weighted_offering` answer inline (c171:300-315). A dropped connection (status 0, 502, 504) may or may not have stored the reply (`app.js:6405-6408`). The page then polls for 30 minutes (`app.js:6413`). Timeouts and storage are open (q:93, q:116).
- **Today.** "No reply has come yet. Sending again asks … once more" (`texts.js:575`): the owner may pay twice.
- **Backend.** The summaries pattern for all four: `{id, status}` + `GET /jobs/:id` (or the row), plus `Idempotency-Key`. K-61, K-13.
- **Frontend then.** No lost replies, no double charge, and a "still writing" state that survives a reload.

#### W-25 "Why" exists per question only
- **Where.** `why_because` takes `air_question_id` (c171:304-306). The TZ's `Why AI named it` block per place needs `air_response_id` + `air_recognized_id` and an `air_explanations` cache (`London-Through-AI-Eyes-TZ.md:43`, `:174`, №10). London has no "why" at all (no hit in `london/src`).
- **Today.** AI check: "Why am I not in AI answers?" for the whole question. Map: no explanation per place.
- **Backend.** `POST /responses/why_because` also taking `air_response_id` + `air_recognized_id`, with results cached and readable (`GET /explanations?…`). The map reads the cache only (TZ decision 25).
- **Frontend then.** "Why AI named this place" in the map card, and in AI check "Why did AI name The Savoy and not you here?" for one answer.

#### W-26 Small wall pieces: follow-up marks and exact text positions
- **Where.** Follow-up count per chart point (q:101). Mentions are located in the text by matching (`texts.js:1206`). Exact Replay marks for spelling variants are deferred (`L-2e-spec.md:394`, "needs a character offset").
- **Backend.** `follow_ups_count` on analytics points; `start` and `end` offsets on mentions (K-82).
- **Frontend then.** A mark on dots that have follow-ups, and exact highlighting and Replay in both products.

### E. Quotes, sources and language (the public and the press)

#### W-27 No quote status, no negative flag
- **Where.** `src/api/model.ts:66` ("'hidden' is reserved for quote hiding (№12) and never produced"). `src/features/landmark/answerLevel/AnswerText.tsx:1-3`. The word list is neutral or positive only (`src/lib/textSignals/wordList.ts:1`). Access claims are removed in the browser by a phrase list (`src/lib/accessText.ts:1-5`), with known misses (`london/README.md` "Known gaps (L-2d)", Access guards).
- **Today.** A place AI warns against still counts as "named". Public text, quotes, gems and postcard names stay behind sign-in or behind 24 answers (`L-2e-spec.md:393`).
- **Backend.** On mentions: `negative_mention`, `claim_categories[]` (access, hygiene, price, safety …), `quote_status` (published / pending_review / hidden_auto / hidden_manual / taken_down), a decision log, and complaint → hidden within 24 h. №12 (stop factor), K-82, K-85, K-86.
- **Frontend then.** Negatives out of "named", signed-out quotes, Replay and gems, an owner alert "AI warns guests about your X (2 of 9 answers)", and server-side access filtering instead of our regex.

#### W-28 The sources an assistant used are not passed
- **Where.** `src/features/landmark/wordsTab/AnswerLinks.tsx:1-3` ("Not the sources an assistant searched: those are in response_json, which /responses does not return (backend №14)"). Copy: `The sources the model used are not passed to this map yet.` (`src/copy/en.ts:944`) and the Links caption (`src/copy/en.ts:1031`). `response_json` exists only in the schema (c171:146).
- **Today.** "Links in these answers", by host and from the text only. The `Sources` tab is hidden (`L-1-spec.md:84`).
- **Backend.** First check whether `response_json` holds citations at all (one hour, 20 rows, K-12). Then `citations[] {url, host, title}` per response and `web_search` per response. №14, K-42.
- **Frontend then.** A Sources tab, "Which sites AI reads about this area", and for owners "AI cites this TripAdvisor page about you: fix it there". A strong press angle.

#### W-29 Language is a guess
- **Where.** `src/lib/language.ts:1-6`: no tag counts as a language until B-1/O-4 ("tags mix `Ru` with `long` and `short`"). AI check guesses Russian by counting Cyrillic letters (`texts.js:2252-2259`), which gives "This answer is in Russian" in Facts (screenshot 55-49 07). The questions tab shows no language (`QuestionsTab.tsx:3`).
- **Today.** No `AI was asked in` switch and no "only in French" stories.
- **Backend.** `language` on questions and responses (№2), `default_languages` in `map/meta`, and names of points by language (№8).
- **Frontend then.** The language switch, "places AI names only in one language", tourist-vs-local comparisons.

#### W-30 Which models' text we may analyse is hard-coded
- **Where.** `src/lib/sampleRules.ts:21`: `COMPARE_EXCLUDED_MODELS = ['gemini', 'google']`, matched by name (L-2e Q-2, Gemini grounding terms).
- **Today.** Excluded by name match. A renamed model would slip through, and the legal state cannot change without a new build.
- **Backend.** Per model: `text_analysis: allowed|excluded` and `client_reports: allowed|excluded` (K-48).
- **Frontend then.** Policy read from data, the same rule in AI check, and one place to change after the lawyer answers.

### F. Access, accounts, leads, money

#### W-31 No public reading
- **Where.** Every route needs the JWT (c171:12-19). Signed-out copy: `You are not signed in` / `Your access link is missing or has expired.` (`src/copy/en.ts:692-693`; screenshot L-2e 24: an empty map). The TZ says the backend is ready, but no paths are in the contract (№6).
- **Today.** The public map, the media product, cannot be opened by the public.
- **Backend.** `GET /api/air/v1/public/map/*` serving the W-11 aggregates, numbers and names only; answer text only after W-27. Proven cookie-free by a test (K-76). One migration first (K-75).
- **Frontend then.** The public launch: start screen, plaques, Places tables. The mapAdapter is built for a one-file switch (`src/api/mapAdapter.ts:1-3`).

#### W-32 No role, no "who am I"
- **Where.** `src/config.ts:20` and `L-2c-spec.md:437` ("Visible only to us cannot be enforced": no role in the token, B-18). The sample JWT decodes to `scp: "user"` only (c171:11).
- **Today.** The service panel is shown to every signed-in account behind a build switch. There is no account page and no partner view.
- **Backend.** `role` and `cid` claims + `GET /me {user, company, role, places[]}`. B-18, K-57 (0.75 d), K-59 (partner role).
- **Frontend then.** The ops panel for us only, an account page, an agency view across clients.

#### W-33 Sign-in does not bring you back; sign-out from a static page
- **Where.** The sign-in link is a plain `/users/sign_in` (`src/config.ts:43`; c171:18-19). The sign-out form has no CSRF token (`src/app/SignOutForm/SignOutForm.tsx:3`). B-9, B-10.
- **Today.** After signing in from a shared landmark link, the user lands elsewhere. Whether sign-out ends the session is unconfirmed.
- **Backend.** A `return_to` that survives `/ai-connect/authorized`, restricted to `/ai-connect/…`; a documented sign-out for static pages.
- **Frontend then.** "Sign in to see the answers" that keeps the place. Needed for every press link that leads into a signed view.

#### W-34 One error shape; a foreign id must not sign the user out
- **Where.** Both frontends sign out on 401 or 403 (`api.js:12`, `api.js:60`). "Not owner" is recognised by its text on any non-2xx (`app.js:5194-5207`, q:108).
- **Backend.** `{"error":{"code","message","fields","request_id","retry_after_s"}}`; 404 for a foreign or missing id; 401 only for a bad token. K-5, K-4.
- **Frontend then.** No surprise sign-outs, and "this question was added by someone else" known by its code.

#### W-35 No way to leave a request
- **Where.** `Suggest a question` is L-3 (№16) (`src/features/landmark/questionsTab/QuestionsTab.tsx:3`). `Ask us to check here` and `Nearest landmark we asked at` were cut (`L-1-spec.md:404`). The TZ card block `Is this your business?` → `Get a free AI check` / `Correct or remove this listing` (`London-Through-AI-Eyes-TZ.md:43`). Postcode search needs №18.
- **Today.** A reader who finds their café on the map has nowhere to go.
- **Backend.** `POST /public/requests` (kind: add_place / ask_here / correct / complaint) with retention and deletion on request (№16, K-88). `GET /map/nearest?postcode=` (№18). Cookie-free events (K-89).
- **Frontend then.** "Is this your business?" leading into AI check sign-up, "Put my station on the map" votes (K-90), complaint → hide.
- **Value.** Turns media traffic into leads.

#### W-36 No export, no report link, no order
- **Where.** AI check makes its PDF in the browser, one answer at a time (`app.js:8465`, `app.js:9038`). There is no money table or route anywhere (`context-contract.md` §5).
- **Today.** The owner cannot send a manager a link or download a month as CSV, and we cannot take payment.
- **Backend.** `GET /places/:id/export?from&to` (K-20, 0.5 d); a revocable report token, where unknown, revoked and expired all give 404 (K-40, 2 d); a Stripe webhook + `air_orders` (K-36+37, 1 d).
- **Frontend then.** "Share report" by link, CSV, the £29 report flow (price pending the owner's decision), and the partner pack (K-46).

#### W-37 Polling everywhere, no notifications
- **Where.** Facts every 15 s, then every minute (`app.js:2101-2108`). Website every 5 minutes for an hour (`app.js:1580-1583`). Lost follow-ups every 2 minutes for 30 minutes (q:102). Summaries up to 30 minutes (`app.js:7043`).
- **Today.** Results arrive only while the tab is open. Nothing brings the owner back.
- **Backend.** An event feed by cursor (K-62), transactional emails "answers ready", the Monday "what changed" email (K-51, K-52), consent records (K-49, PECR).
- **Frontend then.** "2 new answers since your last visit", an email-preference page, no wasted requests.

---

## 3. Cross-index: each wall and where it was already asked

| Wall | TZ № | B / q | K (hackathon 2 Dec) |
|---|---|---|---|
| W-01 status | — | B-3, B-20, q:127 | K-7 |
| W-02 extracted | — | B-15 | K-7 |
| W-03 is_place on mention | — | **new** (not found among №, B or q) | K-74 (indexes only) |
| W-04 served model | №9 | B-5 | K-8 |
| W-05 exact request | №9 | B-4 | K-12 |
| W-06 runs | №3, №17 | — | K-9, K-79 |
| W-07 position | — | B-14 | K-82 |
| W-08 identity | №1 | — | K-74 |
| W-09 filters, paging | №4 | B-8, q:102 | K-77 |
| W-10 place overview | — | **new as a route** (K-41 sketches the month) | K-41, K-20 |
| W-11, W-12 map aggregates | №3 | B-19 | K-78, K-87, K-60 |
| W-13, W-14 coordinates, chains | №1 | — | K-81 |
| W-15 districts | №7 | B-16 | K-75 |
| W-16 types | №5 | B-11 | K-75 |
| W-17 slugs, rev | — | B-13, B-17 | K-75, K-91, K-94 |
| W-18 category | №5 | B-12 | K-23 |
| W-19 geo questions, scope | №11, №15 | B-7, q:109, q:110 | K-4, K-77 |
| W-20 neutral facts | — | J4 | K-22 |
| W-21 rounds, status | — | q:126–129, q:131 | K-25, K-26 |
| W-22 website read | — | q:106 | K-31, K-32 |
| W-23 summaries | — | q:95, q:103, q:104 | — |
| W-24 sync calls | — | q:93, q:116 | K-61, K-13 |
| W-25 why per place | №10 | — | — |
| W-26 follow-ups, offsets | — | q:101 | K-82 |
| W-27 quotes, negatives | №12 | — | K-82, K-85, K-86 |
| W-28 sources | №14 | B-4 | K-42, K-12 |
| W-29 language | №2, №8 | B-1, q:130 | — |
| W-30 model policy | — | Q-2 (L-2e) | K-48 |
| W-31 public | №6 | — | K-75, K-76 |
| W-32 role, me | — | B-18 | K-57, K-59 |
| W-33 sign-in, sign-out | — | B-9, B-10 | K-58 |
| W-34 errors | — | q:108 | K-5 |
| W-35 requests | №16, №18 | — | K-88, K-89, K-90 |
| W-36 export, report, order | — | — | K-20, K-40, K-36, K-37 |
| W-37 notifications | — | — | K-49, K-51, K-52, K-62 |

Two walls appear in no earlier list as a backend ask. W-03 asks for `is_place` on each mention: the page guesses "your business" by title and position. W-10 asks for a place overview route over existing data.

---

## 4. Not verified (to check before anyone repeats it)

- Whether `/analytics_data` returns a point for an answer whose provider call failed, and with what `mentions_count` (W-01). If it does, AI check counts it as "not named".
- Whether `mentions_count` and `min_position` are computed through `air_matches` (W-03).
- Whether `request_text` stores the appended English instruction (W-05). The samples (c171:371, c171:614) are Russian and do not show it.
- Whether `response_json` holds citation URLs (W-28). K-12 proposes a one-hour check.
- Whether `/points` returns other companies' client points (W-19, B-7). The concern is dated, not measured.
- What `/districts` holds on production (W-15, B-16).

## 5. What is not a backend wall (so we don't over-ask)

These already work on 1.7.1 with the frontend alone, and need nothing new:
- the open-data layers (boroughs, stations, town centres, census languages, walks);
- Replay of one answer;
- Words, Hidden gems and Streets over the loaded answers;
- What changed in 7 days;
- postcard and print;
- the facts verdict buttons;
- the suggestions and website lists as they are.

Their limits are only the walls above: thin slices (W-11, W-12), no coordinates (W-13), no public read (W-31).
