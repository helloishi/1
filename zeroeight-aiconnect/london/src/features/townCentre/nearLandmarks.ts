// Our landmarks near a town centre (L-2d §3.8): every landmark of /points with a position that lies inside the
// boundary or within TOWN_CENTRE_LANDMARK_METRES of its edge, nearest first (inside ones first, by title). Measured on
// the published, 5 m-simplified outline; a 5 m simplification cannot move a 250 m test materially. Pure.
import type { Landmark } from '../../api/model';
import { compareTitles } from '../../lib/collate';
import type { LngLat } from '../../lib/coordinates';
import { distanceToArea } from '../../lib/nearPolygon';
import type { TownCentre } from '../../map/townCentreFeatures';

export interface NearLandmark {
  landmark: Landmark & { position: LngLat };
  /** 0 inside the boundary. */
  metres: number;
}

export function nearLandmarks(
  centre: TownCentre,
  landmarks: readonly Landmark[],
  maxMetres: number,
): NearLandmark[] {
  const near: NearLandmark[] = [];
  for (const landmark of landmarks) {
    const { position } = landmark;
    if (position === null) continue;
    const metres = distanceToArea(position, centre.polygons);
    if (metres <= maxMetres) near.push({ landmark: { ...landmark, position }, metres });
  }
  return near.sort(
    (a, b) =>
      a.metres - b.metres ||
      compareTitles(a.landmark.title, b.landmark.title) ||
      a.landmark.id - b.landmark.id,
  );
}
