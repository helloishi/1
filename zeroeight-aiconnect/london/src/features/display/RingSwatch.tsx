// A ring's swatch before its chip's words (L-2c §4.1): a 12 px piece of the ring's line, in its colour and dash, so
// the chips double as the key to the rings on the map. Decorative: aria-hidden; the chip's words name the radius.
import type { RingRadius } from '../../state/layers';
import { RING_DASH } from '../../map/style/rings';
import styles from './RingSwatch.module.css';

/** The ring line's width on the map (map/style/rings.ts), so the dash reads the same here. */
const LINE_PX = 1.5;

export interface RingSwatchProps {
  radius: RingRadius;
}

export function RingSwatch({ radius }: RingSwatchProps) {
  const [dash, gap] = RING_DASH[radius];
  return (
    <svg className={styles.swatch} viewBox="0 0 12 4" aria-hidden="true" focusable="false">
      <path
        className={styles[`ring${String(radius)}`]}
        d="M0 2h12"
        strokeWidth={LINE_PX}
        strokeDasharray={`${String(dash * LINE_PX)} ${String(gap * LINE_PX)}`}
      />
    </svg>
  );
}
