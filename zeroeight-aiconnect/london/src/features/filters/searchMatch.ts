// Client-side search over landmark titles (/points) and neighbourhood titles (/districts): case- and
// diacritics-insensitive substring matching, one list: landmarks with questions, those not asked yet (L-2 spec §2.10),
// then neighbourhoods (t:261; spec §2.2 item 3). No group headings: the TZ groups need the asked status (№3, O-19).

import type { District, Id, Landmark } from '../../api/model';
import { foldForSearch } from '../../lib/fold';
import { titledRowsByTitle } from './titledRows';

export type SearchResult =
  /** `type` is point_category.title as given (O-21), or null when unknown; a not-asked row shows `Not asked yet`. */
  | { kind: 'landmark'; id: Id; title: string; type: string | null; notAsked: boolean }
  | { kind: 'neighbourhood'; id: Id; title: string };

/** A result's identity, which survives a reorder of the list: its row's React key and the active option. */
export function resultKey(result: SearchResult): string {
  return `${result.kind}-${String(result.id)}`;
}

/** A result with its title folded once, so typing never re-folds every title. */
export interface SearchEntry {
  folded: string;
  result: SearchResult;
}

/**
 * Every searchable name: landmarks with questions, then not-asked landmarks, then neighbourhoods, each group by title.
 * Until /questions has loaded no landmark is not-asked, so the order is L-1's. A row whose title is null has no name
 * to match, so it is not searchable.
 */
export function buildSearchIndex(
  landmarks: readonly Landmark[],
  districts: readonly District[],
): SearchEntry[] {
  const byTitle = titledRowsByTitle(landmarks);
  const withQuestions = byTitle.filter((landmark) => landmark.state !== 'notAsked');
  const notAsked = byTitle.filter((landmark) => landmark.state === 'notAsked');
  const landmarkEntries = [...withQuestions, ...notAsked].map((landmark) =>
    entry({
      kind: 'landmark',
      id: landmark.id,
      title: landmark.title,
      type: landmark.typeTitle,
      notAsked: landmark.state === 'notAsked',
    }),
  );
  const districtEntries = titledRowsByTitle(districts).map((district) =>
    entry({ kind: 'neighbourhood', id: district.id, title: district.title }),
  );
  return [...landmarkEntries, ...districtEntries];
}

/** The results whose title contains the query, in index order; none for a blank query. */
export function searchIndex(index: readonly SearchEntry[], query: string): SearchResult[] {
  const needle = foldForSearch(query.trim());
  if (needle === '') return [];
  return index.filter((item) => item.folded.includes(needle)).map((item) => item.result);
}

function entry(result: SearchResult): SearchEntry {
  return { folded: foldForSearch(result.title), result };
}
