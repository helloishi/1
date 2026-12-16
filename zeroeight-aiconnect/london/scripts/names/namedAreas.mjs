// L-2i B (docs/L-2i-spec.md §B): writes src/lib/namedAreas.data.json, the borough, station and town centre names
// with one map position each, from the geo files the map already ships (no new source): borough-labels.geojson
// (the label point; "Kingston upon Thames" also as "Kingston", "Hammersmith and Fulham" also as each part),
// town-centres.geojson (`labelLng`/`labelLat`) and stations.geojson (the point; `display` is the label, `name` an
// extra spelling). One row per label: [label, kind, lng, lat, ...other spellings], kind c (town centre), b (borough)
// or s (station). A spelling belongs to one row only, in that order (a centre before a borough before a station:
// "Richmond" is the town centre, "Croydon" too). The common words of placeNames.data.json `notAreas` (Bank, Angel…)
// are left out. Run after a geo build changes those files:
//   node scripts/names/namedAreas.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const GEO = new URL('../../public/geo/', import.meta.url);
const OUT = new URL('../../src/lib/namedAreas.data.json', import.meta.url);
const NAMES = new URL('../../src/lib/placeNames.data.json', import.meta.url);

const features = (file) => JSON.parse(readFileSync(new URL(file, GEO), 'utf8')).features;
const round = (n) => Math.round(n * 1e5) / 1e5;
const notAreas = new Set(JSON.parse(readFileSync(NAMES, 'utf8')).notAreas);
const usable = (name) => typeof name === 'string' && name.trim() !== '' && !notAreas.has(name.toLowerCase());

/** [label, kind, lng, lat, spellings[]] before the spellings are shared out. */
const candidates = [
  ...features('town-centres.geojson').map(({ properties: p }) => [
    p.name,
    'c',
    p.labelLng,
    p.labelLat,
    [p.name],
  ]),
  ...features('borough-labels.geojson').map(({ properties: p, geometry: g }) => {
    const spellings = [p.name];
    const upon = p.name.match(/^(.+) upon Thames$/);
    if (upon) spellings.push(upon[1]);
    if (p.name.includes(' and ')) spellings.push(...p.name.split(' and '));
    return [p.name, 'b', ...g.coordinates, spellings];
  }),
  ...features('stations.geojson').map(({ properties: p, geometry: g }) => [
    p.display,
    's',
    ...g.coordinates,
    [p.display, p.name],
  ]),
];

const taken = new Set();
const labels = new Map();
for (const [label, kind, lng, lat, spellings] of candidates) {
  const own = [...new Set(spellings)].filter((s) => usable(s) && !taken.has(s));
  if (own.length === 0) continue;
  own.forEach((s) => taken.add(s));
  const row = labels.get(`${kind}:${label}`);
  if (row !== undefined) {
    row.push(...own.filter((s) => s !== label));
    continue;
  }
  labels.set(`${kind}:${label}`, [
    label,
    kind,
    round(lng),
    round(lat),
    ...own.filter((s) => s !== label),
  ]);
}

const areas = [...labels.values()];
const data = {
  version: 'L-2i 2026-12-05',
  about:
    'Borough, station and town centre names with one map position each, for Areas AI names (docs/L-2i-spec.md). Rows: [label, kind (c town centre, b borough, s station), lng, lat, ...other spellings]. From borough-labels.geojson, town-centres.geojson and stations.geojson; written by scripts/names/namedAreas.mjs.',
  areas,
};
writeFileSync(OUT, `${JSON.stringify(data)}\n`);
console.log(`named areas: ${String(areas.length)} rows, ${String(taken.size)} spellings`);
