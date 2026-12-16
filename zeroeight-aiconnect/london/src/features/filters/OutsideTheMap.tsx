// `Outside the map ({n})`, shown only when n > 0 (t:1254; spec §2.2 item 6, O-18): a collapsed list of the landmarks
// that cannot be placed (no, unreadable or far-away coordinates; spec §5.5.1). A row opens that landmark's drawer
// (`anchor`, push); the camera stays, since there is no place on the map to move to. L-2h: a point drawn on the Europe
// view says `· on the Europe map`, and its row also switches to Europe (one history entry). The Europe file loads the
// first time the list opens (or Europe is shown), never at start.
import { useMemo, useState } from 'react';
import { copy } from '../../copy/en';
import { compareTitles } from '../../lib/collate';
import { useLandmarkPlacement } from '../../map/useLandmarkPlacement';
import { openOnEurope, selectLandmark } from '../../state/urlActions';
import { useUrlState } from '../../state/useUrlState';
import { europeIds } from '../europe/europePoints';
import { useEuropeData } from '../europe/useEuropeData';
import { Disclosure } from '../../ui/Disclosure';
import { ResultRow } from './ResultRow';
import styles from './OutsideTheMap.module.css';

export function OutsideTheMap() {
  const placement = useLandmarkPlacement();
  const [opened, setOpened] = useState(false);
  const { area } = useUrlState();
  const { points } = useEuropeData(opened || area === 'europe');
  const onEurope = useMemo(() => europeIds(points), [points]);
  const outside = useMemo(
    () => [...(placement?.outside ?? [])].sort((a, b) => compareTitles(a.title, b.title)),
    [placement],
  );

  if (outside.length === 0) return null;

  return (
    <Disclosure
      summary={copy.outside.title(outside.length)}
      onToggle={(open) => {
        if (open) setOpened(true);
      }}
    >
      <ul className={styles.list}>
        {outside.map((landmark) => {
          const europe = onEurope.has(landmark.id);
          const title = landmark.title ?? copy.landmark.untitled;
          return (
            <li key={landmark.id}>
              <button
                type="button"
                className={styles.row}
                onClick={() => {
                  if (europe) openOnEurope(landmark.id);
                  else selectLandmark(landmark.id);
                }}
              >
                <ResultRow
                  title={europe ? `${title} ${copy.separator} ${copy.outside.onEurope}` : title}
                  type={landmark.typeTitle}
                />
              </button>
            </li>
          );
        })}
      </ul>
    </Disclosure>
  );
}
