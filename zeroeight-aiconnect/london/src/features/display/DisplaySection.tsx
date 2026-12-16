// One group of the Display popover, `On the map` or `Base map` (t:250-251; L-2 spec §2.8): its label, a span that
// names the group for screen readers, then its rows in the TZ's order.
import { useId } from 'react';
import { copy } from '../../copy/en';
import type { DisplayGroup, LayerToken, RingRadius } from '../../state/layers';
import type { SightKind } from '../../state/sights';
import { DisplayToggle } from './DisplayToggle';
import { rowsOf } from './displayRows';
import styles from './DisplaySection.module.css';

export interface DisplaySectionProps {
  group: DisplayGroup;
  layers: readonly LayerToken[];
  ring: readonly RingRadius[];
  sight: readonly SightKind[];
  tiled: boolean;
}

export function DisplaySection({ group, layers, ring, sight, tiled }: DisplaySectionProps) {
  const labelId = useId();

  return (
    <div role="group" aria-labelledby={labelId} className={styles.section}>
      <span id={labelId} className={styles.label}>
        {copy.display[group]}
      </span>
      {rowsOf(group).map((row) => (
        <DisplayToggle
          key={row.token}
          row={row}
          layers={layers}
          ring={ring}
          sight={sight}
          tiled={tiled}
        />
      ))}
    </div>
  );
}
