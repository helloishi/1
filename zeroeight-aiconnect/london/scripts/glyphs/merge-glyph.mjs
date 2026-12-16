// Add one glyph to a MapLibre glyph range file, leaving every other byte as it was. The glyph
// build uses it to merge ≈ (U+2248) from Noto Sans Math into the Noto Sans ranges.
// L-2 spec §3.12 (G2) and §2.9; O-40.
//
// The format is MapLibre's glyphs protobuf (read by maplibre-gl, src/style/parse_glyph_pbf.ts):
//
//   glyphs    { repeated fontstack stacks = 1; }
//   fontstack { string name = 1; string range = 2; repeated glyph glyphs = 3; }
//   glyph     { uint32 id = 1; bytes bitmap = 2; uint32 width = 3; uint32 height = 4;
//               sint32 left = 5; sint32 top = 6; uint32 advance = 7; }
//
// glyphore writes one fontstack per file and every glyph field, in this order. Before merging,
// both inputs must re-encode to exactly their own bytes, so a field this file does not know can
// never be dropped silently: if glyphore's output ever changes, the build stops here.

import { PbfReader, PbfWriter } from 'pbf';

// ---------------------------------------------------------------- field numbers

const GLYPHS_STACK = 1;
const STACK = { name: 1, range: 2, glyph: 3 };
const GLYPH = { id: 1, bitmap: 2, width: 3, height: 4, left: 5, top: 6, advance: 7 };

// ---------------------------------------------------------------- merge

/**
 * Return `stackRange` with the glyph for `codePoint` copied from `donorRange`, unless it has one
 * already. Both are range files of the same block. The stack keeps its name and range; its
 * glyphs stay sorted by id.
 *
 * @param {Uint8Array} stackRange  e.g. `Noto Sans Regular/8704-8959.pbf`
 * @param {Uint8Array} donorRange  the same range rendered from the donor font
 * @param {number} codePoint
 * @returns {{ bytes: Uint8Array, added: boolean }}
 */
export function mergeGlyph(stackRange, donorRange, codePoint) {
  const stack = decodeLosslessly(stackRange);
  const donor = decodeLosslessly(donorRange);
  if (donor.range !== stack.range) {
    throw new Error(
      `Range mismatch: "${stack.name}" ${stack.range}, "${donor.name}" ${donor.range}`,
    );
  }

  if (stack.glyphs.some((glyph) => glyph.id === codePoint)) {
    return { bytes: stackRange, added: false };
  }

  const glyph = donor.glyphs.find((candidate) => candidate.id === codePoint);
  if (!glyph) {
    throw new Error(`"${donor.name}" ${donor.range} has no glyph for ${codePointLabel(codePoint)}`);
  }

  const glyphs = [...stack.glyphs, glyph].sort((a, b) => a.id - b.id);
  return { bytes: encodeRange({ ...stack, glyphs }), added: true };
}

/** The code points that have a glyph in a range file, in file order. */
export function glyphIds(rangeBytes) {
  return decodeRange(rangeBytes).glyphs.map((glyph) => glyph.id);
}

/** `U+2248` */
export function codePointLabel(codePoint) {
  return `U+${codePoint.toString(16).toUpperCase().padStart(4, '0')}`;
}

/** Decode, and refuse a file that would not re-encode to exactly the same bytes. */
function decodeLosslessly(rangeBytes) {
  const stack = decodeRange(rangeBytes);
  if (!sameBytes(encodeRange(stack), rangeBytes)) {
    throw new Error(
      `"${stack.name}" ${stack.range} does not re-encode to the same bytes: ` +
        'its format differs from the one merge-glyph.mjs knows',
    );
  }
  return stack;
}

function sameBytes(a, b) {
  return a.length === b.length && a.every((byte, index) => byte === b[index]);
}

// ---------------------------------------------------------------- decode

/**
 * @param {Uint8Array} rangeBytes  one range file
 * @returns {{ name: string, range: string, glyphs: Glyph[] }}  its only fontstack
 *
 * @typedef {{ id: number, bitmap: Uint8Array, width: number, height: number,
 *             left: number, top: number, advance: number }} Glyph
 */
export function decodeRange(rangeBytes) {
  const stacks = new PbfReader(rangeBytes).readFields(readGlyphsMessage, []);
  if (stacks.length !== 1) {
    throw new Error(`A glyph range file holds one fontstack; this one holds ${stacks.length}`);
  }
  return stacks[0];
}

function readGlyphsMessage(tag, stacks, pbf) {
  if (tag !== GLYPHS_STACK) unknownField('glyphs', tag);
  stacks.push(pbf.readMessage(readStack, { name: '', range: '', glyphs: [] }));
}

function readStack(tag, stack, pbf) {
  if (tag === STACK.name) stack.name = pbf.readString();
  else if (tag === STACK.range) stack.range = pbf.readString();
  else if (tag === STACK.glyph) stack.glyphs.push(pbf.readMessage(readGlyph, emptyGlyph()));
  else unknownField('fontstack', tag);
}

function readGlyph(tag, glyph, pbf) {
  if (tag === GLYPH.id) glyph.id = pbf.readVarint();
  else if (tag === GLYPH.bitmap) glyph.bitmap = pbf.readBytes();
  else if (tag === GLYPH.width) glyph.width = pbf.readVarint();
  else if (tag === GLYPH.height) glyph.height = pbf.readVarint();
  else if (tag === GLYPH.left) glyph.left = pbf.readSVarint();
  else if (tag === GLYPH.top) glyph.top = pbf.readSVarint();
  else if (tag === GLYPH.advance) glyph.advance = pbf.readVarint();
  else unknownField('glyph', tag);
}

/** Every field at its protobuf default: a field missing from the file shows up on re-encoding. */
function emptyGlyph() {
  return { id: 0, bitmap: new Uint8Array(0), width: 0, height: 0, left: 0, top: 0, advance: 0 };
}

function unknownField(message, tag) {
  throw new Error(`Unknown field ${tag} in a ${message} message (not in MapLibre's glyphs.proto)`);
}

// ---------------------------------------------------------------- encode

/** Encode one fontstack as a range file: every glyph field, in field order, as glyphore does. */
export function encodeRange(stack) {
  const pbf = new PbfWriter();
  pbf.writeMessage(GLYPHS_STACK, writeStack, stack);
  return pbf.finish();
}

function writeStack(stack, pbf) {
  pbf.writeStringField(STACK.name, stack.name);
  pbf.writeStringField(STACK.range, stack.range);
  for (const glyph of stack.glyphs) pbf.writeMessage(STACK.glyph, writeGlyph, glyph);
}

function writeGlyph(glyph, pbf) {
  pbf.writeVarintField(GLYPH.id, glyph.id);
  pbf.writeBytesField(GLYPH.bitmap, glyph.bitmap);
  pbf.writeVarintField(GLYPH.width, glyph.width);
  pbf.writeVarintField(GLYPH.height, glyph.height);
  pbf.writeSVarintField(GLYPH.left, glyph.left);
  pbf.writeSVarintField(GLYPH.top, glyph.top);
  pbf.writeVarintField(GLYPH.advance, glyph.advance);
}
