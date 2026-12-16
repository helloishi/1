// AI access claims inside other answers are taken out too (L-2d §4, review of 2 Dec 2026): a sentence of an answer, or
// a table cell, that names access (lib/accessQuestions.ts phrases) is replaced by a marker, so an answer about coffee
// that adds "it is fully step-free" never says so on the map. Works on the Markdown text line by line: a table row
// keeps its cells (the cell is replaced), any other line keeps its list, heading or quote marker. Pure.
import { mentionsAccess } from './accessQuestions';

/** A Markdown table row. */
const TABLE_ROW = /^\s*\|/;

/** What a line starts with before its words: quote marks, a list bullet or number, a heading's hashes. */
const LINE_START = /^\s*(?:>\s*)*(?:[-*+]\s+|\d+[.)]\s+|#{1,6}\s+)?/;

/** A sentence: up to and including its end marks, closing quotes or brackets, emphasis marks and the space after. */
const SENTENCE = /[^.!?]+(?:[.!?]+["'”’)\]*_]*\s*|$)|[.!?]+\s*/g;

/** The text with every sentence that names access replaced by `marker`; the same string when none does. */
export function withoutAccessClaims(text: string, marker: string): string {
  if (!mentionsAccess(text)) return text;
  return text
    .split('\n')
    .map((line) => withoutAccessInLine(line, marker))
    .join('\n');
}

function withoutAccessInLine(line: string, marker: string): string {
  if (!mentionsAccess(line)) return line;
  if (TABLE_ROW.test(line)) {
    return line
      .split('|')
      .map((cell) => (mentionsAccess(cell) ? ` ${marker} ` : cell))
      .join('|');
  }
  const start = LINE_START.exec(line)?.[0] ?? '';
  const sentences = line.slice(start.length).match(SENTENCE) ?? [];
  const kept: string[] = [];
  let removing = false;
  for (const sentence of sentences) {
    if (mentionsAccess(sentence)) {
      if (!removing) kept.push(`${marker} `);
      removing = true;
    } else {
      kept.push(sentence);
      removing = false;
    }
  }
  return `${start}${kept.join('').trimEnd()}`;
}
