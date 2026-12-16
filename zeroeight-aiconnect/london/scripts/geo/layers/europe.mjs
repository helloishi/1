// europe.json: the Europe view of L-2h (spec §3, §8, §9), from Natural Earth 1:50m Admin 0 Countries (public domain;
// the one source of the map not under the Open Government Licence, config CONTEXT_SOURCES.naturalEarthCountries).
//
//   { viewBox: [width, height], proj: { lng0, y0, k }, countries: [{ a3, name, d }] }
//
// The countries of config EUROPE.countries (ADM0_A3), each only with its polygon parts wholly inside EUROPE.box
// (no clipping: far islands simply drop), simplified with mapshaper so shared borders stay shared, then Web Mercator
// into a `width`-wide viewBox framed on the kept parts plus a margin, as SVG path data with relative moves rounded to
// `precision`. The app projects our points with the same `proj` (src/features/europe/europePoints.ts). Checks: every
// listed country present, France and the United Kingdom present, the file at most EUROPE.maxBytes. Same input, same
// bytes.

import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { log } from '../../lib/log.mjs';
import { EUROPE, STAGE_DIR } from '../config.mjs';
import { readContextSource } from '../lib/context-sources.mjs';
import { applyMapshaper } from '../lib/mapshaper.mjs';

export async function buildEurope() {
  const source = JSON.parse(await readContextSource('naturalEarthCountries'));
  const kept = keptCountries(source, EUROPE);
  const simplified = await applyMapshaper([
    ['-i', 'in.json'],
    ['-simplify', EUROPE.simplify, 'keep-shapes'],
    ['-o', 'out.json', 'format=geojson'],
  ], { 'in.json': JSON.stringify({ type: 'FeatureCollection', features: kept }) });
  const features = JSON.parse(simplified['out.json']).features;
  const map = europeMap(features, EUROPE);

  const missing = EUROPE.countries.filter((a3) => !map.countries.some((country) => country.a3 === a3));
  if (missing.length > 0) throw new Error(`europe.json: countries missing: ${missing.join(', ')}`);
  const text = `${JSON.stringify(map)}\n`;
  if (text.length > EUROPE.maxBytes) {
    throw new Error(`europe.json: ${text.length} bytes, more than ${EUROPE.maxBytes}`);
  }
  await writeFile(join(STAGE_DIR, 'europe.json'), text);
  log(`  ${map.countries.length} countries, viewBox ${map.viewBox.join(' × ')}, ${text.length} bytes`);
}

/** The listed countries as MultiPolygons of their parts wholly inside the box; properties `a3` and `name` only. */
export function keptCountries(collection, { countries, box }) {
  const [west, south, east, north] = box;
  const inside = ([lng, lat]) => lng >= west && lng <= east && lat >= south && lat <= north;
  const wanted = new Set(countries);
  return collection.features.flatMap((feature) => {
    const a3 = feature.properties.ADM0_A3;
    if (!wanted.has(a3)) return [];
    const polygons = feature.geometry.type === 'Polygon'
      ? [feature.geometry.coordinates]
      : feature.geometry.coordinates;
    const parts = polygons.filter((polygon) => polygon[0].every(inside));
    if (parts.length === 0) return [];
    return [{
      type: 'Feature',
      properties: { a3, name: feature.properties.NAME },
      geometry: { type: 'MultiPolygon', coordinates: parts },
    }];
  }).sort((a, b) => countries.indexOf(a.properties.a3) - countries.indexOf(b.properties.a3));
}

/** Web Mercator y of a latitude in degrees (radians of the projected plane). */
export function mercatorY(lat) {
  return Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
}

/** The view and the path data of the (simplified) features. */
export function europeMap(features, { width, marginShare, precision }) {
  const polygonsOf = (geometry) => (geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates);
  let [west, south, east, north] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const feature of features) {
    for (const polygon of polygonsOf(feature.geometry)) {
      for (const [lng, lat] of polygon[0]) {
        west = Math.min(west, lng);
        east = Math.max(east, lng);
        south = Math.min(south, lat);
        north = Math.max(north, lat);
      }
    }
  }
  const x0 = (west * Math.PI) / 180;
  const x1 = (east * Math.PI) / 180;
  const margin = marginShare * (x1 - x0);
  const k = width / (x1 - x0 + 2 * margin);
  const lng0 = x0 - margin;
  const y0 = mercatorY(north) + margin;
  const height = round(k * (y0 - mercatorY(south) + margin), precision);
  const project = ([lng, lat]) => [
    round(k * ((lng * Math.PI) / 180 - lng0), precision),
    round(k * (y0 - mercatorY(lat)), precision),
  ];

  const countries = features.map((feature) => {
    let d = '';
    for (const polygon of polygonsOf(feature.geometry)) {
      for (const ring of polygon) {
        const points = [];
        for (const position of ring) {
          const point = project(position);
          const last = points.at(-1);
          if (!last || last[0] !== point[0] || last[1] !== point[1]) points.push(point);
        }
        if (points.length < 4) continue; // a ring rounded away
        d += `M${points[0][0]} ${points[0][1]}`;
        for (let i = 1; i < points.length - 1; i += 1) {
          d += `l${round(points[i][0] - points[i - 1][0], precision)} ${round(points[i][1] - points[i - 1][1], precision)}`;
        }
        d += 'z';
      }
    }
    return { a3: feature.properties.a3, name: feature.properties.name, d };
  });
  return {
    viewBox: [width, height],
    proj: { lng0: round(lng0, 1e-9), y0: round(y0, 1e-9), k: round(k, 1e-6) },
    countries,
  };
}

function round(value, step) {
  const digits = Math.max(0, Math.round(-Math.log10(step)));
  return Number(value.toFixed(digits));
}
