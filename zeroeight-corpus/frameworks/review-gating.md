# Review Gating — Mechanics and Legal Exposure

## What it is

Filtering who gets asked for a public review based on how happy they are:
unhappy customers routed to a private inbox, happy ones pushed to Google.

It looks like sensible reputation management. It is prohibited.

## The legal position

| Jurisdiction | Status |
|---|---|
| **Google policy** | Explicitly prohibited. Risk: **removal of all reviews** for the business `[VERIFIED]` |
| **US — FTC** | 16 CFR Part 465, in force **21 October 2024**. Classed as illegal review suppression. Penalty up to **$53,088 per violation** `[VERIFIED]`. First warning wave December 2025 `[UNVERIFIED]` |
| **Precedent** | Fashion Nova — **$4.2M** for hiding reviews below 4 stars `[VERIFIED]` |
| **UK/EU** | Own rules against suppressing reviews, plus Google's global policy applies regardless `[UNVERIFIED]` |

## How to design the flow legally

The naive instinct — "ask unhappy customers for an email so we can fix it" —
carries an unspoken second half: happy customers get pushed to Google. That
second half is the violation.

```
WRONG                          RIGHT

Survey                         Contact details - asked of EVERYONE
  |                            (or already known from the transaction)
  +- negative -> private            |
  +- positive -> Google        Review invitation - offered to EVERYONE
                                    |
                               Branch INTERNALLY, after collection:
                                 negative -> case + private remediation
                                 positive -> thanks
```

**Branch on what the business does next, not on who it asks.** Internal routing
is legal. Filtering at the gate is not.

## The subtlety that catches people

A tool that drafts a ready-to-post review from a customer's survey answers is
perfectly fine — *until it is offered only to happy customers*. The difference
between legal and illegal is one conditional in the code.

## Usually you do not need to ask at all

In a transactional setup the contact is already known before the survey opens:

| Trigger channel | Where contact comes from |
|---|---|
| Booking (OpenTable, Collins) | email on the booking |
| CRM / loyalty (Airship) | already in the database |
| Guest Wi-Fi | email login |
| EPOS / digital receipt | receipt email |
| QR on the receipt (walk-in) | **the only case with no contact** |

## Observed in the wild

A client testimonial on the old Feed It Back site:

> "It has been great to **draw the occasional negative review away from public
> eyes**..."

Gating sold as a benefit, in writing, on a vendor's own page. `[VERIFIED]`

Contrast with Feefo (`research/feefo.md`), whose entire model is that the
merchant *cannot* do this — the platform controls the invitation. That
constraint is precisely what Google licenses them for.

## Sources

- https://www.brightlocal.com/learn/review-gating/
- https://ravecapture.com/resources/blog/review-generation-vs-review-gating-whats-legal-and-what-works/
- https://www.usesmalltalk.com/guides/is-review-gating-illegal
