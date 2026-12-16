// The one set of landmark shapes, as SVG on a grid of CSS pixels (spec §6.4; t:357, t:1509, t:1516, t:1738,
// t:1753). registerIcons.ts rasterises them into map images; the legend's inline SVG reuses them later (L-2).
// Colours always come from the CSS tokens, so no raw hex lives here.

export type IconName =
  | 'plaque'
  | 'plaque-dot'
  | 'plaque-selected'
  | 'plaque-focus'
  | 'plaque-selected-focus'
  | 'group-frame';

export interface IconColours {
  ink: string;
  /** The light colour on and around plaques: the TZ's "white" pictogram (t:357) and the selection ring. */
  surface: string;
  focus: string;
}

/** A 9-slice image for `icon-text-fit`, in CSS px: the band that stretches on each axis, and the text box. */
export interface NineSlice {
  stretch: readonly [from: number, to: number];
  content: readonly [left: number, top: number, right: number, bottom: number];
}

export interface IconShape {
  /** Width and height in CSS px. */
  size: number;
  /** The SVG content on a size × size grid. */
  body: (colours: IconColours) => string;
  nineSlice?: NineSlice;
}

/** The "other" pictogram, a dot: the type codes are missing on 1.6.0, so every type uses it (t:366, B-11). */
const DOT_DIAMETER_PX = 4;

/** 16×16 --ink, radius 3 (t:357). */
function plaque(colours: IconColours): string {
  return `<rect width="16" height="16" rx="3" fill="${colours.ink}"/>`;
}

export const ICON_SHAPES: Readonly<Record<IconName, IconShape>> = {
  plaque: { size: 16, body: plaque },

  // The plaque with a light dot in its middle, shown from z12 (t:357-366).
  'plaque-dot': {
    size: 16,
    body: (colours) =>
      `${plaque(colours)}<circle cx="8" cy="8" r="${String(DOT_DIAMETER_PX / 2)}" fill="${colours.surface}"/>`,
  },

  // 20×20 --ink radius 3 inside a 2 px --surface ring and a 1 px --ink ring: 26×26 overall (t:1753).
  'plaque-selected': {
    size: 26,
    body: (colours) =>
      `<rect width="26" height="26" rx="6" fill="${colours.ink}"/>` +
      `<rect x="1" y="1" width="24" height="24" rx="5" fill="${colours.surface}"/>` +
      `<rect x="3" y="3" width="20" height="20" rx="3" fill="${colours.ink}"/>`,
  },

  // A 2 px --focus ring 2 px outside the 16 px plaque, its corners following the plaque's (t:1509).
  'plaque-focus': {
    size: 24,
    body: (colours) =>
      `<rect x="1" y="1" width="22" height="22" rx="6" fill="none" stroke="${colours.focus}" stroke-width="2"/>`,
  },

  // The same ring 2 px outside the 26 px selected plaque (t:1509, t:1753).
  'plaque-selected-focus': {
    size: 34,
    body: (colours) =>
      `<rect x="1" y="1" width="32" height="32" rx="9" fill="none" stroke="${colours.focus}" stroke-width="2"/>`,
  },

  // A group of landmarks: --surface with a 1.5 px --ink border, radius 3, stretched around `{n} landmarks` (t:1738).
  'group-frame': {
    size: 12,
    body: (colours) =>
      `<rect x="0.75" y="0.75" width="10.5" height="10.5" rx="3" ` +
      `fill="${colours.surface}" stroke="${colours.ink}" stroke-width="1.5"/>`,
    nineSlice: { stretch: [4, 8], content: [4, 4, 8, 8] },
  },
};

export const ICON_NAMES = Object.keys(ICON_SHAPES) as IconName[];
