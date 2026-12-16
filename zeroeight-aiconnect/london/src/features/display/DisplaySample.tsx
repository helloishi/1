// The mini sample beside each Display row (t:253, t:1363; L-2 spec §2.8, O-54 PROPOSED): 24×16 inline SVG in 1 px
// --ink-3 strokes. A dashed circle for rings; a plaque beside a not-asked ring for landmarks; two crossing lines for
// streets; a line turning dashed for rail (surface, then tunnel); an outline for boroughs; a winding dashed path for
// walks and a small museum for Places to know (L-2c); a dotted outline for town centres (L-2d); a named street over a
// faded one for Streets AI names (L-2e). Decorative.
import type { ReactNode } from 'react';
import { cx } from '../../lib/cx';
import type { DisplayWords } from '../../state/layers';
import styles from './DisplaySample.module.css';

/** The drawings on a 24×16 grid; 1 px lines sit on half pixels, so they stay crisp. */
const SAMPLES: Record<DisplayWords, ReactNode> = {
  walkingDistance: <circle cx="12" cy="8" r="6.5" strokeDasharray="2 2" />,
  landmarks: (
    <>
      <rect className={styles.plaque} x="3" y="4" width="8" height="8" rx="2" />
      <circle cx="17.5" cy="8" r="2.5" />
    </>
  ),
  streets: <path d="M1 10.5h22M8.5 1.5l6 13" />,
  rail: (
    <>
      <path d="M1 8.5h11" />
      <path d="M12 8.5h11" strokeDasharray="2 2" />
    </>
  ),
  boroughs: <path d="M3.5 5.5l7-3 10 2.5-1.5 7.5-8 2.5-6-3z" />,
  // L-2c §2.3: a winding dashed path.
  walks: <path d="M1 11.5c5-6 9 2 14-3s6-3 8-3" strokeDasharray="3 2" />,
  // L-2c §2.4: the museum pictogram, small.
  sights: <path d="M7 6.5l5-3 5 3z M8.5 8v4.5 M12 8v4.5 M15.5 8v4.5 M6.5 13.5h11" />,
  // L-2d §3.6: a dotted outline, as the map draws an indicative boundary. PROPOSED L-2d.
  townCentres: (
    <rect
      className={styles.centre}
      x="3.5"
      y="3.5"
      width="17"
      height="9"
      rx="1"
      strokeDasharray="1 2"
      strokeLinecap="round"
    />
  ),
  // L-2e §4.9: one street at full ink, one faded. PROPOSED L-2e.
  aiStreets: (
    <>
      <path className={styles.faded} d="M8.5 1.5l6 13" />
      <path className={styles.named} d="M1 10.5h22" />
    </>
  ),
  // L-2i §B: a dot with a label line. PROPOSED L-2i.
  aiAreas: (
    <>
      <circle className={styles.named} cx="5.5" cy="8" r="2.5" />
      <path d="M11 8.5h11" />
    </>
  ),
};

export interface DisplaySampleProps {
  /** The row it stands beside. */
  kind: DisplayWords;
  className?: string;
}

export function DisplaySample({ kind, className }: DisplaySampleProps) {
  return (
    <svg
      className={cx(styles.sample, className)}
      viewBox="0 0 24 16"
      aria-hidden="true"
      focusable="false"
    >
      {SAMPLES[kind]}
    </svg>
  );
}
