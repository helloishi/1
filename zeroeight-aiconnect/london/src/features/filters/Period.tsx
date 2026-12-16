// The period control: `1 day · 7 days · 30 days` as joined segments, default 30 days, writing `period` (replace;
// t:262, t:300, t:1524; spec §2.2 item 4). The line `Asked on 24 days · …` under it needs №3 and is not shown; the
// note under it says what Period filters on 1.6.0 (L-2 spec §2.4).
import { copy } from '../../copy/en';
import { setPeriod } from '../../state/urlActions';
import type { PeriodValue } from '../../state/urlSchema';
import { useUrlState } from '../../state/useUrlState';
import { Segmented, type SegmentedOption } from '../../ui/Segmented';

const OPTIONS: readonly SegmentedOption<PeriodValue>[] = [
  { value: '1d', label: copy.period.d1 },
  { value: '7d', label: copy.period.d7 },
  { value: '30d', label: copy.period.d30 },
];

export interface PeriodProps {
  /** The id of the note under the Period row (features/filters/AppliesNote). */
  describedBy?: string;
}

export function Period({ describedBy }: PeriodProps) {
  const { period } = useUrlState();

  return (
    <Segmented
      label={copy.period.groupLabel}
      describedBy={describedBy}
      options={OPTIONS}
      value={period}
      onChange={setPeriod}
    />
  );
}
