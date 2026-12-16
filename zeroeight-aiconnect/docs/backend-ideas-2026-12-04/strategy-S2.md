# Strategy S2: backend asks for press and public value of the map

4 Dec 2026. Data-journalist view. Refs: c171:NNN contract 1.7.1; t:NNN London-Through-AI-Eyes-TZ.md; K-N = docs/hackathon-backend-2026-12-02/merged.md; Sp:NN = Список-для-бэкенда.md; L2e = london/docs/L-2e-spec.md. Day estimates are the backend plan's where a K exists; otherwise "not estimated, my guess". Sources: discover-archaeology.md, discover-contract.md, discover-walk.md, discover-market.md in this folder.

## Thesis
A newspaper prints three things: a picture, a number it can cite, and a story with a date. Our map has none of the three today. It is a list in a drawer (no coordinates, c171:131-136), numbers that move every night with no frozen snapshot, and no public door (every route needs a JWT, c171:12-19). Everything below is ordered by "what turns the map into something a local paper, BBC London or a council can use without misleading anyone".

## Ideas

### S2-1 Coordinates of named places: the web (K-81, request No.1)
- Backend builds: on `air_recognizeds` add `lat, lng, postcode, street_name, geo_precision, geo_source, match_status, fsa_id, chain_status, chain_uk_locations`; on mentions `branch_inferred`. Open data only (FSA register OGL + OS Open Names). Publish only human-confirmed matches.
- Frontend builds: `Lines to places` (thickness by frequency, t:413), place dots with chain/independent shape, `Where AI points` hexes, Distance column, Replay orbits, Magnet threads.
- Example: at Trafalgar Square a line runs to the Corinthia 2.7 km away, thick because 7 of 16 answers named it.
- Press: the picture a paper prints; the median "Half of 23 places are within 620 m" is a headline. Sales: shows "you are 1.2 km from the landmark". Site: the map becomes a map.
- Planned since: 17 Nov 2026 TZ (t:250, t:413, t:1229); owner approved 18 Nov.
- Days: 3 backend + ~2 of our labelling (merged.md:1175).
- Depends: K-74 dedupe. Honesty/legal: Google names/addresses never stored; no match = "not on the map", never "does not exist"; no business names public until S2-4.
- Evidence: c171:131-136; L2e:391; walk shot C03 (20 places, empty map).

### S2-2 Per-landmark aggregates with run kind and noise flags (K-78, K-9, No.3)
- Backend: `air_runs{run_date London, run_kind plan|test|stability, status}`, `air_run_id` on responses; nightly static `GET /map/points?from&to&llm` -> `{answers_ok, places_named, top3[], last_check, small_sample, within_noise}`; `map/meta` with `data_rev`.
- Frontend: numbers on plaques, four landmark states, the line "Asked at N of M landmarks", Compare (models/periods), grey "within normal variation" band.
- Example: a plaque reads "11 places in 48 answers" and says "too few to call a trend" when n is small.
- Press: every sentence needs an n; BrightLocal measured repeat runs overlapping only 20-33% (16 Sep 2026), so noise flags protect us. Sales: honest fractions. Site: 80% of L-2 unlocked.
- Planned since: TZ 17 Nov (t:1231, t:186-197); first AI-check TZ 12 Oct asked for runs (mvp:179-236).
- Days: K-9 1.5 + K-78 not estimated (guess 2-3).
- Depends: S2-6. Honesty: test runs must never reach public numbers (L-1-spec.md:741).
- Evidence: london/README.md:819; discover-contract W-06, W-11.

### S2-3 Public read section for the map (K-75, K-76, K-78, K-80, K-4)
- Backend: `/api/air/v1/public/map/*` (numbers and names only, no answer text yet), cookie-free; slugs/codes on points, districts, llms; n-threshold refusal; fix the `/points` leak of a client place with `company_id` (c171:571-580).
- Frontend: signed-out map; one-file switch in mapAdapter.ts:1-3.
- Example: a journalist opens a shared link and sees the drawer with "AI named 20 places in 142 answers here" instead of "You are not signed in".
- Press: without it nothing is publishable. Sales: top of funnel. Site: public launch.
- Planned since: t:23 (decision 22), 17 Nov.
- Days: ~3.75 + 1 for K-4 (Sp:122, Sp:38).
- Depends: S2-2, S2-6. Honesty: provider terms (Gemini excluded by name today, sampleRules.ts:21; make it data, K-48); TZ forbids public launch without No.1, No.3, No.12 (t:1049).
- Evidence: walk shots C01, C09.

### S2-4 Quote status and negative flag (K-82, K-85, No.12)
- Backend: on mentions `negative_mention`, `claim_categories[]`, `quote_status` (published / pending_review / hidden_auto / hidden_manual / taken_down), `char_start/char_end`, `list_len`; decision log; complaint hides within 24 h.
- Frontend: negatives out of "named"; public quotes with model and date; "Report this quote"; exact Replay marks; Hidden gems signed-out.
- Example: "AI warned guests about 2 of 9 places here" is shown, and a complaint hides the quote the same day.
- Press: gate for any quoted place; right of reply protects us legally. Sales: owner alert "AI warns about your X". Site: cleaner fractions (today `named` can be overstated, london/README.md:818).
- Planned since: t:1240.
- Days: not estimated, guess 4-6 incl. moderation queue.
- Depends: S2-3. Honesty: UK GDPR for sole traders; people's names flagged and not extracted (K-83).
- Evidence: model.ts:66; L2e:393.

### S2-5 Model-swap snapshot, before and after 11 Dec (K-8, K-9, K-97)
- Backend: freeze the map basket now with a version id; `requested_model` and `served_model` per answer; identical runs at least 7 nights before and after; `GET /public/snapshots/model-swap-2026-12` -> per landmark places before, after, both, n_ok each side.
- Frontend: a "before / after" toggle and a press card; model-change line on charts.
- Example: "When ChatGPT changed models, 6 of the 11 places AI named at King's Cross stayed" (only if real data).
- Press: a one-off story with a hard date (gpt-5 off 11 Dec, gpt-4o snapshots 14 Jan 2027 = second chance). No precedent found. Sales: shows the chart survives model swaps. Site: credibility.
- Planned since: new (2 Dec jury; market N7).
- Days: K-8 0.5-1, K-9 1.5.
- Depends: S2-6; gpt-5 returned empty answers at times (Sp:9), so if most "before" answers failed, move the story to 14 Jan.
- Honesty: "answered by model X"; changes can be chance, show noise band.

### S2-6 Status on every answer (K-7, B-3, B-15)
- Backend: `status ok|incomplete|failed|refused|pending`, `error_code`, `finish_reason`, `extracted` on /responses, analytics points, nested fact responses; `/analytics_data/:id` returns `{extracted:false}` not bare `[]`.
- Frontend: failures out of all denominators, "Claude: 6 of 24 failed and are excluded", model-health strip.
- Example: "Claude: no answers since 28 Nov" instead of a silent drop in "named".
- Press: every number depends on it. Sales: trust. Site: honest empty states.
- Planned since: first TZ 12 Oct (mvp:149), question 5 since 1.1.0.
- Days: 1.5 (Sp:15). Decision: December item 2.
- Honesty: Claude fails with "max_tokens: Field required" since 28 Nov.
- Evidence: c171:147-148, c171:1016-1040.

### S2-7 Register match with measured error: "the London AI does not see" (K-81, K-98, K-99, K-1, K-3)
- Backend: `register_status`, `fsa_id`; human-labelled stratified sample, stored error rate; per town centre and landmark radius: N registered food businesses (context only) vs K distinct named over 28 nights.
- Frontend: "found in register k of n (error x)"; "AI named 23 of 2,714"; unnamed-city layer.
- Example: "AI named 23 of the 2,714 food businesses in the West End in November."
- Press: Chen et al. (arXiv 2607.06260) found 41.5% of real venues never recommended in US cities; no London version exists (market §5). Sales: "AI cannot see your street". Site: Reality Check.
- Planned since: t:1031; 21 Nov hackathon I16.
- Days: K-99 not estimated, guess 3-5.
- Depends: S2-1. Honesty: "not in register" is never "closed"; FSA hygiene ratings never shown as ours; wording about AI, not about a business.

### S2-8 Borough and town-centre geography (K-75, K-93, K-101)
- Backend: `gss_code` on /districts (33 boroughs), GLA town-centre id on points, nightly per-borough aggregates (answers, distinct places named, landmarks asked, top-5 share, n).
- Frontend: AI rows in "Compare two boroughs"; 33 borough pages with Print/PDF; "Coverage: asked on 0 nights" layer.
- Example: Richmond council officer sees "AI asked at 2 landmarks, named 31 places in 96 answers (Nov)" beside the census rows.
- Press: 33 local-paper stories; BBC Shared Data Unit model is one dataset cut per local authority. Sales: council/BID buyers (GLA HSDS prospectus: £10k-20k a year for footfall data, no AI layer in its roadmap). Site: Compare stops being empty (D-1, D-2).
- Planned since: t:148-153, t:1235; B-16.
- Days: K-75 part of ~3.75 above; K-93 not estimated.
- Depends: S2-2. Honesty: blank means not asked; never "best borough" rankings.

### S2-9 Monthly index and immutable snapshots (K-92, K-94, K-79)
- Backend: `index/YYYY-MM.json` with `snapshot_id`, method version, `data_rev`, corrections log; never edited after publish.
- Frontend: "AI's London, November" page; "Cite this (snapshot 41)"; Copy link and Cite buttons.
- Example: a reporter pastes "AI's London Index, Nov 2026, snapshot 41" and the number still reads the same in March.
- Press: monthly monitors (BRC footfall) are the pattern that gets repeated coverage. Sales: authority. Site: citations.
- Planned since: ideas-hackathon-2026-11-21.md I36 (9/10 for press).
- Days: not estimated, guess 2.
- Depends: S2-2, S2-3. Honesty: show n and noise on every figure.

### S2-10 Real sources per answer, with class (K-12 then K-42)
- Backend: one-hour check whether `response_json` holds citations (20 rows); then `citations[]{url,host,title,source_class}` and `web_search` per response; city aggregate `domains_cited_30d` (domains and counts only).
- Frontend: Sources tab; "AI's London is written by these sites"; for owners "AI read Booking, not your site".
- Example: "Across 3,000 answers AI cited Time Out 212 times and your site 0."
- Press: strong angle (I4, 29/40). Sales: tells the owner which page to fix. Site: replaces "Links in these answers", which are only typed text.
- Planned since: t:187, t:1451; owner asked 1 Dec.
- Days: K-12 0.5, K-42 1-1.5.
- Honesty: show sources only with web-search answers; label others "from memory"; OpenAI/Anthropic terms require sources beside web-search output (docs/hackathon-backend-2026-12-02/team-reliability.md:214, read by earlier step, not rechecked today). Google: domain and URL only.

### S2-11 Place search index and public requests (new; K-88, K-89)
- Backend: `GET /public/map/places/search?q=` -> place id, landmarks naming it, k of n; `POST /public/requests` (add_place, ask_here, correct, complaint) with retention; cookie-free events.
- Frontend: search "Corinthia" -> "Named near 3 of 17 landmarks"; "Is this your business? Get a free AI check" with `src=search`; correction link.
- Example: a cafe owner types the name, sees where AI names it, and clicks into AI check.
- Press: readers can check their own street, which makes local stories shareable. Sales: the TZ target was 10+ leads from the map. Site: today search for a named place finds nothing (walk B12).
- Planned since: t:128-133, t:1429; removed from L-1 as O-19.
- Days: not estimated, guess 3.
- Depends: S2-1 (for dedupe), S2-4 (names public). Honesty: never client company_id; UK GDPR retention and deletion on request; no rankings.

### S2-12 Persona variants and language rule: tourist vs Londoner (new)
- Backend: `persona none|visitor|resident|budget|family` and `variant_group_id` on questions; `language` on question and response; make the "give answer on english language" suffix optional per question; overlap (Jaccard) of named sets per landmark with n.
- Frontend: "Tourist vs Londoner" view; "AI was asked in" switch; "places named only in one language".
- Example: "At King's Cross a visitor and a resident prompt share 4 of 11 named places."
- Press: Chen et al. found tourists steered to costlier venues; Skift (16 Oct 2026) found personalised wording but similar recommendations. Language gap was the TZ's main research theme (t:537). Sales: little. Site: strongest explainer.
- Planned since: t:87, t:537, t:1230.
- Days: not estimated, guess 2-3; cost grows with variants, cap via K-11.
- Honesty: the English suffix is an established backend rule; persona variants alone work under it, language ones do not.

### S2-13 Short links and share card server-side (K-91)
- Backend: `/f/:slug` 302, nightly og:image per landmark (numbers, no business names until S2-4), oEmbed.
- Frontend: Copy link, Embed, postcard that unfurls properly in a CMS or X.
- Example: a pasted link in Slack shows a card "Trafalgar Square: 20 places, 142 answers, Nov".
- Press: costless distribution. Sales/site: modest.
- Planned since: ideas-hackathon-2026-11-21.md:70-76; L2e:395.
- Days: 1.5 (K-91).
- Depends: S2-9 for stable `data_rev`.

## Order to ask the backend
1. This week, before 11 Dec: S2-6 (status) and S2-5 (freeze basket, served_model). Time-critical, small.
2. S2-10 step one: the one-hour `response_json` check (cheap, decides whether sources are possible).
3. January weeks 1-3: S2-1, with S2-2 and S2-3 in parallel; request the `/points` leak fix first.
4. Then S2-4 (gate for names and quotes), S2-8, S2-7.
5. After public launch: S2-9, S2-11, S2-13, S2-10 full, S2-12.
Note: the backend's own December plan puts coordinates, public map and sources under "Not doing yet" (Sp:90); S2-1 and S2-3 need the owner to ask for their pull-forward.

## Do not build
- Query volumes ("prompt volumes"): no public source.
- A single 0-100 score from one run, any business league table, "best borough" rankings.
- Numeric sentiment (use a human-checked negative flag).
- "Autonomous fixes" to client sites.
- Hygiene ratings shown as ours; "ghost venue" lists before the error rate is measured.
- Storing Google names, addresses or reviews.

## Not verified
- Whether the backend can reach coordinates earlier than January; all day figures marked "guess" are mine.
- Whether `response_json` contains citations.
- External figures (BrightLocal, Chen et al., Skift, HSDS) are taken from discover-market.md as read on 4 Dec; I did not reopen the pages.
