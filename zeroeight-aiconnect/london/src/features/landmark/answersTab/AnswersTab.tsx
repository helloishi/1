// The Answers tab (t:464; spec §2.2): the warning (t:1388), the model chips, `Showing {x} of {y}` once the chain is
// complete (with `· {k} empty answers left out` while the service panel is on, L-2c §4.2), and the feed, which fills
// as /responses arrive (texts first, highlights as mentions arrive). The question filter is the `Question` dropdown
// above the tab (L-2 spec §2.2). Skeleton rows while nothing has arrived yet.
import { useMemo, useState } from 'react';
import type { AnswerMentions, Id, Model, Question } from '../../../api/model';
import { copy } from '../../../copy/en';
import { SkeletonRows } from '../../../ui/SkeletonRows';
import { TabSection } from '../landmarkLevel/TabSection';
import type { LandmarkSlice, SliceFilters } from '../model/slice';
import { AnswerFeed } from './AnswerFeed';
import { AnswerFilters } from './AnswerFilters';
import styles from './AnswersTab.module.css';

export interface AnswersTabProps {
  answers: LandmarkSlice;
  filters: SliceFilters;
  /** The chain is complete: the counter is final. */
  complete: boolean;
  geoQuestions: readonly Question[] | undefined;
  models: readonly Model[] | undefined;
  mentionsByAnswer: ReadonlyMap<Id, AnswerMentions>;
  /** The drawer's scroll area, for the virtualised feed. */
  scrollElement: HTMLElement | null;
  /** Empty answers in the current filters, said after the counter while the service panel is on (L-2c §4.2). */
  emptyLeftOut: number;
}

const SKELETON_ROWS = 6;

export function AnswersTab({
  answers,
  filters,
  complete,
  geoQuestions,
  models,
  mentionsByAnswer,
  scrollElement,
  emptyLeftOut,
}: AnswersTabProps) {
  const [above, setAbove] = useState<HTMLDivElement | null>(null);
  const questionTexts = useMemo(
    () => new Map((geoQuestions ?? []).map((question) => [question.id, question.text])),
    [geoQuestions],
  );
  const nothingYet = answers.filtered.length === 0 && !complete;

  return (
    <TabSection heading={copy.answers.heading}>
      <div ref={setAbove} className={styles.above}>
        <p className={styles.warning}>{copy.answers.warning}</p>
        {!nothingYet && (
          <AnswerFilters inPeriod={answers.inPeriod} filters={filters} models={models} />
        )}
        {complete && (
          <p className={styles.counter}>
            {copy.answers.showing(answers.filtered.length, answers.inPeriod.length)}
            {emptyLeftOut > 0 && ` ${copy.separator} ${copy.places.emptyLeftOut(emptyLeftOut)}`}
          </p>
        )}
      </div>
      {nothingYet ? (
        <SkeletonRows rows={SKELETON_ROWS} />
      ) : (
        <AnswerFeed
          answers={answers.filtered}
          busy={!complete}
          scrollElement={scrollElement}
          above={above}
          questionTexts={questionTexts}
          models={models}
          mentionsByAnswer={mentionsByAnswer}
        />
      )}
    </TabSection>
  );
}
