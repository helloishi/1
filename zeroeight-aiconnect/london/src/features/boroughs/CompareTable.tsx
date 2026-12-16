// The table of Compare two boroughs (L-2e §4.7): one row per statistic, its label and source on the left, then
// borough A and borough B, numbers right-aligned in tabular figures. The rows and their words are compareRows.ts.
import { copy } from '../../copy/en';
import { compareRows, type CompareSide } from './compareRows';
import styles from './CompareTable.module.css';

export interface CompareTableProps {
  a: CompareSide;
  b: CompareSide;
}

export function CompareTable({ a, b }: CompareTableProps) {
  return (
    <table className={styles.table}>
      <caption className={styles.caption}>
        {copy.compare.caption(a.facts.name, b.facts.name)}
      </caption>
      <thead>
        <tr>
          <th scope="col" className={styles.head}>
            {copy.compare.statistic}
          </th>
          <th scope="col" className={styles.headNumber}>
            {a.facts.name}
          </th>
          <th scope="col" className={styles.headNumber}>
            {b.facts.name}
          </th>
        </tr>
      </thead>
      <tbody>
        {compareRows(a, b).map((row) => (
          <tr key={row.key} className={styles.row}>
            <th scope="row" className={styles.label}>
              <span className={styles.labelText}>{row.label}</span>
              <span className={styles.source}>{row.source}</span>
            </th>
            <td className={styles.value}>
              {row.a.map((line) => (
                <span key={line} className={styles.line}>
                  {line}
                </span>
              ))}
            </td>
            <td className={styles.value}>
              {row.b.map((line) => (
                <span key={line} className={styles.line}>
                  {line}
                </span>
              ))}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
