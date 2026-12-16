# Judge J-truth: strategies S1, S2, S3 (4 Dec 2026)

Judges: statistician, ICO-minded lawyer, backend lead. Read-only check against local files; no external URL re-read by the judge (all external claims below are "not verified by judge").

## Verdict
The three strategies agree on the core: failed answers must leave the denominators, the web (lines to places) is drawn by the frontend and the backend only owes coordinates (c171:131-136), and nothing public goes out before quote status and the negative flag. The December order is: truth stamp, then neutral fact + export, then change log. The public map, coordinates and search are January and need the owner to pull them forward from "not now" (Список-для-бэкенда.md:90).

## Scores (0-10; sales, press, site value, feasibility, honesty)
| # | Merged idea | from | sales | press | site | feas | honesty |
|---|---|---|---|---|---|---|---|
| 1 | Truth stamp: status, error_code, served_model, run_kind, web_search, is_place | S1-1,S1-2,S2-6,S3-1,S3-2a | 9 | 9 | 10 | 9 | 10 |
| 2 | Frozen question basket + model-swap snapshot | S1-2,S2-5,S3-12 | 4 | 6 | 6 | 8 | 6 |
| 3 | Neutral fact question (J4) + recheck rounds | S1-3,S3-7 | 10 | 2 | 9 | 7 | 7 |
| 4 | Place export, then per-period summary | S1-5,S3-6 | 9 | 1 | 8 | 8 | 8 |
| 5 | Owner change log + suggestion PATCH, before/after | S1-7,S3-10 | 8 | 1 | 8 | 8 | 6 |
| 6 | Revocable report link + lean order record | S1-6,S3-13 | 7 | 1 | 6 | 7 | 7 |
| 7 | Sources per answer with class (after the K-12 check) | S1-8,S2-10,S3-8 | 8 | 8 | 8 | 6 | 7 |
| 8 | Coordinates of named places (K-74, K-81), landmark-first manual slice | S1-13,S2-1,S3-3 | 5 | 9 | 10 | 5 | 6 |
| 9 | Public read section + nightly aggregate files + K-4 leak fix | S2-2,S2-3,S3-4,S3-5 | 7 | 8 | 9 | 7 | 7 |
| 10 | Place search + public requests and cookie-free events | S1-12,S2-11,S3-9 | 8 | 5 | 8 | 6 | 6 |
| 11 | Quote status, negative flag, complaint takedown | S2-4,S3-2b | 4 | 7 | 7 | 4 | 9 |
| 12 | Borough/town-centre roll-up, monthly index, register reality check | S2-7,S2-8,S2-9 | 3 | 9 | 7 | 4 | 5 |
| 13 | Postcode, area in question text, anchor mini-grid | S1-4,S1-11,S3-11 | 6 | 4 | 6 | 6 | 5 |
| 14 | First answers on day one (queue under cost cap) | S1-10,S3-14 | 7 | 1 | 7 | 6 | 8 |
| 15 | Website read status (safe fetcher) | S1-9,S3-10b | 5 | 1 | 5 | 7 | 8 |
| 16 | Monday letter | S1-14 | 4 | 1 | 5 | 6 | 7 |
| 17 | Persona/language variants | S2-12,S3-11b | 2 | 6 | 5 | 3 | 6 |
| 18 | Short links, share card | S2-13 | 2 | 4 | 3 | 7 | 7 |

## Claims checked (10) against files
HOLD:
1. c171:131-136 named places have title/notes/category only, no coordinates; c171:103-111 points have lat/lng. Holds.
2. c171:555-590 /points sample leaks place with company_id 24 ("Wolk coffee"). Holds.
3. c171:1016-1040 analytics points carry only id, created_at, mentions_count, min_position. Holds.
4. mapAdapter.ts:147-154 failed answer inferred from blank text. Holds (london/src/api/mapAdapter.ts).
5. AnswerLinks.tsx:1-3, sampleRules.ts:21 (gemini excluded by name), layers.ts:137, texts.js:368-372 (no "run now"), texts.js:767, mock/server.js:120, app.js:4342 (queue limit 2), tz-air-admin-mvp.md:149 and 412-414. All hold.
6. Linked TZ lines t:250, 413, 417, 707, 1229, 1240, 1709 hold (web, 620 m median, manual place check, requests No.1/No.12, "паутина из 594 точек"). The owner's question about the web: yes, planned from day one.
7. Список-для-бэкенда.md:5 "≈9,85 of 10,5 days"; :8 Claude max_tokens fix; :90 coordinates/public map listed as "not now"; :122 3.75 days. Hold.

DO NOT HOLD (or only partly):
A. S1 "add only is_place and postcode (about 0.5 day)": the postcode (K-39 13a, 0.25 d) is already in the December plan (Список-для-бэкенда.md:102-103). The real addition is is_place alone; the "0.5" double-counts.
B. S3 "about 6 backend days unlock steps 1 and 2": its own figures are S3-1 4-4.5 + S3-6 ~2.5-3 + S3-7 ~3 + S3-10 ~2.5, i.e. 12 or more, on top of a plan already at 9.85/10.5. Total "30-35" is also unsized by the backend.
C. S1 and S3 cite "ai-connect/README.md:141/144". No such file; the lines (own flag question 2, failed answers question 5) are in /Users/hereiam/dev/AICONNECT/README.md:141 and :144. Content holds, path is wrong.
D. S1/S3 cite c100:56, 93-96 as "location, reason, segment on questions in 1.0.0". The file exists only at repo root as "zeroeight-api-air-v1-contract-1.0.0-202610121500 (1).txt" (S3's path under ai-connect/ is wrong). Lines 56 and 93-96 show air_locations and air_location_id/air_reason_id/air_segment_id columns, but the judge did not confirm they sit on the questions table. Plausible, not confirmed. Removal "in 1.1.0" not checked (1.1.0 file is in ai-connect/, not grepped for those columns).
E. S1/S2/S3 "c171:12-19 every route needs a JWT": those lines describe the Bearer header and the sign-in link; they do not state that no public route exists. The conclusion is an inference from the contract's silence.
F. S2 "boroughs pay £10k-20k a year for footfall data": the source line (Хакатон-2026-12-01.md:102) says £10,000 for a BID and £20,000 for a district. Not "boroughs", and a price anchor, not a tested sale.
G. S3 "statuses mentioned/not_mentioned/no_answer": the first TZ also had "recommended" (tz-air-admin-mvp.md:290). This matters: a status named "recommended" is exactly what our public wording rules forbid.
H. S1 "Contract 1.0.0 questions had location... removed" and S2/S3 "owner approved the web on 18 Nov": the approval is cited to transcripts (t:1220) and was not re-opened by the judge: not verified.

External claims (all "not verified by judge", taken from discover-market.md): BrightLocal 20-33% overlap (16 Sep 2026, discover-market.md:10), BCC/VistaPrint 47% (TechRadar 24 Nov 2026, :113-114), Chen et al. arXiv 2607.06260 41.5% (:97), Skift 16 Oct 2026 (:102), Local Falcon. Each has a URL in the scout file; use them only with "per [source], date".
Note: the same scout file reports that named sets from different points in one town overlap only 36-47% (discover-market.md:89). That cuts both ways for the anchor grid.

## Flags: lawyer
- Place search, public names, quotes, Replay, hidden gems: UK GDPR for sole traders (a named cafe is often a person); need complaint route, takedown within 24 h, retention, and K-82/K-85 first. Idea 11 gates ideas 8, 9, 10, 12.
- Fix the /points leak (K-4) before any public route: it exposes a client's place and company_id today.
- Monday letter: PECR soft opt-in only for own customers, sole traders are individual subscribers; consent register first.
- Public requests (idea 10): minimal fields, purpose, retention, deletion on request; no cookies proven by a test.
- Register match ("AI named 23 of 2,714", "ghost venues"): wording about AI, never about a business being closed; FSA data OGL, never show hygiene ratings as ours.
- Sources: provider terms (Anthropic web search "citations must be included", read 2 Dec per team-reliability.md:214, not re-read here); Gemini text excluded until legal check; Google: URL/domain only, no names or reviews stored.
- Report link (idea 6): export contains answer text; owner only; shared link shows numbers, retention via delete_after.
- Neutral fact question: still names the business, so it primes the model; the owner's verdict stays the owner's word; phone numbers of sole traders are personal data; allergens excluded.

## Flags: statistician (small samples would mislead)
- Before/after of a fix (idea 5): under about 24 answers a side say "too few to call a change"; never across a served_model change; never claim cause.
- Model-swap story (idea 2): needs 7+ ok nights each side; gpt-5 already returned empties (list:9), so the "before" may be mostly failures; fall back to 14 Jan.
- Anchor grid (13): per-anchor n is 6 per week in S1's example; 36-47% overlap between points makes "3 of 6 vs 0 of 6" noise. Show n, never rank anchors, label "first look".
- First round on day one (14): one round is not a trend; label it.
- Distance statistics ("half within 620 m") (8): only places with a confirmed match; error rate of the match must be published; unmatched places bias the median toward famous venues.
- Register reality check (12): K of N depends on matching error; a drop in match quality moves K. Publish only with measured error.
- Failed answers: Claude has failed since 28 Nov, so any fraction mixing nights before and after the fix of K-6 is biased. Idea 1 is a precondition of everything.
- Monthly index: every figure with n and noise band; answers vary 20-33% run to run (external, not verified).
- Persona variants (17): language rule blocks it today; skip.

## Backend lead notes
- December is full (9.85/10.5): only idea 1, K-4 leak, idea 4 (K-20, 0.5 d), idea 3 (K-22, only with owner yes before 11 Dec) and the zero-code freeze of questions fit. Everything else is January.
- Biggest unknown: K-81 (3 d + about 2 d our labelling, merged.md:1175) and K-78/K-82/K-85 have no backend estimate in the plan.
- Dependency chain: 1 -> 4 -> 5 -> 6; 1 -> 9 -> 10; 11 -> any public name; 8 -> 12.

## Rejected (all three agree)
0-100 score, numeric sentiment, query volumes, share of voice or league tables, "recommended" language, live LLM calls for anonymous visitors, Google names/addresses/reviews stored, API/MCP/webhooks for clients, WhatsApp, autonomous fixes, a second city now, language features while the English suffix stays.
