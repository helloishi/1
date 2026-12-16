// Ordnance Survey Downloads API (open data, no API key needed).
// Docs: https://docs.os.uk/os-downloads/os-downloads-api
//
// The API always serves the latest release of each product. We record the
// release (`version`, e.g. "2026-10") so the attribution names exactly what
// was used, and we verify each archive with the MD5 the API publishes.

import { join } from 'node:path';

import { downloadCached } from '../../lib/download.mjs';

const API = 'https://api.os.uk/downloads/v1/products';
const SHAPEFILE = 'ESRI® Shapefile';

/**
 * Product metadata: name, release version and documentation link.
 *
 * @param {string} productId  e.g. "OpenMapLocal"
 */
export async function fetchOsProduct(productId) {
  const product = await getJson(`${API}/${productId}`);
  return {
    id: product.id,
    name: product.name,
    version: product.version,
    documentationUrl: product.documentationUrl,
  };
}

/**
 * Download the Shapefile archive of one product for one area into the cache.
 *
 * @param {string} productId  e.g. "OpenMapLocal"
 * @param {string} area       "GB" or a 100 km grid square such as "TQ"
 * @param {string} cacheDir   Root of the download cache
 * @returns {Promise<string>} Path of the cached zip archive
 */
export async function downloadOsShapefile(productId, area, cacheDir) {
  const downloads = await getJson(`${API}/${productId}/downloads`);
  const entry = downloads.find((d) => d.area === area && d.format === SHAPEFILE);
  if (!entry) {
    throw new Error(`OS Downloads API offers no Shapefile for ${productId} / ${area}`);
  }

  const destPath = join(cacheDir, 'downloads', productId, entry.fileName);
  return downloadCached(entry.url, destPath, {
    md5: entry.md5,
    label: `${productId} ${area} (${entry.fileName})`,
  });
}

async function getJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Request failed (${response.status}): ${url}`);
  }
  return response.json();
}
