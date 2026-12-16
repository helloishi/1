// Basemap build for "London Through AI Eyes".
//
//   npm run geo:build                      (cache in scripts/geo/.cache)
//   GEO_CACHE=/elsewhere npm run geo:build (cache outside the project)
//
// Turns open data (ONS and Ordnance Survey; since L-2c also DfT, ORR, DCMS,
// Natural England and Historic England; all Open Government Licence) into the
// files in public/geo/ for the MapLibre map:
//
//   1. boroughs from ONS → the map frame (London + margin) → the OS grid
//      squares to download
//   2. download (cached, checksummed) and extract only the needed layers;
//      L-2c: then the context tables (DfT NaPTAN, ORR, ONS Nomis, DCMS) and
//      the Thames Path (Natural England), pinned by size and SHA-256
//   3. the GeoJSON layers of L-1: the app's fallback map (street names with
//      the OS capitals fixed, L-2c); L-2c: walks.geojson (the Thames Path)
//   4. the label files of the tiled map: stations (modes, tiers), water names,
//      OS area names (L-2c), Places to know (L-2c: sights.csv, positions from
//      Historic England and OS); L-2d: town centres (GLA boundaries with FSA
//      register counts, read from the local copy)
//   5. check every GeoJSON output; L-2c: borough-facts.json; L-2e: borough-languages.json (ONS
//      Census 2021 TS024)
//   6. the tile sources: all streets (L-2c: with the shared-use flag),
//      buildings, rail, water, parks and boroughs in full detail; L-2c: bridge
//      decks over tidal water, the Thames Path
//   7. cut the vector tiles and write the PMTiles archive
//   8. manifest.json and ATTRIBUTION.md
//   9. check the archive: every tile read back, header, budgets
//  10. publish into public/geo (only now: a failed build changes nothing
//      there), then delete the large work files
//
// L-2h: step 5 also writes europe.json (Natural Earth 1:50m countries, the
// one non-OGL source). `npm run geo:build -- europe` builds only that file and
// adds it to the published manifest.json and ATTRIBUTION.md, without the OS
// downloads or the archive.
//
// Running it again reuses the cache and produces the same files.
// Settings live in config.mjs; see README.md for sources and decisions.
// L-1 spec §6.2; L-2 spec §3; L-2c spec §5; L-2d spec §2.2, §3.3.

import { createHash } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';

import { CACHE_DIR } from '../lib/cache-dir.mjs';
import { formatBytes, heading, log } from '../lib/log.mjs';
import {
  ARCHIVE,
  CONTEXT_SOURCES,
  DATA_FILES,
  FRAME_MARGIN_METRES,
  ONS_BOROUGHS,
  OS_PRODUCTS,
  TOWN_CENTRES,
  OUTPUTS,
  OUT_DIR,
  STAGE_DIR,
  TILES,
  TILE_SOURCES_DIR,
} from './config.mjs';
import { buildAreaLabels } from './layers/area-labels.mjs';
import { buildBoroughFacts } from './layers/borough-facts.mjs';
import { buildBoroughLanguages } from './layers/borough-languages.mjs';
import { buildBoroughs, buildBoroughsTileSource } from './layers/boroughs.mjs';
import { buildBridges } from './layers/bridges.mjs';
import { buildEurope } from './layers/europe.mjs';
import { buildBuildings } from './layers/buildings.mjs';
import { buildParks, buildParksTileSource } from './layers/parks.mjs';
import { buildRail, buildRailTileSource } from './layers/rail.mjs';
import { buildRoads } from './layers/roads.mjs';
import { buildSights } from './layers/sights.mjs';
import { buildStations } from './layers/stations.mjs';
import { buildStreets } from './layers/streets.mjs';
import { buildTownCentres } from './layers/town-centres.mjs';
import { buildWalks, buildWalksTileSource } from './layers/walks.mjs';
import { buildWaterLabels } from './layers/water-labels.mjs';
import { buildWater, buildWaterTileSource } from './layers/water.mjs';
import { archiveMetadata, manifestEntry } from './lib/archive-metadata.mjs';
import { ALL_OPEN_DATA, contextSection, writeAttribution } from './lib/attribution.mjs';
import { checkArchive } from './lib/check-archive.mjs';
import { checkOutputs } from './lib/check.mjs';
import { builtAtDate, contextSourceEntries, fetchContextSource } from './lib/context-sources.mjs';
import { frameAround, toBritishNationalGrid } from './lib/frame.mjs';
import { bboxOf, roundBbox } from './lib/geojson.mjs';
import { writeManifest } from './lib/manifest.mjs';
import { fetchBoroughs } from './lib/ons-boroughs.mjs';
import { gridSquaresForBbox } from './lib/os-grid.mjs';
import { prepareOsProduct } from './lib/os-sources.mjs';
import { writeArchive } from './lib/pmtiles.mjs';
import { publish, removeOldArchives } from './lib/publish.mjs';
import { cutTiles } from './lib/tiles.mjs';

async function main() {
  log(`Cache:  ${CACHE_DIR}`);
  log(`Output: ${OUT_DIR}`);
  await rm(STAGE_DIR, { recursive: true, force: true });
  await mkdir(STAGE_DIR, { recursive: true });
  await mkdir(TILE_SOURCES_DIR, { recursive: true });

  heading('1. Boroughs and frame');
  const boroughs = await fetchBoroughs();
  const londonBounds = roundBbox(bboxOf(boroughs.collection));
  const frame = frameAround(londonBounds, FRAME_MARGIN_METRES);
  const squares = gridSquaresForBbox(await toBritishNationalGrid(frame)).sort();
  log(`Greater London: ${londonBounds.join(', ')}`);
  log(`Frame (+${FRAME_MARGIN_METRES / 1000} km): ${frame.join(', ')}`);
  log(`OS grid squares: ${squares.join(', ')}`);

  heading('2. Ordnance Survey data');
  const openMapLocal = await prepareOsProduct(OS_PRODUCTS.openMapLocal, squares);
  const openGreenspace = await prepareOsProduct(OS_PRODUCTS.openGreenspace, squares);
  const openRoads = await prepareOsProduct(OS_PRODUCTS.openRoads, squares);

  const sources = [
    {
      name: ONS_BOROUGHS.title,
      publisher: 'Office for National Statistics',
      version: ONS_BOROUGHS.version,
      url: ONS_BOROUGHS.page,
      dataUrl: ONS_BOROUGHS.service,
      usedFor: ONS_BOROUGHS.usedFor,
    },
    osSource(openMapLocal, OS_PRODUCTS.openMapLocal, squares),
    osSource(openGreenspace, OS_PRODUCTS.openGreenspace, squares),
    osSource(openRoads, OS_PRODUCTS.openRoads, ['GB']),
  ];
  // The credit line's year comes from the OS and ONS releases, as before L-2c.
  const year = latestYear(sources);

  // L-2c: the context tables and the Thames Path, downloaded once and pinned (config
  // CONTEXT_SOURCES). Historic England is fetched by layers/sights.mjs, which knows the entries.
  for (const [key, source] of Object.entries(CONTEXT_SOURCES)) {
    if (!source.fetchedBy) await fetchContextSource(key);
  }
  sources.push(...contextSourceEntries());

  heading('3. GeoJSON layers (the fallback map, as L-1)');
  await step('boroughs, borough-labels, london-outline', () =>
    buildBoroughs({ boroughsFile: boroughs.path }));
  await step('water', () => buildWater({ openMapLocal: openMapLocal.layers, frame }));
  await step('parks, park-labels', () =>
    buildParks({ openGreenspace: openGreenspace.layers, frame }));
  await step('roads-main, roads-b', () => buildRoads({ openRoads: openRoads.layers, frame }));
  await step('rail', () => buildRail({ openMapLocal: openMapLocal.layers, frame }));
  await step('walks (Thames Path)', () => buildWalks({ frame }));

  heading('4. Label files of the tiled map');
  await step('stations', () => buildStations({ openMapLocal: openMapLocal.layers, frame }));
  await step('water-labels', () => buildWaterLabels({ openMapLocal: openMapLocal.layers, frame }));
  await step('area-labels', () => buildAreaLabels({ openMapLocal: openMapLocal.layers, frame }));
  const sights = await step('sights (Places to know)', () =>
    buildSights({ openMapLocal: openMapLocal.layers, frame }));
  // L-2d: needs the staged roads-main and roads-b (step 3) for its datum check.
  const townCentres = await step('town-centres (GLA boundaries, FSA counts)', () => buildTownCentres());

  heading('5. Check (GeoJSON) and borough facts');
  const reports = await checkOutputs(frame);
  await step('borough-facts', () => buildBoroughFacts({ boroughs }));
  await step('borough-languages (Census 2021 TS024)', () => buildBoroughLanguages({ boroughs }));
  await step('europe (Natural Earth 1:50m, L-2h)', () => buildEurope());

  heading('6. Tile sources (full detail)');
  const tileSources = [
    { name: 'roads', file: await step('roads (all streets)', () =>
      buildStreets({ openRoads: openRoads.layers, frame })) },
    { name: 'rail', file: await step('rail', () =>
      buildRailTileSource({ openMapLocal: openMapLocal.layers, frame })) },
    { name: 'water', file: await step('water', () =>
      buildWaterTileSource({ openMapLocal: openMapLocal.layers, frame })) },
    { name: 'parks', file: await step('parks', () =>
      buildParksTileSource({ openGreenspace: openGreenspace.layers, frame })) },
    { name: 'boroughs', file: await step('boroughs', () =>
      buildBoroughsTileSource({ boroughsFile: boroughs.path })) },
    // L-2c: needs the roads, rail and water tile sources above.
    { name: 'bridges', file: await step('bridges (decks over tidal water)', () => buildBridges()) },
    // L-2c: needs the water tile source above for its check.
    { name: 'walks', file: await step('walks (Thames Path)', () => buildWalksTileSource({ frame })) },
  ].map(({ name, file }) => ({ name, parts: [{ file }] }));
  const buildingBlocks = await step('buildings, per z10 block', () =>
    buildBuildings({ openMapLocal: openMapLocal.layers, frame }));
  tileSources.push({ name: 'buildings', parts: buildingBlocks });

  heading('7. Tiles and archive');
  const { tiles, zooms } = await step('tiles', () => cutTiles(tileSources, frame));
  const metadata = await archiveMetadata(year, zooms);
  const archive = await step('archive', () =>
    writeStagedArchive(tiles, metadata, frame, londonBounds));

  heading('8. Manifest and attribution');
  // Every OS and ONS source feeds the archive, so each lists it among the files it is used for.
  // Of the L-2c context sources (with their own `credit`) only Natural England feeds it (walks).
  const withArchive = sources.map((source) => (source.credit && !source.feedsArchive ? source : {
    ...source,
    usedFor: [...source.usedFor, archive.file],
  }));
  await writeManifest({
    frame,
    londonBounds,
    sources: withArchive,
    reports,
    archive: manifestEntry(archive, tiles, zooms, frame),
    builtAt: builtAtDate(),
    osRelease: openMapLocal.meta.version,
    townCentres: {
      file: 'town-centres.geojson',
      features: townCentres.features,
      boundariesUpdated: TOWN_CENTRES.boundariesUpdated,
      registerCopy: TOWN_CENTRES.registerCopy,
      // The oldest and newest extract date of the copy's 33 authority files (FSA terms: say when it was updated).
      registerFilesFrom: townCentres.registerFilesDated.from,
      registerFilesTo: townCentres.registerFilesDated.to,
      nearMetres: TOWN_CENTRES.nearMetres,
    },
  });
  await writeAttribution({ year, sources: withArchive, sights });
  log('Wrote manifest.json and ATTRIBUTION.md');

  heading('9. Check (archive)');
  const { firstView } = await checkArchive({
    path: archive.path,
    tiles,
    metadata,
    frame,
    londonBounds,
  });

  heading('10. Publish');
  const geojsonFiles = Object.keys(OUTPUTS).map((name) => `${name}.geojson`);
  const { written, unchanged } = await publish([
    archive.file, // first, so the manifest never names an archive that is not there yet
    ...geojsonFiles,
    ...DATA_FILES,
    'ATTRIBUTION.md',
    'manifest.json',
  ]);
  const removed = await removeOldArchives(archive.file);
  log(`Written:   ${written.join(', ') || 'none'}`);
  log(`Unchanged: ${unchanged.join(', ') || 'none'}`);
  log(`Removed:   ${removed.join(', ') || 'none'}`);
  await cleanUp();

  log(`\n${archive.file}: ${formatBytes(archive.bytes)}; ` +
    `first view of all London ${formatBytes(firstView.total)}`);
}

/** Write the archive to the staging folder under its content-hashed name (L-2 spec §3.4). */
async function writeStagedArchive(tiles, metadata, frame, londonBounds) {
  const [west, south, east, north] = londonBounds;
  const { bytes, stats } = writeArchive(tiles, {
    bounds: frame,
    centre: [(west + east) / 2, (south + north) / 2, ARCHIVE.centreZoom],
    minZoom: TILES.minZoom,
    maxZoom: TILES.maxZoom,
    metadata,
  });
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  const file = `${ARCHIVE.filePrefix}${sha256.slice(0, 8)}.pmtiles`;
  const path = join(STAGE_DIR, file);
  await writeFile(path, bytes);

  log(`${file}: ${formatBytes(bytes.length)}; ${stats.tiles} tiles, ` +
    `${stats.entries} directory entries, ${stats.contents} distinct contents; ` +
    `root directory ${stats.rootBytes} B, leaf directories ${stats.leafBytes} B, ` +
    `metadata ${stats.metadataBytes} B`);
  return { file, path, bytes: bytes.length, sha256 };
}

/** Delete the large work files; the cache's downloads and extracts stay for the next run. */
async function cleanUp() {
  const workDirs = [
    STAGE_DIR, // everything in it is published now
    TILE_SOURCES_DIR,
    join(CACHE_DIR, 'work', 'buildings'),
    join(CACHE_DIR, 'work', 'points'),
  ];
  for (const dir of workDirs) await rm(dir, { recursive: true, force: true });
  log('Deleted the staging folder, the tile sources and the building blocks');
}

function osSource(prepared, product, areas) {
  return {
    name: prepared.meta.name,
    publisher: 'Ordnance Survey',
    version: prepared.meta.version,
    url: prepared.meta.documentationUrl,
    areas,
    usedFor: product.usedFor,
  };
}

/** Copyright year for the credit line: the newest year among the releases. */
function latestYear(sources) {
  const years = sources.flatMap((s) => s.version.match(/\d{4}/g) ?? []).map(Number);
  return String(Math.max(...years));
}

async function step(label, run) {
  const started = Date.now();
  const result = await run();
  const rss = formatBytes(process.memoryUsage().rss);
  log(`${label}: done in ${((Date.now() - started) / 1000).toFixed(1)} s (memory now ${rss})`);
  return result;
}

/**
 * L-2h: `npm run geo:build -- europe`. Builds europe.json alone and adds it to the published manifest.json (its
 * source, its data file, `builtAt`) and ATTRIBUTION.md (its section and the licence line), so the full build and this
 * step give the same files. Nothing else is downloaded or rebuilt.
 */
async function europeOnly() {
  log(`Cache:  ${CACHE_DIR}`);
  log(`Output: ${OUT_DIR}`);
  await rm(STAGE_DIR, { recursive: true, force: true });
  await mkdir(STAGE_DIR, { recursive: true });

  heading('Europe (Natural Earth 1:50m)');
  await fetchContextSource('naturalEarthCountries');
  await step('europe', () => buildEurope());

  heading('Manifest and attribution');
  const entry = contextSourceEntries().find((source) => source.publisher === 'Natural Earth');
  const manifest = JSON.parse(await readFile(join(OUT_DIR, 'manifest.json'), 'utf8'));
  const { name, publisher, version, url } = entry;
  manifest.sources = [...manifest.sources.filter((s) => s.publisher !== publisher), { name, publisher, version, url }];
  const text = await readFile(join(STAGE_DIR, 'europe.json'));
  manifest.dataFiles = {
    ...manifest.dataFiles,
    'europe.json': { bytes: text.length, gzipBytes: gzipSync(text, { level: 9 }).length },
  };
  manifest.builtAt = builtAtDate();
  await writeFile(join(STAGE_DIR, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);

  let attribution = await readFile(join(OUT_DIR, 'ATTRIBUTION.md'), 'utf8');
  attribution = attribution.replace(/^All map data here is open data under the Open Government Licence v3\.0.*$/m,
    ALL_OPEN_DATA);
  const section = contextSection(entry);
  const start = attribution.indexOf(`### ${entry.name} (`);
  if (start >= 0) {
    const end = attribution.indexOf('\n## ', start);
    attribution = attribution.slice(0, start) + section + attribution.slice(end + 1);
  } else {
    attribution = attribution.replace('## Map label font', `${section}## Map label font`);
  }
  await writeFile(join(STAGE_DIR, 'ATTRIBUTION.md'), attribution);

  heading('Publish');
  const { written, unchanged } = await publish(['europe.json', 'ATTRIBUTION.md', 'manifest.json']);
  log(`Written:   ${written.join(', ') || 'none'}`);
  log(`Unchanged: ${unchanged.join(', ') || 'none'}`);
  await rm(STAGE_DIR, { recursive: true, force: true });
}

(process.argv[2] === 'europe' ? europeOnly() : main()).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
