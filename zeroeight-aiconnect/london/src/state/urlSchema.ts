// The whole TZ URL parameter table (t:295-320): what each parameter the app acts on may hold, its default, how it is
// written, and whether changing it adds a history entry. Every other TZ parameter is `kept`: written back as found.
// Ids stand in for slugs and codes until the backend has them (O-2, B-13). Spec §4.2, §4.3; L-2 spec §4.

import type { Id } from '../api/model';
import { isLondonDate, todayLondon, type LondonDate } from '../lib/dates';
import { sortedIds } from '../lib/ids';
import {
  DEFAULT_LAYERS,
  DEFAULT_RING,
  inLayerOrder,
  inRadiusOrder,
  layerTokenOf,
  ringRadiusOf,
  type LayerToken,
  type RingRadius,
} from './layers';
import { DEFAULT_SIGHTS, inSightOrder, sightKindOf, type SightKind } from './sights';

/** Every parameter of the TZ table, in its order (t:295-320). Written URLs follow this order (spec §4.3). */
const TZ_PARAMS = [
  'mode',
  'lang',
  'llm',
  'period',
  'to',
  'fill',
  'cat',
  'q',
  'atype',
  'lines',
  'hood',
  'borough',
  'street',
  'layers',
  'hex',
  'plaque',
  'ring',
  'top',
  'ptype',
  'color',
  'dist',
  'anchor',
  'place',
  'tab',
  'answer',
  'm',
  'split',
  'cols',
  'sort',
  'cmp',
  'web',
  'rev',
  'intro',
  'legend',
  'view',
  // L-2c §6.1: not in the TZ table. The kinds of Places to know, after the TZ list so old links keep their order.
  'sight',
  // L-2e §4.8, §6: Night view of the base map, `1` or absent, after the L-2c parameters. PROPOSED L-2e.
  'night',
  // L-2h: a question's time of day (a /dayphases id) and the Europe view (`area=europe`), after `night`. PROPOSED L-2h.
  'phase',
  'area',
  // L-2m (owner, 6 Dec 2026): the map seen by one business, a /places id. Not the TZ's `place` (a named place's drawer,
  // t:274, t:312). After `area`. PROPOSED L-2m.
  'as',
] as const;

export type TzParam = (typeof TZ_PARAMS)[number];

// ---------------------------------------------------------------- value types

// Each enum's values are listed once; its type and its codec both come from the list.

const PERIOD_VALUES = ['1d', '7d', '30d'] as const;
export type PeriodValue = (typeof PERIOD_VALUES)[number];

/**
 * `notnamed` and `sources` are kept in the URL, but their tabs are hidden at L-1 and Places shows (O-10). L-2e adds
 * `words` after the TZ values (§4.2, §6); `sources` opens Words at its Links section.
 */
const TAB_VALUES = ['places', 'questions', 'answers', 'notnamed', 'sources', 'words'] as const;
export type TabValue = (typeof TAB_VALUES)[number];

/** t:314 gives `named.desc`; the other keys and `.asc` are ours. `named.*` and `top3.*` act only with fractions on. */
const SORT_VALUES = [
  'named.desc',
  'named.asc',
  'top3.desc',
  'top3.asc',
  'place.asc',
  'place.desc',
] as const;
export type SortValue = (typeof SORT_VALUES)[number];

/** The camera: lng and lat with 5 decimals, zoom with 2 (t:320, t:1568). */
export interface CameraView {
  lng: number;
  lat: number;
  zoom: number;
}

/** The parameters the app acts on ("wired"), with absent ones at their defaults. */
export interface UrlState {
  /** Absent = whole London. Written 300 ms after a user's move; `Whole London` removes it. */
  view: CameraView | undefined;
  /** The selected landmark (point id). Changing it clears `answer`, `m` and `q`. */
  anchor: Id | undefined;
  tab: TabValue;
  /** The open answer (response id); acts only with `anchor` (t:313, t:1395). */
  answer: Id | undefined;
  /** The highlighted mention: its 1-based ordinal (O-23). */
  m: number | undefined;
  /** Question ids of the selected landmark; [] = all (t:303). */
  q: readonly Id[];
  /** llm ids; [] = all models (t:299). */
  llm: readonly Id[];
  period: PeriodValue;
  /** The window's last day; undefined = today in Europe/London (O-5). */
  to: LondonDate | undefined;
  sort: SortValue;
  /** A district id; a filter only at L-1 (t:264). */
  hood: Id | undefined;
  /** The layer tokens that are on, in TZ order (t:306); absent = every token but `coverage` (L-2 spec §4). */
  layers: readonly LayerToken[];
  /** Walking-distance radii in metres, ascending (t:309); absent = 500 and 1000. Never empty. */
  ring: readonly RingRadius[];
  /** The kinds of Places to know shown while `sights` is on (L-2c §6.1); absent = all five. Never empty. */
  sight: readonly SightKind[];
  /** Night view of the base map (L-2e §4.8): `night=1`; absent = day. Never set by the clock or the system theme. */
  night: boolean;
  /**
   * L-2h: the language of the questions, as the contract's `language.code` (`french`, not ISO `fr`); absent = any. The
   * TZ's `lang` (t:298), wired at last; a filter, in `Reset (n)`.
   */
  lang: string | undefined;
  /** L-2h: a day phase id (contract 1.8.1 /dayphases); absent = any time of day. A filter, in `Reset (n)`. */
  phase: Id | undefined;
  /** L-2h: `europe` shows the Europe view over the map; absent = London. Push, never in `Reset (n)`. */
  area: AreaValue | undefined;
  /**
   * L-2m: `Seen by`, a /places id: only that business's questions count, so its landmarks are drawn and the others are
   * quiet. Absent = all landmarks. Push, so Back returns to the previous view; never in `Reset (n)`.
   */
  as: Id | undefined;
}

const AREA_VALUES = ['europe'] as const;
export type AreaValue = (typeof AREA_VALUES)[number];

export type WiredParam = keyof UrlState;

export type HistoryMode = 'push' | 'replace';

export interface ParamDefinition<T> {
  /** The value when the parameter is absent; never written (t:293, t:1393). */
  defaultValue: T;
  /** Syntax only; data checks run after their query succeeds (spec §4.3). undefined = cannot parse → dropped. */
  parse: (raw: string) => T | undefined;
  /** Only called for non-default values. */
  serialise: (value: T) => string;
  isDefault: (value: T) => boolean;
  /** Push parameters add a history entry when their value changes (t:274, t:1893). */
  history: HistoryMode;
}

// ---------------------------------------------------------------- codecs

interface Codec<T> {
  parse: (raw: string) => T | undefined;
  serialise: (value: T) => string;
}

const POSITIVE_INT_PATTERN = /^[1-9]\d*$/;

/** A positive integer: ids, and the 1-based mention ordinal. */
const positiveIntCodec: Codec<number> = {
  parse: (raw) =>
    POSITIVE_INT_PATTERN.test(raw) && Number.isSafeInteger(Number(raw)) ? Number(raw) : undefined,
  serialise: String,
};

/** A comma list of ids, deduplicated and sorted ascending (spec §4.3). One bad item makes the whole value bad. */
const idListCodec: Codec<readonly Id[]> = {
  parse: (raw) => {
    const ids = raw.split(',').map(positiveIntCodec.parse);
    return ids.every((id) => id !== undefined) ? sortedIds(ids) : undefined;
  },
  serialise: (ids) => ids.join(','),
};

/**
 * A comma list over a fixed vocabulary (`layers`, `ring`), deduplicated and in the vocabulary's own order (L-2 spec
 * §4). One item outside it makes the whole value bad, as in idListCodec; so does an empty value or item.
 */
function fixedListCodec<T extends string | number>(
  itemOf: (text: string) => T | undefined,
  inOrder: (items: Iterable<T>) => T[],
): Codec<readonly T[]> {
  return {
    parse: (raw) => {
      const items = raw.split(',').map(itemOf);
      return items.every((item) => item !== undefined) ? inOrder(items) : undefined;
    },
    serialise: (items) => inOrder(items).join(','),
  };
}

function enumCodec<T extends string>(values: readonly T[]): Codec<T> {
  return {
    parse: (raw) => values.find((value) => value === raw),
    serialise: (value) => value,
  };
}

/** L-2h `lang`: a contract language code, lower-case letters, `-` or `_`, at most 32 characters. */
const LANGUAGE_CODE_PATTERN = /^[a-z][a-z_-]{0,31}$/;
const languageCodec: Codec<string> = {
  parse: (raw) => (LANGUAGE_CODE_PATTERN.test(raw) ? raw : undefined),
  serialise: (code) => code,
};

const dateCodec: Codec<LondonDate> = {
  parse: (raw) => (isLondonDate(raw) ? raw : undefined),
  serialise: (date) => date,
};

/** A switch written as `1` when on and left out when off (L-2e `night`). */
const flagCodec: Codec<boolean> = {
  parse: (raw) => (raw === '1' ? true : undefined),
  serialise: () => '1',
};

const viewCodec: Codec<CameraView> = {
  parse: (raw) => {
    const parts = raw.split(',');
    if (parts.length !== 3 || parts.some((part) => part.trim() === '')) return undefined;
    const [lng, lat, zoom] = parts.map(Number);
    if (lng === undefined || lat === undefined || zoom === undefined) return undefined;
    if (!(Math.abs(lng) <= 180 && Math.abs(lat) <= 90 && zoom >= 0 && zoom <= 24)) return undefined;
    return { lng, lat, zoom };
  },
  serialise: ({ lng, lat, zoom }) => `${lng.toFixed(5)},${lat.toFixed(5)},${zoom.toFixed(2)}`,
};

// ---------------------------------------------------------------- definition builders

function optional<T>(codec: Codec<T>, history: HistoryMode): ParamDefinition<T | undefined> {
  return {
    defaultValue: undefined,
    parse: codec.parse,
    serialise: (value) => (value === undefined ? '' : codec.serialise(value)),
    isDefault: (value) => value === undefined,
    history,
  };
}

function withDefault<T extends string>(codec: Codec<T>, defaultValue: T): ParamDefinition<T> {
  return {
    defaultValue,
    ...codec,
    isDefault: (value) => value === defaultValue,
    history: 'replace',
  };
}

function list(codec: Codec<readonly Id[]>): ParamDefinition<readonly Id[]> {
  return {
    defaultValue: [],
    ...codec,
    isDefault: (value) => value.length === 0,
    history: 'replace',
  };
}

/**
 * A list whose default is not empty (`layers`, `ring`), which list() cannot express. Values compare in their
 * serialised form, which the codec makes canonical, so the default in any order is never written (L-2 spec §4).
 */
function tokenSet<T>(
  codec: Codec<readonly T[]>,
  defaultValue: readonly T[],
): ParamDefinition<readonly T[]> {
  const defaultText = codec.serialise(defaultValue);
  return {
    defaultValue,
    ...codec,
    isDefault: (value) => codec.serialise(value) === defaultText,
    history: 'replace',
  };
}

// ---------------------------------------------------------------- the wired parameters (spec §4.2)

export const WIRED: { readonly [K in WiredParam]: ParamDefinition<UrlState[K]> } = {
  view: optional(viewCodec, 'replace'),
  anchor: optional(positiveIntCodec, 'push'),
  tab: withDefault(enumCodec(TAB_VALUES), 'places'),
  answer: optional(positiveIntCodec, 'push'),
  m: optional(positiveIntCodec, 'replace'),
  q: list(idListCodec),
  llm: list(idListCodec),
  period: withDefault(enumCodec(PERIOD_VALUES), '30d'),
  // Today is the default, so an explicit `to` equal to today is not written either.
  to: {
    ...optional(dateCodec, 'replace'),
    isDefault: (date) => date === undefined || date === todayLondon(),
  },
  sort: withDefault(enumCodec(SORT_VALUES), 'named.desc'),
  // Replace while `hood` only filters; push once the neighbourhood drawer exists (t:274).
  hood: optional(positiveIntCodec, 'replace'),
  // The Display popover (L-2 spec §2.8): replace, and never in `Reset (n)`, as they change only the view (t:249).
  layers: tokenSet(fixedListCodec(layerTokenOf, inLayerOrder), DEFAULT_LAYERS),
  ring: tokenSet(fixedListCodec(ringRadiusOf, inRadiusOrder), DEFAULT_RING),
  sight: tokenSet(fixedListCodec(sightKindOf, inSightOrder), DEFAULT_SIGHTS),
  // L-2e §4.8: replace, and never in `Reset (n)`, as it changes only the look of the map.
  night: { defaultValue: false, ...flagCodec, isDefault: (on) => !on, history: 'replace' },
  // L-2h: the question filters replace, like `llm`; the Europe view pushes, so Back returns to London.
  lang: optional(languageCodec, 'replace'),
  phase: optional(positiveIntCodec, 'replace'),
  area: optional(enumCodec(AREA_VALUES), 'push'),
  as: optional(positiveIntCodec, 'push'),
};

/** The wired parameters in TZ order. */
export const WIRED_PARAMS: readonly WiredParam[] = TZ_PARAMS.filter(
  (name): name is WiredParam => name in WIRED,
);

/** TZ parameters the app does not act on yet: kept exactly as found (spec §4.2). */
export const KEPT_PARAMS: readonly TzParam[] = TZ_PARAMS.filter((name) => !(name in WIRED));

/** Everything at its default: the URL with no parameters. */
export const DEFAULT_URL_STATE: UrlState = {
  view: WIRED.view.defaultValue,
  anchor: WIRED.anchor.defaultValue,
  tab: WIRED.tab.defaultValue,
  answer: WIRED.answer.defaultValue,
  m: WIRED.m.defaultValue,
  q: WIRED.q.defaultValue,
  llm: WIRED.llm.defaultValue,
  period: WIRED.period.defaultValue,
  to: WIRED.to.defaultValue,
  sort: WIRED.sort.defaultValue,
  hood: WIRED.hood.defaultValue,
  layers: WIRED.layers.defaultValue,
  ring: WIRED.ring.defaultValue,
  sight: WIRED.sight.defaultValue,
  night: WIRED.night.defaultValue,
  lang: WIRED.lang.defaultValue,
  phase: WIRED.phase.defaultValue,
  area: WIRED.area.defaultValue,
  as: WIRED.as.defaultValue,
};

/** Number of days for a period value (t:300). */
export const PERIOD_DAYS: Record<PeriodValue, number> = { '1d': 1, '7d': 7, '30d': 30 };

export function isWiredParam(name: string): name is WiredParam {
  return name in WIRED;
}

export function isTzParam(name: string): name is TzParam {
  return (TZ_PARAMS as readonly string[]).includes(name);
}
