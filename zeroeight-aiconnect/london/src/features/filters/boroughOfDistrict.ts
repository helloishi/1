// Which London borough a Neighbourhood is (L-2c §3, Q-8 night default (a)): `/districts` carries only `id` and
// `title` (c7: districts; B-16 open), so the title is matched to the 33 ONS borough names, exactly after
// trimming, case-insensitive, `&` read as `and`; no aliases and no fuzzy match, so a title that is not a borough's
// name matches nothing. When B-16 adds the GSS code, only this file changes. Pure.

/** A borough as the basemap files name it: ONS code (`E09000007`) and name (`Camden`). */
export interface Borough {
  code: string;
  name: string;
}

/** The borough whose name the title is, or undefined (no title, or no borough of that name). */
export function boroughOfDistrict<T extends Borough>(
  title: string | null,
  boroughs: readonly T[],
): T | undefined {
  if (title === null) return undefined;
  const wanted = comparable(title);
  if (wanted === '') return undefined;
  return boroughs.find((borough) => comparable(borough.name) === wanted);
}

/** Trimmed, lower case, `&` as `and`, runs of spaces as one. */
function comparable(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/\s*&\s*/g, ' and ')
    .replace(/\s+/g, ' ');
}
