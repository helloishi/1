// Quick visual check of the basemap layers in public/geo/.
//
//   npm run geo:preview                              whole frame → <cache>/preview.png
//   npm run geo:preview -- out.png                   whole frame → out.png
//   npm run geo:preview -- out.png -0.16,51.49,-0.07,51.53   a detail view
//
// Draws all layers in Web Mercator (like the app) with the TZ colours of
// direction A, to an SVG with mapshaper, then to a PNG with resvg (both pure
// JavaScript/WebAssembly). Labels are shown as dots: this is a data check,
// not the map style.

import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';

import { Resvg, initWasm } from '@resvg/resvg-wasm';

import { CACHE_DIR } from '../lib/cache-dir.mjs';
import { log } from '../lib/log.mjs';
import { publishedPath } from './config.mjs';
import { applyMapshaper } from './lib/mapshaper.mjs';

const WIDTH_PX = 1600;
const COLOURS = {
  background: '#F6F1E7', // --bg
  park: '#E6E4D2', // --park
  water: '#B4C7CD', // --water
  baseLine: '#CFC6B4', // --base-line
  ink3: '#6B655B', // --ink-3
};

// Bottom to top, as on the map (TZ §6), except that parks go under water:
// OS park polygons include their lakes (the Serpentine is inside Hyde Park).
// Each entry: mapshaper layer name, output file, mapshaper style.
const LAYERS = [
  ['boroughs', 'boroughs', ['fill=none', 'stroke=#A9A08F', 'stroke-width=0.5']],
  ['parks', 'parks', [`fill=${COLOURS.park}`]],
  ['water', 'water', [`fill=${COLOURS.water}`]],
  ['roads_b', 'roads-b', [`stroke=${COLOURS.baseLine}`, 'stroke-width=0.4']],
  ['roads_main', 'roads-main', [`stroke=${COLOURS.baseLine}`, "stroke-width=kind === 'motorway' ? 1.4 : 0.8"]],
  ['rail', 'rail', ['stroke=#9C9384', 'stroke-width=0.6', "stroke-dasharray=kind === 'tunnel' ? '2 2' : ''"]],
  ['outline', 'london-outline', ['fill=none', `stroke=${COLOURS.ink3}`, 'stroke-width=1']],
  ['borough_labels', 'borough-labels', [`fill=${COLOURS.ink3}`, 'r=2']],
  ['park_labels', 'park-labels', ['fill=#7F8F5A', 'r=1.5']],
];

async function main() {
  const [outFile = join(CACHE_DIR, 'preview.png'), bboxArgument] = process.argv.slice(2);
  const manifest = JSON.parse(await readFile(new URL('../../public/geo/manifest.json', import.meta.url), 'utf8'));
  const bbox = bboxArgument ? bboxArgument.split(',').map(Number) : manifest.maxBounds;

  const inputs = {};
  for (const [layer, file] of LAYERS) {
    inputs[`${layer}.json`] = await readFile(publishedPath(file), 'utf8');
  }

  const layerNames = LAYERS.map(([layer]) => layer);
  const outputs = await applyMapshaper([
    ['-i', ...Object.keys(inputs), 'combine-files'],
    ['-rectangle', `bbox=${bbox.join(',')}`, 'name=view'],
    ['-clip', `bbox=${bbox.join(',')}`, `target=${layerNames.join(',')}`],
    ['-proj', 'EPSG:3857', 'target=*'],
    ...LAYERS.map(([layer, , style]) => ['-style', ...style, `target=${layer}`]),
    ['-style', 'fill=none', 'stroke=none', 'target=view'],
    ['-o', 'map.svg', 'format=svg', `width=${WIDTH_PX}`, 'fit-extent=view', 'margin=0',
      `target=view,${layerNames.join(',')}`],
  ], inputs);

  const require = createRequire(import.meta.url);
  await initWasm(await readFile(require.resolve('@resvg/resvg-wasm/index_bg.wasm')));
  const png = new Resvg(outputs['map.svg'], {
    background: COLOURS.background,
    fitTo: { mode: 'width', value: WIDTH_PX },
  }).render().asPng();

  await writeFile(outFile, png);
  log(`Preview written to ${outFile}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
