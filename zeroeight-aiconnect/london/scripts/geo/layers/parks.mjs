// Parks: public parks and gardens from OS Open Greenspace, without the small
// ones, plus a label point for each large named park.
//
//   parks.geojson                polygons  { area_ha: 142 }
//   park-labels.geojson          points    { name: "Hyde Park", area_ha: 142 }
//   tile-sources/parks.geojson   the archive's copy: from 0.1 ha, `area_ha` to one decimal
//                                (L-2 spec §3.3)
//
// `area_ha` (whole hectares) lets the app show only large parks at city zoom.
// TZ §6 labels only Hyde Park, Regent's Park and Richmond Park; the app picks
// those from park-labels by name.

import { PARKS, outputPath, tileSourcePath } from '../config.mjs';
import { clipArgument } from '../lib/frame.mjs';
import { readShapefiles, runMapshaper, writeGeojson, writeTileSource } from '../lib/mapshaper.mjs';

const SQUARE_METRES_PER_HECTARE = 10_000;

/**
 * @param {{ openGreenspace: Record<string, string[]>, frame: number[] }} sources
 */
export async function buildParks({ openGreenspace, frame }) {
  await runMapshaper([
    ...selectedParks({ openGreenspace, frame }),
    // On WGS84 data mapshaper measures `this.area` in square metres.
    ['-filter', `this.area >= ${PARKS.minAreaHectares * SQUARE_METRES_PER_HECTARE}`],
    ['-each', `area_ha = Math.round(this.area / ${SQUARE_METRES_PER_HECTARE}); name = distName1`],
    ['-filter-fields', 'name,area_ha'],
    ['-simplify', `interval=${PARKS.simplifyMetres}m`, 'keep-shapes'],
    ['-filter', 'remove-empty'],

    ['-filter', `name !== '' && area_ha >= ${PARKS.labelMinAreaHectares}`, '+', 'name=park-labels'],
    ['-points', 'inner', 'target=park-labels'],
    ['-sort', 'area_ha', 'descending', 'target=park-labels'],
    writeGeojson(outputPath('park-labels'), { target: 'park-labels' }),

    ['-filter-fields', 'area_ha', 'target=parks'],
    writeGeojson(outputPath('parks'), { target: 'parks' }),
  ]);
}

/**
 * The archive's copy. A pipeline of its own, so the files above stay exactly as at L-1. The band
 * and the smallest size are decided on the rounded `area_ha`, so the tiles and the style's
 * `area_ha >= 10` filter always agree.
 *
 * @param {{ openGreenspace: Record<string, string[]>, frame: number[] }} sources
 * @returns {Promise<string>} the tile source
 */
export async function buildParksTileSource({ openGreenspace, frame }) {
  const { bands, simplifyMetres } = PARKS.tiles;
  const smallest = Math.min(...bands.map((b) => b.minAreaHectares));
  // e.g. "area_ha >= 10 ? 9 : area_ha >= 2 ? 12 : area_ha >= 0.1 ? 14 : null"
  const band = `${bands.map((b) => `area_ha >= ${b.minAreaHectares} ? ${b.band} : `).join('')}null`;
  const path = tileSourcePath('parks');

  await runMapshaper([
    ...selectedParks({ openGreenspace, frame }),
    ['-each', `area_ha = Math.round(this.area / ${SQUARE_METRES_PER_HECTARE / 10}) / 10`],
    ['-filter', `area_ha >= ${smallest}`],
    ['-each', `band = ${band}`],
    ['-filter-fields', 'area_ha,band'],
    ['-simplify', `interval=${simplifyMetres}m`, 'keep-shapes'],
    ['-filter', 'remove-empty'],
    writeTileSource(path),
  ]);
  return path;
}

/** The steps both copies share: parks only, once each, reprojected and clipped. */
function selectedParks({ openGreenspace, frame }) {
  const isPark = `${JSON.stringify(PARKS.functions)}.includes(this.properties.function)`;
  return [
    ...readShapefiles(openGreenspace.GreenspaceSite, 'parks'),
    // A site that crosses a grid-square edge is in both squares' files.
    ['-uniq', 'id'],
    ['-filter', isPark],
    ['-proj', 'wgs84'],
    ['-clip', clipArgument(frame)],
  ];
}
