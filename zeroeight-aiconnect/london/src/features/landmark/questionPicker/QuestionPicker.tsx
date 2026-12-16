// The `Question` dropdown at the top of the Places and Answers tabs (L-2 spec §2.2; t:1759, t:461): `All questions`,
// then every geo question of the landmark with its answer count, in the generic filter combobox (§2.5.1). A choice
// writes `q` (replace) and stays on the tab. It replaces the Answers question chips (O-47).
import { useId, useMemo } from 'react';
import type { Answer, Id, Question } from '../../../api/model';
import { copy } from '../../../copy/en';
import { FilterCombobox } from '../../../ui/FilterCombobox';
import { countByQuestion, type SliceFilters } from '../model/slice';
import { chooseQuestion } from '../state/drawerActions';
import {
  ALL_QUESTIONS_OPTION,
  questionChoice,
  questionField,
  questionOptions,
} from './questionOptions';
import styles from './QuestionPicker.module.css';

export interface QuestionPickerProps {
  geoQuestions: readonly Question[];
  /** inPeriod(P): the counts follow the period and the model filter, with `q` ignored (t:1835). */
  inPeriod: readonly Answer[];
  filters: Pick<SliceFilters, 'llm'>;
  /** The URL's `q`. */
  q: readonly Id[];
}

export function QuestionPicker({ geoQuestions, inPeriod, filters, q }: QuestionPickerProps) {
  const labelId = useId();
  const options = useMemo(
    () => questionOptions(geoQuestions, countByQuestion(inPeriod, filters.llm)),
    [geoQuestions, inPeriod, filters.llm],
  );
  const field = questionField(geoQuestions, q);

  function choose(optionId: string): void {
    const choice = questionChoice(optionId, q);
    if (choice.kind === 'all') {
      chooseQuestion(undefined);
    } else if (choice.kind === 'one') {
      chooseQuestion(choice.questionId);
    }
  }

  return (
    <div className={styles.picker}>
      {/* A span, not a heading, so the tab's own h3 stays its outline (§2.2). */}
      <span id={labelId} className={styles.label}>
        {copy.questions.label}
      </span>
      <FilterCombobox
        labelId={labelId}
        listLabel={copy.questions.label}
        value={field.value}
        options={options}
        chosenId={field.chosenId}
        allOptionId={ALL_QUESTIONS_OPTION}
        noMatches={copy.questions.noMatches}
        onChoose={choose}
      />
    </div>
  );
}
