// The header `Model` switch's data (L-2 spec §2.4, O-35, O-36): the open landmark's facet (its models with answers
// in the period, `q` applied, `llm` ignored), the universe a click chooses over, and whether the switch shows. It
// reads the drawer's own queries from the shared cache, so the header sends no request of its own.
import { useQueryClient } from '@tanstack/react-query';
import { useDeferredValue } from 'react';
import type { Id, Model } from '../../api/model';
import { seenModelIds, useLandmarkChain, useModels } from '../../api/queries';
import { sortedIds } from '../../lib/ids';
import { allowedQuestions } from '../../lib/language';
import { showsModelChips } from '../../state/modelChoice';
import { resolvePeriod } from '../../state/period';
import { useOpenLandmark } from '../../state/useOpenLandmark';
import { useUrlState } from '../../state/useUrlState';
import { inWindow, modelFacet } from '../landmark/model/slice';

export interface ModelFacet {
  /** The open landmark's models with answers, by id: one chip each. */
  facet: Id[];
  /** Every known model, by id (O-35). */
  universe: Id[];
  /**
   * A drawer is open at the landmark level with its chain complete, as read by the header. The answer level shows
   * one answer whatever `llm` says, so a chip there would change nothing on screen.
   */
  ready: boolean;
  /** `ready`, and the chips' own rule: two models here, or `llm` set (state/modelChoice.showsModelChips). */
  visible: boolean;
  llm: readonly Id[];
  /** /llms, for the labels; undefined while it loads or when it failed. */
  models: readonly Model[] | undefined;
}

export function useModelFacet(): ModelFacet {
  const openLandmark = useOpenLandmark();
  const readLandmark = useReadOneRenderLater(openLandmark);
  const urlState = useUrlState();
  const chain = useLandmarkChain(readLandmark);
  // With the drawer closed the header never asks for /llms (L-2 spec §2.6).
  const models = useModels(readLandmark !== undefined);

  // L-2h: in the `lang` and `phase` filters, as the drawer's slice (features/landmark/state/useLandmarkView).
  const allowed = allowedQuestions(chain.geoQuestions, urlState);
  const answers =
    allowed === null ? chain.answers : chain.answers.filter((a) => allowed.has(a.questionId));
  const facet = modelFacet(inWindow(answers, resolvePeriod(urlState)), urlState.q);
  const universe = useModelUniverse(models.data, facet);
  const ready =
    openLandmark !== undefined &&
    readLandmark === openLandmark &&
    urlState.answer === undefined &&
    chain.status === 'success';

  return {
    facet,
    universe,
    ready,
    visible: ready && showsModelChips(facet, urlState.llm),
    llm: urlState.llm,
    models: models.data,
  };
}

/**
 * The open landmark as the header reads it: undefined on the first render, then each change one render later. It comes
 * first in the tree, so on a direct link its queries would start ahead of the startup lists and the drawer's in the
 * shared four-request queue (measured: `/questions` and `/llms` before `/points`); by its second render those are
 * queued, and it only reads them. React's deferred value needs a defined initial value (`undefined` means none), so
 * `null` stands for "not read yet".
 */
function useReadOneRenderLater(openLandmark: Id | undefined): Id | undefined {
  return useDeferredValue<Id | undefined | null>(openLandmark, null) ?? undefined;
}

/**
 * What a model chip chooses over (O-35): the /llms ids, every model id in this session's answers (c:442: /llms can
 * lack one) and the facet. Read from the cache on each render; the Answers tab chips use it too.
 */
export function useModelUniverse(models: readonly Model[] | undefined, facet: readonly Id[]): Id[] {
  const queryClient = useQueryClient();
  return sortedIds([
    ...(models ?? []).map((model) => model.id),
    ...seenModelIds(queryClient),
    ...facet,
  ]);
}
