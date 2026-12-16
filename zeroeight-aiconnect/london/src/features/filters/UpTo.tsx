// `Up to: {date}`, the last day of the period (t:262, t:300; spec §2.2 item 4): a text button that opens the native
// date picker, `max` = today in Europe/London. The default is today (O-5), and today is never written to the URL.
// The calendar with dots on check days needs run dates (№17) and is not in L-1.
import { useRef } from 'react';
import { copy } from '../../copy/en';
import { formatDate, isLondonDate, todayLondon } from '../../lib/dates';
import { setUpTo } from '../../state/urlActions';
import { useUrlState } from '../../state/useUrlState';
import { Button } from '../../ui/Button';
import styles from './UpTo.module.css';

export interface UpToProps {
  /**
   * The id of the note under the Period row (features/filters/AppliesNote, L-2 spec §2.4), read with the button and
   * with the date field, which takes focus where the picker cannot open.
   */
  describedBy?: string;
}

export function UpTo({ describedBy }: UpToProps) {
  const { to } = useUrlState();
  const today = todayLondon();
  const picker = useRef<HTMLInputElement>(null);

  return (
    <span className={styles.upTo}>
      <Button
        variant="text"
        aria-describedby={describedBy}
        onClick={() => {
          openPicker(picker.current);
        }}
      >
        {copy.period.upTo(formatDate(to ?? today))}
      </Button>
      <input
        ref={picker}
        className={styles.picker}
        type="date"
        tabIndex={-1}
        aria-label={copy.period.upToInput}
        aria-describedby={describedBy}
        max={today}
        value={to ?? today}
        onChange={(event) => {
          const date = event.currentTarget.value;
          // Clearing the field or typing past today changes nothing.
          if (isLondonDate(date) && date <= today) setUpTo(date);
        }}
      />
    </span>
  );
}

/** Opens the browser's own picker; where showPicker is missing or refused, the field takes focus instead. */
function openPicker(input: HTMLInputElement | null): void {
  if (input === null) return;
  try {
    input.showPicker();
  } catch {
    input.focus();
  }
}
