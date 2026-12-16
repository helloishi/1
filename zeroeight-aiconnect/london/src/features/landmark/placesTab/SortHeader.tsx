// A sortable column header of the Places table (spec §2.2): a click sorts by it, flipping the direction on a second
// click, and writes `sort` to the URL (replace). It carries aria-sort, and a chevron shows the active direction.
import type { ReactNode } from 'react';
import { cx } from '../../../lib/cx';
import type { SortValue } from '../../../state/urlSchema';
import { Icon } from '../../../ui/Icon';
import { ariaSortOf, nextSort, type SortColumn } from '../model/placesOrder';
import { setSort } from '../state/drawerActions';
import styles from './SortHeader.module.css';

export interface SortHeaderProps {
  column: SortColumn;
  /** The sort the table uses now. */
  sort: SortValue;
  /** The definition caption's id (t:1384). */
  describedBy: string;
  /** Numbers are right-aligned (t:1476). */
  numeric?: boolean;
  children: ReactNode;
}

export function SortHeader({
  column,
  sort,
  describedBy,
  numeric = false,
  children,
}: SortHeaderProps) {
  const ariaSort = ariaSortOf(sort, column);
  return (
    <th
      scope="col"
      aria-sort={ariaSort}
      aria-describedby={describedBy}
      className={cx(styles.head, numeric && styles.numeric)}
    >
      <button
        type="button"
        className={styles.button}
        onClick={() => {
          setSort(nextSort(sort, column));
        }}
      >
        {children}
        {ariaSort !== 'none' && (
          <Icon
            name="chevron"
            className={cx(styles.chevron, ariaSort === 'ascending' && styles.ascending)}
          />
        )}
      </button>
    </th>
  );
}
