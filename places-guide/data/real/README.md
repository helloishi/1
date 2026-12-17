# data/real: real venue passports

One JSON file per venue, named `<slug>.json`, produced by `collector/index.html` and checked with
`python3 -I tools/validate_passport.py data/real/*.json`.

- Files starting with `_` are fictional examples and never published.
- No signer names, emails or phone numbers of private people in these files. Attestation details stay in the private store.
- `venues-pipeline.csv` is the working list: one row per venue and where it is in the process
  (`to_visit` → `visited` → `draft_sent` → `corrections` → `signed`).

## venues-pipeline.csv: how it was made
Candidates were found by web search on 17 Dec 2026 and re-checked by a second search. A venue is listed only if a search result named it. Most sources are undated listings, so **every row needs a human check that it is open, independent and at that address before anyone visits**. Postcode is filled only where a result showed one. Nothing here is a fact about the venue's offer; those come from the collector form.
