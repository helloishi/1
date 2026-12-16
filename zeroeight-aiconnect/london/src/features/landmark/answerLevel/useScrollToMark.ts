// The mention named by `m` is scrolled into view in the answer text (t:1395; spec §2.2), when the answer level opens
// with it and whenever a row of `Places AI named` sets it. Its marks carry aria-current (lib/highlight.ts).
import { useEffect, type RefObject } from 'react';
import type { AnswerMentions } from '../../../api/model';

export function useScrollToMark(
  text: RefObject<HTMLElement | null>,
  activeOrdinal: number | undefined,
  mentions: AnswerMentions | undefined,
): void {
  useEffect(() => {
    if (activeOrdinal === undefined || mentions === undefined) return;
    text.current?.querySelector('mark[aria-current="true"]')?.scrollIntoView({ block: 'center' });
  }, [text, activeOrdinal, mentions]);
}
