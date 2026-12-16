// Which rows the Display popover shows and the line under each (L-2 spec §2.8, Revision 3 R-11). Pure; the rows
// themselves are state/layers.ts.

import { copy } from '../../copy/en';
import { DISPLAY_ROWS, type DisplayGroup, type DisplayRow } from '../../state/layers';

/** The groups in the TZ's order (t:250-251). */
const GROUPS: readonly DisplayGroup[] = ['onTheMap', 'baseMap'];

/** Signed out, only `Base map`: with no landmarks drawn, `Landmarks` and the rings would act on nothing. */
export function shownGroups(signedIn: boolean): readonly DisplayGroup[] {
  return signedIn ? GROUPS : GROUPS.filter((group) => group === 'baseMap');
}

export function rowsOf(group: DisplayGroup): DisplayRow[] {
  return DISPLAY_ROWS.filter((row) => row.group === group);
}

/**
 * The line under a row (t:253, t:1363). Lines that name what only the archive's map draws (stations, area names,
 * shared-use streets) have a shorter form for the fallback map (L-2 spec §3.7; L-2c O-52).
 */
export function explanationOf(row: DisplayRow, tiled: boolean): string {
  const explain = copy.display.explain;
  if (!tiled && row.words === 'rail') return explain.railSimple;
  if (!tiled && row.words === 'boroughs') return explain.boroughsSimple;
  if (!tiled && row.words === 'walks') return explain.walksSimple;
  return explain[row.words];
}
