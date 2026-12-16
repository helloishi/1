// Every setting of the basemap build in one place: sources, frame, filters,
// simplification and output. Change numbers here, not in the layer files.

import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { CACHE_DIR } from '../lib/cache-dir.mjs';

/** Output folder, served as /admin/london/geo/ by the app. */
export const OUT_DIR = fileURLToPath(new URL('../../public/geo/', import.meta.url));

/**
 * Where the build writes every output first. Only when all checks pass does
 * lib/publish.mjs copy the files into OUT_DIR, each under a temporary name
 * and then renamed, so a running dev server never reads half a file and a
 * failed build leaves public/geo as it was (L-2 spec §3.2, §0.8).
 */
export const STAGE_DIR = join(CACHE_DIR, 'work', 'public');

/** Where one output layer is built, e.g. outputPath('water') → <stage>/water.geojson */
export function outputPath(name) {
  return join(STAGE_DIR, `${name}.geojson`);
}

/** The published copy of one output layer, e.g. public/geo/water.geojson */
export function publishedPath(name) {
  return join(OUT_DIR, `${name}.geojson`);
}

/** Work folder of the archive's tile sources: full-detail GeoJSON, never published. */
export const TILE_SOURCES_DIR = join(CACHE_DIR, 'work', 'tile-sources');

/** Where one tile source is written, e.g. <work>/tile-sources/water.geojson */
export function tileSourcePath(name) {
  return join(TILE_SOURCES_DIR, `${name}.geojson`);
}

/**
 * The output layers and what each may contain. The check step enforces it,
 * and the README documents it for the app. `required`: properties every
 * feature must have; `featureIds`: every feature has a unique positive
 * integer `id`.
 */
export const OUTPUTS = {
  'boroughs': { geometry: ['Polygon', 'MultiPolygon'], properties: ['code', 'name'] },
  'borough-labels': { geometry: ['Point'], properties: ['code', 'name'] },
  'london-outline': { geometry: ['Polygon', 'MultiPolygon'], properties: ['name'] },
  'water': { geometry: ['Polygon', 'MultiPolygon'], properties: ['kind'] },
  'parks': { geometry: ['Polygon', 'MultiPolygon'], properties: ['area_ha'] },
  'park-labels': { geometry: ['Point'], properties: ['name', 'area_ha'] },
  'roads-main': { geometry: ['LineString', 'MultiLineString'], properties: ['kind', 'ref', 'name', 'tunnel'] },
  'roads-b': { geometry: ['LineString', 'MultiLineString'], properties: ['kind', 'ref', 'name', 'tunnel'] },
  'rail': { geometry: ['LineString', 'MultiLineString'], properties: ['kind'] },
  // L-2: label files for the tiled map only (L-2 spec §3.5).
  // L-2c (spec §2.2): `interchange` replaced by `display`, `modes`, `symbol` and `tier`;
  // `complex` and `complexLead` only on the members of the three complexes (STATIONS.complexes).
  'stations': {
    geometry: ['Point'],
    properties: ['name', 'display', 'modes', 'symbol', 'tier', 'complex', 'complexLead'],
    required: ['name', 'display', 'modes', 'symbol', 'tier'],
    featureIds: true,
  },
  'water-labels': {
    geometry: ['Point'],
    properties: ['name', 'size', 'minzoom'],
    required: ['name', 'size', 'minzoom'],
  },
  // L-2c (spec §2.1): OS area names (Soho, Mayfair…), loaded by the app on the first zoom ≥ 12.
  'area-labels': {
    geometry: ['Point'],
    properties: ['name', 'minzoom'],
    required: ['name', 'minzoom'],
  },
  // L-2c (spec §2.3): the Thames Path for the fallback map only (the tiled map reads the archive's
  // `walks` source-layer); fetched by the app only when Walks is on and the zoom is ≥ 12.
  'walks': {
    geometry: ['LineString', 'MultiLineString'],
    properties: ['kind', 'name'],
    required: ['kind', 'name'],
  },
  // L-2c (spec §2.4): Places to know, from scripts/geo/sights/sights.csv; loaded by the app on the
  // first switch-on. `id` is the row's place in the CSV (1, 2, …), for hover state.
  'sights': {
    geometry: ['Point'],
    properties: ['name', 'kind', 'tier'],
    required: ['name', 'kind', 'tier'],
    featureIds: true,
  },
  // L-2d (spec §3.3): the GLA town centre boundaries with per-centre counts of food businesses on the FSA register;
  // loaded by the app on the first switch-on of Town centres. `id` is a property (1–234, by name), the app's
  // promoteId for hover state; `food` is { eat, drink, shop, stay }, whole numbers.
  'town-centres': {
    geometry: ['Polygon', 'MultiPolygon'],
    properties: ['id', 'name', 'kind', 'borough', 'hectares', 'labelLng', 'labelLat', 'food'],
    required: ['id', 'name', 'kind', 'borough', 'hectares', 'labelLng', 'labelLat', 'food'],
  },
};

/**
 * L-2c: data files that are not GeoJSON, published next to the GeoJSON files. Each is checked by
 * the layer that writes it (borough-facts: 33 boroughs, every number present; L-2e borough-languages: 33 boroughs,
 * 95 categories each, the base equal to the sum).
 */
export const DATA_FILES = ['borough-facts.json', 'borough-languages.json', 'europe.json'];

/**
 * The map frame: Greater London plus this margin on every side. Everything is
 * clipped to it, and the app uses it as MapLibre `maxBounds`
 * (TZ §17: "Границы прокрутки — Greater London плюс 5 км").
 */
export const FRAME_MARGIN_METRES = 5000;

/** Coordinates are rounded to 5 decimals: about 1.1 m north–south, 0.7 m east–west. */
export const COORDINATE_PRECISION = 0.00001;

// ---------------------------------------------------------------------------
// Sources (all under the Open Government Licence v3.0)

/** London borough boundaries from the ONS Open Geography Portal. */
export const ONS_BOROUGHS = {
  title: 'Local Authority Districts (May 2026) Boundaries UK BFE',
  version: 'May 2026',
  // BFE = full resolution, extent of the realm. Unlike the generalised and
  // coast-clipped BGC/BFC files, boroughs meet in the middle of the Thames,
  // so the dissolved outline is one clean shape. We simplify it ourselves.
  service: 'https://services1.arcgis.com/ESMARspQHYMw9BZ9/arcgis/rest/services/Local_Authority_Districts_May_2026_Boundaries_UK_BFE/FeatureServer/0',
  page: 'https://geoportal.statistics.gov.uk/',
  codeField: 'LAD26CD',
  nameField: 'LAD26NM',
  // E09 = the 32 London boroughs and the City of London.
  where: "LAD26CD LIKE 'E09%'",
  expectedCount: 33,
  // The output files built from it; build.mjs adds the archive, which every source feeds.
  usedFor: ['boroughs.geojson', 'borough-labels.geojson', 'london-outline.geojson'],
};

/**
 * Ordnance Survey OpenData products, fetched through the OS Downloads API.
 * `layers` are the Shapefile layers we extract; everything else in the
 * archive stays zipped. Tiled products are fetched per 100 km grid square,
 * only for the squares the frame touches. `usedFor` lists the output files
 * built from each product; build.mjs adds the archive.
 */
export const OS_PRODUCTS = {
  openMapLocal: {
    id: 'OpenMapLocal',
    tiled: true,
    layers: [
      'TidalWater', 'SurfaceWater_Area', 'RailwayTrack', 'RailwayTunnel',
      // L-2 (L-2 spec §3.1): buildings for the archive, station and water names.
      'Building', 'RailwayStation', 'NamedPlace',
      // L-2c (spec §2.4): museum and gallery buildings for Places to know (layers/sights.mjs).
      'ImportantBuilding',
    ],
    usedFor: ['water.geojson', 'rail.geojson', 'stations.geojson', 'water-labels.geojson',
      'area-labels.geojson', 'sights.geojson'],
  },
  openGreenspace: {
    id: 'OpenGreenspace',
    tiled: true,
    layers: ['GreenspaceSite'],
    usedFor: ['parks.geojson', 'park-labels.geojson'],
  },
  openRoads: {
    id: 'OpenRoads',
    tiled: false, // one GB archive, which holds a file per grid square
    layers: ['RoadLink'],
    usedFor: ['roads-main.geojson', 'roads-b.geojson'],
  },
};

/**
 * L-2c: context sources beyond OS and ONS boundaries (spec §0.1), all under the Open Government
 * Licence v3.0 (Q-1 (a), night default: all five publishers). Each file is downloaded once at
 * build time into the cache (`cacheFile`, under <cache>/downloads/) and must have exactly the
 * `bytes` and `sha256` recorded here on the day it was first downloaded (`downloaded`); a changed
 * file stops the build (scripts/lib/download.mjs). Nothing here is ever contacted by the browser.
 *
 * `credit` is the exact credit text; `mapCredit` (when set) is the short form the map shows only
 * while the layer named in `mapCreditWhile` is drawn (spec §5.4). `usedFor` lists the published
 * files built from it; `feedsArchive` marks a source the PMTiles archive is built from too.
 * `fetchedBy` marks a source whose download address a layer builds (it is fetched there, not in
 * build.mjs's download step).
 */
export const CONTEXT_SOURCES = {
  naptan: {
    title: 'National Public Transport Access Nodes (NaPTAN), administrative area 940 (rail and light rail)',
    publisher: 'Department for Transport',
    version: 'downloaded 30 Nov 2026',
    page: 'https://beta-naptan.dft.gov.uk/',
    url: 'https://naptan.api.dft.gov.uk/v1/access-nodes?dataFormat=csv&atcoAreaCodes=940',
    cacheFile: 'NaPTAN/naptan-access-nodes-940.csv',
    bytes: 618_257,
    sha256: 'd058a57342459a6ef359bcecbfd2d6caf518ea6e35552b54c7db96c7423a616a',
    downloaded: '2026-11-30',
    credit: 'Contains DfT NaPTAN data. Contains public sector information licensed under the ' +
      'Open Government Licence v3.0.',
    mapCredit: 'Contains DfT NaPTAN data',
    mapCreditWhile: 'the stations layer (Display: Tube & rail)',
    usedFor: ['stations.geojson'],
    use: 'DLR or tram for OS light-rail stations; number of Tube platforms (station size, not passengers) for the station tier',
  },
  orrStationUsage: {
    title: 'Estimates of station usage, April 2025 to March 2026 — Table 1410: Passenger entries and exits and interchanges by station',
    publisher: 'Office of Rail and Road',
    version: 'Apr 2025 – Mar 2026, released 19 Nov 2026',
    page: 'https://dataportal.orr.gov.uk/statistics/usage/estimates-of-station-usage/',
    url: 'https://dataportal.orr.gov.uk/media/1909/table-1410-passenger-entries-and-exits-and-interchanges-by-station.csv',
    cacheFile: 'ORR/table-1410-2025-26.csv',
    bytes: 388_581,
    sha256: 'c46f355459a91c8a19bdc4f35921cb72803453715c843c46c661cac6bf2bac90',
    downloaded: '2026-11-30',
    // The release PDF (station-usage-2025-26-statistical-release.pdf, read 30 Nov 2026):
    // "© Crown copyright 2026. This publication is licensed under the terms of the Open
    // Government Licence v3.0 except where otherwise stated."
    credit: 'Contains ORR data © Crown copyright 2026, licensed under the Open Government Licence v3.0.',
    mapCredit: 'Contains ORR data',
    mapCreditWhile: 'the stations layer (Display: Tube & rail)',
    usedFor: ['stations.geojson'],
    use: 'stations with at least 10 million rail entries and exits a year (station tier only; no number is shown)',
  },
  orrJourneysBetweenAuthorities: {
    title: 'Estimates of station usage — Table 1595: Passenger journeys between local authorities',
    publisher: 'Office of Rail and Road',
    version: 'Apr 2025 – Mar 2026, released 19 Nov 2026',
    page: 'https://dataportal.orr.gov.uk/statistics/usage/estimates-of-station-usage/',
    url: 'https://dataportal.orr.gov.uk/media/wawd1yvk/table-1595-passenger-journeys-between-local-authorities.csv',
    cacheFile: 'ORR/table-1595.csv',
    bytes: 8_818_079,
    sha256: '320646a802cb790c57ebe104f6c7668a7b245afae8710e470bb8f3dcdd37a4a8',
    downloaded: '2026-11-30',
    credit: 'Contains ORR data © Crown copyright 2026, licensed under the Open Government Licence v3.0.',
    usedFor: ['borough-facts.json'],
    use: 'rail journeys to or from each borough\'s stations a year (Neighbourhood lines)',
  },
  onsMidYear: {
    title: 'Population estimates — local authority based by single year of age (Nomis NM_2002_1), mid-2025, all ages, persons',
    publisher: 'Office for National Statistics',
    version: 'mid-2025, released 29 Jul 2026',
    page: 'https://www.nomisweb.co.uk/datasets/pestsyoala',
    url: 'https://www.nomisweb.co.uk/api/v01/dataset/NM_2002_1.data.csv?geography=' +
      Array.from({ length: 33 }, (_, i) => `E09${String(i + 1).padStart(6, '0')}`).join(',') +
      '&date=2025&gender=0&c_age=200&measures=20100' +
      '&select=date_name,geography_name,geography_code,obs_value',
    cacheFile: 'ONS/mid-2025-population-london-boroughs.csv',
    bytes: 1_346,
    sha256: '7a7d244ce07b9ab425079797c2fedbe6c0655298bd3a0d8d2595d3c5df49a132',
    downloaded: '2026-11-30',
    credit: 'Source: Office for National Statistics licensed under the Open Government Licence v.3.0.',
    usedFor: ['borough-facts.json'],
    use: 'residents of each borough (Neighbourhood lines)',
  },
  dcmsMuseumVisits: {
    title: 'Monthly and Quarterly Visits to DCMS-sponsored Museums and Galleries — to September 2026 data tables (Table 1a)',
    publisher: 'Department for Culture, Media and Sport',
    version: 'to September 2026, updated 26 Nov 2026',
    page: 'https://www.gov.uk/government/statistical-data-sets/museums-and-galleries-monthly-visits',
    url: 'https://assets.publishing.service.gov.uk/media/6b04511ae676615eab145923/Monthly_and_Quarterly_Visits_to_DCMS-sponsored_Museums_and_Galleries_-_to_September_2026_data_tables.ods',
    cacheFile: 'DCMS/museum-visits-to-2026-09.ods',
    bytes: 255_302,
    sha256: '7841c802d4d39aac812872763c50c8ff30d6674d1d98f0ee951489ed40dc9f16',
    downloaded: '2026-11-30',
    credit: 'Contains DCMS data. Contains public sector information licensed under the Open ' +
      'Government Licence v3.0.',
    usedFor: ['borough-facts.json'],
    use: 'visits to DCMS-sponsored museums in a borough in the latest month (Neighbourhood lines)',
  },
  // --- L-2c pass B (spec §2.3, §2.4).
  naturalEnglandTrails: {
    title: 'National Trails (England) — the Thames Path',
    publisher: 'Natural England',
    version: 'feature service updated 15 May 2026 (Thames Path feature dated 9 Jul 2014), downloaded 30 Nov 2026',
    page: 'https://www.data.gov.uk/dataset/ac8c851c-99a0-4488-8973-6c8863529c45/national-trails',
    // ArcGIS item 6a67e9afbcb646549be437fbff12d6ed (licenseInfo: Open Government Licence v3),
    // only the Thames Path, in WGS84, every vertex as published.
    url: 'https://services.arcgis.com/JJzESW51TqeY9uat/arcgis/rest/services/National_Trails_England/' +
      "FeatureServer/0/query?where=Name%3D%27Thames+Path%27&outFields=Name&outSR=4326&f=geojson",
    cacheFile: 'NaturalEngland/national-trails-thames-path.geojson',
    bytes: 308_799,
    sha256: 'c637cf4390e2c2caca9516652e518d324d883feaa2a34c42b1d9222fa6582e3f',
    downloaded: '2026-11-30',
    // The item's accessInformation, with the year of the OS data.
    credit: '© Natural England copyright. Contains Ordnance Survey data © Crown copyright and ' +
      'database right 2026.',
    mapCredit: '© Natural England copyright',
    mapCreditWhile: 'the walks layer (Display: Walks)',
    usedFor: ['walks.geojson'], // and the archive's `walks` source-layer (build.mjs adds it)
    feedsArchive: true,
    use: 'the Thames Path National Trail (Walks layer)',
  },
  // Historic England's registers through GOV.UK Planning Data, one query per register for exactly
  // the list entries sights.csv cites (layers/sights.mjs builds the URL, so `url` here is only the
  // dataset page). Only the fields used are asked for, so a later re-download changes only when an
  // entry itself changes. A changed sights.csv asks for different entries: the build then stops at
  // the pin below and prints the new file's size and SHA-256 to record here after a look at it.
  historicEnglandListed: {
    title: 'National Heritage List for England — listed buildings (GOV.UK Planning Data `listed-building`)',
    publisher: 'Historic England',
    version: 'obtained on 30 November 2026',
    page: 'https://www.planning.data.gov.uk/dataset/listed-building',
    url: 'https://www.planning.data.gov.uk/entity.json?dataset=listed-building&reference=… ' +
      '(the list entries cited in sights.csv)',
    fetchedBy: 'layers/sights.mjs',
    dataset: 'listed-building',
    gradeField: 'listed-building-grade',
    cacheFile: 'HistoricEngland/listed-building-sights.json',
    bytes: 8_373,
    sha256: '7a7dd42fbd7a6b58ee637ca33fa47d76912ef433f6d0d25ce429a45506450c36',
    downloaded: '2026-11-30',
    credit: '© Historic England 2026. Contains Ordnance Survey data © Crown copyright and ' +
      'database right 2026. The Historic England data contained in this material was obtained ' +
      'on 30 November 2026. The most publicly available up to date Historic England data can be ' +
      'obtained from http://www.historicengland.org.uk.',
    mapCredit: '© Historic England 2026',
    mapCreditWhile: 'the Places to know layer (Display: Places to know)',
    usedFor: ['sights.geojson'],
    use: 'positions of the theatres, bridges, markets and some museums of Places to know, and ' +
      'their listing grade (the inclusion reason)',
  },
  historicEnglandParks: {
    title: 'National Heritage List for England — registered parks and gardens (GOV.UK Planning Data `park-and-garden`)',
    publisher: 'Historic England',
    version: 'obtained on 30 November 2026',
    page: 'https://www.planning.data.gov.uk/dataset/park-and-garden',
    url: 'https://www.planning.data.gov.uk/entity.json?dataset=park-and-garden&reference=… ' +
      '(the list entries cited in sights.csv)',
    fetchedBy: 'layers/sights.mjs',
    dataset: 'park-and-garden',
    gradeField: 'park-and-garden-grade',
    cacheFile: 'HistoricEngland/park-and-garden-sights.json',
    bytes: 1_666,
    sha256: 'c9f7e0d0861d550b756ae016e071bd3e6355b27a1cdb022f09a0340afde744b2',
    downloaded: '2026-11-30',
    credit: '© Historic England 2026. Contains Ordnance Survey data © Crown copyright and ' +
      'database right 2026. The Historic England data contained in this material was obtained ' +
      'on 30 November 2026. The most publicly available up to date Historic England data can be ' +
      'obtained from http://www.historicengland.org.uk.',
    usedFor: ['sights.geojson'],
    use: 'positions of the parks of Places to know and their registered grade',
  },
  // L-2d (spec §3.1, §3.3): the town centre outlines. Licence on the dataset page: "Open Government Licence v3"
  // (read 1 Dec 2026 and again 2 Dec 2026). Every row: "This data belongs to the Planning Authorities. The GLA has not
  // designated these boundaries." The GeoPackage's CRS has no datum shift: layers/town-centres.mjs reprojects it as
  // EPSG:27700 (OSGB36 with its Helmert shift) and checks the result against the OS roads.
  glaTownCentres: {
    title: 'Town Centre Boundaries',
    publisher: 'Greater London Authority',
    version: 'updated 23 Dec 2025',
    page: 'https://data.london.gov.uk/dataset/town-centre-boundaries-e55z7',
    url: 'https://data.london.gov.uk/download/e55z7/84b3939e-c301-48e5-85e0-31699b1cb751/Town_Centres_Boundaries.gpkg',
    cacheFile: 'GLA/Town_Centres_Boundaries.gpkg',
    bytes: 1_712_128,
    sha256: '4076c2bc276b39354d7b81e7301cb29ff97a7a846fe1c94373a52f34f26f4fbe',
    downloaded: '2026-12-01',
    credit: 'Contains GLA data. Contains OS data © Crown copyright and database rights 2019. Contains public ' +
      'sector information licensed under the Open Government Licence v3.0.',
    mapCredit: 'Contains GLA data, OS data © Crown copyright and database rights 2019, and FSA data (Open Government ' +
      'Licence v3.0)',
    mapCreditWhile: 'the town centres layer (Display: Town centres)',
    usedFor: ['town-centres.geojson'],
    use: 'town centre outlines and names (Display: Town centres)',
  },
  // L-2d (spec §3.1, §3.3): the Food Standards Agency register, for counts only. Terms
  // (https://ratings.food.gov.uk/terms-and-conditions, read 1 Dec 2026 and again 2 Dec 2026): "Use of proprietary
  // food hygiene ratings information and services is subject to the terms of the Open Government Licence (OGL)."
  // Never downloaded by the build (the live files change daily, which would break "same inputs, same bytes"): it reads
  // the dated local copy made by scripts/fsa/copy-register.mjs (`npm run fsa:copy`), pinned by the SHA-256 of that
  // copy's manifest.json, which pins every file in it. The copy stays local: only per-centre counts are published.
  fsaRegister: {
    title: 'Food Hygiene Rating Scheme open data, 33 London authorities (local copy)',
    publisher: 'Food Standards Agency',
    version: 'copy of 1 Dec 2026',
    page: 'https://ratings.food.gov.uk/open-data',
    url: 'https://ratings.food.gov.uk/OpenDataFiles/FHRS501en-GB.xml … FHRS533en-GB.xml (the 33 London authorities)',
    fetchedBy: 'town-centres',
    localCopy: {
      dir: fileURLToPath(new URL('../../../london-data/fsa/2026-12-01/', import.meta.url)),
      manifestSha256: '95999a6a3e148e0fb81b7b612e938576adc3f2100eb6f87e2bf873f52ba65040',
    },
    sha256: '95999a6a3e148e0fb81b7b612e938576adc3f2100eb6f87e2bf873f52ba65040', // of the copy's manifest.json
    sha256Of: "the copy's manifest.json",
    downloaded: '2026-12-01',
    credit: 'Contains Food Standards Agency data licensed under the Open Government Licence v3.0.',
    usedFor: ['town-centres.geojson'],
    use: 'counts of rated food businesses inside or within 50 m of each town centre (no names, ratings or ' +
      'points published)',
  },
  // L-2e (spec §4.6): Census 2021 main language per borough. Read on the ONS dataset page on 2 Dec 2026: "Main language
  // (detailed)", TS024, population type "All usual residents aged 3 years and over", area type "Lower tier local
  // authorities", released 29 November 2022, last updated 05 April 2023 (version history: 29 Nov 2022 original, 28 Mar
  // 2023 and 05 Apr 2023; v1 and v2 marked "Version superseded"); the page footer: "All content is available under the
  // Open Government Licence v3.0, except where otherwise stated". The ONS API gives the same CSV size (2,008,093 bytes).
  // Its "Does not apply" rows (-8) are residents under 3, outside the population type, so the build leaves them out.
  onsCensusMainLanguage: {
    title: 'Census 2021 — TS024 Main language (detailed), lower tier local authorities, England and Wales, version 3',
    publisher: 'Office for National Statistics',
    version: 'Census Day 21 Mar 2021; released 29 Nov 2022, version 3 updated 5 Apr 2023',
    page: 'https://www.ons.gov.uk/datasets/TS024/editions/2021/versions/3',
    url: 'https://download.ons.gov.uk/downloads/datasets/TS024/editions/2021/versions/3.csv',
    cacheFile: 'ONS/census-2021-ts024-v3.csv',
    bytes: 2_008_093,
    sha256: 'd8f0ce7cf4e25b59c90c7f9d1454d8aa158f4fa81e8314dd7ef2d308eada00b9',
    downloaded: '2026-12-02',
    credit: 'Source: Office for National Statistics, Census 2021 (TS024), licensed under the Open Government ' +
      'Licence v3.0.',
    usedFor: ['borough-languages.json'],
    use: 'main language of residents aged 3 and over in each borough (Neighbourhood lines, Compare two boroughs)',
  },
  // L-2h (owner, 4 Dec 2026: "Natural Earth yes"): the Europe view's country shapes. The one source of the map not
  // under the Open Government Licence: Natural Earth's terms (naturalearthdata.com/about/terms-of-use, read 4 Dec
  // 2026): "All versions of Natural Earth raster + vector map data found on this website are in the public domain";
  // credit optional, given anyway. The GitHub tag v5.1.2 of the publisher's repository, pinned by size and SHA-256.
  // Default (de facto) border view. The owner may swap it.
  naturalEarthCountries: {
    title: 'Natural Earth 1:50m Cultural Vectors — Admin 0 Countries',
    publisher: 'Natural Earth',
    version: 'version 5.1.2',
    page: 'https://www.naturalearthdata.com/downloads/50m-cultural-vectors/50m-admin-0-countries-2/',
    url: 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_50m_admin_0_countries.geojson',
    cacheFile: 'NaturalEarth/ne_50m_admin_0_countries-v5.1.2.geojson',
    bytes: 3_083_490,
    sha256: '3e458fc036ad0a66411f2c1e6cac49c5d7bfb81cb1123bc513b22511a2b7fdeb',
    downloaded: '2026-12-04',
    licence: 'Public domain — Natural Earth terms of use, https://www.naturalearthdata.com/about/terms-of-use/',
    credit: 'Made with Natural Earth.',
    usedFor: ['europe.json'],
    use: 'country shapes of the Europe view (L-2h)',
  },
};

/**
 * `europe.json` (L-2h spec §3, §8, §9): the Europe view. Rule, published in How we count: every country whose capital
 * lies west of Warsaw (21.0°E), and Poland. Natural Earth ADM0_A3 codes (not ISO_A3: Natural Earth gives France and
 * Norway ISO_A3 -99), the unit test checks europe.json holds exactly this list. Not drawn: Kosovo (Pristina
 * 21.17°E), Åland (Finnish), the Baltics, Finland, Belarus, Ukraine, Romania, Bulgaria, Greece, North Macedonia,
 * Turkey, Russia (so Kaliningrad is blank). Only polygon parts wholly inside `box` are kept: that drops the Azores,
 * Madeira, the Canaries, Svalbard and the French lands overseas without clipping (Norway's mainland reaches 31.1°E,
 * hence 32). The view is the kept parts' box plus `marginShare` on each side, `width` units wide, Web Mercator;
 * `simplify` is mapshaper's share of points kept (shared borders stay shared); coordinates rounded to `precision`.
 */
export const EUROPE = {
  countries: [
    'ISL', 'IRL', 'GBR', 'IMN', 'GGY', 'JEY', 'FRO', 'PRT', 'ESP', 'AND', 'FRA', 'MCO', 'BEL', 'NLD', 'LUX', 'DEU',
    'DNK', 'NOR', 'SWE', 'CHE', 'LIE', 'AUT', 'ITA', 'SMR', 'VAT', 'MLT', 'CZE', 'SVK', 'HUN', 'SVN', 'HRV', 'BIH',
    'SRB', 'MNE', 'ALB', 'POL',
  ],
  box: [-25, 34, 32, 72],
  marginShare: 0.03,
  width: 1000,
  simplify: '15%',
  precision: 0.1,
  maxBytes: 40_000,
};

/**
 * `borough-languages.json` (L-2e spec §4.6, Q-9 night default): per borough the residents aged 3 and over (the sum of
 * the 94 language categories), English, up to `shown` other main languages with at least `minResidents` (names as ONS
 * writes them after its group prefix, `South Asian language: Bengali (with Sylheti and Chatgaya)` → `Bengali (with
 * Sylheti and Chatgaya)`), and all the rest as one number. Categories that gather several languages under "Other" or
 * "Any other", or are not specified, are never shown by name (`aggregateCodes`, each named); they stay in the rest.
 */
export const BOROUGH_LANGUAGES = {
  englishCode: '1',
  /** "Does not apply": residents under 3, not in the population type. */
  outOfScopeCode: '-8',
  categoryCount: 95, // with "Does not apply"
  minResidents: 100,
  shown: 5,
  aggregateCodes: {
    '6': 'Gaelic (Not otherwise specified)',
    '33': 'Any other European language (EU)',
    '36': 'Any other Eastern European language (non EU)',
    '37': 'Northern European language (non EU): a group',
    '48': 'Any other West or Central Asian language',
    '61': 'Any other South Asian language',
    '64': 'All other Chinese: Chinese not given as Mandarin or Cantonese',
    '71': 'Any other East Asian language',
    '72': 'Oceanic or Australian language: a group',
    '73': 'North or South American language: a group',
    '75': 'Any other Caribbean Creole',
    '88': 'Any other Nigerian language',
    '89': 'Any other West African language',
    '90': 'Any other African language',
    '92': 'Any other sign language',
    '93': 'Any sign communication system',
    '94': 'Other language',
  },
};

/**
 * `borough-facts.json` (L-2c spec §3; Q-9 (a), night default: residents, rail per year with the
 * per-day average, the DCMS line where it applies). Keyed by GSS code (E09…), 33 rows.
 */
export const BOROUGH_FACTS = {
  residentsPeriod: 'mid-2025',
  // ORR Table 1595 `time_period` value used, and its length in days for the per-day average.
  railPeriodRow: 'Apr 2025 to Mar 2026',
  railPeriod: 'Apr 2025 – Mar 2026',
  railDays: 365,
  // DCMS Table 1a: the month column read (the newest in the file) and how each museum row is
  // placed in a borough. Only rows listed here count. A group total (`Museum group`) is listed only
  // when all its sites are in one borough and the file gives no site rows for it; otherwise its
  // London sites are listed one by one. Every other row of the sheet must be named in
  // `dcmsLeftOut` below with its reason, so no London site can drop out without anyone noticing:
  // the build stops on a row that is in neither list, and on a 'closed' row that has visits.
  // Matched on the museum name with any "[Note n]" removed.
  dcmsMonth: 'September 2026',
  dcmsSheet: 'Table_1a',
  dcmsMuseums: {
    'British Museum': 'E09000007', // Camden, Great Russell Street
    'Museum of the Home': 'E09000012', // Hackney, Kingsland Road
    'Horniman Museum (Excluding Visits To The Garden)': 'E09000023', // Lewisham, Forest Hill
    'IWM London': 'E09000028', // Southwark, Lambeth Road
    'HMS Belfast (IWM)': 'E09000028', // Southwark, The Queen's Walk
    'Churchill War Rooms (IWM)': 'E09000033', // Westminster, King Charles Street
    'National Gallery': 'E09000033', // Westminster, Trafalgar Square
    'NHM South Kensington': 'E09000020', // Kensington and Chelsea, Cromwell Road
    'Royal Museums Greenwich': 'E09000011', // Greenwich: all four sites (group row)
    'SMG Science Museum': 'E09000020', // Kensington and Chelsea, Exhibition Road
    'National Portrait Gallery': 'E09000033', // Westminster, St Martin's Place
    'Royal Armouries White Tower': 'E09000030', // Tower Hamlets, Tower of London
    "Sir John Soane's Museum": 'E09000007', // Camden, Lincoln's Inn Fields
    'Tate Britain': 'E09000033', // Westminster, Millbank
    'Tate Modern': 'E09000028', // Southwark, Bankside
    'V&A South Kensington': 'E09000020', // Kensington and Chelsea, Cromwell Road
    'Young V&A': 'E09000030', // Tower Hamlets, Bethnal Green
    'V&A East Museum': 'E09000025', // Newham, Stratford (East Bank)
    // Hackney: Here East, postcodes E20 3AX and E20 3BS, both admin district Hackney (E09000012,
    // LSOA Hackney 018A / 018D) in the ONS Postcode Directory (checked 30 Nov 2026).
    'V&A East Storehouse': 'E09000012',
    'Wallace Collection': 'E09000033', // Westminster, Manchester Square
  },
  // Rows of the sheet that are not placed in a borough, each with why. 'total' = a group or DCMS
  // total (its sites have rows of their own); 'outside London'; 'closed' = must have 0 visits.
  dcmsLeftOut: {
    'DCMS Total': 'total',
    'Imperial War Museum (IWM) Total': 'total',
    'IWM Duxford': 'outside London',
    'IWM North': 'outside London',
    'Natural History Museum (NHM) Total': 'total',
    'NHM Tring': 'outside London',
    'National Museums Liverpool (NML) Total': 'total',
    'NML World Museum': 'outside London',
    'NML Maritime Museum': 'outside London',
    'NML Museum of Liverpool': 'outside London',
    'NML International Slavery Museum': 'outside London',
    'NML Walker Art Gallery': 'outside London',
    'NML Lady Lever Art Gallery': 'outside London',
    'NML Sudley House': 'outside London',
    "NML Piermaster's House": 'outside London',
    'NML Dr Martin Luther King Jr Building': 'outside London',
    'NML Hartley Hut': 'outside London',
    'Science Museum Group (SMG) Total': 'total',
    'SMG National Science and Media Museum': 'outside London',
    'SMG National Railway Museum': 'outside London',
    'SMG Locomotion': 'outside London',
    'SMG Science and Industry Museum': 'outside London',
    'SMG Science and Innovation Park': 'outside London',
    'National Coal Mining Museum': 'outside London',
    'Royal Armouries Total': 'total',
    'Royal Armouries Leeds': 'outside London',
    'Royal Armouries Fort Nelson': 'outside London',
    'Tate Total': 'total',
    'Tate Liverpool': 'outside London',
    'Tate St Ives': 'outside London',
    'V&A Total': 'total',
    'V&A Blythe House': 'closed',
  },
};

/** OS OpenMap Local feature codes (FEATCODE) that tell merged layers apart. */
export const OPEN_MAP_LOCAL_CODES = {
  tidalWater: 15608, // TidalWater (SurfaceWater_Area is 15609)
  railwayTunnel: 15303, // RailwayTunnel (RailwayTrack is 15300–15302)
};

// ---------------------------------------------------------------------------
// Layer settings. Simplification is given in metres on the ground:
//   polygons — Visvalingam (keeps natural shapes), `simplifyMetres` = resolution;
//   lines    — Douglas–Peucker, `simplifyMetres` = the largest allowed shift.
// In MapLibre one screen pixel in London is about 95 m at zoom 9,
// 12 m at zoom 12, 3 m at zoom 14 and 1.5 m at zoom 15. The app's GeoJSON
// source simplifies further per zoom, so these values set the finest detail.

export const BOROUGHS = {
  simplifyMetres: 15,
  // The archive's copy is ONS BFE at full resolution, not simplified at all:
  // at z15–18 a 15 m line would run 10–40 px off the OS streets and buildings
  // (L-2 spec §3.3, the lead's "full detail").
  tiles: { band: 9 },
};

export const WATER = {
  // OS cuts the Thames, canals and rivers at every bridge and lock. Gaps up
  // to twice this width are closed (grow every shape by it, then shrink
  // back), so the river and the canals are continuous lines of water.
  closeGapsMetres: 20,
  // Then keep a water body from this size up (drops ponds).
  minAreaHectares: 2,
  // Per kind: the tidal Thames is the map's main landmark and keeps finer
  // banks; reservoirs and gravel pits at the edges need less.
  simplifyMetres: { tidal: 6, inland: 15 },
  // The archive's copy: the same merging, smaller bodies, finer banks
  // (L-2 spec §3.3). Coarser at low zooms through the tile tolerance.
  tiles: { band: 9, minAreaHectares: 0.5, simplifyMetres: { tidal: 2, inland: 3 } },
};

export const PARKS = {
  // OS Open Greenspace `function` values that count as a park.
  functions: ['Public Park Or Garden'],
  minAreaHectares: 2,
  // Parks from this size get a label point (the app decides which to show).
  labelMinAreaHectares: 20,
  simplifyMetres: 15,
  // The archive's copy (L-2 spec §3.3): `area_ha` to one decimal, and each
  // park from the first zoom its size allows: large parks from z9, parks of
  // 2 ha from z12, small squares and gardens from z14.
  tiles: {
    bands: [
      { minAreaHectares: 10, band: 9 },
      { minAreaHectares: 2, band: 12 },
      { minAreaHectares: 0.1, band: 14 },
    ],
    simplifyMetres: 2,
  },
};

export const ROADS = {
  // OS Open Roads `class` value → our `kind`.
  kinds: { 'Motorway': 'motorway', 'A Road': 'a', 'B Road': 'b' },
  // Slip roads add clutter at junctions and nothing to a schematic map.
  skipFormsOfWay: ['Slip Road'],
  simplifyMetres: 10,
};

export const RAIL = {
  // OS OpenMap Local RailwayTrack `CLASSIFICA` values we keep. Narrow gauge
  // lines are small heritage and miniature railways, not the network.
  trackClasses: ['Multi Track', 'Single Track'],
  simplifyMetres: 10,
  // The archive's copy (L-2 spec §3.3): `tracks` is carried (not styled yet,
  // O-15); tunnels have no `tracks`.
  tiles: {
    band: 9,
    tracks: { 'Multi Track': 'multi', 'Single Track': 'single' },
    simplifyMetres: 1,
  },
};

// ---------------------------------------------------------------------------
// L-2: the full basemap (L-2 spec §3). The GeoJSON layers above stay exactly
// as they are; the app draws them when the archive cannot be read.
//
// Every feature of a tile source carries a `band`: the first zoom at which it
// is in the tiles. It is used to cut the tiles and is not written into them.

/** All streets for the archive's `roads` source-layer, from OS Open Roads (L-2 spec §3.3). */
export const STREETS = {
  // OS Open Roads `function` → our `kind`. Any other value stops the build.
  kinds: {
    'Motorway': 'motorway',
    'A Road': 'a',
    'B Road': 'b',
    'Minor Road': 'minor',
    'Local Road': 'local',
    'Local Access Road': 'access',
    'Restricted Local Access Road': 'restricted',
    'Secondary Access Road': 'secondary',
  },
  // The band of each kind: main roads from z9 (t:336), B roads from z12,
  // "all streets" from z14 (t:336), "small streets" from z15 (t:1546).
  bands: {
    motorway: 9, a: 9, b: 12, minor: 14, local: 14, access: 15, restricted: 15, secondary: 15,
  },
  // Slip roads, whatever their kind, from z14 (L-1 left them out entirely).
  slipRoad: { formOfWay: 'Slip Road', band: 14 },
  tunnelStructure: 'Road In Tunnel',
  // L-2c (spec §2.3): links OS marks `formOfWay = 'Shared Use Carriageway'` ("altered for use
  // principally by pedestrians, but may also provide some access for certain types of vehicles")
  // get `shared: true`, written only when true. They are in the tiles from z14 whatever their
  // kind (most are Local Access Roads, otherwise z15), because the map draws their casing from z14.
  shared: {
    formOfWay: 'Shared Use Carriageway',
    band: 14,
    // The build's check (spec §2.3): count the shared links in the central 4×4 km (a box of
    // `centralBoxMetres` around `centralPoint`, Charing Cross); with fewer than
    // `minCentralLinks` the build stops, and the walks layer should keep only the Thames Path.
    centralPoint: [-0.1246, 51.5101],
    centralBoxMetres: 4000,
    minCentralLinks: 20,
    spotChecks: ['Carnaby Street', 'Neal Street', 'James Street', 'Leicester Square'],
  },
  // Douglas–Peucker on the joined lines, the z15 input; lower zooms are
  // simplified further by the tile tolerance.
  simplifyMetres: 1,
};

/** Buildings for the archive's `buildings` source-layer, from OS OpenMap Local (L-2 spec §3.3). */
export const BUILDINGS = {
  band: 15, // z15 only; MapLibre overzooms them to z18
  simplifyMetres: 1.5,
  // Worked and tiled per z10 tile ("block", 12 over the frame), so only one
  // block is ever in memory. A building is copied into every block it comes
  // this close to; the tile cutter clips it.
  blockZoom: 10,
  blockMarginMetres: 100,
};

/**
 * `stations.geojson` from OS OpenMap Local `RailwayStation` (L-2 spec §3.5), with mode, display
 * name and tier (L-2c spec §2.2). Every editorial list of the stations lives here.
 */
export const STATIONS = {
  // Two points with the same name this close become one (Bond Street, Tottenham Court Road…).
  mergeWithinMetres: 400,

  // --- Modes. OS `CLASSIFICA` (6 values in the frame, verified code list) → our modes. A class
  // that names two modes ("Railway Station And London Underground Station") gives both; a merged
  // pair gives the union. Any other OS value stops the build.
  osClassModes: {
    'Railway Station': ['rail'],
    'London Underground Station': ['underground'],
    'Light Rapid Transit Station': ['lrt'],
    'Railway Station And London Underground Station': ['rail', 'underground'],
    'Light Rapid Transit Station And Railway Station': ['lrt', 'rail'],
    'Light Rapid Transit Station And London Underground Station': ['lrt', 'underground'],
  },
  // OS "Light Rapid Transit" is DLR or tram. DfT NaPTAN tells them apart: the station takes the
  // mode of the nearest NaPTAN station (StopType MET) of these prefixes within `joinWithinMetres`;
  // with none in reach it stays `lrt` and the build lists it. 9400ZZAL (the cable car) is ignored.
  naptanLightRail: { '9400ZZDL': 'dlr', '9400ZZCR': 'tram' },
  // NaPTAN and OS positions of one station differ by a few tens of metres; never join further.
  joinWithinMetres: 250,

  // --- Symbol: what the map draws (spec §2.2). Two or more modes → `multi`; DLR and an unsplit
  // light-rail station share the outlined diamond (`lrt`); tram has the filled one.
  symbols: { rail: 'rail', underground: 'tube', dlr: 'lrt', lrt: 'lrt', tram: 'tram' },

  // --- Tier 1: the 13 London terminals (Q-4 (a), night default: the classic termini). OS name →
  // display name. The build stops if any OS name is not found exactly once.
  terminals: {
    'Cannon Street': 'Cannon Street',
    'Charing Cross': 'Charing Cross',
    'Euston': 'Euston',
    'Fenchurch Street': 'Fenchurch Street',
    "King's Cross": "King's Cross",
    'Liverpool Street': 'Liverpool Street',
    'London Bridge': 'London Bridge',
    'London Marylebone': 'Marylebone', // "London " dropped for display (spec §2.2, L2c-5)
    'Moorgate': 'Moorgate',
    'Paddington': 'Paddington',
    'St Pancras International': 'St Pancras International',
    'Victoria': 'Victoria',
    'Waterloo': 'Waterloo',
  },

  // --- Tier 2, any one of (spec §2.2):
  //   - two or more modes;
  //   - at least `orrMinEntriesExits` rail entries and exits a year (ORR Table 1410, 2025-26;
  //     34 London stations; National Rail, Elizabeth line, Overground; no Tube);
  //   - at least `naptanMinTubePlatforms` active Tube platforms in NaPTAN (41 stations): a fact about
  //     the station's size, NOT a count of people (named so in "How we count").
  orrMinEntriesExits: 10_000_000,
  naptanMinTubePlatforms: 4,
  naptanTubePrefix: '9400ZZLU',

  // ORR Table 1410 has names and codes (TLC, NLC) but no positions (spec §2.2 assumed a position
  // join; Table 6329, which has them, is a separate ODS on another page). So ORR rows join OS
  // stations with a rail mode by name, compared after `orrNameKey` (lib/station-tiers.mjs): case,
  // apostrophes and full stops ignored, "&" = "and", a "London " prefix and a "(London)" suffix
  // dropped on both sides. ORR names that still differ are mapped here (ORR name → OS name); an
  // alias may name an OS station of any mode, for an Elizabeth line station OS has no separate
  // point for. The build stops if an ORR London station at or above the threshold finds no OS
  // station, or more than one.
  orrNameAliases: {
    'Custom House': 'Custom House for ExCel', // OS name
    // OS has no Elizabeth line point at Canary Wharf; its one "Canary Wharf" (DLR and Tube, about
    // 300 m from the Elizabeth line station) takes the ORR count. It is tier 2 by its modes anyway.
    'Canary Wharf': 'Canary Wharf',
  },

  // --- Display names (spec §2.2, L2c-5). OS adds the Tube line to some names ("Edgware Road
  // Bakerloo Line"); these suffixes are stripped. Only these words: "Acton Main Line" is a name.
  lineSuffixes: [
    'Bakerloo Line', 'Central Line', 'Circle Line', 'District Line', 'Hammersmith & City Line',
    'Jubilee Line', 'Metropolitan Line', 'Northern Line', 'Piccadilly Line', 'Victoria Line',
    'Waterloo & City Line',
  ],

  // --- Complexes (spec §2.2): one label at z12–13 for the whole group, written on the `lead`
  // station as `complex` with `complexLead: true`; the other members carry `complex` only, so the
  // app can hide their labels below z14. Every member must be found exactly once.
  complexes: [
    { label: "King's Cross St Pancras", lead: "King's Cross St Pancras",
      members: ["King's Cross", 'St Pancras International', "King's Cross St Pancras"] },
    { label: 'Bank / Monument', lead: 'Bank', members: ['Bank', 'Monument'] },
    { label: 'Waterloo', lead: 'Waterloo', members: ['Waterloo', 'Waterloo East'] },
  ],
};

/** `water-labels.geojson` from OS OpenMap Local `NamedPlace` (L-2 spec §3.5, §3.11). */
export const WATER_LABELS = {
  classification: 'Hydrography', // rivers and canals; populated places are left out (№7)
  // Points with the same name this close become one, keeping the lowest OS id.
  mergeWithinMetres: 1000,
  // OS `FONTHEIGHT` → our `size`. Any other value stops the build.
  sizes: { Small: 'small', Medium: 'medium', Large: 'large' },
  // "Few and quiet" (decision 11). Every label gets `minzoom`, the first zoom it is drawn at:
  //   - the main rivers and canals (OS size Large and a name with one of `riverWords`: River Thames,
  //     Grand Union Canal, River Lee Navigation…) from z12; every other name (brooks, ditches, lakes,
  //     reservoirs, docks, the small side channels) from z14. OS marks many brooks Large too, so the
  //     size alone cannot tell them apart;
  //   - a name is never drawn twice on one screen of `screenPixels`, the reference map of the view
  //     budgets (ARCHIVE.viewSize): zoom by zoom, a name's next label joins only once it lies a whole
  //     screen width or height from each label of that name already drawn, taking labels from the
  //     middle of the map outwards. By z17 every label has joined (same-name labels are > 1 km apart).
  // PROPOSED (needs owner), O-54: the TZ has no water names; the lead's decision 11 gives "from z12".
  earliestZoom: { riverOrCanal: 12, other: 14 },
  riverWords: ['River', 'Canal', 'Navigation'],
  screenPixels: [1600, 984],
  lastZoom: 18, // the map's deepest zoom (t:1539)
};

/**
 * `area-labels.geojson`: OS area names (Soho, Mayfair, Bloomsbury…) from OpenMap Local
 * `NamedPlace` (L-2c spec §2.1; Q-5 (a), night default: OS names only, no hand-added names).
 */
export const AREA_LABELS = {
  classification: 'Populated Place',
  // OS `FONTHEIGHT` within Populated Place (counted in the frame, 30 Nov 2026): Medium (1 298
  // points) are the districts and neighbourhoods (Soho, Mayfair, Brixton, Peckham); Small (2 272)
  // are farms, cottages, lodges and hamlets ("Heath Farm", "The Old Rectory"); Large (45) are the
  // towns outside London and three admin names in capitals (LONDON, CITY OF LONDON, CITY OF
  // WESTMINSTER), which the borough names already give. Only Medium is kept.
  fontHeights: ['Medium'],
  // Points with the same name this close become one, keeping the lowest OS id (as water names).
  mergeWithinMetres: 1000,
  // First zoom: from z12, and a name never twice on one 1600×984 screen (lib/label-zooms.mjs).
  // The map draws area names at z12–14 only (spec §2.1), so a label whose first zoom would be
  // after `lastDrawnZoom` is left out of the file.
  earliestZoom: 12,
  lastDrawnZoom: 14,
  screenPixels: [1600, 984],
  lastZoom: 18,
};

/**
 * Bridges over tidal water for the archive's `bridges` source-layer (L-2c spec §2.4, "Bridge decks,
 * always drawn"): the parts of OS road links (not in tunnels) and OS surface railway track that lie
 * over the tidal Thames, its creeks and docks, after the water's gaps at bridges are closed
 * (WATER.closeGapsMetres). Footbridges have no OS link and are not here.
 */
export const BRIDGES = {
  band: 13, // in the tiles from z13 (spec §2.4)
  // A piece over water shorter than this is a road touching the bank, not a crossing.
  minLengthMetres: 25,
  // A crossing runs across the water: its ends are at least this share of its length apart
  // (straightness), which drops pieces that follow a bank inside the water outline.
  minStraightness: 0.8,
  // Road kinds (STREETS.kinds values) drawn as decks: every kind except the small access roads.
  roadKinds: ['motorway', 'a', 'b', 'minor', 'local'],
  // A road whose name has one of these words is not a deck even when OS does not mark it as in a
  // tunnel: OS Open Roads 2026-10 has "The Silvertown Tunnels" without `Road In Tunnel`.
  tunnelNameWords: ['Tunnel', 'Tunnels'],
};

/**
 * The walks layer (L-2c spec §2.3; Q-6 (a), night default: on by default, "Where you can walk, not
 * how many people do."): the Thames Path National Trail from Natural England (CONTEXT_SOURCES
 * naturalEnglandTrails) as published, clipped to the frame. The shared-use streets are a flag on
 * the archive's roads (STREETS.shared), not part of this layer.
 */
export const WALKS = {
  trailName: 'Thames Path', // the feature's `Name`; the build stops if it is missing
  kind: 'thames-path',
  band: 12, // in the tiles from z12 (spec §2.3, §5.1)
  // The check of spec §2.3: how far the path's vertices lie from the OS tidal Thames edge (the
  // archive's water, gaps at bridges closed). The share within `nearRiverMetres` is printed and
  // written to the review list with every stretch further away; the map draws the line to z15 when
  // at least `drawToZ15Share` of the vertices along the river are that close, else only to z14.
  // "Along the river" = vertices within `alongRiverMetres` of the water: further away the path
  // leaves the river on purpose (Greenwich peninsula streets, the Isle of Dogs detours).
  nearRiverMetres: 30,
  alongRiverMetres: 150,
  drawToZ15Share: 0.9,
  // The same share is also printed for the centre alone (Vauxhall Bridge to Tower Bridge), where
  // the landmarks are; the recommendation uses the whole frame.
  centralBox: [-0.13, 51.48, -0.07, 51.515],
};

/**
 * Places to know (L-2c spec §2.4; Q-7 (a), night default: the curated list, DRAFT for owner
 * review). The rows live in scripts/geo/sights/sights.csv; every position comes from the source a
 * row cites (layers/sights.mjs), and the build stops if a cited entry is missing, its register name
 * differs from the row's `register_name`, or its grade differs from the row's reason.
 */
export const SIGHTS = {
  csv: fileURLToPath(new URL('./sights/sights.csv', import.meta.url)),
  kinds: ['museum', 'theatre', 'bridge', 'park', 'market'],
  tiers: ['A', 'B'],
  // Inclusion reasons a row may give. Each is external and checkable: the DCMS list (the museum
  // visits table, CONTEXT_SOURCES dcmsMuseumVisits), a Historic England grade (checked against the
  // register by the build), Schedule 1 of The Royal Parks and Other Open Spaces Regulations 1997
  // (SI 1997/1639, legislation.gov.uk, read 30 Nov 2026), a Thames crossing, or a working theatre.
  reasons: [
    'DCMS-sponsored',
    'Listed Grade I', 'Listed Grade II*', 'Listed Grade II',
    'Registered park Grade I', 'Registered park Grade II*',
    'Royal Park',
    'Thames crossing',
    'Operating theatre (not listed)',
  ],
  // OS OpenMap Local ImportantBuilding classes a row's `oml-ib:` name is looked up in.
  importantBuildingClasses: ['Museum', 'Art Gallery'],
  // An `oml-ib:` name may have several OS outlines (wings): the mark is on the largest, and the
  // build stops if any other outline of that name lies further than this from it (two places).
  importantBuildingSpreadMetres: 500,
  // Hand rows carry their own lon, lat: each must say in `note` how it was placed on OS data.
  // Two marks closer than this are listed for review (not an error: Covent Garden is dense).
  reviewCloserThanMetres: 40,
};

/**
 * `town-centres.geojson` (L-2d spec §3.3): the GLA boundaries with counts of food businesses from the FSA register.
 * Counts are made on the full-detail polygons; the published outlines are simplified `simplifyMetres`.
 */
export const TOWN_CENTRES = {
  simplifyMetres: 5,
  precision: 0.00001,
  // A register row counts when it lies inside a boundary or within this distance of its edge (register geocodes
  // often sit on the road or the opposite frontage).
  nearMetres: 50,
  // Register positions holding more than this many counted rows are listed for a person to check (virtual offices,
  // big concession stores).
  clusterRows: 20,
  // Centres with fewer counted rows than this are listed too (the map compares nothing under 24 a side).
  fewRows: 24,
  // GLA `classification` → our `kind`. Any other value stops the build.
  kinds: {
    'International': 'International',
    'Metropolitan': 'Metropolitan',
    'Major': 'Major',
    'District': 'District',
    'District Centre': 'District',
    'Local Centre': 'Local Centre',
    'CAZ retail cluster': 'CAZ retail cluster',
    'Unclassified': 'Unclassified',
  },
  // FSA `BusinessType` → our group. Every other type is not counted.
  groups: {
    'Restaurant/Cafe/Canteen': 'eat',
    'Takeaway/sandwich shop': 'eat',
    'Pub/bar/nightclub': 'drink',
    'Retailers - other': 'shop',
    'Retailers - supermarkets/hypermarkets': 'shop',
    'Hotel/bed & breakfast/guest house': 'stay',
  },
  // FSA `RatingValue`s that count: rated or exempt. `AwaitingInspection` and `AwaitingPublication` do not.
  rated: ['0', '1', '2', '3', '4', '5', 'Exempt'],
  // Exactly this many centres, names and boroughs, or the build stops.
  expected: { features: 234, boroughs: 33 },
  authorities: 33,
  // The datum check: the median distance from boundary vertices to the nearest OS A- or B-road line must be at most
  // this (41.3 m measured with the datum shift; about 71 m without it).
  datumCheckMaxMedianMetres: 50,
  // The boundaries' last update on the GLA page, and the register copy's date, for the manifest (the app shows both).
  boundariesUpdated: '2025-12-23',
  registerCopy: '2026-12-01',
};

/** The archive's vector tiles (L-2 spec §3.3–§3.4). */
export const TILES = {
  minZoom: 9,
  maxZoom: 15,
  extent: 4096,
  buffer: 64,
  // geojson-vt simplification below maxZoom, in tile units (3 of 4096 ≈ 0.4 px).
  tolerance: 3,
  // Coordinates of the tile sources: 1e-6° ≈ 0.1 m, finer than one tile unit
  // at z15 (≈ 0.19 m).
  sourcePrecision: 0.000001,
  // The source-layers, in the order every tile holds them, with their
  // properties and TileJSON field types. A property is written only when it
  // has a value: no "" names, no `tunnel: false`, no `tracks` on tunnels.
  layers: {
    // L-2d (spec §2.2): `len`, whole metres, only on shared-use lines.
    roads: { kind: 'String', name: 'String', tunnel: 'Boolean', shared: 'Boolean', len: 'Number' },
    buildings: {},
    rail: { kind: 'String', tracks: 'String' },
    water: { kind: 'String' },
    parks: { area_ha: 'Number' },
    boroughs: { code: 'String' },
    // L-2c: bridge decks over tidal water, z13–15 (spec §2.4); `kind` road or rail.
    bridges: { kind: 'String' },
    // L-2c: the Thames Path, z12–15 (spec §2.3); `kind` "thames-path", `name` "Thames Path".
    walks: { kind: 'String', name: 'String' },
  },
};

/** The archive file, its metadata and the budgets of its check (L-2 spec §3.4, §3.6, §3.13). */
export const ARCHIVE = {
  name: 'London Through AI Eyes basemap',
  // Published as london-<first 8 hex digits of its SHA-256>.pmtiles, so a new
  // build is a new name and no cache serves a stale archive.
  filePrefix: 'london-',
  centreZoom: 10, // the header's centre: the middle of londonBounds
  // Budgets in bytes, decimal (1 KB = 1000 B), as the build prints them.
  budgets: {
    lowZooms: 5_000_000, // z9–13 together (t:342, t:1564)
    view: 400_000, // the first view and every view below (t:1564)
    tile: 128_000, // the largest tile (L-2 spec §1.5)
    archive: 60_000_000, // a sanity cap (the TZ guessed 60–90 MB)
  },
  lowZoomsMax: 13,
  // The first view: the z9 tiles that cover londonBounds ("Whole London" at a
  // 1600×984 map is z9.6), with the label files the tiled map loads at start.
  startZoom: 9,
  startFiles: ['manifest.json', 'borough-labels.geojson', 'park-labels.geojson',
    'water-labels.geojson', 'stations.geojson'],
  // More views at a 1600×984 map, each as a page opened directly at it: the
  // header, metadata, directories and start files count too.
  viewSize: [1600, 984],
  views: [
    { name: 'Trafalgar Square', centre: [-0.128, 51.508], zoom: 12 },
    { name: 'Trafalgar Square', centre: [-0.128, 51.508], zoom: 14 },
    { name: 'Trafalgar Square', centre: [-0.128, 51.508], zoom: 15 },
    { name: 'Seven Kings (densest buildings)', centre: [0.192, 51.58], zoom: 15 },
  ],
};
