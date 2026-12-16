// The middle dot between two parts of one line: between elements (`London Through AI Eyes · About`, t:1719; the
// phrase line's `· Reset filters`, t:1761) and inside joined strings (ui/SeparatedText). Its glyph is copy.separator.
// Decoration only: screen readers skip it.
import { copy } from '../copy/en';
import { cx } from '../lib/cx';
import styles from './Separator.module.css';

export interface SeparatorProps {
  /** The text colour where it differs from the line's. */
  className?: string;
}

export function Separator({ className }: SeparatorProps) {
  return (
    <span className={cx(styles.separator, className)} aria-hidden="true">
      {copy.separator}
    </span>
  );
}
