# r22_func.py <projectDir>: start screen = buttons (take the survey + menu / Instagram / hours / booking), review = an option,
# 8 pastel colours. Engine edits in js/main.js (and the same edits in the engine source file in the QA folder).
import sys, os
d = sys.argv[1]
files = [f'{d}/js/main.js', os.path.expanduser('~/dev/zeroeight-qa/patches/r21_survey.js')]

EDITS = [
 # 8 pastel colours; black text on them is picked automatically
 ("""const SV_COLOURS = ['#5B5680', '#314F80', '#4C6B97', '#5E7491', '#4F87A2', '#5B8D8C', '#6B8B5E', '#3C5C62', '#4B7059', '#737A55', '#9C9D8E',
  '#8A7F63', '#BD9A6D', '#94463A', '#843638', '#6B2A35', '#874F61', '#9C5E7B', '#957990', '#724B6A', '#716C80', '#2B2B2B'];
const SV_DEFAULT_COLOUR = { cafe: '#8A7F63', restaurant: '#843638', hotel: '#314F80', salon: '#874F61' };
const SV_LOOKS = { minimal: { color: '#2B2B2B', shape: 'round', bg: 'light' }, cafe: { color: '#8A7F63', shape: 'pill', bg: 'light' }, bold: { color: '#BD9A6D', shape: 'square', bg: 'dark' } };""",
  """const SV_COLOURS = ['#E6D3A3', '#E8C4B8', '#D9A9B6', '#C9B8D9', '#AFC4D6', '#A9CFCB', '#B9C7B4', '#2B2B2B'];
const SV_DEFAULT_COLOUR = { cafe: '#E6D3A3', restaurant: '#E8C4B8', hotel: '#AFC4D6', salon: '#C9B8D9' };
const SV_LOOKS = { minimal: { color: '#2B2B2B', shape: 'round', bg: 'light' }, cafe: { color: '#E6D3A3', shape: 'pill', bg: 'light' }, bold: { color: '#C9B8D9', shape: 'square', bg: 'dark' } };
// buttons the start screen can show besides "Take the survey"
const SV_START_BTNS = { menu: ['menu', 'See our menu'], instagram: ['instagram', 'Follow us on Instagram'], hours: ['clock', ''], book: ['book', ''] };
const SV_HOURS = { cafe: 'Open today · 7am – 6pm', restaurant: 'Open today · 12pm – 11pm', hotel: 'Reception · open 24 hours', salon: 'Open today · 9am – 8pm' };"""),
 ("  info: '<svg viewBox=\"0 0 24 24\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 11v6M12 7.5v.5\"/></svg>'\n};",
  "  info: '<svg viewBox=\"0 0 24 24\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 11v6M12 7.5v.5\"/></svg>',\n  clock: '<svg viewBox=\"0 0 24 24\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 7v5l3 2\"/></svg>',\n  go: '<svg viewBox=\"0 0 24 24\"><path d=\"M5 12h14M13 6l6 6-6 6\"/></svg>'\n};"),
 ("const SV_NODE_OF = { start: 'start',", "const SV_NODE_OF = { start: 'start',"),
 # settings: start screen on/off + its buttons; review is an option at the end
 ("  const set = { key: box.dataset.svCase || 'cafe', start: 'menu', staff: true, nps: true, color: null, shape: 'round', bg: 'light',\n    links: new Set(['instagram', 'menu', 'maps', 'book']), ends: new Set(['discount', 'dyk']) };",
  "  const set = { key: box.dataset.svCase || 'cafe', start: 'on', startBtns: new Set(['menu', 'instagram', 'hours']), staff: true, nps: true, color: null, shape: 'pill', bg: 'light',\n    links: new Set(['instagram', 'menu', 'maps']), ends: new Set(['review', 'discount', 'dyk']) };"),
 # start view: greeting, take the survey, then optional buttons
 ("""  function viewStart() {
    const c = CASE();
    return [
      el('h4.sv__q', { text: c.start.hi, attrs: { tabindex: '-1' } }),
      set.start === 'menu' ? el('div.sv__menu', null, [el('span.sv__k', c.start.title), ...c.start.items.map(([n, p, tag]) =>
        el('div.sv__mi', null, [el('span', null, [n, tag ? el('b.sv__new', tag) : null]), el('span', p)]))]) : el('p.sv__hi', 'A few quick questions – about 30 seconds.'),
      el('div.sv__nav', null, [btn('sv__cta', 'Start', { 'data-act': 'next' })])
    ];
  }""",
  """  function viewStart() {
    const c = CASE(), bookLabel = (c.links.find(([k]) => k === 'book') || [])[1] || 'Book a table';
    const extra = Object.keys(SV_START_BTNS).filter(k => set.startBtns.has(k)).map(k => {
      const [icon, label] = SV_START_BTNS[k];
      return el('a.sv__pill', { attrs: { href: '#', 'data-act': 'link' } }, [svIcon(icon), el('span', label || (k === 'hours' ? SV_HOURS[set.key] : bookLabel))]);
    });
    return [
      el('h4.sv__q', { text: c.start.hi, attrs: { tabindex: '-1' } }),
      el('p.sv__hi', 'A few quick questions – about 30 seconds.'),
      el('button.sv__go', { attrs: { type: 'button', 'data-act': 'next' } }, [el('span', 'Take the survey'), svIcon('go')]),
      extra.length ? el('div.sv__pills', null, extra) : null
    ];
  }"""),
 # end view: the review link only if switched on
 ("      el('div.sv__links', null, [['review', 'Leave a Google review'], ...links].map(([k, t]) =>",
  "      el('div.sv__links', null, [...(set.ends.has('review') ? [['review', 'Leave a Google review']] : []), ...links].map(([k, t]) =>"),
 ("const first = () => set.start === 'skip' ? 'found' : 'start';", "const first = () => set.start === 'off' ? 'found' : 'start';"),
 ("      const off = { start: set.start === 'skip', staff: !set.staff, nps: !set.nps };", "      const off = { start: set.start === 'off', staff: !set.staff, nps: !set.nps };"),
 ("    const order = SV_NODES.map(n => n[0]).filter(k => !(k === 'start' && set.start === 'skip')", "    const order = SV_NODES.map(n => n[0]).filter(k => !(k === 'start' && set.start === 'off')"),
 # panel groups
 ("""      group('2', 'Start screen', [['menu', 'With menu'], ['simple', 'Simple'], ['skip', 'No start screen']].map(([v, l]) => opt(l, set.start === v, { 'data-set': 'start', 'data-v': v }))),""",
  """      group('2', 'Start screen', [opt('Start screen', set.start === 'on', { 'data-set': 'start', 'data-v': set.start === 'on' ? 'off' : 'on' }),
        ...[['menu', 'Menu link', 'menu'], ['instagram', 'Instagram', 'instagram'], ['hours', 'Opening hours', 'clock'], ['book', 'Booking', 'book']].map(([v, l, ic]) => opt(l, set.start === 'on' && set.startBtns.has(v), { 'data-set': 'startBtns', 'data-v': v }, ic))]),"""),
 ("""      group('6', 'At the end', [...Object.keys(SV_LINK_NAMES).map(k => opt(SV_LINK_NAMES[k], set.links.has(k), { 'data-set': 'links', 'data-v': k }, k)),""",
  """      group('6', 'At the end', [opt('Ask for a review', set.ends.has('review'), { 'data-set': 'ends', 'data-v': 'review' }, 'review'), ...Object.keys(SV_LINK_NAMES).map(k => opt(SV_LINK_NAMES[k], set.links.has(k), { 'data-set': 'links', 'data-v': k }, k)),"""),
 ("""    else if (k === 'links' || k === 'ends') set[k].has(v) ? set[k].delete(v) : set[k].add(v);""",
  """    else if (k === 'links' || k === 'ends') set[k].has(v) ? set[k].delete(v) : set[k].add(v);
    else if (k === 'startBtns') { if (set.start !== 'on') { set.start = 'on'; reset(); } set.startBtns.has(v) ? set.startBtns.delete(v) : set.startBtns.add(v); if (cur() !== 'start') reset(); }"""),
 ("""      group('5', 'Buttons and background', [""", """      group('5', 'Buttons and background', ["""),
]
for f in files:
    s = open(f).read()
    for a, b in EDITS:
        assert s.count(a) == 1, (f, a[:70])
        s = s.replace(a, b)
    # the colour swatches: the dark one is called "Ink"
    open(f, 'w').write(s)
print('func ok')
