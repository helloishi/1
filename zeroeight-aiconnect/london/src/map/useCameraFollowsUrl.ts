// Moves the camera when the URL changes: Back/Forward, a landmark chosen anywhere (map, search, focus list), a
// neighbourhood chosen, the full reset (interactions/urlCamera.ts; spec §6.5, §4.4).
import type { MapLibreMap } from 'maplibre-gl';
import { useEffect } from 'react';
import { useBusinessPlaces } from '../api/queries';
import { subscribeUrl } from '../state/urlState';
import type { Camera } from './interactions/camera';
import { urlCameraMove } from './interactions/urlCamera';
import { useLandmarkPlacement } from './useLandmarkPlacement';

export function useCameraFollowsUrl(map: MapLibreMap, camera: Camera): void {
  const onMap = useLandmarkPlacement()?.onMap;
  const businesses = useBusinessPlaces().data;

  useEffect(
    () =>
      subscribeUrl((change) => {
        const now = { zoom: map.getZoom(), showsWholeLondon: camera.showsWholeLondon() };
        const landmarksOf = (placeId: number) =>
          businesses?.find((business) => business.id === placeId)?.landmarkIds;
        const move = urlCameraMove(change, onMap, now, landmarksOf);
        if (move !== undefined) camera.go(move.target, move.options);
      }),
    [map, camera, onMap, businesses],
  );
}
