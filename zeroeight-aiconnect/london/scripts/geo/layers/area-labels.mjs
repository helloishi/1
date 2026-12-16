// area-labels.geojson: OS area names (Soho, Mayfair, Bloomsbury, Brixton…) from OS OpenMap Local
// `NamedPlace`, class Populated Place, OS font height Medium (L-2c spec §2.1; Q-5 (a)). Nothing is
// invented: every label is an OS point with its OS name (capitals fixed, lib/os-names.mjs). These
// are Ordnance Survey's names, never our neighbourhoods and not the backend's /districts list.
//
//   name      the OS name
//   minzoom   the first zoom the map draws it at: from z12, and never one name twice on a
//             1600×984 screen (lib/label-zooms.mjs, as the water names). The map draws area names
//             at z12–14 only, so labels that would first appear later are left out of the file.
//
// The file is not a start file: the app loads it on the first zoom ≥ 12 (spec §2.1, §5.1).

import { writeFile } from 'node:fs/promises';

import { log } from '../../lib/log.mjs';
import { AREA_LABELS, outputPath } from '../config.mjs';
import { featureCollectionText, roundCoordinate } from '../lib/geojson.mjs';
import { withMinZooms } from '../lib/label-zooms.mjs';
import { normaliseOsName } from '../lib/os-names.mjs';
import { readOsPoints } from '../lib/os-points.mjs';
import { groupSameNameNearby } from '../lib/points.mjs';

/**
 * @param {{ openMapLocal: Record<string, string[]>, frame: number[] }} sources
 */
export async function buildAreaLabels({ openMapLocal, frame }) {
  const heights = JSON.stringify(AREA_LABELS.fontHeights);
  const points = await readOsPoints(openMapLocal.NamedPlace, frame, {
    layer: 'area-labels',
    fields: ['FONTHEIGHT'],
    where: `CLASSIFICA === '${AREA_LABELS.classification}' && ${heights}.includes(FONTHEIGHT)`,
  });

  // Same name within 1 km → one label, the lowest OS id (lib/points.mjs).
  const groups = groupSameNameNearby(points, AREA_LABELS.mergeWithinMetres);
  const merged = groups.map(([kept]) => ({ ...kept, earliestZoom: AREA_LABELS.earliestZoom }));

  const [west, south, east, north] = frame;
  const all = withMinZooms(merged, {
    centre: [(west + east) / 2, (south + north) / 2],
    screenPixels: AREA_LABELS.screenPixels,
    lastZoom: AREA_LABELS.lastZoom,
  });
  const drawn = all.filter((label) => label.minzoom <= AREA_LABELS.lastDrawnZoom);

  const features = drawn.map((label) => ({
    type: 'Feature',
    geometry: { type: 'Point', coordinates: label.position.map(roundCoordinate) },
    properties: { name: normaliseOsName(label.name), minzoom: label.minzoom },
  }));
  await writeFile(outputPath('area-labels'), featureCollectionText(features));

  const byZoom = new Map();
  for (const label of drawn) byZoom.set(label.minzoom, (byZoom.get(label.minzoom) ?? 0) + 1);
  log(`  ${points.length} OS points → ${merged.length} after merging → ${drawn.length} labels ` +
    `drawn by z${AREA_LABELS.lastDrawnZoom} (${all.length - drawn.length} would first show later ` +
    `and are left out), ${new Set(drawn.map((l) => l.name)).size} distinct names`);
  log(`  first zoom: ${[...byZoom].map(([z, n]) => `z${z} ${n}`).join(', ')}`);
}
