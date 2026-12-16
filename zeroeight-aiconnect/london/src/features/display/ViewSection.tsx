// The Display popover's first group, `View` (L-2e §4.8): one `Night view` switch that writes `night=1`. Signed out too:
// it changes only the base map. The rows below it are DisplaySection's; this group has no layer token.
import { useId } from 'react';
import { copy } from '../../copy/en';
import { setNightView } from '../../state/urlActions';
import { Switch } from '../../ui/Switch';
import sectionStyles from './DisplaySection.module.css';
import styles from './DisplayToggle.module.css';

export interface ViewSectionProps {
  /** The URL's `night`. */
  night: boolean;
}

export function ViewSection({ night }: ViewSectionProps) {
  const labelId = useId();
  const explanationId = useId();

  return (
    <div role="group" aria-labelledby={labelId} className={sectionStyles.section}>
      <span id={labelId} className={sectionStyles.label}>
        {copy.night.group}
      </span>
      <div className={styles.row}>
        <Switch checked={night} aria-describedby={explanationId} onChange={setNightView}>
          <span className={styles.label}>{copy.night.label}</span>
        </Switch>
        <p id={explanationId} className={styles.explanation}>
          {copy.night.explain}
        </p>
      </div>
    </div>
  );
}
