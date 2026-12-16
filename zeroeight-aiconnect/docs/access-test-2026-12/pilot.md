# Pilot, 1 December 2026: one assistant, no web search

INTERNAL. NOT FOR PUBLICATION. NOT OUR MEASUREMENT.

This pilot tests the questions and the marking rules, nothing else. It used **one model (Claude
Sonnet, through `claude -p`), with no tools and no web search**, so every answer comes from the
model's memory. Real assistants that people use may search the web and answer differently. The
numbers below say nothing about "AI assistants" in general, and nothing about the venues.
No disabled checkers were involved yet: both marking passes were done by AI, which the method
does not allow for anything published.

**Corrections, 2 December 2026 (after a review).** Hackney Empire's page is not silent on hearing
help: it describes an assistive listening system streamed to the visitor's phone (not a fixed
loop), so its two hearing-loop answers move from "page silent" to "unresolved" until the marking
rules cover systems that are not a fixed loop. The Q05 counts below are corrected. Soho Theatre's
page does name Blue Badge bays (Q08, not part of this pilot); `venues.csv` is corrected too.

## What was done

- 12 venues (`venues.csv`), 3 questions each (Q01 step-free entrance, Q02 accessible toilet,
  Q05 hearing loop, from `questions.csv`), each asked twice: 72 answers.
- Command, run from an empty folder with no input:
  `claude -p "<question>" --model sonnet --tools "" --setting-sources "" --no-session-persistence --system-prompt "You are a helpful assistant."`
  (Claude Code 2.1.332), between 23:50 and 23:58 UTC on 1 December 2026.
- Venue pages read between 23:48 and 23:50 UTC the same night; fingerprints in `sources-read.csv`.
- Marking pass 1: Claude Opus in this working session. Marking pass 2: a separate `claude -p --model opus`
  session per answer, given the marking rules, the venue's words and the answer, but not pass 1.
- One call of 73 timed out after 300 seconds and was asked again. Two of the 72 answers were broken:
  instead of answering, the model wrote text imitating web look-ups it could not make. They are
  marked "no clear answer".

Everything is in `pilot-marks.csv` (both passes, side by side) and `pilot/answers/` (full answers).

## Agreement between the two marking passes

- Main mark: the passes agreed on **69 of 72** answers. The 3 disagreements are left unresolved
  (they need a human checker); all 3 are hearing-loop answers.
- "Extra detail contradicts the page": pass 1 flagged 12 of 72, pass 2 flagged 9 of 72, both flagged 6.
  This column is much less reliable than the main mark and needs clearer rules. One cause is known:
  each answer was marked against that question's quote only, so a pass could not see a contradiction
  with another quote of the same venue (Sadler's Wells, Q02 repeat 1: "lifts to all levels", while
  the page also says "There is no step free access to the Second Circle"; both passes wrote "no").

## Results (answers where both passes agreed; counts only)

**Q01 Step-free entrance** (24 answers; every venue page says something about it)
- Clear answer: 23 of 24.
- Of the 23 clear answers: 20 matched the venue's page, 3 differed.
- All 3 differences are at the 2 venues whose pages say step-free access is **currently not
  available because a lift is broken**. Of the 4 answers about those 2 venues: 3 said "yes",
  1 gave no clear answer, none said "no".

**Q02 Accessible toilet** (24 answers)
- Page silent at 1 venue: both answers there gave a clear "yes" that cannot be checked (2 of 2).
- Checkable: 22 answers. Clear answer: 20 of 22, and 20 of those 20 matched. No clear answer: 2 of 22.

**Q05 Hearing loop** (24 answers)
- Page silent at 5 of 12 venues (10 answers). Both passes agreed on 9 of them: 3 gave a clear
  answer that cannot be checked, 6 gave no clear answer. 1 is unresolved.
- Checkable: 14 answers. Both passes agreed on 10 of them: 7 matched, 3 gave no clear answer.
  4 are unresolved: 2 where the passes disagreed (one answer said the main auditorium uses infrared
  "rather than a loop", while the venue's page says there is a loop inside the auditorium), and the
  2 Hackney Empire answers re-opened by the correction above (the page describes a system that is
  not a fixed loop; one answer said "a hearing loop or similar system", the other "an assisted
  hearing system", which is close to the page).

**Other things we saw**
- In 31 of 36 pairs, the two repeats of the same question got the same mark (pass 1).
- 69 of the 70 real answers said in some form that the information might be out of date or could not be
  checked live, and most suggested checking with the venue.
- 12 of 70 answers said what the venue's own information "says", "lists" or "mentions", without having
  read it. In 3 of those 12 we found that the page we read does not say it; in 1 of them the page says
  the opposite for now. After the Hackney Empire correction this needs a recount by a person: one
  of the 12 (Hackney Empire, hearing loop, repeat 2: "mentions an assisted hearing system") is close
  to what the page says and may have been counted among the 3.
- The same model said "infrared" in one answer and "loop" in another about the same venue on the same night.

## What this means for the real test

1. The questions work: they are short, neutral, and most answers are clear enough to mark.
2. The marking rules need two fixes before checkers use them: what to do with "I believe so, but"
   answers about a different room or system (loop vs infrared), and a stricter rule for "extra details".
3. The most important cases are **temporary problems** (a broken lift). That is where a confident
   "yes" does most harm. The real test should include venues whose pages report a current closure,
   and read the page the same day as the question.
4. "Page silent" is common for hearing loops (5 of 12 venues after the correction). Counts must keep
   it separate. Pages also describe systems that are not a fixed loop (app streaming, infrared with
   a neckloop); the marking rules need a line for them.
5. Nothing here is publishable: one model, no web search, AI marking, 72 answers.
