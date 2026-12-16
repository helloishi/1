// Which landmarks go on the map and which go to `Outside the map` (t:1254; spec §5.5.1), shared by the map and the
// left panel so both always agree (frame.placeLandmarks is memoised). Not filtered by `hood`: each consumer applies
// that itself.
import { useLandmarks } from '../api/queries';
import { placeLandmarks, type LandmarkPlacement } from './frame';
import { useGeoFrame } from './useGeoFrame';

/** undefined until both /points and the basemap manifest have loaded. */
export function useLandmarkPlacement(): LandmarkPlacement | undefined {
  const landmarks = useLandmarks().data;
  const frame = useGeoFrame();
  return landmarks === undefined || frame === undefined
    ? undefined
    : placeLandmarks(landmarks, frame);
}
