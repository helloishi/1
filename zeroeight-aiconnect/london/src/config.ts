// Every named constant of the app: paths, timings, limits and switches (spec §9.3). Change a value here, not in
// the code that uses it. Refs: t:941 (base path), c:6 (API base; c:24 of 2.0.0), t:1300, t:1568, t:1571, t:1548, t:353, t:280;
// L-2c spec §0.1 (contract version), §4.2 (build stamp, service panel switch), §4.7 (owner-confirmed sentences).

// ---------------------------------------------------------------- the contract and this build

/**
 * The backend contract this app is written against (L-2c spec §0.1; L-2d §2.1: 1.7.1 changes nothing the map reads;
 * L-2h: 1.8.1 adds a question's `language`, `dayphase` and `wdays`, which the map reads; 2.0.0 (11 Dec 2026): API at
 * /api/v2, the front under /admin/, the `air_` prefix gone from every field and parameter, optional pagination that the
 * map never asks for, so every list still comes whole): shown in the service panel.
 */
export const CONTRACT_VERSION = '2.0.0';

/** The release name, from vite.config.ts (`LONDON_BUILD`, default `L-2h`); shown in the service panel. */
export const APP_BUILD: string = __APP_BUILD__;

/** When this app bundle was built, ISO time, from vite.config.ts; shown in the service panel. */
export const APP_BUILT_AT: string = __APP_BUILT_AT__;

/**
 * The public build for aimpex.co (`LONDON_PUBLIC=1`, vite.config.ts; docs/map-public-api.md): no account at all. It
 * never reads or writes the air_jwt cookie, sends no Authorization, never ends a session (a 401 is an ordinary error),
 * shows no Sign in, Sign out, `← AI check` or Service, and has no `Seen by` (never asks for /offerings or /places).
 */
export const PUBLIC_MODE: boolean = __APP_PUBLIC__;

/**
 * The service panel next to `Sign out` (L-2c spec §4.2, Q-10). Build-time switch `VITE_SERVICE_PANEL`: anything but
 * `off` turns it on (night default of 30 Nov 2026: on, the owner asked for it). With `off` the button is gone and the
 * drawer keeps L-2a's yellow failed-answer lines. Always off in the public build.
 */
export const SERVICE_PANEL_ENABLED: boolean =
  import.meta.env.VITE_SERVICE_PANEL !== 'off' && !PUBLIC_MODE;

/**
 * `How we count` sentences only the owner can vouch for (L-2c spec §4.7, `{owner-confirm}`): shown only after the
 * owner's yes. `REPEATED_ASKING`: "…, more than once over time"; `NO_PAID_PLACEMENT`: "Nobody can pay to appear on
 * this map." Both false until confirmed.
 */
export const METHODOLOGY_CONFIRMED = {
  REPEATED_ASKING: false,
  NO_PAID_PLACEMENT: false,
} as const;

/** The base path London is served under (`base` in vite.config.ts; t:941). Ends with a slash. */
export const BASE = import.meta.env.BASE_URL;

/**
 * Every API request goes here (contract 2.0.0 c:4, c:15, c:24; t:942 predates the move from /api/air/v1). The public
 * build asks another origin's API (`LONDON_API_ORIGIN`, default https://aiconnectplaces.com), with no token.
 */
export const API_BASE: string = PUBLIC_MODE ? `${__APP_API_ORIGIN__}/api/v2` : '/api/v2';

/** Devise's sign-in page: a user navigation, never a request (c:18-19; c:27-28 of 2.0.0). */
export const SIGN_IN_PATH = '/users/sign_in';
// L-2l (owner, 6 Dec 2026): the way back to AI check, same origin (AI check opens the map from its `Map ↗`). Contract
// 2.0.0 c:13: the whole front lives under /admin/ (was /ai-connect/).
export const AI_CHECK_PATH = '/admin/';

/** Devise's sign-out form action (c:21-25; c:30-34 of 2.0.0). */
export const SIGN_OUT_PATH = '/users/sign_out';

/** The zeroeight landing for the `08 zeroeight` link. Empty = plain text until the owner gives it (O-17). */
export const LANDING_URL: string = ''; // typed wide: the header tests it for ''

// ---------------------------------------------------------------- timings (ms)

/** Slice changes wait this long before new mention requests (t:1300). */
export const DEBOUNCE_MS = 200;

/** `view` is written this long after a user's `moveend` (t:1568); the focus list is rebuilt after it too (§6.8). */
export const VIEW_WRITE_MS = 300;

/** Hover delay before the landmark tooltip (t:1571). */
export const TOOLTIP_DELAY_MS = 120;

/** Camera flights on selection and framing (t:1548). */
export const FLY_MS = 600;

/** Symbol fade and paint transitions on the map (t:353). MapLibre's default is 300. */
export const FADE_MS = 150;

/** After this long, a loading text becomes `Still loading…` (t:280). */
export const STILL_LOADING_MS = 8000;

/** Search says it found nothing once typing has paused this long, not on every key (L-2 spec §2.7). */
export const TYPING_ANNOUNCE_MS = 500;

// ---------------------------------------------------------------- limits and switches

/** At most this many API calls at once, through one shared queue (spec §5.4). */
export const MAX_PARALLEL_REQUESTS = 4;

/**
 * The fraction columns `Named (of N)` and `In AI's first 3 (of N)`, their share bars and the small-sample style.
 * On since L-2a: O-8 and O-20 closed by the owner, 19 Nov 2026 (L-2 spec §2.1, Revision 3 R-12).
 */
export const PLACES_FRACTIONS = true;

/**
 * A town centre's card lists our landmarks inside its boundary or within this many metres of its edge (L-2d §3.8,
 * Q-7 night default). PROPOSED L-2d.
 */
export const TOWN_CENTRE_LANDMARK_METRES = 250;

/** Parks drawn at z9–11 must be at least this large, in hectares; from z12 every park in the file (spec §6.3). */
export const PARK_MIN_HA_CITY = 10;

/** The `Reset (n)` button is hidden, not disabled, when nothing is to reset (spec §2.2; t:260 shows only n > 0). */
export const HIDE_RESET_WHEN_ZERO: boolean = true; // typed wide: FiltersHeader tests it

// ---------------------------------------------------------------- AI magnets (L-2e spec §4.13, Q-6)

/** AI magnets read at most this many recent counted answers at each landmark. PROPOSED L-2e. */
export const MAGNET_ANSWERS_PER_LANDMARK = 48;

/** AI magnets stop after this many requests in one read, and say so. PROPOSED L-2e. */
export const MAGNET_MAX_REQUESTS = 1200;
