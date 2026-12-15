# iMPACS Hackathon: how people will find places (2027–2035)

_7 teams → 59 ideas → 35 concepts → 3 judges + red team → top 8. Content is English (agent output); Russian summary is in chat._

## Headline

The future of finding a place is not a better map. It is asking the city a question and getting an answer that is signed, dated and honest about what it does not know.

## Manifesto

By 2032 nobody will "search" for a coffee shop. They will state a situation (rain, a pram, a dog, a 9:15 call, six hours before a flight, a bad week) to an assistant in their ear, on their lock screen or in a friend's sealed link, and the city will answer. Every assistant will be fluent. That is not the scarce thing. The scarce thing is a source that can say how it knows. Google's Ask Maps (announced March 2026, per search snippets only) already answers open questions, but on reviews and photos. Agents are becoming the first reader of venue data, and venues are already banning unapproved bots (the Resy story, per a CNN snippet we could not open). The winner is the place that offers a sanctioned, citable door. A passport gives each fact an owner, a date and an expiry, so an agent can say "owner confirmed Tuesday" or "I don't know, that's 14 months old", and so can a human glancing at a lock screen. The most futuristic move is not more sensors, glasses or biometrics. It is restraint: pull not push, no profile built on you, no paid rank, and "unknown" as a respectable answer. Delight comes from relief (the plan B was already there, the allergy conversation took ten seconds, a friend's note got you a free biscuit), not from novelty. That is the product: the city that tells you the truth, kindly.

## Top concepts

### 1. Plan B Forks: the city as a live schedule (C25)

Tomorrow's plan arrives with its fallback already built. Rain, a match, a tube strike, a pram or a spaniel re-sorts the city using what owners said they do on such days: private hire from 11, laptops banned on match days, back room stays quiet. It tops the ranking and the delight judge gave it a 9 because it saves a bad day and fits in one sentence. Following the red team, it is request-driven first (you ask, we never push), shows three equal-fit options in rotation so one cafe is not flooded, and shows the age and source of any external feed.

**Tourist story.** Hana and her two kids have one rainy Saturday in London and a Citymapper full of closed plans. At breakfast she taps 'rainy Saturday, buggy, one under 3'. Three places near Waterloo come back, each with buggy parking and a changing table dated and signed by the owner. One is greyed: 'private hire from 11, owner-declared'. She skips it and never learns what a wasted forty-minute trek would have felt like. The suggestion is not magic. It simply knows which Saturday it is.

**Local story.** Tom lives in Walthamstow with a toddler and a spaniel. Thursday evening his phone offers a rain plan for tomorrow: three dog-friendly, step-free places within fifteen minutes that are quiet before noon. On marathon day the plan says the high street will be packed from 1:30 and offers two back-room cafes on side streets that the owners say stay calm. Because the three rotate among equal fits, his usual place doesn't get swamped when everyone's phone says rain. He tells other parents because it worked, not because it was clever.

**Why the passport wins.** The decisive facts (dog policy, door width, changing table, buggy parking, event-day closures and private-hire blocks) are only known to owners and nobody scrapes them. Weather and event feeds are public, so the passport is the only part a competitor cannot copy. Layers let the UI show owner-declared policy and external feeds separately, so a wrong strike feed is visibly not our claim.

**Build now.** On the existing HTML prototype: a scenario switcher (rainy Saturday, marathon day, tube strike, heatwave) plus five household checkboxes (dog, pram, wheelchair, allergy, toddler) that re-sorts the 15 mock places. Each change gets a plain-English note citing the triggering passport field ('private hire 11:00-14:00, owner-signed 3 Dec'). Add a greyed-out state for blocked places and a rotation among equal fits. Household profile saved in localStorage only. Add fields: dog_policy, buggy_parking, changing_table, private_hire_blocks, event_day_policy.

**Build next.** Pull in real weather and TfL disruption feeds tagged layer=external. Let owners declare event-day policies in a 20-second template ('Marathon: open normally / closes at 1 / pre-book'). Offer an opt-in Thursday-evening 'plan for tomorrow' digest rather than live push. Later, expose it to agents as an MCP tool plan_for(conditions, household).

**Biggest risk and answer.** Red team: rerouting funnels a whole group of affected people to the same alternatives, and wrong event feeds destroy trust. Answer: show three alternatives with randomised rotation inside equal-fit sets, show feed source and age on every claim, never push without being asked, and fall back to 'I don't know today's event status' instead of guessing.

**Success signal.** In a test with 20 London parents, dog owners and wheelchair users on a mock rainy day, at least 15 pick a place from the plan B list without opening a second app, and the share of places greyed out correctly (matching the actual declared private hire) is 100 percent.

### 2. Ten-Minute Local: the arrival card of unwritten codes (C28)

A thumb-quiz in ten seconds (how tired, what you cannot eat, how far you'll walk, talk or hide) returns three places and a card for each in your language: 'Order at the counter, no table service, nobody tips here, laptops fine until 11.' Following the red team, the etiquette card becomes a default section of every place page, and the quiz is optional. It merges naturally with C27: the same card feeds a layover slice later.

**Tourist story.** Mei lands at 6am after a long flight, jet-lagged and nervous about doing London coffee wrong. A QR on a Tube poster gives her a four-tap quiz she answers one-handed. The result: three places, each with a card saying 'queue at the counter, say your name, pay first, tipping not expected, oat milk free, laptops fine until 11'. Her first order goes smoothly, with no awkward half-conversation at the till. She later sends the card to her sister who is flying in next week.

**Local story.** Dev's cousin from Manchester is visiting for the first time and asks him how things work in his favourite Peckham place. Dev hasn't thought about it in years: you order at the till, you pay first, it's cash-averse, there's a 2-hour laptop limit on weekends. He opens the passport and shows the cousin the 'house codes' card he never had to write down. He also notices it says 'no laptops after 9am on Saturdays', which he'd never known and which saves him an awkward moment.

**Why the passport wins.** Etiquette and allergen handling are not on any scraped listing: 'laptops fine' versus 'banned after 9am' is a fact only the owner has, and a nut-allergic traveller needs it dated and signed. Owner-signed, dated etiquette fields mean the card never lies about the place, and our visit layer can contradict an owner who over-claims.

**Build now.** Add an etiquette block to every mock passport (service_style, tipping_norm, queue_style, laptop_policy_by_hour, english_menu_clarity, allergen_handling). Render a house-codes card from those fields, shown by default on every place page. Add the optional four-question quiz (tiredness slider, allergen chips, walking radius, social mood) filtering to three results, plus a toggle for three hard-coded languages. Cache the JSON so it works offline.

**Build next.** Real translations that preserve the signed source across languages, icon-based cards that work for non-English speakers and screen readers, a printable QR poster for airports and hotels, and a no-smartphone path (printed street card, hotel kiosk). Later feed the same card into layover-slice planning (C27).

**Biggest risk and answer.** Red team: etiquette cards can stereotype or go stale, and an intake step adds friction tourists skip. Answer: make the card a default section with no intake, keep the quiz to three optional taps, describe observable practices not nationalities, and date every line so a stale norm visibly ages.

**Success signal.** In a hallway test with 10 people who have not lived in London, at least 8 can correctly order and pay at the first of three recommended places without asking staff for help, and median time from quiz to result is under 20 seconds.

### 3. The Needs Card: private, signed, and never says 'safe' (C05)

You carry a private needs profile (allergies, mobility, sensory, assistance dog, language). The phone checks it against a place's passport and shows pass, partial or unknown per need, with who said it and when. The red team's hardest correction is built in: never output 'safe', only 'owner states X on date, ask staff', short expiry on allergen facts, and a plain profile in browser storage so nobody needs a wallet. It is serious-risk but the deepest relief on the board.

**Tourist story.** Kenji is coeliac with a sesame allergy and has twelve hours before a connecting train. He opens a card he built once at home: no gluten, no sesame, step-free for his mother. The phone shows six bakeries as tidy grey cards and one amber 'owner states separate fryer, signed 11 days ago, ask staff to confirm'. It doesn't say safe. It says exactly what was said and by whom. He walks past the prettier ones, asks one question at the counter, and the barista already had the card ready.

**Local story.** Lena has a guide dog and lives in Brixton. She used to phone five cafes before meeting a friend. Now her phone matches the dog policy, step-free entry and a quiet table, and shows which facts are owner-signed and which are our visit. A fact that's four months old drops to amber 'ask first'. At the door the barista already knows to put the bowl out, and her name was never stored. The share expired when she left.

**Why the passport wins.** Allergen and access data is where scraped listings hurt people. Only the owner knows cross-contact protocols; only a dated signature tells you how fresh it is; only layers tell you whether our visit agrees. The conservative 'ask first' degradation is possible only because every fact carries an expiry.

**Build now.** A 'my needs' form saved only in localStorage. Each of the 15 mock places gets a per-need pass / partial / unknown badge with the signer and date. Stale facts turn amber and read 'ask staff', never green. A 'what staff would see' preview shows the minimal note a venue would receive. Add passport fields: allergen_matrix, cross_contact_protocol, step_free, assistance_animal_policy, staff_training_date, and per-field TTL (allergens shortest).

**Build next.** Legal review and an owner-facing 'what you are signing' explainer. A one-visit expiring token that lets a venue pre-warn staff (opt-in, never required). Optional verifiable credential wallet for those who want it. Co-design sessions with coeliac, wheelchair and neurodivergent users before any public launch.

**Biggest risk and answer.** Red team: a wrong or stale green tick on an allergen hurts someone and iMPACS carries blame; special-category data under UK GDPR. Answer: the product never says 'safe'; it states 'owner states X on date', forces ask-staff by default on stale or owner-only facts, requires the cross-contact protocol field, keeps the needs profile on-device, and goes through legal sign-off before any real allergen data is shown.

**Success signal.** With 12 testers who have a real dietary or access need, at least 10 say the amber 'ask staff' wording is clearer than a green tick, and zero of them misread an unsigned or stale fact as confirmed.

### 4. Third Place Ledger: company without conversation (C33)

Ask for 'a place where I can be around people without having to talk' and the passport answers with observable social texture: a long shared table, a regular Tuesday knitting hour, a no-laptop corner, staff who learn regulars' names. The app never says the word loneliness and never says a place is 'for' a type of person. Axios (5 July 2026) framed third places as social infrastructure (headline and snippet only, not opened), and Outr (April 2026) shows a market forming; our edge is verified facts instead of vibes.

**Tourist story.** Jonas is a freelancer working remotely from London for three weeks and knows nobody. He doesn't want a meetup; he wants company without pressure. The dial, set to 'alone together', returns a cafe with a shared table, a standing Wednesday board-game hour and a quiet no-laptop corner. He goes three times. On the third visit someone nods and a barista asks if he wants 'the usual'. Nothing was staged, and no app said he was lonely.

**Local story.** Marta has worked from her Hackney flat since Tuesday and hasn't spoken to anyone. She slides the dial one notch toward 'meet someone' and sees a place with a Thursday knitting hour, an owner note ('we learn regulars' names') and a mid-afternoon hush. A gentle option, 'make it a ritual', saves 'same place, same hour' weekly. Three weeks later the barista says 'the usual?'. The product only ever lists facts: shared tables, event days, solo seating.

**Why the passport wins.** Star ratings flatten social texture; scrapers cannot know 'staff learn names' or that knitting happens on Tuesdays. These are owner-only, recurring, dateable facts, and the signature is a commitment. Our visit layer can check them and the freshness clock removes events that quietly stopped.

**Build now.** Add a social_texture group to the mock passports: communal_tables, solo_friendly, laptop_zones, recurring_events (weekday, time), staff_greeting_policy, noise_by_hour. A slider from 'alone together' to 'meet someone' re-sorts the 15 places by those fields. Add a one-line 'what 3pm Tuesday looks like' card and an opt-in 'make it a ritual' recurring reminder.

**Build next.** Owner one-tap confirmation that the recurring events actually ran last week (feeds the freshness clock). A verified-visits layer for 'regulars share'. Partnership with local community groups for event data. Never any 'lonely' language and no matching of people to each other.

**Biggest risk and answer.** Red team: nudging lonely people feels patronising and owners over-claim friendliness. Answer: describe only observable facts, avoid any language about the person, keep rhythm suggestions opt-in, and use our visit layer to contradict over-claims (a 'communal table' we found removed shows as disputed).

**Success signal.** Among 15 testers who work from home, at least half return to the same place within three weeks via the ritual feature, and none describe the app's wording as patronising in a feedback tap.

### 5. Ask Reality, with facts that expire out loud (merge of C17 and C09) (C17)

Ask the room about this exact minute ('free socket, no grinder noise, within ten minutes') and see every answer with its age. I merged this with C09 because the freshness candle is what makes the now-query honest: the passport holds the static skeleton (where the sockets and grinder are), a thin live layer adds one or two cheap signals, and everything fades visibly when nobody re-signs. I promoted C17 over the ranking because the delight judge gave it the board's only 9 and the red team's fix (limit live data to one or two signals with a short TTL) keeps it feasible.

**Tourist story.** Amara has a 9:15 video call in a drizzly city she doesn't know. At 8:40 she says 'somewhere within ten minutes with a free socket and no grinder noise right now'. Three cafes answer, each with a candle: 'socket free as of 4 min ago', 'quiet baseline confirmed by owner 6 days ago', and one dim candle where the owner hasn't confirmed anything since July. She picks the bright one, gets her seat, and never discovers the dim one would have failed her.

**Local story.** Noor works from home in Walthamstow and sets 'tell me when the corner table is free and the room is under about 60 dB'. Forty minutes later a nudge arrives, matched on-device so nobody learned her habits. The owner of her favourite place got a gentle prompt: 'Three facts are fading, tap to keep them alive', and signed with a thumb. If he hadn't, the opening hours would have faded to 'unknown' instead of lying politely.

**Why the passport wins.** Static data (socket zones, noise baseline, machine locations, seat types) is something only the venue and our visits know; live signals borrow that trust. Per-fact dates and TTL make 'confirmed 4 minutes ago' and 'owner last confirmed 14 months ago' possible. Scraped data cannot say 'unknown' or age itself.

**Build now.** A 'now' slider and mock clock over the 15 places, chips for 'socket free' and 'quiet now', values greying after 15 minutes. Candle UI per fact using CSS variables from last-confirmed age and per-field TTL, with a time-travel slider and a canvas thumb-signature 'Re-sign' button. A barista-panel tab with two big toggles (socket free, queue short) that updates the guest view through localStorage. Add fields: socket_zones, noise_baseline_by_band, ttl_by_field, last_confirmed.

**Build next.** Tie nudges to events (holiday, menu change) instead of timers, auto-extend structural facts, ask for confirmation on only a few high-value fields. Pull one POS-derived live signal (queue band). Private on-device subscriptions. Later, calibrated Matter occupancy and air-quality sensors publishing only bands, never audio or cameras.

**Biggest risk and answer.** Red team: staff will not tap toggles in a rush so live values go stale or are faked, and if most owners never re-sign, most passports turn grey and the product looks empty. Answer: only one or two live signals, short TTL, always show age and fall back to the baseline; differentiate by volatility so structural facts last years and only hours and menus nag; and tie nudges to events so owners are not rubber-stamping.

**Success signal.** Across 5 pilot cafes, at least 4 owners confirm at least one live toggle on 3 or more days in a week, and fewer than 10 percent of the live values shown to testers are older than their TTL.

### 6. Chosen Trust: the sealed friend note and first-party lenses (C12)

Discovery by people you chose, not by a profile built on you. A friend sends a sealed link ('Go at 8am, sit by the window, tell Dee I sent you'), pinned to the passport version, so you see whether the facts they relied on are still true. Next to it, a handful of curated lenses (Step-Free London, Quiet Work) re-sort the city by a community's measurements, labelled as a separate layer beside the owner's. The red team's fix: start with plain shareable links and a few first-party lenses, add signing later.

**Tourist story.** Ana is in London for a week. Her old flatmate Joe sends a link: 'Go at 8am, sit by the window, tell Dee I sent you', expiring Sunday. Dee gets a tap prompt saying 'Joe says hi' and gives her a free biscuit. Ana sees a small banner: 'Opening hours changed since Joe visited'. She turns up at the right time. It feels like arriving as a guest, not a customer.

**Local story.** Kofi uses a wheelchair and subscribes to the Step-Free London lens. The map for a part of town he rarely visits fills with measured door widths and ramp gradients, each marked 'checked by Step-Free London, 2 months ago', next to the owner's own claim. When they disagree he sees both side by side. The lens never learns who he is. He passes the link on to two friends, and one adds a note for the cafe's baker.

**Why the passport wins.** A vouch pinned to a passport version cannot exist on a scraped listing, because nothing has versions. Layers make community measurements a first-class fact next to the owner's, so disagreement is shown, not hidden. Lenses are only a filter over structured fields, so they are honest and inspectable.

**Build now.** A share page that creates a vouch URL with the note in the hash, and a diff banner if the mock passport changed since the vouch date. A lens dropdown (Step-Free, Quiet Work, Dog-Friendly) that re-sorts the 15 places client-side, with an 'owner vs community' disagreement chip. No accounts, no graph. Add a passport_version field and a community layer type.

**Build next.** Signed vouches with expiry, a first-party 'verified by a named community' layer with an issuer identity, a lens spec others can publish, and printable vouch cards for people who do not use apps. Venue-side 'Joe says hi' moment as an owner opt-in.

**Biggest risk and answer.** Red team: decentralised vouches need critical mass, lenses can be captured by agenda groups and cause echo chambers. Answer: do not build a graph. Start with plain links and curated first-party lenses with named issuers, show disagreements side by side, and add signing only if sharing proves popular.

**Success signal.** At least 30 percent of beta users who receive a vouch link open it and visit the place within a week, and at least 3 independent community groups ask to publish a lens.

### 7. Serendipity Dice with a Conscience (with the weekly street almanac) (C34)

A private, on-device 'surprise me' that knows where you have been and picks something new, recently changed and independent, and explains itself in a single sentence. I merged the lighter half of C26: a weekly neighbourhood digest of what changed (a courtyard reopening, a seasonal menu) instead of a lock-screen card, as the red team advised, so the same feed powers both. Delight judges gave it a 7 and feasibility an 8, because it needs only a last_changed field.

**Tourist story.** Joao has been in London four days and has visited the three places on every list. He shakes his phone and the dice land two streets away on a ten-seat independent that opened a back room last month: 'chosen because it's new to you, changed recently, quiet right now'. It isn't on any top-ten list. He says 'too far' and it re-rolls. He gets a place with six sockets and a baker who is surprised anyone found her.

**Local story.** Priya has lived in Walthamstow for ten years and thinks she knows every place. Her phone says: 'You've never been inside the place on the corner you walk past every day. It opened a back room last month and has six sockets.' On the first warm Friday in April her weekly almanac says the Lark Road bakery opens its courtyard today. Nothing went through a server; the phone only asked for 'places within 800 metres changed in 90 days'.

**Why the passport wins.** Scrapers cannot say what changed or when; a per-fact-group last_changed date is the product. A clean no-paid-placement pool and hard filters (step-free, allergy, open now) stop wasted trips. The one-sentence reason makes the pick inspectable.

**Build now.** The 15 mock places with a localStorage 'visited' toggle and a 'Surprise me' button weighting unvisited, recently changed, independent places, printing a reason line. Sliders for 'how far from my usual' and 'quiet only', a 'show me the usual' button, and optional shake via DeviceMotion. Add last_changed per fact group and an independence flag. Add a static 'this week on your street' strip showing what changed.

**Build next.** A change feed API (places changed within radius and days). Per-venue daily caps and a published formula so the dice cannot become a hidden ranking. A weekly neighbourhood digest by email or lock-screen widget with rotation among equal matches and per-venue weekly caps. Seasonal and one-off owner posts as one-tap templates that expire automatically.

**Biggest risk and answer.** Red team: the fairness term can drift into a hidden ranking and swamp tiny venues; location history is sensitive. Answer: publish the formula, cap suggestions per venue per day, show the reason every time, keep the visited set on-device, and keep a plain 'show me the usual' option.

**Success signal.** In a two-week test with 20 locals, at least 40 percent try a place they have never entered, and at least 70 percent say the one-line reason made the suggestion feel fair rather than pushy.

### 8. The Honest Door, with receipts (merge of C01 and C07) (C01)

The plumbing that makes everything else true: a hosted, signed, rate-limited agent door per venue (MCP now, other protocols later) that answers only from its passport, and a tappable receipt on every claim (fact, signer, date, layer). I merged C07 because a door without receipts is just an API, and a receipt without a door has no audience. The red team shaped the design: a thin facade over the central API (not self-hosted), free text returned as quoted data, static JSON-LD for agents that never call, private corrections instead of a public dispute ledger. The delight judge scored it low, so it is infrastructure with exactly one human-visible moment: the receipt.

**Tourist story.** Maya asks her assistant whether a cafe near her hotel has oat milk and step-free entry. Two stamps appear under the answer: 'Owner-signed 11 days ago' and 'Our visit, 3 weeks ago'. She taps one and a card flips to the manager's finger-drawn signature. 'Quiet in the mornings' has a grey dashed stamp: 'No signed source, model guess'. She makes the decision based on what is stamped and treats the rest as a guess.

**Local story.** Owner Dami hears from a regular that an AI told her his cafe closes at 4. He opens the receipt trail, sees the claim came from an old third-party listing, and files a correction with a photo of the new opening hours. A month later the assistant says 'open until 6, corrected by owner'. Nobody was accused of anything. He now treats the passport as the one place to say it once and have every agent hear it.

**Why the passport wins.** A receipt needs a ground truth: per-fact id, signer, layer and expiry. Scraped data cannot say 'unknown' or prove who vouched for it, so its receipts would be empty. Venues get a sanctioned door in place of hostile scraping, the same direction as the Resy bot-ban story (a CNN snippet, page not fetched). That is a protocol-level moat that grows with every signed fact.

**Build now.** A static page with a fake agent console over the 15 mock places: type allergen=sesame or sockets>=4 and vanilla JS returns answers with signer, date and layer badges and an explicit 'unknown'. A mock chat where every sentence is a span with a fact id that opens a fact card with a canvas signature; unsourced spans get a dashed 'unsigned' style. A 'Report a correction' button writes to a local queue. Also publish real JSON-LD and a markdown view from the passport record.

**Build next.** Hosted MCP server and JSON API with stable fact ids, key tiers and rate limits; typed schema with sanitised free text; a claim-to-fact verifier; a private correction queue with a public change log; licence and attribution terms for the open data. Later A2A and verifiable-credential export.

**Biggest risk and answer.** Red team: agents will not call per-venue endpoints at scale, free text invites prompt injection, receipts can make signed-but-wrong facts look more trustworthy, and a public dispute ledger is a defamation vector. Answer: one central hosted MCP/API facade plus static JSON-LD, typed fields with quoted free text, receipts that always show age and layer, and corrections handled privately with only a change log published. Never publish verdicts about people.

**Success signal.** At least 3 independent agent builders or testers query the MCP/JSON endpoint unprompted within a month, and in a blind test at least 80 percent of claims an agent makes about the mock venues resolve to a fact id with a signer and date.

## A day in 2032

**Tourist.** Mei lands at Heathrow at 6:10 with her mother, who uses a stick. On the Elizabeth line she scans a poster QR and answers four taps (tired, no shellfish, short walks, hide). That is the Ten-Minute Local: three places, each with its house-codes card in Mandarin ('order at the counter, nobody tips, laptops fine until 11'). One is amber: 'owner states separate prep surface, signed 9 days ago, ask staff', which is her Needs Card at work, and it never says 'safe'. Her assistant checks the facts through the Honest Door and reads out only what has a stamp; the 'quiet mornings' line is dashed and it tells her so. A candle on the opening hours is nearly full, so they walk. At 2pm the forecast turns to rain, and the plan B she was shown last night is waiting: three step-free places in rotation, one greyed for a private hire. Before dinner a friend's sealed link from Joe arrives: 'sit by the window, tell Dee I sent you'. A banner warns Dee has changed her hours since Joe went, so they go earlier. Mei never opened a map, she shared nothing with a venue, and she wasn't hunted by an ad.

**Local.** Priya works from home in Walthamstow on Tuesdays. At 8:40 she asks for somewhere within ten minutes with a free socket and no grinder noise right now, and three cafes answer with ages: 'socket free 4 minutes ago'. One has a dim candle on its hours and is skipped. On the way she remembers her phone's Thursday 'serendipity' nudge, which told her she has never been inside the corner place with the back room, and takes that one instead. Her lens is set to 'Quiet Work', so a community measurement of 52 dB sits next to the owner's claim. At 3pm the Saturday plan B, which she asked for yesterday, lists two dog-friendly places for her spaniel and a toddler, rotated so her favourite isn't overwhelmed. On Thursday she dials the Third Place Ledger to 'alone together' and finds a long shared table and a knitting hour. The barista says 'the usual?' and nothing in the app ever said the word lonely. Everything personal stayed on her phone, and when a venue's fact is stale it just says 'I don't know'.

## Experiments this month

- **Plan B scenario switcher** (3 d): Add the four scenarios (rainy Saturday, marathon, tube strike, heatwave) and five household checkboxes to the HTML prototype, with greyed-out private-hire cards and change notes citing the triggering fact field. _Learns:_ Whether the 'plan B' framing makes people say 'I'd use this' unprompted, and which 10 passport fields do most of the work.
- **Candle test: stale vs fresh** (2 d): Render facts with a freshness candle and the 'Re-sign' thumb-signature in the prototype. Show 10 people two versions of the same page (with and without staleness cues) and ask them to pick a place for a 9am call. _Learns:_ Whether visible staleness increases trust and good choices or just makes pages look empty and worrying.
- **Owner confirm-in-30-seconds test** (4 d): Sit with 5 real London coffee shop owners and time them confirming 3 fields (hours, oat milk, laptop policy) with a thumb signature on a phone. Ask what they would refuse to sign (allergens especially). _Learns:_ The real owner effort budget, what they will and will not sign, and whether the signature feels like commitment or chore.
- **Needs Card wording lab** (4 d): Prototype the pass / partial / unknown badges and the amber 'ask staff' text with 10 people who have coeliac, nut allergy, wheelchair, guide-dog or sensory needs. Compare 'safe' green tick wording against 'owner states X on date'. _Learns:_ Whether the conservative wording is understood and trusted, and what vocabulary these communities actually want (co-design input before any live data).
- **Agent door smoke test** (3 d): Publish JSON-LD and a minimal read-only MCP/JSON endpoint for the 15 mock places, then ask three different assistants (and one custom script) 20 realistic questions. Log how often they cite the stamp, say 'unknown', or ignore it. _Learns:_ Whether current agents actually use and cite signed facts, and where free-text fields could inject instructions.
- **Ten-Minute Local arrival poster** (4 d): Make the four-question quiz and house-codes card, print a QR poster, and test it with 10 recent arrivals (hostel, airport arrivals area, language school) on a real street with real mock-up data for 5 actual cafes visited by us. _Learns:_ Whether tourists will scan and use it, which etiquette lines they find valuable, and which languages matter first.
- **Vouch link ping** (2 d): Build the sealed vouch link with passport-version diff banner and send 20 real links between friends of the team for one weekend. _Learns:_ Whether people share place notes spontaneously, how often the diff banner fires, and whether the 'tell Dee I sent you' moment is something owners would opt into.

## Data wishlist (new passport fields)

- Per-fact: stable fact_id, signer role, layer (owner / our visit / external / community lens), source, signed_at, expires_at, and passport_version so vouches and receipts can pin to a version.
- Per-field TTL class: volatile (hours, menu, on-bar-today), seasonal (outdoor seating dates), structural (step-free, door width), safety (allergen protocol, shortest).
- Allergen matrix for the 14 allergens, cross_contact_protocol, shared_fryer_or_oven, staff_allergen_training_date.
- Access: step count at entry, door width in cm, accessible toilet, toilets for non-customers, assistance_animal_policy, buggy_parking, changing_table.
- Event-day and exception policies: private_hire_blocks (start, end), event_day_policy (closes early, pre-book, laptops banned), holiday and last-order exceptions.
- Etiquette: service_style, tipping_norm, queue_style, service_charge rule, laptop_policy_by_hour, english_menu_clarity, payment methods and cash policy.
- Social texture: communal_tables, solo_friendly, recurring_events (weekday, time), staff_greeting_policy, noise_by_hour band, laptop zones.
- Seat-zone data: socket count and positions per zone, noise baseline per time band, machine (grinder) location, seat types.
- Live layer (optional, 1 or 2 only): queue band, socket_free toggle, closing_early, each with timestamp and short TTL.
- Change feed: last_changed per fact group, independence flag, opened_on, lineage (predecessor, successor, owner continuity).
- Verification tier and evidence: postal or phone challenge, registry match, our visit date, neutral wording for unvisited.
- Price facts: flat white price with date, seated versus takeaway gap, service charge, for raw-fact display only (no score).
- Multilingual names and aliases for menu items, plus icon-based fact vocabulary that preserves the signed source across languages.
- Luggage storage (price, insurance note), parking type and height limit, hot-food times (for later layover slices).

## Wildcards worth keeping

- C06 Group Overlap, simplified: drop the cryptography per the red team; one organiser enters combined, unattributed constraints and gets a person-by-need tick matrix with tap-for-source. Delight judges loved ending the group-chat argument.
- C22 Wander Mate: steering a walk with a mood word ('somewhere my gran would love, slow, sunny') scored 8 for delight. Keep it with published, editable mood-to-filter mappings and a list of unknowns, no persistent profile.
- C27 Time-Boxed Trips (layover slice): high-value for travellers and a natural next step after Ten-Minute Local, but always with buffers, 'plan suggestion' wording and no driving mode in v1.
- C18 Sensory Safe Harbours: a one-button quiet place with a 'what to expect' strip; ship only after co-design with neurodivergent people, never using the word 'safe', measured ranges with dates.
- C29 Taste-Match: structured coffee facts (origin, process, roast) and a weekly rather than daily 'on bar' list; strong for coffee fans and fits the starting category.
- C23 Time-Travel Search, past only: version every fact from day one (cheap, essential for corrections), later show 'what we recorded then' and skip forecasts and licensed archives.
- C35 City Quests signed by venues: a late-stage engagement feature, daytime only, no purchase required, with a step-free variant and per-venue daily cap.
- C24 lineage links (predecessor and successor, owner-confirmed): stable place ids are worth shipping early even if memorial trails wait.
- C14 Allergen Sonar reframed: not yes/no from a camera, but a dated 'what the kitchen has told us about this dish' for items with a fresh signed record, pilot only with legal sign-off.
- Missing idea from the red team worth its own experiment: offline, printable and SMS access for people without smartphones and tourists on roaming limits.

## Open questions

- What is the real owner effort budget? We assume a 30-second weekly confirmation; no owner has told us that yet. If the answer is 'never', does an iMPACS-run visit service become the main data source?
- Who carries the liability when an owner signs a wrong allergen fact, and what does a UK lawyer say about 'owner states X on date' wording? Until that is answered, allergen data should stay out of any live product.
- Will any major assistant actually consume signed facts and show receipts? We have signals that agents are becoming the first reader of venue data (Zest, Google AI Mode, Vayo, all from search snippets we did not open), but nothing says they will cite ours.
- How do we stop the open, machine-readable data being cloned or ingested without attribution, which is both the strategy and the main exposure? Licence terms, attribution requirements and watermarking of signed facts need a decision.
- Can we avoid becoming a de facto ranking? Honesty rings, dice and rotating plan Bs all risk one. What published rules and audits keep 'no paid ranking' credible when a venue complains?
- How do we avoid disadvantaging low-digital, immigrant-run and informal venues, who are often the most culturally valuable, under stale-by-default and verification tiers?
- Who is left out? People without smartphones, tourists on roaming limits, deaf, blind and colour-blind users. What is the minimum parity (text, haptic, print, SMS) we commit to from day one?
- Does delight survive restraint? If we never push, never rank by pay and say 'I don't know' often, do people still love it, or does it feel less magical than a confident assistant that guesses? The month's experiments should tell us.

## Full ranking

| id | title | judges | red-team | final |
|---|---|---|---|---|
| C25 | Plan B Forks: the City as a Live Schedule | 22 | manageable (−0) | 22 |
| C28 | Ten-Minute Local | 22 | manageable (−0) | 22 |
| C05 | The Needs Card | 23 | serious (−2) | 21 |
| C33 | Third Place Ledger | 20 | manageable (−0) | 20 |
| C09 | Facts That Expire Out Loud | 21 | serious (−2) | 19 |
| C12 | Chosen Trust: Friend Vouches and Community Lenses | 19 | manageable (−0) | 19 |
| C29 | Taste-Match: Find the Coffee You Once Loved | 19 | manageable (−0) | 19 |
| C34 | Serendipity Dice with a Conscience | 19 | manageable (−0) | 19 |
| C01 | The Honest Door | 20 | serious (−2) | 18 |
| C06 | Group Overlap Without Disclosure | 18 | manageable (−0) | 18 |
| C18 | Sensory Safe Harbours | 20 | serious (−2) | 18 |
| C27 | Time-Boxed Trips: Layover Slice and Dashboard Detour | 20 | serious (−2) | 18 |
| C07 | Receipts and Disputes for AI Claims | 19 | serious (−2) | 17 |
| C23 | Time-Travel Search | 17 | manageable (−0) | 17 |
| C26 | Lock-Screen Place Forecast and the Neighbourhood Almanac | 19 | serious (−2) | 17 |
| C35 | City Quests, Signed by the Venues | 19 | serious (−2) | 17 |
| C10 | Haunted Listing Detector | 16 | manageable (−0) | 16 |
| C17 | Ask Reality: the Now-Query and Venue Heartbeat | 18 | serious (−2) | 16 |
| C22 | Wander Mate: Steer by a Mood Word | 16 | manageable (−0) | 16 |
| C24 | Lineage and Legacy Trails | 16 | manageable (−0) | 16 |
| C08 | The Honesty Ring and Portable Credential | 17 | serious (−2) | 15 |
| C13 | The Doorstep Whisper | 17 | serious (−2) | 15 |
| C14 | Allergen Sonar | 21 | fatal (−6) | 15 |
| C11 | The Place Diary: Memory Without Stars | 16 | serious (−2) | 14 |
| C02 | The Venue Speaks, on a Leash | 15 | serious (−2) | 13 |
| C16 | Mood Mirror Door | 13 | manageable (−0) | 13 |
| C20 | Rehearsal Room: Walk the Venue Before You Arrive | 15 | serious (−2) | 13 |
| C30 | Be the Quiet Version: Crowd-Spreading Without Ads | 15 | serious (−2) | 13 |
| C19 | The Sensory Atlas: Hear, Feel and Smell a Place First | 14 | serious (−2) | 12 |
| C31 | Tourist-Trap Radar, Signed by the Neighbours | 14 | serious (−2) | 12 |
| C32 | The Street Choir: Neighbourhood Fingerprints | 14 | serious (−2) | 12 |
| C04 | Ghost Table | 12 | serious (−2) | 10 |
| C03 | Haggling Agents | 11 | serious (−2) | 9 |
| C15 | The City Hums | 10 | serious (−2) | 8 |
| C21 | Body Weather: the City Reveals Itself to Your Readiness | 9 | fatal (−6) | 3 |
