// How the `Model` chips read and click, option B (L-2 spec §2.4, O-35, O-36): `llm` absent = every model; a click
// chooses over every known model, never leaves none, and clears `llm` once all are chosen (spec §4.2). Pure, no
// React; the header switch and the Answers tab chips share it, so they always agree.

import type { Id } from '../api/model';
import { sortedIds } from '../lib/ids';

/** A chip is ticked when `llm` is absent (all models) or holds its id. */
export function isPressed(modelId: Id, llm: readonly Id[]): boolean {
  return llm.length === 0 || llm.includes(modelId);
}

/** The only ticked chip of the facet: it cannot be unticked, so a landmark never loses its last model by a click. */
export function isLastPressed(modelId: Id, llm: readonly Id[], facet: readonly Id[]): boolean {
  if (!isPressed(modelId, llm)) return false;
  return facet.every((other) => other === modelId || !isPressed(other, llm));
}

/**
 * The `llm` after a click on a chip, or null to clear it (all models). Unticking removes the model from `llm`, or
 * from `universe` while `llm` is absent, so every other model stays ticked at every landmark; ticking adds it. A
 * result that covers `universe` clears `llm`. Never empty: the only chosen model stays chosen.
 */
export function nextLlm(modelId: Id, llm: readonly Id[], universe: readonly Id[]): Id[] | null {
  const known = sortedIds([...universe, modelId]);
  const chosen = isPressed(modelId, llm)
    ? (llm.length === 0 ? known : llm).filter((id) => id !== modelId)
    : [...llm, modelId];

  if (chosen.length === 0) return llm.length === 0 ? null : sortedIds(llm);
  if (known.every((id) => chosen.includes(id))) return null;
  return sortedIds(chosen);
}

/**
 * The chips show when there is a choice to see or undo (O-36): two models here, or `llm` set. With no model here
 * there is no chip to show at all.
 */
export function showsModelChips(facet: readonly Id[], llm: readonly Id[]): boolean {
  return facet.length >= 2 || (facet.length > 0 && llm.length > 0);
}
