// Deterministic gzip for the archive's tiles, directories and metadata: the same input gives the
// same bytes on every run and platform (L-2 spec §3.2 "same inputs, same bytes").

import { gzipSync } from 'node:zlib';

const LEVEL = 9;
// RFC 1952 §2.3.1: byte 9 names the OS that compressed the data. zlib writes its own platform
// (19 on macOS, 3 on Linux); 255 means "unknown". Readers ignore it. Bytes 4–7, the time, are 0.
const OS_BYTE = 9;
const OS_UNKNOWN = 255;

/** @param {Uint8Array} bytes  @returns {Buffer} */
export function gzip(bytes) {
  const compressed = gzipSync(bytes, { level: LEVEL });
  compressed[OS_BYTE] = OS_UNKNOWN;
  return compressed;
}
