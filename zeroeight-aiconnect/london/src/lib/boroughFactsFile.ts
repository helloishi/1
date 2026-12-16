// geo/borough-facts.json read safely (L-2c §3, §5.1): map context built by scripts/geo from ONS, ORR and DCMS files,
// keyed by the borough's ONS code. A downloaded file is untrusted data, so every field is checked and a borough with
// a bad field is left out whole. Pure, no React.

/** One borough's numbers, each with the period its source gives. */
export interface BoroughFacts {
  code: string;
  /** The ONS name, `Camden`: what a district title is matched to (features/filters/boroughOfDistrict.ts). */
  name: string;
  /** ONS mid-year estimate, all ages. */
  residents: number;
  /** 'mid-2025'. */
  residentsPeriod: string;
  /** ORR Table 1595: journeys with either end in the borough, a year. */
  railJourneys: number;
  /** 'Apr 2025 – Mar 2026'. */
  railPeriod: string;
  /** Days in that period, for the per-day average. */
  railDays: number;
  /** DCMS-sponsored museums assigned to this borough, latest month; absent where there are none. */
  museums?: { visits: number; month: string };
}

/** Every borough that passed the checks, in file order. A file that is not an object gives none. */
export function readBoroughFacts(json: unknown): BoroughFacts[] {
  if (!isRecord(json)) return [];
  return Object.entries(json).flatMap(([code, value]) => {
    const facts = toFacts(code, value);
    return facts === undefined ? [] : [facts];
  });
}

/** ONS local authority codes of London boroughs: E09 and six digits. */
const BOROUGH_CODE = /^E09\d{6}$/;

function toFacts(code: string, value: unknown): BoroughFacts | undefined {
  if (!BOROUGH_CODE.test(code) || !isRecord(value)) return undefined;
  const { name, residents, residentsPeriod, railJourneys, railPeriod, railDays, museums } = value;
  if (
    !isText(name) ||
    !isCount(residents) ||
    !isText(residentsPeriod) ||
    !isCount(railJourneys) ||
    !isText(railPeriod) ||
    !isCount(railDays) ||
    railDays === 0
  ) {
    return undefined;
  }
  const facts: BoroughFacts = {
    code,
    name,
    residents,
    residentsPeriod,
    railJourneys,
    railPeriod,
    railDays,
  };
  if (museums !== undefined) {
    if (!isRecord(museums) || !isCount(museums.visits) || !isText(museums.month)) return undefined;
    facts.museums = { visits: museums.visits, month: museums.month };
  }
  return facts;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '';
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}
