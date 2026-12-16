// Streams the records of a large polygon Shapefile and copies chosen ones, byte for byte, into a
// small Shapefile mapshaper can read (.shp, .shx, .prj; no .dbf). For OS buildings, L-2 spec §3.2
// step 3. Format: ESRI Shapefile Technical Description (1998), polygons only (shape type 5).

import { closeSync, copyFileSync, openSync, readSync, writeFileSync, writeSync } from 'node:fs';

const HEADER_BYTES = 100;
const RECORD_HEADER_BYTES = 8;
const FILE_CODE = 9994;
const VERSION = 1000;
const NULL_SHAPE = 0;
const POLYGON = 5;
const READ_CHUNK_BYTES = 16 * 1024 * 1024;
const WRITE_CHUNK_BYTES = 4 * 1024 * 1024;

/**
 * Every polygon record of a .shp, in file order, without loading the file. `content` is the record
 * as stored (shape type, box, parts, points); `bbox` is its box [xmin, ymin, xmax, ymax].
 *
 * @param {string} path
 * @returns {Generator<{ content: Buffer, bbox: number[] }>}
 */
export function* readPolygonRecords(path) {
  const file = new SequentialReader(path, HEADER_BYTES);
  try {
    for (;;) {
      const recordHeader = file.read(RECORD_HEADER_BYTES);
      if (recordHeader === null) return;
      const content = file.read(recordHeader.readInt32BE(4) * 2);
      if (content === null) throw new Error(`${path}: the last record is cut short`);

      const shapeType = content.readInt32LE(0);
      if (shapeType === NULL_SHAPE) continue;
      if (shapeType !== POLYGON) {
        throw new Error(`${path}: shape type ${shapeType}, expected polygons`);
      }
      yield { content, bbox: [4, 12, 20, 28].map((offset) => content.readDoubleLE(offset)) };
    }
  } finally {
    file.close();
  }
}

/** Writes polygon records into a new .shp with its .shx index and a copy of the source's .prj. */
export class PolygonShapefileWriter {
  /**
   * @param {string} path  the .shp to write
   * @param {string} prjPath  the .prj to copy beside it
   */
  constructor(path, prjPath) {
    this.path = path;
    this.prjPath = prjPath;
    this.fd = openSync(path, 'w');
    writeSync(this.fd, Buffer.alloc(HEADER_BYTES)); // filled in by close()
    this.pending = [];
    this.pendingBytes = 0;
    this.index = []; // [offset, length] per record, both in 16-bit words
    this.offsetWords = HEADER_BYTES / 2;
    this.bbox = [Infinity, Infinity, -Infinity, -Infinity];
  }

  get count() {
    return this.index.length;
  }

  /** @param {{ content: Buffer, bbox: number[] }} record  as readPolygonRecords gives it */
  add({ content, bbox }) {
    const recordHeader = Buffer.alloc(RECORD_HEADER_BYTES);
    recordHeader.writeInt32BE(this.index.length + 1, 0); // record numbers start at 1
    recordHeader.writeInt32BE(content.length / 2, 4);
    this.pending.push(recordHeader, content);
    this.pendingBytes += RECORD_HEADER_BYTES + content.length;
    if (this.pendingBytes >= WRITE_CHUNK_BYTES) this.flush();

    this.index.push([this.offsetWords, content.length / 2]);
    this.offsetWords += (RECORD_HEADER_BYTES + content.length) / 2;
    this.bbox = [
      Math.min(this.bbox[0], bbox[0]),
      Math.min(this.bbox[1], bbox[1]),
      Math.max(this.bbox[2], bbox[2]),
      Math.max(this.bbox[3], bbox[3]),
    ];
  }

  /** Finish the .shp, write the .shx and copy the .prj. */
  close() {
    this.flush();
    writeSync(this.fd, header(this.offsetWords, this.bbox), 0, HEADER_BYTES, 0);
    closeSync(this.fd);

    const shx = Buffer.alloc(HEADER_BYTES + this.index.length * RECORD_HEADER_BYTES);
    header(shx.length / 2, this.bbox).copy(shx);
    this.index.forEach(([offset, length], i) => {
      shx.writeInt32BE(offset, HEADER_BYTES + i * RECORD_HEADER_BYTES);
      shx.writeInt32BE(length, HEADER_BYTES + i * RECORD_HEADER_BYTES + 4);
    });
    writeFileSync(this.path.replace(/\.shp$/, '.shx'), shx);
    copyFileSync(this.prjPath, this.path.replace(/\.shp$/, '.prj'));
  }

  flush() {
    if (this.pending.length === 0) return;
    writeSync(this.fd, Buffer.concat(this.pending));
    this.pending = [];
    this.pendingBytes = 0;
  }
}

/** The 100-byte main file header, shared by .shp and .shx (file length in 16-bit words). */
function header(lengthWords, bbox) {
  const bytes = Buffer.alloc(HEADER_BYTES);
  bytes.writeInt32BE(FILE_CODE, 0);
  bytes.writeInt32BE(lengthWords, 24);
  bytes.writeInt32LE(VERSION, 28);
  bytes.writeInt32LE(POLYGON, 32);
  bbox.forEach((value, i) => bytes.writeDoubleLE(value, 36 + i * 8)); // the z and m ranges stay 0
  return bytes;
}

/** Reads a file front to back in large chunks; `read(n)`: the next n bytes, or null at the end. */
class SequentialReader {
  constructor(path, start) {
    this.fd = openSync(path, 'r');
    this.position = start; // file offset of the next unread byte
    this.chunk = Buffer.alloc(0);
    this.chunkStart = start;
  }

  read(length) {
    const offsetInChunk = this.position - this.chunkStart;
    if (offsetInChunk + length > this.chunk.length) {
      // A fresh buffer each time, so slices handed out before stay valid.
      const chunk = Buffer.alloc(Math.max(READ_CHUNK_BYTES, length));
      const bytesRead = readSync(this.fd, chunk, 0, chunk.length, this.position);
      this.chunk = chunk.subarray(0, bytesRead);
      this.chunkStart = this.position;
      if (bytesRead < length) return null;
    }
    const start = this.position - this.chunkStart;
    this.position += length;
    return this.chunk.subarray(start, start + length);
  }

  close() {
    closeSync(this.fd);
  }
}
