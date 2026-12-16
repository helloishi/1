# r23_copyrefactor.py <projectDir> <copy.json>: every visible word of the survey builder comes from one SV_COPY block
# (so a new set of copy is one swap). Applied to js/main.js and to the engine source in the QA folder.
import sys, os, json
d, copyfile = sys.argv[1], sys.argv[2]
C = json.load(open(copyfile))
files = [f'{d}/js/main.js', os.path.expanduser('~/dev/zeroeight-qa/patches/r21_survey.js')]
copy_js = json.dumps(C, ensure_ascii=False, indent=None, separators=(',', ':'))

E = [
 # the copy block goes right after the cases
 ("const SV_CASES = svClean(/*@CASES*/", "const SV_CASES = svClean(/*@CASES*/"),
 ("const SV_AI = 'ChatGPT, Claude or another AI';\nconst SV_FOUND = ['Google', SV_AI, 'A friend told me', 'Instagram', 'Somewhere else'];",
  "// every word the builder, the survey and the dashboard show (one block, written by a UK copywriter)\nconst SV_COPY = /*@COPY*/" + copy_js + "/*@ENDCOPY*/;\nconst T = k => SV_COPY[k];\nconst SV_FOUND = T('survey.found');\nconst SV_AI = SV_FOUND[1];"),
 ("const SV_START_BTNS = { menu: ['menu', 'See our menu'], instagram: ['instagram', 'Follow us on Instagram'], hours: ['clock', ''], book: ['book', ''] };",
  "const SV_START_BTNS = { menu: ['menu', T('survey.start.buttons').menu], instagram: ['instagram', T('survey.start.buttons').instagram], hours: ['clock', ''], book: ['book', ''] };"),
]
# SV_GAIN and SV_NODES from the copy
GAIN_START = "const SV_GAIN = {"
GAIN_END = "  end: ['Guests go to your channels', 'Instagram, menu, booking – and an offer to come back.', 'Clicks']\n};"
NODES_OLD = "const SV_NODES = [['start', 'Start'], ['found', 'How they found you'], ['rate', 'Rating 1–5'], ['branch', 'Follow-up'], ['detail', 'In their words'], ['staff', 'Your team'], ['nps', 'NPS'], ['end', 'Thank you']];"
NODES_NEW = "const SV_GAIN = T('gain');\nconst SV_NODES = ['start', 'found', 'rate', 'branch', 'detail', 'staff', 'nps', 'end'].map((k, i) => [k, T('flow.nodes')[i]]);"
E += [
 (NODES_OLD, NODES_NEW),
 ("""  const Q = { found: 'How did you find us?', asked: 'What did you ask the AI?', rate: 'How was everything today?', liked: 'What did you like most?',
    more: 'Anything else you’d like to tell us?', better: 'What wasn’t quite right?', improve: 'What could we do better?', wrong: 'What went wrong?',
    tell: 'Tell us what happened', contact: 'Can a manager get in touch to put it right?', staff: 'Who looked after you today?', nps: 'How likely are you to recommend us to a friend?' };""",
  "  const Q = T('survey.questions'), NAV = T('survey.nav'), CT = T('survey.contact');"),
 ("      el('p.sv__hi', 'A few quick questions – about 30 seconds.'),\n      el('button.sv__go', { attrs: { type: 'button', 'data-act': 'next' } }, [el('span', 'Take the survey'), svIcon('go')]),",
  "      el('p.sv__hi', T('survey.start.sub')),\n      el('button.sv__go', { attrs: { type: 'button', 'data-act': 'next' } }, [el('span', T('survey.start.go')), svIcon('go')]),"),
 ("next = (a || []).length ? 'Next' : 'Skip'; };", "next = (a || []).length ? NAV.next : NAV.skip; };"),
 ("t.value = a || ''; out.push(t); next = (a || '').trim() ? 'Next' : 'Skip'; };", "t.value = a || ''; out.push(t); next = (a || '').trim() ? NAV.next : NAV.skip; };"),
 ("        el('div.sv__ends', null, [el('span', SV_RATE[0]), el('span', SV_RATE[4])]));", "        el('div.sv__ends', null, [el('span', T('survey.rateEnds')[0]), el('span', T('survey.rateEnds')[1])]));"),
 ("    else if (id === 'more' || id === 'improve') text('Optional');\n    else if (id === 'tell') text('A few words help us fix it');",
  "    else if (id === 'more' || id === 'improve') text(T('survey.placeholders').optional);\n    else if (id === 'tell') text(T('survey.placeholders').tell);"),
 ("      out.push(el('div.sv__opts', null, ['Yes, please', 'No, thanks'].map(o => btn('sv__opt', o, { 'data-choose': o, 'aria-pressed': String(a === o) }))));\n      if (a === 'Yes, please') {\n        const f = el('input.sv__field', { attrs: { type: 'text', placeholder: 'Phone or email', 'aria-label': 'Phone or email', 'data-contact': '' } });",
  "      out.push(el('div.sv__opts', null, [CT.yes, CT.no].map(o => btn('sv__opt', o, { 'data-choose': o, 'aria-pressed': String(a === o) }))));\n      if (a === CT.yes) {\n        const f = el('input.sv__field', { attrs: { type: 'text', placeholder: CT.placeholder, 'aria-label': CT.placeholder, 'data-contact': '' } });"),
 ("        next = 'Next';\n      }\n    } else if (id === 'staff') {", "        next = NAV.next;\n      }\n    } else if (id === 'staff') {"),
 ("      next = 'Skip';\n    } else if (id === 'nps') {", "      next = NAV.skip;\n    } else if (id === 'nps') {"),
 ("        el('div.sv__ends', null, [el('span', 'Not likely'), el('span', 'Very likely')]));\n    }\n    out.push(el('div.sv__nav', null, [S.path.length > 1 ? btn('sv__back', '← Back', { 'data-act': 'back' }) : null,",
  "        el('div.sv__ends', null, [el('span', T('survey.npsEnds')[0]), el('span', T('survey.npsEnds')[1])]));\n    }\n    out.push(el('div.sv__nav', null, [S.path.length > 1 ? btn('sv__back', '← ' + NAV.back, { 'data-act': 'back' }) : null,"),
 ("      el('div.sv__links', null, [...(set.ends.has('review') ? [['review', 'Leave a Google review']] : []), ...links].map(([k, t]) =>",
  "      el('div.sv__links', null, [...(set.ends.has('review') ? [['review', T('survey.review')]] : []), ...links].map(([k, t]) =>"),
 ("      el('div.sv__nav', null, [btn('sv__back', '← Back', { 'data-act': 'back' }), btn('sv__again', 'Start again', { 'data-act': 'again' })])",
  "      el('div.sv__nav', null, [btn('sv__back', '← ' + NAV.back, { 'data-act': 'back' }), btn('sv__again', NAV.again, { 'data-act': 'again' })])"),
 ("      gainEl.replaceChildren(el('div.svgain__in', null, [el('span.svgain__k', 'You get'),", "      gainEl.replaceChildren(el('div.svgain__in', null, [el('span.svgain__k', T('gain.label')),"),
 ("        if (k === 'branch') li.append(el('span.svflow__br', null, [['pos', '4–5 liked'], ['mid', '3 better'], ['neg', '1–2 wrong']].map(([v, l]) => el('span' + (b === v ? '.is-on' : ''), l))));\n        if (k === 'detail' && branch() === 'neg' && has('contact')) li.querySelector('.svflow__l').textContent = 'In their words + call-back';",
  "        if (k === 'branch') li.append(el('span.svflow__br', null, ['pos', 'mid', 'neg'].map((v, i) => el('span' + (b === v ? '.is-on' : ''), T('flow.branches')[i]))));\n        if (k === 'detail' && branch() === 'neg' && has('contact')) li.querySelector('.svflow__l').textContent = T('flow.detailWithCallback');"),
 # owner card
 ("    const c = CASE(), b = branch(), picks = S.ans.liked || S.ans.better || S.ans.wrong || [], L = [];\n    if (b === 'neg') L.push(['Alert to your team', picks.length ? picks.join(', ') : 'Unhappy guest']);\n    if (S.ans.found) L.push(['Found you', S.ans.found === SV_AI ? 'through AI' + ((S.ans.asked || []).length ? ' – “' + S.ans.asked[0] + '”' : '') : S.ans.found]);\n    if (S.ans.rate) L.push(['Rating', S.ans.rate + ' of 5']);\n    if (b === 'pos' && picks.length) L.push(['Liked', picks.join(', ')]);\n    if (b === 'mid' && picks.length) L.push(['Could be better', picks.join(', ')]);",
  "    const c = CASE(), b = branch(), picks = S.ans.liked || S.ans.better || S.ans.wrong || [], L = [], O = T('owner.labels');\n    if (b === 'neg') L.push([O.alert, picks.length ? picks.join(', ') : '–']);\n    if (S.ans.found) L.push([O.found, S.ans.found === SV_AI ? O.throughAI + ((S.ans.asked || []).length ? ' – “' + S.ans.asked[0] + '”' : '') : S.ans.found]);\n    if (S.ans.rate) L.push([O.rating, S.ans.rate + ' of 5']);\n    if (b === 'pos' && picks.length) L.push([O.liked, picks.join(', ')]);\n    if (b === 'mid' && picks.length) L.push([O.better, picks.join(', ')]);"),
 ("    if (quote && quote.trim()) L.push(['In their words', '“' + quote.trim() + '”']);\n    if (S.ans.contact) L.push(['Call back', S.ans.contact === 'Yes, please' ? 'Yes' + (S.ans.reach ? ' – ' + S.ans.reach : '') : 'No']);\n    if (S.ans.staff) L.push(['Praised', S.ans.staff]);\n    if (S.ans.nps != null) L.push(['NPS answer',",
  "    if (quote && quote.trim()) L.push([O.quote, '“' + quote.trim() + '”']);\n    if (S.ans.contact) L.push([O.callback, S.ans.contact === CT.yes ? 'Yes' + (S.ans.reach ? ' – ' + S.ans.reach : '') : 'No']);\n    if (S.ans.staff) L.push([O.praised, S.ans.staff]);\n    if (S.ans.nps != null) L.push([O.nps,"),
 ("    if (words.length) L.push(['For your site', words.map(x => '“' + x + '”').join(', ')]);\n    owner.replaceChildren(el('div.sv-owner__card', null, [\n      el('span.sv-owner__k', 'What the owner sees'),",
  "    if (words.length) L.push([O.site, words.map(x => '“' + x + '”').join(', ')]);\n    owner.replaceChildren(el('div.sv-owner__card', null, [\n      el('span.sv-owner__k', T('owner.title')),"),
 ("      if (id === 'contact' && d.choose === 'Yes, please') { S.ans.contact = d.choose; draw(); $('[data-contact]', root)?.focus(); return; }",
  "      if (id === 'contact' && d.choose === CT.yes) { S.ans.contact = d.choose; draw(); $('[data-contact]', root)?.focus(); return; }"),
 ("    if (e.target.matches('[data-text]')) { S.ans[id] = e.target.value; $('[data-act=\"next\"]', root).textContent = e.target.value.trim() ? 'Next' : 'Skip'; }\n    if (e.target.matches('[data-contact]')) S.ans.reach = e.target.value;",
  "    if (e.target.matches('[data-text]')) { S.ans[id] = e.target.value; $('[data-act=\"next\"]', root).textContent = e.target.value.trim() ? NAV.next : NAV.skip; }\n    if (e.target.matches('[data-contact]')) S.ans.reach = e.target.value;"),
 ("      $('[data-act=\"next\"]', root).textContent = arr.length ? 'Next' : 'Skip';\n    } else if (d.choose) {",
  "      $('[data-act=\"next\"]', root).textContent = arr.length ? NAV.next : NAV.skip;\n    } else if (d.choose) {"),
 # panel
 ("    const colour = set.color || SV_DEFAULT_COLOUR[set.key];\n    panel.replaceChildren(\n      group('1', 'Business',",
  "    const colour = set.color || SV_DEFAULT_COLOUR[set.key], G = T('panel.groups'), P = T('panel.options');\n    panel.replaceChildren(\n      group('1', G[0],"),
 ("      group('2', 'Start screen', [opt('Start screen', set.start === 'on',", "      group('2', G[1], [opt(P.startScreen, set.start === 'on',"),
 ("        ...[['menu', 'Menu link', 'menu'], ['instagram', 'Instagram', 'instagram'], ['hours', 'Opening hours', 'clock'], ['book', 'Booking', 'book']].map(",
  "        ...[['menu', P.menuLink, 'menu'], ['instagram', P.instagram, 'instagram'], ['hours', P.hours, 'clock'], ['book', P.booking, 'book']].map("),
 ("      group('3', 'Questions', [opt('Ask about the team', set.staff, { 'data-set': 'staff', 'data-v': '1' }), opt('NPS question', set.nps, { 'data-set': 'nps', 'data-v': '1' })]),\n      group('4', 'Colour',",
  "      group('3', G[2], [opt(P.team, set.staff, { 'data-set': 'staff', 'data-v': '1' }), opt(P.nps, set.nps, { 'data-set': 'nps', 'data-v': '1' })]),\n      group('4', G[3],"),
 ("      group('5', 'Buttons and background', [...[['round', 'Rounded'], ['pill', 'Pill'], ['square', 'Square']].map(([v, l]) => opt(l, set.shape === v, { 'data-set': 'shape', 'data-v': v })),\n        ...[['light', 'Light'], ['dark', 'Dark']].map(",
  "      group('5', G[4], [...[['round', P.round], ['pill', P.pill], ['square', P.square]].map(([v, l]) => opt(l, set.shape === v, { 'data-set': 'shape', 'data-v': v })),\n        ...[['light', P.light], ['dark', P.dark]].map("),
 ("      group('6', 'At the end', [opt('Ask for a review', set.ends.has('review'),", "      group('6', G[5], [opt(P.review, set.ends.has('review'),"),
 ("        opt('Discount', set.ends.has('discount'), { 'data-set': 'ends', 'data-v': 'discount' }, 'tag'), opt('Did you know?', set.ends.has('dyk'), { 'data-set': 'ends', 'data-v': 'dyk' }, 'info')])",
  "        opt(P.discount, set.ends.has('discount'), { 'data-set': 'ends', 'data-v': 'discount' }, 'tag'), opt(P.dyk, set.ends.has('dyk'), { 'data-set': 'ends', 'data-v': 'dyk' }, 'info')])"),
 # dashboard
 ("""const SV_PERIODS = {
  week: { label: 'This week', answers: 128, rating: 4.6, mix: [58, 30, 12], ch: [38, 14, 22, 18, 8], days: [['Mon', 4.5], ['Tue', 4.4], ['Wed', 4.7], ['Thu', 4.6], ['Fri', 4.3], ['Sat', 4.8], ['Sun', 4.7]], k: 1 },
  month: { label: 'Last 30 days', answers: 512, rating: 4.5, mix: [55, 32, 13], ch: [40, 12, 21, 19, 8], days: [['Week 1', 4.4], ['Week 2', 4.5], ['Week 3', 4.6], ['Week 4', 4.6]], k: 4 }
};
const SV_CH_NAMES = ['Google', 'AI assistants', 'A friend', 'Instagram', 'Other'];""",
  """const SV_DD = T('dash.data');
const SV_PERIODS = {
  week: { label: T('dash.tabs')[0], answers: SV_DD.week.answers, rating: SV_DD.week.rating, mix: SV_DD.week.npsMixPromotersPassivesDetractors, ch: SV_DD.week.channelsPercent,
    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d, i) => [d, SV_DD.week.ratingByDay[i]]), k: 1 },
  month: { label: T('dash.tabs')[1], answers: SV_DD.month.answers, rating: SV_DD.month.rating, mix: SV_DD.month.npsMix, ch: SV_DD.month.channelsPercent,
    days: SV_DD.month.ratingByWeek.map((v, i) => ['Week ' + (i + 1), v]), k: SV_DD.month.answers / SV_DD.week.answers }
};
const SV_CH_NAMES = T('dash.channels');"""),
 ("        el('div', null, [el('h2.svsec__h', 'What you see every week'), el('p.svsec__p', `${c.brand} · made-up numbers`)]),",
  "        el('div', null, [el('h2.svsec__h', T('dash.title')), el('p.svsec__p', T('dash.sub').replace('{brand}', c.brand))]),"),
 ("""      el('div.db__kpis', null, [
        [rating, 'Average rating', 'out of 5'], [(nps > 0 ? '+' : '') + nps, 'NPS', 'would recommend you'],
        [String(n), 'Answers', M.length ? `incl. ${M.length} just now` : P.label.toLowerCase()], [ai + '%', 'Found you through AI', 'of guests who answered']
      ]""",
  """      el('div.db__kpis', null, [
        [rating, ...T('dash.kpis')[0]], [(nps > 0 ? '+' : '') + nps, ...T('dash.kpis')[1]],
        [String(n), T('dash.kpis')[2][0], M.length ? `incl. ${M.length} just now` : P.label.toLowerCase()], [ai + '%', ...T('dash.kpis')[3]]
      ]"""),
 ("""        block('How guests find you', 'Put your time and money where guests really come from.', [bars(ch)]),
        block('What guests love', 'Say it on your site and Google – AI reads it.', [bars(db.likes.map(([t, v]) => [t, v * P.k]))]),
        block('What to fix', 'One fix a week lifts the score.', [bars(db.complaints.map(([t, v]) => [t, v * P.k]))]),
        block('Who guests praise', 'Thank the right people.', [bars(praised)]),
        block(D.period === 'week' ? 'Rating by day' : 'Rating by week', 'Spot a bad day or shift straight away.', [""",
  """        block(...T('dash.blocks')[0], [bars(ch)]),
        block(...T('dash.blocks')[1], [bars(db.likes.map(([t, v]) => [t, Math.round(v * P.k)]))]),
        block(...T('dash.blocks')[2], [bars(db.complaints.map(([t, v]) => [t, Math.round(v * P.k)]))]),
        block(...T('dash.blocks')[3], [bars(praised)]),
        block(T('dash.blocks')[4][0], T('dash.blocks')[4][1], ["""),
 ("""        block('Smarter every week', 'We change it with you, never on our own.', [el('ul.db__list', null, [
          el('li', null, [el('b', 'A/B test: '), db.ab.why + '.']),""",
  """        block(...T('dash.blocks')[5], [el('ul.db__list', null, [
          el('li', null, [el('b', T('dash.smarter')[0] + ': '), db.ab.why + '.']),"""),
 ("          el('li', null, [el('b', 'Learned: '), db.learned])", "          el('li', null, [el('b', T('dash.smarter')[1] + ': '), db.learned])"),
 ("    const praised = db.praised.map(([nm, v]) => [nm, v * P.k + M.filter(m => m.staff === nm).length, M.some(m => m.staff === nm)]);",
  "    const praised = db.praised.map(([nm, v]) => [nm, Math.round(v * P.k) + M.filter(m => m.staff === nm).length, M.some(m => m.staff === nm)]);"),
]
for f in files:
    s = open(f).read()
    i = s.index(GAIN_START); k = s.index(GAIN_END, i) + len(GAIN_END)
    s = s[:i] + s[k:].lstrip('\n')
    for a, b in E:
        assert s.count(a) == 1, (f, a[:80])
        s = s.replace(a, b)
    open(f, 'w').write(s)
print('copy refactor ok')
