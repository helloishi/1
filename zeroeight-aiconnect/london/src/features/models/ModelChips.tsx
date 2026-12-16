// The `Model` label and its chips with a tick (L-2 spec §2.4; t:1431, t:1524): one chip per model of the facet, read
// and clicked by option B (state/modelChoice.ts). The header switch and the Answers tab both render it, so the two
// always agree. The last ticked chip is `aria-disabled`: still focusable, read as pressed and unavailable.
import { useId } from 'react';
import type { Id, Model } from '../../api/model';
import { copy } from '../../copy/en';
import { cx } from '../../lib/cx';
import { isLastPressed, isPressed } from '../../state/modelChoice';
import { toggleModelChip } from '../../state/urlActions';
import { Chip } from '../../ui/Chip';
import { VisuallyHidden } from '../../ui/VisuallyHidden';
import { useFocusInside } from '../landmark/focus/useFocusInside';
import { modelLabel } from './modelLabel';
import styles from './ModelChips.module.css';

export interface ModelChipsProps {
  /** The models with answers here, by id: one chip each (modelFacet). */
  facet: readonly Id[];
  /** Every known model: what a click chooses over (O-35). */
  universe: readonly Id[];
  /** The URL's `llm`; [] = all models. */
  llm: readonly Id[];
  /** /llms, for the labels (`Unknown model` for an id it lacks, O-3). */
  models: readonly Model[] | undefined;
  /**
   * The caller's visibility rule (O-36). A row that holds focus stays until focus leaves it: the one click that can
   * hide it (ticking a lone model, which clears `llm`) then never drops focus to the page.
   */
  visible: boolean;
  /** Read with the group by screen readers, never shown: the header's note (L-2 spec §2.4). */
  description?: string;
  className?: string;
}

export function ModelChips({
  facet,
  universe,
  llm,
  models,
  visible,
  description,
  className,
}: ModelChipsProps) {
  const labelId = useId();
  const descriptionId = useId();
  const { focusInside, handlers } = useFocusInside();
  if (facet.length === 0 || (!visible && !focusInside)) return null;

  return (
    <div className={cx(styles.modelChips, className)} {...handlers}>
      <span id={labelId} className={styles.label}>
        {copy.models.label}
      </span>

      <div
        role="group"
        aria-labelledby={labelId}
        aria-describedby={description === undefined ? undefined : descriptionId}
        className={styles.chips}
      >
        {facet.map((id) => {
          const last = isLastPressed(id, llm, facet);
          return (
            <Chip
              key={id}
              pressed={isPressed(id, llm)}
              aria-disabled={last || undefined}
              className={last ? styles.last : undefined}
              onClick={() => {
                if (!last) toggleModelChip(id, universe);
              }}
            >
              {modelLabel(models, id)}
            </Chip>
          );
        })}
      </div>

      {description !== undefined && (
        <VisuallyHidden id={descriptionId}>{description}</VisuallyHidden>
      )}
    </div>
  );
}
