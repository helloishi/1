// The Places to know same-name rule (L-2c §2.4): a pictogram is hidden where an AI landmark drawn with a label has
// the same name within 200 m (British Museum, Tower Bridge, Borough Market…), so one place is never named twice and
// the plaque wins. Names are compared with the station rule's normaliser (L-2 spec §3.10). Pure.

import type { LngLat } from '../lib/coordinates';
import { distanceMetres } from '../lib/geoDistance';
import { nameWords, namesMatch, type LabelledPoint } from './stationsToHide';

/** A landmark this close with a matching name stands for the same place (L-2c §2.4). */
export const SIGHT_SAME_NAME_M = 200;

export interface SightPoint {
  /** The feature id in sights.geojson, which the layers' filters test. */
  id: number;
  name: string;
  position: LngLat;
}

/** The ids of the pictograms to hide, in the file's order. */
export function sightsToHide(
  sights: readonly SightPoint[],
  landmarks: readonly LabelledPoint[],
): number[] {
  const named = landmarks
    .filter((landmark) => landmark.title !== null)
    .map(({ title, position }) => ({ position, words: nameWords(title ?? '') }));
  return sights
    .filter((sight) => {
      const words = nameWords(sight.name);
      return named.some(
        (landmark) =>
          distanceMetres(sight.position, landmark.position) <= SIGHT_SAME_NAME_M &&
          namesMatch(words, landmark.words),
      );
    })
    .map((sight) => sight.id);
}
