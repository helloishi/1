// The open landmark's export facts (L-2e §4.11, §4.12), through the drawer's own view hook, so the postcard and the
// print read exactly the cached data the drawer shows (no request of their own beyond what the drawer would make).
// undefined until the drawer's numbers are complete: a count that is still growing would mislead. Memoised on the
// view's parts, so a dialog redraws only when they change.
import { useMemo } from 'react';
import type { Id } from '../../api/model';
import { PLACES_FRACTIONS } from '../../config';
import { landmarkTitle } from '../landmark/model/labels';
import { useLandmarkView } from '../landmark/state/useLandmarkView';
import { exportFacts, type ExportFacts } from './exportFacts';

export function useExportFacts(landmarkId: Id): ExportFacts | undefined {
  const { landmark, places, models, geoQuestions, urlState, filters } = useLandmarkView(landmarkId);
  const { q, sort } = urlState;
  const dateWindow = filters.window;
  return useMemo(
    () =>
      landmark === undefined || places === undefined
        ? undefined
        : exportFacts({
            title: landmarkTitle(landmark),
            position: landmark.position ?? undefined,
            places,
            models,
            geoQuestions,
            q,
            sort,
            fractions: PLACES_FRACTIONS,
            window: dateWindow,
          }),
    [landmark, places, models, geoQuestions, q, sort, dateWindow],
  );
}
