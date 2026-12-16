// The `Display ▾` button and its popover (t:225, t:249-253; L-2 spec §2.8): what the map shows, as switches that write
// `layers` and `ring` (L-2e: `View` with Night view first, writing `night`). An APG Disclosure: opening moves focus to the first switch; Escape or the button closes it and
// returns focus to the button; a pointerdown or focus outside closes it in place. Open state in memory (L-2 §0.4).
import { useEffect, useId, useRef, useState } from 'react';
import { useSession } from '../../auth/useSession';
import { copy } from '../../copy/en';
import { useEscapeLayer } from '../../hooks/useEscapeLayer';
import { cx } from '../../lib/cx';
import { useUrlState } from '../../state/useUrlState';
import { Button } from '../../ui/Button';
import { Icon } from '../../ui/Icon';
import { DisplaySection } from './DisplaySection';
import { shownGroups } from './displayRows';
import { useCloseOutside } from './useCloseOutside';
import { useKeepTallest } from './useKeepTallest';
import { ViewSection } from './ViewSection';
import styles from './DisplayControl.module.css';

export interface DisplayControlProps {
  /** Whether the archive's map is drawn (not the fallback): station marks, area names and shared-use streets. */
  tiled: boolean;
  className?: string;
}

export function DisplayControl({ tiled, className }: DisplayControlProps) {
  const [open, setOpen] = useState(false);
  const signedIn = useSession() === 'signedIn';
  const { layers, ring, sight, night } = useUrlState();
  const container = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const buttonId = useId();
  const panelId = useId();

  function closeToButton(): void {
    setOpen(false);
    button.current?.focus();
  }

  // The popover is open only while focus or the pointer is in it, so one Escape there closes it and nothing behind.
  useEscapeLayer('display', open, closeToButton);
  useCloseOutside(container, open, () => {
    setOpen(false);
  });
  useKeepTallest(panel, open);

  useEffect(() => {
    if (open) panel.current?.querySelector<HTMLElement>('[role="switch"]')?.focus();
  }, [open]);

  return (
    <div ref={container} className={className}>
      <Button
        ref={button}
        id={buttonId}
        variant="text"
        className={styles.button}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => {
          if (open) closeToButton();
          else setOpen(true);
        }}
      >
        {copy.display.button}
        <Icon name="chevron" className={cx(open && styles.chevronOpen)} />
      </Button>

      {/* The button's next sibling, so Tab goes from the button into it. */}
      <div
        ref={panel}
        id={panelId}
        role="group"
        aria-labelledby={buttonId}
        className={styles.panel}
        hidden={!open}
      >
        {/* L-2e §4.8: `View` first, signed out too. */}
        <ViewSection night={night} />
        {shownGroups(signedIn).map((group) => (
          <DisplaySection
            key={group}
            group={group}
            layers={layers}
            ring={ring}
            sight={sight}
            tiled={tiled}
          />
        ))}
      </div>
    </div>
  );
}
