// MapLibre's metric scale bar, placed in our own controls instead of MapLibre's corner containers, so it sits with
// the north mark and the attribution (t:340; spec §6.6). It updates itself as the map moves.
import { ScaleControl, type MapLibreMap } from 'maplibre-gl';
import { useCallback, type RefCallback } from 'react';

/** The bar's widest size, MapLibre's default, stated here because MapControls.module.css `.scale` keeps that room. */
const SCALE_MAX_WIDTH_PX = 100;

/** A callback ref for the element the scale bar goes into. */
export function useScaleBar(map: MapLibreMap): RefCallback<HTMLElement> {
  return useCallback(
    (slot: HTMLElement | null) => {
      if (slot === null) return;
      const scale = new ScaleControl({ unit: 'metric', maxWidth: SCALE_MAX_WIDTH_PX });
      slot.append(scale.onAdd(map));
      return () => {
        scale.onRemove();
      };
    },
    [map],
  );
}
