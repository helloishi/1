// The exports' picture of the map (L-2e §4.10): while the map is ready it tells features/share/shareStore how to take
// one. The picture code is a lazy chunk (snapshot.ts) loaded on the first export; what it needs from this chunk (the
// theme switch, the credits of what is drawn) is handed to it, so it imports no map code and the map chunk stays whole.
import type { MapLibreMap } from 'maplibre-gl';
import { useEffect } from 'react';
import { provideMapPicture } from '../features/share/shareStore';
import { getUrlState } from '../state/urlState';
import type { BasemapChoice } from './archive';
import { creditLines } from './creditLines';
import type { GeoFrame } from './frame';
import { getMapTheme } from './style/tokens';
import { switchMapTheme } from './useMapTheme';

export function useMapPicture(map: MapLibreMap, frame: GeoFrame, choice: BasemapChoice): void {
  useEffect(
    () =>
      provideMapPicture(async (position, aspect) => {
        const { snapshotAround } = await import('./snapshot');
        return snapshotAround(
          map,
          {
            theme: getMapTheme(),
            setTheme: (theme) => {
              switchMapTheme(map, frame, choice, theme);
            },
            extraCredits: () =>
              creditLines(getUrlState().layers, choice.kind === 'tiled', map.getZoom()).extra,
          },
          position,
          aspect,
        );
      }),
    [map, frame, choice],
  );
}
