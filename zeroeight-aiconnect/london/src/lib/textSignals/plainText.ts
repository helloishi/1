// The words of an answer as a reader sees them, from its (already adapted) Markdown: link targets, emphasis marks,
// list, heading and quote markers and table rules taken out, line breaks kept as sentence ends. Every text signal of
// L-2e (words, hidden gems, streets) reads this, so a `**` or a URL never splits a word. Pure. L-2e spec §3.

/** `[text](https://…)` → `text`. */
const LINK = /\[([^\]]*)\]\([^)]*\)/g;
/** A table's rule line: `|---|:--:|`. */
const TABLE_RULE = /^\s*\|?\s*:?-{2,}:?\s*(?:\|\s*:?-{2,}:?\s*)*\|?\s*$/;
/** What a line starts with before its words: quote marks, a list bullet or number, a heading's hashes. */
const LINE_START = /^\s*(?:>\s*)*(?:[-*+]\s+|\d+[.)]\s+|#{1,6}\s+)?/;

export function plainText(markdown: string): string {
  return markdown
    .split('\n')
    .filter((line) => !TABLE_RULE.test(line))
    .map(plainLine)
    .join('\n');
}

function plainLine(line: string): string {
  const start = LINE_START.exec(line)?.[0] ?? '';
  let rest = line.slice(start.length).replace(LINK, '$1');
  // A table row: its cells become one line, joined by a full stop so each cell is a sentence of its own.
  if (rest.trimStart().startsWith('|') || rest.includes(' | ')) {
    rest = rest
      .split('|')
      .map((cell) => cell.trim())
      .filter((cell) => cell !== '')
      .join('. ');
  }
  return rest
    .replace(/\*\*|__|`/g, '')
    .replace(/(^|[\s(])\*(\S)/g, '$1$2')
    .replace(/(\S)\*(?=[\s).,;:!?]|$)/g, '$1');
}
