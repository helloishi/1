// The startup data, fetched once per session while signed in (spec §5.2): /points as landmarks, with /point_categories,
// /districts and /questions behind them (titles, `Not asked yet`: L-2 §2.10, R-5), and /llms with the first drawer or
// `llm` set (L-2 §2.6). Nothing per answer is requested before a landmark click (t:1216, t:1223).
import { useQuery } from '@tanstack/react-query';
import { getDistricts, getLlms, getPointCategories, getPoints } from '../endpoints';
import { toDistrict, toLandmarks, toModel, toPointCategory } from '../mapAdapter';
import type { District, Landmark, Model, PointCategory } from '../model';
import { queryKeys } from './keys';
import { useAllQuestions } from './questions';
import { viewOf, type QueryView } from './queryView';
import { ONCE_PER_SESSION, useSignedIn } from './session';

/** GET /districts: the Neighbourhood dropdown, search, district titles, the line above the map. */
export function useDistricts(): QueryView<District[]> {
  const signedIn = useSignedIn();
  return viewOf(
    useQuery({
      queryKey: queryKeys.districts,
      queryFn: async ({ signal }) => (await getDistricts({ signal })).map(toDistrict),
      enabled: signedIn,
      ...ONCE_PER_SESSION,
    }),
  );
}

/** GET /point_categories: type titles for points without the embedded object. */
export function usePointCategories(): QueryView<PointCategory[]> {
  const signedIn = useSignedIn();
  return viewOf(
    useQuery({
      queryKey: queryKeys.pointCategories,
      queryFn: async ({ signal }) => (await getPointCategories({ signal })).map(toPointCategory),
      enabled: signedIn,
      ...ONCE_PER_SESSION,
    }),
  );
}

/**
 * GET /llms: model labels. Use lookups.findModel for an id the list lacks (c:442). Fetched once `enabled` is true
 * while signed in (L-2 §2.6: the line above the map passes `llm` set); a disabled caller still reads what the
 * cache holds.
 */
export function useModels(enabled = true): QueryView<Model[]> {
  const signedIn = useSignedIn();
  return viewOf(
    useQuery({
      queryKey: queryKeys.llms,
      queryFn: async ({ signal }) => (await getLlms({ signal })).map(toModel),
      enabled: signedIn && enabled,
      ...ONCE_PER_SESSION,
    }),
  );
}

/**
 * GET /points as landmarks, titles filled from the reference lists and the state from /questions. Every caller gets
 * the same Landmark objects (mapAdapter.toLandmarks is memoised). A failed reference list never blocks the landmarks:
 * titles then come from the embedded objects or stay null (spec §5.7.1); without /questions every state is `unknown`.
 */
export function useLandmarks(): QueryView<Landmark[]> {
  const signedIn = useSignedIn();
  const points = useQuery({
    queryKey: queryKeys.points,
    queryFn: ({ signal }) => getPoints({ signal }),
    enabled: signedIn,
    ...ONCE_PER_SESSION,
  });
  const categories = usePointCategories();
  const districts = useDistricts();
  // Beside /points and after it in the request queue, so the map can draw each landmark's look at once (R-5). The
  // whole list (L-2d §4): a landmark asked only about access is not `Not asked yet`.
  const questions = useAllQuestions(true);

  return {
    data:
      points.data === undefined
        ? undefined
        : toLandmarks(points.data, categories.data, districts.data, questions.data),
    status: points.status,
    isFetching: points.isFetching,
  };
}
