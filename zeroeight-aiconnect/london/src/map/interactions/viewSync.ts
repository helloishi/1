// Writes the camera into the URL's `view` with replaceState, 300 ms after a user move ends (t:1568; spec §6.5).
// Moves that are not the user's (the start view, Whole London, Back/Forward, the drawer's padding) write nothing.
// The centre is the centre of the padded area, so a view written with the drawer open describes the visible map.

import type { MapLibreMap } from 'maplibre-gl';
import { VIEW_WRITE_MS } from '../../config';
import { debounce } from '../../lib/debounce';
import { setView } from '../../state/urlActions';
import { subscribeUrl } from '../../state/urlState';
import { isUserMove } from './moveEvents';

/** Starts writing `view`; returns the function that stops. */
export function syncViewToUrl(map: MapLibreMap): () => void {
  // A user move whose view is not written yet. It survives a move of ours that starts within the 300 ms.
  let unwritten = false;

  const write = debounce(() => {
    if (!unwritten || map.isMoving()) return;
    unwritten = false;
    const { lng, lat } = map.getCenter();
    setView({ lng, lat, zoom: map.getZoom() });
  }, VIEW_WRITE_MS);

  const onMoveEnd = (event: object): void => {
    if (isUserMove(event)) unwritten = true;
    if (unwritten) write();
  };

  // Back/Forward restored an entry: a view still waiting belongs to the entry that was left.
  const stopFollowingUrl = subscribeUrl((change) => {
    if (change.cause !== 'pop') return;
    unwritten = false;
    write.cancel();
  });

  map.on('moveend', onMoveEnd);
  return () => {
    write.cancel();
    stopFollowingUrl();
    map.off('moveend', onMoveEnd);
  };
}
