// The 40×4 px share bar in the `Named` column (t:1533): --rule background, --ink fill at k/N, no percentages
// (t:1839). Only with the fraction columns on (O-8). The fill width is a CSS custom property, never a style attribute
// (spec §9.3). Decorative: the numerator next to it says the number.
import { setCssVar } from '../../../lib/cssVar';
import styles from './ShareBar.module.css';

export interface ShareBarProps {
  /** k/N, from 0 to 1. */
  share: number;
}

export function ShareBar({ share }: ShareBarProps) {
  return (
    <span
      className={styles.bar}
      aria-hidden="true"
      ref={(element) => {
        if (element !== null) setCssVar(element, '--share', String(share));
      }}
    >
      <span className={styles.fill} />
    </span>
  );
}
