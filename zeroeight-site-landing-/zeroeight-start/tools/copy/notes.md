# Guest surveys page – copy notes

## The one idea

**Guests answer in 30 seconds. You act this week.**

Every block tells the same three-beat story: guests tap through a 30-second survey → you see what to fix, who to thank and where guests come from (including AI) → you do one thing about it this week.

- Hero: "Hear from guests. Act this week." + "See what to fix, who to thank and who found you through AI."
- Steps: set up with you → guests answer in 30 seconds → you act this week.
- "You get" card: each step names one concrete thing the owner gets. Its metric label is the name of the matching dashboard block or KPI ("Where guests come from", "What guests love", "What to fix", "Who guests praise", "Average rating", "NPS"), so the builder points straight down to the dashboard.
- Dashboard: each "why" line names a decision the owner makes (where to spend, what to fix this week, who to thank, which day to look into).

## Main choices

1. **Short hero.** Six-word title and one line with three outcomes. "30 seconds" moved to step 2 so the hero stays under five seconds to read.
2. **Survey questions stay neutral and short** (all under 45 characters; the longest is 43). Only three changed:
   - "What could we do better?" → "What one thing would make it better?" The 3-star path no longer asks the same thing twice, and it matches the café A/B winner in cases.json.
   - "What went wrong?" → "Sorry to hear that. What went wrong?" This is warmer for a 1–2 rating without leading the guest.
   - NPS: "How likely are you to recommend us to a friend?" (47 characters) → "How likely are you to recommend us?" This is still the standard NPS wording.
   - The hero art cards in surveys.html still match: "How did you find us?", "How was everything today?", "What did you like most?" and the answer options are unchanged.
3. **No review gating.** The Google review link appears for every guest or for none (the engine already does this). The "You get" line for the last step says "for every guest". The call-back line now reads "only if they say yes" instead of "before a bad review", which sounded like heading off reviews. That matters under the CMA's fake-reviews rules (DMCC Act 2024).
4. **No promises.** "One fix a week lifts the score" → "Pick one thing to fix this week". "Smarter every week" → "Better questions each week – we suggest changes, you approve every one". Alerts are "straight away", not "while the guest is still there".
5. **Clear dashboard label.** "{brand} · an example with made-up numbers". The NPS KPI subline now explains the scale ("scale −100 to +100") instead of "would recommend you", which read like a percentage.
6. **The rating block is now "Rating over time".** The engine always uses `dash.blocks[4][0]`, and in the 30-day view it shows Week 1–4, so "Rating by day" would be wrong there.
7. **Labels match across the page.** "Thank-you screen" (panel) = "Thank you" (flow). "Team question"/"NPS question" form a pair. "Why that score" replaces the vague "Follow-up". "Not quite right" (owner card) matches the 3-star question. "Somewhere else" is used in both the survey and the dashboard.
8. **Strings the engine relies on are unchanged.** The engine branches on `survey.found[1]` (the AI option) and `survey.contact.yes`. I kept both exactly as they were to avoid surprises, although the engine now reads them from the copy, so changing them would also be safe.

## Example data (café, made-up, deliberately conservative)

| | Week | 30 days |
|---|---|---|
| Answers | 52 | 221 |
| Average rating | 4.5 | 4.5 |
| NPS mix (promoters / passives / detractors) | 60 / 29 / 11 → **+48** | 57 / 31 / 12 → **+45** |
| Channels (Google / AI / friend / Instagram / somewhere else) | 31 / 7 / 24 / 15 / 23 → AI shows as **8%** | 33 / 6 / 23 / 14 / 24 → **6%** |
| Rating by day / week | Mon–Sun 4.6, 4.5, 4.6, 4.5, 4.4, **4.2 (Sat brunch rush)**, 4.5 | 4.4, 4.6, 4.5, 4.5 |

- **Answers – 52 a week (down from 128).** Assumption: a busy independent café takes about 2,000–2,500 payments a week, and a short QR survey gets about 2–2.5% of guests to answer. Receipt surveys are often under 1% (GfK). I found no solid independent figure for QR surveys in venues, so this is a judgement call, kept on the low side. 30 days = 52 × 30 ÷ 7 ≈ 221.
- **NPS +45 to +48.** Surveys answered in the venue straight after the visit average about +60, against about +45 the next day (Savanta / BrandVue). Big coffee-shop brands score about +15 when people are asked generally, not on the spot. A good independent asking in the venue fits at the lower end of the in-venue range.
- **AI share 6–8%.** 19% of UK consumers use AI tools to plan a pub, bar or restaurant visit (Zonal / NIQ, Oct 2026). 26% use AI to learn more about a venue (CGA by NIQ / Reputation, Aug 2025). "How did you find us?" asks how guests first heard of you, and cafés get a lot of passing trade. Many people use AI to check a place, not to find it. So AI's share of first discovery should be well below 19–26%. It is visible but modest.
- **Rating 4.5:** no published source. It is a typical level for a well-run independent, kept below the old 4.6.

## Sources

- Savanta, "Why context is everything when interpreting NPS" (BrandVue Eating Out data, 2019): https://savanta.com/knowledge-centre/view/context-interpreting-nps/
- Research Live / GfK, "Till receipt surveys get a reality check" (2013), receipt survey response under 1%: https://www.research-live.com/article/features/till-receipt-surveys-get-a-reality-check/id/4009015
- Zonal with NIQ, GO Technology Report (Oct 2026), 19% use AI tools to plan a visit, 5,000+ GB consumers: https://nielseniq.com/global/en/insights/report/2026/nearly-a-fifth-of-consumers-use-ai-tools-to-plan-a-visit-to-a-pub-bar-or-restaurant/
- CGA by NIQ and Reputation (Aug 2025, 755 GB consumers), 26% use AI to learn about a venue vs 27% Google Maps, 32% social: https://reputation.com/resources/press/cga-reputation-study-reveals-ai-and-economic-pressures-driving-new-uk-consumer-habits-in-hospitality
- Not verified (search summaries only, not used in the numbers): Brew "Pints & Profits" (June 2026), 14% of UK adults have used AI to find pubs or restaurants; vendor blogs citing 5–30% general survey response rates.

## For the owner to decide

1. **Add a "Walking past" answer for cafés?** For a café it is often the biggest way people find you, and today it is hidden in "Somewhere else" (23% in the example). The flow is fixed, so this is your call.
2. **Scale the counts in cases.json.** Likes, issues and praise were sized for about 128 answers a week. With 52, "Who guests praise" (14 + 9 + 11 + 6 = 40 names from 52 answers) looks too high. I suggest roughly halving those counts for all four businesses.
3. **"AI reads it too"** (What guests love). It is broadly true, since AI assistants read websites and reviews, and it links to the AI-visibility service. Drop it if you want zero claims about AI.
4. **"Your QR code" in step 1.** Confirm that we supply the QR code (and whether we print it).
5. **Live surveys collect phone or email** at the call-back step, so the real version needs a short privacy line (UK GDPR). This is not needed in the demo.
6. **Text still hard-coded in the engine** (not in the inventory): "Yes"/"No" and "of 5"/"of 10 – promoter" on the owner card, "incl. N just now", day names, "Week 1–4", link names, opening hours. Also `dash.kpis[2][1]` is not used: the engine shows the tab name ("this week" / "last 30 days") instead.
