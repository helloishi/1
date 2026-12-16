// Answer Replay's entry (L-2e spec §4.1): a text button on the answer's service-line row. Never autoplays; the
// replay itself is its own lazy chunk (ReplayView), loaded on the first press.
import { copy } from '../../../../copy/en';
import { Button } from '../../../../ui/Button';
import styles from './ReplayButton.module.css';

export interface ReplayButtonProps {
  onStart: () => void;
}

export function ReplayButton({ onStart }: ReplayButtonProps) {
  return (
    <Button
      variant="text"
      className={styles.button}
      aria-label={copy.replay.buttonLabel}
      onClick={onStart}
    >
      {copy.replay.button}
    </Button>
  );
}
