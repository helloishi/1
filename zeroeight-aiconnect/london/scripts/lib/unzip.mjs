// Extract only selected files from a zip archive.
//
// Archives from the internet are untrusted data: we never run anything from
// them, and each extracted file is written under its bare file name into the
// target folder, so entry paths such as "../../x" or "/data/x" cannot escape
// it. (Some OS archives store absolute paths like "/data/TQ_RoadLink.shp",
// which yauzl rejects by default, so we read raw names and check them here.)

import { createWriteStream } from 'node:fs';
import { mkdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { pipeline } from 'node:stream/promises';

import yauzl from 'yauzl';

/**
 * List the entry paths inside a zip archive.
 *
 * @param {string} zipPath
 * @returns {Promise<string[]>}
 */
export async function listZip(zipPath) {
  const names = [];
  await forEachEntry(zipPath, async (entry) => {
    names.push(entry.path);
  });
  return names;
}

/**
 * Extract the files whose entry path matches `pattern` into `destDir`.
 * Files already extracted with the same size are kept (idempotent runs).
 *
 * @param {string} zipPath
 * @param {string} destDir
 * @param {RegExp} pattern  Tested against the full entry path.
 * @returns {Promise<string[]>} Paths of the extracted files.
 */
export async function extractMatching(zipPath, destDir, pattern) {
  await mkdir(destDir, { recursive: true });
  const written = [];

  await forEachEntry(zipPath, async (entry, zip) => {
    if (entry.isDirectory || !pattern.test(entry.path)) return;

    const target = join(destDir, safeFileName(entry.path));
    if (!(await hasSize(target, entry.raw.uncompressedSize))) {
      const stream = await openEntry(zip, entry.raw);
      await pipeline(stream, createWriteStream(target));
    }
    written.push(target);
  });

  return written;
}

/** The last path segment, refused if it could point outside the folder. */
function safeFileName(entryPath) {
  const name = entryPath.split(/[\\/]/).pop();
  if (!name || name === '.' || name === '..') {
    throw new Error(`Refusing unsafe zip entry name: ${entryPath}`);
  }
  return name;
}

/** Visit every entry of the archive in order, one at a time. */
function forEachEntry(zipPath, visit) {
  return new Promise((resolve, reject) => {
    // decodeStrings: false gives raw names, see the note at the top.
    yauzl.open(zipPath, { lazyEntries: true, autoClose: true, decodeStrings: false }, (openError, zip) => {
      if (openError) return reject(openError);
      zip.on('error', reject);
      zip.on('end', resolve);
      zip.on('entry', (raw) => {
        const path = raw.fileName.toString('utf8');
        const entry = { path, isDirectory: path.endsWith('/'), raw };
        visit(entry, zip).then(() => zip.readEntry(), (error) => {
          zip.close();
          reject(error);
        });
      });
      zip.readEntry();
    });
  });
}

function openEntry(zip, rawEntry) {
  return new Promise((resolve, reject) => {
    zip.openReadStream(rawEntry, (error, stream) => (error ? reject(error) : resolve(stream)));
  });
}

async function hasSize(path, size) {
  try {
    return (await stat(path)).size === size;
  } catch {
    return false;
  }
}
