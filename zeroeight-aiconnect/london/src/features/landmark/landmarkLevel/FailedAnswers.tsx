// Failed answers are said, not hidden (t:285, t:1507; spec §5.5.3, O-25): one line per model with failed answers in
// the current filters, `{model}: {k} of {n} answers failed and are excluded`. The lines sit between the tab row and
// the tab panel, so they stay visible on every tab and keep the 140 px header budget (t:455).
import type { Model } from '../../../api/model';
import { copy } from '../../../copy/en';
import { modelLabel } from '../model/labels';
import type { ModelFailures } from '../model/slice';
import { Notice } from './Notice';

export interface FailedAnswersProps {
  failures: readonly ModelFailures[];
  models: readonly Model[] | undefined;
}

export function FailedAnswers({ failures, models }: FailedAnswersProps) {
  return failures.map(({ modelId, failed, total }) => (
    <Notice key={modelId}>{copy.drawer.failed(modelLabel(models, modelId), failed, total)}</Notice>
  ));
}
