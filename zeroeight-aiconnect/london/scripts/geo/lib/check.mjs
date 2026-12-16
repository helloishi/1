// Check the written layers against config.OUTPUTS and measure them.
//
// For every file: it is a FeatureCollection with features, every geometry is
// present and of an allowed type, properties are only the declared ones (and
// the `required` ones are on every feature), ids are unique positive integers
// where `featureIds` asks for them, and every coordinate lies inside the
// frame. Sizes are reported raw and gzipped (what a server sends with
// compression on). The files are read from the staging folder.

import { readFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';

import { formatBytes, log } from '../../lib/log.mjs';
import { OUTPUTS, outputPath } from '../config.mjs';
import { bboxOf, countPositions, roundBbox } from './geojson.mjs';

const TOLERANCE_DEGREES = 0.00001; // one unit of the output precision

/**
 * @param {number[]} frame  [west, south, east, north]
 * @returns {Promise<object[]>} One report per layer.
 * @throws if any layer breaks a rule.
 */
export async function checkOutputs(frame) {
  const reports = [];
  const problems = [];

  for (const [name, spec] of Object.entries(OUTPUTS)) {
    const text = await readFile(outputPath(name), 'utf8');
    const collection = JSON.parse(text);
    problems.push(...findProblems(name, collection, spec, frame));

    reports.push({
      name,
      file: `${name}.geojson`,
      features: collection.features?.length ?? 0,
      positions: countPositions(collection),
      bytes: Buffer.byteLength(text),
      gzipBytes: gzipSync(text, { level: 9 }).length,
      bbox: roundBbox(bboxOf(collection)),
    });
  }

  printTable(reports);
  if (problems.length > 0) {
    throw new Error(`Layer check failed:\n  ${problems.join('\n  ')}`);
  }
  return reports;
}

function findProblems(name, collection, spec, frame) {
  if (collection.type !== 'FeatureCollection' || !Array.isArray(collection.features)) {
    return [`${name}: not a FeatureCollection`];
  }
  if (collection.features.length === 0) return [`${name}: no features`];

  const problems = new Set();
  const ids = new Set();
  for (const feature of collection.features) {
    const type = feature.geometry?.type;
    if (!type) problems.add(`${name}: a feature has no geometry`);
    else if (!spec.geometry.includes(type)) problems.add(`${name}: unexpected geometry ${type}`);

    if (spec.featureIds) {
      if (!Number.isInteger(feature.id) || feature.id < 1 || ids.has(feature.id)) {
        problems.add(`${name}: feature ids must be unique positive integers`);
      }
      ids.add(feature.id);
    }

    if (feature.properties === null || typeof feature.properties !== 'object') {
      problems.add(`${name}: a feature has no properties object`);
      continue;
    }
    for (const key of Object.keys(feature.properties)) {
      if (!spec.properties.includes(key)) problems.add(`${name}: unexpected property "${key}"`);
    }
    for (const key of spec.required ?? []) {
      const value = feature.properties[key];
      if (value === undefined || value === null || value === '') {
        problems.add(`${name}: a feature lacks "${key}"`);
      }
    }
  }

  const [west, south, east, north] = bboxOf(collection);
  const inside = west >= frame[0] - TOLERANCE_DEGREES && south >= frame[1] - TOLERANCE_DEGREES &&
    east <= frame[2] + TOLERANCE_DEGREES && north <= frame[3] + TOLERANCE_DEGREES;
  if (!inside) problems.add(`${name}: coordinates outside the frame`);

  return [...problems];
}

function printTable(reports) {
  const rows = reports.map((r) => [
    r.file, String(r.features), String(r.positions), formatBytes(r.bytes), formatBytes(r.gzipBytes),
  ]);
  const total = reports.reduce((sum, r) => ({ bytes: sum.bytes + r.bytes, gzip: sum.gzip + r.gzipBytes }), { bytes: 0, gzip: 0 });
  rows.push(['total', '', '', formatBytes(total.bytes), formatBytes(total.gzip)]);

  const header = ['file', 'features', 'vertices', 'raw', 'gzip'];
  const widths = header.map((h, i) => Math.max(h.length, ...rows.map((row) => row[i].length)));
  const line = (cells) => cells.map((c, i) => (i === 0 ? c.padEnd(widths[i]) : c.padStart(widths[i]))).join('  ');

  log(line(header));
  rows.forEach((row) => log(line(row)));
}
