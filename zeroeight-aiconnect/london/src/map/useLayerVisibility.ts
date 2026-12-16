// Shows and hides the layers of each Display toggle as `layers` says (L-2 spec §2.8; t:250-251, t:306): on every URL
// change and after every `style.load` (a style rebuilt after a lost WebGL context). Layout visibility only; a layer the
// active renderer lacks is skipped. Hidden layers return no features, so hover, clicks and the focus list follow.
import type { MapLibreMap } from 'maplibre-gl';
import { useEffect } from 'react';
import type { LayerToken } from '../state/layers';
import { useUrlState } from '../state/useUrlState';
import { TOGGLED_LAYERS, visibilityFor } from './style/layerGroups';

export function useLayerVisibility(map: MapLibreMap): void {
  const { layers } = useUrlState();

  useEffect(() => {
    const apply = (): void => {
      applyVisibility(map, layers);
    };
    apply();
    map.on('style.load', apply);
    return () => {
      map.off('style.load', apply);
    };
  }, [map, layers]);
}

/**
 * Sets each toggled layer's visibility where it differs. Layers added later (the landmarks and rings, the simple map's
 * roads-b) get theirs as they are added (withVisibility), so nothing waits for the next URL change.
 */
function applyVisibility(map: MapLibreMap, layersOn: readonly LayerToken[]): void {
  for (const id of TOGGLED_LAYERS) {
    if (map.getLayer(id) === undefined) continue;
    const visibility = visibilityFor(id, layersOn);
    const current = map.getLayoutProperty(id, 'visibility') ?? 'visible';
    if (current !== visibility) map.setLayoutProperty(id, 'visibility', visibility);
  }
}
