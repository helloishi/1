// The Neighbourhood dropdown (L-2 spec §2.5.2; t:264, t:1059): `Whole London`, then every titled district A–Z with its
// count of landmarks on the map, in the generic filter combobox. A district sets `hood` (replace) and the map frames
// it; `Whole London` clears `hood` and `view`. On 1.6.0 it filters by district with no outlines (№7).
import { useId, useMemo } from 'react';
import { useDistricts } from '../../api/queries';
import { copy } from '../../copy/en';
import { useLandmarkPlacement } from '../../map/useLandmarkPlacement';
import { chooseNeighbourhood, clearNeighbourhood } from '../../state/urlActions';
import { useUrlState } from '../../state/useUrlState';
import { FilterCombobox } from '../../ui/FilterCombobox';
import { districtCounts } from './districtCounts';
import {
  neighbourhoodChoice,
  neighbourhoodField,
  neighbourhoodOptions,
  WHOLE_LONDON_OPTION,
} from './neighbourhoodOptions';
import { titledRowsByTitle } from './titledRows';
import styles from './Neighbourhood.module.css';

export interface NeighbourhoodProps {
  /** Called after every choice in the list, whether it changed the URL or not: the narrow panel overlay closes. */
  onChoice: () => void;
}

export function Neighbourhood({ onChoice }: NeighbourhoodProps) {
  const { hood } = useUrlState();
  const { data } = useDistricts();
  const placement = useLandmarkPlacement();
  const labelId = useId();

  const districts = useMemo(() => titledRowsByTitle(data ?? []), [data]);
  const counts = useMemo(
    () =>
      placement && {
        onMap: districtCounts(placement.onMap),
        outside: districtCounts(placement.outside),
      },
    [placement],
  );
  const options = useMemo(() => neighbourhoodOptions(districts, counts), [districts, counts]);

  // As at L-1: nothing to choose until /districts has a titled row.
  if (districts.length === 0) return null;

  const field = neighbourhoodField(data ?? [], hood);

  function choose(optionId: string): void {
    const choice = neighbourhoodChoice(optionId, hood);
    if (choice.kind === 'clear') {
      clearNeighbourhood();
    } else if (choice.kind === 'choose') {
      chooseNeighbourhood(choice.districtId);
    }
    onChoice();
  }

  return (
    <div className={styles.neighbourhood}>
      <h3 id={labelId} className={styles.label}>
        {copy.hood.label}
      </h3>
      <FilterCombobox
        labelId={labelId}
        listLabel={copy.hood.label}
        value={field.value}
        options={options}
        chosenId={field.chosenId}
        allOptionId={WHOLE_LONDON_OPTION}
        noMatches={copy.hood.noMatches}
        onChoose={choose}
      />
    </div>
  );
}
