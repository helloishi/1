// One row of the Display popover (t:253, t:1363; L-2 spec §2.8; L-2c §2): the switch with its label and mini sample,
// the line that explains it (the switch's description), and, only while the row is on, what belongs to it: the radius
// chips of `Walking distance`, the key of `Tube & rail`, `Walks` and `Town centres` (L-2d), the kind chips of `Places
// to know`. The switch
// that would leave no layer on is unavailable. Writes the URL only; the map follows it (useLayerVisibility).
import { lazy, Suspense, useId } from 'react';
import { copy } from '../../copy/en';
import {
  isLayerOn,
  isOnlyLayerOn,
  type DisplayRow,
  type LayerToken,
  type RingRadius,
} from '../../state/layers';
import type { SightKind } from '../../state/sights';
import { setLayerShown } from '../../state/urlActions';
import { Switch } from '../../ui/Switch';
import { DisplayLegend } from './DisplayLegend';
import { DisplaySample } from './DisplaySample';
import { explanationOf } from './displayRows';
import { RingChips } from './RingChips';
import styles from './DisplayToggle.module.css';

/** Loaded on the first switch-on of Places to know (L-2c §5.3): not part of the first map's code. */
const SightChips = lazy(() =>
  import('./SightChips').then((module) => ({ default: module.SightChips })),
);

export interface DisplayToggleProps {
  row: DisplayRow;
  /** The URL's `layers`: the tokens that are on, hidden ones included. */
  layers: readonly LayerToken[];
  /** The URL's `ring`. */
  ring: readonly RingRadius[];
  /** The URL's `sight`. */
  sight: readonly SightKind[];
  /** Whether the archive's map is drawn, for the lines and keys that depend on it. */
  tiled: boolean;
}

export function DisplayToggle({ row, layers, ring, sight, tiled }: DisplayToggleProps) {
  const labelId = useId();
  const explanationId = useId();
  const on = isLayerOn(row.token, layers);

  return (
    <div className={styles.row}>
      <Switch
        checked={on}
        unavailable={isOnlyLayerOn(row.token, layers)}
        aria-describedby={explanationId}
        onChange={(shown) => {
          setLayerShown(row.token, shown);
        }}
      >
        <span id={labelId} className={styles.label}>
          {copy.display[row.words]}
        </span>
        <DisplaySample kind={row.words} className={styles.sample} />
      </Switch>

      <p id={explanationId} className={styles.explanation}>
        {explanationOf(row, tiled)}
      </p>

      {/* Hidden, not greyed, while the row is off: no dead controls (L1 §2.2). */}
      {row.token === 'rings' && on && (
        <RingChips ring={ring} labelledBy={labelId} className={styles.chips} />
      )}
      {(row.token === 'rail' || row.token === 'walks' || row.token === 'centres') && on && (
        <DisplayLegend row={row.token} tiled={tiled} className={styles.legend} />
      )}
      {row.token === 'sights' && on && (
        <Suspense fallback={null}>
          <SightChips kinds={sight} labelledBy={labelId} className={styles.chips} />
        </Suspense>
      )}
    </div>
  );
}
