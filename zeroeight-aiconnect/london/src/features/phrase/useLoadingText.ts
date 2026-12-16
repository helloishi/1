// The loading part of the line above the map, from the live query state: the open landmark's chain and /points
// (t:280, O-28). /questions loads at startup too (L-2 spec §2.10), so `Loading answers…` waits for an open landmark.
// Each new loading text is also announced once through the live region (t:900).
import { useChainLoading, useLandmarks } from '../../api/queries';
import { DEBOUNCE_MS } from '../../config';
import { useAnnounce } from '../../hooks/useAnnounce';
import { useBridgedText } from '../../hooks/useBridgedText';
import { useStillLoading } from '../../hooks/useStillLoading';
import { useOpenLandmark } from '../../state/useOpenLandmark';
import { loadingText } from './phraseText';

/**
 * Between the chain's /responses and its /analytics_data nothing is in flight for the 200 ms slice debounce (t:1300);
 * a loading text back within this gap is the same loading, said once.
 */
const CHAIN_HANDOVER_MS = 2 * DEBOUNCE_MS;

export function useLoadingText(): string | null {
  const landmarks = useLandmarks();
  const landmarkOpen = useOpenLandmark() !== undefined;
  const chainLoading = useChainLoading() && landmarkOpen;
  // Signed out, /points stays pending but never fetches: only pending and fetching is loading.
  const pointsLoading = landmarks.status === 'pending' && landmarks.isFetching;
  const chainOverdue = useStillLoading(chainLoading);
  const pointsOverdue = useStillLoading(pointsLoading);
  const text = loadingText({ chainLoading, chainOverdue, pointsOverdue });

  useAnnounce(useBridgedText(text, CHAIN_HANDOVER_MS) ?? undefined);

  return text;
}
