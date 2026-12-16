// Copies the staged outputs into public/geo once every check has passed: each under a temporary
// name in the same folder, then renamed, so a running dev server never reads half a file; files
// whose bytes did not change are left alone (L-2 spec §3.2, §3.4, §0.8).

import { copyFile, mkdir, readFile, readdir, rename, rm, stat } from 'node:fs/promises';
import { join } from 'node:path';

import { ARCHIVE, OUT_DIR, STAGE_DIR } from '../config.mjs';

/**
 * @param {string[]} names  file names in the staging folder, in the order to publish them: the
 *   archive first and manifest.json last, so the manifest never names a file not yet there
 * @returns {Promise<{ written: string[], unchanged: string[] }>}
 */
export async function publish(names) {
  await mkdir(OUT_DIR, { recursive: true });
  const written = [];
  const unchanged = [];

  for (const name of names) {
    const staged = join(STAGE_DIR, name);
    const published = join(OUT_DIR, name);
    if (await sameBytes(staged, published)) {
      unchanged.push(name);
      continue;
    }
    const part = `${published}.part`;
    await copyFile(staged, part);
    await rename(part, published);
    written.push(name);
  }
  return { written, unchanged };
}

/** Deletes the archives of earlier builds from public/geo (L-2 spec §3.4). */
export async function removeOldArchives(current) {
  const removed = [];
  for (const name of await readdir(OUT_DIR)) {
    const isArchive = name.startsWith(ARCHIVE.filePrefix) && name.endsWith('.pmtiles');
    if (isArchive && name !== current) {
      await rm(join(OUT_DIR, name));
      removed.push(name);
    }
  }
  return removed;
}

async function sameBytes(a, b) {
  try {
    if ((await stat(a)).size !== (await stat(b)).size) return false;
  } catch {
    return false; // not published yet
  }
  return (await readFile(a)).equals(await readFile(b));
}
