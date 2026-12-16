// A town centre's name and kind, `West End · International centre` (L-2d §3.7): the landmark tooltip's look, above the
// pointer after 120 ms of hover, or above the centre's label point while its focus-list button has focus. Visual only:
// the button already names the centre to screen readers.
import type { MapLibreMap } from 'maplibre-gl';
import type { LngLat } from '../lib/coordinates';
import { townCentreTitle } from '../features/townCentre/townCentreLines';
import { SeparatedText } from '../ui/SeparatedText';
import type { TownCentre } from './townCentreFeatures';
import { useMapAnchor } from './useMapAnchor';
import styles from './Tooltip.module.css';

export interface TownCentreTooltipProps {
  map: MapLibreMap;
  centre: TownCentre;
  /** The pointer's place (hover); the label point when absent (keyboard focus). */
  at?: LngLat | undefined;
}

export function TownCentreTooltip({ map, centre, at }: TownCentreTooltipProps) {
  const anchor = useMapAnchor(map, at ?? centre.label);
  return (
    <div ref={anchor} className={styles.tooltip} aria-hidden="true">
      <SeparatedText text={townCentreTitle(centre)} />
    </div>
  );
}
