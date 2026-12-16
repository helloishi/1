# Business jury: backend ideas K-1…K-105 (2 Dec 2026)

Panel: a cafe owner, the marketing head of a small hotel group, a seed investor.
Question: does the idea bring first money or a first client in December, or a press or state story in January? Is anyone asking for it? What would we pay? Which ideas are nice-to-have?
Score: 0–10 on "value now". 10 means the first payment depends on it this month.
I contacted no one and searched nothing on the web. Competitor prices come from the jury of 30 Nov (docs/hackathon-2026-12-01/jury-business.md §2) and were not re-checked tonight.

## 1. The verdict in one paragraph
- The merge is good engineering. As a business plan it is about 30 ideas too many.
- No file shows a paying AI-check client, and none of the 105 ideas is asked for by a customer. Every "who asks" points to us: the owner, the map or our own working papers.
- December money needs only five things, about 3.5–4 days in total:
  - the models answer and failures are marked: K-6 and K-7;
  - the gpt-5 swap by 10 Dec: K-8;
  - company isolation: K-4;
  - an export the founder can turn into a hand report: K-20;
  - the neutral fact question: K-22, once the owner says yes.
- K-36 (the Stripe webhook) is nice before the street, but not needed. The Stripe dashboard is enough for ten payments.
- Everything public, platform or research waits for January, after a stranger has paid.

## 2. The owner's note tonight: "just say how many businesses are near"
- **The panel agrees with the owner.**
  - Hotel marketing head: "Any hotel number from a food register is wrong in my favour or against me, and I can't tell which. Drop it."
  - Cafe owner: "'140 places to eat within 500 m' I believe. I walk past them."
- **The fix is not backend work.** Remove the `stay` line from the map copy in the next L-build. That costs zero backend days and fixes the honesty problem tonight. K-1 on the server (1–1.5 days) is only worth it once the paid report uses the number, so January.
- **Warning on wording.** "AI named 3 of 140" reads to an owner as "AI should name all 140", which is a pressure line. The cafe owner: "If you show me that, I feel you are selling fear." Use the count as context ("you are one of 140 places to eat within 500 m"), never as a score.
- **For a hotel buyer, the count without hotels is useless.** That is fine: hotels are not the near-term buyer for this line. Do not try to fix it with Airbnb or booking data. That is not allowed, and the owner is right that it is not accurate.
- **K-2 (ONS counts):** later, only if asked. Rounded MSOA counts do not answer "how many near me".

## 3. What each panellist says

**Cafe owner**
- "Show me on my phone that ChatGPT says I close at 10 when I close at midnight. That is K-22 plus working models (K-6/K-7).
- Nothing else here changes whether I pay £29.
- Emails, digests, WhatsApp, referral codes: not before I have paid once.
- A refund if you find nothing wrong (K-43) makes me say yes faster. Do it by hand for the first ten."

**Hotel marketing head**
- "A free checker already tells me whether I am named (HotelGEOChecker, per the 30 Nov jury).
- I pay £149 a month for someone who shows which page the AI read (K-42) and before/after after a fix (K-44, K-30).
- K-41's monthly summary is useful only if it sits under a person's work.
- I will not connect Google Business Profile (K-68) to a one-person company in January."

**Seed investor**
- "Count what is a test of demand: K-20 (hand report in 10 minutes) and K-21 (repeat payment within 35 days). Everything else is cost until five strangers pay.
- K-4 and K-8 are risk removal. One cross-company leak, or gpt-5 silent on 11 Dec, kills the first paying month.
- Public map aggregates, MCP, OAuth, research roles and webhooks are a different company. Park them."

## 4. Ranking by value now

**8–10: the first payment depends on these**
- K-4 isolation (one leak with a paying client ends the product).
- K-6 provider fixes and K-7 status (no paid report while models are silent).
- K-20 export (the cheapest path from data to a £29 hand report).
- K-8 gpt-5 swap: hard date 11 Dec, plus a January press line.
- K-22 neutral fact: the only thing that makes "AI got your hours wrong" true. Conditional on the owner's §6.5 decision.

**5–7: useful in December, but not blocking**
- K-1 server count. The frontend copy fix is a 10 tonight; the backend version is a 5–6.
- K-36 webhook and K-37 the lean Stripe-only variant. Pick one; K-37 is cheaper on law.
- K-10 ledger and K-11 caps: protect the margin.
- K-12 search audit: decides what the landing page may claim.
- K-17 map twice a week: cost.
- K-19 "not building now" paragraph: saves time.
- K-21 pulse.
- K-23 templates and K-39 owner facts: needed for a repeatable report.
- K-26 recheck and K-44 second payment: the only recurring money before a subscription.
- K-40 report link.
- K-42 sources.

**3–4: January, for clients**
- K-31 site facts (the site-check skill already does much of this locally).
- K-41, K-43 (automatic refund; by hand is fine at ten), K-45, K-48, K-56 (guest counts from our own surveys: a real owner number), K-88 (warm leads).
- Map press block: K-3, K-76, K-78, K-81, K-82.
- K-105, the parliament snapshot: zero backend days, a real January record.

**0–2: nice-to-have or later**
- Platform: K-62…K-67, K-69.
- Research and public data: K-94…K-104 except K-100.
- Mail: K-49…K-55.
- Partner and BID: K-46, K-59, K-70.

## 5. What we would pay
- Venue wrong-facts report: £29–49 once, sold face to face. Recheck after 30 days: £15. Both are proposals, and neither has a sale behind it.
- Hotel: £149 a month, with a person doing the work. Software alone is not worth more than the free checker.
- BID: £350–500 per session (a proposal). It needs consent from the members and is not a December sale.
- No one on the panel pays for the API, MCP, webhooks or exports.

## 6. Claims in the merged list that do not hold, or need care
1. K-6 says "'we ask ChatGPT and Claude' true again by 5 Dec". 5 Dec 2026 is a Saturday, and K-6 is 1.5 backend days. This holds only if work starts on 2–3 Dec and nothing breaks. Do not print that sentence on street material until a night of non-empty Claude and OpenAI answers is seen.
2. K-1's "AI named 3" example frames the count as a score. Keep the count as context only (see §2).
3. K-36's 0.5 days "before the street" is not a precondition for money. A Payment Link plus the dashboard works for ten payments, and the plan's own rule is "automate after ten payments".
4. K-41 says "H39 (£149 × 10 proposal)". That is ten hotels nobody has spoken to. It is a target, not demand.
5. K-21 and K-44 treat repeat payment as measurable in December. A 35-day window after a first payment on 5 Dec ends on 9 Jan 2027, so no December number exists.
6. K-29 quotes Haiku 5.5 at $0.10/$0.50 per MTok, from the claude-api skill as the teams cited it. This jury did not load the skill. The figure is not re-checked here.
7. Effort figures are analogies to team-backend-december.md, not backend sizing. The merge says so; repeat it to the owner.

## 7. Missed by all teams
- **A street list prepared overnight.** For 5 Dec the cafe owner wants a result in hand. One idea: the founder enters 20 target venues, and the night before the backend runs 3 neutral questions × 2 models for each (capped, about 120 calls). The founder then walks in with that venue's real answer. This is K-9 "run now" scoped as a nightly batch. No team proposed it for the street. It depends on K-22 and K-6.
- **Where a sale came from.** One field on orders: street, referral or link. This tells us which channel produces payers. K-89 measures page events, not payments.
- **One printable page.** K-20 is JSON. A venue owner needs paper or a PDF. That is frontend or hand work, but K-20's shape should already carry what the page prints.
- **What the hotel buyer actually pays for:** before/after across own site, Google and listings. Most of it is human work, not backend. The backend part is K-42 plus K-30, and the plan should say that the rest is people.
