// Writes manifest.json: what the app needs to know about the basemap without
// opening the layers —
//   maxBounds     the frame (Greater London + margin), for MapLibre `maxBounds`;
//   londonBounds  the 33 boroughs, for the "Whole London" `fitBounds`;
//   sources       data products and releases;
//   layers        per GeoJSON layer: file, geometry, properties, feature count, size;
//   archive       the PMTiles archive: file, size, hash, zooms, bounds, source-layers and bytes
//                 per zoom (L-2 spec §3.4). The app falls back to the GeoJSON map without it.
//   builtAt       L-2c (spec §4.2): the date the map build describes, for the service panel. The
//                 newest download date recorded in config.mjs, a fixed input, never the clock;
//   osRelease     L-2c: the Ordnance Survey release used ("2026-10");
//   dataFiles     L-2c: the data files that are not GeoJSON (borough-facts.json): file and size;
//   townCentres   L-2d (spec §3.3): the town centres file, its feature count, the GLA boundaries' update date, the
//                 FSA register copy's date and the distance rule of the counts, for the card and `How we count`.
// All bounds are [west, south, east, north] in WGS84.
//
// No clock time, so the same inputs always give the same file. Written to the
// staging folder; lib/publish.mjs copies it into public/geo.

import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

import { DATA_FILES, OUTPUTS, STAGE_DIR } from '../config.mjs';

/**
 * @param {{ frame: number[], londonBounds: number[], sources: object[], reports: object[],
 *   archive: object, builtAt: string, osRelease: string, townCentres: object }} build
 *   archive: see lib/archive-metadata.mjs `manifestEntry`; builtAt: "2026-11-30"
 */
export async function writeManifest({
  frame, londonBounds, sources, reports, archive, builtAt, osRelease, townCentres,
}) {
  const layers = Object.fromEntries(reports.map((report) => [report.name, {
    file: report.file,
    geometry: OUTPUTS[report.name].geometry,
    properties: OUTPUTS[report.name].properties,
    features: report.features,
    bytes: report.bytes,
    gzipBytes: report.gzipBytes,
  }]));

  const dataFiles = {};
  for (const file of DATA_FILES) {
    const text = await readFile(join(STAGE_DIR, file));
    dataFiles[file] = { bytes: text.length, gzipBytes: gzipSync(text, { level: 9 }).length };
  }

  const manifest = {
    builtAt,
    osRelease,
    maxBounds: frame,
    londonBounds,
    sources: sources.map(({ name, publisher, version, url }) => ({ name, publisher, version, url })),
    layers,
    dataFiles,
    archive,
    townCentres,
  };

  await writeFile(join(STAGE_DIR, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
}
