// The Questions tab (t:463; spec §2.2, §3): every geo question as a toggle row, its text as asked and its answers in
// the current filters with `q` ignored; an empty slice's message sits above the rows. A click toggles the question in
// `q` and opens Answers (t:1883). L-2h (contract 1.8.1): under each text its language, time of day and days, only the
// parts our admin set; the list holds the questions in the `lang` and `phase` filters. `Suggest a question` is L-3.
import type { ReactNode } from 'react';
import type { Id, Question } from '../../../api/model';
import { copy } from '../../../copy/en';
import { cx } from '../../../lib/cx';
import { dayPlural, dayShort, hoursText } from '../../../lib/language';
import { VisuallyHidden } from '../../../ui/VisuallyHidden';
import { SkeletonRows } from '../../../ui/SkeletonRows';
import { TabSection } from '../landmarkLevel/TabSection';
import { toggleQuestionAndShowAnswers } from '../state/drawerActions';
import styles from './QuestionsTab.module.css';

export interface QuestionsTabProps {
  /** undefined until /questions loaded. */
  questions: readonly Question[] | undefined;
  /** The URL's `q`. */
  selected: readonly Id[];
  /** Answers per question; undefined until the chain is complete. */
  counts: ReadonlyMap<Id, number> | undefined;
  /** The empty state's sentence and buttons, when the slice is empty (emptyStates/EmptyTabBody). */
  emptyMessage?: ReactNode;
}

const SKELETON_ROWS = 4;

export function QuestionsTab({ questions, selected, counts, emptyMessage }: QuestionsTabProps) {
  return (
    <TabSection heading={copy.questions.heading}>
      {emptyMessage}
      {questions === undefined ? (
        <SkeletonRows rows={SKELETON_ROWS} />
      ) : (
        <ul className={styles.list}>
          {questions.map((question) => {
            const pressed = selected.includes(question.id);
            return (
              <li key={question.id}>
                <button
                  type="button"
                  aria-pressed={pressed}
                  className={cx(styles.row, pressed && styles.pressed)}
                  onClick={() => {
                    toggleQuestionAndShowAnswers(question.id);
                  }}
                >
                  <span className={styles.main}>
                    <span className={styles.text} dir="auto">
                      {question.text}
                    </span>
                    <QuestionMeta question={question} />
                  </span>
                  {counts !== undefined && (
                    <span className={styles.count}>
                      {copy.plural.answer(counts.get(question.id) ?? 0)}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </TabSection>
  );
}

/** `French · Morning 8–10 UTC · Fri, Sun`; no days set = `Every day` (backend answer 139). */
function QuestionMeta({ question }: { question: Question }) {
  const { language, dayphase, wdays } = question;
  const parts = [
    ...(language === null ? [] : [language.title]),
    ...(dayphase === null
      ? []
      : [copy.questionFilters.phaseName(dayphase.title, hoursText(dayphase))]),
    ...(wdays.length === 0 ? [copy.questions.everyDay] : []),
  ];
  return (
    <span className={styles.meta}>
      {parts.join(` ${copy.separator} `)}
      {wdays.length > 0 && (
        <>
          {parts.length > 0 && ` ${copy.separator} `}
          <span aria-hidden="true">{wdays.map(dayShort).join(', ')}</span>
          <VisuallyHidden>{copy.questions.askedOn(wdays.map(dayPlural))}</VisuallyHidden>
        </>
      )}
    </span>
  );
}
