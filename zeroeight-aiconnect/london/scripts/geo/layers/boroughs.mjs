// Boroughs: the 33 London boroughs (incl. the City of London), a label point
// for each, and the outline of Greater London dissolved from them.
//
//   boroughs.geojson                polygons   { code: "E09000033", name: "Westminster" }
//   borough-labels.geojson          points     { code, name }  inside each borough
//   london-outline.geojson          polygon    { name: "Greater London" }  + GeoJSON bbox member
//   tile-sources/boroughs.geojson   the archive's copy: { code }, ONS BFE at full resolution
//                                   (L-2 spec §3.3)

import { BOROUGHS, ONS_BOROUGHS, outputPath, tileSourcePath } from '../config.mjs';
import { runMapshaper, writeGeojson, writeTileSource } from '../lib/mapshaper.mjs';

/** @param {{ boroughsFile: string }} sources */
export async function buildBoroughs({ boroughsFile }) {
  const { codeField, nameField } = ONS_BOROUGHS;

  await runMapshaper([
    ['-i', boroughsFile, 'name=boroughs'],
    ['-rename-fields', `code=${codeField},name=${nameField}`],
    ['-filter-fields', 'code,name'],
    // Topology-aware: neighbouring boroughs keep one shared, identical edge.
    ['-simplify', `interval=${BOROUGHS.simplifyMetres}m`, 'keep-shapes'],
    ['-sort', 'code'],
    writeGeojson(outputPath('boroughs'), { target: 'boroughs' }),

    // Label point: a point well inside the largest part, not the centroid,
    // so it never falls outside an oddly shaped borough.
    ['-points', 'inner', 'target=boroughs', '+', 'name=borough-labels'],
    writeGeojson(outputPath('borough-labels'), { target: 'borough-labels' }),

    // Dissolving without fields merges everything into one shape.
    ['-dissolve', 'target=boroughs', '+', 'name=london-outline'],
    // A name, so the feature has a properties object (not null).
    ['-each', "name = 'Greater London'", 'target=london-outline'],
    writeGeojson(outputPath('london-outline'), { target: 'london-outline', bbox: true }),
  ]);
}

/**
 * The archive's copy: not simplified, so shared edges stay identical and the borders follow the
 * OS streets at z15–18. A pipeline of its own, so the files above stay exactly as at L-1.
 *
 * @param {{ boroughsFile: string }} sources
 * @returns {Promise<string>} the tile source
 */
export async function buildBoroughsTileSource({ boroughsFile }) {
  const path = tileSourcePath('boroughs');

  await runMapshaper([
    ['-i', boroughsFile, 'name=boroughs'],
    ['-rename-fields', `code=${ONS_BOROUGHS.codeField}`],
    ['-filter-fields', 'code'],
    ['-each', `band = ${BOROUGHS.tiles.band}`],
    ['-sort', 'code'],
    writeTileSource(path),
  ]);
  return path;
}
