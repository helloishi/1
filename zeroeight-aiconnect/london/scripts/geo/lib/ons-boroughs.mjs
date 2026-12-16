// London borough boundaries from the ONS Open Geography Portal.
//
// The portal runs ArcGIS feature services; one query returns the 33 London
// districts (codes E09…) as GeoJSON in WGS84. The file is small and the
// vintage (May 2026) never changes, so it is downloaded once and cached.

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { CACHE_DIR } from '../../lib/cache-dir.mjs';
import { downloadCached } from '../../lib/download.mjs';
import { ONS_BOROUGHS } from '../config.mjs';

/**
 * @returns {Promise<{ path: string, collection: object }>}
 *   The cached GeoJSON file and its parsed contents.
 */
export async function fetchBoroughs() {
  const { service, where, codeField, nameField, expectedCount, title } = ONS_BOROUGHS;

  const query = new URLSearchParams({
    where,
    outFields: `${codeField},${nameField}`,
    outSR: '4326',
    f: 'geojson',
  });
  const path = join(CACHE_DIR, 'downloads', 'ONS', 'london-boroughs-may-2026-bfe.geojson');
  await downloadCached(`${service}/query?${query}`, path, { label: `ONS ${title}` });

  const collection = JSON.parse(await readFile(path, 'utf8'));
  if (collection.exceededTransferLimit || collection.features?.length !== expectedCount) {
    throw new Error(`Expected ${expectedCount} London boroughs from ONS, got ` +
      `${collection.features?.length}. Delete ${path} and run again.`);
  }
  return { path, collection };
}
