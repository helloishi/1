// The map data credit, always visible at the bottom right (t:340, t:804; spec §6.6), one sentence per line: OS and
// ONS always, then one line of the extra publishers whose data is drawn (L-2c §5.4, map/creditLines.ts). On a
// narrow map that line collapses to `+ {n} sources`, a link to our file of sources and licences, so the credit never
// grows past three short lines over the map.
import { copy } from '../copy/en';
import { useUrlState } from '../state/useUrlState';
import { creditLines } from './creditLines';
import { ATTRIBUTION_URL } from './style/basemapSources';
import styles from './Attribution.module.css';

export interface AttributionProps {
  /** Whether the archive's map is drawn (it alone draws the station marks). */
  tiled: boolean;
  /** Whether the visible map is too narrow for the extra line in full. */
  narrow: boolean;
  /** The map's zoom: an extra source is credited only at the zooms its data is drawn. */
  zoom: number;
}

export function Attribution({ tiled, narrow, zoom }: AttributionProps) {
  const { layers } = useUrlState();
  const { always, extra } = creditLines(layers, tiled, zoom);

  return (
    <p className={styles.attribution}>
      {always.map((sentence) => (
        <span key={sentence} className={styles.sentence}>
          {sentence}
        </span>
      ))}
      {extra.length > 0 && !narrow && (
        <span className={styles.sentence}>{copy.map.extraLine(extra)}</span>
      )}
      {extra.length > 0 && narrow && (
        <a
          className={styles.sentence}
          href={ATTRIBUTION_URL}
          target="_blank"
          rel="noopener"
          aria-label={copy.map.moreSourcesLabel(extra.length)}
        >
          {copy.map.moreSources(extra.length)}
        </a>
      )}
    </p>
  );
}
