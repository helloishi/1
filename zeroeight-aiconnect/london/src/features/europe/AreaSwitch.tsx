// L-2h spec §6: `London | Europe` over the map's top-left corner, for everyone signed in, always (owner, 4 Dec 2026).
// It sets `area` (push, so Back returns), never counted in `Reset (n)`, and says the change in the live region.
import { copy } from '../../copy/en';
import { announce } from '../../lib/announcer';
import { setArea } from '../../state/urlActions';
import { useUrlState } from '../../state/useUrlState';
import { Segmented } from '../../ui/Segmented';
import styles from './AreaSwitch.module.css';

type AreaChoice = 'london' | 'europe';

const OPTIONS = [
  { value: 'london', label: copy.area.london },
  { value: 'europe', label: copy.area.europe },
] as const;

export function AreaSwitch() {
  const { area } = useUrlState();
  return (
    <div className={styles.areaSwitch}>
      <Segmented<AreaChoice>
        label={copy.area.group}
        options={OPTIONS}
        value={area === 'europe' ? 'europe' : 'london'}
        onChange={(value) => {
          setArea(value === 'europe' ? 'europe' : null);
          announce(value === 'europe' ? copy.area.announceEurope : copy.area.announceLondon);
        }}
      />
    </div>
  );
}
