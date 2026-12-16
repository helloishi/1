// Stations on the tiled basemap (L-2 spec §3.10, R-2; L-2c §2.2): loads public/geo/stations.geojson once into the
// `stations` source, with each station's name below and above the complex split zoom, and hides a station's mark and
// name together next to a labelled landmark, through the three tier layers' filters (with Display's `Landmarks` off,
// next to the selection only, §2.8). setData and setFilter, again on every `style.load`; none on the simple map.
import type { ExpressionSpecification } from '@maplibre/maplibre-gl-style-spec';
import type { GeoJSONSource, MapLibreMap } from 'maplibre-gl';
import { useEffect, useMemo, useState } from 'react';
import { getStaticJson } from '../api/client';
import { isLayerOn } from '../state/layers';
import { useUrlState } from '../state/useUrlState';
import type { BasemapChoice } from './archive';
import { STATIONS_FILE } from './style/basemapSources';
import {
  INTERCHANGE_LAYERS,
  STATION_SYMBOLS,
  STATION_TIER_FILTERS,
  STATIONS_SOURCE,
  type StationFeatures,
  type StationLayerId,
  type StationSymbol,
  type StationTier,
} from './style/stations';
import {
  labelledLandmarks,
  stationsAtSameSpot,
  stationsToHide,
  type StationPoint,
} from './stationsToHide';
import { isRecord, pointPosition } from './pointFeature';
import { useLandmarkPlacement } from './useLandmarkPlacement';

export function useStationLabels(map: MapLibreMap, choice: BasemapChoice): void {
  const tiled = choice.kind === 'tiled';
  const stations = useStationsFile(tiled);
  const hidden = useHiddenStations(stations);

  useEffect(() => {
    if (stations === undefined) return;
    return onEveryStyle(map, () => {
      void map.getSource<GeoJSONSource>(STATIONS_SOURCE)?.setData(stations.features);
    });
  }, [map, stations]);

  useEffect(() => {
    if (!tiled) return;
    return onEveryStyle(map, () => {
      for (const layer of STATION_LAYERS) map.setFilter(layer, hideFilter(layer, hidden));
    });
  }, [map, tiled, hidden]);
}

// ---------------------------------------------------------------- the file, once per page

interface StationsFile {
  /** For the `stations` source: the features that passed the checks below. */
  features: StationFeatures;
  /** For the hide rule, by the cleaned name. */
  points: StationPoint[];
}

let stationsLoad: Promise<StationsFile | undefined> | undefined;

/** undefined until the file has loaded, for good when it fails (no stations, L-2 spec §8). */
function useStationsFile(tiled: boolean): StationsFile | undefined {
  const [file, setFile] = useState<StationsFile>();

  useEffect(() => {
    if (!tiled) return;
    let cancelled = false;
    stationsLoad ??= loadStations();
    void stationsLoad.then((loaded) => {
      if (!cancelled) setFile(loaded);
    });
    return () => {
      cancelled = true;
    };
  }, [tiled]);

  return file;
}

/** Never rejects: a failure is said once in the console, and the map simply has no stations. */
async function loadStations(): Promise<StationsFile | undefined> {
  try {
    return toStationsFile(await getStaticJson(STATIONS_FILE));
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.warn(`station names unavailable (${reason}); drawing none`);
    return undefined;
  }
}

/** One station as read from the file (scripts/geo/layers/stations.mjs writes these properties). */
interface Station extends StationPoint {
  tier: StationTier;
  symbol: StationSymbol;
  /** The complex's one name (`King's Cross St Pancras`), when the station belongs to one. */
  complex: string | undefined;
  /** The station the build names the complex after. */
  complexLead: boolean;
}

/** Keeps the features with a numeric id, a point, a name, a tier and a mark; anything else is left out. */
function toStationsFile(json: unknown): StationsFile {
  if (!isRecord(json) || json.type !== 'FeatureCollection' || !Array.isArray(json.features)) {
    throw new TypeError(`${STATIONS_FILE}: not a FeatureCollection`);
  }
  const stations = (json.features as unknown[]).flatMap((feature) => toStation(feature) ?? []);
  const nameHolders = complexNameHolders(stations);
  const features: StationFeatures['features'] = stations.map((station) => ({
    type: 'Feature',
    id: station.id,
    geometry: { type: 'Point', coordinates: [station.position.lng, station.position.lat] },
    properties: {
      name: station.name,
      farName: farNameOf(station, nameHolders),
      tier: station.tier,
      symbol: station.symbol,
    },
  }));
  const points = stations.map(({ id, name, position }) => ({ id, name, position }));
  return { features: { type: 'FeatureCollection', features }, points };
}

function toStation(feature: unknown): Station | undefined {
  if (!isRecord(feature) || !isRecord(feature.geometry) || !isRecord(feature.properties)) {
    return undefined;
  }
  const { id, geometry, properties } = feature;
  // `display` is OS's name cleaned by the build (no line suffix, no `London ` before a terminal).
  const { display, tier, symbol, complex, complexLead } = properties;
  const position = pointPosition(geometry);
  if (typeof id !== 'number' || !Number.isInteger(id) || position === undefined) return undefined;
  if (typeof display !== 'string' || display === '') return undefined;
  if (tier !== 1 && tier !== 2 && tier !== 3) return undefined;
  if (!STATION_SYMBOLS.some((known) => known === symbol)) return undefined;
  return {
    id,
    name: display,
    position,
    tier,
    symbol: symbol as StationSymbol,
    complex: typeof complex === 'string' && complex !== '' ? complex : undefined,
    complexLead: complexLead === true,
  };
}

// ---------------------------------------------------------------- one name per complex (L-2c §2.2)

/**
 * For each complex, the station that carries its one name below the split zoom: the member of the largest tier, so
 * the name shows as early as the complex's largest mark; among equals the build's lead, then the lowest id.
 */
function complexNameHolders(stations: readonly Station[]): ReadonlyMap<string, number> {
  const holders = new Map<string, Station>();
  for (const station of stations) {
    if (station.complex === undefined) continue;
    const held = holders.get(station.complex);
    if (held === undefined || ranksBefore(station, held)) holders.set(station.complex, station);
  }
  return new Map([...holders].map(([complex, station]) => [complex, station.id]));
}

function ranksBefore(a: Station, b: Station): boolean {
  if (a.tier !== b.tier) return a.tier < b.tier;
  if (a.complexLead !== b.complexLead) return a.complexLead;
  return a.id < b.id;
}

/** The name below the split zoom: the complex's name on its holder, none on its other members, else its own. */
function farNameOf(station: Station, holders: ReadonlyMap<string, number>): string {
  if (station.complex === undefined) return station.name;
  return holders.get(station.complex) === station.id ? station.complex : '';
}

// ---------------------------------------------------------------- the hide rule on the map

const STATION_LAYERS = Object.keys(STATION_TIER_FILTERS) as StationLayerId[];

/** Below this zoom the interchange tiers follow the same-spot rule only (map-3 option (b)); from it, the full rule. */
const FULL_RULE_MIN_ZOOM = 14;

interface HiddenStations {
  /** By the full rule: within 120 m, or within 600 m with matching names (L-2 spec §3.10). */
  full: readonly number[];
  /** By the same-spot rule only: within 120 m. */
  sameSpot: readonly number[];
}

const NONE: HiddenStations = { full: [], sameSpot: [] };

/**
 * Recomputed when the landmarks (and with them `/questions`), `hood`, the selection or `layers` change (R-2). Only
 * landmarks drawn with a label count: with `Landmarks` off that is the selection alone, which stays drawn (a selection
 * is state), so nothing is hidden without one (L-2 spec §2.8, §3.10).
 */
function useHiddenStations(stations: StationsFile | undefined): HiddenStations {
  const { hood, anchor, layers } = useUrlState();
  const onMap = useLandmarkPlacement()?.onMap;
  const landmarksShown = isLayerOn('landmarks', layers);

  return useMemo(() => {
    if (stations === undefined || onMap === undefined) return NONE;
    const labelled = labelledLandmarks(onMap, hood, anchor).filter(
      (landmark) => landmarksShown || landmark.id === anchor,
    );
    if (labelled.length === 0) return NONE;
    return {
      full: stationsToHide(stations.points, labelled),
      sameSpot: stationsAtSameSpot(stations.points, labelled),
    };
  }, [stations, onMap, hood, anchor, landmarksShown]);
}

/** The layer's own filter, minus the hidden stations: mark and name hide together (L-2c §2.2). */
function hideFilter(layer: StationLayerId, hidden: HiddenStations): ExpressionSpecification {
  const notIn = (ids: readonly number[]): ExpressionSpecification => [
    '!',
    ['in', ['id'], ['literal', [...ids]]],
  ];
  const rule: ExpressionSpecification = INTERCHANGE_LAYERS.includes(layer)
    ? ['case', ['<', ['zoom'], FULL_RULE_MIN_ZOOM], notIn(hidden.sameSpot), notIn(hidden.full)]
    : notIn(hidden.full);
  return ['all', STATION_TIER_FILTERS[layer], rule];
}

/** Runs `apply` now and after every `style.load`; returns the cleanup for an effect. */
function onEveryStyle(map: MapLibreMap, apply: () => void): () => void {
  apply();
  map.on('style.load', apply);
  return () => {
    map.off('style.load', apply);
  };
}
