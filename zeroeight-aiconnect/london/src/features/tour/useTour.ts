// The tour's state machine (L-2c §4.3): which stop the card shows, Back and Next, and the landmark each stop opens
// through the normal `selectLandmark` path, so the drawer, the URL, the browser's Back button and Escape work as
// usual. The stop the user asked for (`cursor`) lives in memory; skipped stops are passed over; the browser's Back to
// an earlier stop's landmark moves the card there too.
import { useEffect, useMemo, useState } from 'react';
import { useModels } from '../../api/queries';
import { useLandmarkPlacement } from '../../map/useLandmarkPlacement';
import { resolvePeriod } from '../../state/period';
import { selectLandmark } from '../../state/urlActions';
import { getUrlState } from '../../state/urlState';
import { useOpenLandmark } from '../../state/useOpenLandmark';
import { useUrlState } from '../../state/useUrlState';
import {
  loadUpTo,
  previousFill,
  resolveStops,
  shownIndex,
  tourView,
  type ResolvedStop,
  type TourView,
} from './tourStops';
import { TOUR_MIN_STOPS, TOUR_STOPS } from './tours';
import { useTourStates } from './useTourStates';

export interface Tour {
  view: TourView;
  /** The stop shown, while it is a landmark stop. */
  stop: ResolvedStop | undefined;
  canGoBack: boolean;
  canGoNext: boolean;
  back: () => void;
  next: () => void;
}

export function useTour(): Tour {
  const placement = useLandmarkPlacement();
  const stops = useMemo(() => resolveStops(TOUR_STOPS, placement?.onMap ?? []), [placement]);
  const urlState = useUrlState();
  const period = resolvePeriod(urlState);
  const filters = useMemo(
    () => ({ window: { from: period.from, to: period.to }, llm: urlState.llm }),
    [period.from, period.to, urlState.llm],
  );
  const llms = useModels();
  const models = llms.data;

  const [cursor, setCursor] = useState(0);
  // How far answers are loaded. It only grows: one stop ahead of the one shown (derived state, set while rendering).
  const [loaded, setLoaded] = useState(1);
  const states = useTourStates(stops, loaded, filters, models, llms.status === 'error');
  const view = tourView(states, cursor, TOUR_MIN_STOPS);
  const wanted = loadUpTo(states, view);
  if (wanted > loaded) setLoaded(wanted);

  // The browser's Back (or any other way) to an earlier stop's landmark brings the card along.
  const openLandmark = useOpenLandmark();
  const [seenLandmark, setSeenLandmark] = useState(openLandmark);
  if (openLandmark !== seenLandmark) {
    setSeenLandmark(openLandmark);
    const index = stops.findIndex(
      (stop, i) => stop.landmarkId === openLandmark && states[i]?.kind === 'fill',
    );
    if (index >= 0 && index !== shownIndex(view, stops.length)) setCursor(index);
  }

  // A newly shown stop opens its landmark, unless it is open already. Keyed by the landmark's id, so closing the
  // drawer by hand does not reopen it.
  const stop = view.kind === 'stop' ? stops[view.index] : undefined;
  const stopLandmark = stop?.landmarkId;
  useEffect(() => {
    if (stopLandmark !== undefined && getUrlState().anchor !== stopLandmark) {
      selectLandmark(stopLandmark);
    }
  }, [stopLandmark]);

  const shown = shownIndex(view, stops.length);
  const back = previousFill(states, shown);
  return {
    view,
    stop,
    canGoBack: back !== undefined,
    canGoNext: view.kind === 'stop',
    back: () => {
      if (back !== undefined) setCursor(back);
    },
    next: () => {
      setCursor(shown + 1);
    },
  };
}
