// The Answers feed, newest first and virtualised with TanStack Virtual (t:917; spec §2.2), without a style attribute
// (spec §9.3 recipe): the spacer's height is `--list-h` and each row's offset `--row-y`, CSS custom properties set
// from code; rows have variable heights, so each is measured. A WAI-ARIA feed of articles.
import { useVirtualizer } from '@tanstack/react-virtual';
import { useId, useState } from 'react';
import type { Answer, AnswerMentions, Id, Model } from '../../../api/model';
import { px, setCssVar } from '../../../lib/cssVar';
import { mentionsToMark } from '../../../lib/highlight';
import { AnswerCard } from './AnswerCard';
import { useListOffset } from './useListOffset';
import styles from './AnswerFeed.module.css';

export interface AnswerFeedProps {
  /** slice(P), newest first. */
  answers: readonly Answer[];
  /** More answers may still arrive (the chain is not complete). */
  busy: boolean;
  /** The drawer's scroll area, which the feed shares with the content above it. */
  scrollElement: HTMLElement | null;
  /** The content above the feed in that area; the feed's offset is measured again when it resizes. */
  above: HTMLElement | null;
  questionTexts: ReadonlyMap<Id, string>;
  models: readonly Model[] | undefined;
  mentionsByAnswer: ReadonlyMap<Id, AnswerMentions>;
}

/** A first guess before a row is measured; answers are long Markdown texts. */
const ESTIMATED_ROW_PX = 480;

/** Rows rendered beyond the visible ones, so a short scroll never shows a gap. */
const OVERSCAN_ROWS = 2;

export function AnswerFeed({
  answers,
  busy,
  scrollElement,
  above,
  questionTexts,
  models,
  mentionsByAnswer,
}: AnswerFeedProps) {
  const feedId = useId();
  const [feed, setFeed] = useState<HTMLDivElement | null>(null);
  const scrollMargin = useListOffset(feed, above);

  // The virtualiser must re-render this component on every scroll; no React Compiler runs in this build, and the
  // expensive part, AnswerCard, is memoised by hand.
  // eslint-disable-next-line react-hooks/incompatible-library
  const virtualizer = useVirtualizer({
    count: answers.length,
    getScrollElement: () => scrollElement,
    estimateSize: () => ESTIMATED_ROW_PX,
    getItemKey: (index) => answers[index]?.id ?? index,
    overscan: OVERSCAN_ROWS,
    scrollMargin,
  });
  const totalSize = virtualizer.getTotalSize();

  return (
    <div ref={setFeed} role="feed" aria-busy={busy} className={styles.feed}>
      <div
        className={styles.spacer}
        ref={(element) => {
          if (element !== null) setCssVar(element, '--list-h', px(totalSize));
        }}
      >
        {virtualizer.getVirtualItems().map((item) => {
          const answer = answers[item.index];
          if (answer === undefined) return null;
          const questionElementId = `${feedId}-${String(answer.id)}`;
          return (
            <article
              key={item.key}
              data-index={item.index}
              // Only some articles are in the page, so each says its place in the whole list.
              aria-posinset={item.index + 1}
              aria-setsize={answers.length}
              aria-labelledby={questionElementId}
              className={styles.row}
              ref={(element) => {
                if (element === null) return;
                virtualizer.measureElement(element);
                // item.start counts from the top of the scroll area; rows sit in the spacer, already below the
                // content above the feed, so the offset leaves out that margin.
                setCssVar(element, '--row-y', px(item.start - scrollMargin));
              }}
            >
              <AnswerCard
                answer={answer}
                questionElementId={questionElementId}
                questionText={questionTexts.get(answer.questionId)}
                models={models}
                mentions={mentionsToMark(mentionsByAnswer.get(answer.id))}
              />
            </article>
          );
        })}
      </div>
    </div>
  );
}
