// Owner's decision 78 (11 Nov 2026, package P5 of build 55-36): the words and the style rules of mdView (app.js), the
// text-only view of an AI text's Markdown. The drawing itself runs in the browser (e2e/md-view.test.js: app.js renders
// on import); the ban on HTML parsing is in unit/static.test.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const FRONT = process.env.FRONT_DIR
  ? pathToFileURL(path.resolve(process.env.FRONT_DIR) + path.sep)
  : new URL('../../ai-connect/', import.meta.url);
const { T } = await import(new URL('texts.js', FRONT).href);
const css = fs.readFileSync(new URL('styles.css', FRONT), 'utf8');

// The rules of styles.css as { selector, body, inPrint } in the file's order (comments taken out first); `inPrint` for
// those inside the @media print block.
function cssRules(css) {
  const src = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const at = src.indexOf('@media print {');
  const end = src.indexOf('\n}\n', at);
  return [...src.matchAll(/(^|\n)\s*([^{}@/\n][^{}]*?)\s*\{([^{}]*)\}/g)]
    .map((m) => ({ selector: m[2].trim(), body: m[3].trim(), inPrint: m.index > at && m.index < end }));
}
// Those whose selector names .md or .md-table, other than inside :not() (a rule that leaves an AI text out).
const mdRules = (css) => cssRules(css).filter((r) => /\.md(?:-table)?\b/.test(r.selector.replace(/:not\([^()]*\)/g, '')));

test('T.mdTable: "Table" alone, "Table i of n" when a text has several (each region its own name)', () => {
  assert.equal(T.mdTable(1, 1), 'Table');
  assert.equal(T.mdTable(1, 2), 'Table 1 of 2');
  assert.equal(T.mdTable(3, 3), 'Table 3 of 3');
});

test('styles.css: the .md rules set no text-transform, no italics and no content; the box scrolls sideways; print wraps the cells, keeps rows whole and repeats the header', () => {
  const rules = mdRules(css);
  const screen = rules.filter((r) => !r.inPrint);
  const print = rules.filter((r) => r.inPrint);
  assert.ok(screen.length >= 20, `screen rules found (${screen.length})`);
  for (const r of rules) {
    // 55-40 visual: the why window's numbered steps draw a counter (numerals only, never words) on its list items; build
    // 55-41: so do the offer windows', their siblings (judgement call 55-41).
    const body = r.selector === '.reading-why .md > ul > li::before' ? r.body.replace(/content:\s*counter\(why-step\);/, '')
      : r.selector === '.reading-offer .md > ul > li::before' ? r.body.replace(/content:\s*counter\(offer-step\);/, '') : r.body;
    assert.doesNotMatch(body, /text-transform|font-style:\s*italic|content:/, r.selector);
  }
  const body = (list, sel) => list.find((r) => r.selector === sel)?.body ?? '';
  assert.match(body(screen, '.md-table'), /overflow-x:\s*auto/);
  assert.match(body(screen, '.md-table'), /max-width:\s*100%/);
  assert.match(body(screen, '.md :is(th, td)'), /min-width:\s*8em/);
  assert.match(body(screen, '.md > :not(.md-table)'), /max-width:\s*64ch/);
  // Review of P5: a list that holds a table lets it take the whole width; the item's words keep the measure.
  assert.match(body(screen, '.md > :is(ul, ol):has(.md-table)'), /max-width:\s*none/);
  assert.match(body(screen, '.md > :is(ul, ol):has(.md-table) li > :not(.md-table, :has(.md-table))'), /max-width:\s*calc\(64ch - 24px\)/);
  // Comprehensive check of 55-41: the why and offer windows' numbered steps are indented 40px (55-40 visual), so a
  // step's words in a list that holds a table keep the measure at 64ch less 40px.
  assert.match(body(screen, ':is(.reading-why, .reading-offer) .md > ul:has(.md-table) > li > :not(.md-table, :has(.md-table))'), /max-width:\s*calc\(64ch - 40px\)/);
  assert.match(body(screen, '.md'), /font:\s*16px\/26px var\(--serif\)/);
  for (const a of ['left', 'center', 'right']) assert.match(body(screen, `.md .md-${a}`), new RegExp(`text-align:\\s*${a}`));
  assert.match(body(print, '.md-table'), /overflow:\s*visible/);
  assert.match(body(print, '.md :is(th, td)'), /min-width:\s*0/);
  assert.match(body(print, '.md :is(th, td)'), /overflow-wrap:\s*anywhere/);
  assert.match(body(print, '.md thead'), /display:\s*table-header-group/);
  assert.match(body(print, '.md tr'), /break-inside:\s*avoid/);
  assert.match(body(print, '.md :is(h1, h2, h3, h4, h5, h6)'), /break-after:\s*avoid/);
  assert.match(css, /--mono:[^;]*monospace;/);
});

// Review of P5 (11 Nov 2026): in the PDF report (#print-report) its own heading rules (the 8pt capitals label h3, the
// serif h1 / h2) outweighed .md's, so an AI's "#" (an h3) printed as that label. Each now leaves an AI text out, with
// no weight added (:where), so .pr-question and .pr-single h2 still win over them (e2e/md-view.test.js draws it).
test('styles.css: the PDF report\'s own heading rules leave an AI text (.md) out, adding no weight', () => {
  const heads = cssRules(css).filter((r) => r.inPrint && /^#print-report\b.*\bh[1-6]\b/.test(r.selector));
  assert.deepEqual(heads.map((r) => r.selector), ['#print-report h1:where(:not(.md *))', '#print-report h2:where(:not(.md *))',
    '#print-report .pr-single h2:where(:not(.md *))', '#print-report h3:where(:not(.md *))']);
});
