// Paint colours for the map, read at start-up from the CSS tokens with getComputedStyle, so styles/tokens.css stays
// the one source of colour (spec §6.1, §7.1; L-2 spec §6). A missing token is a build error, never a silent fallback.
// L-2e §4.8: the map's theme. At night the same keys are read from the `--night-*` tokens (the day name without `--`
// and `map-`, after `--night-`), so no colour lives outside tokens.css; every reader asks for the current theme.

/** The base map's look: day (paper) or Night view (`night=1`). Only the map changes; the panels stay paper. */
export type MapTheme = 'day' | 'night';

let currentTheme: MapTheme = 'day';

/** The theme the map is drawn in now: set before the style is (re)built, read by every layer that adds itself. */
export function getMapTheme(): MapTheme {
  return currentTheme;
}

export function setMapTheme(theme: MapTheme): void {
  currentTheme = theme;
}

export interface MapTokens {
  bg: string;
  surface: string;
  ink: string;
  /** Station symbols and the larger station names (L-2c §2.2). */
  ink2: string;
  ink3: string;
  baseLine: string;
  water: string;
  park: string;
  /** Building blocks from z15, tiled basemap only (L-2 spec §3.9 row 6). */
  building: string;
  streetLabel: string;
  /** River and canal names, tiled basemap only (L-2 spec §3.11). */
  waterLabel: string;
  /** The outline of `Not asked yet` landmarks from z12 (L-2 spec §2.10, t:1504). */
  unknown: string;
  focus: string;
  /** Borough borders at city zoom and their soft halo (L-2c §2.1). */
  boroughLine: string;
  /** Park names (L-2c §2.5). */
  parkLabel: string;
  /** The Thames Path and the shared-use street casing (L-2c §2.3). */
  walk: string;
  /** Town centre boundaries, fill and outline (L-2d §3.6). */
  townCentre: string;
  /** OS area names (Soho, Mayfair) in the TZ's neighbourhood label style (L-2c §2.1; t:391). */
  hoodLabel: string;
  hoodLabelHalo: string;
  /** The selected borough's outline and its faint fill (L-2c §2.1; t:392-393). */
  hoodSelected: string;
  hoodHover: string;
  /** One colour per walking-distance radius (L-2c §4.1, variant 1). */
  ring200: string;
  ring500: string;
  ring1000: string;
  ring2000: string;
}

export function readMapTokens(
  theme: MapTheme = currentTheme,
  root: Element = document.documentElement,
): MapTokens {
  const computed = getComputedStyle(root);
  const read = (dayName: `--${string}`): string => {
    const name = theme === 'night' ? nightName(dayName) : dayName;
    const value = computed.getPropertyValue(name).trim();
    if (value === '') throw new Error(`CSS token ${name} is not defined (styles/tokens.css)`);
    return value;
  };
  return {
    bg: read('--bg'),
    surface: read('--surface'),
    ink: read('--ink'),
    ink2: read('--ink-2'),
    ink3: read('--ink-3'),
    baseLine: read('--base-line'),
    water: read('--water'),
    park: read('--park'),
    building: read('--building'),
    streetLabel: read('--map-street-label'),
    waterLabel: read('--map-water-label'),
    unknown: read('--unknown'),
    focus: read('--focus'),
    boroughLine: read('--borough-line'),
    parkLabel: read('--map-park-label'),
    walk: read('--walk'),
    townCentre: read('--town-centre'),
    hoodLabel: read('--hood-label'),
    hoodLabelHalo: read('--hood-label-halo'),
    hoodSelected: read('--hood-selected'),
    hoodHover: read('--hood-hover'),
    ring200: read('--ring-200'),
    ring500: read('--ring-500'),
    ring1000: read('--ring-1000'),
    ring2000: read('--ring-2000'),
  };
}

/** `--ink-2` → `--night-ink-2`, `--map-street-label` → `--night-street-label`. */
function nightName(dayName: string): string {
  return `--night-${dayName.slice(2).replace(/^map-/, '')}`;
}
