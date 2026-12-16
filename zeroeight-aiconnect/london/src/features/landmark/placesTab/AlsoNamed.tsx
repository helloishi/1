// `Also named` in an expanded Places row (L-2c §4.5, H §2 I1): the places named in the same answers as this one, and
// the places named in the answers that did not name it, each `{n} of {m}`, up to five. Each list only from 24 answers
// on its side (COMPARE_MIN), else `Not enough answers yet`. Same filters as the table, since it counts over the same
// analysed(P). Never "instead" (we do not measure replacement); never a line between places on the map.
import { copy } from '../../../copy/en';
import { COMPARE_MIN } from '../../../lib/sampleRules';
import { alsoNamed, namedWithout, type CoNamedList } from '../model/agreement';
import type { AnalysedAnswer, NamedPlace } from '../model/summary';
import styles from './AlsoNamed.module.css';

export interface AlsoNamedProps {
  analysed: readonly AnalysedAnswer[];
  place: NamedPlace;
}

/** At most this many places in each list (L-2c §4.5). */
const LIST_MAX = 5;

export function AlsoNamed({ analysed, place }: AlsoNamedProps) {
  return (
    <div className={styles.alsoNamed}>
      <CoNamedBlock
        heading={copy.places.alsoNamed}
        list={alsoNamed(analysed, place.placeKey, LIST_MAX)}
      />
      <CoNamedBlock
        heading={copy.places.namedWithout(place.title)}
        list={namedWithout(analysed, place.placeKey, LIST_MAX)}
      />
    </div>
  );
}

interface CoNamedBlockProps {
  heading: string;
  list: CoNamedList;
}

function CoNamedBlock({ heading, list }: CoNamedBlockProps) {
  const enough = list.base >= COMPARE_MIN;
  return (
    <div className={styles.block}>
      <p className={styles.heading} dir="auto">
        {heading}
      </p>
      {!enough || list.rows.length === 0 ? (
        <p className={styles.note}>{enough ? copy.places.agreement.none : copy.places.notEnough}</p>
      ) : (
        <ul className={styles.rows}>
          {list.rows.map((row) => (
            <li key={row.placeKey} className={styles.row}>
              <span dir="auto">{row.title}</span>
              <span className={styles.share}>{copy.places.share(row.count, list.base)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
