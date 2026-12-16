// The descriptive words "In AI's words" looks for (L-2e spec §4.2, Q-1): 24 entries, neutral or positive only, the
// variants of one entry counted as one. No negative word (busy, touristy, overpriced, noisy, crowded, dated, rundown)
// and no word of the access list. Published word for word in How we count. PROPOSED L-2e.

export interface WordEntry {
  /** The word as shown: `AI said “quiet” …`. */
  word: string;
  /** Every spelling that counts for it, the word itself first. */
  variants: readonly string[];
}

export const WORD_LIST: readonly WordEntry[] = [
  { word: 'buzzing', variants: ['buzzing', 'buzzy'] },
  { word: 'lively', variants: ['lively'] },
  { word: 'bustling', variants: ['bustling'] },
  { word: 'vibrant', variants: ['vibrant'] },
  { word: 'quiet', variants: ['quiet'] },
  { word: 'calm', variants: ['calm'] },
  { word: 'peaceful', variants: ['peaceful'] },
  { word: 'relaxed', variants: ['relaxed'] },
  { word: 'laid-back', variants: ['laid-back', 'laid back'] },
  { word: 'cosy', variants: ['cosy', 'cozy'] },
  { word: 'charming', variants: ['charming'] },
  { word: 'quirky', variants: ['quirky'] },
  { word: 'historic', variants: ['historic'] },
  { word: 'elegant', variants: ['elegant'] },
  { word: 'refined', variants: ['refined'] },
  { word: 'grand', variants: ['grand'] },
  { word: 'iconic', variants: ['iconic'] },
  { word: 'trendy', variants: ['trendy'] },
  { word: 'intimate', variants: ['intimate'] },
  { word: 'family-friendly', variants: ['family-friendly', 'family friendly'] },
  { word: 'romantic', variants: ['romantic'] },
  { word: 'stylish', variants: ['stylish'] },
  { word: 'traditional', variants: ['traditional'] },
  { word: 'independent', variants: ['independent'] },
];
