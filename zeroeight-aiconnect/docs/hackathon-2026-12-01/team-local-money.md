# Team local-money: notes (themes 1, 4, 5, 16)
Night of 30 Nov – 1 Dec 2026. Prices and pages seen 30 Nov 2026 unless dated otherwise. "Est." = our estimate. "NV" = not verified.

## 0. Four things to know first
1. **The £29 report collides with the free check.** The site today gives 12 questions x 2 runs x 2 assistants = 48 answers, read by hand, in 2 working days, for £0. A £29 report cannot sell next to it. Split: free = a small live taste; £29 = today's free check, reshaped, plus site-check and the facts check. The 48-answer check stays free only for pilot hotels and BID/borough partner places.
2. **A score alone is already free or under £10.** BrightLocal gives a free PDF (one engine, up to 5 prompts). An Apify listing sells $1.99 / $9.99 reports and shows 1 total user. A £9.99 audit (seen in search results only). So: sell wrong facts + exact place to fix + paste-ready text + a person who read it. The £20–£99 gap is nearly empty in what we found.
3. **The Google link may identify the venue, nothing more.** See idea 1.
4. **Gemini API with Google Search grounding stays out of any paid report**: the terms ban reselling, analysing or storing grounded results and showing them to anyone but the person who asked.

## 1. Idea 1 in full: "Venue Report, £29"
### Promise
"Send the Google Maps link of your place. In 2 working days you get one PDF: what ChatGPT and Claude tell customers about you, what is wrong, and three fixes ready to paste." No rank promised.

### Contents (6–8 pages)
1. One-sentence verdict and three fractions: named in X of 32 answers; first named in Y of 32; wrong facts in Z of 8 fact answers.
2. Questions: 8 customer questions without the name (2 area + type, 2 landmark/station, 2 occasion, 1 visitor language, 1 seasonal) x 2 runs x 2 assistants = 32. Plus 2 questions with the name (hours/booking; what is it known for/diet/access) x 2 x 2 = 8. Total 40.
3. Who is named instead, with the reason quoted from the answers (AI check: competitors, why_because).
4. Fact table: what you told us | your site | what each assistant said | quote + date + source | Correct/Wrong/Not stated (AI check facts of contract 1.7.1 + site-check).
5. Can AI read your site: the site-check checks 1–5 in one table (OK / Partly / Problem / Not checked), top 3 findings.
6. Sources the assistants cited: your site / maps / OTA / guides, clickable.
7. Three fixes, each: where, why, text to paste, 10 minutes.
8. All 40 answers word for word with model, date and clickable sources. "What we did not check."
Rules: under 24 answers we do not compare two assistants (16 each): "not enough answers yet". No score. API answers may differ from the app; say so.

### Automatic / by hand
| Step | How | Time first 10 | Target |
|---|---|---|---|
| Order, payment, facts form | Payment link -> form | 0 | 0 |
| Create place, offer, questions | hand from category template | 15 min | 5 |
| 40 answers | script over provider APIs (does not wait for the Claude production bug) | 5 | 1 |
| site-check run | existing tool, up to 300 s soft limit | 5 | 2 |
| Fact table | machine draft, hand check | 20 | 7 |
| Three fixes | machine draft, hand edit | 30 | 10 |
| PDF and email | template | 15 | 5 |
| Total | | 90 min | 30 min |

### Cost (est.)
Assumptions: 2 web searches, 15,000 input tokens and 700 output tokens per answer, gpt-6.2-sol / Sonnet 5.5, both $2 in / $10 out per 1M; search $10 per 1,000 calls at both.
- One answer = $0.020 + $0.030 + $0.007 = $0.057. 40 answers = $2.28.
- Draft: 120k in + 8k out = $0.24 + $0.08 = $0.32. Total $2.60; at an assumed $1.30 = £1 (rate NV) = £2.00. With 50% reserve = **£3.00**.
- Stripe standard UK card: 1.5% x £29 + 20p = **£0.64** (premium UK card 2.8% + 20p = £1.01). On a refund the fee is reportedly kept (third-party source).
- If VAT-registered and £29 includes VAT: £24.17 - 0.64 - 3.00 = **£20.53**. Not registered: £29 - 0.64 - 3.00 = **£25.36**. VAT status: owner must confirm (site prices say "+ VAT"; threshold £90,000 unchanged after the 28 Oct 2026 Budget).
- Per hour: 90 min -> £13.70–£16.90; 30 min -> £41–£51. So cap at 2 reports a day until it takes 30 min.
- 100 reports = about £2,050–£2,540 before time. Not a business alone; the business is the next step. Assumption to test: 10 of 100 take the £79 plan = £790 + VAT a month.

### Price test
£29 incl. VAT on the page. First 20 orders: "founding price £19" for a permission to show the report anonymised. Do not go to £9.99 — machine reports live there. A/B later £39.

### Legal way to use the link
- Allowed plan: the customer pastes the link; a person opens it to see which branch; the report uses **facts typed by the owner** (form: name, address, phone, hours incl. 24–26, 31 Dec and 1 Jan, booking link, 3 claims), the owner's own site, FSA open data. Optional: the owner's own screenshot of their profile.
- Place IDs may be stored indefinitely. Places content: no copying/saving of names, addresses, reviews; no caching (coordinates max 30 days); no content created from it; never with a non-Google map; not in a directory or advertising product. So Places text never goes in a PDF and never on our MapLibre map.
- If later we want "confirm it's you": live Place Details on a page with the Google logo, shown not stored; Pro tier 5,000 free a month then $17/1,000.
- Business Profile API: needs approval (review stated within 14 days), owner's consent, stored content max 30 days. Not for the first month.
- OpenAI and Anthropic web-search answers: show the sources as clickable links. No Gemini grounding.
- Fact check is not a claim by us: "Assistant X said this on date Y"; never "your rival is worse".

### Payment in the UK
Stripe Payment Link from the landing: cards and wallets, 1.5% + 20p; custom text fields up to 255 characters -> "Google Maps link" and "Website". Stripe warns not to collect personal data in custom fields -> email comes from checkout, facts from a form after payment. Checkbox "I am buying for my business". In the Consumer Contracts Regulations a consumer is an individual acting wholly or mainly outside their trade, so a venue purchase is outside; still give everyone a 14-day refund, so the question never matters. Receipt/VAT invoice automatic. Privacy notice link. No card details touch our server.

### Guarantee
"Not useful? Reply within 14 days, full refund, keep the report. Nothing to fix? We say so on page 1 and refund you." Cost if 15% refund (assumption): 0.15 x £29 = £4.35 a report.

### After the report
Day 0 PDF + £29 credited to the first month if they join within 14 days. Day 30: re-check for £15 (same 10 questions; API £3). Plans: Check £79 + VAT already exists. Missing step: **Watch, £19 + VAT a month**: same 10 questions monthly, one email, one fix, no person. Card comparison: BrightLocal from $31/mo yearly or $41 monthly; Otterly Lite $29 (search results).

### Market
BrightLocal free PDF; Apify $1.99/$9.99 (1 total user); AI Audit £9.99 (search result, page 403); Upwork $10/25/40 and Fiverr up to $50 (search); ProfileTidy £99, 24 h, no performance guarantee, no AI; Zanet £199; Whito £497 with 14-day refund (search result, page now 404); Novi Digital £1,500; agencies £2,000–8,000 (search). Squarespace and Wix put an AI visibility screen in the site builder -> a bare tracker will be free.

### Kill rule
Within 21 days: fewer than 8 paid from 300 landing visits or 40 in-person talks -> stop selling alone, keep as a step inside partner packs.

## 2. Other ideas (short; the full cards are in the structured result)
2. Wrong-Fact Fix Pack £49. 3. Christmas Hours Check £20 (until 18 Dec). 4. New-Opening Pack £99. 5. Partner Pack for web designers, accountants. 6. BID "How AI sees your street" session £750. 7. Free AI clinic through Grow London Local and libraries. 8. Hotel "Who gets the booking?" £149. 9. Clinic and dentist trust check £149. 10. "Is my place here?" free answer on the map. 11. Counter Check on Small Business Saturday. 12. "Did AI send you?" card. 13. Ten-branch check £390. 14. Can an agent book you? £39 (bold).

Dropped: AI badge for the window (sounds like a ranking); "pay to be asked about" on the map (sells a place); review-request packs tied to reward (law); Gemini report (terms); call campaign to all London cafes (TPS/CTPS cost, weak fit); ad management in ChatGPT as a £20 product (UK self-serve gradual, narrow categories).

## 3. Points for the owner to fix before taking cards
- Landing charts 15% -> 55%, 30 -> 90 guests are labelled "Example"; on a page that takes money I would remove the guest numbers: we have no measured case. (ASA rule not verified tonight.)
- "£200 a month of ChatGPT ads so ads run from month one": a search result says OpenAI's help page lists a minimum daily budget of 15 GBP (captured by one agency 8 Oct 2026; page not opened). £15 x 30 = £450; £200 would last about 13 days. Check before selling.
- Claude gives no answers on production: until fixed, reports must come from a separate script or say "ChatGPT only" with smaller fractions.

## 4. Sources
Google terms https://cloud.google.com/maps-platform/terms (3.2.3; last modified 26 Aug 2026); service terms https://cloud.google.com/maps-platform/terms/maps-service-terms (s.15; 24 Nov 2026); https://developers.google.com/maps/documentation/places/web-service/policies; prices https://developers.google.com/maps/billing-and-pricing/pricing; Business Profile https://developers.google.com/my-business/content/policies
API prices https://developers.openai.com/api/docs/pricing ; https://platform.claude.com/docs/en/about-claude/pricing
Citations https://developers.openai.com/api/docs/guides/tools-web-search ; https://platform.claude.com/docs/en/agents-and-tools/tool-use/web-search-tool ; Gemini https://ai.google.dev/gemini-api/terms
Stripe https://stripe.com/gb/pricing ; https://docs.stripe.com/payment-links/customize
Law https://www.legislation.gov.uk/uksi/2013/3134/regulation/4 ; ICO https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/business-to-business-marketing/
Demand https://www.restaurantonline.co.uk/Article/2026/10/08/almost-one-in-five-consumers-use-ai-to-plan-pub-bar-and-restaurant-visits/ ; https://www.yext.com/blog/how-uk-consumers-navigate-local-search-in-age-of-ai
Errors https://itbrief.co.uk/story/london-smes-suffer-ai-misinformation-in-search-tests ; https://www.searchenginejournal.com/ai-answers-about-your-locations-are-often-wrong-check-before-customers-do/582205 ; https://www.frommers.com/tips/news/ai-hallucinates-crucial-travel-info-wrong-mistakes-like-this-can-be-dangerous-to-a-business/ ; https://whito.co.uk/dentists/ai-dentist-recommendations-uk/
Offers https://www.brightlocal.com/free-local-seo-tools/local-ai-visibility-checker/ ; https://www.brightlocal.com/pricing/ ; https://apify.com/moonlings/local-business-competitor-analysis ; https://profiletidy.pages.dev/ ; https://zanet.co.uk/?p=4523 ; https://novi.digital/ai-search-visibility-audit/ ; https://www.squarespace.com/blog/ai-search-for-business-owners
Channels https://smallbusinesssaturdayuk.com/ ; https://www.growlondonlocal.london/serviceprovider/ ; https://betterbankside.co.uk/events/8-jan-marketing-breakfast/ ; https://a.storyblok.com/f/102007/x/ec83d6c6a3/digital-and-ai-adoption-among-uk-smes.pdf ; https://www.newham.gov.uk/downloads/file/11289/food-premises-register
Hotels https://www.hospitalitynet.org/opinion/4131422/five-london-hotels-capture-57-of-ai-recommendations-what-a-new-study-reveals-about-ai-travel-distribution ; https://www.revinate.com/blog/the-margin-uki-hotels-are-giving-away-to-otas/
