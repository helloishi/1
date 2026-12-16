# L-2g — one name for one place (map + AI check)

Owner, 4 Dec 2026: "do it all", minimal tests. Approved: exact merge after cleaning; a short open list of London
chains ("Pret and Pret A Manger are the same"); a stop list of websites and apps. One rule and one data file for both
fronts, so the numbers agree. The contract is unchanged: no new calls, no new requests, nothing stored, no invented data.
The access filter (`lib/accessText.ts` in `mapAdapter`) still runs first.

Data: `london/src/lib/placeNames.data.json` (the canonical file: `chains`, `stopList`). AI check cannot ship a new
file, so `ai-connect/texts.js` carries an exact copy as `PLACE_NAMES`; the unit test fails if they differ.

## 1. Cleaning — `cleanPlaceName(s)` (same steps in TS and JS)

1. `String(s ?? '')`, `normalize('NFKD')`, remove combining marks `\p{M}` (Caffè = Caffe, Côte = Cote).
2. `toLowerCase()` (plain, not locale).
3. Delete every apostrophe kind `' ’ ‘ \` ´ ʼ ′` (deleted, not spaced: Gail's → `gails`).
4. `&` → ` and `.
5. Every run of other non-letter, non-digit characters → one space; trim.
6. Drop a leading `the ` and then a trailing ` ltd` / ` limited`, each only if something remains.

Nothing else: no plural stripping, no fuzzy matching, no area suffixes. `Monmouth` and `Monmouth Coffee Company` stay
two places; `Franco Manca Richmond` stays apart from `Franco Manca`.

## 2. The key of a place — `placeKey(title, id)`

- cleaned title is a chain form → `c:<chain id>`;
- else cleaned title non-empty → `n:<cleaned title>`;
- else → `id:<recognized id>` (a blank title is never merged).

Keyed by title, not by `recognized.id`: one recognized id has one title, so this only adds merges. Both fronts use
exactly this key (AI check's `mentionKey` changes to it).

`stopEntryOf(title)` → the stop entry id when the cleaned title equals a stop form, else null.

## 3. The chain list (30, hand-made, published in How we count)

A form matches only the whole cleaned name. Display name in bold.

| Chain | Forms (besides the display name) |
|---|---|
| **Pret A Manger** | Pret |
| **Costa Coffee** | Costa |
| **GAIL's Bakery** | GAIL's, Gails, Gails Bakery (any apostrophe) |
| **Caffè Nero** | Cafe Nero, Café Nero |
| **Starbucks** | Starbucks Coffee |
| **Nando's** | — |
| **wagamama** | — |
| **Honest Burgers** | Honest Burger |
| **Franco Manca** | — |
| **LEON** | — |
| **itsu** | — |
| **Wasabi** | Wasabi Sushi & Bento |
| **Greggs** | — |
| **Dishoom** | — |
| **Flat Iron** | Flat Iron Steak |
| **Côte** | Côte Brasserie |
| **Five Guys** | Five Guys Burgers and Fries |
| **PizzaExpress** | Pizza Express |
| **McDonald's** | — |
| **KFC** | Kentucky Fried Chicken |
| **Burger King** | — |
| **Prezzo** | — |
| **Zizzi** | — |
| **ASK Italian** | — |
| **Wahaca** | — |
| **Patty & Bun** | (Patty and Bun by cleaning) |
| **Black Sheep Coffee** | (only this exact form; L-2j.1: the bare "Black Sheep" is also a pub's name) |
| **Joe & The Juice** | (Joe and the Juice by cleaning) |
| **Benugo** | — |
| **Hawksmoor** | — |

Entries with no extra forms still matter: they fix the display name and make the list complete for readers.

Left out on purpose: `Nero` alone, `Honest` alone, `ASK` alone (common words); `Paul` and `EAT.` (a first name / a
word; EAT. closed); `Bill's` (`bills` is a plain word); `Byron` (a name, many sites closed); `Pizza Hut` (kept the
list at 30); Gordon Ramsay restaurants (different places, not one chain). A chain row means the chain: branches are not
told apart (AI rarely says which branch).

**Branch suffixes are NOT merged** (`Pret A Manger Waterloo`, `Franco Manca Richmond`): telling an area from a real
name part needs a guess. They stay separate rows. Later, if wanted: an explicit `branches` form per chain.

## 4. The stop list (websites and apps, not places)

Google (Google Maps, Google Search, Google Reviews), Tripadvisor (Trip Advisor), OpenTable (Open Table), Deliveroo,
Uber Eats (UberEats), Just Eat (JustEat), Time Out (TimeOut, Time Out London), Yelp, Instagram, TikTok, Resy, TheFork,
Booking.com, Airbnb. Exact after cleaning only: `Time Out Market` (a real food hall) is not hidden. `The Fork` is NOT a
form (cleaning makes it `fork`, which could be a café). AI check: a mention `oursOf` marks is never hidden.

Hidden mentions leave every list and count. **Unit = mentions**: per stop entry, the answers that named it (what its
row would have shown), summed over entries. One answer naming Google twice = 1; Google and Tripadvisor = 2.
Line (only when n > 0): `{n} mentions of websites and apps not shown` / `1 mention of a website or app not shown`.

## 5. Counting and display

- One answer counts once per key (`Pret` + `Pret A Manger` in one answer = 1). `first 3` = the best AI position
  among the group's mentions in that answer (positions are the AI's own; a hidden Google at 2 still holds 2).
- Display: the chain's display name, else the most frequent spelling as written (tie: first seen), counted over the
  whole set the view was given, before any filtering inside the view.
- `also written: A, B` — spellings actually seen that differ (as written) from the display, most frequent first.
  Shown on merged rows in the Places table and in AI check's competitor rows and per-answer lists. Quotes: all kept.
- Helpers in both fronts: `cleanPlaceName`, `placeKey`, `stopEntryOf`, `chainTitle(key)`, and a tally
  `placeTitles(spellingsByKey)` → `{ title, alsoWritten }`.

## 6. Map — where it applies

One point: `src/api/mapAdapter.ts` `toMentions()`. It drops stop-listed mentions before ordinals are given (so `m`,
highlights and replay never see them) and returns `{ kind: 'mentions', mentions, hidden: string[] }` (distinct stop
ids of that answer). Each `Mention.place` gets `key: string` (`placeKey`); `id` and `title` stay the original member.

- New: `src/lib/placeNames.ts` (+ the JSON, imported `with { type: 'json' }`; add `resolveJsonModule` if tsc asks).
- `src/api/model.ts`: `Mention.place.key`, `AnswerMentions.hidden`.
- `features/landmark/model/summary.ts`: group by `place.key`; `NamedPlace` → `placeKey: string`, `title` (display),
  `alsoWritten`, `memberIds`; `PlacesSummary.hiddenMentions` (sum of `hidden.length` over analysed).
- Follow the type change: `agreement.ts` (`placesOfAnswer` by key, titles from the whole analysed), `weekChange.ts`,
  `placesTab/*` (`PlacesTable`, `PlaceRow` shows `also written`, `AlsoNamed`, `AgreementLens`, `WhatChanged`,
  `PlacesTab` shows the hidden line under the table), `answerLevel/NamedPlaces.tsx` (hidden line for one answer; the
  answer's own list is NOT merged — it is the AI's numbered list, one row per mention),
  `answerLevel/replay/ReplayView.tsx` (`placeOf` by key), `features/magnets/magnetRead.ts` + `model/magnets.ts` (by
  key: Pret merges across landmarks), `lib/textSignals/gems.ts` (by key), tour (`stopFacts.ts`), share
  (`exportFacts`, postcard, print) take rows from `namedPlaces` and need no logic change.
- Unchanged: `lib/highlight.ts`, `maskTitles`, `readableAnswers` (they work on each mention's own spelling).
- Words (`src/copy/en.ts`, marked `PROPOSED L-2g`): `places.alsoWritten(list)`, `places.hiddenSites(n)`, How we
  count section `Names we join` (the rule in one sentence, every chain with its forms, the stop list in one line);
  `methodologyText.ts` renders it from the JSON. README: replace the line "Duplicate places are not merged" with L-2g.

## 7. AI check — where it applies (all code in `texts.js`, no new file)

- Add `PLACE_NAMES` (copy of the JSON), `cleanPlaceName`, `placeKey`, `stopEntryOf`, `chainTitle`.
- `mentionKey(m)` → `placeKey(title, id)` (was id first, then `normMention` title).
- `rivalRows()`: skip stop mentions (unless ours); return `{ n, rows, hidden }`; row title = chain display else most
  frequent spelling; row `alsoWritten`. `app.js` ~5474: show `also written` under merged rows, hidden line under list.
- New pure `answerPlaces(mentions, isOurs)` → `{ rows: [{ m, all, alsoWritten }], hidden }`: one answer's list without
  stop entries, merged by key (first = best position; ours if any member is ours). Used by `summaryText()` (copy text),
  `app.js` `showDetail` (~9373, popup list; the jump uses the first mention) and the printed report (~8384).
  Count shown `Businesses named (n)` = merged rows.
- Words in `texts.js` `T`: `alsoWritten`, `hiddenSites(n)`. Chart and `p.min_position` / `mentions_count` (backend
  numbers) are untouched.

## 8. Tests (minimal, owner 4 Dec)

typecheck, lint, build; one unit file `london/scripts/unit/placeNames.test.mjs`: Gail's Bakery / GAIL’s Bakery /
Gail’s Bakery → one key; Pret + Pret A Manger → one key and one answer counts 1; Google hidden; Monmouth vs Monmouth
Coffee Company → 2 keys; the JSON equals `texts.js` `PLACE_NAMES` and both cleaners agree on these names. One look in
desktop Chrome at 1440 of each front on the mock.

## 9. Not done

No fuzzy or similarity merge; no branch-suffix merge; no merge in one answer's numbered list on the map; no change to
backend numbers (chart, `min_position`); city-wide merge for public numbers is the backend's (K-74). The list is a
first cut: changes go in the JSON (and its copy), reviewed by the owner.

## Level 2 (L-2i, owner 5 Dec 2026, as built)

Owner: "Compare without spaces too. The T-rooms, T-room — merge. Chain + area — merge. Same start with different type
words (café, kiosk, bakery) — merge. Gail's Richmond is Gail's. Long Black Richmond is another business, but clearly
Long Black is the core." Applied after the §1 cleaning, identically on the map (`src/lib/placeNames.ts`) and in AI check
(`texts.js`). This replaces the "no area suffixes" and "branch suffixes are NOT merged" lines of §1, §3 and §9.

Data (both in `src/lib/`, AI check copies both exactly):

- `placeNames.data.json` (`PLACE_NAMES`), new keys:
  - `typeWords`: café, cafe, kiosk, bakery, tea room, tea rooms, tearoom, tearooms, coffee, coffee shop, coffee house,
    restaurant, bar, deli, canteen.
  - `genericWords`: the, and, of, at, in, on, by, near, a, an, hotel, pub, inn (plus, in code, every word of
    `typeWords`).
  - `connectors`: at, in, on, by, near (a last word taken off like a tail, under the same guard; in practice what is
    left of `Gail's in Richmond`).
  - `joiners` (L-2i review): of, and, the, a, an. A cut never leaves a name ending on one, so `Museum of Richmond`
    and `Museum of Croydon` stay two places.
  - `genericWords` also holds title words (L-2i review): queen, queens, king, kings, prince, princess, duke, lord,
    lady, royal, st, saint, so `Queen Victoria` never comes down to `Queen`.
  - `guardAreas` (L-2i review): soho, mayfair, kew, sheen, fitzrovia, bloomsbury, clerkenwell, belgravia, notting
    hill, petersham, ham, marylebone village, primrose hill. District words that are not in our geo files, used ONLY
    by the guard (never cut off as a tail, never drawn): `Soho Café` and `Soho Kiosk` stay two places.
  - `notAreas`: angel, arena, arsenal, bank, borough, centrale, city, cyprus, grays, lee, monument, oval, temple
    (station or centre names that are ordinary words; reviewed by hand).
- `placeAreas.data.json` (`PLACE_AREAS`), `areas`: 851 cleaned names written by `scripts/names/areas.mjs` from the
  geo files the map ships: `public/geo/borough-labels.geojson` (33 boroughs; `X upon Thames` also as `X`, `A and B`
  also as `A` and `B`), `public/geo/stations.geojson` (`name` and `display`), `public/geo/town-centres.geojson`
  (`name`). No new source. On the map it is a data file, not code: Vite emits it under `assets/` (`?url`) and
  `src/api/placeAreas.ts` reads it once with `getStaticJson` beside the first answer's analysis
  (`api/queries/mentions.ts`), so it costs no app JS.

Sets used (all cleaned by `cleanPlaceName`, then spaces removed): `TYPES` = typeWords; `GENERIC` = genericWords ∪
words of typeWords; `AREAS` = areas − notAreas; chain forms are looked up without spaces.

`placeKey(title, id)`, exactly:

1. `cleaned = cleanPlaceName(title)`; empty → `id:<id>`.
2. `words = cleaned.split(' ')`. Loop:
   a. `words.join('')` is a chain form (without spaces) → `c:<chain>`.
   b. Try to shorten, in this order, each time with the longest tail first (n from min(6, words.length − 1) down to 1):
      the last n words joined without spaces are in `AREAS`; else in `TYPES` (also with one trailing `s` off, by
      `singular`); else (n = 1 only) the last word is in `connectors`. A tail is taken off only when the rest passes the
      GUARD: the rest's last word is not in `joiners` (of, and, the, a, an), AND the rest's words that are not in
      `GENERIC` are non-empty AND, joined without spaces, are in neither `AREAS` nor `GUARD_AREAS`.
      If something was taken off, repeat the loop; else stop.
3. `n:` + the remaining words joined without spaces, the last word made singular: `singular(w)` = `w` minus its final
   `s` when `w` has 4+ letters, ends in `s` and not in `ss`.

Examples (unit test `scripts/unit/placeNames.test.mjs`): Gail's Richmond → `c:gails`; Pret A Manger Waterloo →
`c:pret`; The T-Rooms, T-Room → `n:troom`; Pembroke Lodge Café / Tea Rooms / Tearooms → `n:pembrokelodge`; Pen Ponds
Café / Kiosk → `n:penpond`; Long Black Richmond, Long Black → `n:longblack`; Artisan Coffee East Sheen, Artisan Coffee
→ `n:artisan`. Guard: Richmond Café → `n:richmondcafe`; Café → `n:cafe`; Café Richmond → `n:caferichmond`; Blue
Angel → `n:blueangel` (Angel is on `notAreas`). Monmouth / Monmouth Coffee Company stay two (Company is not a type word).

Display: as §5 (chain display name, else the most frequent spelling, tie first seen). `also written as: A, B` lists
the other spellings; spellings that differ only in apostrophes or capitals are shown once (`looksAs` = straight
apostrophe + lower case).

### One answer's list (L-2i)

The backend can send two mentions with the same position in one answer (the answer names a place and repeats it in a
summary table). `src/lib/answerPlaces.ts`:

- `cleanQuote(text)` (applied in `mapAdapter.toMentions` before the access filter, so every quote is plain): drop table
  rule lines (`/^[\s|:-]*-[\s|:-]*$/`), take off a leading and trailing `|`, inner `|` → `, `, drop a leading `#…` or
  `>` mark, join lines with a space, remove every `*`, every `__`, and `_word_` emphasis, collapse spaces. Empty → null.
  `Mention.quoteFromTable` = the raw context contained `|`.
- `answerPlaceRows(mentions)`: group by `place.key` in ordinal order; one row per key: `first` (its position and
  ordinal; a click marks it), `members`, `title` = the most frequent spelling in this answer (never the chain display),
  `alsoWritten`, `quote` = `bestQuote(members)`.
- `bestQuote`: candidates = each member's whole quote and its sentences (split after `. ! ? …` + space); score = prose
  (not `quoteFromTable`) first, then a sentence that contains one of the members' cleaned names (spaces removed), then
  length. No quote → null.
- `NamedPlaces.tsx`: heading `Places AI named in this answer, in the order it named them`; under a row
  `also written as: …` when spellings differ, and `mentioned again` (n = 2) / `mentioned again (n times in all)`.
  A row is active or lit when any of its mentions is.

AI check: the same `answerPlaces` grouping (it exists), plus `cleanQuote` and `bestQuote`, same order of tests.

## L-2j review (6 Dec 2026, a second model; no rule change)

- Stop list compared without spaces, like the chains (`Tik Tok` = `TikTok`, `Air BnB` = `Airbnb`); still the whole
  cleaned name only (`Time Out Market`, `The Fork` stay places).
- `Black Sheep` was added as a form of Black Sheep Coffee, then taken back in L-2j.1 (owner, 6 Dec 2026): a pub
  called `The Black Sheep` is not the coffee chain, and the name alone cannot tell them apart. Only
  `Black Sheep Coffee` folds into the chain row; `Black Sheep`, `The Black Sheep` and `Black Sheep Café` keep a row of
  their own (level 2 still joins those three).
- A spelling counts once per answer, trimmed, on both fronts (AI check counted every mention; the map kept trailing
  spaces as another spelling), so the row's name is the same on the map and in AI check.
