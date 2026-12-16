// Which tour stops exist and which one the card shows (L-2c §4.3). Pure, no React.
// - resolveStops: the stops whose title is a landmark on the map, in tour order.
// - tourView: from each stop's state (not loaded yet, skipped, or filled with its sentence) and the stop the user
//   asked for, what the card shows: a stop, `Loading answers…`, the closing stop or `Not enough answers yet`.
// A stop is skipped when its numbers fall short (stopFacts.ts); skipped stops are passed over in both directions.
import type { Id } from '../../api/model';
import type { StopKind, TourStop } from './tours';

export interface ResolvedStop {
  landmarkId: Id;
  title: string;
  kind: StopKind;
}

/** The stops whose title matches a placed landmark's (trimmed, case-insensitive); the first such landmark wins. */
export function resolveStops(
  stops: readonly TourStop[],
  landmarks: readonly { id: Id; title: string | null }[],
): ResolvedStop[] {
  const byTitle = new Map<string, { id: Id; title: string }>();
  for (const landmark of landmarks) {
    if (landmark.title === null) continue;
    const key = comparable(landmark.title);
    if (!byTitle.has(key)) byTitle.set(key, { id: landmark.id, title: landmark.title });
  }
  return stops.flatMap((stop): ResolvedStop[] => {
    const landmark = byTitle.get(comparable(stop.title));
    return landmark === undefined
      ? []
      : [{ landmarkId: landmark.id, title: landmark.title, kind: stop.kind }];
  });
}

function comparable(title: string): string {
  return title.trim().toLowerCase();
}

// ---------------------------------------------------------------- the card's state

export type StopState =
  /** Its answers have not all arrived yet. */
  | { kind: 'unknown' }
  /** Too few answers for its sentence, or its answers failed to load. */
  | { kind: 'skip' }
  | { kind: 'fill'; text: string };

export type TourView =
  | { kind: 'loading'; index: number }
  /** `number` of `total`: total counts the stops not skipped (so far) plus the closing stop. */
  | { kind: 'stop'; index: number; text: string; number: number; total: number }
  | { kind: 'closing'; number: number; total: number }
  | { kind: 'notEnough' };

/** `cursor`: the stop the user asked for (Next and Back move it); skipped stops after it are passed over. */
export function tourView(states: readonly StopState[], cursor: number, minStops: number): TourView {
  const skipped = states.filter((s) => s.kind === 'skip').length;
  const remaining = states.length - skipped;
  if (remaining < minStops) return { kind: 'notEnough' };
  const total = remaining + 1;

  let index = Math.max(0, cursor);
  while (index < states.length && states[index]?.kind === 'skip') index += 1;
  const state = states[index];
  if (state === undefined) return { kind: 'closing', number: total, total };
  if (state.kind === 'unknown') return { kind: 'loading', index };
  if (state.kind === 'skip') return { kind: 'loading', index }; // unreachable: skips were passed over
  const number = states.slice(0, index + 1).filter((s) => s.kind === 'fill').length;
  return { kind: 'stop', index, text: state.text, number, total };
}

/** The index of the stop the card shows (or waits for); the closing stop is `states.length`. */
export function shownIndex(view: TourView, stopCount: number): number {
  if (view.kind === 'loading' || view.kind === 'stop') return view.index;
  return stopCount;
}

/** Back: the filled stop before `index`, or undefined at the first. */
export function previousFill(states: readonly StopState[], index: number): number | undefined {
  for (let i = Math.min(index, states.length) - 1; i >= 0; i -= 1) {
    if (states[i]?.kind === 'fill') return i;
  }
  return undefined;
}

/**
 * How far the answers must be loaded: the shown stop and one stop ahead that is not decided yet (L-2c §4.3: chains
 * load one stop ahead). Returns an exclusive index: stops [0, n) are loaded.
 */
export function loadUpTo(states: readonly StopState[], view: TourView): number {
  const from = shownIndex(view, states.length);
  let ahead = from + 1;
  while (ahead < states.length && states[ahead]?.kind === 'skip') ahead += 1;
  return Math.min(states.length, ahead + 1);
}
