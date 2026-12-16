// The one order for names on screen: en-GB collation (O-27), untitled rows last. The Neighbourhood dropdown, search,
// `Outside the map` and the Places table's Place column all sort with it, so equal names line up the same way.

const COLLATOR = new Intl.Collator('en-GB');

/** For Array.sort: by title in en-GB order; a null title goes after every real one. */
export function compareTitles(a: string | null, b: string | null): number {
  if (a === null || b === null) return Number(a === null) - Number(b === null);
  return COLLATOR.compare(a, b);
}
