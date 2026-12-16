# Competitor Mechanics — Deep Dives

> Purpose: the three reports in `research/` map the market and answer "what should we build." This file is different — it collects **specific, borrowable product/GTM mechanics** from named competitors: the *how*, not the *whether*. Append one section per competitor as they get researched. Carry this whole file as context into any new research session (BMad or raw prompt) so mechanics research doesn't get re-derived from scratch each time.

---

## Ovation (OvationUp) — SMS-first frictionless feedback + real-time guest recovery

**What they do:** AI-first guest-experience platform for restaurants — feedback collection, guest recovery, reputation management. Voted #1 guest feedback platform in a RestaurantOwner.com survey.

**The mechanic worth studying:** a 2-question SMS survey (their own marketing calls it a "digital table touch") sent straight to the guest's phone — no app, no email link, no long form. Guests answer in seconds, in the channel they already use for everything else.

**Reported performance (vendor-claimed, not independently verified — treat as UNVERIFIED):**
- ~20% take rate (1 in 5 guests respond) vs. ~0.1% for traditional long-form surveys — vendor frames this as an "18x" spike in feedback volume.
- 97% completion rate once a guest starts the survey.
- Anecdote: one location reported 16 new 5-star Google reviews in a single day, plus 14 pieces of feedback it wouldn't otherwise have received.

**Guest recovery flow:** when a guest leaves negative/neutral feedback, staff get it in real time and can respond instantly by SMS (phone or desktop), using AI-suggested responses, templates, or a special offer — the goal is resolving the guest's issue and turning them around *before* they post a public review, not after.

**Pricing:** entry ~$79/mo per location, climbing to ~$259/mo per location as review-response and insights features are added; multi-location gets a custom quote within 24h. (Capterra)

**ICP — and the gap this leaves open:** built and priced explicitly for **multi-unit chains** (location-specific dashboards, per-location pricing, custom quotes for multi-site). Not shaped for a single independent site. This is exactly the SMB/independent white space all three broad research reports flagged — Ovation *proves the mechanic works*, it just hasn't gone downmarket with it.

**What's directly borrowable for Zero Eight, regardless of which niche we pick:**

1. **Question count is a bigger lever than question quality.** 2 questions beats 7 on response rate, full stop. Our current surveys (Tempo: 7 questions with branching; Stella's: 5) are well-designed for *insight depth* but may be trading away response *volume*. Worth testing a short pulse version (2 questions, SMS or QR) alongside — not instead of — the deep branching survey.
2. **Channel beats incentive.** Moving the ask into SMS (where the guest already is, already expects short replies) beats moving them to an unfamiliar channel (email link, dedicated survey page, branded app). This is probably the single cheapest, highest-leverage thing to test from the whole competitive set.
3. **Sell recovery speed, not analysis cadence.** Ovation's whole pitch is "catch the unhappy guest before they post publicly" — urgent, real-time, revenue-linked. Zero Eight's current framing ("once a week, here's what's happening") is analysis-paced, not recovery-paced. Worth testing whether "we catch the bad experience the same day, not next Monday" converts better than the current weekly-advisor framing.
4. **The open gap is the opportunity.** Ovation validates that SMS-first, ultra-short surveys convert far better than what independents do today (nothing, or a paper card, or a generic Google review ask) — but it's priced and packaged for chains. A single-site, independent-affordable version of the same mechanic is unclaimed.

**Sources:**
- https://ovationup.com/
- https://ovationup.com/platform/feedback/
- https://ovationup.com/platform/recovery/
- https://www.capterra.com/p/181479/Ovation/

---

## ROLLER — Guest Experience Score inside venue-management software for experience venues

**What they do:** all-in-one venue management (ticketing, bookings, POS, waivers, memberships) for "attractions" — trampoline/play parks, karting, and explicitly **competitive socialising venues**. The incumbent software of the niche Zero Eight's Round-2 research selected as primary.

**The mechanic worth studying:** the **GX Score** — an automatic post-visit micro-survey (1–5 rating plus tap-to-select aspects like service, safety, value) fired to every guest after their visit, aggregated into a venue-level score from −100 to +100, and **benchmarked against other venues in the same region/industry**. The owner doesn't run surveys; the platform runs them as a side effect of bookings, and the output is a single comparable number plus aspect breakdowns.

**Reported performance:** no public response-rate claims found for GX Score specifically (unlike Ovation's 20% claim). ROLLER publishes an annual Attractions Industry Benchmark Report built partly on this data — the benchmark itself is the retention hook.

**Pricing:** Lite ~$300/mo, Pro ~$550/mo, Premium ~$800/mo, plus usage-based fees billed monthly in arrears (third-party comparison; ROLLER doesn't publish pricing — treat as ESTIMATE). 14-day free trial exists.

**ICP — and the gap this leaves open:** multi-bay/multi-site attractions with real transaction volume; the price floor sits above what a single-site sim studio or darts bar will pay. Exactly the Ovation pattern replicated inside Zero Eight's chosen niche: **the mechanic is proven, the independent tier is unclaimed.**

**What's directly borrowable for Zero Eight:**

1. **Survey-as-side-effect.** GX fires automatically from the booking flow; nobody "sends a survey." Zero Eight's pulse layer should ride an existing moment (post-booking message, QR on the table/bay) rather than being a new channel the owner must operate.
2. **One benchmarkable number.** Owners engage with "you're +42, the region is +55" far more than with sentiment dashboards. Even with 2 pilot venues, Zero Eight can benchmark a venue against *itself over time* — and against the niche once ~10 venues are live. The cross-venue benchmark is a compounding data moat *within the niche*: the more N1 venues Zero Eight serves, the more the weekly note can say what "normal" looks like for a sim studio in London.
3. **Aspect taps, not open text.** Guests tap "service / value / cleanliness" chips; open text is optional. This is how depth survives short attention (same lesson as Tattle).
4. **The benchmark report as marketing.** ROLLER turns aggregate customer data into an annual industry report that attracts the next customers. A one-page "State of London indoor social venues" from pooled pilot data is a plausible Zero Eight lead magnet within 6 months.

**Sources:**
- https://roller.software/features/guest-experience-score
- https://www.roller.software/features/guest-feedback-software/
- https://www.roller.software/blog/boosting-corporate-events-at-competitive-social-entertainment-venues
- https://www.wakesys.com/compare/roller-pricing
- https://blooloop.com/theme-park/in-depth/roller-attractions-industry-benchmark-report/

---

## Tattle — causation-based deep surveys with near-total completion

**What they do:** AI-powered guest-feedback/CX platform for restaurants (multi-unit brands: Toppers Pizza, Health Nut, etc.; $5M strategic growth round). Positions as improving operational category scores, not managing reviews.

**The mechanic worth studying:** the **post-transaction causation survey**: automatically triggered by email/SMS after each digital transaction (integrates Toast, Square, Punchh, Thanx, Revel, online ordering), collecting **55+ data points per response** through one-tap category → factor drill-downs (food → temperature/accuracy/portion; service → speed/friendliness), explicitly designed to find *causes*, not scores. Output is routed as ranked "fix this category at this location" action items — and a forthcoming "AI Coach" that turns them into weekly to-dos.

**Reported performance (vendor-claimed, treat as UNVERIFIED):**
- **~94.5% survey completion rate** despite collecting 55+ data points — claimed across their marketing and case studies.
- Case studies claim measurable category-score lifts translating into revenue (e.g., +8.4pp return rate in Momos-adjacent claims; Tattle's own cases cite $1M+ location revenue gains).

**Why this matters strategically:** together with Ovation, Tattle **dissolves the "short vs long survey" dichotomy**. Ovation proves the *trigger/channel* (SMS, in-pocket, moments after the visit) is what buys reach; Tattle proves *depth is free once someone starts* — if the UX is taps, not typing, and the trigger is transactional. The real design variables are trigger moment, channel, and tap-first UX; question count is secondary (SurveyMonkey's 100k-survey research: completion falls only ~10pp from 10 → 40 questions).

**Pricing:** custom / not published; sold to multi-unit brands. Another chain-shaped tool with no independent tier.

**ICP — and the gap:** digital-transaction-heavy multi-unit restaurants. Two gaps for Zero Eight: (1) single-site independents, (2) venues whose guests *don't* leave a digital trail per visit (walk-ins) — where Tattle's trigger doesn't exist and a QR/booking-based trigger must substitute.

**What's directly borrowable for Zero Eight:**

1. **Trigger beats content.** Fire the survey off the booking/visit event automatically. A "document" survey (current state) has a ~0% start rate by construction.
2. **Taps, not text.** Rebuild the deep branching surveys so every branch is tap-selectable chips with optional text — the existing question *craft* (branch logic, "why we ask") stays; the input mechanics change.
3. **Causation framing sells.** Tattle's pitch is "know *why* your score moved." Zero Eight's weekly note should always connect survey movement to a cause and an action — which is already its instinct ("fix: pre-order option at booking confirmation").
4. **Category scores over sentiment.** Track 4–6 named venue categories week-over-week (coffee, staff warmth, booking ease, atmosphere, value). Movement in a category is an *event* the note reports; sentiment averages are wallpaper.

**Sources:**
- https://get.tattleapp.com/features/feedback-collection/
- https://get.tattleapp.com/resources/faq/
- https://www.restaurantnews.com/tattle-unveils-upcoming-ai-coach-to-turn-guest-feedback-into-immediate-action-items-for-restaurants-121124/
- https://get.tattleapp.com/blog/tattle-secures-5-million-in-strategic-growth-capital-to-accelerate-ai-driven-customer-experience-inn/
- https://www.surveymonkey.com/curiosity/survey_questions_and_completion_rates/ (the independent completion-vs-length data that contextualises the 94.5% claim)

---

## Boostly — SMS opt-in capture at the transaction + weekly ROI receipts, priced for independents

**What they do:** SMS marketing + feedback for restaurants (YC S22, $22M Series A Feb 2025, PeakSpan). Of all the flagged candidates, the one actually *shaped* for single-site independents: self-serve-ish, ~$99/mo entry (third-party pricing data — ESTIMATE), now expanding into reviews collection, AI responses, and social.

**The mechanic worth studying — actually two:**

1. **Opt-in capture embedded in the transaction.** Boostly rides existing systems (POS, online ordering, phone) to ask "want to join our text club?" at the moment of ordering — no keyword-texting, no signup page. List-building happens as a by-product of operations. (UK note: this is exactly the *soft opt-in* pattern PECR permits for your own customers — offered at data collection, opt-out in every message — so the mechanic ports legally if implemented with the checkbox at booking.)
2. **The weekly ROI receipt.** Every week the owner gets a report: offers sent, redemptions, revenue attributed. The vendor-claimed average is **$15 revenue per $1 spent** (UNVERIFIED), but the mechanic matters more than the number: **the subscription re-justifies itself weekly in pounds**, which is the churn defence a no-track-record vendor needs most.

**Guest-feedback flow:** feedback requests and Google-review nudges ride the same SMS rail; negative feedback is intercepted privately (same recovery logic as Ovation, downmarket).

**Pricing:** entry ~$99/mo (ESTIMATE, SelectHub/GetApp); packages expand with added marketing services.

**ICP — and the gap:** independent *restaurants* (US-centric, food-ordering-centric). The mechanics — transaction-moment opt-in, SMS rail, weekly ROI receipts — have no equivalent aimed at UK experience venues, where the "transaction moment" is a booking (often via DesignMyNight/own site) rather than a food order.

**What's directly borrowable for Zero Eight:**

1. **Capture consent where the booking happens.** One checkbox at booking ("keep me posted about events") builds the venue's owned list — which is also the future rail for the win-back/event-fill features every Round-1 report says the destination product needs. Start capturing from pilot week 1 even though the product doesn't use it yet: the list itself becomes venue lock-in.
2. **Weekly receipts, not monthly reports.** The advisor note should open with numbers that moved this week and, as soon as anything is attributable (a survey-driven fix, an event promoted to the list), a £ figure. "Here's what happened because you pay us" weekly is the retention mechanic.
3. **Revenue attribution per action.** Boostly tracks redemption per offer. Zero Eight's analog: every recommendation in the note gets a follow-up measurement in a later note ("we suggested pre-order coffee at booking; coffee complaints since: 0 in 3 weeks"). Closes the loop that pure-analysis products never close.
4. **Price reference.** A funded, focused SMS+feedback product for independents lands at ~$99/mo — alongside Ovation ($79–259) and NiceJob ($75–125), this brackets the credible price band for "guest intelligence for one venue" at roughly **£60–200/mo**. £20 is a pilot price, not the product's ceiling — the ladder above it demonstrably exists.

**Sources:**
- https://www.boostly.com/
- https://www.boostly.com/blog/why-sms-loyalty-programs-work-for-restaurants-(and-outperform-custom-apps)
- https://www.selecthub.com/p/sms-marketing-software/boostly/
- https://www.getapp.com/retail-consumer-services-software/a/boostly/
- https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guide-to-pecr/electronic-and-telephone-marketing/electronic-mail-marketing/ (PECR soft opt-in context for porting the mechanic to the UK)

---

<!-- Next competitor mechanic goes here. Researched and set aside in Round 2 (see research/niche-and-conversion-deep-research-report.md): NiceJob ($75/125, 14-day trial, set-and-forget review generation — home-services-shaped, least relevant to experience venues); CustomerFlows ($59/mo Square/Stripe-triggered review requests) and MagicReply (AI review replies) remain unexamined in depth — both are review-generation, not guest-intelligence, mechanics. -->
