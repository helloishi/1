// The keyboard way to the landmarks (spec §6.8; t:898): hidden buttons between the line above the map and the map
// controls, the plaques in view in reading order, then from z14 the `Not asked yet` rings (L-2 spec §2.10). Focus rings
// the landmark and shows its tooltip; Enter selects. Named by title (+ `· Not asked yet`): t:1744's label needs №3.
import type { MapLibreMap } from 'maplibre-gl';
import { selectLandmark } from '../state/urlActions';
import { VisuallyHidden } from '../ui/VisuallyHidden';
import { pickedName } from './interactions/pick';
import { useFocusRing } from './useFocusRing';
import { useLandmarksInView } from './useLandmarksInView';
import type { Pointer } from './usePointedLandmark';

export interface FocusListProps {
  map: MapLibreMap;
  pointer: Pointer;
}

export function FocusList({ map, pointer }: FocusListProps) {
  const landmarks = useLandmarksInView(map);
  const ring = useFocusRing(map, pointer, landmarks);

  return (
    <VisuallyHidden as="div">
      <ul>
        {landmarks.map((landmark) => (
          <li key={landmark.id}>
            <button
              type="button"
              aria-label={pickedName(landmark)}
              onFocus={() => {
                ring.focus(landmark);
              }}
              onBlur={() => {
                ring.blur(landmark);
              }}
              onClick={() => {
                selectLandmark(landmark.id);
              }}
            />
          </li>
        ))}
      </ul>
    </VisuallyHidden>
  );
}
