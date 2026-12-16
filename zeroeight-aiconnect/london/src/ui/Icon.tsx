// The one icon set: 16 px, 1.5 px stroke, square caps (t:1516). L-1 uses close, chevron and search; plus and minus
// are the marks of the zoom buttons (t:254, t:1523), drawn in the same style. Decorative: the button names it.
import { cx } from '../lib/cx';
import styles from './Icon.module.css';

export type IconName = 'close' | 'chevron' | 'search' | 'plus' | 'minus';

/** Paths on a 16×16 grid. The chevron points down; rotate it with a class. */
const PATHS: Record<IconName, string> = {
  close: 'M4 4l8 8M12 4l-8 8',
  chevron: 'M4 6l4 4 4-4',
  search: 'M7 11.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM10.5 10.5L13.5 13.5',
  plus: 'M8 3.5v9M3.5 8h9',
  minus: 'M3.5 8h9',
};

export interface IconProps {
  name: IconName;
  className?: string;
}

export function Icon({ name, className }: IconProps) {
  return (
    <svg
      className={cx(styles.icon, className)}
      viewBox="0 0 16 16"
      aria-hidden="true"
      focusable="false"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
