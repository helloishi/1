// `No answers in the last {n} days. Last asked {date}`, with `Show 30 days` when the period is shorter (t:281; spec §3
// "Asked, but not in the period").
import { copy } from '../../../copy/en';
import { formatDate, type LondonDate } from '../../../lib/dates';
import { Button } from '../../../ui/Button';
import { showThirtyDays } from '../state/drawerActions';
import { EmptyMessage } from './EmptyMessage';

export interface NoAnswersInPeriodProps {
  days: number;
  lastAsked: LondonDate;
  show30: boolean;
}

export function NoAnswersInPeriod({ days, lastAsked, show30 }: NoAnswersInPeriodProps) {
  return (
    <EmptyMessage sentence={copy.empty.noAnswersInPeriod(days, formatDate(lastAsked))}>
      {show30 && (
        <Button variant="secondary" onClick={showThirtyDays}>
          {copy.empty.show30}
        </Button>
      )}
    </EmptyMessage>
  );
}
