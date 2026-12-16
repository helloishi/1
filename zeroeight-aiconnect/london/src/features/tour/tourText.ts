// A tour stop's one sentence (L-2c §4.3), a template of copy/en.ts `tour` filled with the stop's live numbers; never a
// typed number. undefined when the stop cannot be filled (Q-13 night default): a plain stop (`summary`, `topPlace`)
// needs at least one analysed answer, a comparison (`agreement`, `concentration`) 24 answers (COMPARE_MIN). Pure.
import type { Id } from '../../api/model';
import { copy } from '../../copy/en';
import type { StopFacts } from './stopFacts';
import type { StopKind } from './tours';

export function stopSentence(
  kind: StopKind,
  landmark: string,
  facts: StopFacts,
  modelLabel: (modelId: Id) => string,
): string | undefined {
  switch (kind) {
    case 'summary':
      return facts.answers > 0 && facts.places > 0
        ? copy.tour.summary(landmark, facts.places, facts.answers)
        : undefined;
    case 'topPlace':
      return facts.first === undefined
        ? undefined
        : copy.tour.topPlace(facts.first.title, facts.first.named, facts.answers);
    case 'agreement': {
      const agreement = facts.agreement;
      return agreement === undefined || agreement.either === 0
        ? undefined
        : copy.tour.agreement(
            landmark,
            modelLabel(agreement.modelA),
            modelLabel(agreement.modelB),
            agreement.both,
            agreement.either,
          );
    }
    case 'concentration':
      return facts.concentration === undefined
        ? undefined
        : copy.tour.concentration(landmark, facts.concentration.k, facts.concentration.n);
  }
}
