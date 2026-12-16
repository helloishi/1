// The town centres file's shape (L-2d §3.3): public/geo/town-centres.geojson read as untrusted JSON into the app's
// types; a broken feature is left out. Pure: no fetch, no MapLibre (the load is townCentresFile.ts).

import type { Feature, FeatureCollection, MultiPolygon, Polygon } from 'geojson';
import type { LngLat } from '../lib/coordinates';
import { isInside, type PolygonList } from '../lib/nearPolygon';
import { isRecord } from './pointFeature';

/** The GLA classifications as the build normalises them (scripts/geo config TOWN_CENTRES.kinds). */
export const TOWN_CENTRE_KINDS = [
  'International',
  'Metropolitan',
  'Major',
  'District',
  'Local Centre',
  'CAZ retail cluster',
  'Unclassified',
] as const;

export type TownCentreKind = (typeof TOWN_CENTRE_KINDS)[number];

/** Rated or exempt register rows of each group, inside the boundary or near it (never a ranking). */
export interface FoodCounts {
  eat: number;
  drink: number;
  shop: number;
  stay: number;
}

export interface TownCentre {
  id: number;
  name: string;
  kind: TownCentreKind;
  borough: string;
  hectares: number;
  /** A point inside the outline: the tooltip's anchor and the focus list's place. */
  label: LngLat;
  food: FoodCounts;
  polygons: PolygonList;
}

export type TownCentreFeatures = FeatureCollection<Polygon | MultiPolygon, { id: number }>;

export interface TownCentresFile {
  centres: readonly TownCentre[];
  byId: ReadonlyMap<number, TownCentre>;
  /** What MapLibre draws: the outlines with their `id` only. */
  features: TownCentreFeatures;
}

export function toTownCentresFile(json: unknown): TownCentresFile {
  if (!isRecord(json) || json.type !== 'FeatureCollection' || !Array.isArray(json.features)) {
    throw new TypeError('town-centres.geojson: not a FeatureCollection');
  }
  const centres: TownCentre[] = [];
  const features: Feature<Polygon | MultiPolygon, { id: number }>[] = [];
  for (const feature of json.features as unknown[]) {
    const centre = toTownCentre(feature);
    if (centre === undefined) continue;
    centres.push(centre.centre);
    features.push({
      type: 'Feature',
      geometry: centre.geometry,
      properties: { id: centre.centre.id },
    });
  }
  return {
    centres,
    byId: new Map(centres.map((centre) => [centre.id, centre])),
    features: { type: 'FeatureCollection', features },
  };
}

function toTownCentre(
  feature: unknown,
): { centre: TownCentre; geometry: Polygon | MultiPolygon } | undefined {
  if (!isRecord(feature) || !isRecord(feature.geometry) || !isRecord(feature.properties)) {
    return undefined;
  }
  const geometry = toPolygonGeometry(feature.geometry);
  const { id, name, kind, borough, hectares, labelLng, labelLat, food } = feature.properties;
  const knownKind = TOWN_CENTRE_KINDS.find((known) => known === kind);
  const counts = toFoodCounts(food);
  if (geometry === undefined || knownKind === undefined || counts === undefined) return undefined;
  if (typeof id !== 'number' || !Number.isInteger(id) || id < 1) return undefined;
  if (typeof name !== 'string' || name === '' || typeof borough !== 'string') return undefined;
  if (!isFiniteNumber(hectares) || !isFiniteNumber(labelLng) || !isFiniteNumber(labelLat)) {
    return undefined;
  }
  const polygons: PolygonList =
    geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  const label = { lng: labelLng, lat: labelLat };
  if (!isInside(label, polygons)) return undefined;
  return {
    centre: { id, name, kind: knownKind, borough, hectares, label, food: counts, polygons },
    geometry,
  };
}

function toPolygonGeometry(geometry: Record<string, unknown>): Polygon | MultiPolygon | undefined {
  const { type, coordinates } = geometry;
  if (!Array.isArray(coordinates) || coordinates.length === 0) return undefined;
  if (type === 'Polygon') return { type, coordinates: coordinates as Polygon['coordinates'] };
  if (type === 'MultiPolygon') {
    return { type, coordinates: coordinates as MultiPolygon['coordinates'] };
  }
  return undefined;
}

function toFoodCounts(value: unknown): FoodCounts | undefined {
  if (!isRecord(value)) return undefined;
  const { eat, drink, shop, stay } = value;
  if (!isCount(eat) || !isCount(drink) || !isCount(shop) || !isCount(stay)) return undefined;
  return { eat, drink, shop, stay };
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}
