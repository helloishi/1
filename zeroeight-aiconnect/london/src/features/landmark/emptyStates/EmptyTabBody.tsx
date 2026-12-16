// What a tab says when the slice is empty (spec §3, §5.5.5): no answers in the period (t:281), or an empty filter
// intersection (t:282); Questions shows it above its list. `We haven't asked AI about … yet.` (t:467) replaces the
// whole level instead (LandmarkLevel).
import type { Model, Question } from '../../../api/model';
import { copy } from '../../../copy/en';
import { setDayphase, setLanguage } from '../../../state/urlActions';
import { Button } from '../../../ui/Button';
import type { EmptyState } from '../model/emptyState';
import type { SliceFilters } from '../model/slice';
import { EmptyIntersection } from './EmptyIntersection';
import { EmptyMessage } from './EmptyMessage';
import { NoAnswersInPeriod } from './NoAnswersInPeriod';

export interface EmptyTabBodyProps {
  state: Exclude<EmptyState, { kind: 'notAsked' }>;
  filters: SliceFilters;
  days: number;
  models: readonly Model[] | undefined;
  geoQuestions: readonly Question[] | undefined;
}

export function EmptyTabBody({ state, filters, days, models, geoQuestions }: EmptyTabBodyProps) {
  if (state.kind === 'noAnswersInPeriod') {
    return <NoAnswersInPeriod days={days} lastAsked={state.lastAsked} show30={state.show30} />;
  }
  if (state.kind === 'questionFilters') {
    // L-2h: only the language and/or time of day empty the slice.
    const t = copy.questionFilters;
    return (
      <EmptyMessage sentence={t.empty(state.language, state.phase)}>
        {state.language !== undefined && (
          <Button
            variant="secondary"
            onClick={() => {
              setLanguage(null);
            }}
          >
            {t.showAllLanguages}
          </Button>
        )}
        {state.phase !== undefined && (
          <Button
            variant="secondary"
            onClick={() => {
              setDayphase(null);
            }}
          >
            {t.showAllPhases}
          </Button>
        )}
      </EmptyMessage>
    );
  }
  return (
    <EmptyIntersection
      wayOuts={state.wayOuts}
      filters={filters}
      days={days}
      models={models}
      geoQuestions={geoQuestions}
    />
  );
}
