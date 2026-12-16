// Small lookups over internal types that several areas need: titles by id for the adapter, and a model for any
// llm_id, known or not (c:442 vs c:314-328). Spec §5.2, O-3.

import type { Id, Model } from './model';

/** id → title, for rows such as districts and point categories. Empty while the list is loading or failed. */
export function titlesById(
  rows: readonly { id: Id; title: string | null }[] | undefined,
): Map<Id, string | null> {
  return new Map((rows ?? []).map((row) => [row.id, row.title]));
}

/** The model for an id; one /llms lacks becomes a model with `label: null`, shown as `Unknown model` (O-3). */
export function findModel(models: readonly Model[] | undefined, id: Id): Model {
  return models?.find((model) => model.id === id) ?? unknownModel(id);
}

/** An llm_id that /llms lacks: still shown and counted, labelled `Unknown model`. */
function unknownModel(id: Id): Model {
  return { id, label: null, provider: null, active: false };
}
