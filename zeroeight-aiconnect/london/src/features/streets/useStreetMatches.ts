// Which base map streets near the open landmark the readable answers of the current slice name (L-2e spec §4.9): the
// Words tab's list and the map's fading read the same result. The answers come from the drawer's cached queries
// (useLandmarkView), after the access adapter; the names from the map (streetStore). No request of its own.
import { useMemo } from 'react';
import type { Id } from '../../api/model';
import { useModels } from '../../api/queries';
import { copy } from '../../copy/en';
import { readableAnswers, type Readable } from '../../lib/textSignals/readableAnswers';
import { answersNamingAny, matchStreets, type StreetCount } from '../../lib/textSignals/streets';
import { useLandmarkView } from '../landmark/state/useLandmarkView';
import { modelComparison } from '../models/modelComparison';
import { useStreetNames, type StreetNames } from './streetStore';

export interface StreetMatches {
  readable: Readable | undefined;
  names: StreetNames;
  /** Undefined until both the answers and the names are ready. */
  streets: StreetCount[] | undefined;
  /** Readable answers: the denominator of every line. */
  read: number;
  /** Readable answers that name at least one of the streets. */
  naming: number;
  /** The slice has answers, but none has its places analysed yet. */
  noneAnalysed: boolean;
}

export function useStreetMatches(landmarkId: Id): StreetMatches {
  const view = useLandmarkView(landmarkId);
  const llms = useModels();
  const names = useStreetNames(landmarkId);
  const analysed = view.places?.analysed;

  const readable = useMemo(
    () =>
      analysed === undefined
        ? undefined
        : readableAnswers({
            analysed,
            rule: modelComparison(llms.data, llms.status === 'error'),
            marker: copy.answer.accessRemoved,
          }),
    [analysed, llms.data, llms.status],
  );

  const matched = useMemo(() => {
    if (readable?.kind !== 'ready' || names.kind !== 'ready') return undefined;
    const texts = readable.answers.map((item) => item.masked);
    const streets = matchStreets(texts, names.names, names.notStreets);
    return {
      streets,
      naming: answersNamingAny(
        texts,
        streets.map(({ name }) => name),
      ),
    };
  }, [readable, names]);

  return {
    readable,
    names,
    streets: matched?.streets,
    read: readable?.kind === 'ready' ? readable.answers.length : 0,
    naming: matched?.naming ?? 0,
    noneAnalysed:
      view.places !== undefined && view.places.analysedCount === 0 && view.places.sliceCount > 0,
  };
}
