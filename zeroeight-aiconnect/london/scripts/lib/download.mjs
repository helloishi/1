// Cached HTTP download.
//
// A file is downloaded once into the cache and reused on every later run.
// When the publisher gives an MD5 checksum, the cached copy is verified
// against it and fetched again if it does not match (for example after a
// new data release or an interrupted download).
//
// L-2c: sources without a publisher checksum (ORR, ONS Nomis, DfT NaPTAN,
// DCMS) are pinned instead by the size and SHA-256 we recorded in
// scripts/geo/config.mjs on the day we first downloaded them. A copy that
// does not match is never used: the build stops and says so, because
// different bytes would be a different input ("same inputs, same bytes").

import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import { mkdir, rename, rm, stat } from 'node:fs/promises';
import { dirname } from 'node:path';
import { Readable, Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';

import { log, formatBytes } from './log.mjs';

/**
 * Download `url` to `destPath` unless a valid copy is already there.
 *
 * @param {string} url
 * @param {string} destPath  Absolute path inside the cache directory.
 * @param {{ md5?: string, sha256?: string, bytes?: number, label?: string }} [options]
 *   md5:    the publisher's checksum (OS);
 *   sha256, bytes: our pinned checksum and size (L-2c sources); a mismatch stops the build.
 * @returns {Promise<string>} `destPath`
 */
export async function downloadCached(url, destPath, { md5, sha256, bytes, label = destPath } = {}) {
  if (await isValidCopy(destPath, md5)) {
    if (sha256 || bytes !== undefined) await checkPinned(destPath, { sha256, bytes, label });
    log(`cached    ${label}`);
    return destPath;
  }

  await mkdir(dirname(destPath), { recursive: true });
  const partPath = `${destPath}.part`;
  log(`download  ${label}`);

  const response = await fetch(url, { redirect: 'follow' });
  if (!response.ok || !response.body) {
    throw new Error(`Download failed (${response.status} ${response.statusText}): ${url}`);
  }

  const total = Number(response.headers.get('content-length')) || 0;
  await pipeline(
    Readable.fromWeb(response.body),
    progressReporter(label, total),
    createWriteStream(partPath),
  );

  if (md5 && (await md5OfFile(partPath)) !== md5) {
    await rm(partPath, { force: true });
    throw new Error(`MD5 mismatch after download: ${label}`);
  }

  if (sha256 || bytes !== undefined) {
    try {
      await checkPinned(partPath, { sha256, bytes, label });
    } catch (error) {
      await rm(partPath, { force: true });
      throw error;
    }
  }

  await rename(partPath, destPath);
  log(`saved     ${label} (${formatBytes((await stat(destPath)).size)})`);
  return destPath;
}

/** Stops the build unless the file has the pinned size and SHA-256. */
async function checkPinned(path, { sha256, bytes, label }) {
  const size = (await stat(path)).size;
  if (bytes !== undefined && size !== bytes) {
    throw new Error(`${label}: ${size} bytes, expected ${bytes}. The publisher's file has ` +
      'changed: check it, then update its size and SHA-256 in scripts/geo/config.mjs.');
  }
  if (sha256) {
    const hash = createHash('sha256');
    await pipeline(createReadStream(path), hash);
    const actual = hash.digest('hex');
    if (actual !== sha256) {
      throw new Error(`${label}: SHA-256 ${actual}, expected ${sha256}. The publisher's file ` +
        'has changed: check it, then update its size and SHA-256 in scripts/geo/config.mjs.');
    }
  }
}

async function isValidCopy(path, md5) {
  try {
    await stat(path);
  } catch {
    return false;
  }
  return !md5 || (await md5OfFile(path)) === md5;
}

async function md5OfFile(path) {
  const hash = createHash('md5');
  await pipeline(createReadStream(path), hash);
  return hash.digest('hex');
}

/** Pass-through stream that logs every 10% of a large download. */
function progressReporter(label, totalBytes) {
  let received = 0;
  let nextMark = 10;
  return new Transform({
    transform(chunk, _encoding, callback) {
      received += chunk.length;
      if (totalBytes > 20e6) {
        const percent = (received / totalBytes) * 100;
        if (percent >= nextMark) {
          log(`          ${label}: ${Math.floor(percent)}%`);
          nextMark += 10;
        }
      }
      callback(null, chunk);
    },
  });
}
