// Main roads from OS Open Roads, in two files so the app can load B roads
// only when it needs them (TZ §6: A roads from zoom 9, B roads from zoom 12).
//
//   roads-main.geojson  lines  { kind: "motorway" | "a", ref: "A4", name: "Strand", tunnel: false }
//   roads-b.geojson     lines  { kind: "b", ref, name, tunnel }
//
// `ref` and `name` may be "" (many motorway and A-road links have no street
// name). `tunnel` is true for roads in tunnels (Blackwall, Limehouse Link…),
// so the app can draw them differently or hide them.
//
// Three passes:
//   1. per grid square (the full RoadLink files, all roads with 19 attributes,
//      are too big to hold in memory together): keep main roads and the
//      fields we use, reproject, clip;
//   2. all squares together: drop duplicates, join the short links into long
//      lines that share all four properties, save;
//   3. read the joined lines back, simplify, split into the two files.
//      (Within one pipeline mapshaper keeps the end of every original link as
//      a fixed point, so simplifying right after joining removes little.)

import { access, mkdir, rm } from 'node:fs/promises';
import { basename, join } from 'node:path';

import { CACHE_DIR } from '../../lib/cache-dir.mjs';
import { ROADS, outputPath } from '../config.mjs';
import { clipArgument } from '../lib/frame.mjs';
import { OS_NAME_FUNCTION_SOURCE } from '../lib/os-names.mjs';
import { runMapshaper, writeGeojson } from '../lib/mapshaper.mjs';

const WORK_DIR = join(CACHE_DIR, 'work', 'roads');

/**
 * @param {{ openRoads: Record<string, string[]>, frame: number[] }} sources
 */
export async function buildRoads({ openRoads, frame }) {
  await mkdir(WORK_DIR, { recursive: true });

  const selected = [];
  for (const shapefile of openRoads.RoadLink) {
    const file = await selectMainRoads(shapefile, frame);
    if (file) selected.push(file);
  }

  const joined = join(WORK_DIR, 'joined.geojson');
  await runMapshaper([
    ['-i', ...selected, 'combine-files'],
    ['-merge-layers', 'force', 'name=roads'],
    // A link that crosses a grid-square edge is in both squares' files.
    ['-uniq', 'identifier'],
    ['-filter-fields', 'kind,ref,name,tunnel'],
    ['-dissolve', 'kind,ref,name,tunnel'],
    ['-o', joined, 'format=geojson', 'precision=0.0000001'],
  ]);

  await runMapshaper([
    ['-i', joined, 'name=roads'],
    ['-simplify', 'dp', `interval=${ROADS.simplifyMetres}m`],
    ['-filter', 'remove-empty'],
    ['-sort', 'kind'],

    ['-filter', "kind !== 'b'", '+', 'name=roads-main'],
    writeGeojson(outputPath('roads-main'), { target: 'roads-main' }),

    ['-filter', "kind === 'b'", 'target=roads', '+', 'name=roads-b'],
    writeGeojson(outputPath('roads-b'), { target: 'roads-b' }),
  ]);
}

/**
 * Pass 1 for one grid square. Returns the path of the selection, or null
 * when the square has no main roads inside the frame.
 */
async function selectMainRoads(shapefile, frame) {
  const kinds = JSON.stringify(ROADS.kinds);
  const skipped = JSON.stringify(ROADS.skipFormsOfWay);
  const output = join(WORK_DIR, `${basename(shapefile, '.shp')}.geojson`);
  await rm(output, { force: true }); // never reuse a selection from an older run

  await runMapshaper([
    ['-i', shapefile],
    // `class` is a JavaScript keyword, hence this.properties.class.
    ['-filter', `this.properties.class in ${kinds} && !${skipped}.includes(formOfWay)`],
    ['-each', [
      `kind = ${kinds}[this.properties.class]`,
      'ref = roadNumber',
      // OS capitals fixed ("William Iv Street" → "William IV Street", L-2c spec §2.6).
      `name = (${OS_NAME_FUNCTION_SOURCE})(name1)`,
      "tunnel = structure === 'Road In Tunnel'",
    ].join('; ')],
    ['-filter-fields', 'identifier,kind,ref,name,tunnel'],
    ['-proj', 'wgs84'],
    ['-clip', clipArgument(frame)],
    ['-filter', 'remove-empty'],
    ['-o', output, 'format=geojson', 'precision=0.0000001'],
  ]);

  return (await exists(output)) ? output : null;
}

async function exists(path) {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}
