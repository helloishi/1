// The rows of a name list in the left panel: those with a title, in the one name order (lib/collate.ts). A row
// without a title has nothing to show or search as its name, so it is left out (search, the Neighbourhood dropdown).
import { compareTitles } from '../../lib/collate';

export function titledRowsByTitle<T extends { title: string | null }>(
  rows: readonly T[],
): (T & { title: string })[] {
  return rows
    .filter((row): row is T & { title: string } => row.title !== null)
    .sort((a, b) => compareTitles(a.title, b.title));
}
