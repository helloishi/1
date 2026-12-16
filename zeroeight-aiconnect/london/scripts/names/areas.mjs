// L-2i (docs/L-2g-names-spec.md "Level 2"): writes src/lib/placeAreas.data.json (`areas`) from the geo files
// the map already ships, so an area suffix ("Gail's Richmond", "Artisan Coffee East Sheen") is only ever a name from
// OUR open data: London borough names (borough-labels.geojson; "Kingston upon Thames" also as "Kingston", "Hammersmith
// and Fulham" also as "Hammersmith" and "Fulham"), station names (stations.geojson `name` and `display`) and town
// centre names (town-centres.geojson). Each is cleaned by lib/placeNames.cleanPlaceName, deduped and sorted. The
// reviewed exceptions (`notAreas`, common words such as Bank or Angel) stay in the JSON and are applied in the code.
// Its own file so the start bundle stays small (lib/placeNames.loadPlaceAreas imports it on first use). Run after a
// geo build changes those files, then copy the JSON to AI check (texts.js PLACE_AREAS):
//   node --import ./scripts/unit/register.mjs scripts/names/areas.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { cleanPlaceName } from '../../src/lib/placeNames.ts';

const GEO = new URL('../../public/geo/', import.meta.url);
const DATA = new URL('../../src/lib/placeAreas.data.json', import.meta.url);

/** The `properties` of every feature of one shipped GeoJSON file. */
function propertiesOf(file) {
  return JSON.parse(readFileSync(new URL(file, GEO), 'utf8')).features.map((f) => f.properties);
}

/** A borough's name and the parts people use alone. */
function boroughNames(name) {
  const names = [name];
  const upon = name.match(/^(.+) upon Thames$/);
  if (upon) names.push(upon[1]);
  if (name.includes(' and ')) names.push(...name.split(' and '));
  return names;
}

const names = [
  ...propertiesOf('borough-labels.geojson').flatMap((p) => boroughNames(p.name)),
  ...propertiesOf('stations.geojson').flatMap((p) => [p.name, p.display]),
  ...propertiesOf('town-centres.geojson').map((p) => p.name),
];
const areas = [...new Set(names.filter(Boolean).map(cleanPlaceName))]
  .filter((area) => area !== '')
  .sort();

const data = {
  version: 'L-2i 2026-12-05',
  about:
    'Area names for level 2 of the name rule (docs/L-2g-names-spec.md "Level 2"): London borough names, station names and town centre names from the geo files the map ships, cleaned by cleanPlaceName. Written by scripts/names/areas.mjs; placeNames.data.json notAreas lists the ones not used. AI check keeps an exact copy in texts.js (PLACE_AREAS).',
  areas,
};
writeFileSync(DATA, `${JSON.stringify(data, null, 2)}\n`);
console.log(`areas: ${String(areas.length)} names`);
