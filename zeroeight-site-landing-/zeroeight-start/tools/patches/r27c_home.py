# r27c_home.py <projectDir>: home page — "What we see" made compact (one line per question, small chips, sources as one line),
# the survey block shows three example numbers instead of tick bullets, and the home surveys start with Instagram and hours only (no menu)
import sys, os, json
d = sys.argv[1]
q = os.path.expanduser('~/dev/zeroeight-qa')
def patch(path, pairs):
    s = open(path).read()
    for a, b in pairs:
        assert s.count(a) == 1, (path, s.count(a), a[:80]); s = s.replace(a, b)
    open(path, 'w').write(s)

SRC_OLD = '<div class="qs__src"><span class="qs__k">Where AI looks</span><span class="qs__chip">Google Maps</span><span class="qs__chip">Tripadvisor</span><span class="qs__chip">Booking.com</span><span class="qs__chip">Instagram</span><span class="qs__chip">TikTok</span><span class="qs__chip">Time Out</span><span class="qs__chip">Reddit</span><span class="qs__chip">OpenTable</span><span class="qs__chip">Your website</span><span class="qs__chip qs__chip--more">+20 more</span></div>'
SRC_NEW = '<p class="qs__src"><span class="qs__k">Where AI looks</span>Google Maps, Tripadvisor, Booking.com, Instagram, TikTok, Time Out, Reddit, OpenTable, your website <b>+20 more</b></p>'
VAL_OLD = '<p class="qs__value"><b>What this means:</b> AI names you in some answers, but not in others. Sometimes it gets facts wrong. We show you where – and what to fix.</p>'
VAL_NEW = '<p class="qs__value"><b>What this means:</b> AI names you in some answers, not in others – and sometimes gets facts wrong. We show you where, and what to fix.</p>'
C = json.load(open(f'{q}/copy/active.json'))
LIST_OLD = '<ul class="svhome__list">' + ''.join(f'<li>{t}</li>' for t in C['home.bullets']) + '</ul>'
STATS = [['4.5', 'Average rating'], ['60%', 'Would recommend you'], ['7%', 'Found you through AI']]
LIST_NEW = '<ul class="svhome__stats" aria-label="What you see – example numbers">' + ''.join(f'<li><b>{v}</b><span>{k}</span></li>' for v, k in STATS) + '</ul>'
patch(f'{d}/index.html', [
 (SRC_OLD, SRC_NEW), (VAL_OLD, VAL_NEW), (LIST_OLD, LIST_NEW),
 ('<div data-svdemo data-sv-case="cafe"><div class="svphone">', '<div data-svdemo data-sv-case="cafe" data-sv-start="instagram hours"><div class="svphone">'),
 ('<div class="gal gal--survey" data-svdemo data-sv-case="cafe">', '<div class="gal gal--survey" data-svdemo data-sv-case="cafe" data-sv-start="instagram hours">'),
])
# the engine: a page can choose the start-screen buttons (data-sv-start); the surveys page keeps the default with "New on the menu"
E = [("startBtns: new Set(['menu', 'instagram', 'hours'])", "startBtns: new Set((box.dataset.svStart || 'menu instagram hours').split(' '))")]
patch(f'{d}/js/main.js', E); patch(f'{q}/patches/r21_survey.js', E)
# the copy file keeps the three example numbers, so apply_copy.py can find them later
C['home.bullets'] = STATS
json.dump(C, open(f'{q}/copy/active.json', 'w'), ensure_ascii=False, indent=1)
for f in [f'{d}/js/main.js', f'{q}/patches/r21_survey.js']:
    s = open(f).read(); i = s.index('/*@COPY*/') + 9; k = s.index('/*@ENDCOPY*/', i)
    open(f, 'w').write(s[:i] + json.dumps(C, ensure_ascii=False, separators=(',', ':')) + s[k:])

CSS = """
/* r27c: "What we see" compact — one line per question, smaller chips and badges, sources as one line of text */
.qs__side { gap: 14px; }
.qs__hint { margin-top: -6px; font-size: 14px; }
.qs__langs { gap: 6px; margin-top: -2px; }
.qs__lang { min-height: 30px; padding: 3px 12px; font-size: 13px; }
.qs__row { grid-template-columns: minmax(0, 1fr) auto auto; grid-template-areas: "q meta res"; gap: 0 14px; padding: 9px 10px; }
.qs__q { overflow: hidden; font-size: 15px; text-overflow: ellipsis; white-space: nowrap; }
.qs__meta { font-size: 12px; white-space: nowrap; }
.qs__res { padding: 3px 8px; font-size: 10.5px; }
.qs__src { display: block; font-size: 13px; line-height: 1.55; color: rgba(13, 13, 13, .7); }
.qs__src .qs__k { margin-right: 8px; font-size: 11px; }
.qs__src b { color: var(--ink); font-weight: 600; white-space: nowrap; }
.qs__value { font-size: 15px; }
@media (max-width: 759.98px) {
  .qs__row { grid-template-columns: minmax(0, 1fr) auto; grid-template-areas: "q res" "meta res"; gap: 2px 12px; padding: 9px 6px; }
  .qs__q { white-space: normal; }
}
/* the home survey block: three example numbers instead of tick bullets */
.svhome__stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; width: 100%; margin: 6px 0 10px; padding: 0; list-style: none; }
.svhome__stats li { display: flex; flex-direction: column; gap: 4px; padding: 14px 16px; border-radius: 18px; background: var(--white); box-shadow: var(--r22-card); }
.svhome__stats b { font-size: 30px; font-weight: 600; line-height: 1; letter-spacing: -.02em; }
.svhome__stats span { font-size: 13px; line-height: 1.3; color: rgba(13, 13, 13, .62); }
.svhome__stats li:first-child { background: #AFC4D6; box-shadow: none; }
.svhome__stats li:first-child span { color: rgba(13, 13, 13, .72); }
"""
c = open(f'{d}/css/style.css').read()
assert '/* r27c:' not in c
open(f'{d}/css/style.css', 'w').write(c.rstrip('\n') + '\n' + CSS)
print('r27c ok')
