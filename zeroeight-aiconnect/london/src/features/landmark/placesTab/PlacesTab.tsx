// The Places tab, `Places AI named` (t:461, t:1410; spec §2.2): static skeleton rows until every mention request of
// the slice has settled (t:1373; spec §5.4), then the "not analysed yet" line (O-32), the mixed-question note (L-2 spec
// §2.1), the concentration line (L-2c §4.6), the definition caption stating the denominator in full (t:1384, with
// `· {k} empty answers left out` while the service panel is on, L-2c §4.2), the table, fractions on (O-8), and
// `Where models disagree` under it (L-2c §4.4, its own chunk), then `What changed in 7 days` (L-2e §4.5, its own chunk).
import { lazy, Suspense, useId } from 'react';
import type { Answer, Id, Model, Question } from '../../../api/model';
import { PLACES_FRACTIONS } from '../../../config';
import type { LondonDate } from '../../../lib/dates';
import { copy } from '../../../copy/en';
import type { SortValue } from '../../../state/urlSchema';
import { SkeletonRows } from '../../../ui/SkeletonRows';
import { Notice } from '../landmarkLevel/Notice';
import { TabSection } from '../landmarkLevel/TabSection';
import { placesDefinition } from '../model/labels';
import type { PlacesSummary } from '../model/summary';
import { ConcentrationLine } from './ConcentrationLine';
import { PlacesTable } from './PlacesTable';
import styles from './PlacesTab.module.css';

const AgreementLens = lazy(async () => ({
  default: (await import('./AgreementLens')).AgreementLens,
}));

/** `What changed in 7 days` (L-2e §4.5): its own chunk. */
const WhatChangedSection = lazy(async () => ({
  default: (await import('./WhatChangedSection')).WhatChangedSection,
}));

export interface PlacesTabProps {
  /** undefined = not every mention request has settled yet. */
  places: PlacesSummary | undefined;
  sort: SortValue;
  /** The URL's `q`: the mixed-question note shows only while it is empty. */
  q: readonly Id[];
  /** The URL's `llm`: the model comparison ignores it and says so. */
  llm: readonly Id[];
  models: readonly Model[] | undefined;
  /** For the concentration line's `answers to “{question}”`. */
  geoQuestions: readonly Question[] | undefined;
  /** inPeriod(P): what the model comparison counts over, with `q` but not `llm` (L-2c §4.4). */
  inPeriod: readonly Answer[];
  /** all(P) and the period's last day: What changed in 7 days reads its own 14 days (L-2e §4.5). */
  all: readonly Answer[];
  to: LondonDate;
  /** Empty answers in the current filters; said in the caption while the service panel is on (0 = nothing said). */
  emptyLeftOut: number;
}

const SKELETON_ROWS = 8;

export function PlacesTab({
  places,
  sort,
  q,
  llm,
  models,
  geoQuestions,
  inPeriod,
  all,
  to,
  emptyLeftOut,
}: PlacesTabProps) {
  const noteId = useId();
  const captionId = useId();

  if (places === undefined) {
    return (
      <TabSection heading={copy.places.heading}>
        <SkeletonRows rows={SKELETON_ROWS} />
      </TabSection>
    );
  }

  // t:461, t:1844 rule 6: counts over several questions mix unlike things; say so until one is picked.
  const questionCount = places.definition.questions;
  const mixed = q.length === 0 && questionCount > 1;

  return (
    <TabSection heading={copy.places.heading}>
      {places.notAnalysedCount > 0 && (
        <Notice>{copy.places.notAnalysed(places.notAnalysedCount, places.sliceCount)}</Notice>
      )}
      {places.analysedCount > 0 && (
        <>
          {mixed && (
            <p id={noteId} className={styles.note}>
              {copy.places.allQuestions(questionCount)}
            </p>
          )}
          <ConcentrationLine places={places} q={q} geoQuestions={geoQuestions} />
          <p id={captionId} className={styles.caption}>
            {placesDefinition(places.definition, models)}
            {emptyLeftOut > 0 && (
              <>
                {` ${copy.separator} `}
                {copy.places.emptyLeftOut(emptyLeftOut)}
              </>
            )}
          </p>
          <PlacesTable
            rows={places.rows}
            answerCount={places.analysedCount}
            analysed={places.analysed}
            sort={sort}
            fractions={PLACES_FRACTIONS}
            describedBy={mixed ? `${noteId} ${captionId}` : captionId}
            models={models}
          />
          {places.hiddenMentions > 0 && (
            <p className={styles.note}>{copy.places.hiddenSites(places.hiddenMentions)}</p>
          )}
          <Suspense fallback={null}>
            <AgreementLens inPeriod={inPeriod} q={q} llm={llm} models={models} />
          </Suspense>
          <Suspense fallback={null}>
            <WhatChangedSection
              all={all}
              llm={llm}
              q={q}
              to={to}
              models={models}
              someDays={geoQuestions?.some(({ wdays }) => wdays.length > 0) ?? false}
            />
          </Suspense>
        </>
      )}
    </TabSection>
  );
}
