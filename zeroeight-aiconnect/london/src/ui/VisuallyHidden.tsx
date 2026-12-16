// Content for screen readers only: the map's description (t:1658), the live region (t:900), the landmark focus
// list (spec §6.8).
import type { ComponentPropsWithoutRef } from 'react';
import styles from './VisuallyHidden.module.css';

export interface VisuallyHiddenProps extends Omit<
  ComponentPropsWithoutRef<'div'>,
  'style' | 'className'
> {
  as?: 'span' | 'p' | 'div';
}

export function VisuallyHidden({ as: Element = 'span', ...rest }: VisuallyHiddenProps) {
  return <Element className={styles.visuallyHidden} {...rest} />;
}
