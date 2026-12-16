// The single landmarks in view, for the focus list: rebuilt 300 ms after the map settles, that is after a move ends
// or new landmark data is drawn (spec §6.8). A rebuild that finds the same landmarks in the same state keeps the old
// list, so the buttons, and the focus on one of them, stay put; a changed state (a late /questions) replaces it.
import type { MapLibreMap } from 'maplibre-gl';
import { useEffect, useState } from 'react';
import { VIEW_WRITE_MS } from '../config';
import { debounce } from '../lib/debounce';
import { landmarksInView, type PickedLandmark } from './interactions/pick';

export function useLandmarksInView(map: MapLibreMap): PickedLandmark[] {
  const [landmarks, setLandmarks] = useState<PickedLandmark[]>([]);

  useEffect(() => {
    const rebuild = debounce(() => {
      const next = landmarksInView(map);
      setLandmarks((current) => (sameLandmarks(current, next) ? current : next));
    }, VIEW_WRITE_MS);
    map.on('idle', rebuild);
    return () => {
      rebuild.cancel();
      map.off('idle', rebuild);
    };
  }, [map]);

  return landmarks;
}

function sameLandmarks(a: readonly PickedLandmark[], b: readonly PickedLandmark[]): boolean {
  return a.length === b.length && a.every((landmark, i) => sameLandmark(landmark, b[i]));
}

/**
 * The same landmark drawn the same way. One that turns `Not asked yet` (or back) when /questions arrives late or after
 * `Retry` gets a new name, and it, like one selected or deselected, is drawn on another source, where its focus ring
 * must follow (L-2 spec §2.10).
 */
function sameLandmark(a: PickedLandmark, b: PickedLandmark | undefined): boolean {
  return (
    b !== undefined &&
    a.id === b.id &&
    a.notAsked === b.notAsked &&
    a.selected === b.selected &&
    a.title === b.title &&
    a.position.lng === b.position.lng &&
    a.position.lat === b.position.lat
  );
}
