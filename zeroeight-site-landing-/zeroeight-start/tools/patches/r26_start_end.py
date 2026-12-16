# r26_start_end.py <projectDir>: the start screen always shows (with "New on the menu"), one big full-width button at the bottom,
# review links (Google, Tripadvisor) and Facebook as opt-in buttons, calm transitions (no sliding sideways)
import sys, os
d = sys.argv[1]
q = os.path.expanduser('~/dev/zeroeight-qa')

def rep(s, a, b, f=''):
    c = s.count(a)
    assert c == 1, (f, c, a[:90])
    return s.replace(a, b)

E = [
 ("const SV_LINK_NAMES = { instagram: 'Instagram', x: 'X (Twitter)', menu: 'Menu', maps: 'Google Maps', book: 'Booking', whatsapp: 'WhatsApp' };",
  "const SV_LINK_NAMES = { review: 'Google review', tripadvisor: 'Tripadvisor review', instagram: 'Instagram', facebook: 'Facebook', x: 'X (Twitter)', menu: 'Menu', maps: 'Google Maps', book: 'Booking', whatsapp: 'WhatsApp' };\n// the button text a guest sees for links the specialist's cases don't name\nconst SV_LINK_LABELS = { review: 'Leave a Google review', tripadvisor: 'Review us on Tripadvisor', facebook: 'Like us on Facebook', x: 'Follow us on X', whatsapp: 'Message us on WhatsApp' };"),
 ("  whatsapp: '<svg viewBox=\"0 0 24 24\"><path d=\"M4 20l1.5-4A8 8 0 1 1 9 19.5z\"/></svg>',",
  "  whatsapp: '<svg viewBox=\"0 0 24 24\"><path d=\"M4 20l1.5-4A8 8 0 1 1 9 19.5z\"/></svg>',\n  facebook: '<svg viewBox=\"0 0 24 24\"><path d=\"M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8z\"/></svg>',\n  tripadvisor: '<svg viewBox=\"0 0 24 24\"><circle cx=\"7.5\" cy=\"13\" r=\"3.5\"/><circle cx=\"16.5\" cy=\"13\" r=\"3.5\"/><path d=\"M4 9.5c4.5-3 11.5-3 16 0\"/><circle cx=\"7.5\" cy=\"13\" r=\"1\" class=\"f\"/><circle cx=\"16.5\" cy=\"13\" r=\"1\" class=\"f\"/></svg>',"),
 # defaults: reviews are off until the owner adds them
 ("  const set = { key: box.dataset.svCase || 'cafe', start: 'on', startBtns: new Set(['menu', 'instagram', 'hours']), staff: true, nps: true, color: null, shape: 'pill', bg: 'light',\n    links: new Set(['instagram', 'menu', 'maps']), ends: new Set(['review', 'discount', 'dyk']) };",
  "  const set = { key: box.dataset.svCase || 'cafe', startBtns: new Set(['menu', 'instagram', 'hours']), staff: true, nps: true, color: null, shape: 'pill', bg: 'light',\n    links: new Set(['instagram', 'menu', 'maps']), ends: new Set(['discount', 'dyk']) };"),
 ("  const first = () => set.start === 'off' ? 'found' : 'start';", "  const first = () => 'start'; // a guest taps a button to begin anyway, so the start screen always shows"),
 # start screen: greeting, what's new on the menu, link pills, then one big button at the bottom
 ("""    return [
      el('h4.sv__q', { text: c.start.hi, attrs: { tabindex: '-1' } }),
      el('p.sv__hi', T('survey.start.sub')),
      el('button.sv__go', { attrs: { type: 'button', 'data-act': 'next' } }, [el('span', T('survey.start.go')), svIcon('go')]),
      extra.length ? el('div.sv__pills', null, extra) : null
    ];""",
  """    const news = set.startBtns.has('menu') ? el('div.sv__new-menu', null, [el('span.sv__k', SV_NEW_TITLE[set.key]), ...c.start.items.slice(0, 3).map(([n, p]) =>
      el('div.sv__mi', null, [el('span', null, [n, el('b.sv__new', 'New')]), el('span', String(p).split(' · ')[0])]))]) : null;
    return [
      el('h4.sv__q', { text: c.start.hi, attrs: { tabindex: '-1' } }),
      el('p.sv__hi', T('survey.start.sub')),
      news,
      extra.length ? el('div.sv__pills', null, extra) : null,
      el('div.sv__nav', null, [el('button.sv__go', { attrs: { type: 'button', 'data-act': 'next' } }, [el('span', T('survey.start.go')), svIcon('go')])])
    ];"""),
 ("    const extra = Object.keys(SV_START_BTNS).filter(k => set.startBtns.has(k)).map(k => {",
  "    const extra = Object.keys(SV_START_BTNS).filter(k => k !== 'menu' && set.startBtns.has(k)).map(k => {"),
 ("const SV_HOURS = {", "const SV_NEW_TITLE = { cafe: 'New on the menu', restaurant: 'New on the menu', hotel: 'New this season', salon: 'New this month' };\nconst SV_HOURS = {"),
 # back is a round arrow beside the big button
 ("    out.push(el('div.sv__nav', null, [S.path.length > 1 ? btn('sv__back', '← ' + NAV.back, { 'data-act': 'back' }) : null,",
  "    out.push(el('div.sv__nav', null, [S.path.length > 1 ? btn('sv__back', '←', { 'data-act': 'back', 'aria-label': NAV.back }) : null,"),
 ("      el('div.sv__nav', null, [btn('sv__back', '← ' + NAV.back, { 'data-act': 'back' }), btn('sv__again', NAV.again, { 'data-act': 'again' })])",
  "      el('div.sv__nav', null, [btn('sv__back', '←', { 'data-act': 'back', 'aria-label': NAV.back }), btn('sv__again', NAV.again, { 'data-act': 'again' })])"),
 # end screen: every link is opt-in, reviews included; the fair-use line shows when a review link is on
 ("    const c = CASE(), e = c.end[branch()], links = c.links.filter(([k]) => set.links.has(k));",
  "    const c = CASE(), e = c.end[branch()], named = Object.fromEntries(c.links);\n    const links = Object.keys(SV_LINK_NAMES).filter(k => set.links.has(k)).map(k => [k, named[k] || SV_LINK_LABELS[k] || SV_LINK_NAMES[k]]);\n    const reviews = set.links.has('review') || set.links.has('tripadvisor');"),
 ("      el('div.sv__links', null, [...(set.ends.has('review') ? [['review', T('survey.review')]] : []), ...links].map(([k, t]) =>",
  "      el('div.sv__links', null, links.map(([k, t]) =>"),
 ("      set.ends.has('review') ? el('p.sv__small.sv__fair', 'Shown to every guest, whatever they answered.') : null,",
  "      reviews ? el('p.sv__small.sv__fair', 'Review links show for every guest, whatever they answered.') : null,"),
 # flow map and progress: the start step is always on
 ("      const off = { start: set.start === 'off', staff: !set.staff, nps: !set.nps };", "      const off = { staff: !set.staff, nps: !set.nps };"),
 ("    const order = SV_NODES.map(n => n[0]).filter(k => !(k === 'start' && set.start === 'off') && !(k === 'staff' && !set.staff) && !(k === 'nps' && !set.nps));",
  "    const order = SV_NODES.map(n => n[0]).filter(k => !(k === 'staff' && !set.staff) && !(k === 'nps' && !set.nps));"),
 # panel: start-screen extras only; the thank-you screen lists every link (reviews first)
 ("      group(bizEl ? '1' : '2', G[1], [opt(P.startScreen, set.start === 'on', { 'data-set': 'start', 'data-v': set.start === 'on' ? 'off' : 'on' }),\n        ...[['menu', P.menuLink, 'menu'],",
  "      group(bizEl ? '1' : '2', G[1], [\n        ...[['menu', 'New on the menu', 'menu'],"),
 ("].map(([v, l, ic]) => opt(l, set.start === 'on' && set.startBtns.has(v), { 'data-set': 'startBtns', 'data-v': v }, ic))]),",
  "].map(([v, l, ic]) => opt(l, set.startBtns.has(v), { 'data-set': 'startBtns', 'data-v': v }, ic))]),"),
 ("      group(bizEl ? '4' : '6', G[5], [opt(P.review, set.ends.has('review'), { 'data-set': 'ends', 'data-v': 'review' }, 'review'), ...Object.keys(SV_LINK_NAMES).map(",
  "      group(bizEl ? '4' : '6', G[5], [...Object.keys(SV_LINK_NAMES).map("),
 ("    else if (k === 'startBtns') { if (set.start !== 'on') { set.start = 'on'; reset(); } set.startBtns.has(v) ? set.startBtns.delete(v) : set.startBtns.add(v); if (cur() !== 'start') reset(); }",
  "    else if (k === 'startBtns') { set.startBtns.has(v) ? set.startBtns.delete(v) : set.startBtns.add(v); if (cur() !== 'start') reset(); }"),
 ("    else if (k === 'start') { set.start = v; reset(); }\n", ""),
]
for f in [f'{d}/js/main.js', f'{q}/patches/r21_survey.js']:
    s = open(f).read()
    for a, b in E:
        s = rep(s, a, b, f)
    open(f, 'w').write(s)

CSS = """
/* r26: one big button at the bottom, calm screen changes (fade and a small rise, never sideways), what's new on the menu */
.sv .sv__view, .sv .sv__view.is-back { animation: sv-calm 300ms var(--ease) both !important; }
@keyframes sv-calm { from { opacity: 0; transform: translateY(6px); } }
.sv .sv__nav { display: flex; align-items: center; gap: 8px; margin-top: auto; padding-top: 14px; }
.sv .sv__nav .sv__go, .sv .sv__nav .sv__cta, .sv .sv__nav .sv__again { flex: 1; justify-content: center; min-height: 56px; margin: 0; padding: 0 20px; font-size: 16px !important; font-weight: 600 !important; text-decoration: none; }
.sv .sv__nav .sv__go { justify-content: space-between; padding: 0 8px 0 22px; }
.sv .sv__nav .sv__again { border: 1px solid var(--sv-line); border-radius: var(--sv-r); background: transparent; color: var(--sv-ink); }
.sv .sv__nav .sv__back { display: grid; flex: none; place-items: center; width: 56px; height: 56px; padding: 0; border: 1px solid var(--sv-line); border-radius: 50%; background: transparent; color: var(--sv-ink); font-size: 20px !important; line-height: 1; }
.sv__new-menu { display: flex; flex-direction: column; gap: 8px; padding: 14px 16px; border: 1px solid var(--sv-line); border-radius: 18px; }
.sv__new-menu .sv__mi { align-items: center; font-size: 14px; }
.sv__new-menu .sv__new { margin-left: 8px; }
"""
c = open(f'{d}/css/style.css').read()
assert '/* r26:' not in c
open(f'{d}/css/style.css', 'w').write(c.rstrip('\n') + '\n' + CSS)
print('r26 ok')
