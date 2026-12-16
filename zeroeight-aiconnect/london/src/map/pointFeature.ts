// Small checks for the label files the app reads itself (stations, Places to know, borough names): our own files,
// but read as untrusted JSON, so a broken feature is left out rather than drawn wrongly. Pure.

import type { LngLat } from '../lib/coordinates';

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/** A GeoJSON Point's position, or undefined for any other geometry or a non-finite coordinate. */
export function pointPosition(geometry: Record<string, unknown>): LngLat | undefined {
  const { type, coordinates } = geometry;
  if (type !== 'Point' || !Array.isArray(coordinates)) return undefined;
  const [lng, lat] = coordinates as unknown[];
  if (typeof lng !== 'number' || typeof lat !== 'number') return undefined;
  return Number.isFinite(lng) && Number.isFinite(lat) ? { lng, lat } : undefined;
}
