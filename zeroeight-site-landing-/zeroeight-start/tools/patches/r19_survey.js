/* ==========================================================================
   Guest survey demo (pilot slide 3 and the Guest surveys page).
   Four made-up businesses written by a London CX specialist (SV_CASES): happy, so-so
   and unhappy paths, Back at every step, NPS at the end. On the surveys page a panel
   changes the business, colour, buttons, background, links and endings, and the
   owner's dashboard below shows what a week of answers looks like.
   ========================================================================== */

const SV_CASES = /*@CASES*/[]/*@END*/;
const SV_AI = 'ChatGPT or another AI';
const SV_FACES = [['😞', 'Very bad'], ['🙁', 'Bad'], ['😐', 'OK'], ['🙂', 'Good'], ['😍', 'Loved it']];
const SV_ICON = {
  instagram: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1.2" class="f"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M4 4l16 16M20 4L4 20"/></svg>',
  menu: '<svg viewBox="0 0 24 24"><path d="M6 3h12v18H6z"/><path d="M9 8h6M9 12h6M9 16h4"/></svg>',
  maps: '<svg viewBox="0 0 24 24"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
  book: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  whatsapp: '<svg viewBox="0 0 24 24"><path d="M4 20l1.5-4A8 8 0 1 1 9 19.5z"/></svg>',
  review: '<svg viewBox="0 0 24 24"><path d="M12 3l2.8 5.8 6.2.9-4.5 4.4 1 6.2L12 17.4l-5.5 2.9 1-6.2L3 9.7l6.2-.9z"/></svg>'
};
const SV_LINK_NAMES = { instagram: 'Instagram', x: 'X', menu: 'Menu', maps: 'Google Maps', book: 'Booking', whatsapp: 'WhatsApp' };
const SV_COLOURS = ['#2B2B2B', '#B4442F', '#2F5DA8', '#3E7B4F', '#8A3A6E', '#F2C14E'];
// the three quick looks on the pilot slide
const SV_LOOKS = { minimal: { color: '#2B2B2B', shape: 'round', bg: 'white' }, cafe: { color: '#7A4A2A', shape: 'pill', bg: 'soft' }, bold: { color: '#F2C14E', shape: 'square', bg: 'dark' } };

const svIcon = name => { const s = el('span.sv-ico'); s.innerHTML = SV_ICON[name] || ''; return s; };
// black or white text, whichever reads better on the brand colour
function svInk(hex) {
  const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? '#1B1B1B' : '#FFFFFF';
}

function makeSurvey(box) {
  const root = $('[data-survey]', box), owner = $('[data-sv-owner]', box), panel = $('[data-sv-settings]', box);
  if (!root || !SV_CASES.length) return;
  const set = { key: box.dataset.svCase || 'cafe', color: null, shape: 'round', bg: 'white', links: new Set(['instagram', 'menu', 'maps', 'book']), ends: new Set(['discount', 'dyk']) };
  const S = { path: ['start'], ans: {} };
  const CASE = () => SV_CASES.find(c => c.key === set.key) || SV_CASES[0];
  const STEP = id => CASE().steps[id];
  const cur = () => S.path[S.path.length - 1];
  const has = id => S.path.includes(id);
  const byRole = role => S.path.find(id => STEP(id) && STEP(id).role === role);
  const ansOf = role => { const id = byRole(role); return id ? S.ans[id] : undefined; };
  const branch = () => { const m = ansOf('mood'); return m == null || m >= 4 ? 'pos' : m === 3 ? 'mid' : 'neg'; };
  const btn = (spec, text, attrs) => el('button.' + spec, { text, attrs: { type: 'button', ...attrs } });
  const hold = () => { if (box.closest('#pilot-more')) { Car.auto = false; clearTimeout(Car.t); } }; // the pilot slides stay put while someone tries it

  function nextOf(id, v) {
    const st = STEP(id), n = st.next;
    if (typeof n === 'string') return n;
    if (st.kind === 'faces') return v <= 2 ? n.neg : v === 3 ? n.mid : n.pos;
    return n[v] || n['*'];
  }
  // fewest steps left from here to the end, for the progress bar
  function left(id) {
    const seen = new Set([id]); let q = [[id, 0]];
    while (q.length) {
      const [s, k] = q.shift();
      if (s === 'end') return k;
      const n = STEP(s).next, outs = typeof n === 'string' ? [n] : Object.values(n);
      outs.forEach(o => { if (!seen.has(o)) { seen.add(o); q.push([o, k + 1]); } });
    }
    return 1;
  }
  function go(id) { S.path.push(id); draw('fwd'); if (id === 'end') report(); }
  function back() { if (S.path.length > 1) { S.path.pop(); draw('back'); } }

  function look() {
    const c = set.color || CASE().color;
    root.style.setProperty('--sv-acc', c);
    root.style.setProperty('--sv-acc-ink', svInk(c));
    root.dataset.shape = set.shape;
    root.dataset.bg = set.bg;
  }

  function viewStart() {
    const c = CASE();
    return [
      el('p.sv__hi', c.start.hi),
      el('div.sv__menu', null, [el('span.sv__k', c.start.title), ...c.start.items.map(([n, p, tag]) =>
        el('div.sv__mi', null, [el('span', null, [n, tag ? el('b.sv__new', tag) : null]), el('span', p)]))]),
      el('p.sv__small', c.start.note),
      el('div.sv__nav', null, [btn('sv__cta', 'Start', { 'data-act': 'start' })])
    ];
  }
  function viewQuestion(id) {
    const st = STEP(id), a = S.ans[id], out = [el('h4.sv__q', { text: st.q, attrs: { tabindex: '-1' } })];
    let next = null;
    const k = st.kind;
    if (k === 'faces') {
      out.push(el('div.sv__faces', null, SV_FACES.map(([e, l], i) => btn('sv__face', e, { 'data-face': i + 1, 'aria-label': l, 'aria-pressed': String(a === i + 1) }))),
        el('div.sv__ends', null, [el('span', 'Very bad'), el('span', 'Loved it')]));
    } else if (k === 'chips') {
      out.push(el('div.sv__chips', null, st.opts.map(([v, ic]) => btn('sv__chip', (ic ? ic + ' ' : '') + v, { 'data-pick': v, 'aria-pressed': String((a || []).includes(v)) }))));
      next = (a || []).length ? 'Next' : 'Skip';
    } else if (k === 'menu') {
      out.push(el('div.sv__item', null, [el('span.sv__pic', st.item.emoji), el('span', null, [el('b', st.item.name), el('span.sv__small', st.item.sub)])]),
        el('div.sv__opts', null, st.opts.map(o => btn('sv__opt', o, { 'data-choose': o, 'aria-pressed': String(a === o) }))));
    } else if (k === 'scale') {
      const v = a ?? 7;
      out.push(el('div.sv__range', null, [
        el('output.sv__val', String(v)),
        el('input', { attrs: { type: 'range', min: '0', max: '10', value: String(v), 'aria-label': st.q, 'data-range': '' } }),
        el('div.sv__ends', null, [el('span', 'Not likely'), el('span', 'Very likely')])
      ]));
      next = 'Next';
    } else if (k === 'text') {
      const t = el('textarea.sv__text', { attrs: { rows: '3', placeholder: 'Optional – a few words help', 'aria-label': st.q, 'data-text': '' } });
      t.value = a || '';
      out.push(t);
      next = (a || '').trim() ? 'Next' : 'Skip';
    } else if (k === 'staff') {
      out.push(el('div.sv__staff', null, st.opts.map(n => {
        const b = btn('sv__person', '', { 'data-choose': n, 'aria-pressed': String(a === n) });
        b.append(el('span.sv__ava', n[0]), el('span', n));
        return b;
      })));
      next = 'Skip';
    } else if (k === 'nps') {
      out.push(el('div.sv__nps', null, Array.from({ length: 11 }, (_, i) => btn('sv__n', String(i), { 'data-nps': i, 'aria-pressed': String(a === i) }))),
        el('div.sv__ends', null, [el('span', 'Not likely'), el('span', 'Very likely')]));
    } else {
      out.push(el('div.sv__opts', null, st.opts.map(o => btn('sv__opt', (o === SV_AI ? '🤖 ' : '') + o, { 'data-choose': o, 'aria-pressed': String(a === o) }))));
    }
    out.push(el('div.sv__nav', null, [btn('sv__back', '← Back', { 'data-act': 'back' }), next ? btn('sv__cta', next, { 'data-act': 'next' }) : null]));
    return out;
  }
  function viewEnd() {
    const c = CASE(), e = c.end[branch()], links = c.links.filter(([k]) => set.links.has(k));
    return [
      el('h4.sv__q', { text: e.title, attrs: { tabindex: '-1' } }),
      el('p.sv__hi', e.text),
      el('div.sv__links', null, [['review', 'Leave a Google review'], ...links].map(([k, t]) =>
        el('a.sv__link', { attrs: { href: '#', 'data-act': 'link' } }, [el('span.sv__lt', null, [svIcon(k), t]), el('span', '↗')]))),
      set.ends.has('discount') ? el('div.sv__coupon', null, [el('b', c.discount.title), el('span', c.discount.note + ' · code ' + c.discount.code)]) : null,
      set.ends.has('dyk') ? el('div.sv__dyk', null, [el('b', 'Did you know? '), c.didYouKnow.replace(/^Did you know[?…:,]*\s*/i, '')]) : null,
      el('p.sv__small', 'Everyone sees the review link, whatever they answered.'),
      el('div.sv__nav', null, [btn('sv__back', '← Back', { 'data-act': 'back' }), btn('sv__again', 'Start again ↺', { 'data-act': 'again' })])
    ];
  }

  // what the owner sees from this one answer, built only from the steps on the path taken
  function drawOwner() {
    if (!owner) return;
    if (cur() !== 'end') { owner.replaceChildren(el('p.sv-owner__empty', 'Finish the survey to see what the owner gets from it.')); return; }
    const c = CASE(), b = branch();
    const picks = ansOf('liked') || ansOf('better') || ansOf('wrong') || [];
    const L = [];
    if (b === 'neg') L.push(['⚠️', 'Alert to your team, right now', picks.length ? picks.join(', ') : 'Unhappy guest']);
    if (ansOf('tell')) L.push(['💬', 'In their words', '“' + ansOf('tell').trim() + '”']);
    if (ansOf('contact')) L.push(['📞', 'Wants a reply', /^yes/i.test(ansOf('contact')) ? 'Yes' : 'No']);
    if (b === 'pos') L.push(['✓', 'Loved', picks.length ? picks.join(', ') : 'Everything']);
    if (b === 'mid') L.push(['↗', 'Could be better', picks.length ? picks.join(', ') : '–']);
    if (ansOf('comeback') != null) L.push(['↺', 'Will come back', ansOf('comeback') + ' of 10']);
    if (ansOf('staff')) L.push(['🙌', 'Praised', ansOf('staff')]);
    if (ansOf('menu')) L.push(['✦', (STEP(byRole('menu')).item || {}).name || 'Extra', ansOf('menu')]);
    S.path.filter(id => STEP(id) && STEP(id).role === 'extra').forEach(id => { const v = S.ans[id]; if (v != null && v !== '') L.push(['＋', STEP(id).q.replace(/\?$/, ''), Array.isArray(v) ? v.join(', ') : String(v)]); });
    if (ansOf('found')) L.push([ansOf('found') === SV_AI ? '🤖' : '📍', 'Found you', ansOf('found') === SV_AI ? 'through AI' + ((ansOf('asked') || []).length ? ': “' + ansOf('asked')[0] + '”' : '') : ansOf('found')]);
    const n = ansOf('nps');
    if (n != null) L.push(['★', 'Would recommend', n + ' of 10 – ' + (n >= 9 ? 'a promoter' : n >= 7 ? 'passive' : 'a detractor')]);
    const words = b === 'pos' ? picks.map(p => c.words[p]).filter(Boolean) : [];
    if (words.length) L.push(['✎', 'For your site and Google', words.map(w => '“' + w + '”').join(', ')]);
    const foot = [];
    if (b !== 'pos') foot.push('Your team fixes it, and you see it in your weekly report.');
    if (words.length) foot.push('We add guests’ own words to your site and fact page. AI reads them.');
    if (ansOf('found') === SV_AI) foot.push('We count every guest who found you through AI – and what they asked.');
    owner.replaceChildren(el('div.sv-owner__card', null, [
      el('span.sv-owner__k', 'What the owner sees'),
      ...L.map(([ic, k, v]) => el('div.sv-owner__l', null, [el('span.sv-owner__i', ic), el('span', null, [el('b', k + ': '), v])])),
      ...foot.map(f => el('p.sv-owner__foot', f))
    ]));
  }
  // tell the dashboard below that an answer has just come in
  function report() {
    document.dispatchEvent(new CustomEvent('sv:answer', { detail: { key: set.key, branch: branch(), nps: ansOf('nps'), staff: ansOf('staff'), ai: ansOf('found') === SV_AI, picks: ansOf('liked') || ansOf('better') || ansOf('wrong') || [] } }));
  }

  function draw(dir) {
    const id = cur(), c = CASE(), focusIn = root.contains(document.activeElement);
    look();
    const view = el('div.sv__view' + (dir === 'back' ? '.is-back' : ''), null, id === 'start' ? viewStart() : id === 'end' ? viewEnd() : viewQuestion(id));
    const done = S.path.length - (id === 'end' ? 1 : 2);
    const p = id === 'end' ? 1 : id === 'start' ? 0 : Math.max(0, done / (done + left(id)));
    root.replaceChildren(
      el('div.sv__top', null, [el('span.sv__logo', c.logo), el('span.sv__brand', c.brand), el('span.sv__ex', 'Example')]),
      id === 'start' ? null : el('div.sv__bar', null, [el('span', { style: { width: Math.round(p * 100) + '%' } })]),
      view
    );
    drawOwner();
    if (focusIn && dir) ($('.sv__q', root) || $('button', root))?.focus({ preventScroll: true });
  }

  // the settings panel (surveys page): business, colour, buttons, background, links, endings
  function drawPanel() {
    if (!panel) return;
    const group = (title, kids) => el('div.svp__g', null, [el('span.svp__k', title), el('div.svp__row', null, kids)]);
    const opt = (label, on, attrs, extra) => { const b = btn('svp__o', '', { ...attrs, 'aria-pressed': String(on) }); if (extra) b.append(extra); b.append(label); return b; };
    const brand = CASE().color, colour = set.color || brand;
    panel.replaceChildren(
      el('h3.svp__h', 'Make it yours'),
      group('Business', SV_CASES.map(c => opt(c.label, c.key === set.key, { 'data-set': 'key', 'data-v': c.key }))),
      group('Colour', [brand, ...SV_COLOURS.filter(x => x.toLowerCase() !== brand.toLowerCase())].map(x => {
        const b = btn('svp__sw', '', { 'data-set': 'color', 'data-v': x, 'aria-pressed': String(x === colour), 'aria-label': x === brand ? 'Brand colour' : 'Colour ' + x });
        b.style.setProperty('--c', x);
        return b;
      })),
      group('Buttons', [['round', 'Rounded'], ['pill', 'Pill'], ['square', 'Square']].map(([v, l]) => opt(l, set.shape === v, { 'data-set': 'shape', 'data-v': v }))),
      group('Background', [['white', 'White'], ['soft', 'Soft'], ['dark', 'Dark']].map(([v, l]) => opt(l, set.bg === v, { 'data-set': 'bg', 'data-v': v }))),
      group('Links at the end', Object.keys(SV_LINK_NAMES).map(k => opt(SV_LINK_NAMES[k], set.links.has(k), { 'data-set': 'links', 'data-v': k }, svIcon(k)))),
      group('Also at the end', [['discount', 'A discount'], ['dyk', 'Did you know?']].map(([v, l]) => opt(l, set.ends.has(v), { 'data-set': 'ends', 'data-v': v }))),
      el('p.svp__note', 'Questions, answers, colours and links are all yours to choose. We set it up with you.')
    );
  }
  panel?.addEventListener('click', e => {
    const b = e.target.closest('[data-set]'); if (!b) return;
    const k = b.dataset.set, v = b.dataset.v;
    if (k === 'key') { set.key = v; set.color = null; S.path = ['start']; S.ans = {}; document.dispatchEvent(new CustomEvent('sv:case', { detail: v })); }
    else if (k === 'links' || k === 'ends') { set[k].has(v) ? set[k].delete(v) : set[k].add(v); }
    else set[k] = v;
    drawPanel(); draw();
    $(`[data-set="${k}"][data-v="${v}"]`, panel)?.focus({ preventScroll: true });
  });

  root.addEventListener('click', e => {
    const t = e.target.closest('button, a');
    if (!t || !root.contains(t)) return;
    hold();
    const id = cur(), d = t.dataset;
    if (d.act === 'link') { e.preventDefault(); return; } // links in the example go nowhere
    if (d.act === 'start') go(CASE().first);
    else if (d.act === 'back') back();
    else if (d.act === 'again') { S.path = ['start']; S.ans = {}; draw('fwd'); }
    else if (d.act === 'next') go(nextOf(id, S.ans[id]));
    else if (d.face) {
      S.ans[id] = +d.face;
      $$('.sv__face', root).forEach(f => f.setAttribute('aria-pressed', String(f === t)));
      setTimeout(() => go(nextOf(id, S.ans[id])), 260);
    } else if (d.nps) {
      S.ans[id] = +d.nps;
      $$('.sv__n', root).forEach(f => f.setAttribute('aria-pressed', String(f === t)));
      setTimeout(() => go(nextOf(id, S.ans[id])), 260);
    } else if (d.pick) {
      const arr = S.ans[id] = (S.ans[id] || []).slice(), k = arr.indexOf(d.pick);
      if (k < 0) arr.push(d.pick); else arr.splice(k, 1);
      t.setAttribute('aria-pressed', String(k < 0));
      $('[data-act="next"]', root).textContent = arr.length ? 'Next' : 'Skip';
    } else if (d.choose) {
      S.ans[id] = d.choose;
      $$('[data-choose]', root).forEach(o => o.setAttribute('aria-pressed', String(o === t)));
      setTimeout(() => go(nextOf(id, d.choose)), 220);
    }
  });
  root.addEventListener('input', e => {
    hold();
    const id = cur();
    if (e.target.matches('[data-range]')) { S.ans[id] = +e.target.value; $('.sv__val', root).textContent = e.target.value; }
    if (e.target.matches('[data-text]')) { S.ans[id] = e.target.value; $('[data-act="next"]', root).textContent = e.target.value.trim() ? 'Next' : 'Skip'; }
  });
  // the three quick looks on the pilot slide
  $$('[data-sv-theme]', box).forEach(b => b.addEventListener('click', () => {
    hold();
    Object.assign(set, SV_LOOKS[b.dataset.svTheme]);
    $$('[data-sv-theme]', box).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    draw();
  }));
  drawPanel();
  draw();
}

/* The owner's dashboard under the survey (surveys page): a made-up week or month of answers.
   It follows the business picked above, and the visitor's own answer lands in it live. */
const SV_PERIODS = {
  week: { label: 'This week', answers: 128, mix: [58, 30, 12], ai: 14, alerts: [9, 10], bars: [['Mon', 14], ['Tue', 12], ['Wed', 16], ['Thu', 18], ['Fri', 22], ['Sat', 26], ['Sun', 20]], k: 1 },
  month: { label: 'Last 30 days', answers: 512, mix: [55, 32, 13], ai: 12, alerts: [34, 37], bars: [['Week 1', 118], ['Week 2', 124], ['Week 3', 142], ['Week 4', 128]], k: 4 }
};
function makeDashboard(dash) {
  const D = { key: dash.dataset.svCase || 'cafe', period: 'week', extra: [], mine: [] };
  const CASE = () => SV_CASES.find(c => c.key === D.key) || SV_CASES[0];
  const counts = () => {
    const P = SV_PERIODS[D.period], n = P.answers;
    const c = [Math.round(n * P.mix[0] / 100), 0, Math.round(n * P.mix[2] / 100)]; c[1] = n - c[0] - c[2];
    D.mine.forEach(m => { if (m.nps != null) c[m.nps >= 9 ? 0 : m.nps >= 7 ? 1 : 2]++; });
    return c;
  };
  const tile = (k, v, s) => el('div.dash__tile', null, [el('span.dash__k', k), el('b.dash__v', v), s ? el('span.dash__s', s) : null]);
  const card = (title, kids, cls = '') => el('div.dash__card' + cls, null, [el('h4.dash__h', title), ...kids]);
  const barList = (rows, top) => el('div.dash__bars', null, rows.map(([name, v, isNew]) => el('div.dash__br' + (isNew ? '.is-new' : ''), null, [
    el('span.dash__bn', name), el('span.dash__bt', null, [el('span', { style: { width: Math.round(v / top * 100) + '%' } })]), el('b', String(v))])));

  function draw() {
    const c = CASE(), P = SV_PERIODS[D.period], db = c.dashboard;
    const [pro, pas, det] = counts(), total = pro + pas + det;
    const nps = Math.round((pro - det) / total * 100);
    const ai = Math.round((P.answers * P.ai / 100 + D.mine.filter(m => m.ai).length) / total * 100);
    const praised = db.praised.map(([n, v]) => [n, v * P.k + D.mine.filter(m => m.staff === n).length, D.mine.some(m => m.staff === n)]);
    const bars = P.bars.map(([d, v], i) => [d, v + (i === P.bars.length - 1 ? D.mine.length : 0), i === P.bars.length - 1 && D.mine.length > 0]);
    const top = Math.max(...bars.map(b => b[1]));
    dash.replaceChildren(
      el('div.dash__head', null, [
        el('div', null, [el('h3.dash__title', 'Your dashboard'), el('p.dash__sub', `What the owner of ${c.brand} sees. Made-up numbers.`)]),
        el('div.dash__tabs', { attrs: { role: 'group', 'aria-label': 'Period' } }, Object.entries(SV_PERIODS).map(([k, p]) =>
          el('button.dash__tab', { text: p.label, attrs: { type: 'button', 'data-period': k, 'aria-pressed': String(k === D.period) } })))
      ]),
      el('div.dash__tiles', null, [
        tile('NPS', (nps > 0 ? '+' : '') + nps, 'from −100 to +100'),
        tile('Answers', String(total), D.mine.length ? `incl. ${D.mine.length} just now` : P.label.toLowerCase()),
        tile('Found you through AI', ai + '%', 'of guests who answered'),
        tile('Problems sorted', `${P.alerts[0]} of ${P.alerts[1]}`, 'alerts closed by the team')
      ]),
      card('How happy guests are (NPS)', [
        el('div.dash__mix', { attrs: { role: 'img', 'aria-label': `Promoters ${Math.round(pro / total * 100)}%, passives ${Math.round(pas / total * 100)}%, detractors ${Math.round(det / total * 100)}%` } },
          [[pro, 'pro', 'Promoters 9–10'], [pas, 'pas', 'Passives 7–8'], [det, 'det', 'Detractors 0–6']].map(([v, cls, l]) =>
            el('span.dash__seg.dash__seg--' + cls, { style: { flexGrow: String(v) } }, [el('b', Math.round(v / total * 100) + '%'), el('span', l)]))),
        el('p.dash__note', 'Guests answer 0–10. NPS = % who say 9–10 minus % who say 0–6. Above +30 is good for a café or restaurant.')
      ], '.dash__card--wide'),
      card(D.period === 'week' ? 'Answers by day' : 'Answers by week', [el('div.dash__cols', null, bars.map(([d, v, isNew]) =>
        el('div.dash__col' + (isNew ? '.is-new' : ''), null, [el('b', String(v)), el('span.dash__colbar', { style: { height: Math.round(v / top * 100) + '%' } }), el('span', d)])))]),
      card('Who guests praised', [barList(praised, Math.max(...praised.map(p => p[1]))), el('p.dash__note', 'Add your team, and guests can name who looked after them.')]),
      card('What they love', [el('div.dash__chips', null, db.likes.map(([t, v]) => el('span.dash__chip', `${t} · ${v * P.k}`)))]),
      card('What to fix', [el('div.dash__chips', null, db.complaints.map(([t, v]) => el('span.dash__chip.dash__chip--fix', `${t} · ${v * P.k}`)))]),
      card('What AI-found guests asked', [el('ol.dash__list', null, db.aiAsked.map(q => el('li', '“' + q + '”')))]),
      card('A/B test', [
        el('div.dash__ab', null, [el('span' + (db.ab.winner === 'a' ? '.is-win' : ''), null, [el('b', 'A '), db.ab.a]), el('span' + (db.ab.winner === 'b' ? '.is-win' : ''), null, [el('b', 'B '), db.ab.b])]),
        el('p.dash__note', db.ab.why + '. The winner goes to everyone.')
      ]),
      card('Different days, different surveys', [el('div.dash__sched', null, db.schedule.map(([d, s]) => el('div', null, [el('b', d), el('span', s)])))]),
      card('The survey learns', [el('p.dash__p', db.learned), el('p.dash__note', 'We change it with you, never on our own.')])
    );
  }
  dash.addEventListener('click', e => { const b = e.target.closest('[data-period]'); if (b) { D.period = b.dataset.period; draw(); } });
  document.addEventListener('sv:case', e => { D.key = e.detail; D.mine = []; draw(); });
  document.addEventListener('sv:answer', e => { if (e.detail.key === D.key) { D.mine.push(e.detail); draw(); } });
  draw();
}
const Surveys = { init() { $$('[data-svdemo]').forEach(makeSurvey); $$('[data-svdash]').forEach(makeDashboard); } };

