// The card over the map when there is no session (spec §3; c:18-19, O-6): signed out (no air_jwt, so no request was
// sent) or session expired (the API refused the token). A heading, a text and the `Sign in` link; the words are AI
// check's approved strings until the owner gives London's own (ai-connect/texts.js:27-31, PROPOSED).
import { useId } from 'react';
import { SIGN_IN_PATH } from '../../config';
import { copy } from '../../copy/en';
import { useAnnounce } from '../../hooks/useAnnounce';
import styles from './SignedOutCard.module.css';

export interface SignedOutCardProps {
  reason: 'signedOut' | 'expired';
}

export function SignedOutCard({ reason }: SignedOutCardProps) {
  const words = copy[reason];
  const headingId = useId();

  // An expired session is a change mid-visit, so it is said aloud; signed out is how the page opened.
  useAnnounce(reason === 'expired' ? copy.expired.title : undefined);

  return (
    <section className={styles.card} aria-labelledby={headingId}>
      <h2 id={headingId} className={styles.title}>
        {words.title}
      </h2>
      <p className={styles.text}>{words.text}</p>
      <a className={styles.signIn} href={SIGN_IN_PATH}>
        {words.signIn}
      </a>
    </section>
  );
}
