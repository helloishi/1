# Jury: honesty, law, statistics — merged backend ideas K-1…K-105

2 Dec 2026. Two jurors: one thinks like an ICO-minded privacy lawyer, the other is a statistician. We read `merged.md` and the team files. We checked 12 external claims against primary sources tonight (§2) and recounted the FSA copy locally.

This is not legal advice. Where this says "lawyer", a qualified UK lawyer must read the feature before it ships.

Score = **"safe to ship as described"**, from 0 to 10:
- 9–10: ship.
- 7–8: ship with the listed fix.
- 5–6: needs real changes, or one external check.
- 3–4: do not ship until redesigned or reviewed by a lawyer.
- 0–2: do not build.

## 1. Owner's note tonight (K-1): we agree, with three wording fixes

The owner is right to drop the hotel, B&B and Airbnb number. Three facts support this:
- The FSA register lists accommodation only when it supplies food or drink. VisitBritain's food-safety page says "serve or supply food or drink of any description", including B&Bs (read 2 Dec 2026).
- Short lets without food are absent.
- No open register of short lets was found.

We recounted our FSA copy (`london-data/fsa/2026-12-01`, 33 authority files). The merged figures are exact:

| FSA business type | All rows | Rated or exempt | With a position |
|---|---|---|---|
| Total, all types | 81,799 | — | — |
| Restaurant/Cafe/Canteen | 26,094 | 24,405 | 23,947 |
| Takeaway | 9,390 | 8,566 | 8,724 |
| Pub/bar | 3,861 | 3,751 | 3,560 |
| Retailers – other | 16,815 | 15,464 | 15,031 |
| Supermarkets | 2,333 | 2,273 | 2,234 |
| Hotel/B&B | 969 | 948 | 904 |

The share of rows with a position ranges from 67.9% (Richmond) to 95.9% (City of London). That matches the "68–96%" claim.

Fixes before the line ships:
1. **Name what is left out.** The "eat" group silently drops two types: "Other catering premises" (9,323 rows) and "Mobile caterer" (2,635 rows). The method line must list the types it includes.
2. **Hotel restaurants are still counted.** A hotel restaurant registered as "Restaurant/Cafe/Canteen" is inside "places to eat". So "no hotel number" is true, but the count is not "food places excluding hotels". Do not claim it is.
3. **Do not put the count next to "AI named 3".** The proposed sentence "within 500 m: N places to eat … AI named 3" invites the reading "AI ignores 97% of places". That is not a measurement: AI answers a question, it does not census a street. Put the two numbers in separate sentences, add "a count, not a ranking", or drop the AI number from that line.
4. **Fix the citation.** The gov.uk registration page (updated 25 Jun 2026) does not mention accommodation. Cite VisitBritain for the accommodation rule and gov.uk only for the general rule.

Positions come from the postcode centroid, so a 500 m radius can be off by more than 100 m in large postcodes (not measured). Say "about 500 m".

## 2. External claims checked (12; the brief asked for 10)

| # | Claim (where) | Source checked 2 Dec 2026 | Result |
|---|---|---|---|
| 1 | FSA counts 26,094 / 24,405 / 969 / 948, total 81,799 (K-1) | Local recount of the 1 Dec 2026 copy | **Holds** |
| 2 | Position coverage 68–96% by borough (K-1, K-81) | Local recount: 67.9–95.9% | **Holds** |
| 3 | Accommodation registers only if it serves food; source VisitBritain + gov.uk (K-1) | visitbritain.org food-safety page; gov.uk/food-business-registration | **Partly fails.** The gov.uk page never mentions accommodation. VisitBritain says "food **or drink** of any description", which is wider than "serves food". |
| 4 | Stripe 1.5% + 20p, fee kept on refund, "loses £0.64 per refund" (K-36, K-43) | stripe.com/gb/pricing | **Holds.** 1.5% × £29 + 20p = £0.635. The FAQ says processing fees "are not returned". |
| 5 | Stripe webhook: raw body, 5-minute tolerance, idempotent by event id (K-36) | docs.stripe.com/webhooks | **Holds.** The 5-minute tolerance is the library default. Stripe retries for up to 3 days and warns about duplicate events. |
| 6 | Payment Link custom fields ≤255 characters, no personal data (K-36) | Stripe Checkout custom-fields page | **Holds.** At most 3 fields of up to 255 characters. Stripe says: "Don't use custom fields to collect personal … data". But see K-36: `business_name` of a sole trader is personal data. |
| 7 | Standard Webhooks 1.0.0, headers `webhook-id/-timestamp/-signature`, retries ~3 days (K-63) | GitHub spec | **Holds.** The example schedule totals about 75 h. |
| 8 | Haiku 5.5 costs $0.10/$0.50 per MTok; extraction ≈ $0.00035 per answer (K-29, K-73) | claude-api skill (models cached 3 Nov 2026) | **Price holds** for prompts up to 100K tokens. The per-answer estimate looks incomplete: Haiku 5.5 thinks by default (effort `medium`), and thinking tokens are billed as output. Set effort `low` or disable thinking (allowed only at effort `high` or below), then measure. |
| 9 | "H41 passes by luck 66% at a 5% true rate" (K-27, K-44) | Binomial: P(X≤1 \| n=24, p=0.05) | **Holds** (0.661) |
| 10 | Defamation Act 2013 s.5 as protection for republished AI output (K-85) | legislation.gov.uk s.5(2) | **Does not hold as a defence.** s.5 protects a website operator over a statement it did **not** post. We generate, choose and publish the AI quote ourselves, so s.5 almost certainly does not apply. Treat quotes as our own publication. |
| 11 | DUAA: most of Part 5 in force 5 Feb 2026; PECR fines raised to UK GDPR level (K-49, K-51) | gov.uk DUAA commencement page (updated 12 Oct 2026) | **5 Feb 2026 holds.** The PECR fine level is not on that page (the team marked it "not verified", correctly). **New:** the same page says the ICO was abolished and its functions moved to the **Information Commission** from 30 Sep 2026. Our documents still say "ICO fee" and "ICO". |
| 12 | 81 BIDs in London, nla.london 4 Sep 2026 (K-70) | Search 2 Dec 2026 | **Holds, weak.** The only source is a guest article on NLA; the GLA page says "over 70". Quote it as "over 70 (GLA)". |

Claims that do not hold or need restating: #3 (citation and wording), #8 (cost estimate incomplete), #10 (the defence does not apply), #11 (the regulator's name).

## 3. Cross-cutting findings

**Statistics**
- **Fractions need n beside them.** K-7, K-9, K-78 and K-80 make this possible. No public number should ship before K-7 (failed answers excluded) and K-80 (the guard) exist.
- **Series breaks.** Each of these changes the series and must be marked on charts, and never joined across the break:
  - the model swap (K-8);
  - search on/off (K-12);
  - Monday/Thursday sampling (K-17);
  - auto-pause (K-18);
  - batch runs (K-71);
  - re-extraction (K-73);
  - deduplication merges (K-74).
- **Before/after products (K-26, K-30, K-44, K-53) are the riskiest honesty point.** At a 5% true rate, "≤1 wrong of 24" passes 66% of the time by luck. Ship only with all four:
  - a baseline of at least 12 of 24;
  - a control fact;
  - the same served model;
  - wording that says "on these N answers".
- **Multiple comparisons.** 17 landmarks × 5 models × months will always produce a striking cell. The monthly "findings" (K-79, K-92, K-93) need a rule written before the data (K-97), or they are noise.
- **Echo vs knowledge.** Only `kind:'neutral'` facts (K-22) measure what a model already knows, and even then the place name primes the model. If web search is on (still not verified, K-12), the answer measures "search plus retell", not memory. Every fact result must state both.
- **Auto-verdicts (K-29) and owner marks (K-28) are not measurements of truth.** Publish an error rate, or keep them internal.

**Law and terms**
- **Regulator name.** Use "Information Commission (formerly ICO)" in the privacy notice. Check whether the registration fee is unchanged (not verified).
- **Personal data in orders.** These fields are personal data under UK GDPR: buyer e-mail, a sole trader's business name, phone and postcode. Before the first payment on 5 Dec, the 5 Dec street plan (K-36) needs a privacy notice URL, a lawful basis (contract) and a stated retention period.
- **International transfers.** Client facts sent to US model providers are restricted transfers. K-48 lists processors but not the transfer mechanism (IDTA or UK Extension; not verified per provider). Lawyer.
- **PECR.** E-mail to sole traders is marketing unless it is purely transactional (K-49 to K-55). "Recheck due" (K-51) and the free-tier digest (K-52) are marketing. Under PECR the sender who instigates a message is responsible, so referral codes (K-55) are fine only if we never send to the neighbour.
- **Browser storage.** Under PECR, `localStorage` and `sessionStorage` count as storage just like cookies. K-89 must generate `view_id` without storing it, which also keeps the contract rule "nothing stored in the browser but air_jwt".
- **Publishing AI output.** Showing AI output publicly (K-40, K-78, K-84, K-85, K-95, K-96) is our own publication, both under defamation law and under provider terms. K-84's gate must run before any public text, and the lawyer must read xAI, DeepSeek and Gemini terms (not verified).
- **Google.** Store place IDs only (K-36, K-39, K-68). GBP verdicts need Google's approval and its storage rules.

## 4. Scores per idea

Ideas marked **L** need a lawyer before they ship.

| Id | Score | Main risk | Fix |
|---|---|---|---|
| K-1 | 7 | Count next to "AI named 3"; excluded types not stated; gov.uk citation | §1 fixes 1–4 |
| K-2 | 7 | MSOA ≠ nearby; rounded to 5; Nomis licence | Label "area, rounded"; check the licence |
| K-3 | 4 | "K of N" reads as "AI ignores most"; match error unmeasured | Only after K-99 measures the error; no "of N" in headlines |
| K-4 | 9 | — | Ship first |
| K-5 | 9 | — | — |
| K-6 | 8 | London `user_location` changes answers | State the location in the method |
| K-7 | 9 | — | Precondition for every fraction |
| K-8 | 8 | Overlap nights make two series | Never join them; label the break |
| K-9 | 8 | — | — |
| K-10 | 8 | Prices change | Date every price row |
| K-11 | 8 | Partial runs | Flag `stopped_cap` in counts |
| K-12 | 8 | Search on → attribution duty | Run the audit before any wording |
| K-13 | 9 | — | — |
| K-14 | 9 | — | — |
| K-15 | 8 | — | — |
| K-16 | 8 | — | — |
| K-17 | 6 | Halves n; day-of-week effects; series break | Mark the change date; show n |
| K-18 | 6 | Gaps driven by views = selection bias | Never auto-pause public landmarks |
| K-19 | 9 | — | — |
| K-20 | 7 | Answer texts in a file | Owner only; the hand report keeps denominators |
| K-21 | 7 | Stripe customer data | Hash; counts, not percentages |
| K-22 | 7 | Name primes the model; search confounds | Say both on every result; owner §6.5 |
| K-23 | 6 | Access answers are a safety risk; 12 vs 48 units | Access rows internal only; both denominators |
| K-24 | 9 | — | Default internal |
| K-25 | 8 | Soft delete vs erasure | Hard-delete on an erasure request |
| K-26 | 7 | Model change voids a round | `model_changed` blocks comparison |
| K-27 | 8 | 2 repeats is still small | Report X of Y |
| K-28 | 6 | Client marks reused as an eval set (purpose limitation) **L** | Notice + opt-in; retention |
| K-29 | 6 | Auto verdicts; thinking cost | Hand-check 100; publish the error rate; effort `low` |
| K-30 | 7 | Auto verdicts mixed in | Label `verdict_source` |
| K-31 | 7 | Quote ≠ AI read it | Own site only, with owner consent; robots.txt |
| K-32 | 9 | — | — |
| K-33 | 7 | Implied effect on assistants | "No promise" in UI and sales copy |
| K-34 | 6 | Branch comparison reads as ranking | No ordering; per-branch n |
| K-35 | 8 | — | — |
| K-36 | 6 | Personal data (sole trader name, e-mail) before a privacy notice exists | Privacy notice and retention live by 5 Dec; Information Commission fee |
| K-37 | 8 | — | Preferred minimal variant |
| K-38 | 7 | Consumer buyers (reg 37) | Keep the B2B tick and refund rule |
| K-39 | 6 | Phone, e-mail, hours; deletion promise | Ship the deletion job with the form; privacy notice |
| K-40 | 6 | Public link to AI text; named competitors; terms **L** | Revocable, noindex; citations; K-84 gate |
| K-41 | 6 | Small n per question × model | Counts with n, no percentages |
| K-42 | 7 | Cited ≠ cause | Say so beside the list |
| K-43 | 5 | Refund if no errors = incentive to find errors | Verdicts by a rule fixed in advance, confirmed blind |
| K-44 | 5 | Luck; regression to the mean | Baseline ≥12/24, control fact, same model |
| K-45 | 5 | 6 answers → any "not named" verdict misleads; PECR | "Sample, not a verdict"; no marketing without consent |
| K-46 | 7 | — | — |
| K-47 | 7 | Periods unapproved **L** | Lawyer signs the policy table |
| K-48 | 7 | No transfer mechanism listed **L** | Add IDTA/Extension per provider |
| K-49 | 7 | Regulator renamed; guidance under review | Date consent text versions |
| K-50 | 8 | Officers' personal data | Store number and status only |
| K-51 | 6 | d30 "recheck due" is marketing | Consent or soft opt-in; opt-out in every message |
| K-52 | 6 | Noise read as growth | Keep the "no confident change" rule; consent |
| K-53 | 6 | Bill and model change | Cap; same-model comparisons only |
| K-54 | 5 | Mail scanners prefetch GET links and cast verdicts | GET shows a confirm page; POST writes |
| K-55 | 5 | PECR instigation; reward incentive | We never send; reward not tied to reviews |
| K-56 | 5 | Self-selected survey; self-report | "Of those who answered"; cells <5 withheld |
| K-57 | 9 | — | — |
| K-58 | 9 | — | — |
| K-59 | 5 | Controller/processor roles **L** | DPA terms; consent log |
| K-60 | 9 | — | — |
| K-61 | 9 | — | — |
| K-62 | 8 | — | Company scoping test |
| K-63 | 8 | SSRF | Reuse K-32 |
| K-64 | 8 | — | — |
| K-65 | 5 | Data in third-party assistants; prompt injection **L** | Numbers only, with notes; lawyer |
| K-66 | 5 | Token theft **L** | After K-65 proves its worth |
| K-67 | 7 | Erasure scope **L** | — |
| K-68 | 4 | Google approval and storage rules **L** | Apply first; verdicts only |
| K-69 | 8 | — | — |
| K-70 | 4 | Neighbour comparison; possible competitor information exchange (not verified) **L** | Aggregate from ≥10; competition-law check |
| K-71 | 7 | Batch vs live is a method change | Label the run kind |
| K-72 | 9 | — | — |
| K-73 | 6 | Re-extraction rewrites history | Versioned; dated note |
| K-74 | 6 | Merges move counts | Human confirm; data_rev bump |
| K-75 | 9 | — | — |
| K-76 | 8 | PECR proof | Keep the no-cookie spec in CI |
| K-77 | 9 | — | — |
| K-78 | 5 | Public counts of named businesses read as a league table | Only behind K-80; alphabetical; n; small_sample |
| K-79 | 8 | Findings unapproved | Empty until approved |
| K-80 | 8 | — | Build before any public file |
| K-81 | 5 | Wrong public pins | Publish only after the 300-row two-person sample |
| K-82 | 6 | Model judges "negative" | Internal; never publish negatives with names |
| K-83 | 6 | False negatives **L** | Withhold text by default |
| K-84 | 6 | Provider terms unverified **L** | Fill `terms_checked_on` per provider |
| K-85 | 4 | s.5 does not protect our own posts **L** | Treat as our publication; lawyer-designed process |
| K-86 | 8 | — | — |
| K-87 | 4 | "Gems" and "magnets" are evaluative labels | Neutral names; no per-place labels |
| K-88 | 5 | Personal data in requests **L** | Privacy notice; postcode not stored |
| K-89 | 5 | Storage of `view_id` = PECR | Generate per page view, never stored |
| K-90 | 4 | Gameable; reads as popularity | Show "requests", not a ranking; or drop |
| K-91 | 6 | Lone numbers travel without method | n and method on every card |
| K-92 | 4 | "Index" implies a measured composite; noise | Rename; pre-registered rule |
| K-93 | 4 | Small n; invites borough comparison | Wait for coverage; no comparisons |
| K-94 | 8 | — | — |
| K-95 | 6 | Licence of derived data **L** | Settle the licence; no text |
| K-96 | 5 | Ranking reading; terms **L** | After K-80 and K-95 |
| K-97 | 8 | — | Good practice |
| K-98 | 9 | — | — |
| K-99 | 7 | — | Never say "invented" |
| K-100 | 4 | Wrong accessibility "yes" is a safety harm | Partner (DDPO) ethics review; internal only |
| K-101 | 4 | Mentions ≠ visits; policy misuse | Don't pitch as a levy baseline |
| K-102 | 5 | Provider terms; data sharing agreement **L** | Agreement before access |
| K-103 | 7 | Vanity metrics | Counts with definitions |
| K-104 | 3 | Vulnerable users; wrong addresses | Only with a charity and ethics review |
| K-105 | 5 | 3.5 weeks over Christmas; small n | Say it in the submission; no generalising |

## 5. Not verified by this jury

- Whether web search is on in nightly runs.
- Provider terms for xAI, DeepSeek and Gemini.
- Whether the registration fee is unchanged under the Information Commission.
- The transfer mechanism for each provider.
- Competition-law exposure of BID groups.
- The PECR fine level after the DUAA.
- The real Haiku extraction cost.
