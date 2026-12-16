// The first zoom of each label, so that a name is never drawn twice on one screen: used for the water
// names, "few and quiet" (decision 11; L-2 spec §3.11; README "water-labels.geojson").

import { compareText } from './points.mjs';

const TILE_PIXELS = 512; // MapLibre draws 512 px tiles, as lib/tile-grid.mjs

/**
 * Gives every label `minzoom`, the first zoom at which the map draws it:
 * - never before its own `earliestZoom` (its class);
 * - zoom by zoom, the labels of one name join from the middle of the map outwards, each only once it
 *   lies at least a screen width or a screen height from every label of that name already drawn, so
 *   no screen of `screenPixels` ever holds the same name twice.
 *
 * @template {{ id: string, name: string, position: number[], earliestZoom: number }} L
 * @param {L[]} labels
 * @param {{ centre: number[], screenPixels: number[], lastZoom: number }} options
 *   centre: [lng, lat] where the labels start; lastZoom: every label must have joined by then.
 * @returns {Array<L & { minzoom: number }>} in the order the labels joined
 */
export function withMinZooms(labels, { centre, screenPixels, lastZoom }) {
  const middle = worldPixels(centre);
  const queue = labels
    .map((label) => ({ label, at: worldPixels(label.position) }))
    .map((entry) => ({ ...entry, fromMiddle: distance(entry.at, middle) }))
    .sort((a, b) => a.fromMiddle - b.fromMiddle || compareText(a.label.id, b.label.id));

  const joined = []; // { label, minzoom } in the order they joined
  const drawnByName = new Map(); // name → positions of the labels already drawn
  const firstZoom = Math.min(...labels.map((label) => label.earliestZoom));

  for (let zoom = firstZoom; zoom <= lastZoom; zoom++) {
    for (const entry of queue) {
      if (entry.minzoom !== undefined || entry.label.earliestZoom > zoom) continue;
      const drawn = drawnByName.get(entry.label.name) ?? [];
      if (drawn.every((other) => aScreenApart(entry.at, other, zoom, screenPixels))) {
        entry.minzoom = zoom;
        drawnByName.set(entry.label.name, [...drawn, entry.at]);
        joined.push({ ...entry.label, minzoom: zoom });
      }
    }
  }

  const left = queue.filter((entry) => entry.minzoom === undefined);
  if (left.length > 0) {
    throw new Error(`Labels with no zoom by z${lastZoom}: ${left.map((e) => e.label.name).join(', ')}`);
  }
  return joined;
}

/** True when two positions (world pixels at zoom 0) are a whole screen width or height apart at `zoom`. */
function aScreenApart(a, b, zoom, [width, height]) {
  const scale = 2 ** zoom;
  return Math.abs(a[0] - b[0]) * scale >= width || Math.abs(a[1] - b[1]) * scale >= height;
}

/** Web Mercator pixels of a [lng, lat] position at zoom 0, where the world is one 512 px tile. */
function worldPixels([lng, lat]) {
  const sin = Math.sin((lat * Math.PI) / 180);
  const y = 0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI);
  return [((lng + 180) / 360) * TILE_PIXELS, y * TILE_PIXELS];
}

function distance(a, b) {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}
