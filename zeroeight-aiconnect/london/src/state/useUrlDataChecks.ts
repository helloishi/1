// Step 2 of URL validation for the parameters whose data the app shell owns: an `anchor` that is not a point and a
// `hood` that is not a district are dropped, but only after their query succeeded, so a slow or failed request never
// wipes a valid link (spec §4.3). The drawer checks `q`, `answer`, `m` and `llm` itself. L-2h: a `lang` or `phase` no
// question carries (in /questions, which the map loads at start) is dropped too.
import { useEffect } from 'react';
import { useDistricts, useLandmarks, useQuestions } from '../api/queries';
import { dropInvalid } from './urlActions';
import { useUrlState } from './useUrlState';

export function useUrlDataChecks(): void {
  const { anchor, hood, lang, phase } = useUrlState();
  const landmarks = useLandmarks();
  const districts = useDistricts();
  const questions = useQuestions(lang !== undefined || phase !== undefined);

  useEffect(() => {
    if (anchor === undefined || landmarks.status !== 'success') return;
    if (!landmarks.data?.some((landmark) => landmark.id === anchor)) dropInvalid({ anchor: null });
  }, [anchor, landmarks.status, landmarks.data]);

  useEffect(() => {
    if (hood === undefined || districts.status !== 'success') return;
    if (!districts.data?.some((district) => district.id === hood)) dropInvalid({ hood: null });
  }, [hood, districts.status, districts.data]);

  useEffect(() => {
    if ((lang === undefined && phase === undefined) || questions.status !== 'success') return;
    const all = questions.data ?? [];
    if (lang !== undefined && !all.some((q) => q.language?.code === lang)) {
      dropInvalid({ lang: null });
    }
    if (phase !== undefined && !all.some((q) => q.dayphase?.id === phase)) {
      dropInvalid({ phase: null });
    }
  }, [lang, phase, questions.status, questions.data]);
}
