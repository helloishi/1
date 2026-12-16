// Static placeholder rows while a table loads: no shimmer, ever (t:1373, t:1513). Hidden from screen readers; the
// live region says `Loading answers…` instead.
import styles from './SkeletonRows.module.css';

export interface SkeletonRowsProps {
  rows: number;
}

export function SkeletonRows({ rows }: SkeletonRowsProps) {
  return (
    <div className={styles.rows} aria-hidden="true">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className={styles.row}>
          <span className={styles.bar} />
        </div>
      ))}
    </div>
  );
}
