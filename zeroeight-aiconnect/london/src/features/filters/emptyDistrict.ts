// Why the map shows none of a district's landmarks, in the words that both the Neighbourhood dropdown's row and the
// line above the map use (L-2 spec §2.5.2, §2.6; Revision 3 R-8, R-9). Pure; the counts come from the landmarks that
// map/frame.ts places (c:88, c:90-91).
import { copy } from '../../copy/en';

/**
 * null while the map shows at least one of the district's landmarks; else `None on the map` when it has landmarks,
 * all under `Outside the map`, and `No landmarks yet` when /points has none of it.
 */
export function emptyDistrictWords(onMap: number, outside: number): string | null {
  if (onMap > 0) return null;
  return outside > 0 ? copy.hood.noneOnMap : copy.hood.noLandmarks;
}
