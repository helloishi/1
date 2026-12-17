# data/real: real venue passports

One JSON file per venue, named `<slug>.json`, produced by `collector/index.html` and checked with
`python3 -I tools/validate_passport.py data/real/*.json`.

- Files starting with `_` are fictional examples and never published.
- No signer names, emails or phone numbers of private people in these files. Attestation details stay in the private store.
- `venues-pipeline.csv` is the working list: one row per venue and where it is in the process
  (`to_visit` → `visited` → `draft_sent` → `corrections` → `signed`).
