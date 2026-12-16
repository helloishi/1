# Skeptic check of chains100.json (04.12.2026)

Script: /private/tmp/claude-501/-Users-hereiam-dev-AICONNECT/3576c69f-9cc6-4bba-89a1-3625b07266ab/scratchpad/skeptic-check.mjs (copy of cleanPlaceName from london/src/lib/placeNames.ts).
Run: node skeptic-check.mjs chains100.json london/src/lib/placeNames.data.json mocknames.txt

## Mechanical result
- 100 chains, 133 distinct cleaned keys, unique ids, display = first form everywhere.
- No cleaned form belongs to two chains. No cleaned form equals a stop-list form.
- The 30 existing entries are byte-identical to placeNames.data.json.
- No form is empty after cleaning; no mock place name (mocknames.txt) hits the list.

## Judgement pass (each entry: common word? first name? other business? not a chain? spelling?)
- Removed: none. Changed: none. No new entry is a plain English word, a first name or an area once cleaned.
- Kept with a note (owner may decide):
  - Ottolenghi: also the chef's name; exact "Ottolenghi" in a place list means the delis. NOPI/ROVI stay apart.
  - Wetherspoon: catches only answers that say the chain; pubs with own names stay apart.
  - Holiday Inn / Holiday Inn Express, Premier Inn / hub by Premier Inn: separate brands, separate rows (keys differ).
  - Chipotle Mexican Grill: plain "Chipotle" left out (chilli); the row will rarely fire in UK answers.
  - Crosstown Doughnuts: brand now trades as "Crosstown"; plain word left out on purpose, display kept.
  - TGI Fridays, Miller & Carter, Crussh, Benito's Hat, Brasserie Blanc, Ippudo, Busaba, MEATliquor: number of current London sites not verified on the web; a merge of an exact brand name is harmless even if sites are fewer.
- Existing (not touched, flag only): "Wasabi" is also a food word; "LEON" equals León (already told to owner).
