// The basemap's geographic frame (public/geo/manifest.json, spec §6.2) and what it decides: a landmark is placed on
// the map when its position is inside the frame, Greater London plus 5 km; every other one goes to `Outside the map`
// (spec §5.5.1; t:1254, t:1539). Also the archive entry (L-2 spec §3.4) and what the service panel and `How we count`
// say about the map build (L-2c §4.2, §4.7). No MapLibre or pmtiles here (L-2 spec §0.7).

import { getStaticJson, type RequestOptions } from '../api/client';
import type { Landmark } from '../api/model';
import type { LngLat, LngLatBox } from '../lib/coordinates';
import { memoLast } from '../lib/memoLast';
import { MANIFEST_FILE } from './style/basemapSources';

/** The two boxes of the basemap manifest (spec §6.2), and its archive entry (L-2 spec §3.4). */
export interface GeoFrame {
  /** Greater London plus 5 km: what "can be placed" means, and the base of the camera limits (t:1539). */
  maxBounds: LngLatBox;
  /** The 33 boroughs: `Whole London` and the start view (t:254, t:1550). */
  londonBounds: LngLatBox;
  /** Absent when the manifest has no usable `archive` entry; the map then draws the simple layers (L-2 spec §3.7). */
  archive?: ArchiveEntry;
  /** About the map build, for the service panel and `How we count` (L-2c §4.2, §4.7); never decides what is drawn. */
  build: MapBuild;
}

/** The basemap archive the manifest names. Its header is checked when the map opens it (map/archive.ts). */
export interface ArchiveEntry {
  /** `london-<sha8>.pmtiles`, a file in public/geo/. */
  file: string;
  /** The archive's SHA-256 in hex, when the manifest gives it: its first 8 digits identify the map build exactly. */
  sha256?: string;
}

/** What the manifest says about its own build. Every field may be missing in an older manifest. */
export interface MapBuild {
  /** 'YYYY-MM-DD': the newest download date of the build's inputs, not the wall clock (L-2c §4.2 determinism). */
  builtAt?: string;
  /** The OS release, e.g. '2026-10'. */
  osRelease?: string;
  /** Every source's publisher, e.g. 'Historic England', once each: which open-data notes apply. */
  publishers: string[];
  /** The data files built beside the map, e.g. 'borough-facts.json'. */
  dataFiles: string[];
  /** The town centres file's dates and distance rule (L-2d §3.3), for the card and `How we count`. */
  townCentres?: TownCentresEntry;
}

/** manifest.townCentres (L-2d §3.3). */
export interface TownCentresEntry {
  /** The GLA page's last update, 'YYYY-MM-DD'. */
  boundariesUpdated: string;
  /** The FSA register copy's date, 'YYYY-MM-DD'. */
  registerCopy: string;
  /** The oldest and newest extract date of the copy's files, 'YYYY-MM-DD'; absent in an L-2d manifest before 2 Dec. */
  registerFiles?: { from: string; to: string };
  /** A register row counts inside the boundary or within this many metres of it. */
  nearMetres: number;
}

/** A landmark that can be placed on the map: its position is known and inside the frame. */
export type PlacedLandmark = Landmark & { position: LngLat };

export interface LandmarkPlacement {
  onMap: PlacedLandmark[];
  /** In the order /points sent them; the left panel lists these (t:1254, O-18). */
  outside: Landmark[];
}

// ---------------------------------------------------------------- placement (spec §5.5.1)

/**
 * Splits the landmarks into placed and outside. Memoised on its inputs, so the map and the left panel share one
 * result and always agree.
 */
export const placeLandmarks = memoLast(
  (landmarks: readonly Landmark[], frame: GeoFrame): LandmarkPlacement => {
    const onMap: PlacedLandmark[] = [];
    const outside: Landmark[] = [];
    for (const landmark of landmarks) {
      if (canBePlaced(landmark, frame)) {
        onMap.push(landmark);
      } else {
        outside.push(landmark);
      }
    }
    return { onMap, outside };
  },
);

function canBePlaced(landmark: Landmark, frame: GeoFrame): landmark is PlacedLandmark {
  const { position } = landmark;
  if (position === null) return false;
  const [west, south, east, north] = frame.maxBounds;
  return (
    position.lng >= west && position.lng <= east && position.lat >= south && position.lat <= north
  );
}

// ---------------------------------------------------------------- the manifest

/**
 * Loads the two boxes and the archive entry from public/geo/manifest.json. A malformed box fails like a failed request
 * (spec §3); a malformed archive entry only leaves `archive` out.
 */
export async function loadGeoFrame(options: RequestOptions = {}): Promise<GeoFrame> {
  const manifest = await getStaticJson(MANIFEST_FILE, options);
  if (typeof manifest !== 'object' || manifest === null) {
    throw new TypeError('geo/manifest.json: not an object');
  }
  const fields = manifest as Record<string, unknown>;
  const { maxBounds, londonBounds, archive } = fields;
  const frame: GeoFrame = {
    maxBounds: toBox('maxBounds', maxBounds),
    londonBounds: toBox('londonBounds', londonBounds),
    build: toMapBuild(fields),
  };
  const archiveEntry = toArchiveEntry(archive);
  if (archiveEntry !== undefined) frame.archive = archiveEntry;
  return frame;
}

function toBox(name: string, value: unknown): LngLatBox {
  if (!isBox(value)) throw new TypeError(`geo/manifest.json: ${name} is not [w, s, e, n]`);
  return value;
}

function isBox(value: unknown): value is [number, number, number, number] {
  return Array.isArray(value) && value.length === 4 && value.every((n) => Number.isFinite(n));
}

/** A plain file name ending in `.pmtiles`, nothing that could leave public/geo/. */
const ARCHIVE_FILE_NAME = /^[\w.-]+\.pmtiles$/;

/**
 * The `archive` entry, or undefined when it is missing or malformed. Not a manifest failure: the map then draws the
 * simple layers, which need nothing from it (L-2 spec §3.4).
 */
function toArchiveEntry(value: unknown): ArchiveEntry | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const { file, sha256 } = value as Record<string, unknown>;
  if (typeof file !== 'string' || !ARCHIVE_FILE_NAME.test(file)) return undefined;
  return typeof sha256 === 'string' && SHA256_HEX.test(sha256) ? { file, sha256 } : { file };
}

/** 64 hex digits. */
const SHA256_HEX = /^[0-9a-f]{64}$/;
/** 'YYYY-MM' or 'YYYY-MM-DD'. */
const BUILD_DATE = /^\d{4}-\d{2}(-\d{2})?$/;

/** The manifest's own description of the build; a malformed field is left out, never a failure. */
function toMapBuild(fields: Record<string, unknown>): MapBuild {
  const { builtAt, osRelease, sources, dataFiles, townCentres } = fields;
  const publishers = Array.isArray(sources)
    ? sources.flatMap((source: unknown) => {
        if (typeof source !== 'object' || source === null) return [];
        const { publisher } = source as Record<string, unknown>;
        return typeof publisher === 'string' ? [publisher] : [];
      })
    : [];
  const build: MapBuild = {
    publishers: [...new Set(publishers)],
    dataFiles:
      typeof dataFiles === 'object' && dataFiles !== null && !Array.isArray(dataFiles)
        ? Object.keys(dataFiles)
        : [],
  };
  if (typeof builtAt === 'string' && BUILD_DATE.test(builtAt)) build.builtAt = builtAt;
  if (typeof osRelease === 'string' && BUILD_DATE.test(osRelease)) build.osRelease = osRelease;
  const entry = toTownCentresEntry(townCentres);
  if (entry !== undefined) build.townCentres = entry;
  return build;
}

/** 'YYYY-MM-DD' only. */
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** The manifest's town centres entry, or undefined when it is missing or malformed. */
function toTownCentresEntry(value: unknown): TownCentresEntry | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const { boundariesUpdated, registerCopy, registerFilesFrom, registerFilesTo, nearMetres } =
    value as Record<string, unknown>;
  if (typeof boundariesUpdated !== 'string' || !DAY.test(boundariesUpdated)) return undefined;
  if (typeof registerCopy !== 'string' || !DAY.test(registerCopy)) return undefined;
  if (typeof nearMetres !== 'number' || !Number.isInteger(nearMetres) || nearMetres <= 0) {
    return undefined;
  }
  const entry: TownCentresEntry = { boundariesUpdated, registerCopy, nearMetres };
  if (isDay(registerFilesFrom) && isDay(registerFilesTo) && registerFilesFrom <= registerFilesTo) {
    entry.registerFiles = { from: registerFilesFrom, to: registerFilesTo };
  }
  return entry;
}

function isDay(value: unknown): value is string {
  return typeof value === 'string' && DAY.test(value);
}
