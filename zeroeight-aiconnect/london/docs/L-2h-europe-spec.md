# L-2h: Europe view, "asked from", question language, time of day and days (spec)

Status: **Revision 1, 4 Dec 2026, owner's decisions** — built the same night (README "L-2h (as built, 4 Dec 2026)").
The first draft (PROPOSED, 4 Dec 2026) is replaced. Contract **1.8.1** is the source of truth (it adds
`question.language`, `question.dayphase`, `question.wdays`, GET /languages and GET /dayphases; the map reads only the
three question fields, embedded in /questions, and calls neither new endpoint). Minimal tests, as the owner asked.

What changed against the first draft:

- **§11 rewritten: no text guessing.** The first draft read a question's language from its words (`guessLanguage`).
  Contract 1.8.1 gives `question.language` ("language показывает на каком языке сформирован исходный вопрос"), so the
  language is that field and nothing else. `guessLanguage`, its word lists and its test are dropped; tags are never
  read as a language either.
- §12: `lang` holds the contract's `language.code` (`french`), not an ISO code; a `phase` filter is added.
- §8: Natural Earth is confirmed by the owner (4 Dec 2026, "Natural Earth yes").
- §3: the extent is the owner's rule (capitals west of Warsaw, and Poland), not a fixed box; the highlight covers France
  and every drawn country with one of our points (point-in-polygon, in the browser).
- §6: the switch is shown to everyone signed in, always.
- Owner questions 1-7: answered (bottom).

## What the owner does (not us)

In his admin he creates a point "Paris" (lat/lng) **with its own district**, puts French geo questions on it ("Que
voir à Londres en décembre ?", "Que voir dans le centre de Londres ?") and lets the automation run. He may also put
French questions on a London point (a French visitor in London). We never write staging or production data.

## Both kinds of French questions

1. A point in France (Paris) with French questions about London: Europe → Paris → the drawer; the language chips show
   only when the point has two or more languages (else `French` is the only value and nothing needs choosing).
2. A point in London with French questions: open that landmark → `Language: French`. The drawer is always "asked from
   that point" (contract: a geo question's `air_point_id`).

## Decisions (one per point)

1. **Drawing.** A static inline SVG of Europe in a lazy chunk, laid over the map region (clear of the drawer). The
   London MapLibre map stays mounted underneath, untouched (maxBounds, minZoom, edge fade, PMTiles, start view).
2. **View.** One fixed view, no pan or zoom, Web Mercator, framed on the drawn countries plus 3 % (lng −24.2…30.9,
   lat 35.8…71.1 with the 1:50m data: Iceland and Norway's North Cape to Malta), kept at its aspect ratio in the room
   left (container query units), so it works at any width.
3. **Countries.** Published rule (How we count): "Europe shows every country whose capital lies west of Warsaw
   (21.0°E), and Poland." Fixed list of Natural Earth **ADM0_A3** codes (not ISO_A3: Natural Earth gives France and
   Norway ISO_A3 −99): ISL IRL GBR IMN GGY JEY FRO PRT ESP AND FRA MCO BEL NLD LUX DEU DNK NOR SWE CHE LIE AUT ITA SMR
   VAT MLT CZE SVK HUN SVN HRV BIH SRB MNE ALB POL (36; all present at 1:50m). Not drawn: Kosovo (Pristina 21.17°E),
   Åland (Finnish), the Baltics, Finland, Belarus, Ukraine, Romania, Bulgaria, Greece, North Macedonia, Turkey, Russia
   (Kaliningrad blank). Only polygon parts wholly inside the box lng −25…32, lat 34…72 are kept: the Azores, Madeira,
   the Canaries, Svalbard and the French lands overseas drop with no clipping code (Norway's mainland reaches 31.1°E,
   hence 32, not the draft's 26). Quiet fill a touch darker than `--bg`, hairline borders. **Highlight**: France always,
   plus every drawn country that holds one of our points outside London (`--europe-accent` tint and a 1.5 px outline;
   new token, PROPOSED L-2h). Labels: "France" and "United Kingdom" only.
4. **Points.** A point of `Outside the map` whose position lies inside a drawn country (the browser's
   `isPointInPath` on the country's path, even-odd) is a Europe point: an 8 px dot with the black plaque to its right,
   its title and, when its questions carry languages, a second line with the mix counted from /questions in memory
   (`French 2 · English 1`; questions, never answers). Each is a real `<button>` (aria-label "{title}, {n} questions
   asked from here", aria-pressed while open) that sets `landmark=<id>` (`anchor`), so the same drawer opens. London
   is one mark, "London · {n} landmarks", plaque to the left of its dot; a click switches back. A point with no
   position, beyond the view, or in a country not drawn stays only in `Outside the map`. Europe points also stay in that
   list: their row reads "{title} · on the Europe map" and a click switches to Europe and opens the drawer (one history
   entry). The list's label needs the Europe file, which loads the first time the list opens (never at start).
5. **Line point → London.** A dashed quadratic curve from each Europe point with at least one question to London's
   mark, its label beside the curve's middle on the side it bows to: "{n} questions asked from {title}". n = geo
   questions with that `air_point_id`, from /questions in memory. Never "about London", never answers.
6. **Switch.** `London | Europe` (Segmented, group name "Map") at the map region's top-left corner, for **everyone
   signed in, always** (owner: "for all"); signed out there is nothing of ours to place, so it is not shown. URL
   parameter `area=europe` (absent = London), pushState, so Back returns. Not in `Reset (n)`. Live region: "Europe
   map." / "London map." With no Europe point: "No points outside London on this map yet."; with points that cannot
   be drawn: "{k} points outside London have no position or are beyond this map; they are in Outside the map."
7. **Camera guard.** Already in place: `urlCamera` moves only to placed landmarks, so opening Paris never flies the
   London camera. While Europe is shown, the London map's wrapper gets `inert` (Tab and screen readers skip it).
8. **Geo data (owner: yes).** Natural Earth 1:50m Admin 0 Countries, **public domain** (terms page read 4 Dec 2026:
   "All versions of Natural Earth raster + vector map data found on this website are in the public domain"; credit
   optional, given anyway: "Made with Natural Earth." on the view, in How we count and in ATTRIBUTION.md). Pinned: the
   publisher's GitHub tag v5.1.2, `geojson/ne_50m_admin_0_countries.geojson`, 3,083,490 bytes, SHA-256
   `3e458fc036ad0a66411f2c1e6cac49c5d7bfb81cb1123bc513b22511a2b7fdeb`, downloaded 4 Dec 2026 (`scripts/geo/config.mjs`
   `CONTEXT_SOURCES.naturalEarthCountries`). Default (de facto) borders. **The one source of the map not under the Open
   Government Licence**, marked so in How we count and ATTRIBUTION.md; the owner may swap it.
9. **Geo build.** `scripts/geo/layers/europe.mjs`: the listed countries, parts wholly inside the box, mapshaper
   `-simplify 15% keep-shapes` (shared borders stay shared), Web Mercator into a 1000-unit-wide viewBox, SVG path data
   with relative moves rounded to 0.1: `public/geo/europe.json = { viewBox, proj: { lng0, y0, k }, countries: [{ a3,
   name, d }] }`. 15,613 bytes, 6,261 gzip -9; 36 countries. In `DATA_FILES` and the manifest sources. Runs inside the
   full build (step 5) and alone: `npm run geo:build -- europe` builds only this file and adds it to the published
   `manifest.json` and `ATTRIBUTION.md`; a second run writes nothing (checked). Checks: every listed country present,
   at most 40,000 bytes.
10. **Loading.** `EuropeView` is `React.lazy`; `europe.json` is fetched with `getStaticJson` on the first
    `area=europe` or the first opening of `Outside the map`, once, memory only. Nothing new at start (checked in
    Chrome). Requests only under `/ai-connect/`.
11. **Language of the question (contract 1.8.1).** `question.language = {id, code, title}`, read in `toQuestion`
    (`api/mapAdapter.ts`) defensively: an integer id and non-blank code and title, else "no language". **No text
    guessing** (the first draft's rule is dropped), no tags. Shown as its `title`. 5 Dec 2026 (backend answer 143): all answers are
    in English, also to French questions, so the Words tab reads every answer (`isEnglish` removed, the "answers in
    other languages not read" line gone); the language filter still narrows to French questions.
12. **Language and time-of-day filters.** URL `lang` (the TZ's parameter, at last wired) holds the contract's code,
    `^[a-z][a-z_-]{0,31}$` (`lang=french`, not ISO `fr`); new `phase` holds a /dayphases id. Both replace, both in
    `Reset (n)`; dropped once /questions has loaded and no question carries them. They act **before the slice**:
    `useLandmarkView` keeps the landmark's questions in that language and time of day, and every drawer count (tabs,
    Places, Words, Answers, model chips in the drawer and the header, failed lines, What changed) follows. UI: two chip
    rows above every tab (lazy chunk `QuestionFacets`), styled as the Model chips: `Language: Any language · English
    14 · French 3` and `Time of day: Any time of day · Morning 8–10 · 5 · Evening 18–22 · 2`. A chip's number is the
    answers in the period, `llm` and `q` with its own row's filter ignored (t:1835). A row shows with two or more
    values at this point (for times of day, "no set time" counts as a value but has no chip) or while its filter is
    set. Empty state when only these empty the slice: "No answers to questions in French [asked in the morning] here in
    this period." with `Show all languages` / `Show all times of day`. Day phases are read from the questions, so a
    "Night" phase the backend adds later appears by itself; nothing is hard-coded.
13. **Days of the week.** `question.wdays` (titles, Monday first; unknown titles dropped; ids not read). The Questions
    tab shows under each text `French · Morning 8–10 · Fri, Sun` (only what is set; screen readers hear "Asked on
    Fridays and Sundays"). `What changed in 7 days` adds "Some questions are asked on selected days only." when any
    question in the filters has days. Empty `wdays` shows `Every day` (backend answer 139, 5 Dec 2026).
14. **"Asked from".** No global filter: a point's drawer is "asked from that point"; the Europe points are the chooser.
    How we count: "'Asked from' is the point a question belongs to in our admin; it does not say what the question is
    about." A point outside London with a position gets a drawer note: "Asked from {title}, outside London. The places
    AI named have no position on our map, so they are listed here."
15. **District.** `air_district_id` is NOT NULL; the owner gives Paris its own district (his answer to question 3), so
    far points are not counted in a London Neighbourhood.

## Files (as built; all under /Users/hereiam/dev/AICONNECT/london)

- Contract 1.8.1: `src/config.ts` (`CONTRACT_VERSION`), `src/api/contract.ts` (RawLanguage, RawDayphase, RawWday;
  `point_category.image` never read), `src/api/model.ts` (`Question.language`, `dayphase`, `wdays`; `languageCodes`
  removed), `src/api/mapAdapter.ts` (`toQuestion`), `src/lib/language.ts` (rewritten: weekdays, hours, scope, facets),
  `src/lib/textSignals/readableAnswers.ts`.
- Filters: `src/state/urlSchema.ts` (`lang`, `phase`, `area`), `src/state/urlActions.ts` (`setLanguage`,
  `setDayphase`, `setArea`, `openOnEurope`; `Reset (n)`), `src/state/useUrlDataChecks.ts`,
  `src/features/landmark/state/useLandmarkView.ts`, `model/emptyState.ts`, `emptyStates/EmptyTabBody.tsx`,
  `landmarkLevel/QuestionFacets.tsx` (+ css), `landmarkLevel/TabPanel.tsx`, `questionsTab/QuestionsTab.tsx` (+ css),
  `placesTab/WhatChanged*.tsx`, `PlacesTab.tsx`, `landmarkLevel/LandmarkLevel.tsx` (far note),
  `src/features/models/useModelFacet.ts`.
- Europe: `src/features/europe/` (`EuropeView.tsx` + css, `europeText.ts`, `useEuropeData.ts`, `europePoints.ts`,
  `europeCountries.ts`, `AreaSwitch.tsx` + css), `src/app/Layout.tsx` (+ css: lazy slot, switch, `inert`),
  `src/features/filters/OutsideTheMap.tsx`, `src/ui/Disclosure.tsx` (`onToggle`), `src/api/queries/keys.ts`,
  `src/styles/tokens.css` (`--europe-accent`).
- Words: `src/copy/en.ts` (marked PROPOSED L-2h), `src/features/methodology/methodologyText.ts` (sections "Languages,
  times and days" and, with the Europe file, "Europe").
- Geo: `scripts/geo/config.mjs`, `layers/europe.mjs`, `build.mjs`, `lib/attribution.mjs`, `lib/context-sources.mjs`;
  output `public/geo/europe.json`, `manifest.json`, `ATTRIBUTION.md`.
- Test: `scripts/unit/questionFacets.test.mjs` (replaces the planned guessLanguage test).

Not touched: `frame.ts` (`placeLandmarks`), `cameraLimits.ts`, `createMap.ts`, `edgeFade.ts`, the PMTiles archive,
London styles, `lib/accessText.ts` (the access filter still runs first in the adapter).

## Words (English, on screen; PROPOSED L-2h)

- Switch: "London" · "Europe"; group "Map"; "London map." / "Europe map.".
- Europe: "London · {n} landmarks" · "{n} questions asked from {title}" · "Made with Natural Earth." · "No points
  outside London on this map yet." · "{k} points outside London have no position or are beyond this map; they are in
  Outside the map." · "Loading the map of Europe…" · "The map of Europe could not be loaded."
- Outside the map: "{title} · on the Europe map".
- Drawer note: "Asked from {title}, outside London. The places AI named have no position on our map, so they are
  listed here."
- Filters: "Language" · "Any language" · "{title} {n}" · "Time of day" · "Any time of day" · "{title} {from}–{to} · {n}"
  · "No answers to questions in {language} [asked in the {phase}] here in this period." · "Show all languages" · "Show
  all times of day".
- Questions tab: "{language} · {phase} {from}–{to} UTC · Fri, Sun" or "… · Every day"; screen readers "Asked on Fridays and Sundays".
- What changed: "Some questions are asked on selected days only."
- How we count, "Languages, times and days": "A question's language is the one our admin records for it; we do not read
  it from the text." · "All answers are in English, the language of this map, also for questions written in French." ·
  "Times of day, such as Morning 8–10 UTC, are hours in UTC, not London time; a time of day never crosses midnight." ·
  "A question is asked every day unless our admin sets days for it." · the "asked from" sentence. "Europe": the rule
  sentence, "far islands in the Atlantic and the Arctic are left out", the Outside the map rule, and "Country shapes:
  Natural Earth 1:50m, public domain, the one source on this map not under the Open Government Licence. Made with
  Natural Earth."

## Budgets (measured, gzip -9, README rule)

- App JS: **245.2 KB of 250** (after L-2g 246.1). The first build was 252.2 KB, 2.2 KB over; the finish replaced
  remark-gfm with its two parser parts (`src/lib/remarkGfmRead.ts`, same GFM reading, no Markdown writer), about 7 KB
  less. Start bundle (`index-*.js`) 183.1 KB; lazy: `EuropeView` 2.0 KB, `QuestionFacets` 0.8 KB. `MapView`
  unchanged.
- First London map: unchanged code path, no new request at start (checked); not re-timed (minimal tests).
- `europe.json` 6.3 KB gzip, once, on first need. No new API endpoint called by the map; nothing stored but `air_jwt`.

## Minimal checks (as run, 4 Dec 2026)

Typecheck, lint, format, build clean; unit 84/84 after the finish (new `questionFacets.test.mjs`: the 1.8.1 fields read defensively,
the scope and facet counts, `europe.json` holds exactly the configured countries, the point rule: Paris in, no
position / New York / Athens out; `methodology.test.mjs` gains the new section). One look in desktop Chrome at 1440 on
a scratchpad copy of the mock (languages, day phases, days, a Paris point, two French questions on Paris and one on
Trafalgar Square; the copy was deleted afterwards; `mock/server.js` untouched): no `europe.json` at start; `Outside
the map` opens → one request for it and the row "Paris · on the Europe map"; Europe drawn, France outlined, Paris
plaque with "French 2", the dashed line "2 questions asked from Paris"; Paris opens its drawer (`?anchor=3&area=europe`)
with the far note and the Time of day chips; Trafalgar Square → `French 16` → Questions 2→1, Answers 32→16,
`Reset (1)`, Morning 0 / Evening 16; requests only `/api/air/v1/*`, `/ai-connect/*` (and the mock's `/dev` login);
cookies only `air_jwt`, storages empty; no console errors. Screens: `london-releases/L-2h-screens/` (taken again at the finish).

## Cut from L-2h

- Map-wide "Asked from" filter and "all French answers from all points" (needs /responses for every question;
  waits for aggregates №3).
- Pan/zoom Europe, a world view (New York etc. stay in `Outside the map`).
- "About London" claims and answer counts on the line.
- Country labels beyond France and the UK; the UK border view (`_gbr`).
- Map dimming of London landmarks without questions in the chosen language.

## Owner questions (all answered, 4 Dec 2026)

1. Natural Earth 1:50m for Europe, public domain, default borders: **yes** (owner).
2. Language: **the contract field** (1.8.1 `question.language`); no text rule, no tags.
3. Paris gets **its own district** (the owner creates it).
4. Switch **for everyone**, always.
5. Dashed line Paris → London with "{n} questions asked from Paris": **yes**.
6. Highlight: **France always, plus every drawn country with one of our points** (left to us).
7. Paris stays in "Outside the map" with "on the Europe map": **yes**.

## Backend answers (5 Dec 2026) and what the map did

- 139. Empty `wdays` = asked every day (an unasked question is made inactive). → Questions tab shows `Every day`.
- 140. Day phase hours are UTC; a phase never crosses midnight. → Every hour shown says UTC (`hoursText`: chips,
  Questions tab, How we count): `Morning 8–10 UTC`; never converted to London time.
- 141. Language and time of day are not changed after the fact. → Nothing on the map (read only).
- 142. Nothing for the map: it reads `dayphase` from /questions only.
- 143. All answers are in English (the site's audience), also to French questions. → The Words tab reads them all.
- 144. Codes are unique, stable and internal (`english`, `french`). → `lang=french` stays.
- 145. `point_category.image` under /uploads: still the owner's decision; never loaded.
- /languages and /dayphases are set by the superadmin; the map never calls them (filters are built from the question
  objects only; checked: no request to either in `src/`). A server filter `/responses?air_language_id=` comes later.

## L-2h update, 5 Dec 2026 (backend answers)

Changed: `src/lib/language.ts` (`hoursText` adds ` UTC`), `src/lib/textSignals/readableAnswers.ts` (no language
exclusion, no `questions` input), `src/features/streets/useStreetMatches.ts`, `src/features/landmark/wordsTab/WordsTab.tsx`,
`src/features/landmark/questionsTab/QuestionsTab.tsx` (`Every day`), `src/copy/en.ts`,
`src/features/methodology/methodologyText.ts` (the answers line), comments in `src/api/model.ts`, `src/api/contract.ts`;
unit expectations in `scripts/unit/questionFacets.test.mjs` (`8–10 UTC`) and `textSignals.test.mjs`. Checks: typecheck,
lint, build, unit 84/84, size, one look in Chrome 1440. App JS 245.2 KB of 250 (unchanged); start 183.2 KB.

## L-2i (owner, 5 Dec 2026, as built): Europe, clearer

Changes this spec where it says so; the rest stands. Words `PROPOSED L-2i` (copy/en.ts `area.*`; europeText.ts).

- **§6 Switch → tabs.** The segmented control reads `Questions from the UK` | `Questions from other countries` (group
  `Where questions are asked from`); same URL (`area=europe`, push), same rules (signed in, not in `Reset (n)`).
  Announcements `Questions from the UK: London map.` / `Questions from other countries: Europe map.`. Inside the other
  countries' view, one sub-section per country that holds points (its Natural Earth name, e.g. `France`) with a button
  per point, `Paris · 2 questions`, which opens its drawer (as the plaque does).
- **The line on top**, built from data, never hard-coded: the titles of the points with questions and the languages of
  their questions: `Questions asked from Paris, in French, about London. Click a point to see them. Answers are in
  English.` (the owner's wording; "Answers are in English" is backend answer 143).
- **§2 View → light zoom and drag** (`features/europe/europeZoom.ts` pure, `useEuropeZoom.ts`): mouse wheel and
  trackpad pinch zoom about the pointer, a two-finger pinch on touch, one finger or the mouse drags; `+`, `−` and
  `Reset view` buttons at the top right; the drawing is a focusable group (`Map of Europe: + and − zoom, arrows move, 0
  resets`). 1× to 6×, never an empty margin. The zoom sets the SVG's viewBox, so borders and the line stay 1 px, and
  moves the plaques and labels (CSS variables in stage units), which keep their size. A press on a plaque is a click,
  never a drag.
- **Feedback and prefetch.** A click on `Questions from other countries` shows `Loading Europe…` at once (the lazy
  chunk's Suspense fallback, in the start bundle). A few seconds (4 s) after the first London map's first `idle`, in the
  browser's idle time, signed in only, once per page, the map chunk fetches the `EuropeView` chunk and `geo/europe.json`
  in the background (`map/useEuropePrefetch.ts`, `useEuropeData.prefetchEuropeMap`, the same query). Measured on the mock
  copy: nothing of Europe in the first 3 s, the prefetch at about 4.4 s; first map canvas and frame about 0.23 s on
  localhost, so the 2.5 s first map holds (the first-screen code path is unchanged).
- **§5 The line follows the question filter (L-2i A).** While a point's drawer is open with `q`, its label reads
  `Showing 1 of 2 questions asked from Paris`.
- Files: `features/europe/EuropeView.tsx` (+ css), `europeText.ts`, `europeZoom.ts`, `useEuropeZoom.ts`,
  `useEuropeData.ts`, `AreaSwitch.tsx` (labels from copy), `app/Layout.tsx` (+ css, the fallback), `map/MapScene.tsx`,
  `map/useEuropePrefetch.ts`, `copy/en.ts`.
- Cut: a world view, country labels beyond France and the UK, zoom kept in the URL.
