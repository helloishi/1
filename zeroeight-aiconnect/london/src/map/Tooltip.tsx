// The pointed landmark's name, just above its plaque or ring: after 120 ms of hover, or while its focus-list button
// has focus (t:1571; spec §6.5, §6.8). A not-asked landmark adds `· Not asked yet` (L-2 spec §2.10). Visual only:
// the focus-list button already names the landmark to screen readers.
import type { MapLibreMap } from 'maplibre-gl';
import { SeparatedText } from '../ui/SeparatedText';
import { pickedName } from './interactions/pick';
import { useMapAnchor } from './useMapAnchor';
import type { PointedLandmark } from './usePointedLandmark';
import styles from './Tooltip.module.css';

export interface TooltipProps {
  map: MapLibreMap;
  landmark: PointedLandmark;
}

export function Tooltip({ map, landmark }: TooltipProps) {
  const anchor = useMapAnchor(map, landmark.position);
  return (
    <div ref={anchor} className={styles.tooltip} aria-hidden="true">
      <SeparatedText text={pickedName(landmark)} />
    </div>
  );
}
