// L-2m (owner, 6 Dec 2026): `Seen by`, the map seen by one business. `All landmarks`, then every business whose
// questions are asked from a landmark (api/queries useBusinessPlaces), A–Z, with its count of landmarks, in the generic
// filter combobox. A business sets `as` (push): only its questions count, so its landmarks are dark and the others
// quiet, and the camera frames them; `All landmarks` clears `as`. Hidden while no business has a landmark question.
import { useId, useMemo } from 'react';
import { useBusinessPlaces, useSeenBy } from '../../api/queries';
import type { BusinessPlace } from '../../api/model';
import { copy } from '../../copy/en';
import type { ComboboxOption } from '../../lib/filterCombobox';
import { chooseSeenBy } from '../../state/urlActions';
import { FilterCombobox } from '../../ui/FilterCombobox';
import styles from './SeenBy.module.css';

/** The `All landmarks` row's id. Business rows use their /places id as a string. */
const ALL_OPTION = 'all';

function businessTitle(business: BusinessPlace): string {
  return business.title ?? copy.seenBy.untitled;
}

export function SeenBy() {
  const { data } = useBusinessPlaces();
  const seenBy = useSeenBy();
  const labelId = useId();
  const hintId = useId();

  const options = useMemo(
    (): ComboboxOption[] => [
      { id: ALL_OPTION, label: copy.seenBy.all },
      ...(data ?? []).map((business) => ({
        id: String(business.id),
        label: businessTitle(business),
        detail: copy.seenBy.landmarkCount(business.landmarkIds.size),
      })),
    ],
    [data],
  );

  if (data === undefined || data.length === 0) return null;

  const chosen = seenBy.kind === 'place' ? seenBy.place : undefined;

  function choose(optionId: string): void {
    if (optionId === ALL_OPTION) {
      if (chosen !== undefined) chooseSeenBy(null);
      return;
    }
    const placeId = Number(optionId);
    if (placeId !== chosen?.id) chooseSeenBy(placeId);
  }

  return (
    <div className={styles.seenBy}>
      <h3 id={labelId} className={styles.label}>
        {copy.seenBy.label}
      </h3>
      <FilterCombobox
        labelId={labelId}
        listLabel={copy.seenBy.label}
        value={chosen === undefined ? copy.seenBy.all : businessTitle(chosen)}
        options={options}
        chosenId={chosen === undefined ? ALL_OPTION : String(chosen.id)}
        allOptionId={ALL_OPTION}
        noMatches={copy.seenBy.noMatches}
        onChoose={choose}
      />
      {chosen !== undefined && (
        <p id={hintId} className={styles.hint}>
          {copy.seenBy.hint(businessTitle(chosen))}
        </p>
      )}
    </div>
  );
}
