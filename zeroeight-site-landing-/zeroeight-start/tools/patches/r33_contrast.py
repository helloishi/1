# r33_contrast.py <projectDir>: contrast look from the references — milk and deep black sections, thin 1px lines instead
# of shadows and soft fills, signal orange #FF4D00 and muted peach as accents, dithered pixel chat bubbles.
# Fonts, texts and JS stay as they are; markup only gains decorative art (aria-hidden) and a big email link in the footers.
import sys, math, urllib.parse
d = sys.argv[1]

# ---------- pixel art: ordered (Bayer) dithering on a grid ----------
B4 = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]
def thr(x, y): return (B4[y % 4][x % 4] + .5) / 16

def rr(px, py, x0, y0, x1, y1, r):  # signed distance to a rounded rectangle, negative inside
    cx, cy, hx, hy = (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2 - r, (y1 - y0) / 2 - r
    qx, qy = abs(px - cx) - hx, abs(py - cy) - hy
    return math.hypot(max(qx, 0), max(qy, 0)) + min(max(qx, qy), 0) - r

def tri(px, py, a, b, c):
    s = lambda p, q, r: (p[0] - r[0]) * (q[1] - r[1]) - (q[0] - r[0]) * (p[1] - r[1])
    d1, d2, d3 = s((px, py), a, b), s((px, py), b, c), s((px, py), c, a)
    return not ((d1 < 0 or d2 < 0 or d3 < 0) and (d1 > 0 or d2 > 0 or d3 > 0))

def bubble(px, py, rect, tail, k):
    v = rr(px, py, *[t * k for t in rect], 8 * k)
    if tri(px, py, *[(a * k, b * k) for a, b in tail]): v = min(v, -1.2)
    return v

def bubbles(k=1.0):
    """Two chat bubbles: a dithered dark one behind (what AI says, blurry) and a solid orange one in front (you, sharp)."""
    W, H = round(46 * k), round(38 * k)
    back = ((1, 1, 31, 25), ((6, 23), (14, 23), (3, 33)))
    front = ((17, 12, 45, 32), ((35, 30), (42, 30), (45, 37)))
    cells = {}  # (colour, layer) -> [(x, y)]
    for y in range(H):
        for x in range(W):
            px, py, t = x + .5, y + .5, thr(x, y)
            df, db = bubble(px, py, *front, k), bubble(px, py, *back, k)
            if df < 0:
                dep = -df; den = .5 if dep < 1.2 else .8 if dep < 2.2 else .95; col = 'o'
            elif df < 1.1:
                continue  # a clean gap between the bubbles
            elif db < 0:
                den = min(.9, .18 + -db * .12 + .3 * max(0, 1 - df / (6 * k))); col = 'k'
            elif db < 3:
                den = .1 * (3 - db) / 3; col = 'k'  # a few stray dots around, like noise
            else:
                continue
            if den > t: cells.setdefault((col, min(3, int(t * 4))), []).append((x, y))
    dots = [(round(c * k), round(22 * k)) for c in (25, 31, 37)]  # "typing" dots in the orange bubble
    return W, H, cells, dots

def path(pts, s=.8): return ''.join(f'M{x} {y}h{s}v{s}h-{s}z' for x, y in pts)

def hero_svg():
    W, H, cells, dots = bubbles(1.0)
    g = ''.join(f'<path class="px__l px__l{l} px__{c}" d="{path(p)}"/>' for (c, l), p in sorted(cells.items()))
    g += ''.join(f'<rect class="px__dot px__d{i}" x="{x - 1}" y="{y - 1}" width="2" height="2"/>' for i, (x, y) in enumerate(dots))
    return (f'<svg class="px px--hero" viewBox="0 0 {W} {H}" aria-hidden="true" focusable="false" shape-rendering="crispEdges">{g}</svg>')

def footer_uri():  # small bubbles for the black footer: white instead of black
    W, H, cells, dots = bubbles(.62)
    fill = {'o': '#FF4D00', 'k': '#FFFFFF'}
    g = ''.join(f'<path fill="{fill[c]}" d="{path(p)}"/>' for (c, l), p in sorted(cells.items()))
    g += ''.join(f'<rect fill="#0E0E10" x="{x - 1}" y="{y - 1}" width="2" height="2"/>' for x, y in dots)
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" shape-rendering="crispEdges">{g}</svg>'
    return 'data:image/svg+xml,' + urllib.parse.quote(svg, safe=":/=' ,.-")

def strip_uri():  # a narrow orange dithered band for section heads, sparser at the bottom
    W, H, pts = 72, 12, []
    for y in range(H):
        for x in range(W):
            den = .55 + .4 * math.sin(x * .33) * math.sin(y * .55 + x * .12)
            if y > 7: den *= (H - y) / 5
            if den > thr(x, y): pts.append((x, y))
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" shape-rendering="crispEdges"><path fill="#FF4D00" d="{path(pts)}"/></svg>'
    return 'data:image/svg+xml,' + urllib.parse.quote(svg, safe=":/=' ,.-")

# ---------- markup ----------
def patch(path_, pairs):
    s = open(path_).read()
    for a, b in pairs:
        assert s.count(a) == 1, (path_, s.count(a), a[:90])
        s = s.replace(a, b)
    open(path_, 'w').write(s)

BIG = '<a class="footer__big" href="mailto:hello@zeroeight.app">hello@zeroeight.app</a>'
patch(f'{d}/index.html', [
    ('\n      </div>\n      <div class="hero__ask hero__ask--mob only-mob">',
     '\n        ' + hero_svg() + '\n      </div>\n      <div class="hero__ask hero__ask--mob only-mob">'),
    ('<footer class="footer">\n', '<footer class="footer">\n    ' + BIG + '\n'),
])
for f in ['surveys.html', 'staff-surveys.html', 'news.html']:
    patch(f'{d}/{f}', [('<footer class="footer notes__footer">\n', '<footer class="footer notes__footer">\n    ' + BIG + '\n')])

# ---------- CSS ----------
NIGHT_BAND = 'background: var(--night); box-shadow: 0 0 0 100vmax var(--night); clip-path: inset(0 -100vmax);'
PEACH_BAND = 'background: var(--peach); box-shadow: 0 0 0 100vmax var(--peach); clip-path: inset(0 -100vmax);'
CSS = """
/* r33: contrast look — milk and deep black sections, 1px lines instead of shadows and soft fills,
   signal orange and muted peach as accents, dithered pixel chat bubbles. Fonts, texts and logic unchanged. */
:root { --ink: #111112; --night: #0E0E10; --signal: #FF4D00; --peach: #EBC3A3; --rule: rgba(14, 14, 16, .14); --rule-inv: rgba(255, 255, 255, .18); }

/* lines: the header and the content get thin rules; cards lose shadows and soft fills, keep their corners */
.header { border-bottom: 1px solid var(--rule); }
.mini, .tbl, .chat, .ncard__link, .qcard, .svgain__in, .svflow, .db__tabs, .db__kpi, .db__card, .stf__card, .stf__rows li,
.svhome__stats li, .svhome__stats li:first-child, .svp__o, .svp__sw, .svlive, .svflow__dot, .plan, .ph, .ph__input, .svphone, .step.is-act, .step.is-vis, .morph__knob { box-shadow: none !important; }
.mini:not(.mini--dark), .tbl, .chat, .ncard__link, .qcard, .svgain__in, .svflow, .db__tabs, .db__kpi, .db__card, .stf__card, .stf__rows li,
.svhome__stats li, .plan:not(.plan--dark), .svp__o { border: 1px solid var(--rule); }
.qv__item, .card:not(.card--dark), .card05, .gain__item, .strip--free, .faq, .fpanel, .builder__view, .db__alert, .sol__more a, .chat__side { background: transparent !important; border: 1px solid var(--rule); }
.card--dark, .plan--dark, .talk, .promise--cta, .check, .sol__cta, .hero__panel { background: var(--night); }

/* orange: big numbers and the "Best place to start" badge */
.qv__n, .card__num { color: var(--signal); }
.plan--dark .plan__badge { background: var(--signal); color: var(--night); }

/* peach: highlighted blocks */
.svhome, .strip--setup, .pilot, .db { background: var(--peach) !important; }
.svhome__stats li { background: var(--white); }
#ai-demo { padding-block: clamp(48px, 6vw, 88px); %(PEACH)s }

/* black band 1 (short page): the "people ask → zeroeight → your business" scheme */
body:not([data-page]) .hub { position: relative; margin-top: 64px; padding: clamp(48px, 6vw, 80px) 0; %(NIGHT)s }
.hub__card { fill: transparent; stroke: var(--rule-inv); stroke-width: 1; }
.hub__card--you { fill: var(--peach); stroke: none; }
.hub__k { fill: rgba(255, 255, 255, .6); }
.hub__q { fill: var(--white); }
.hub__card--you + .hub__k { fill: rgba(14, 14, 16, .62); }
.hub__card--you + .hub__k + .hub__q, .hub__card--you + .hub__k + .hub__q + .hub__q { fill: var(--night); }
.hub__line { stroke: rgba(255, 255, 255, .32); }
.hub__core, .hub__mote { fill: var(--signal); }
.hub__core-t { fill: var(--night); }
.hub__cap { color: rgba(255, 255, 255, .78); }
.hub__cap b { color: var(--white); }

/* black band 2 (full page): How it works for you */
#steps { position: relative; padding-block: clamp(56px, 6vw, 96px); color: var(--white); %(NIGHT)s }
#steps .sec-head { border-bottom-color: var(--rule-inv); }
#steps .sec-sub { color: rgba(255, 255, 255, .72); }
#steps .btn--outline { background: rgba(255, 255, 255, .1); color: var(--white); }
#steps .btn--outline .ico { color: var(--white); }
#steps .an__line { border-top-color: rgba(255, 255, 255, .3); }
#steps .an__chip { background: var(--night); color: rgba(255, 255, 255, .8); border-color: var(--rule-inv); }
#steps .step { color: var(--white); }
#steps .step__base { border-color: var(--rule-inv); background: transparent; }
#steps .step__num { color: rgba(255, 255, 255, .2); }
#steps .step__when { background: rgba(255, 255, 255, .12); color: var(--white); }
#steps .step__roles { border-top-color: var(--rule-inv); }
#steps .step.is-act { color: var(--night); }
#steps .step.is-act .step__bg { background: var(--white); }
#steps .step.is-act .step__num { color: var(--signal); }
#steps .step.is-act .step__when { background: rgba(14, 14, 16, .08); color: var(--night); }
#steps .step.is-act .step__roles { border-top-color: var(--rule); }
#steps .step.is-act .step__prog { background: rgba(14, 14, 16, .1); }
#steps .step__prog > span { background: var(--signal); }
#steps .step-arrow > span { color: rgba(255, 255, 255, .4); }
#steps .step-arrow.is-on > span { color: var(--white); }
#steps .steps__foot { color: var(--white); }

/* black band 3 (every page): the footer with a big email */
.footer { position: relative; gap: 16px; margin-top: var(--sec); padding: clamp(48px, 6vw, 88px) 0 132px; border-top: 0; color: rgba(255, 255, 255, .62);
  background: var(--night); box-shadow: 0 0 0 100vmax var(--night); clip-path: inset(0 -100vmax -100vmax); }
.footer a, .footer .footer__nav a { color: var(--white); }
.footer__sep { color: rgba(255, 255, 255, .3); }
.footer__p { color: rgba(255, 255, 255, .62); }
.footer__big { display: block; margin-bottom: clamp(20px, 3vw, 40px); padding-bottom: clamp(24px, 3vw, 44px); border-bottom: 1px solid var(--rule-inv);
  font-size: clamp(30px, 10.2vw, 132px); line-height: 1; font-weight: 400; letter-spacing: -.045em; text-decoration: none; overflow-wrap: anywhere; color: var(--white); }
@media (hover: hover) { .footer__big:hover { color: var(--signal) !important; } }
.footer::after { content: ''; position: absolute; right: 0; bottom: 36px; width: 104px; height: 86px; background: url("%(FOOT)s") right bottom / contain no-repeat; pointer-events: none; }
@media (min-width: 1100px) { .footer { padding-bottom: 88px; } .footer::after { bottom: 40px; width: 140px; height: 116px; } }

/* pixel band next to section heads */
#in-short .sec-head, #prices .sec-head, #latest .sec-head { position: relative; }
#in-short .sec-head::after, #prices .sec-head::after, #latest .sec-head::after { content: ''; position: absolute; right: 0; bottom: 16px; width: 216px; height: 36px; background: url("%(STRIP)s") right bottom / contain no-repeat; pointer-events: none; }
@media (max-width: 759.98px) { #in-short .sec-head::after, #prices .sec-head::after, #latest .sec-head::after { width: 144px; height: 24px; } .footer::after { width: 78px; height: 64px; } }

/* hero: pixel chat bubbles under the form (wide screens), they gather from sparse dots into a sharp picture */
.hero__panel { overflow: visible; }
.px--hero { display: none; }
.px__k { fill: var(--night); }
.px__o { fill: var(--signal); }
.px__dot { fill: var(--paper); }
@media (min-width: 1100px) {
  .hero { position: relative; }
  .px--hero { display: block; position: absolute; top: calc(100%% + 48px); right: 8px; width: 276px; height: auto; }
}
@media (prefers-reduced-motion: no-preference) {
  .px--hero .px__l { animation: r33-in 260ms var(--ease) both; }
  .px--hero .px__l0 { animation-delay: .1s; } .px--hero .px__l1 { animation-delay: .4s; }
  .px--hero .px__l2 { animation-delay: .7s; } .px--hero .px__l3 { animation-delay: 1s; }
  .px--hero .px__dot { animation: r33-dot 1.5s 1.4s ease-in-out infinite both; }
  .px--hero .px__d1 { animation-delay: 1.6s; } .px--hero .px__d2 { animation-delay: 1.8s; }
}
@keyframes r33-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes r33-dot { 0%%, 55%%, 100%% { opacity: 1; } 25%% { opacity: 0; } }
""" % {'NIGHT': NIGHT_BAND, 'PEACH': PEACH_BAND, 'FOOT': footer_uri(), 'STRIP': strip_uri()}

c = open(f'{d}/css/style.css').read()
assert '/* r33:' not in c
open(f'{d}/css/style.css', 'w').write(c.rstrip('\n') + '\n' + CSS)
print('r33 ok', len(hero_svg()), 'B hero art,', len(footer_uri()), 'B footer art,', len(strip_uri()), 'B strip')
