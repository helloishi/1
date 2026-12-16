// The text of one answer: safe Markdown with its named places marked (spec §5.5.7, §5.7.3), or the one placeholder for
// a hidden text (t:507-516). Quote hiding needs №12, so 1.6.0 never reaches the second branch; it is kept so the
// renderer is ready for it (spec §5.3).
import type { Answer, Mention, Model } from '../../../api/model';
import { copy } from '../../../copy/en';
import { formatDate } from '../../../lib/dates';
import { Markdown } from '../../../ui/Markdown';
import { modelLabel } from '../model/labels';

export interface AnswerTextProps {
  answer: Answer;
  models: readonly Model[] | undefined;
  /** undefined while mentions load or when the answer has no analysis yet: no highlights. */
  mentions: readonly Mention[] | undefined;
  activeOrdinal?: number | undefined;
}

export function AnswerText({ answer, models, mentions, activeOrdinal }: AnswerTextProps) {
  if (answer.text.kind === 'hidden') {
    return (
      <p>{copy.quote.hidden(modelLabel(models, answer.modelId), formatDate(answer.londonDate))}</p>
    );
  }
  return (
    <Markdown markdown={answer.text.markdown} mentions={mentions} activeOrdinal={activeOrdinal} />
  );
}
