// A switch for one setting (L-2 spec §2.8; t:1363 "галочка", t:1524): a button with role="switch" and aria-checked,
// drawn as a 16 px box that holds the shared tick when on (radius 4, never a pill). The whole 32 px row is the hit
// area. An unavailable switch is aria-disabled: it stays focusable and its click changes nothing.
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { cx } from '../lib/cx';
import styles from './Switch.module.css';

export interface SwitchProps extends Omit<
  ComponentPropsWithRef<'button'>,
  'style' | 'role' | 'aria-checked' | 'aria-disabled' | 'onClick' | 'onChange' | 'children'
> {
  checked: boolean;
  /** Turning it would change nothing allowed (L-2 spec §2.8 "Never zero layers"): aria-disabled, no onChange. */
  unavailable?: boolean;
  /** Called with the new value on a click, Enter or Space; never while unavailable. */
  onChange: (checked: boolean) => void;
  /** Drawn after the box: the label, which is the switch's name, and any decoration marked aria-hidden. */
  children: ReactNode;
}

export function Switch({
  checked,
  unavailable = false,
  onChange,
  type = 'button',
  className,
  children,
  ...rest
}: SwitchProps) {
  return (
    <button
      type={type}
      role="switch"
      aria-checked={checked}
      aria-disabled={unavailable || undefined}
      className={cx(
        styles.switch,
        checked && styles.checked,
        unavailable && styles.unavailable,
        className,
      )}
      onClick={() => {
        if (!unavailable) onChange(!checked);
      }}
      {...rest}
    >
      <span className={styles.box} aria-hidden="true">
        <span className={styles.tick} />
      </span>
      {children}
    </button>
  );
}
