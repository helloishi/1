// The `Walking distance` radii (t:250, t:1524; L-2 spec §2.8): one chip with a tick per radius, multiple choice, in a
// group named by the row's label, each with a swatch of its ring (L-2c §4.1). The last ticked chip is aria-disabled,
// so `ring` is never empty. Writes the URL only; the rings themselves are the map's (§2.9).
import { copy } from '../../copy/en';
import { cx } from '../../lib/cx';
import {
  isOnlyRadius,
  isRadiusTicked,
  RING_RADII,
  withRadiusTicked,
  type RingRadius,
} from '../../state/layers';
import { setRingRadii } from '../../state/urlActions';
import { Chip } from '../../ui/Chip';
import { RingSwatch } from './RingSwatch';
import styles from './RingChips.module.css';

export interface RingChipsProps {
  /** The URL's `ring`, sorted. */
  ring: readonly RingRadius[];
  /** The id of the element whose text names the group: the `Walking distance` label. */
  labelledBy: string;
  className?: string;
}

export function RingChips({ ring, labelledBy, className }: RingChipsProps) {
  return (
    <div role="group" aria-labelledby={labelledBy} className={cx(styles.chips, className)}>
      {RING_RADII.map((radius) => {
        const ticked = isRadiusTicked(radius, ring);
        const last = isOnlyRadius(radius, ring);
        return (
          <Chip
            key={radius}
            pressed={ticked}
            aria-disabled={last || undefined}
            className={last ? styles.last : undefined}
            onClick={() => {
              if (!last) setRingRadii(withRadiusTicked(ring, radius, !ticked));
            }}
          >
            <span className={styles.content}>
              <RingSwatch radius={radius} />
              {copy.display.radius[radius]}
            </span>
          </Chip>
        );
      })}
    </div>
  );
}
