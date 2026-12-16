// AI magnets (L-2e spec §4.13, I26): places named near more than one of the landmarks read. Per place (its L-2g name
// key: exact after cleaning, plus the open chain list, so Pret near two landmarks is one magnet), the landmarks where it was named in at least one counted, analysed
// answer, with the fraction there. Listed only from 2 landmarks; grouped by how many landmarks, alphabetical inside a
// group: never a ranking. Pure, no React.
import type { Id } from '../../../api/model';
import type { LondonDate } from '../../../lib/dates';

/** What the read found at one landmark. */
export interface LandmarkRead {
  landmarkId: Id;
  title: string;
  /** Analysed answers read here. */
  analysed: number;
  /** place key → its title and in how many of those answers it was named. */
  places: ReadonlyMap<string, { title: string; named: number }>;
}

export interface MagnetLandmark {
  landmarkId: Id;
  title: string;
  named: number;
  analysed: number;
}

export interface MagnetPlace {
  placeKey: string;
  title: string;
  /** Alphabetical by landmark title. */
  landmarks: MagnetLandmark[];
}

export interface MagnetGroup {
  /** Landmarks each place of the group was named near. */
  count: number;
  places: MagnetPlace[];
}

export interface MagnetResult {
  /** Landmarks read with at least one analysed answer: the L of `of the {L} landmarks we read`. */
  landmarksRead: number;
  answers: number;
  /** From the most landmarks to 2. */
  groups: MagnetGroup[];
}

/** The plan of a read: a landmark and its questions to read. */
export interface MagnetPlan {
  landmarkId: Id;
  title: string;
  questionIds: Id[];
}

export interface MagnetWindow {
  from: LondonDate;
  to: LondonDate;
}

/** Below this many landmarks a place is not a magnet. */
const MAGNET_MIN_LANDMARKS = 2;

export function magnetResult(reads: readonly LandmarkRead[]): MagnetResult {
  const withAnswers = reads.filter((read) => read.analysed > 0);
  const byPlace = new Map<string, MagnetPlace>();
  for (const read of withAnswers) {
    for (const [placeKey, { title, named }] of read.places) {
      if (named === 0) continue;
      let place = byPlace.get(placeKey);
      if (place === undefined) {
        place = { placeKey, title, landmarks: [] };
        byPlace.set(placeKey, place);
      }
      place.landmarks.push({
        landmarkId: read.landmarkId,
        title: read.title,
        named,
        analysed: read.analysed,
      });
    }
  }
  const groups = new Map<number, MagnetPlace[]>();
  for (const place of byPlace.values()) {
    const count = place.landmarks.length;
    if (count < MAGNET_MIN_LANDMARKS) continue;
    place.landmarks.sort((a, b) => a.title.localeCompare(b.title, 'en'));
    groups.set(count, [...(groups.get(count) ?? []), place]);
  }
  return {
    landmarksRead: withAnswers.length,
    answers: withAnswers.reduce((sum, read) => sum + read.analysed, 0),
    groups: [...groups]
      .sort(([a], [b]) => b - a)
      .map(([count, places]) => ({
        count,
        places: places.sort((a, b) => a.title.localeCompare(b.title, 'en')),
      })),
  };
}
