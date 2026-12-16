// Every URL change the app makes, named once so all areas behave the same: the selection and drawer levels, the
// filters, the Display layers and rings, the camera's `view`, the resets, and dropping a value its data proved invalid.
// With features/landmark/state/drawerActions.ts, the only callers of updateUrl. Spec §2.2, §4.2-§4.4; L-2 spec §4.

import type { Id } from '../api/model';
import type { LondonDate } from '../lib/dates';
import { isOnlyLayerOn, withLayerShown, type LayerToken, type RingRadius } from './layers';
import { nextLlm } from './modelChoice';
import type { SightKind } from './sights';
import {
  WIRED,
  type AreaValue,
  type CameraView,
  type PeriodValue,
  type TabValue,
  type UrlState,
  type WiredParam,
} from './urlSchema';
import { getUrlState, resetUrl, updateUrl, type UrlPatch } from './urlState';

/**
 * The filters L-1 applies, counted and removed by `Reset (n)`. Kept parameters are never touched (spec §2.2); a
 * filter joins this list when the build that shows it lands (spec §9.6).
 */
const APPLIED_FILTERS: readonly WiredParam[] = [
  'period',
  'to',
  'llm',
  'q',
  'hood',
  'lang',
  'phase',
];

// ---------------------------------------------------------------- selection and drawer levels (push)

/** Selects a landmark. `answer`, `m` and `q` are cleared with it (spec §4.2). */
export function selectLandmark(id: Id): void {
  updateUrl({ anchor: id });
}

/** `×`: closes everything: removes `anchor`, `answer`, `m`, `q` and `tab` (spec §4.4). */
export function closeDrawer(): void {
  updateUrl({ anchor: null, answer: null, m: null, q: null, tab: null });
}

/** `Esc` and `←`: one level up: answer → landmark → closed (spec §4.4). */
export function goUpOneLevel(): void {
  const { anchor, answer } = getUrlState();
  if (anchor !== undefined && answer !== undefined) {
    updateUrl({ answer: null, m: null });
  } else {
    closeDrawer();
  }
}

/** Opens an answer at the answer level, optionally with a highlighted mention ordinal (t:1883). */
export function openAnswer(answerId: Id, mention?: number): void {
  updateUrl({ answer: answerId, m: mention ?? null });
}

// ---------------------------------------------------------------- inside the drawer (replace)

/** Highlights a mention in the open answer. */
export function setMention(mention: number | undefined): void {
  updateUrl({ m: mention ?? null });
}

/** Switches the drawer tab. */
export function setTab(tab: TabValue): void {
  updateUrl({ tab });
}

// ---------------------------------------------------------------- filters (replace)

/** `1 day · 7 days · 30 days` (t:262). */
export function setPeriod(period: PeriodValue): void {
  updateUrl({ period });
}

/** `Up to: {date}` (t:262); today is the default and is never written. */
export function setUpTo(date: LondonDate): void {
  updateUrl({ to: date });
}

/**
 * A `Model` chip, in the header or the Answers tab (L-2 spec §2.4, option B): ticks or unticks the model over every
 * known model (`universe`); choosing them all clears `llm`. Callers never untick the last ticked chip (O-35).
 */
export function toggleModelChip(modelId: Id, universe: readonly Id[]): void {
  updateUrl({ llm: nextLlm(modelId, getUrlState().llm, universe) });
}

/** L-2h `Language` chips: a contract language code, or null for any language. */
export function setLanguage(code: string | null): void {
  updateUrl({ lang: code });
}

/** L-2h `Time of day` chips: a day phase id, or null for any time of day. */
export function setDayphase(id: Id | null): void {
  updateUrl({ phase: id });
}

/** L-2h `London | Europe`: `area=europe` or absent (push, so Back returns to the other view). */
export function setArea(area: AreaValue | null): void {
  updateUrl({ area });
}

/** L-2h: an `Outside the map` row of a point drawn on Europe: shows Europe and opens its drawer, one history entry. */
export function openOnEurope(id: Id): void {
  updateUrl({ area: 'europe', anchor: id });
}

/** A neighbourhood chosen in search: sets `hood`, which only filters on 1.6.0 (t:274). */
export function selectNeighbourhood(id: Id): void {
  updateUrl({ hood: id });
}

/** A district chosen in the Neighbourhood dropdown: sets `hood`; the map frames its landmarks (L-2 spec §2.5.2). */
export function chooseNeighbourhood(id: Id): void {
  updateUrl({ hood: id });
}

/**
 * `Whole London` in the Neighbourhood dropdown: clears `hood` and `view` even when `hood` is already absent, so a moved
 * camera comes back; with no landmark open the map shows whole London, with one open it stays on it (O-38).
 */
export function clearNeighbourhood(): void {
  updateUrl({ hood: null, view: null });
}

/**
 * L-2m `Seen by`: one business, or all landmarks (null). The open landmark and its answer close, since its questions
 * change; the camera stays.
 */
export function chooseSeenBy(placeId: Id | null): void {
  updateUrl({ as: placeId, anchor: null, answer: null, m: null, q: null });
}

/** How many applied filters differ from their defaults: the n of `Reset (n)` (t:260). */
export function countAppliedFilters(state: UrlState): number {
  return APPLIED_FILTERS.filter((name) => !isDefault(name, state[name])).length;
}

/** `Reset (n)` and `· Reset filters`: removes exactly the applied filters; view and selection stay. */
export function resetFilters(): void {
  const cleared: UrlPatch = Object.fromEntries(APPLIED_FILTERS.map((name) => [name, null]));
  updateUrl(cleared, { history: 'replace' });
}

// ---------------------------------------------------------------- display (replace)

// `layers` and `ring` change only how the map looks, so `Reset (n)` leaves them; the title's full reset clears them
// (t:249, t:260; L-2 spec §2.8).

/**
 * A `Display` switch: shows or hides one layer token; every other token stays as found, those without a row included.
 * Hiding the only token on does nothing: an empty `layers` would read back as every layer on (L-2 spec §4).
 */
export function setLayerShown(token: LayerToken, shown: boolean): void {
  const { layers } = getUrlState();
  if (!shown && isOnlyLayerOn(token, layers)) return;
  updateUrl({ layers: withLayerShown(layers, token, shown) });
}

/** The `Walking distance` chips: the radii to draw, written sorted and once each. Never empty: [] does nothing. */
export function setRingRadii(radii: readonly RingRadius[]): void {
  if (radii.length === 0) return;
  updateUrl({ ring: radii });
}

/** The `Places to know` chips (L-2c §6.1): the kinds to show, written in order and once each. [] does nothing. */
export function setSightKinds(kinds: readonly SightKind[]): void {
  if (kinds.length === 0) return;
  updateUrl({ sight: kinds });
}

/** The `Night view` switch (L-2e §4.8): `night=1` or absent. Only the base map's look changes. */
export function setNightView(on: boolean): void {
  updateUrl({ night: on ? true : null });
}

// ---------------------------------------------------------------- camera and resets

/** The camera after the user's own move, written 300 ms after it ends (t:1568). */
export function setView(view: CameraView): void {
  updateUrl({ view }, { history: 'replace' });
}

/** `Whole London`: removes `view`; filters and the selection stay (t:254). */
export function clearView(): void {
  updateUrl({ view: null });
}

/** The title button: whole London, default filters and Display, drawer closed (t:236). */
export function fullReset(): void {
  // L-2m: `Seen by` stays: the reset clears the view and the filters, and the camera comes back to the business's landmarks.
  const { as } = getUrlState();
  resetUrl();
  if (as !== undefined) updateUrl({ as }, { history: 'replace' });
}

// ---------------------------------------------------------------- data checks

/**
 * Step 2 of URL validation: drops values their loaded data proved invalid, without adding a history entry, so Back
 * never returns to a broken link (spec §4.3).
 */
export function dropInvalid(patch: UrlPatch): void {
  updateUrl(patch, { history: 'replace' });
}

function isDefault<K extends WiredParam>(name: K, value: UrlState[K]): boolean {
  return WIRED[name].isDefault(value);
}
