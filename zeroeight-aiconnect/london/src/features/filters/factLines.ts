// The Neighbourhood lines' words from one borough's facts (L-2c §3, Q-9 night default (a)): residents, rail journeys
// a year with the per-day average, national museum visits where the borough has such museums, and the sentence on
// tourists. Each number is rounded as the spec says and carries its source and period. Pure, no React.
import { copy } from '../../copy/en';
import type { BoroughFacts } from '../../lib/boroughFactsFile';
import { formatInt } from '../../lib/numbers';

/** Residents to the nearest 100 (`About 216,700 people`). */
const RESIDENTS_STEP = 100;
/** Rail journeys a year to the nearest million, a day to the nearest 1,000. */
const MILLION = 1_000_000;
const PER_DAY_STEP = 1_000;
/** Museum visits to the nearest 1,000; fewer than that are given exactly. */
const VISITS_STEP = 1_000;

/** The lines in order, the tourists sentence last. */
export function factLines(facts: BoroughFacts): string[] {
  const lines = [
    copy.facts.residents(
      formatInt(roundTo(facts.residents, RESIDENTS_STEP)),
      facts.residentsPeriod,
    ),
    railLine(facts),
  ];
  if (facts.museums !== undefined) {
    const { visits, month } = facts.museums;
    const shown = visits < VISITS_STEP ? visits : roundTo(visits, VISITS_STEP);
    lines.push(copy.facts.museums(formatInt(shown), month));
  }
  lines.push(copy.facts.noTourists);
  return lines;
}

function railLine({ railJourneys, railDays, railPeriod }: BoroughFacts): string {
  const perDay = formatInt(roundTo(railJourneys / railDays, PER_DAY_STEP));
  const millions = Math.round(railJourneys / MILLION);
  return millions === 0
    ? copy.facts.railUnderMillion(perDay, railPeriod)
    : copy.facts.rail(formatInt(millions), perDay, railPeriod);
}

function roundTo(value: number, step: number): number {
  return Math.round(value / step) * step;
}
