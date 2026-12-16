// The title block's one-line form while a landmark is open: `London Through AI Eyes · About` (t:1719). `About` opens
// the About sheet under the line; the same button or Escape closes it, and it never re-expands the H1 (O-31).
// The sheet's open state lives here, so it starts closed each time the block collapses.
import { useId, useState } from 'react';
import { copy } from '../../copy/en';
import { useEscapeLayer } from '../../hooks/useEscapeLayer';
import { Button } from '../../ui/Button';
import { Separator } from '../../ui/Separator';
import { AboutSheet } from './AboutSheet';
import styles from './CollapsedTitle.module.css';

export function CollapsedTitle() {
  const [aboutOpen, setAboutOpen] = useState(false);
  const sheetId = useId();

  useEscapeLayer('about', aboutOpen, () => {
    setAboutOpen(false);
  });

  return (
    <>
      <div className={styles.line}>
        <h1 className={styles.title}>{copy.intro.collapsedTitle}</h1>
        <Separator className={styles.separator} />
        <Button
          variant="text"
          aria-expanded={aboutOpen}
          aria-controls={sheetId}
          onClick={() => {
            setAboutOpen(!aboutOpen);
          }}
        >
          {copy.intro.about}
        </Button>
      </div>
      <AboutSheet id={sheetId} open={aboutOpen} />
    </>
  );
}
