// Night view (L-2e §4.8): follows the URL's `night` and switches the base map's theme. A page opened with `night=1` is
// already drawn at night by createMap, so a day map does nothing here. The switch sets the theme first, then rebuilds
// the style from the theme's tokens (createMap's basemapStyle): a full rebuild, not a diff, so the landmark, ring,
// station, area, Places to know, town centre and Streets AI names layers add themselves again on `style.load` (as after
// a lost WebGL context) in the new theme's colours. Never automatic: not by the clock, not by prefers-color-scheme.
// In the map chunk itself (a few hundred bytes): a lazy module that imports createMap would split the map chunk.
import type { MapLibreMap } from 'maplibre-gl';
import { useEffect } from 'react';
import { useUrlState } from '../state/useUrlState';
import type { BasemapChoice } from './archive';
import { basemapStyle } from './createMap';
import type { GeoFrame } from './frame';
import { getMapTheme, readMapTokens, setMapTheme, type MapTheme } from './style/tokens';

export function useMapTheme(map: MapLibreMap, frame: GeoFrame, choice: BasemapChoice): void {
  const { night } = useUrlState();

  useEffect(() => {
    switchMapTheme(map, frame, choice, night ? 'night' : 'day');
  }, [map, frame, choice, night]);
}

/** Rebuilds the style in `theme`; nothing when the map is in it already. Also used for the exports' day picture. */
export function switchMapTheme(
  map: MapLibreMap,
  frame: GeoFrame,
  choice: BasemapChoice,
  theme: MapTheme,
): void {
  if (getMapTheme() === theme) return;
  setMapTheme(theme);
  map.setStyle(basemapStyle(choice, readMapTokens(theme), frame.maxBounds), { diff: false });
}
