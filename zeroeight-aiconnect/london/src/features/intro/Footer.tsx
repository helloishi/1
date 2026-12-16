// The left panel's footer, two plain-text lines in this order (spec §2.2 item 7): not affiliated with the AI
// companies (t:758), then «Made by zeroeight, London. …», the same words as the About sheet (t:1389). In a narrow
// window, where the header has no room for it, `How we count` (L-2c §4.7) follows them.
import { copy } from '../../copy/en';
import { MethodologyLink } from '../methodology/MethodologyLink';
import styles from './Footer.module.css';

export function Footer() {
  return (
    <footer className={styles.footer}>
      <p>{copy.footer.notAffiliated}</p>
      <p>{copy.about.madeBy}</p>
      <MethodologyLink className={styles.howWeCount} />
    </footer>
  );
}
