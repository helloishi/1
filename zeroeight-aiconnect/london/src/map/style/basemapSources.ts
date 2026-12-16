// The one place that names the basemap files built by scripts/geo (public/geo/, served under the base path).
// public/geo/manifest.json is the interface with that workstream. No MapLibre or pmtiles here: the left panel and the
// drawer import this file (L-2 spec §0.7). Spec §6.2; L-2 spec §3.4, §3.5, §3.8; t:332-342.

import { BASE } from '../../config';

/**
 * Every GeoJSON file the basemap uses, by source id. The simple renderer draws from all but the two label files of
 * the tiled renderer (`stations`, `water-labels`); `london-outline.geojson` is built but not loaded.
 */
const BASEMAP_FILES = {
  boroughs: 'boroughs.geojson',
  'borough-labels': 'borough-labels.geojson',
  water: 'water.geojson',
  parks: 'parks.geojson',
  'park-labels': 'park-labels.geojson',
  'roads-main': 'roads-main.geojson',
  'roads-b': 'roads-b.geojson',
  rail: 'rail.geojson',
  stations: 'stations.geojson',
  'water-labels': 'water-labels.geojson',
  // L-2c §5.1: loaded late, never at the start.
  'area-labels': 'area-labels.geojson', // tiled map, on the first zoom ≥ 12
  walks: 'walks.geojson', // simple map only, while Walks is on and the zoom ≥ 12
  sights: 'sights.geojson', // both maps, on the first switch-on of Places to know (by the app, not MapLibre)
  // L-2d §3.5: both maps, on the first switch-on of Town centres (by the app, not MapLibre).
  'town-centres': 'town-centres.geojson',
} as const;

export type BasemapSourceId = keyof typeof BASEMAP_FILES;

/** The manifest: the frame and London's bounds, relative to the base path (for api/client.getStaticJson). */
export const MANIFEST_FILE = 'geo/manifest.json';

/** The station names, loaded by the app itself (for api/client.getStaticJson), not by MapLibre (L-2 spec §3.10). */
export const STATIONS_FILE = `geo/${BASEMAP_FILES.stations}`;

/** Places to know, loaded by the app on the first switch-on, for the same-name rule (L-2c §2.4). */
export const SIGHTS_FILE = `geo/${BASEMAP_FILES.sights}`;

/** Town centres with their register counts, loaded by the app on the first switch-on (L-2d §3.5). */
export const TOWN_CENTRES_FILE = `geo/${BASEMAP_FILES['town-centres']}`;

/** The borough codes and names (the same file MapLibre draws the borough names from), for the selected outline. */
export const BOROUGH_NAMES_FILE = `geo/${BASEMAP_FILES['borough-labels']}`;

/** Residents, rail journeys and museum visits per borough, keyed by ONS code (L-2c §3): on the first district choice. */
export const BOROUGH_FACTS_FILE = 'geo/borough-facts.json';

/** Every source with its licence, download date and exact credit, written by scripts/geo (L-2c §5.4). */
export const ATTRIBUTION_URL = `${BASE}geo/ATTRIBUTION.md`;

/** The URL MapLibre fetches a source from. */
export function basemapUrl(source: BasemapSourceId): string {
  return `${BASE}geo/${BASEMAP_FILES[source]}`;
}

/** The path of the basemap archive named by manifest.archive.file (L-2 spec §3.4, §3.7). */
export function archiveUrl(file: string): string {
  return `${BASE}geo/${file}`;
}

/** Label glyphs built by scripts/glyphs: 'Noto Sans Regular', 'Noto Sans Medium', 'Noto Sans SemiBold' (t:854). */
export const GLYPHS_URL = `${BASE}fonts/{fontstack}/{range}.pbf`;
