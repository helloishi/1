# r22 design pass – notes

`r22_design.css` is CSS only: it goes at the end of `css/style.css` and doesn't change any class names. These small markup and engine changes would let some workarounds go:

1. **Progress bar that really slides.** `draw()` rebuilds `.sv__bar` on every screen, so its `width` transition never runs. The CSS fakes it: the fill grows from 80% of its width (or shrinks from 120% going back). Better: keep the bar element and only update `span.style.width`. The existing `transition: width 400ms` then works, and the `r22-grow` / `r22-shrink` keyframes can go.
2. **Ink colour on the dark background.** With colour `#2B2B2B` and Dark, the buttons, picks and logo all disappeared. The CSS swaps in white with `.sv[data-bg="dark"][style*="--sv-acc: #2B2B2B"]` (an inline-style match plus `!important`). Cleaner: in `look()`, `if (set.bg === 'dark' && c === '#2B2B2B') { c = '#FFFFFF'; }` before setting `--sv-acc` / `--sv-acc-ink`.
3. **"Survey steps" label.** Drawn by `.svflow::before { content: 'Survey steps' }`. Move it into the markup (e.g. `el('span.svflow__k', 'Survey steps')` in `drawSide()`) so it can be translated, then drop the `::before`.
4. **Start and end screens.** The start screen's bigger heading uses `.sv__view:has(> .sv__go)`. A modifier is plainer: `.sv__view--start` / `.sv__view--end` on the view `div` in `draw()`.
5. **"Skip" vs "Next".** The same button shows "Skip" (nothing picked) and "Next". A quieter look for Skip would help, e.g. toggle `.sv__cta--skip` in the click and input handlers, styled with `background: var(--sv-soft); color: var(--sv-ink)`.
6. **Opening hours is not a link.** The start screen renders it as `<a href="#" data-act="link">`. As information it would read better as a `div.sv__pill.sv__pill--info` (same look, not focusable, no hover lift).
7. **End-link arrow.** `↗` is a text glyph. `svIcon('go')` rotated −45° would match the line icons.
8. **`.sv button { font: inherit }` (0,1,1)** outranks single-class rules, which is why the old CSS needed `!important` on font sizes. r22 sets button type with `.sv .sv__x`. A later cleanup could lower that base rule to `:where(.sv) button` and drop the `!important`s.
9. **Dashboard.** The card titles are `h4`s with the browser's default margin (r22 resets it on `.db__h`). The KPI label shows above the number via CSS `order: -1`. If you prefer, put `.db__k` before `.db__v` in `makeDashboard()` and drop the `order`.
10. **Hero cards.** The pastel picks (sand, blue, peach) are fixed in CSS. If the hero should follow the builder's colour, give `.svhero__art` a `--sv-acc` and use it in `.qcard .is-on`.

## What was checked

- Every phone screen at 390 (280px phone) and 1440 (300px phone): start, found, asked, rate, liked, more, staff, NPS, end. Also dark, square shape, ink colour.
- No sideways page scroll at 320 and 390 on `/start/surveys` and `/start/`. No horizontal overflow inside the phone.
- `prefers-reduced-motion: reduce`: 0 running animations in the survey, and items show at once.
- Focus rings show inside the phone on light (ink) and dark (white) backgrounds. The pilot slide 3 survey on the home page (not inside a phone) still renders fine.
- Scripts: `designer/r22d.mjs <tag>` (all screens), `designer/r22e.mjs <tag>` (pilot, reduced motion, focus, overflow), `designer/r22m.mjs` (hero card boxes). Shots are in `designer/shots/`. The clean stylesheet is `designer/style.clean.css`: `cat designer/style.clean.css patches/r22_design.css > designer/src/css/style.css`.
