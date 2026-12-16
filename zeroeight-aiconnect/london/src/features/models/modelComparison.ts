// Which models may be put in a comparison (`Where models disagree`, the tour's agreement stop; L-2c §4.4, Q-12).
// The Gemini rule (lib/sampleRules.COMPARE_EXCLUDED_MODELS) is matched on each model's label and provider from /llms,
// so it can only be applied once /llms has loaded. Pure, no React:
//   - /llms still loading: `wait` (compare nothing yet; a loading or unknown state, never a guess);
//   - /llms failed: `none` (no model can be judged, so none is compared);
//   - /llms loaded: `rule`, each model judged by isComparable; an id the loaded /llms lacks stays comparable.
import type { Id, Model } from '../../api/model';
import { findModel } from '../../api/lookups';
import { isComparable } from '../../lib/sampleRules';

export type ModelComparison =
  { kind: 'wait' } | { kind: 'none' } | { kind: 'rule'; comparable: (modelId: Id) => boolean };

/** `models`: /llms's data (undefined until it first loads); `failed`: /llms is in error with no data. */
export function modelComparison(
  models: readonly Model[] | undefined,
  failed: boolean,
): ModelComparison {
  if (models === undefined) return failed ? { kind: 'none' } : { kind: 'wait' };
  return { kind: 'rule', comparable: (modelId) => isComparable(findModel(models, modelId)) };
}
