# Map data: sources and attribution

Written by `npm run geo:build` (scripts/geo). Do not edit by hand.

## Credit shown on the map

Bottom right, always visible, and in print (TZ §6, layer 9):

> Contains OS data © Crown copyright and database right 2026. Contains National Statistics data © Crown copyright and database right 2026.

All map data here is open data under the Open Government Licence v3.0, except the Europe view's country shapes: Natural Earth, public domain (see Sources).
No OpenStreetMap, Google, TfL or Wikidata data is used.

## Extra credits shown only while a layer is drawn (L-2c spec §5.4)

- `Contains DfT NaPTAN data` (Department for Transport) — while the stations layer (Display: Tube & rail) is drawn
- `Contains ORR data` (Office of Rail and Road) — while the stations layer (Display: Tube & rail) is drawn
- `© Natural England copyright` (Natural England) — while the walks layer (Display: Walks) is drawn
- `© Historic England 2026` (Historic England) — while the Places to know layer (Display: Places to know) is drawn
- `Contains GLA data, OS data © Crown copyright and database rights 2019, and FSA data (Open Government Licence v3.0)` (Greater London Authority) — while the town centres layer (Display: Town centres) is drawn

The Neighbourhood lines (borough-facts.json) name their own source and period in each line
(ONS, ORR, DCMS), so they add nothing to the credit on the map.

## Places to know (sights.geojson)

A short list we keep in the open: every row is listed below, with where its position comes from and
why it is included (DRAFT for owner review; the build reads it from `scripts/geo/sights/sights.csv`).
Not from AI answers. Inclusion reasons are external and checkable: "DCMS-sponsored" against the
DCMS museums and galleries table below; listing and park grades against the Historic England
registers (checked by the build); "Royal Park" against Schedule 1 of The Royal Parks and Other
Open Spaces Regulations 1997 (SI 1997/1639), legislation.gov.uk, read 30 Nov 2026: contains
public sector information licensed under the Open Government Licence v3.0.

- British Museum (museum) — Ordnance Survey OpenMap Local ImportantBuilding "British Museum"; reason: DCMS-sponsored
- National Gallery (museum) — Ordnance Survey OpenMap Local ImportantBuilding "The National Gallery"; reason: DCMS-sponsored
- National Portrait Gallery (museum) — Historic England list entry 1066285: "NATIONAL PORTRAIT GALLERY"; reason: DCMS-sponsored
- Tate Britain (museum) — Ordnance Survey OpenMap Local ImportantBuilding "Tate Britain"; reason: DCMS-sponsored
- Tate Modern (museum) — Ordnance Survey OpenMap Local ImportantBuilding "Tate Gallery of Modern Art"; reason: DCMS-sponsored
- V&A South Kensington (museum) — Ordnance Survey OpenMap Local ImportantBuilding "Victoria and Albert Museum"; reason: DCMS-sponsored
- Natural History Museum (museum) — Historic England list entry 1080675: "Natural History Museum, Front Lodge and Gates, Gatepiers and Railings"; reason: DCMS-sponsored
- Science Museum (museum) — placed by hand on Ordnance Survey data at -0.17472, 51.49756 (lon, lat): Not in OS ImportantBuilding and not listed: inner point of the OS OpenMap Local 2026-10 Building polygon at the Exhibition Road entrance (55,292 m2: one OS outline for the museum block); reason: DCMS-sponsored
- Young V&A (museum) — Ordnance Survey OpenMap Local ImportantBuilding "Victoria and Albert Museum of Childhood"; reason: DCMS-sponsored
- Museum of the Home (museum) — Ordnance Survey OpenMap Local ImportantBuilding "Geffrye Museum"; reason: DCMS-sponsored
- IWM London (museum) — Ordnance Survey OpenMap Local ImportantBuilding "Imperial War Museum"; reason: DCMS-sponsored
- Churchill War Rooms (museum) — Ordnance Survey OpenMap Local ImportantBuilding "Churchill War Rooms"; reason: DCMS-sponsored
- Wallace Collection (museum) — Ordnance Survey OpenMap Local ImportantBuilding "The Wallace Collection/Wallace Gallery"; reason: DCMS-sponsored
- Sir John Soane's Museum (museum) — Ordnance Survey OpenMap Local ImportantBuilding "Soane Museum"; reason: DCMS-sponsored
- National Maritime Museum (museum) — Historic England list entry 1211481: "NATIONAL MARITIME MUSEUM"; reason: DCMS-sponsored
- Royal Observatory Greenwich (museum) — Historic England list entry 1358976: "ROYAL OBSERVATORY FLAMSTEED HOUSE"; reason: DCMS-sponsored
- Cutty Sark (museum) — Historic England list entry 1079013: "CUTTY SARK"; reason: DCMS-sponsored
- Horniman Museum (museum) — Ordnance Survey OpenMap Local ImportantBuilding "Horniman Museum"; reason: DCMS-sponsored
- Tower of London (museum) — Historic England list entry 1260258: "THE WHITE TOWER"; reason: DCMS-sponsored
- V&A East (museum) — Ordnance Survey OpenMap Local ImportantBuilding "Victoria and Albert East"; reason: DCMS-sponsored
- London Transport Museum (museum) — Historic England list entry 1357360: "London Transport Museum"; reason: Listed Grade II
- Design Museum (museum) — Historic England list entry 1227441: "Commonwealth Institute"; reason: Listed Grade II*
- Somerset House (museum) — Historic England list entry 1237041: "SOMERSET HOUSE AND KING'S COLLEGE OLD BUILDING"; reason: Listed Grade I
- Royal Opera House (theatre) — Historic England list entry 1066392: "Royal Opera House"; reason: Listed Grade I
- Theatre Royal Drury Lane (theatre) — Historic England list entry 1357276: "THEATRE ROYAL DRURY LANE AND ATTACHED SIR AUGUSTUS HARRIS MEMORIAL DRINKING FOUNTAIN"; reason: Listed Grade I
- Theatre Royal Haymarket (theatre) — Historic England list entry 1066641: "THE HAYMARKET THEATRE (THEATRE ROYAL)"; reason: Listed Grade I
- Royal Albert Hall (theatre) — Historic England list entry 1217742: "Royal Albert Hall"; reason: Listed Grade I
- Royal Festival Hall (theatre) — Historic England list entry 1249756: "Royal Festival Hall"; reason: Listed Grade I
- National Theatre (theatre) — Historic England list entry 1272324: "Royal National Theatre"; reason: Listed Grade II*
- Shakespeare's Globe (theatre) — placed by hand on Ordnance Survey data at -0.09707, 51.50806 (lon, lat): Reconstruction of 1997, not listed: inner point of the OS OpenMap Local 2026-10 Building polygon on New Globe Walk (2,885 m2); reason: Operating theatre (not listed)
- London Palladium (theatre) — Historic England list entry 1210130: "THE LONDON PALLADIUM THEATRE"; reason: Listed Grade II*
- Lyceum Theatre (theatre) — Historic England list entry 1066119: "Lyceum Theatre"; reason: Listed Grade II*
- London Coliseum (theatre) — Historic England list entry 1236022: "THE COLISEUM THEATRE (ENGLISH NATIONAL OPERA)"; reason: Listed Grade II*
- The Old Vic (theatre) — Historic England list entry 1068710: "OLD VIC THEATRE"; reason: Listed Grade II*
- Palace Theatre (theatre) — Historic England list entry 1066339: "PALACE THEATRE"; reason: Listed Grade II*
- His Majesty's Theatre (theatre) — Historic England list entry 1357090: "Her Majesty's Theatre"; reason: Listed Grade II*
- Criterion Theatre (theatre) — Historic England list entry 1265753: "CRITERION THEATRE AND RESTAURANT"; reason: Listed Grade II*
- Savoy Theatre (theatre) — Historic England list entry 1236724: "THE SAVOY THEATRE"; reason: Listed Grade II*
- Garrick Theatre (theatre) — Historic England list entry 1217927: "THE GARRICK THEATRE"; reason: Listed Grade II*
- Wyndham's Theatre (theatre) — Historic England list entry 1292230: "WYNDHAMS THEATRE"; reason: Listed Grade II*
- Victoria Palace Theatre (theatre) — Historic England list entry 1238140: "VICTORIA PALACE THEATRE"; reason: Listed Grade II*
- Apollo Victoria Theatre (theatre) — Historic England list entry 1066085: "NEW VICTORIA THEATRE"; reason: Listed Grade II*
- Barbican Centre (theatre) — Historic England list entry 1352667: "Barbican"; reason: Listed Grade II
- Wigmore Hall (theatre) — Historic England list entry 1357377: "WIGMORE HALL"; reason: Listed Grade II
- Bridge Theatre (theatre) — placed by hand on Ordnance Survey data at -0.07868, 51.50481 (lon, lat): Opened 2017 in One Tower Bridge, not listed: inner point of the OS OpenMap Local 2026-10 Building polygon (2,055 m2); reason: Operating theatre (not listed)
- @sohoplace (theatre) — placed by hand on Ordnance Survey data at -0.13092, 51.51604 (lon, lat): Opened 2022, not listed: inner point of the OS OpenMap Local 2026-10 Building polygon at Soho Place (7,928 m2: OS has one outline for the whole block, so the mark may sit up to about 50 m off: owner check); reason: Operating theatre (not listed)
- Albert Bridge (bridge) — Historic England list entry 1358138: "Albert Bridge including tollbooths, lamp standards and stairs and section of bridge over the Embankment at the north end"; reason: Thames crossing
- Battersea Bridge (bridge) — Historic England list entry 1080752: "BATTERSEA BRIDGE"; reason: Thames crossing
- Chelsea Bridge (bridge) — Historic England list entry 1393009: "CHELSEA BRIDGE"; reason: Thames crossing
- Vauxhall Bridge (bridge) — Historic England list entry 1393011 and 1393012: "VAUXHALL BRIDGE + VAUXHALL BRIDGE"; reason: Thames crossing
- Lambeth Bridge (bridge) — Historic England list entry 1393007: "Lambeth Bridge and attached parapets, light standards, associated walls to approaches and obelisks"; reason: Thames crossing
- Westminster Bridge (bridge) — Historic England list entry 1066172 and 1081058: "WESTMINSTER BRIDGE + WESTMINSTER BRIDGE"; reason: Thames crossing
- Golden Jubilee Bridges (bridge) — placed by hand on Ordnance Survey data at -0.12015, 51.50613 (lon, lat): Footbridges of 2002 either side of the Hungerford rail bridge, not listed and with no OS link: placed at the middle of the OS rail deck they flank (OS OpenMap Local 2026-10 railway track over the tidal Thames); reason: Thames crossing
- Waterloo Bridge (bridge) — Historic England list entry 1275000: "Waterloo Bridge"; reason: Thames crossing
- Blackfriars Bridge (bridge) — Historic England list entry 1064717: "BLACKFRIARS BRIDGE"; reason: Thames crossing
- Southwark Bridge (bridge) — Historic England list entry 1385913 and 1252452: "SOUTHWARK BRIDGE (THAT PART IN LONDON BOROUGH OF SOUTHWARK) + Southwark Bridge"; reason: Thames crossing
- London Bridge (bridge) — placed by hand on Ordnance Survey data at -0.08775, 51.50794 (lon, lat): The 1973 bridge is not listed: placed at the middle of the OS road deck (OS Open Roads 2026-10 names it King William Street); reason: Thames crossing
- Tower Bridge (bridge) — Historic England list entry 1357515 and 1385980: "TOWER BRIDGE (THAT PART IN LONDON BOROUGH OF TOWER HAMLETS) + TOWER BRIDGE (THAT PART THAT LIES WITHIN THE BOROUGH OF SOUTHWARK)"; reason: Thames crossing
- Hammersmith Bridge (bridge) — Historic England list entry 1079819 and 1080793: "HAMMERSMITH BRIDGE + HAMMERSMITH BRIDGE"; reason: Thames crossing
- Richmond Bridge (bridge) — Historic England list entry 1180951: "RICHMOND BRIDGE"; reason: Thames crossing
- Hyde Park (park) — Historic England register of parks and gardens, entry 1000814: "HYDE PARK"; reason: Royal Park
- Kensington Gardens (park) — Historic England register of parks and gardens, entry 1000340: "KENSINGTON GARDENS"; reason: Royal Park
- Green Park (park) — Historic England register of parks and gardens, entry 1000806: "GREEN PARK"; reason: Royal Park
- St James's Park (park) — Historic England register of parks and gardens, entry 1000483: "ST JAMES'S PARK"; reason: Royal Park
- Regent's Park (park) — Historic England register of parks and gardens, entry 1000246: "REGENT'S PARK"; reason: Royal Park
- Primrose Hill (park) — Historic England register of parks and gardens, entry 1001526: "PRIMROSE HILL"; reason: Royal Park
- Greenwich Park (park) — Historic England register of parks and gardens, entry 1000174: "GREENWICH PARK"; reason: Royal Park
- Richmond Park (park) — Historic England register of parks and gardens, entry 1000828: "RICHMOND PARK"; reason: Royal Park
- Bushy Park (park) — Historic England register of parks and gardens, entry 1000281: "BUSHY PARK"; reason: Royal Park
- Kew Gardens (park) — Historic England register of parks and gardens, entry 1000830: "ROYAL BOTANIC GARDENS, KEW"; reason: Registered park Grade I
- Battersea Park (park) — Historic England register of parks and gardens, entry 1000283: "BATTERSEA PARK"; reason: Registered park Grade II*
- Covent Garden Market (market) — Historic England list entry 1066949: "COVENT GARDEN MARKET BUILDING"; reason: Listed Grade II*
- Leadenhall Market (market) — Historic England list entry 1286182: "LEADENHALL MARKET WITH SUBSIDIARY NUMBERING"; reason: Listed Grade II*
- Borough Market (market) — Historic England list entry 1392690: "RESITED FLORAL HALL PORTICO AT BOROUGH MARKET"; reason: Listed Grade II
- Old Spitalfields Market (market) — Historic England list entry 1065750: "SPITALFIELDS MARKET"; reason: Listed Grade II
- Camden Market (market) — Historic England list entry 1258100: "HORSE HOSPITAL WITH RAMPS AND BOUNDARY WALL AT NORTH OF SITE"; reason: Listed Grade II*

## Sources

### Local Authority Districts (May 2026) Boundaries UK BFE (May 2026)

- Publisher: Office for National Statistics
- Licence: Open Government Licence v3.0 — https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/
- Terms: ONS geography licences — https://www.ons.gov.uk/methodology/geography/licences
- Product page: https://geoportal.statistics.gov.uk/
- Data service: https://services1.arcgis.com/ESMARspQHYMw9BZ9/arcgis/rest/services/Local_Authority_Districts_May_2026_Boundaries_UK_BFE/FeatureServer/0
- Used for: boroughs.geojson, borough-labels.geojson, london-outline.geojson, london-14844c6d.pmtiles
- Credit: Source: Office for National Statistics licensed under the Open Government Licence v.3.0. Contains OS data © Crown copyright and database right 2026

### OS OpenMap - Local (2026-10)

- Publisher: Ordnance Survey
- Licence: Open Government Licence v3.0 — https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/
- Terms: OS OpenData licence — http://os.uk/opendata/licence (as in doc/licence.txt of each archive)
- Product page: https://docs.os.uk/os-downloads/products/maps-and-imagery-portfolio/os-openmap-local/os-openmap-local-overview
- Areas downloaded: SP, SU, TL, TQ
- Used for: water.geojson, rail.geojson, stations.geojson, water-labels.geojson, area-labels.geojson, sights.geojson, london-14844c6d.pmtiles
- Credit: Contains OS data © Crown copyright and database right 2026

### OS Open Greenspace (2026-10)

- Publisher: Ordnance Survey
- Licence: Open Government Licence v3.0 — https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/
- Terms: OS OpenData licence — http://os.uk/opendata/licence (as in doc/licence.txt of each archive)
- Product page: https://docs.os.uk/os-downloads/products/land-and-terrain-portfolio/os-open-greenspace/os-open-greenspace-overview
- Areas downloaded: SP, SU, TL, TQ
- Used for: parks.geojson, park-labels.geojson, london-14844c6d.pmtiles
- Credit: Contains OS data © Crown copyright and database right 2026

### OS Open Roads (2026-10)

- Publisher: Ordnance Survey
- Licence: Open Government Licence v3.0 — https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/
- Terms: OS OpenData licence — http://os.uk/opendata/licence (as in doc/licence.txt of each archive)
- Product page: https://docs.os.uk/os-downloads/products/transport-network-portfolio/os-open-roads/os-open-roads-overview
- Areas downloaded: GB
- Used for: roads-main.geojson, roads-b.geojson, london-14844c6d.pmtiles
- Credit: Contains OS data © Crown copyright and database right 2026

### National Public Transport Access Nodes (NaPTAN), administrative area 940 (rail and light rail) (downloaded 30 Nov 2026)

- Publisher: Department for Transport
- Licence: Open Government Licence v3.0 — https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/
- Product page: https://beta-naptan.dft.gov.uk/
- File: https://naptan.api.dft.gov.uk/v1/access-nodes?dataFormat=csv&atcoAreaCodes=940
- Downloaded: 2026-11-30 (SHA-256 d058a57342459a6ef359bcecbfd2d6caf518ea6e35552b54c7db96c7423a616a)
- Used for: DLR or tram for OS light-rail stations; number of Tube platforms (station size, not passengers) for the station tier — stations.geojson
- Credit: Contains DfT NaPTAN data. Contains public sector information licensed under the Open Government Licence v3.0.

### Estimates of station usage, April 2025 to March 2026 — Table 1410: Passenger entries and exits and interchanges by station (Apr 2025 – Mar 2026, released 19 Nov 2026)

- Publisher: Office of Rail and Road
- Licence: Open Government Licence v3.0 — https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/
- Product page: https://dataportal.orr.gov.uk/statistics/usage/estimates-of-station-usage/
- File: https://dataportal.orr.gov.uk/media/1909/table-1410-passenger-entries-and-exits-and-interchanges-by-station.csv
- Downloaded: 2026-11-30 (SHA-256 c46f355459a91c8a19bdc4f35921cb72803453715c843c46c661cac6bf2bac90)
- Used for: stations with at least 10 million rail entries and exits a year (station tier only; no number is shown) — stations.geojson
- Credit: Contains ORR data © Crown copyright 2026, licensed under the Open Government Licence v3.0.

### Estimates of station usage — Table 1595: Passenger journeys between local authorities (Apr 2025 – Mar 2026, released 19 Nov 2026)

- Publisher: Office of Rail and Road
- Licence: Open Government Licence v3.0 — https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/
- Product page: https://dataportal.orr.gov.uk/statistics/usage/estimates-of-station-usage/
- File: https://dataportal.orr.gov.uk/media/wawd1yvk/table-1595-passenger-journeys-between-local-authorities.csv
- Downloaded: 2026-11-30 (SHA-256 320646a802cb790c57ebe104f6c7668a7b245afae8710e470bb8f3dcdd37a4a8)
- Used for: rail journeys to or from each borough's stations a year (Neighbourhood lines) — borough-facts.json
- Credit: Contains ORR data © Crown copyright 2026, licensed under the Open Government Licence v3.0.

### Population estimates — local authority based by single year of age (Nomis NM_2002_1), mid-2025, all ages, persons (mid-2025, released 29 Jul 2026)

- Publisher: Office for National Statistics
- Licence: Open Government Licence v3.0 — https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/
- Product page: https://www.nomisweb.co.uk/datasets/pestsyoala
- File: https://www.nomisweb.co.uk/api/v01/dataset/NM_2002_1.data.csv?geography=E09000001,E09000002,E09000003,E09000004,E09000005,E09000006,E09000007,E09000008,E09000009,E09000010,E09000011,E09000012,E09000013,E09000014,E09000015,E09000016,E09000017,E09000018,E09000019,E09000020,E09000021,E09000022,E09000023,E09000024,E09000025,E09000026,E09000027,E09000028,E09000029,E09000030,E09000031,E09000032,E09000033&date=2025&gender=0&c_age=200&measures=20100&select=date_name,geography_name,geography_code,obs_value
- Downloaded: 2026-11-30 (SHA-256 7a7d244ce07b9ab425079797c2fedbe6c0655298bd3a0d8d2595d3c5df49a132)
- Used for: residents of each borough (Neighbourhood lines) — borough-facts.json
- Credit: Source: Office for National Statistics licensed under the Open Government Licence v.3.0.

### Monthly and Quarterly Visits to DCMS-sponsored Museums and Galleries — to September 2026 data tables (Table 1a) (to September 2026, updated 26 Nov 2026)

- Publisher: Department for Culture, Media and Sport
- Licence: Open Government Licence v3.0 — https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/
- Product page: https://www.gov.uk/government/statistical-data-sets/museums-and-galleries-monthly-visits
- File: https://assets.publishing.service.gov.uk/media/6b04511ae676615eab145923/Monthly_and_Quarterly_Visits_to_DCMS-sponsored_Museums_and_Galleries_-_to_September_2026_data_tables.ods
- Downloaded: 2026-11-30 (SHA-256 7841c802d4d39aac812872763c50c8ff30d6674d1d98f0ee951489ed40dc9f16)
- Used for: visits to DCMS-sponsored museums in a borough in the latest month (Neighbourhood lines) — borough-facts.json
- Credit: Contains DCMS data. Contains public sector information licensed under the Open Government Licence v3.0.

### National Trails (England) — the Thames Path (feature service updated 15 May 2026 (Thames Path feature dated 9 Jul 2014), downloaded 30 Nov 2026)

- Publisher: Natural England
- Licence: Open Government Licence v3.0 — https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/
- Product page: https://www.data.gov.uk/dataset/ac8c851c-99a0-4488-8973-6c8863529c45/national-trails
- File: https://services.arcgis.com/JJzESW51TqeY9uat/arcgis/rest/services/National_Trails_England/FeatureServer/0/query?where=Name%3D%27Thames+Path%27&outFields=Name&outSR=4326&f=geojson
- Downloaded: 2026-11-30 (SHA-256 c637cf4390e2c2caca9516652e518d324d883feaa2a34c42b1d9222fa6582e3f)
- Used for: the Thames Path National Trail (Walks layer) — walks.geojson, london-14844c6d.pmtiles
- Credit: © Natural England copyright. Contains Ordnance Survey data © Crown copyright and database right 2026.

### National Heritage List for England — listed buildings (GOV.UK Planning Data `listed-building`) (obtained on 30 November 2026)

- Publisher: Historic England
- Licence: Open Government Licence v3.0 — https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/
- Product page: https://www.planning.data.gov.uk/dataset/listed-building
- File: https://www.planning.data.gov.uk/entity.json?dataset=listed-building&reference=… (the list entries cited in sights.csv)
- Downloaded: 2026-11-30 (SHA-256 7a7dd42fbd7a6b58ee637ca33fa47d76912ef433f6d0d25ce429a45506450c36)
- Used for: positions of the theatres, bridges, markets and some museums of Places to know, and their listing grade (the inclusion reason) — sights.geojson
- Credit: © Historic England 2026. Contains Ordnance Survey data © Crown copyright and database right 2026. The Historic England data contained in this material was obtained on 30 November 2026. The most publicly available up to date Historic England data can be obtained from http://www.historicengland.org.uk.

### National Heritage List for England — registered parks and gardens (GOV.UK Planning Data `park-and-garden`) (obtained on 30 November 2026)

- Publisher: Historic England
- Licence: Open Government Licence v3.0 — https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/
- Product page: https://www.planning.data.gov.uk/dataset/park-and-garden
- File: https://www.planning.data.gov.uk/entity.json?dataset=park-and-garden&reference=… (the list entries cited in sights.csv)
- Downloaded: 2026-11-30 (SHA-256 c9f7e0d0861d550b756ae016e071bd3e6355b27a1cdb022f09a0340afde744b2)
- Used for: positions of the parks of Places to know and their registered grade — sights.geojson
- Credit: © Historic England 2026. Contains Ordnance Survey data © Crown copyright and database right 2026. The Historic England data contained in this material was obtained on 30 November 2026. The most publicly available up to date Historic England data can be obtained from http://www.historicengland.org.uk.

### Town Centre Boundaries (updated 23 Dec 2025)

- Publisher: Greater London Authority
- Licence: Open Government Licence v3.0 — https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/
- Product page: https://data.london.gov.uk/dataset/town-centre-boundaries-e55z7
- File: https://data.london.gov.uk/download/e55z7/84b3939e-c301-48e5-85e0-31699b1cb751/Town_Centres_Boundaries.gpkg
- Downloaded: 2026-12-01 (SHA-256 4076c2bc276b39354d7b81e7301cb29ff97a7a846fe1c94373a52f34f26f4fbe)
- Used for: town centre outlines and names (Display: Town centres) — town-centres.geojson
- Credit: Contains GLA data. Contains OS data © Crown copyright and database rights 2019. Contains public sector information licensed under the Open Government Licence v3.0.

### Food Hygiene Rating Scheme open data, 33 London authorities (local copy) (copy of 1 Dec 2026)

- Publisher: Food Standards Agency
- Licence: Open Government Licence v3.0 — https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/
- Product page: https://ratings.food.gov.uk/open-data
- File: https://ratings.food.gov.uk/OpenDataFiles/FHRS501en-GB.xml … FHRS533en-GB.xml (the 33 London authorities)
- Downloaded: 2026-12-01 (SHA-256 of the copy's manifest.json 95999a6a3e148e0fb81b7b612e938576adc3f2100eb6f87e2bf873f52ba65040)
- Used for: counts of rated food businesses inside or within 50 m of each town centre (no names, ratings or points published) — town-centres.geojson
- Credit: Contains Food Standards Agency data licensed under the Open Government Licence v3.0.

### Census 2021 — TS024 Main language (detailed), lower tier local authorities, England and Wales, version 3 (Census Day 21 Mar 2021; released 29 Nov 2022, version 3 updated 5 Apr 2023)

- Publisher: Office for National Statistics
- Licence: Open Government Licence v3.0 — https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/
- Product page: https://www.ons.gov.uk/datasets/TS024/editions/2021/versions/3
- File: https://download.ons.gov.uk/downloads/datasets/TS024/editions/2021/versions/3.csv
- Downloaded: 2026-12-02 (SHA-256 d8f0ce7cf4e25b59c90c7f9d1454d8aa158f4fa81e8314dd7ef2d308eada00b9)
- Used for: main language of residents aged 3 and over in each borough (Neighbourhood lines, Compare two boroughs) — borough-languages.json
- Credit: Source: Office for National Statistics, Census 2021 (TS024), licensed under the Open Government Licence v3.0.

### Natural Earth 1:50m Cultural Vectors — Admin 0 Countries (version 5.1.2)

- Publisher: Natural Earth
- Licence: Public domain — Natural Earth terms of use, https://www.naturalearthdata.com/about/terms-of-use/
- Product page: https://www.naturalearthdata.com/downloads/50m-cultural-vectors/50m-admin-0-countries-2/
- File: https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_50m_admin_0_countries.geojson
- Downloaded: 2026-12-04 (SHA-256 3e458fc036ad0a66411f2c1e6cac49c5d7bfb81cb1123bc513b22511a2b7fdeb)
- Used for: country shapes of the Europe view (L-2h) — europe.json
- Credit: Made with Natural Earth.
## Map label font

Glyphs in `../fonts/` are built from Noto Sans by `npm run glyphs:build`.
Noto Sans © The Noto Project Authors, SIL Open Font License 1.1 (`../fonts/OFL.txt`).
Noto Sans Math © The Noto Project Authors, SIL Open Font License 1.1 (`../fonts/OFL-NotoSansMath.txt`):
the source of `≈` (U+2248), merged into range `8704-8959` of all three stacks.
