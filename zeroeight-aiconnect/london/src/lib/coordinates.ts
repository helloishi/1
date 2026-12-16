// Geographic positions as the app uses them, and how they are read from the API: a finite number, or a string that
// parses to one (decimals arrive as strings, c:371). No guessing: no swapped lat/lng, no rounding. Spec §5.5.1.

export interface LngLat {
  lng: number;
  lat: number;
}

/** [west, south, east, north] in degrees, as in public/geo/manifest.json. */
export type LngLatBox = readonly [west: number, south: number, east: number, north: number];

/** Both coordinates parsed, or null when either is missing or unreadable (c:90-91). */
export function toPosition(lat: unknown, lng: unknown): LngLat | null {
  const parsedLat = parseCoord(lat);
  const parsedLng = parseCoord(lng);
  return parsedLat === null || parsedLng === null ? null : { lng: parsedLng, lat: parsedLat };
}

function parseCoord(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value !== 'string' || value.trim() === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}
