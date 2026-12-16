// L-2h (contract 1.8.1): the `Language` and `Time of day` chips above every tab, one choice each, `Any …` first. They
// set `lang` and `phase`, which narrow the landmark to its questions in that language and time of day before the slice
// (state/useLandmarkView), so every count below follows. A chip's number is the answers in the period, `llm` and `q`
// with its own row's filter ignored, like the model chips (t:1835). A row shows with two values here, or while set.
import { useId, useMemo } from 'react';
import type { Answer, Id, Question } from '../../../api/model';
import { copy } from '../../../copy/en';
import {
  inScope,
  questionFacets,
  showsFacet,
  type FacetValue,
  type QuestionScope,
} from '../../../lib/language';
import { setDayphase, setLanguage } from '../../../state/urlActions';
import { Chip } from '../../../ui/Chip';
import { SeparatedText } from '../../../ui/SeparatedText';
import { passesFilters, type SliceFilters } from '../model/slice';
import styles from './QuestionFacets.module.css';

export interface QuestionFacetsProps {
  /** Every geo question of the landmark. */
  questions: readonly Question[];
  /** inPeriod(P) before `lang` and `phase`. */
  inPeriod: readonly Answer[];
  filters: SliceFilters;
  scope: QuestionScope;
}

export function QuestionFacets({ questions, inPeriod, filters, scope }: QuestionFacetsProps) {
  const facets = useMemo(() => {
    const perQuestion = new Map<Id, number>();
    for (const answer of inPeriod) {
      if (passesFilters(answer, filters)) {
        perQuestion.set(answer.questionId, (perQuestion.get(answer.questionId) ?? 0) + 1);
      }
    }
    // Each row ignores its own filter and keeps the other.
    const countsIf = (keep: (question: Question) => boolean) =>
      new Map(questions.filter(keep).map(({ id }) => [id, perQuestion.get(id) ?? 0]));
    return questionFacets(
      questions,
      countsIf((question) => inScope(question, { ...scope, lang: undefined })),
      countsIf((question) => inScope(question, { ...scope, phase: undefined })),
    );
  }, [questions, inPeriod, filters, scope]);

  const t = copy.questionFilters;
  const phaseValues = facets.phases.length + (facets.noPhase ? 1 : 0);
  return (
    <>
      {showsFacet(facets.languages.length, scope.lang !== undefined) && (
        <FacetRow
          label={t.language}
          any={t.anyLanguage}
          values={facets.languages}
          chosen={scope.lang}
          chipText={(value) => t.chip(value.title, value.count)}
          choose={setLanguage}
        />
      )}
      {showsFacet(phaseValues, scope.phase !== undefined) && (
        <FacetRow
          label={t.phase}
          any={t.anyPhase}
          values={facets.phases}
          chosen={scope.phase}
          chipText={(value) =>
            t.phaseChip(t.phaseName(value.title, value.hours ?? ''), value.count)
          }
          choose={setDayphase}
        />
      )}
    </>
  );
}

interface FacetRowProps<K extends string | number> {
  label: string;
  any: string;
  values: readonly FacetValue<K>[];
  chosen: K | undefined;
  /** A chip's words, count included. */
  chipText: (value: FacetValue<K>) => string;
  choose: (key: K | null) => void;
}

function FacetRow<K extends string | number>({
  label,
  any,
  values,
  chosen,
  chipText: chipLabel,
  choose,
}: FacetRowProps<K>) {
  const labelId = useId();
  return (
    <div className={styles.row}>
      <span id={labelId} className={styles.label}>
        {label}
      </span>
      <div role="group" aria-labelledby={labelId} className={styles.chips}>
        <Chip
          pressed={chosen === undefined}
          onClick={() => {
            choose(null);
          }}
        >
          {any}
        </Chip>
        {values.map((value) => (
          <Chip
            key={value.key}
            pressed={chosen === value.key}
            onClick={() => {
              choose(chosen === value.key ? null : value.key);
            }}
          >
            <SeparatedText text={chipLabel(value)} />
          </Chip>
        ))}
      </div>
    </div>
  );
}
