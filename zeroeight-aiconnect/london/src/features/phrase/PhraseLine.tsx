// The line above the map (t:1757-1761; L-2 spec §2.6, O-37): `{lead} · {neighbourhood} · {models} · {period}`, then
// the loading text (t:280), `· Take a 2-minute tour` while it applies (L-2c §4.3) and, when any applied filter differs
// from its default, `· Reset filters`. The words give way
// with an ellipsis, their full form in `title` (L1 §2.3); the loading text is never cut. No landmark counter (№3).
import { useRef } from 'react';
import { useDistricts, useModels } from '../../api/queries';
import { useSession } from '../../auth/useSession';
import { copy } from '../../copy/en';
import { useFocusFallback } from '../../hooks/useFocusFallback';
import { useLandmarkPlacement } from '../../map/useLandmarkPlacement';
import { isLayerOn } from '../../state/layers';
import { resolvePeriod } from '../../state/period';
import { countAppliedFilters, resetFilters } from '../../state/urlActions';
import { useOpenLandmark } from '../../state/useOpenLandmark';
import { useUrlState } from '../../state/useUrlState';
import { Button } from '../../ui/Button';
import { SeparatedText } from '../../ui/SeparatedText';
import { Separator } from '../../ui/Separator';
import { TourButton } from '../tour/TourButton';
import { leadPart, modelsPart, neighbourhoodPart, periodPart, phraseText } from './phraseText';
import { useLoadingText } from './useLoadingText';
import styles from './PhraseLine.module.css';

export function PhraseLine() {
  const state = useUrlState();
  const signedIn = useSession() === 'signedIn';
  const landmarkOpen = useOpenLandmark() !== undefined;
  // Display's `Landmarks` (L-2 spec §2.8): with the landmarks hidden, the lead would ask for something invisible.
  const landmarksShown = isLayerOn('landmarks', state.layers);
  const districts = useDistricts().data;
  // /llms only once a model filter needs its labels; with a drawer open it is in the cache already (§2.6).
  const models = useModels(state.llm.length > 0).data;
  const placement = useLandmarkPlacement();
  const loading = useLoadingText();
  const line = useRef<HTMLParagraphElement>(null);
  // Where focus goes when the tour card closes with no drawer open (L-2c §4.3).
  useFocusFallback('phraseLine', line);

  const phrase = phraseText({
    lead: leadPart({ signedIn, landmarkOpen, landmarksShown }),
    neighbourhood: neighbourhoodPart(state.hood, districts, placement),
    models: modelsPart(state.llm, models),
    period: periodPart(resolvePeriod(state)),
    loading,
  });
  const filtersChanged = countAppliedFilters(state) > 0;

  function reset(): void {
    resetFilters();
    // The button hides itself; focus goes to the line it just changed instead of falling back to the page (§6.8).
    line.current?.focus();
  }

  return (
    <div className={styles.phraseLine}>
      <p ref={line} tabIndex={-1} className={styles.text} title={phrase.title}>
        <SeparatedText text={phrase.text} />
      </p>
      {phrase.loading !== null && (
        <>
          <Separator />
          <span className={styles.loading}>{phrase.loading}</span>
        </>
      )}
      <TourButton />
      {filtersChanged && (
        <>
          <Separator />
          <Button variant="text" className={styles.reset} onClick={reset}>
            {copy.filters.resetInline}
          </Button>
        </>
      )}
    </div>
  );
}
