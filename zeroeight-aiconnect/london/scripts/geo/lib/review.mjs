// Review lists the build writes for a person to read (L-2c spec §9 P1: changed names, station
// tiers, sources resolved…). One text file per topic in <cache>/review/, rewritten on every run,
// never published. The build log names each file.

import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { CACHE_DIR } from '../../lib/cache-dir.mjs';
import { log } from '../../lib/log.mjs';

export const REVIEW_DIR = join(CACHE_DIR, 'review');

/**
 * @param {string} name   file name without extension, e.g. "stations"
 * @param {string[]} lines
 */
export async function writeReview(name, lines) {
  await mkdir(REVIEW_DIR, { recursive: true });
  const path = join(REVIEW_DIR, `${name}.txt`);
  await writeFile(path, `${lines.join('\n')}\n`);
  log(`  review list: ${path}`);
}
