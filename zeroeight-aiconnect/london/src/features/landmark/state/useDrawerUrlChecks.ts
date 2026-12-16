// Step 2 of URL validation for the drawer's own parameters (spec §4.3): `q` against the landmark's geo questions,
// `answer` against its counted answers, `m` against that answer's mentions, `llm` against /llms and every answer row
// of the session (c:442; L-2 §2.4 F6). Each runs only after its data succeeded, so a slow request never wipes a link.

import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { seenModelIds, useMentionsOf, useModels } from '../../../api/queries';
import { copy } from '../../../copy/en';
import { announce } from '../../../lib/announcer';
import { dropInvalid } from '../../../state/urlActions';
import type { LandmarkView } from './useLandmarkView';

type CheckedView = Pick<
  LandmarkView,
  'urlState' | 'geoQuestions' | 'complete' | 'openAnswer' | 'answerMissing'
>;

export function useDrawerUrlChecks({
  urlState,
  geoQuestions,
  complete,
  openAnswer,
  answerMissing,
}: CheckedView): void {
  const queryClient = useQueryClient();
  const models = useModels();
  const openMentions = useMentionsOf(openAnswer?.id);
  const { q, m, llm } = urlState;

  // `q`: only geo questions of this landmark (t:303). /questions is fetched once per session, so loaded = succeeded.
  useEffect(() => {
    if (geoQuestions === undefined || q.length === 0) return;
    const valid = q.filter((id) => geoQuestions.some((question) => question.id === id));
    if (valid.length !== q.length) dropInvalid({ q: valid });
  }, [geoQuestions, q]);

  // `answer`: the landmark level opens instead, and says so (spec §3 "Answer not found").
  useEffect(() => {
    if (!answerMissing) return;
    dropInvalid({ answer: null, m: null });
    announce(copy.answer.notFound);
  }, [answerMissing]);

  // `m`: a 1-based ordinal within the open answer's mentions (O-23); an answer with no analysis yet has none.
  useEffect(() => {
    const mentions = openMentions.status === 'success' ? openMentions.data : undefined;
    if (m === undefined || mentions === undefined) return;
    const count = mentions.kind === 'mentions' ? mentions.mentions.length : 0;
    if (m > count) dropInvalid({ m: null });
  }, [m, openMentions.status, openMentions.data]);

  // `llm` (L-2 §2.4 F6): valid when /llms lists it or any answer row in the session's cache carries it, counted or
  // failed, so a model chosen at one landmark survives opening another (c:442 vs c:314-328). The cache is read here,
  // once the open landmark's rows are in it; changes elsewhere can only add valid ids, so nothing subscribes to them.
  useEffect(() => {
    if (llm.length === 0 || models.status !== 'success' || !complete) return;
    const known = new Set([
      ...(models.data ?? []).map((model) => model.id),
      ...seenModelIds(queryClient),
    ]);
    const valid = llm.filter((id) => known.has(id));
    if (valid.length !== llm.length) dropInvalid({ llm: valid });
  }, [llm, models.status, models.data, complete, queryClient]);
}
