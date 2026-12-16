// Railways from OS OpenMap Local: tracks on the surface and the alignments
// of railway tunnels, which include the deep-level Underground lines.
//
//   rail.geojson               lines  { kind: "surface" | "tunnel" }
//   tile-sources/rail.geojson  the archive's copy: + `tracks: "multi" | "single"` on surface
//                              track, simplified 1 m (L-2 spec §3.3)
//
// OS data does not say which line a track belongs to (Underground,
// Overground, Elizabeth line, DLR or National Rail), so the TZ's per-line
// drawing styles from zoom 12 cannot be built from it. See the README.

import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

import { CACHE_DIR } from '../../lib/cache-dir.mjs';
import { OPEN_MAP_LOCAL_CODES, RAIL, outputPath, tileSourcePath } from '../config.mjs';
import { clipArgument } from '../lib/frame.mjs';
import { readShapefiles, runMapshaper, writeGeojson, writeTileSource } from '../lib/mapshaper.mjs';

const WORK_DIR = join(CACHE_DIR, 'work', 'rail');
const IS_TUNNEL = `FEATCODE === ${OPEN_MAP_LOCAL_CODES.railwayTunnel}`;

/**
 * @param {{ openMapLocal: Record<string, string[]>, frame: number[] }} sources
 */
export async function buildRail({ openMapLocal, frame }) {
  await mkdir(WORK_DIR, { recursive: true });
  const joined = join(WORK_DIR, 'joined.geojson');

  await runMapshaper([
    ...selectedRail({ openMapLocal }),
    ['-each', `kind = ${IS_TUNNEL} ? 'tunnel' : 'surface'`],
    ['-filter-fields', 'kind'],
    ['-proj', 'wgs84'],
    ['-clip', clipArgument(frame)],
    // Join the many short pieces into long lines; one feature per kind.
    ['-dissolve', 'kind'],
    ['-o', joined, 'format=geojson', 'precision=0.0000001'],
  ]);

  // Simplify in a second pipeline: within the first one mapshaper keeps the
  // end of every original piece as a fixed point, so little could go.
  await runMapshaper([
    ['-i', joined, 'name=rail'],
    ['-simplify', 'dp', `interval=${RAIL.simplifyMetres}m`],
    ['-filter', 'remove-empty'],
    writeGeojson(outputPath('rail')),
  ]);
}

/**
 * The archive's copy, joined per (kind, tracks). Pipelines of its own, so the file above stays
 * exactly as at L-1.
 *
 * @param {{ openMapLocal: Record<string, string[]>, frame: number[] }} sources
 * @returns {Promise<string>} the tile source
 */
export async function buildRailTileSource({ openMapLocal, frame }) {
  const { band, tracks, simplifyMetres } = RAIL.tiles;
  await mkdir(WORK_DIR, { recursive: true });
  const joined = join(WORK_DIR, 'joined-tiles.geojson');
  const path = tileSourcePath('rail');

  await runMapshaper([
    ...selectedRail({ openMapLocal }),
    ['-each', [
      `kind = ${IS_TUNNEL} ? 'tunnel' : 'surface'`,
      `tracks = ${IS_TUNNEL} ? null : ${JSON.stringify(tracks)}[CLASSIFICA]`,
      `band = ${band}`,
    ].join('; ')],
    ['-filter-fields', 'kind,tracks,band'],
    ['-proj', 'wgs84'],
    ['-clip', clipArgument(frame)],
    ['-dissolve', 'kind,tracks,band'],
    ['-o', joined, 'format=geojson', 'precision=0.0000001'],
  ]);

  await runMapshaper([
    ['-i', joined, 'name=rail'],
    ['-simplify', 'dp', `interval=${simplifyMetres}m`],
    ['-filter', 'remove-empty'],
    writeTileSource(path),
  ]);
  return path;
}

/** The steps both copies share: tracks and tunnels once each, narrow gauge dropped. */
function selectedRail({ openMapLocal }) {
  const files = [...openMapLocal.RailwayTrack, ...openMapLocal.RailwayTunnel];
  const keptTrack = `${JSON.stringify(RAIL.trackClasses)}.includes(CLASSIFICA)`;
  return [
    ...readShapefiles(files, 'rail'),
    // A feature that crosses a grid-square edge is in both squares' files.
    ['-uniq', 'ID'],
    ['-filter', `${IS_TUNNEL} || ${keptTrack}`],
  ];
}
