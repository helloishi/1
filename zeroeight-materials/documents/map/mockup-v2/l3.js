// Detailed maps at about z15: landmark (Leicester Square), place (Kova Coffee), neighbourhood (Soho)
// v3: cells are off by default at z15+ on every L3 screen (Display can turn them on).
// Place dots never sit on a landmark plaque: they are pushed just clear of it.
// Lines and the neighbourhood edge are label obstacles (.lobst); every asked landmark in view gets a label.
const G = require('./geo.js');
const LM = require('./lm.js');
const ST = require('./streets.js');
const { proj, pathOf, smooth, plaque, placeMark, PSIZE, step, railPath, f1, esc } = G;

// landmarks we have not asked about yet (part of the 500), shown as 6 px rings from z12
const QUIET = [
  ['Leicester Square stn', -0.1281, 51.5113], ['Embankment', -0.1222, 51.5074], ['Holborn', -0.1200, 51.5174], ['Green Park', -0.1428, 51.5067],
  ['Temple', -0.1140, 51.5111], ['Garrick Theatre', -0.1275, 51.5097], ['Golden Jubilee Bridges', -0.1205, 51.5058], ['Savoy Theatre', -0.1205, 51.5101],
  ['Piccadilly Theatre', -0.1345, 51.5112], ['Charing Cross Theatre', -0.1235, 51.5084], ["St James's Square", -0.1352, 51.5074], ['Goodge Street', -0.1345, 51.5205],
  ['Golden Square', -0.1372, 51.5120], ['Carnaby Street', -0.1390, 51.5130], ['Gielgud Theatre', -0.1335, 51.5117], ['Sondheim Theatre', -0.1315, 51.5118],
  ['Liberty London', -0.1405, 51.5139], ['Bond Street', -0.1494, 51.5142], ['Hanover Square', -0.1432, 51.5137], ['Royal Academy', -0.1395, 51.5091],
  ['Somerset House (landmark)', -0.1168, 51.5106], ['Neal Street', -0.1250, 51.5150], ['Chinatown Gate', -0.1312, 51.5115], ['Noel Coward Theatre', -0.1272, 51.5108],
];
const LINES = [
  ['rail', [[-0.1245, 51.5080], [-0.1220, 51.5060], [-0.1190, 51.5045], [-0.1150, 51.5035], [-0.1100, 51.5030]]],
  ['underground', [[-0.1240, 51.5080], [-0.1281, 51.5113], [-0.1305, 51.5163], [-0.1330, 51.5280]]],
  ['underground', [[-0.1500, 51.5040], [-0.1428, 51.5067], [-0.1340, 51.5100], [-0.1281, 51.5113], [-0.1243, 51.5129], [-0.1200, 51.5174]]],
  ['underground', [[-0.1250, 51.4980], [-0.1250, 51.5010], [-0.1222, 51.5074], [-0.1140, 51.5111], [-0.1040, 51.5115]]],
  ['underground', [[-0.1560, 51.5150], [-0.1494, 51.5142], [-0.1415, 51.5152], [-0.1305, 51.5163], [-0.1200, 51.5174], [-0.1100, 51.5180]]],
  ['underground', [[-0.1440, 51.5230], [-0.1415, 51.5152], [-0.1347, 51.5099], [-0.1247, 51.5080], [-0.1222, 51.5074], [-0.1131, 51.5031]]],
  ['elizabeth', [[-0.1560, 51.5140], [-0.1494, 51.5136], [-0.1415, 51.5146], [-0.1305, 51.5158], [-0.1200, 51.5168], [-0.1050, 51.5185]]],
];

function streetLayer(P, op, out) {
  const g = [];
  const st = (list, wd, col) => list.forEach(([n, pts]) => g.push(`<path d="${smooth(pts.map(P))}" fill="none" stroke="${col}" stroke-width="${wd}" stroke-linecap="round"/>`));
  st(ST.MINOR, 5.5, '#D6CCB8'); st(ST.MAJOR, 10.5, '#D2C8B4'); st(ST.MINOR, 4.5, 'var(--bg)'); st(ST.MAJOR, 9, 'var(--bg)');
  out.push(`<g opacity="${op}">${g.join('')}</g>`);
}
function streetLabels(P, idp, w, h) {
  const out = []; let li = 0;
  const lab = (list, size, prio) => list.forEach(([n, pts]) => {
    if (n === 'Long Acre East' || n === 'Charlotte Pl') return;
    let pp = pts.map(P); if (pp[0][0] > pp[pp.length - 1][0]) pp = pp.reverse();
    const len = pp.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pp[i][0], p[1] - pp[i][1]), 0);
    if (len < n.length * size * 0.6 + 10) return;
    const mid = pp[Math.floor(pp.length / 2)]; if (mid[0] < -50 || mid[0] > w + 50 || mid[1] < -50 || mid[1] > 2000) return;
    const id = idp + 's' + (li++);
    out.push(`<path id="${id}" d="${smooth(pp)}" fill="none"/><text class="slabel lbl" data-prio="${prio}" data-pad="1" font-size="${size}" dy="3.5"><textPath href="#${id}" startOffset="50%" text-anchor="middle">${esc(n)}</textPath></text>`);
  });
  lab(ST.MAJOR, 11, 50); lab(ST.MINOR, 10, 52);
  return out.join('');
}
const r1 = v => +f1(v);
// 8 candidate positions around a marker of half-size o (right, left, above, below, then diagonals)
const around = (x, y, o, dy = 4) => JSON.stringify([
  [x + o, y + dy, 'start'], [x - o, y + dy, 'end'], [x, y - o - 3, 'middle'], [x, y + o + 11, 'middle'],
  [x + o, y + dy - 6, 'start'], [x + o, y + dy + 6, 'start'], [x - o, y + dy - 6, 'end'], [x - o, y + dy + 6, 'end'],
  [x + o - 2, y - o + 1, 'start'], [x - o + 2, y - o + 1, 'end'], [x + o - 2, y + o + 8, 'start'], [x - o + 2, y + o + 8, 'end'],
  [x + o, y + dy - 11, 'start'], [x + o, y + dy + 11, 'start'], [x - o, y + dy - 11, 'end'], [x - o, y + dy + 11, 'end'],
  [x + o + 8, y + dy, 'start'], [x - o - 8, y + dy, 'end'], [x, y - o - 11, 'middle'], [x, y + o + 19, 'middle'],
].map(a => a.map(v => typeof v === 'number' ? r1(v) : v)));

// long names also get a two-line form (above, below, right, left), used only where one line does not fit
function split(name) {
  const sp = [...name.matchAll(/ /g)].map(m => m.index); if (!sp.length || name.length < 11) return null;
  const i = sp.reduce((b, v) => Math.abs(v - name.length / 2) < Math.abs(b - name.length / 2) ? v : b);
  return [name.slice(0, i), name.slice(i + 1)];
}
const withTwo = (cands, name, x, y, o) => { const ab = split(name); if (!ab) return [cands, '']; const c = JSON.parse(cands).concat([[x, y - o - 16, 'middle', 2], [x, y + o + 11, 'middle', 2], [x + o, y - 2, 'start', 2], [x - o, y - 2, 'end', 2], [x + o - 4, y + o + 14, 'start', 2], [x - o + 4, y + o + 14, 'end', 2], [x + o - 4, y - o - 18, 'start', 2], [x - o + 4, y - o - 18, 'end', 2], [x + o - 6, y + o + 21, 'start', 2], [x - o + 6, y + o + 21, 'end', 2], [x, y + o + 18, 'middle', 2]].map(a => a.map((v, i) => i < 2 ? r1(v) : v))); return [JSON.stringify(c), ` data-l2='${JSON.stringify(ab).replace(/'/g, '&#39;')}'`]; };
// push markers clear of plaques (and of each other)
function displace(items, obst) {
  const placed = [];
  items.forEach(it => {
    for (let iter = 0; iter < 12; iter++) {
      let moved = false;
      for (const o of obst) {
        const need = o.half + it.r + 2;
        const dx = it.x - o.x, dy = it.y - o.y;
        if (Math.abs(dx) < need && Math.abs(dy) < need) {
          let ux = dx, uy = dy; const d = Math.hypot(ux, uy); if (d < 0.5) { ux = it.bx || 1; uy = it.by || 0; } else { ux /= d; uy /= d; }
          // smallest step along (ux,uy) that clears the box
          const tx = Math.abs(ux) > 1e-3 ? (need - Math.abs(dx)) / Math.abs(ux) : 1e9, ty = Math.abs(uy) > 1e-3 ? (need - Math.abs(dy)) / Math.abs(uy) : 1e9;
          const t = Math.min(tx, ty) + 0.5; it.x += ux * t; it.y += uy * t; moved = true; it.moved = true;
        }
      }
      for (const p of placed) {
        const d = Math.hypot(it.x - p.x, it.y - p.y), need = it.r + p.r + 1.5;
        if (d < need) { const ux = d < 0.5 ? 1 : (it.x - p.x) / d, uy = d < 0.5 ? 0 : (it.y - p.y) / d; it.x = p.x + ux * need; it.y = p.y + uy * need; moved = true; it.moved = true; }
      }
      if (!moved) break;
    }
    placed.push(it);
  });
  return items;
}

let CELLS9 = null;
function detailMap({ mode, w = 1376, h = 1900, vw = 896, vh = 744, k = 37400, center, cx = 448, cy = 340, idp = 'd', hover = null, from = null, cells = false }) {
  const P = proj(center[0], center[1], k, cx, cy);
  const kmPx = k / 111.2;
  const inView = (x, y, m = 0) => x > -m && x < vw + m && y > -m && y < vh + m;
  const out = [];
  out.push(`<defs>${G.hatchDef(idp + 'h', 6)}</defs>`);
  out.push(`<rect width="${w}" height="${h}" fill="#E9E1D0"/>`);
  ST.GREEN.forEach(([n, pts, t]) => out.push(`<path d="${pathOf(pts.map(P), true)}" fill="${t === 'park' ? 'var(--park)' : '#F3EEE3'}" stroke="${t === 'park' ? '#D6D3BD' : 'none'}" stroke-width="0.5"/>`));
  const lake = P([-0.1355, 51.5030]);
  out.push(`<ellipse cx="${f1(lake[0])}" cy="${f1(lake[1])}" rx="${f1(0.0045 * k * G.COS)}" ry="${f1(0.0006 * k)}" fill="var(--water)" transform="rotate(-8 ${f1(lake[0])} ${f1(lake[1])})"/>`);
  const rw = 0.23 * kmPx; const rd = smooth(ST.RIVER.map(P));
  out.push(`<path d="${rd}" fill="none" stroke="#9FB3B9" stroke-width="${f1(rw + 1.2)}"/><path d="${rd}" fill="none" stroke="var(--water)" stroke-width="${f1(rw)}"/>`);
  streetLayer(P, mode === 'hood' ? 1 : 0.7, out);
  LINES.forEach(([kind, pts]) => out.push(railPath(smooth(pts.map(P)), kind, 1.1, mode === 'hood' ? 0.8 : 0.55)));

  if (cells) {
    const C = require('./cells.js');
    CELLS9 = CELLS9 || C.model(0.174, 6000, 12, 0.6, 0.7);
    CELLS9.forEach(c => {
      const ctr = P(c.centre); if (!inView(ctr[0], ctr[1], 80)) return;
      const pts = c.corners.map(P).map(p => [ctr[0] + (p[0] - ctr[0]) * 0.97, ctr[1] + (p[1] - ctr[1]) * 0.97]);
      const fill = c.empty ? '#FFFDF8' : c.hatch ? `url(#${idp}h)` : C.HEAT[c.cls - 1];
      out.push(`<path d="${pathOf(pts, true)}" fill="${fill}" fill-opacity="${c.empty ? 0.35 : 0.5}" class="data cell"/>`);
    });
  }
  const lbl = [];
  lbl.push(streetLabels(P, idp, vw, vh));
  const wl = P([-0.1185, 51.5052]);
  lbl.push(`<text x="${f1(wl[0])}" y="${f1(wl[1])}" class="wlabel" transform="rotate(-58 ${f1(wl[0])} ${f1(wl[1])})">River Thames</text>`);

  // selected neighbourhood outline (18.11.2): solid 2 px #4A413A, fill 6 %; the edge is a label obstacle
  if (mode === 'hood') {
    const poly = LM.SOHO.map(P);
    out.push(`<path d="${pathOf(poly, true)}" fill="#4A413A" fill-opacity="0.06" stroke="#4A413A" stroke-width="2" stroke-linejoin="round" class="lobst"/>`);
  }
  const LSp = P(LM.LS);
  if (mode === 'landmark') {
    [[0.5, '≈ 6 min walk · 500 m'], [1, '≈ 12 min walk · 1 km']].forEach(([d, t]) => {
      const r = d * kmPx;
      out.push(`<circle cx="${f1(LSp[0])}" cy="${f1(LSp[1])}" r="${f1(r)}" fill="none" stroke="#6B655B" stroke-width="1" stroke-dasharray="4 3" opacity="0.8"/>`);
      const cands = [-0.62, 0.62, -2.5, 2.5, -1.2, 1.2].map(a0 => { const a = -Math.PI / 2 + a0; return [r1(LSp[0] + r * Math.cos(a)), r1(LSp[1] + r * Math.sin(a) + 4), 'middle']; });
      lbl.push(`<text x="${cands[0][0]}" y="${cands[0][1]}" text-anchor="middle" class="rlabel lbl" data-prio="30" data-c='${JSON.stringify(cands)}'>${t}</text>`);
    });
  }

  // ---- markers: plaques of asked landmarks, quiet rings, place dots (displaced off plaques)
  const fromNames = from ? from.landmarks.map(a => a[0]) : [];
  const plaques = [];
  LM.LANDMARKS.forEach((l, i) => {
    const [x, y] = P(l.ll); if (!inView(x, y, 20)) return;
    if (mode === 'landmark' && l.name === 'Leicester Square') return;
    plaques.push({ l, i, x, y, half: 13 });
  });
  const quietPx = QUIET.map(([n, lo, la]) => { const [x, y] = P([lo, la]); return { x, y, half: 4.5 }; });
  const obst = plaques.concat(mode === 'landmark' ? [{ x: LSp[0], y: LSp[1], half: 15 }] : []).concat(quietPx);

  let dots = [];
  if (mode === 'landmark' || mode === 'place') {
    LM.PLACES.filter(p => p.ll).forEach(p => { const [x, y] = P(p.ll); const d = PSIZE[step(p.named, 48)]; const ap = p.prec !== 'exact'; const v = Math.hypot(x - cx, y - cy) || 1; dots.push({ p, x, y, d, ap, r: d / 2 + (ap ? 3 : 0), bx: (x - cx) / v, by: (y - cy) / v }); });
    dots.sort((a, b) => b.p.named - a.p.named);
  } else if (mode === 'hood') {
    const soho = [];
    LM.PLACES.filter(p => p.ll).forEach(p => { const t = LM.SOHO_TOTALS[p.name]; soho.push({ name: p.name, type: p.type, ll: p.ll, ans: t ? t[0] : null, approx: p.prec !== 'exact' }); });
    LM.SOHO_EXTRA.forEach(e => soho.push({ name: e[0], type: e[1], ll: [e[2], e[3]], ans: e[4], approx: false }));
    const sz = a => a == null ? 6 : a <= 1 ? 6 : a < 10 ? 9 : a < 25 ? 13 : 18;
    soho.sort((a, b) => (b.ans || 0) - (a.ans || 0));
    soho.forEach(s => { const [x, y] = P(s.ll); const d = sz(s.ans); dots.push({ s, x, y, d, ap: s.approx, r: d / 2 + (s.approx ? 3 : 0) }); });
  }
  dots = displace(dots.filter(o => inView(o.x, o.y, 30)), obst);
  const movedDots = dots.filter(o => o.moved).length;

  // lines (label obstacles)
  if (mode === 'landmark') {
    dots.filter(o => o.p.n <= 5).forEach(o => out.push(`<line x1="${f1(LSp[0])}" y1="${f1(LSp[1])}" x2="${f1(o.x)}" y2="${f1(o.y)}" stroke="#6B655B" stroke-opacity="0.4" stroke-width="1.2" class="lobst" data-lid="${idp}sel"/>`));
    if (hover) { const o = dots.find(o => o.p.name === hover); out.push(`<line x1="${f1(LSp[0])}" y1="${f1(LSp[1])}" x2="${f1(o.x)}" y2="${f1(o.y)}" stroke="#1A1A1A" stroke-width="2" class="lobst" data-lid="${idp}sel"/>`); }
  }
  let selDot = null;
  if (mode === 'place' && from) {
    selDot = dots.find(o => o.p.name === 'Kova Coffee');
    from.landmarks.forEach(([name, n, of]) => { const pl = plaques.find(q => q.l.name === name); out.push(`<line x1="${f1(pl.x)}" y1="${f1(pl.y)}" x2="${f1(selDot.x)}" y2="${f1(selDot.y)}" stroke="#1A1A1A" stroke-opacity="0.75" stroke-width="${[1, 1.5, 2.5, 3.5][step(n, of)]}" class="lobst" data-lid="${idp}L${pl.i} ${idp}P1"/>`); });
  }
  quietPx.forEach(q => out.push(G.quietRing(q.x, q.y, 0.45)));
  plaques.forEach(q => {
    const hot = mode === 'hood' ? true : fromNames.includes(q.l.name);
    out.push(plaque(q.x, q.y, { kind: q.l.type, earlier: q.l.earlier, dim: hot ? 0 : 0.55, id: idp + 'L' + q.i }).replace(' opacity="0"', ''));
  });
  // landmark labels: every asked landmark in view is labelled (data-must lets the shoot script report misses)
  let lmPrio = 2;  // 2..8.9: landmark labels go first after the selected label
  plaques.slice().sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy)).forEach(q => {
    if (!inView(q.x, q.y)) return;
    if (mode === 'landmark' && LM.PLACES.some(p => p.name === q.l.name)) return; // the place label names it
    const hot = mode === 'hood' ? true : fromNames.includes(q.l.name);
    const [cc, l2] = withTwo(around(q.x, q.y, 13), q.l.name, q.x, q.y, 13);
    lbl.push(`<text x="${r1(q.x + 13)}" y="${r1(q.y + 4)}" class="llabel lbl"${hot || mode === 'landmark' ? '' : ' opacity="0.8"'} data-prio="${(lmPrio += 0.1).toFixed(1)}" data-must="1" data-own="${idp}L${q.i} line${idp}L${q.i}" data-c='${cc}'${l2}>${esc(q.l.name)}</text>`);
  });

  let vis = 0;
  if (mode === 'landmark' || mode === 'place') {
    dots.forEach(o => {
      const { p, x, y, d } = o; if (!inView(x, y, 10)) return; vis++;
      const sel = mode === 'place' && p.name === 'Kova Coffee';
      const dim = mode === 'place' ? (sel ? 0 : 0.28) : 0;
      out.push(placeMark(x, y, p.type, d, { approx: o.ap, dim: dim || null, noObst: !!dim, selected: sel || (mode === 'landmark' && p.name === hover), id: idp + 'P' + p.n }));
    });
    dots.forEach(o => {
      const { p, x, y } = o; if (!inView(x, y)) return;
      if (mode === 'place' && p.name !== 'Kova Coffee') return;
      const top = p.n <= 5 || mode === 'place';
      const txt = mode === 'place' ? p.name : top ? `${p.n} ${p.name}` : `${p.n}`;
      const oo = o.r + (o.p.name === hover || mode === 'place' ? 6 : 3);
      const cls = mode === 'place' ? 'sellabel' : 'pl' + (top ? ' top' : '');
      const [cc, l2] = top && mode !== 'place' ? withTwo(around(x, y, oo), txt, x, y, oo) : [around(x, y, oo), ''];
      lbl.push(`<text x="${r1(x + oo)}" y="${r1(y + 4)}" class="${cls} lbl" data-prio="${mode === 'place' ? 0 : top ? 1 + p.n / 10 : 40 + p.n / 10}" data-own="${idp}P${p.n} line${idp}P${p.n}" data-c='${cc}'${l2}${top ? ' data-must="1"' : ' data-pad="7"'}${mode === 'place' ? ' data-force="1"' : ''}>${esc(txt)}</text>`);
    });
  }
  if (mode === 'hood') {
    dots.forEach((o, i) => {
      const { s, x, y, d } = o; if (!inView(x, y, 10)) return;
      const inS = s.ans != null; if (inS) vis++;
      out.push(placeMark(x, y, s.type, d, { approx: o.ap, dim: inS ? null : 0.3, noObst: !inS, id: idp + 'S' + i }));
      if (inS && i < 5) { const [cc, l2] = withTwo(around(x, y, o.r + 3), s.name, x, y, o.r + 3); lbl.push(`<text x="${r1(x + o.r + 3)}" y="${r1(y + 4)}" class="pl top lbl" data-prio="${20 + i}" data-must="1" data-own="${idp}S${i}" data-c='${cc}'${l2}>${esc(s.name)}</text>`); }
    });
  }
  // selected landmark on top
  if (mode === 'landmark') {
    out.push(plaque(LSp[0], LSp[1], { kind: 'square', size: 20, selected: true, id: idp + 'sel' }));
    lbl.push(`<text x="${r1(LSp[0] + 19)}" y="${r1(LSp[1] + 5)}" class="sellabel lbl" data-prio="0" data-force="1" data-must="1" data-own="${idp}sel line${idp}sel" data-c='${around(LSp[0], LSp[1], 19, 5)}'>Leicester Square</text>`);
  }
  out.push(lbl.join(''));
  return { svg: `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" data-map data-vw="${vw}" data-vh="${vh}">${out.join('')}</svg>`, P, vis, kmPx, dots, plaques, movedDots };
}

module.exports = { detailMap };
