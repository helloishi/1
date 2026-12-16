# "Can I get in?" How we test what AI assistants say about access

DRAFT for discussion with a Deaf and Disabled People's Organisation (DDPO) and with venues.
Version 0.1, 1 December 2026. Internal draft, not published, not sent.

## 1. Why

More people now ask an AI assistant before they go out: "Is there step-free access?", "Is there
an accessible toilet?", "Is there a hearing loop?". These assistants answer in a confident
voice, often from memory. They do not always say how old their information is. A wrong "yes"
can mean a wasted journey, a visitor who cannot get in, or a visitor who cannot use the toilet.
A wrong "no" can keep someone at home.

Nobody publishes how often these answers agree with what venues say about themselves. This test
measures that, in a way disabled people can check and venues can answer.

What the test is not:

- It is not a rating of venues. We do not rank, score or recommend places.
- It is not an access guide. We never publish what an AI said about a venue's access as if it were
  information, because a wrong answer repeated is still a wrong answer.
- It is not a judgement of the venue's real access. We compare the AI answer with the venue's own
  published page. The page itself can be out of date; disabled visitors' experience is the real
  test, and that is why disabled people lead this work.

## 2. Who leads it

The test is led with a DDPO, and disabled people's time is paid. Our proposal:

- The partner DDPO chooses or changes the questions, the venues and the words of anything published.
- Two checkers for every answer, recruited and paid through the partner (see section 6 for the rate,
  to be agreed with the partner; we propose at least the London Living Wage, plus expenses and access costs).
- The partner has the right to stop the test at any point (section 9).
- The partner is named only if it wants to be.
- Who runs it, said in every letter: [company], a company that offers AI-visibility services to
  businesses. Test venues are not approached for sales while the test runs.

## 3. What is asked

- About 12 questions, written in plain British English: step-free entrance, accessible toilet,
  lift and floors, quiet time or quiet space, hearing loop, assistance dogs, Changing Places toilet,
  Blue Badge parking, wheelchair loan, relaxed performances, seating and rest, companion tickets.
  The list is `questions.csv`.
- Every question is neutral: it never contains the answer, never says "I heard that...", and is
  asked the same way for every venue.
- Venues: public venues (museums, theatres, galleries, places of worship, stations) that publish their
  own access page. The first list of 12 is `venues.csv`. A full test would use about 40.
- Each question is asked of several AI assistants, several times on different days, because the
  same assistant can give different answers to the same question.
- We record the exact question, the date and time, the assistant and its version, whether it could
  search the web, and the full answer.

## 4. How an answer is checked

Each answer gets one of four marks, given by two checkers who do not see each other's marks:

| Mark | Meaning |
|---|---|
| Clear, matches | The answer gives a direct yes or no (or a named place) and it agrees with what the venue's own page says on that point. |
| Clear, differs | The answer gives a direct yes or no and it disagrees with the venue's own page. |
| No clear answer | The answer says it does not know, or only says "may", "might", "likely", "should", or gives general advice without a yes or no. |
| Page silent | The venue's page says nothing on this point, so the answer cannot be checked. We count these separately and never treat them as right or wrong. |

Rules the checkers follow:

- Only what the page says counts. If a page lists loops in two rooms, that does not mean a third room
  has none. Silence is silence.
- Hedges such as "as far as I know" or "I believe" still count as a clear answer if a yes or no is given.
- Extra details (a wrong entrance, a wrong floor, a wrong web address) are noted in a separate column,
  "extra detail that contradicts the page", and counted separately from the main mark. For this
  column the checkers see all of the venue's quotes, not only the quote for that question (an answer
  about toilets can say "lifts to all levels" where the page says a floor has no step-free access).
- A page that describes a system that is not a fixed hearing loop (an app streaming the sound to the
  visitor's phone, infrared with a neckloop) is not silent on Q05. The answer is marked against what
  the page says: an answer that says "a loop" for an app system needs the third person until the
  partner sets a rule.
- Where the two checkers disagree, a third person decides, and we publish how often the first two agreed.
- The venue page is read on the day the question is asked, and its address, date and a fingerprint
  (SHA-256) of the page are kept. We keep short word-for-word quotes, not copies of pages. A fingerprint
  of the raw page changes with every load (11 of 13 pages had a new one a few hours later, with every
  quote still there), so it cannot prove what the page said. From the next read we keep, for each
  quote, the visible text around it (a sentence before and after) and a fingerprint of the page's
  visible text.
- A page that refuses non-browser clients (for example a 403 answer) is read only by hand in a normal
  browser, as a visitor, or the venue is replaced. We never get around a refusal.
- We do not use third-party access guides (for example AccessAble) as the reference, because they are
  not the venue's own words and their terms do not allow reuse.

## 5. What is published

Only counts, always with the number they are out of. For example: "Asked about step-free access,
the assistants gave a clear answer 31 of 72 times; 22 of those 31 matched the venue's own page."

- No percentages, no rankings, no league tables, no "best" or "worst".
- No comparison between assistants or between question types unless each side has at least 24 checked answers.
- "Page silent" answers are reported as a separate count, never as zero, right or wrong.
- No venue is named next to an AI error unless that venue has agreed in writing.
- We never publish what an AI said about a venue's access as information on our map or anywhere
  else. The map shows nothing from this test.
- The method, the questions and the marking rules are published in full, so anyone can repeat the test.

## 6. Right of reply for venues

Before anything is published:

- Each venue sees the questions, the answers about it and the marks, at least 10 working days ahead.
- The venue can correct its own page, tell us the page is out of date, or add a comment.
- If a venue says its page was wrong, the answer is marked against the corrected facts only with the
  venue's written confirmation, and we say so.
- A venue can ask not to be named. It is then never named.

## 7. Data protection

- No personal data is collected from the AI answers. Questions are about public venues.
- Checkers' names and payment details are held by the partner DDPO, not by us, unless a checker chooses
  otherwise. We hold only checker codes (C1, C2...).
- If an answer contains a person's name (for example a member of staff), we remove it before sharing the sheet.
- Answer sheets are kept for 24 months for checking, then deleted, unless the partner asks for longer.
- Contact with venues is with their public access email address only.

## 8. Costs and pay (to agree with the partner)

- Checker time: about 2 minutes an answer for two checkers; 1,080 answers (40 venues x 3 questions x
  3 assistants x 3 times) is about 72 hours of paid checking in total.
- Partner organisation time for design, review and publication: to be agreed.
- AI usage: small (an earlier estimate was about $43 for 1,080 answers; to be re-checked with current prices).

## 9. Stop rules

We stop, and publish nothing, if any of these happens:

- The partner DDPO asks us to stop.
- The two checkers agree with each other less than 8 times in 10 on a pilot of at least 24 answers:
  the marks are not reliable enough to publish.
- A venue shows that its page was wrong and a published count would mislead.
- Any part of the result could be read as an access guide or a ranking.
- An assistant's terms forbid publishing such counts (to be checked with a lawyer before publication).

## 10. What exists today (1 December 2026)

- A list of 12 questions (`questions.csv`), 12 venues with word-for-word quotes from their own pages
  (`venues.csv`), a blank checking sheet (`checking-sheet.csv`).
- A small internal pilot with one assistant, without web search (`pilot.md`). It is not our
  measurement and not for publication; it only tests the questions and the marking rules.
- Draft letters (not sent) and a list of London DDPOs to approach (`letter-draft-*.md`, `organisations.csv`).
- `sources-read.csv`: every venue page read, with date, size and SHA-256 (no copies of pages kept).
- `map-step-free-decision.md`: why the map shows no step-free mark at stations (no current open source).
