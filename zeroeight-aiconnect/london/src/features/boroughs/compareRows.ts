// The rows of Compare two boroughs (L-2e §4.7): residents, rail journeys, national museum visits and the main languages
// other than English, each with its source and period, in the same words and rounding as the Neighbourhood lines.
// Never a difference, a ratio, a per-resident number or an order by size; a row whose two sides have different periods
// says so. Official statistics only, no AI numbers. Pure, no React.
import { copy } from '../../copy/en';
import type { BoroughFacts } from '../../lib/boroughFactsFile';
import type { BoroughLanguages } from '../../lib/boroughLanguagesFile';
import { formatInt } from '../../lib/numbers';

/** One row: what it is, where it comes from, and each side's lines. */
export interface CompareRow {
  key: 'residents' | 'rail' | 'museums' | 'languages';
  label: string;
  source: string;
  a: string[];
  b: string[];
}

/** One side: the borough's facts and, once the file is in, its languages. */
export interface CompareSide {
  facts: BoroughFacts;
  languages: BoroughLanguages | undefined;
}

/** As the Neighbourhood lines (features/filters/factLines.ts): residents to 100, rail to a million and 1,000 a day. */
const RESIDENTS_STEP = 100;
const MILLION = 1_000_000;
const PER_DAY_STEP = 1_000;
const VISITS_STEP = 1_000;
/** Main languages other than English shown per side (§4.7: top 3). */
export const COMPARE_LANGUAGES = 3;

export function compareRows(a: CompareSide, b: CompareSide): CompareRow[] {
  const t = copy.compare;
  const rows: CompareRow[] = [
    {
      key: 'residents',
      label: t.residents,
      source: t.residentsSource(samePeriod(a.facts.residentsPeriod, b.facts.residentsPeriod)),
      a: [t.about(formatInt(roundTo(a.facts.residents, RESIDENTS_STEP)))],
      b: [t.about(formatInt(roundTo(b.facts.residents, RESIDENTS_STEP)))],
    },
    {
      key: 'rail',
      label: t.rail,
      source: t.railSource(samePeriod(a.facts.railPeriod, b.facts.railPeriod)),
      a: railLines(a.facts),
      b: railLines(b.facts),
    },
    {
      key: 'museums',
      label: t.museums,
      source: t.museumsSource(samePeriod(a.facts.museums?.month, b.facts.museums?.month)),
      a: museumLines(a.facts),
      b: museumLines(b.facts),
    },
  ];
  if (a.languages !== undefined || b.languages !== undefined) {
    rows.push({
      key: 'languages',
      label: t.languages,
      source: t.languagesSource,
      a: languageLines(a.languages),
      b: languageLines(b.languages),
    });
  }
  return rows;
}

/** One period for both sides, or the words for different ones; a side without the item does not count. */
function samePeriod(a: string | undefined, b: string | undefined): string {
  if (a === undefined) return b ?? '';
  if (b === undefined || a === b) return a;
  return copy.compare.differentPeriods;
}

function railLines({ railJourneys, railDays }: BoroughFacts): string[] {
  const t = copy.compare;
  const millions = Math.round(railJourneys / MILLION);
  const perDay = formatInt(roundTo(railJourneys / railDays, PER_DAY_STEP));
  return [millions === 0 ? t.railUnderMillion : t.railYear(formatInt(millions)), t.railDay(perDay)];
}

function museumLines({ museums }: BoroughFacts): string[] {
  if (museums === undefined) return [copy.compare.noMuseum];
  const shown =
    museums.visits < VISITS_STEP ? museums.visits : roundTo(museums.visits, VISITS_STEP);
  return [copy.compare.about(formatInt(shown))];
}

function languageLines(languages: BoroughLanguages | undefined): string[] {
  const t = copy.compare;
  if (languages === undefined) return [t.noLanguageData];
  const top = languages.top.slice(0, COMPARE_LANGUAGES);
  if (top.length === 0) return [t.noOtherLanguage];
  return top.map(({ name, count }) => copy.languages.language(name, formatInt(count)));
}

function roundTo(value: number, step: number): number {
  return Math.round(value / step) * step;
}
