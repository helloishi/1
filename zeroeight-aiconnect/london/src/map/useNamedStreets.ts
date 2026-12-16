// Applies Streets AI names to the map (L-2e spec §4.9): while the row is on and the open landmark's answers have been
// matched, named streets keep full strength in --ink and every other street fades; off, on drawer close and on unmount
// the original paint comes back. A rebuilt style (style.load) gets it again.
import type { MapLibreMap } from 'maplibre-gl';
import { useEffect } from 'react';
import {
  applyNamedStreets,
  forgetNamedStreets,
  restoreNamedStreets,
  type StreetLayers,
} from './style/namedStreets';

/**
 * `names` undefined: nothing to show yet (or the row is off): the map stays as it is. `ink`: a function, so a theme
 * change (style.load) reads the colour again.
 */
export function useNamedStreets(
  map: MapLibreMap,
  names: readonly string[] | undefined,
  layers: StreetLayers,
  ink: () => string,
): void {
  const key = names?.join('\n');

  useEffect(() => {
    if (key === undefined) return;
    const list = key === '' ? [] : key.split('\n');
    const apply = (): void => {
      applyNamedStreets(map, list, ink(), layers);
    };
    const rebuilt = (): void => {
      forgetNamedStreets(map);
      apply();
    };
    apply();
    map.on('style.load', rebuilt);
    return () => {
      map.off('style.load', rebuilt);
      restoreNamedStreets(map);
    };
  }, [map, key, layers, ink]);
}
