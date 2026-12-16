// Water: the tidal Thames with its creeks and docks open to the river, plus
// significant inland water (the non-tidal Thames, the Lea, canals, reservoirs,
// lakes), from OS OpenMap Local.
//
//   water.geojson                polygons  { kind: "tidal" | "inland" }
//   tile-sources/water.geojson   the archive's copy: bodies from 0.5 ha, finer banks
//                                (L-2 spec §3.3)
//
// OS cuts the water at every bridge and lock. We merge the pieces of each
// kind and close those narrow gaps (grow by `closeGapsMetres`, shrink back),
// so the Thames and the canals become continuous; then small bodies (ponds)
// are dropped by area.

import { OPEN_MAP_LOCAL_CODES, WATER, outputPath, tileSourcePath } from '../config.mjs';
import { clipArgument } from '../lib/frame.mjs';
import { readShapefiles, runMapshaper, writeGeojson, writeTileSource } from '../lib/mapshaper.mjs';

const SQUARE_METRES_PER_HECTARE = 10_000;

/**
 * @param {{ openMapLocal: Record<string, string[]>, frame: number[] }} sources
 */
export async function buildWater({ openMapLocal, frame }) {
  await runMapshaper([
    ...mergedWater({ openMapLocal, frame }),
    // On WGS84 data mapshaper measures `this.area` in square metres.
    ['-filter', `this.area >= ${WATER.minAreaHectares * SQUARE_METRES_PER_HECTARE}`],
    // A different resolution per kind ("variable" evaluates it per feature).
    ['-simplify', 'variable', `interval=${JSON.stringify(WATER.simplifyMetres)}[kind]`, 'keep-shapes'],
    ['-filter', 'remove-empty'],
    writeGeojson(outputPath('water')),
  ]);
}

/**
 * The archive's copy. A pipeline of its own, so the file above stays exactly as at L-1.
 *
 * @param {{ openMapLocal: Record<string, string[]>, frame: number[] }} sources
 * @returns {Promise<string>} the tile source
 */
export async function buildWaterTileSource({ openMapLocal, frame }) {
  const { band, minAreaHectares, simplifyMetres } = WATER.tiles;
  const path = tileSourcePath('water');

  await runMapshaper([
    ...mergedWater({ openMapLocal, frame }),
    ['-filter', `this.area >= ${minAreaHectares * SQUARE_METRES_PER_HECTARE}`],
    ['-simplify', 'variable', `interval=${JSON.stringify(simplifyMetres)}[kind]`, 'keep-shapes'],
    ['-filter', 'remove-empty'],
    ['-each', `band = ${band}`],
    writeTileSource(path),
  ]);
  return path;
}

/** The steps both copies share: select, reproject, clip, merge per kind, close gaps, explode. */
function mergedWater({ openMapLocal, frame }) {
  const files = [...openMapLocal.TidalWater, ...openMapLocal.SurfaceWater_Area];
  return [
    ...readShapefiles(files, 'water'),
    // A feature that crosses a grid-square edge is in both squares' files.
    ['-uniq', 'ID'],
    ['-each', `kind = FEATCODE === ${OPEN_MAP_LOCAL_CODES.tidalWater} ? 'tidal' : 'inland'`],
    ['-filter-fields', 'kind'],
    ['-proj', 'wgs84'],
    ['-clip', clipArgument(frame)],
    ['-dissolve', 'kind'],
    ['-buffer', `${WATER.closeGapsMetres}m`],
    ['-buffer', `-${WATER.closeGapsMetres}m`],
    ['-explode'],
  ];
}
