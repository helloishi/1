// The archive check (L-2 spec §3.6): every tile read back through the official pmtiles client, the
// header and metadata, the MVT layers, and the budgets of §3.13. Prints bytes per zoom and per
// source-layer, the largest tile per zoom and the views; fails the build on any breach.

import { open, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';

import { Compression, PMTiles, TileType } from 'pmtiles';

import { formatBytes, log } from '../../lib/log.mjs';
import { ARCHIVE, STAGE_DIR, TILES } from '../config.mjs';
import { readLayers } from './mvt-layers.mjs';
import { tileRange, tilesOf, viewRange } from './tile-grid.mjs';

const BOUNDS_TOLERANCE_DEGREES = 1e-6;
const LAYER_NAMES = Object.keys(TILES.layers);
const ZOOMS = [];
for (let z = TILES.minZoom; z <= TILES.maxZoom; z++) ZOOMS.push(z);

/**
 * @param {{ path: string, tiles: Array<{ z: number, x: number, y: number, data: Buffer }>,
 *   metadata: object, frame: number[], londonBounds: number[] }} archive
 *   path: the written archive; tiles: what was written; metadata: the JSON metadata written
 * @returns {Promise<{ firstView: object }>} the first view's measurements
 * @throws when any rule breaks, after printing every measurement
 */
export async function checkArchive({ path, tiles, metadata, frame, londonBounds }) {
  const problems = [];

  const source = await openFileSource(path);
  try {
    const archive = new PMTiles(source);
    problems.push(...headerProblems(await archive.getHeader(), frame, tiles.length));
    if (JSON.stringify(await archive.getMetadata()) !== JSON.stringify(metadata)) {
      problems.push('metadata: does not read back as written');
    }
    const perZoom = await readBack(archive, tiles, problems);
    problems.push(...(await absentTileProblems(archive)));
    printSizes(perZoom);
    problems.push(...budgetProblems(perZoom, source.size));
  } finally {
    await source.close();
  }

  const startFiles = await startFileBytes();
  const views = [await startView(path, londonBounds, startFiles)];
  views.push(...(await otherViews(path, startFiles)));
  printViews(views, startFiles);
  for (const view of views) {
    if (view.total > ARCHIVE.budgets.view) {
      problems.push(`${view.name}: ${formatBytes(view.total)} over ` +
        `the ${formatBytes(ARCHIVE.budgets.view)} budget`);
    }
  }

  if (problems.length > 0) throw new Error(`Archive check failed:\n  ${problems.join('\n  ')}`);
  log(`Archive check passed: ${tiles.length} tiles read back identical, every budget met.`);
  return { firstView: views[0] };
}

// ---------------------------------------------------------------- reading back

/** A pmtiles Source over a local file that counts the bytes the client asks for. */
async function openFileSource(path) {
  const handle = await open(path, 'r');
  const { size } = await handle.stat();
  const source = {
    size,
    bytesRead: 0,
    getKey: () => path,
    async getBytes(offset, length) {
      const buffer = Buffer.alloc(length);
      const { bytesRead } = await handle.read(buffer, 0, length, offset);
      source.bytesRead += bytesRead;
      return { data: buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + bytesRead) };
    },
    close: () => handle.close(),
  };
  return source;
}

function headerProblems(header, frame, tileCount) {
  const problems = [];
  const expect = (label, actual, wanted) => {
    if (actual !== wanted) problems.push(`header: ${label} is ${actual}, expected ${wanted}`);
  };
  expect('spec version', header.specVersion, 3);
  expect('tile type', header.tileType, TileType.Mvt);
  expect('min zoom', header.minZoom, TILES.minZoom);
  expect('max zoom', header.maxZoom, TILES.maxZoom);
  expect('tile compression', header.tileCompression, Compression.Gzip);
  expect('internal compression', header.internalCompression, Compression.Gzip);
  expect('clustered', header.clustered, true);
  expect('addressed tiles', header.numAddressedTiles, tileCount);

  const bounds = [header.minLon, header.minLat, header.maxLon, header.maxLat];
  if (bounds.some((value, i) => Math.abs(value - frame[i]) > BOUNDS_TOLERANCE_DEGREES)) {
    problems.push(`header: bounds ${bounds.join(', ')} are not the frame ${frame.join(', ')}`);
  }
  return problems;
}

/**
 * Every written tile through the client, compared after decompression with what was written, and
 * its MVT layers read. Returns per zoom: tiles, stored bytes, the largest tile, bytes per layer.
 */
async function readBack(archive, tiles, problems) {
  const perZoom = new Map(ZOOMS.map((z) => [z, { tiles: 0, bytes: 0, largest: null, layers: {} }]));

  for (const tile of tiles) {
    const label = `${tile.z}/${tile.x}/${tile.y}`;
    const written = gunzipSync(tile.data);
    const read = await archive.getZxy(tile.z, tile.x, tile.y);
    if (!read || Buffer.compare(Buffer.from(read.data), written) !== 0) {
      problems.push(`tile ${label}: does not read back as written`);
      continue;
    }

    const zoom = perZoom.get(tile.z);
    zoom.tiles++;
    zoom.bytes += tile.data.length;
    if (!zoom.largest || tile.data.length > zoom.largest.bytes) {
      zoom.largest = { label, bytes: tile.data.length };
    }

    const layers = readLayers(written);
    problems.push(...layerProblems(label, layers, written.length));
    for (const layer of layers) {
      const sum = (zoom.layers[layer.name] ??= { raw: 0, share: 0 });
      sum.raw += layer.bytes;
      // The tile's gzip size split by its layers' uncompressed sizes: an estimate per layer.
      sum.share += (tile.data.length * layer.bytes) / written.length;
    }
  }
  return perZoom;
}

/** MVT version 2, extent 4096, known layers in TILES.layers order, nothing else in the tile. */
function layerProblems(label, layers, tileBytes) {
  const problems = [];
  const positions = layers.map((layer) => LAYER_NAMES.indexOf(layer.name));
  const ordered = positions.every(
    (position, i) => position >= 0 && (i === 0 || position > positions[i - 1]),
  );
  if (!ordered) {
    problems.push(`tile ${label}: layers ${layers.map((layer) => layer.name).join(', ')} ` +
      `are not in the order ${LAYER_NAMES.join(', ')}`);
  }
  for (const layer of layers) {
    if (layer.version !== 2 || layer.extent !== TILES.extent || layer.features === 0) {
      problems.push(`tile ${label}: layer ${layer.name} has version ${layer.version}, ` +
        `extent ${layer.extent}, ${layer.features} features`);
    }
  }
  if (layers.reduce((sum, layer) => sum + layer.bytes, 0) !== tileBytes) {
    problems.push(`tile ${label}: holds something besides its layers`);
  }
  return problems;
}

/** Tiles never written read as absent: one outside the frame, and zooms outside the range. */
async function absentTileProblems(archive) {
  const absent = [[TILES.maxZoom, 0, 0], [TILES.minZoom - 1, 0, 0], [TILES.maxZoom + 1, 0, 0]];
  const problems = [];
  for (const [z, x, y] of absent) {
    if ((await archive.getZxy(z, x, y)) !== undefined) {
      problems.push(`tile ${z}/${x}/${y}: should be absent`);
    }
  }
  return problems;
}

// ---------------------------------------------------------------- budgets and views

function budgetProblems(perZoom, archiveBytes) {
  const { budgets, lowZoomsMax } = ARCHIVE;
  const problems = [];

  let lowZooms = 0;
  for (const [z, zoom] of perZoom) if (z <= lowZoomsMax) lowZooms += zoom.bytes;
  const lowZoomsLabel = `z${TILES.minZoom}–${lowZoomsMax}`;
  if (lowZooms > budgets.lowZooms) {
    problems.push(`${lowZoomsLabel}: ${formatBytes(lowZooms)} over ` +
      `${formatBytes(budgets.lowZooms)}`);
  }
  for (const zoom of perZoom.values()) {
    if (zoom.largest && zoom.largest.bytes > budgets.tile) {
      problems.push(`tile ${zoom.largest.label}: ${formatBytes(zoom.largest.bytes)} ` +
        `over ${formatBytes(budgets.tile)}`);
    }
  }
  if (archiveBytes > budgets.archive) {
    problems.push(`archive: ${formatBytes(archiveBytes)} over ${formatBytes(budgets.archive)}`);
  }

  log(`${lowZoomsLabel} together: ${formatBytes(lowZooms)} ` +
    `(budget ${formatBytes(budgets.lowZooms)}); ` +
    `archive ${formatBytes(archiveBytes)} (budget ${formatBytes(budgets.archive)})`);
  return problems;
}

/** Gzip sizes of the small files the tiled map loads at start (the server gzips them). */
async function startFileBytes() {
  const sizes = {};
  for (const name of ARCHIVE.startFiles) {
    sizes[name] = gzipSync(await readFile(join(STAGE_DIR, name)), { level: 9 }).length;
  }
  return sizes;
}

/** The first view: the z9 tiles over London. */
async function startView(path, londonBounds, startFiles) {
  const range = tileRange(londonBounds, ARCHIVE.startZoom);
  return measureView(path, `Start (whole London, z${ARCHIVE.startZoom})`, range, startFiles);
}

/** Each configured view, as a page opened directly at it. */
async function otherViews(path, startFiles) {
  const views = [];
  for (const view of ARCHIVE.views) {
    const range = viewRange(view.centre, view.zoom, ARCHIVE.viewSize);
    views.push(await measureView(path, `${view.name} z${view.zoom}`, range, startFiles));
  }
  return views;
}

/**
 * What a browser fetches for a view on a fresh page: from the archive the first 16 KiB (header and
 * root directory), the metadata, the leaf directories it needs and the tiles; plus the start files.
 */
async function measureView(path, name, range, startFiles) {
  const source = await openFileSource(path);
  try {
    const archive = new PMTiles(source);
    await archive.getHeader();
    await archive.getMetadata();
    const opening = source.bytesRead;
    let tiles = 0;
    for (const [x, y] of tilesOf(range)) {
      if (await archive.getZxy(range.z, x, y)) tiles++;
    }
    const files = Object.values(startFiles).reduce((sum, bytes) => sum + bytes, 0);
    const archiveBytes = source.bytesRead;
    return { name, tiles, opening, archiveBytes, total: archiveBytes + files };
  } finally {
    await source.close();
  }
}

// ---------------------------------------------------------------- printing

function printSizes(perZoom) {
  log('Bytes per zoom (stored, gzip):');
  printTable(['zoom', 'tiles', 'bytes', 'largest tile', 'at'], [...perZoom].map(([z, zoom]) => [
    `z${z}`,
    String(zoom.tiles),
    formatBytes(zoom.bytes),
    zoom.largest ? formatBytes(zoom.largest.bytes) : '-',
    zoom.largest?.label ?? '-',
  ]));

  log("Bytes per source-layer and zoom (each tile's gzip size split by its layers' raw sizes):");
  const header = ['layer', ...ZOOMS.map((z) => `z${z}`), 'total', 'raw total'];
  printTable(header, LAYER_NAMES.map((name) => {
    const shares = ZOOMS.map((z) => perZoom.get(z).layers[name]?.share ?? 0);
    const raw = ZOOMS.reduce((sum, z) => sum + (perZoom.get(z).layers[name]?.raw ?? 0), 0);
    const total = shares.reduce((sum, value) => sum + value, 0);
    return [
      name,
      ...shares.map((value) => (value ? formatBytes(Math.round(value)) : '-')),
      formatBytes(Math.round(total)),
      formatBytes(raw),
    ];
  }));
}

function printViews(views, startFiles) {
  const files = Object.entries(startFiles).map(([name, bytes]) => `${name} ${formatBytes(bytes)}`);
  log(`Views at ${ARCHIVE.viewSize.join('×')}, archive bytes fetched plus the start files ` +
    `(${files.join(', ')}):`);
  printTable(['view', 'tiles', 'header+meta', 'archive', 'total', 'budget'], views.map((view) => [
    view.name,
    String(view.tiles),
    formatBytes(view.opening),
    formatBytes(view.archiveBytes),
    formatBytes(view.total),
    formatBytes(ARCHIVE.budgets.view),
  ]));
}

function printTable(header, rows) {
  const widths = header.map((h, i) => Math.max(h.length, ...rows.map((row) => row[i].length)));
  const pad = (cell, i) => (i === 0 ? cell.padEnd(widths[i]) : cell.padStart(widths[i]));
  const line = (cells) => cells.map(pad).join('  ');
  log(`  ${line(header)}`);
  rows.forEach((row) => log(`  ${line(row)}`));
}
