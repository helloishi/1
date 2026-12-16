// water-labels.geojson: OS OpenMap Local `NamedPlace` points of class Hydrography in the frame
// (rivers and canals), one name per spot, same-name points within 1 km merged, and each label's
// first zoom, so that the water names stay few and quiet. L-2 spec §3.5, §3.11; decision 11.

import { writeFile } from 'node:fs/promises';

import { log } from '../../lib/log.mjs';
import { WATER_LABELS, outputPath } from '../config.mjs';
import { featureCollectionText, roundCoordinate } from '../lib/geojson.mjs';
import { withMinZooms } from '../lib/label-zooms.mjs';
import { readOsPoints } from '../lib/os-points.mjs';
import { groupSameNameNearby, oneNamePerSpot } from '../lib/points.mjs';

/**
 * - `name`: OS `DISTNAME` as given; `size`: `small`, `medium` or `large` from OS `FONTHEIGHT`.
 * - `minzoom`: the first zoom the map draws the label at (config `WATER_LABELS`): the main rivers and
 *   canals from z12, other names from z14, and never one name twice on a screen.
 * - OS `ORIENTATIO` is not used: names stay upright and horizontal (t:855).
 * - Written by first zoom, rivers and canals first, then from the middle of the map outwards, so
 *   MapLibre places them in that order and collision thins the later ones.
 *
 * @param {{ openMapLocal: Record<string, string[]>, frame: number[] }} sources
 */
export async function buildWaterLabels({ openMapLocal, frame }) {
  const points = await readOsPoints(openMapLocal.NamedPlace, frame, {
    layer: 'water-labels',
    fields: ['FONTHEIGHT'],
    where: `CLASSIFICA === '${WATER_LABELS.classification}'`,
  });
  const onePerSpot = oneNamePerSpot(points);
  const groups = groupSameNameNearby(onePerSpot, WATER_LABELS.mergeWithinMetres);

  const merged = groups.map(([kept]) => {
    const size = sizeOf(kept);
    return { ...kept, size, earliestZoom: earliestZoomOf(kept.name, size) };
  });
  const labels = withMinZooms(merged, {
    centre: middleOf(frame),
    screenPixels: WATER_LABELS.screenPixels,
    lastZoom: WATER_LABELS.lastZoom,
  }).sort((a, b) => a.minzoom - b.minzoom || a.earliestZoom - b.earliestZoom); // stable: keeps the rest

  const features = labels.map((label) => ({
    type: 'Feature',
    geometry: { type: 'Point', coordinates: label.position.map(roundCoordinate) },
    properties: { name: label.name, size: label.size, minzoom: label.minzoom },
  }));
  await writeFile(outputPath('water-labels'), featureCollectionText(features));

  const names = new Set(labels.map((label) => label.name)).size;
  log(`  ${points.length} OS points, ${points.length - onePerSpot.length} given to a more local ` +
    `name on the same spot → ${labels.length} labels, ${names} distinct names`);
  log(`  first zoom: ${countByZoom(labels)}`);
}

function sizeOf(point) {
  const size = WATER_LABELS.sizes[point.properties.FONTHEIGHT];
  if (!size) {
    throw new Error(`Unknown OS FONTHEIGHT "${point.properties.FONTHEIGHT}" (${point.name})`);
  }
  return size;
}

/** The main rivers and canals (OS size Large, named River, Canal or Navigation) come first. */
function earliestZoomOf(name, size) {
  const words = name.split(' ');
  const isRiverOrCanal =
    size === 'large' && WATER_LABELS.riverWords.some((word) => words.includes(word));
  return isRiverOrCanal ? WATER_LABELS.earliestZoom.riverOrCanal : WATER_LABELS.earliestZoom.other;
}

/** The middle of the frame, which is the middle of Greater London: [lng, lat]. */
function middleOf([west, south, east, north]) {
  return [(west + east) / 2, (south + north) / 2];
}

/** "z12 55, z13 77, …" */
function countByZoom(labels) {
  const counts = new Map();
  for (const label of labels) counts.set(label.minzoom, (counts.get(label.minzoom) ?? 0) + 1);
  return [...counts].map(([zoom, count]) => `z${zoom} ${count}`).join(', ');
}
