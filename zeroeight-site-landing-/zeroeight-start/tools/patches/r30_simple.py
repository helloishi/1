# r30_simple.py <projectDir>: a simpler hub (four calm cards, one dot per line, no tickers), plain caption;
# "New on the menu" lists only things that are really new; on the home page buttons are black/white again (grey-blue stays on the survey pages)
import sys, os, re, json
d = sys.argv[1]
q = os.path.expanduser('~/dev/zeroeight-qa')

def rep(s, a, b, f=''):
    c = s.count(a)
    assert c == 1, (f, c, a[:90])
    return s.replace(a, b)

# ---------- 1. hub: between the first version (four pills) and the busy one (tickers, chips) ----------
def card(x, y, w, h, k, lines, ksize, you=False, dy=(36, 70, 0)):
    k_y, l1, step = dy
    out = [f'<rect class="hub__card{" hub__card--you" if you else ""}" x="{x}" y="{y}" width="{w}" height="{h}" rx="20"/>',
           f'<text class="hub__k" x="{x + ksize}" y="{y + k_y}">{k}</text>']
    for i, t in enumerate(lines):
        out.append(f'<text class="hub__q" x="{x + ksize}" y="{y + l1 + i * step}">{t}</text>')
    return ''.join(out)

def motes(prefix, n, dur):
    return ''.join(f'<circle class="hub__mote" r="4.5"><animateMotion dur="{dur}s" begin="-{i * dur / n:.2f}s" repeatCount="indefinite">'
                   f'<mpath href="#{prefix}{i}" xlink:href="#{prefix}{i}"/></animateMotion></circle>' for i in range(n))

def core(cx, cy, r):
    return (f'<circle class="hub__core" cx="{cx}" cy="{cy}" r="{r}"/>'
            f'<text class="hub__core-t" x="{cx}" y="{cy}" text-anchor="middle" dominant-baseline="central">zeroeight</text>')

SVG = '<svg class="hub__svg hub__svg--{v}" viewBox="{vb}" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" aria-hidden="true" focusable="false">'

# desktop: what people ask and what AI answers on the left, what AI reads below right; everything runs into 08, and out to your business
D_PATHS = ['M280 70C380 70 380 150 438 150', 'M280 230C380 230 380 150 438 150', 'M720 230C620 230 620 150 562 150', 'M562 150C620 150 620 70 720 70']
desk = (SVG.format(v='d', vb='0 0 1000 300')
        + ''.join(f'<path id="hubd{i}" class="hub__line" d="{p}"/>' for i, p in enumerate(D_PATHS)) + motes('hubd', 4, 3.2)
        + card(0, 20, 280, 100, 'People ask', ['Brunch in Soho?'], 24)
        + card(0, 180, 280, 100, 'AI answers', ['Names 3 places'], 24)
        + card(720, 20, 280, 100, 'Your business', ['More guests find you'], 24, you=True)
        + card(720, 180, 280, 100, 'What AI reads', ['Reviews, maps, sites'], 24)
        + core(500, 150, 62) + '</svg>')

# phone: the same four cards, two above 08 and two below
M_PATHS = ['M82 96C82 150 170 140 170 160', 'M258 96C258 150 170 140 170 160', 'M82 324C82 270 170 280 170 260', 'M170 260C170 280 258 270 258 324']
mob = (SVG.format(v='m', vb='0 0 340 420')
       + ''.join(f'<path id="hubm{i}" class="hub__line" d="{p}"/>' for i, p in enumerate(M_PATHS)) + motes('hubm', 4, 3.2)
       + card(0, 0, 164, 96, 'People ask', ['Brunch in Soho?'], 16, dy=(30, 60, 20))
       + card(176, 0, 164, 96, 'AI answers', ['Names 3 places'], 16, dy=(30, 60, 20))
       + card(0, 324, 164, 96, 'What AI reads', ['Reviews, maps', 'and sites'], 16, dy=(30, 58, 20))
       + card(176, 324, 164, 96, 'Your business', ['More guests', 'find you'], 16, you=True, dy=(30, 58, 20))
       + core(170, 210, 50) + '</svg>')

CAP = '<p class="hub__cap"><b>We bring guests to you.</b> We see what people ask AI and what it answers – then fix what stops AI naming you.</p>'

p = f'{d}/index.html'
s = open(p).read()
s, n1 = re.subn(r'<svg class="hub__svg hub__svg--d".*?</svg>', lambda m: desk, s, flags=re.S)
s, n2 = re.subn(r'<svg class="hub__svg hub__svg--m".*?</svg>', lambda m: mob, s, flags=re.S)
s, n3 = re.subn(r'<p class="hub__cap">.*?</p>', lambda m: CAP, s, flags=re.S)
assert (n1, n2, n3) == (1, 1, 1), (n1, n2, n3)
open(p, 'w').write(s)

# ---------- 2. "New on the menu": only things that are really new (no flat white, no breakfast) ----------
NEW = {
 'cafe':       [['Cardamom knot', '£3.20', 'New'], ['Miso caramel cookie', '£2.90', 'New']],
 'restaurant': [['Charred hispi cabbage', '£9', 'New'], ['Wild mushroom risotto', '£17', 'New']],
 'hotel':      [['Pillow menu', 'Free', 'New'], ['Afternoon tea in the garden', '£32', 'New']],
 'salon':      [['Silk press', 'from £85', 'New'], ['Scalp treatment', '£35', 'New']],
}
cases = json.load(open(f'{q}/cases.json'))
for c in cases:
    c['start']['items'] = NEW[c['key']]
json.dump(cases, open(f'{q}/cases.json', 'w'), ensure_ascii=False, indent=1)
for f in [f'{d}/js/main.js', f'{q}/patches/r21_survey.js']:
    s = open(f).read()
    for k, items in (NEW.items() if f.endswith('main.js') else []):  # the mirror gets the cases at build time
        m = re.search(r'"key":"' + k + r'".*?"start":\{.*?"items":(\[\[.*?\]\]),', s, flags=re.S)
        assert m, (f, k)
        s = s[:m.start(1)] + json.dumps(items, ensure_ascii=False, separators=(',', ':')) + s[m.end(1):]
    s = rep(s, "...c.start.items.slice(0, 3).map(([n, p]) =>", "...c.start.items.filter(i => i[2] === 'New').slice(0, 3).map(([n, p]) =>", f)
    open(f, 'w').write(s)

# ---------- 3. CSS ----------
CSS = """
/* r30: a simpler hub — four plain cards, one dot per line; the home page keeps black and white buttons (grey-blue stays on the survey pages) */
.hub__svg { max-width: 880px; }
.hub__svg--m { max-width: 400px; }
.hub__card { fill: var(--white); stroke: none; }
.hub__card--you { fill: var(--sand); }
.hub__k { fill: rgba(13, 13, 13, .55); font: 500 14px var(--font); letter-spacing: 0; }
.hub__q { fill: var(--ink); font: 500 21px var(--font); letter-spacing: -.01em; }
.hub__core-t { font-weight: 500; }
@media (max-width: 759.98px) { .hub__svg--m .hub__k { font-size: 13px; } .hub__svg--m .hub__q { font-size: 16px; } }

body:not([data-page]) .btn--filled, body:not([data-page]) .header .btn--outline, body:not([data-page]) .header__mob .btn--outline { background: var(--ink); color: var(--white); }
body:not([data-page]) .btn--filled .ico, body:not([data-page]) .header .btn--outline .ico, body:not([data-page]) .header__mob .btn--outline .ico { background: var(--white); color: var(--ink); }
body:not([data-page]) .btn--filled.btn--inv { background: var(--white); color: var(--ink); }
body:not([data-page]) .btn--filled.btn--inv .ico { background: var(--ink); color: var(--white); }
@media (hover: hover) {
  body:not([data-page]) .btn--filled:hover, body:not([data-page]) .header .btn--outline:hover, body:not([data-page]) .header__mob .btn--outline:hover { background: #333; color: var(--white); }
  body:not([data-page]) .btn--filled.btn--inv:hover { background: rgba(255, 255, 255, .86); color: var(--ink); }
}
body:not([data-page]) .input--dark:focus { box-shadow: inset 0 0 0 2px var(--white); }
.svhome__stats li:first-child { background: var(--white); box-shadow: var(--r22-card); }
.svhome__stats li:first-child span { color: rgba(13, 13, 13, .62); }
"""
c = open(f'{d}/css/style.css').read()
assert '/* r30:' not in c
open(f'{d}/css/style.css', 'w').write(c.rstrip('\n') + '\n' + CSS)
print('r30 ok')
