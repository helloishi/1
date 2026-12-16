# L-2i: one question as a filter, and Areas AI names (spec, as built 5 Dec 2026)

Owner's requests of 5 Dec 2026, built the same night on contract **1.8.1** (no new field, endpoint or parameter; no new
data source). Level 2 of the name rule and the one-row-per-place answer list, also L-2i, are in
[`L-2g-names-spec.md`](L-2g-names-spec.md) "Level 2". The Europe part of L-2i (zoom, the line on top, the tabs, the
prefetch) is in [`L-2h-europe-spec.md`](L-2h-europe-spec.md) "L-2i". Words marked `PROPOSED L-2i` in `src/copy/en.ts`.
Minimal checks, as the owner asked.

## A. A picked question filters the drawer and the map

- **What sets it.** The `Question` dropdown (Places, Answers, Words) or a row of the Questions tab, as before: URL `q`
  (one id from the dropdown, `q=<id>`; the Questions tab rows toggle, so several are possible), replace, in
  `Reset (n)`, cleared when another landmark opens. No new parameter.
- **What follows it.** It acts in the drawer's one slice (`model/slice.ts`, `useLandmarkView`), the same place as the
  model and period filters, so everything that reads the slice recounts for that question only: the tab counts, Places
  (fractions and their base), Answers, Words (In AI's words, Hidden gems, Streets, Links), What changed, the failed
  lines, the model chips in the drawer and the header, and on the map Streets AI names and Areas AI names (B) and, on
  Europe, the dashed line of the open point (`Showing 1 of 2 questions asked from Paris`). The walking rings have no
  counts; they stay as they are.
- **The bar.** While `q` holds questions of the open landmark, a band under the tabs says `Showing one question` (or
  `Showing {n} questions`) · `Show all`; `Show all` clears `q` (`drawerActions.removeQuestions`). It shows on every tab.
- Files: `features/landmark/landmarkLevel/LandmarkLevel.tsx` (+ css), `state/drawerActions.ts`,
  `features/europe/EuropeView.tsx` (`arcPicked`), `copy/en.ts` (`questions.showing`, `questions.showAll`).

## B. Areas AI names on the map

- **What.** The London boroughs, stations and town centres of our own shipped geo files whose names appear in the
  answers of the current slice (after the access adapter; the drawer's filters, `q` included) get a dot and a label
  `{name}` / `named in {k} of {n} answers` (n = the answers read, the Words tab's base; fractions, never percentages).
  A caption at the top of the map: `Areas named in {k} of {n} answers here · The places AI named have no position on
  our map`, or the honest empty state `No borough, station or town centre is named in these {n} answers.`
- **Places get no points.** The API gives the places AI named no coordinates, so they are never drawn; the drawer's
  far note and the caption say so.
- **Data.** `src/lib/namedAreas.data.json`, written by `scripts/names/namedAreas.mjs` from
  `public/geo/borough-labels.geojson` (label point; `X upon Thames` also as `X`, `A and B` also as `A` and `B`),
  `town-centres.geojson` (`labelLng`/`labelLat`) and `stations.geojson` (point; `display` the label, `name` another
  spelling): 833 rows `[label, kind, lng, lat, ...spellings]`, kind `c`/`b`/`s`. A spelling belongs to one row only:
  town centre before borough before station (so "Richmond" and "Croydon" are the town centres). The ordinary words of
  `placeNames.data.json` `notAreas` (Bank, Angel, Oval…) are left out. Emitted as a data file (`?url`, 11.9 KB gzip),
  fetched once with `getStaticJson` when the layer first shows; not app JS.
- **Matching** (`src/lib/namedAreas.ts`). Exact: whole words, capitals as written, apostrophes normalised, in the
  answer text with the places' titles masked (so `Pret A Manger Waterloo` never counts Waterloo), the longest spelling
  first where two overlap (`Acton Town`, not `Acton`), once per answer.
- **Display.** A row `Areas AI names` under `On the map` (token `aiareas`, **on by default**, signed in only; drawn only
  while a landmark is open). The layer is in the Streets AI names chunk (re-exported from `map/NamedStreetsLayer.tsx`).
- **How we count**: section `Areas AI names` (the rule above in one paragraph).
- Files: `map/NamedAreasLayer.tsx` (+ css), `map/MapScene.tsx`, `lib/namedAreas.ts`, `lib/namedAreas.data.json`,
  `scripts/names/namedAreas.mjs`, `state/layers.ts`, `features/display/DisplaySample.tsx`, `api/queries/keys.ts`,
  `api/placeAreas.ts` (`assetPath`), `copy/en.ts` (`namedAreas.*`, `display.aiAreas`, `methodology.l2i`),
  `features/methodology/methodologyText.ts`.

## Checks (minimal, as run 5 Dec 2026)

Typecheck, lint, format, build clean; unit 90/90 (new `scripts/unit/l2i.test.mjs`: area matching on the shipped file,
the Europe zoom maths; `methodology.test.mjs` gains the section). One look in desktop Chrome 1440 (Playwright, channel
chrome) on a scratchpad copy of the mock with a Paris point, two French questions and one more question at Trafalgar
Square (deleted after; `mock/server.js` untouched): Trafalgar Square shows `Areas named in 22 of 22 answers here`, Covent
Garden `named in 8 of 22 answers`; a picked question gives `?q=2&anchor=2`, the bar, Answers 32 → 16, `Reset (1)`, the
caption 11 of 11; `Show all` clears it; requests only `/api/air/v1/*` and `/ai-connect/*` (and the mock's `/dev`
login); cookies only `air_jwt`; storage empty; no console errors or warnings. Screens:
`london-releases/L-2i-screens/`.
