// FT-style chart card: pink paper, one line, direct annotation, source line.
// Data below is ILLUSTRATIVE — swap for real numbers before publishing.
const fs = require('fs');
const path = require('path');

const W = 1200, H = 900;
const PAPER = '#FFF1E5';
const INK = '#000000', INK80 = '#33302E', INK70 = '#4D4845', INK50 = '#807973', INK20 = '#CCC1B7';
const OXFORD = '#0F5499';

const title = 'Nobody answers question seven';
const subtitle = 'Share of guests still answering, by question number (%)';
const source = 'Source: illustrative data';
const brand = 'Zero Eight';
const data = [100, 96, 93, 88, 80, 68, 51, 39, 30, 24];
const annotateAt = 7;
const annotation = ['Question seven', 'about half have stopped'];

const font = fs.readFileSync(path.join(__dirname, 'fonts', 'WorkSans.woff2')).toString('base64');

// plot frame
const L = 40, R = 1064, T = 180, B = 748;
const x = i => L + (i / (data.length - 1)) * (R - L);
const y = v => B - (v / 100) * (B - T);

const t = (s, X, Y, o = {}) => {
  const { size = 19, w = 400, fill = INK70, anchor = 'start', base = 'auto', ls = 0 } = o;
  return `<text x="${X}" y="${Y}" font-size="${size}" font-weight="${w}" fill="${fill}" text-anchor="${anchor}" dominant-baseline="${base}"${ls ? ` letter-spacing="${ls}"` : ''}>${s}</text>`;
};

const parts = [];
parts.push(`<rect width="${W}" height="${H}" fill="${PAPER}"/>`);

// title block
parts.push(t(title, L, 82, { size: 34, w: 600, fill: INK, ls: -0.3 }));
parts.push(t(subtitle, L, 122, { size: 21, fill: INK70 }));

// gridlines + y labels (right-hand axis, FT style)
for (const v of [0, 25, 50, 75, 100]) {
  const Y = y(v);
  parts.push(`<line x1="${L}" y1="${Y}" x2="${R}" y2="${Y}" stroke="${v === 0 ? INK50 : INK20}" stroke-width="${v === 0 ? 1.5 : 1}"/>`);
  parts.push(t(String(v), R + 18, Y, { base: 'central' }));
}

// x ticks + labels
data.forEach((_, i) => {
  const X = x(i);
  parts.push(`<line x1="${X}" y1="${B}" x2="${X}" y2="${B + 8}" stroke="${INK50}" stroke-width="1"/>`);
  parts.push(t(String(i + 1), X, B + 36, { anchor: 'middle' }));
});

// the line
const d = data.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');
parts.push(`<path d="${d}" fill="none" stroke="${OXFORD}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`);
parts.push(`<circle cx="${x(data.length - 1)}" cy="${y(data[data.length - 1])}" r="5" fill="${OXFORD}"/>`);

// annotation
{
  const i = annotateAt - 1, X = x(i), Y = y(data[i]);
  const top = T + 28;
  parts.push(`<line x1="${X}" y1="${Y - 10}" x2="${X}" y2="${top}" stroke="${INK80}" stroke-width="1"/>`);
  parts.push(`<circle cx="${X}" cy="${Y}" r="5.5" fill="${PAPER}" stroke="${OXFORD}" stroke-width="2.5"/>`);
  parts.push(t(annotation[0], X + 12, top + 6, { size: 19, w: 600, fill: INK80 }));
  parts.push(t(annotation[1], X + 12, top + 32, { size: 19, fill: INK80 }));
}

// footer
parts.push(t(source, L, 858, { size: 16 }));
parts.push(t(brand, W - L, 858, { size: 16, w: 600, fill: INK80, anchor: 'end' }));

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="WS, 'Work Sans', Helvetica, Arial, sans-serif">
<style>@font-face{font-family:'WS';src:url(data:font/woff2;base64,${font}) format('woff2');font-weight:100 900;}</style>
${parts.join('\n')}
</svg>`;

fs.writeFileSync(path.join(__dirname, 'chart.svg'), svg);
fs.writeFileSync(path.join(__dirname, 'chart.html'), `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:${PAPER}}svg{display:block}</style>${svg}`);
console.log('wrote chart.svg / chart.html');
