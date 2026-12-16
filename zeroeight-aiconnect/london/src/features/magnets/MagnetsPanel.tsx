// AI magnets' panel (L-2e spec §4.13), a lazy chunk: starts the read when mounted from the button, shows a native
// progress bar, `Reading {r} of {T} landmarks · {n} answers` and Stop; then the places named near 2 or more of the
// landmarks read, grouped by how many, alphabetical inside a group, each opening to its landmarks with their
// fractions (a button opens that landmark), and always what was read and what "near" means.
import { useEffect, useId, useMemo, useState } from 'react';
import { copy } from '../../copy/en';
import { cx } from '../../lib/cx';
import { selectLandmark } from '../../state/urlActions';
import { Button } from '../../ui/Button';
import { Icon } from '../../ui/Icon';
import { SeparatedText } from '../../ui/SeparatedText';
import { magnetResult, type MagnetPlace } from './model/magnets';
import { stopMagnetRead } from './magnetRead';
import { useMagnetState, type MagnetState } from './magnetStore';
import styles from './MagnetsPanel.module.css';

export interface MagnetsPanelProps {
  /** Starts a new read (`Read again`). */
  onStart: () => void;
}

export function MagnetsPanel({ onStart }: MagnetsPanelProps) {
  const state = useMagnetState();
  // Leaving (sign out, the section gone) stops a running read.
  useEffect(() => stopMagnetRead, []);

  if (state.kind === 'idle') return null;
  return state.kind === 'running' ? (
    <div className={styles.panel}>
      <progress className={styles.progress} max={state.total} value={state.read} />
      <p className={styles.note}>
        <SeparatedText text={copy.magnets.progress(state.read, state.total, state.answers)} />
      </p>
      <Button variant="secondary" className={styles.button} onClick={stopMagnetRead}>
        {copy.magnets.stop}
      </Button>
    </div>
  ) : (
    <MagnetResults state={state} onAgain={onStart} />
  );
}

interface MagnetResultsProps {
  state: Extract<MagnetState, { kind: 'finished' }>;
  onAgain: () => void;
}

function MagnetResults({ state, onAgain }: MagnetResultsProps) {
  const result = useMemo(() => magnetResult(state.reads), [state.reads]);
  const endLine = {
    done: undefined,
    stopped: copy.magnets.stopped(state.read, state.total),
    capped: copy.magnets.capped(state.read, state.total),
    failed: copy.magnets.failed(state.read, state.total),
  }[state.end];

  return (
    <div className={styles.panel}>
      {endLine !== undefined && <p className={styles.line}>{endLine}</p>}
      {result.groups.length === 0 ? (
        <p className={styles.line}>{copy.magnets.none(result.landmarksRead)}</p>
      ) : (
        result.groups.map((group) => (
          <div key={group.count} className={styles.group}>
            <h3 className={styles.groupHeading}>
              {copy.magnets.group(group.count, result.landmarksRead)}
            </h3>
            <ul className={styles.places}>
              {group.places.map((place) => (
                <MagnetRow key={place.placeKey} place={place} />
              ))}
            </ul>
          </div>
        ))
      )}
      <p className={styles.note}>
        {copy.magnets.always(result.landmarksRead, state.total, result.answers, state.period)}
      </p>
      <Button variant="text" className={styles.button} onClick={onAgain}>
        {copy.magnets.again}
      </Button>
    </div>
  );
}

function MagnetRow({ place }: { place: MagnetPlace }) {
  const [open, setOpen] = useState(false);
  const regionId = useId();
  return (
    <li className={styles.place}>
      <button
        type="button"
        className={styles.toggle}
        aria-expanded={open}
        aria-controls={regionId}
        aria-label={copy.magnets.placeLabel(place.title, place.landmarks.length)}
        onClick={() => {
          setOpen(!open);
        }}
      >
        <Icon name="chevron" className={cx(styles.chevron, open && styles.chevronOpen)} />
        <span dir="auto">{place.title}</span>
      </button>
      <ul id={regionId} hidden={!open} className={styles.landmarks}>
        {place.landmarks.map((landmark) => (
          <li key={landmark.landmarkId}>
            <Button
              variant="text"
              className={styles.landmark}
              onClick={() => {
                selectLandmark(landmark.landmarkId);
              }}
            >
              <SeparatedText
                text={copy.magnets.share(landmark.title, landmark.named, landmark.analysed)}
              />
            </Button>
          </li>
        ))}
      </ul>
    </li>
  );
}
