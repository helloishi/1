// The order of the Places table and its sortable headers (spec §2.2, §4.2; t:1616). Default: Named descending, then
// In AI's first 3 descending, then the place title ascending (Distance needs №1). `named.*` and `top3.*` act with
// PLACES_FRACTIONS, on since L-2a (O-8 closed, L-2 spec §2.1); with it off only Place would sort. Pure, no React.

import { compareTitles } from '../../../lib/collate';
import { DEFAULT_URL_STATE, type SortValue } from '../../../state/urlSchema';
import type { NamedPlace } from './summary';

export type SortColumn = 'named' | 'top3' | 'place';
type SortDirection = 'asc' | 'desc';

/** The direction a column takes on its first click: counts high to low, names A to Z. */
const FIRST_DIRECTION: Record<SortColumn, SortDirection> = {
  named: 'desc',
  top3: 'desc',
  place: 'asc',
};

type Comparator = (a: NamedPlace, b: NamedPlace) => number;

const ASCENDING: Record<SortColumn, Comparator> = {
  named: (a, b) => a.named - b.named,
  top3: (a, b) => a.top3 - b.top3,
  place: (a, b) => compareTitles(a.title, b.title),
};

/** The tie-breaks after any column: the default order (t:1616). */
const DEFAULT_CHAIN: readonly Comparator[] = [
  reversed(ASCENDING.named),
  reversed(ASCENDING.top3),
  ASCENDING.place,
];

// ---------------------------------------------------------------- public

/** The sort the table actually uses: count sorts fall back to the default while the fraction columns are off. */
export function effectiveSort(sort: SortValue, fractions: boolean): SortValue {
  return fractions || columnOf(sort) === 'place' ? sort : DEFAULT_URL_STATE.sort;
}

export function sortPlaces(rows: readonly NamedPlace[], sort: SortValue): NamedPlace[] {
  const primary = ASCENDING[columnOf(sort)];
  const chain = [directionOf(sort) === 'asc' ? primary : reversed(primary), ...DEFAULT_CHAIN];
  return [...rows].sort((a, b) => {
    for (const compare of chain) {
      const result = compare(a, b);
      if (result !== 0) return result;
    }
    return 0;
  });
}

/** A header click: the same column flips its direction, another column starts with its first direction. */
export function nextSort(current: SortValue, column: SortColumn): SortValue {
  if (columnOf(current) !== column) return sortValue(column, FIRST_DIRECTION[column]);
  return sortValue(column, directionOf(current) === 'asc' ? 'desc' : 'asc');
}

/** The header's aria-sort (spec §2.2). */
export function ariaSortOf(
  sort: SortValue,
  column: SortColumn,
): 'ascending' | 'descending' | 'none' {
  if (columnOf(sort) !== column) return 'none';
  return directionOf(sort) === 'asc' ? 'ascending' : 'descending';
}

// ---------------------------------------------------------------- helpers

function columnOf(sort: SortValue): SortColumn {
  return sort.startsWith('place') ? 'place' : sort.startsWith('top3') ? 'top3' : 'named';
}

function directionOf(sort: SortValue): SortDirection {
  return sort.endsWith('.asc') ? 'asc' : 'desc';
}

function sortValue(column: SortColumn, direction: SortDirection): SortValue {
  return `${column}.${direction}`;
}

function reversed(compare: Comparator): Comparator {
  return (a, b) => compare(b, a);
}
