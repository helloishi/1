// What the pointer and the camera do on a ready map, for as long as it is mounted: hover (cursor and tooltip),
// clicks (select a landmark, open a group) and writing `view` after the user's moves (spec §6.5).
import type { MapLibreMap } from 'maplibre-gl';
import { useEffect } from 'react';
import type { Camera } from './interactions/camera';
import { followHover } from './interactions/hover';
import { followClicks } from './interactions/select';
import { syncViewToUrl } from './interactions/viewSync';
import type { Pointer } from './usePointedLandmark';

export function useMapInteractions(map: MapLibreMap, camera: Camera, pointer: Pointer): void {
  useEffect(() => followHover(map, pointer), [map, pointer]);
  useEffect(() => followClicks(map, camera), [map, camera]);
  useEffect(() => syncViewToUrl(map), [map]);
}
