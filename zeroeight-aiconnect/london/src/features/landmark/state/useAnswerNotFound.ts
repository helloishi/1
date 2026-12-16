// `This answer isn't available.` (spec §3, PROPOSED): the URL check drops a missing `answer` at once, so the notice
// remembers it for the landmark it belongs to, until an answer opens or another landmark is selected.
import { useState } from 'react';
import type { Id } from '../../../api/model';

export function useAnswerNotFound(landmarkId: Id, missing: boolean, answerOpen: boolean): boolean {
  const [noticeFor, setNoticeFor] = useState<Id | undefined>(undefined);

  // State adjusted while rendering, the React way to remember something a prop showed once.
  if (missing && noticeFor !== landmarkId) setNoticeFor(landmarkId);
  if (answerOpen && noticeFor !== undefined) setNoticeFor(undefined);

  return noticeFor === landmarkId;
}
