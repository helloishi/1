// Numbers on screen: thousands with a comma, minus as U+2212, distances in the TZ's steps, and the plural chooser
// every count goes through. No percentages anywhere (t:1839). Spec §7.4; t:1400, t:1525-1530, t:1832.

const INTEGER = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 });
const ONE_DECIMAL = new Intl.NumberFormat('en-GB', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/** Distances from this many metres on are given in kilometres (t:1832). */
const METRES_PER_KM = 1000;

/** 3000 → '3,000'; −4 → '−4' with a true minus sign (t:1527). */
export function formatInt(n: number): string {
  return INTEGER.format(n).replace('-', '−');
}

/** Picks the singular or plural form: plural(1, '1 answer', '3 answers') → '1 answer' (t:1400). */
export function plural(n: number, one: string, many: string): string {
  return n === 1 ? one : many;
}

/** A distance for the screen: the number as text and its unit; copy/en.ts `distance` adds the unit. */
export interface RoundedDistance {
  unit: 'm' | 'km';
  value: string;
}

/**
 * A distance in the steps of t:1832 (L-2 spec §2.10): below 1 km in steps of 10 m (350 → '350' m), from 1 km in
 * steps of 0.1 km (2,684 → '2.7' km). The unit is chosen on the distance rounded to 10 m, so 995 m reads '1.0' km,
 * never '1,000' m; the kilometres are rounded from the distance itself, so 1,049 m reads '1.0' km, not '1.1'.
 */
export function roundDistance(metres: number): RoundedDistance {
  const roundedTo10 = Math.round(metres / 10) * 10;
  if (roundedTo10 < METRES_PER_KM) return { unit: 'm', value: formatInt(roundedTo10) };
  const tenthsOfKm = Math.round(metres / 100);
  return { unit: 'km', value: ONE_DECIMAL.format(tenthsOfKm / 10) };
}
