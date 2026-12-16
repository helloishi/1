# r25_readers.py <projectDir>: fixes from the 5-second reader test (café owner, restaurant GM, hotel owner)
import sys, os, json
d = sys.argv[1]
q = os.path.expanduser('~/dev/zeroeight-qa')

def rep(s, a, b, n=1, f=''):
    c = s.count(a)
    assert c == n, (f, c, a[:90])
    return s.replace(a, b)

# ---------------- copy: plainer words (goes through apply_copy.py)
C = json.load(open(f'{q}/copy/active.json'))
C['hero.cta1'] = 'Try a survey'
C['home.button'] = 'Try a guest survey'
C['home.text'] = 'Guests answer in 30 seconds. Tap through the example.'
C['builder.title'] = 'Try it as a guest'
C['builder.sub'] = 'Pick your business, tap through, then change anything.'
C['panel.groups'] = ['Your business', 'Start screen', 'Questions', 'Colour', 'More style options', 'Thank-you screen']
C['panel.options'].update({'startScreen': 'Show it', 'nps': 'Would you recommend us?', 'light': 'White screen', 'dark': 'Dark screen', 'dyk': 'Fun fact'})
C['dash.kpis'][1] = ['Would recommend you', 'NPS']
C['dash.blocks'][1][1] = 'Reuse their words on Google, Instagram and your site.'
C['dash.blocks'][5] = ['Better questions each week', 'Changes to the survey – you approve each one.']
C['dash.smarter'] = ['Two versions tested', 'Dropped']
C['flow.nodes'][6] = 'Would they recommend you'
C['owner.labels'].update({'nps': 'Would recommend', 'site': 'Words to reuse'})
json.dump(C, open(f'{q}/copy/new-copy-2.json', 'w'), ensure_ascii=False, indent=1)

# ---------------- engine
E = [
 # a 6th answer: walking past (hotels: Booking.com); the dashboard follows
 ("const SV_AI = SV_FOUND[1];", "const SV_AI = SV_FOUND[1];\nconst svFound = key => [...SV_FOUND.slice(0, 4), key === 'hotel' ? 'Booking.com' : 'Walking past', SV_FOUND[4]];"),
 ("    if (id === 'found') out.push(el('div.sv__opts', null, SV_FOUND.map(", "    if (id === 'found') out.push(el('div.sv__opts', null, svFound(set.key).map("),
 ("const SV_LINK_NAMES = { instagram: 'Instagram', x: 'X', menu:", "const SV_LINK_NAMES = { instagram: 'Instagram', x: 'X (Twitter)', menu:"),
 # the review link: the same for every guest; the offer is a thank-you for their time, not for a review
 ("        el('a.sv__link', { attrs: { href: '#', 'data-act': 'link' } }, [el('span.sv__lt', null, [svIcon(k), t]), el('span', '↗')]))),\n      set.ends.has('discount') ? el('div.sv__coupon', null, [svIcon('tag'), el('span', null, [el('b', c.discount.title), el('span', c.discount.note + ' · ' + c.discount.code)])]) : null,",
  "        el('a.sv__link', { attrs: { href: '#', 'data-act': 'link' } }, [el('span.sv__lt', null, [svIcon(k), t]), el('span', '↗')]))),\n      set.ends.has('review') ? el('p.sv__small.sv__fair', 'Shown to every guest, whatever they answered.') : null,\n      set.ends.has('discount') ? el('div.sv__coupon', null, [svIcon('tag'), el('span', null, [el('span.sv__k', 'Thanks for your time'), el('b', c.discount.title), el('span', c.discount.note + ' · ' + c.discount.code)])]) : null,"),
 # owner card: plain words instead of promoter / detractor
 ("    if (S.ans.nps != null) L.push([O.nps, S.ans.nps + ' of 10 – ' + (S.ans.nps >= 9 ? 'promoter' : S.ans.nps >= 7 ? 'passive' : 'detractor')]);",
  "    if (S.ans.nps != null) L.push([O.nps, S.ans.nps + ' of 10 – ' + (S.ans.nps >= 9 ? 'likely to recommend you' : S.ans.nps >= 7 ? 'neutral' : 'unlikely to recommend you')]);"),
 # settings: the business row sits above the phone; cosmetic options folded away; a hint when the phone is off screen
 ("  const panel = $('[data-sv-settings]', box), owner =", "  const bizEl = $('[data-sv-biz]', box), toast = $('[data-sv-toast]', box);\n  const panel = $('[data-sv-settings]', box), owner ="),
 ("    const colour = set.color || SV_DEFAULT_COLOUR[set.key], G = T('panel.groups'), P = T('panel.options');\n    panel.replaceChildren(\n      group('1', G[0], SV_CASES.map(c => opt(c.label, c.key === set.key, { 'data-set': 'key', 'data-v': c.key }))),\n      group('2', G[1],",
  "    const colour = set.color || SV_DEFAULT_COLOUR[set.key], G = T('panel.groups'), P = T('panel.options');\n    const biz = SV_CASES.map(c => opt(c.label, c.key === set.key, { 'data-set': 'key', 'data-v': c.key }));\n    if (bizEl) bizEl.replaceChildren(el('span.svbiz__k', G[0]), el('div.svbiz__row', null, biz));\n    const more = el('details.svp__more', null, [el('summary', G[4]), el('div.svp__row', null, [...[['round', P.round], ['pill', P.pill], ['square', P.square]].map(([v, l]) => opt(l, set.shape === v, { 'data-set': 'shape', 'data-v': v })),\n        ...[['light', P.light], ['dark', P.dark]].map(([v, l]) => opt(l, set.bg === v, { 'data-set': 'bg', 'data-v': v }))])]);\n    more.open = !!set.moreOpen;\n    more.addEventListener('toggle', () => { set.moreOpen = more.open; });\n    panel.replaceChildren(\n      bizEl ? null : group('1', G[0], biz),\n      group(bizEl ? '1' : '2', G[1],"),
 ("      group('3', G[2], [opt(P.team,", "      group(bizEl ? '2' : '3', G[2], [opt(P.team,"),
 ("      group('4', G[3], SV_COLOURS.map(", "      group(bizEl ? '3' : '4', G[3], SV_COLOURS.map("),
 ("      group('5', G[4], [...[['round', P.round], ['pill', P.pill], ['square', P.square]].map(([v, l]) => opt(l, set.shape === v, { 'data-set': 'shape', 'data-v': v })),\n        ...[['light', P.light], ['dark', P.dark]].map(([v, l]) => opt(l, set.bg === v, { 'data-set': 'bg', 'data-v': v }))]),\n      group('6', G[5],",
  "      group(bizEl ? '4' : '6', G[5],"),
 ("        opt(P.discount, set.ends.has('discount'), { 'data-set': 'ends', 'data-v': 'discount' }, 'tag'), opt(P.dyk, set.ends.has('dyk'), { 'data-set': 'ends', 'data-v': 'dyk' }, 'info')])\n    );\n  }\n  panel?.addEventListener('click', e => {",
  "        opt(P.discount, set.ends.has('discount'), { 'data-set': 'ends', 'data-v': 'discount' }, 'tag'), opt(P.dyk, set.ends.has('dyk'), { 'data-set': 'ends', 'data-v': 'dyk' }, 'info')]),\n      more\n    );\n  }\n  // on a phone the settings sit below the survey: say so when a change can't be seen\n  function nudge() {\n    if (!toast) return;\n    const r = root.getBoundingClientRect();\n    if (r.bottom > 80 && r.top < innerHeight - 120) return;\n    toast.hidden = false;\n    clearTimeout(toast.t); toast.t = setTimeout(() => { toast.hidden = true; }, 3200);\n  }\n  toast?.addEventListener('click', () => { toast.hidden = true; root.closest('.svphone, .sv').scrollIntoView({ behavior: REDUCE ? 'auto' : 'smooth', block: 'center' }); });\n  box.addEventListener('click', e => {\n    if (!e.target.closest('[data-sv-settings], [data-sv-biz]')) return;"),
 ("    drawPanel(); draw();\n    $(`[data-set=\"${k}\"][data-v=\"${v}\"]`, panel)?.focus({ preventScroll: true });\n  });",
  "    drawPanel(); draw();\n    $(`[data-set=\"${k}\"][data-v=\"${v}\"]`, box)?.focus({ preventScroll: true });\n    nudge();\n  });"),
]
DASH_OLD_START = "  const bars = (rows, unit = '') => {"
DASH_OLD_END = "  dash.addEventListener('click', e => { const b = e.target.closest('[data-period]'); if (b) { D.period = b.dataset.period; draw(); } });"
DASH_NEW = r"""  // every bar on one scale: share of the week's answers (so 3 mentions looks small next to 16)
  const bars = (rows, n) => el('div.db__bars', null, rows.map(([name, v, isNew]) => el('div.db__bar' + (isNew ? '.is-new' : ''), null, [
    el('span.db__bn', name), el('span.db__bt', null, [el('span', { style: { width: Math.max(3, Math.round(v / n * 100)) + '%' } })]), el('b', String(v))])));
  const block = (title, why, kids, cls = '') => el('div.db__card' + cls, null, [el('h4.db__h', title), ...kids, el('p.db__why', why)]);
  const DELTA = { week: ['▲ 0.1 vs last week', '▲ 4 vs last week', '▲ 6 vs last week', '▲ 1 pt vs last week'], month: ['▲ 0.1 vs last month', '▲ 2 vs last month', '▲ 18 vs last month', '▲ 1 pt vs last month'] };
  function draw() {
    const c = CASE(), P = SV_PERIODS[D.period], db = c.dashboard, M = D.mine, F = svFound(D.key);
    const n = P.answers + M.length, dl = DELTA[D.period];
    const cnt = [Math.round(P.answers * P.mix[0] / 100), 0, Math.round(P.answers * P.mix[2] / 100)]; cnt[1] = P.answers - cnt[0] - cnt[2];
    M.forEach(m => { if (m.nps != null) cnt[m.nps >= 9 ? 0 : m.nps >= 7 ? 1 : 2]++; });
    const tot = cnt[0] + cnt[1] + cnt[2], nps = Math.round((cnt[0] - cnt[2]) / tot * 100), pro = Math.round(cnt[0] / tot * 100);
    const rated = M.filter(m => m.rate), rating = ((P.rating * P.answers + rated.reduce((s, m) => s + m.rate, 0)) / (P.answers + rated.length)).toFixed(1);
    const other = P.ch[4], pct = [...P.ch.slice(0, 4), Math.round(other * 0.7), other - Math.round(other * 0.7)];
    const names = [...SV_CH_NAMES.slice(0, 4), D.key === 'hotel' ? 'Booking.com' : 'Walking past', SV_CH_NAMES[4]];
    const ch = pct.map((p, i) => [names[i], Math.round(P.answers * p / 100) + M.filter(m => F.indexOf(m.found) === i).length, M.some(m => F.indexOf(m.found) === i)]);
    const ai = Math.round(ch[1][1] / n * 100);
    const scaled = v => Math.max(1, Math.round(v * SV_SCALE * P.k));
    const praised = db.praised.map(([nm, v]) => [nm, scaled(v) + M.filter(m => m.staff === nm).length, M.some(m => m.staff === nm)]);
    const low = Math.min(...P.days.map(x => x[1]));
    const fix = db.complaints;
    dash.replaceChildren(
      el('div.db__head', null, [
        el('div', null, [el('h2.svsec__h', T('dash.title')), el('p.svsec__p', T('dash.sub').replace('{brand}', c.brand))]),
        el('div.db__tabs', { attrs: { role: 'group', 'aria-label': 'Period' } }, Object.entries(SV_PERIODS).map(([k, p]) =>
          el('button.db__tab', { text: p.label, attrs: { type: 'button', 'data-period': k, 'aria-pressed': String(k === D.period) } })))
      ]),
      el('div.db__kpis', null, [
        [rating, T('dash.kpis')[0][0], T('dash.kpis')[0][1] + ' · ' + dl[0]],
        [pro + '%', T('dash.kpis')[1][0], 'NPS ' + (nps > 0 ? '+' : '') + nps + ' · ' + dl[1]],
        [String(n), T('dash.kpis')[2][0], M.length ? 'incl. your answer' : dl[2]],
        [ai + '%', T('dash.kpis')[3][0], T('dash.kpis')[3][1] + ' · ' + dl[3]]
      ].map(([v, k, s]) => el('div.db__kpi', null, [el('b.db__v', v), el('span.db__k', k), el('span.db__s', s)]))),
      el('div.db__grid', null, [
        block('Alerts, as they happen', 'Put it right while they are still there – or before a review.', [el('div.db__alerts', null, [
          el('div.db__alert', null, [el('span.db__at', 'Today ' + (D.key === 'hotel' ? '21:10' : D.key === 'cafe' ? '8:20' : '20:40')), el('b', '“' + fix[0][0] + '”'), el('span', 'Rated 2 of 5 · sent to the manager · sorted in 15 min')]),
          el('div.db__alert', null, [el('span.db__at', 'Yesterday'), el('b', '“' + fix[1][0] + '”'), el('span', 'Rated 3 of 5 · guest asked for a call-back · done')])
        ])], '.db__card--wide'),
        block(...T('dash.blocks')[2], [bars(fix.map(([t, v]) => [t, scaled(v)]), n)], '.db__card--fix'),
        block(...T('dash.blocks')[0], [bars(ch, n)]),
        block(...T('dash.blocks')[1], [bars(db.likes.map(([t, v]) => [t, scaled(v)]), n)]),
        block(...T('dash.blocks')[3], [bars(praised, n)]),
        block(T('dash.blocks')[4][0], T('dash.blocks')[4][1] + ' Scale 0–5.', [el('div.db__cols', null, P.days.map(([d, v]) =>
          el('div.db__col' + (v === low ? '.is-low' : ''), null, [el('b', v.toFixed(1)), el('span.db__colbar', { style: { height: Math.round(v / 5 * 100) + '%' } }), el('span', d)])))], '.db__card--wide'),
        block(...T('dash.blocks')[5], [el('ul.db__list', null, [
          el('li', null, [el('b', T('dash.smarter')[0] + ': '), String(db.ab.why).replace(/^B gets/i, 'the clearer wording gets') + '.']),
          el('li', null, [el('b', db.schedule[0][0] + ': '), db.schedule[0][1]]),
          el('li', null, [el('b', db.schedule[1][0] + ': '), db.schedule[1][1]]),
          el('li', null, [el('b', T('dash.smarter')[1] + ': '), 'questions nobody answers.'])
        ])])
      ])
    );
  }
"""
for f in [f'{d}/js/main.js', f'{q}/patches/r21_survey.js']:
    s = open(f).read()
    for a, b in E:
        s = rep(s, a, b, f=f)
    # the old settings listener becomes the box listener body (its first two lines stay)
    s = rep(s, "  box.addEventListener('click', e => {\n    if (!e.target.closest('[data-sv-settings], [data-sv-biz]')) return;\n    const b = e.target.closest('[data-set]'); if (!b) return;",
            "  box.addEventListener('click', e => {\n    if (!e.target.closest('[data-sv-settings], [data-sv-biz]')) return;\n    const b = e.target.closest('[data-set]'); if (!b) return;", f=f)
    i = s.index(DASH_OLD_START); k = s.index(DASH_OLD_END)
    s = s[:i] + DASH_NEW + s[k:]
    open(f, 'w').write(s)

# ---------------- surveys page: price line, business row + live label above the phone, a toast, plainer hero cards
sp = open(f'{d}/surveys.html').read()
sp = rep(sp, '        </div>\n      </div>\n      <div class="svhero__art" aria-hidden="true">',
         '        </div>\n        <p class="svhero__price">Included in Check + Guests – £139 + VAT a month. We set it up with you.</p>\n      </div>\n      <div class="svhero__art" aria-hidden="true">')
sp = rep(sp, '<span class="qcard__chips"><i class="is-on">The coffee</i><i>Pastries</i><i class="is-on">Friendly team</i><i>Cosy corner</i></span>',
         '<span class="qcard__chips"><i class="is-on">Friendly team</i><i>Good value</i><i class="is-on">Clean and tidy</i><i>Quick service</i></span>')
sp = rep(sp, '      <div class="builder__view">\n        <div class="svphone">',
         '      <div class="builder__view">\n        <div class="svbiz" data-sv-biz></div>\n        <div class="svphone-wrap"><span class="svlive"><i aria-hidden="true"></i>Live – tap to try</span>\n        <div class="svphone">')
sp = rep(sp, '<div class="sv sv--phone" data-survey aria-label="Example guest survey"></div></div></div>\n        <div class="builder__side">',
         '<div class="sv sv--phone" data-survey aria-label="Example guest survey"></div></div></div>\n        </div>\n        <div class="builder__side">')
sp = rep(sp, '      <div class="svp" data-sv-settings></div>\n', '      <div class="svp" data-sv-settings></div>\n      <button class="svtoast" type="button" data-sv-toast hidden>See the change ↑</button>\n')
open(f'{d}/surveys.html', 'w').write(sp)

# ---------------- styles
CSS = """
/* r25: reader-test fixes */
.svhero__price { margin-top: 16px; font-size: 15px; color: rgba(13, 13, 13, .65); }
.builder__view { flex-wrap: wrap; }
.svbiz { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 14px; width: 100%; }
.svbiz__k { font-size: 13px; font-weight: 600; letter-spacing: .04em; text-transform: uppercase; color: rgba(13, 13, 13, .6); }
.svbiz__row { display: flex; flex-wrap: wrap; gap: 6px; }
.svphone-wrap { display: flex; flex-direction: column; align-items: center; gap: 10px; }
.svlive { display: inline-flex; align-items: center; gap: 8px; padding: 5px 12px; border-radius: 999px; background: var(--white); font-size: 13px; font-weight: 600; box-shadow: 0 1px 2px rgba(13, 13, 13, .06); }
.svlive i { width: 8px; height: 8px; border-radius: 50%; background: #4E9A6B; box-shadow: 0 0 0 0 rgba(78, 154, 107, .5); animation: svlive 1.8s ease-out infinite; }
@keyframes svlive { 70% { box-shadow: 0 0 0 8px rgba(78, 154, 107, 0); } 100% { box-shadow: 0 0 0 0 rgba(78, 154, 107, 0); } }
.svtoast { position: fixed; bottom: 18px; left: 50%; z-index: 30; padding: 12px 20px; border: 0; border-radius: 999px; background: var(--ink); color: var(--white); font: inherit; font-size: 14px; font-weight: 600; box-shadow: 0 12px 30px -12px rgba(13, 13, 13, .5); transform: translateX(-50%); cursor: pointer; }
.svtoast[hidden] { display: none; }
.svp__more { padding-bottom: 14px; border-bottom: 1px solid rgba(13, 13, 13, .1); }
.svp__more summary { padding: 6px 0; font-size: 14px; font-weight: 600; cursor: pointer; }
.svp__more .svp__row { margin-top: 10px; }
.sv .sv__fair { margin-top: -2px; font-size: 12px; color: var(--sv-mut); }
.sv__coupon .sv__k { display: block; margin-bottom: 2px; font-size: 10px; }
.db__bn { white-space: normal; overflow: visible; }
.db__bar.is-new b::after { content: ' · you' !important; font-size: 11px; font-weight: 500; color: rgba(13, 13, 13, .55); }
.db__card--fix .db__bt > span { background: rgba(13, 13, 13, .38) !important; }
.db__col .db__colbar { background: rgba(13, 13, 13, .16) !important; }
.db__col.is-low .db__colbar { background: var(--ink) !important; }
.db__col:last-child:not(.is-low) .db__colbar { background: rgba(13, 13, 13, .16) !important; }
.db__alerts { display: flex; flex-direction: column; gap: 10px; }
.db__alert { display: grid; grid-template-columns: 96px minmax(0, 1fr); grid-template-areas: "t b" "t s"; gap: 2px 14px; padding: 14px 16px; border-radius: 16px; background: rgba(13, 13, 13, .04); }
.db__at { grid-area: t; font-size: 13px; font-weight: 600; color: rgba(13, 13, 13, .6); }
.db__alert b { grid-area: b; font-size: 16px; font-weight: 600; }
.db__alert span:last-child { grid-area: s; font-size: 13px; color: rgba(13, 13, 13, .62); }
.db__card--wide { grid-column: span 2; }
@media (max-width: 1099.98px) { .db__card--wide { grid-column: span 2; } }
@media (max-width: 759.98px) {
  .db__card--wide { grid-column: auto; }
  .svhero__art { position: static; display: flex; flex-direction: column; gap: 14px; height: auto; }
  .svhero__art .qcard { position: static; width: min(100%, 320px); }
  .svhero__art .qcard--2 { align-self: flex-end; }
  .db__alert { grid-template-columns: minmax(0, 1fr); grid-template-areas: "t" "b" "s"; }
}
"""
c = open(f'{d}/css/style.css').read()
assert '/* r25: reader-test fixes */' not in c
open(f'{d}/css/style.css', 'w').write(c.rstrip('\n') + '\n' + CSS)
print('r25 ok')
