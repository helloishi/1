// The not-asked drawer's nearest landmarks with questions (L-2 spec §2.10; t:467, t:1659, t:1778, t:1832, O-43):
// other placed landmarks with a geo question and no place_id, by straight-line distance, then title. Business
// points are left out, so no drawer points visitors to a client's café (t:1187). Pure, no React.

import type { Id, Question } from '../../../api/model';
import { copy } from '../../../copy/en';
import { compareTitles } from '../../../lib/collate';
import { distanceMetres } from '../../../lib/geoDistance';
import { roundDistance } from '../../../lib/numbers';
import type { PlacedLandmark } from '../../../map/frame';
import { landmarkTitle } from './labels';

/** At most this many are listed (t:467: "три ближайших"). */
export const NEAREST_MAX = 3;

export interface NearestLandmark {
  landmark: PlacedLandmark;
  /** Straight-line metres from the open landmark (lib/geoDistance). */
  metres: number;
}

/**
 * Up to `limit` landmarks, nearest first, with no radius (t:1659's example is 2.8 km away). Empty when the open
 * landmark is not on the map or no other placed landmark qualifies. `questions` is every question of /questions.
 */
export function nearestWithQuestions(
  landmarkId: Id,
  onMap: readonly PlacedLandmark[],
  questions: readonly Question[],
  limit: number,
): NearestLandmark[] {
  const origin = onMap.find((landmark) => landmark.id === landmarkId);
  if (origin === undefined) return [];

  const withGeoQuestion = new Set(questions.map((question) => question.landmarkId));
  return onMap
    .filter(
      (landmark) =>
        landmark.id !== landmarkId && !landmark.isBusinessPoint && withGeoQuestion.has(landmark.id),
    )
    .map((landmark) => ({ landmark, metres: distanceMetres(origin.position, landmark.position) }))
    .sort((a, b) => a.metres - b.metres || compareTitles(a.landmark.title, b.landmark.title))
    .slice(0, limit);
}

/** A button's words, in t:1778's shape: 'Trafalgar Square 2.7 km', 'Covent Garden 350 m' (t:1832 steps). */
export function nearestText({ landmark, metres }: NearestLandmark): string {
  const { unit, value } = roundDistance(metres);
  const distance = unit === 'm' ? copy.distance.metres(value) : copy.distance.kilometres(value);
  return copy.empty.nearestItem(landmarkTitle(landmark), distance);
}
