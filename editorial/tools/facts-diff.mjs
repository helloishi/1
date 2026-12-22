#!/usr/bin/env node
// facts-diff.mjs: compares a draft with its edited version and lists what changed in the things an editor must not change.
// Usage: node facts-diff.mjs draft.txt edited.txt
// Needs Node 18 or newer. Reads two plain-text files, writes nothing.
//
// Hard checks (exit code 1 if any differ): {{tokens}}, link targets and link text, numbers, quoted text.
// Soft checks (listed for a human to judge): hedge and limit words, names written with a capital letter, sentences over 25 words.
import { readFileSync } from 'node:fs';

const [a, b] = process.argv.slice(2);
if (!a || !b) {
  console.error('Usage: node facts-diff.mjs draft.txt edited.txt');
  process.exit(2);
}
const before = readFileSync(a, 'utf8');
const after = readFileSync(b, 'utf8');

function bag(items) {
  const m = new Map();
  for (const x of items) m.set(x, (m.get(x) || 0) + 1);
  return m;
}
function diff(label, xs, ys) {
  const A = bag(xs), B = bag(ys);
  const lines = [];
  for (const [k, n] of A) {
    const m = B.get(k) || 0;
    if (m < n) lines.push(`  missing (${n} before, ${m} after): ${k}`);
  }
  for (const [k, m] of B) {
    const n = A.get(k) || 0;
    if (n < m) lines.push(`  added (${n} before, ${m} after): ${k}`);
  }
  return lines;
}
const all = (re, s, pick = 0) => [...s.matchAll(re)].map((m) => m[pick]);

const hard = [
  ['tokens', (s) => all(/\{\{[^{}]*\}\}/g, s)],
  ['link targets', (s) => all(/\]\(([^)\s]+)\)/g, s, 1)],
  ['link text', (s) => all(/\[([^\]]+)\]\([^)]+\)/g, s, 1)],
  ['numbers', (s) => all(/\d+(?:[.,]\d+)?/g, s.replace(/\{\{[^{}]*\}\}/g, ' '))],
  ['quoted text', (s) => all(/["\u201C]([^"\u201D\n]{3,})["\u201D]/g, s, 1).map((q) => q.trim())],
];
const HEDGES = ['may', 'might', 'could', 'can', 'about', 'some', 'often', 'sometimes', 'usually', 'probably', 'only', 'partly',
  'not', 'cannot', 'never', 'few', 'most', 'many', 'small test', 'we do not know', 'too few'];
const soft = [
  ['hedge and limit words', (s) => HEDGES.flatMap((h) => all(new RegExp(`\\b${h}\\b`, 'gi'), s).map((x) => x.toLowerCase()))],
  ['names with a capital letter', (s) =>
    all(/(?<![.!?]\s)(?<!^)\b[A-Z][\p{L}'-]{2,}(?:\s+[A-Z][\p{L}'-]{2,})*/gmu, s.replace(/\{\{[^{}]*\}\}/g, ' ').replace(/^#+\s.*$/gm, ''))],
];

let failed = false;
console.log(`Comparing ${a} (draft) with ${b} (edited)\n`);
for (const [label, f] of hard) {
  const d = diff(label, f(before), f(after));
  if (d.length) { failed = true; console.log(`CHANGED ${label}:`); console.log(d.join('\n')); }
  else console.log(`same ${label}`);
}
console.log('');
for (const [label, f] of soft) {
  const d = diff(label, f(before), f(after));
  if (d.length) { console.log(`CHECK ${label}:`); console.log(d.join('\n')); }
  else console.log(`same ${label}`);
}
const longSentences = (s) =>
  s.split(/\n+/).flatMap((l) => l.split(/(?<=[.!?])\s+/)).filter((x) => x.replace(/\{\{[^{}]*\}\}/g, 'x').split(/\s+/).filter(Boolean).length > 25);
const ls = longSentences(after);
if (ls.length) {
  console.log('\nCHECK sentences over 25 words in the edited text:');
  for (const x of ls) console.log('  ' + x.slice(0, 110) + (x.length > 110 ? '...' : ''));
}
console.log(failed
  ? '\nFAIL: tokens, links, numbers or quotes differ. Compare them with the fact sheet before using the edited text.'
  : '\nOK: tokens, links, numbers and quotes are the same. Now read the CHECK lines above and the editor\'s own CHANGES list.');
process.exit(failed ? 1 : 0);
