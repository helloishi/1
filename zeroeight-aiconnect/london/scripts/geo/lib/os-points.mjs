// OS OpenMap Local point layers (RailwayStation, NamedPlace) inside the frame, as plain objects
// with their OS id, name and WGS84 position, for the label files of L-2 spec §3.5.

import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { CACHE_DIR } from '../../lib/cache-dir.mjs';
import { clipArgument } from './frame.mjs';
import { readShapefiles, runMapshaper } from './mapshaper.mjs';

const WORK_DIR = join(CACHE_DIR, 'work', 'points');

/**
 * @param {string[]} files  one .shp per grid square
 * @param {number[]} frame
 * @param {{ layer: string, fields: string[], where?: string }} options
 *   layer:  a name for the work file; fields: OS fields to keep besides ID and DISTNAME;
 *   where:  a mapshaper filter expression on the OS fields.
 * @returns {Promise<Array<{ id: string, name: string, position: number[], properties: object }>>}
 */
export async function readOsPoints(files, frame, { layer, fields, where }) {
  await mkdir(WORK_DIR, { recursive: true });
  const path = join(WORK_DIR, `${layer}.geojson`);

  await runMapshaper([
    ...readShapefiles(files, layer),
    // A point on a grid-square edge is in both squares' files.
    ['-uniq', 'ID'],
    ...(where ? [['-filter', where]] : []),
    ['-filter-fields', ['ID', 'DISTNAME', ...fields].join(',')],
    ['-proj', 'wgs84'],
    ['-clip', clipArgument(frame)],
    ['-o', path, 'format=geojson', 'geojson-type=FeatureCollection', 'precision=0.0000001'],
  ]);

  const { features } = JSON.parse(await readFile(path, 'utf8'));
  return features.map(({ geometry, properties }) => ({
    id: properties.ID,
    name: properties.DISTNAME,
    position: geometry.coordinates,
    properties,
  }));
}
