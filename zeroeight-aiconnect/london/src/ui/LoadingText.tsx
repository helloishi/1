// Stands in for a heading's text that has not arrived yet: a static bar for the eye (no shimmer, t:1373, t:1513) and
// `Loading answers…` for screen readers, so a heading that takes focus is never empty (spec §3 "Chain loading").
import { copy } from '../copy/en';
import { VisuallyHidden } from './VisuallyHidden';
import styles from './LoadingText.module.css';

export function LoadingText() {
  return (
    <>
      <VisuallyHidden>{copy.state.loadingAnswers}</VisuallyHidden>
      <span className={styles.bar} aria-hidden="true" />
    </>
  );
}
