# Team map-bold: themes 6 (super-bold) and 8 (fun on the map)

Night of 30 Nov to 1 Dec 2026. Read-only work. All web facts seen on 30 Nov 2026. Estimates are labelled.

## 0. What the present map allows

Looked at: L-2c screens (whole London z10/11, rings, drawer with "Where models disagree", places to know, tour, how we count), contract 1.7.1, L-2c spec, ideas report 21 Nov.

- Drawable now: `/points` (lat, lng, title, district), question list per point, full answer text, date, model, and `mentions[]` (recognised title, position, context). That gives, per landmark, names with fractions by model and day.
- Not drawable now: places as dots (no place coordinates, request №1), city totals without opening each landmark (№3), public texts (№12 + sources №14). Public launch is blocked on №1, №3, №12 and a lawyer.
- KEY OBSERVATION: some layers name no business at all (Fog, Borders, The Knowledge, Christmas facts). They do not need №1, №3 or №12. They can be a public "prelude" baked as static files, the same way borough facts are baked, while the venue layers wait. Provider terms and the owner's OK still apply.
- Data are small: 17 landmarks, 34 active questions, Claude silent on production. Comparisons need 24 answers per side; everything below says what happens when there are fewer.
- Screens use mock/harness data: The Ned named at Trafalgar Square and Seven Dials is NOT a finding.
- Rules kept: no rank or place for sale, no venue recommended by us, no Gemini in model comparisons until the lawyer answers (jury rule), fractions only.

## 1. Idea list

| # | Idea | Theme | Kind | Today's data? | Days (est.) |
|---|---|---|---|---|---|
| 1 | The Fog | 8, 3, 15, 16 | quick | yes, fully | 2-3 |
| 2 | Same-answer lines | 8, 3 | quick | yes, between landmarks only | 3-4 |
| 3 | Last night in AI's London + the 08:08 question | 8, 9, 16 | solid | list yes, all-London needs a nightly file | 6-8 |
| 4 | Where does Soho end? AI's borders | 6, 8, 3, 2 | bold | not from the contract; one baked file | 8-10 |
| 5 | Can AI pass The Knowledge? | 6, 8, 3, 2 | bold | not from the contract; OS Open Roads in hand | 8-10 |
| 6 | The Christmas truth layer | 8, 3, 2, 15 | quick | points + static file | 4-5 |
| 7 | Walk the Answers | 6, 8, 5, 10, 16 | quick | yes (names); dots only for places we stood at | 4-5 |
| 8 | "AI got us wrong" windows | 6, 10, 16, 5 | quick | not on the map yet | 4-5 |
| 9 | As Described: the invented-menu day | 6, 3, 10 | bold | no | 10-15 |
| 10 | The telephone and the receipt | 6, 3, 15, 10 | bold | yes (stored answers only) | 8-12 |
| 11 | Donate your answer | 6, 8, 15, 7 | bold | no, new form and table | 10-12 |
| 12 | City kits | 6, 1, 11 | bold | pipeline exists, London only | 10-15 for the first |
| 13 | One bought, one opened | 6, 4, 15 | solid | yes, with Fog | 3-4 |
| 14 | Cabbies' London beside AI's London | 6, 8, 3 | bold | needs a small panel survey | 8-10 |

### 1. The Fog (S)
A thin cream veil over all London. It is clear only within 500 m of a landmark where we asked and have at least one answer; thinner, not clear, where there are fewer than 24 answers. Counter: "Asked around 17 landmarks. The rest is fog: we have not asked there." Click the fog: "We have not asked here. Ask us to clear it" (extends I24, Put My Station on the Map).
Arithmetic: our own outline polygon measures 1,593 km² (computed tonight from public/geo/london-outline.geojson). 17 circles of 500 m cover at most 13.4 km² if none overlap. So "at most 13 of 1,593 km²". This turns the weakest thing about the map into its most honest and most recognisable image (London fog).
Can draw: one polygon with holes in MapLibre, from /points, plus answer counts already loaded. Cannot: answer counts for unopened landmarks without loading chains; use a nightly baked count or two states only (asked / not asked). Design: opacity of cream, no blue, no dark; off in print.

### 2. Same-answer lines (S-M)
Lines between LANDMARKS (real coordinates), not to places. Thickness = number of names shared: "Trafalgar Square and Seven Dials share 7 of the 20 and 18 places named." Headline question: do two different spots get the same list? Builds on I26 AI Magnets, but is drawable now because both ends are landmarks. Same question text needed on both ends (like with like), 24 answers per side, name merging by hand for the demo. Never read as traffic.
Cannot: say how far the named places are.

### 3. Last night in AI's London + 08:08
At 08:08 (the 08 brand) the map shows what changed since the previous night: plates pulse once in order of change; "New here last night", "Not named last night, named in 5 of the previous 7". Optional scrub of 30 days. Daily noise must be shown: arXiv 2608.07069 found two-week churn comparable to same-day reruns, so wording is "different last night", never "rose/fell". Plus one question a day, suggested by Londoners, asked at one landmark of all models, archived at a permanent address. Needs: nightly JSON per landmark (№3-like), №11 or owner's admin to attach a question to a point. A soft bell per pulse is a possible toy (Web Audio, off by default).

### 4. Where does Soho end?
Ask models one closed question for ~200 points on OS named streets in central/inner London: "Which neighbourhood is [street, postcode district] in? One name." 3 models x 3 repeats. Colour each street by majority answer; hatch where models disagree. Then a public box: "Where do YOU say it ends?" (two taps, no account) in a later version.
Cost (estimate): 200 x 3 x 3 = 1,800 answers; at the project's earlier ~$0.03 per web-search answer that is an upper bound of $54; without web search far less.
Why strong: no business is named, nobody can be harmed, Londoners argue about it, academics do it for Chicago but we found no London version. Bias note from CaGIS: LLM borders under-covered less dense and less White areas, so publish the limits.
Draw: static baked layer; not contract data; label "AI's answer, not an official boundary".

### 5. Can AI pass The Knowledge?
Ask models for street-by-street runs between our own landmark pairs (17 landmarks = 136 unordered pairs; start with 34). A script checks two objective facts in OS Open Roads: does each named street exist near the route, and does each street touch the next? Draw good links solid and broken links dashed. Rank the MODELS, never businesses. Open Roads has no one-ways or turn bans, so we say "the streets connect", never "a legal drive" and never "passed the exam". Do not copy the Blue Book runs (TfL copyright); use our own pairs and the word "inspired by". Invite a Knowledge school to mark 10 runs by hand; that is the press photo.

### 6. The Christmas truth layer (must ship by about 8 Dec)
About 20 date questions with an official answer: NYE fireworks tickets needed? price? museum open 25/26 Dec? a Christmas market at Buckingham Palace? Ask each model 8 times, show "right in 6 of 8" next to the official page and date checked. Anchors on the map = the official place (museum, Embankment), which have OGL positions already in sights.csv for many. Rank models by question, not venues. Official answer for NYE read tonight (london.gov.uk): 31 Dec 8pm to 12:30am, Ticketmaster only, from £20 (London postcode) to £55.
Not "AI chatbots invented the Buckingham Palace market": the 2025 hoax was AI images on social media.

### 7. Walk the Answers
Two days on foot along the 17 landmarks with a printed sheet per independent place named. Check: is there, open, name right. Give the owner the sheet for free (number of answers, quotes with model and date, four facts to tick right/wrong). Face to face = not email marketing (no PECR email issue); no personal data collected without a card handed over. On the map: our walking line and, only for places we stood at, "We stood here, 5 Dec 2026". Position recorded by us on foot from the OS base, not from Google. Offer the £29 report / free AI check at the end. Estimate: 17 landmarks x 3 independents = about 51 doors; if 1 in 5 talks and 1 in 5 of those pays, 2 paying and ~10 warm. Assumption, not data.
Caveat: if active questions are mostly hotels, choose landmarks with cafe/restaurant questions.

### 8. "AI got us wrong" windows
Owner-approved A4/A5 window card: "AI said we close at 5. We close at 10. Come in." QR to the owner's own fact page with the right facts. About their own business only, with the exact quote, model and date. Free card in exchange for the owner ticking 10 facts (fact feature exists in AI check). Paid: £29 = report + card + corrected fact text ready to paste. Republishing a false AI claim is a new publication in libel law, so: only about self, never about a rival.

### 9. As Described
One cafe cooks for one day a dish an AI wrongly said it serves, with a menu card: model, date, quote, "We never sold this. Until Friday." Precedent: Soundslice built the feature ChatGPT invented (widely covered); Stefanina's suffered from invented deals. Rules: the error must be found, not induced: neutral question, full log, at least 3 repeats; check allergens as for any dish. Only the venue's own error.

### 10. The telephone and the receipt
An old handset plus thermal printer on a cafe counter or at a festival. Lift, choose a landmark, hear a STORED answer read out (device voice), get a receipt: question, model, date, "Named in 12 of 48 answers", "AI can be wrong", and at the foot "What did it get wrong? Tell us". No mic, no recording, no live queries. Red-box version needs an eligible owner (BT adopt scheme: councils, charities, landowners) so partner with one; a counter version needs nobody. Receipts quote texts, so stays inside a private demo until №12/№14 unless texts are reviewed by hand with sources.
Target: London Festival of Architecture June 2027, theme "Trust", open call in January 2027.

### 11. Donate your answer
Closes the biggest honesty gap (API vs the app people use). Visitor asks the app a fixed question at a listed landmark, pastes text/photo, ticks consent, says app and signed in or not. We strip personal data, show "API named X in 10 of 24; donated app answers 7 of 26". Min 24 per side. Precedent: Mozilla RegretsReporter (37,380 installs; 3,362 reports from 1,662 volunteers). Anti-gaming: fixed question list, rate limit, donated answers never feed rankings. DPIA first. OpenAI terms bar automated extraction; people pasting by hand is not automated, but lawyer check.

### 12. City kits
"X Through AI Eyes" for a destination body: one-off £4,900 setup + £390 a month (hypothesis). 38-39 LVEPs listed by VisitBritain; need own base map build (OS/ONS cover Britain, scripts are London-framed). Same promise: no paid places; buyer does not choose who appears. Sell first a £950 "one weekend, 10 landmarks, PDF" pilot. Arithmetic for running cost: 10 landmarks x 2 questions x 3 models x 30 nights = 1,800 answers x $0.03 = $54 a month.

### 13. One bought, one opened
Every paid report funds one landmark-month from the public request queue. Client cannot choose the landmark, name or questions; no logo on the map; public ledger "14 reports -> 14 landmark-months" on How we count. Arithmetic: 1 landmark x 2 questions x 3 models x 30 nights = 180 x $0.03 = $5.40, so fits a £29 price. Needs the owner to confirm it does not break "no ads": wording has no sponsor names at all.

### 14. Cabbies' London
30 licensed drivers answer the same 5 landmark questions on paper at a shelter / Knowledge school; published with consent as totals. Layer: names by "people" vs "AI": "Both named 2 of 10". Not public voting (I25 was rejected as gameable): a closed named-method panel. 15,978 licensed drivers (Apr 2026, TfL via trade press; article body not opened).

## 2. Dropped
- Projection / "grey plaques" on buildings: permission and English Heritage look-alike.
- Vacant-shop Museum of AI Mistakes: good second act after 9 (Misalignment Museum precedent), too early without an archive.
- "Open here" site-selection pin: no place coordinates and FSA history yet.
- AI bug bounty with vouchers: duplicates 8; CAP promotion terms; cheap gaming.
- AI day-out route: already rejected (I35).
- Public "hallucinated places" dots: defamation and wrong-match risk.
- Dark night map, AR glasses, gamified check-ins: decision against dark theme / no data.
- Co-operative ownership of the measuring tape: interesting, but legal work before the first customer.

## 3. What to do first (our vote)
1. Fog (2-3 days) + Christmas truth layer (by 8 Dec). 2. Walk the Answers on a dry day in the first week, with "AI got us wrong" cards in the bag. 3. Borders or Knowledge as the January press object; Borders is cheaper, Knowledge has the better picture.

Backend asks for December from this team: nightly per-landmark JSON (names, n of N, by model, yesterday vs 7 days); Claude fix; a way to attach a question to a point (№11); static export of points + counts for the Fog.

## 4. Sources (seen 30 Nov 2026)
- AI use: 19% of 5,000+ GB consumers, 39% of Londoners use AI to plan pub/bar/restaurant visits (Zonal/NIQ, 8 Oct 2026): https://www.restaurantonline.co.uk/Article/2026/10/08/almost-one-in-five-consumers-use-ai-to-plan-pub-bar-and-restaurant-visits/
- 36.7% of 600 UK consumers used AI for local search in past month (search snippet); 49% verify in Google/Bing, 37% click AI sources (page): https://www.yext.com/blog/how-uk-consumers-navigate-local-search-in-age-of-ai
- Vendor study: 165 London businesses, 13,365 answers, 93% described inaccurately (Searchable, sells visibility; 25 Jun 2026): https://itbrief.co.uk/story/london-smes-suffer-ai-misinformation-in-search-tests . Treat with care: "inaccurately" includes small errors (its own 11 in 100 questions false or missing).
- Census audit, Bali: 4,776 venues, 2,208 answers, 85.6% never recommended; 0.08% fabricated; permanently closed named 93 times; same-day churn = two-week churn: https://arxiv.org/abs/2608.07069
- US five-city audit: 41.5% of real venues never recommended from a fixed list: https://arxiv.org/abs/2607.06260
- So "AI invents London cafes" may be a WEAK story with web search on: expect few inventions. Better stories: omission, closed places, disagreement, sameness.
- LLM borders, Chicago: https://cartogis.org/docs/conferences/CaGIS_2026/abstracts/research/Lin_research_abstract_CaGIS_2026.pdf (4,529 responses, 127 names, GPT-4o)
- Knowledge: https://www.taxi-point.co.uk/post/manor-house-to-gibson-square-what-is-chatgpt-and-how-does-it-perform-on-the-knowledge-of-london (June 2023, one route); 320 runs: https://tfl.gov.uk/info-for/taxis-and-private-hire/licensing/learn-the-knowledge-of-london ; route benchmark with 36,000 routes in 12 cities: https://arxiv.org/html/2509.18173v1
- OS Open Roads limits (search result): https://docs.os.uk/more-than-maps/routing/guide-to-routing-for-the-public-sector/part-2-routing-software-and-data-options
- Fake Buckingham Palace market, 19 Nov 2025: https://www.timeout.com/london/news/why-are-londoners-falling-for-a-fake-christmas-market-outside-buckingham-palace-111925 ; Which? on fake days out (30 Apr 2026): https://www.which.co.uk/news/article/the-rise-of-fake-days-out-on-social-media-and-how-to-protect-yourself-aedhk3Q9UeMN
- NYE 2026: https://www.london.gov.uk/events/london-new-years-eve-2026
- Soundslice: https://holovaty.com/writing/chatgpt-fake-feature/ ; Stefanina's: https://www.vice.com/en/article/pizza-joint-overwhelmed-with-angry-customers-asking-for-fake-deals-made-up-by-google-ai/ ; Lumiere: https://www.thestaffcanteen.com/News/lumiere-ai-warning-hospitality-restaurants
- BT kiosks: https://business.bt.com/public-sector/street-hubs/adopt-a-kiosk-scheme ; Short Story Stations: https://cwg.com/press-release/swap-smartphone-scrolling-for-bite-size-reads-with-canary-wharfs-short-story-stations-260319/
- LFA 2027 (secondary listing): https://www.bespokecareers.com/events/london-festival-of-architecture-2027/
- LVEPs: https://visitbritain.org/local-visitor-economy-partnership-lvep-programme ; BIDs: 81 BIDs, 25,401 premises, almost GBP 72.4m a year (4 Sep 2026): https://nla.london/news/safety-as-an-investment (average about GBP 0.89m per BID, our arithmetic)
- Ask Maps Europe, 16 Nov 2026: https://blog.google/products-and-platforms/products/maps/ask-maps-is-coming-to-europe/ (page does not name UK); UK named by https://gagadget.com/en/734517-googles-ask-maps-reaches-the-uk-but-without-the-calling-feature/
- RegretsReporter: https://www.mozillafoundation.org/en/youtube/findings/
- Libel: republication is a new publication: https://cms.law/en/gbr/legal-updates/ukjt-comments-on-ai-and-defamation and https://ukhumanrightsblog.com/2025/11/19/ai-liability-in-defamation-part-ii-the-uk/ (search results, not opened)
- OpenAI terms: https://openai.com/policies/eu-terms-of-use/ (search results)

## 5. Not verified
GLA/ONS London area (used our own polygon); GLA localities licence; current Newspaper Club prices; price of handset + printer; whether cabbies' shelters would help; LFA fees and dates on its own site; provider rules on publishing model comparisons; UK media appetite; all conversion rates. The shared web-search budget ran out late in the session, so the London-borders precedent search was limited to two queries.
