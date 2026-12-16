// The `Places to know` kinds (L-2c §2.4, §6.1): one chip with a tick per kind, Museums · Theatres · Bridges · Parks ·
// Markets, all ticked by default, shown only while the layer is on; the last ticked chip is unavailable (the ring-chip
// rule), so `sight` is never empty. Each chip starts with its pictogram, the key to the map. Writes the URL only.
// Loaded on first use (React.lazy, L-2c §5.3), so it costs the first map nothing.
import { copy } from '../../copy/en';
import { cx } from '../../lib/cx';
import { sightShape } from '../../map/icons/sightShapes';
import {
  isOnlySight,
  isSightTicked,
  SIGHT_KINDS,
  withSightTicked,
  type SightKind,
} from '../../state/sights';
import { setSightKinds } from '../../state/urlActions';
import { Chip } from '../../ui/Chip';
import { MapShape } from './MapShape';
import styles from './SightChips.module.css';

export interface SightChipsProps {
  /** The URL's `sight`, in order. */
  kinds: readonly SightKind[];
  /** The id of the element whose text names the group: the `Places to know` label. */
  labelledBy: string;
  className?: string;
}

export function SightChips({ kinds, labelledBy, className }: SightChipsProps) {
  return (
    <div role="group" aria-labelledby={labelledBy} className={cx(styles.chips, className)}>
      {SIGHT_KINDS.map((kind) => {
        const ticked = isSightTicked(kind, kinds);
        const last = isOnlySight(kind, kinds);
        return (
          <Chip
            key={kind}
            pressed={ticked}
            aria-disabled={last || undefined}
            className={last ? styles.last : undefined}
            onClick={() => {
              if (!last) setSightKinds(withSightTicked(kinds, kind, !ticked));
            }}
          >
            <span className={styles.content}>
              <MapShape shape={sightShape(kind)} family="sight" className={styles.glyph} />
              {copy.display.sightKind[kind]}
            </span>
          </Chip>
        );
      })}
    </div>
  );
}
