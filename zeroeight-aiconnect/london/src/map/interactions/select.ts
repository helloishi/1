// Clicks on the map (spec §6.5): a plaque selects its landmark (`anchor`, push), and the camera follows from the URL
// change; a group zooms in until it splits (t:381). A click on the empty map does nothing: only × or Escape close
// the drawer.

import type { GeoJSONSource, MapLibreMap, MapMouseEvent } from 'maplibre-gl';
import { selectLandmark } from '../../state/urlActions';
import { LANDMARK_SOURCE } from '../style/landmarks';
import type { Camera } from './camera';
import { USER_CHOICE } from './cameraTarget';
import { pickAt, type PickedGroup } from './pick';

/** Starts answering clicks; returns the function that stops. */
export function followClicks(map: MapLibreMap, camera: Camera): () => void {
  const onClick = (event: MapMouseEvent): void => {
    const picked = pickAt(map, event.point);
    if (picked?.kind === 'landmark') selectLandmark(picked.id);
    if (picked?.kind === 'group') void expandGroup(map, camera, picked);
  };
  map.on('click', onClick);
  return () => {
    map.off('click', onClick);
  };
}

/** `getClusterExpansionZoom`, then a flight there, as the user's move (t:381, t:1562). */
async function expandGroup(map: MapLibreMap, camera: Camera, group: PickedGroup): Promise<void> {
  const source = map.getSource<GeoJSONSource>(LANDMARK_SOURCE);
  if (source === undefined) return;
  const zoom = await source.getClusterExpansionZoom(group.clusterId).catch(() => undefined);
  // undefined: the landmarks changed after the click and the group no longer exists, so there is nothing to open.
  if (zoom === undefined) return;
  const { lng, lat } = group.position;
  camera.go({ kind: 'view', view: { lng, lat, zoom } }, USER_CHOICE);
}
