// `What changed in 7 days` (L-2e spec §4.5): a closed disclosure under `Where models disagree`. Its body is mounted
// only when opened, so the analytics of the 14-day answers outside the current slice are fetched only then.
import { useId, useState } from 'react';
import type { Answer, Id, Model } from '../../../api/model';
import { copy } from '../../../copy/en';
import { cx } from '../../../lib/cx';
import type { LondonDate } from '../../../lib/dates';
import { Icon } from '../../../ui/Icon';
import { WhatChanged } from './WhatChanged';
import styles from './WhatChanged.module.css';

export interface WhatChangedSectionProps {
  /** all(P): counted answers of every geo question, all time, newest first. */
  all: readonly Answer[];
  llm: readonly Id[];
  q: readonly Id[];
  /** The period's last day. */
  to: LondonDate;
  models: readonly Model[] | undefined;
  /** L-2h: some geo question here is asked on selected days only (contract 1.8.1 `wdays`). */
  someDays: boolean;
}

export function WhatChangedSection(props: WhatChangedSectionProps) {
  const [open, setOpen] = useState(false);
  const regionId = useId();
  return (
    <section className={styles.section}>
      <button
        type="button"
        className={styles.toggle}
        aria-expanded={open}
        aria-controls={regionId}
        onClick={() => {
          setOpen(!open);
        }}
      >
        <Icon name="chevron" className={cx(styles.chevron, open && styles.chevronOpen)} />
        <span>{copy.weekChange.heading}</span>
      </button>
      <div id={regionId} hidden={!open} className={styles.region}>
        {open && <WhatChanged {...props} />}
      </div>
    </section>
  );
}
