// Keeps an overlay element on a map coordinate as the camera moves. The screen position goes into the CSS custom
// properties --x and --y through the CSSOM, never a style attribute (spec §9.3; lib/cssVar.ts).
import type { MapLibreMap } from 'maplibre-gl';
import { useCallback, type RefCallback } from 'react';
import type { LngLat } from '../lib/coordinates';
import { px, setCssVar } from '../lib/cssVar';

/** A callback ref for the overlay element. */
export function useMapAnchor(map: MapLibreMap, position: LngLat): RefCallback<HTMLElement> {
  return useCallback(
    (element: HTMLElement | null) => {
      if (element === null) return;
      const place = (): void => {
        const point = map.project(position);
        setCssVar(element, '--x', px(point.x));
        setCssVar(element, '--y', px(point.y));
      };
      place();
      map.on('move', place);
      return () => {
        map.off('move', place);
      };
    },
    [map, position],
  );
}
