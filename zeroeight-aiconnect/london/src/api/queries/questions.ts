// GET /questions (c:210; point_id c:111, "point present = geo" c:539), fetched once per session beside /points
// (L-2 spec §2.10, Revision 3 R-5): the map's `Not asked yet`, the drawer's chain and the nearest landmarks with
// questions all read this one cache entry, so it is requested once.
// L-2d §4: questions about access (lib/accessQuestions.ts) are taken out here, the one place every use reads, so they
// and their answers are never requested or drawn; the service panel counts them. Whether a landmark was asked at all
// reads the whole list (useAllQuestions), so a landmark asked only about access is never called `Not asked yet`.
// L-2m: with `as` set (`Seen by`), both hooks return only that business's questions, so every use (the landmarks'
// look, the drawer, search, the panels) sees the map as that business; while its lists load they return nothing yet.
// The public build (config PUBLIC_MODE) has no `Seen by`: no business lists, `as` ignored, every question shown.
import { queryOptions, useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { PUBLIC_MODE } from '../../config';
import { isAccessQuestion } from '../../lib/accessQuestions';
import { useUrlState } from '../../state/useUrlState';
import { getQuestions } from '../endpoints';
import { toBusinessPlaces, toQuestion } from '../mapAdapter';
import type { BusinessPlace, Id, Question } from '../model';
import { useOfferingsQuery, usePlacesQuery } from './business';
import { queryKeys } from './keys';
import { viewOf, type QueryView } from './queryView';
import { ONCE_PER_SESSION, useSignedIn } from './session';

/** Module-level, so TanStack keeps each selection while the cached list is the same. */
function shownQuestions(questions: Question[]): Question[] {
  return questions.filter((question) => !isAccessQuestion(question.text));
}

function accessQuestionCount(questions: Question[]): number {
  return questions.filter((question) => isAccessQuestion(question.text)).length;
}

const allQuestions = {
  queryKey: queryKeys.questions,
  queryFn: async ({ signal }: { signal: AbortSignal }) =>
    (await getQuestions({ signal })).map(toQuestion),
  ...ONCE_PER_SESSION,
};

/**
 * The one definition of the /questions query: every observer of `queryKeys.questions` is built from it, and sees the
 * list without access questions.
 */
export const questionsQueryOptions = queryOptions({ ...allQuestions, select: shownQuestions });

/** Every question but those about access, adapted. Fetched once `enabled` is true while signed in; disabled, it still reads the cache. */
export function useQuestions(enabled: boolean): QueryView<Question[]> {
  const signedIn = useSignedIn();
  return useScoped(viewOf(useQuery({ ...questionsQueryOptions, enabled: signedIn && enabled })));
}

/**
 * Every question, access questions included, for one thing only: whether a landmark has been asked at all (its map
 * state, and the drawer's line for a landmark asked only about access). Never for anything that shows answers.
 */
export function useAllQuestions(enabled: boolean): QueryView<Question[]> {
  const signedIn = useSignedIn();
  return useScoped(viewOf(useQuery({ ...allQuestions, enabled: signedIn && enabled })));
}

// ---------------------------------------------------------------- Seen by (L-2m)

/** `Seen by`: all landmarks, one business, or `as` set while the lists that resolve it are still loading. */
export type SeenBy =
  { kind: 'all' } | { kind: 'loading' } | { kind: 'place'; place: BusinessPlace };

/**
 * The businesses `Seen by` lists: those whose questions are asked from at least one landmark (mapAdapter
 * toBusinessPlaces). Reads the whole question list, unscoped. Undefined until /places, /offerings and /questions load.
 * The public build: none, at once (/places and /offerings are never requested).
 */
export function useBusinessPlaces(): QueryView<BusinessPlace[]> {
  const signedIn = useSignedIn();
  const places = usePlacesQuery();
  const offerings = useOfferingsQuery();
  const questions = useQuery({ ...allQuestions, enabled: signedIn });
  const data = useMemo(
    () =>
      places.data === undefined || offerings.data === undefined || questions.data === undefined
        ? undefined
        : toBusinessPlaces(places.data, offerings.data, questions.data),
    [places.data, offerings.data, questions.data],
  );
  if (PUBLIC_MODE) return NO_BUSINESSES;
  const failed =
    places.status === 'error' || offerings.status === 'error' || questions.status === 'error';
  return {
    data,
    status: data !== undefined ? 'success' : failed ? 'error' : 'pending',
    isFetching: places.isFetching || offerings.isFetching || questions.isFetching,
  };
}

/** The public build's `Seen by` list: one constant, so its users' memos never change. */
const NO_BUSINESSES: QueryView<BusinessPlace[]> = {
  data: [],
  status: 'success',
  isFetching: false,
};

/**
 * What `as` means now. An id that names no listed business (not this account's, or with no landmark questions), and
 * lists that failed, read as all landmarks: the picker then shows `All landmarks`, never a business it cannot show.
 */
export function useSeenBy(): SeenBy {
  const { as } = useUrlState();
  const businesses = useBusinessPlaces();
  return useMemo((): SeenBy => {
    if (as === undefined || PUBLIC_MODE) return { kind: 'all' };
    if (businesses.data === undefined) {
      return businesses.status === 'error' ? { kind: 'all' } : { kind: 'loading' };
    }
    const place = businesses.data.find((candidate) => candidate.id === as);
    return place === undefined ? { kind: 'all' } : { kind: 'place', place };
  }, [as, businesses.data, businesses.status]);
}

/** A question list as `Seen by` sees it: unchanged for all landmarks, only the business's own for one, none yet while loading. */
function useScoped(view: QueryView<Question[]>): QueryView<Question[]> {
  const seenBy = useSeenBy();
  const data = useMemo(() => {
    if (view.data === undefined || seenBy.kind === 'all') return view.data;
    if (seenBy.kind === 'loading') return undefined;
    const own = seenBy.place.offeringIds;
    return view.data.filter(
      (question) => question.offeringId !== null && own.has(question.offeringId),
    );
  }, [view.data, seenBy]);
  if (seenBy.kind === 'loading' && view.data !== undefined) {
    return { data: undefined, status: 'pending', isFetching: true };
  }
  return { ...view, data };
}

/** The landmark has questions, all of them about access (the drawer's line instead of `Not asked yet`); cache only. */
export function useAskedOnlyAboutAccess(landmarkId: Id): boolean {
  const questions = useAllQuestions(false).data ?? [];
  const own = questions.filter((question) => question.landmarkId === landmarkId);
  return own.length > 0 && own.every((question) => isAccessQuestion(question.text));
}

/** How many questions about access the loaded list holds (the service panel); reads the cache only. */
export function useAccessQuestionCount(): number | undefined {
  return useQuery(queryOptions({ ...allQuestions, select: accessQuestionCount, enabled: false }))
    .data;
}
