// The period window the filters select: N days up to `to`, where an absent `to` means today in Europe/London (O-5).
// The phrase line, the period controls and the landmark slice all read it from here. Spec §5.5.2; t:1842.

import { periodWindow, todayLondon, type DateWindow, type LondonDate } from '../lib/dates';
import { PERIOD_DAYS, type UrlState } from './urlSchema';

export interface ResolvedPeriod extends DateWindow {
  /** 1, 7 or 30. */
  days: number;
}

export function resolvePeriod(
  state: Pick<UrlState, 'period' | 'to'>,
  today: LondonDate = todayLondon(),
): ResolvedPeriod {
  const days = PERIOD_DAYS[state.period];
  return { days, ...periodWindow(state.to ?? today, days) };
}
