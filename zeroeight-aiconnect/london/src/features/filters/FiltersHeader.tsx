// The `FILTERS` group label and its `Reset (n)` text button (t:260, t:1480; spec §2.2 item 2). n counts only the
// filters L-1 applies (`period`, `to`, `llm`, `q`, `hood`) that differ from their defaults; Reset removes exactly
// those (replace). The button is hidden at n = 0 (HIDE_RESET_WHEN_ZERO).
import { useRef } from 'react';
import { HIDE_RESET_WHEN_ZERO } from '../../config';
import { copy } from '../../copy/en';
import { countAppliedFilters, resetFilters } from '../../state/urlActions';
import { useUrlState } from '../../state/useUrlState';
import { Button } from '../../ui/Button';
import styles from './FiltersHeader.module.css';

export function FiltersHeader() {
  const applied = countAppliedFilters(useUrlState());
  const heading = useRef<HTMLHeadingElement>(null);
  const showReset = applied > 0 || !HIDE_RESET_WHEN_ZERO;

  function reset(): void {
    const focusedBefore = document.activeElement;
    resetFilters();
    // The button hides itself; focus goes to the group's heading instead of falling back to the page. Unless the reset
    // moved it already: clearing `hood` closes the narrow panel overlay, which puts it on the strip's button.
    if (document.activeElement === focusedBefore) heading.current?.focus();
  }

  return (
    <div className={styles.filtersHeader}>
      <h2 ref={heading} className={styles.label} tabIndex={-1}>
        {copy.filters.label}
      </h2>
      {showReset && (
        <Button variant="text" disabled={applied === 0} onClick={reset}>
          {copy.filters.reset(applied)}
        </Button>
      )}
    </div>
  );
}
