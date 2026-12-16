# L-2e build spec — London Through AI Eyes (frontend)

2 Dec 2026 · build L-2e · project `/Users/hereiam/dev/AICONNECT/london/` · deployed later under `/ai-connect/london/`

**Revision 2, 2 Dec 2026 (as built, after two reviews).** What changed from Revision 1 is in §R below and marked "As built" in the sections. Revision 1 text follows, 2 Dec 2026, night (lead, before the build). Written from the owner's approval of 2 Dec 2026 (night, quoted in §0.2), his test rule of the same day, three design steps of the same night (data, UX, honesty and legal; read-only, nothing changed) and the code as built at the end of L-2d (zips `london_2026-12-02_07-45`, README L-2d section, `docs/L-2d-spec.md` Revision 2). Nothing is built yet. One builder.

**This document changes L-2d and L-2c only where it says so.** `docs/L-2d-spec.md` (Revision 2), `docs/L-2c-spec.md` (Revision 2), `docs/L-2-spec.md` and `docs/L-1-spec.md` stay binding for everything else. Where they differ, this one wins.

**Sources, in order of authority**

1. Backend contract **1.7.1**: `ai-connect/zeroeight-api-air-v1-contract-1.7.1-202611301500.txt` (cited `c171:LINE`).
2. TZ `ai-connect/London-Through-AI-Eyes-TZ.md` (`t:LINE`), with the owner's decisions after it. Where the owner's approval of 2 Dec overrides the TZ, §11 lists it.
3. The owner's approval and test rule of 2 Dec 2026 (§0.2).
4. The ideas docs: `docs/ideas-hackathon-2026-11-21.md` (I30, I28, I29, I7, I26, I4, I14, I33, I23) and `docs/ideas-no-backend-2026-12-02.md`.
5. The lead's decisions here, each reversible and listed in §12 (owner questions, with the night default taken).

## R. Revision 2: as built (2 Dec 2026)

Built in two parts the same night, then two independent reviews (a "does everything work" pass in desktop Chrome and an honesty pass that recomputed every number from the mock), then the finish. Everything in §4 was built; nothing from §9.3's cut list was cut. Where the build differs from Revision 1:

- **Replay (§4.1).** Typing pace about 40 characters every 100 ms (not per animation frame, which would finish a typical answer in under a second), raised so any answer ends within 10 s. *Finish fix:* the badge is the AI's own list number (`Mention.position`), and a place named outside the list (position null) gets no badge; before, it was our sort ordinal, so a place after a list of 6 showed "7". The counter and the live region count distinct places, not mentions (an answer naming The Ned twice said "9 places named" for 8). When a place has no number the end line says `The numbers are the AI's own order in its answer; a place named outside its list has no number.`
- **Words (§4.2).** *Finish fix:* a row quotes only the spellings AI wrote: `AI said “buzzy” in 4 of 16 answers here`, `AI said “cosy” or “cozy” …`, never the list's headword when AI used a variant. The tab also has `Places not analysed yet` and, for streets, `Show on the map`.
- **Hidden gems (§4.3).** *Finish fixes:* the row quotes the phrase found (`AI said “tucked away” about Monmouth Coffee in 1 of 1 answers here`), never a fixed “hidden gem”; the one-place rule reads the whole sentence, not the 150-character quote cut from it (a second title outside the quote now sends the answer to "without naming one place").
- **Negation (§0.1, §3).** *Finish fix:* typographic apostrophes are read as `'` before the look-back, so `isn’t quiet` and `isn’t a hidden gem` are negated (before, only `isn't` was).
- **Languages (§4.6).** The TS024 CSV is a pinned download in the geo cache (2,008,093 bytes, SHA-256 `d8f0ce7c…`, `CONTEXT_SOURCES.onsCensusMainLanguage`), like the other sources, not in `london-data/ons/ts024/`. ONS page re-read 2 Dec 2026: "All content is available under the Open Government Licence v3.0, except where otherwise stated". `borough-languages.json` 5.2 KB.
- **Night view (§4.8).** One full `setStyle` without diff; every runtime layer reads its colours as it is added again. The night borough line is `#706a60` (3.2:1); `#6b655b` was 2.95:1. The switch lives in the map chunk (about 0.5 KB) because a separate file split the map chunk.
- **Postcard (§4.11).** *Finish fix:* laid out from the bottom up: the credits and the address sit on a 40 px bottom margin, the always-line and the filter line above them, then the count lines and the place lines, and the map frame (952 px wide) takes what is left under the title, 360–700 px high; if even 360 px does not fit, place lines give way (said: `Only {k} place lines fit on this card.`), never the credits. Before, fixed y positions pushed the OS/ONS credits, the address and `Made` off the card with 3 place lines or the town centres credit. *Finish fix:* when the landmark is not in the middle half of the crop (the user panned away), the camera jumps to it for the picture (same zoom) and back. *Finish fix:* the concentration line on exports says which places: `The 3 places named most often here appear in {k} of {N} answers.` The address keeps `night=1` when on (the picture is always the day map).
- **Print (§4.12).** The warning, `What this map can't tell you` and the sources line sit under the map; Also named is not printed. *Finish fixes:* the map is 150 × 90 mm, gaps 1.5 mm, the list 7.5 pt, and the credits and `Printed …` share one footer row, so the sheet is one A4 landscape page with 20 rows and the town centres credit (before, page 2 held only the printed line); `+{n} more in the Places table online` (named places are never on the map); a landmark with no analysed answer prints nothing and says `No analysed answers here with these filters, so there is nothing to print.` with `Close` (before, a sheet of "0 answers").
- **Magnets (§4.13).** Before start it says `at most {r} requests` (an upper bound), not "about".
- **Build.** `vite.config.ts` has a `codeSplitting` group with the `$initial` tag, so every module of the first screen is one start chunk (without it, 14 start files, +5 KB). The lazy `NamedStreetsLayer` gets layer ids, the stations source and the ink colour as props.
- **Budgets (§9).** App JS 243.6 KB gzip of 250 (L-2d 216.0); start JS 184.5 KB in 1 file, **+3.9 KB over L-2d** (the spec allowed 2 KB): most of it is the L-2e wording in `src/copy/en.ts`, which the start bundle carries. First map median: see README "L-2e finish".
- **Checks (§8).** As the owner's rule: desktop Chrome at 1440 only, production build with the CSP, mock company 2; one check per feature and per review fix, the core L-2d scripts (G6, U5, INTEG, L-2c features), unit and geo tests. Numbers in the README section "L-2e finish". Not run: phones, WebKit, Firefox, the other suites (the weekly slot).
- **Screens (§8.4).** `london-releases/L-2e-screens/` (24 PNGs and `manifest.json`).

**Markers.** `PROPOSED L-2e` marks new words, lists, tokens or constants in `src/copy/en.ts` or next to the constant; `Q-N` is an owner question of L-2e (§12); `L2d §N`, `L2c §N` cite the earlier specs.

---

## 0. Summary for the owner (по-русски)

1. **Всё строим из того, что шторка ориентира уже грузит** (`/questions`, `/responses?air_question_id=`, `/analytics_data/{id}`, `/llms`) и из открытых файлов OGL. Новых эндпоинтов нет. Источников ответа (response_json) в контракте нет, координат названных мест нет, тональности нет — поэтому ничего из этого не рисуем и не выдумываем.
2. **Правило доступности L-2d сохраняется.** Все новые функции берут текст ответа и цитаты только после `api/mapAdapter.ts` (там уже вырезаны фразы о доступности), вопросы — только через `questionsQueryOptions`. Маркер `[access detail removed]` нигде не считается.
3. **Answer Replay** — кнопка `Replay` у ответа: текст печатается (~10 с), названные места подсвечиваются по порядку с номером 1, 2, 3, рядом растёт список. Без «пузырей» чата. При «уменьшенном движении» — сразу весь текст.
4. **Новая вкладка Words** в шторке: «In AI's words» (слова из нашего опубликованного списка, только нейтральные и позитивные), «Hidden gems» (с цитатой), «Streets AI names here», «Links in these answers» (только домены, которые ИИ сам написал в тексте; это не источники).
5. **What changed** во вкладке Places: кто появился и кто пропал за 7 дней против предыдущих 7, только от 24 ответов с каждой стороны и только по моделям, отвечавшим в обе недели (gpt-5 выключают 11.12). Сейчас честно покажет «Not enough answers yet» — 24+24 на проде ожидаем не раньше ~12 декабря.
6. **Улицы, которые называет ИИ** — строка в Display: улицы в радиусе 1 км от открытого ориентира, названные в ответах, остаются чёрными, остальные бледнеют.
7. **Ночной вид** — переключатель в Display, меняется только карта (`night=1`); панели, печать и открытка остаются светлыми.
8. **Открытка (PNG 1080×1350) и печать (A4 альбомный)** — меню `Share ▾`. На них только числа, дроби, даты и подписи, никакого текста ответов ИИ. Названия мест на открытке — только от 24 ответов и только по галочке.
9. **Сравнение двух боро и языки боро** — официальная статистика (ONS, ORR, DCMS, перепись 2021 TS024 «Main language», OGL v3), без рейтингов и соотношений.
10. **AI magnets** — только по кнопке, только для вошедших, по одному запросу, с потолком, прогрессом и Stop, в памяти до перезагрузки; пишем, сколько ориентиров прочитано.
11. **Уже построенное** (тур, Where models disagree, Also named, concentration, How we count, границы боро, Town centres) — не ломаем, только полировка.
12. **Бюджет тесный:** 216 из 250 КБ gzip уже заняты. Всё новое — ленивые куски; если не влезет, режем по порядку §9.3 (первым — картинку карты на печати).
13. **Тесты по новому правилу:** только десктопный Chrome, по одной проверке на функцию (данные из API, кликабельно, честный пустой экран) плюс пять ключевых регрессионных наборов L-2d.
14. **Вопросы к тебе (§12):** 9 вопросов, по каждому уже взято решение на ночь. Главные: списки слов и фраз, исключение ответов Gemini из подсчёта слов до ответа юриста, название вкладки Words.

---

## 0.1 Ground rules (what L-2e adds)

L2c §0.1 and L2d §0.1 apply unchanged: requests only to `/api/air/v1/*` and `/ai-connect/*`; nothing in the browser but the `air_jwt` cookie (a downloaded PNG or a printed sheet is not storage); the CSP; British English, no Oxford comma; no mock, demo or sample AI data in the product; one job per file; HTML, CSS and TS separate; every string in `src/copy/en.ts` marked `PROPOSED L-2e`; no lint rule weakened (`eslint.config.js` unchanged).

- **One text source.** Every feature that reads answer text or a quote (Replay, Words, Hidden gems, Streets, Links, What changed, Magnets, Postcard, Print) takes `Answer.text.markdown` and `Mention.quote` from the output of `api/mapAdapter.ts` (after `withoutAccessClaims`, `lib/accessText.ts`), through the hooks the drawer already uses. Never a `Raw*` type; lint already allows `api/contract.ts` only in `mapAdapter.ts` and `endpoints.ts`. Questions only through `questionsQueryOptions` (access questions dropped), never `useAllQuestions` (that one is for the map state only). The literal `[access detail removed]` is masked before any counting.
- **Counted answers.** Only `category === 'question'` answers with non-empty text, exactly as the drawer counts. Empty or failed answers are left out and stated where a count is shown (`{k} empty answers left out`).
- **Numbers.** Fractions with their sample size: `named in N of M answers here`. Never percentages. Never best, top, pick, ranked, winner, popular, favourite, rising, falling, dropped, lost, gained. Lists of businesses are grouped or alphabetical, never numbered by us (Replay's 1, 2, 3 is the AI's own order and says so). Every new list of places carries `Not a ranking.`
- **Thresholds** (`lib/sampleRules.ts`, unchanged): `COMPARE_MIN = 24` on each side for anything that compares (two weeks, two boroughs' AI data, a landmark against the others); `SMALL_SAMPLE = 12` style below 12. A plain observation needs no 24 but always shows its denominator.
- **Empty states, three forms only:** `Not asked here` (no geo question); `Not enough answers yet: {n} of 24` (a comparison under 24); a feature-specific none (`No links in these answers`, …). A zero is never drawn as a finding.
- **No negative surfaced.** Word and phrase lists hold only neutral or positive descriptors; a match preceded within 3 words by not, never, n't, hardly, no longer or far from does not count. No negative mention is highlighted.
- **Quotes** as written, from the adapted text, at most 150 characters or one sentence (the shorter), `…` where cut, at most 3 per item, each with the model label (from `/llms`), the London date and `Show answer`. Under every quote list and every Replay: `The sources the model used are not passed to this map yet.` (PROPOSED L-2e).
- **Exports carry no AI text.** Postcard and Print show names, fractions, dates and our own lines only; never answer text or quotes. Both always carry `No ads, no paid placements. Not a ranking. AI can be wrong.` and the credits of the layers drawn.
- **Signed in only** for everything that shows AI text or names (as the drawer today): Replay, Words tab, What changed, Streets row, Magnets, Postcard, Print. Open data (Compare, Languages, Night view) works signed out too.
- **Lazy only.** No new request on start; no new chunk modulepreloaded; every feature is its own lazy chunk; start JS grows by at most 2 KB gzip (entry buttons, Display rows, tab label).

---

## 0.2 The owner's words (2 Dec 2026, night)

"We do: Answer Replay (the answer types like in a chat, the named place lights up); What changed (who appeared and who dropped in 7 days against the previous 7); London in AI's words (which words AI says more often about a place: buzzing, quiet); Hidden gems (places AI called a hidden gem, with the quote); Streets AI names (the others fade); Night view of the map (a switch in Display); Postcard (an image of a landmark with fractions for social media); Print (an A4 sheet per landmark); High streets (built in L-2d as the Town centres layer: keep it working); Compare two boroughs (residents, journeys, museums); Languages of the borough from the 2021 census; AI magnets (places named at many landmarks); Which sites AI cites (needs sources in answers); and the tour, where models disagree, also named, concentration, how we count, borough lines [already built: keep them working, polish only]."

Tests: "only the main, most important tests, about 20% of the whole volume; just so that everything works on desktop in Chrome; once a week we do a full run of all tests."

---

## 1. Ground facts (data step, measured on code and mock)

- **The drawer loads:** `/questions` once per session; `/responses?air_question_id=` once per geo question of the landmark (all dates, no date filter; `useLandmarkChain`); `/analytics_data/{id}.json` once per answer in the current slice (`useMentions`, 200 ms debounce, shared 4-slot queue) plus the open answer (`useMentionsOf`). `toMentions` keeps position, the cleaned quote and `{id, title, air_category_id}`; `Mention.ordinal` sorts by position ascending, nulls last, then id.
- **Not in the contract:** a character offset of a mention, sentiment or negative_mention, `response_json` (sources; backend request №14), run kind, coordinates of named places (№1). `findings[]` is admin-only (c171:484).
- **Mock** (`mock/server.js`, not edited; English since L-2d): 2 points; only Trafalgar Square has a geo question (1); 3 LLMs (gpt-4o, claude-opus-5-5, gemini); 6–10 answers per model over 40 days, so about 15–22 answers in 30 days. It never reaches 24 per week: What changed and postcard names are checked there only as empty states. Its contexts hold relaxed, buzzy, quiet, calm, cosy, quirky, grand, iconic, refined; no hidden-gem phrase; street names Strand, Regent Street (about 500 m) and others beyond 1 km.
- **Production:** answers only since 28 Nov, about 8 a night per landmark (2 active questions × 4 models). 24 a week per landmark arrives about 12 Dec at the earliest; gpt-5 is switched off on 11 Dec.
- **Budgets today:** app JS 216.0 KB gzip of 250; start JS 180.6 KB gzip in 8 files; first map median 2.36 s of 2.5 s (Fast 4G, 4× CPU, five interleaved runs). Disk: 25 GB free (88 % full).

---

## 2. Scope and order of building

Built in this order: each step leaves a working build, so a short night still ships the earlier steps.

| # | Item | Section | Effort | Works on prod today |
|---|---|---|---|---|
| 0 | Shared text signals (pure, unit-tested): masking, whole-word finder, negation, quote span, model exclusion | §3 | 1.5 h | — |
| 1 | Answer Replay | §4.1 | 2 h | yes |
| 2 | Words tab: In AI's words, Hidden gems, Links in these answers | §4.2–§4.4 | 3 h | words yes; gems and links probably "none" |
| 3 | What changed (Places tab) | §4.5 | 1.5 h | empty state until ~12 Dec |
| 4 | Languages (census build step + Neighbourhood line), then Compare two boroughs | §4.6–§4.7 | 2.5 h | yes |
| 5 | Night view | §4.8 | 2 h | yes |
| 6 | Streets AI names (Display row + Words section) | §4.9 | 2.5 h | yes |
| 7 | Map snapshot helper, `Share ▾`, Postcard, Print | §4.10–§4.12 | 3.5 h | yes (postcard names from 24) |
| 8 | AI magnets | §4.13 | 2 h | yes |
| 9 | Built features: polish, How we count sections | §5 | 1 h | — |
| 10 | Checks (§8) and screens | §8 | 2 h | — |

**Cut order if the night runs short** (dropped in this order, each written in the README as not built): Magnets, then Print, then Night view. Steps 0–4 are the release.

---

## 3. Shared text signals (step 0)

New folder `src/lib/textSignals/` (pure functions, no React, unit tests in `scripts/unit/`):

- `maskTitles.ts` — replaces each recognized place title of the answer's mentions (and the `[access detail removed]` marker) with spaces of the same length, so a word or street inside a place title (`Brick Lane Coffee`, `The Quiet Room`) never counts and offsets stay valid.
- `findWord.ts` — whole-word, case-insensitive finder with an explicit variant list (`buzzing|buzzy`), the same matching as `lib/highlight.ts`; typographic apostrophes normalised.
- `negation.ts` — `isNegated(text, index)`: not, never, n't, hardly, no longer, far from within the 3 words before.
- `quoteSpan.ts` — one sentence or 150 characters around a match, whichever is shorter, `…` where cut; never crosses `[access detail removed]` (stops before it).
- `readableAnswers.ts` — the answers a text-signal feature may read: counted answers of the slice, English only (`lib/language.ts`), minus models matched by `COMPARE_EXCLUDED_MODELS` (`isComparable`, only once `/llms` has loaded; nothing is read while it loads or if it fails). Returns the skipped counts for the honest line: `{k} answers in other languages not read` and `Answers from {model} not read here until a legal check` (PROPOSED L-2e; Q-2).

Decision: the model exclusion applies to the four text-signal features (Words, Hidden gems, Streets, Links). Replay, What changed and Magnets show or count what the existing fractions already count, so they keep all models (Q-2).

---

## 4. Features

### 4.1 Answer Replay (I30)

- **Where:** answer level (`AnswerView`), a text button `Replay` on the service-line row. Never autoplays. Shown for every model (the answer view already shows the same text). Not shown for an empty answer.
- **Data:** no new request. Text: the cached, adapted `Answer.text.markdown`. Places: the cached `useMentionsOf` result, in `Mention.ordinal` order (the AI's list number; null positions after the list).
- **Offsets:** the first occurrence of each title in the rendered text nodes (hast), found with the `lib/highlight.ts` finder, so offsets are in the text a reader sees, never in the Markdown source.
- **Typing:** a rehype step cuts the text nodes after K visible characters; K grows by about 40 characters per animation frame, the step raised so any answer finishes within 10 s; cuts only at word ends; Markdown stays valid. Same `AIQuote` block with its `--quote-rule` left line and a plain ink caret; no chat bubble, no avatar, no logo.
- **Lights up:** when K passes a place's offset its existing highlight `<mark>` turns active and gets a small ordinal badge (1, 2, 3) in the `--ink` plaque style (*as built:* the AI's list position; none when position is null; the counter counts distinct places, §R); the matching `NamedPlaces` row ticks; a counter above reads `3 places named`. Places are never drawn on the map (no coordinates).
- **Not found in the text:** a title not found word for word (other spelling, or inside a removed access sentence) still ticks at the end: `named in a part we don't show word for word`.
- **End:** `Replay of the answer of {d MMM yyyy} by {model}. Not live.` and `The sources the model used are not passed to this map yet.` Buttons during play: `Show whole answer`; after: `Replay again`. Escape stops (escape layer just above `drawer`); leaving the answer stops.
- **Reduced motion:** no typing; the full text and all marks at once, with the numbered list. (The step-through mode of the UX design is cut: §10.)
- **Screen readers:** the animated copy is `aria-hidden`; the full text stays in the DOM visually hidden; the live region says only `Replay started` and `Replay finished: {n} places named`.
- **Thin data:** mentions 404 → the text types, then `Places in this answer aren't analysed yet.`, no counter. Mentions `[]` → `AI named no specific place here.`
- **Modules:** `features/landmark/answerLevel/replay/ReplayButton.tsx` (start of the answer chunk, tiny), `ReplayView.tsx` + `.module.css` (lazy, loads on first press), `useReplay.ts` (rAF, reduced motion, abort), `lib/replayText.ts` (pure: cut points, Markdown-safe prefix).

### 4.2 Words tab and In AI's words (I28)

- **Tab:** a fourth drawer tab `Words` (PROPOSED L-2e; Q-3), URL `tab=words`, after the TZ values so old links keep their order. The TZ value `tab=sources` (kept since L-1, O-10) now opens Words scrolled to Links (§4.4). Four h3 sections in order: In AI's words · Hidden gems · Streets AI names here · Links in these answers; each with its own empty state. The tab body is one lazy chunk. Below 480 px the tab row scrolls sideways.
- **The list** (`lib/textSignals/wordList.ts`, PROPOSED L-2e; Q-1), 24 entries, variants count as one: buzzing|buzzy, lively, bustling, vibrant, quiet, calm, peaceful, relaxed, laid-back, cosy|cozy, charming, quirky, historic, elegant, refined, grand, iconic, trendy, intimate, family-friendly, romantic, stylish, traditional, independent. No negative word (busy, touristy, overpriced, noisy, crowded, dated, rundown are never on it) and no word from the access list. Published word for word in How we count: `From a list of {n} descriptive words we track: …`.
- **Count:** per answer, not per occurrence; readable answers of the current slice (§3); place titles masked; negated uses skipped.
- **Gates:** the section counts from 12 readable answers (`Only {n} answers – too few to count words.` below). A word is listed only when it appears in at least 5 different answers (hackathon jury rule, counted per answer).
- **Line:** `AI said “quiet” in 7 of 31 answers here` (*as built:* only the spellings found, `“cosy” or “cozy”`, §R), ordered by count, then alphabetically (words, not places, so not a ranking of businesses). No colour scale, no bars, no "more than elsewhere" (no city baseline without a bulk read; §10).
- **Click** (disclosure button): up to 3 quotes (§0.1 rule) with the word in `<mark>`, model, date, `Show answer`.
- **Empty:** `None of the {n} words we track appears in 5 or more of these {N} answers.`
- **Modules:** `features/landmark/wordsTab/WordsTab.tsx` + `.module.css`, `AIWords.tsx`, `lib/textSignals/words.ts`.

### 4.3 Hidden gems (I29)

- **Phrases** (`lib/textSignals/gemPhrases.ts`, PROPOSED L-2e; Q-1): hidden gem(s), best-kept secret, best kept secret, little-known, lesser-known, off the beaten track, off the beaten path, under the radar, tucked away. Published in How we count.
- **Attribution:** a phrase belongs to a place only when it sits in that place's `Mention.quote`, or in a sentence of the adapted text that contains exactly one recognized title. Otherwise it counts for the answer only: `said in {x} answers without naming one place`. Negated uses skipped.
- **Row:** `AI called {place} a “hidden gem” in {k} of {M} answers here` (*as built:* `AI said “{phrase found}” about {place} in {k} of {M} answers here`, §R) and one quote with the phrase in ink weight 600 (no colour), model, date, `Show answer`. Places alphabetical.
- **Footer:** `What AI said, not our view. Being called a hidden gem by AI says nothing about how known a place is. Not a ranking.` No "how hidden" scale, no map badge, no city counter.
- **Empty:** `No answer here called a place a hidden gem ({N} answers).` / `Places not analysed yet.`
- **Data:** the slice's mentions, already loaded. 0 requests.
- **Module:** `wordsTab/HiddenGems.tsx`, `lib/textSignals/gems.ts`.

### 4.4 Links in these answers (I4, honest form of "Which sites AI cites")

- **What it is:** links the AI wrote in its answer text, not the sources it used. Real sources sit in `response_json`, which `/responses` does not return (backend №14); the section never says "sources" or "cites".
- **Extraction:** Markdown link targets `[t](https?://…)`, bare `https?://…` and `www.x.y` in the adapted text (a link inside a removed access sentence is gone). Hostname only, lowercase, `www.` removed; never the path. Personal social profiles (instagram.com/…, tiktok.com/@…, facebook.com/…, x.com/…) collapse into `social media (personal)`.
- **Row:** `timeout.com · in 3 of 24 answers here`, ordered by count then alphabetically, plain text: no link, no favicon, no other site's text.
- **Caption:** `Links written in the answers, not checked. The sources an assistant searched are not passed to this map yet, and this is not what AI learned from.`
- **Empty:** `No links in these answers ({N} answers).` (expected to be common: no web-search citations reach the map).
- **Module:** `wordsTab/AnswerLinks.tsx`, `lib/textSignals/links.ts`.

### 4.5 What changed (7 days against the previous 7)

- **Where:** Places tab, a closed disclosure `What changed in 7 days` under Where models disagree. Lazy.
- **Windows:** B = the 7 London days ending at `to` (or today); A = the 7 days before B (`periodWindow`). Shown as dates: `24–30 Nov vs 17–23 Nov 2026`. Follows `q` and `llm`, ignores `period`, and says so: `Uses the 14 days up to {to}, whatever the period above.`
- **Fair comparison:** only questions asked in both weeks and models with at least 1 counted answer in both weeks. A model in one week only is named: `{model} answered only in one of the two weeks; its answers are left out.`
- **Gate:** at least 24 counted, analysed answers in each week (`COMPARE_MIN`). Otherwise `Not enough answers yet to compare weeks: {a} and {b} of 24.`
- **Lists** (alphabetical, at most 8 each, then `+{n} more`), a place listed only when named in at least 2 answers on its side:
  - `Named in the last 7 days, not in the 7 before`: `{place} · {kB} of {NB} · 0 of {NA}`;
  - `Named in the 7 days before, not in the last 7`: `{place} · {kA} of {NA} · 0 of {NB}`.
- **Always:** `Lists change from week to week, often by chance; one more or one fewer answer can do it. This does not say why. Not a ranking.` No arrows, no colour, no up or down words. Duplicate titles are not merged (Monmouth vs Monmouth Coffee Company), said in How we count.
- **Requests:** the answers are in the chain already. Analytics for the 14-day answers outside the current slice are fetched only when the disclosure opens, through the shared queue and the same cache keys, behind `Loading answers…` (0 extra at 30d; about NA extra at 7d).
- **Modules:** `features/landmark/model/weekChange.ts` (pure, unit-tested), `placesTab/WhatChanged.tsx` (lazy).

### 4.6 Languages of the borough (Census 2021, I23 at borough level)

- **Source** (verified on the ONS page on 2 Dec 2026 in the data step; the builder re-checks the page before use and records what it says): ONS Census 2021 **TS024 "Main language (detailed)"**, population base "All usual residents aged 3 years and over", lower-tier local authorities, England and Wales, 95 categories; released 29 Nov 2022, **version 3 updated 5 Apr 2023** (v1, v2 superseded); "Open Government Licence v3.0 except where otherwise stated"; `ons.gov.uk/datasets/TS024/editions/2021/versions/3`, CSV about 1.9 MB. Census Day 21 March 2021. (The Nomis bulk `census2021-ts024.zip` is output areas only and much larger: not used.)
- **Build:** `scripts/geo/layers/borough-languages.mjs` (new) reads the CSV from `london-data/ons/ts024/` (not `public/`), keeps the 33 E09 codes, writes `public/geo/borough-languages.json` (about 6 KB raw, 2 KB gzip): per borough the base, English, and the categories as ONS names them. Manifest entry (`source`, table, version, release and update dates, licence, URL, sha256) and an `ATTRIBUTION.md` line as for the other sources; validated on its own, so a bad file drops only the languages line.
- **Shown** under the Neighbourhood facts (lazy, fetched once with the facts):
  - heading `Main language of residents aged 3 and over (Census 2021)`;
  - `English: {n} of {base}`;
  - up to 5 other main languages with at least 100 residents, names exactly as ONS writes them (`Bengali (with Sylheti and Chatgaya)`), counts as published (thousands comma, no "about", no percentage); "Other …" and "not otherwise specified" aggregates left out;
  - `All other main languages: {n}`;
  - note `Main language is the one a person uses most naturally; many also speak English. Small counts are adjusted by ONS.`
- **Never:** "spoken at home", "home language", nationality, ethnicity, "community"; never linked to AI answers; never divided by the mid-2025 residents (different bases).
- **Credit:** `Source: Office for National Statistics, Census 2021 (TS024), Open Government Licence v3.0.`
- **Modules:** `features/boroughs/BoroughLanguages.tsx`, `lib/boroughLanguagesFile.ts` (fetch and validate, like `boroughFactsFile.ts`).

### 4.7 Compare two boroughs

- **Where:** a link `Compare two boroughs` in the left panel under the Neighbourhood facts, visible signed out too (open data). Opens a modal sheet the size of How we count (lazy), focus on its heading, focus trap, Escape, focus back to the link.
- **Pickers:** two `FilterCombobox` boxes `Borough A`, `Borough B`, the 33 boroughs from `geo/borough-facts.json` (already served, fetched lazily once), alphabetical. A defaults to the Neighbourhood's borough when matched; B starts at `Choose a borough` and never offers A. Independent of `/districts` (B-16 does not block it).
- **Rows** (label, A, B; numbers right-aligned in tabular figures), each with its period and source, the same words as the Neighbourhood lines:
  - Residents (ONS estimate, mid-2025);
  - Rail journeys to or from its stations a year (ORR Table 1595, Apr 2025–Mar 2026; Tube not included), and a day on average;
  - Visits to national museums ({month}, DCMS), or `No DCMS-sponsored museum here`;
  - Main languages other than English (Census 2021): top 3 with counts (from §4.6).
- **Never:** differences, ratios, per-resident numbers, bars, colour, order by size, "more than", "busier". Same period on both sides, or the row says `different periods`. `No current open data on tourists by borough.` stays. No AI numbers in this compare.
- **Footer:** sources with dates, `Open Government Licence v3.0`, `Official statistics, not AI answers. Not a ranking: boroughs differ in size, stations and museums.`
- **Modules:** `features/boroughs/CompareLink.tsx` (start, tiny), `CompareSheet.tsx` + `.module.css`, `compareRows.ts` (pure).

### 4.8 Night view of the map (I14, style only)

- **Switch:** Display popover, a new first group `View` with one `Night view` switch (`ui/Switch`, `role=switch`). Explanation: `A darker base map. Same data; not about nightlife.` URL `night=1` (a parameter after the TZ list, like L-2c's additions), never automatic (not by clock, not by `prefers-color-scheme`).
- **Scope:** only the MapLibre style. Panels, drawer, cards, Display, scale, credit, zoom, tooltip stay paper (`--surface-over-map` with `--ink`), as the TZ keeps the UI light (`color-scheme: only light`, t:1399). Print and Postcard always use the day map.
- **Tokens:** a full `--night-*` set in `src/styles/tokens.css` (PROPOSED L-2e); `readMapTokens(theme)` maps the same `MapTokens` keys from the `--night-*` names, so no colour lives outside `tokens.css`. Starting values (warm, no indigo, no glow): bg `#1d1c1a`, surface `#262421` (label halos = bg), ink `#f6f1e7` (plaques become paper squares with ink pictograms), ink-2 `#cfc6b4`, ink-3 `#a39a8a`, base-line `#4a463f`, borough-line `#6b655b`, water `#2b3a3f`, park `#262b22`, building `#2a2825`, street-label `#b8ae9e`, place-label `#ece5d8`, water-label `#8fa6ad`, park-label `#a3ad93`, hood-label `#a89c90`, hood-selected and hover `#e8dccb`, unknown `#9c9588`, walk `#b39d74`, town-centre `#c2a878`, focus `#f6f1e7`, rings 200/500/1000/2000 m `#8cc2a4` `#e0a3b8` `#c9c46a` `#c1a8d6`; the edge fade fills with the night bg.
- **How:** `map.setStyle` with the night tokens (diff); the existing `style.load` hooks restore runtime layers and icons (`registerIcons`), repainted from the night tokens. The fallback (simple) map honours it too.
- **Contrast target**, checked numerically by the builder (like O-33): every label ≥ 4.5:1 on its own background, meaningful lines and rings ≥ 3:1.
- **Start:** `night=1` on start must not slow the first map (tokens are CSS; the theme module is lazy and imported only when `night=1`).
- **Modules:** `map/style/tokens.ts` (theme parameter), `map/useMapTheme.ts`, `state/urlSchema.ts` (`night`), `features/display/` (the View group).

### 4.9 Streets AI names (I7)

- **Display row** under On the map: `Streets AI names` (layer token `aistreets`, appended after `centres` so old links keep their order; off by default; signed in only; PROPOSED L-2e). Explanation: `Streets named in the answers at the landmark you opened; other streets fade.`
- **Scope:** the open landmark's current slice. With no landmark open, nothing fades and the caption says `Open a landmark to see the streets AI names there.`
- **Street names from the base map** (tiled renderer): `map.querySourceFeatures('base', {sourceLayer: 'roads'})` (`kind`, `name`, `len` from OS Open Roads in the archive), run on `idle` after the drawer's fly to z15 and again on later idles until found; names whose geometry passes within 1,000 m of the landmark (`geoDistance`), kept in memory per landmark id. Fallback renderer: A and B road names only, and the caption says so.
- **Matching** (`lib/textSignals/streets.ts`, pure): readable answers (§3), place titles masked; a street counts when its OS name appears exactly (case-sensitive, whole word, apostrophes normalised) **and** it has a type word (Street, Road, Lane, Avenue, Place, Square, Row, Walk, Hill, Yard, Gardens, Terrace, Way, Mews, Court) or is on the one-word allow list (Strand, Piccadilly, Haymarket, Whitehall, Aldwych, Kingsway, Cheapside; PROPOSED L-2e). Stop-list: any name equal to a landmark or station title (OS has `Trafalgar Square` as a street), Bank, Victoria, Angel, Monument, Temple, Borough, and `Cannon Street` or `Liverpool Street` followed by "station". Per answer, not per occurrence. `St` abbreviations not expanded (known gap).
- **Map:** road line and road label layers get `['match', ['get','name'], [names…], 1, 0.25]` opacity through `setPaintProperty` (named streets in `--ink`, or `--night-ink` at night; same width, no thickness by count). Original values come back on row off, on drawer close and on `style.load`. Caption line above the map while on: `Streets named in {n} of {N} answers here · others faded`, with 0: `No base map street within 1 km is named in these {N} answers.`, below z13: `Zoom in to see street names.`
- **Words tab section `Streets AI names here`:** `Strand · named in 5 of 24 answers here`, alphabetical, note `Base map streets within 1 km, matched by exact name.`, and a button `Show on the map` that turns the row on.
- **Modules:** `map/style/namedStreets.ts`, `map/useNamedStreets.ts`, `wordsTab/NamedStreets.tsx`; layer id and credit only in the start bundle.

### 4.10 `Share ▾` and the map snapshot

- **Header right:** How we count · `Share ▾` (new, signed in) · Service · Sign out. `Share ▾` is a small disclosure (not an ARIA menu; closes on Escape and outside click via `useCloseOutside`) holding `Postcard (PNG)…` and `Print / PDF…` (the TZ name, t:876). With no landmark open both are disabled with `Open a landmark first`. Copy link and Cite stay out (§10). Text buttons only (the TZ icon set has no download icon).
- **Snapshot** (`map/snapshot.ts`, lazy): always the day map. If night is on, switch to day, capture, switch back (one style rebuild with the archive cached; a short flash accepted). Capture inside `map.once('render')` after `triggerRepaint` (no `preserveDrawingBuffer`, else blank), with the hover tooltip and focus ring hidden for that frame. WebGL lost or no map → `The map image isn't available on this device.` and the export goes on without the map (Print) or stops (Postcard).
- **Download:** `canvas.toDataURL('image/png')` on an `<a download>` (the CSP allows `img-src data:`; `URL.createObjectURL` is banned by lint, so no blob). Nothing is stored or sent.

### 4.11 Postcard (I33)

- `Postcard (PNG)…` opens a modal dialog (lazy): `Drawing the postcard…`, then a preview `<img src=data:>` scaled to fit, the alt text with `Copy alt text`, `Download PNG` (file `london-through-ai-eyes-{landmark-slug}-{yyyy-mm-dd}.png`) and `Close`. Focus trap, Escape, focus back to `Share`.
- **Option** (checkbox, off by default, enabled only when N ≥ 24): `Add up to 3 places named here, with their fractions` (table order). Under 24: `Not enough answers yet for places on a card ({N} of 24).`
- **Canvas 1080×1350**, paper background, 64 px margins, Instrument Sans after `document.fonts.ready` (400 and 600 loaded first):
  - y 64: `zeroeight · London Through AI Eyes` 26 px `--ink-3`;
  - y 120: `What AI names near` 34 px `--ink-2`; the landmark name 64 px weight 600, at most 2 lines;
  - y 300–1000: map snapshot 952×700 around the landmark, 2 px `--rule` frame;
  - y 1030: `AI named {P} places in {N} answers here.` 34 px; the concentration line from 24 answers; the optional place lines `{place} · named in {k} of {N} answers here`;
  - y 1180: `{models} · {date range} · {question or "all questions"}` 22 px;
  - y 1220: `No ads, no paid placements. Not a ranking. AI can be wrong.`;
  - (*as built:* laid out from the bottom up instead of these fixed y values, §R)
  - y 1260–1310: credits 16 px `--ink-3`: the OS and ONS lines plus the extra credits of the layers drawn now (`creditLines.ts`), and the view URL with `to`, `Made {date}`.
- No AI answer text or quote on the image; never ≈.
- **Errors:** `Couldn't draw the postcard. Try again.`
- **Modules:** `features/share/ShareMenu.tsx` (start, tiny), `share/postcard/PostcardDialog.tsx` + `.module.css`, `drawPostcard.ts`, `postcardLines.ts` (pure).

### 4.12 Print / PDF (A4 per landmark)

- `Print / PDF…` takes a day-map snapshot, mounts a print-only sheet in a portal, calls `window.print()` and unmounts on `afterprint`; focus returns to `Share`. `Ctrl+P` without the button prints the page as today (known gap).
- **`@media print`:** `@page` A4 **landscape** (TZ t:877), 12 mm margins; the app hidden, only the sheet; white background, black text, `--font-ui`; TZ sizes (title 14 pt, filters 9 pt, table 8 pt, attribution 6.5 pt); rows never break inside.
- **Sheet:** `London Through AI Eyes · zeroeight`; H1 landmark; `No ads, no paid placements. Nobody can pay to appear here or to rank higher.`; the filter line in text (questions verbatim, models, period, `{M} answers`); the map image (left, about 150 × 100 mm, 0.5 pt frame); the places table on the right: Place · Named (of N) · In AI's first 3 (of N), small-sample style under 12, up to 20 rows then `+{n} more on the map` (*as built:* `+{n} more in the Places table online`, map 150 × 90 mm, §R); the concentration and Also named lines when shown; the t:1388 line `AI answers can be wrong or out of date. Check opening hours, halal or vegan status and allergens with the venue before you go.`; `What this map can't tell you`; `The sources the model used are not passed to this map yet.`; OS, ONS and extra-layer credits for what is drawn; `Printed {date} · {view URL with to}`.
- No answer text, no quotes, nothing about access.
- The TZ's d3-geo SVG map (t:882) is replaced by the raster snapshot (§11). If the budget is short, the map image is cut first and the sheet is text and tables.
- **Modules:** `features/share/print/PrintSheet.tsx` + `PrintSheet.module.css`, `printLines.ts`.

### 4.13 AI magnets (I26)

- **Where:** left panel, section `Across landmarks` below the filters, signed in only, never on start: `Places AI names at more than one of our landmarks.` and the button `Read all {T} landmarks`.
- **Before start:** `Reads up to 48 recent answers at each of {T} landmarks in this period, about {r} requests, one at a time. Kept only until you leave the page.`
- **Plan:** non-business landmarks with an active, shown geo question from the cached `/questions` (`questionsQueryOptions`: access questions excluded; inactive questions skipped and said). One landmark at a time: `/responses` per question through `queryClient.fetchQuery` (same keys as the drawer, through `endpoints` and `mapAdapter`, never its own fetch), then `/analytics_data` for the most recent counted answers in the period window, at most `MAGNET_ANSWERS_PER_LANDMARK = 48`. Awaited one request at a time, so it holds 1 of the 4 queue slots and the drawer stays fast.
- **Caps:** `MAGNET_MAX_REQUESTS = 1200` (PROPOSED L-2e, `src/config.ts`), then `Stopped at the cap: read {r} of {T} landmarks.` Stop uses `AbortController`: `Stopped after {r} of {T} landmarks.`
- **Progress:** a native `<progress>` and `Reading {r} of {T} landmarks · {n} answers` (live region once per landmark).
- **Store:** a module store in memory until reload (the 30-minute TanStack gcTime could drop query data); nothing persisted.
- **Result:** per `recognized.id`, the landmarks where it is named in at least 1 counted answer; listed only when named near ≥ 2 landmarks; grouped by the number of landmarks, alphabetical inside a group: `Named near 5 of the {L} landmarks we read: A, B`. L = landmarks read with at least 1 counted answer. A place expands to its landmarks with fractions (`Seven Dials · 9 of 31`), each a button that opens the landmark.
- **Always:** `From {L} of {T} landmarks, {N} answers, {period}. "Near" means in answers to questions asked at that landmark; we don't know where the place is. Many landmarks share the same question text. Same names are not merged. Not a ranking.`
- **Empty:** `No place is named near 2 or more of the {L} landmarks we read.` (the mock reads 1 landmark).
- **Cost** (prod, measured from data volume): today about 34 `/responses` and about 680 analytics calls, about 3 min; the 48-answer cap keeps a 30-day read under about 850 calls.
- **Modules:** `features/magnets/MagnetsSection.tsx` (start, tiny), `MagnetsPanel.tsx` (lazy), `useMagnetReader.ts` (queue, abort, caps), `model/magnets.ts` (pure, unit-tested).

---

## 5. Already built: keep working, polish only

- **Town centres (High streets, L-2d §3):** unchanged; night token `--night-town-centre`; layer order unchanged under Night view and Streets AI names; its card never open with the tour, the postcard or print.
- **Tour:** unchanged logic; the tour card never opens with the postcard dialog, print or the town-centre card.
- **Where models disagree:** an empty column folds into one line `Only {model}: none`.
- **Narrow drawer:** place names break between words, never inside one.
- **Also named, concentration, borough lines:** regression only.
- **How we count:** new short sections (PROPOSED L-2e): Words (the full list and the 5-answer rule), Hidden gems (the phrases and the one-place rule), Streets AI names (1 km, exact name, type word or allow list, stop-list), Links (written in the text, not sources), What changed (windows, both-weeks rule, 24), AI magnets (caps, memory only, "near" meaning), Night view (map only), Postcard and Print (drawn in your browser; nothing is sent; no AI text), Census languages (TS024, base, licence), and one line: `Counts of words, streets and links use the answer text as we show it; sentences about access are removed first. Answers from {models} are not read for words, phrases, streets or links until a legal check.`

---

## 6. URL and layer delta

- `tab`: adds `words` (after the TZ values); `sources` opens Words at Links.
- `night`: new, `1` or absent, after the L-2c parameters.
- `layers`: adds `aistreets` after `centres`, in `OFF_BY_DEFAULT`; ignored signed out.
- An L-2d link opens unchanged (no night, no aistreets, tab as before).

---

## 7. Copy and tokens delta

All PROPOSED L-2e in `src/copy/en.ts`, with the key-list comment at the top updated: `share.*`, `replay.*`, `words.*`, `gems.*`, `streets.*`, `links.*`, `weekChange.*`, `night.*`, `postcard.*`, `print.*`, `compare.*`, `languages.*`, `magnets.*`, `display.night`, `display.aiStreets`, `drawer.tab.words`, `methodology` sections of §5. Tokens: the `--night-*` set in `src/styles/tokens.css` and `MapTokens` theme. Constants: `MAGNET_ANSWERS_PER_LANDMARK`, `MAGNET_MAX_REQUESTS` in `src/config.ts`; `WORD_MIN_ANSWERS = 5`, `WORDS_MIN_SLICE = 12`, `GEM_PHRASES`, `WORD_LIST`, `STREET_ALLOW`, `STREET_STOP`, `STREET_RADIUS_METRES = 1000`, `WEEK_LIST_MIN = 2`, `QUOTE_MAX = 150` next to their modules; `LANGUAGE_MIN_RESIDENTS = 100` in the languages module.

---

## 8. Checks (the owner's rule of 2 Dec 2026: the main ~20 %)

Desktop Chrome at 1440, on the **production build with the CSP** (`vite preview` with the CSP headers, as L-2d), mock company 2, Trafalgar Square. No phone, no WebKit or Firefox, no new long suites. The full weekly run of all suites is the owner's separate weekly slot.

### 8.1 Code

Typecheck, lint, format and build clean; `eslint.config.js` unchanged; unit tests (existing 50 + the pure modules of §3, `weekChange`, `magnets`, `compareRows`, `replayText`, `links`: a few cases each, fixture text in tests only); geo tests (existing 23 + the languages build: 33 boroughs, base = sum, no aggregate category).

### 8.2 One check per feature

Each: it renders from API data (or the static OGL file), it is clickable, it shows its honest empty state.

| Feature | Check on the mock |
|---|---|
| Replay | Trafalgar answer: text types, marks light in ordinal order, counter ends at the mentions count, Escape stops; with emulated reduced motion the full text and marks at once |
| Words | Words tab opens via click and `tab=words`; at least one word row with a quote if a word reaches 5 answers in the widest period, otherwise the empty line |
| Hidden gems | the empty state (the mock has no phrase) |
| Links | `No links in these answers` (or a domain row if the mock writes one) |
| What changed | disclosure opens; `Not enough answers yet to compare weeks: {a} and {b} of 24.` |
| Languages | Neighbourhood line for Westminster: English and up to 5 others with counts and the credit |
| Compare | two boroughs chosen; four rows with sources; B never offers A |
| Night view | toggle on and off; `night=1` round-trips; town centres and rings visible; no change to panels |
| Streets AI names | row on: at least one street (expected Strand) at full ink, others faded; off restores |
| Postcard | a PNG of 1080×1350 downloads, not blank (pixel variance), no CSP error; place option disabled (N < 24) |
| Print | emulated print media shows the sheet with the table and credits; the app hidden |
| Magnets | no request before the click; start, progress, Stop; after a full read `No place is named near 2 or more of the 1 landmarks we read.` |
| Signed out | no Words tab content, no Share, no Magnets, no Streets row; Compare and Night work |
| Access | with a test route putting a step-free sentence in an answer: Replay, Words and Links never show it; the marker is not counted |

### 8.3 Regression: the core L-2d scripts only (about a fifth)

From `scratchpad/l2d/regress/` and `scratchpad/final/regress/` (adapted only for the new tab, Display rows, `Share ▾`, the build name `L-2e`; each adaptation commented):

- **G6** start, CSP, network and fallback (no new start request; only `/api/air/v1/*` and `/ai-connect/*`);
- **U5** landmarks and drawer;
- **INTEG** Display integration;
- **L-2c features** with the Neighbourhood (borough) facts and the service panel (`Contract 1.7.1 · Build L-2e`);
- **Production build:** app JS gzip (`gzip -9`, the README rule), start JS gzip, the request ledger, first-map median (Fast 4G, 4× CPU, five interleaved runs against the L-2d build).

Not run now: U4 and the other suites, phones, other browsers, the staging stand-in (weekly slot).

### 8.4 Screens

`london-releases/L-2e-screens/` with `manifest.json`: Replay mid-way and at the end; the Words tab (each section, populated or empty); What changed empty state; Night view at z13 and z16; Streets AI names on at Trafalgar; the postcard PNG; the print sheet (emulated); Compare; the languages line; Magnets running and done; `Share ▾` open.

---

## 9. Budgets

### 9.1 Limits

- App JS ≤ **250 KB gzip** (today 216.0): the new chunks together ≤ 30 KB.
- Start JS growth ≤ **2 KB gzip** (180.6 → ≤ 182.6): only the entry buttons, Display rows, tab label, layer id. No new file modulepreloaded.
- First map median ≤ **2.5 s** (today 2.36 s).
- No new request on start; `borough-languages.json` once, with the Neighbourhood facts; Magnets only after the click.
- `borough-languages.json` ≤ 8 KB raw. The census CSV stays in `london-data/` (outside `public/` and every zip).
- Postcard PNG data URL under 3 MB (flat colours).

### 9.2 Estimated chunks (gzip)

Replay 2.5 · Words tab with words, gems, links 4 · What changed 1.5 · Languages 1 · Compare 2 · Night 2.5 · Streets 2.5 · Share, snapshot, postcard 4.5 · Print 3 · Magnets 3 · total about 26.5 KB → about 242.5 KB.

### 9.3 Cut order if it does not fit

1. The map image on the print sheet (text and tables only).
2. The postcard place-lines option (no names on the card at all).
3. What changed `+{n} more` expansion.
4. Night view's extra label colours (labels keep the day tokens' halo logic with night bg only).
5. Compare folded into the Neighbourhood facts chunk.

Whatever is cut is written in the README with the reason.

### 9.4 Disk

25 GB free. Temporary builds (dist about 44 MB) and probe output go to the scratchpad and are removed after the checks; the census CSV (1.9 MB) is kept once in `london-data/ons/ts024/`.

---

## 10. Cut or later (and why)

**Waits for the backend or the contract**
- Real cited sources, source types, citation lists (needs №14 `response_json` / air_citations). Only links written in the answer text now.
- Places on the map, Replay "orbits", Magnet threads, Gem chip, street cards I5 (needs №1 coordinates; drawing positions would be invented).
- City-wide counters for gems and words, "more often than across London", magnets without a browser read (needs №3 aggregates).
- Public (signed-out) Replay, quotes, gems, postcard names (needs №12 quote status and negatives, №14 sources).
- Exact Replay marks for spelling variants (needs a character offset in analytics).
- Short share links `/f/…` and og:image (server).

**Owner's call or more data**
- `Replay both` side by side; read-aloud.
- What changed beyond the two lists (trends, arrows, sliders): TZ has no time animation in the MVP, fewer than 14 nights so far.
- Words compared with the other landmarks: possible later against a finished Magnets read, only from 24 a side.
- Street thickness by count, a citywide street list, zoom below 13.
- The TZ's vector SVG print map (d3 is not a dependency); A3 poster; postcard story size; weekly card.
- Night UI chrome, night print, night data (ONS night-time economy is 2017; night Tube needs the TfL licence).
- Languages by MSOA (MSOA boundary licence not checked on the portal), TS025 household language, TS029 proficiency.
- AI data per borough in Compare (needs B-16 boroughs in `/districts` and №3).
- Copy link and Cite in `Share ▾`.
- Matching AI-named places to the FSA register (L2d §3.14).

**Cut from the designs tonight**
- Replay's reduced-motion step-through (full text at once is enough and smaller).
- The answer-level `Links in this answer` line (the Words section covers it).
- Magnets' plaque highlight on the map (budget; and it reads as a ranking on the map).
- Night colours on postcard and print (exports always day).
- Gemini answers in the four text-signal features until the lawyer answers (Q-2).

**Never in this build**
- Bulk read on start; storing anything but the URL and `air_jwt`; colour, size or order of businesses by count; percentages; best, top or popular wording; any access mark or AI access answer.

---

## 11. Deviations from the TZ (overridden by the owner's approval of 2 Dec)

- Typing effect banned (t:1513) → Replay, opt-in only, no bubble, no avatar.
- No dark theme in the MVP (t:1034, t:1399) → Night view of the map only; UI stays light.
- Print map as d3-geo SVG (t:882) → raster snapshot.
- Icon set without a download icon (t:1516) → text buttons.
- `Share ▾` with Copy link and Cite (t:242, t:877) → Postcard and Print only.
- No demography for districts (t:1034) → census languages at borough level only, as official statistics, never joined to AI data.
- URL table gains `tab=words`, `night`, the layer token `aistreets` (PROPOSED).

---

## 12. Owner questions (each with the night default taken)

| # | Decision | Night default (one place to change) |
|---|---|---|
| **Q-1** | The word list (24) and the phrase list (9) | As §4.2 and §4.3, published in How we count (`wordList.ts`, `gemPhrases.ts`) |
| **Q-2** | Gemini (and Google) answers in Words, Hidden gems, Streets, Links: the Grounding terms forbid analysing grounded results | Left out until the lawyer answers, said on screen (`COMPARE_EXCLUDED_MODELS` via `readableAnswers.ts`); still counted in the existing fractions, Replay, What changed, Magnets. xAI/Grok terms not checked: treated like OpenAI's, on the lawyer list |
| **Q-3** | Tab name `Words` | `Words` (`copy.drawer.tab.words`) |
| **Q-4** | Words threshold: 5 different answers per word, section from 12 answers | As stated (`WORD_MIN_ANSWERS`, `WORDS_MIN_SLICE`) |
| **Q-5** | Postcard names: allowed from 24 answers behind an unchecked box | Yes, off by default (`postcardLines.ts`) |
| **Q-6** | Magnets caps: 48 answers per landmark, 1,200 requests | As stated (`src/config.ts`) |
| **Q-7** | Streets: the one-word allow list and stop-list | As §4.9 (`streets.ts`) |
| **Q-8** | Night palette | As §4.8, judged on screens (`tokens.css`) |
| **Q-9** | Languages: hide categories under 100 residents | Yes (`LANGUAGE_MIN_RESIDENTS`) |
| **Q-10** (as built) | Start JS is 3.9 KB gzip over L-2d (allowance 2 KB); the first map did not slow | Accepted for now; the fix would be to move the L-2e wording out of `src/copy/en.ts` into the lazy chunks (one copy file per feature) |
| **Q-11** (as built) | Print map 150 × 90 mm (TZ: about 150 × 100) so the sheet fits one page with 20 rows | 150 × 90 (`PrintSheet.module.css`, `MAP_ASPECT`) |
| **Q-12** (as built) | Postcard place lines: the 3 first rows of the Places table in its current sort; the concentration line always means the 3 named most often | As built (`postcardLines.ts`) |

---

## 13. Risks

- **Thin data.** Replay, Words, Streets, Compare, Languages, Night, Print show real content today; What changed needs about 12 Dec; postcard names about 4 Dec per landmark; Gems and Links will often say none. The mock never reaches 24 a week. All correct as empty states.
- **gpt-5 off on 11 Dec.** Handled by the both-weeks model rule in What changed.
- **Access leak.** Any feature reading text before the adapter would leak; enforced by lint and by the access check in §8.2. A removed sentence can hold a place's only mention: Replay says so.
- **Provider terms.** Full answer text stays behind sign-in; exports carry no AI text; Gemini left out of the text signals (Q-2).
- **Budget** (about 242.5 of 250 KB estimated): cut order §9.3. Rolldown may split chunks again (L-2d): check start files and the first-map median.
- **Snapshot.** Blank image if read outside the render frame; fonts before canvas text; WebGL loss handled; data URL size; other browsers not tested now.
- **Streets false matches.** OS vs AI spelling, `St` abbreviations, single-word names; the page claims only exact names within 1 km.
- **Ranking perception.** Word order by count, magnet groups, postcard names: grouped or alphabetical, `Not a ranking` on each, no colour or size by count, names on the card only by choice from 24.
- **Magnets load.** Sequential, capped, stoppable, signed in, never on start; the same "near me" text at 12 landmarks makes magnets partly an effect of the question, and the panel says so.
- **Census misreading.** "Main language", not home language or ethnicity; ONS perturbs small counts; different base from mid-2025 residents.
- **Night view contrast.** Numeric check; mixed look (dark map, light panels) accepted by design.
- **Display popover length.** Two more rows: one-line explanations, scroll shadow kept.

---

## 14. Files touched (for the builder)

App: `src/lib/textSignals/*` (new), `src/lib/replayText.ts` (new), `src/lib/boroughLanguagesFile.ts` (new), `src/features/landmark/answerLevel/replay/*` (new), `src/features/landmark/answerLevel/AnswerView.tsx`, `src/features/landmark/wordsTab/*` (new), `src/features/landmark/placesTab/WhatChanged.tsx` (new), `src/features/landmark/model/weekChange.ts` (new), the drawer tab list, `src/features/boroughs/*` (new), the Neighbourhood facts component, `src/features/share/*` (new), the header, `src/features/magnets/*` (new), the left panel, `src/features/display/*` (View group, two rows), `src/map/snapshot.ts`, `src/map/useMapTheme.ts`, `src/map/style/namedStreets.ts`, `src/map/useNamedStreets.ts` (new), `src/map/style/tokens.ts`, `src/map/creditLines.ts`, `src/state/urlSchema.ts`, `src/state/layers.ts`, `src/styles/tokens.css`, `src/copy/en.ts`, `src/config.ts`, the methodology sheet, the service panel build name, `README.md` (L-2e section, Known gaps). Geo: `scripts/geo/layers/borough-languages.mjs` (new), `scripts/geo/config.mjs`, `scripts/geo/build.mjs`, `scripts/geo/README.md`, `public/geo/borough-languages.json` (new), `public/geo/manifest.json`, `ATTRIBUTION.md`. Tests: `scripts/unit/*.test.mjs` (new cases), `scripts/geo/lib/*.test.mjs`. Not touched: `ai-connect/`, `mock/`, servers, git, the Desktop.
