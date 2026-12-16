# Judge J (business): backend ideas from S1, S2 and S3, 4 Dec 2026

**Panel:** a London cafe owner, the marketing head of a hotel group, and a seed investor.
**Input:**
- `strategy-S1.md` (opus): sales first.
- `strategy-S2.md` (sonnet): press first.
- `strategy-S3.md` (fable): fewest backend primitives.

**Method.**
- Merged duplicates across the three strategies.
- Scored each merged idea 0–10 on five things:
  - sales: does a payment in Dec–Jan depend on it, or is it protected by it?
  - press: does a printable story or picture depend on it?
  - site value: what users get from it.
  - feasibility: what a small Rails team can do in December–January.
  - honesty: how safely it stays true.
- Kept 15.

**Rules.** No web search and no live stand. I opened the local files and two walk screenshots (C03, B03). `c171:NNN` is a line of the 1.7.1 contract, `list:NNN` is a line of `docs/hackathon-backend-2026-12-02/Список-для-бэкенда.md`, and `t:NNN` is a line of `ai-connect/London-Through-AI-Eyes-TZ.md`.

---

## 1. Verdict

- **Nobody has paid yet.** No file shows a paying AI-check client (2 Dec jury, `docs/hackathon-backend-2026-12-02/jury-business.md:10`), and nothing I read today changes that. Any backend day that does not help five strangers pay, or keep them paying, is a cost.
- **All three strategies agree on about 80%.** They split into two halves.
  - **Money half (about 8 backend days, of which about 6.5 are already in the December plan):**
    - status on every answer, Claude fixed, and "this mention is you";
    - no client data leaks;
    - the neutral fact question and asking it again;
    - the export now and one overview route next;
    - which model answered;
    - a check on whether sources exist;
    - an owner change log;
    - postcode.
    - This is the £29 venue report and the £149 hotel pilot.
  - **Press half (about 14–18 days, all January–February):**
    - runs and nightly aggregates;
    - the public read section;
    - the web (coordinates);
    - quote status and the negative flag;
    - place search.
    - This makes the map something a newspaper can link to. It does not take money directly.
- **The panel.**
  - Cafe owner: "I pay £29 for one screen: ChatGPT says I close at 10 when I close at midnight. I pay £15 more if you show me it is right after I fixed it. Everything else is your business, not mine."
  - Hotel head: "I pay £149 a month for three things: which page the AI read, before and after my fix, and a monthly page I can forward. A free checker already tells me whether I'm named."
  - Investor: "The map is marketing. The web is a beautiful picture that sells nothing by itself. Build it after the money half, with the cheapest manual version first. The 30–35 days in S3 are two months of a small team. Pick."
- **The strategies.**
  - S1 has the most sellable order.
  - S3 has the cleanest engineering but undercounts its own days (§6).
  - S2 gives the best press view, but some of its numbers are not ours or are wrong (§6).

## 2. The owner's question: is the web a backend job?

- **Yes, partly.** The frontend draws the lines. The backend must give every named place a coordinate.
- Named places have only a title, notes and a category (c171:131–136). Landmarks already have lat/lng (c171:103–111).
- All three strategies say the same (S1-13, S2-1, S3-3). It was planned from day one (t:250, t:413, t:1442) and cut for lack of coordinates (t:1220; `london/docs/L-2e-spec.md:391`).
- **The cheapest honest version** is S3's manual fast track:
  - a person confirms the places named most at the 17 landmarks;
  - `geo_source: manual`, as in the TZ admin (t:707–715);
  - about 1 backend day plus about 2 days of our labelling.
- Show it on the signed-in map first. Going public waits for the public section (#11) and the negative flag (#15).
- **Sales value is low.** Press value is high. It is not a December item (list:90).

## 3. The merged top 15

Order is the panel's priority: money first, then the press gates.

| # | Merged idea | From | Sales | Press | Site | Feas. | Honesty |
|---|---|---|---|---|---|---|---|
| 1 | Every number true: a status on each answer, Claude fixed, and "this mention is you" (`is_place`) | S1-1, S2-6, S3-1, S3-2 (is_place) | 9 | 8 | 9 | 9 | 10 |
| 2 | No client data leaks: company isolation and the `/points` fix (K-4) | S2-3, S3-5, S1 sequence | 8 | 3 | 6 | 9 | 10 |
| 3 | "AI says you close at 10": the neutral fact question (J4) plus asking it again in numbered rounds | S1-3, S3-7, S1-7 (K-26/K-30) | 9 | 2 | 8 | 7 | 8 |
| 4 | This month for your business: export now (K-20), one overview route next (K-41) | S1-5, S3-6 | 8 | 1 | 8 | 9 | 7 |
| 5 | Which model answered, a "model changed" line, and a frozen question set (K-8 by 10 Dec) | S1-2, S2-5, S3-12, S3-1 (served_model) | 6 | 4 | 7 | 9 | 9 |
| 6 | Which pages AI read: a one-hour check now (K-12), sources with a class in January (K-42) | S1-8, S2-10, S3-8 | 7 | 6 | 7 | 6 | 8 |
| 7 | Did my fix work: an owner change log, a suggestion link, before/after on the same model | S1-7, S3-10 | 7 | 0 | 8 | 8 | 7 |
| 8 | Where the business is: postcode, and the area written into the questions | S1-4, S3-11 (postcode, templates) | 6 | 1 | 7 | 9 | 9 |
| 9 | The web: coordinates for named places, the 17 landmarks first by hand | S1-13, S2-1, S3-3 | 4 | 8 | 9 | 5 | 7 |
| 10 | Runs as objects, nightly aggregates, noise flags | S2-2, S3-4, S3-1 (run_kind) | 3 | 7 | 8 | 6 | 9 |
| 11 | Public read section: numbers only, no cookies | S2-3, S3-5 | 4 | 9 | 8 | 6 | 7 |
| 12 | The report by a private link, plus a lean order record | S1-6, S3-13 (link) | 5 | 0 | 5 | 7 | 8 |
| 13 | "Is this your business?": place search, one public inbox, cookie-free events | S1-12, S2-11, S3-9, S3-4 (search) | 6 | 5 | 7 | 5 | 7 |
| 14 | First answers on day one: one capped queue | S1-10, S3-14 | 5 | 1 | 7 | 5 | 8 |
| 15 | Quote status and negative flag: the gate for any public answer text | S2-4, S3-2 (negative, offsets) | 2 | 6 | 6 | 4 | 9 |

## 4. Notes per idea

1. **Every number true.**
   - K-6 and K-7 are already December items 1–2 (list:7–36). `is_place` comes from `air_matches` (c171:70–74), the same definition as list:34. That is about 0.25 day.
   - Claude has failed since 28 Nov. Until this ships, every fraction we sell or print can be disputed.
   - It also removes the frontend's guess of "you" by title (`ai-connect/texts.js:1289–1302`).
   - **Blunt:** this is not an idea, it is the floor.
2. **No client data leaks.**
   - The `/points` sample leaks a client place with `company_id` (c171:555–590). This is December item 3 (list:38–43).
   - Confirm it. Do not ask for it again.
   - The investor: "One leak with a paying client ends the product."
3. **The neutral fact question.**
   - The only item the cafe owner pays for (`jury-business.md:32`, 2 Dec).
   - K-22 is 1.5 days and starts only on the owner's yes before 11 Dec (list:71).
   - Numbered rounds and the "was → now" summary (K-26, K-30) are January, about 1.5 days.
   - **Honesty:** the question still names the business, so it primes the model. The verdict is the owner's. Allergens are out.
4. **The month for your business.**
   - December: the K-20 export, 0.5 day (list:52–55), so the founder can make the £29 report by hand.
   - January: the K-41 summary (1.5 days). It is the hotel's monthly page.
   - **Honesty:** our own "Who else gets named" already sorts rivals by count (`ai-connect/texts.js:1391`, shot B03). If "named instead" is to be A–Z, that frontend changes too. This is an owner decision.
5. **Which model answered.**
   - K-8 by Thu 10 Dec is risk removal (list:45–50).
   - Freezing the map's questions costs no code.
   - **Press is weak for 11 Dec.** See §6.3: the map's ChatGPT chip is gpt-4o on the mock, and gpt-5 gave empty answers. The real map date is 14 Jan 2027 (gpt-4o snapshots).
6. **Sources.**
   - The hotel head pays for this (`jury-business.md:39`).
   - The one-hour K-12 check (list:57) is also a provider-terms question. Our jury of 21 Nov wrote that web search is on for all models and that searched answers may be shown only with their sources (`london/docs/ideas-hackathon-2026-11-21.md:21`). The Anthropic page was read on 2 Dec (`team-reliability.md:214`). I did not re-read it.
   - If `response_json` holds no citations, the provider call must change and night costs roughly triple (list:58). That is why feasibility is 6.
7. **Did my fix work.**
   - It is the reason to pay in month two.
   - A small table plus a PATCH on the existing `air_offering_id` column (c171:162), about 1.5 days. The frontend can store nothing but the JWT (c171:7), so without the table the product has no memory of what the owner did.
   - **Honesty:**
     - always "your note, not a cause";
     - under 24 answers a side, "too few to call";
     - never compare across a model change.
8. **Postcode and area.**
   - The walk's cafe owner: "You know I'm in Richmond, right?" (`discover-walk.md`, A-1).
   - 13a is 0.25 day and already in the January list (list:103). Pull it into December.
   - The K-23 templates are about 1 day in January.
   - A sole trader's home postcode is personal data.
9. **The web.** See §2.
   - Nobody on the panel pays for lines. Papers print them.
   - Publish only matches a person confirmed.
   - FSA is OGL, but never show hygiene ratings as ours. From Google, store place IDs only.
   - "Half of 23 places within 620 m" is the TZ's sample text (t:417), not a finding.
10. **Runs and aggregates.**
    - K-9 (1.5 days) is already January item 12 (list:101). K-78 sits inside the 3.75-day public block (list:122).
    - The map stops counting test runs (`london/README.md:819`).
    - It is the base for #11, #13 and any monthly number.
11. **Public read section.**
    - Nothing is publishable without it. 3.75 days, already in the January list (list:122).
    - **Before opening it, the owner must settle one rule.**
      - The map's own Places table numbers the rows by "Named" (count), highest first (`london/src/features/landmark/model/placesOrder.ts:1`; t:1616; shot C03).
      - Yet all three strategies promise public lists "never ordered by count".
      - Either the table becomes A–Z for signed-out readers, or the rule is reworded. Today it reads as a league table on a page that says "Nobody can pay… to rank higher".
12. **The report link.**
    - Ten buyers can get a PDF by e-mail and pay through a Stripe Payment Link (`jury-business.md:91`, 2 Dec).
    - About 2.5 days (K-40 2 + K-37 0.5). Worth it only after about ten payments.
    - The forwarded link does reach the hotel's second decision-maker.
13. **"Is this your business?"**
    - It is the only funnel from the map to AI check. The TZ target is 10 or more requests (t:36).
    - It sells nothing while nobody visits the map.
    - It needs #10, #11, and #15 before names go public.
    - About 3–4 days beyond them.
14. **First answers on day one.**
    - Activation and live demos.
    - It reverses the owner's 29 Oct "no run now" decision (`ai-connect/texts.js:368–370`).
    - It needs K-9, K-10 and K-11 first.
    - Until then the founder can pre-run a street list overnight by hand (2 Dec jury §7, `jury-business.md:98`).
15. **Quote status and negative flag.**
    - A person must answer complaints within 24 hours. That is staffing as well as code.
    - About 4–6 days by S2's guess; nobody on the backend has sized it.
    - Realistically February.
    - It is the gate for any public answer text, Replay or gems.

## 5. What nobody would pay for (rejected or later)

- **The web as a sales feature.** It is press and demo value only (kept at #9 for press).
- **Borough and town-centre pages for councils (S2-8).**
  - No council has been contacted (`discover-market.md:177`).
  - The HSDS price is for footfall and spend, not AI data, and S2 misquotes it (§6).
  - Roll it up inside #10 later.
- **Matching named places to the FSA register, "AI named 23 of 2,714" (S2-7).**
  - Research, 3–5 days plus labelling.
  - "K of N" reads as a score, which is exactly the pressure line the 2 Dec jury warned about (`jury-business.md:25`).
  - Not before the error rate is measured.
- **Monthly index and frozen snapshots (S2-9) and short links / og:image (S2-13).** Press tools for after the public launch. Zero money.
- **The Monday letter (S1-14).** After about ten payers; the 2 Dec jury put mail at 0–2 (`jury-business.md:79`). It also needs a consent register and an e-mail provider.
- **Tourist vs Londoner and language variants (S2-12, part of S3-11).**
  - Language is blocked while the backend appends "give answer on english language" to every request.
  - Personas are a press curiosity.
- **Anchor mini-grid (S1-11, part of S3-11).** Only a hotel might pay. It costs about $3.42 a month per question, an estimate at $0.057 per answer "until the ledger" (`docs/hackathon-2026-12-01/jury-business.md:39`). February at the earliest.
- **Site read status (S1-9, part of S3-10).** The bridge to site-check needs no backend: the empty state can link to site-check today. The server-side reader (K-32) is in January anyway.
- **`/me`, roles, one error shape (S3-13), the async queue for the four inline calls (S3-14 part), `follow_ups_count`.** Hygiene. Some are already K-57 and K-5 in the plan. No buyer sees them.
- **Anything with API, MCP, webhooks, a 0–100 score, share of voice, numeric sentiment or query volumes.** All three strategies already say no. The panel agrees: "No one on the panel pays for the API, MCP, webhooks or exports" (`jury-business.md:86`).

## 6. Claims that do not hold

1. **S2-1's example is wrong against our own data** ("a line runs to the Corinthia 2.7 km away" from Trafalgar Square, `strategy-S2.md:13`).
   - The mock describes Corinthia London as "Close to Trafalgar Square and the Embankment" (`mock/server.js:374`).
   - "7 of 16" is mock seed data (`discover-walk.md:14`, caveat).
   - The real distance is not verified here, but 2.7 km contradicts our own text. Don't reuse the line.
2. **S2-8 misquotes the HSDS price.** It says "boroughs pay £10k–20k a year" (`strategy-S2.md:83`).
   - The scout read £20,000 a year for a borough and £10,000 for a BID, for footfall, spend and premises data (`discover-market.md:23`, `:136`).
   - It is not demand for AI data. It is "not tested with any council" (`discover-market.md:177`).
3. **"The night ChatGPT's London changed" on 11 Dec (S1-2, S2-5, S3-12) probably has no "before".**
   - The `/llms` sample lists only gpt-4o and claude-opus-5-5 (c171:512–526).
   - The map's model chips on the mock are gpt-4o, claude-opus-5-5 and gemini-2.5-pro (shot C03).
   - gpt-5 returned null or "" (list:9).
   - Unless the live nightly map run includes gpt-5 with non-empty answers (not verified; we may not open the stand), the dated map story is 14 Jan 2027 (gpt-4o snapshots), not 11 Dec. S2 and S3 hedge this; none says the map's ChatGPT chip may be gpt-4o.
4. **The promise "results never ordered by count, alphabetical" (S1-12, S3-4, S3-6, S2-11) contradicts what is already built.**
   - The map's Places table defaults to Named, highest first, with row numbers (`london/src/features/landmark/model/placesOrder.ts:1`; t:1616; shot C03).
   - AI check sorts rivals by count (`ai-connect/texts.js:1391`; shot B03).
   - Only S1 notices the AI check case. The owner must decide before anything public.
5. **S3's day count does not add up.**
   - "About 30–35 backend days, of which about 6 unlock the first two steps" (`strategy-S3.md:206`).
   - By S3's own figures:
     - step 1 alone is about 6–7 days: S3-1 4–4.5, `is_place` 0.5–1, freeze 0.5, K-4 1;
     - step 2 adds about 7.75–8.75 days: S3-6 2.5–3, S3-7 3, S3-10 2.25–2.75;
     - so about 14–16 days in total, not 6.
   - S3 also puts K-9 run kind into "before 11 Dec", but the backend plan has it in January (list:101), and December is already 9.85 of 10.5 days (list:5).
   - S3-1's "with one serializer change" is overstated: `served_model`, `run_kind` and `web_search` are new data, and S3-1 itself is sized at 4–4.5 days.
6. **The January capacity is already spoken for, and no strategy subtracts it.**
   - The backend's January list (items 12–21, list:101–122) already sums to about 16–17 days.
   - The money half and the press half above would add about 15–20 more.
7. **Path slip in S3-11.** It cites `ai-connect/zeroeight-api-air-v1-contract-1.0.0-202610121500 (1).txt`. The file is at the repo root: `/Users/hereiam/dev/AICONNECT/zeroeight-api-air-v1-contract-1.0.0-202610121500 (1).txt`. Its lines 56 and 93–96 do hold (`air_locations`, `air_location_id`, `air_reason_id`, `air_segment_id`).
8. **Illustrative numbers that must not reach sales or press material:**
   - S1-12 "Trafalgar Square 7 of 16" (mock data);
   - S2-11 "Named near 3 of 17 landmarks" for the same place;
   - S3-4 "Wolk Coffee… Named near 2 of 17 landmarks; Richmond station 9 of 28" (invented, attached to a client place in the contract sample, c171:577);
   - "half of 23 places within 620 m" (TZ sample text, t:417).
9. **"47% of UK firms found inaccuracies" (S1-3) is narrower than it reads.**
   - It is 47% of those who checked, among 1,100 businesses.
   - It comes from TechRadar's report of BCC/VistaPrint research (24 Nov 2026). The scout did not see the BCC's own publication (`discover-market.md:113–114`).
10. **S1-10's "$1.37 per new business"** rests on the placeholder $0.057 per answer "until the ledger" (`docs/hackathon-2026-12-01/jury-business.md:39`). With web search on, it may be about three times that (list:58).

## 7. What to ask the backend for, in order (the panel's cut)

1. **This week, confirm, don't add.**
   - Already in the plan (list:5–90): K-6, K-7, K-4, K-8 by 10 Dec, K-20, K-12 (the one-hour part first), and K-22 on the owner's yes.
   - Add only two things:
     - `is_place` (about 0.25 day);
     - the zero-code freeze of the map's questions from 4 to 18 Dec.
   - Pull postcode 13a (0.25 day) forward only if there is slack.
2. **January weeks 1–2 (money).** About 6–7 days:
   - K-41 overview;
   - the change log and suggestion PATCH, plus K-26 and K-30;
   - K-42 if K-12 found citations;
   - 13a plus K-23.
   - Pay for them by postponing K-1 server count (1.5–2 days; the 2 Dec jury rated it 5–6, frontend copy is enough) and K-13 retries.
3. **January weeks 3–4 (press gates).**
   - K-9 and the public block (3.75 days, already listed).
   - The web's manual fast track (about 1 backend day plus our labelling).
   - Numbers only in public.
4. **February.**
   - Quote status and negative flag (#15).
   - Place search and the public inbox (#13).
   - Report link (#12) once ten have paid.
   - First answers on day one (#14).

## 8. Checks made for this file

- **Contract.**
  - `air_places` has no address (c171:90–96); `air_recognizeds` has no coordinates (c171:131–136); `air_points` has lat/lng (c171:103–111); `air_matches` (c171:70–74).
  - Chart points carry 4 fields (c171:1016–1040); `/llms` (c171:512–526); `/points` leak (c171:555–590); the frontend stores only the JWT (c171:7).
  - Echo answers (c171:369–372, :438); the "no internet access" findings (c171:926, :941); question params (c171:295–298); `own:false` (c171:697).
- **Backend plan.** December load (list:5), "not doing yet" (list:90), K-22 conditions (list:71–80), the January list (list:101–122).
- **2 Dec business jury:** `jury-business.md:10, 25, 32, 39, 79, 86, 91, 98`.
- **TZ.** t:23, 36, 128–132, 250, 413, 417, 1049, 1220, 1229, 1240, 1442, 1616, 1709.
- **First AI-check TZ:** `docs/tz-air-admin-mvp.md:9, 130–142, 149, 412–415`.
- **Frontend.**
  - `ai-connect/texts.js:368–372` (the 29 Oct "no run now" decision);
  - `ai-connect/texts.js:1289–1302` ("you" guessed by title);
  - `ai-connect/texts.js:1391` (rivals sorted by count);
  - `london/src/features/landmark/model/placesOrder.ts:1–3` (Places table sorted by Named);
  - `london/README.md:815–822` (known gaps);
  - `london/docs/L-1-spec.md:82` (business search cut);
  - `london/docs/L-2e-spec.md:391–395` (cut for lack of backend).
- **Screenshots:** `discover-walk-shots/C03-trafalgar-drawer-places.png`, `discover-walk-shots/B03-hotel-who-else-named.png`.
- **Market figures:** taken from `discover-market.md` as the scout read them on 4 Dec. I did not re-open any external page.
