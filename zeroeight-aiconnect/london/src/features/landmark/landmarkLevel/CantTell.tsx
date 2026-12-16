// `What this map can't tell you` at the bottom of the landmark level (t:1383, P1): a disclosure, closed by default,
// with the five lines of t:1621-1625 verbatim. The TZ makes it a link to the methodology page (L-3); until that page
// exists the text is shown in place (spec §2.2).
import { copy } from '../../../copy/en';
import { Disclosure } from '../../../ui/Disclosure';
import styles from './CantTell.module.css';

export function CantTell() {
  return (
    <Disclosure summary={copy.cantTell.title} className={styles.cantTell}>
      <ul className={styles.lines}>
        {copy.cantTell.lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </Disclosure>
  );
}
