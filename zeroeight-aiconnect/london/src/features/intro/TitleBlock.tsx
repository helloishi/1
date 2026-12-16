// The title block at the top of the left panel (t:256, t:1715-1719; spec §2.2 item 1): the H1 and, always visible
// under it, the no-ads line (t:1717, decision 2). While a landmark is open the H1 collapses into
// `London Through AI Eyes · About`; that follows the open drawer and is never written to the URL (t:1719).
import { copy } from '../../copy/en';
import { useOpenLandmark } from '../../state/useOpenLandmark';
import { CollapsedTitle } from './CollapsedTitle';
import styles from './TitleBlock.module.css';

export function TitleBlock() {
  const landmarkOpen = useOpenLandmark() !== undefined;

  return (
    <div className={styles.titleBlock}>
      {landmarkOpen ? <CollapsedTitle /> : <h1 className={styles.h1}>{copy.intro.h1}</h1>}
      <p className={styles.noAds}>{copy.intro.noAds}</p>
    </div>
  );
}
