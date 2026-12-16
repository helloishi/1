# Startup landscape: agents for venues and place discovery (Dec 2026)

_Search-snippet research only (producthunt.com / ycombinator.com not fetchable). ~3/4 of items are unverified. Absence = "not found in these searches"._

## Answer

Partly. By mid-December 2026 there are many startups and platform features that put an agent on the venue side, but they almost all serve human guests (phone, WhatsApp, website chat). The agent-to-agent layer, where a venue exposes an endpoint that consumer agents query, exists mainly as infrastructure for hotels (Agentic Hospitality's TravelOS MCP server, confirmed in trade press, all from press releases) and as generic website tooling (NLWeb /mcp, AgentReady, Cloudflare's hosted NLWeb). OpenAI's ChatGPT Business Agents (beta, 10 Nov 2026) are the closest platform feature, but they are US ecommerce and online services only, and local restaurants can only claim an existing listing. Consumer agents (Google AI Mode, Perplexity, ChatGPT, Yelp, Zest, Meta Muse) reach venues through booking platforms such as OpenTable and Resy, or by phoning them. No search turned up a cafe-focused or London-focused venue-agent product, and nothing resembling an owner-signed, dated, provenance-layered fact passport. Maturity is early to nascent for agent-to-agent, and crowded for human-facing voice receptionists. All of this rests on search snippets and trade press, not on direct reading of Product Hunt or YC pages.

## Landscape

### Venue-side voice and chat receptionists for restaurants and hotels (serve humans) (crowded)

The most crowded segment. Voice AI for restaurant phones from reservation platforms, YC startups and many small Product Hunt launches. They answer human callers and book tables. None was shown to talk agent-to-agent. Vendor traction figures are self-reported.

Players: SevenRooms Voice AI (ElevenLabs): 400K+ calls, 600+ restaurants, self-reported (confirmed); Slang AI (partly confirmed); Certus AI (YC S25, confirmed); Elyra (YC Spring 2026, confirmed); OpenTable Sadie and 20+ voice AI partners (unverified); Revmo (unverified); Q Concierge, Maison, HotelWorld AI (hotels, PhocusWire profiles); Product Hunt long tail: LekkerAI, DeployInfra, Notiny, ReachifyAI, Speakar AI, AI Bunny, Estera, NEWT Chat, bellboy

### Venue-side MCP / agent-readable website endpoints (nascent)

Infrastructure that makes a business or site queryable by outside agents. Hotels are furthest along. For general sites there is NLWeb (every instance is an MCP server with an 'ask' method, Schema.org output) and Cloudflare's hosted deployment. AgentReady offers a generic MCP endpoint, llms.txt and capability manifest. Kismet (hotel data layer with an open-source travel MCP) says restaurants could come later. This is the segment closest to the planned iMPACS endpoint.

Players: Agentic Hospitality TravelOS MCP Server (confirmed, press-release derived); NLWeb (Microsoft, confirmed); Cloudflare AI Search NLWeb (confirmed); AgentReady (confirmed, vendor-only sources); Kismet (unverified); Dedica (agent-readiness auditor on Product Hunt, unverified); StartupHub Agent Readiness Index (unverified)

### Consumer-side data and booking MCP servers wrapping incumbents (early)

MCP servers that let a consumer agent search and book places, mostly as wrappers over incumbents or aggregators. Reservations on Yelp's official server are gated (contact Yelp). POS.DO claims 356,780 restaurants, but the booking claim is unconfirmed. Voygr (YC W26) validates place data by phoning businesses.

Players: Yelp Fusion AI MCP (partly confirmed); POS.DO (partly confirmed, low confidence); Quilco Marketplace MCP (US local services, confirmed listing); Clearpath OpenTable/Resy Booker on Apify (unverified); Voygr (YC W26, confirmed); discava (title only, unverified)

### Big-platform consumer agents and booking networks (incumbent-dominated)

Google, OpenAI, Perplexity, Meta, Yelp and OpenTable are building the consumer side and route bookings through reservation platforms. Google AI Mode restaurant booking reached the UK on 10 Apr 2026 per Google's UK blog, with OpenTable, TheFork and SevenRooms named as partners. Yelp's 'Check for Me' phones restaurants, and TechCrunch notes the case where the restaurant has its own AI phone agent is unaddressed. Meta Muse launched in the UK around 24 Nov 2026, and a Guardian-derived report says some UK restaurants went phone-only (partly confirmed, anecdotal).

Players: Google AI Mode and Ask Maps (confirmed / partly confirmed); OpenAI ChatGPT with OpenTable, Resy, Yelp (unverified, one Resy newsroom headline seen); Perplexity x OpenTable (unverified); OpenTable AI Concierge (confirmed); Yelp assistant and Check for Me (confirmed); Meta Muse (partly confirmed); Apple Maps (unverified)

### AI visibility / GEO and listings tools for local businesses (crowded)

Many vendors measure or improve how local businesses appear in ChatGPT, Gemini and Perplexity. Most target multi-location brands or US SMBs. Pie raised $19.5M (mid-2026, unverified). BrightLocal, whose UK roots are relevant to London, launched Local AI Visibility in Aug 2026. Several small Product Hunt tools do audits only. This overlaps most with the sibling product AI Connect Places.

Players: Pie ($19.5M Series A, unverified); Yext MCP and Scout (confirmed); BrightLocal Local AI Visibility (unverified); Birdeye Search AI (unverified); Local Falcon (unverified); Uberall GEO Studio (unverified); PinMeTo (unverified); Geostar (unverified); Visaible.ai (hotels, unverified); findloc.ai (partly confirmed); Found By AI, LocalAICheck, SurfaceLocal (Product Hunt, unverified); AI Search Kit MCP (confirmed listing)

### Consumer AI discovery apps and concierges (early)

AI-native place discovery and travel assistants. Zest (restaurant concierge over text, TechCrunch 30 Oct 2026) is the likeliest consumer-side client for venue data. Voyage Labs reportedly raised $12M seed in Nov 2026 (headline plus secondary snippets). None was shown to query venue-side agents.

Players: Zest (confirmed article, details unverified); Zesty by DoorDash (unverified); Wanderboat AI (confirmed); Mindtrip (unverified); Layla (unverified); Voyage Labs (unverified); Sweet As, Sydney, no paid ranking (unverified); TheFork AI search (low); CafeRadar (Product Hunt, confirmed); TravelMind (unverified); Rumizi (menu chat, unverified)

### Agentic commerce, payments and identity protocols (early)

Protocols for agents transacting with merchants. They are mostly retail and payments and say little about venue facts. Google's UCP page says it is expanding to lodging, and the 'food' part is unverified. Trust layers (Visa, Mastercard, Baselayer, Proof) address who the agent or business is, not what is true about a venue.

Players: OpenAI and Stripe ACP (unverified); Google UCP (partly confirmed); Google AP2 and A2A (unverified); Visa Trusted Agent Protocol and Mastercard Agent Pay (unverified); Nekuda (low); Baselayer ($35M Series A, unverified); Proof Business Certificates (low)

## Closest to iMPACS

- **NLWeb (Microsoft) with Cloudflare hosted deployment** (confirmed) https://news.microsoft.com/source/features/company-news/introducing-nlweb-bringing-conversational-interfaces-directly-to-the-web/
  - Why close: Closest architecture to the planned iMPACS MCP endpoint. Each site gets /ask for humans and /mcp for agents with Schema.org JSON output. Cloudflare lets owners deploy it from a dashboard.
  - Difference: It is a generic protocol with no venue data model, no owner signature, no dated facts and no provenance layers. It also relies on whatever content the site already has. iMPACS could implement or sit alongside NLWeb rather than compete with it.
- **OpenAI Business Hub and Business Agents in ChatGPT** (confirmed (beta and eligibility); local-restaurant rules vary by source) https://openai.com/index/introducing-businesses-chatgpt/
  - Why close: Platform-owned version of 'a verified business owner publishes something that ChatGPT's agent consults'. Owners claim and verify profiles. Beta since 10 Nov 2026.
  - Difference: Closed platform lock-in. Agents are limited to US ecommerce and online services, and local restaurants can only claim an existing listing. It has no cross-agent open standard, no London cafe focus and no fact-level provenance. Placement is not guaranteed. This is the main platform risk if it expands to local venues.
- **Agentic Hospitality TravelOS MCP Server** (confirmed (exists), claims self-reported) https://www.hospitalitynet.org/news/4131210/agentic-hospitality-launches-travelos-mcp-server-enabling-agentic-hotel-distribution-inside-ai-platforms
  - Why close: A venue-side MCP endpoint serving system-of-record facts and availability to AI assistants. This is the pattern the founder is asking about.
  - Difference: Hotels only, tied to CRS/PMS booking and pricing, and sold to hotel operators. It does not cover cafes, independent venues, sockets, noise or allergens, or an owner-signed dated fact set. The claims come from press releases.
- **AgentReady** (confirmed (exists), vendor-only sources) https://www.agentready.it.com/product
  - Why close: Gives any website an MCP endpoint, llms.txt, a capability manifest and an /ask endpoint, which is the same delivery surface as iMPACS.
  - Difference: Generic, no venue schema, no provenance or owner attestation, and no editorial or visit layer. Sources are vendor-only.
- **Voygr (YC W26)** (confirmed) https://www.ycombinator.com/companies/voygr
  - Why close: A place-data API for agents with an MCP server. It verifies place facts by phoning the businesses. This competes for the 'trusted venue facts for agents' slot.
  - Difference: It verifies by outbound AI calls, mostly US, at scale. iMPACS uses owner-signed, dated facts plus own visits. Voygr is a possible data source, a competitor or an acquirer-type threat, and its approach is the opposite of owner attestation.
- **Yelp Fusion AI MCP and Yelp assistant** (partly confirmed) https://glama.ai/mcp/servers/Yelp/yelp-mcp
  - Why close: The incumbent data layer that consumer agents already use for local businesses, with an official MCP server. It is also in ChatGPT.
  - Difference: Built on stars and reviews, with paid and ranking dynamics. It is not owner-signed, has no fact-level provenance and has weak London coverage for the agent use case. Reservations through its MCP are gated.
- **Yext (MCP server and Scout)** (confirmed) https://www.businesswire.com/news/home/20260518413611/en/Yext-Opens-Scout-Visibility-Intelligence-to-Partners-with-the-Launch-of-MCP-and-API
  - Why close: Owner-managed structured business data exposed to LLMs through MCP. This is the nearest incumbent to 'owner supplies facts, agents consume them'.
  - Difference: Aimed at multi-location brands (plausible, not stated in the results). It is basic listings data (name, address, hours), not 100-300 fact passports with provenance, and not focused on independents.
- **Pie** (unverified (single source, funding not cross-checked)) https://thenextweb.com/news/pie-19-5m-ai-search-main-street-businesses
  - Why close: A funded startup (reported $19.5M Series A) that combines AI search visibility, directory pushing and an AI receptionist for small local merchants, including restaurants.
  - Difference: US small business marketing platform. It is a tool for merchants to be found, not a neutral guide, and not an open fact standard for agents. This is the most visible venture-backed signal that the segment is investable.
- **findloc.ai and CafeRadar (Product Hunt)** (partly confirmed) https://www.producthunt.com/products/caferadar
  - Why close: Small Product Hunt launches in adjacent spots. CafeRadar is a coffee discovery app with dietary analysis. findloc.ai tracks which local businesses AI tools recommend (and was originally OpenStreetMap research).
  - Difference: Both are tiny, and neither is shown to have owner-signed passports or an agent endpoint. findloc.ai is a visibility monitor, not a mini-page as first summarised.

## Product Hunt findings

- **AgentReady**: Website MCP endpoint, llms.txt and capability manifest. Exists, but I could not confirm it as a Product Hunt launch; the URL is the product site, not a Product Hunt page. https://www.agentready.it.com/
- **Dedica**: Tests whether AI agents can use a website (125 checks, API and MCP server). Product Hunt listing seen in snippets; date not shown; a commenter said it missed an MCP server on a subdomain. Unverified. https://www.producthunt.com/products/dedica
- **findloc.ai**: Launched 2 June 2026, about 81 upvotes. Pivoted from OpenStreetMap business research to AI-recommendation tracking for local businesses. Partly confirmed. https://www.producthunt.com/products/findloc-ai-business-location-research/launches/findloc-ai
- **Found By AI**: Local business AI visibility score (0-100) and fix roadmap; launch date 1 Jan 2026 per a search summary only. Unverified. https://www.producthunt.com/products/found-by-ai?launch=found-by-ai
- **LocalAICheck**: Checks whether a business appears across ChatGPT, Perplexity, Google AI, Claude and others. Unverified. https://www.producthunt.com/posts/localaicheck
- **SurfaceLocal**: Helps local businesses see how they appear in AI search. No restaurant mention. Unverified. https://www.producthunt.com/posts/surfacelocal
- **Zesty by DoorDash**: AI social restaurant discovery app (Product Hunt listing dated March 2026, though press coverage is from Dec 2025). SF Bay Area and New York at first. Unverified. https://www.producthunt.com/products/zesty-local-food-discovery-2/launches/zesty-by-doordash
- **Wanderboat AI**: Mood-based AI local discovery map. Wanderboat 2.0 launched on Product Hunt 29 Aug 2025. The 2M+ users figure is a company claim. Confirmed to exist. https://www.producthunt.com/products/wanderboat-ai/launches
- **CafeRadar**: Coffee discovery with dietary analysis, loyalty and vibe voting; founder Joel Titus, Feb 2026. Confirmed. The closest coffee-specific consumer app seen. https://www.producthunt.com/products/caferadar
- **TravelMind**: City discovery app that learns from swipes; 9 Jun 2026, 130 upvotes, #11 of the day per a tracker summary (hunted.space, not Product Hunt itself). Unverified. https://hunted.space/product/travelmind-city-discovery-reimagined
- **LekkerAI**: Website AI front desk for small businesses in South Africa. About 0 upvotes (aggregator). Confirmed, negligible traction. https://www.producthunt.com/p/lekkerai/lekkerai
- **DeployInfra AI**: Branded AI agent for a business website, WhatsApp and voice. The URL is malformed but appeared exactly like this in results; a cleaner one is https://www.producthunt.com/products/deployinfra-ai/makers. About 0 upvotes. Confirmed, negligible traction. https://www.producthunt.com/p/undefined/deployinfra-ai
- **Speakar AI**: Restaurant phone agent, launched 18 Feb 2026 per a search summary. Unverified. https://www.producthunt.com/products/speakar-ai/launches
- **ReachifyAI (and Notiny, AI Bunny, Heep AI)**: Cluster of restaurant and SMB messaging and voice agents. AI Bunny from $199/mo. Unverified. https://www.producthunt.com/products/reachifyai
- **Estera**: AI receptionist for hotels and restaurants over WhatsApp and phone. Unverified. https://www.producthunt.com/posts/estera
- **NEWT Chat**: Hotel AI agent that learns the property from one URL. Unverified. https://www.producthunt.com/products/newt-chat/makers
- **bellboy**: Multilingual hospitality agents. Low confidence, snippet only. https://www.producthunt.com/products/bellboy
- **Rumizi**: Chat with restaurant menus (Vancouver). Unverified. https://www.producthunt.com/products/rumizi/launches
- **llms.txt Architect**: Free llms.txt generator. Unverified. https://www.producthunt.com/posts/1112640
- **The AI Agent Index**: Directory of agents with JSON-LD and a public JSON API. A similar machine-readable approach, but it lists agents rather than venues. Unverified. https://www.producthunt.com/p/the-ai-agent-index/the-ai-agent-index
- **Callbookit AI**: AI voice agent that calls and books businesses (claims 200M+). The match between the URL and the product is inferred, so low confidence. https://www.producthunt.com/posts/1105668
- **Travelandz**: WhatsApp agent for travel agencies. Roadmap item for Q1 2027, not shipped. Low confidence. https://www.producthunt.com/products/travelandz-planner?embed=true
- **TripPup, Wandr, Cura, Wayvio, Stardrift**: Consumer AI travel concierges. The URL given is TripPup's only. None mentions talking to venue agents. Unverified. https://www.producthunt.com/p/trippup/trippup
- **YC Requests for Startups (Spring 2026, Product Hunt post)**: Not a Product Hunt launch. YC's Summer 2026 RFS includes 'Software for Agents' (machine-readable interfaces, MCPs, discovery), per a mirror and secondary summaries. No RFS item about local venues was found. The ycombinator.com/rfs page itself was not read. https://ycombinator.com/rfs

## White space

- A venue-owned, dated, signed fact record at the level of detail consumers actually choose on (sockets, noise, seating, allergens, accessibility, laptop policy). Nobody found does this for cafes or independents. Current agent-readiness tooling stops at name, address, hours and generic schema.
- Provenance per fact (owner / our visit / external) exposed to agents. Voygr verifies by phone calls and platforms rely on stars or reviews. No found product shows who said what, and when, as a first-class field.
- Venue-side endpoint for independent cafes, not hotels or chains. Agentic Hospitality, Yext, Birdeye, Uberall and PinMeTo target hotels or multi-location brands. Pie targets US SMBs.
- London focus. Nothing London- or UK-specific was found for coffee shops. HotelWorld AI is London-based but sells to hotels. The Google UK booking launch and the Meta Muse UK backlash show the UK is a live battleground.
- A sanctioned, identified channel between consumer agents and venues, as an alternative to AI phone calls and bot bans. Evidence: Yelp's calling agent leaves the venue-has-its-own-agent case unaddressed, Resy bans rogue agent traffic, and Meta Muse reports describe UK owners returning to phone-only bookings. A venue that answers agents via a signed endpoint reduces that friction (anecdotal evidence, not counts).
- Neutral, no-paid-ranking position that agents can trust. Sweet As (Sydney) claims no paid ranking but is not shown to serve agents. The visibility vendors all sell to businesses.
- Real-time agent negotiation between a venue agent and a consumer agent is still only opinion and forecast (HospitalityNet 'Rise of A2A', a vendor blog predicting about 2027). Being the standard fact source before that arrives is open ground.

## Threats

- OpenAI Business Hub and Business Agents could expand from US ecommerce to local restaurants and cafes and become the default owner-claimed data source inside ChatGPT. No timeline was given, and the eligibility rules vary by source.
- Google (AI Mode UK booking since 10 Apr 2026, Ask Maps agentic features Aug 2026) and Yelp (official MCP, assistant, calling agent) own the local data and the consumer agent surface. Consumer agents may never need a separate passport.
- Reservation incumbents (OpenTable, SevenRooms, Resy) act as the venue-side gateway to consumer agents, with 20+ voice partners and integrations with ChatGPT, Google and Perplexity.
- NLWeb plus Cloudflare, AgentReady and similar tools make a generic venue endpoint cheap, so the endpoint itself is not a moat. The facts and the trust are the moat.
- Funded players moving into the same space: Pie ($19.5M reported), Yext Scout MCP, Voygr (YC W26), Kismet (says restaurants could follow hotels). Several vendors could add owner-attested fact fields.
- Cold-start and owner effort: a 100-300 fact signed passport is far more work than a Google Business Profile. Without owner uptake the data goes stale, and agents may prefer scraped or third-party data.
- Platform trust layers (Visa, Mastercard, Baselayer, Proof) could define how agents and businesses identify each other, and iMPACS would need to be compatible with them rather than invent its own.
- Market evidence is thin: most visibility figures (for example Local Falcon's 83% of restaurants invisible) are vendor marketing, so demand for venue-side agent endpoints is not yet proven.

## Positioning advice

Do not pitch it as 'an agent inside every venue'. The search found nothing that proves venues want or need their own negotiating agent, and the platforms (OpenAI, Google, OpenTable) are already moving to occupy that idea. Pitch iMPACS as the trusted fact source that any consumer agent can ask: a signed, dated, provenance-labelled venue record for independent London cafes, served over open surfaces (JSON-LD, llms.txt, JSON API, MCP). Keep it compatible with NLWeb's /ask and /mcp convention and Schema.org so you ride the standard rather than compete with it. Lead with what nobody found does: per-fact provenance (owner / our visit / external), dates, no stars and no paid ranking. For the hackathon, a working demo is stronger than a market claim: show a consumer agent answering 'quiet cafe with sockets, oat milk, step-free, open now in Shoreditch' from passports, with citations showing who attested each fact and when. Keep Zero Eight as the proof of independent London venue access and AI Connect Places as the visibility upsell, since the visibility and audit tools are the crowded part of the market. Treat Zest, Voyage Labs and Yelp's agent as target consumers of the data, not rivals. Avoid claiming 'first' or 'only' in public until the next-research items below are done.

## Next research

- Read ycombinator.com/rfs and the YC Summer and Fall 2026 company directory directly (or via a browser) for venue-, local- or agent-readable-web companies, since search snippets only covered a few. Same for Product Hunt: browse topics such as AI Agents, Restaurants, Travel and Developer Tools for Oct 2026 to Dec 2026, and the leaderboards the founder cited (huntmonitor, trendoday); no tracker page for the theme was found.
- Verify the unverified, highest-impact items from primary sources: Pie funding and product, Voygr PlaceCall and MCP tools, Kismet, Yext Scout, and OpenAI's own page on Business Agents and local eligibility.
- Check whether Google UCP actually covers food (the page title says Lodging and Food, but nothing on restaurants was seen) and whether ACP or A2A have any restaurant or place-fact schema.
- Read the Guardian report on Meta Muse and UK restaurants, and the HospitalityNet A2A opinion piece, for first-hand quotes on venue pain points that support the passport idea.
- Search specifically for UK and London startups: booteek AI (European AI-visibility for independent restaurants and bars, seen only as a Pitchwall snippet), Appetite, Gadder, plus London cafe and coffee directories adding llms.txt or MCP.
- Test the existing consumer agents with a real London cafe query (Google AI Mode, ChatGPT, Perplexity, Yelp) and record where each gets sockets, noise and allergen facts. This shows exactly what a passport adds.
- Check NLWeb's current status for A2A support (the claim 'planned' was not seen in verification) and whether Schema.org plus NLWeb can carry provenance fields.
- Interview 5 to 10 London independent cafe owners on whether they would sign a passport and who they want asking questions: agents, phone callers or neither.

## Caveats

- All evidence comes from web search snippets and trade-press summaries. Direct fetches of producthunt.com and ycombinator.com were blocked or not attempted, so Product Hunt dates, upvotes and YC details come from snippets and third-party trackers.
- About three quarters of the items are 'unverified', meaning only one search result or snippet supported them. Funding figures (Pie, Voyage Labs, Baselayer, Nekuda, Localbird, Visaible) and traction numbers are mostly self-reported or secondary and should not be cited as fact.
- The dropped items (Menu Visible, Reuben MCP, MenuNode MCP) could not be found and are excluded, including the earlier claim that a venue agent was in beta. 'Not found' is not proof they do not exist, since search coverage was limited.
- Several URLs are imperfect, exactly as returned: DeployInfra's /p/undefined/ link, a Yelp article under the Google UK booking item, the Rye article for Nekuda, the Modelence mirror for the YC RFS, and numeric Product Hunt post IDs for llms.txt Architect and Callbookit. Use the better_url values where given.
- Several sources are low quality, namely AI-assisted TrendHunter pieces, aggregator rewrites of the Guardian and a mirror of the YC RFS page, and some details conflict between sources (Wanderboat's founding year, Mindtrip's funding, the Zesty launch date).
- The absence findings (no per-venue agent talking to consumer agents, no passport-style product, no London cafe agent) mean 'not found in these searches', not 'does not exist'. Stealth startups and hackathon projects would not appear.
- Most of the platform evidence is US-centric. UK relevance is firm only for Google AI Mode UK booking, the Meta Muse UK launch, HotelWorld AI, BrightLocal and TheFork.
- Dates cluster in 2025 to 2026, and today is mid-December 2026, so anything announced in the last few weeks may be missing.

## All kept items

| name | segment | angle | overlap | verification | url |
|---|---|---|---|---|---|
| Agentic Hospitality (TravelOS MCP Server) | Hotels (venue-side MCP endpoint) | venue_side_agent | adjacent | confirmed | https://www.hospitalitynet.org/news/4131210 |
| OpenAI ChatGPT Business Agents (platform feature, not a startup) | Platform risk / local business agents | venue_side_agent | adjacent | partly_confirmed | https://openai.com/index/introducing-businesses-chatgpt/ |
| Yelp Fusion AI MCP Server | Consumer-side/aggregator exposing local data to ag | protocol_or_infrastructure | direct | partly_confirmed | https://glama.ai/mcp/servers/Yelp/yelp-mcp |
| Quilco Marketplace MCP | Local services marketplace for agents | protocol_or_infrastructure | adjacent | confirmed | https://mcp.so/servers/quilco-marketplacequilco-marketplace |
| POS.DO MCP server | Restaurant data/booking for agents | data_or_visibility_layer | adjacent | partly_confirmed | https://github.com/posdo-io/mcp-server |
| Clearpath OpenTable Booker / Resy Booker (Apify MCP) | Consumer-agent booking wrappers (unofficial) | booking_or_concierge | distant | unverified | https://apify.com/clearpath/opentable-booker |
| SevenRooms Voice AI (with ElevenLabs) | Restaurants/hospitality voice receptionist | venue_side_agent | adjacent | confirmed | https://sevenrooms.com/platform/voiceai/ |
| Slang AI (Slang Voice with Fishbowl) | Restaurants voice AI | venue_side_agent | adjacent | partly_confirmed | https://www.trendhunter.com/trends/slang-voice |
| Certus AI (YC S25) | Restaurants voice AI | venue_side_agent | adjacent | confirmed | https://ycombinator.com/companies/certus-ai |
| Elyra (YC, Spring 2026) | Restaurants reservation/voice/email agents | venue_side_agent | adjacent | confirmed | https://www.ycombinator.com/companies/elyra |
| Q Concierge | Hotels voice concierge | venue_side_agent | adjacent | confirmed | https://www.phocuswire.com/interviews/startups/startup-stage-q-concierge-positions-voice-ai-core-hotel-infrastructure |
| Maison (hotel virtual concierge) | Hotels AI concierge | venue_side_agent | adjacent | confirmed | https://phocuswire.com/startup-stage-maison |
| HotelWorld AI | Hotels multi-agent platform | venue_side_agent | adjacent | partly_confirmed | https://www.phocuswire.com/startup-stage-hotelworld-ai |
| LekkerAI (Product Hunt) | Local business website chat agent | venue_side_agent | adjacent | confirmed | https://www.producthunt.com/p/lekkerai/lekkerai |
| DeployInfra AI (Product Hunt) | SMB website/WhatsApp/voice agent | venue_side_agent | adjacent | confirmed | https://www.producthunt.com/products/deployinfra-ai/makers |
| Notiny, ReachifyAI, Speakar AI, AI Bunny, Heep AI (Product Hunt cluster) | Restaurants messaging/voice agents | venue_side_agent | distant | unverified | https://www.producthunt.com/products/reachifyai |
| Aiva (hotel AI agents) | Hotels back-office agents | venue_side_agent | distant | unverified | https://www.phocuswire.com/interviews/startups/startup-stage-aiva-wants-to-help-hotels-turn-guest-insights-into-revenue |
| NLWeb (Microsoft) | Agent-readable web / protocol | protocol_or_infrastructure | direct | confirmed | https://news.microsoft.com/source/features/company-news/introducing-nlweb-bringing-conversational-interfaces-directly-to-the-web/ |
| Cloudflare AI Search NLWeb deployment | Infrastructure for agent-readable websites | protocol_or_infrastructure | adjacent | confirmed | https://developers.cloudflare.com/ai-search/how-to/nlweb |
| Google AI Mode agentic restaurant booking | Big-platform consumer agent for dining | consumer_side_agent | direct | confirmed | https://blog.google/company-news/inside-google/around-the-globe/google-europe/united-kingdom/ai-mode-restaurants-uk/ |
| Perplexity x OpenTable | Big-platform consumer agent for dining | consumer_side_agent | adjacent | unverified | https://hub-prod.perplexity.ai/hub/blog/book-a-table-with-perplexity-and-opentable |
| OpenTable AI Concierge | Incumbent booking platform | venue_side_agent | adjacent | confirmed | https://www.opentable.com/restaurant-solutions/resources/?p=15822 |
| Zest (AI restaurant concierge over text) | Consumer restaurant concierge | booking_or_concierge | direct | confirmed | https://techcrunch.com/2026/10/30/zests-new-ai-agent-finds-restaurants-and-books-reservations-over-text/ |
| OpenAI + Stripe Agentic Commerce Protocol (ACP) / Instant Checkout | Agentic commerce protocol (retail) | protocol_or_infrastructure | adjacent | unverified | https://stripe.com/newsroom/news/stripe-openai-instant-checkout |
| Google Universal Commerce Protocol (UCP) | Agentic commerce protocol, expanding to lodging an | protocol_or_infrastructure | direct | partly_confirmed | https://developers.google.com/hotels/ucp |
| Google Agent Payments Protocol (AP2) and A2A | Agent payments protocol | protocol_or_infrastructure | adjacent | unverified | https://cloud.google.com/blog/products/ai-machine-learning/announcing-agents-to-payments-ap2-protocol/?hl=en |
| Visa Trusted Agent Protocol / Mastercard Agent Pay | Agent identity and trust | protocol_or_infrastructure | adjacent | unverified | https://developer.visa.com/capabilities/trusted-agent-protocol/overview |
| Nekuda (KYAPay) | Agent identity startup | protocol_or_infrastructure | distant | unverified | https://rye.com/blog/agentic-commerce-startups |
| fonio.ai | Venue-side voice agent for SMBs | venue_side_agent | adjacent | unverified |  |
| Elyra (YC, restaurant AI systems) | Venue-side AI for restaurants | venue_side_agent | adjacent | unverified | https://www.ycombinator.com/companies/elyra |
| AI Search Kit (MCP server) | llms.txt / AI-visibility tooling for local busines | data_or_visibility_layer | direct | confirmed | https://mcpservers.org/servers/mcp-modernmustardseed-com-docs-ai-search-kit |
| llms.txt Architect (Product Hunt listing) | llms.txt tooling | data_or_visibility_layer | distant | unverified | https://www.producthunt.com/posts/1112640 |
| Pie | Local small businesses incl. restaurants (US) | venue_side_agent | adjacent | unverified | https://thenextweb.com/news/pie-19-5m-ai-search-main-street-businesses |
| OpenAI Businesses in ChatGPT (Business Hub) | Platform / businesses, US-first | venue_side_agent | direct | confirmed | https://openai.com/index/introducing-businesses-chatgpt/ |
| Yext (MCP server, Scout) | Multi-location brands / listings management | protocol_or_infrastructure | direct | confirmed | https://www.businesswire.com/news/home/20260518413611/en/Yext-Opens-Scout-Visibility-Intelligence-to-Partners-with-the-Launch-of-MCP-and-API |
| PinMeTo | Multi-location brands | protocol_or_infrastructure | adjacent | unverified | https://www.pinmeto.com/blog/agent-ready-website-multi-location-brands-guide/ |
| Birdeye Search AI | Multi-location brands | data_or_visibility_layer | adjacent | unverified | https://birdeye.com/uk/search-ai/ |
| BrightLocal Local AI Visibility | Local SEO / SMB and agencies | data_or_visibility_layer | adjacent | unverified | https://www.brightlocal.com/local-ai-tools/local-ai-visibility/ |
| Local Falcon | Local SEO tracking | data_or_visibility_layer | adjacent | unverified | https://www.localfalcon.com/blog/the-ai-visibility-crisis-why-83-percent-of-restaurants-dont-exist-in-chatgpt |
| Uberall GEO Studio (powered by AthenaHQ) | Multi-location restaurant chains | data_or_visibility_layer | adjacent | unverified | https://uberall.com/en-us/qsr-geo-playbook-2026 |
| Geostar | General GEO, not venue-specific | data_or_visibility_layer | distant | unverified | https://venturebeat.com/ai/geostar-pioneers-geo-as-traditional-seo-faces-25-decline-from-ai-chatbots |
| Visaible.ai | Hotels (Sydney) | venue_side_agent | adjacent | unverified | https://dealroom.co/news/144964-australia-s-visaible-raises-1m-to-help-hotels-win-ai-bookings/ |
| HotelWorld AI (Leo agent) | Hotels (London) | venue_side_agent | adjacent | unverified | https://www.phocuswire.com/startup-stage-hotelworld-ai |
| SurfaceLocal (Product Hunt) | Local businesses | data_or_visibility_layer | distant | unverified | https://www.producthunt.com/posts/surfacelocal |
| LocalAICheck (Product Hunt) | Local businesses | data_or_visibility_layer | distant | unverified | https://www.producthunt.com/posts/localaicheck |
| discava (MCP business directory for AI) | Business directory / MCP infrastructure | protocol_or_infrastructure | adjacent | unverified | https://smithery.ai/server/discava/mcp-server |
| Google Maps Ask Maps (Gemini) / AI Mode local agentic features | Big-platform consumer maps/search agent | consumer_side_agent | direct | partly_confirmed | https://blog.google/products-and-platforms/products/maps/order-food-in-ask-maps/ |
| Zest (restaurant concierge agent over text) | Consumer AI restaurant concierge | consumer_side_agent | adjacent | unverified | https://techcrunch.com/2026/10/30/zests-new-ai-agent-finds-restaurants-and-books-reservations-over-text/ |
| Zesty by DoorDash | AI social restaurant discovery (big-platform) | discovery_app | adjacent | unverified | https://www.producthunt.com/products/zesty-local-food-discovery-2/launches/zesty-by-doordash |
| Wanderboat AI | AI local discovery map | discovery_app | direct | confirmed | https://www.producthunt.com/products/wanderboat-ai/launches |
| Mindtrip | AI trip planner / travel agent | consumer_side_agent | adjacent | unverified | https://www.phocuswire.com/Hot-25-Startups-2025/hot-25-startups-2025/58652 |
| Layla | AI trip planner | consumer_side_agent | distant | unverified | https://www.onenewspage.com/n/Press+Releases/1ztelp4pfu/Layla-Surpasses-Billion-in-Trips-Planned-as.htm |
| Voyage Labs | AI travel assistant | consumer_side_agent | distant | unverified | https://techcrunch.com/2026/11/17/voyage-labs-raises-12-million-for-a-specialized-ai-travel-assistant/ |
| ChatGPT travel apps (Booking.com, Expedia, Tripadvisor) | Platform-side apps inside consumer agents | protocol_or_infrastructure | adjacent | unverified | https://www.phocuswire.com/openai-chatgpt-apps-expedia-booking-tripadvisor |
| Sweet As (Australia) | Hospitality discovery platform (no paid ranking) | discovery_app | adjacent | unverified | https://itbrief.com.au/story/sweet-as-launches-ai-hospitality-discovery-platform |
| TheFork AI-powered search | Restaurant booking marketplace with AI search | discovery_app | adjacent | unverified | https://retailtimes.co.uk/thefork-launches-ai-powered-search-at-full-scale/ |
| Product Hunt small AI local-guide apps (Local Buddy, Placevu, CafeRadar, Local Friend, Localist) | Long-tail AI local discovery apps | discovery_app | direct | partly_confirmed | https://www.producthunt.com/products/caferadar |
| Apple Maps (iOS 26.5 / iOS 27) | Big-platform maps | consumer_side_agent | adjacent | unverified | https://www.macrumors.com/2026/06/11/apple-maps-to-get-these-10-new-features-in-ios-27/ |
| ChatGPT restaurant reservations (OpenTable, Resy, Yelp) | Platform-level consumer agent + reservation networ | protocol_or_infrastructure | adjacent | unverified | https://blog.resy.com/newsroom/resy-launches-reservations-in-chatgpt/ |
| OpenTable AI Concierge / Sadie / Operator partnership | Incumbent reservation network | venue_side_agent | adjacent | unverified | https://www.opentable.com/restaurant-solutions/resources/openai |
| Meta Muse (UK launch) and restaurant backlash | Consumer agent vs venue pushback (London/UK) | consumer_side_agent | direct | partly_confirmed | https://aiweekly.co/alerts/meta-muse-bots-push-uk-restaurants-back-to-phone-bookings |
| Yelp AI assistant and Yelp calling restaurants on your behalf | Listings incumbent adding consumer agents | consumer_side_agent | direct | confirmed | https://techcrunch.com/2026/10/20/yelp-can-now-call-on-your-behalf-to-check-wait-times-at-a-restaurant/ |
| Google agentic restaurant booking (AI Mode, UK, April 2026) | Search giant agentic booking in UK | consumer_side_agent | direct | confirmed | https://blog.google/company-news/inside-google/around-the-globe/google-europe/united-kingdom/ai-mode-restaurants-uk/ |
| Voygr (YC W26) - PlaceCall and place API with MCP server | Data/verification layer for places via agent phone | data_or_visibility_layer | direct | confirmed | https://www.ycombinator.com/companies/voygr |
| GenTeam (phone-calling restaurant booking) | Consumer agent that phones venues | consumer_side_agent | adjacent | unverified | https://www.genspark.ai/tools/ai-restaurant-reservation |
| SevenRooms Voice AI (built on ElevenLabs) | Venue-side AI receptionist from reservation platfo | venue_side_agent | adjacent | unverified | https://elevenlabs.io/blog/sevenrooms |
| Elyra (YC) - AI systems for restaurants | Venue-side AI for restaurants | venue_side_agent | distant | unverified | https://www.ycombinator.com/companies/elyra |
| Revmo | Venue-side AI phone/reservations | venue_side_agent | distant | unverified | https://www.trendhunter.com/trends/revmo |
| Callbookit AI | Consumer-side calling agent | consumer_side_agent | adjacent | unverified | https://www.producthunt.com/posts/1105668 |
| TripPup, Wandr, Cura, Wayvio, Stardrift (Product Hunt AI travel concierges) | Consumer AI trip planners/concierges | discovery_app | adjacent | unverified | https://www.producthunt.com/p/trippup/trippup |
| Resy / reservation-platform bot bans | Venue/platform blocking of agents | protocol_or_infrastructure | adjacent | unverified | https://www.restaurantbusinessonline.com/technology/ai-agents-can-help-diners-book-table-it-can-also-get-them-banned |
| AgentReady | Website-side agent endpoint (generic, not venue-sp | venue_side_agent | direct | confirmed | https://www.agentready.it.com/product |
| Dedica | Agent-readiness auditing | data_or_visibility_layer | adjacent | unverified | https://www.producthunt.com/products/dedica |
| findloc.ai | Local business AI visibility | data_or_visibility_layer | direct | partly_confirmed | https://www.producthunt.com/products/findloc-ai-business-location-research/launches/findloc-ai |
| Found By AI | Local business AI visibility | data_or_visibility_layer | adjacent | unverified | https://www.producthunt.com/products/found-by-ai?launch=found-by-ai |
| LocalAICheck | Local business AI visibility monitoring | data_or_visibility_layer | adjacent | unverified | https://www.producthunt.com/posts/localaicheck |
| Zest | Consumer restaurant discovery agent | consumer_side_agent | adjacent | unverified | https://techcrunch.com/2026/10/30/zests-new-ai-agent-finds-restaurants-and-books-reservations-over-text/ |
| NEWT Chat | Hospitality venue-side guest agent | venue_side_agent | adjacent | unverified | https://www.producthunt.com/products/newt-chat/makers |
| bellboy | Hospitality venue-side agent | venue_side_agent | adjacent | unverified | https://www.producthunt.com/products/bellboy |
| Estera | Venue-side AI receptionist | venue_side_agent | adjacent | unverified | https://www.producthunt.com/posts/estera |
| Speakar AI | Restaurant voice agent | venue_side_agent | distant | unverified | https://www.producthunt.com/products/speakar-ai/launches |
| Rumizi | Menu Q&A | discovery_app | adjacent | unverified | https://www.producthunt.com/products/rumizi/launches |
| TravelMind | Consumer places discovery | discovery_app | adjacent | unverified | https://hunted.space/product/travelmind-city-discovery-reimagined |
| The AI Agent Index | Agent directory | protocol_or_infrastructure | distant | unverified | https://www.producthunt.com/p/the-ai-agent-index/the-ai-agent-index |
| Travelandz (WhatsApp AI agent) | Travel agency agent | venue_side_agent | distant | unverified | https://www.producthunt.com/products/travelandz-planner?embed=true |
| YC Summer 2026 RFS: Software for Agents (category 1.3) | YC RFS / agent infrastructure | protocol_or_infrastructure | adjacent | unverified | https://modelence.com/yc-rfs-summer-2026/software-for-agents |
| YC Requests for Startups (official page, Spring/Summer/Fall 2026 editions) | YC RFS | other | adjacent | unverified | https://ycombinator.com/rfs |
| Elyra (YC P26) | Restaurant-side AI agent (venue answers customers) | venue_side_agent | adjacent | unverified | https://www.ycombinator.com/companies/elyra |
| Zest (AI restaurant concierge by text) | Consumer-side restaurant discovery and booking age | consumer_side_agent | adjacent | unverified | https://techcrunch.com/2026/10/30/zests-new-ai-agent-finds-restaurants-and-books-reservations-over-text/ |
| Voyage Labs (Atlas) | Consumer travel/local agent | consumer_side_agent | adjacent | unverified | https://techcrunch.com/2026/11/17/voyage-labs-raises-12-million-for-a-specialized-ai-travel-assistant/ |
| Localbird | Venue/host-side concierge with vetted local recomm | venue_side_agent | adjacent | unverified | https://www.ynetnews.com/business/article/hjnlttkl11e |
| OpenAI Business Agent / Business Hub in ChatGPT | Platform-owned business-side agent | venue_side_agent | direct | partly_confirmed | https://openai.com/index/introducing-businesses-chatgpt/ |
| Kismet (hotel data to AI-ready layer) | Hospitality data/MCP infrastructure | protocol_or_infrastructure | adjacent | unverified | https://phocuswire.com/startup-stage-kismet |
| StartupHub Agent Readiness Index | Agent-readiness benchmark for hospitality/restaura | data_or_visibility_layer | adjacent | unverified | https://www.startuphub.ai/agent-ready-index/tablz |
| Baselayer | Verified business data / agent identity | protocol_or_infrastructure | adjacent | unverified | https://siliconangle.com/2026/09/22/with-35m-in-series-a-funding-baselayer-is-building-the-trust-layer-for-the-agentic-economy/ |
| Proof (Notarize) Business Certificates | Business attestation/credentials | protocol_or_infrastructure | adjacent | unverified | https://www.digitaltransactions.net/proof-and-enigma-take-on-agentic-trust-with-a-certificate-program/ |
