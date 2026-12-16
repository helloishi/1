// Web Mercator tile coordinates (the XYZ scheme of MapLibre and PMTiles): which tiles cover a box
// or a map view. To cut the tiles, split buildings into blocks and check views (L-2 spec §3.6).

const TILE_PIXELS = 512; // MapLibre draws vector tiles at 512 px

/** Column of the tile that holds `lng` at zoom `z`. */
export function tileX(lng, z) {
  return Math.floor(((lng + 180) / 360) * 2 ** z);
}

/** Row of the tile that holds `lat` at zoom `z` (rows count from the north). */
export function tileY(lat, z) {
  const radians = (lat * Math.PI) / 180;
  const mercator = Math.log(Math.tan(radians) + 1 / Math.cos(radians));
  return Math.floor(((1 - mercator / Math.PI) / 2) * 2 ** z);
}

/**
 * The tiles of zoom `z` that cover a box.
 *
 * @param {number[]} bbox  [west, south, east, north]
 * @returns {{ z: number, x0: number, x1: number, y0: number, y1: number }} inclusive ranges
 */
export function tileRange([west, south, east, north], z) {
  return { z, x0: tileX(west, z), x1: tileX(east, z), y0: tileY(north, z), y1: tileY(south, z) };
}

/** The tiles of zoom `z` inside a tile of a lower zoom (a "block"). */
export function descendantRange(block, z) {
  const scale = 2 ** (z - block.z);
  return {
    z,
    x0: block.x * scale,
    x1: (block.x + 1) * scale - 1,
    y0: block.y * scale,
    y1: (block.y + 1) * scale - 1,
  };
}

/** The tiles both ranges hold (same zoom), or null when they do not meet. */
export function intersectRanges(a, b) {
  const range = {
    z: a.z,
    x0: Math.max(a.x0, b.x0),
    x1: Math.min(a.x1, b.x1),
    y0: Math.max(a.y0, b.y0),
    y1: Math.min(a.y1, b.y1),
  };
  return range.x0 <= range.x1 && range.y0 <= range.y1 ? range : null;
}

/** Every tile of a range, row by row: [x, y]. */
export function* tilesOf(range) {
  for (let y = range.y0; y <= range.y1; y++) {
    for (let x = range.x0; x <= range.x1; x++) yield [x, y];
  }
}

/** The WGS84 box of one tile: [west, south, east, north]. */
export function tileBounds(z, x, y) {
  const lngOf = (column) => (column / 2 ** z) * 360 - 180;
  const latOf = (row) => {
    const n = Math.PI * (1 - (2 * row) / 2 ** z);
    return (Math.atan(Math.sinh(n)) * 180) / Math.PI;
  };
  return [lngOf(x), latOf(y + 1), lngOf(x + 1), latOf(y)];
}

/**
 * The tiles MapLibre requests for a map of `width` × `height` pixels centred on `centre` at a
 * (possibly fractional) `zoom`: 512 px tiles of the zoom below.
 *
 * @param {number[]} centre  [lng, lat]
 */
export function viewRange([lng, lat], zoom, [width, height]) {
  const z = Math.floor(zoom);
  const scale = 2 ** (zoom - z);
  const worldPixels = TILE_PIXELS * 2 ** z;
  const sin = Math.sin((lat * Math.PI) / 180);
  const centreX = ((lng + 180) / 360) * worldPixels;
  const centreY = (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * worldPixels;
  const halfWidth = width / 2 / scale;
  const halfHeight = height / 2 / scale;
  return {
    z,
    x0: Math.floor((centreX - halfWidth) / TILE_PIXELS),
    x1: Math.floor((centreX + halfWidth) / TILE_PIXELS),
    y0: Math.floor((centreY - halfHeight) / TILE_PIXELS),
    y1: Math.floor((centreY + halfHeight) / TILE_PIXELS),
  };
}
