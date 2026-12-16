// A model's label (O-3): the `model` string as /llms sends it, or `Unknown model` for an llm_id the list lacks
// (c:442 vs c:314-328). One rule for the drawer, the line above the map and the header switch (L-2 spec §2.4, §2.6).
import { findModel } from '../../api/lookups';
import type { Id, Model } from '../../api/model';
import { copy } from '../../copy/en';

export function modelLabel(models: readonly Model[] | undefined, modelId: Id): string {
  return findModel(models, modelId).label ?? copy.models.unknown;
}
