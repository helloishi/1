# Known Client Lists

All names below appear in public sources — vendor case-study pages, press
releases or trade coverage. `[VERIFIED]` unless marked otherwise.

Lists are **incomplete**: most vendor sites were unreachable from the research
environment, so these were assembled from search results.

## Nory — 14 named

| Client | Note |
|---|---|
| Black Sheep Coffee | 130+ sites, UK + US. Flagship case |
| Jamie Oliver Group | |
| Azzurri Group | ASK Italian, Zizzi, Coco di Mama |
| Dave's Hot Chicken | UK & Ireland |
| Boston Tea Party | café chain |
| Buns From Home | bakeries, London |
| Roasting Plant Coffee | labour and payroll case |
| CUPP | bubble tea, waste case |
| Griolladh | 22 -> 29 sites in two years, targeting 100 |
| Pizzarova | Bristol, one Land Rover oven -> 5 sites |
| Barge East | floating restaurant, London. −10% labour cost |
| Tasty African Food | |
| With Love, Always | US, 2026 launch |
| Singas Pizza (OM Hospitality) | US, 2026 launch |

## 125 Data & Insights / Feed It Back — 9 named

| Client | Scale |
|---|---|
| Bill's Restaurants | Flagship. EBITDA doubled vs 2022, OrderPay integration |
| Giggling Squid | 53 sites |
| The Oakman Group | 35 sites |
| Arc Inspirations | 17 venues, 3 brands |
| Wildwood Restaurants | +27% Google reviews |
| Anglian Country Inns | 10 sites |
| The Aspers Group | 4 UK casinos |
| Applegreen | forecourt + roadside foodservice (IE/UK) |
| Mission Mars | Rudy's Pizza, Albert's Schloss — #1 in cohort on their NPS tracker |

## HGEM — 15 named

wagamama · PizzaExpress · Peach Pubs (~20-year relationship) · Dishoom ·
**Star Pubs & Bars** (Heineken, 2,700 sites, signed 2019) · BrewDog ·
Pret A Manger · Nando's · Travelodge · Byron · Comptoir Group ·
GuestHouse Hotels · Farmer J · Jerk Junction · London Shuffle Club

## Feefo — named in vendor material `[VENDOR]`

Kia · BA Holidays · Saga Group · Expedia · Currys PC World

## How to complete these lists

The sitemap trick gets the full set in one command — case-study pages almost
always live on their own path:

```bash
curl -s https://www.hgem.com/sitemap.xml | grep -oE '<loc>[^<]+</loc>' \
  | grep -E 'our-clients|case-stud|success-story'

curl -s https://125insights.com/sitemap.xml | grep -oE '<loc>[^<]+</loc>' \
  | grep -E 'case-stud|customer'

curl -s https://www.nory.ai/sitemap.xml | grep -oE '<loc>[^<]+</loc>' \
  | grep -E 'success-stor|case-stud|customer'
```

The client name is usually in the URL itself (`/our-clients/peach-pubs`).

Other routes: logo-wall `alt` attributes on the homepage; Wayback Machine (old
client pages often list **more** logos than current ones); integration partners'
sites (they name clients the vendor does not); G2 / Capterra / FeaturedCustomers
reviews; job ads that name the system in the requirements.
