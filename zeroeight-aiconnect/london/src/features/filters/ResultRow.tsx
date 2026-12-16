// The inside of a result row: the name, and its type in grey on the right (t:1429; spec §2.2 items 3 and 6). Search
// options and `Outside the map` rows look the same; their own elements take the row look with
// `composes: row from './ResultRow.module.css'`.
import styles from './ResultRow.module.css';

export interface ResultRowProps {
  title: string;
  /** A landmark's point_category.title as given, or `Neighbourhood`; null shows nothing. */
  type: string | null;
}

export function ResultRow({ title, type }: ResultRowProps) {
  return (
    <>
      <span className={styles.title} dir="auto">
        {title}
      </span>
      {type !== null && (
        <span className={styles.type} dir="auto">
          {type}
        </span>
      )}
    </>
  );
}
