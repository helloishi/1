// An icon-only button, 32×32, always named for screen readers (t:1523). Used only for `×` and `+`/`−` (t:1516).
import type { ComponentPropsWithRef } from 'react';
import { cx } from '../lib/cx';
import { Icon, type IconName } from './Icon';
import styles from './IconButton.module.css';

export interface IconButtonProps extends Omit<
  ComponentPropsWithRef<'button'>,
  'style' | 'children' | 'aria-label'
> {
  icon: IconName;
  /** The accessible name (aria-label), from copy/en.ts. */
  label: string;
}

export function IconButton({ icon, label, type = 'button', className, ...rest }: IconButtonProps) {
  return (
    <button type={type} aria-label={label} className={cx(styles.iconButton, className)} {...rest}>
      <Icon name={icon} />
    </button>
  );
}
