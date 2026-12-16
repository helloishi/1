// A Places to know pictogram's name and type above it, `Tate Modern · Museum` (L-2c §2.4): the landmark tooltip's
// look. Visual only and never focused: pictograms are context, not something to open.
import type { MapLibreMap } from 'maplibre-gl';
import { copy } from '../copy/en';
import { SeparatedText } from '../ui/SeparatedText';
import { useMapAnchor } from './useMapAnchor';
import type { PointedSight } from './useSightTooltip';
import styles from './Tooltip.module.css';

export interface SightTooltipProps {
  map: MapLibreMap;
  sight: PointedSight;
}

export function SightTooltip({ map, sight }: SightTooltipProps) {
  const anchor = useMapAnchor(map, sight.position);
  return (
    <div ref={anchor} className={styles.tooltip} aria-hidden="true">
      <SeparatedText text={copy.map.sightTitle(sight.name, copy.display.sightType[sight.kind])} />
    </div>
  );
}
