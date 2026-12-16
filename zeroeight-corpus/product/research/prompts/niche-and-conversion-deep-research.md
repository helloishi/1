# Zero Eight — Niche Selection & Conversion-Mechanics Deep Research (Round 2)

> **How to use this file:** paste everything below into a fresh session (Fable model, or any long-context model, no BMad tooling needed). Alongside this prompt, attach/paste in as context: the three files in `research/*.md`, `research/competitor-mechanics.md`, and everything in `test-cases/` (both venues' review-analyses, guest-surveys, and the Tempo correspondence). The session will not have any memory of prior conversations — this file plus those attachments must be fully self-contained.

---

## Who we are

Zero Eight (08) is a 2-person, pre-seed team building an AI-native guest-intelligence/ops advisor for independent UK hospitality SMBs. No software product exists yet. The current wedge is manually produced: a review analysis + a tailored guest survey + (promised) a weekly advisor note, sold at a nominal £20/month entry price, distributed through warm, in-person-first outreach (meet the owner, then follow up by email with the analysis/survey/app-preview attached).

## What the last research round already established (condensed — full reports attached as `research/*.md`)

Three independent deep-research passes converged on the same finding: **review analysis alone is a commoditized, near-zero-moat wedge.** ChatGPT does it free; Birdeye/Momos/Toast bundle it. Durable willingness-to-pay comes from *acting* on first-party operational data (POS, bookings, calls, SMS) and pricing against recovered revenue, not from sentiment summaries. All three reports proposed a "bigger" pivot (ops-intelligence agent / guest-revenue-recovery OS / AI general manager) as the eventual destination product.

**This round is not about re-litigating that.** It answered "what category of SaaS should exist." It did **not** answer the two questions we actually need answered next:

1. **Which specific niche** of independent UK SMB should we go deep on first — not "hospitality" broadly, but a sharp, reachable, repeatable segment?
2. **What exact mechanics** make a stranger (or warm-met owner) reply, complete a survey, and pay — the tactical GTM layer, which none of the three prior reports touched at all.

## The seed evidence: two live test cases (attached in full under `test-cases/`)

- **Tempo Golf Club** — golf simulator + coffee bar. Review analysis found: staff/atmosphere strong, coffee mixed-to-negative (wait times, inconsistent execution), the club retained members through named individual staff relationships more than through the product itself. The single sharpest insight: *"this is not a golf business, it is a social venue with a simulator inside it."* Growth is coming through non-golfers who want a third place.
- **Stella's Butchery** — independent butcher shop that also runs evening cocktail/DJ events. Review analysis found: product (specific cuts, e.g. the ribeye) is the real brand asset, organic loyalty exists with zero formal retention mechanism, and the evening bar-event format is *invisible to daytime shoppers* despite being described as the strongest differentiator no supermarket can replicate.

**The pattern worth interrogating (not assuming as fact):** both venues are a categorical business (golf club / butcher shop) with a hidden, undersold social or experiential layer that reviews reveal but the venue's own marketing/positioning doesn't surface. Is this pattern real and generalizable to a defined niche, or a coincidence of these two specific owners? Your job includes stress-testing this, not just confirming it.

## What we already know about one competitor mechanic (full breakdown in `research/competitor-mechanics.md`)

Ovation (OvationUp) proves that a 2-question SMS survey gets ~20% take rate vs. ~0.1% for long-form surveys (vendor-claimed, ~18x lift) — but it's priced and built for multi-unit chains, leaving single-site independents unserved by that mechanic. Treat this as one input, not the only one.

---

## What to actually research

### Part A — Niche selection

1. Using Tempo and Stella's as seed evidence (not the only permitted answer), generate 4-6 candidate niches of independent UK SMBs. Consider the "hidden social/experiential layer inside a categorical business" axis, but also test at least one alternative axis if the evidence suggests a better one (for example: "high per-visit product loyalty with zero formal retention mechanism," which is also true of both cases, independent of the social-layer story).
2. Score each candidate niche on: **reachability** (can warm, in-person intros the way Kirill got into Tempo actually scale across this niche — is there a venue-owner community, trade event, or local density that makes repeat warm intros plausible?), **density** (enough similar venues in one city/region for a repeatable motion without national scale), **willingness-to-pay signal** (from the existing 3 reports plus any niche-specific evidence you find), **generalizability of the hidden-layer pattern** (or whatever axis wins in step 1), and **review-analysis wedge viability specifically for this niche** (some niches will have far lower review volume/frequency than hospitality, which weakens the current entry wedge).
3. Recommend one primary niche and one backup, with a one-paragraph "why this and not the other candidates" justification.

### Part B — Conversion-mechanics deep dive (scoped to the winning niche from Part A)

4. Research B2B/B2C-hybrid conversion mechanics for turning a warm, in-person-met SMB owner into a first paid pilot: response-rate benchmarks for founder-sent follow-up emails to SMB owners, optimal cadence/timing, and which "risk reversal" framings (free first month, money-back, "see one real insight before you pay," building the survey live in the meeting) actually move SMB owners to yes versus which have been tried and quietly fail.
5. Compare short SMS/QR "pulse" surveys (Ovation-style, 2 questions) against Zero Eight's current deep branching surveys (5-7 questions, see `test-cases/guest-surveys/`) specifically for the winning niche: which format works better as a free/low-commitment lead magnet versus a paid-tier deliverable? Is there a "pulse survey as the free hook → deep branching survey as the paid feature" structure worth testing, and has any competitor already proven or disproven that structure?
6. Research pricing/framing psychology specifically for a solo/2-person vendor with **no track record or case studies yet** — what compensates for the absence of social proof at this stage (founder-led warm intro, live-built deliverables, £0 first month, pricing anchored to the venue's own review-analysis findings rather than generic feature tiers)?
7. Identify and deep-dive 2-3 more competitor mechanics — in the same format as `research/competitor-mechanics.md` — chosen specifically for relevance to converting **single-site independents**, not multi-unit chains (candidates already flagged in the prior reports as worth a closer look: Tattle, NiceJob, CustomerFlows, Boostly, MagicReply — pick based on what's actually relevant to the winning niche, not this list mechanically).

### Part C — Output format

Keep the same evidentiary discipline as the three prior reports: cite sources, label claims **FACT** (sourced) / **ESTIMATE** / **HYPOTHESIS** / **UNVERIFIED** explicitly, and flag where evidence is thin rather than papering over it.

Deliver:
- (a) the niche scorecard from Part A,
- (b) the recommended primary niche + one-paragraph reasoning,
- (c) a ranked list of **5 concretely testable conversion-mechanic hypotheses**, each formatted as: *hypothesis → variant A vs. variant B → metric → minimum sample → kill criteria* — ready to run against the next batch of outreach with no further translation needed.
