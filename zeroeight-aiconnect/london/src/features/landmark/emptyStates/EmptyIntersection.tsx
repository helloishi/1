// `No answers for {part} · … · last {n} days.` and the buttons that bring answers back: `Remove {model}`, `Add
// {model}`, `Remove {questions}`, `Show 30 days`, most answers back first (t:282, t:1897; spec §3; L-2 spec §2.4).
import type { Id, Model, Question } from '../../../api/model';
import { copy } from '../../../copy/en';
import { Button } from '../../../ui/Button';
import { useModelUniverse } from '../../models/useModelFacet';
import { wayOutKey, type WayOut } from '../model/emptyState';
import { intersectionWords, wayOutLabel } from '../model/labels';
import type { SliceFilters } from '../model/slice';
import { applyWayOut } from '../state/drawerActions';
import { EmptyMessage } from './EmptyMessage';

export interface EmptyIntersectionProps {
  wayOuts: readonly WayOut[];
  filters: SliceFilters;
  days: number;
  models: readonly Model[] | undefined;
  geoQuestions: readonly Question[] | undefined;
}

export function EmptyIntersection({
  wayOuts,
  filters,
  days,
  models,
  geoQuestions,
}: EmptyIntersectionProps) {
  const words = intersectionWords(filters, models, geoQuestions);
  // `Add {model}` chooses over every known model, as the chips do; the models it adds are part of it.
  const universe = useModelUniverse(models, wayOuts.flatMap(addedModel));
  return (
    <EmptyMessage sentence={copy.empty.intersection(words.parts, days)}>
      {wayOuts.map((wayOut) => (
        <Button
          key={wayOutKey(wayOut)}
          variant="secondary"
          onClick={() => {
            applyWayOut(wayOut, universe);
          }}
        >
          {wayOutLabel(wayOut, words)}
        </Button>
      ))}
    </EmptyMessage>
  );
}

function addedModel(wayOut: WayOut): Id[] {
  return wayOut.kind === 'addModel' ? [wayOut.modelId] : [];
}
