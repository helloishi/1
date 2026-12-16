// The About sheet at L-1 (t:1389, t:1719; O-31): an inline region under the collapsed title line that holds only
// «Made by zeroeight, London. …». The `About` button in CollapsedTitle opens and closes it, and handles Escape.
import { copy } from '../../copy/en';
import styles from './AboutSheet.module.css';

export interface AboutSheetProps {
  /** The region's id, for the About button's aria-controls. */
  id: string;
  open: boolean;
}

export function AboutSheet({ id, open }: AboutSheetProps) {
  return (
    <div id={id} className={styles.sheet} hidden={!open}>
      <p className={styles.text}>{copy.about.madeBy}</p>
    </div>
  );
}
