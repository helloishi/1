// Same-name OS points close together become one label: stations within 400 m, water names within
// 1 km (L-2 spec §3.5). Distances are great-circle, as src/lib/geoDistance.ts measures them.
// Also: one name per spot where OS gives a spot two names (water names, README "water-labels.geojson").

/** Mean Earth radius in metres (IUGG), the value of src/lib/geoDistance.ts. */
const EARTH_RADIUS_M = 6_371_008.8;

/** Great-circle distance in metres between two [lng, lat] positions (haversine). */
export function distanceMetres([lng1, lat1], [lng2, lat2]) {
  const toRadians = (degrees) => (degrees * Math.PI) / 180;
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const h = Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Groups points that share a name and lie within `radiusMetres` of the group's first point.
 * Points are taken in OS id order, so each group's first point has the lowest id and the result
 * never depends on the order of the input files.
 *
 * @template {{ id: string, name: string, position: number[] }} P
 * @param {P[]} points
 * @param {number} radiusMetres
 * @returns {P[][]} groups, each in id order
 */
export function groupSameNameNearby(points, radiusMetres) {
  const byId = [...points].sort((a, b) => compareText(a.id, b.id));
  const groupsByName = new Map();
  const groups = [];

  for (const point of byId) {
    const sameName = groupsByName.get(point.name) ?? [];
    const group = sameName.find(
      (candidate) => distanceMetres(candidate[0].position, point.position) <= radiusMetres,
    );
    if (group) {
      group.push(point);
    } else {
      const created = [point];
      sameName.push(created);
      groupsByName.set(point.name, sameName);
      groups.push(created);
    }
  }
  return groups;
}

/**
 * Where OS gives one spot two or more names (the Regent's Canal is also "Grand Union Canal" at six
 * points), only the most local name keeps the spot: the name with the fewest points, then the first
 * by name. The other names lose that point; no name is moved or made up.
 *
 * @template {{ name: string, position: number[] }} P
 * @param {P[]} points
 * @returns {P[]} the points kept, in their input order
 */
export function oneNamePerSpot(points) {
  const pointsPerName = new Map();
  const bySpot = new Map();
  for (const point of points) {
    pointsPerName.set(point.name, (pointsPerName.get(point.name) ?? 0) + 1);
    const spot = point.position.join(',');
    bySpot.set(spot, [...(bySpot.get(spot) ?? []), point]);
  }

  const mostLocal = (a, b) =>
    pointsPerName.get(a.name) - pointsPerName.get(b.name) || compareText(a.name, b.name);
  const kept = new Set([...bySpot.values()].map((sameSpot) => [...sameSpot].sort(mostLocal)[0]));
  return points.filter((point) => kept.has(point));
}

/** Plain code-unit order, the same on every machine (no locale). */
export function compareText(a, b) {
  if (a < b) return -1;
  return a > b ? 1 : 0;
}
