# AI-visibility dashboards: what we took for the MVP and what waits

Researched 19 services, Oct 2026: Profound, Peec AI, Otterly.AI, Scrunch, Rankscale, Trakkr, Semrush AI Toolkit, Ahrefs Brand Radar, Visaible, Lighthouse, The Hotels Network, Triptease/HotelGEOChecker, MARA, Prostay, TrustYou, Revinate, GuestRevu, Shiji ReviewPro.

## Main finding

Analyst tools (Profound, Peec, Otterly, Scrunch, Ahrefs, Semrush) lead with percentages, share of voice, trends and competitors. That suits marketers. The hotel-owner tools closest to us (HotelGEOChecker by Triptease, Visaible, MARA) answer one question: "Is my hotel named?" They give a plain status and a quote as proof.

HotelGEOChecker comes closest to our results screen: one block per AI assistant, the status "Mentioned / Didn't mention", and a short quote.

What works for a first-time, non-technical owner:
1. **Each metric is phrased as the owner's question.** Rankscale: "Is my brand named in answers?" Visaible: "Is your hotel in the AI answer?" Our spec already does this ("Your hotel was named in 9 answers").
2. **The quote is the proof.** Owners trust a sentence more than a score.
3. **Status before score**: the number comes second.
4. **AI assistants appear in the same order in every block**, so the eye can scan down one assistant.
5. **They say how long it takes and that the page can be closed.** We do this too.
6. **They are honest about limits.** Ahrefs says "potential visibility". We say "Answers are what AI assistants said at the time of this check".

## Applied in the MVP (no new texts, no new data)

- In the three summary lines, only the figure is bold. The text is exactly as in the spec.
- In the answer rows, "recommended" has the strongest weight and "no answer" is grey. "No answer" means we couldn't collect an answer, not that the hotel is invisible.
- Positions use tabular figures. Only mentioned and recommended rows have a dotted underline and can be opened.
- AI assistants appear in the order the backend sends them, the same in every block.
- A hairline rule separates "not named" questions from the rest. The spec has no second heading, and we don't invent one.

## After the MVP (each needs a spec change)

| # | Idea | Who does it | Why |
|---|---|---|---|
| 1 | Show the quote without a tap, also for answers that don't name the hotel ("what AI said instead") | HotelGEOChecker, Peec | The strongest proof, and it shows the gap |
| 2 | Hotels named instead of yours, per question | MARA, Lighthouse, Profound | The owner's natural next question. Today the spec forbids comparison and the API has no such field |
| 3 | One line per AI assistant: "ChatGPT named you in 4 of 12" | HotelGEOChecker, Semrush | Owners think "which AI" |
| 4 | Tone, and which features AI mentions | Visaible, Lighthouse, Peec | Needs a new extraction step |
| 5 | Which sources AI used: own website vs OTAs | Lighthouse, Otterly | Commissions matter to independent hotels |
| 6 | Check history and change, with "small changes are noise" | Rankscale, Peec | Right now you can't see whether a re-run changed anything |
| 7 | A short fix list | Visaible, MARA | The spec forbids it in the MVP |
| 8 | Results by email / weekly summary | HotelGEOChecker, TrustYou | Fits "You can close this page" |
| 9 | One score or tier | Semrush, TrustYou, ReviewPro | Only once there is history, since a single check is noisy |
| 10 | Results by traveller type | Visaible | Can be built on question segments |

Not found or not verified: Prostay (site unavailable). The Hotels Network and Triptease (apart from HotelGEOChecker) have no visibility dashboards.
