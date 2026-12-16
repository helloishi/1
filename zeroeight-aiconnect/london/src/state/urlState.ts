// The one module that reads and writes the address bar (spec §4.3). It parses the query string into UrlState,
// writes changes with pushState or replaceState, keeps every parameter it does not act on exactly as found, and
// tells subscribers about its own writes and about Back/Forward. Components never touch location or history.

import type { Id } from '../api/model';
import { BASE } from '../config';
import { createEmitter } from '../lib/emitter';
import {
  DEFAULT_URL_STATE,
  KEPT_PARAMS,
  WIRED,
  WIRED_PARAMS,
  isTzParam,
  isWiredParam,
  type HistoryMode,
  type UrlState,
  type WiredParam,
} from './urlSchema';

/** One `key=value` of the query string exactly as it arrived: kept and unknown parameters go back unchanged. */
interface RawParam {
  key: string;
  text: string;
}

interface ParsedUrl {
  state: UrlState;
  /** TZ parameters the app does not act on yet (`lang`, `cat`, `hex`…), as found. */
  kept: RawParam[];
  /** Parameters outside the TZ table (`src=`, `utm_*`), in arrival order; never validated (spec §4.2). */
  unknown: RawParam[];
}

export interface UrlChange {
  /** `app` for the app's own writes, `pop` for Back and Forward. */
  cause: 'app' | 'pop';
  previous: UrlState;
  current: UrlState;
}

/** A change to apply: a value sets the parameter; null resets it to its default, which removes it from the URL. */
export type UrlPatch = { [K in WiredParam]?: UrlState[K] | null };

export interface UpdateOptions {
  /** Overrides the rule "push when a push parameter changes, else replace" (spec §4.3). */
  history?: HistoryMode;
}

/** Changing `anchor` clears these, unless the same update sets them (spec §4.2). */
const ANCHOR_SCOPED: readonly WiredParam[] = ['answer', 'm', 'q'];

/** Everything at its default until initUrlState() reads the address bar, which main.tsx does before the first render. */
let current: ParsedUrl = { state: DEFAULT_URL_STATE, kept: [], unknown: [] };
/** The landmark the page was opened with, until `anchor` moves away from it (`Back to map`, spec §4.4, O-20b). */
let linkedAnchor: Id | undefined;
let started = false;
const changes = createEmitter<UrlChange>();

// ---------------------------------------------------------------- public API

/**
 * Called once at startup, before the first render: normalises the URL with replaceState (bad values dropped,
 * defaults removed, TZ order) and starts following Back/Forward (spec §4.3).
 */
export function initUrlState(): void {
  if (started) return;
  started = true;
  current = parseQuery(location.search);
  linkedAnchor = current.state.anchor;
  const normalised = hrefFor(location.pathname, current);
  if (normalised !== currentHref()) history.replaceState(null, '', normalised);
  window.addEventListener('popstate', onPopState);
}

/** The current state; the same object until the URL changes (a stable snapshot for useSyncExternalStore). */
export function getUrlState(): UrlState {
  return current.state;
}

/**
 * True while the drawer still holds the landmark the page was opened with: one opened by a direct link rather than
 * in the app, which shows `Back to map` (t:1895; spec §4.4, O-20b). Memory only, like the TZ's in-memory flag.
 */
export function isOpenedByLink(landmarkId: Id): boolean {
  return linkedAnchor === landmarkId;
}

export const subscribeUrl = changes.subscribe;

/**
 * Applies a patch. Pushes a history entry when a push parameter (`anchor`, `answer`) changes, else replaces
 * (t:1893), unless `options.history` says otherwise. Kept and unknown parameters stay as they are.
 */
export function updateUrl(patch: UrlPatch, options: UpdateOptions = {}): void {
  const next = applyPatch(current.state, patch);
  commit(
    { ...current, state: next },
    options.history ?? historyFor(current.state, next),
    location.pathname,
  );
}

/** The full reset from the title: the base path with no parameters at all, pushed (t:236, t:1885). */
export function resetUrl(): void {
  commit({ state: DEFAULT_URL_STATE, kept: [], unknown: [] }, 'push', BASE);
}

// ---------------------------------------------------------------- writing

function commit(next: ParsedUrl, mode: HistoryMode, pathname: string): void {
  const href = hrefFor(pathname, next);
  if (href === currentHref()) return;
  if (mode === 'push') {
    history.pushState(null, '', href);
  } else {
    history.replaceState(null, '', href);
  }
  const previous = current.state;
  current = next;
  notify({ cause: 'app', previous, current: next.state });
}

function onPopState(): void {
  const previous = current.state;
  current = parseQuery(location.search);
  notify({ cause: 'pop', previous, current: current.state });
}

function notify(change: UrlChange): void {
  // Once `anchor` leaves the linked landmark, by the app or by Back/Forward, the link is spent for good.
  if (change.current.anchor !== linkedAnchor) linkedAnchor = undefined;
  changes.emit(change);
}

function applyPatch(state: UrlState, patch: UrlPatch): UrlState {
  const next: UrlState = { ...state };
  for (const key of WIRED_PARAMS) {
    if (key in patch) assign(next, key, patch[key] ?? null);
  }
  if (next.anchor !== state.anchor) {
    for (const key of ANCHOR_SCOPED) if (!(key in patch)) assign(next, key, null);
  }
  return next;
}

/** Sets a value in its canonical form: exactly what a reload of the written URL would parse back. */
function assign<K extends WiredParam>(state: UrlState, key: K, value: UrlState[K] | null): void {
  const definition = WIRED[key];
  if (value === null || definition.isDefault(value)) {
    state[key] = definition.defaultValue;
    return;
  }
  state[key] = definition.parse(definition.serialise(value)) ?? definition.defaultValue;
}

function historyFor(previous: UrlState, next: UrlState): HistoryMode {
  const pushParamChanged = WIRED_PARAMS.some(
    (key) =>
      WIRED[key].history === 'push' && serialise(key, previous[key]) !== serialise(key, next[key]),
  );
  return pushParamChanged ? 'push' : 'replace';
}

// ---------------------------------------------------------------- the query string

function parseQuery(search: string): ParsedUrl {
  const state: UrlState = { ...DEFAULT_URL_STATE };
  const seen = new Set<WiredParam>();
  const kept: RawParam[] = [];
  const unknown: RawParam[] = [];

  for (const text of search.replace(/^\?/, '').split('&')) {
    if (text === '') continue;
    const separator = text.indexOf('=');
    const rawKey = separator === -1 ? text : text.slice(0, separator);
    const rawValue = separator === -1 ? '' : text.slice(separator + 1);
    const key = decode(rawKey);

    if (key !== null && isWiredParam(key)) {
      // A repeated parameter: the first one counts; the rest go with the startup normalisation.
      if (seen.has(key)) continue;
      seen.add(key);
      const decoded = decode(rawValue);
      // A value that cannot parse is treated as absent (spec §4.3, step 1).
      const value = decoded === null ? undefined : WIRED[key].parse(decoded);
      if (value !== undefined) assign(state, key, value);
    } else if (key !== null && isTzParam(key)) {
      kept.push({ key, text });
    } else {
      unknown.push({ key: key ?? rawKey, text });
    }
  }
  return { state, kept, unknown };
}

/** Wired parameters in TZ order, then kept ones in TZ order, then unknown ones in arrival order (spec §4.3). */
function buildQuery({ state, kept, unknown }: ParsedUrl): string {
  const wired = WIRED_PARAMS.flatMap((key) => {
    const value = serialise(key, state[key]);
    return value === '' ? [] : [`${key}=${encodeValue(value)}`];
  });
  const keptInOrder = KEPT_PARAMS.flatMap((name) =>
    kept.filter((param) => param.key === name).map((param) => param.text),
  );
  const parts = [...wired, ...keptInOrder, ...unknown.map((param) => param.text)];
  return parts.length === 0 ? '' : `?${parts.join('&')}`;
}

/** '' for a default value, which is never written (t:293). */
function serialise<K extends WiredParam>(key: K, value: UrlState[K]): string {
  const definition = WIRED[key];
  return definition.isDefault(value) ? '' : definition.serialise(value);
}

/** Lists keep literal commas, as the TZ's links read `llm=chatgpt,claude` (t:291; spec §4.3). */
function encodeValue(value: string): string {
  return encodeURIComponent(value).replace(/%2C/gi, ',');
}

function decode(text: string): string | null {
  try {
    return decodeURIComponent(text.replace(/\+/g, ' '));
  } catch {
    return null;
  }
}

function hrefFor(pathname: string, parsed: ParsedUrl): string {
  return `${pathname}${buildQuery(parsed)}${location.hash}`;
}

function currentHref(): string {
  return `${location.pathname}${location.search}${location.hash}`;
}
