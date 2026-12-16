// The answer level's header (t:1894-1895; spec §2.2, §4.4): `Back to map` after a direct link (O-20b, placed as on
// the landmark level), the crumb `← {landmark title}`, which goes up to the landmark level (push, like Esc), and
// `×`, which closes the drawer. The crumb waits for its title (spec §3 "Chain loading"); Esc goes up meanwhile.
import type { Id, Landmark } from '../../../api/model';
import { copy } from '../../../copy/en';
import { closeDrawer, goUpOneLevel } from '../../../state/urlActions';
import { isOpenedByLink } from '../../../state/urlState';
import { Button } from '../../../ui/Button';
import { IconButton } from '../../../ui/IconButton';
import { landmarkTitle } from '../model/labels';
import styles from './AnswerHeader.module.css';

export interface AnswerHeaderProps {
  landmarkId: Id;
  /** From /points; undefined until it loads. */
  landmark: Landmark | undefined;
}

export function AnswerHeader({ landmarkId, landmark }: AnswerHeaderProps) {
  return (
    <header className={styles.header}>
      {isOpenedByLink(landmarkId) && (
        <Button variant="text" className={styles.backToMap} onClick={closeDrawer}>
          {copy.answer.backToMap}
        </Button>
      )}
      <div className={styles.row}>
        {landmark !== undefined && (
          <Button variant="text" className={styles.crumb} onClick={goUpOneLevel}>
            {copy.answer.crumb(landmarkTitle(landmark))}
          </Button>
        )}
        <IconButton
          icon="close"
          label={copy.a11y.close}
          className={styles.close}
          onClick={closeDrawer}
        />
      </div>
    </header>
  );
}
