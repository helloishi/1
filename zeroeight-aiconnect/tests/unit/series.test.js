// ТЗ v6 §2: one colour per AI assistant. The palette lives in styles.css (:root --series-1…6), the style table in
// app.js (SERIES_STYLES: slot, shape, dash). app.js renders on import, so its table is read from the source and
// evaluated alone. The colour math is the dataviz validator's (sRGB → OKLab, ΔE ×100, Machado 2009 severity 1.0
// for protanopia and deuteranopia; WCAG relative luminance for contrast).
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const FRONT = process.env.FRONT_DIR
  ? pathToFileURL(path.resolve(process.env.FRONT_DIR) + path.sep)
  : new URL('../../ai-connect/', import.meta.url);
const css = fs.readFileSync(new URL('styles.css', FRONT), 'utf8');
const app = fs.readFileSync(new URL('app.js', FRONT), 'utf8');

// ---- colour math (as scripts/validate_palette.js of the dataviz skill)
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const s2lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const lin = (hex) => rgb(hex).map(s2lin);
const relLum = (hex) => { const [r, g, b] = lin(hex); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const [hi, lo] = [relLum(a), relLum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
const oklab = ([r, g, b]) => {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s, 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s];
};
const MACHADO = {
  protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.011820, 0.042940, 0.968881]],
};
const sim = (hex, kind) => {
  const c = lin(hex);
  if (!kind) return c;
  return MACHADO[kind].map((row) => Math.max(0, Math.min(1, row[0] * c[0] + row[1] * c[1] + row[2] * c[2])));
};
const dE = (a, b, kind) => { const p = oklab(sim(a, kind)), q = oklab(sim(b, kind)); return 100 * Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
const cvd = (a, b) => Math.min(dE(a, b, 'protan'), dE(a, b, 'deutan'));

// ---- tokens from :root
const token = (name) => css.match(new RegExp(`--${name}:\\s*(#[0-9A-Fa-f]{6})`))?.[1]?.toUpperCase();
// Re-stepped after review v6 F2/F4/F6 (only the first, ChatGPT's blue, kept).
const SPEC = ['#5188CD', '#D26E00', '#7D2378', '#BE5A96', '#469B50', '#3C4BAF'];
const palette = SPEC.map((_, i) => token(`series-${i + 1}`));
const [paper, surface, tint, accent, error] = ['paper', 'surface', 'tint', 'accent', 'error'].map(token);

// ---- SERIES_STYLES / seriesOf from app.js source
const tableSrc = app.match(/export const SERIES_STYLES = (\[[\s\S]*?\]);/)[1];
const SERIES_STYLES = new Function(`return ${tableSrc};`)();
const seriesOfSrc = app.match(/export const seriesOf = (\([\s\S]*?\n\});\n/)[1];
const seriesOf = new Function('SERIES_STYLES', `return ${seriesOfSrc}`)(SERIES_STYLES);
const SHAPE_K = new Function(`return ${app.match(/export const SHAPE_K = (\{[^}]*\});/)[1]};`)();
const shapePathSrc = app.match(/export function shapePath\(shape, cx, cy, r\) \{[\s\S]*?\n\}\n/)[0];
const shapePath = new Function(`${shapePathSrc.replace('export ', '')}; return shapePath;`)();

describe('ТЗ v6 §2.2: the assistant palette', () => {
  test('six tokens --series-1…6 with the spec\'s hex values', () => {
    assert.deepEqual(palette, SPEC);
    assert.deepEqual([paper, surface, tint, accent, error], ['#FFFFFF', '#FFFFFF', '#F6F6F6', '#0E6B66', '#A3161A'] /* 55-62: the white page and soft grey of design v4 */);
  });

  test('each colour ≥ 3:1 (WCAG 1.4.11) on the paper, the white popup and the "Not ranked" band; the table\'s figures', () => {
    for (const c of palette) {
      for (const bg of [paper, surface, tint]) assert.ok(contrast(c, bg) >= 3, `${c} on ${bg}: ${contrast(c, bg).toFixed(2)}:1`);
    }
    const r2 = (v) => Math.round(v * 100) / 100;
    assert.deepEqual(palette.map((c) => r2(contrast(c, paper))), [3.65, 3.52, 8.81, 4.12, 3.46, 7.45]);
    assert.equal(r2(Math.min(...palette.map((c) => contrast(c, tint)))), 3.2, 'the weakest: green on the band (55-62: #F6F6F6, was 3.01 on #F1EFE9)');
  });

  test('no colour collides with the accent ("your business"): normal ΔE ≥ 16.8, protan/deutan ΔE ≥ 6', () => {
    for (const c of palette) {
      assert.ok(dE(c, accent) >= 16.8, `${c}: ΔE ${dE(c, accent).toFixed(1)} from the accent`);
      assert.ok(cvd(c, accent) >= 6, `${c}: CVD ΔE ${cvd(c, accent).toFixed(1)} from the accent`);
    }
  });

  test('review v6 F4: no colour looks like the error red (status stays reserved): normal ΔE ≥ 15, protan/deutan ΔE ≥ 8', () => {
    for (const c of palette) {
      assert.ok(dE(c, error) >= 15, `${c}: ΔE ${dE(c, error).toFixed(1)} from --error`);
      assert.ok(cvd(c, error) >= 8, `${c}: CVD ΔE ${cvd(c, error).toFixed(1)} from --error`);
    }
  });

  test('adjacent slots (1↔2 … 5↔6) apart: normal ΔE ≥ 15, protan/deutan ΔE ≥ 8', () => {
    for (let i = 0; i + 1 < palette.length; i++) {
      const [a, b] = [palette[i], palette[i + 1]];
      assert.ok(dE(a, b) >= 15, `${a}↔${b} normal ΔE ${dE(a, b).toFixed(1)}`);
      assert.ok(cvd(a, b) >= 8, `${a}↔${b} CVD ΔE ${cvd(a, b).toFixed(1)}`);
    }
  });

  test('the first four (today\'s assistants) apart pairwise: normal ΔE ≥ 15, protan/deutan ΔE ≥ 8 (worst 17.9 / 9.8)', () => {
    let worstN = Infinity, worstC = Infinity;
    for (let i = 0; i < 4; i++) {
      for (let j = i + 1; j < 4; j++) {
        worstN = Math.min(worstN, dE(palette[i], palette[j]));
        worstC = Math.min(worstC, cvd(palette[i], palette[j]));
      }
    }
    assert.ok(worstN >= 15 && worstC >= 8, `worst normal ${worstN.toFixed(1)}, CVD ${worstC.toFixed(1)}`);
    assert.equal(Math.round(worstN * 10) / 10, 17.9);
    assert.equal(Math.round(worstC * 10) / 10, 9.8);
  });

  test('review v6 F2/F6: every pair of the six apart for full colour vision (normal ΔE ≥ 15, the validator\'s hard floor); under CVD ≥ 7 (the 6–8 band is legal with a second cue: no two slots share a shape)', () => {
    for (let i = 0; i < 6; i++) {
      for (let j = i + 1; j < 6; j++) {
        const [a, b] = [palette[i], palette[j]];
        assert.ok(dE(a, b) >= 15, `${i + 1}↔${j + 1} normal ΔE ${dE(a, b).toFixed(1)}`);
        assert.ok(cvd(a, b) >= 7, `${i + 1}↔${j + 1} CVD ΔE ${cvd(a, b).toFixed(1)}`);
        if (cvd(a, b) < 8) assert.notEqual(SERIES_STYLES[i].shape, SERIES_STYLES[j].shape, `${i + 1}↔${j + 1}: a pair under 8 needs two shapes`);
      }
    }
  });
});

describe('ТЗ v6 §2.3: SERIES_STYLES and seriesOf', () => {
  test('six styles, slots 1–6 in order, known shapes, six shapes and six dashes (review v6 F2/F6: the sixth is a plus, not a second circle)', () => {
    assert.equal(SERIES_STYLES.length, 6);
    assert.deepEqual(SERIES_STYLES.map((s) => s.slot), [1, 2, 3, 4, 5, 6]);
    for (const s of SERIES_STYLES) assert.ok(s.shape in SHAPE_K, s.shape);
    assert.equal(new Set(SERIES_STYLES.map((s) => s.shape)).size, 6, 'six shapes');
    assert.equal(new Set(SERIES_STYLES.map((s) => s.dash)).size, 6, 'six dashes');
    assert.deepEqual(SERIES_STYLES[5], { slot: 6, shape: 'plus', dash: '1 3' });
    assert.ok(SERIES_STYLES.every((s) => !('tone' in s)), 'no ink tones any more');
  });

  test('by the index among the active assistants (GET /llms order), the same alone or with others; review v6 F12: from the seventh on and for an unknown one the neutral ink (slot 0), never the first assistant\'s look', () => {
    const active = [11, 12, 13, 14, 15, 16, 17, 18].map((id) => ({ id, active: true }));
    assert.deepEqual(active.map((l) => seriesOf(l, active).slot), [1, 2, 3, 4, 5, 6, 0, 0]);
    assert.deepEqual(seriesOf({ id: 17 }, active), { slot: 0, shape: 'circle', dash: null }, 'the seventh: the first one\'s shape and dash, not its colour');
    assert.deepEqual(seriesOf({ id: 18 }, active), { slot: 0, shape: 'square', dash: '6 4' });
    assert.equal(seriesOf({ id: 12 }, active.slice(0, 2)).slot, 2, 'Claude (2nd active) is slot 2 with or without others');
    assert.deepEqual(seriesOf({ id: 99 }, active), { slot: 0, shape: 'circle', dash: null }, 'an unknown assistant: neutral, not the first');
    assert.equal(seriesOf({ id: 12 }).slot, 1, 'no list: the first');
  });

  test('the plus (slot 6) fits ±K·r and is one closed path', () => {
    assert.equal(SHAPE_K.plus, 1.15);
    const d = shapePath('plus', 10, 10, 4);
    const nums = d.match(/-?\d+(?:\.\d+)?/g).map(Number);
    for (const v of nums) assert.ok(Math.abs(v - 10) <= 1.15 * 4 + 1e-9, `${v} in ${d}`);
    assert.match(d, /^M[^M]*Z$/);
  });
});

describe('ТЗ v6 §2: the styles', () => {
  // The rules of one selector group, e.g. every rule whose selector mentions ".strip".
  const rules = (needle) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, sel]) => sel.includes(needle)).map(([, sel, body]) => `${sel.trim()} { ${body.trim()} }`);

  test('.series-1…6 set --series to their token; .series-0 to the neutral ink', () => {
    for (let i = 1; i <= 6; i++) assert.match(css, new RegExp(`\\.series-${i} \\{ --series: var\\(--series-${i}\\); \\}`));
    assert.match(css, /\.series-0 \{ --series: var\(--ink-2\); \}/);
  });

  test('the accent is on no data mark: .chart, .strip, .cal-mark, .cell-mark, .legend-dot/-named/-not, .series-icon', () => {
    for (const needle of ['.chart', '.strip', '.cal-mark', '.cell-mark', '.legend-dot', '.legend-named', '.legend-not', '.series-icon']) {
      const found = rules(needle);
      assert.ok(found.length, `no rules for ${needle}`);
      for (const r of found) assert.doesNotMatch(r, /--accent\b/, r);
    }
  });

  test('the marks read var(--series); no ink-tone classes left', () => {
    for (const needle of ['.chart .line {', '.chart .pt-named .dot', '.chart .pt-not .dot', '.strip .line', '.strip .sp-named .dot', '.strip .sp-not .dot',
      '.cal-mark-named', '.cal-mark-not', '.legend-named', '.legend-not', '.series-icon-line', '.series-icon-shape']) {
      const r = rules(needle.replace(/ \{$/, ''));
      assert.ok(r.some((x) => /var\(--series, var\(--ink-2\)\)/.test(x)), `${needle}: ${r}`);
    }
    assert.doesNotMatch(css, /tone-ink/);
    assert.doesNotMatch(app, /tone-\$\{|\btone:/);
  });

  test('forced colours: the assistant colours give way to CanvasText', () => {
    assert.match(css, /@media \(forced-colors: active\) \{[^]*--series: CanvasText;/);
  });

  test('text never takes the series colour (no color: var(--series…))', () => {
    assert.doesNotMatch(css, /(?:^|[\s;{])color:\s*var\(--series/);
  });
});
