# Team winwin-big: themes 7, 10, 11

Night of 30 Nov - 1 Dec 2026. All web facts seen on 30 Nov 2026 unless said otherwise. Nothing built, nobody contacted. Example counts are targets, not data.

## 1. Short answer

1. **Best big-business offer: "One street, forty fix lists"** (idea 6). A BID buys a fixed-price test, its levy payers get the benefit. There is a local price anchor: the GLA High Streets Data Service sells footfall, spend and vacancy data to BIDs at GBP 10,000 a year and to boroughs at GBP 20,000. 11 BIDs and 21 councils already buy. Its data list has nothing about AI answers.
2. **Best win-win: "Found you through AI?"** (idea 1). It joins the older QR survey to AI check. Competitors count mentions; we would also count guests who say so.
3. **Fastest money: "Occasion check"** (idea 4). GBP 39 one-off, for Valentine's Day (Sun 14 Feb 2027) and Mother's Day (7 Mar 2027).
4. **Most unusual test that is also sellable: "Booking dry run"** (idea 3). Do it with a person and the venue's permission. Booking platforms forbid bots, so a robot version is out.
5. **How to put big-business money near the map without breaking the promise: pay for equal depth across a whole class** (idea 9), never for your own place. The owner must decide whether even that fits the promise.

## 2. The paid/public wall (applies to every idea)

| A big business pays for | It can never buy | What the public sees |
|---|---|---|
| Private questions about its own sites, run in a separate private set | A place, a pin, a rank, a colour, a logo on the map | Only answers from the public question set |
| Wrong-fact lists and fixes | Extra public questions near its own door | The same questions at every landmark of the same class |
| Dashboards, exports, workshop, re-test | Removal or delay of a public result | Public aggregates (place or chain names only under the normal map rules) |
| Re-test after the fix | A promise of a better position | Method page: "zeroeight works with some businesses shown here. They are asked the same questions as everyone else" (already in the TZ, line 766) |

Private test answers must never leak into public counts (a flag on every question, filtered on the server). Otherwise a paid test would quietly make an area look busier.

## 3. Ideas

### Theme 10 + 7
1. **"Found you through AI?" guest counter** (solid; builds on the old hackathon line "link with 08 surveys")
   One question on the existing QR survey, bill or booking confirmation: "How did you first hear about us?" with AI assistant as one option, plus the GA4 "AI Assistant" channel. Report: "9 of 214 guests who answered said an AI assistant" (made-up example). Never "AI brought you 9 guests": it is self-reported.
   GBP 19 a month alone, included from GBP 139. One answer option turns the product from "what AI says" into "who came".
2. **WhatsApp fact desk** (solid)
   Monday: one fact AI states about the venue, with buttons Correct / Wrong / Not sure. The backend already has PATCH fact_checkings/:id with approved / rejected and a comment. Needs opt-in. Cost arithmetic: 100 venues x 4.33 weeks x about GBP 0.0159 (third-party UK utility rate, check Meta's card) = about GBP 6.9 a month plus provider fees. Since 1 Oct 2026 each number has 1,000 free service messages a month.
3. **Booking dry run** (quick)
   A person, with the owner's written permission, asks three assistants to find and book a table or room, and stops before name and phone. Report: steps reached, where it stopped, one fix. The code (site-check, Playwright) touches the venue's own site only. Never a robot on OpenTable / SevenRooms / Resy / Google. Release any held table at once. GBP 49 one-off; chains GBP 25 per site from 20 sites.
4. **Occasion check** (quick; builds on I28 seasonal question pack)
   30 natural questions for one occasion and one area, 3 assistants, asked on 2 days = 180 answers, about GBP 4.30 at USD 0.03 and USD 1.26 per GBP (assumed rate). Deliver at least 4 weeks before the day. Contents: named in X of Y, who is named instead, facts AI gets wrong about your occasion menu, 5 fixes. GBP 39.
5. **The hotel's honest neighbourhood page** (solid)
   A hotel picks 12 neighbours it truly recommends. We check what AI tells its guests about them (closed? wrong hours? too far?). The owners confirm their facts for free. The hotel gets a QR page for rooms and reception. Neighbours get guests and a count of taps. The hotel pays GBP 49 a month. It is on the hotel's own page, not our map, and it is the hotel's choice, not an AI ranking.

### Theme 11
6. **One street, forty fix lists (BID block test)** (solid; builds on I6)
   GBP 3,900 + VAT for 40 venues, 6 weeks, before and after. Each venue gets its own one-page fix list; the BID gets area totals. Arithmetic: 40 venues x (8 questions x 3 models x 2 runs x 2 rounds = 96 answers) = 3,840 answers x USD 0.03 = USD 115. Main cost is people: 40 x 1.5 h = 60 h.
7. **Branch truth test (chains)** (solid)
   20 branches x 6 facts x 3 models x 3 repeats = 1,080 answers, about USD 32. GBP 2,400 + VAT. Then GBP 9 per branch a month. Finds: closed branches still named, wrong hours, wrong postcode, two branches mixed up.
8. **Booking-link leak test (hotel groups)** (solid; builds on the OTA idea of 14 Nov)
   For 10 hotels: in how many answers with sources is the hotel's own site cited, in how many only an OTA? GBP 3,500 + VAT. Needs sources (backend request 14). Crowded: Lighthouse already tracks it.
9. **Equal Depth Fund** (bold; owner's decision)
   A public body or operator funds a class ("every London main-line terminus"), not its own place. Arithmetic: 14 termini x 12 questions x 3 models x 4 runs = 2,016 answers a month x USD 0.03 = about USD 60. Price GBP 6,000 for 6 months: analysis, private export, workshop. Credit in text on the method page only, no logo, no veto, results published at the same time for everyone.
10. **AI Opening Clock (landlord's welcome pack)** (solid; builds on I18)
   For a new restaurant: check at opening, then weekly for 12 weeks; record the first week AI names it and the wrong facts on the way. Landlord pays GBP 195 per new tenant. Radar: the FSA register. "AwaitingInspection" does not mean newly opened: a lead signal only.

### Theme 7
11. **Owner-confirmed facts for London (connector)** (bold)
   A read-only MCP server plus a public page: a venue's owner-confirmed hours, step-free access, dogs, dietary info, booking link, date confirmed. Free and identical for every venue; nearest or A-Z order, no ranking. Paid: upkeep (monthly re-confirm + mismatch check, GBP 12 a month). No promise AI will use it.
12. **The AI Receipt** (quick, fun)
   At a BID breakfast or trade show: a thermal printer prints a "receipt" for the owner's business. Items = questions asked, "named: 2 of 12", one wrong fact, date, models, "Not a ranking". QR to the full report. Uses live answers with explicit status; failed calls are printed as "no answer".

## 4. Dropped
- Sponsored pins, "featured by a landlord", chain badges on the map: break the promise.
- Pay per cover or per guest sent by AI: cannot be proved; and it would give us a reason to steer answers.
- Robot that books on OpenTable / SevenRooms / Resy: forbidden automation.
- Public league table of named chains by wrong facts: legal and fairness risk at small samples. Aggregates only.
- Selling a data feed of raw AI answers: check provider terms first; sources must be shown.
- MCP over our visibility data for marketers as a headline: Ahrefs, Peec, Otterly, SE Ranking and Profound already have MCP servers. Good later, not new.
- Google "AI calls the business" test: help page says US users only.
- AI-source share report for guides and booking platforms (who does AI cite: Time Out type domains): good later, after sources (request 14) and more than 17 landmarks.
- Scraping Google Maps reviews for a report: Places content may not be cached, results on a map must be on a Google map.

## 5. Facts with sources
- HSDS 2026/27 prospectus: GBP 20,000 boroughs, GBP 10,000 BIDs; alone over GBP 40,000; 36 subscribers (21 councils, 11 BIDs, GLA, MOPAC, L&P, Crown Estate); "expand to third sector"; wants new non-commercial datasets. https://data.london.gov.uk/download/attachment/webpage/we1ln/2026-09-05T21:39:53/HSDS_Membership_Prospectus_2026.pdf
- NWEC new BID term 2026-31 expected about GBP 60m over five years. https://fitzrovianews.com/2025/12/31/nwec-bid-wins-new-five-year-mandate-with-increased-income/
- Footfall study contract by the City of London Corporation, Epping Forest, GBP 30,030 inc VAT, signed 25 Jul 2025 (search result). https://www.find-tender.service.gov.uk/Notice/044833-2025
- 19% of 5,000+ British consumers use AI tools to plan a hospitality visit; 35% of them look up opening times (Zonal/NIQ, Oct 2026). https://nielseniq.com/global/en/insights/report/2026/nearly-a-fifth-of-consumers-use-ai-tools-to-plan-a-visit-to-a-pub-bar-or-restaurant/
- Google AI Mode restaurant booking in the UK, 10 Apr 2026. https://blog.google/company-news/inside-google/around-the-globe/google-europe/united-kingdom/ai-mode-restaurants-uk/ ; 8 partners: https://ppc.land/googles-ai-mode-now-books-uk-restaurants-meet-the-8-partner-platforms/
- 200 Amsterdam restaurants: an agent reached the last booking step for 16 (8%). https://dev.to/blondedevrules/we-asked-ai-assistants-to-book-a-table-at-200-amsterdam-restaurants-almost-none-of-them-could-3oon
- Resy, OpenTable, SevenRooms limit bots: https://www.restaurantbusinessonline.com/technology/ai-agents-can-help-diners-book-table-it-can-also-get-them-banned ; https://sevenrooms.com/aup/
- Searchable (a vendor, competitor for press): 72,000 questions, 64% of UK high street retailers had a false fact. https://retail-focus.co.uk/nearly-two-thirds-of-uk-high-street-retailers-suffer-from-ai-chatbot-inaccuracies/ ; 165 London businesses, 93% wrong or missing: https://cmotech.uk/story/london-smes-suffer-ai-misinformation-in-search-tests
- GA4 AI Assistant channel, May 2026: https://www.searchenginejournal.com/google-analytics-adds-ai-assistant-as-default-channel-group/574974/ ; undercounts: https://searchenginejournal.com/ga4s-ai-assistant-channel-undercounts-your-ai-traffic-how-to-build-one-that-doesnt/580133
- WhatsApp: 1,000 free service messages per number a month since 1 Oct 2026. https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing
- Visaible USD 300 / 500 per property a month: https://eglobaltravelmedia.com.au/2026/08/14/visaible-raises-1m-as-hotels-compete-for-ai-travel-bookings/ ; Lighthouse tracks OTA vs direct: https://hoteltechreport.com/news/ai-visibility-tools-for-hotels
- Claude directory: community listing after an automatic scan. https://claude.com/docs/connectors/building/review-criteria
- OpenAI: shown web results need visible, clickable citations. https://developers.openai.com/api/docs/guides/tools-web-search
- FSA register, our own read-only API request 30 Nov 2026: food businesses typed "Restaurant/Cafe/Canteen" and awaiting inspection: Hackney 43 of 951, Islington 56 of 1,026, Camden 2 of 1,716; pubs/bars: 7 of 128, 10 of 225, 0 of 226. Later boroughs returned HTTP 403 and we stopped. https://api.ratings.food.gov.uk
- ICO: post needs no consent but objections must be honoured. https://ico.org.uk/for-organisations/advice-for-small-organisations/frequently-asked-questions/marketing/
- HRC 5-7 Apr 2027, ExCeL (listing, check the organiser). https://www.hospitalitynet.org/event/3007454/hrc-hotel-restaurant-catering

## 6. First two weeks
Week 1: idea 4 (one page, Stripe link is the owner's call), idea 1 (one survey option), write the BID one-page offer (idea 6). Week 2: first paid booking dry run by hand, one BID conversation, backend flag "private test" on questions.
