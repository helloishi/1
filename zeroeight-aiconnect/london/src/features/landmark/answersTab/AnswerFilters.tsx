// The Answers tab filters (t:464, t:1450; spec §2.2): the `Model` chips, on the header switch's rule and action (L-2
// spec §2.4, option B), shown when the facet has two models or `llm` is set. Questions are the `Question` dropdown
// above the tab (L-2 §2.2, O-47). Language and time of day are the chips above every tab (L-2h, QuestionFacets); a
// check is `1 day` plus `Up to` (§1.3).
import type { Answer, Model } from '../../../api/model';
import { showsModelChips } from '../../../state/modelChoice';
import { ModelChips } from '../../models/ModelChips';
import { useModelUniverse } from '../../models/useModelFacet';
import { modelFacet, type SliceFilters } from '../model/slice';

export interface AnswerFiltersProps {
  inPeriod: readonly Answer[];
  filters: SliceFilters;
  models: readonly Model[] | undefined;
}

/** One chip per model with answers in the slice with `llm` ignored (t:1835): the header's facet, from the same data. */
export function AnswerFilters({ inPeriod, filters, models }: AnswerFiltersProps) {
  const facet = modelFacet(inPeriod, filters.q);
  const universe = useModelUniverse(models, facet);

  return (
    <ModelChips
      facet={facet}
      universe={universe}
      llm={filters.llm}
      models={models}
      visible={showsModelChips(facet, filters.llm)}
    />
  );
}
