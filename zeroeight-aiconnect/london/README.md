# London Through AI Eyes

A public map of London that shows which places AI assistants name near stations and landmarks. This folder is its
frontend: a single-page app served under `/admin/london/`, reading everything it shows from the zeroeight
backend's contract 2.0.0 (`/api/v2/*`, `ai-connect/ai-connect-api-v2-contract-2.0.0-202612111640.txt`; every endpoint
the map reads is as in 1.6.0, L-2c spec §0.1, L-2d spec §2.1, plus 1.8.1's `language`, `dayphase` and `wdays` of a
question, L-2h; GET /languages and /dayphases are not called). 2.0.0 (11 Dec 2026) only moved and renamed: the API from
`/api/air/v1` to `/api/v2`, the front from `/ai-connect/` to `/admin/` (the map now at `/admin/london/`, the `air_jwt`
cookie at Path `/admin`, written by AI check's `/admin/authorized`), the `air_` prefix dropped from every field and
parameter (`place_id`, `question_id`, `llm_id`, `base_response_id`, ...), and optional `page`/`per_page` on some index
endpoints that the map never sends, so every list still comes whole.

- **The build documents** are [`docs/L-1-spec.md`](docs/L-1-spec.md) (build L-1),
  [`docs/L-2-spec.md`](docs/L-2-spec.md) (build L-2a: everything L-2 can do on contract 1.6.0) and
  [`docs/L-2c-spec.md`](docs/L-2c-spec.md) (build L-2c: a richer map and the features today's data allows; its
  Revision 2 says what was built and its §7 holds the owner's open questions with the defaults taken), with
  [`docs/L-2d-spec.md`](docs/L-2d-spec.md) (build L-2d: Town centres, the access guard, Carnaby Street at z16; it
  changes L-2c only where it says so). All are binding
  (the L-2d spec wins over L-2c, and the L-2c spec over the older ones, where they differ; L-2c §1.3 lists each place):
  what to build, the words on screen, the URL, the states, the data flow field by field, the map layers, the tokens
  and the conventions. Where they differ, the L-2 spec wins (its §1.4 lists each place), and its "Revision" notes at
  the top win over its section text. Code cites the L-1 spec as `§N` (or `L1 §N`), the L-2 spec as `L-2 spec §N`,
  the TZ as `t:LINE` and the contract as `c:LINE`. **A bare `c:N` predates 2.0.0: it is a line of the 1.6.0 text**
  (only where a comment says "of 2.0.0" is it a 2.0.0 line); 2.0.0 is that text plus later additions, with `air_`
  dropped from every name, and the old-to-new line map lives in the AI check repo history (the 2.0.0 move).
- **The contract is the source of truth.** No field, endpoint, parameter or behaviour is invented. Where the
  contract has no data, the screen shows nothing for it, and the gap is a backend question.
- **No mock, demo, sample or fallback data in the app.** Development talks to the local AI check mock server
  through the dev proxy: that is an API on your machine, not data inside the app. The map's "fallback" is the L-1
  basemap (OS/ONS geometry), never data.

## Run it locally

Requirements: Node 20.19+ or 22.12+ (Vite 8; the basemap and glyph builds need Node 24), and Chrome or Firefox (the
sign-in cookie is `Secure`, which they accept on `http://localhost`; Safari may not).

Both commands run from this folder (`london/`):

```sh
npm install

# 1. The local AI check mock (a separate product; never modify it). Port 3000 by default.
node ../mock/server.js

# 2. In a second terminal, the dev server (proxies the API, /dev, /users and AI check's /admin pages to the mock).
npm run dev

# Another mock port: PORT=3317 node ../mock/server.js, then LONDON_API_PROXY=http://localhost:3317 npm run dev
```

Sign in (spec §9.5):

1. Open <http://localhost:5173/dev/login> and choose **company 2** (its data has the geo question at Trafalgar
   Square; company 1 sees no questions).
2. You land on AI check's start screen; its `/admin/authorized` page has written the `air_jwt` cookie.
3. Open <http://localhost:5173/admin/london/>.

The mock's switches exercise the other states: `POINTS=error500|empty`, `RESPONSES=error500|empty`,
`LATENCY=9000`, `RESPONSES_BIG=1` (see the header of `../mock/server.js`). On the mock, Trafalgar Square has one geo
question and three models; The Ned has no geo question, so it is drawn as `Not asked yet`.

The basemap archive (`public/geo/london-<sha8>.pmtiles`, about 33 MB) is part of the tree: no build step is needed
to run the app. Vite's dev server and `vite preview` answer its HTTP Range requests (206).

## Scripts

| Script                            | What it does                                                                                                                                                                                                                                 |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`                     | Vite dev server on <http://localhost:5173/admin/london/> with the mock proxy                                                                                                                                                                 |
| `npm run build`                   | Type check (`tsc -b`), then the production build into `dist/` (it copies `public/`, the archive included)                                                                                                                                    |
| `npm run build:public`            | The public build for aimpex.co into `dist-public/` (see [Public build](#public-build-aimpexco)); `dist/` is not touched                                                                                                                      |
| `npm run preview`                 | Serves `dist/` with the production CSP and `Referrer-Policy` headers, plus the same proxy                                                                                                                                                    |
| `npm run typecheck`               | TypeScript only                                                                                                                                                                                                                              |
| `npm run lint`                    | ESLint, including the hard rules below                                                                                                                                                                                                       |
| `npm run format` / `format:check` | Prettier                                                                                                                                                                                                                                     |
| `npm run geo:build`               | The basemap build ([`scripts/geo/README.md`](scripts/geo/README.md)): the L-1 GeoJSON files (the fallback map, byte-identical to L-1), the PMTiles archive, `stations.geojson`, `water-labels.geojson`, `manifest.json` and `ATTRIBUTION.md` |
| `npm run glyphs:build`            | The map label glyphs ([`scripts/glyphs/README.md`](scripts/glyphs/README.md)): Noto Sans in three weights, with `≈` (U+2248) merged from Noto Sans Math into range `8704-8959`                                                               |
| `npm run geo:preview`             | A PNG of the GeoJSON layers, for checking the build without the app                                                                                                                                                                          |
| `npm run fsa:copy`                | L-2d: a dated copy of the FSA food hygiene register for the 33 London authorities into `../london-data/fsa/<date>/` (local, never published)                                                                                                 |

**`geo:build`.** Run it with the OS/ONS download cache outside the project:
`GEO_CACHE=/somewhere/else npm run geo:build`. A first run downloads about 1.3 GB (OGL data from OS and ONS, build
time only; the browser never contacts them); later runs take about 2.5 minutes and 2 GB of memory, and the cache
needs about 3.2 GB. Same inputs, same bytes: a second run publishes nothing. Every file is staged in the cache,
checked (every tile read back through the official pmtiles client; the per-zoom, per-view and per-tile budgets of
L-2 spec §3.6) and only then renamed into `public/geo/`, so a failed build changes nothing there. The archive's name
carries the first 8 hex digits of its SHA-256; the build deletes older `london-*.pmtiles`. Water names get their
own first zoom at build time (main rivers and canals from z12, every other name from z14, a name never twice on one
1600×984 screen; `scripts/geo/lib/label-zooms.mjs`).

**`fsa:copy`** (L-2d spec §3.13, H75). Run it on Mondays. It saves the FSA register files byte for byte with a
`manifest.json` of sizes, SHA-256 and row counts into a new folder named after today's date; it never overwrites or
deletes, and stops if today's folder exists. The map's town centre counts change only when a release pins a newer copy
in `scripts/geo/config.mjs` `CONTEXT_SOURCES.fsaRegister` (`localCopy.dir` and `manifestSha256`; Q-5) and rebuilds the
map files. Some register rows are sole traders: `london-data/fsa/` is for our own checks only and must never be copied
into `public/`, a release zip or the Desktop; the build writes counts only.

**`glyphs:build`.** Also takes `GEO_CACHE`. It downloads Noto Sans v2.015 and Noto Sans Math v3.000 (OFL, both
checked by MD5), renders all three stacks in memory, merges U+2248 into range `8704-8959` with `pbf`, checks that
U+2212 and U+2248 are present in all three, and writes nothing if any step fails. Every other range file stays
byte-identical. The Math licence is copied to `public/fonts/OFL-NotoSansMath.txt`.

Tests: unit tests of the pure modules only (L-2c spec §10; no UI tests, owner's decision): `npm run test:unit` runs
`scripts/unit/*.test.mjs` with Node's own test runner over the app's `.ts` files (Node 24 strips the types;
`scripts/unit/register.mjs` resolves extensionless imports and gives `src/config.ts` its Vite values). The geo build
has its own (`npm run geo:test`). The other checks are lint, types, the build, and running it in a browser (see
[Checking a build](#checking-a-build)).

## Architecture

```text
src/
  main.tsx            global styles, the URL's startup normalisation, <App/> in StrictMode
  config.ts           every shared constant: BASE, API_BASE, LANDING_URL, PLACES_FRACTIONS (on since L-2a), timings
                      (TYPING_ANNOUNCE_MS), limits. Map constants live beside their layers (map/style/*, map/archive)
  app/                App (providers), Layout (the screen grid), LeftPanel (strip/overlay frame), LiveRegion,
                      Header/ (title, the Model switch slot, account), SignOutForm/
  api/                client (the only fetch) → endpoints (one per contract endpoint) → mapAdapter (raw → internal;
                      the only file that knows contract names; sets each landmark's `notAsked` state) → queries/ (the
                      hooks); contract (raw types), model (internal types), errors, order, lookups, queryClient
  api/queries/        keys (every cache key), reference (/points, /point_categories, /districts, /llms), questions
                      (/questions, one cache entry for the map and the drawer), chain (/questions → /responses),
                      mentions (/analytics_data), seenModels (model ids in the cached /responses), screenStates
                      (loading, banner), queryView, session (signed-in gate, once-per-session lists); index re-exports
  auth/               token (air_jwt: read; cleared only on Sign out), session (signed in / out / expired), useSession
  state/              urlSchema (the whole TZ parameter table), urlState (the only reader/writer of the address bar,
                      and the direct-link flag behind `Back to map`), useUrlState, urlActions (every URL change),
                      layers (the `layers` and `ring` vocabulary and the Display rows), modelChoice (how Model chips
                      read and click, option B), useOpenLandmark (anchor while signed in), urlChanges, period,
                      useUrlDataChecks
  map/                MapView (lazy chunk) → MapScene (everything that needs a ready map), createMap, archive (opens
                      the PMTiles archive, picks the renderer), useBasemapChoice, frame (the manifest and "can be
                      placed"), cameraLimits, cameraConstants, useGeoFrame, style/ (below), icons/, interactions/
                      (camera, cameraTarget, urlCamera, viewSync, hover, select, pick, focusRing, moveEvents), use*
                      hooks that wire them (useLandmarkLayers, useLayerVisibility, useStationLabels, …),
                      stationsToHide (the station-label hide rule), FocusList, Tooltip, MapControls, Attribution, webgl
  map/style/          tokens (colours from tokens.css), basemapSources (file names; no MapLibre import), basemap (the
                      shared layer factories, ids and constants), basemapSimple (the L-1 style), basemapTiled (the
                      archive style), stations (the two station-label layers), layerGroups (which layers each Display
                      toggle acts on), rings (walking-distance rings), edgeFade, landmarks
  features/           intro/, filters/, phrase/, states/, models/, display/, landmark/, service/, tour/,
                      methodology/ (one folder per build area); L-2e part 2: boroughs/ (Census languages, Compare
                      two boroughs) and share/ (Share ▾, Postcard, Print)
  features/filters/   Search (+ SearchResults, searchMatch, combobox), Period, UpTo, AppliesNote (the note under
                      Period), Neighbourhood (+ neighbourhoodOptions, districtCounts, emptyDistrict), OutsideTheMap,
                      FiltersHeader (`Reset (n)`); NeighbourhoodFacts (+ factLines, boroughOfDistrict: the borough
                      lines under the dropdown, L-2c §3)
  features/service/   the service panel (L-2c §4.2): ServiceButton (start bundle; `Service · n`), ServicePanel (lazy),
                      ServiceSection, useServiceReport, useServiceSnapshot (reads the query cache, once a second),
                      model/problems (pure)
  features/tour/      the guided tour (L-2c §4.3): TourButton (above the map), TourSlot → TourCard (lazy, on the map),
                      tours (the stops, by title), tourStops, stopFacts, tourText (pure), useTour, useTourStates,
                      tourStore
  features/methodology/ `How we count` (L-2c §4.7): MethodologyLink, MethodologyHost → MethodologySheet (lazy, a
                      modal dialog), methodologyText (pure), methodologyStore
  features/landmark/  … plus model/agreement (pure: Where models disagree, Also named, the concentration line),
                      placesTab/AgreementLens and AlsoNamed (lazy), ConcentrationLine (L-2c §4.4–§4.6)
  features/models/    ModelChips (label + chips, shared by the header and the Answers tab), ModelSwitch (the header
                      switch), useModelFacet (its data), modelLabel, modelComparison (pure: which models may be
                      compared, once /llms has loaded)
  features/display/   DisplayControl (button + popover), DisplaySection, DisplayToggle, RingChips, DisplaySample,
                      displayRows, useCloseOutside, useKeepTallest
  ui/                 Button, IconButton, Icon, Segmented, Chip, Switch, FilterCombobox (+ FilterComboboxList; the
                      generic "choose one, type to filter" field), tick.module.css (the shared tick), Disclosure,
                      Separator, SeparatedText, SkeletonRows, LoadingText, VisuallyHidden, AIQuote, Markdown (+
                      MarkdownLink, MarkdownTable)
  hooks/              useAnnounce, useAnnounceNew (say a text once until it changes), useBridgedText (carry a text over
                      a short gap), useEscapeLayer, useFocusFallback (where focus goes when its control vanishes: the
                      drawer's heading, else the phrase line), useStillLoading, useDebouncedValue, useElementWidth,
                      useMediaQuery
  lib/                pure modules, no React: dates, numbers (incl. roundDistance), language, coordinates, ids,
                      collate, fold, filterCombobox, geoDistance, geoCircle, highlight, tableAlign, concurrency,
                      debounce, memoLast, emitter, store, announcer, cssVar, cx, sampleRules
  styles/             tokens.css (the only raw colours), base.css, fonts.css, type.module.css (role classes),
                      focus.module.css (focus targets that are not controls)
  copy/en.ts          every UI string and aria-label
```

**Markup, styles and logic are separate.** Components are `.tsx` next to their own `.module.css`; logic lives in
pure `.ts` modules. Named exports only, one component per file, and every file starts with a header of one to three
lines: what it is, why it exists, and its spec/TZ/contract refs.

**Module stores.** State that lives outside React (the URL, the session, the announcements, WebGL failure) is built
on `lib/store.ts` (a value with `get`/`set`/`subscribe`) or `lib/emitter.ts` (events with a payload, such as a URL
change and its cause); React reads them with `useSyncExternalStore`.

**Data flow.** `api/client.ts` sends `GET /api/v2/…` with the Bearer token from `air_jwt`, never follows a
redirect, runs at most four requests at once and turns failures into `ApiError` (`auth`, `network`, `http`). Any auth
failure switches `auth/session.ts` to "session expired". `endpoints.ts` checks each response's outer shape,
`mapAdapter.ts` turns raw rows into the internal types of `model.ts`, and the hooks in `api/queries/` are all the
features use:

- startup, when signed in: `useLandmarks()` (`/points` with titles from `usePointCategories()` and
  `useDistricts()`, and `/questions` fetched **beside** `/points`, L-2 spec §2.10, Revision 3 R-5); the join runs
  once (`mapAdapter.toLandmarks(points, categories, districts, questions)` is memoised), so every caller shares the
  same Landmark objects. A landmark with no geo question gets state `notAsked`; every other one stays `unknown`
  (never "asked"). While `/questions` loads or after it fails, every landmark is `unknown` (a neutral plaque);
- the map waits for `/questions` before it first draws the landmarks, at most 1.5 s after `/points` arrived
  (`useLandmarkLayers`, `QUESTIONS_WAIT_MS`), so plaques do not turn into `Not asked yet` dots a moment later and no
  group number drops; the selected landmark is drawn at once;
- on the first landmark open: `useModels()` (`/llms`; also fetched when `llm` is set, for the line above the map,
  `useModels(llm.length > 0)`), and `useLandmarkChain(id)` → `/questions` (the same cache entry, already loaded) →
  `/responses?question_id=` per geo question; `useMentions(answerIds)` → `/analytics_data/{id}.json` 200 ms
  after the slice settles (404 = "no analysis yet"); `useMentionsOf(answerId)` for the answer level;
- the header `Model` switch reads the open landmark's chain from the same cache **one render after** the drawer
  (`useDeferredValue` in `features/models/useModelFacet.ts`), so it never starts a request and never jumps the
  startup lists in the four-request queue; `seenModelIds(queryClient)` (a plain read of every cached
  `/responses` query, no subscription) gives the model ids this session has seen, for option B and the `llm` check;
- screen states: `useChainLoading()`, `useFailedQueries()` (the `Couldn't load · Retry` banner, `/questions`
  included). `Loading answers…` shows only while a landmark is open.

Every hook returns the same `QueryView` shape (`data`, `status`, `isFetching`). `/points`, `/point_categories`,
`/districts`, `/llms` and `/questions` are fetched once per session (spec §5.2); the rest follow the §5.6 defaults
(`gcTime` 30 minutes). TanStack Query keeps everything in memory only. The basemap manifest (`geo/manifest.json`)
goes through the same cache (`map/useGeoFrame.ts`), so a failure shows the banner and `Retry` reloads it; when the
session ends the API data is discarded (`removeQueries` with `isSessionData`) and the manifest stays, so the map is
never rebuilt. Static files (the manifest, `stations.geojson`) are read with `api/client.getStaticJson`; the
archive's byte ranges are fetched by `pmtiles` itself, from our own `/admin/london/geo/` (L-2 spec §0.1).

**URL state.** All filter, view and selection state lives in the URL. `state/urlSchema.ts` defines every TZ
parameter: the wired ones with parse, serialise, default and history mode; the rest kept exactly as found, unknown
ones (`utm_*`) last. L-2a wires `layers` (the set of on-tokens, written in TZ order; `anchors` read as `landmarks`;
the default, every token but `coverage`, never written) and `ring` (sorted radii, default `500,1000`); tokens
L-2a does not show (`places`, `hex`, `rays`, `coverage`, `hoods`) survive every toggle. `urlState.ts` normalises the
URL once at startup, writes with `pushState` when `anchor` or `answer` changes and `replaceState` otherwise, and
reports its own writes and Back/Forward to subscribers. Components read it with `useUrlState()`. **They change it
only through named actions:**

- `state/urlActions.ts`: selection and drawer levels; filters (`setPeriod`, `setUpTo`, `toggleModelChip` — the header
  and the Answers chips — `chooseNeighbourhood`, `clearNeighbourhood`, `selectNeighbourhood` for search,
  `resetFilters`); display (`setLayerShown`, which never removes the last on-token, and `setRingRadii`, which never
  writes an empty list); `view`, the full reset, and `dropInvalid` for values a data check rejects;
- `features/landmark/state/drawerActions.ts`: changes only the drawer makes (`chooseQuestion`,
  `toggleQuestionAndShowAnswers`, `showOneDay`, `showThirtyDays`, `applyWayOut` for the empty-state buttons, `setSort`).

Those two files are the only callers of `updateUrl`; a new control gets a named action there. `state/` never imports
from `features/` (so `modelChoice.ts` and `layers.ts` live in `state/`). `layers` and `ring` change only the view: they
are not in `Reset (n)`; the title's full reset clears them.

**Map.** `MapView` loads as its own chunk; `maplibre-gl` and `pmtiles` are imported only there (`map/frame.ts`,
`useGeoFrame`, `useLandmarkPlacement` and `style/basemapSources.ts` are shared with the main chunk and must never
import them, L-2 spec §0.7). Start-up:

1. `useGeoFrame` reads `geo/manifest.json` (the frame, and the archive's file name since L-2a).
2. `archive.ts` (`openBasemap`, once per page) registers the `pmtiles://` protocol, reads the archive's header
   (raced against `ARCHIVE_HEADER_TIMEOUT_MS = 2000`, Revision 3 R-4) and checks spec version 3, MVT, zooms 9–15 and
   the bounds. Pass: the **tiled** renderer. Any failure (no entry, 404 or SPA fallback, no Range, timeout, wrong
   header): one `console.warn('basemap archive unavailable (…); drawing the simple layers')` and the **simple**
   renderer, the L-1 map exactly, with no banner. `useBasemapChoice` turns that promise into state; until it settles
   the map region shows `--bg`.
3. `createMap` builds `style/basemapTiled.ts` or `style/basemapSimple.ts`, with each layer's `visibility` already set
   from `layers` (`layerGroups.withVisibility`), so a hidden layer never shows a frame; the simple style adds
   `roads-b` on the first zoom ≥ 12 (with its current visibility).

`style/basemap.ts` holds one factory per layer, given where its features come from (a GeoJSON source of the simple
style, or the archive's `base` source plus a source-layer and filter), so both renderers share ids and look; the
layer table is L-2 spec §3.9. The tiled style adds buildings (z15+), every street (minor from z14, small streets faint
from z15), rail tunnels dashed from z12, water names and station names, and street weights that grow with the zoom
(O-55). `style/edgeFade.ts` (ours) stays the top of the basemap in both: it fades the map into the paper over the
outer 3 km of the frame and covers everything outside it, so wide screens see no straight cut where the data stops.

Runtime layers, all added again on every `style.load` (MapLibre 6 rebuilds the style after a lost WebGL context):

- `useStationLabels` (tiled only) loads `stations.geojson` once into the `stations` source and hides a station name
  next to a landmark drawn with a label (`stationsToHide`: within 120 m, or within 600 m with a matching name; the
  shorter name needs two words to match by containment; business points never count, Revision 3 R-2). With
  Display's `Landmarks` off, only the selected landmark counts.
- `useLandmarkLayers` draws, bottom to top, the `rings` (`style/rings.ts`, under every landmark layer, from z13), the
  `Not asked yet` dots and rings (their own unclustered source, `landmarks-not-asked`), the clustered plaques and
  groups (filtered by `hood`), and the selected landmark with its focus ring. It keeps them current with `setData`,
  `setFilter` and `setPaintProperty` only; every data effect depends on the style generation `useLandmarkStyle`
  returns, so a rebuilt style gets all its data back at once.
- `useLayerVisibility` applies `layers` on every URL change and every `style.load`, through `layerGroups.ts`: one map
  of layer ids per Display toggle (`rings`, `landmarks`, `streets`, `rail`, `boroughs`); a layer the active renderer
  lacks is skipped; buildings, parks, water and water names have no toggle; the selected landmark always stays.
  Hidden layers return no rendered features, so hover, clicks and the focus list follow by themselves.

Every camera move goes through `interactions/camera.ts`, which carries the drawer's width as the map's padding;
`useStartView` and `useCameraFollowsUrl` decide where to go (`cameraTarget`, `urlCamera`), and `viewSync` writes
`view` after the user's own moves only (gestures, or calls that pass `USER_MOVE`). The focus list (hidden buttons for
keyboard users) holds the plaques in view, then the `Not asked yet` rings in view from z14.

### The drawer (`features/landmark/`)

```text
LandmarkDrawer.tsx    entry: gathers the view, runs the URL checks, Escape, focus; picks the level
state/                useLandmarkView (all the drawer's data, built by model/), useDrawerUrlChecks (the `llm` check
                      reads /llms ∪ seenModelIds), useAnswerNotFound, drawerActions (the drawer's URL changes)
model/                pure: slice (all / inPeriod / filtered, facets, failed), summary (places, caption parts,
                      dates), emptyState (incl. the way-out buttons), labels (every text built from data, incl.
                      `Show {date} only`), placesOrder, drawerTabs, nearest (the not-asked drawer's nearest landmarks)
landmarkLevel/        LandmarkLevel → DrawerHeader, Tabs, notices (Notice, FailedAnswers), TabPanel → the Question
                      dropdown + a tab, CantTell, NearestWithQuestions
questionPicker/       QuestionPicker (the `Question` dropdown) + questionOptions (rows, value, when it shows)
placesTab/            PlacesTab → PlacesTable → SortHeader, PlaceRow → PlaceQuotes, ShareBar
questionsTab/         QuestionsTab
answersTab/           AnswersTab → AnswerFilters (the model row: features/models/ModelChips), AnswerFeed
                      (virtualised) → AnswerCard
answerLevel/          AnswerView → AnswerHeader, AnswerText, ExactRequest, NamedPlaces
emptyStates/          EmptyTabBody → NoAnswersInPeriod or EmptyIntersection, both an EmptyMessage; Places and
                      Answers show only it, Questions shows it above its list
focus/                useFocusOnOpen (open/close), useFocusWhenLost (level change), useRefocusAfterChange (a control
                      that removed itself), useFocusInside
```

Data flows one way: `useLandmarkView` reads the queries and the URL and hands one `LandmarkView` down; components
render it and change the URL through actions; the URL change re-renders everything. Use `drawerActions` for a URL
change only the drawer makes, `urlActions` for one other areas make too. `TabPanel` renders the `Question` dropdown
once, above the tab body, so it keeps its element and focus when the body below changes and does not move between
Places and Answers.

### Styles

- Components compose a type role (`composes: text from '…/styles/type.module.css'`) instead of setting font sizes;
  every size, space, radius, layer and colour is a token in `styles/tokens.css` (`var(--…)`), raw values nowhere else.
- Stacking uses the layer tokens, low to high: `--z-map-overlay` 1 (banner, tooltip, centred messages such as the
  signed-out card), `--z-map-controls` 2 (the map's control corner: `Display` and its popover, `Whole London`, zoom,
  scale, credit; above the centred messages so they never cover an open popover), `--z-drawer` 3, `--z-panel-overlay`
  4 (the narrow-width panel); `--z-sticky` 1 for table headers in their own scroll area.
- Logical properties throughout (`inset-inline`, `padding-inline-start`), which AI text needs (t:581).
- Every middle dot between the parts of a line is a `ui/Separator`, which gives it `--separator-room` on each side.
  Strings that `copy/en.ts` joins with the dot and its spaces (meta lines, service lines, totals, the phrase line)
  render through `ui/SeparatedText`, so the words stay verbatim.
- Values only code knows (measured widths, tooltip position, virtual-row offsets, the Display popover's kept height)
  go into CSS custom properties through `lib/cssVar.ts`, never a `style` attribute: `--drawer-inset` is set on
  `<main>` by the layout and read by everything the drawer covers; `--panel-min-h` keeps the open popover at its
  tallest so rows never move from under the pointer.
- An element code focuses only so screen readers follow a change (a heading, a tab panel, the phrase line) composes
  `target` from `styles/focus.module.css`: no ring, since nothing there can be operated.
- Escape goes to the topmost open layer (`hooks/useEscapeLayer.ts`): `methodology` 5 > `display` = `servicePanel` 4 >
  `panelOverlay` 3 > `about` 2 > `drawer` 1 > `tour` 0. A text field (search, the dropdowns) keeps Escape for itself
  while it holds typed text or an open list, and while focus is in one the drawer and the tour card ignore Escape.
- Styles the TZ does not give are marked `PROPOSED (needs owner)` next to their constant (map styles in
  `map/style/*`, `--building`, `--map-water-label` and `--popover-w` in `tokens.css`, `ui/Switch`,
  `features/display/DisplaySample`) and listed in L-2 spec §11 (O-49, O-50, O-54).

### How to add something (spec §9.6)

- **A filter:** a definition in `state/urlSchema.ts`; if it changes counts, add its name to `APPLIED_FILTERS` in
  `state/urlActions.ts` (`Reset (n)` counts and clears from that one list) and a named action there; apply it in
  `features/landmark/model/slice.ts` and/or the map source filter; the control under `features/filters/` with its
  words in `copy/en.ts`. A "choose one from a list" filter uses `ui/FilterCombobox` (its rules are
  `lib/filterCombobox.ts`), as Neighbourhood and `Question` do.
- **A map layer:** a source (with `promoteId`) and its layers in a file under `map/style/`, at its slot in the TZ
  order; hover and selection through `setFeatureState`, data through `setData`; colours from `style/tokens.ts`.
  Add runtime layers again on every `style.load`. If a Display toggle should act on it, add its id to
  `style/layerGroups.ts`; add it with `withVisibility` so it never shows a hidden frame.
- **A basemap layer:** a factory in `style/basemap.ts` taking `FeaturesFrom`, used by `basemapTiled.ts` (and
  `basemapSimple.ts` if the GeoJSON files have it); new geometry comes from `scripts/geo/` (a source-layer of the
  archive) and must be OGL (OS or ONS).
- **An endpoint:** confirm the path and every field in the contract (cite `c:LINE`); raw types in
  `api/contract.ts`, a function in `api/endpoints.ts`, an adapter in `api/mapAdapter.ts`, a key in
  `api/queries/keys.ts` and a hook in the matching `api/queries/` file, re-exported from its `index.ts`. If the
  contract lacks it, stop and raise a backend question.
- **A string:** a key in `copy/en.ts` with its `t:LINE`. If the TZ has no words, write a short plain proposal,
  mark it `PROPOSED (needs owner)` and list it in the block at the top of the file. Never put `≈` in HTML text (the
  UI font subsets lack it); the map's glyphs have it.

## Hard rules and how lint enforces them

| Rule                                                                                                    | Enforced by                                                                                                                                                                                                                                                            |
| ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The browser requests only `/api/v2/*` and `/admin/*`; no CDN, fonts self-hosted                         | `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource` banned outside `src/api/client.ts`; `.sendBeacon` on any object banned; the §6.7 Network check                                                                                                                   |
| Nothing stored in the browser except `air_jwt`                                                          | `localStorage`, `sessionStorage`, `indexedDB`, `caches` banned (also via `window`, `globalThis`, `self`); `.serviceWorker` on any object banned; `.cookie` on any object only in `src/auth/token.ts`                                                                   |
| CSP `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'` | JSX `style`, `setAttribute('style', …)`, `dangerouslySetInnerHTML`, `.innerHTML`/`.outerHTML`, `insertAdjacentHTML` banned; `.createObjectURL` banned; `Worker`/`SharedWorker` banned, also as `new x.Worker`; `assetsInlineLimit: 0`; `npm run preview` sends the CSP |
| Contract names only in the adapter                                                                      | `src/api/contract.ts` importable (statically or with `import()`) only by `mapAdapter.ts` and `endpoints.ts`                                                                                                                                                            |
| Named exports only                                                                                      | `export default` banned in `src/`                                                                                                                                                                                                                                      |
| Hooks used correctly                                                                                    | `react-hooks` rules, `rules-of-hooks` and `exhaustive-deps` as errors                                                                                                                                                                                                  |

Run-time values that markup would otherwise put in `style` (tooltip position, measured sizes, virtual-row offsets)
go into CSS custom properties through `lib/cssVar.ts`. What lint cannot see (computed property names, code inside
dependencies) is caught by the §6.7 DevTools checks in the production preview and by counting strings in the built
chunks (L-2 spec §0.1, below). `eslint.config.js` is unchanged since L-1.

**`pmtiles` inside the bundle (L-2 spec §0.1).** Lint cannot see into dependencies, so pmtiles 4.5.0 was audited:
no storage API, no `eval`, no `new Function`, no worker; its header and directory caches are in-memory `Map`s; it
fetches only the archive's own URL (ours) with a `Range` header. Its never-called `leafletRasterLayer` (it needs a
global Leaflet and an explicit call) keeps one `createObjectURL` and one `GridLayer` in the bundle, because pmtiles'
ESM build cannot be tree-shaken there. The built chunks must count exactly:

| Chunk                     | `createObjectURL`         | `GridLayer` | `Worker(`    | `eval(` | storage APIs, `serviceWorker`, `new Function` |
| ------------------------- | ------------------------- | ----------- | ------------ | ------- | --------------------------------------------- |
| `MapView-*.js`            | 4 (3 MapLibre, 1 pmtiles) | 1 (pmtiles) | 2 (MapLibre) | 0       | 0                                             |
| `maplibre-gl-worker-*.js` | 1                         | 0           | 0            | 1       | 0                                             |
| `index-*.js`              | 0                         | 0           | 0            | 0       | 0                                             |

## Versions (pinned exactly)

| Package                                                  | Version                    | Note                                                                                                                                                                                      |
| -------------------------------------------------------- | -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| react, react-dom                                         | 19.3.1                     |                                                                                                                                                                                           |
| vite / @vitejs/plugin-react                              | 8.3.8 / 6.3.0              |                                                                                                                                                                                           |
| typescript                                               | **6.0.3**                  | Not 7.0.2: typescript-eslint 8.73.0 supports TypeScript `>=4.8.4 <6.1.0`; TS 7 is supported only through its `@typescript/native` 7.1 dev builds. 6.0.3 is the newest supported release   |
| maplibre-gl                                              | **6.19.0**                 | The spec names v5; see below                                                                                                                                                              |
| pmtiles                                                  | 4.5.0                      | BSD-3-Clause. Map chunk only: reads the basemap archive by byte ranges (`PMTiles`, `Protocol`). Audited (above). About 8.3 KB gzip with fflate's `decompressSync`                         |
| fflate                                                   | 0.8.3                      | MIT. Not a direct dependency: pmtiles' `^0.8.2`. Its synchronous `decompressSync` is pmtiles' fallback when `DecompressionStream` is missing; its worker code is unused                   |
| @maplibre/maplibre-gl-style-spec                         | 26.8.0                     | Dev dependency, types only (`StyleSpecification`, `LayerSpecification`): MapLibre 6 no longer re-exports them. Same version MapLibre 6.19.0 depends on                                    |
| @maplibre/geojson-vt                                     | 6.3.0                      | ISC. Dev dependency, build time only: cuts the archive's vector tiles. MapLibre keeps its own nested 6.3.3                                                                                |
| @maplibre/vt-pbf                                         | 4.3.3                      | MIT. Dev dependency, build time only: encodes the tiles (also MapLibre's own dependency)                                                                                                  |
| pbf                                                      | 5.1.2                      | BSD-3-Clause. Dev dependency, build time only: the glyph merge decodes and encodes the glyph PBFs with it (Revision 3 R-14)                                                               |
| mapshaper / @kartore/glyphore                            | 0.7.101 / 0.2.0            | Dev dependencies, build time only (since L-1): the geo build's selection, reprojection and simplification (MPL-2.0); the glyph renderer (MIT OR Apache-2.0)                               |
| @resvg/resvg-wasm / yauzl                                | 2.6.2 / 3.4.0              | Dev dependencies, build time only (since L-1): `geo:preview`'s PNGs (MPL-2.0); reading the OS zips (MIT)                                                                                  |
| @types/geojson                                           | 7946.0.16                  | Dev dependency, types only, for the landmark FeatureCollections given to `setData`. MapLibre 6.19.0 types its GeoJSON API with this same version                                          |
| @types/hast                                              | 3.0.5                      | Dev dependency, types only, for the two rehype plugins (`lib/highlight.ts`, `lib/tableAlign.ts`). The version react-markdown 10.1.0 resolves                                              |
| @tanstack/react-query / react-virtual                    | 5.108.0 / 3.14.26          |                                                                                                                                                                                           |
| react-markdown / mdast-util-gfm, micromark-extension-gfm | 10.1.0 / 3.1.0, 3.0.0      | Safe Markdown for AI answers (drawer area). L-2h: GFM for reading only (`lib/remarkGfmRead.ts`), in place of remark-gfm 4.0.1, whose Markdown writer the map never used (about 7 KB gzip) |
| @fontsource-variable/instrument-sans, inter              | 5.3.0                      | They register the families `Instrument Sans Variable` and `Inter Variable`, used in `--font-ui`                                                                                           |
| eslint / @eslint/js                                      | 10.15.0 / 10.0.1           |                                                                                                                                                                                           |
| typescript-eslint                                        | 8.73.0                     |                                                                                                                                                                                           |
| eslint-plugin-react-hooks                                | 7.1.1                      |                                                                                                                                                                                           |
| prettier                                                 | 3.10.1                     |                                                                                                                                                                                           |
| globals / @types/node / @types/react(-dom)               | 17.14.0 / 24.19.2 / 19.3.0 |                                                                                                                                                                                           |

Fonts and data are not npm packages: the map label glyphs are Noto Sans v2.015 with one glyph (`≈`) from Noto Sans
Math v3.000, both SIL OFL 1.1 (`public/fonts/OFL.txt`, `public/fonts/OFL-NotoSansMath.txt`); the basemap is OS and ONS
data under the OGL (`public/geo/ATTRIBUTION.md`, and the credit line on the map).

**MapLibre 6 and the CSP.** MapLibre 6 ships ES modules only; there is no separate `maplibre-gl-csp` build any more.
Its worker is its own file, `maplibre-gl/dist/maplibre-gl-worker.mjs`. `createMap.ts` imports that file with
Vite's `?url` (emitted hashed under the base path, renamed to `.js` by `assetFileName` in `vite.config.ts`, so any
static server sends it as JavaScript) and passes it to `setWorkerUrl`. For a same-origin URL MapLibre
starts the worker directly (`new Worker(url, { type: 'module' })`); only a cross-origin URL would make it build a
`blob:` URL. Checked in `npm run preview`: no CSP violations, and MapLibre 6 contains no Cache Storage calls
(`caches.open`: 0). MapLibre 6 needs WebGL 2; without it the map region shows the no-WebGL message.

**Build warnings.**

- `A PostCSS plugin did not pass the from option to postcss.parse` appears on every build (it did at L-1 too). It
  is not our configuration (there is none): Vite's bundled postcss-modules adds the CSS of a cross-file
  `composes: x from './other.module.css'` with `css.prepend(<string>)`, which PostCSS parses without `from`, so
  Vite's url-rewrite step warns once. Harmless here, since no CSS file under `src/` contains `url(`; removing it would
  mean dropping cross-file `composes`.
- `chunkSizeWarningLimit` is 1,120 kB in `vite.config.ts`: `MapView-*.js` (MapLibre, pmtiles and the map code, no
  `manualChunks`) is about 1,112 kB raw. The real budget is the gzip check below, not Vite's raw-size warning.

## Checking a build

L-1 spec §9.7 and §6.7 and L-2 spec §12 are the checklists. To run them by hand:

1. `npm run typecheck && npm run lint && npm run format:check && npm run build`: all clean (the PostCSS warning
   above is expected).
2. App JS ≤ 270 KB gzip (t:937; raised from 250 KB by the owner on 6 Dec 2026, at L-2k, when 250 was spent; the first map's
   2.5 s and the start file are unchanged and stay the real check), measured with `gzip -9` (not Vite's report): every app chunk (`index-*.js` and the
   chunks it shares or loads on first use) plus the growth of `MapView-*.js` over L-1's 293,964 B (MapLibre sits
   inside `MapView-*.js`). L-1: index 161,663 B. L-2a (21 Nov 2026): index 167,052 B, MapView 307,650 B, so
   180,738 B. L-2c (30 Nov 2026): app chunks 185.7 KB, MapView 314.0 KB, so about 205.7 KB; 177.8 KB of it is
   parsed before the first map.
3. String counts on every `dist/assets/*.js` (`grep -o … | wc -l`): exactly the table under "pmtiles inside the
   bundle".
4. Start the mock (`node ../mock/server.js`) and `npm run preview`, sign in as company 2 (above), open
   <http://localhost:4173/admin/london/> with DevTools open.
5. Console: no CSP violations. Application: Local/Session Storage, IndexedDB, Cache Storage and Service Workers
   empty; Cookies only `air_jwt`. Network: requests only to `/api/v2/*` and `/admin/*`; every
   `london-*.pmtiles` request answers 206; no geometry GeoJSON (`boroughs`, `water`, `parks`, `roads-*`, `rail`) in
   tiled mode, only the label files; `/questions` once, beside `/points`. `vite preview` gzips its 206 answers only
   when asked (curl, Node); Chrome sends `Accept-Encoding: identity` with Range requests, so it gets plain 206s.
6. The first view of all London must be ≤ 400 KB on a server that gzips `.geojson` (Vite does not compress, so the
   dev server shows about 417 KB): 205 KB on a production-like server (21 Nov 2026); L-2c 209.5 KB on the same
   kind of server (204.5 KB by the geo build's own check).
7. Fallback: rename the archive in `dist/geo/` (or block it in DevTools). Vite answers with its `index.html` and 200,
   a real server with 404: either way one `console.warn`, the L-1 map, no banner, `roads-b.geojson` only after the
   first zoom ≥ 12.
8. Walk L-1 §9.7 (signed out, Sign out, company 2's plaques and groups, `Whole London` at 1280×800 and 1920×1080,
   the soft edge at 2560×1080, Trafalgar Square's chain, The Ned, the period, the URL, the mock switches, 1024 and
   900 px) and L-2 spec §12's per-item list (fractions, the `Question` dropdown, `Show {date} only`, the `Model`
   switch, the Neighbourhood dropdown, the line above the map, `Display`, the rings, `Not asked yet`).

## Deployment notes (for the server team)

- Static files under `/admin/london/`; hashed `assets/*` with a long cache; `index.html`, `geo/*` and
  `fonts/*` with ETag revalidation, except the hashed archive (below).
- Headers: the CSP above plus `frame-ancestors 'none'`, and `Referrer-Policy: no-referrer`.
- MIME types: the MapLibre worker is a module script, so it must come as JavaScript; the build names it
  `maplibre-gl-worker-*.js` (not `.mjs`), which every server knows. `.geojson` as `application/geo+json`, added
  to `gzip_types`; `.pbf` as `application/x-protobuf` (any type works for both: the map reads them with `fetch`).
- **The basemap archive needs HTTP Range (L-2 spec §0.2, §3.15; question D-1).** `geo/london-<sha8>.pmtiles` (about
  33 MB) is read by byte ranges: the server must answer `Range: bytes=…` with `206 Partial Content`, `Content-Range`
  and `Content-Length`, and `416` when the range cannot be satisfied. Serve it as `application/octet-stream` and
  **never gzip it** (its tiles are gzipped inside). The name carries a content hash, so a long cache is safe; keep
  the previous archive for one release so a tab left open across a deploy gets no 404. Without Range (a `200` with
  the whole file) the app aborts the download and draws the L-1 map, with one `console.warn` and no banner.
- The owner's staging check (the app never contacts staging):
  `curl -s -D - -o /dev/null -H "Range: bytes=0-16383" https://<staging>/admin/london/geo/london-<sha8>.pmtiles`
  → `206`, `Content-Range: bytes 0-16383/<size>`, `Content-Length: 16384`, no `Content-Encoding`.
- The release zip grows by about 33 MB (the archive), from about 3 MB at L-1 (D-1).
- Staging test of 19 Nov 2026 (AI check build 55-42): the site rides inside the AI check release zip as its
  `london/` folder. Rails' public file server answers `/admin/london/` with `london/index.html`, the way it
  answers AI check's `analytics/` copy; AI check's header link "Map ↗" opens it in a new tab. Rack's file server
  answers Range requests; whether staging's front server passes them through untouched is D-1.
- No fallback rewrite while the app is one page.

## Public build (aimpex.co)

The same map, open to everyone at the root of <https://aimpex.co/>, reading the data from
`https://aiconnectplaces.com/api/v2` with no token. What it asks the backend for, field by field, and what the backend
must change first: [`../docs/map-public-api.md`](../docs/map-public-api.md).

```sh
npm run build:public                                          # into dist-public/; dist/ stays the signed-in build
LONDON_API_ORIGIN=http://localhost:3000 npm run build:public  # another API origin (here the local mock)
LONDON_PUBLIC=1 npm run preview                               # serves dist-public/ at / with the public CSP
```

What differs from the signed-in build (one switch, `LONDON_PUBLIC=1`, read in `vite.config.ts`; the app sees it as
`PUBLIC_MODE` and `API_BASE` in `src/config.ts`; the signed-in build behaves exactly as before, the minifier drops
the public branches from it):

- Base path `/` instead of `/admin/london/`; output `dist-public/`; release name `L-2m-public` unless `LONDON_BUILD`
  is set. API origin from `LONDON_API_ORIGIN` (default `https://aiconnectplaces.com`); the preview's CSP adds it to
  `connect-src`.
- No account: the `air_jwt` cookie is never read or written, requests carry only `Accept: application/json` (no
  `Authorization`; still `credentials: 'omit'`, `cache: 'no-store'`, `redirect: 'manual'`, four at a time), and a
  401, 403 or redirect is an ordinary error, never `Session expired`. No `Sign in`, `Sign out`, `← AI check`, Service
  panel or signed-out card.
- No `Seen by`: `/offerings` and `/places` are never requested and `as` in a link is ignored. The API calls are only
  `/points`, `/point_categories`, `/districts`, `/questions`, `/llms`, `/responses?question_id=` and
  `/analytics_data/{id}.json`.
- When what the open drawer needs (`/points`, `/questions`, `/responses`, `/analytics_data`) fails, the drawer says
  `Couldn't load this landmark's answers.` with its own `Retry`, in place of skeleton rows that never end. In this
  build every failure (the API still closed, no CORS, an outage, a rate limit) ends there, and on a phone the drawer
  covers the map's banner. The signed-in build keeps the banner alone.

What the backend must provide before it can go live ([`docs/map-public-api.md`](../docs/map-public-api.md) §3):
those seven GETs answered without a token with the public fields only (no `place` in points; no `own`, `offering_id`
or `user_id` in questions; only `category = "question"` rows in responses; no `findings` in analyses);
`Access-Control-Allow-Origin` for aimpex.co on every answer, 404s included; a wrong or expired token still 401; a
server cache and a rate limit. aimpex.co must serve the whole folder (about 45 MB) and answer Range requests for
`geo/london-*.pmtiles` with 206 (see [Deployment notes](#deployment-notes-for-the-server-team)). Locally: the mock's
`PUBLIC=1` (`../mock/server.js` header) serves that public view with CORS, and
`../tests/e2e/london-public.test.js` builds the public bundle against it and checks it in headless Chrome.

## L-2c (as built, 30 Nov 2026)

What L-2c added (spec [`docs/L-2c-spec.md`](docs/L-2c-spec.md), Revision 2), all on contract 1.7.0 and OGL map data:

- **The map.** Boroughs clearer (a soft halo, names to z12) and OS area names (Soho, Mayfair) at z12–14; stations
  by mode and tier (bars for rail and Tube, diamonds for DLR and tram, a stacked mark for more than one kind of
  train; London terminals largest; ORR and NaPTAN decide the middle tier); Thames bridge decks; `Walks` (the Thames
  Path and OS shared-use streets, on by default); `Places to know` (museums, theatres, bridges, parks, markets from
  Historic England, OS and the draft list `scripts/geo/sights/sights.csv`, off by default); more park names; OS name
  capitals fixed (`William IV Street`); credits for the extra publishers only while their layer is drawn.
- **On today's data.** Rings with one colour per radius and `6 min walk` words; Neighbourhood lines for a district
  named like a borough (ONS residents, ORR rail journeys, DCMS museum visits, `No current open data on tourists by
borough.`); the service panel beside `Sign out` (build switch `VITE_SERVICE_PANEL`, on), which replaces the yellow
  failed lines; `Take a 2-minute tour`; `Where models disagree` (Gemini kept out, `lib/sampleRules.ts`); `Also
named`; the concentration line; the `How we count` sheet.
- **Owner questions** Q-1 to Q-14 are open; the night defaults and their one place to change are in the spec's §7.
  Release choice to make: build with `VITE_SERVICE_PANEL=off` if client accounts can sign in to the map (Q-10).

## L-2d (as built, 2 Dec 2026)

What L-2d added (spec [`docs/L-2d-spec.md`](docs/L-2d-spec.md), Revision 2 "as built"), on contract 1.7.1 (nothing
the map reads changed):

- **Small things.** The service panel says `Contract 1.7.1 · Build L-2d`. `Carnaby Street` is named at z16: at z16
  only, of two shared-use streets the longer is placed first (the archive's roads carry `len` on shared lines), so
  Carnaby keeps the name it has at z15 when Ganton Street first fits; Ganton Street is named from z16.5. The test
  server (`../mock/server.js`, shared with AI check) answers in English by default; `ANSWERS_RU=1` brings back its
  old Russian answers for the AI check tests that check a Russian answer (`../tests/README.md`, "English answers").
  The map needed no change for it.
- **Town centres (H28).** A `Base map` row, off by default: the GLA's 234 town centre boundaries (indicative, drawn
  by the local planning authorities, usually the boroughs, for planning), a faint khaki fill from z11 and a dotted
  outline from z13, no names on the map. `town-centres.geojson` is fetched on the first switch-on only; the layer's
  code is a chunk of its own (`map/TownCentresLayer.tsx`), the card another (`features/townCentre/TownCentreCard.tsx`).
  Hover shows `{name} · {kind}` above the pointer, following it inside the centre (keyboard focus shows it above the
  centre's label point, which the focus list keeps in view); a click or tap opens the card: kind and borough, that
  the boundary is indicative (GLA, December 2025), the count of food businesses on the FSA register inside or within
  50 m with its four groups, the register files' dates (13 November to 1 December 2026, from the copy's manifest) and
  our copy's date, its limits, our landmarks within 250 m (or that we have not asked AI about the centre yet),
  `Also here:` for overlapping centres, `Not a ranking`, `How we count`. Nothing ranks, sorts or colours by a count;
  no business name or rating is shown. Keyboard: from z13 a hidden button per centre in view after the landmark
  buttons. Phone: the card docks at the bottom like the tour card; the two are never open together.
- **Access (H38).** No access mark on the map. Three guards, all in one place each:
  - questions about access (`lib/accessQuestions.ts`: step-free, wheelchair, accessible toilet, hearing loop,
    Changing Places, Blue Badge parking, lift access, without stairs …; plain `accessible`, `lift`, `ramp` and
    `Blue Badge` are not on the list) are taken out of `/questions` in `api/queries/questions.ts`, so they and their
    answers are never requested or drawn; the service panel counts them;
  - in every other answer, a sentence or a table cell that names access is replaced by `[access detail removed]`
    (`lib/accessText.ts`, applied in `api/mapAdapter.ts` to the answer text and the places' quotes before any use);
  - a landmark asked only about access is never called `Not asked yet`: the map reads the whole `/questions` list
    for that, and the drawer says "We have asked AI only about access at {landmark}, and we do not show those
    answers. Please check access with the venue."

  How we count says all of this.

- **Numbers (2 Dec 2026).** Archive `london-14844c6d.pmtiles` (32.65 MB; `len` on 148 joined shared-use lines; first
  view of all London 204.7 KB). `town-centres.geojson` 436.4 KB, 112.8 KB gzip, 234 centres; datum check 41.6 m (at
  most 50). App JS 216.0 KB gzip by the rule above (L-2c 205.7): the card chunk 1.6 KB and the layer chunk 3.9 KB load
  on first use. Start JS 180.6 KB gzip (L-2c 177.6) in 8 files instead of 6: rolldown moved React's core out of the
  queries chunk into a chunk of its own (`client-*.js`, 4.5 KB) with its runtime (`rolldown-runtime-*.js`, 0.5 KB),
  because the lazy town-centre chunk uses React without the queries; both are modulepreloaded by `index.html` beside
  the others, so the first-map timing did not move: Fast 4G, 4× CPU, five interleaved runs on this machine, median
  basemap done L-2d 2.36 s, L-2c 2.38 s (budget 2.5 s). No new data request on start; `town-centres.geojson` once, on
  the first switch-on.
- **Checks of the final build (2 Dec 2026, desktop Chrome at 1440, production build with the CSP; the owner's rule:
  the main ~20 %).** Typecheck, lint, format and build clean; `eslint.config.js` unchanged; unit 50/50; geo 23/23; two
  geo runs, the second wrote nothing. L-2d checks 84/84 (town centres, the tooltip above the pointer, the access
  guards, Carnaby); start, CSP and network (G6) 25/25; Display (integration) 83/83; landmark drawer (U5) 65/65 and
  answer level (U4) 60/60 (one `/llms` request in the first scenario of the first run, not seen in two reruns); L-2c
  features with the Neighbourhood lines and the service panel 64/64. Not run: phones, other browsers, the other L-2c
  suites, the staging stand-in.
- **Owner questions** Q-1 to Q-10 of the L-2d spec §7, each with its night default.

## L-2e part 1 (built 2 Dec 2026, night: the drawer features)

What L-2e part 1 added (spec [`docs/L-2e-spec.md`](docs/L-2e-spec.md) §3–§5), on contract 1.7.1, no new endpoint, no
new request on start. Every feature reads answer text and quotes only after the access adapter (`api/mapAdapter.ts`),
through the drawer's cached queries; questions only through `questionsQueryOptions`.

- **Shared text signals** (`lib/textSignals/`, pure, unit-tested): `plainText` (the reader's text of the adapted
  Markdown), `maskTitles` (place titles and the access marker become spaces), `findWord` (whole words, variants,
  apostrophes), `negation`, `quoteSpan` (one sentence or 150 characters, never across the marker), `readableAnswers`
  (analysed answers, English, minus the legal-check models, Q-2; nothing while `/llms` loads or after it failed),
  `words`/`wordList`, `gems`/`gemPhrases`, `links`, `streets`.
- **Answer Replay** (`features/landmark/answerLevel/replay/`, a lazy chunk): `Replay` on the answer's service line;
  the text types again in the same AIQuote (about 40 characters every 100 ms, faster for long answers so it ends within
  10 s; `lib/replayText.ts` cuts the rendered text nodes, never the Markdown), each named place lights with the AI's
  own list number (`Mention.position`; a place named outside the list has none) as it is reached and its row below
  ticks; the counter counts distinct places, not mentions; `Show whole answer`, `Replay again`, `Close replay`, Escape stops;
  reduced motion shows everything at once; the animated copy is hidden from screen readers.
- **Words tab** (`tab=words`; `tab=sources` opens it at Links; a lazy chunk): what was read (and the Gemini line),
  `In AI's words` (24 published words, from 12 answers, a word from 5 answers, per answer, up to 3 different quotes),
  `Hidden gems` (published phrases, the one-place rule), `Streets AI names here`, `Links in these answers` (host names
  written in the text, not sources).
- **What changed in 7 days** (Places tab, under Where models disagree, a lazy chunk opened by its disclosure): two
  London weeks, questions and models of both weeks only, 24 analysed answers a side, two alphabetical lists.
- **Streets AI names** (Display `On the map`, layer token `aistreets`, off by default, signed in only; the map part is a
  lazy chunk, `map/NamedStreetsLayer.tsx`): base map street names within 1 km of the open landmark (read from the
  tiles on `idle` from z13), matched exactly; named streets stay in ink, others fade to 25 %; a caption at the top of
  the map; off, drawer close and style rebuilds restore the paint.
- **AI magnets** (left panel `Across landmarks`, signed in only): nothing before the button; the reader is a lazy
  module (`features/magnets/magnetRead.ts`), one request at a time through the drawer's cache keys, at most 48 answers
  a landmark and 1,200 requests, Stop, progress, kept in memory only (`magnetStore`), says how many landmarks it read.
- **Polish**: an empty `Only {model}` column of Where models disagree folds into `Only {model}: none`; place names in
  the drawer break between words (`overflow-wrap: break-word`); How we count has a section per new feature and the
  text-source line; the service panel says `Build L-2e`.
- **Build**: `vite.config.ts` puts every module the first screen imports statically into one start chunk
  (`codeSplitting` group with the `$initial` tag), so lazy chunks that share a store or the copy with it no longer
  split the start into many small files (without it: 14 start files, +5 KB). Part 1 numbers (gzip -9, README rule):
  app JS 230.0 KB (L-2d 216.0), start JS 181.2 KB in 1 file (L-2d 180.6 KB in 8). String counts as in the table above.

## L-2e part 2 (built 2 Dec 2026, night: the map and open-data features)

What L-2e part 2 added (spec [`docs/L-2e-spec.md`](docs/L-2e-spec.md) §4.6–§4.12, §5), on contract 1.7.1, no new
endpoint, no new request on start. Exports read only the drawer's own cached view (`useLandmarkView`) and carry no AI
text; official statistics are never joined to AI answers.

- **Languages of the borough (Census 2021).** A new geo step (`scripts/geo/layers/borough-languages.mjs`, pure part in
  `lib/borough-languages.mjs`, unit-tested) reads ONS TS024 "Main language (detailed)", version 3 (released 29 Nov
  2022, updated 5 Apr 2023; population "All usual residents aged 3 years and over"; the ONS page, read 2 Dec 2026:
  "All content is available under the Open Government Licence v3.0, except where otherwise stated"), downloaded once
  and pinned like the other context sources (2,008,093 bytes, SHA-256 `d8f0ce7c…`, in the geo cache, never in
  `public/`), and writes `public/geo/borough-languages.json` (5.2 KB): per borough the base (the sum of the 94
  categories; "Does not apply", the under-3s, left out), English, up to 5 other main languages with at least 100
  residents as ONS names them after its group prefix, and the rest. Aggregates ("Any other …", "Other language", "All
  other Chinese") are never named. Under the Neighbourhood lines (lazy chunk `features/boroughs/BoroughLanguages`):
  `English: {n} of {base}`, the languages with their counts, `All other main languages: {n}`, the note and the ONS
  credit. The manifest lists the file and the source; ATTRIBUTION.md has its credit; How we count says it.
- **Compare two boroughs** (`features/boroughs/`): a text button under the Neighbourhood lines, signed out too; a
  modal sheet (lazy) with two borough pickers (A starts at the Neighbourhood's borough, B never offers A) and a table:
  residents (ONS mid-2025), rail journeys (ORR Table 1595, a year and a day on average), visits to national museums
  (DCMS, September 2026, or `No DCMS-sponsored museum here`), the top 3 main languages other than English (Census
  2021), each row with its source and period (`different periods` when they differ); no differences, ratios, colour
  or order by size; the footer names the sources, the licence and `Official statistics, not AI answers. Not a
ranking`. Focus goes to its heading and back to the button.
- **Night view** (Display, a new first group `View`, `night=1`, signed out too): only the base map changes; the
  panels, drawer, cards, Display, scale and credit stay paper. `styles/tokens.css` has a `--night-*` token for every
  map token; `map/style/tokens.ts` reads them while the theme is night (`getMapTheme`), and every layer that adds itself
  reads the tokens at the moment it adds itself, so a switch is one full style rebuild (`map/useMapTheme.ts`,
  `setStyle` without diff) after which the landmark, ring, station, area, Places to know, town centre and Streets AI
  names layers come back in night colours (landmark icons decoded once per theme). A page opened with `night=1` is
  drawn at night from the first frame. Contrast checked numerically: every label at least 4.6:1 on its background
  (water names on water 4.6:1, the rest 5.2–15:1), rings 8–9.4:1, borough lines 3.2:1 (the spec's `#6b655b` was
  2.95:1, so `#706a60`); roads stay faint base lines (1.8:1, the day map has 1.5:1).
- **`Share ▾`** in the header, signed in (How we count · Share ▾ · Service · Sign out): a small disclosure with
  `Postcard (PNG)…` and `Print / PDF…`, both unavailable with `Open a landmark first` until a landmark is open.
  Opening one closes the tour and the town centre card. The map picture (`map/snapshot.ts`, a lazy chunk the map
  hands over through `features/share/shareStore`, so the export chunks import no map code and the map chunk stays
  one file) is always the day map: at night the style switches to day, the canvas is read inside MapLibre's
  `render` event, and the style switches back.
- **Postcard** (`features/share/postcard/`): a modal dialog draws a 1080×1350 PNG on a canvas in the browser
  (Instrument Sans loaded first; colours from the tokens), laid out from the bottom up so the credits and the address
  always fit (finish fix): brand line, `What AI names near`, the landmark, the map picture in a frame 952 px wide and
  360–700 px high, `AI named {P} places in {N} answers here.`, the export concentration line from 24 answers (`The 3
places named most often here appear in {k} of {N} answers.`),
  the models, dates and question, `No ads, no paid placements. Not a ranking. AI can be wrong.`, the OS and ONS credits
  plus the extra credits of the layers pictured, the view's address with `to` and `Made {date}`. Place lines (up to 3,
  the table's order, `{place} · named in {k} of {N} answers here`) only behind an unchecked box, enabled from 24
  answers (`Not enough answers yet for places on a card ({N} of 24).`). Preview `<img src=data:>`, alt text with
  `Copy alt text`, `Download PNG` as a data: URL on `<a download>` (no blob URL: lint bans it). No answer text or
  quote. About 0.7 MB on the mock.
- **Print / PDF** (`features/share/print/`): takes the day-map picture, mounts a print-only sheet in a portal,
  calls `window.print()` and unmounts on `afterprint`. `@media print`: A4 landscape, 12 mm margins, the app hidden,
  white paper (`--print-*` tokens), the TZ's sizes; the brand line, the landmark, the no-ads line, the filter line
  (questions verbatim, models, period, answers), the map picture (150 × 90 mm since the finish; the TZ's "about 150 ×
  100") with the t:1388 warning, `What this map can't tell you` and the sources line under it, the places table
  (Place · Named (of N) · In AI's first 3 (of N), the small-sample colour under 12, up to 20 rows, then `+{n} more in
the Places table online`) with the export concentration line, and one footer row: the credits of what is drawn on
  the left, `Printed {date} · {address}` on the right. One A4 landscape page with 20 rows and the town centres credit
  (checked with Chrome's PDF at the CSS page size). With no analysed answer here (a landmark not asked) nothing is
  printed: `No analysed answers here with these filters, so there is nothing to print.` and `Close`. Ctrl+P without
  the button prints the page as before.
- **How we count**: new sections `Night view` and `Postcard and print`; the Neighbourhood section gains the Census
  and Compare paragraphs when the build has `borough-languages.json`.
- **URL**: `night` (`1` or absent) after `sight`, never in `Reset (n)`; an L-2d or L-2e part-1 link opens unchanged.
- **Numbers (2 Dec 2026, gzip -9, the rule above).** App JS 242.6 KB (part 1 230.1): the new lazy chunks are
  Compare 2.0 KB, Postcard 2.8 KB, Print 1.8 KB, the export facts 0.7 KB, the map picture 0.7 KB, the languages
  lines 0.5 + 0.7 KB; Night view adds about 0.5 KB to the map chunk, which stays one file (`MapView-*.js`, 315.2
  KB). Start JS 184.4 KB in 1 file (part 1 181.2; see Known gaps). First map, Fast 4G, 4× CPU, five interleaved
  runs: median L-2e 2.381 s, L-2d 2.375 s (budget 2.5 s; measured one build before the final one, below). String
  counts as in the table above. No new request on start; `borough-languages.json` once, with the first borough's
  lines or Compare. The geo build's second run wrote nothing (the archive `london-14844c6d.pmtiles` is unchanged;
  `manifest.json` `builtAt` is now 2026-12-02, the Census download date).
- **Checks of the final build (desktop Chrome at 1440, production build with the CSP, mock company 2; the owner's
  rule: the main ~20 %).** Typecheck, lint, format and build clean; `eslint.config.js` unchanged, no new
  eslint-disable; unit 71/71 (6 new: the languages file, Compare's rows, the postcard and print words, the view
  address); geo 26/26 (3 new: the TS024 copy gives 33 boroughs, the base equals the sum, no aggregate named). One
  check per part-2 feature 36/36 (no request on start; languages for Westminster; Compare: focus, B never offers A,
  four rows with sources, Escape; Night view: on, the URL, the layers back, panels paper, reload, off; Postcard:
  1080×1350, not blank, day map at night, places option off under 24, download name, alt, focus back; Print: print
  media shows only the sheet with table, warning, credits and address, no AI text, `afterprint` closes it; Share with
  no landmark; signed out: no Share, Night view and Compare work; allowed requests only; storage empty). Part-1
  checks 32/33 (the one failure is the mock's `/favicon.ico` 404 during the harness's re-sign-in, as in part 1).
  Core L-2d regression: Display integration 83/83 (adapted: the `View` group is left out of its switch list and
  signed out focuses `Night view` first), L-2c features with the Neighbourhood lines and the service panel 64/64
  (adapted: base map built 2026-12-02), landmark drawer (U5) 65/65, start, CSP and network (G6) 25/25; INTEG, U5
  and G6 ran one build before the final one (that build differed only in where focus returns after Compare and the
  postcard). Not run: phones, other browsers, the other suites (the owner's weekly slot).

## L-2e finish (2 Dec 2026: review fixes, checks, release)

Two independent reviews of the part 1 + part 2 build (a "does everything work" pass in desktop Chrome and an honesty
pass that recomputed every number from the mock) found 10 real problems; all 10 are fixed, none rejected (spec §R):

- **Negation with a typographic apostrophe** (`lib/textSignals/negation.ts`): the look-back text is read with `’` as
  `'`, so `isn’t quiet` no longer counts as "quiet" and `isn’t a hidden gem` no longer makes a gem row.
- **Replay numbers and counter** (`answerLevel/replay/ReplayView.tsx`): the badge is the AI's list position; a place
  named outside the list has none, and the end line says so (`replay.orderSome`); the counter and the live region
  count distinct places, not mentions.
- **Quoted words** (`words.ts`, `gems.ts`, `copy.words.line`, `copy.gems.line`): a row quotes only what AI wrote:
  `AI said “buzzy” …` (never the headword “buzzing” when only the variant was used), `AI said “tucked away” about
{place} …` (never a fixed “hidden gem”).
- **One-place rule** (`gems.ts`, `quoteSpan.sentenceBounds`): read on the whole sentence, not the 150-character quote.
- **Postcard credits cut off** (`postcard/drawPostcard.ts`): laid out from the bottom up; the map frame shrinks
  (360–700 px) and place lines give way (said) before any credit or the address.
- **Postcard of another area** (`map/snapshot.ts`): when the landmark is not in the middle half of the crop, the camera
  jumps to it for the picture and back.
- **Unnamed "3 places"** on exports (`copy.postcard.concentration`, `exportFacts.ts`): `The 3 places named most often
here appear in {k} of {N} answers.` on the postcard and the print.
- **Print on 2 pages** (`print/PrintSheet.module.css`, `MAP_ASPECT`): map 150 × 90 mm, smaller gaps, a footer row; one
  page with 20 rows and the town centres credit.
- **Print for a landmark not asked** (`print/PrintSheet.tsx`): no sheet and no print dialog, the honest line and Close.
- **"+n more on the map"** (`copy.print.more`): `+{n} more in the Places table online`.

**Checks of the release build** (desktop Chrome at 1440 only, the owner's rule; production build with the CSP via
`vite preview`, mock company 2):

- Typecheck, lint, format, build clean; `eslint.config.js` unchanged; no new eslint-disable. Unit 75/75 (4 new in
  `scripts/unit/l2eFixes.test.mjs`: curly apostrophes, spellings found, gem phrase and whole-sentence rule, export
  words); geo 26/26 (not re-run: no geo change since part 2).
- One check per review fix and the album, `final-check` (scratchpad): 25/25 — Replay on four mock answers (counter =
  distinct places, e.g. 9 rows / 8 places; every badge = that place's list position; the end line exactly when a place
  has no number), word rows quote spellings their quotes contain, the postcard with 3 place lines and the town centres
  credit draws nothing below y 1310, the postcard after panning to Camden is taken at Trafalgar Square and the camera
  returns, print = 1 PDF page (mock at night; 20 rows with the centres credit), The Ned prints nothing and says so,
  What changed, Streets, Magnets, Night view, Compare, signed out; allowed requests only, no console errors, storage
  empty apart from `air_jwt`.
- Part-2 check 36/36; part-1 check 32/33 (the one is the mock's `/favicon.ico` 404 on its own login page during the
  harness's re-sign-in, as before). Core L-2d regression on this build: INTEG 83/83, L-2c features 64/64, U5 65/65,
  G6 25/25.
- Numbers (gzip -9): app JS 243.6 KB of 250 (part 2 242.6); start JS 184.5 KB in 1 file; first map median, Fast 4G,
  4× CPU, five interleaved runs: L-2e 2.397 s, L-2d 2.369 s (budget 2.5 s). String counts exactly as the table above.
- Not run (the owner's weekly slot): phones, WebKit, Firefox, the other suites.
- Album: `london-releases/L-2e-screens/` (24 PNGs at 1440 × 900, the postcard PNG and the print page, and
  `manifest.json`, which names every browser-only edit of mock data).

## L-2h (as built, 4 Dec 2026: contract 1.8.1 and Europe)

What L-2h added (spec [`docs/L-2h-europe-spec.md`](docs/L-2h-europe-spec.md), Revision 1 "owner's decisions"), on
contract 1.8.1. No new endpoint is called: the language, time of day and days come embedded in /questions (the
/languages and /dayphases rows), so a backend "Night" phase appears by itself. The access filter runs first as before.

- **Contract 1.8.1 in the data layer.** `Question` gains `language {id, code, title} | null`, `dayphase {id, title,
from, to} | null` and `wdays` (known day titles, Monday first); `languageCodes` and the tag rule are gone
  (`lib/language.ts` now holds the weekdays, the hours text, the `lang`/`phase` scope and the facets). Read
  defensively in `toQuestion`; a malformed value is "not given". `point_category.image` (/uploads) is never read or
  requested. The service panel says `Contract 1.8.1`.
- **Language and time-of-day filters** (drawer, above every tab, lazy chunk `QuestionFacets`): `Language` and `Time
of day` chip rows like the Model chips, `Any …` first, `{title} {n}` / `{title} {from}–{to} · {n}`; each row's
  counts ignore its own filter and apply the other, `llm` and `q`. Shown with two values at the point or while set.
  URL `lang` (the contract code, `lang=french`, not ISO) and `phase` (a day phase id), both replace, both in `Reset
(n)`, dropped when no question carries them. They narrow the landmark to its matching questions before the slice
  (`useLandmarkView`), so tabs, Places, Words, Answers, the model chips (drawer and header), failed lines and What
  changed all follow. Empty state: `No answers to questions in French [asked in the morning] here in this period.` with
  `Show all languages` / `Show all times of day`. The Words tab reads every answer: all answers are in English, also
  to French questions (backend answer 143, 5 Dec 2026).
- **Days and times on questions.** The Questions tab shows `French · Morning 8–10 UTC · Fri, Sun` under a question
  (no days set: `Every day`, backend answer 139; screen readers: `Asked on Fridays and Sundays`). What changed adds `Some questions are asked on selected
days only.` when any question in the filters has days. Hours are UTC hours (backend answer 140) and always
  written with `UTC` (chips, Questions tab, How we count), never converted to London time. The map never calls
  /languages or /dayphases: both filters come from the question objects.
- **Europe** (`features/europe/`, lazy chunk `EuropeView`; `geo/europe.json` loaded on first need). The `London |
Europe` switch (top-left of the map region, everyone signed in, URL `area=europe`, push, not in `Reset (n)`). A still
  SVG of the 36 countries whose capital lies west of Warsaw, and Poland (Natural Earth ADM0_A3 list in
  `scripts/geo/config.mjs` `EUROPE`), framed on them; France always tinted (`--europe-accent`) plus every drawn country
  holding one of our points; our points outside London as plaques (a click opens the drawer; second line = the
  language mix of their questions), London as one mark that switches back, a dashed line `{n} questions asked from
{title}`. The London map stays mounted under it with `inert`. A point is a Europe point when the browser's
  `isPointInPath` puts it inside a drawn country's path; others stay only in `Outside the map`. Europe points keep
  their `Outside the map` row, `{title} · on the Europe map` (a click shows Europe and the drawer). Far points get the
  drawer note `Asked from {title}, outside London. …`.
- **Geo.** `scripts/geo/layers/europe.mjs` (Natural Earth 1:50m Admin 0 v5.1.2, GitHub tag, pinned by size and
  SHA-256 in `CONTEXT_SOURCES.naturalEarthCountries`; public domain, the one non-OGL source, credited "Made with
  Natural Earth."): parts wholly inside lng −25…32 / lat 34…72, mapshaper 15 %, Web Mercator, 1000-wide viewBox, path
  data at 0.1. `europe.json` 15.6 KB, 6.3 KB gzip. In the full build (step 5) and alone: `npm run geo:build -- europe`
  (only this file, plus its source in `manifest.json` and its section and licence line in `ATTRIBUTION.md`; a second
  run writes nothing). `manifest.json` `builtAt` is now 2026-12-04 (the newest pinned download).
- **How we count**: a section `Languages, times and days` (the language is our admin's, never read from the text; all
  answers are in English; hours in UTC, never across midnight; every day unless days are set; what "asked from" means) and, when the build has `europe.json`, `Europe` (the
  rule and the Natural Earth line).
- **Checks (minimal, the owner's word).** Typecheck, lint, format, build clean; unit 84/84 (new
  `scripts/unit/questionFacets.test.mjs`, with one test that GFM tables still parse). One look in desktop Chrome at 1440 on a scratchpad copy of the mock with a
  Paris point and French questions (deleted after; `../mock/server.js` untouched): Europe, France outlined, Paris opens
  its drawer, `French` changes the counts (Trafalgar Square: Answers 32 → 16, `Reset (1)`), no request for
  `europe.json` at start, requests and storage as the hard rules.
- **Numbers (gzip -9, the rule above).** App JS **245.2 KB of 250** (L-2g 246.1): start bundle 183.1 KB (L-2g
  186.9), `EuropeView` 2.0 KB and `QuestionFacets` 0.8 KB lazy, `MapView` growth unchanged (21.2 KB). The first build
  was 252.2 KB, over the budget; the finish replaced remark-gfm with its two parser parts (`lib/remarkGfmRead.ts`): the
  same GFM reading, without mdast-util-to-markdown (about 7 KB gzip that the map never ran). MapLibre's worker chunk
  stays outside the count, as before. After the backend answers (5 Dec 2026): app JS still 245.2 KB (245,178 B),
  start 183.2 KB; checks typecheck, lint, build, unit 84/84, one look in Chrome 1440.

## L-2i — names level 2, one question as a filter, Areas AI names, Europe clearer (as built 5 Dec 2026)

- **Level 2 (`docs/L-2g-names-spec.md` "Level 2").** `src/lib/placeNames.ts` now also compares names without spaces
  and with the last word singular (`The T-Rooms` = `T-Room`), and takes off the end of a name, while a real name is
  left, an area name from our geo files (`Gail's Richmond` → GAIL's, `Pret A Manger Waterloo` → Pret, `Long Black
Richmond` → Long Black), a type word (café … canteen: `Pembroke Lodge Café / Tea Rooms / Tearooms` are one place) or a
  linking word. Guard: `Richmond Café` and `Café` stay as they are. New data: `typeWords`, `genericWords`, `connectors`,
  `notAreas` in `placeNames.data.json`; 851 area names in `src/lib/placeAreas.data.json`, written by
  `scripts/names/areas.mjs` from `public/geo/borough-labels.geojson`, `stations.geojson` and `town-centres.geojson`
  (no new source). The area file is emitted as data (`?url`) and read once by `src/api/placeAreas.ts` through
  `getStaticJson` beside the first answer's analysis, so it is not app JS. `also written as: …` (was `also written:`)
  hides spellings that differ only in apostrophes or capitals. How we count `Names we join` says the rule with the
  type-word list.
- **One answer's list.** `src/lib/answerPlaces.ts`: quotes lose Markdown emphasis, table pipes and table rule lines
  (`cleanQuote`, in `mapAdapter.toMentions` before the access filter); one answer's list shows one row per place (first
  position kept, the best quote: prose first, then the longest sentence with the name; `mentioned again` when
  repeated), heading `Places AI named in this answer, in the order it named them`.
- **One question as a filter (`docs/L-2i-spec.md` §A).** A question picked in the `Question` dropdown or the Questions
  tab (`q`, already in `Reset (n)` and the URL) filters the whole drawer and the map's AI layers through the one slice:
  tabs, Places, Answers, Words, What changed, model chips, Streets AI names, Areas AI names and the Europe line. A band
  under the tabs: `Showing one question · Show all`.
- **Areas AI names (§B).** Boroughs, stations and town centres of our own geo files named in the slice's answers get a
  dot and `{name}` / `named in {k} of {n} answers` on the map, with a caption (honest empty state; `The places AI named
have no position on our map`). Display row `Areas AI names` (`aiareas`, on by default, signed in, while a landmark is
  open), in the Streets AI names chunk. Data `src/lib/namedAreas.data.json` (833 rows with one position each), written by
  `scripts/names/namedAreas.mjs` from `borough-labels.geojson`, `town-centres.geojson` and `stations.geojson`, emitted as a
  data file (11.9 KB gzip, fetched on first use). Matching in `src/lib/namedAreas.ts` (exact, whole words, place titles
  masked, longest first, once per answer). How we count: `Areas AI names`.
- **Europe, clearer (`docs/L-2h-europe-spec.md` "L-2i").** The switch reads `Questions from the UK` | `Questions from
other countries`; a line on top built from the points and their questions' languages; one list per country with
  points; zoom and drag (wheel, pinch, `+` `−` `Reset view`, keys); `Loading Europe…` at once; the Europe chunk and
  `europe.json` prefetched 4 s after the first map's first `idle` (`map/useEuropePrefetch.ts`); the line follows `q`.
- **Budget work (L-2i).** `vite.config.ts` `build.modulePreload.polyfill: false` (0.2 KB; old Safari before 17 only
  loses the early fetch of lazy chunks); the Areas layer shares the Streets chunk (no chunk header and shared-module
  split of its own, about 0.5 KB); it gets the map's tokens and font as a prop, so `style/basemap` and `style/tokens`
  stay inside `MapView` (a split there cost about 1 KB); the Europe words reuse `copy.plural` and `joinAnd`.
- **Review fixes (end of the night).** Names: a cut never leaves a name ending on `of`/`and`/`the`/`a`/`an`
  (`joiners`: `Museum of Richmond` ≠ `Museum of Croydon`); title words (queen, king, prince, duke, lord, lady, royal,
  st, saint…) are generic (`Queen Victoria` ≠ `The Queen`); `guardAreas` (Soho, Mayfair, Kew, Sheen, Fitzrovia…), a
  hand list used only by the guard, keeps `Soho Café` and `Kew Bakery` whole; AI check `texts.js` carries the same.
  Areas AI names: a match inside a longer proper name does not count (`Royal Albert Hall`, `Queen Victoria Street`,
  `Victoria Embankment`, `Victoria and Albert Museum`), except before Station / Tube / Market / High…
  (`namedAreas.inLongerName`). Quotes: list marks (`- `, `1. `) off, a lone `*` stays. A failed read of the area file
  is a failure with Retry, never "not analysed" for every answer (`queries/mentions.ts`). Budget: `vite.config.ts`
  plugin `slim-json-data` leaves out of the bundle the `about` text and forms that repeat the display name of
  `placeNames.data.json` (0.4 KB; the file and AI check's copy keep them).
- **Checks (minimal).** Typecheck, lint, format, build clean; unit **93/93** (after the review fixes; was 90/90) (new `scripts/unit/l2i.test.mjs`; the AI
  check parity test passes now that AI check carries `PLACE_NAMES` and `PLACE_AREAS`). Looks in desktop Chrome 1440 on a
  scratch copy of the mock (deleted after): the level-2 joins and one answer's list (first pass); then Areas AI names at
  Trafalgar Square, a picked question (`?q=2&anchor=2`, the band, Answers 32 → 16), Europe with the line on top, France
  · Paris, zoom and drag, Paris's drawer with one question (`Showing 1 of 2 questions asked from Paris`); no Europe
  request in the first 3 s, the prefetch at about 4.4 s; requests, cookies and storage as the hard rules; no console
  errors. Screens: `london-releases/L-2i-screens/`.
- **Numbers after the review fixes:** app JS **249.9 KB of 250** (249,929 B), start bundle 184.9 KB; 0.07 KB left: the next feature needs a cut or a bigger budget (owner).
- **Numbers before the review fixes (gzip -9, the rule above).** App JS **249.7 KB of 250** (L-2h 245.2; after the names part 246.7): start
  bundle 185.0 KB, `MapView` growth 21.5 KB; lazy: `EuropeView` 3.6 KB (2.0), the Streets chunk with the Areas layer
  3.1 KB. The first L-2i build was 251.3 KB (over); the budget work above brought it under. Data files, not app JS:
  `placeAreas.data-*.json` 4.8 KB and `namedAreas.data-*.json` 11.9 KB gzip, each fetched on first use.

## Known gaps (L-2h)

- **Backend answers of 5 Dec 2026** (139–145) are applied: hours in UTC, `Every day`, French-question answers read
  (they are in English). No server language filter yet (`/responses?language_id=` comes later); the map filters
  questions itself. `point_category.image` (145) is still the owner's decision.
- **Europe** has light zoom and drag since L-2i; two points very close together still overlap their plaques at 1×
  (zoom separates them). Country labels only for France and the United Kingdom.
- **L-2i: app JS is at 249.7 KB of 250.** The next feature needs room first (candidates: GFM footnotes, about 2 KB,
  rarely written by AI; or a larger budget, the owner's call). Areas AI names labels can crowd at whole-London zoom when
  many areas are named; the places themselves still have no position (not in the API).

## Known gaps (L-2e)

- **Start JS** is 184.5 KB gzip, 3.9 KB over L-2d (the spec allowed 2 KB for all of L-2e; part 1 +0.6, part 2 +3.2,
  the finish +0.1): the wording of the L-2e features lives in `src/copy/en.ts`, which the start bundle holds. The
  first-map median did not move (L-2e finish, below). Fix if wanted: one copy file per lazy feature (spec Q-10).
- **Night view** rebuilds the style, so the visible tiles are drawn again (a short blank of the base map). The
  exports switch a night map to day and back for their picture: two rebuilds and a visible flash.
- **Postcard and print** take the map as it is drawn at that moment (its zoom and the layers on); if the landmark is
  not in the middle half of the picture the camera jumps to it and back (a visible jump). The focus ring of a
  keyboard-focused landmark is not hidden for the picture. Postcard place lines give way (and say so) only if the
  credits and the address take more than the room left at a 360 px map, which no state on the mock reaches. `Share ▾` hides below 600 px with How we count (the
  header's narrow rule); phones were not in scope.
- **Census**: the languages are perturbed by ONS for privacy and are from 21 March 2021; Compare shows the top 3
  only; MSOA level, household language and proficiency are not built (spec §10).

## Known gaps (L-2d)

- **Ganton Street** is not named at z16.0–16.4 (it was named there in L-2c; named again from z16.5). The price of
  Carnaby Street at z16 (Q-4).
- **Town centres**: boundaries are indicative, and register coverage differs by borough (rows with a position 68 %–96 %
  per authority), so centres are never compared. A register address can sit on the road or the opposite frontage,
  hence the 50 m margin; virtual offices and concession stores can inflate a count (the build's review list names
  every register position with more than 20 counted rows: 17, to be looked at by a person before release). An
  independent recount matched 230 of 234 centres exactly; the other 4 (Balham, Covent Garden/ Strand, Roman Road
  (west), Victoria Street) differ by 1–2 rows of businesses on the 50 m line, a projection difference between tools.
  The counts are frozen at the pinned copy (Q-5). The card measures our landmarks on the 5 m-simplified outline.
  `King's Cross/ St Pancras` and `Kings Cross` do not overlap (21 m apart on the corrected outlines);
  `Covent Garden/ Strand` lies wholly inside `West End`. The GLA file names Stratford's planning authority LLDC and 6 centres the City
  of London Corporation, hence "usually the borough".
- **Access guards**: a phrasing outside the list in `lib/accessQuestions.ts` would still show, in a question or in
  an answer. The sentence rule splits on `.`, `!` and `?`, so an abbreviation (`St. Paul's … step-free`) can leave
  its first word before the marker; a phrase split over two lines is not seen. A removed sentence can hold a place's
  only mention in the text, so that mark is not drawn in the answer (the place still counts, as the backend
  analysed the full answer).
- **Start files**: two more small JS files than L-2c (above), within the timing budget.

## Known gaps (L-2c map)

- **Street names equal to a landmark's** (OS `Trafalgar Square` beside the landmark at z17): the planned hide rule
  (spec §8, `labelsToHide.ts`) is not built.
- **T1 marks are always drawn** (fix of 30 Nov, so terminals never vanish at z12–13); next to a landmark the mark can
  touch the landmark's name (Charing Cross beside `Trafalgar Square` at z12–13). Names still give way.
- **T2 names at z14** sit under the A-road names (so `Charing Cross Road` keeps its label); from z15 they are above
  the street names again. In the rare case where a T2 mark is crowded out at z14, its name can show alone.
- **Walks**: the Thames Path is drawn z12–14 only (it lies up to about 60 m off the OS river edge in places); shared
  streets show on the archive map only. Footbridges and the Millennium Bridge have no OGL geometry or position.
- **Places to know**: the list is a draft for the owner (Somerset House flagged); Barbican Centre and @sohoplace marks
  may sit 50–100 m from the building's middle; HMS Belfast is absent (no OGL position).
- **Area names**: OS has none for Covent Garden, Chinatown, Bankside or Canary Wharf.
- **Neighbourhood lines** depend on `/districts` titles equal to borough names (B-16); not shown for the mock's
  `city`.

## Known gaps (L-2c features)

The L-2c features (spec §3, §4) are built on contract 1.7.0 and on what the session has loaded; these are their
limits as made, each also a line of the spec's §7 or §12.

- **Service panel (§4.2, Q-10, Q-11).** Shown to every signed-in account while `VITE_SERVICE_PANEL` is not `off`: the
  contract has no role flag (B-18). It lists problems only from the landmarks opened in this session (no bulk
  loading, Q-11 (c)), so `Service · {n}` grows as landmarks are opened. With every answer of a landmark empty, the
  drawer shows its empty state and the `· {k} empty answers left out` clause has no caption to end; the panel still
  lists them.
- **Neighbourhood lines (§3, Q-8).** Shown only when a district's title is exactly a borough's name (`&` = `and`,
  case-insensitive). What `/districts` holds on production is B-16; the mock's `city` matches nothing.
- **Tour (§4.3, Q-13).** Stops are production titles (`src/features/tour/tours.ts`); on the mock the tour hides. A stop
  is judged only when its answers arrive (one stop ahead), so `Stop {i} of {n}` can shrink, and the card can turn to
  `Not enough answers yet for a tour.` after a first stop has shown. A stop whose `/analytics_data` keeps failing stays
  `Loading answers…` (Exit always works). When the visible map is narrower than the card (a phone, or the drawer
  over most of the map) the card docks at the bottom of the window above the drawer, which keeps its height free;
  in the page's reading order the card still comes before the drawer. The agreement stop waits for `/llms` and is
  skipped if `/llms` fails.
- **Where models disagree (§4.4, Q-12).** Gemini is matched by name (`gemini`, `google` in the label or provider of
  `/llms`); nothing is compared until `/llms` has loaded, and nothing if it failed (`features/models/modelComparison`);
  a model id a loaded `/llms` lacks cannot be judged and stays comparable. With `llm` set, the section loads the
  places of the other models' answers too (the comparison ignores `llm`).
- **Also named, concentration (§4.5, §4.6).** Places are joined by the L-2g name rule below (exact after cleaning,
  plus the open chain list); similar names stay apart (`Monmouth` / `Monmouth Coffee Company`, H §2 I1). "Coffee answers" need a question category the contract lacks, so with one question picked the line says
  `answers to “{question}”` instead.
- **How we count (§4.7).** The two `{owner-confirm}` sentences are off (`src/config.ts` `METHODOLOGY_CONFIRMED`); the
  source notes follow the publishers in `geo/manifest.json`, so a build without a source never names it.
- **One name for one place (L-2g, `docs/L-2g-names-spec.md`, as built 4 Dec 2026).** `src/lib/placeNames.ts` cleans a
  name (accents, case, every apostrophe kind, `&` = `and`, punctuation, leading `The`, trailing `Ltd`/`Limited`) and
  keys a place by it: a form of the open chain list (`src/lib/placeNames.data.json`, 30 chains, e.g. `Pret` = `Pret A
Manger`) → `c:<chain>`, else `n:<cleaned name>`, a blank name → `id:<recognized id>`. Nothing fuzzy; L-2i adds level 2 (area
  suffixes and type words, see the L-2i section). `api/mapAdapter.toMentions` drops stop-listed websites and apps (Google,
  Tripadvisor, Deliveroo, …, exact after cleaning; `Time Out Market` stays) before ordinals are given, after the
  access filter, and keeps their distinct ids in `hidden`. Places table, agreement, Also named, concentration, What
  changed, AI magnets, hidden gems, the tour and the exports group by `place.key`: one answer counts once per key; the
  row name is the chain's display name, else the most frequent spelling (ties: first seen), with `also written: …`
  under joined rows (a spelling that differs only in the kind of apostrophe is shown once). Under the Places table and under one answer's list: `{n} mentions of websites and apps not
shown` (unit = mentions: per answer, the distinct sites it named, summed). One answer's numbered list is not joined.
  How we count lists every chain and the stop list (`Names we join`). AI check keeps an exact copy of the JSON in
  `texts.js` (`PLACE_NAMES`); `scripts/unit/placeNames.test.mjs` checks they are equal. City-wide joining for public
  numbers stays with the backend (K-74).

## Known gaps (L-2a)

What L-2a shows is true on contract 1.6.0, but some numbers mean less than they seem. These are stated here and in
the release notes (`london-releases/История сборок.txt`); none is a bug to fix in the frontend.

**What the fractions cannot exclude (L-2 spec §2.1).** `Named (of N)` and `In AI's first 3 (of N)` are now on.

- An answer whose places were not extracted but which the backend returns as `mentions: []` counts as "named
  nothing" (B-15). Only a 404 from `/analytics_data` is left out and said (`{k} of {n} answers aren't analysed yet…`,
  O-32).
- `negative_mention` cannot be excluded (№12), so `named` can be overstated (t:409).
- Test and stability runs are counted like any other answer: 1.6.0 has no `run_kind` (№3).

**`Not asked yet` is a stand-in (L-2 spec §2.10, §0.6).** A landmark is drawn `Not asked yet` when it has **no geo
question** in `/questions`. Every other landmark stays the neutral plaque and is never called "asked": a question
without answers is possible, and the real asked status needs №3.

- The map and the drawer agree in one direction only. The drawer calls a landmark not asked when it has no geo
  question **or** no counted answer in all time; the map knows only the first. So a landmark with questions but no
  counted answer is a neutral plaque on the map, opens `We haven't asked AI about … yet.`, and can appear in another
  drawer's `Nearest landmarks with questions:`. The map cannot know more without `/responses` per landmark (the N+1
  the TZ rules out, t:1216); №3 closes it.
- **B-7 caveat.** The mock scopes `/points` and `/questions` to the signed-in company. If staging and production do
  too, a landmark whose questions belong to another account looks `Not asked yet` to everyone else, and is left out
  of `Nearest landmarks with questions:`. Whether admin mode sees every geo question is B-7.

**Three counts, three definitions.**

| Where                                                               | What it counts                                                                                                                                                                                                                                                                                                                                                                                             |
| ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The Places note `Counts include all {k} questions…` (L-2 spec §2.1) | k = the distinct questions **among the analysed answers in the current filters**. It can be smaller than the number of rows in the `Question` dropdown right above, which lists every geo question of the landmark, including those with no answer in the period. Both are true; they count different things                                                                                               |
| A Neighbourhood row's `{n} landmarks` (§2.5.2)                      | Every landmark of that district **that the map can place**: plaques and `Not asked yet` dots alike, business points included; landmarks listed under `Outside the map` are not counted. `No landmarks yet` = the district has no `/points` row; `None on the map` = it has rows, but none can be placed (Revision 3 R-8). The line above the map repeats these words after a chosen district's title (R-9) |
| A map group's `{n} landmarks` (§2.10)                               | **Plaques only**: `Not asked yet` landmarks are drawn from their own unclustered source and never join a group                                                                                                                                                                                                                                                                                             |

**The `llm` check's 30-minute limit (F6, L-2 spec §2.4).** An id in `llm` stays valid when `/llms` lists it or any
cached `/responses` carries it. TanStack Query drops a `['responses', id]` entry 30 minutes after its last use
(`gcTime`), so an id that `/llms` lacks (such as the contract's unknown model, c:442) and that was seen only at a
landmark not opened for 30 minutes is then dropped from the URL the next time a drawer's checks run.

**Other limits of the build as made.**

- Water names: a name appears only where OS has a point, and never twice on one 1600×984 screen, so about one view in
  three can miss a river whose nearest label lies off screen (measured: a main river with a point in view is named
  in 62–86 % of random views at z12–z15, before label collision). Around Southall at z13 no water name is drawn; at
  z14 near Trafalgar Square the Thames is named by OS's `King's Reach`.
- Station names (tiled renderer only) take part in label collision but the rings do not, so a station name can draw
  over a ring. A landmark inside a map group at z12–13 still counts for the station hide rule, so an interchange
  name next to it is hidden while the landmark shows only as a group (owner item map-3).
- The fallback renderer is the L-1 map (no buildings, no extra streets, no station or water names), except that
  B-road labels now sit under A-road labels (Revision 3 R-7).
- Rail lines have no identity in OGL data (O-15): tunnels are dashed from z12 in the tiled renderer; there are no
  line colours or names.
- The first map of all London on the L-1 §6.2 profile ("Fast 4G", CPU 4× slower; L-2 spec §1.3, 21 Nov 2026): 2.34 s
  with the archive, within the 2.5 s budget (t:1317); the fallback map takes 2.69 s after a 404 and 4.54 s when the
  archive's header times out (the 2 s wait first).

**Open owner items** (L-2 spec §11 has the full list and the one place to change each):

- Words marked `PROPOSED (needs owner)` in `src/copy/en.ts` (the list at its top), and styles marked PROPOSED beside
  their constants (O-49 colours, O-50 tunnels, O-54 map and control styles, the rings O-39).
- O-3 model labels (`model` as sent; two unknown ids both read `Unknown model`); O-33 street-label contrast (3.15:1);
  O-34/O-48 a way out of an empty period; O-44 the borough filter (after B-16); O-46 `Copy link`; O-51 the
  not-asked look's details; O-52 the fallback's content; map-3 (above).
- Seen in the build, for the owner to judge on staging: the merged `≈` sits about 0.9 px low at 11 px (Noto Sans
  Math's axis); the drawer header reaches 155 px on a direct link with a two-line title (t:455 says 140; 135 px when
  opened by a click); place names wrap more in a 400 px drawer with four columns; Chrome reads the uppercase labels as
  "NEIGHBOURHOOD" and "QUESTION"; the OS street named "Trafalgar Square" is labelled at z17 beside the landmark;
  station names can read like area names (R-3); at `--popover-w` 280 px the `2 km` ring chip wraps alone; the open
  Display popover can briefly cover the error banner; the empty intersection's sentence still names the models `llm`
  keeps; after a `q` or `llm` change nothing is announced (only the repeat of the header line was stopped).
- Backend and server questions: B-7 (scope of `/points` and `/questions`), B-16 (what `/districts` holds: editorial
  neighbourhoods or the 33 boroughs; if boroughs, add the GSS code), B-17 (`data_rev` for `rev`), D-1 (HTTP Range for
  the archive; a release zip about 33 MB larger).
