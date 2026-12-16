// The words of a town centre's tooltip and card (L-2d §3.7, §3.8), from the centre, the manifest's dates and rule, and
// the landmarks near it. Counts are register rows: written with thousands commas, a group with none says `none found`,
// a centre with none says so in a sentence, never a bare 0; no percentage, no rating, no business name, no comparison.
// Pure, no React.
import { copy } from '../../copy/en';
import { formatDateLong, formatDateRangeLong, formatMonthYearLong } from '../../lib/dates';
import type { TownCentresEntry } from '../../map/frame';
import type { FoodCounts, TownCentre, TownCentreKind } from '../../map/townCentreFeatures';

const GROUPS: readonly (keyof FoodCounts)[] = ['eat', 'drink', 'shop', 'stay'];

/** The kind in words; none for `Unclassified`. */
export function kindWords(kind: TownCentreKind): string | undefined {
  return kind === 'Unclassified' ? undefined : copy.townCentre.kind[kind];
}

/** The tooltip: `West End · International centre`, or the name alone. */
export function townCentreTitle(centre: TownCentre): string {
  return copy.map.townCentreTitle(centre.name, kindWords(centre.kind));
}

export interface FoodLines {
  /** The total line, or the sentence that none was found. */
  summary: string;
  /** The four groups, each its words and its count; absent when none was found. */
  groups?: readonly { words: string; count: string }[];
  /** The source, its date and its limits, in small type. */
  source: string;
}

export interface CardLines {
  heading: string;
  meta: string;
  /** Absent when the manifest has no town centres entry (an older map build). */
  indicative?: string;
  food?: FoodLines;
}

export function cardLines(centre: TownCentre, entry: TownCentresEntry | undefined): CardLines {
  const t = copy.townCentre;
  const lines: CardLines = {
    heading: centre.name,
    meta: t.meta(kindWords(centre.kind), centre.borough),
  };
  if (entry === undefined) return lines;
  lines.indicative = t.indicative(formatMonthYearLong(entry.boundariesUpdated));
  lines.food = foodLines(centre.food, entry);
  return lines;
}

export function foodLines(food: FoodCounts, entry: TownCentresEntry): FoodLines {
  const t = copy.townCentre;
  const total = GROUPS.reduce((sum, group) => sum + food[group], 0);
  const source = t.foodSource(formatDateLong(entry.registerCopy), registerFilesWords(entry));
  if (total === 0) return { summary: t.foodNone(entry.nearMetres), source };
  return {
    summary: t.foodTotal(entry.nearMetres, total),
    groups: GROUPS.map((group) => ({
      words: t.foodGroups[group],
      count: t.foodCount(food[group]),
    })),
    source,
  };
}

/** '13 November to 1 December 2026': the dates of the register's files, for the card and How we count. */
export function registerFilesWords(entry: TownCentresEntry): string | undefined {
  const files = entry.registerFiles;
  return files === undefined ? undefined : formatDateRangeLong(files.from, files.to);
}
