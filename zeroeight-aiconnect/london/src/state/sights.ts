// The vocabulary of `sight` (L-2c §6.1): the five kinds of Places to know, in their order, the default (all) and the
// chip rules. Pure, no React; the URL codec (urlSchema.ts), the display action and the chips share it, like `ring`.

/** Every kind, in the chips' order: Museums · Theatres · Bridges · Parks · Markets (L-2c §2.4). */
export const SIGHT_KINDS = ['museum', 'theatre', 'bridge', 'park', 'market'] as const;

export type SightKind = (typeof SIGHT_KINDS)[number];

/** Shown while `sight` is absent: every kind. */
export const DEFAULT_SIGHTS: readonly SightKind[] = SIGHT_KINDS;

/** The kind one `sight` item names; undefined for anything else. */
export function sightKindOf(text: string): SightKind | undefined {
  return SIGHT_KINDS.find((kind) => kind === text);
}

/** The kinds given, each once, in the chips' order: the one canonical form of `sight`. */
export function inSightOrder(kinds: Iterable<SightKind>): SightKind[] {
  const given = new Set(kinds);
  return SIGHT_KINDS.filter((kind) => given.has(kind));
}

export function isSightTicked(kind: SightKind, kinds: readonly SightKind[]): boolean {
  return kinds.includes(kind);
}

export function withSightTicked(
  kinds: readonly SightKind[],
  kind: SightKind,
  ticked: boolean,
): SightKind[] {
  return inSightOrder(ticked ? [...kinds, kind] : kinds.filter((on) => on !== kind));
}

/** The only ticked kind: its chip is unavailable, so `sight` is never empty (the ring-chip rule). */
export function isOnlySight(kind: SightKind, kinds: readonly SightKind[]): boolean {
  return kinds.length === 1 && kinds[0] === kind;
}
