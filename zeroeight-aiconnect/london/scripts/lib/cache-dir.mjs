// Where downloaded source archives and their extracts are kept between runs.
//
// Set GEO_CACHE to put the cache outside the project (it can be ~1.5 GB).
// Default: scripts/geo/.cache (git-ignored).

import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const DEFAULT_CACHE = fileURLToPath(new URL('../geo/.cache', import.meta.url));

export const CACHE_DIR = resolve(process.env.GEO_CACHE || DEFAULT_CACHE);
