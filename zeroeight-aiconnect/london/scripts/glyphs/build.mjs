// Map label glyphs for MapLibre, built from Noto Sans (SIL Open Font License 1.1).
//
//   npm run glyphs:build
//
// MapLibre draws label text from "glyph ranges": one protobuf file per block
// of 256 Unicode code points, each glyph stored as a signed distance field.
// The style points at them with
//   glyphs: '<base>/fonts/{fontstack}/{range}.pbf'
// and a layer picks a font with  'text-font': ['Noto Sans Regular'].
//
// Steps: download the official Noto Sans release (cached), extract only the
// font files we need, render every range of the Basic Multilingual Plane
// (0–65535) with glyphore (Rust compiled to WebAssembly, no native build),
// and copy the licence next to the output. Ranges the font does not cover are
// written too, as valid empty files, so the map never meets a 404 for them.
// Every stack is rendered, merged and checked in memory first: a failed step
// writes nothing, so public/fonts never loses ≈.
//
// Noto Sans has no ≈ (U+2248), which the walking-distance ring labels need
// ("≈ 6 min"). It is merged into range 8704-8959 of every stack from Noto Sans
// Math (OFL 1.1 too), whose licence is copied as OFL-NotoSansMath.txt.
// L-2 spec §3.12 and §2.9, O-40.

import { copyFile, mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { generateRange, loadFont } from '@kartore/glyphore/node';

import { CACHE_DIR } from '../lib/cache-dir.mjs';
import { downloadCached } from '../lib/download.mjs';
import { formatBytes, heading, log } from '../lib/log.mjs';
import { extractMatching } from '../lib/unzip.mjs';
import { codePointLabel, glyphIds, mergeGlyph } from './merge-glyph.mjs';

const NOTO_SANS = {
  family: 'Noto Sans',
  version: 'v2.015',
  url: 'https://github.com/notofonts/latin-greek-cyrillic/releases/download/NotoSans-v2.015/NotoSans-v2.015.zip',
  md5: 'dafd9ac74b93e8e833cbbe34c04e14bf',
  // Weights used by the map typography (TZ §11 and §17). No italics on the map.
  weights: ['Regular', 'Medium', 'SemiBold'],
};

const NOTO_SANS_MATH = {
  family: 'Noto Sans Math',
  version: 'v3.000',
  url: 'https://github.com/notofonts/math/releases/download/NotoSansMath-v3.000/NotoSansMath-v3.000.zip',
  md5: 'faf9fc88f507f0801222bd9ebe79d765',
  // Its only weight. Medium and SemiBold get the Regular shape of ≈ (L-2 spec §3.12).
  weights: ['Regular'],
};

const OUT_DIR = fileURLToPath(new URL('../../public/fonts/', import.meta.url));
const RANGE_SIZE = 256;
const CODE_POINTS = 0x10000; // the whole Basic Multilingual Plane
const RANGE_COUNT = CODE_POINTS / RANGE_SIZE; // 256 files per fontstack

/** ≈, for the ring labels "≈ 6 min" (L-2 spec §2.9), merged from Noto Sans Math. */
const MERGED_CODE_POINT = 0x2248;
const MERGED_RANGE_START = MERGED_CODE_POINT - (MERGED_CODE_POINT % RANGE_SIZE); // 8704
const MERGED_RANGE_FILE = rangeFileName(MERGED_RANGE_START); // 8704-8959.pbf
/** Checked in every stack after the merge: Noto Sans's own − (U+2212) and the merged ≈. */
const REQUIRED_AFTER_MERGE = [0x2212, MERGED_CODE_POINT];

async function main() {
  const sansFiles = await fetchFontFiles(NOTO_SANS);
  const mathFiles = await fetchFontFiles(NOTO_SANS_MATH);
  // Stop here if Noto Sans Math lacks ≈.
  const mathRange = await renderMergedRange(mathFiles.Regular);

  // Nothing is written until every stack is rendered, merged and checked.
  const stacks = [];
  for (const weight of NOTO_SANS.weights) {
    heading(`Glyphs: Noto Sans ${weight}`);
    stacks.push(await renderFontstack(sansFiles[weight], `Noto Sans ${weight}`, mathRange));
  }

  heading('Writing public/fonts');
  for (const stack of stacks) await writeFontstack(stack);

  await mkdir(OUT_DIR, { recursive: true });
  await copyFile(sansFiles.licence, join(OUT_DIR, 'OFL.txt'));
  await copyFile(mathFiles.licence, join(OUT_DIR, 'OFL-NotoSansMath.txt'));
  log('\nLicences copied to public/fonts/OFL.txt and public/fonts/OFL-NotoSansMath.txt');
}

/** Download a release once and extract its unhinted TTF files and its licence. */
async function fetchFontFiles(release) {
  heading(`${release.family} ${release.version}`);
  const prefix = release.family.replaceAll(' ', ''); // NotoSans, NotoSansMath
  const zipPath = await downloadCached(
    release.url,
    join(CACHE_DIR, 'downloads', prefix, `${prefix}-${release.version}.zip`),
    { md5: release.md5, label: `${release.family} ${release.version}` },
  );

  const weights = release.weights.join('|');
  const wanted = new RegExp(`^(${prefix}/unhinted/ttf/${prefix}-(${weights})\\.ttf|OFL\\.txt)$`);
  const extractDir = join(CACHE_DIR, 'extract', `${prefix}-${release.version}`);
  await extractMatching(zipPath, extractDir, wanted);

  const files = { licence: join(extractDir, 'OFL.txt') };
  for (const weight of release.weights) {
    files[weight] = join(extractDir, `${prefix}-${weight}.ttf`);
  }
  return files;
}

/**
 * Render all 256 range files of one font in memory, with ≈ merged into its range and checked.
 * Returns `{ fontstackName, ranges }`, `ranges` as [file name, bytes] in range order.
 */
async function renderFontstack(fontPath, expectedName, mathRange) {
  const font = await loadFont(new Uint8Array(await readFile(fontPath)));
  try {
    assertFontstack(font, expectedName);
    const { fontstackName, coveredRanges, glyphCount } = font.info;

    const ranges = [];
    let totalBytes = 0;
    for (let start = 0; start < CODE_POINTS; start += RANGE_SIZE) {
      let pbf = generateRange(font, start);
      if (start === MERGED_RANGE_START) pbf = mergeIntoRange(fontstackName, pbf, mathRange);
      ranges.push([rangeFileName(start), pbf]);
      totalBytes += pbf.byteLength;
    }

    log(`${fontstackName}: ${glyphCount} glyphs in ${coveredRanges.length} ranges, ` +
      `${RANGE_COUNT} files, ${formatBytes(totalBytes)}`);
    return { fontstackName, ranges };
  } finally {
    font[Symbol.dispose]();
  }
}

/** Write one rendered stack into public/fonts/<fontstack>/. */
async function writeFontstack({ fontstackName, ranges }) {
  const stackDir = join(OUT_DIR, fontstackName);
  await mkdir(stackDir, { recursive: true });
  for (const [fileName, pbf] of ranges) {
    await writeAtomically(join(stackDir, fileName), pbf);
  }
  log(`wrote     ${fontstackName}: ${ranges.length} files`);
}

/**
 * Render the Noto Sans Math range that holds ≈ and fail unless ≈ is in it. glyphore renders
 * exactly the code points the font's cmap maps to a glyph, so this is the cmap check.
 */
async function renderMergedRange(fontPath) {
  const font = await loadFont(new Uint8Array(await readFile(fontPath)));
  try {
    assertFontstack(font, `${NOTO_SANS_MATH.family} Regular`);
    const range = generateRange(font, MERGED_RANGE_START);
    if (!glyphIds(range).includes(MERGED_CODE_POINT)) {
      throw new Error(`${font.info.fontstackName} has no ${codePointLabel(MERGED_CODE_POINT)}`);
    }
    log(`${font.info.fontstackName} has ${codePointLabel(MERGED_CODE_POINT)}`);
    return range;
  } finally {
    font[Symbol.dispose]();
  }
}

/**
 * Add ≈ from the Math range to a stack's range, keeping the stack's name and range, then check
 * that both required code points are in the result. mergeGlyph refuses input it cannot
 * re-encode byte for byte, so a changed glyphore output stops the build here, before any write.
 */
function mergeIntoRange(fontstackName, stackRange, mathRange) {
  const { bytes, added } = mergeGlyph(stackRange, mathRange, MERGED_CODE_POINT);
  log(`${fontstackName}/${MERGED_RANGE_FILE}: ` +
    `${codePointLabel(MERGED_CODE_POINT)} ${added ? 'added' : 'already there'}`);

  const ids = glyphIds(bytes);
  const missing = REQUIRED_AFTER_MERGE.filter((codePoint) => !ids.includes(codePoint));
  if (missing.length > 0) {
    throw new Error(`${fontstackName} lacks ${missing.map(codePointLabel).join(', ')}`);
  }
  log(`checked   ${fontstackName}: ${REQUIRED_AFTER_MERGE.map(codePointLabel).join(' and ')} present`);
  return bytes;
}

function assertFontstack(font, expectedName) {
  const { fontstackName } = font.info;
  if (fontstackName !== expectedName) {
    throw new Error(`Expected fontstack "${expectedName}", the font reports "${fontstackName}"`);
  }
}

/** Write under a temporary name, then rename: a running dev server never serves half a file. */
async function writeAtomically(path, bytes) {
  const partPath = `${path}.part`;
  await writeFile(partPath, bytes);
  await rename(partPath, path);
}

function rangeFileName(start) {
  return `${start}-${start + RANGE_SIZE - 1}.pbf`;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
