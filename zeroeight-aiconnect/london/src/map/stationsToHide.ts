// The station-label hide rule (L-2 spec §3.10, Revision 3 R-2): an OS station name is hidden next to a landmark drawn
// with a label, so one place is never named twice (the plaque's title may be in Russian, c:532). Pure: stations from
// stations.geojson, landmarks from /points (c:85-93). Its own name normaliser, not lib/fold.ts (L-2 spec §9.2).

import type { Id } from '../api/model';
import type { LngLat } from '../lib/coordinates';
import { distanceMetres, EARTH_RADIUS_M } from '../lib/geoDistance';
import type { PlacedLandmark } from './frame';

/** Both mark the same spot, whatever the names: the plaque wins (L-2 spec §3.10). */
export const STATION_SAME_SPOT_M = 120;
/** A landmark this close with a matching name stands for the same station (L-2 spec §3.10). */
export const STATION_SAME_NAME_M = 600;
/** A name contained in the other counts only with this many words: no "Temple" near "Temple Church" (R-2). */
const MIN_CONTAINED_WORDS = 2;
/** One degree of latitude on the sphere distanceMetres uses. */
const METRES_PER_DEGREE_LAT = (EARTH_RADIUS_M * Math.PI) / 180;

export interface StationPoint {
  /** The feature id in stations.geojson, which the layers' filters test. */
  id: number;
  name: string;
  position: LngLat;
}

export interface LabelledPoint {
  /** As the API sends it; null has no name to match, only the distance rule. */
  title: string | null;
  position: LngLat;
}

// ---------------------------------------------------------------- which landmarks count (Revision 3 R-2)

/**
 * The landmarks drawn with a label: placed, inside `hood`, and not `Not asked yet` (they have no permanent label,
 * O-51), plus the selected landmark, which is labelled whatever its state or neighbourhood. Business points never
 * count (`place_id` set, c:89): a client's café must not erase a station name.
 */
export function labelledLandmarks(
  onMap: readonly PlacedLandmark[],
  hood: Id | undefined,
  selectedId: Id | undefined,
): PlacedLandmark[] {
  return onMap.filter((landmark) => {
    if (landmark.isBusinessPoint) return false;
    if (landmark.id === selectedId) return true;
    return landmark.state !== 'notAsked' && (hood === undefined || landmark.districtId === hood);
  });
}

// ---------------------------------------------------------------- the rule

/** The ids of the stations whose names hide, in the stations' order (L-2 spec §3.10). */
export function stationsToHide(
  stations: readonly StationPoint[],
  landmarks: readonly LabelledPoint[],
): number[] {
  const named = landmarks.map(({ title, position }) => ({
    position,
    words: title === null ? [] : nameWords(title),
  }));
  return stations
    .filter((station) => {
      const words = nameWords(station.name);
      return named.some((landmark) => hides({ position: station.position, words }, landmark));
    })
    .map((station) => station.id);
}

/**
 * The ids of the stations within 120 m of a labelled landmark, whatever the names: the only rule the larger tiers
 * follow below z14, where a landmark may show only as a group (map-3 option (b), L-2c §2.2, §8).
 */
export function stationsAtSameSpot(
  stations: readonly StationPoint[],
  landmarks: readonly LabelledPoint[],
): number[] {
  return stations
    .filter((station) =>
      landmarks.some(
        (landmark) => distanceMetres(station.position, landmark.position) <= STATION_SAME_SPOT_M,
      ),
    )
    .map((station) => station.id);
}

interface NamedSpot {
  position: LngLat;
  words: readonly string[];
}

/** Within 120 m whatever the names, or within 600 m with matching names. */
function hides(station: NamedSpot, landmark: NamedSpot): boolean {
  // A cheap first test: farther apart north–south than 600 m means farther apart than that.
  const northSouthM =
    Math.abs(station.position.lat - landmark.position.lat) * METRES_PER_DEGREE_LAT;
  if (northSouthM > STATION_SAME_NAME_M) return false;
  const metres = distanceMetres(station.position, landmark.position);
  if (metres <= STATION_SAME_SPOT_M) return true;
  return metres <= STATION_SAME_NAME_M && namesMatch(station.words, landmark.words);
}

// ---------------------------------------------------------------- names

/** Words that say what kind of stop it is, not which: dropped before comparing (L-2 spec §3.10). */
const DROPPED_WORDS = new Set(['station', 'underground', 'rail', 'railway', 'tube']);

/**
 * The words a name is compared by: accents and other combining marks removed, lower case, `&` as `and`, apostrophes
 * removed (`King's` → `kings`), every other punctuation mark a word break (so `St.` reads `st`), the kind words
 * dropped. "King's Cross St. Pancras Station" → ['kings', 'cross', 'st', 'pancras'].
 */
export function nameWords(name: string): string[] {
  return name
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/['‘’ʼ`]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .split(' ')
    .filter((word) => word !== '' && !DROPPED_WORDS.has(word));
}

/** Equal, or one inside the other as whole words when the shorter has at least two (Revision 3 R-2). */
export function namesMatch(a: readonly string[], b: readonly string[]): boolean {
  const [shorter, longer] = a.length <= b.length ? [a, b] : [b, a];
  if (shorter.length === 0) return false;
  if (shorter.length < longer.length && shorter.length < MIN_CONTAINED_WORDS) return false;
  return containsRun(longer, shorter);
}

/** `run` appears in `words` as consecutive whole words. */
function containsRun(words: readonly string[], run: readonly string[]): boolean {
  for (let start = 0; start + run.length <= words.length; start++) {
    if (run.every((word, i) => words[start + i] === word)) return true;
  }
  return false;
}
