// The vocabulary of `layers` and `ring` (t:306, t:309): the TZ's layer tokens in order, the `anchors` synonym, the
// default set, the walking-distance radii and the Display rows with the copy keys of their words. Pure, no React;
// the URL codecs (urlSchema.ts), the display actions and the Display popover share it. L-2 spec §2.8, §2.9, §4;
// L-2c §6.1 (`walks`, `sights`); L-2d §3.5 (`centres`).

import type { copy } from '../copy/en';

// ---------------------------------------------------------------- layer tokens (t:306)

/**
 * Every layer token of the TZ, in its order (t:306), then L-2c's two (§6.1, lead decision L2c-3): `walks` and
 * `sights` come after the TZ list, so old links keep their order; then L-2d's `centres` (§3.5), for the same reason,
 * and L-2e's `aistreets` (§4.9, §6), and L-2i's `aiareas` (on by default).
 * A written `layers` value follows this order.
 */
export const LAYER_TOKENS = [
  'places',
  'hex',
  'rays',
  'rings',
  'landmarks',
  'coverage',
  'streets',
  'hoods',
  'rail',
  'boroughs',
  'walks',
  'sights',
  'centres',
  'aistreets',
  'aiareas',
] as const;

export type LayerToken = (typeof LAYER_TOKENS)[number];

/** t:306 "`anchors` — синоним": read as `landmarks`, always written back as `landmarks`. */
const LAYER_SYNONYMS: ReadonlyMap<string, LayerToken> = new Map([['anchors', 'landmarks']]);

/**
 * Off while `layers` is absent: `coverage` (t:306 "coverage выкл."), `sights` («по запросу», L-2c §2.4) and `centres`
 * (L-2d §3.5, Q-2 night default: off) and `aistreets` (L-2e §4.9: off by default, signed in only).
 */
const OFF_BY_DEFAULT: readonly LayerToken[] = ['coverage', 'sights', 'centres', 'aistreets'];

/** On while `layers` is absent: every other token, `walks` included (Q-6 night default); zoom rules apply on top. */
export const DEFAULT_LAYERS: readonly LayerToken[] = LAYER_TOKENS.filter(
  (token) => !OFF_BY_DEFAULT.includes(token),
);

/** The token one `layers` item names, the synonym included; undefined for anything else, '' included. */
export function layerTokenOf(text: string): LayerToken | undefined {
  return LAYER_SYNONYMS.get(text) ?? LAYER_TOKENS.find((token) => token === text);
}

/** The tokens given, each once, in TZ order: the one canonical form of a set of layers. */
export function inLayerOrder(tokens: Iterable<LayerToken>): LayerToken[] {
  const given = new Set(tokens);
  return LAYER_TOKENS.filter((token) => given.has(token));
}

export function isLayerOn(token: LayerToken, layers: readonly LayerToken[]): boolean {
  return layers.includes(token);
}

/** The set after showing or hiding one token. Every other token stays as it was, those without a row included. */
export function withLayerShown(
  layers: readonly LayerToken[],
  token: LayerToken,
  shown: boolean,
): LayerToken[] {
  return inLayerOrder(shown ? [...layers, token] : layers.filter((on) => on !== token));
}

/**
 * The only token on: hiding it would leave `layers` empty, which the codec rejects, so a reload would turn every
 * layer on. Its switch is unavailable and the action ignores it (L-2 spec §2.8 "Never zero layers", §4).
 */
export function isOnlyLayerOn(token: LayerToken, layers: readonly LayerToken[]): boolean {
  return layers.length === 1 && layers[0] === token;
}

// ---------------------------------------------------------------- walking-distance radii (t:309, t:414)

/** The radii in metres, ascending (t:309, t:414). Each has its chip and ring words in copy.display, never computed. */
export const RING_RADII = [200, 500, 1000, 2000] as const;

export type RingRadius = (typeof RING_RADII)[number];

/** Drawn while `ring` is absent: 500 m and 1 km (t:250, t:309). */
export const DEFAULT_RING: readonly RingRadius[] = [500, 1000];

/** The radius one `ring` item names, written exactly so: '500', never '0500' or '500.0'. */
export function ringRadiusOf(text: string): RingRadius | undefined {
  return RING_RADII.find((radius) => String(radius) === text);
}

/** The radii given, each once, ascending: the one canonical form of `ring`. */
export function inRadiusOrder(radii: Iterable<RingRadius>): RingRadius[] {
  const given = new Set(radii);
  return RING_RADII.filter((radius) => given.has(radius));
}

export function isRadiusTicked(radius: RingRadius, radii: readonly RingRadius[]): boolean {
  return radii.includes(radius);
}

/** The radii after ticking or unticking one chip. */
export function withRadiusTicked(
  radii: readonly RingRadius[],
  radius: RingRadius,
  ticked: boolean,
): RingRadius[] {
  return inRadiusOrder(ticked ? [...radii, radius] : radii.filter((on) => on !== radius));
}

/** The only ticked radius: its chip is unavailable, so `ring` is never empty (L-2 spec §2.8, §4). */
export function isOnlyRadius(radius: RingRadius, radii: readonly RingRadius[]): boolean {
  return radii.length === 1 && radii[0] === radius;
}

// ---------------------------------------------------------------- the Display rows on 1.6.0 (L-2 spec §2.8)

type DisplayCopy = typeof copy.display;

/** A group of rows, by the key of its label in copy.display. */
export type DisplayGroup = Extract<keyof DisplayCopy, 'onTheMap' | 'baseMap'>;

/** A row's words: its label is `copy.display[words]`, its explanation `copy.display.explain[words]`. */
export type DisplayWords = keyof DisplayCopy & keyof DisplayCopy['explain'];

export interface DisplayRow {
  token: LayerToken;
  group: DisplayGroup;
  words: DisplayWords;
}

/**
 * The rows `Display` shows on 1.6.0, in TZ order (t:250-251, t:1767). The other tokens get a row when their data
 * exists (№1, №3, №7); until then they stay in `layers` exactly as found.
 */
export const DISPLAY_ROWS: readonly DisplayRow[] = [
  { token: 'rings', group: 'onTheMap', words: 'walkingDistance' },
  { token: 'landmarks', group: 'onTheMap', words: 'landmarks' },
  // L-2e §4.9: AI data, so under `On the map`, which shows only while signed in.
  { token: 'aistreets', group: 'onTheMap', words: 'aiStreets' },
  // L-2i §B: on by default, signed in only; draws only while a landmark is open.
  { token: 'aiareas', group: 'onTheMap', words: 'aiAreas' },
  { token: 'streets', group: 'baseMap', words: 'streets' },
  { token: 'rail', group: 'baseMap', words: 'rail' },
  { token: 'boroughs', group: 'baseMap', words: 'boroughs' },
  // L-2c §2.3, §2.4: map context from open data, signed out too.
  { token: 'walks', group: 'baseMap', words: 'walks' },
  { token: 'sights', group: 'baseMap', words: 'sights' },
  // L-2d §3.5: map context from open data (GLA, FSA), signed out too.
  { token: 'centres', group: 'baseMap', words: 'townCentres' },
];
