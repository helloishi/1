// The public build's drawer when what it needs could not be loaded (api/queries/screenStates useDrawerFailures): the
// header, with the landmark's title once /points is in (else `Couldn't load`) and `×`, then one line and `Retry` in
// place of skeleton rows that would never end. On a phone the drawer covers the map's banner, so it says it itself.
import type { RefObject } from 'react';
import type { Id, Landmark } from '../../api/model';
import { copy } from '../../copy/en';
import { isOpenedByLink } from '../../state/urlState';
import { Button } from '../../ui/Button';
import { DrawerHeader } from './landmarkLevel/DrawerHeader';
import { landmarkTitle } from './model/labels';
import styles from './DrawerLoadError.module.css';

export interface DrawerLoadErrorProps {
  landmarkId: Id;
  /** From /points; undefined when that is what failed. */
  landmark: Landmark | undefined;
  /** Refetches the drawer's failed queries. */
  retry: () => void;
  /** The drawer's heading slot. */
  headingRef: RefObject<HTMLHeadingElement | null>;
  /** Focus was in the drawer: take it back if the change lost it. */
  restoreFocus: boolean;
}

export function DrawerLoadError({
  landmarkId,
  landmark,
  retry,
  headingRef,
  restoreFocus,
}: DrawerLoadErrorProps) {
  return (
    <div className={styles.level}>
      <DrawerHeader
        headingRef={headingRef}
        title={landmark === undefined ? copy.state.couldntLoad : landmarkTitle(landmark)}
        meta=""
        askedOn=""
        oneDay={undefined}
        showBackToMap={isOpenedByLink(landmarkId)}
        restoreFocus={restoreFocus}
      />
      <div className={styles.body}>
        <p className={styles.text}>{copy.state.drawerCouldntLoad}</p>
        <Button variant="secondary" onClick={retry}>
          {copy.state.retry}
        </Button>
      </div>
    </div>
  );
}
