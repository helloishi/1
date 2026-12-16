// Reads the layers of a Mapbox Vector Tile without decoding its geometry: name, version, extent,
// feature count and encoded size of each, for the archive check (L-2 spec §3.4 "MVT version 2").
// Format: github.com/mapbox/vector-tile-spec/tree/master/2.1 (Tile.layers = 3; Layer fields below).

import { PbfReader } from 'pbf';

const TILE_LAYERS = 3;
const LAYER_NAME = 1;
const LAYER_FEATURES = 2;
const LAYER_EXTENT = 5;
const LAYER_VERSION = 15;
const LAYER_TAG_BYTES = 1; // the tag of field 3 with wire type 2 is one byte (0x1A)

/**
 * @param {Uint8Array} bytes  an uncompressed tile
 * @returns {Array<{ name: string, version: number, extent: number, features: number,
 *   bytes: number }>} in the order the tile holds them; `bytes` with the layer's tag and length,
 *   so they add up to the tile's size when the tile holds nothing but layers
 */
export function readLayers(bytes) {
  const layers = [];
  new PbfReader(bytes).readFields((field, result, pbf) => {
    if (field !== TILE_LAYERS) return; // anything else is skipped
    const start = pbf.pos - LAYER_TAG_BYTES;
    // The spec's defaults: version 1, extent 4096.
    const empty = { name: '', version: 1, extent: 4096, features: 0 };
    const layer = pbf.readMessage(readLayerField, empty);
    result.push({ ...layer, bytes: pbf.pos - start });
  }, layers);
  return layers;
}

function readLayerField(field, layer, pbf) {
  if (field === LAYER_NAME) layer.name = pbf.readString();
  else if (field === LAYER_VERSION) layer.version = pbf.readVarint();
  else if (field === LAYER_EXTENT) layer.extent = pbf.readVarint();
  else if (field === LAYER_FEATURES) layer.features++; // left unread: the reader skips it
}
