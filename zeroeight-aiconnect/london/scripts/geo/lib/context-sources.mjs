// The L-2c context sources (config CONTEXT_SOURCES: DfT NaPTAN, ORR, ONS Nomis, DCMS, Natural
// England, Historic England): download each once into the cache, pinned by size and SHA-256, and
// describe it for the manifest and ATTRIBUTION.md. Downloaded files are untrusted data: they are
// only read as text or parsed as JSON.

import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { CACHE_DIR } from '../../lib/cache-dir.mjs';
import { downloadCached } from '../../lib/download.mjs';
import { CONTEXT_SOURCES } from '../config.mjs';

/**
 * @param {keyof typeof CONTEXT_SOURCES} key
 * @param {{ url?: string }} [options]
 *   url: the address to download from when the source's own `url` only describes it (Historic
 *        England: layers/sights.mjs asks for exactly the list entries sights.csv cites)
 * @returns {Promise<string>} the cached file's path
 */
export async function fetchContextSource(key, { url = CONTEXT_SOURCES[key].url } = {}) {
  const source = CONTEXT_SOURCES[key];
  const path = join(CACHE_DIR, 'downloads', source.cacheFile);
  const label = `${source.publisher}: ${source.cacheFile}`;
  if (!source.sha256) {
    // Not pinned yet (a new source, or a new sights.csv): download, then print what to record.
    await downloadCached(url, path, { label });
    const bytes = await readFile(path);
    const sha256 = createHash('sha256').update(bytes).digest('hex');
    throw new Error(`${label} is not pinned. Look at the file, then record in scripts/geo/config.mjs ` +
      `CONTEXT_SOURCES.${key}: bytes: ${bytes.length}, sha256: '${sha256}'`);
  }
  return downloadCached(url, path, { sha256: source.sha256, bytes: source.bytes, label });
}

/** The cached file as UTF-8 text (downloads it first when needed). */
export async function readContextSource(key) {
  return readFile(await fetchContextSource(key), 'utf8');
}

/**
 * Entries for the manifest and ATTRIBUTION.md (build.mjs `sources`), one per context source.
 * Two ORR tables are two entries: each names its own table and use.
 */
export function contextSourceEntries() {
  return Object.values(CONTEXT_SOURCES).map((source) => ({
    name: source.title,
    publisher: source.publisher,
    version: source.version,
    url: source.page,
    dataUrl: source.url,
    downloaded: source.downloaded,
    sha256: source.sha256,
    sha256Of: source.sha256Of,
    credit: source.credit,
    licence: source.licence,
    feedsArchive: Boolean(source.feedsArchive),
    use: source.use,
    usedFor: source.usedFor,
  }));
}

/**
 * The fixed date the map build describes (`manifest.json` `builtAt`, spec §4.2): the newest
 * download date recorded in config.mjs. A fixed input, not the clock, so the same inputs give the
 * same manifest ("same inputs, same bytes", L-2 spec §3.2).
 */
export function builtAtDate() {
  return Object.values(CONTEXT_SOURCES).map((source) => source.downloaded).sort().at(-1);
}
