// Weekly copy of the Food Standards Agency register for the 33 London authorities (idea H75).
//
//   node scripts/fsa/copy-register.mjs                  (into ../london-data/fsa/<today>/)
//   FSA_COPY_DIR=/elsewhere node scripts/fsa/copy-register.mjs
//
// Why: the FSA publishes only today's register. A dated copy each week lets us later say what was
// on the register on a given day ("not found under this name on 1 Dec 2026"), and lets the map's
// counts be rebuilt from the exact bytes they came from.
//
// What it saves, per run, in a new folder named after today's date (Europe/London):
//   authorities.json.gz       the FSA list of authorities (where each file is, when it was published)
//   FHRS5xxen-GB.xml.gz       one register file per London authority, byte for byte as served
//   manifest.json             for every file: URL, authority, extract date, item count, size and
//                             SHA-256 of the original bytes and of the .gz
//
// Licence (https://ratings.food.gov.uk/terms-and-conditions, read 1 Dec 2026): "Use of proprietary
// food hygiene ratings information and services is subject to the terms of the Open Government
// Licence (OGL)." The rating images and the FSA logo are NOT covered; we never copy them.
//
// Personal data: some rows are sole traders. The copy is kept as published, for our own checks
// only; nothing from it goes on the map except counts. The folder is never published.
//
// The script never overwrites: if today's folder exists it stops. It deletes nothing.

import { createHash } from 'node:crypto';
import { mkdir, rename, stat, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { gzip } from '../geo/lib/gzip.mjs';
import { formatBytes, log } from '../lib/log.mjs';

const AUTHORITIES_URL = 'https://api.ratings.food.gov.uk/Authorities';
const REGION = 'London';
const EXPECTED_AUTHORITIES = 33; // 32 boroughs and the City of London
const LICENCE =
  'Contains Food Standards Agency data licensed under the Open Government Licence v3.0 ' +
  '(https://ratings.food.gov.uk/terms-and-conditions).';

const DEFAULT_ROOT = fileURLToPath(new URL('../../../london-data/fsa', import.meta.url));
const ROOT = resolve(process.env.FSA_COPY_DIR || DEFAULT_ROOT);

async function main() {
  const date = londonDate(new Date());
  const folder = join(ROOT, date);
  if (await exists(folder)) {
    throw new Error(`${folder} already exists: today's copy is done. Nothing changed.`);
  }
  const part = `${folder}.part`;
  if (await exists(part)) {
    throw new Error(`${part} is left from a failed run: look at it, remove it, then run again.`);
  }
  await mkdir(part, { recursive: true });

  log(`Copy of the FSA register, ${REGION}, ${date}`);
  const authoritiesBytes = await download(AUTHORITIES_URL, { 'x-api-version': '2', accept: 'application/json' });
  const london = londonAuthorities(authoritiesBytes);
  const files = [await save(part, 'authorities.json', AUTHORITIES_URL, authoritiesBytes, {})];

  for (const authority of london) {
    const bytes = await download(authority.FileName, {});
    const header = registerHeader(bytes, authority.FileName);
    files.push(await save(part, fileNameOf(authority.FileName), authority.FileName, bytes, {
      authority: authority.Name,
      authorityCode: authority.LocalAuthorityIdCode,
      lastPublished: authority.LastPublishedDate,
      ...header,
    }));
    log(`  ${authority.Name}: ${header.itemCount} rows, extract ${header.extractDate}`);
  }

  const manifest = { date, region: REGION, licence: LICENCE, source: AUTHORITIES_URL, files };
  await writeFile(join(part, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  await rename(part, folder);

  const rows = files.reduce((sum, file) => sum + (file.itemCount ?? 0), 0);
  const stored = files.reduce((sum, file) => sum + file.gzBytes, 0);
  log(`Done: ${london.length} authorities, ${rows} rows, ${formatBytes(stored)} in ${folder}`);
}

/** The London rows of the authorities list, checked: exactly 33, each with an XML file URL. */
function londonAuthorities(bytes) {
  const list = JSON.parse(bytes.toString('utf8')).authorities;
  const london = list
    .filter((authority) => authority.RegionName === REGION)
    .sort((a, b) => a.LocalAuthorityIdCode.localeCompare(b.LocalAuthorityIdCode));
  if (london.length !== EXPECTED_AUTHORITIES) {
    throw new Error(`The FSA lists ${london.length} London authorities, expected ${EXPECTED_AUTHORITIES}.`);
  }
  for (const authority of london) {
    if (!/^https:\/\/ratings\.food\.gov\.uk\/OpenDataFiles\/FHRS\d+en-GB\.xml$/.test(authority.FileName)) {
      throw new Error(`Unexpected file URL for ${authority.Name}: ${authority.FileName}`);
    }
  }
  return london;
}

/** Extract date and item count from the file's header. Only reads text; the XML is not parsed. */
function registerHeader(bytes, url) {
  const head = bytes.subarray(0, 400).toString('utf8');
  const extractDate = /<ExtractDate>(\d{4}-\d{2}-\d{2})<\/ExtractDate>/.exec(head)?.[1];
  const itemCount = /<ItemCount>(\d+)<\/ItemCount>/.exec(head)?.[1];
  const success = /<ReturnCode>Success<\/ReturnCode>/.test(head);
  if (!extractDate || !itemCount || !success) throw new Error(`Not a register file: ${url}`);
  return { extractDate, itemCount: Number(itemCount) };
}

async function save(folder, name, url, bytes, details) {
  const compressed = gzip(bytes);
  const file = `${name}.gz`;
  await writeFile(join(folder, file), compressed);
  return {
    file,
    url,
    ...details,
    bytes: bytes.length,
    sha256: sha256(bytes),
    gzBytes: compressed.length,
    gzSha256: sha256(compressed),
  };
}

async function download(url, headers) {
  const response = await fetch(url, { headers, redirect: 'follow' });
  if (!response.ok) throw new Error(`Download failed (${response.status}): ${url}`);
  return Buffer.from(await response.arrayBuffer());
}

function fileNameOf(url) {
  return url.slice(url.lastIndexOf('/') + 1);
}

function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

/** YYYY-MM-DD in London, whatever the computer's time zone. */
function londonDate(now) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(now);
}

async function exists(path) {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}

main().catch((error) => {
  console.error(error.message ?? error);
  process.exitCode = 1;
});
