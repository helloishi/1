// The camera controller for a ready map (interactions/camera.ts), following the map's move events while mounted.
// One per map: the start view, the drawer padding, the URL and the controls all move the camera through it.
import type { MapLibreMap } from 'maplibre-gl';
import { useEffect, useMemo } from 'react';
import type { GeoFrame } from './frame';
import { createCamera, type Camera } from './interactions/camera';

export function useCamera(map: MapLibreMap, frame: GeoFrame): Camera {
  const camera = useMemo(() => createCamera(map, frame), [map, frame]);
  useEffect(() => camera.listen(), [camera]);
  return camera;
}
