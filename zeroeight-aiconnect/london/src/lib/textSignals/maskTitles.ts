// Place titles out of the counting (L-2e spec §3): each recognised title of an answer's mentions, and the access
// marker, become spaces of the same length, so a word or a street inside a title (`The Quiet Room`, `Brick Lane
// Coffee`) never counts and every offset still points at the same character of the text. Pure.

/** The text with every case-insensitive occurrence of each term replaced by spaces; longest terms first. */
export function maskTerms(text: string, terms: readonly string[]): string {
  const sorted = [...new Set(terms)]
    .filter((t) => t.trim() !== '')
    .sort((a, b) => b.length - a.length);
  if (sorted.length === 0) return text;
  const folded = text.toLowerCase();
  // toLowerCase can change a length; then the case-insensitive pass is skipped and only exact matches are masked.
  const foldSafe = folded.length === text.length;
  // One item per UTF-16 code unit, so the offsets stay those of the text.
  const chars = text.split('');
  for (const term of sorted) {
    const needle = foldSafe ? term.toLowerCase() : term;
    const haystack = foldSafe ? folded : text;
    let at = haystack.indexOf(needle);
    while (at !== -1) {
      for (let i = at; i < at + needle.length; i += 1) chars[i] = ' ';
      at = haystack.indexOf(needle, at + needle.length);
    }
  }
  return chars.join('');
}
