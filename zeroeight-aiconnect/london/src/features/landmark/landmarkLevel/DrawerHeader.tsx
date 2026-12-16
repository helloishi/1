// The landmark level's header, no taller than 140 px above the tabs (t:455): `Back to map` after a direct link
// (t:1895, O-20b), the title 20/26 as the API sends it with `×`, the meta line and the `Asked on …` line (t:1843)
// ending in `Show {date} only` (L-2 spec §2.3). The texts come ready-made (model/labels.ts); an empty one is not shown.
import type { RefObject } from 'react';
import { copy } from '../../../copy/en';
import { formatDate, type LondonDate } from '../../../lib/dates';
import { closeDrawer } from '../../../state/urlActions';
import { Button } from '../../../ui/Button';
import { IconButton } from '../../../ui/IconButton';
import { LoadingText } from '../../../ui/LoadingText';
import { SeparatedText } from '../../../ui/SeparatedText';
import { Separator } from '../../../ui/Separator';
import { useFocusWhenLost } from '../focus/useFocusWhenLost';
import { showOneDay } from '../state/drawerActions';
import styles from './DrawerHeader.module.css';

export interface DrawerHeaderProps {
  /** The title's h2, which takes focus when the drawer opens (focus/useFocusOnOpen). */
  headingRef: RefObject<HTMLHeadingElement | null>;
  /** The landmark's title; undefined until /points loads (a placeholder shows, spec §3 "Chain loading"). */
  title: string | undefined;
  /** `{type} · {neighbourhood} · {n answers} · last asked {date}`, with the parts known so far. */
  meta: string;
  /** `Asked on …`, or '' (spec §5.5.6). */
  askedOn: string;
  /** The day of `Show {date} only`, or undefined for no button (model/labels.ts, L-2 spec §2.3). */
  oneDay: LondonDate | undefined;
  showBackToMap: boolean;
  /** Focus was in the drawer: the title takes it if the level change lost it. */
  restoreFocus: boolean;
}

export function DrawerHeader({
  headingRef,
  title,
  meta,
  askedOn,
  oneDay,
  showBackToMap,
  restoreFocus,
}: DrawerHeaderProps) {
  useFocusWhenLost(headingRef, restoreFocus);

  return (
    <header className={styles.header}>
      {showBackToMap && (
        <Button variant="text" className={styles.backToMap} onClick={closeDrawer}>
          {copy.answer.backToMap}
        </Button>
      )}
      <div className={styles.titleRow}>
        <h2 ref={headingRef} tabIndex={-1} className={styles.title}>
          {title ?? <LoadingText />}
        </h2>
        <IconButton icon="close" label={copy.a11y.close} onClick={closeDrawer} />
      </div>
      {meta !== '' && (
        <p className={styles.meta}>
          <SeparatedText text={meta} />
        </p>
      )}
      {askedOn !== '' && (
        <p className={styles.meta}>
          {askedOn}
          {oneDay !== undefined && (
            <>
              {' '}
              <Separator />{' '}
              {/* It hides itself once clicked; the panel then takes focus (useRefocusAfterChange). */}
              <Button
                variant="text"
                className={styles.oneDay}
                onClick={() => {
                  showOneDay(oneDay);
                }}
              >
                {copy.drawer.showOneDay(formatDate(oneDay))}
              </Button>
            </>
          )}
        </p>
      )}
    </header>
  );
}
