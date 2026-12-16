// The 56 px header (t:236, t:1772; spec §2.2). Left: `08 zeroeight`, linking to the landing once LANDING_URL is set
// (plain text until then, O-17), the `London Through AI Eyes` button, which does the full reset (t:236), and the
// `Model` switch (L-2 §2.4). Right: `How we count` (L-2c §4.7, signed out too), then `Sign in` (c:18-19), or, signed
// in, `Service` (L-2c §4.2, while VITE_SERVICE_PANEL is on) and the contract's sign-out form (c:21-25). L-2e §4.10:
// `Share ▾` after `How we count`, signed in only. L-2l: `← AI check` first in the account slot, signed in. The public
// build (config PUBLIC_MODE) has no account: no account slot at all.
import type { FocusEvent } from 'react';
import { useSeenBy } from '../../api/queries';
import { useSession } from '../../auth/useSession';
import {
  AI_CHECK_PATH,
  LANDING_URL,
  PUBLIC_MODE,
  SERVICE_PANEL_ENABLED,
  SIGN_IN_PATH,
} from '../../config';
import { copy } from '../../copy/en';
import { MethodologyLink } from '../../features/methodology/MethodologyLink';
import { ModelSwitch } from '../../features/models/ModelSwitch';
import { ServiceButton } from '../../features/service/ServiceButton';
import { ShareMenu } from '../../features/share/ShareMenu';
import { fullReset } from '../../state/urlActions';
import { SignOutForm } from '../SignOutForm/SignOutForm';
import styles from './Header.module.css';

export function Header() {
  const signedIn = useSession() === 'signedIn';
  const seenBy = useSeenBy();
  // L-2m: seen by one business, the way back opens AI check's analytics of that business.
  const aiCheckHref =
    seenBy.kind === 'place'
      ? `${AI_CHECK_PATH}analytics?place=${String(seenBy.place.id)}`
      : AI_CHECK_PATH;

  return (
    <header className={styles.header}>
      {LANDING_URL === '' ? (
        <span className={styles.brand}>{copy.app.brand}</span>
      ) : (
        <a className={styles.brand} href={LANDING_URL}>
          {copy.app.brand}
        </a>
      )}

      <button type="button" className={styles.title} onClick={fullReset}>
        {copy.app.title}
      </button>

      <div className={styles.switches} onFocus={revealKeyboardFocus}>
        <ModelSwitch />
      </div>

      <div className={styles.actions}>
        <MethodologyLink className={styles.howWeCount} />
        {/* L-2e §4.10: How we count · Share ▾ · Service · Sign out. */}
        {signedIn && <ShareMenu />}
      </div>

      {!PUBLIC_MODE && (
        <div className={styles.account}>
          {signedIn ? (
            <>
              {/* L-2l (owner): back to AI check, the same tab; first in the account slot, so phones keep it too. */}
              <a
                className={styles.back}
                href={aiCheckHref}
                aria-label={copy.header.backToAiCheckLabel}
              >
                <span aria-hidden="true">←</span> {copy.header.backToAiCheck}
              </a>
              {SERVICE_PANEL_ENABLED && <ServiceButton />}
              <SignOutForm />
            </>
          ) : (
            <a className={styles.signIn} href={SIGN_IN_PATH}>
              {copy.auth.signIn}
            </a>
          )}
        </div>
      )}
    </header>
  );
}

/**
 * The switches slot scrolls sideways when its chips do not fit (L-2 spec §2.4). Chrome leaves a control that is partly
 * in view where it is when Tab focuses it, cutting the chip and its outline; this shows it whole, keeping the slot's
 * scroll-padding for the outline. Keyboard focus only: a click's focus must not move the chip under the pointer.
 */
function revealKeyboardFocus(event: FocusEvent<HTMLElement>): void {
  if (event.target.matches(':focus-visible')) {
    event.target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
}
