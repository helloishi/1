// Opens the basemap archive at run time and picks the renderer: the archive when its header checks out within 2 s,
// otherwise the L-1 simple layers, with one console.warn and no banner (the map is whole either way). Map chunk only:
// it imports MapLibre and pmtiles (L-2 spec §0.7). L-2 spec §3.7, §0.2, Revision 3 R-4; t:342, t:1564.

import { addProtocol } from 'maplibre-gl';
import { PMTiles, Protocol, TileType, type Header } from 'pmtiles';
import type { LngLatBox } from '../lib/coordinates';
import type { GeoFrame } from './frame';
import { archiveUrl } from './style/basemapSources';

/** Which basemap the map draws: the archive through the `pmtiles://` protocol, or the simple GeoJSON layers. */
export type BasemapChoice = { kind: 'tiled'; sourceUrl: string } | { kind: 'simple' };

/** The header must arrive within this, or the map falls back (Revision 3 R-4, inside the 2.5 s of t:1317). */
const ARCHIVE_HEADER_TIMEOUT_MS = 2000;

/** What the tiled style is written for: PMTiles v3 vector tiles at z9–15, over the frame (L-2 spec §3.4). */
const ARCHIVE_SPEC_VERSION = 3;
const ARCHIVE_MIN_ZOOM = 9;
const ARCHIVE_MAX_ZOOM = 15;
/** The header's bounds equal manifest.maxBounds within this many degrees (L-2 spec §3.6). */
const BOUNDS_TOLERANCE_DEG = 1e-6;

/** The URL scheme MapLibre hands to pmtiles: `pmtiles://https://…/geo/london-<sha8>.pmtiles`. */
const PROTOCOL = 'pmtiles';

// ---------------------------------------------------------------- once per page

let opening: Promise<BasemapChoice> | undefined;

/**
 * The renderer for this page. The first call opens the archive; every later call (React StrictMode's second mount,
 * a map recreated after a lost context) gets the same answer. Never rejects.
 */
export function openBasemap(frame: GeoFrame): Promise<BasemapChoice> {
  opening ??= open(frame);
  return opening;
}

async function open(frame: GeoFrame): Promise<BasemapChoice> {
  if (frame.archive === undefined) return simple('no archive entry in geo/manifest.json');

  const url = new URL(archiveUrl(frame.archive.file), location.href).href;
  const archive = new PMTiles(url);
  // Added to the protocol before the header is read, so MapLibre reuses this header and root directory.
  registerProtocol().add(archive);

  let header: Header;
  try {
    header = await withTimeout(archive.getHeader(), ARCHIVE_HEADER_TIMEOUT_MS);
  } catch (error) {
    // A 404, a server without Range (pmtiles refuses a whole-file 200), a non-archive body, a network failure.
    return simple(error instanceof Error ? error.message : String(error));
  }
  const problem = headerProblem(header, frame.maxBounds);
  if (problem !== undefined) return simple(problem);
  return { kind: 'tiled', sourceUrl: `${PROTOCOL}://${url}` };
}

let protocol: Protocol | undefined;

/** One protocol for the page, registered with MapLibre once (L-2 spec §3.7 step 2). */
function registerProtocol(): Protocol {
  if (protocol === undefined) {
    protocol = new Protocol();
    addProtocol(PROTOCOL, protocol.tile);
  }
  return protocol;
}

// ---------------------------------------------------------------- the checks

/** What is wrong with the header for the tiled style, or undefined when nothing is (L-2 spec §3.7 step 5). */
function headerProblem(header: Header, frame: LngLatBox): string | undefined {
  const { specVersion, tileType, minZoom, maxZoom } = header;
  if (specVersion !== ARCHIVE_SPEC_VERSION) return `spec version ${String(specVersion)}`;
  if (tileType !== TileType.Mvt) return `tile type ${String(tileType)}`;
  if (minZoom !== ARCHIVE_MIN_ZOOM || maxZoom !== ARCHIVE_MAX_ZOOM) {
    return `zooms ${String(minZoom)}-${String(maxZoom)}`;
  }
  const bounds = [header.minLon, header.minLat, header.maxLon, header.maxLat];
  const [west, south, east, north] = frame;
  const offBy = Math.max(
    Math.abs(header.minLon - west),
    Math.abs(header.minLat - south),
    Math.abs(header.maxLon - east),
    Math.abs(header.maxLat - north),
  );
  if (!(offBy <= BOUNDS_TOLERANCE_DEG)) return `bounds ${bounds.join(', ')} are not the frame`;
  return undefined;
}

/** The promise's value, or a rejection once `ms` have passed without one. */
async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => {
      reject(new Error(`no header after ${String(ms)} ms`));
    }, ms);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

/** The fallback, said once in the console: the L-1 map is complete, so the page shows no banner (L-2 spec §8). */
function simple(reason: string): BasemapChoice {
  console.warn(`basemap archive unavailable (${reason}); drawing the simple layers`);
  return { kind: 'simple' };
}
