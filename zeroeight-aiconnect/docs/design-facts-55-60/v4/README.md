# Facts check — design reference (v4)

Open `Fact Check v4.dc.html` in a browser (serve the folder, e.g. `npx serve .`, so the scripts load).

## What's on the canvas
- **2b** — desktop 1440: left menu, cards grouped by kind (AI says / Your website says / System question), right panel with progress, owner tick and Send.
- **2c** — phone 390: same cards, bottom bar with progress and Send; Send opens a sheet with the tick.
- **2d** — states: system question after "No", send failed (one card / whole send), after Send, empty, close with unsent answers, only skips, already sent by someone else, fact changed, website line, confirmed facts, phone sheet.

All markup is inline-styled; the logic (counts, labels, states) is the `class Component` at the bottom of the file.

## Rules baked into the mockup
- Vocabulary: answer, Right / Wrong, Skip, Change, fact. No "marks", "batch".
- Send counts Right + Wrong answers. A website "Wrong" with an empty field is not counted.
- "My fact has changed" waits for Send, shows "(was: …)", counts as a fact change, not as an answer.
- Only skips: "Close this check", no tick needed.
- One accent: dark Send. Red only for errors.

## Hidden until the backend is ready (181–200)
Check number and history, "Arrived", "1 AI answer is still coming", next check date, website page link, "already sent by someone else".

## Example data
London / The Ned. Fonts: Instrument Sans (UI), Source Serif 4 (AI quotes), both from Google Fonts.
