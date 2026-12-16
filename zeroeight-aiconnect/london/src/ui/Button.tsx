// Buttons in the three looks of t:1519-1523: `primary` (--ink fill, at most one per surface), `secondary` (1 px
// --ink border: Retry, Show 30 days, Remove …) and `text` (underlined: Reset (n), About, Read full answer).
import type { ComponentPropsWithRef } from 'react';
import { cx } from '../lib/cx';
import styles from './Button.module.css';

export type ButtonVariant = 'primary' | 'secondary' | 'text';

export interface ButtonProps extends Omit<ComponentPropsWithRef<'button'>, 'style'> {
  variant: ButtonVariant;
}

export function Button({ variant, type = 'button', className, ...rest }: ButtonProps) {
  return <button type={type} className={cx(styles.button, styles[variant], className)} {...rest} />;
}
