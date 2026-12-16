// The Neighbourhood dropdown's rows, its field text and ticked row, and what choosing a row does (L-2 spec §2.5.2 with
// Revision 3 R-8; O-38, O-38b). Pure: districts from /districts (c:184, c:304-312), counts from the landmarks that
// map/frame.ts places, so a row's number is what the map then shows.
import type { District, Id } from '../../api/model';
import { copy } from '../../copy/en';
import type { ComboboxOption } from '../../lib/filterCombobox';
import { emptyDistrictWords } from './emptyDistrict';

/** The `Whole London` row's id. District rows use their district id as a string. */
export const WHOLE_LONDON_OPTION = 'whole-london';

/** Landmarks per district (districtCounts): placed on the map, and listed under `Outside the map`. */
export interface DistrictCounts {
  onMap: ReadonlyMap<Id, number>;
  outside: ReadonlyMap<Id, number>;
}

/** The field's text and the ticked row's id (undefined: no row ticked). */
export interface NeighbourhoodField {
  value: string;
  chosenId: string | undefined;
}

export type NeighbourhoodChoice =
  | { kind: 'clear' }
  | { kind: 'choose'; districtId: Id }
  /** The district already chosen: the list only closes. */
  | { kind: 'none' };

// ---------------------------------------------------------------- rows

/**
 * `Whole London` first, with no count, then the titled districts in the order given (titledRows, en-GB title order),
 * each with its count words. `counts` is undefined while /points or the manifest loads: rows then show no count,
 * never `No landmarks yet`.
 */
export function neighbourhoodOptions(
  districts: readonly (District & { title: string })[],
  counts: DistrictCounts | undefined,
): ComboboxOption[] {
  return [
    { id: WHOLE_LONDON_OPTION, label: copy.hood.wholeLondon },
    ...districts.map((district) => districtOption(district, counts)),
  ];
}

/**
 * A district row: `{n} landmarks` on the map; else muted, still selectable, with the words of emptyDistrictWords
 * (`None on the map` or `No landmarks yet`, R-8).
 */
function districtOption(
  district: District & { title: string },
  counts: DistrictCounts | undefined,
): ComboboxOption {
  const row: ComboboxOption = { id: String(district.id), label: district.title };
  if (counts === undefined) return row;

  const onMap = counts.onMap.get(district.id) ?? 0;
  const empty = emptyDistrictWords(onMap, counts.outside.get(district.id) ?? 0);
  if (empty === null) return { ...row, detail: copy.hood.landmarkCount(onMap) };
  return { ...row, detail: empty, muted: true };
}

// ---------------------------------------------------------------- the field

/**
 * What the closed field shows for `hood`, and which row is ticked: `Whole London` when `hood` is absent; the
 * district's title as given (O-21); `Untitled neighbourhood` for a linked district whose title is null, which has no
 * row to tick. A `hood` naming no district reads as absent: the data check drops it (state/useUrlDataChecks.ts).
 */
export function neighbourhoodField(
  districts: readonly District[],
  hood: Id | undefined,
): NeighbourhoodField {
  const district =
    hood === undefined ? undefined : districts.find((candidate) => candidate.id === hood);
  if (district === undefined) {
    return { value: copy.hood.wholeLondon, chosenId: WHOLE_LONDON_OPTION };
  }
  if (district.title === null) return { value: copy.hood.untitled, chosenId: undefined };
  return { value: district.title, chosenId: String(district.id) };
}

// ---------------------------------------------------------------- choosing

/**
 * What choosing a row does. `Whole London` always clears, even with `hood` already absent, so a moved camera comes
 * back (O-38): it never counts as "already chosen", although it is ticked then. The district already chosen only
 * closes the list.
 */
export function neighbourhoodChoice(optionId: string, hood: Id | undefined): NeighbourhoodChoice {
  if (optionId === WHOLE_LONDON_OPTION) return { kind: 'clear' };
  const districtId = Number(optionId);
  return districtId === hood ? { kind: 'none' } : { kind: 'choose', districtId };
}
