// `Couldn't load · Retry` at the top of the map region (t:286, t:1521; spec §3 "API error"): shown while a query on
// screen has failed after its one retry for a reason other than auth; the map and drawer keep their last data.
// `Retry`, a secondary button, refetches the failed queries only. The banner's arrival is announced once (t:900).
import { useFailedQueries } from '../../api/queries';
import { copy } from '../../copy/en';
import { useAnnounce } from '../../hooks/useAnnounce';
import { Button } from '../../ui/Button';
import styles from './ErrorBanner.module.css';

export function ErrorBanner() {
  const { hasFailures, retry } = useFailedQueries();

  useAnnounce(hasFailures ? copy.state.couldntLoad : undefined);

  if (!hasFailures) return null;

  return (
    <div className={styles.banner}>
      <p className={styles.text}>{copy.state.couldntLoad}</p>
      <Button variant="secondary" onClick={retry}>
        {copy.state.retry}
      </Button>
    </div>
  );
}
