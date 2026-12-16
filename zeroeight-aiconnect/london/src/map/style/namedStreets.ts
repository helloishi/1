// Streets AI names (L-2e spec §4.9): while the row is on, the base map's street lines and names keep their look where
// the street is named in the answers (in --ink) and fade elsewhere. Same widths; no thickness by count. The original
// paint values are kept and put back when the row goes off, the drawer closes or the style is rebuilt.
// The layer ids and the ink come from the map chunk (MapScene: basemap.ts, tokens.ts), so this lazy code does not
// split the map's own style modules into a shared chunk.
import type { ExpressionSpecification, MapLibreMap } from 'maplibre-gl';

/** How far an unnamed street fades. PROPOSED L-2e. */
export const UNNAMED_STREET_OPACITY = 0.25;

/** The street line layers and the street name layers to act on (basemap.ts STREET_LINE_LAYERS, STREET_LABEL_LAYERS). */
export interface StreetLayers {
  lines: readonly string[];
  labels: readonly string[];
}

type PaintProperty = 'line-opacity' | 'line-color' | 'text-opacity' | 'text-color';

/** A paint value as read back from the style. */
type PaintValue = ExpressionSpecification | number | string | undefined;

/** layer id → property → the value the style had before (undefined = its default). */
type Saved = Map<string, Map<PaintProperty, PaintValue>>;

const saved = new WeakMap<MapLibreMap, Saved>();

/** Fades every street line and name but those in `names`, which turn `ink`. */
export function applyNamedStreets(
  map: MapLibreMap,
  names: readonly string[],
  ink: string,
  layers: StreetLayers,
): void {
  const named: ExpressionSpecification = ['in', ['get', 'name'], ['literal', [...names]]];
  for (const id of layers.lines) {
    if (map.getLayer(id) === undefined) continue;
    const opacity = asOpacity(original(map, id, 'line-opacity'));
    const color = original(map, id, 'line-color');
    map.setPaintProperty(id, 'line-opacity', [
      'case',
      named,
      opacity,
      ['*', opacity, UNNAMED_STREET_OPACITY],
    ]);
    if (color !== undefined) map.setPaintProperty(id, 'line-color', ['case', named, ink, color]);
  }
  for (const id of layers.labels) {
    if (map.getLayer(id) === undefined) continue;
    const opacity = asOpacity(original(map, id, 'text-opacity'));
    const color = original(map, id, 'text-color');
    map.setPaintProperty(id, 'text-opacity', [
      'case',
      named,
      opacity,
      ['*', opacity, UNNAMED_STREET_OPACITY],
    ]);
    if (color !== undefined) map.setPaintProperty(id, 'text-color', ['case', named, ink, color]);
  }
}

/** An opacity as read back: a number or an expression; absent means the default, 1. */
function asOpacity(
  value: ExpressionSpecification | number | string | undefined,
): ExpressionSpecification | number {
  return value === undefined || typeof value === 'string' ? 1 : value;
}

/** Puts every changed paint value back. */
export function restoreNamedStreets(map: MapLibreMap): void {
  const layers = saved.get(map);
  if (layers === undefined) return;
  for (const [id, values] of layers) {
    if (map.getLayer(id) === undefined) continue;
    for (const [property, value] of values) {
      if (property === 'line-opacity' || property === 'text-opacity') {
        map.setPaintProperty(id, property, value as ExpressionSpecification | number | undefined);
      } else {
        map.setPaintProperty(id, property, value as ExpressionSpecification | string | undefined);
      }
    }
  }
  saved.delete(map);
}

/** After a style rebuild the saved values belong to the old style: forget them. */
export function forgetNamedStreets(map: MapLibreMap): void {
  saved.delete(map);
}

/** The value before our first change, saved once per layer and property. */
function original(map: MapLibreMap, id: string, property: PaintProperty): PaintValue {
  let layers = saved.get(map);
  if (layers === undefined) {
    layers = new Map();
    saved.set(map, layers);
  }
  let values = layers.get(id);
  if (values === undefined) {
    values = new Map();
    layers.set(id, values);
  }
  // Our styles use plain values and expressions only, never legacy stop functions.
  if (!values.has(property)) values.set(property, map.getPaintProperty(id, property) as PaintValue);
  return values.get(property);
}
