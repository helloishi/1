# Jury: feasibility, law, statistics (night 30 Nov - 1 Dec 2026)

Read: contract 1.7.1 (schema, routes, parameters, samples), backend answers of 30 Nov, TZ 18.11.1, L-2c spec, site text, about 120 cited URLs (opened 30 Nov 2026). The web SEARCH budget of the run was used up, so anything not at a known URL is "not verified". This is not legal advice.

## A. Facts in the contract that overturn "Exists" claims

1. **The facts feature does not measure what AI says.** The request tells the model the fact ("Что тебе известно о моем факте?"), and every sample reply repeats the owner's own words ("best seats"). `approved/rejected` marks that echo. Any idea saying "Exists: facts with Correct / Wrong" as proof of AI errors needs a NEW neutral fact question. Affected: H2 H9 H13 H16 H21 H25 H31 H39 H41 H42 H44 H49 H57 H58 H59. Re-asking a fact is manual only (backend answer 128); the prompt is Russian and the backend says "for now a product feature" (130). H70 is therefore a prerequisite, and translation alone does not remove the echo.
2. **Named places have no coordinates and no address**: `air_recognizeds` = title, notes, category. H28 H30 H33 H35 H46 H57 (areas, boroughs, register matching, walking) need name matching with hand checks. Legal way out nobody used: the food register carries coordinates, reusable under OGL.
3. **No citations anywhere** in schema or `/responses`. `response_json` is a column, not an API field; nobody knows if it holds URLs. One contract sample begins "As of my last update" (looks like memory, no search). The site promises web search and the founder's own landing says so; confirm in code. H8 H22 H74 and every "which page the AI read" sentence wait for a one-hour look at 20 rows.
4. `/points` **also returns a client's own point** (sample: category `place`, `air_place_id: 3`, company 24). H51, H72 and any public file must filter to landmarks (`place` null). Otherwise a client's account leaks onto a public map.
5. POST question has no `air_point_id`, and `air_offering_id` is required: geo questions cannot be created over the API. `places` has no postcode, phone or hours. No payment, public, order, role, run, status or error fields; `/responses` has no date filter. Failed answers are invisible (B-15, B-20).
6. Deadlines confirmed: gpt-5 off 11 Dec 2026 (to gpt-6.1-sol), gpt-4o snapshots off 14 Jan 2027 (to gpt-6-luna). https://developers.openai.com/api/docs/deprecations
7. The free check on the site already gives 48 answers, hand-read, for GBP 0. A GBP 29 report with 40 answers (H1) is a smaller paid product than the free one until the owner changes the page.

## B. Law and terms

- **Google Maps** 3.2.3 (last modified 26 Aug 2026) and Places s.15 (24 Nov 2026) checked: teams read them right. Place ID may be kept; IDs-only calls are free. Owner-typed facts only. https://cloud.google.com/maps-platform/terms
- **OpenAI**: customer owns Output; web results shown to people need visible clickable citations, and the assignment of Output excludes Third-Party Output (consumer terms). **Anthropic D.3: we MUST notify users that factual assertions in Outputs should not be relied on without independent checking.** No team put that line in a report. https://www.anthropic.com/legal/commercial-terms
- So: a paper receipt, window card, phone handset or read-aloud that reproduces an answer made with search cannot carry a clickable source (H26 H58 H59 H60). Use counts, or memory answers labelled so, or a QR to the sourced text.
- **Gemini** grounded results: no cache, resell, analyse; keep out. **xAI terms**: page refused to us (403), not verified. **DeepSeek** terms put personal-data duties on us; sending sole-trader or donor data there is an international transfer question nobody raised: leave DeepSeek out of client reports until answered.
- **PECR**: sole traders and most partnerships need consent for marketing email; corporate emails need identity and opt-out; post needs no consent but a right to object (ICO pages checked). A pub is often a company, a cafe often a sole trader: check Companies House before any email. Never WhatsApp-market.
- **Consumer law**: reg 4 definition checked. A venue buying for trade is outside; a person checking a site before forming a business (H45) may be a consumer, so reg 37 consent applies. B2B does not mean "no rules": the Business Protection from Misleading Marketing Regulations 2008, reg 3 bans ads likely to deceive traders including "results to be expected". The site's 15% -> 55% example rests on no measurement: clean it before selling.
- **Defamation**: private reports to the owner about own business are low risk. Any public negative line about a named venue, or "AI said X is closed / not halal", repeats a statement. Public = counts, no names.
- **Financial promotion** (FSMA 2000 s.21): H50 asks ten people to buy shares; an invitation must be approved by an authorised person or fall in an exemption. Missed. https://www.legislation.gov.uk/ukpga/2000/8/section/21
- **OGL for the food register is verified now**: "Use of proprietary food hygiene ratings information and services is subject to the terms of the Open Government Licence" https://ratings.food.gov.uk/terms-and-conditions (closes H75, H33). Rating badges have separate rules. Rows may hold a person's name: UK GDPR.
- UK GDPR basics that nobody budgets: ICO data-protection fee unless exempt (https://ico.org.uk/for-organisations/data-protection-fee/), privacy notice, retention, processor list, deletion.

## C. Statistics

- Answers to one question are not independent. The unit is the question, not the answer. 48 answers = 12 questions. Show "named in X of Y answers, on A of B questions".
- **"Only Y places came up every night" (H32) is an artefact.** A place named with probability 0.9 each night is named on all 28 with probability 0.9^28 = 5%. Report the share of nights and same-day reruns instead.
- H41's success rule ("at most 1 of 24") passes by luck: if the wrong fact is still at 5%, P(<=1 of 24) = 66%. Needs baseline >= 12 of 24 and a control fact.
- Before/after across a model change is void (gpt-5 on 11 Dec). Every 30-day product sold in December (H2, H39, H41, H58) must run on a model that survives the window and store the served model.
- Christmas hours (H3, H76): 28 Dec 2026 is a substitute bank holiday in England; ask about it too.

## D. Claims the cited page does not support (or could not be checked)

| Idea | Claim | What we saw |
|---|---|---|
| H73, H77 | "$70-100 a month small business", "agency with ten clients $300-500" | not in https://www.gtm8020.com/blog/ai-visibility-tool-pricing.md, which says from $29 |
| H69 | audits "$15 to $995" | metricusapp.com/pricing served an empty page to us; unconfirmed |
| H6 | "BIDs already buy this subject" | the event was "Practical uses of AI in tourism and hospitality", visibility was one agenda line; nothing shows payment |
| H5 | accountants 64% | correct (n=1,320), but the same page says SMEs "want grants and free help, but few will pay for support": left out |
| H34 | "a UK check found almost none" | AI Mode 2/207 and ChatGPT 2/151, but Gemini 23/239; services (dentists, opticians, hairdressers, driving instructors), not hospitality |
| H28, H23 | HSDS wants non-commercial datasets | page names transport, crime, productivity with citywide bodies; the incubator is for borough/BID member teams. Not a supplier invitation |
| H20 | "visitor-information contract" | notice title: "Epping Forest Visitor Information. Measure the footfall and visitor behaviours": a footfall study |
| H46 vs H62 | 70 vs 81 London BIDs | 81 at https://nla.london/news/safety-as-an-investment; use 81 |
| H24 | Portman as dining-opening evidence | page: pharmacy, health shop, one restaurant |
| H27 | scope fits | partly: main scope is model safety; small-firm lines are in "adoption" and "redress". Deadline 10 Jan 2027 23:00 confirmed |
| H40 | Business Hub UK | confirmed wording, but page also says adding a new local listing is generally unavailable and claiming does not change visibility |
| H54-H62 etc. | Portsmouth article, VisitEngland/AccessAble, Zonal Mother's Day, Revinate, hoteltechreport, Mozilla, Phocuswright, HRC date, xAI terms | 403 to us: not confirmed |
| H59 vs H33 | fine | Bali 0.08% fabricated, 93 closed mentions: confirmed |

Confirmed: CMA fair-ranking notice (30 business days, 50 publishers, "publisher = any party that makes content available on the web", in force 17 Dec 2026), L&P GBP 4.0m and measures "to be defined", HSDS prices, NYE ticket prices, Stripe, SEIS limits (and: no OTHER trade before the new one), Antler, YC deal, Geovation, Full Fact, Meta 1,000 free service messages, BIST, Awards for All (third-party page), SevenRooms bans bots, 39 LVEPs, Small Business Saturday, max_tokens, 25,000-token advice.

## E. Merges
H1+H40+H68+H69 (one report; H69 first) - H2+H41+H58 - H3+H18+H76 - H4+H24 - H5+H77 - H6+H20+H28+H46 - H7+H29+H47 - H8+H22+H74 - H12+H15 - H13+H21+H44 - H14+H17 (manual only) - H16+H42 - H25+H49 - H10+H51+H63 - H11+H26+H57 - H37+H72 - H33+H75 - H30+H35 - H31 stands on H70

## F. Scores
| go | go with changes | later | reject |
|---|---|---|---|
| H11 8, H12 8, H65 10, H67 9, H71 8, H75 9 | H1 8, H2 5, H3 8, H6 5, H7 7, H10 6, H13 5, H15 7, H16 5, H17 6, H18 7, H26 5, H27 7, H29 6, H32 6, H34 6, H39 7, H40 6, H48 6, H51 7, H54 7, H56 6, H57 6, H58 5, H66 9, H68 6, H69 9, H70 8, H72 6, H73 6, H74 8, H76 6, H77 6 | H4 5, H5 5, H8 4, H9 4, H19 5, H20 4, H21 4, H22 4, H24 5, H25 3, H28 4, H30 3, H31 4, H33 4, H35 3, H36 4, H37 4, H38 4, H41 4, H42 4, H43 3, H44 4, H45 4, H46 4, H47 4, H49 4, H50 3, H52 4, H53 5, H55 5, H59 3, H60 3, H61 3, H62 2, H63 4, H64 4, H78 3 | H14 3, H23 2 |

Top 5: H65, H66, H69 (carrying H1), H75, H12 (with H15).

## G. Missed by all teams
1. A **neutral fact question** (five fixed facts, model never sees the answer), stored apart from the echo prompt: half the paid ideas rest on it.
2. A **confirmation that cross-company data access (H39 speaks of an October leak; questions 88 and B-7; we did not verify it) is closed**, with an automatic foreign-id test, before any paid report or partner link.
3. A one-page **report contract**: disclaimer Anthropic requires, sources clickable, who is the processor, deletion after N days, refund line, no DeepSeek for client data.
4. **Founder hours** are the limit: adding up the effort days of all ideas is far more than December; rule: one paid product, one channel.
5. The free check vs the paid report, and the 15% -> 55% picture.
6. An **OGL geocoder**: match named food places to the register for coordinates instead of Google.
