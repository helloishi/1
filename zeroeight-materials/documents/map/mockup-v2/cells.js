// Synthetic "Where AI points" cells (H3-like flat-top hexagons in km space).
// Share of nearby answers = answers from landmarks within 2 km that name a place in the cell / all answers of those landmarks.
const LM = require('./lm.js');
const O = [-0.1275, 51.5072];
const SQ3 = Math.sqrt(3);
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function hash(str) { let h = 2166136261; for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
const toKm = ll => [(ll[0] - O[0]) * LM.KM_LON, (ll[1] - O[1]) * LM.KM_LAT];
const fromKm = ([x, y]) => [O[0] + x / LM.KM_LON, O[1] + y / LM.KM_LAT];
function hexOf([x, y], e) {
  const q = (2 / 3 * x) / e, r = (-1 / 3 * x + SQ3 / 3 * y) / e, s = -q - r;
  let rq = Math.round(q), rr = Math.round(r), rs = Math.round(s);
  const dq = Math.abs(rq - q), dr = Math.abs(rr - r), ds = Math.abs(rs - s);
  if (dq > dr && dq > ds) rq = -rr - rs; else if (dr > ds) rr = -rq - rs;
  return [rq, rr];
}
const hexCenter = (q, r, e) => [e * 1.5 * q, e * SQ3 * (r + q / 2)];
function hexCorners(q, r, e) { const [x, y] = hexCenter(q, r, e); const out = []; for (let a = 0; a < 6; a++) { const t = Math.PI / 3 * a; out.push(fromKm([x + e * Math.cos(t), y + e * Math.sin(t)])); } return out; }
function gauss(R) { const u = R() || 1e-9, v = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }

const ATTR = [[[-0.1300, 51.5128], 0.45], [[-0.0906, 51.5055], 0.2], [[-0.0780, 51.5245], 0.15], [[-0.1150, 51.5068], 0.2]];

function model(e, nSamples = 1500, kExp = 2.2, medC = 0.55, medR = 0.7) {
  const cells = new Map();
  const get = (q, r) => { const k = q + ',' + r; let c = cells.get(k); if (!c) { c = { q, r, mentions: 0, lm: [] }; cells.set(k, c); } return c; };
  const lms = LM.IN_PERIOD;
  lms.forEach((l, li) => {
    const R = rng(hash(l.name) ^ Math.round(e * 1000));
    const central = l.group === 'start';
    const med = central ? medC : medR;
    const base = toKm(l.ll);
    const cnt = new Map();
    for (let s = 0; s < nSamples; s++) {
      let p;
      if (R() < (central ? 0.16 : 0.04)) {
        let u = R(), a = ATTR[0]; for (const at of ATTR) { if (u < at[1]) { a = at; break; } u -= at[1]; }
        const ak = toKm(a[0]); p = [ak[0] + gauss(R) * 0.3, ak[1] + gauss(R) * 0.3];
      } else {
        const d = med * Math.exp(0.6 * gauss(R)), th = 2 * Math.PI * R();
        p = [base[0] + d * Math.sin(th), base[1] + d * Math.cos(th)];
      }
      const [q, r] = hexOf(p, e); const k = q + ',' + r; cnt.set(k, (cnt.get(k) || 0) + 1);
    }
    cnt.forEach((n, k) => { const [q, r] = k.split(',').map(Number); const c = get(q, r); const P = n / nSamples; c.mentions += l.answers * 5 * 0.95 * P; c.lm.push([li, P]); });
    // make sure every cell within 2 km exists ("asked, nothing named")
    const [q0, r0] = hexOf(base, e); const span = Math.ceil(2.2 / e) + 1;
    for (let dq = -span; dq <= span; dq++) for (let dr = -span; dr <= span; dr++) { const [x, y] = hexCenter(q0 + dq, r0 + dr, e); if (Math.hypot(x - base[0], y - base[1]) <= 2) get(q0 + dq, r0 + dr); }
  });
  const lmKm = lms.map(l => toKm(l.ll));
  cells.forEach(c => {
    const ctr = hexCenter(c.q, c.r, e);
    const near = []; lms.forEach((l, li) => { if (Math.hypot(lmKm[li][0] - ctr[0], lmKm[li][1] - ctr[1]) <= 2) near.push(li); });
    const den = near.reduce((s, li) => s + lms[li].answers, 0);
    const Pm = new Map(c.lm);
    const num = near.reduce((s, li) => s + lms[li].answers * (1 - Math.pow(1 - (Pm.get(li) || 0), kExp)), 0);
    c.share = den ? num / den : null; c.den = den;
    c.cls = c.share == null ? null : c.share < 0.05 ? 1 : c.share < 0.1 ? 2 : c.share < 0.2 ? 3 : c.share < 1 / 3 ? 4 : 5;
    // Kirill's noise rule (n >= 24): too few nearby answers or too few mentions -> hatched, no shade
    c.hatch = c.mentions >= 1 && (c.mentions < 12 || c.den < 24);
    c.empty = c.mentions < 1;
    c.corners = hexCorners(c.q, c.r, e);
    c.centre = fromKm(ctr);
  });
  return [...cells.values()].filter(c => c.share != null);
}
const HEAT = ['#E6E1D6', '#CDC5B6', '#A9A08F', '#7F776A', '#544E45'];
module.exports = { model, HEAT, hexOf, hexCenter, toKm, fromKm };

if (require.main === module) {
  const args = process.argv.slice(2).map(Number);
  for (const e of [args[0] || 1.22]) {
    const t = Date.now(); const cs = model(e, e > 1 ? 1500 : 6000, args[1], args[2], args[3]);
    const h = [0, 0, 0, 0, 0, 0], hh = { hatch: 0, empty: 0 };
    cs.forEach(c => { if (c.empty) hh.empty++; else if (c.hatch) hh.hatch++; else h[c.cls]++; });
    console.log('edge', e, 'cells', cs.length, 'solid by class', h.slice(1), hh, Date.now() - t, 'ms');
  }
}
