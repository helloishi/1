// "Streets AI names here" (L-2e spec §4.9, I7): base map streets within 1 km of the landmark that the readable answers
// name, alphabetical, each with its fraction, and `Show on the map`, which turns on Display's `Streets AI names`.
// The names come from the map's own tiles (streetStore); without a map nothing can be matched, and it says so.
import { copy } from '../../../copy/en';
import { useCanDrawMap } from '../../../map/useCanDrawMap';
import { isLayerOn } from '../../../state/layers';
import type { StreetCount } from '../../../lib/textSignals/streets';
import { setLayerShown } from '../../../state/urlActions';
import { useUrlState } from '../../../state/useUrlState';
import { Button } from '../../../ui/Button';
import { SeparatedText } from '../../../ui/SeparatedText';
import type { StreetNames } from '../../streets/streetStore';
import { WordsSection } from './WordsSection';
import styles from './WordsTab.module.css';

export interface NamedStreetsProps {
  names: StreetNames;
  streets: readonly StreetCount[] | undefined;
  read: number;
}

export function NamedStreets({ names, streets, read }: NamedStreetsProps) {
  const shown = isLayerOn('aistreets', useUrlState().layers);
  const mapDrawable = useCanDrawMap();

  const body = (() => {
    if (names.kind === 'noMap' || !mapDrawable) {
      return <p className={styles.line}>{copy.streets.noMap}</p>;
    }
    if (names.kind === 'pending' || streets === undefined) {
      return <p className={styles.note}>{copy.streets.waiting}</p>;
    }
    if (streets.length === 0) return <p className={styles.line}>{copy.streets.none(read)}</p>;
    return (
      <>
        <ul className={styles.rows}>
          {streets.map(({ name, answers }) => (
            <li key={name} className={styles.line}>
              <SeparatedText text={copy.streets.line(name, answers, read)} />
            </li>
          ))}
        </ul>
        <p className={styles.note}>{names.simple ? copy.streets.noteSimple : copy.streets.note}</p>
        <Button
          variant="text"
          className={styles.showOnMap}
          disabled={shown}
          onClick={() => {
            setLayerShown('aistreets', true);
          }}
        >
          {shown ? copy.streets.shown : copy.streets.show}
        </Button>
      </>
    );
  })();

  return <WordsSection heading={copy.streets.heading}>{body}</WordsSection>;
}
