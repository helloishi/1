// Reads the local copy of the Food Standards Agency register (L-2d spec §3.3): the 33 London authorities' XML files
// saved by scripts/fsa/copy-register.mjs, pinned by the SHA-256 of the copy's manifest.json, which pins every file in
// it. Returns only what the town centre counts need: each row's business type, rating and position. No name, address
// or id leaves this module. The files are untrusted data: only read as text with plain regular expressions, as
// lib/ods.mjs does.

import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';

import { TOWN_CENTRES } from '../config.mjs';

const XML_ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

/**
 * @param {{ dir: string, manifestSha256: string }} localCopy  config CONTEXT_SOURCES.fsaRegister.localCopy
 * @returns {Promise<{ rows: { type: string, rating: string, lon: number | null, lat: number | null }[],
 *   authorities: { authority: string, rows: number, positioned: number }[],
 *   filesDated: { from: string, to: string } }>}  filesDated: the oldest and newest `extractDate` of the 33 files
 *   (the FSA terms ask users to say when the information was updated)
 */
export async function readFsaRegister({ dir, manifestSha256 }) {
  const manifestBytes = await readFile(join(dir, 'manifest.json'));
  checkSha256(manifestBytes, manifestSha256, `${dir}manifest.json`);
  const manifest = JSON.parse(manifestBytes.toString('utf8'));

  const files = manifest.files.filter((file) => /^FHRS\d+en-GB\.xml\.gz$/.test(file.file));
  if (files.length !== TOWN_CENTRES.authorities) {
    throw new Error(`FSA copy ${dir}: ${files.length} authority files, expected ${TOWN_CENTRES.authorities}`);
  }

  const rows = [];
  const authorities = [];
  for (const file of files) {
    const gz = await readFile(join(dir, file.file));
    checkSha256(gz, file.gzSha256, file.file);
    const xml = gunzipSync(gz);
    checkSha256(xml, file.sha256, `${file.file} (unpacked)`);
    const own = parseEstablishments(xml.toString('utf8'));
    if (own.length !== file.itemCount) {
      throw new Error(`${file.file}: ${own.length} rows, the manifest says ${file.itemCount}`);
    }
    rows.push(...own);
    authorities.push({
      authority: file.authority,
      rows: own.length,
      positioned: own.filter((row) => row.lon !== null).length,
    });
  }
  const dates = files.map((file) => file.extractDate).sort();
  if (!dates.every((date) => /^\d{4}-\d{2}-\d{2}$/.test(date))) {
    throw new Error(`FSA copy ${dir}: an authority file has no extractDate in the manifest`);
  }
  return { rows, authorities, filesDated: { from: dates[0], to: dates.at(-1) } };
}

/**
 * The type, rating and position of every `<EstablishmentDetail>`; a row without a usable position gets null for both.
 *
 * @param {string} xml
 */
export function parseEstablishments(xml) {
  const rows = [];
  for (const [, detail] of xml.matchAll(/<EstablishmentDetail>([\s\S]*?)<\/EstablishmentDetail>/g)) {
    const lon = Number(field(detail, 'Longitude'));
    const lat = Number(field(detail, 'Latitude'));
    const positioned = field(detail, 'Longitude') !== '' && Number.isFinite(lon) && Number.isFinite(lat) &&
      !(lon === 0 && lat === 0);
    rows.push({
      type: field(detail, 'BusinessType'),
      rating: field(detail, 'RatingValue'),
      lon: positioned ? lon : null,
      lat: positioned ? lat : null,
    });
  }
  return rows;
}

/**
 * The count group of a register row (eat, drink, shop or stay), or null when it does not count: a type outside the
 * six, a rating that is neither 0–5 nor Exempt (awaiting inspection or publication), or no position.
 *
 * @param {{ type: string, rating: string, lon: number | null, lat: number | null }} row
 * @returns {'eat' | 'drink' | 'shop' | 'stay' | null}
 */
export function groupOf(row) {
  if (row.lon === null || row.lat === null) return null;
  if (!TOWN_CENTRES.rated.includes(row.rating)) return null;
  return TOWN_CENTRES.groups[row.type] ?? null;
}

function field(xml, name) {
  const match = xml.match(new RegExp(`<${name}>([^<]*)</${name}>`));
  return match ? decodeXml(match[1]).trim() : '';
}

function decodeXml(text) {
  return text.replace(/&(amp|lt|gt|quot|apos);/g, (_, name) => XML_ENTITIES[name]);
}

function checkSha256(bytes, expected, label) {
  const actual = createHash('sha256').update(bytes).digest('hex');
  if (actual !== expected) {
    throw new Error(`${label}: SHA-256 ${actual}, expected ${expected}. The FSA copy has changed: never edit a ` +
      'copy; make a new one (npm run fsa:copy) and pin it in scripts/geo/config.mjs CONTEXT_SOURCES.fsaRegister.');
  }
}
