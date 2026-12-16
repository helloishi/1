// `Share ▾` in the header (L-2e §4.10; t:876), signed in only: a small disclosure, not an ARIA menu, holding
// `Postcard (PNG)…` and `Print / PDF…`. With no landmark open both are unavailable and say `Open a landmark first`.
// Escape or an action outside closes it; opening an export closes the tour and the town centre card, which never open
// together with the postcard or print (L-2e §5). Start code: the exports are lazy chunks (ShareHost).
import { useId, useRef, useState } from 'react';
import { copy } from '../../copy/en';
import { useEscapeLayer } from '../../hooks/useEscapeLayer';
import { cx } from '../../lib/cx';
import { useOpenLandmark } from '../../state/useOpenLandmark';
import { Button } from '../../ui/Button';
import { Icon } from '../../ui/Icon';
import { useCloseOutside } from '../display/useCloseOutside';
import { endTour } from '../tour/tourStore';
import { closeTownCentre } from '../townCentre/townCentreStore';
import { openShare, type ShareOpen } from './shareStore';
import styles from './ShareMenu.module.css';

export function ShareMenu() {
  const [open, setOpen] = useState(false);
  const landmarkOpen = useOpenLandmark() !== undefined;
  const container = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const noteId = useId();

  function closeToButton(): void {
    setOpen(false);
    button.current?.focus();
  }

  useEscapeLayer('share', open, closeToButton);
  useCloseOutside(container, open, () => {
    setOpen(false);
  });

  function start(what: Exclude<ShareOpen, 'none'>): void {
    if (!landmarkOpen) return;
    setOpen(false);
    endTour();
    closeTownCentre();
    openShare(what, button.current);
  }

  return (
    <div ref={container} className={styles.share}>
      <Button
        ref={button}
        variant="text"
        className={styles.button}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => {
          if (open) closeToButton();
          else setOpen(true);
        }}
      >
        {copy.share.button}
        <Icon name="chevron" className={cx(open && styles.chevronOpen)} />
      </Button>
      <div id={panelId} className={styles.panel} hidden={!open}>
        <Button
          variant="text"
          className={styles.item}
          aria-haspopup="dialog"
          aria-disabled={!landmarkOpen || undefined}
          aria-describedby={landmarkOpen ? undefined : noteId}
          onClick={() => {
            start('postcard');
          }}
        >
          {copy.share.postcard}
        </Button>
        <Button
          variant="text"
          className={styles.item}
          aria-disabled={!landmarkOpen || undefined}
          aria-describedby={landmarkOpen ? undefined : noteId}
          onClick={() => {
            start('print');
          }}
        >
          {copy.share.print}
        </Button>
        {!landmarkOpen && (
          <p id={noteId} className={styles.note}>
            {copy.share.needLandmark}
          </p>
        )}
      </div>
    </div>
  );
}
