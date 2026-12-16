# Can the map show "step-free to street" at stations tonight? No.

Checked 1 December 2026 (23:40 to 00:30 London time). Rule for the map: only open data whose Open
Government Licence we read on the publisher's own page; no TfL, OSM, Google, Wikidata or AccessAble.

## Decision

No access mark goes on the map tonight. No open source that we can use is current and precise per
station. A wrong "step-free" mark sends a wheelchair user to a station they cannot leave, which is
the exact harm this project tries to measure in AI answers. We would rather show nothing.

## What we checked

| Source | Licence on the publisher's page | What it has | Why it cannot be used |
|---|---|---|---|
| DfT NaPTAN, downloaded tonight through the NaPTAN API for area 910 (national rail, 2,768 stop points), 940 (metro and tram, 2,609) and 490 (London bus) | "Open Government Licence v3.0" (beta-naptan.dft.gov.uk footer); data.gov.uk: "UK Open Government Licence (OGL)" | Station names, positions and stop types. Files say `SchemaVersion="2.1"` | Zero accessibility elements in all three files (no `StopAccessibility`, no step-free or wheelchair field). DfT's page "Introduction to accessibility data in NaPTAN" (13 Aug 2024) calls A+NaPTAN a "Private Beta" and says bus stops come first. |
| DfT "Transport accessibility data" / "Accessible journey planning data" (Transport Direct) | data.gov.uk: "UK Open Government Licence (OGL)" | Old station and stop accessibility files | data.gov.uk "Last updated 16 November 2016"; GOV.UK page last updated 8 September 2016; the data ZIP link now returns 404. Ten years old and not downloadable. |
| London Datastore "Accessibility of London Underground Stations" | "Open Government Licence v2" | Step-free and stairs tables for the Tube | Author "Transport for London" (excluded by our rule), data "Jan – Dec 2009", last update 4 July 2014. Tube only, 17 years old. |
| ORR data portal, "Passenger lifts at stations" | ORR statistics (OGL, as used in L-2c) | Lifts, faults and entrapments | Tables 4511, 4521, 4531 are by Network Rail region and station type, not by station. Useful context only: 4,307 lift faults in rail periods 8 to 13 of 2025-26, which shows how often "step-free" changes on the day. |
| ORR / DfT Station Accessibility Audit | Not published as a dataset | Category A to C per station (the roadmap quotes "1,481 stations (56%)... A or B1 Classification") | We found no downloadable per-station table on ORR or GOV.UK. The DfT roadmap says the audit data was used to "refresh the National Rail Enquiries pages" and is maintained by train operators. |
| National Rail Knowledgebase stations feed (has accessibility fields) | Not OGL on the National Rail page: "provided free to registered users"; access needs a Rail Data Marketplace account | Station facilities, step-free notes | Needs a sign-up, which we must not do; licence is not OGL as stated by the publisher. |
| "NWR Stations Accessibility Assets" (Network Rail, on the Rail Data Marketplace) | A third-party wiki lists it as "OGL3"; we could not open the publisher's page without an account | Unknown (assets such as lifts, probably Network Rail stations only) | Not verified on the publisher's page; needs a sign-up. A possible lead for later, with the owner's own account. |
| DfT "Railway stations awarded Access for All accessibility funding" (24 May 2024) | "Open Government Licence v3.0" | 50 stations selected for feasibility work | A funding list about the future, not step-free status today. Showing it as access would mislead. |

Downloads tonight went into new empty folders in the session scratchpad, not into the map build:
NaPTAN 910 XML 26,963,896 B, sha256 `6752e2d959174e90eae5cd7880b633e9558b620bf642d99fc05abfb25fa0eab5`;
940 XML 4,257,110 B, `972201bdb8da3cf8c86c560f94c506578ed19e8e53989743cdd2044dbe6891f0`;
490 XML 35,853,079 B, `7b36a1173834b23afcdf5b0ab2e2dbfe6fc3082815ac091a479199808b2875ff`.
Nothing was added to `scripts/geo/config.mjs`, because nothing from them is used.

## What would change the answer

1. A+NaPTAN publishes rail and metro accessibility under OGL. Then a small optional mark
   "step-free to street (DfT NaPTAN, date)" could be built the same way as the L-2c station tiers,
   pinned by size and SHA-256, off by default, with "check before you travel" beside it.
2. The owner opens a Rail Data Marketplace account himself and we read the "NWR Stations
   Accessibility Assets" licence on its own page. Even if it is OGL, lift assets are not the same as
   step-free to street, so it would need the partner DDPO's view first.
3. ORR or DfT publishes the Station Accessibility Audit per station under OGL.

Until then: no mark, and the map keeps saying nothing about access.
