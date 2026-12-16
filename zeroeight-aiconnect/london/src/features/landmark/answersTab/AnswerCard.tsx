// One item of the Answers feed (t:464; spec §2.2): the question text, the answer in full as an AIQuote with its
// service line, safe Markdown and the named places marked, then `Read full answer`. Memoised, so scrolling the
// virtualised feed re-renders only the row wrappers, never the parsed answers.
import { memo } from 'react';
import type { Answer, Mention, Model } from '../../../api/model';
import { copy } from '../../../copy/en';
import { openAnswer } from '../../../state/urlActions';
import { AIQuote } from '../../../ui/AIQuote';
import { Button } from '../../../ui/Button';
import { AnswerText } from '../answerLevel/AnswerText';
import { serviceLine } from '../model/labels';
import styles from './AnswerCard.module.css';

export interface AnswerCardProps {
  answer: Answer;
  /** The id the feed's article is labelled by. */
  questionElementId: string;
  questionText: string | undefined;
  models: readonly Model[] | undefined;
  mentions: readonly Mention[] | undefined;
}

export const AnswerCard = memo(function AnswerCard({
  answer,
  questionElementId,
  questionText,
  models,
  mentions,
}: AnswerCardProps) {
  return (
    <div className={styles.card}>
      <p id={questionElementId} className={styles.question} dir="auto">
        {questionText}
      </p>
      <AIQuote serviceLine={serviceLine(answer, models)}>
        <AnswerText answer={answer} models={models} mentions={mentions} />
      </AIQuote>
      <Button
        variant="text"
        className={styles.readFull}
        onClick={() => {
          openAnswer(answer.id);
        }}
      >
        {copy.answer.readFull}
      </Button>
    </div>
  );
});
