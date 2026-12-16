// `Across landmarks` in the left panel (L-2e spec §4.13, I26): signed in only, never on start. The section names what
// it does and how much it reads, with the button `Read all {T} landmarks`; the reader and its results are a lazy chunk
// mounted on the first press. T and the plan come from the cached /points and /questions (no request of their own).
import { useQueryClient } from '@tanstack/react-query';
import { lazy, Suspense, useMemo } from 'react';
import { useLandmarks, useQuestions } from '../../api/queries';
import { useSession } from '../../auth/useSession';
import { MAGNET_ANSWERS_PER_LANDMARK } from '../../config';
import { copy } from '../../copy/en';
import { formatRange } from '../../lib/dates';
import { resolvePeriod } from '../../state/period';
import { getUrlState } from '../../state/urlState';
import { Button } from '../../ui/Button';
import { useMagnetState } from './magnetStore';
import { magnetPlan } from './model/magnetPlan';
import styles from './MagnetsSection.module.css';

const MagnetsPanel = lazy(async () => ({
  default: (await import('./MagnetsPanel')).MagnetsPanel,
}));

export function MagnetsSection() {
  const signedIn = useSession() === 'signedIn';
  const landmarks = useLandmarks().data;
  const questions = useQuestions(false).data;
  const state = useMagnetState();
  const queryClient = useQueryClient();
  const plan = useMemo(() => magnetPlan(landmarks, questions), [landmarks, questions]);

  if (!signedIn || plan === undefined) return null;
  const total = plan.landmarks.length;
  const requests = plan.questions + total * MAGNET_ANSWERS_PER_LANDMARK;

  /** The reader is a lazy module: loaded by the press, never on start. The period is the one shown now. */
  const start = (): void => {
    const period = resolvePeriod(getUrlState());
    void import('./magnetRead').then(({ startMagnetRead }) => {
      startMagnetRead(
        queryClient,
        plan.landmarks,
        { from: period.from, to: period.to },
        formatRange(period.from, period.to),
      );
    });
  };

  return (
    <section className={styles.section}>
      <h2 className={styles.heading}>{copy.magnets.heading}</h2>
      <p className={styles.intro}>{copy.magnets.intro}</p>
      {total === 0 ? (
        <p className={styles.note}>{copy.magnets.noLandmarks}</p>
      ) : state.kind !== 'idle' ? (
        <Suspense fallback={null}>
          <MagnetsPanel onStart={start} />
        </Suspense>
      ) : (
        <>
          <p className={styles.note}>
            {copy.magnets.before(total, requests, MAGNET_ANSWERS_PER_LANDMARK)}
          </p>
          {plan.inactive > 0 && (
            <p className={styles.note}>{copy.magnets.inactive(plan.inactive)}</p>
          )}
          <Button variant="secondary" className={styles.button} onClick={start}>
            {copy.magnets.read(total)}
          </Button>
        </>
      )}
    </section>
  );
}
