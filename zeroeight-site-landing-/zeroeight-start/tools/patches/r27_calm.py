# r27_calm.py <projectDir>: one main colour (grey-blue) everywhere, the back button never clipped, bigger dashboard numbers,
# "← Home" on the inner pages, several home cities per language, pastel looks on the home survey slide, ChatGPT ads line
import sys, os
d = sys.argv[1]
q = os.path.expanduser('~/dev/zeroeight-qa')

def rep(s, a, b, f=''):
    c = s.count(a)
    assert c == 1, (f, c, a[:90])
    return s.replace(a, b)

def patch(path, pairs):
    s = open(path).read()
    for a, b in pairs:
        s = rep(s, a, b, path)
    open(path, 'w').write(s)

# ---- survey engine: main.js and its mirror
ENGINE = [
 ("const SV_COLOURS = ['#E6D3A3', '#E8C4B8', '#D9A9B6', '#C9B8D9', '#AFC4D6', '#A9CFCB', '#B9C7B4', '#2B2B2B'];",
  "const SV_COLOURS = ['#AFC4D6', '#E6D3A3', '#E8C4B8', '#D9A9B6', '#C9B8D9', '#A9CFCB', '#B9C7B4', '#2B2B2B'];"),
 ("const SV_DEFAULT_COLOUR = { cafe: '#E6D3A3', restaurant: '#E8C4B8', hotel: '#AFC4D6', salon: '#C9B8D9' };",
  "// one main colour for every business (soft grey-blue); the panel still offers the others\nconst SV_DEFAULT_COLOUR = { cafe: '#AFC4D6', restaurant: '#AFC4D6', hotel: '#AFC4D6', salon: '#AFC4D6' };"),
 ("const SV_LOOKS = { minimal: { color: '#2B2B2B', shape: 'round', bg: 'light' }, cafe: { color: '#E6D3A3', shape: 'pill', bg: 'light' }, bold: { color: '#C9B8D9', shape: 'square', bg: 'dark' } };",
  "const SV_LOOKS = { light: { color: '#AFC4D6', shape: 'pill', bg: 'light' }, warm: { color: '#E6D3A3', shape: 'round', bg: 'light' }, dark: { color: '#AFC4D6', shape: 'square', bg: 'dark' } };"),
 ("// the specialist's counts were sized for a busier week: scale them to the example's answers\nconst SV_SCALE = SV_DD.week.answers / 128;",
  "// the specialist's counts were sized for 128 answers a week: scale them to the example's answers;\n// guests pick more than one thing they liked, so mentions outnumber answers (x2.5)\nconst SV_SCALE = SV_DD.week.answers / 128 * 2.5;"),
 ("'▲ 6 vs last week'", "'▲ 12 vs last week'"),
 ("'▲ 18 vs last month'", "'▲ 41 vs last month'"),
]
patch(f'{d}/js/main.js', ENGINE)
patch(f'{q}/patches/r21_survey.js', ENGINE)

# ---- home page chat demo and inner pages (main.js only)
patch(f'{d}/js/main.js', [
 ("const C_CITY = ['London', 'Paris', 'Berlin', 'Madrid', 'Milan', 'São Paulo', 'Amsterdam', 'Shanghai', 'Tokyo', 'Seoul', 'Riyadh', 'Mumbai'];",
  "// one language is spoken in many countries, and where people ask from changes the answer: each language has a few home cities\n"
  "const C_CITY = [['London', 'New York', 'Sydney', 'Dublin'], ['Paris', 'Montréal', 'Brussels', 'Geneva'], ['Berlin', 'Vienna', 'Zurich'],\n"
  "  ['Madrid', 'Mexico City', 'Buenos Aires'], ['Milan', 'Rome', 'Lugano'], ['São Paulo', 'Lisbon', 'Rio de Janeiro'], ['Amsterdam', 'Antwerp', 'Rotterdam'],\n"
  "  ['Shanghai', 'Beijing', 'Singapore'], ['Tokyo', 'Osaka'], ['Seoul', 'Busan'], ['Dubai', 'Riyadh', 'Kuwait City', 'Doha'], ['Mumbai', 'Delhi']];"),
 ("el('span.model__from', i ? 'tourist from ' + C_CITY[i] : 'local, London')",
  "el('span.model__from', (i ? 'from ' : 'locals and visitors: ') + C_CITY[i].join(', '))"),
 ("    $('[data-chat=\"region\"]').textContent = this.lang ? 'From ' + C_CITY[this.lang] : 'In London';",
  "    const cities = C_CITY[this.lang], city = cities[this.si % cities.length]; // a different home city each round\n"
  "    $('[data-chat=\"region\"]').textContent = city === 'London' ? 'In London' : 'From ' + city;"),
 ("// Solution pages (surveys, staff surveys): page views and clicks; the rest is plain links\nfunction initSolution() {\n  initTracking(document.body.dataset.solution);\n",
  "// \"← Home\" on the inner pages: a visitor who came from the home page goes back to the same spot on it; anyone else opens it\n"
  "function initHomeBack() {\n"
  "  const norm = p => p.replace(/index\\.html$/, '').replace(/\\/+$/, '');\n"
  "  document.addEventListener('click', e => {\n"
  "    const a = e.target.closest('[data-home]');\n"
  "    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;\n"
  "    let ref; try { ref = new URL(document.referrer); } catch (err) { return; }\n"
  "    if (ref.origin === location.origin && norm(ref.pathname) === norm(new URL(a.href).pathname) && history.length > 1) { e.preventDefault(); history.back(); }\n"
  "  });\n"
  "}\n\n"
  "// Solution pages (surveys, staff surveys): page views and clicks; the rest is plain links\nfunction initSolution() {\n  initTracking(document.body.dataset.solution);\n  initHomeBack();\n"),
 ("function initNotes() {\n  initTracking('notes');\n", "function initNotes() {\n  initTracking('notes');\n  initHomeBack();\n"),
])

# ---- inner pages: a clear way back to the home page in the header
WA = '<a class="t-label" href="https://wa.me/447586533390" target="_blank" rel="noopener">WhatsApp us ↗</a>\n  </header>'
HOME = '<a class="notes__home" href="./" data-home><span aria-hidden="true">←</span> Home</a>'
for f in ['surveys.html', 'staff-surveys.html']:
    patch(f'{d}/{f}', [(WA, f'<nav class="notes__nav" aria-label="Page">{HOME}{WA[:-len(chr(10) + "  </header>")]}</nav>\n  </header>')])
patch(f'{d}/news.html', [('<a class="t-label" href="./#check">Free AI check ↗</a>\n  </header>',
                          f'<nav class="notes__nav" aria-label="Page">{HOME}<a class="t-label" href="./#check">Free AI check ↗</a></nav>\n  </header>')])

# ---- surveys hero: no price in the header, just which plan it's part of
patch(f'{d}/surveys.html', [('<p class="svhero__price">Included in Check + Guests – £139 + VAT a month. We set it up with you.</p>',
                             '<p class="svhero__price">Part of our Check + Guests plan. We set it up with you. <a href="./#prices">See prices</a></p>')])

# ---- home page: pastel looks on the survey slide; the £200 is for ads in ChatGPT
patch(f'{d}/index.html', [
 ('<button class="sv-theme" type="button" data-sv-theme="minimal" aria-pressed="true"><i style="--c:#2B2B2B"></i>Minimal</button><button class="sv-theme" type="button" data-sv-theme="cafe" aria-pressed="false"><i style="--c:#7A4A2A"></i>Café</button><button class="sv-theme" type="button" data-sv-theme="bold" aria-pressed="false"><i style="--c:#12392C"></i>Bold</button>',
  '<button class="sv-theme" type="button" data-sv-theme="light" aria-pressed="true"><i style="--c:#AFC4D6"></i>Light</button><button class="sv-theme" type="button" data-sv-theme="warm" aria-pressed="false"><i style="--c:#E6D3A3"></i>Warm</button><button class="sv-theme" type="button" data-sv-theme="dark" aria-pressed="false"><i style="--c:#1F1F1F"></i>Dark</button>'),
 ('<span class="plan__flag">Includes £200 a month for Google and Instagram ads</span>', '<span class="plan__flag">Includes £200 a month for ads in ChatGPT</span>'),
])

CSS = """
/* r27: the phone's bottom buttons stay on screen and clear of the rounded corner; one main colour; "← Home" on inner pages */
.sv .sv__nav .sv__back { margin: 0; }
.sv--phone .sv__nav { position: sticky; bottom: 0; z-index: 2; margin: auto -18px -18px; padding: 18px 18px 22px; background: linear-gradient(to bottom, rgba(255, 255, 255, 0), var(--sv-bg) 18px); }
.sv[data-bg="dark"].sv--phone .sv__nav { background: linear-gradient(to bottom, rgba(31, 31, 31, 0), var(--sv-bg) 18px); }
.qcard__opt.is-on, .qcard__chips .is-on, .qcard__nums .is-on { background: #AFC4D6; }
.notes__nav { display: flex; align-items: center; gap: 20px; }
.notes__home { display: inline-flex; align-items: center; gap: 6px; min-height: 36px; padding: 0 14px; border: 1px solid rgba(13, 13, 13, .22); border-radius: 999px; color: var(--ink); font-size: 14px; font-weight: 600; text-decoration: none; transition: border-color 160ms, background-color 160ms; }
.notes__home:hover { border-color: var(--ink); }
.notes__home:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }
.svhero__price a { color: inherit; font-weight: 600; text-underline-offset: 3px; }
@media (max-width: 480px) { .notes__name { display: none; } .notes__nav { gap: 14px; } }
"""
c = open(f'{d}/css/style.css').read()
assert '/* r27:' not in c
open(f'{d}/css/style.css', 'w').write(c.rstrip('\n') + '\n' + CSS)
print('r27 ok')
