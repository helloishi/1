// Landmarks per district, for the Neighbourhood dropdown's counts (L-2 spec §2.5.2, O-38b): every landmark it is
// given, business points and not-asked ones alike, keyed by its /points district_id (c:88). Pure; `hood` is not
// applied here.
import type { Id, Landmark } from '../../api/model';

export function districtCounts(
  landmarks: readonly Pick<Landmark, 'districtId'>[],
): Map<Id, number> {
  const counts = new Map<Id, number>();
  for (const { districtId } of landmarks) {
    counts.set(districtId, (counts.get(districtId) ?? 0) + 1);
  }
  return counts;
}
