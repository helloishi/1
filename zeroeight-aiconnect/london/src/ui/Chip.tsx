// A toggle chip with a tick and aria-pressed (t:1524): the `Model` chips (features/models/ModelChips) and Display's
// ring chips (features/display/RingChips), both multiple choice.
import type { ComponentPropsWithRef } from 'react';
import { cx } from '../lib/cx';
import styles from './Chip.module.css';

export interface ChipProps extends Omit<ComponentPropsWithRef<'button'>, 'style' | 'aria-pressed'> {
  pressed: boolean;
}

export function Chip({ pressed, type = 'button', className, children, ...rest }: ChipProps) {
  return (
    <button
      type={type}
      aria-pressed={pressed}
      className={cx(styles.chip, pressed && styles.pressed, className)}
      {...rest}
    >
      <span className={styles.tick} aria-hidden="true" />
      <span className={styles.label}>{children}</span>
    </button>
  );
}
