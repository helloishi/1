/* ==========================================================================
   Guest survey builder (Guest surveys page, the home page and pilot slide 3).
   One clear flow for every business: start → how they found you → rating 1–5 →
   happy / so-so / unhappy follow-ups → team → NPS → thank you. The words for each
   business come from SV_CASES (written by a London CX specialist). The panel changes
   the business, start screen, questions, look and ending; beside the phone, a map of
   the steps and a line on what each step gives the owner. No emoji anywhere.
   ========================================================================== */

// emoji out of the specialist's words: the builder is plain and strict
const svClean = v => typeof v === 'string' ? v.replace(/[\p{Extended_Pictographic}️‍]/gu, '').replace(/\s{2,}/g, ' ').trim()
  : Array.isArray(v) ? v.map(svClean) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, svClean(x)])) : v;
const SV_CASES = svClean(/*@CASES*/[]/*@END*/);
// every word the builder, the survey and the dashboard show (one block, written by a UK copywriter)
const SV_COPY = /*@COPY*/{"home.title":"Guest surveys","home.text":"Guests answer in 30 seconds. Tap through the example.","home.bullets":[["4.5","Average rating"],["60%","Would recommend you"],["7%","Found you through AI"]],"home.button":"Try a guest survey","page.metaDescription":"Guest surveys for London venues. Know what your guests like and why – keep what works, fix what doesn’t and win new guests.","hero.kicker":"Guest surveys","hero.title":"Know what your guests like – and why.","hero.lead":"A few short questions after each visit show what to keep, what to fix and what brings new guests in. That’s how sales grow.","hero.cta1":"Try a survey","hero.cta2":"WhatsApp us","steps":[["We set it up with you","Your questions, your colours, your QR code."],["Guests answer in 30 seconds","A QR code on the table, counter or receipt."],["You act this week","Alerts as they happen, a summary every week."]],"builder.title":"Try it as a guest","builder.sub":"Pick your business, tap through, then change anything.","panel.groups":["Your business","Start screen","Questions","Colour","More style options","Thank-you screen"],"panel.options":{"startScreen":"Show it","menuLink":"Menu","instagram":"Instagram","hours":"Opening hours","booking":"Booking","team":"Team question","nps":"Would you recommend us?","round":"Rounded","pill":"Pill","square":"Square","light":"White screen","dark":"Dark screen","review":"Google review","discount":"Discount","dyk":"Fun fact"},"survey.start.sub":"Just a few taps – about 30 seconds.","survey.start.go":"Take the survey","survey.start.buttons":{"menu":"See our menu","instagram":"Follow us on Instagram"},"survey.questions":{"found":"How did you find us?","asked":"What did you ask the AI?","rate":"How was everything today?","liked":"What did you like most?","more":"Anything else you’d like to tell us?","better":"What wasn’t quite right?","improve":"What one thing would make it better?","wrong":"Sorry to hear that. What went wrong?","tell":"Tell us what happened","contact":"Can a manager get in touch to put it right?","staff":"Who looked after you today?","nps":"How likely are you to recommend us?"},"survey.found":["Google","ChatGPT, Claude or another AI","A friend told me","Instagram","Somewhere else"],"survey.rateEnds":["Poor","Excellent"],"survey.npsEnds":["Not likely","Very likely"],"survey.contact":{"yes":"Yes, please","no":"No, thanks","placeholder":"Phone or email"},"survey.placeholders":{"optional":"Optional","tell":"A few words help us fix it"},"survey.nav":{"back":"Back","next":"Next","skip":"Skip","again":"Start again"},"survey.review":"Leave a Google review","gain.label":"You get","gain":{"start":["Your links up front","Menu, Instagram, hours or booking – one tap away."],"found":["What brings people in","Google, AI, friends or Instagram – see what works.","Where guests come from"],"asked":["What people ask AI","What guests asked before choosing you.","AI questions"],"rate":["A score for every day","One tap, 1 to 5 – see good and bad days.","Average rating"],"liked":["Words worth sharing","What guests enjoy, in their words – ready for your site.","What guests love"],"better":["What to fix first","Ranked by how often guests mention it.","What to fix"],"wrong":["A problem, caught early","Your team gets an alert straight away.","Team alerts"],"more":["Their own words","Short notes you can read in a minute.","Comments"],"improve":["Ideas from guests","The one change they’d most like to see.","Comments"],"tell":["The full story","What happened, in their words.","Comments"],"contact":["A chance to put it right","A manager gets in touch – only if they say yes.","Call-backs"],"staff":["Who to thank","Guests name who looked after them.","Who guests praise"],"nps":["Would they recommend you?","A 0–10 answer that becomes your NPS.","NPS"],"end":["A reason to come back","Review, menu, booking or an offer – for every guest.","Link clicks"]},"flow.nodes":["Start screen","How they found you","Rating 1–5","Why that score","In their words","Your team","Would they recommend you","Thank you"],"flow.branches":["4–5: liked","3: not quite","1–2: went wrong"],"flow.detailWithCallback":"In their words + call-back","owner.title":"What you see","owner.labels":{"alert":"Team alert","found":"Found you","throughAI":"through AI","rating":"Rating","liked":"Liked","better":"Not quite right","quote":"In their words","callback":"Call-back","praised":"Praised","nps":"Would recommend","site":"Words to reuse"},"dash.title":"What you see each week","dash.sub":"{brand} · an example with made-up numbers","dash.tabs":["This week","Last 30 days"],"dash.kpis":[["Average rating","out of 5"],["Would recommend you","NPS"],["Answers","this week"],["Found you through AI","of all answers"]],"dash.blocks":[["Where guests come from","Put your time and money where it works."],["What guests love","Reuse their words on Google, Instagram and your site."],["What to fix","Pick one thing to fix this week."],["Who guests praise","Thank the right people, by name."],["Rating over time","Spot a dip early and ask why."],["Better questions each week","Changes to the survey – you approve each one."]],"dash.smarter":["Two versions tested","Dropped"],"dash.channels":["Google","AI assistants","Friends","Instagram","Somewhere else"],"dash.data":{"week":{"answers":140,"rating":4.5,"npsMixPromotersPassivesDetractors":[60,29,11],"channelsPercent":[31,7,24,15,23],"ratingByDay":[4.6,4.5,4.6,4.5,4.4,4.2,4.5]},"month":{"answers":596,"rating":4.5,"npsMix":[57,31,12],"channelsPercent":[33,6,23,14,24],"ratingByWeek":[4.4,4.6,4.5,4.5]}},"cta.title":"Start hearing from your guests","cta.text":"Tell us about your place – we’ll set it up with you."}/*@ENDCOPY*/;
const T = k => SV_COPY[k];
const SV_FOUND = T('survey.found');
const SV_AI = SV_FOUND[1];
const svFound = key => [...SV_FOUND.slice(0, 4), key === 'hotel' ? 'Booking.com' : 'Walking past', SV_FOUND[4]];
const SV_RATE = ['Poor', 'Not great', 'OK', 'Good', 'Excellent'];
// muted colours for the survey (one per business by default)
const SV_COLOURS = ['#AFC4D6', '#E6D3A3', '#E8C4B8', '#D9A9B6', '#C9B8D9', '#A9CFCB', '#B9C7B4', '#2B2B2B'];
// one main colour for every business (soft grey-blue); the panel still offers the others
const SV_DEFAULT_COLOUR = { cafe: '#AFC4D6', restaurant: '#AFC4D6', hotel: '#AFC4D6', salon: '#AFC4D6' };
const SV_LOOKS = { light: { color: '#AFC4D6', shape: 'pill', bg: 'light' }, warm: { color: '#E6D3A3', shape: 'round', bg: 'light' }, dark: { color: '#AFC4D6', shape: 'square', bg: 'dark' } };
// buttons the start screen can show besides "Take the survey"
const SV_START_BTNS = { menu: ['menu', T('survey.start.buttons').menu], instagram: ['instagram', T('survey.start.buttons').instagram], hours: ['clock', ''], book: ['book', ''] };
const SV_NEW_TITLE = { cafe: 'New on the menu', restaurant: 'New on the menu', hotel: 'New this season', salon: 'New this month' };
const SV_HOURS = { cafe: 'Open today · 7am – 6pm', restaurant: 'Open today · 12pm – 11pm', hotel: 'Reception · open 24 hours', salon: 'Open today · 9am – 8pm' };
const SV_LINK_NAMES = { review: 'Google review', tripadvisor: 'Tripadvisor review', instagram: 'Instagram', facebook: 'Facebook', x: 'X (Twitter)', menu: 'Menu', maps: 'Google Maps', book: 'Booking', whatsapp: 'WhatsApp' };
// the button text a guest sees for links the specialist's cases don't name
const SV_LINK_LABELS = { review: 'Leave a Google review', tripadvisor: 'Review us on Tripadvisor', facebook: 'Like us on Facebook', x: 'Follow us on X', whatsapp: 'Message us on WhatsApp' };
const SV_ICON = {
  instagram: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1.2" class="f"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M4 4l16 16M20 4L4 20"/></svg>',
  menu: '<svg viewBox="0 0 24 24"><path d="M6 3h12v18H6z"/><path d="M9 8h6M9 12h6M9 16h4"/></svg>',
  maps: '<svg viewBox="0 0 24 24"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
  book: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  whatsapp: '<svg viewBox="0 0 24 24"><path d="M4 20l1.5-4A8 8 0 1 1 9 19.5z"/></svg>',
  facebook: '<svg viewBox="0 0 24 24"><path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8z"/></svg>',
  tripadvisor: '<svg viewBox="0 0 24 24"><circle cx="7.5" cy="13" r="3.5"/><circle cx="16.5" cy="13" r="3.5"/><path d="M4 9.5c4.5-3 11.5-3 16 0"/><circle cx="7.5" cy="13" r="1" class="f"/><circle cx="16.5" cy="13" r="1" class="f"/></svg>',
  review: '<svg viewBox="0 0 24 24"><path d="M12 3l2.8 5.8 6.2.9-4.5 4.4 1 6.2L12 17.4l-5.5 2.9 1-6.2L3 9.7l6.2-.9z"/></svg>',
  tag: '<svg viewBox="0 0 24 24"><path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.3" class="f"/></svg>',
  info: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>',
  clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  go: '<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
};
// line faces for the 1–5 rating: the mouth goes from sad to happy
const svFace = i => `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5"/><circle cx="9" cy="10" r="1" class="f"/><circle cx="15" cy="10" r="1" class="f"/><path d="${['M8 16.5c2-2 6-2 8 0', 'M8.5 16c1.8-1 5.2-1 7 0', 'M8.5 15.5h7', 'M8.5 14.5c1.8 1.2 5.2 1.2 7 0', 'M8 14c2 2.5 6 2.5 8 0'][i]}"/></svg>`;
// the Next button says Skip (and looks quieter) until something is picked
const svNext = (root, picked) => { const b = $('[data-act="next"]', root); if (!b) return; b.textContent = picked ? SV_COPY['survey.nav'].next : SV_COPY['survey.nav'].skip; b.classList.toggle('sv__cta--skip', !picked); };
const svIcon = (name, html) => { const s = el('span.sv-ico'); s.innerHTML = html || SV_ICON[name] || ''; return s; };
function svInk(hex) {
  const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  return (r * 299 + g * 587 + b * 114) / 1000 > 160 ? '#1B1B1B' : '#FFFFFF';
}
// the words for one business, taken from the specialist's survey
function svWords(c) {
  const by = role => Object.values(c.steps).find(s => s.role === role);
  const opts = s => ((s && s.opts) || []).map(o => Array.isArray(o) ? o[0] : o);
  return { liked: opts(by('liked')), better: opts(c.steps.better || by('better')), wrong: opts(by('wrong')), staff: opts(by('staff')), asked: opts(by('asked')) };
}
// what each step gives the owner (shown beside the phone)
const SV_GAIN = T('gain');
const SV_NODES = ['start', 'found', 'rate', 'branch', 'detail', 'staff', 'nps', 'end'].map((k, i) => [k, T('flow.nodes')[i]]);
const SV_NODE_OF = { start: 'start', found: 'found', asked: 'found', rate: 'rate', liked: 'branch', better: 'branch', wrong: 'branch', more: 'detail', improve: 'detail', tell: 'detail', contact: 'detail', staff: 'staff', nps: 'nps', end: 'end' };

function makeSurvey(box) {
  const root = $('[data-survey]', box);
  if (!root || !SV_CASES.length) return;
  const bizEl = $('[data-sv-biz]', box), toast = $('[data-sv-toast]', box);
  const panel = $('[data-sv-settings]', box), owner = $('[data-sv-owner]', box), flowEl = $('[data-sv-flow]', box), gainEl = $('[data-sv-gain]', box);
  const set = { key: box.dataset.svCase || 'cafe', startBtns: new Set((box.dataset.svStart || 'menu instagram hours').split(' ')), staff: true, nps: true, color: null, shape: 'pill', bg: 'light',
    links: new Set(['instagram', 'menu', 'maps']), ends: new Set(['discount', 'dyk']) };
  const S = { path: [], ans: {} };
  const CASE = () => SV_CASES.find(c => c.key === set.key) || SV_CASES[0];
  const W = () => svWords(CASE());
  const cur = () => S.path[S.path.length - 1];
  const has = id => S.path.includes(id);
  const branch = () => { const r = S.ans.rate; return r == null || r >= 4 ? 'pos' : r === 3 ? 'mid' : 'neg'; };
  const btn = (spec, text, attrs) => el('button.' + spec, { text, attrs: { type: 'button', ...attrs } });
  const hold = () => { if (box.closest('#pilot-more')) { Car.auto = false; clearTimeout(Car.t); } };
  const first = () => 'start'; // a guest taps a button to begin anyway, so the start screen always shows
  const tail = () => set.nps ? 'nps' : 'end';
  const after = () => set.staff ? 'staff' : tail();
  function nextOf(id) {
    const v = S.ans[id];
    return ({
      start: 'found', found: v === SV_AI ? 'asked' : 'rate', asked: 'rate',
      rate: v >= 4 ? 'liked' : v === 3 ? 'better' : 'wrong',
      liked: 'more', more: after(), better: 'improve', improve: after(),
      wrong: 'tell', tell: 'contact', contact: tail(), staff: tail(), nps: 'end'
    })[id];
  }
  function reset() { S.path = [first()]; S.ans = {}; }
  function go(id) { S.path.push(id); draw('fwd'); if (id === 'end') report(); }
  function back() { if (S.path.length > 1) { S.path.pop(); draw('back'); } }
  function look() {
    let c = set.color || SV_DEFAULT_COLOUR[set.key] || '#2B2B2B';
    if (set.bg === 'dark' && c === '#2B2B2B') c = '#FFFFFF'; // ink would vanish on the dark background
    root.style.setProperty('--sv-acc', c);
    root.style.setProperty('--sv-acc-ink', svInk(c));
    root.dataset.shape = set.shape;
    root.dataset.bg = set.bg;
  }

  const Q = T('survey.questions'), NAV = T('survey.nav'), CT = T('survey.contact');

  function viewStart() {
    const c = CASE(), bookLabel = (c.links.find(([k]) => k === 'book') || [])[1] || 'Book a table';
    const extra = Object.keys(SV_START_BTNS).filter(k => k !== 'menu' && set.startBtns.has(k)).map(k => {
      const [icon, label] = SV_START_BTNS[k];
      const kids = [svIcon(icon), el('span', label || (k === 'hours' ? SV_HOURS[set.key] : bookLabel))];
      return k === 'hours' ? el('div.sv__pill.sv__pill--info', null, kids) : el('a.sv__pill', { attrs: { href: '#', 'data-act': 'link' } }, kids);
    });
    const news = set.startBtns.has('menu') ? el('div.sv__new-menu', null, [el('span.sv__k', SV_NEW_TITLE[set.key]), ...c.start.items.filter(i => i[2] === 'New').slice(0, 3).map(([n, p]) =>
      el('div.sv__mi', null, [el('span', null, [n, el('b.sv__new', 'New')]), el('span', String(p).split(' · ')[0])]))]) : null;
    return [
      el('h4.sv__q', { text: c.start.hi, attrs: { tabindex: '-1' } }),
      el('p.sv__hi', T('survey.start.sub')),
      news,
      extra.length ? el('div.sv__pills', null, extra) : null,
      el('div.sv__nav', null, [el('button.sv__go', { attrs: { type: 'button', 'data-act': 'next' } }, [el('span', T('survey.start.go')), svIcon('go')])])
    ];
  }
  function viewQuestion(id) {
    const a = S.ans[id], w = W(), out = [el('h4.sv__q', { text: Q[id], attrs: { tabindex: '-1' } })];
    let next = null;
    const chips = opts => { out.push(el('div.sv__chips', null, opts.map(v => btn('sv__chip', v, { 'data-pick': v, 'aria-pressed': String((a || []).includes(v)) })))); next = (a || []).length ? NAV.next : NAV.skip; };
    const text = ph => { const t = el('textarea.sv__text', { attrs: { rows: '3', placeholder: ph, 'aria-label': Q[id], 'data-text': '' } }); t.value = a || ''; out.push(t); next = (a || '').trim() ? NAV.next : NAV.skip; };
    if (id === 'found') out.push(el('div.sv__opts', null, svFound(set.key).map(o => btn('sv__opt', o, { 'data-choose': o, 'aria-pressed': String(a === o) }))));
    else if (id === 'asked') chips(w.asked);
    else if (id === 'rate') {
      out.push(el('div.sv__rate', null, SV_RATE.map((l, i) => { const b = btn('sv__r', '', { 'data-rate': i + 1, 'aria-label': (i + 1) + ' – ' + l, 'aria-pressed': String(a === i + 1) }); b.append(svIcon('', svFace(i)), el('b', String(i + 1))); return b; })),
        el('div.sv__ends', null, [el('span', T('survey.rateEnds')[0]), el('span', T('survey.rateEnds')[1])]));
    }
    else if (id === 'liked') chips(w.liked);
    else if (id === 'better') chips(w.better);
    else if (id === 'wrong') chips(w.wrong);
    else if (id === 'more' || id === 'improve') text(T('survey.placeholders').optional);
    else if (id === 'tell') text(T('survey.placeholders').tell);
    else if (id === 'contact') {
      out.push(el('div.sv__opts', null, [CT.yes, CT.no].map(o => btn('sv__opt', o, { 'data-choose': o, 'aria-pressed': String(a === o) }))));
      if (a === CT.yes) {
        const f = el('input.sv__field', { attrs: { type: 'text', placeholder: CT.placeholder, 'aria-label': CT.placeholder, 'data-contact': '' } });
        f.value = S.ans.reach || '';
        out.push(f);
        next = NAV.next;
      }
    } else if (id === 'staff') {
      out.push(el('div.sv__staff', null, w.staff.map(n => { const b = btn('sv__person', '', { 'data-choose': n, 'aria-pressed': String(a === n) }); b.append(el('span.sv__ava', n[0]), el('span', n)); return b; })));
      next = NAV.skip;
    } else if (id === 'nps') {
      out.push(el('div.sv__nps', null, Array.from({ length: 11 }, (_, i) => btn('sv__n', String(i), { 'data-nps': i, 'aria-pressed': String(a === i) }))),
        el('div.sv__ends', null, [el('span', T('survey.npsEnds')[0]), el('span', T('survey.npsEnds')[1])]));
    }
    out.push(el('div.sv__nav', null, [S.path.length > 1 ? btn('sv__back', '←', { 'data-act': 'back', 'aria-label': NAV.back }) : null, next ? btn('sv__cta' + (next === NAV.skip ? '.sv__cta--skip' : ''), next, { 'data-act': 'next' }) : null]));
    return out;
  }
  function viewEnd() {
    const c = CASE(), e = c.end[branch()], named = Object.fromEntries(c.links);
    const links = Object.keys(SV_LINK_NAMES).filter(k => set.links.has(k)).map(k => [k, named[k] || SV_LINK_LABELS[k] || SV_LINK_NAMES[k]]);
    const reviews = set.links.has('review') || set.links.has('tripadvisor');
    return [
      el('h4.sv__q', { text: e.title, attrs: { tabindex: '-1' } }),
      el('p.sv__hi', e.text),
      el('div.sv__links', null, links.map(([k, t]) =>
        el('a.sv__link', { attrs: { href: '#', 'data-act': 'link' } }, [el('span.sv__lt', null, [svIcon(k), t]), el('span', '↗')]))),
      reviews ? el('p.sv__small.sv__fair', 'Review links show for every guest, whatever they answered.') : null,
      set.ends.has('discount') ? el('div.sv__coupon', null, [svIcon('tag'), el('span', null, [el('span.sv__k', 'Thanks for your time'), el('b', c.discount.title), el('span', c.discount.note + ' · ' + c.discount.code)])]) : null,
      set.ends.has('dyk') ? el('div.sv__dyk', null, [svIcon('info'), el('span', c.didYouKnow)]) : null,
      el('div.sv__nav', null, [btn('sv__back', '←', { 'data-act': 'back', 'aria-label': NAV.back }), btn('sv__again', NAV.again, { 'data-act': 'again' })])
    ];
  }

  // beside the phone: what this step gives the owner, and the map of steps with the path taken
  function drawSide() {
    const id = cur();
    if (gainEl) {
      const [t, p, m] = SV_GAIN[id];
      gainEl.replaceChildren(el('div.svgain__in', null, [el('span.svgain__k', T('gain.label')), el('b.svgain__t', t), el('span.svgain__p', p), m ? el('span.svgain__m', m) : null]));
    }
    if (flowEl) {
      const node = SV_NODE_OF[id], seen = new Set(S.path.map(s => SV_NODE_OF[s]));
      const off = { staff: !set.staff, nps: !set.nps };
      const b = has('liked') ? 'pos' : has('better') ? 'mid' : has('wrong') ? 'neg' : null;
      flowEl.replaceChildren(el('ol.svflow__list', null, SV_NODES.map(([k, label]) => {
        const li = el('li.svflow__n' + (k === node ? '.is-now' : seen.has(k) ? '.is-done' : '') + (off[k] ? '.is-off' : ''), null, [el('span.svflow__dot'), el('span.svflow__l', label)]);
        if (k === 'branch') li.append(el('span.svflow__br', null, ['pos', 'mid', 'neg'].map((v, i) => el('span' + (b === v ? '.is-on' : ''), T('flow.branches')[i]))));
        if (k === 'detail' && branch() === 'neg' && has('contact')) li.querySelector('.svflow__l').textContent = T('flow.detailWithCallback');
        return li;
      })));
    }
  }
  // what the owner sees from this one answer
  function drawOwner() {
    if (!owner) return;
    if (cur() !== 'end') { owner.replaceChildren(); return; }
    const c = CASE(), b = branch(), picks = S.ans.liked || S.ans.better || S.ans.wrong || [], L = [], O = T('owner.labels');
    if (b === 'neg') L.push([O.alert, picks.length ? picks.join(', ') : '–']);
    if (S.ans.found) L.push([O.found, S.ans.found === SV_AI ? O.throughAI + ((S.ans.asked || []).length ? ' – “' + S.ans.asked[0] + '”' : '') : S.ans.found]);
    if (S.ans.rate) L.push([O.rating, S.ans.rate + ' of 5']);
    if (b === 'pos' && picks.length) L.push([O.liked, picks.join(', ')]);
    if (b === 'mid' && picks.length) L.push([O.better, picks.join(', ')]);
    const quote = S.ans.more || S.ans.improve || S.ans.tell;
    if (quote && quote.trim()) L.push([O.quote, '“' + quote.trim() + '”']);
    if (S.ans.contact) L.push([O.callback, S.ans.contact === CT.yes ? 'Yes' + (S.ans.reach ? ' – ' + S.ans.reach : '') : 'No']);
    if (S.ans.staff) L.push([O.praised, S.ans.staff]);
    if (S.ans.nps != null) L.push([O.nps, S.ans.nps + ' of 10 – ' + (S.ans.nps >= 9 ? 'likely to recommend you' : S.ans.nps >= 7 ? 'neutral' : 'unlikely to recommend you')]);
    const words = b === 'pos' ? picks.map(p => c.words[p]).filter(Boolean) : [];
    if (words.length) L.push([O.site, words.map(x => '“' + x + '”').join(', ')]);
    owner.replaceChildren(el('div.sv-owner__card', null, [
      el('span.sv-owner__k', T('owner.title')),
      ...L.map(([k, v]) => el('div.sv-owner__l', null, [el('span.sv-owner__lk', k), el('span', v)]))
    ]));
  }
  function report() {
    document.dispatchEvent(new CustomEvent('sv:answer', { detail: { key: set.key, branch: branch(), rate: S.ans.rate, nps: S.ans.nps, staff: S.ans.staff, found: S.ans.found, picks: S.ans.liked || S.ans.better || S.ans.wrong || [] } }));
  }

  function draw(dir) {
    const id = cur(), c = CASE(), focusIn = root.contains(document.activeElement);
    look();
    const order = SV_NODES.map(n => n[0]).filter(k => !(k === 'staff' && !set.staff) && !(k === 'nps' && !set.nps));
    const p = id === 'start' ? 0 : Math.max(0, Math.min(1, order.indexOf(SV_NODE_OF[id]) / (order.length - 1)));
    root.replaceChildren(...[
      el('div.sv__top', null, [el('span.sv__logo', c.logo), el('span.sv__brand', c.brand)]),
      id === 'start' ? null : el('div.sv__bar', null, [el('span', { style: { width: Math.round(p * 100) + '%' } })]),
      el('div.sv__view' + (dir === 'back' ? '.is-back' : ''), null, id === 'start' ? viewStart() : id === 'end' ? viewEnd() : viewQuestion(id))
    ].filter(Boolean));
    drawSide();
    drawOwner();
    if (focusIn && dir) ($('.sv__q', root) || $('button', root))?.focus({ preventScroll: true });
  }

  // the settings panel, in the order a survey is built
  function drawPanel() {
    if (!panel) return;
    const group = (n, title, kids) => el('div.svp__g', null, [el('span.svp__k', null, [el('b', n), title]), el('div.svp__row', null, kids)]);
    const opt = (label, on, attrs, icon) => { const b = btn('svp__o', '', { ...attrs, 'aria-pressed': String(on) }); if (icon) b.append(svIcon(icon)); b.append(label); return b; };
    const colour = set.color || SV_DEFAULT_COLOUR[set.key], G = T('panel.groups'), P = T('panel.options');
    const biz = SV_CASES.map(c => opt(c.label, c.key === set.key, { 'data-set': 'key', 'data-v': c.key }));
    if (bizEl) bizEl.replaceChildren(el('span.svbiz__k', G[0]), el('div.svbiz__row', null, biz));
    const more = el('details.svp__more', null, [el('summary', G[4]), el('div.svp__row', null, [...[['round', P.round], ['pill', P.pill], ['square', P.square]].map(([v, l]) => opt(l, set.shape === v, { 'data-set': 'shape', 'data-v': v })),
        ...[['light', P.light], ['dark', P.dark]].map(([v, l]) => opt(l, set.bg === v, { 'data-set': 'bg', 'data-v': v }))])]);
    more.open = !!set.moreOpen;
    more.addEventListener('toggle', () => { set.moreOpen = more.open; });
    panel.replaceChildren(
      ...(bizEl ? [] : [group('1', G[0], biz)]),
      group(bizEl ? '1' : '2', G[1], [
        ...[['menu', 'New on the menu', 'menu'], ['instagram', P.instagram, 'instagram'], ['hours', P.hours, 'clock'], ['book', P.booking, 'book']].map(([v, l, ic]) => opt(l, set.startBtns.has(v), { 'data-set': 'startBtns', 'data-v': v }, ic))]),
      group(bizEl ? '2' : '3', G[2], [opt(P.team, set.staff, { 'data-set': 'staff', 'data-v': '1' }), opt(P.nps, set.nps, { 'data-set': 'nps', 'data-v': '1' })]),
      group(bizEl ? '3' : '4', G[3], SV_COLOURS.map(x => { const b = btn('svp__sw', '', { 'data-set': 'color', 'data-v': x, 'aria-pressed': String(x === colour), 'aria-label': 'Colour ' + x }); b.style.setProperty('--c', x); return b; })),
      group(bizEl ? '4' : '6', G[5], [...Object.keys(SV_LINK_NAMES).map(k => opt(SV_LINK_NAMES[k], set.links.has(k), { 'data-set': 'links', 'data-v': k }, k)),
        opt(P.discount, set.ends.has('discount'), { 'data-set': 'ends', 'data-v': 'discount' }, 'tag'), opt(P.dyk, set.ends.has('dyk'), { 'data-set': 'ends', 'data-v': 'dyk' }, 'info')]),
      more
    );
  }
  // on a phone the settings sit below the survey: say so when a change can't be seen
  function nudge() {
    if (!toast) return;
    const r = root.getBoundingClientRect();
    if (r.bottom > 80 && r.top < innerHeight - 120) return;
    toast.hidden = false;
    clearTimeout(toast.t); toast.t = setTimeout(() => { toast.hidden = true; }, 3200);
  }
  toast?.addEventListener('click', () => { toast.hidden = true; root.closest('.svphone, .sv').scrollIntoView({ behavior: REDUCE ? 'auto' : 'smooth', block: 'center' }); });
  box.addEventListener('click', e => {
    if (!e.target.closest('[data-sv-settings], [data-sv-biz]')) return;
    const b = e.target.closest('[data-set]'); if (!b) return;
    const k = b.dataset.set, v = b.dataset.v;
    if (k === 'key') { set.key = v; set.color = null; reset(); document.dispatchEvent(new CustomEvent('sv:case', { detail: v })); }
    else if (k === 'links' || k === 'ends') set[k].has(v) ? set[k].delete(v) : set[k].add(v);
    else if (k === 'startBtns') { set.startBtns.has(v) ? set.startBtns.delete(v) : set.startBtns.add(v); if (cur() !== 'start') reset(); }
    else if (k === 'staff' || k === 'nps') { set[k] = !set[k]; if (!set[k] && has(k)) reset(); }
    else set[k] = v;
    drawPanel(); draw();
    $(`[data-set="${k}"][data-v="${v}"]`, box)?.focus({ preventScroll: true });
    nudge();
  });

  root.addEventListener('click', e => {
    const t = e.target.closest('button, a');
    if (!t || !root.contains(t)) return;
    hold();
    const id = cur(), d = t.dataset;
    const pick = (k, v, sel) => { S.ans[k] = v; $$(sel, root).forEach(o => o.setAttribute('aria-pressed', String(o === t))); setTimeout(() => go(nextOf(k)), 240); };
    if (d.act === 'link') { e.preventDefault(); return; }
    if (d.act === 'back') back();
    else if (d.act === 'again') { reset(); draw('fwd'); }
    else if (d.act === 'next') go(nextOf(id));
    else if (d.rate) pick(id, +d.rate, '.sv__r');
    else if (d.nps) pick(id, +d.nps, '.sv__n');
    else if (d.pick) {
      const arr = S.ans[id] = (S.ans[id] || []).slice(), k = arr.indexOf(d.pick);
      if (k < 0) arr.push(d.pick); else arr.splice(k, 1);
      t.setAttribute('aria-pressed', String(k < 0));
      svNext(root, arr.length);
    } else if (d.choose) {
      if (id === 'contact' && d.choose === CT.yes) { S.ans.contact = d.choose; draw(); $('[data-contact]', root)?.focus(); return; }
      pick(id, d.choose, '[data-choose]');
    }
  });
  root.addEventListener('input', e => {
    hold();
    const id = cur();
    if (e.target.matches('[data-text]')) { S.ans[id] = e.target.value; svNext(root, e.target.value.trim()); }
    if (e.target.matches('[data-contact]')) S.ans.reach = e.target.value;
  });
  $$('[data-sv-theme]', box).forEach(b => b.addEventListener('click', () => {
    hold();
    Object.assign(set, SV_LOOKS[b.dataset.svTheme]);
    $$('[data-sv-theme]', box).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    draw();
  }));
  reset();
  drawPanel();
  draw();
}

/* The owner's dashboard (surveys page): a made-up week or month, plain blocks, one line on why each matters.
   It follows the business picked above, and the visitor's own answer lands in it live. */
const SV_DD = T('dash.data');
const SV_PERIODS = {
  week: { label: T('dash.tabs')[0], answers: SV_DD.week.answers, rating: SV_DD.week.rating, mix: SV_DD.week.npsMixPromotersPassivesDetractors, ch: SV_DD.week.channelsPercent,
    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d, i) => [d, SV_DD.week.ratingByDay[i]]), k: 1 },
  month: { label: T('dash.tabs')[1], answers: SV_DD.month.answers, rating: SV_DD.month.rating, mix: SV_DD.month.npsMix, ch: SV_DD.month.channelsPercent,
    days: SV_DD.month.ratingByWeek.map((v, i) => ['Week ' + (i + 1), v]), k: SV_DD.month.answers / SV_DD.week.answers }
};
const SV_CH_NAMES = T('dash.channels');
// the specialist's counts were sized for 128 answers a week: scale them to the example's answers;
// guests pick more than one thing they liked, so mentions outnumber answers (x2.5)
const SV_SCALE = SV_DD.week.answers / 128 * 2.5;
function makeDashboard(dash) {
  const D = { key: dash.dataset.svCase || 'cafe', period: 'week', mine: [] };
  const CASE = () => SV_CASES.find(c => c.key === D.key) || SV_CASES[0];
  // every bar on one scale: share of the week's answers (so 3 mentions looks small next to 16)
  const bars = (rows, n) => el('div.db__bars', null, rows.map(([name, v, isNew]) => el('div.db__bar' + (isNew ? '.is-new' : ''), null, [
    el('span.db__bn', name), el('span.db__bt', null, [el('span', { style: { width: Math.max(3, Math.round(v / n * 100)) + '%' } })]), el('b', String(v))])));
  const block = (title, why, kids, cls = '') => el('div.db__card' + cls, null, [el('h4.db__h', title), ...kids, el('p.db__why', why)]);
  const DELTA = { week: ['▲ 0.1 vs last week', '▲ 4 vs last week', '▲ 12 vs last week', '▲ 1 pt vs last week'], month: ['▲ 0.1 vs last month', '▲ 2 vs last month', '▲ 41 vs last month', '▲ 1 pt vs last month'] };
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
  dash.addEventListener('click', e => { const b = e.target.closest('[data-period]'); if (b) { D.period = b.dataset.period; draw(); } });
  document.addEventListener('sv:case', e => { D.key = e.detail; D.mine = []; draw(); });
  document.addEventListener('sv:answer', e => { if (e.detail.key === D.key) { D.mine.push(e.detail); draw(); } });
  draw();
}
const Surveys = { init() { $$('[data-svdemo]').forEach(makeSurvey); $$('[data-svdash]').forEach(makeDashboard); } };

