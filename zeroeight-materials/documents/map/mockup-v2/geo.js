// Geometry helpers + map SVG builders (v2)
const D = require('./data.js');
const LM = require('./lm.js');
const C = require('./cells.js');
const COS = LM.COS;

function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function proj(lonC, latC, k, cx, cy) { return ([lon, lat]) => [cx + (lon - lonC) * k * COS, cy - (lat - latC) * k]; }
const f1 = v => (Math.round(v * 10) / 10).toString();
function pathOf(pts, close) { return 'M' + pts.map(p => f1(p[0]) + ',' + f1(p[1])).join('L') + (close ? 'Z' : ''); }
function smooth(pts, close) {
  if (pts.length < 3) return pathOf(pts, close);
  const P = close ? [pts[pts.length - 1], ...pts, pts[0], pts[1]] : [pts[0], ...pts, pts[pts.length - 1]];
  let d = 'M' + f1(P[1][0]) + ',' + f1(P[1][1]);
  for (let i = 1; i < P.length - 2; i++) {
    const p0 = P[i - 1], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += 'C' + [c1, c2, p2].map(p => f1(p[0]) + ',' + f1(p[1])).join(' ');
  }
  return d + (close ? 'Z' : '');
}
function pip(pt, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if (((yi > pt[1]) !== (yj > pt[1])) && (pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi)) c = !c; } return c; }
function clipHalf(poly, a, b) {
  const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], n = [b[0] - a[0], b[1] - a[1]];
  const side = p => (p[0] - m[0]) * n[0] + (p[1] - m[1]) * n[1];
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const P = poly[i], Q = poly[(i + 1) % poly.length], sp = side(P), sq = side(Q);
    if (sp <= 0) out.push(P);
    if ((sp <= 0) !== (sq <= 0)) { const t = sp / (sp - sq); out.push([P[0] + t * (Q[0] - P[0]), P[1] + t * (Q[1] - P[1])]); }
  }
  return out;
}
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

// ---------- pictograms (white, 10px, centred at 0,0) ----------
function picto(kind, col = '#FFFDF8') {
  const s = `stroke="${col}" stroke-width="1.3" fill="none" stroke-linecap="square"`;
  switch (kind) {
    case 'station': return `<rect x="-3.6" y="-3.2" width="7.2" height="5.6" rx="1.3" ${s}/><line x1="-3.6" y1="-0.6" x2="3.6" y2="-0.6" ${s}/><line x1="-2" y1="3.8" x2="-3" y2="4.6" ${s}/><line x1="2" y1="3.8" x2="3" y2="4.6" ${s}/>`;
    case 'bridge': return `<path d="M-4.5,3V0.5Q0,-4.2 4.5,0.5V3" ${s}/><line x1="-5" y1="-2.5" x2="5" y2="-2.5" ${s}/>`;
    case 'square': return `<rect x="-4" y="-4" width="3.4" height="3.4" fill="${col}"/><rect x="0.6" y="-4" width="3.4" height="3.4" fill="${col}"/><rect x="-4" y="0.6" width="3.4" height="3.4" fill="${col}"/><rect x="0.6" y="0.6" width="3.4" height="3.4" fill="${col}"/>`;
    case 'museum': return `<path d="M-4.6,-1.6L0,-4.6L4.6,-1.6Z" fill="${col}"/><line x1="-3" y1="-0.5" x2="-3" y2="3" ${s}/><line x1="0" y1="-0.5" x2="0" y2="3" ${s}/><line x1="3" y1="-0.5" x2="3" y2="3" ${s}/><line x1="-4.6" y1="4" x2="4.6" y2="4" ${s}/>`;
    case 'theatre': return `<path d="M-4.2,4V-1Q0,-5.2 4.2,-1V4" ${s}/><path d="M-4.2,-1Q-1.5,1 -1.2,4M4.2,-1Q1.5,1 1.2,4" ${s}/>`;
    case 'market': return `<path d="M-4.6,-1.2L-3.4,-4H3.4L4.6,-1.2Z" fill="${col}"/><rect x="-3.6" y="-0.4" width="7.2" height="4.4" ${s}/>`;
    default: return `<circle r="2.2" fill="${col}"/>`;
  }
}
// Landmark plaque. opts: num, kind, size, selected, dim, earlier, id, cls
function plaque(x, y, o = {}) {
  const sz = o.size || 16, r = 3;
  const fill = o.earlier ? '#FFFDF8' : '#1A1A1A', fg = o.earlier ? '#6B655B' : '#FFFDF8';
  const inner = o.num != null
    ? `<text x="0" y="3.6" text-anchor="middle" font-size="${sz <= 14 ? 9 : 10}" font-weight="600" fill="${fg}" class="tn pq">${o.num}</text>`
    : `<g transform="scale(${sz / 16})">${picto(o.kind, fg)}</g>`;
  const ring = o.selected ? `<rect x="${-sz / 2 - 4}" y="${-sz / 2 - 4}" width="${sz + 8}" height="${sz + 8}" rx="${r + 3}" fill="#FFFDF8" stroke="#1A1A1A" stroke-width="1"/>` : '';
  const border = o.earlier ? ` stroke="#6B655B" stroke-width="1.5"` : '';
  const op = o.dim ? ` opacity="${o.dim}"` : '';
  return `<g transform="translate(${f1(x)},${f1(y)})"${op} class="${o.cls || 'obst data lmk'}"${o.id ? ` id="${o.id}"` : ''}>${ring}<rect x="${-sz / 2 - 1.5}" y="${-sz / 2 - 1.5}" width="${sz + 3}" height="${sz + 3}" rx="${r + 1}" fill="#FFFDF8"/><rect class="core" x="${o.earlier ? -sz / 2 + 0.75 : -sz / 2}" y="${o.earlier ? -sz / 2 + 0.75 : -sz / 2}" width="${o.earlier ? sz - 1.5 : sz}" height="${o.earlier ? sz - 1.5 : sz}" rx="${r}" fill="${fill}"${border}/>${inner}</g>`;
}
// Group of landmarks (L1): a round marker (landmarks are square), number only, see-through fill so cells show.
// A second thin ring says "several". Footprint = outer ring.
const groupW = n => Math.max(22, String(n).length * 7 + 11);
const grpR = n => groupW(n) / 2 + 3;
function groupPlaque(x, y, n, phone = false, id = '', cls = 'obst data grp lmk', scale = 1) {
  const r = groupW(n) / 2;
  return `<g transform="translate(${f1(x)},${f1(y)})${scale !== 1 ? ` scale(${scale})` : ''}" class="${cls}"${id ? ` id="${id}"` : ''}><circle r="${r + 2.5}" fill="#FFFDF8" fill-opacity="0.55" stroke="#1A1A1A" stroke-opacity="0.5" stroke-width="1"/><circle class="core" r="${r}" fill="#FFFDF8" fill-opacity="0.85" stroke="#1A1A1A" stroke-width="1.5"/><text x="0" y="4" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1A1A1A" class="tn pq">${n}</text></g>`;
}
function quiet(x, y, r = 1.5, col = '#C4BAA8') { return `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r}" fill="${col}" class="data"/>`; }
function quietRing(x, y, op = 1) { return `<circle cx="${f1(x)}" cy="${f1(y)}" r="3" fill="#FFFDF8" stroke="#7A7468" stroke-width="1" opacity="${op}"/>`; }

// place markers: i = independent circle, c = chain square (1 px larger), n = not sure (hollow circle)
const PSIZE = [6, 9, 13, 18];
function step(named, N = 48) { if (named <= 1) return 0; if (named < N / 10) return 1; if (named <= N / 4) return 2; return 3; }
function placeMark(x, y, type, d, o = {}) {
  const op = o.dim ? ` opacity="${o.dim}"` : '';
  let m = '';
  const dash = '#1A1A1A';
  if (type === 'c') {
    const s = d + 1;
    m = `<rect class="core" x="${f1(x - s / 2)}" y="${f1(y - s / 2)}" width="${f1(s)}" height="${f1(s)}" fill="var(--chain)" stroke="var(--surface)" stroke-width="1.5"/>`;
    if (o.approx) m += `<rect x="${f1(x - s / 2 - 3)}" y="${f1(y - s / 2 - 3)}" width="${f1(s + 6)}" height="${f1(s + 6)}" fill="none" stroke="${dash}" stroke-width="1.2" stroke-dasharray="2 2"/>`;
  } else if (type === 'i') {
    m = `<circle class="core" cx="${f1(x)}" cy="${f1(y)}" r="${d / 2}" fill="var(--independent)" stroke="var(--surface)" stroke-width="1.5"/>`;
    if (o.approx) m += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${d / 2 + 3}" fill="none" stroke="${dash}" stroke-width="1.2" stroke-dasharray="2 2"/>`;
  } else {
    m = `<circle cx="${f1(x)}" cy="${f1(y)}" r="${d / 2 + 0.75}" fill="var(--surface)"/><circle class="core" cx="${f1(x)}" cy="${f1(y)}" r="${Math.max(1.5, d / 2 - 0.75)}" fill="var(--surface)" stroke="var(--unknown)" stroke-width="1.5"/>`;
    if (o.approx) m += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${d / 2 + 3}" fill="none" stroke="${dash}" stroke-width="1.2" stroke-dasharray="2 2"/>`;
  }
  const sel = o.selected ? `<circle cx="${f1(x)}" cy="${f1(y)}" r="${d / 2 + 5}" fill="none" stroke="#1A1A1A" stroke-width="2"/>` : '';
  return `<g${op} class="${o.noObst ? 'data' : 'obst data pdot'}"${o.id ? ` id="${o.id}"` : ''}>${sel}${m}</g>`;
}

// ---------- rail styles (z12+) ----------
function railPath(d, kind, scale = 1, op = 1) {
  const c = '#A89E8D', o = op < 1 ? ` opacity="${op}"` : '';
  switch (kind) {
    case 'underground': return `<path d="${d}" fill="none" stroke="${c}" stroke-width="${1 * scale}"${o}/>`;
    case 'elizabeth': return `<path d="${d}" fill="none" stroke="${c}" stroke-width="${2 * scale}"${o}/>`;
    case 'overground': return `<g${o}><path d="${d}" fill="none" stroke="${c}" stroke-width="${3.2 * scale}"/><path d="${d}" fill="none" stroke="var(--bg)" stroke-width="${1.4 * scale}"/></g>`;
    case 'dlr': return `<path d="${d}" fill="none" stroke="${c}" stroke-width="${1 * scale}" stroke-dasharray="${3 * scale} ${2 * scale}"${o}/>`;
    case 'rail': return `<g${o}><path d="${d}" fill="none" stroke="${c}" stroke-width="${1 * scale}"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${4.5 * scale}" stroke-dasharray="${1 * scale} ${6 * scale}"/></g>`;
  }
}

// hatch pattern: 1 px, 45 deg, step 8 px (token --hatch)
const hatchDef = (id, step = 6) => `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${step}" height="${step}" patternTransform="rotate(45)"><rect width="${step}" height="${step}" fill="#FFFDF8"/><line x1="0" y1="0" x2="0" y2="${step}" stroke="#8F877A" stroke-width="1"/></pattern>`;

// ---------- clustering of plaques (L1) ----------
// Only landmarks asked in the period are grouped. Start here landmarks never join a group:
// their plaques and labels are fixed obstacles, and groups that would cover them move to the nearest free spot.
const ovl = (a, b, p = 2) => !(a[2] + p < b[0] || b[2] + p < a[0] || a[3] + p < b[1] || b[3] + p < a[1]);
function cluster(items, P, R, fixed = [], bounds = null) {
  const pts = items.map(l => ({ l, p: P(l.ll) })).sort((a, b) => (b.l.answers - a.l.answers));
  const used = new Set(); let groups = [];
  pts.forEach((a, i) => {
    if (used.has(i)) return; used.add(i);
    const mem = [a];
    pts.forEach((b, j) => { if (!used.has(j) && Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1]) <= R) { used.add(j); mem.push(b); } });
    groups.push({ mem, pos: null });
  });
  const cen = g => [g.mem.reduce((s, m) => s + m.p[0], 0) / g.mem.length, g.mem.reduce((s, m) => s + m.p[1], 0) / g.mem.length];
  const fp = (g, at) => { const c = at || g.pos || cen(g); if (g.mem.length === 1) return [c[0] - 10, c[1] - 10, c[0] + 10, c[1] + 10]; const r = grpR(g.mem.length); return [c[0] - r, c[1] - r, c[0] + r, c[1] + r]; };
  const inB = b => !bounds || (b[0] >= bounds[0] && b[1] >= bounds[1] && b[2] <= bounds[2] && b[3] <= bounds[3]);
  const freeAt = (g, at, others) => { const b = fp(g, at); return inB(b) && !fixed.some(f => ovl(b, f)) && !others.some(o => o !== g && ovl(b, fp(o))); };
  let guard = 0, changed = true;
  while (changed && guard++ < 300) {
    changed = false;
    // merge overlapping markers
    outer: for (let i = 0; i < groups.length; i++) for (let j = i + 1; j < groups.length; j++) {
      if (ovl(fp(groups[i]), fp(groups[j]))) { groups[i] = { mem: groups[i].mem.concat(groups[j].mem), pos: null }; groups.splice(j, 1); changed = true; break outer; }
    }
    if (changed) continue;
    // move markers off the fixed Start here plaques and labels
    for (const g of groups) {
      const c = g.pos || cen(g);
      if (!fixed.some(f => ovl(fp(g, c), f)) && inB(fp(g, c))) continue;
      let best = null;
      // nearest spot clear of the Start here plaques and labels; markers it then overlaps merge with it
      for (let r = 2; r <= 90 && !best; r += 2) for (let a = 0; a < 24 && !best; a++) { const t = a * Math.PI / 12; const at = [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)]; const b = fp(g, at); if (inB(b) && !fixed.some(f => ovl(b, f))) best = at; }
      g.pos = best || c; changed = true;
    }
  }
  return groups.map(g => ({ members: g.mem.map(m => m.l), c: g.pos || cen(g), moved: !!g.pos }));
}

// ---------- City map (L1, z9-11) ----------
let CELLS7 = null;
const SHORT = { "King's Cross St Pancras": "King's Cross" };
// start: [[name, side]] Start here landmarks with the side of their label; outer: other names in map/meta.label_l1
function cityMap({ w, h, vh, lonC, latC, k, cy, cx, phone = false, boroughLabels = true, idp = 'c', start = [], outer = [], R = 28, bounds = null }) {
  const P = proj(lonC, latC, k, cx ?? w / 2, cy ?? h / 2);
  const R0 = rng(11);
  const out = [];
  const outline = D.OUTLINE.map(P);
  out.push(`<defs>${hatchDef(idp + 'hatch', phone ? 4 : 6)}<clipPath id="${idp}lon"><path d="${pathOf(outline, true)}"/></clipPath></defs>`);
  out.push(`<rect width="${w}" height="${h}" fill="#EFE9DC"/>`);
  out.push(`<path d="${pathOf(outline, true)}" fill="var(--bg)" stroke="#BDB3A0" stroke-width="1"/>`);
  const cents = D.BOROUGHS.map(b => P([b[1], b[2]]));
  const cells = cents.map((c, i) => { let poly = outline.slice(); cents.forEach((o, j) => { if (i !== j) poly = clipHalf(poly, c, o); }); return poly; });
  cells.forEach(poly => { if (poly.length > 2) out.push(`<path d="${pathOf(poly, true)}" fill="none" stroke="var(--base-line)" stroke-width="0.6"/>`); });
  D.PARKS.forEach(([n, pts]) => out.push(`<path d="${smooth(pts.map(P), true)}" fill="var(--park)"/>`));
  D.AROADS.forEach(r => out.push(`<path d="${smooth(r.map(P))}" fill="none" stroke="#DCD3C2" stroke-width="0.5" clip-path="url(#${idp}lon)"/>`));
  const tw = phone ? 2.6 : 4.5; const td = smooth(D.THAMES.map(P));
  out.push(`<path d="${td}" fill="none" stroke="#9FB3B9" stroke-width="${tw + 1}" stroke-linecap="round"/><path d="${td}" fill="none" stroke="var(--water)" stroke-width="${tw}" stroke-linecap="round"/>`);
  D.LINES.forEach(([kind, st]) => out.push(`<path d="${smooth(st.map(s => P(D.S[s])))}" fill="none" stroke="#BDB3A0" stroke-opacity="0.6" stroke-width="0.75"/>`));
  // not asked yet: 500 quiet 3 px dots (below cells)
  const quietPts = []; const lmPx = LM.LANDMARKS.map(l => P(l.ll));
  const addQ = p => { if (!pip(p, outline)) return; if (lmPx.some(c => Math.hypot(c[0] - p[0], c[1] - p[1]) < (phone ? 3 : 5))) return; if (quietPts.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < (phone ? 2.4 : 3.6))) return; quietPts.push(p); };
  Object.values(D.S).forEach(s => addQ(P(s)));
  D.LINES.forEach(([kind, st]) => { for (let i = 0; i < st.length - 1; i++) { const a = D.S[st[i]], b = D.S[st[i + 1]]; const n = Math.max(1, Math.round(LM.km(a, b) / 1.6)); for (let t = 1; t < n; t++) addQ(P([a[0] + (b[0] - a[0]) * t / n, a[1] + (b[1] - a[1]) * t / n])); } });
  let guard = 0;
  while (quietPts.length < 500 && guard++ < 40000) { const u = R0(), v = R0(); const rr = Math.sqrt(-2 * Math.log(u + 1e-9)) * 0.085, th = 2 * Math.PI * v; addQ(P([-0.12 + rr * Math.cos(th) / COS * 0.9, 51.505 + rr * Math.sin(th) * 0.75])); }
  const nQuiet = Math.min(500, quietPts.length);
  quietPts.slice(0, 500).forEach(([x, y]) => out.push(quiet(x, y, phone ? 1.2 : 1.5)));
  // cells res 7 (each about 2.4 km across)
  CELLS7 = CELLS7 || C.model(1.22, 1500, 0.8, 0.8, 1.0);
  const tally = { solid: 0, hatch: 0, empty: 0, thinSolid: 0 };
  CELLS7.forEach(c => {
    const pts = c.corners.map(P); const ctr = P(c.centre);
    const sh = pts.map(p => [ctr[0] + (p[0] - ctr[0]) * 0.96, ctr[1] + (p[1] - ctr[1]) * 0.96]);
    let fill, extra = '';
    if (c.empty) { fill = '#FFFDF8'; extra = ' stroke="#D9CFBC" stroke-width="0.6"'; tally.empty++; }
    else if (c.hatch) { fill = `url(#${idp}hatch)`; extra = ' fill-opacity="0.75"'; tally.hatch++; }
    else { fill = C.HEAT[c.cls - 1]; extra = c.cls === 1 ? ' stroke="#CFC6B4" stroke-width="0.5"' : ''; tally.solid++; if (c.den < 24) tally.thinSolid++; }
    out.push(`<path d="${pathOf(sh, true)}" fill="${fill}"${extra} class="data cell"/>`);
  });
  // the Thames stays readable above the cells
  out.push(`<path d="${td}" fill="none" stroke="#FFFDF8" stroke-opacity="0.7" stroke-width="${phone ? 2.4 : 3.2}" stroke-linecap="round"/><path d="${td}" fill="none" stroke="#6F949E" stroke-width="${phone ? 1.2 : 1.5}" stroke-linecap="round"/>`);
  // fixed Start here plaques and their label boxes
  const fixed = []; const startL = [];
  const fs = phone ? 12 : 12.5, cw = phone ? 7.0 : 7.4;
  start.forEach(([name, side]) => {
    const l = LM.byName(name); const p = P(l.ll); const text = phone ? (SHORT[name] || name) : name;
    startL.push({ l, p, side, text });
  });
  // keep Start plaques apart (phone: King's Cross and Leicester Square are 13 px apart at z9)
  for (let i = 0; i < startL.length; i++) for (let j = 0; j < i; j++) { const a = startL[j], b = startL[i]; const d = Math.hypot(b.p[0] - a.p[0], b.p[1] - a.p[1]); if (d < 19) { const ux = (b.p[0] - a.p[0]) / (d || 1), uy = (b.p[1] - a.p[1]) / (d || 1); b.p = [a.p[0] + ux * 19, a.p[1] + uy * 19]; } }
  startL.forEach(s => {
    const [x, y] = s.p; const tw2 = s.text.length * cw + 4;
    fixed.push([x - 11, y - 11, x + 11, y + 11]);
    fixed.push(s.side === 'right' ? [x + 11, y - 9, x + 13 + tw2, y + 7] : [x - 13 - tw2, y - 9, x - 11, y + 7]);
  });
  const inPeriod = LM.IN_PERIOD.filter(l => !start.some(s => s[0] === l.name));
  const groups = cluster(inPeriod, P, R, fixed, bounds);
  const singles = groups.filter(g => g.members.length === 1);
  const multi = groups.filter(g => g.members.length > 1);
  const fpAll = groups.map(g => { const r = g.members.length === 1 ? 10 : grpR(g.members.length); return [g.c[0] - r, g.c[1] - r, g.c[0] + r, g.c[1] + r]; });
  // asked earlier: never grouped; drawn only where they do not collide (lower priority)
  const earlier = []; let earlierHidden = 0;
  LM.LANDMARKS.filter(l => l.earlier).forEach(l => {
    const [x0, y0] = P(l.ll); let hitAt = null;
    // may shift up to 10 px to find room; otherwise hidden at this zoom (shown again when zoomed in)
    for (let r = 0; r <= 10 && !hitAt; r += 2) for (let a = 0; a < (r ? 12 : 1) && !hitAt; a++) { const t = a * Math.PI / 6; const x = x0 + r * Math.cos(t), y = y0 + r * Math.sin(t); const b = [x - 10, y - 10, x + 10, y + 10]; if (!(fixed.some(f => ovl(b, f, 12)) || fpAll.some(f => ovl(b, f)) || earlier.some(e => ovl(b, e.b)) || (bounds && (b[0] < bounds[0] || b[1] < bounds[1] || b[2] > bounds[2] || b[3] > bounds[3])))) hitAt = [x, y, b]; }
    if (!hitAt) { earlierHidden++; return; }
    earlier.push({ l, x: hitAt[0], y: hitAt[1], b: hitAt[2] });
  });
  earlier.forEach(e => out.push(plaque(e.x, e.y, { num: e.l.last, earlier: true, size: 16, id: idp + 'e' + LM.LANDMARKS.indexOf(e.l) })));
  singles.sort((a, b) => a.c[1] - b.c[1]).forEach(g => { const l = g.members[0]; out.push(plaque(g.c[0], g.c[1], { num: l.last, size: 16, id: idp + 'p' + LM.LANDMARKS.indexOf(l) })); });
  multi.forEach((g, i) => out.push(groupPlaque(g.c[0], g.c[1], g.members.length, phone, idp + 'g' + i)));
  startL.forEach(s => out.push(plaque(s.p[0], s.p[1], { num: s.l.last, size: 16, id: idp + 'p' + LM.LANDMARKS.indexOf(s.l) })));
  // labels (collision handled in the page)
  const lbl = [];
  if (boroughLabels) {
    const central = ['City of London', 'Westminster', 'Camden', 'Islington', 'Southwark', 'Lambeth', 'Tower Hamlets', 'Kensington and Chelsea', 'Hackney', 'Hammersmith and Fulham', 'Wandsworth'];
    D.BOROUGHS.forEach(([n, lo, la], bi) => {
      if (central.includes(n)) return;
      const [x, y] = P([lo, la]);
      const words = n.toUpperCase().split(' ');
      const lines = words.length > 2 ? [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')] : [words.join(' ')];
      lines.forEach((l, i) => lbl.push(`<text x="${f1(x)}" y="${f1(y + i * 13 - (lines.length - 1) * 6)}" text-anchor="middle" class="blabel lbl" data-prio="60" data-pad="5" data-grp="b${bi}">${l}</text>`));
    });
  }
  const side = (x, y, sd, off = 13) => sd === 'right' ? [+f1(x + off), +f1(y + 4.5), 'start'] : [+f1(x - off), +f1(y + 4.5), 'end'];
  startL.forEach((s, i) => {
    const id = idp + 'p' + LM.LANDMARKS.indexOf(s.l); const [x, y] = s.p;
    const c = [side(x, y, s.side), side(x, y, s.side === 'right' ? 'left' : 'right')];
    lbl.push(`<text x="${c[0][0]}" y="${c[0][1]}" class="llabel start lbl" data-prio="${1 + i}" data-force="1" data-must="1" data-own="${id}" data-c='${JSON.stringify(c)}'>${esc(s.text)}</text>`);
  });
  outer.forEach((name, i) => {
    const g = singles.find(s => s.members[0].name === name); if (!g) return;
    const [x, y] = g.c; const id = idp + 'p' + LM.LANDMARKS.indexOf(g.members[0]);
    const c = [side(x, y, 'right'), side(x, y, 'left')];
    lbl.push(`<text x="${c[0][0]}" y="${c[0][1]}" class="llabel lbl" data-prio="${5 + i}" data-must="1" data-own="${id}" data-c='${JSON.stringify(c)}'>${esc(phone ? (SHORT[name] || name) : name)}</text>`);
  });
  out.push(lbl.join(''));
  const inGroups = multi.reduce((s, g) => s + g.members.length, 0);
  return { svg: `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" data-map${vh ? ` data-vh="${vh}"` : ''}>${out.join('')}</svg>`, P, quiet: nQuiet, cells: CELLS7.length, tally, groups: multi.map(g => g.members.length + (g.moved ? '*' : '')), singles: singles.length + startL.length, inGroups, earlierShown: earlier.length, earlierHidden };
}

module.exports = { rng, proj, pathOf, smooth, pip, plaque, groupPlaque, groupW, SHORT, ovl, quiet, quietRing, placeMark, PSIZE, step, railPath, cityMap, picto, f1, COS, hatchDef, esc };
