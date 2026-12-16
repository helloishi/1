# Facts about your business: build specification 55-49

Base: 55-48. Files touched: `app.js` (factsBlock and its slot), `texts.js`, `styles.css`, three facts test files, `tests/unit/menu-website-tags-55-39.test.js`, README, version history. No new release file. `mock/server.js` needs no change. All new words are marked `PROPOSED 55-49, owner may change`.

Spine: **a check: one fact -> each assistant's answer -> the owner's mark -> one next step.**

Not touched (do not edit): the requests, `read`, `load`, `press`'s GET, `schedule`, `factsAwaiting`, pins and ticks, `kept` / `notes` logic (only extended), 404 and FACTS gate, `is-held`.

## 1. Decisions on every conflict

| # | Conflict | Decision | Why |
|---|---|---|---|
| 1 | Workspace (truth judge) or 600px panel (use judge) | Workspace from 1024px | The owner wants importance; long answers need width; a 600px overlay half-covers the steps and a docked one leaves 520px for the screen at 1280 |
| 2 | Reversible how | One constant `FACTS_PLACE` | Order and width go back together, to exactly the decision of 29 Nov |
| 3 | Accordion with one open, or free folds | Free folds | Never closes what the owner reads |
| 4 | Ideas fill the field (brief) or change the example only (judges) | Fill a data-free START; exact-match check blocks it unfinished | The brief asks for it; no one else's data can be saved, no real title can be refused |
| 5 | "Add a clearer version" | Cut | Ask-again by another door |
| 6 | "Copy my facts", per-assistant strip, translation of the prompt, "known for" idea, sorting rows | Cut | Not needed tonight / two assistants / server may change the prompt / invites vague facts / rows would jump |
| 7 | Question over the buttons | "Does <who>'s answer match what you meant?" | Names the answer, B1, no reader can take it for the fact |
| 8 | "checking…" first, or work first in the menu | Work first | Ready work was hidden; "checking" had two meanings |
| 9 | "All checked" | "Every answer here is marked" | An assistant may never answer |
| 10 | "You marked" | "Marked" | A mark may come from a colleague or the super-admin (c: row 11, answer 133) |
| 11 | Old unanswered rows | "waiting" for a day, then "no answer yet" | A failed check stays "requested" for ever (answer 127) |
| 12 | Example beside or above the form | Beside from 1280, above at 1024-1279, folded under 1024 | Field and button stay on the first screen |
| 13 | Menu words | "start here" / "2 to check" / "waiting" / "3 facts" | Stay on the item's second line in 200px, so nothing below moves; readers hear the full words |
| 14 | Phone fold news: facts or "Summary ready" | Summary ready, then facts, then the count | Summary was just asked for; today's tests stay |
| 15 | Add form after an add | Folds, focus on "Add a fact" | The new fact becomes the main thing; Enter opens the form again |
| 16 | Edit / Delete place | Same DOM place (under details), quiet, right-aligned from 1024 | The editor opens where the words are; no jump |

## 2. Placement and width

`texts.js`, after `FACTS`, before `LONDON_MAP`: `export const FACTS_PLACE = 'workspace';` with a comment: `'workspace'`: first in "Your business", wide; `'panel'`: the 29 Nov placement (third, 360px), same inside.

- Slot order in the business group: workspace `factsSlot, suggestSlot, webSlot`; panel `suggestSlot, webSlot, factsSlot`. Headings and groups unchanged.
- `section` gets class `is-wide` when workspace.
- CSS in ONE marked block, all inside `@media screen and (min-width: 1024px)` ("screen" so print is never empty):
  - `.side .facts-card.is-wide.is-open .suggest-panel-head` and `.suggest-body`: `left: var(--side-w); right: 0; width: auto; border-right: 0`.
  - body padding `24px 40px 48px`; content column max 760px, left-aligned.
  - `.app:has(> .side .facts-card.is-wide.is-open) { --side-now: var(--side-w); }` placed after, and beating, the `.side-block.is-open` rule: the page under does not move.
  - `.app:has(> .side .facts-card.is-wide.is-open) > :not(.side) { visibility: hidden; }` (not `display`: the chart keeps its sizes; nothing under takes focus or is read). Grep `visibility: visible` in descendants and guard any found.
- Not a dialog; no route; no scroll lock; page scroll position stays. Close, Esc, `panelGroup` as now. Opening another panel closes it.
- Panel head: "Facts about your business" + " · The Ned" (the business title, ink-2, own span, ellipsis on the business name first). Redrawn with the business on screen. Also shown in panel mode if it fits (ellipsis).
- Under 1024px: opens under its item as now, full width, no head.
- Fallback if covering misbehaves in Safari or Firefox: set `FACTS_PLACE = 'panel'`. Everything inside must also work at 360px.

## 3. State helpers (texts.js, pure, tested)

`opts = { now = Date.now(), wrote = new Set(), freshMs = FACT_FRESH_MS }`

- `factRowWaiting(a, fact, opts)`: state `'waiting'` and the checking's `created_at` unparsable or younger than `freshMs`; or state `'missing'` and (`wrote.has(fact.id)` or the fact's `created_at` younger than `freshMs`). Else false.
- `factsTally(facts, checkings, llms, opts)` -> `{ facts, answers, toCheck, correct, wrong, waiting, lost }`. `answers` = answered rows; `toCheck` = answered without verdict; `waiting` = factRowWaiting rows; `lost` = state `'waiting'` rows not waiting any more. An old `'missing'` row takes part in no count and blocks nothing.
- `factsMark(facts, checkings, llms, opts)` (4th parameter changes from a boolean): no facts -> `start`; toCheck -> `toCheck` n; waiting -> `waiting`; else `count` n.
- `factUnfinished(title)`: true when the title, through `questionKey` and with trailing `…`, `,` dropped, equals a start in `T.factsIdeas`. Exact match only. Used in the add form only.
- Polling keeps using `factsAwaiting` unchanged (it goes on once a minute for a `requested` row older than a day; that is today's rule).

`factsAwaiting`'s fresh rule and `factRowWaiting` must share one helper so they cannot drift.

## 4. Order and states

Body order, every width:
1. `status` (role=status, last write).
2. No facts: **Intro**, **Form** (open). With facts: **Overview**, **Actions** ("Add a fact" + "How this works"), Form when open, How-this-works when open.
3. List.
4. Foot (look for new answers), as today's rule.

### 4.1 First visit, no facts
Title (serif 28/34): **How AI retells your facts**
Lead (15/22 ink):
> An AI assistant can misread your words or add to them. Here you can see it, fact by fact.

Steps (`ol`; three columns from 1024, stacked below; number + 600 line + one line 14/20):
> 1 **Write one fact.** One true thing, in your own words.
> 2 **Each AI assistant is asked once.** It says what it would tell your customers.
> 3 **Mark each answer.** Correct or Wrong. You judge the answer, not your fact.

Honest line, 14/20 ink-2, not smaller:
> This is not a test of what AI tells real customers. It shows how each assistant answered our question about your fact. Your marks are saved here. They are not sent to the AI assistants and do not change what AI says.

Then example and form. From 1280: grid, form left (max 600), example right (max 400); column width cap lifted to 1040 for this state only. 1024-1279: example, then form. Under 1024: button "Show an example" (closed, 44px, aria-expanded), then form. DOM order intro, example, form.

Heights to verify: at 1440x900 and 1280x900 the "Add and ask AI" button is fully inside the window; at 1024x900 and 390x900 (panel scrolled to its item) the fact field is. If not, shorten the details field to one row first, then trim gaps; never hide the honest line.

### 4.2 The example (exact)
`figure`, 1px dashed hairline-strong, tint background, 16px padding. First line inside, caps 12/16 600: **MADE-UP EXAMPLE** (text "Made-up example"), then 13/18: **Not your business. Nothing here is saved or counted.** Both in `figcaption`; figure `aria-labelledby` it.
> Fact: Open on Sundays, 9:00 to 14:00
> AI assistant A: *It is open on Sundays from 9:00 to 14:00.*
> Marked Correct. It says the same.
> AI assistant B: *It is open on Sundays from 9:00 to 14:00. Please book a table first.*
> Marked Wrong. It added booking. The fact does not say that.

Quotes in serif; verdicts plain sentences (no button shape, border or pointer). No assistant marks or product names, no button, link or tabindex. From `T` only, never from data. Not in `listBox`, not `li.facts-item`, in no count.

### 4.3 Overview (with facts; sans 600 18/26; not a live region)
| Tally | Words |
|---|---|
| toCheck | "1 answer to check" / "2 answers to check" + button-link "Go to the next answer"; if waiting too, quiet line "More answers may come." |
| only waiting | "Waiting for answers" + "We do not know how long it takes. You can close this page and come back." |
| answers, none to check, none waiting | "Every answer here is marked: 5 correct, 1 wrong." (zero parts left out) + "Something new or changed? Add a fact." |
| no answer, none waiting | "No answers have come yet." |

If `lost` and not toCheck: add "1 answer has not come." / "2 answers have not come."

"Go to the next answer": from the top of the list, first fact with toCheck -> opens it, focus on that answer's assistant name (`tabindex="-1"`), scrolled to the top of the view. Facts never reorder. Primary action is the overview button when toCheck, else "Add a fact".

### 4.4 List
Newest first. `h5.facts-fact-title` holds a 44px button (aria-expanded, aria-controls): title (lang from langOf) + status, then a chevron. Status, ink-2, after a dot (comma for readers), parts joined:
- "2 to check", then "marked: 1 correct, 1 wrong" if any
- none to check, waiting: "waiting for answers"
- all marked: "marked: 2 correct" / "marked: 1 correct, 1 wrong" / "marked: 1 wrong"
- nothing came, not waiting: "no answer yet"

Folded body stays in the DOM with `hidden`. Open state: `Map<place, Set<factId>>` in page memory. First draw of a business with facts: open the newest fact with toCheck, else the newest. A fact just added opens. After that only the owner opens or closes (and Go to / Next open). Opening calls `clampAll()`. News never opens, closes or reorders. Closing with an editor, question or comment inside only hides it; its text stays. `openFacts` changes do not rebuild the list: toggle `hidden` and aria, read the Set on a rebuild. Keep and restore `body.scrollTop` around every `replace(listBox, …)`.

### 4.5 Inside a fact
1. Details; Edit, Delete (13/18, quiet).
2. If any `earlier`: "An answer from before the last edit is about the old words. An edit does not ask AI again."
3. If any to check: "Read each answer. Mark Wrong if it changed a detail, added something that is not true, or misunderstood you."
4. Answers, in GET /llms order: mark + name (+ " · answered before the last edit"); the answer as written, serif 15/22, cut at about 8 lines, "Read all" / "Show less"; if `langOf` says ru: "In Russian, as the assistant wrote it." Then the verdict.
   - unmarked: `div role=group` labelled by "Does ChatGPT's answer match what you meant?" + [Correct] [Wrong], equal weight.
   - not answered: "Claude · waiting for the answer" (factRowWaiting) or "Claude · no answer yet". No buttons.
5. When every received answer is marked and nothing waits: "Every answer to this fact is marked." and, if another fact has toCheck, button-link "Next: “<title>”" (same behaviour as Go to; order: following facts, then from the top). Does not move focus by itself.
6. While any answer is Wrong, one box per fact (tint), see 4.7.
7. Closed disclosure "See the question we asked": "The question, as written:" + quoted `request_text` with its lang; if ru: "It is in Russian." Open state in page memory by fact. Absent when there is no prompt. Replaces "Asked each AI".

### 4.6 After Correct
PATCH at once as today; "Marked correct · Change". Nothing else is promised. Focus on Change.

### 4.7 After Wrong
Press opens the field; nothing is saved yet:
- label "What is wrong? (optional)"; hint (aria-describedby) "Saved with this answer. Not sent to the AI assistant."
- prefilled with the shown comment when changing from Wrong to Wrong; hint adds "You can replace this note. It can't be removed here." (answer 129: no way to clear). Body rule unchanged (blank -> no comment).
- "Save as wrong" / "Cancel".
Saved: "Marked wrong · Change", note quoted as written (the same `noComment` rule). Box:
> **What you can do**
> Were your words clear? A vague fact can get guesses. An edit does not ask AI again. A new fact does.
> Say the fact clearly on your own website and profiles. We cannot change what AI says.

Text only, no link, no prefilled form.

### 4.8 Edit, delete, error, waiting
- Edit: same form; labels as the add form; hint; no ideas. Above Save: "Saving does not ask AI again. The answers below stay as they are." Status (readers only, class `sr-only` for this one) "Saved “…”. AI was not asked again."; the same words shown under the details until the next write in the panel (not live).
- Delete: "Delete this fact? Its answers and marks will no longer be shown here." Buttons "Delete" / "Keep it".
- Load failure: as today ("couldn't load", "Couldn't load your facts.", Try again). 404: no item.
- Foot (same rule and request): "Some answers have not come. · Look for new answers" + "This does not ask AI again." A pressed read that succeeds with nothing new: status "No new answers yet."; with news the menu's line says it, the status stays empty. Focus rule as today (to the item).
- `onNews`, hidden-tab and window rules unchanged.

### 4.9 Menu
- "Facts about your business · start here" / "· 2 to check" (readers ", 2 answers to check") / "· waiting" (", waiting for answers") / "· 3 facts" / "· couldn't load". Never empty once loaded. Grey, no badge.
- Phone fold: new optional callback `onMark(n)` called from paintMark when toCheck changes -> page keeps n, `syncSide()`; row reads "Insights · 2 to check" (readers ", 2 fact answers to check") when no "Summary ready"; include n in the `key` of `sideToggle.dataset.shows`. Last in build order; may be dropped without loss.

## 5. The form

With no facts: h5 "Add your first fact", open. With facts: button "Add a fact" (aria-expanded) at the top of the list; opens the form in place, focus in the field; "Cancel" (and Esc in the form) closes it, **keeps the text** in page memory, focus on "Add a fact". Form open state and text are per business (`kept`).

Order of controls:
1. Label **Your fact**.
2. Hint (always): "One true thing, in one clear sentence. Days, times, prices and numbers make it easier to check."
3. Field; placeholder "e.g. We are open until midnight on Fridays".
4. Example line: "Clear: “Dogs are welcome inside.” Too vague: “Best seats.”"
5. Error line (role=alert).
6. "Need an idea?" + six real buttons (type=button, 44px, wrap):

| Idea | Start put in the field | Example line becomes |
|---|---|---|
| Opening hours | `We are open ` | Example: “We are open until midnight on Fridays.” |
| Holiday hours | `On bank holidays we are ` | Example: “On bank holidays we are open from 9:00 to 17:00.” |
| Prices | `The price of ` | Example: “The price of a set lunch is £14.” |
| Booking | `To book, ` | Example: “To book, call us or use our website.” |
| Dogs | `Dogs are ` | Example: “Dogs are welcome inside.” |
| Access | `The entrance ` | Example: “The entrance has no steps.” |

   A press: field empty or holding an unfinished start -> set the start; any other text -> left alone. Either way the example line changes, focus goes to the field, caret at the end. No request, nothing stored. Example line belongs to the form's business; reset on add.
7. Label **More details (optional)**; hint "For example: days, limits, exceptions."; textarea, 2 rows.
8. Button **Add and ask AI** ("Adding…"); Cancel when there are facts. Line: "Each AI assistant is asked once."

Primary weight for the button only here (existing filled button style if one exists in styles.css, else secondary as today).

Errors (field keeps text, focus in it as `fieldErr` does today):
- blank: "Write a fact first."
- unfinished: "Finish the sentence first. " + the example line of that idea.
- 422: the server's words. Other: "Couldn't add the fact. Your text is still here." (+ connection line).
- `fieldErr` / `clearErr` must ADD / REMOVE the error id in `aria-describedby`, keeping the hint and example ids. No length limit, no "too vague" block.

Success: text cleared, form folds, intro becomes "How this works" (closed), new fact open, status "Added “…”. Each AI assistant will be asked about it. You can close this page and come back." Focus to "Add a fact" if `stillAt(addForm)`. `addForm` and the "Add a fact" button are kept nodes, so later redraws never lose them.

## 6. What is folded (page memory only, never the browser's storage)

| Part | No facts | With facts |
|---|---|---|
| Intro + honest line | open, no toggle | closed, button "How this works" |
| Example | shown from 1024; button under 1024 | inside "How this works", same rule |
| Form | open | closed |
| Fact | - | one open (4.4) |
| Answer text | - | cut, Read all |
| Question | - | closed |

Deleting the last fact returns to the no-facts state, focus in the field (today's rule).

## 7. Words (`T`, exact)

Changed: factsIntro removed; factsFactLabel "Your fact"; factsFactPlaceholder; factsDetailsLabel "More details (optional)"; factsAdd "Add and ask AI"; factsBlank; factsAdded; factsSaved; factsCouldntAdd; factsDeleteAsk; factsMarkedCorrect "Marked correct"; factsMarkedWrong "Marked wrong"; factsCommentLabel "What is wrong? (optional)"; factsSend "Save as wrong"; factsSending "Saving…"; factsCouldntSend "Couldn't save. Try again."; factsWaiting "waiting for the answer"; factsEarlier "answered before the last edit"; factsStillWaiting "Some answers have not come."; factsCheckAgain "Look for new answers"; factsMarkChecking removed; factsEmpty removed; factsAsked removed. Kept: factsTitle, factsCorrect, factsWrong, their labels, factsChange, factsEdit, factsDelete, factsSave, factsReadAll, factsShowLess, factsNoAnswer, factsNewSay, factsMarkToCheck, failures of load / save / delete. New: everything quoted in sections 4 and 5.

"Sending…" on Correct while its PATCH is on the way: "Saving…" too (nothing is sent to an AI).

Ban list, unit test over every `facts*` word (functions called with samples): `/knows? about you|learn|remember|will use|accura|score|%|\bfixed\b|minutes|only you|all checked|asking AI|our translation/i`. It reads our words only, never prompts or answers.

## 8. Style and accessibility

- Tokens, hairlines, ink, tint; no accent or series colour; serif for AI words and the one title; sans for the rest. No motion added.
- Facts separated by hairlines, 16px; answers 24px apart; column 760px.
- 44px for every control on coarse pointers and for fact heads, ideas, Add a fact, How this works, Show an example, Go to, Next everywhere.
- `data-fk` on every new control in `listBox`: `fact-<id>`, `next-<id>`, `asked-<id>`, `who-<check>`; so a redraw restores focus. `listSig` gains: question open, tally-derived words, notice line.
- A redraw while the owner types in the form does not touch the form (it is outside `listBox`); in an editor or comment it keeps node, caret and scroll (today's rule).
- Tab order at opening: item -> Close -> overview or form -> list. Focus stays on the item on opening.
- Esc order: editor, comment, delete question, open add form (with facts), then the panel (wide).
- Headings: h4 item; h5 for "How AI retells your facts" / "How this works" / "Add your first fact" / each fact.
- 1440, 1280, 1024, 768, 390, 320: no sideways scroll; 200% zoom and text spacing: heads wrap, no cut words; `overflow-wrap: anywhere`. Forced colours: example dashed border, box border, open item bar.
- Print with the workspace open gives today's print.

## 9. Tests

Change (real rewrites, open a fact before a press; helpers `openFact(id)`, `openForm()`):
- `tests/e2e/facts-55-44.test.js`: `read()` (overview, fact status, open, question, notice); seed test (item first; mark "to check", not "checking…"; body left 200, right = window from 1024; words); panels group; checks test (marks and the foot words); no-fact test (start here, intro, errors, form folds, focus); verdict / edit / delete words; failed load; business switch (form open and text kept); widths (add 1280, fold news); id-only and 204 replies (unchanged rules, new words); slow verdict focus (open form first); Check again cases; collapsed-answer tab order; P4 held row (first in group).
- `tests/unit/contract-1.7.0-helpers-55-44.test.js`: factsMark, the words, slot order regex.
- `tests/unit/menu-website-tags-55-39.test.js` line 183 (slot order) and the syncSide regex if the phone news is built.
- `tests/api/facts-55-44.test.js`: only where factsMark is called.

New `tests/unit/facts-55-49.test.js`: factRowWaiting / factsTally on the contract sample (fact 1: assistant 2 answered, 1 missing and old -> 1 answer, 0 waiting, 0 lost); a `requested` row of 2 hours -> waiting, of 2 days -> lost; done state with lost; factUnfinished (each start with and without trailing space / "…" -> true; "We are open until 22:00", "Dogs are welcome", "Dogs are…allowed" -> false); ban list; FACTS_PLACE one line; mock's FACTS gate regex still matches one line.

New `tests/e2e/facts-55-49.test.js`:
1. Request log of add, Correct, Wrong with and without a note, Change, edit, delete, look: same methods, paths, bodies and counts as 55-48.
2. Example: 0 buttons / links / tabindex; not in any count; contains "Made-up example"; opening it, ideas, folds, How this works, Go to: no request, no storage.
3. Idea press sets only the start; own text not overwritten; unfinished not posted, message shown; finished posts once.
4. Workspace: page under not focusable, its boxes unchanged before / after, Close returns scroll and focus; a reading dialog opened from the menu returns focus; print CSS not hidden; `FACTS_PLACE='panel'` (served by replacing the line, as FACTS_FLAG does: route in the test, no mock change) gives 360px and third place.
5. Marking: the last mark says "Every answer to this fact is marked."; Next opens and focuses; facts never reorder or fold by themselves; news keeps folds, caret, scroll.
6. Section 4.1 heights; widths without sideways scroll; taps of 44px.

Run: the facts files, unit, contract, insights-menu and web-offerings e2e, in Chrome. No full suite tonight (owner's cadence).

## 10. Build order
1 texts + helpers + unit tests. 2 list folds, status, overview, verdict words. 3 form, ideas, errors. 4 intro, example. 5 FACTS_PLACE + CSS. 6 e2e. 7 phone news (may drop). 8 screenshots 1440 / 1280 / 1024 / 768 / 390 / 320 of: start, idea pressed, unfinished error, added-waiting, to check, Russian answer read, Wrong field, Wrong saved, part judged, done, several facts, edit, delete, couldn't load, how this works. Then one B1 reader on screenshots only: what is it, what to press first, what does Correct mean, what happens after Wrong, am I done. Rework where they stop.

README: state as reversible that this changes the 29 Nov place and decision 77's "nothing is covered" (both by `FACTS_PLACE`).

## 11. Risks kept in view
- Assistants echo a clear fact: no page design removes it; hence exact facts and "what to look for".
- Russian answers: labelled, not solved.
- If a mark moves the fact's `updated_at`, "before the last edit" may show without an edit (unanswered).
- Browser Back leaves the analytics screen (no route): Close, Esc and the pressed item are the way back.
- On an old backend (404) the held first row goes and two items move once; the live one is 1.7.1.
- A refused PATCH / DELETE of a super-admin fact with 403 logs the owner out: ask before customers.

## 12. Ask the backend
0. Is the fact (title, description) given to the assistant with the question? (Every sentence above is true either way.)
1. English `request_text`. First condition for showing customers.
2. A neutral question per fact, without the fact, with its own category, kept out of the map and totals.
3. Ask again for one fact; every round kept, with the fact's wording as asked.
4. A "failed" status; which assistants will be asked; does a mark move `updated_at`; does DELETE remove checkings; how to clear a comment; who may edit a `user_id: null` fact, refused with 422 not 403; who set a mark.
5. A scheduled round (and on a change of the fact) plus one email, with unsubscribe.
6. Later: marked facts published on the owner's site (H49).
