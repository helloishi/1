// The map region's message when this device cannot draw the map (t:1573; spec §3 "No WebGL"). The layout centres it
// on the region's --bg, above the signed-out card when both apply. The left panel, search and drawer keep working.
// The static SVG fallback map is L-3.
import { copy } from '../../copy/en';
import styles from './NoWebgl.module.css';

export function NoWebgl() {
  return <p className={styles.text}>{copy.map.noWebgl}</p>;
}
