// The one whole-word finder of the text signals (L-2e spec §3): case-insensitive, an explicit list of variants
// (`buzzing|buzzy`), typographic apostrophes read as `'`. A word inside a longer word never counts (`calm` in
// `calmly`). Pure.

/** ’ and ‘ (and the prime) read as the ASCII apostrophe, so `Regent's` and `Regent’s` are one spelling. */
export function normaliseApostrophes(text: string): string {
  return text.replace(/[‘’′]/g, "'");
}

/** One match: [start, end) in the text, in UTF-16 code units. */
export interface WordMatch {
  start: number;
  end: number;
}

/** Every whole-word occurrence of any variant, in text order, never overlapping (longest variant first). */
export function findWord(
  text: string,
  variants: readonly string[],
  { caseSensitive = false }: { caseSensitive?: boolean } = {},
): WordMatch[] {
  const alternatives = [...variants]
    .map(normaliseApostrophes)
    .filter((variant) => variant !== '')
    .sort((a, b) => b.length - a.length)
    .map(escapeRegExp);
  if (alternatives.length === 0) return [];
  const pattern = new RegExp(
    `(?<![\\p{L}\\p{N}'])(?:${alternatives.join('|')})(?![\\p{L}\\p{N}])`,
    caseSensitive ? 'gu' : 'giu',
  );
  const matches: WordMatch[] = [];
  for (const found of normaliseApostrophes(text).matchAll(pattern)) {
    matches.push({ start: found.index, end: found.index + found[0].length });
  }
  return matches;
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
