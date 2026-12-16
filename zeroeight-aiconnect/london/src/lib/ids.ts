// Lists of ids, the one way the app normalises them: distinct and ascending. The URL writes `llm` and `q` this way
// (spec §4.3), and the drawer orders models and facets by id with it (spec §5.5.4).

export function sortedIds(ids: Iterable<number>): number[] {
  return [...new Set(ids)].sort((a, b) => a - b);
}
