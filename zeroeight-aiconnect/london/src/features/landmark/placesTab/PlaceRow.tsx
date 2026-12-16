// One place of the Places table (t:461; spec §2.2). A click anywhere on the row expands it: the place name is the
// button, with a chevron that says it opens, and CSS stretches its hit area over the row. Expanded, it shows what was
// named alongside it (`Also named`, L-2c §4.5, its own chunk), then the answers that named the place. With the
// fraction columns on, small samples (N < 12) draw lighter (t:1372). A row joining several spellings (L-2g) says
// `also written as: …` under its name.
import { lazy, Suspense, useId, useState } from 'react';
import type { Model } from '../../../api/model';
import { copy } from '../../../copy/en';
import { cx } from '../../../lib/cx';
import { formatInt } from '../../../lib/numbers';
import { isSmallSample } from '../../../lib/sampleRules';
import { Icon } from '../../../ui/Icon';
import type { AnalysedAnswer, NamedPlace } from '../model/summary';
import { PlaceQuotes } from './PlaceQuotes';
import { ShareBar } from './ShareBar';
import styles from './PlaceRow.module.css';

const AlsoNamed = lazy(async () => ({ default: (await import('./AlsoNamed')).AlsoNamed }));

export interface PlaceRowProps {
  row: NamedPlace;
  /** `#`: the position in the current sort (t:405). */
  number: number;
  /** N_places. */
  answerCount: number;
  /** analysed(P), for `Also named`. */
  analysed: readonly AnalysedAnswer[];
  fractions: boolean;
  columnCount: number;
  models: readonly Model[] | undefined;
}

export function PlaceRow({
  row,
  number,
  answerCount,
  analysed,
  fractions,
  columnCount,
  models,
}: PlaceRowProps) {
  const [expanded, setExpanded] = useState(false);
  const quotesId = useId();
  const numeratorClass = cx(isSmallSample(answerCount) && styles.smallSample);

  return (
    <>
      <tr className={cx(styles.row, expanded && styles.expanded)}>
        <td className={styles.number}>{formatInt(number)}</td>
        <td className={styles.place}>
          <button
            type="button"
            className={styles.toggle}
            aria-expanded={expanded}
            aria-controls={quotesId}
            onClick={() => {
              setExpanded(!expanded);
            }}
          >
            <span dir="auto">{row.title}</span>
            <Icon name="chevron" className={cx(styles.chevron, expanded && styles.chevronOpen)} />
          </button>
          {row.alsoWritten.length > 0 && (
            <span className={styles.alsoWritten} dir="auto">
              {copy.places.alsoWritten(row.alsoWritten)}
            </span>
          )}
        </td>
        {fractions && (
          <>
            <td className={styles.number}>
              <span className={styles.namedCell}>
                <span className={numeratorClass}>{formatInt(row.named)}</span>
                <ShareBar share={row.named / answerCount} />
              </span>
            </td>
            <td className={styles.number}>
              <span className={numeratorClass}>{formatInt(row.top3)}</span>
            </td>
          </>
        )}
      </tr>
      <tr id={quotesId} hidden={!expanded}>
        <td colSpan={columnCount} className={styles.quotesCell}>
          {expanded && (
            <Suspense fallback={null}>
              <AlsoNamed analysed={analysed} place={row} />
            </Suspense>
          )}
          <PlaceQuotes quotes={row.quotes} models={models} />
        </td>
      </tr>
    </>
  );
}
