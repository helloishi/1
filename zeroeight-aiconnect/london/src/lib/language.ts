// A question's language, time of day and days (contract 1.8.1): the words for them and the one rule that turns the
// URL's `lang` and `phase` into the questions they let through. The language is the one our admin records for the
// question (`question.language`); nothing is read from tags or guessed from the text (L-2h spec §11, which drops the
// text rule of the first draft). Pure, no React.

import type { Id, Question, QuestionDayphase, Weekday } from '../api/model';

/** Monday first, as the contract's sample ids (1…7) suggest; only the titles are read. */
export const WEEKDAYS: readonly Weekday[] = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
];

export function isWeekday(title: string): title is Weekday {
  return (WEEKDAYS as readonly string[]).includes(title);
}

/** The days in week order. */
export function weekdayOrder(days: ReadonlySet<Weekday>): Weekday[] {
  return WEEKDAYS.filter((day) => days.has(day));
}

/** `Fri` */
export function dayShort(day: Weekday): string {
  return `${day.charAt(0).toUpperCase()}${day.slice(1, 3)}`;
}

/** `Fridays` */
export function dayPlural(day: Weekday): string {
  return `${day.charAt(0).toUpperCase()}${day.slice(1)}s`;
}

/** `8–10 UTC`: the hours as given, which are UTC hours (backend answer 140, 5 Dec 2026); never converted to London time. */
export function hoursText(phase: Pick<QuestionDayphase, 'from' | 'to'>): string {
  return `${String(phase.from)}–${String(phase.to)} UTC`;
}

/** The URL's question filters: a language code and a day phase id, each absent = any. */
export interface QuestionScope {
  lang: string | undefined;
  phase: Id | undefined;
}

/** A question passes when its language and day phase match the set filters (a question without one never matches). */
export function inScope(question: Question, { lang, phase }: QuestionScope): boolean {
  return (
    (lang === undefined || question.language?.code === lang) &&
    (phase === undefined || question.dayphase?.id === phase)
  );
}

/** The question ids `lang` and `phase` let through; null when neither is set (everything passes). */
export function allowedQuestions(
  questions: readonly Question[] | undefined,
  scope: QuestionScope,
): ReadonlySet<Id> | null {
  if (scope.lang === undefined && scope.phase === undefined) return null;
  return new Set(
    (questions ?? []).filter((question) => inScope(question, scope)).map(({ id }) => id),
  );
}

/** One chip of a facet: the value's key, its words, and the answers it has with its own filter ignored. */
export interface FacetValue<K> {
  key: K;
  title: string;
  /** Day phases only: `8–10 UTC`. */
  hours?: string;
  count: number;
}

export interface QuestionFacets {
  /** By language code, in the order first met among the questions. */
  languages: FacetValue<string>[];
  /** By day phase id; questions without one are counted in `noPhase` only. */
  phases: FacetValue<Id>[];
  /** Some question here has no day phase: "no set time" is one more value. */
  noPhase: boolean;
}

/**
 * The language and time-of-day facets of a set of questions, with answers counted per value. `countOf` is each
 * question's answer count with the other filters applied (and this facet's own filter ignored, which the caller does
 * by passing the right counts for each facet).
 */
export function questionFacets(
  questions: readonly Question[],
  languageCounts: ReadonlyMap<Id, number>,
  phaseCounts: ReadonlyMap<Id, number>,
): QuestionFacets {
  const languages = new Map<string, FacetValue<string>>();
  const phases = new Map<Id, FacetValue<Id>>();
  let noPhase = false;
  for (const question of questions) {
    const { language, dayphase } = question;
    if (language !== null) {
      const value = languages.get(language.code) ?? {
        key: language.code,
        title: language.title,
        count: 0,
      };
      value.count += languageCounts.get(question.id) ?? 0;
      languages.set(language.code, value);
    }
    if (dayphase === null) {
      noPhase = true;
    } else {
      const value = phases.get(dayphase.id) ?? {
        key: dayphase.id,
        title: dayphase.title,
        hours: hoursText(dayphase),
        count: 0,
      };
      value.count += phaseCounts.get(question.id) ?? 0;
      phases.set(dayphase.id, value);
    }
  }
  return { languages: [...languages.values()], phases: [...phases.values()], noPhase };
}

/** A facet row shows with two or more values here, or while its filter is set (so it can be cleared). */
export function showsFacet(values: number, set: boolean): boolean {
  return values >= 2 || set;
}
