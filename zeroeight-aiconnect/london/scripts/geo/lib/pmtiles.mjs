// PMTiles v3 writer: packs gzip-compressed vector tiles into one file the official client reads by
// HTTP range (L-2 spec §3.4). Format: github.com/protomaps/PMTiles/blob/main/spec/v3/spec.md
// Tile ids come from the official client's zxyToTileId, so writer and reader agree by construction.

import { createHash } from 'node:crypto';

import { zxyToTileId } from 'pmtiles';

import { gzip } from './gzip.mjs';

const HEADER_BYTES = 127;
const MAGIC = 'PMTiles';
const SPEC_VERSION = 3;
// The client reads the first 16 KiB at once; the root directory must fit there with the header.
const ROOT_DIRECTORY_MAX_BYTES = 16_384 - HEADER_BYTES; // 16,257
const FIRST_LEAF_SIZE = 4096; // entries per leaf directory, doubled until the root fits
const COMPRESSION_GZIP = 2;
const TILE_TYPE_MVT = 1;

/**
 * Layout: header, root directory, JSON metadata, leaf directories, tile data. Tiles are stored in
 * tile-id order ("clustered"); identical tiles are stored once (by SHA-256) and consecutive tile
 * ids with the same content share one directory entry (a run).
 *
 * @param {Array<{ z: number, x: number, y: number, data: Buffer }>} tiles  gzip-compressed MVT
 * @param {{ bounds: number[], centre: number[], minZoom: number, maxZoom: number,
 *   metadata: object }} archive  bounds: [west, south, east, north]; centre: [lng, lat, zoom];
 *   metadata: the JSON metadata
 * @returns {{ bytes: Buffer, stats: object }}
 */
export function writeArchive(tiles, { bounds, centre, minZoom, maxZoom, metadata }) {
  const { entries, blobs, contents } = tileEntries(tiles);
  const { root, leaves } = directories(entries);
  const metadataBytes = gzip(Buffer.from(JSON.stringify(metadata)));
  const tileData = Buffer.concat(blobs);

  const layout = {
    rootOffset: HEADER_BYTES,
    rootLength: root.length,
    metadataOffset: HEADER_BYTES + root.length,
    metadataLength: metadataBytes.length,
    leavesOffset: HEADER_BYTES + root.length + metadataBytes.length,
    leavesLength: leaves.length,
    dataOffset: HEADER_BYTES + root.length + metadataBytes.length + leaves.length,
    dataLength: tileData.length,
  };
  const head = header({
    layout,
    counts: { addressed: tiles.length, entries: entries.length, contents },
    bounds,
    centre,
    minZoom,
    maxZoom,
  });

  return {
    bytes: Buffer.concat([head, root, metadataBytes, leaves, tileData]),
    stats: {
      tiles: tiles.length,
      entries: entries.length,
      contents,
      rootBytes: root.length,
      leafBytes: leaves.length,
      metadataBytes: metadataBytes.length,
      dataBytes: tileData.length,
    },
  };
}

/** Directory entries in tile-id order, and the distinct tile contents in their stored order. */
function tileEntries(tiles) {
  const sorted = tiles
    .map((tile) => ({ id: zxyToTileId(tile.z, tile.x, tile.y), data: tile.data }))
    .sort((a, b) => a.id - b.id);

  const entries = [];
  const blobs = [];
  const stored = new Map(); // SHA-256 → { offset, length }
  let offset = 0;

  for (const tile of sorted) {
    const hash = createHash('sha256').update(tile.data).digest('hex');
    let place = stored.get(hash);
    if (!place) {
      place = { offset, length: tile.data.length };
      stored.set(hash, place);
      blobs.push(tile.data);
      offset += tile.data.length;
    }

    const last = entries.at(-1);
    if (last && last.offset === place.offset && last.tileId + last.runLength === tile.id) {
      last.runLength++; // the same content on the very next tile id
    } else {
      entries.push({ tileId: tile.id, runLength: 1, offset: place.offset, length: place.length });
    }
  }
  return { entries, blobs, contents: stored.size };
}

/** The root directory, plus leaf directories when the root alone does not fit the first 16 KiB. */
function directories(entries) {
  const root = serializeDirectory(entries);
  if (root.length <= ROOT_DIRECTORY_MAX_BYTES) return { root, leaves: Buffer.alloc(0) };

  for (let leafSize = FIRST_LEAF_SIZE; ; leafSize *= 2) {
    const rootEntries = [];
    const leafParts = [];
    let offset = 0;
    for (let i = 0; i < entries.length; i += leafSize) {
      const leaf = serializeDirectory(entries.slice(i, i + leafSize));
      // A run length of 0 marks an entry that points at a leaf directory.
      rootEntries.push({ tileId: entries[i].tileId, runLength: 0, offset, length: leaf.length });
      leafParts.push(leaf);
      offset += leaf.length;
    }
    const leafRoot = serializeDirectory(rootEntries);
    if (leafRoot.length <= ROOT_DIRECTORY_MAX_BYTES) {
      return { root: leafRoot, leaves: Buffer.concat(leafParts) };
    }
  }
}

/**
 * A directory: the entry count, then per column (tile-id deltas, run lengths, lengths, offsets) one
 * varint per entry. An offset is written as 0 when the tile follows the previous one directly,
 * else as offset + 1. Gzip-compressed.
 */
function serializeDirectory(entries) {
  const bytes = [];
  writeVarint(bytes, entries.length);
  let lastId = 0;
  for (const entry of entries) {
    writeVarint(bytes, entry.tileId - lastId);
    lastId = entry.tileId;
  }
  for (const entry of entries) writeVarint(bytes, entry.runLength);
  for (const entry of entries) writeVarint(bytes, entry.length);
  entries.forEach((entry, i) => {
    const previous = entries[i - 1];
    const follows = i > 0 && entry.offset === previous.offset + previous.length;
    writeVarint(bytes, follows ? 0 : entry.offset + 1);
  });
  return gzip(Buffer.from(bytes));
}

/** Unsigned LEB128, as the directories use; safe above 2^31 (no bit operators on the value). */
function writeVarint(bytes, value) {
  let rest = value;
  while (rest >= 0x80) {
    bytes.push((rest % 0x80) | 0x80);
    rest = Math.floor(rest / 0x80);
  }
  bytes.push(rest);
}

/** The 127-byte header, little-endian. */
function header({ layout, counts, bounds, centre, minZoom, maxZoom }) {
  const bytes = Buffer.alloc(HEADER_BYTES);
  const u64 = (offset, value) => bytes.writeBigUInt64LE(BigInt(value), offset);
  const e7 = (offset, degrees) => bytes.writeInt32LE(Math.round(degrees * 1e7), offset);

  bytes.write(MAGIC, 0, 'latin1');
  bytes.writeUInt8(SPEC_VERSION, 7);
  u64(8, layout.rootOffset);
  u64(16, layout.rootLength);
  u64(24, layout.metadataOffset);
  u64(32, layout.metadataLength);
  u64(40, layout.leavesOffset);
  u64(48, layout.leavesLength);
  u64(56, layout.dataOffset);
  u64(64, layout.dataLength);
  u64(72, counts.addressed);
  u64(80, counts.entries);
  u64(88, counts.contents);
  bytes.writeUInt8(1, 96); // clustered
  bytes.writeUInt8(COMPRESSION_GZIP, 97); // internal (directories, metadata)
  bytes.writeUInt8(COMPRESSION_GZIP, 98); // tiles
  bytes.writeUInt8(TILE_TYPE_MVT, 99);
  bytes.writeUInt8(minZoom, 100);
  bytes.writeUInt8(maxZoom, 101);
  const [west, south, east, north] = bounds;
  e7(102, west);
  e7(106, south);
  e7(110, east);
  e7(114, north);
  const [lng, lat, zoom] = centre;
  bytes.writeUInt8(zoom, 118);
  e7(119, lng);
  e7(123, lat);
  return bytes;
}
