// `Where models disagree` under the Places table (L-2c §4.4; Q-12 night default (a) + (a′)): two model pickers,
// defaulting to the two models with the most analysed answers here, then `Only {A} · Both · Only {B}` with each
// place's two fractions. Only models with 24 analysed answers (COMPARE_MIN) can be picked; with fewer than two such
// models, only `Not enough answers yet` and each model's count show.
// Follows `period` and `q`, ignores `llm` by design (and says so). Gemini is never offered (the jury's rule,
// lib/sampleRules.COMPARE_EXCLUDED_MODELS). Agreement is not correctness: the words never say "trust".
import { useId, useMemo, useState } from 'react';
import type { Answer, Id, Model } from '../../../api/model';
import { useMentions } from '../../../api/queries';
import { copy } from '../../../copy/en';
import { COMPARE_MIN } from '../../../lib/sampleRules';
import type { ComboboxOption } from '../../../lib/filterCombobox';
import { FilterCombobox } from '../../../ui/FilterCombobox';
import { modelComparison } from '../../models/modelComparison';
import {
  agreementBetween,
  agreementShare,
  modelsByAnswers,
  namedByAll,
  type ComparedPlace,
} from '../model/agreement';
import { modelLabel } from '../model/labels';
import { passesFilters } from '../model/slice';
import { analysedAnswers } from '../model/summary';
import styles from './AgreementLens.module.css';

export interface AgreementLensProps {
  /** inPeriod(P). */
  inPeriod: readonly Answer[];
  /** The URL's `q`: followed. */
  q: readonly Id[];
  /** The URL's `llm`: ignored, but its note shows while it is set. */
  llm: readonly Id[];
  models: readonly Model[] | undefined;
}

/** At most this many places per group, then `+{n} more` (L-2c §4.4). */
const GROUP_MAX = 8;

/** The `Named by each …` line needs at least this many models with 24 answers: with two it repeats `Both`. */
const NAMED_BY_EACH_MIN_MODELS = 3;

export function AgreementLens({ inPeriod, q, llm, models }: AgreementLensProps) {
  const headingId = useId();
  const labelA = useId();
  const labelB = useId();
  // The pickers' choices live in memory: no URL parameter of the TZ list is for them.
  const [chosenA, setChosenA] = useState<Id>();
  const [chosenB, setChosenB] = useState<Id>();

  // The comparison's own slice: the period and `q`, every model. With no `llm` set these are the table's answers, so
  // their mentions are already in the cache.
  const slice = useMemo(
    () => inPeriod.filter((a) => passesFilters(a, { llm: [], q })),
    [inPeriod, q],
  );
  const mentions = useMentions(slice.map((answer) => answer.id));
  const analysed = useMemo(
    () => (mentions.settled ? analysedAnswers(slice, mentions.byAnswer) : undefined),
    [mentions.settled, slice, mentions.byAnswer],
  );
  // Which models may be compared is decided by /llms (the Gemini rule needs each model's label and provider), so
  // nothing is shown until /llms has loaded, and nothing at all if it failed (models/modelComparison). Only an id
  // missing from a loaded /llms stays comparable.
  const comparison = useMemo(() => modelComparison(models, false), [models]);
  const ranked = useMemo(
    () =>
      analysed === undefined || comparison.kind !== 'rule'
        ? []
        : modelsByAnswers(analysed, comparison.comparable),
    [analysed, comparison],
  );

  if (analysed === undefined || ranked.length === 0) return null;

  // Only models with 24 analysed answers here can be picked (L-2c §4.4): fewer than two such, and only the counts show.
  const eligible = ranked.filter(({ answers }) => answers >= COMPARE_MIN);
  const answersOf = new Map(ranked.map(({ modelId, answers }) => [modelId, answers]));
  const label = (modelId: Id) => modelLabel(models, modelId);
  const isEligible = (modelId: Id | undefined) => eligible.some((m) => m.modelId === modelId);
  const modelA = chosenA !== undefined && isEligible(chosenA) ? chosenA : eligible[0]?.modelId;
  const modelB =
    chosenB !== undefined && isEligible(chosenB) && chosenB !== modelA
      ? chosenB
      : eligible.find(({ modelId }) => modelId !== modelA)?.modelId;
  const compared = modelA !== undefined && modelB !== undefined;

  const body = (() => {
    if (modelA === undefined || modelB === undefined) {
      const counts = copy.places.agreement.counts(
        ranked.map(({ modelId }) => ({
          model: label(modelId),
          answers: answersOf.get(modelId) ?? 0,
        })),
      );
      return (
        <>
          <p className={styles.line}>{copy.places.notEnough}</p>
          <p className={styles.note}>{counts}</p>
        </>
      );
    }
    const agreement = agreementBetween(analysed, modelA, modelB);
    const share = agreementShare(agreement);
    const wellAnswered = eligible.map(({ modelId }) => modelId);
    const group = (heading: string, places: ComparedPlace[], emptyLine?: string) => (
      <Group
        heading={heading}
        places={places}
        answersA={agreement.answersA}
        answersB={agreement.answersB}
        emptyLine={emptyLine}
      />
    );
    return (
      <>
        <p className={styles.line}>{copy.places.agreement.share(share.both, share.either)}</p>
        <div className={styles.groups}>
          {group(
            copy.places.agreement.only(label(modelA)),
            agreement.onlyA,
            copy.places.agreement.onlyNone(label(modelA)),
          )}
          {group(copy.places.agreement.both, agreement.both)}
          {group(
            copy.places.agreement.only(label(modelB)),
            agreement.onlyB,
            copy.places.agreement.onlyNone(label(modelB)),
          )}
        </div>
        {wellAnswered.length >= NAMED_BY_EACH_MIN_MODELS && (
          <p className={styles.line}>
            {copy.places.agreement.namedByEach(
              wellAnswered.length,
              namedByAll(analysed, wellAnswered),
            )}
          </p>
        )}
      </>
    );
  })();

  const options = (leaveOut: Id | undefined): ComboboxOption[] =>
    eligible
      .filter(({ modelId }) => modelId !== leaveOut)
      .map(({ modelId, answers }) => ({
        id: String(modelId),
        label: label(modelId),
        detail: copy.plural.answer(answers),
      }));

  return (
    <section className={styles.lens} aria-labelledby={headingId}>
      <h3 id={headingId} className={styles.heading}>
        {copy.places.agreement.heading}
      </h3>
      {llm.length > 0 && <p className={styles.note}>{copy.places.agreement.modelNote}</p>}
      {compared && (
        <div className={styles.pickers}>
          <div className={styles.picker}>
            <span id={labelA} className={styles.label}>
              {copy.places.agreement.pickA}
            </span>
            <FilterCombobox
              labelId={labelA}
              listLabel={copy.places.agreement.pickA}
              value={label(modelA)}
              options={options(modelB)}
              chosenId={String(modelA)}
              allOptionId=""
              noMatches={copy.places.agreement.noModelMatches}
              onChoose={(id) => {
                setChosenA(Number(id));
              }}
            />
          </div>
          <div className={styles.picker}>
            <span id={labelB} className={styles.label}>
              {copy.places.agreement.pickB}
            </span>
            <FilterCombobox
              labelId={labelB}
              listLabel={copy.places.agreement.pickB}
              value={label(modelB)}
              options={options(modelA)}
              chosenId={String(modelB)}
              allOptionId=""
              noMatches={copy.places.agreement.noModelMatches}
              onChoose={(id) => {
                setChosenB(Number(id));
              }}
            />
          </div>
        </div>
      )}
      {body}
    </section>
  );
}

interface GroupProps {
  heading: string;
  places: readonly ComparedPlace[];
  answersA: number;
  answersB: number;
  /** L-2e §5: an empty `Only {model}` column folds into this one line. */
  emptyLine?: string | undefined;
}

function Group({ heading, places, answersA, answersB, emptyLine }: GroupProps) {
  if (places.length === 0 && emptyLine !== undefined) {
    return (
      <div className={styles.group}>
        <h4 className={styles.groupHeading}>{emptyLine}</h4>
      </div>
    );
  }
  const shown = places.slice(0, GROUP_MAX);
  const more = places.length - shown.length;
  return (
    <div className={styles.group}>
      <h4 className={styles.groupHeading}>{heading}</h4>
      {places.length === 0 ? (
        <p className={styles.note}>{copy.places.agreement.none}</p>
      ) : (
        <ul className={styles.places}>
          {shown.map((place) => (
            <li key={place.placeKey} className={styles.place}>
              <span dir="auto">{place.title}</span>
              <span className={styles.shares}>
                {copy.places.share(place.namedByA, answersA)} {copy.separator}{' '}
                {copy.places.share(place.namedByB, answersB)}
              </span>
            </li>
          ))}
          {more > 0 && <li className={styles.more}>{copy.places.agreement.more(more)}</li>}
        </ul>
      )}
    </div>
  );
}
