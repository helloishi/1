// The Places table (t:461, t:1616-1619; spec §2.2): `#` and `Place`, plus `Named (of N)` and `In AI's first 3 (of N)`
// when the fraction columns are on, the denominator in the header and only numerators in the cells. Sticky header,
// totals row `{n places} · {N answers}`, every header described by the note and caption above (t:1384; L-2 §2.1).
import type { ReactNode } from 'react';
import type { Model } from '../../../api/model';
import { copy } from '../../../copy/en';
import type { SortValue } from '../../../state/urlSchema';
import { SeparatedText } from '../../../ui/SeparatedText';
import { effectiveSort, sortPlaces } from '../model/placesOrder';
import type { AnalysedAnswer, NamedPlace } from '../model/summary';
import { PlaceRow } from './PlaceRow';
import { SortHeader } from './SortHeader';
import styles from './PlacesTable.module.css';
import headerStyles from './SortHeader.module.css';

export interface PlacesTableProps {
  rows: readonly NamedPlace[];
  /** N_places: the denominator of every count. */
  answerCount: number;
  /** analysed(P): an expanded row's `Also named` counts over it (L-2c §4.5). */
  analysed: readonly AnalysedAnswer[];
  sort: SortValue;
  /** PLACES_FRACTIONS (O-8). */
  fractions: boolean;
  /** The ids that describe every header: the mixed-question note (when shown) and the definition caption. */
  describedBy: string;
  models: readonly Model[] | undefined;
}

export function PlacesTable({
  rows,
  answerCount,
  analysed,
  sort,
  fractions,
  describedBy,
  models,
}: PlacesTableProps) {
  const shownSort = effectiveSort(sort, fractions);
  const columnCount = fractions ? 4 : 2;

  return (
    <table className={styles.table}>
      <thead>
        <tr>
          {/* `#` is the row's place in the current sort, not a rating (t:405). */}
          <th scope="col" className={styles.numberHead} aria-describedby={describedBy}>
            {copy.places.colNumber}
          </th>
          <SortHeader column="place" sort={shownSort} describedBy={describedBy}>
            {copy.places.colPlace}
          </SortHeader>
          {fractions && (
            <>
              <SortHeader column="named" sort={shownSort} describedBy={describedBy} numeric>
                {countHeader(copy.places.colNamed, answerCount)}
              </SortHeader>
              <SortHeader column="top3" sort={shownSort} describedBy={describedBy} numeric>
                {countHeader(copy.places.colTop3, answerCount)}
              </SortHeader>
            </>
          )}
        </tr>
      </thead>
      <tbody>
        {sortPlaces(rows, shownSort).map((row, index) => (
          <PlaceRow
            key={row.placeKey}
            row={row}
            number={index + 1}
            answerCount={answerCount}
            analysed={analysed}
            fractions={fractions}
            columnCount={columnCount}
            models={models}
          />
        ))}
      </tbody>
      <tfoot>
        <tr>
          <td colSpan={columnCount} className={styles.total}>
            <SeparatedText text={copy.places.total(rows.length, answerCount)} />
          </td>
        </tr>
      </tfoot>
    </table>
  );
}

/**
 * `Named (of 48)`: the name, a space where the header may wrap, and the bracket, which never splits (L-2 spec §2.1).
 * Read as one string, the TZ's own (t:461).
 */
function countHeader(name: string, answerCount: number): ReactNode {
  // One span, so the header's button (a flex box) wraps the two parts as one text, in the width SortHeader keeps.
  return (
    <span className={headerStyles.countLabel}>
      {name} <span className={headerStyles.nowrap}>{copy.places.ofTotal(answerCount)}</span>
    </span>
  );
}
