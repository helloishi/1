// A show/hide section that keeps its own state: a button with aria-expanded and a chevron, and the region it
// controls. `Outside the map`, `What this map can't tell you` and `Exact request` use it (spec §2.2).
import { useId, useState, type ReactNode } from 'react';
import { cx } from '../lib/cx';
import { Icon } from './Icon';
import styles from './Disclosure.module.css';

export interface DisclosureProps {
  /** The button's content: the section's title. */
  summary: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
  className?: string;
  /** L-2h: told each time the section opens or closes (`Outside the map` loads the Europe file on first open). */
  onToggle?: (open: boolean) => void;
}

export function Disclosure({
  summary,
  children,
  defaultOpen = false,
  className,
  onToggle,
}: DisclosureProps) {
  const [open, setOpen] = useState(defaultOpen);
  const regionId = useId();

  return (
    <div className={cx(styles.disclosure, className)}>
      <button
        type="button"
        className={styles.toggle}
        aria-expanded={open}
        aria-controls={regionId}
        onClick={() => {
          setOpen(!open);
          onToggle?.(!open);
        }}
      >
        <Icon name="chevron" className={cx(styles.chevron, open && styles.chevronOpen)} />
        <span>{summary}</span>
      </button>
      <div id={regionId} className={styles.region} hidden={!open}>
        {children}
      </div>
    </div>
  );
}
