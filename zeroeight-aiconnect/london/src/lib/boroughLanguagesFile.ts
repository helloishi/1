// geo/borough-languages.json read safely (L-2e §4.6): ONS Census 2021 TS024, main language of residents aged 3 and
// over, built by scripts/geo (layers/borough-languages.mjs), keyed by the borough's ONS code. A downloaded file is
// untrusted data: every field is checked, and a borough whose numbers do not add up to its base is left out whole, so a
// bad file drops only the languages lines. Pure, no React.

/** The file, under the base path like the borough facts (map/style/basemapSources.ts). */
export const BOROUGH_LANGUAGES_FILE = 'geo/borough-languages.json';

/** One main language as ONS names it (after its group prefix), with its count as published. */
export interface LanguageCount {
  name: string;
  count: number;
}

/** One borough's main languages (Census Day, 21 March 2021). */
export interface BoroughLanguages {
  code: string;
  /** Usual residents aged 3 and over: the sum of every category. */
  base: number;
  english: number;
  /** Up to five other main languages with at least 100 residents, largest first. */
  top: LanguageCount[];
  /** Every other main language together. */
  rest: number;
}

/** ONS local authority codes of London boroughs: E09 and six digits. */
const BOROUGH_CODE = /^E09\d{6}$/;

/** Every borough that passed the checks, by code. A file that is not an object gives none. */
export function readBoroughLanguages(json: unknown): ReadonlyMap<string, BoroughLanguages> {
  const byCode = new Map<string, BoroughLanguages>();
  if (!isRecord(json)) return byCode;
  for (const [code, value] of Object.entries(json)) {
    const row = toLanguages(code, value);
    if (row !== undefined) byCode.set(code, row);
  }
  return byCode;
}

function toLanguages(code: string, value: unknown): BoroughLanguages | undefined {
  if (!BOROUGH_CODE.test(code) || !isRecord(value)) return undefined;
  const { base, english, top, rest } = value;
  if (!isCount(base) || !isCount(english) || !isCount(rest) || !Array.isArray(top)) {
    return undefined;
  }
  const languages: LanguageCount[] = [];
  for (const item of top) {
    if (!Array.isArray(item) || item.length !== 2) return undefined;
    const [name, count] = item as unknown[];
    if (typeof name !== 'string' || name.trim() === '' || !isCount(count)) return undefined;
    languages.push({ name, count });
  }
  const sum = english + rest + languages.reduce((total, language) => total + language.count, 0);
  if (sum !== base || base === 0) return undefined;
  return { code, base, english, top: languages, rest };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}
